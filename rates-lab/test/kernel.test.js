// The chemistry against hand calculations and school results. Run: node --test rates-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const near = (a, b, share, what) => assert.ok(Math.abs(a / b - 1) <= share, `${what}: ${a} is not ${b}`);
const cross = (v, t, stock = 0.2) => ({ v, t, stock });

test('the cross: twice the thiosulfate is close to twice as fast', () => {
  near(K.crossTime(cross(50, 20)), 35, 0.02, '50 mL at 20 °C');
  near(K.crossTime(cross(20, 20)) / K.crossTime(cross(40, 20)), 2, 0.02, 'half the amount');
  for (const m of [cross(10, 15), cross(50, 28), cross(30, 40)]) { const e = K.crossTime(m); near(K.sulfur(m, e), K.CROSS.hide, 1e-9, 'sulfur at the end'); assert.ok(K.crossSeen(m, e) > 0.005 && K.crossSeen(m, e) < 0.015, 'the last trace of the cross'); assert.strictEqual(K.crossSeen(m, e * 1.07), 0, 'nothing left to wait for'); assert.ok(K.crossSeen(m, e * 0.5) > 0.35 && K.crossSeen(m, 0) === 1); }
  assert.ok(K.sulfur(cross(50, 20), 1e7) <= K.thio(cross(50, 20)) + 1e-12, 'no more sulfur than thiosulfate');
});
test('the cross: about twice as fast for every 10 °C', () => {
  for (const t of [15, 25, 35]) { const q = K.crossTime(cross(10, t)) / K.crossTime(cross(10, t + 10)); assert.ok(q > 1.7 && q < 2.3, t + ': ' + q); }
  const a = cross(10, 15), b = cross(10, 55); near(-Math.log(K.crossTime(b) / K.crossTime(a)) * -K.GAS_R / 1000 / (1 / 288.15 - 1 / 328.15) * -1, 52, 1e-6, 'Arrhenius');
});
test('the gas: the acid sets the end, the surface sets the speed', () => {
  const m = size => ({ size, c: 0.3, t: 20 });
  // 25 mL of 0.3 mol/L is 7.5 mmol of acid, which gives 3.75 mmol of gas, 24.05 L a mole at 20 °C
  near(K.gasEnd(m('small')), 3.75 * 24.055, 0.001, 'final volume'); assert.strictEqual(K.gasEnd(m('small')), K.gasEnd(m('large')));
  assert.ok(K.gasRate(m('small'), 0) > 1.9 * K.gasRate(m('medium'), 0) && K.gasRate(m('medium'), 0) > 1.9 * K.gasRate(m('large'), 0));
  near((K.gas(m('medium'), 30.001) - K.gas(m('medium'), 29.999)) / 0.002, K.gasRate(m('medium'), 30), 1e-5, 'the rate is the slope');
  near(K.gas(m('small'), 600), K.gasEnd(m('small')), 0.001, 'it stops when the acid is used up'); near(K.gasEnd({ c: 0.15, t: 20 }) * 2, K.gasEnd({ c: 0.3, t: 20 }), 1e-9, 'half the acid, half the gas');
});
test('the enzyme: best near 40 °C, slow in the cold, finished by heat', () => {
  const time = t => K.starchTime({ t }), best = K.starchBest(7);
  assert.ok(best > 38 && best < 43, 'best at ' + best); assert.ok(time(10) > 400 && time(10) < 600, 'at 10 °C: ' + time(10)); assert.ok(time(40) > 90 && time(40) < 150, 'at 40 °C: ' + time(40));
  assert.ok(time(20) > time(30) && time(30) > time(40) && time(45) > 1.3 * time(40)); assert.strictEqual(time(50), Infinity); assert.strictEqual(time(60), Infinity); assert.strictEqual(time(70), Infinity);
  for (const t of [10, 25, 40, 45]) near(K.starch({ t }, time(t)), K.ENZYME.left, 1e-6, 'starch left at ' + t);
  assert.ok(K.starch({ t: 70 }, 1e5) > 0.9, 'cooked amylase leaves the starch alone'); assert.ok(K.alive({ t: 20 }, 600) > 0.97, 'cold does not destroy it');
  // the same answer by adding up small steps
  for (const t of [30, 45]) { let s = 1; const m = { t }; for (let q = 0; q < time(t); q += 0.01) s -= s * K.starchK(m) * K.alive(m, q + 0.005) * 0.01; near(s, K.ENZYME.left, 0.01, 'step by step at ' + t); }
  near(K.acidity(7), Math.max(...[4, 5, 6, 6.5, 7, 7.5, 8, 9].map(K.acidity)), 1e-9, 'pH 7 is best'); assert.ok(K.starchTime({ t: 37, ph: 4 }) > 5 * K.starchTime({ t: 37, ph: 7 }));
});
