// What the pictures show, without a browser. Run: node --test gases-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const D = require('../src/draw.js');
const { PRACTICALS: P } = require('../src/practicals.js');

function pen() {   // a canvas that only writes down what is asked of it
  const log = [], grad = { addColorStop: (...a) => log.push(['stop', ...a]) }, own = { measureText: s => ({ width: String(s).length * 8 }) };
  return { log, c: new Proxy(own, { get: (o, k) => (k in o ? o[k] : (...a) => { log.push([k, ...a]); return /Gradient/.test(k) ? grad : undefined; }), set: (o, k, v) => { log.push([k, v === grad ? 'gradient' : v]); return true; } }) };
}
// The bench as app.js hands it over in Practical Mode
const letter = { jar: w => w.gas, dry: w => (w.dryer.length === 1 ? w.dryer : ''), oxygen: () => '' };
const picture = (id, h, w, more) => { const { c, log } = pen(); D.bench(c, D.TALL, Object.assign(P[id].bench(h, w), { n: 0, q: 0, busy: false, name: letter[id](w) }, more), 1); return JSON.stringify(log); };
const choices = p => p.fields.reduce((all, [f, values]) => all.flatMap(w => values.map(v => ({ ...w, [f]: v }))), [{}]);
const hidden = id => Array.from({ length: 12 }, () => P[id].make(Math.random));

test('before a run, the picture gives nothing away about the hidden values', () => {
  for (const id in P) for (const w of choices(P[id])) assert.strictEqual(new Set(hidden(id).map(h => picture(id, h, w))).size, 1, `${id} ${JSON.stringify(w)}`);
});
test('after a run, readings that can be told apart give different pictures', () => {
  const FINE = { mass: 0.001, syringe: 1, cylinder: 1, powder: 0.01 };
  for (const id in P) for (const w of choices(P[id])) {
    const seen = hidden(id).map(h => { const b = { ...P[id].bench(h, w), n: 1 }; return { i: K.inst(b), r: K.reading(b), p: picture(id, h, w, { n: 1 }) }; });
    for (const x of seen) for (const y of seen) if (typeof x.r === 'number' ? Math.abs(x.r - y.r) >= FINE[x.i] - 1e-9 : x.r !== y.r) assert.notStrictEqual(x.p, y.p, `${id} ${JSON.stringify(w)} ${x.r} ${y.r}`);
  }
});
test('a lost label never shows a formula that gives the answer away', () => {
  const words = s => JSON.parse(s).filter(x => x[0] === 'fillText').map(x => x[1]); for (const id of ['jar', 'dry']) for (const h of hidden(id)) for (const w of choices(P[id])) if (letter[id](w)) for (const x of words(picture(id, h, w, { n: 1 }))) assert.ok(!/Ca|SO|₂|₃|HCl/.test(x), x);
});
test('every bench can be drawn at any moment, on a phone and on a wide screen', () => {
  const all = [...K.SHELF.flatMap(gas => K.JAR.map(check => ({ kind: 'jar', gas, check }))), ...K.SHELVES.flatMap(mix => K.DRYERS.flatMap(dryer => K.DRY.map(check => ({ kind: 'dry', mix, dryer, check })))), ...K.ML.flatMap(ml => K.STRENGTH.flatMap(c => K.OXYGEN.map(check => ({ kind: 'oxygen', ml, c, powder: 1, check }))))];
  for (const g of [D.TALL, D.WIDE]) for (const b of all) for (const at of [{ n: 0, q: 0, busy: false }, { n: 0, q: 0.5, busy: true }, { n: 1, q: 0, busy: false }]) { const { c, log } = pen(); D.bench(c, g, { ...b, ...at, name: '' }, 1); assert.ok(!/null|undefined|NaN/.test(JSON.stringify(log)), JSON.stringify(b)); }
});
