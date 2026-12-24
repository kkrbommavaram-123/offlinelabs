// The pictures: nothing hidden shows before a test, different results look different, and the instruments show the marked value.
// Run: node --test crystals-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const D = require('../src/draw.js');
const { PRACTICALS: P } = require('../src/practicals.js');

function pen() {   // a canvas that only writes down what is asked of it
  const log = [], grad = { addColorStop: (...a) => log.push(['stop', ...a]) }, own = { measureText: s => ({ width: String(s).length * 8 }) };
  return { log, c: new Proxy(own, { get: (o, k) => (k in o ? o[k] : (...a) => { log.push([k, ...a]); return /Gradient/.test(k) ? grad : undefined; }), set: (o, k, v) => { log.push([k, v === grad ? 'gradient' : v]); return true; } }) };
}
const picture = (s, phase, q, scene = D.TALL) => { const { c, log } = pen(); D.bench(c, scene, Object.assign({}, s, { phase, q, tag: 'A' }), 1); return JSON.stringify(log); };
const seeded = a => () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
function all(p, h) { const go = w => { const next = p.fields(h, w).find(([f]) => !(f in w)); return next ? next[1].flatMap(v => go(Object.assign({}, w, { [next[0]]: v }))) : [w]; }; return go({}); }

test('before a test starts, the bench gives nothing away about what is hidden', () => {
  // What the student is told: the acid's strength, the kind of sample, the double salt and the mass of the first solid
  const told = { excess: h => h.c, clean: h => h.what.split('-')[0], double: h => h.salt + h.size, oxalate: h => h.m };
  for (const id in P) {
    const seen = {};
    for (let i = 1; i < 150; i++) { const h = P[id].make(seeded(i * 7919)); for (const w of all(P[id], h)) { const key = JSON.stringify([told[id] ? told[id](h) : '', w]); (seen[key] = seen[key] || new Set()).add(picture(P[id].bench(h, w), 'ready', 0)); } }
    for (const key in seen) assert.strictEqual(seen[key].size, 1, id + ' ' + key);
  }
});

test('two samples that give different results look different at the end', () => {
  for (const id in P) for (let i = 1; i < 40; i++) {
    const a = P[id].make(seeded(i * 7919)), b = P[id].make(seeded(i * 104729)); if (id === 'clean' && a.what.split('-')[0] !== b.what.split('-')[0]) continue; if (id === 'double' && a.salt !== b.salt) continue;
    for (const w of all(P[id], a)) { const s = P[id].bench(a, w), z = P[id].bench(b, w), end = x => (K.unit(x) ? K.value(x).toFixed(2) : [...K.truths(x)].join()); if (end(s) !== end(z)) assert.notStrictEqual(picture(s, 'done', 1), picture(z, 'done', 1), id + JSON.stringify([a, b, w])); }
  }
});

test('the balance shows the value that the marking uses, and every bench can be drawn at any time', () => {
  for (const id in P) for (let i = 1; i < 12; i++) {
    const h = P[id].make(seeded(i * 7919));
    for (const w of all(P[id], h)) { const s = P[id].bench(h, w); if (K.unit(s) === 'g') assert.ok(picture(s, 'done', 1).includes(`"${K.value(s).toFixed(2)}"`), id + JSON.stringify(w)); for (const q of [0.05, 0.5, 0.95]) assert.ok(!/NaN(?!O₃)|undefined|null/.test(picture(s, 'running', q, D.WIDE)), id); }
  }
});
