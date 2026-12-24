// The science of the seven benches against school results and hand calculations. Run: node --test catalyst-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const near = (a, b, share, what) => assert.ok(Math.abs(a / b - 1) <= share, `${what}: ${a} is not ${b}`);
const blue = (v, t = 25, c = 0.1) => ({ kind: 'blue', v, t, c, n: 1 });

test('iodide clock: the time follows from the rate constants, and goes with 1 / iodide', () => {
  // By hand, 25 mL at 25 °C: rate = (0.0115 + 0.17 × 0.1) × 0.02 × 0.05 = 2.85e-5 mol/L each second; 0.0005 mol/L of peroxide has to react
  near(K.blueTime(blue(25)), 0.0005 / 2.85e-5, 0.02, 'time'); near(K.blueTime(blue(5)) / K.blueTime(blue(25)), 5, 1e-9, 'a fifth of the iodide'); near(K.blueTime(blue(25, 25, 0.04)), K.blueTime(blue(10)), 1e-9, 'half as strong');
  // The same by small steps, with the peroxide getting less and the iodide coming back
  let p = 0.02, thio = 0.001, s = 0; while (thio > 0) { const r = 0.0285 * p * 0.05 * 0.001; p -= r; thio -= 2 * r; s += 0.001; } near(s, K.blueTime(blue(25)), 0.002, 'step by step');
  for (const t of [10, 20, 30]) { const q = K.blueTime(blue(10, t)) / K.blueTime(blue(10, t + 10)); assert.ok(q > 1.7 && q < 2.2, t + ': ' + q); }
});
test('iodate clock: close to the published school results', () => { for (const [v, s] of [[10, 86], [20, 41], [30, 26], [40, 19]]) near(K.flashTime({ v, f: 1 }), s, 0.09, v + ' mL'); });
test('the clock: early, in time and late', () => {
  const at = time => K.offTime({ ...blue(5), time: K.blueTime(blue(5)) + time }); assert.deepStrictEqual([at(-3), at(-0.2), at(0), at(5), at(6)], [-1, -1, 0, 0, 1]);
});
test('peroxide: a catalyst changes the speed, not the amount of gas, and is not used up', () => {
  const V = (k, s) => K.oxygen({ top: 80, k }, s); near(V(0.03, 3600), V(0.002, 3600), 0.002, 'the end'); assert.ok(V(0.03, 60) > 5 * V(0.002, 60)); assert.strictEqual(V(0, 3600), 0);
  for (const k of [0.03, 0.002, 0]) assert.strictEqual(K.reading({ kind: 'gas', see: 'mass', k, top: 80, n: 1 }), 0.5);
});
test('the balance loses the gas and nothing else', () => {
  const b = { kind: 'scale', start: 220, lost: 0.88, k: 0.7, from: 0, t: 10, n: 1 }; assert.strictEqual(K.reading({ ...b, t: 0 }), 220); near(220 - K.reading(b), 0.88, 0.012, 'loss'); near(0.88 / 44 * 100, 2, 1e-9, '2 g of calcium carbonate');
  assert.ok(K.loss(b, 1) > 0.4 * b.lost); assert.strictEqual(K.shown({ ...b, n: 0, from: 2, t: 4 }, 0), K.grams(b, 2)); assert.strictEqual(K.shown({ ...b, n: 0, from: 2, t: 4 }, 1), K.grams(b, 4));
});
test('catalase: boiling stops it, and the gas is oxygen', () => {
  const b = { kind: 'foam', per: 70, g: 0.5, see: 'foam', n: 1 }; assert.strictEqual(K.reading(b), 35); assert.strictEqual(K.reading({ ...b, boiled: true }), 0); assert.strictEqual(K.reading({ ...b, see: 'splint' }), 'flares'); assert.strictEqual(K.reading({ ...b, see: 'splint', boiled: true }), 'glows');
  assert.strictEqual(K.reading({ kind: 'discs', a: 2, n0: 6, n: 1 }), 12); assert.strictEqual(K.reading({ kind: 'discs', a: 2, n0: 6, boiled: true, n: 1 }), 0);
});
test('washing: the enzyme has a best temperature, soap alone is best at 50 °C; no powder has no mass', () => {
  for (const best of [40, 50, 60]) { const s = t => K.shade({ t, bio: true, best }), list = [20, 30, 40, 50, 60, 70, 80]; assert.strictEqual(list.reduce((a, t) => (s(t) < s(a) ? t : a)), best); near(s(best + 30 > 80 ? 80 : best + 30), K.shade({ t: best + 30 > 80 ? 80 : best + 30 }), 0.05, "destroyed by heat"); }
  // Warm water helps the soap a little. Above 50 °C it cooks the egg, so hotter is no better.
  for (let t = 20; t < 80; t += 10) assert.ok(t < 50 ? K.shade({ t }) > K.shade({ t: t + 10 }) : K.shade({ t }) < K.shade({ t: t + 10 }), t);
  assert.strictEqual(K.shown({ kind: 'gas', see: 'mass', k: 0, empty: true, n: 1 }), 0); assert.strictEqual(K.shown({ kind: 'gas', see: 'mass', k: 0, n: 1 }), 0.5);   // no powder, nothing to weigh
});
test('every instrument starts where it should', () => {
  for (const b of [{ kind: 'gas', see: 'hour', top: 80, k: 0.03 }, { kind: 'foam', see: 'foam', per: 10, g: 5 }, { kind: 'discs', a: 2, n0: 6 }]) assert.strictEqual(K.shown({ ...b, n: 0 }, 0), 0); assert.strictEqual(K.shown({ kind: 'wash', t: 50, bio: true, best: 50, n: 0 }, 0), 10);
});
