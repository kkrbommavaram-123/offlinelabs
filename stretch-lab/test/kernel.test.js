// The laws against hand calculations and against a second way of working them out. Run: node --test stretch-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const near = (a, b, d, what) => assert.ok(Math.abs(a - b) <= d, `${what}: ${a} is not ${b}`);
const rule = over => ({ kind: 'end', M: 200, b: 28, d: 6, L: 70, Y: 11, rho: 700, lie: 'flat', z: 3, ...over });

test('wire: 3 kg stretch 2.5 m of steel wire of 0.5 mm by 1.87 mm, in SI units too', () => {
  const s = { M: 3, L: 2.5, d: 0.5, Y: 200 }, A = Math.PI * 0.00025 ** 2, F = 29.4; near(K.stretch(s), F * 2.5 / (A * 200e9) * 1000, 1e-9, 'stretch'); near(K.stretch(s), 1.872, 0.001, 'by hand');
  near(K.stress(s), F / A / 1e6, 1e-9, 'stress'); near(K.stress(s) / K.strain(s) / 1000, 200, 1e-9, 'stress ÷ strain'); near(K.stretch({ ...s, d: 1 }), K.stretch(s) / 4, 1e-12, 'twice as thick'); near(K.stretch({ ...s, L: 5 }), 2 * K.stretch(s), 1e-12, 'twice as long');
});
test('spirit level: it lies level when the screw has gone up as far as the wire has stretched', () => { const s = { M: 2, L: 2, d: 0.6, Y: 100, x0: 1.2, m: 0 }; assert.ok(!K.level(s)); s.m = 1.2; assert.ok(!K.level(s)); assert.ok(K.off(s) < 0); s.m = 1.2 + K.stretch(s); assert.ok(K.level(s)); s.m += 0.02; assert.ok(!K.level(s)); });
test('rule: the end sinks by W L³ ÷ 3YI and the middle by W L³ ÷ 48YI', () => {
  const I = 0.028 * 0.006 ** 3 / 12; near(K.sag(rule()), 1.96 * 0.343 / (3 * 11e9 * I) * 100, 1e-9, 'end'); near(K.sag(rule({ kind: 'middle' })), K.sag(rule()) / 16, 1e-12, 'middle');
  near(K.sag(rule({ L: 35 })), K.sag(rule()) / 8, 1e-12, 'half as long'); near(K.sag(rule({ d: 3 })), 8 * K.sag(rule()), 1e-9, 'half as thick'); near(K.sag(rule()) / K.sag(rule({ lie: 'edge' })), (28 / 6) ** 2, 1e-9, 'on its edge');
});
/* A second way: the bending moment is added up in small steps from the clamp, or from the middle, where the rule lies level.
   w: the weight of 1 m of the rule in N; W: the load in N; P: the push of one knife edge; a: the part that stands out behind it, in m */
function summed(s) {
  const n = 20000, YI = K.stiff(s), L = s.L / 100, w = s.rho * s.b * s.d * 1e-6 * 9.8, W = s.M / 1000 * 9.8, end = s.kind === 'end', long = end ? L : L / 2, a = end ? 0 : (1 - L) / 2, P = W / 2 + w / 2, h = long / n; let slope = 0, y = 0;
  for (let i = 0; i < n; i++) { const r = long - (i + 0.5) * h, m = end ? W * r + w * r * r / 2 : P * r - w * (r + a) ** 2 / 2; const next = slope + m / YI * h; y += (slope + next) / 2 * h; slope = next; } return y * 100;
}
test('rule: the load and its own weight together, added up in small steps', () => { for (const s of [rule(), rule({ M: 0 }), rule({ M: 0, L: 40, Y: 200, rho: 7850 }), rule({ kind: 'middle', L: 90, d: 4.2 }), rule({ kind: 'middle', L: 90, d: 4.2, M: 0 }), rule({ kind: 'middle', L: 40, M: 0 })]) near(summed(s), K.sag(s) + K.own(s), 1e-4, `${s.kind} ${s.L} ${s.M}`); });
test('rule: the drawn shape is 0 at the supports, 1 under the load, and never higher in between', () => {
  const e = rule(), m = rule({ kind: 'middle', L: 80 }); assert.strictEqual(K.shape(e, 0), 0); near(K.shape(e, 70), 1, 1e-12, 'end'); near(K.shape(m, 0), 0, 1e-12, 'left'); near(K.shape(m, 80), 0, 1e-12, 'right'); near(K.shape(m, 40), 1, 1e-12, 'middle'); near(K.shape(m, 20), K.shape(m, 60), 1e-12, 'both sides alike'); assert.ok(K.shape(m, -10) < 0 && K.shape(m, 90) < 0);
  for (let x = 1; x < 70; x++) assert.ok(K.shape(e, x) > K.shape(e, x - 1) && K.shape(e, x) < 1);
});
test('the best lines go through points that lie on one', () => { near(K.fitZero([1, 2, 5].map(x => ({ x, y: 3 * x }))).m, 3, 1e-12, 'm'); const L = K.fit([1, 2, 5].map(x => ({ x, y: 3 * x - 4 }))); near(L.m, 3, 1e-12, 'm'); near(L.c, -4, 1e-12, 'c'); });
