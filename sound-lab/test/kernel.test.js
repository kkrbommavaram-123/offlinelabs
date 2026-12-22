// The sound is checked against known values for air, against energy, and against a direct integration of the wave equation.
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a} is not ${b}`);
const tube = over => K.tube(Object.assign({ d: 0.03, t: 25 }, over));

test('the speed of sound has its known values', () => {
  near(K.dry(0), 331.3, 0.1, '0 °C'); near(K.dry(20), 343.2, 0.2, '20 °C');
  for (const t of [0, 10, 20, 30, 40]) { const more = K.air(t).c / K.dry(t) - 1; assert.ok(more > 0 && more < 0.013, 'damp air is slightly faster: ' + more); }
  near(K.air(20).c, 344.4, 0.4, 'damp air at 20 °C');
  near(K.air(20).rho, 1.194, 0.005, 'density'); near(K.air(20).eta, 1.81e-5, 2e-7, 'viscosity');
});
test('without losses in the tube, no energy stays in it', () => {
  const S = tube({ loss: false });
  for (const L of [0.05, 0.2, 0.5, 0.9]) near(K.column(S, 440, L)[0], 0, 1e-9, 'power into the tube at ' + L);
});
test('with losses, energy only flows from the source into the tube and out to the room', () => {
  for (const d of [0.02, 0.04, 0.06]) for (const f of [80, 256, 512, 1200]) {
    const S = tube({ d });
    assert.ok(K.mouth(S, f).back < 1 && K.opening(S, f)[0] > 0);
    for (let L = 0.03; L < 1.08; L += 0.01) assert.ok(K.column(S, f, L)[0] > 0, `d ${d} f ${f} L ${L}`);
  }
});
test('the open end sends out the power of a small source: (ka)²/4', () => {
  const S = tube(), q = 2 * Math.PI * 200 / S.c * S.r;
  near(K.opening(S, 200)[0] / (q * q / 4), 1, 0.03, 'radiated power');
  near(K.mouth(S, 200).extra / S.r, 0.6133, 0.001, 'end correction of a pipe with a thin wall');
});
test('the column agrees with a step by step integration of the wave equation', () => {
  const S = tube(), f = 512, L = 0.37, k = K.wave(S, f), h = L / 4000, mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
  const D = mul([0, -1], k), rate = y => [...mul(D, [y[2], y[3]]), ...mul(D, [y[0], y[1]])];   // pressure and flow, from the water up
  let y = [1, 0, 0, 0];
  const go = (y, r, s) => y.map((v, i) => v + r[i] * s);
  for (let i = 0; i < 4000; i++) { const a = rate(y), b = rate(go(y, a, h / 2)), c = rate(go(y, b, h / 2)), d = rate(go(y, c, h)); y = y.map((v, j) => v + h / 6 * (a[j] + 2 * b[j] + 2 * c[j] + d[j])); }
  const q = y[2] ** 2 + y[3] ** 2, z = [(y[0] * y[2] + y[1] * y[3]) / q, (y[1] * y[2] - y[0] * y[3]) / q], w = K.column(S, f, L);
  near(Math.abs(z[0]), Math.abs(w[0]), 1e-6, 'real part'); near(Math.abs(z[1]), Math.abs(w[1]), 1e-6, 'imaginary part');
});
test('loud places are half a wave apart, and the first is a quarter wave less the end correction', () => {
  for (const f of [256, 384, 512]) for (const t of [5, 25, 40]) {
    const S = tube({ t }), a = K.place(S, f, 1), b = K.place(S, f, 2);
    near(2 * f * (b - a) / S.c, 1, 0.006, `speed at ${f} Hz, ${t} °C`);
    near((b - 3 * a) / 2 / S.d, 0.3, 0.03, 'end correction ÷ diameter');
  }
});
test('loud places really are the loudest, and stand out', () => {
  const S = tube();
  for (const n of [1, 2]) { const L = K.place(S, 512, n), top = K.level(S, 512, L); for (const x of [-0.05, -0.002, 0.002, 0.05]) assert.ok(K.level(S, 512, L + x) < top - (Math.abs(x) > 0.01 ? 15 : 0.5), 'at ' + x); assert.ok(top > 65 && top < 95, 'level ' + top); }
  near(K.level(S, 512, 0.16, 0), K.ROOM, 1e-9, 'silence');
});
test('a closed tube plays 1, 3, 5, 7 times its lowest note', () => {
  const S = tube(), one = K.note(S, 0.6, 1);
  [2, 3, 4].forEach(n => near(K.note(S, 0.6, n) / one, 2 * n - 1, 0.05 * n, 'note ' + n));
});
