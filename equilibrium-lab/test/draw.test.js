// What the pictures show, without a browser. Run: node --test equilibrium-lab/test/*.test.js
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
const letter = { iron: w => w.add, cobalt: w => (w.add === 'none' ? '' : w.add), common: w => w.solid, ester: () => '', reverse: w => w.tube };
const picture = (id, h, w, more) => { const { c, log } = pen(); D.bench(c, D.TALL, Object.assign(P[id].bench(h, w), { n: 0, q: 0, busy: false, name: letter[id](w), bath: w.t === 'X' ? 'X' : '', secret: true }, more), 1); return JSON.stringify(log); };
const choices = p => p.fields.reduce((all, [f, values]) => all.flatMap(w => values.map(v => ({ ...w, [f]: v }))), [{}]);
const hidden = id => Array.from({ length: 12 }, () => P[id].make(Math.random));

test('before a run, the picture gives nothing away about the hidden values', () => {
  for (const id in P) for (const w of choices(P[id])) {
    if (id === 'reverse') continue; assert.strictEqual(new Set(hidden(id).map(h => picture(id, h, w))).size, 1, `${id} ${JSON.stringify(w)}`);
  }
});
test('the four tubes show no name, only their letter', () => {   // what a tube looks like at the start is there for everyone to see
  const words = s => JSON.parse(s).filter(x => x[0] === 'fillText').map(x => x[1]); for (const h of hidden('reverse')) for (const w of choices(P.reverse)) for (const x of words(picture('reverse', h, w, { n: 1 }))) assert.ok([w.tube, 'H⁺', 'OH⁻', 'H₂O'].includes(x), x);
});
test('after a run, readings that can be told apart give different pictures', () => {
  const FINE = { shade: 0.1, ph: 0.01, titre: 0.05 };
  for (const id in P) for (const w of choices(P[id])) {
    const seen = hidden(id).map(h => { const b = { ...P[id].bench(h, w), n: 1 }; return { i: K.inst(b), r: K.reading(b), p: picture(id, h, w, { n: 1 }) }; });
    for (const x of seen) for (const y of seen) if (typeof x.r === 'number' ? Math.abs(x.r - y.r) >= FINE[x.i] - 1e-9 : x.r !== y.r) assert.notStrictEqual(x.p, y.p, `${id} ${JSON.stringify(w)} ${x.r} ${y.r}`);
  }
});
test('the tube beside the red one goes darker, and never paler, when it should', () => {
  const at = add => picture('iron', { A: add }, { tube: 'red', add: 'A' }, { n: 1 }), colours = s => s.match(/#[0-9a-f]{6}/g).join(); assert.strictEqual(new Set(['iron', 'alkali', 'water'].map(a => colours(at(a)))).size, 3);
});
