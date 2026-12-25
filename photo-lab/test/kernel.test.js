// The laws against hand calculations. Run: node --test photo-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const near = (a, b, d, what) => assert.ok(Math.abs(a - b) <= d, `${what}: ${a} is not ${b}`);
const plate = (mat, lamp, more) => ({ phi: K.METAL[mat], lamp, charge: -1, pane: false, bright: 100, ...more });

test('photons: energy, frequency and h ÷ e belong together', () => {
  near(K.energy(500), 2.48, 0.005, '500 nm'); near(K.energy(254), 4.88, 0.005, '254 nm'); near(K.wave(500), 5.996, 0.001, 'f of 500 nm');
  for (const nm of K.LINES) near(K.wave(nm) * K.HE, K.energy(nm), 1e-4, 'h f in eV'); near(K.HE * 1.602177, 0.662607, 1e-5, 'h from h ÷ e');
});
test('electroscope: which lamp frees electrons from which metal', () => {
  const falls = mat => K.LAMPS.filter(n => K.falls(plate(mat, n)));
  assert.deepStrictEqual(['magnesium', 'zinc', 'copper', 'gold'].map(falls), [[310, 280, 254], [280, 254], [254], []]);
  for (const mat in K.METAL) for (const bright of [20, 100]) assert.ok(!K.falls(plate(mat, 'white', { bright })), 'white light does nothing');
});
test('electroscope: a positive plate keeps its charge, and window glass stops short ultraviolet only', () => {
  assert.ok(K.frees(plate('zinc', 254, { charge: 1 }))); assert.ok(!K.falls(plate('zinc', 254, { charge: 1 }))); assert.ok(!K.falls(plate('zinc', 254, { pane: true }))); assert.ok(K.through(plate('zinc', 365, { pane: true })));
  assert.strictEqual(K.charge(plate('zinc', 365), 100), 1); near(K.charge(plate('zinc', 254), K.TAU), Math.exp(-1), 1e-12, 'a third is left'); assert.ok(K.charge(plate('zinc', 254, { bright: 40 }), 2) > K.charge(plate('zinc', 254), 2), 'a weaker lamp needs longer');
});
test('photocell: the brightness changes the current, never the stopping voltage', () => {
  const s = { kind: 'cell', phi: 2.1, lam: 405, V: 0, bright: 100, full: 20 }; near(K.stop(s), 0.961, 0.001, 'Vs'); assert.strictEqual(K.meter(s), 20); assert.strictEqual(K.meter({ ...s, bright: 50 }), 10);
  for (const bright of [20, 60, 100]) { assert.strictEqual(K.meter({ ...s, bright, V: 0.97 }), 0); assert.ok(K.meter({ ...s, bright, V: 0.9 }) > 0); }
  let last = 99; for (let V = 0; V < 1; V += 0.05) { const I = K.current({ ...s, V }); assert.ok(I < last || !I); last = I; } assert.strictEqual(K.current({ ...s, lam: K.RED }), 0, 'red light');
});
test('photocell: a quarter of the current at twice the distance, beside the dark current', () => { const I = d => K.meter({ kind: 'lamp', k: 1.2, dark: 0.6, d }); assert.strictEqual(I(20), 30.6); assert.strictEqual(I(40), 8.1); });
test('the best lines go through points that lie on one', () => { near(K.fitZero([1, 2, 5].map(x => ({ x, y: 3 * x }))).m, 3, 1e-12, 'm'); const L = K.fit([1, 2, 5].map(x => ({ x, y: 3 * x + 4 }))); near(L.m, 3, 1e-12, 'm'); near(L.c, 4, 1e-12, 'c'); });
