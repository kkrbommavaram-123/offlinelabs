// The scales, the curved glass, the film of oil and the squares against hand calculations and against a second way to find them. Run: node --test callipers-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const near = (a, b, d, what) => assert.ok(Math.abs(a - b) <= d, `${what}: ${a} is not ${b}`);

test('vernier: the line that is named is the one that stands closest to a line of the main scale, for every opening', () => {
  for (let n = 0; n <= 1200; n++) {   // ten steps of the vernier are 0.9 cm long
    const v = n / 100, p = K.parts(v, 0.1), off = i => { const x = (v + i * 0.09) / 0.1; return Math.abs(x - Math.round(x)); };
    let best = 0; for (let i = 1; i < 10; i++) if (off(i) < off(best)) best = i;
    assert.strictEqual(p.line, best, `${v} cm`); assert.ok(p.main <= v + 1e-9 && p.main > v - 0.1, `${v} cm`); near(K.joined(p.main, p.line), v, 1e-9, 'sum');
  }
  assert.deepStrictEqual(K.parts(2.37, 0.1), { main: 2.3, line: 7 }); assert.deepStrictEqual(K.parts(-0.03, 0.1), { main: -0.1, line: 7 });
});
test('screw: one turn is 100 lines at 1 mm, or 50 lines at 0.5 mm', () => {
  assert.deepStrictEqual(K.parts(2.45, 1), { main: 2, line: 45 }); assert.deepStrictEqual(K.parts(1.82, 0.5), { main: 1.5, line: 32 }); assert.deepStrictEqual(K.parts(1.49, 0.5), { main: 1, line: 49 }); assert.deepStrictEqual(K.parts(-0.04, 1), { main: -1, line: 96 });
  for (const step of [0.5, 1]) for (let n = 0; n <= 1000; n++) { const p = K.parts(n / 100, step); near(K.joined(p.main, p.line), n / 100, 1e-9, 'sum'); assert.ok(p.line >= 0 && p.line < step * 100); }
});
test('spherometer: three legs that stand on a real ball give the height, and the formula gives the radius back', () => {
  for (const [R, side] of [[20, 5], [15, 5.4], [30, 4.2]]) {
    const legs = [0, 1, 2].map(i => { const q = i * 2 * Math.PI / 3, r = side / Math.sqrt(3), x = r * Math.cos(q), y = r * Math.sin(q); return [x, y, Math.sqrt(R * R - x * x - y * y)]; });
    near(Math.hypot(...legs[0].map((v, i) => v - legs[1][i])), side, 1e-9, 'side'); near(K.rise(R, side), 10 * (R - legs[0][2]), 1e-9, 'height'); near(K.radius(K.rise(R, side), side), R, 1e-9, 'radius');
  }
  near(K.rise(20, 5), 2.094, 0.001, 'R = 20 cm, l = 5 cm');
});
test('oil: 0.1 mm³ on 50000 mm² is 2 nm thick, and the film holds as much as the drop', () => {
  near(0.1 / 50000 * 1e6, 2, 1e-12, 'by hand'); near(K.drop(0.5), 0.06545, 1e-5, 'drop of 0.5 mm'); const D = K.spread(0.5, 2); near(D, 20.4, 0.05, 'patch'); near(K.film(0.5, D), 2, 1e-9, 'film'); near(K.patch(D) * 2e-6, K.drop(0.5), 1e-9, 'volume'); near(K.spread(1, 2) / K.spread(0.5, 2), 2 ** 1.5, 1e-9, 'a drop twice as wide');
});
test('cylinder: 2 cm wide and 5 cm long is 15.7 cm³', () => near(K.tube(2, 5), 15.708, 0.001, 'volume'));
test('squares: the area is the same when fine squares are added up, and a disc is counted right', () => {
  for (const s of [{ r: 2.8, a: [0.13, 0.06, 0.03], p: [0.5, 2, 4], x: 4.4, y: 3.5 }, { r: 2.7, a: [0, 0, 0], p: [0, 0, 0], x: 4.5, y: 3.5 }]) near(K.cover(s, 0.5, 40).reduce((a, b) => a + b, 0) / 4, K.area(s), 0.02, 'area');
  const list = K.cover({ r: 2, a: [0, 0, 0], p: [0, 0, 0], x: 4, y: 3 }), q = K.count(list); assert.strictEqual(q.whole, 4); assert.strictEqual(q.half, 8);   // round a corner of the paper: 4 whole squares, 8 with 0.91 or 0.55
});
