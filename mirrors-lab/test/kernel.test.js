// The laws against hand calculations and against rays that are traced step by step. Run: node --test mirrors-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const O = require('../../optics-lab/src/kernel.js');   // traces rays through real curved surfaces
const near = (a, b, d, what) => assert.ok(Math.abs(a - b) <= d, `${what}: ${a} is not ${b}`);

test('plane mirror: 5 cm in front and 5 cm beside give 45°, and the reflected rays meet as far behind the mirror', () => {
  near(K.meets({ x: 5, d: 5 }), 45, 1e-9, 'angle'); for (const x of [2, 6, 10]) near(x / Math.tan(K.meets({ x, d: 4.3 }) * K.RAD), 4.3, 1e-9, 'image');
});
test('half-round block: glass with n = 1.5 bends 30° to 48.6°, and its critical angle is 41.8°', () => {
  near(K.leaves({ i: 30, n: 1.5 }), 48.59, 0.01, 'angle'); near(K.critical(1.5), 41.81, 0.01, 'critical angle'); near(K.critical(2.42), 24.41, 0.01, 'diamond'); assert.strictEqual(K.leaves({ i: 42, n: 1.5 }), null); assert.ok(K.leaves({ i: 41.8, n: 1.5 }) > 88);
  near(K.mirrored(0, 1.5), 0.04, 1e-9, '4% are reflected straight on'); assert.strictEqual(K.mirrored(50, 1.5), 1); for (const i of [10, 25, 40]) near(K.mirrored(i, 1.5), O.reflectance(1.5, 1, Math.cos(i * K.RAD)), 1e-9, 'the same as on the optical bench');
});
test('depth: 3 cm of glass with n = 1.5 look 2 cm deep, and one ray traced through the plate agrees', () => {
  const s = { kind: 'depth', k: 3, t: 1, n: 1.5, base: 2 }; near(K.target(s, 'dust') - K.target(s, 'cross'), 2, 1e-9, 'apparent depth'); near(K.target(s, 'dust') - 2, 3, 1e-9, 'real depth');
  const a = 0.5 * K.RAD, x = 3 * Math.tan(a), out = Math.asin(1.5 * Math.sin(a)); near(x / Math.tan(out), 2, 0.001, 'traced');
});
test('convex mirror: light that comes back along its way means that the image of the lens is at the centre of curvature', () => {
  const s = { kind: 'convex', u: 28, R: 24, gap: 0.5 }, v = K.behind(s); near(1 / 28 + 1 / v, 1 / 18, 1e-12, 'lens formula'); near(K.target(s, 'pin') - K.target(s, 'mirror'), 24.5, 1e-9, 'R and the gap of the pointers');
  const P = K.target(s, 'mirror') - K.LENS, h = 0.2, y = h * (v - P) / v, slope = -h / v, normal = y / 24;   // a ray through the lens at height h meets the mirror at y; its normal points away from the centre of curvature behind it
  near(-slope, normal, 1e-5, 'the ray runs along the normal');
});
test('concave lens: rays that run to a point 10 cm behind f = −20 cm meet at 20 cm, also when they are traced through real glass', () => {
  near(K.pushed({ u: 10, f: 20 }), 20, 1e-9, 'v'); assert.ok(K.pushed({ u: 25, f: 20 }) < 0, 'beyond the focal length there is no real image');
  const el = O.element('concaveLens', 20, O.GLASS.crown), h = 0.05, u = 10, d = { x: u, y: -h }, l = Math.hypot(d.x, d.y); let p = { x: -1, y: h * (1 + 1 / u) }, q = { x: d.x / l, y: d.y / l }, n = 1;
  for (const s of el.surfaces(O.D_LINE)) { const cx = s.x + s.R, ox = p.x - cx, b = ox * q.x + p.y * q.y, w = Math.sqrt(b * b - (ox * ox + p.y * p.y - s.R * s.R)), at = [-b - w, -b + w].map(t => ({ x: p.x + q.x * t, y: p.y + q.y * t })).sort((a, c) => Math.abs(a.x - s.x) - Math.abs(c.x - s.x))[0]; let N = { x: (at.x - cx) / s.R, y: at.y / s.R }; if (N.x * q.x + N.y * q.y > 0) N = { x: -N.x, y: -N.y }; q = O.refract(q, N, n / s.into); n = s.into; p = at; }
  near(p.x - p.y * q.x / q.y, 20, 0.3, 'traced');
});
test('liquid under a lens: the liquid is a hollow lens that weakens the glass lens', () => {
  near(K.alone(15.6), 15, 1e-9, 'glass lens'); const F = K.wetted(15, 1.33), f1 = K.alone(15); near(1 + 15 * (1 / f1 - 1 / F), 1.33, 1e-9, 'n'); near(F, K.join(f1, -15 / 0.33), 1e-9, 'both lenses together'); assert.ok(F > f1);
});
test('liquid in a mirror: a ray from the pin meets the mirror at right angles', () => {
  const s = { kind: 'pool', R: 28, d: 1, n: 1.33 }, h = K.target(s, 'wet'), a = 0.01, x = (h - s.d) * Math.tan(a), below = Math.asin(Math.sin(a) / 1.33); near(s.d + x / Math.tan(below), 28, 0.01, 'inside the liquid the ray comes from the centre of curvature'); near(K.target({ ...s, d: 0 }, 'wet'), 28 / 1.33, 1e-9, 'thin layer'); assert.strictEqual(K.target(s, 'dry'), 28);
});
test('two lenses: +20 cm twice give 10 cm, and +5 D with −3 D give 50 cm', () => { near(K.join(20, 20), 10, 1e-9, 'twice'); near(K.join(20, -100 / 3), 50, 1e-9, 'plus and minus'); near(K.target({ kind: 'pair', zero: 4, f: 20, g: 20 }), 14, 1e-9, 'place of the screen'); });
test('slit: 600 nm, 0.1 mm and 2 m give a bright middle of 24 mm between two dark places', () => {
  const s = { kind: 'slit', nm: 600, a: 0.1, D: 2, mid: 50 }; near(K.target(s, 'right') - K.target(s, 'left'), 24, 1e-9, 'width'); near(K.bright(0.1, 600, 2, 12), 0, 1e-9, 'dark'); assert.strictEqual(K.bright(0.1, 600, 2, 0), 1); near(K.bright(0.1, 600, 2, 17.16), 0.0472, 0.0005, 'the next bright place');
});
test('an image counts as sharp only near the right place', () => { const s = { kind: 'pair', zero: 4, f: 20, g: 20, at: { one: 14.1 } }; assert.ok(K.sharp(s)); s.at.one = 14.2; assert.ok(!K.sharp(s)); near(K.off(s), 0.2, 1e-9, 'how far'); assert.ok(!K.reachable({ ...s, f: 10, g: -10.1 }) && !K.reachable({ ...s, f: 60, g: -20 }), 'far away or virtual'); });
