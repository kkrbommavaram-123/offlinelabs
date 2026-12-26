// The pictures. Run: node --test columns-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const D = require('../src/draw.js');
const { PRACTICALS: P } = require('../src/practicals.js');

function pen() {   // a canvas that only writes down what is asked of it
  const log = [], grad = { addColorStop: (...a) => log.push(['stop', ...a]) }, own = { measureText: s => ({ width: String(s).length * 8 }) };
  return { log, c: new Proxy(own, { get: (o, k) => (k in o ? o[k] : (...a) => { log.push([k, ...a]); return /Gradient/.test(k) ? grad : undefined; }), set: (o, k, v) => { log.push([k, v === grad ? 'gradient' : v]); return true; } }) };
}
const picture = (s, phase, q, g) => { const { c, log } = pen(); D.bench(c, g || D.TALL, Object.assign({}, s, { phase, q }), 1); return JSON.stringify(log); };
const some = id => Array.from({ length: 30 }, (_, i) => { let a = (i + 1) * 7919; return P[id].make(() => { a = (a * 16807) % 2147483647; return a / 2147483647; }); });

test('before a test starts, the bench gives nothing away about what is hidden', () => {
  const W = { tablet: { lamp: 'uv', read: 'low' }, solvent: { share: 20, read: 'low' }, order: { run: 'X', peak: 2 }, tubes: { tube: 4, look: 'weigh' }, watch: { time: 15, read: 'low' } };
  for (const id in P) for (const g of [D.TALL, D.WIDE]) assert.strictEqual(new Set(some(id).map(h => picture(P[id].bench(h, W[id]), 'ready', 0, g))).size, 1, id);
});

test('spots on a plate only show under the lamp or in iodine', () => {
  const s = { kind: 'tablet', X: ['caffeine', 'aspirin'], front: 86, read: 'low' }, spots = lamp => picture(Object.assign({ lamp }, s), 'done', 1).match(/"ellipse"/g); assert.strictEqual(spots('day'), null); assert.ok(spots('uv').length >= 12 && spots('iodine').length >= 12);
});

test('the balance shows the value that the marking uses, and the magnifier the numbers beside the reading', () => {
  for (const h of some('tubes')) for (const tube of K.TUBES) { const s = P.tubes.bench(h, { tube, look: 'weigh' }); assert.ok(picture(s, 'done', 1).includes(`"${K.value(s).toFixed(1)} mg"`)); }
  for (const id of ['tablet', 'solvent', 'order', 'watch']) for (const h of some(id)) for (const w of { tablet: [{ lamp: 'uv', read: 'high' }], solvent: [{ share: 40, read: 'high' }], order: [{ run: 'X', peak: 3 }], watch: [{ time: 10, read: 'low' }] }[id]) { const s = P[id].bench(h, w), five = Math.round(K.value(s) / 5) * 5; assert.ok(picture(s, 'done', 1).includes(`["fillText","${five}",`), `${id} ${five}`); }
});

test('plates that mean something else look different', () => {
  const lane = time => picture({ kind: 'watch', done: 20, share: 30, front: 88, time, read: 'lane' }, 'done', 1).replace(/\d+ min/, ''); assert.notStrictEqual(lane(15), lane(20)); assert.notStrictEqual(lane(0), lane(5));
});
