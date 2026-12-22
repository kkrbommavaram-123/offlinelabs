// The motion is checked against conservation laws and against exact results from mechanics.
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a} is not ${b}`);
const free = over => K.system(Object.assign({ g: 9.81, L: 1, d: 0.025, rho: 7850, air: false, loss: 0 }, over));
const total = (S, q) => { const e = K.energy(S, q); return e.kinetic + e.height; };
const run = (S, q, time, each) => { for (let n = Math.round(time / K.STEP); n > 0; n--) { q = K.step(S, q); if (each) each(q); } return q; };
function exact(g, L, amp) {   // period at any amplitude, from the arithmetic-geometric mean
  let a = 1, b = Math.cos(amp / 2);
  while (a - b > 1e-14) [a, b] = [(a + b) / 2, Math.sqrt(a * b)];
  return 2 * Math.PI * Math.sqrt(L / g) / a;
}

test('energy is conserved for 10 minutes when nothing takes it away', () => {
  for (const amp of [5, 30, 90, 150]) for (const g of [1.35, 9.81, 24.79]) {
    const S = free({ g, L: 0.2 }), q = { th: amp * K.RAD, om: 0 }, E = total(S, q);
    run(S, q, 600, w => near(total(S, w) / E, 1, 1e-4, `energy at ${amp}°, g ${g}`));
  }
});
test('the period matches the exact result at every amplitude', () => {
  for (const amp of [1, 10, 30, 60, 120]) {
    const S = free({ d: 1e-4 });
    near(K.period(S, amp * K.RAD) / exact(9.81, 1, amp * K.RAD), 1, 1e-5, amp + '°');
  }
  near(exact(9.81, 1, 60 * K.RAD) / K.small(9.81, 1), 1.0732, 1e-4, 'the known 7.3% at 60°');
});
test('the size of the bob counts as it does for a solid ball', () => {
  const S = free({ L: 0.2, d: 0.1 });
  near(K.period(S, 0.01) / K.small(9.81, 0.2 + 0.4 * 0.05 ** 2 / 0.2), 1, 1e-4, 'compound pendulum');
});
test('mass drops out without air, and hardly matters with it', () => {
  const T = (rho, air) => K.period(K.system({ g: 9.81, L: 0.8, d: 0.025, rho, air }), 0.1);
  near(T(700, false), T(11340, false), 1e-9, 'no air');
  near(T(700, true) / T(11340, true), 1, 0.003, 'in air');
  assert.ok(T(700, true) > T(11340, true), 'air slows the light bob slightly');
});
test('air and support only take energy away, and a light bob stops sooner', () => {
  const left = rho => {
    const S = K.system({ g: 9.81, L: 0.8, d: 0.03, rho, loss: 0.004 }), q = { th: 0.15, om: 0 }, E = total(S, q);
    let was = E;
    return total(S, run(S, q, 120, w => { const e = total(S, w); assert.ok(e <= was + 1e-12); was = e; })) / E;
  };
  assert.ok(left(700) < left(11340) && left(11340) > 0.5);
});
test('a loss at the support alone halves A² in ln 2 ÷ loss', () => {
  near(K.halfTime(free({ loss: 0.01 }), 0.08), Math.log(2) / 0.01, 0.3, 'half time');
});
test('amplitude is recovered from any moment of the swing', () => {
  const S = free();
  run(S, { th: 0.5, om: 0 }, 3, q => near(K.amplitude(S, q), 0.5, 1e-5, 'amplitude'));
});

test('the best line through zero', () => assert.deepStrictEqual(K.fitZero([{ x: 1, y: 2 }, { x: 2, y: 4 }]), { m: 2, c: 0 }));
