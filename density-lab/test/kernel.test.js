// The laws against hand calculations. Run: node --test density-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const near = (a, b, d, what) => assert.ok(Math.abs(a - b) <= d, `${what}: ${a} is not ${b}`);

test('balance: the cylinder and the liquid together, and a block from its sides', () => {
  assert.strictEqual(K.mass({ kind: 'liquid', empty: 82.4, rho: 0.79, V: 50 }), 121.9); assert.strictEqual(K.mass({ kind: 'liquid', empty: 82.4, rho: 1.26, V: 0 }), 82.4);
  near(K.room({ l: 5, b: 4, h: 2 }), 40, 1e-12, 'volume'); assert.strictEqual(K.mass({ kind: 'solid', rho: 2.7, l: 5, b: 4, h: 2 }), 108);
});
test('five bounces: mean, spread and half of the spread', () => { const q = [31, 34, 29, 33, 32]; near(K.mean(q), 31.8, 1e-12, 'mean'); assert.strictEqual(K.spread(q), 5); assert.strictEqual(K.half(q), 2.5); });
test('a bounce stays within the scatter and is a whole number of cm', () => { for (const n of [-1, -0.5, 0, 0.5, 1]) { const [v] = K.tops(0.6, 100, [n]); assert.ok(Number.isInteger(v)); near(v, 60, K.SCATTER, 'top'); } });
test('the two lines pass through every bar, and touch one each', () => {
  const p = [{ x: 40, y: 22, d: 2 }, { x: 80, y: 41, d: 3 }, { x: 120, y: 61, d: 2 }], L = K.limits(p); near(L.steep, 63 / 120, 1e-12, 'steep'); near(L.flat, 20 / 40, 1e-12, 'flat');
  for (const m of [L.steep, L.flat]) for (const q of p) assert.ok(Math.abs(m * q.x - q.y) <= q.d + 1e-9);
  const bad = K.limits([{ x: 40, y: 30, d: 1 }, { x: 80, y: 40, d: 1 }]); assert.ok(bad.steep < bad.flat, 'no line passes through both bars');
});
test('the best lines go through points that lie on one', () => { near(K.fitZero([1, 2, 5].map(x => ({ x, y: 3 * x }))).m, 3, 1e-12, 'm'); const L = K.fit([1, 2, 5].map(x => ({ x, y: 3 * x + 4 }))); near(L.m, 3, 1e-12, 'm'); near(L.c, 4, 1e-12, 'c'); });
