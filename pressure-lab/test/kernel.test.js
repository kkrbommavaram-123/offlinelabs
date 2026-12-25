// The laws against hand calculations and against a second way of working them out. Run: node --test pressure-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const near = (a, b, d, what) => assert.ok(Math.abs(a - b) <= d, `${what}: ${a} is not ${b}`);

test('pressure: 1 cm of water gives 98 Pa, 2 m give 19600 Pa, and salt water gives 1.15 times as much', () => { near(K.PA, 98, 1e-9, '1 cm'); near(K.push(1000, 200), 19600, 1e-9, '2 m'); near(K.push(1150, 200), 22540, 1e-9, 'salt water'); });
test('funnel: 20 cm under the surface of water the levels lie 20 cm apart, and above the surface they are equal', () => {
  const s = { P: 24, z: 4, rho: 1000, mid: 25 }, q = K.arms(s); near(q.b - q.a, 20, 1e-9, 'difference'); near((q.a + q.b) / 2, 25, 1e-9, 'middle'); const up = K.arms({ ...s, P: 2 }); assert.strictEqual(up.a, up.b);
});
test('U-tube: both columns press equally hard, no liquid is lost, and water rises as far as it sinks', () => {
  for (const rho of [780, 860, 940]) { const s = { V: 26, bore: 1.3, z: 20, rho }, q = K.columns(s); near(K.push(rho, q.L - q.A), K.push(1000, q.W - q.A), 1e-9, 'pressure'); near((q.L - q.A) * 1.3, 26, 1e-9, 'volume'); near((q.A + q.W) / 2, 20, 1e-9, 'water'); }
});
test("Hare's apparatus: the columns, the thinner air and Boyle's law fit together", () => {
  for (const [V, rho] of [[10, 1050], [35, 1150], [60, 1300], [60, 790]]) {
    const s = { V, one: 1000, rho }, q = K.climb(s), full = 101325, air = 500 + V - 0.3 * (q.one + q.two); near(K.push(1000, q.one), q.thin, 1e-6, 'water'); near(K.push(rho, q.two), q.thin, 1e-6, 'liquid'); near((full - q.thin) * air, full * 500, 1, 'P × V');
  }
  assert.strictEqual(Math.round(K.climb({ V: 0, one: 1000, rho: 1150 }).one * 1e6), 0);
});
test('jets: 15 cm under the surface water leaves at 1.71 m/s, and the middle hole of a can on the floor reaches furthest', () => {
  near(K.jet({ d: 15 }), 1.715, 0.001, 'speed'); const at = (d, up) => K.lands({ d, H: 30, up }); near(at(15, 0), 30, 1e-9, 'middle'); near(at(5, 0), at(25, 0), 1e-9, 'top and bottom hole'); assert.ok(at(10, 0) < 30 && at(20, 0) < 30); assert.ok(at(25, 20) > at(15, 20));
  // the same by small steps of time
  for (const [d, up] of [[5, 0], [15, 0], [20, 20]]) { let x = 0, y = 30 - d + up, v = 0; const u = K.jet({ d }) * 100, dt = 1e-5; while (y > 0) { v += 980 * dt; y -= v * dt; x += u * dt; } near(x, at(d, up), 0.02, `hole ${d}, stand ${up}`); }
  near(K.drop({ d: 15 }, K.lands({ d: 15, H: 30, up: 20 })), 35, 1e-9, 'the jet ends on the floor');
});
test('pipe: the same volume passes everywhere, and pressure and energy of motion add up to the same (Bernoulli)', () => {
  const s = { Q: 100, wide: 20, thin: 8, H0: 40 }, q = K.levels(s); near(q.v1, 0.3183, 1e-4, 'wide'); near(q.v2 / q.v1, (20 / 8) ** 2, 1e-9, 'areas'); near(q.v1 * Math.PI * 0.01 ** 2 * 1e6, 100, 1e-9, 'flow');
  for (const [H, v] of [[q.H1, q.v1], [q.H2, q.v2]]) near(1000 * 9.8 * H / 100 + 500 * v * v, 3920, 1e-6, 'sum'); near(q.H1 - q.H2, K.rate(s) * q.v2 ** 2, 1e-9, 'rate'); near(K.thrown({ ...s, u: q.H1 - q.H2 }), q.v2, 1e-9, 'back');
});
test('balls: they hang 6 cm apart in still air, come together when it blows, and never pass through each other', () => { assert.strictEqual(K.gap({ v: 0, m: 2.7 }), 6); let last = 6; for (let v = 0.5; v <= 6; v += 0.5) { const g = K.gap({ v, m: 2.7 }); assert.ok(g >= 0 && g <= last); assert.ok(K.gap({ v, m: 8 }) >= g); last = g; } assert.strictEqual(last, 0); near(K.blow(2), 2.4, 1e-9, '½ρv²'); });
test('the best line through zero goes through points that lie on one', () => near(K.fitZero([1, 2, 5].map(x => ({ x, y: 3 * x }))).m, 3, 1e-12, 'm'));
