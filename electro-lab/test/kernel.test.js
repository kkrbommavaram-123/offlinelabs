const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js');
const near = (a, b, d, m) => assert.ok(Math.abs(a - b) <= d, `${m || ''} ${a} is not ${b}`);
const B = o => E.bench(o);

test('cell: zinc and copper give 1.10 V, and Nernst moves it by 30 mV for ten times', () => {
  near(K.voltage(B({})), 1.10, 1e-9); near(K.voltage(B({ cl: 0.1 })) - 1.10, 0.0296, 1e-4); near(K.voltage(B({ cr: 0.1 })) - 1.10, -0.0296, 1e-4); near(K.voltage(B({ cl: 0.01, cr: 0.01 })), 1.10, 1e-9);
  near(K.voltage(B({ left: 'iron' })), 0.78, 1e-9); near(K.voltage(B({ right: 'silver' })), 1.56, 1e-9); near(K.voltage(B({ right: 'silver', cr: 0.1 })) - 1.56, -0.0592, 1e-4, 'silver ions count twice'); assert.strictEqual(K.voltage(B({ bridge: false })), 0);
});
test('plate: Faraday', () => {
  near(K.plated(B({ kind: 'plate' }), 96485), 31.775, 1e-3); near(K.plated(B({ kind: 'plate', metal: 'silver', amps: 2 }), 1800), 4.025, 0.001); near(K.eq('zinc'), 32.69, 0.001);
  near(K.plated(B({ kind: 'plate', amps: 2 }), 300), K.plated(B({ kind: 'plate', amps: 1 }), 600), 1e-12, 'twice the current in half the time');
});
test('water: twice as much hydrogen as oxygen, and no gas without ions', () => {
  const s = B({ kind: 'water' }); near(K.molar(20), 24055, 1); near(K.molar(0), 22414, 1); near(K.hydrogen(s, 600), 74.8, 0.1); near(K.hydrogen(s, 300) / K.other(s, 300), 2, 1e-9);
  assert.strictEqual(K.hydrogen(B({ kind: 'water', liquid: 'sugar' }), 600), 0); assert.ok(K.hydrogen(B({ kind: 'water', liquid: 'pure' }), 600) < 0.2); assert.ok(K.hydrogen(s, K.limit(s)) <= K.TUBE + 1e-6);
});
test('distilling: a level part, a jump at the amount of the first liquid, then 100 °C', () => {
  for (const first in K.BOIL) { const s = B({ kind: 'distil', first, part: 20 }), at = v => K.vapour(s, K.WARM + v / K.PACE); near(at(1), K.BOIL[first], 0.7); near(at(17), K.BOIL[first], 0.8); near(at(20), (K.BOIL[first] + 100) / 2, 1); near(at(23), 100, 0.3); near(K.collected(s, 1e6), 45, 1e-9); for (let t = 0; t < 1600; t += 5) assert.ok(K.vapour(s, t + 5) >= K.vapour(s, t) - 0.05); }
});
test('crystals: the solubility table is met, and more salt crystallises at a higher temperature', () => {
  for (const salt in K.TABLE) { K.TABLE[salt].forEach((v, i) => near(K.solves(salt, Math.min(i * 10, 89.999)), v, 0.01)); for (let t = 0; t < 89; t++) assert.ok(K.solves(salt, t + 1) > K.solves(salt, t)); }
  near(K.begins('nitrate', 110), 60, 0.01); near(K.begins('nitrate', 31.6), 20, 0.01); assert.strictEqual(K.begins('sodium', 30), null);
  for (const mass of E.MASSES) { const s = B({ kind: 'crystal', mass }), t = K.startAt(s); assert.ok(t < K.limit(s)); near(K.crystals(s, t), 0, 1e-6); assert.ok(K.crystals(s, t + 5) > 0); near(K.solves('nitrate', K.tubeT(t)), mass * 10, 0.01); }
  assert.strictEqual(K.startAt(B({ kind: 'crystal', salt: 'sodium', mass: 3 })), Infinity);
});
test('lines: the jump and the smooth line', () => {
  const j = K.fitStep([[5, 78], [10, 78.2], [15, 78], [20, 78.5], [24, 100], [30, 100]].map(([x, y]) => ({ x, y }))); near(j.x, 22, 1e-9); near(j.y, 78.18, 0.01);
  const f = K.smooth([[18.7, 30], [32.5, 50], [43, 70], [51.9, 90], [60, 110], [67.3, 130]].map(([x, y]) => ({ x, y }))); near(f(60), 110, 1e-9); near(f(20), 31.6, 1.2); near(f(55), 97.3, 1); near(f(30), 45.8, 1);
});
