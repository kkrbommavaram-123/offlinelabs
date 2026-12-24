// The air, the wind, the light and the soils. Run: node --test environ-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');

test('the humidity is close to the usual school table', () => {
  // Dry bulb, difference, humidity in %: a table for a hygrometer in moving air at sea level (WHRO, Virginia)
  [[20, 1, 91], [20, 5, 59], [22, 2, 83], [24, 4, 69], [26, 3, 78], [28, 6, 59], [30, 2, 86], [30, 8, 50], [30, 10, 39]].forEach(([d, x, rh]) => assert.ok(Math.abs(K.humidity(d, d - x) - rh) <= 1.5, `${d} ${x}: ${K.humidity(d, d - x)}`));
  for (const d of K.DRY) { assert.strictEqual(Math.round(K.humidity(d, d)), 100); K.DIFF.forEach((x, i) => { if (i) assert.ok(K.table(d, x) < K.table(d, x - 1)); assert.ok(K.table(d, x) > 20); }); }
});
test('the wet bulb is never warmer than the dry one, and follows from the humidity', () => {
  for (const t of [10, 20, 30, 40]) { let last = -99; for (const rh of [30, 50, 70, 100]) { const w = K.wetBulb(t, rh); assert.ok(w <= t + 1e-6 && w > last); assert.ok(Math.abs(K.humidity(t, w) - rh) < 0.01); last = w; } assert.ok(Math.abs(last - t) < 0.01); }
});
test('wind, light and soil', () => {
  assert.strictEqual(K.speed(60), 4); assert.strictEqual(K.range(78000), 1000); assert.strictEqual(K.range(2400), 100);
  assert.strictEqual(K.reading({ kind: 'air', what: 'light', light: 78000 }), 78); assert.strictEqual(K.reading({ kind: 'air', what: 'light', light: 2400 }), 24);
  assert.deepStrictEqual(K.SOILS.map(type => K.reading({ kind: 'soil', what: 'roll', type })), ['crumbles', 'cracks', 'ring']);
  assert.ok(K.SEE.lake > K.SEE.pond && K.SEE.pond > K.SEE.river);
  assert.ok(K.near('temp', 30, 30) && !K.near('temp', 29.5, 30) && !K.near('turns', 61, 60) && K.near('light', 61, 60) && K.near('mass', 16.35, 16.3) && !K.near('mass', 16.4, 16.3));
});
