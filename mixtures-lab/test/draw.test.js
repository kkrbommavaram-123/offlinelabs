const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const D = require('../src/draw.js');
const { PRACTICALS: P, letters } = require('../src/practicals.js');

function pen() {   // a canvas that only writes down what is asked of it
  const log = [], grad = { addColorStop: (...a) => log.push(['stop', ...a]) }, own = { measureText: s => ({ width: String(s).length * 8 }) };
  return { log, c: new Proxy(own, { get: (o, k) => (k in o ? o[k] : (...a) => { log.push([k, ...a]); return /Gradient/.test(k) ? grad : undefined; }), set: (o, k, v) => { log.push([k, v === grad ? 'gradient' : v]); return true; } }) };
}
const picture = (s, phase, q) => { const { c, log } = pen(); D.bench(c, D.TALL, Object.assign({}, s, { phase, q, tag: 'A' }), 1); return JSON.stringify(log); };

test('before a test starts, the bench gives nothing away about what is hidden', () => {
  const same = (list, name) => assert.strictEqual(new Set(list.map(s => picture(s, 'ready', 0))).size, 1, name);
  for (const t of K.TESTS) same(K.SAMPLES.map(sample => ({ kind: 'tell', sample, test: t })), 'tell ' + t);
  for (const look of K.LOOKS) same(K.SOLS.map(sol => ({ kind: 'sol', what: 'ready', sol, look })), 'sol ' + look);
  for (const kind of ['dyes', 'ions']) same(K.pairs(kind).flatMap(X => [80, 94].map(front => ({ kind, X, front, spray: 'bare', read: 'low' }))), kind);
  same(K.NEEDS.map(need => ({ kind: 'dialysis', need, water: 'fresh', n: 3, test: 'silver' })), 'dialysis'); same(Object.keys(K.AGENTS).map(agent => ({ kind: 'emulsion', agent, oil: 'mustard', speed: 1 })), 'emulsion');
  same([20, 30, 40, 50].map(best => ({ kind: 'water', best, dose: 30, step: 'stand', test: 'ntu' })), 'water');
});

test('two samples that give different results look different at the end', () => {
  for (const t of K.TESTS) for (const a of K.SAMPLES) for (const b of K.SAMPLES) if (K.see(a, t)[0] !== K.see(b, t)[0]) assert.notStrictEqual(picture({ kind: 'tell', sample: a, test: t }, 'done', 1), picture({ kind: 'tell', sample: b, test: t }, 'done', 1), `${t}: ${a} and ${b}`);
  const sol = what => picture({ kind: 'sol', what: 'ready', sol: what, look: 'drops' }, 'done', 1); assert.notStrictEqual(sol('aluminiumSol'), sol('gumSol'));
  const silver = n => picture({ kind: 'dialysis', need: 5, water: 'fresh', n, test: 'silver' }, 'done', 1).replace(/\d+ min/, ''); assert.notStrictEqual(silver(4), silver(5));
});

test('the instruments show the value that the marking uses', () => {
  for (let i = 1; i < 40; i++) {
    let a = i * 7919; const rnd = () => { a = (a * 16807) % 2147483647; return a / 2147483647; }, h = P.emulsion.make(rnd), w = P.water.make(rnd);
    for (const agent of ['nothing', ...letters(h)]) { const s = P.emulsion.bench(h, { agent, oil: 'castor' }); assert.ok(picture(s, 'done', 1).includes(`"${K.value(s).toFixed(1)} min"`)); }
    for (const dose of K.DOSES) { const s = P.water.bench(w, { dose, step: 'stand', test: 'ntu' }); assert.ok(picture(s, 'done', 1).includes(`"${K.value(s).toFixed(1)}"`)); }
  }
});
