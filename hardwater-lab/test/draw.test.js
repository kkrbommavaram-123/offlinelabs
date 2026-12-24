// What the pictures show, without a browser. Run: node --test hardwater-lab/test/*.test.js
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
const letter = { clean: w => w.water, ions: w => (w.salt.length === 1 ? w.salt : ''), measure: w => (w.water === 'X' ? 'X' : ''), soften: w => w.water };
const picture = (id, h, w, more) => { const { c, log } = pen(); D.bench(c, D.TALL, Object.assign(P[id].bench(h, w), { n: 0, q: 0, busy: false, name: letter[id](w) }, more), 1); return JSON.stringify(log); };
const choices = p => p.fields.reduce((all, [f, values]) => all.flatMap(w => values.map(v => ({ ...w, [f]: v }))), [{}]);
const hidden = id => Array.from({ length: 12 }, () => P[id].make(Math.random));

test('before a run, the picture gives nothing away about the hidden values', () => {
  for (const id in P) for (const w of choices(P[id])) assert.strictEqual(new Set(hidden(id).map(h => picture(id, h, w))).size, 1, `${id} ${JSON.stringify(w)}`);
});
test('after a run, readings that can be told apart give different pictures', () => {
  const FINE = { foam: 0.1, titre: 0.05 };
  for (const id in P) for (const w of choices(P[id])) {
    const seen = hidden(id).map(h => { const b = { ...P[id].bench(h, w), n: 1 }; return { i: K.inst(b), r: K.reading(b), p: picture(id, h, w, { n: 1 }) }; });
    for (const x of seen) for (const y of seen) if (typeof x.r === 'number' ? Math.abs(x.r - y.r) >= FINE[x.i] - 1e-9 : x.r !== y.r) assert.notStrictEqual(x.p, y.p, `${id} ${JSON.stringify(w)} ${x.r} ${y.r}`);
  }
});
test('a lost label never shows a formula that gives the answer away', () => {
  const words = s => JSON.parse(s).filter(x => x[0] === 'fillText').map(x => x[1]); for (const h of hidden('ions')) for (const test of K.TESTS) for (const salt of ['X', 'Y']) for (const x of words(picture('ions', h, { salt, test }, { n: 1 }))) assert.ok([salt, 'H₂O', 'Na₂CO₃'].includes(x), x);
});
test('every reading fits on the scale', () => {
  for (const id in P) for (const h of [...hidden(id), ...hidden(id)]) for (const w of choices(P[id])) { const b = P[id].bench(h, w), v = K.reading(b); if (K.inst(b) === 'foam') assert.ok(v >= 0.5 && v <= 6, id + v); if (K.inst(b) === 'titre') assert.ok(v >= 0.9 && v <= 19, id + v); }
});
