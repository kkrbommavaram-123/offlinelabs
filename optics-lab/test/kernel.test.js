// Physics checks for the ray tracer. Run: node --test optics-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, (msg || '') + ' ' + a + ' vs ' + b);
const Y = K.D_LINE;

test('glass: the formula gives back n and the Abbe number', () => {
  for (const g of Object.values(K.GLASS)) {
    near(K.index(g, 587.6), g.nd, 1e-9);
    near((K.index(g, 587.6) - 1) / (K.index(g, 486.1) - K.index(g, 656.3)), g.V, 1e-6);
  }
});

test("refraction obeys Snell's law and reflection keeps the angle", () => {
  for (const i of [5, 30, 60, 85]) {
    const d = { x: Math.sin(i * K.RAD), y: -Math.cos(i * K.RAD) }, N = { x: 0, y: 1 };
    const t = K.refract(d, N, 1 / 1.5);
    near(Math.hypot(t.x, t.y), 1, 1e-12); near(1.5 * t.x, Math.sin(i * K.RAD), 1e-12);
    near(K.reflect(d, N).y, -d.y, 1e-12);
  }
  assert.strictEqual(K.refract({ x: Math.sin(0.8), y: -Math.cos(0.8) }, { x: 0, y: 1 }, 1.5), null, 'beyond the critical angle');
});

test('Fresnel: 4% at normal incidence on n = 1.5, all of it beyond the critical angle', () => {
  near(K.reflectance(1, 1.5, 1), 0.04, 1e-12);
  assert.strictEqual(K.reflectance(1.5, 1, 0.5), 1);
});

test('lenses and mirrors have the focal length they are made for', () => {
  for (const f of [8, 10, 15, 25]) for (const s of ['convexLens', 'concaveLens', 'concaveMirror', 'convexMirror']) {
    const v = K.paraxial(K.element(s, f), Y, Infinity);
    // A lens is measured from its middle; its principal planes are a little way off, so allow for its thickness.
    near(v, /^convexL|^concaveM/.test(s) ? f : -f, s.endsWith('Lens') ? 0.25 : 1e-3, s + f);
  }
});

test('1/v + 1/u = 1/f for rays near the axis, and the picture is v/u times as large and upside down', () => {
  for (const s of ['convexLens', 'concaveMirror']) for (const u of [20, 30, 60]) {
    const el = K.element(s, 12), v = K.paraxial(el, Y, u);
    near(1 / (1 / u + 1 / v), 12, 0.15);
    near(K.scale(el, Y, u, v), -v / u, 0.02);
  }
  near(K.paraxial(K.element('concaveMirror', 12), Y, 24), 24, 1e-3, 'object at the centre of curvature');
  assert.ok(K.paraxial(K.element('convexLens', 12), Y, 8) < 0, 'virtual image inside the focal length');
  assert.ok(K.paraxial(K.element('concaveLens', 12), Y, 30) < 0);
});

test('a parabola-free sphere: edge rays of a mirror cross the axis at R - R / (2 cos θ)', () => {
  const f = 10, r = K.ray(K.element('concaveMirror', f), Y, Infinity, 0, 2.5), th = Math.asin(2.5 / 20);
  near(-(r.p.x - r.p.y * r.d.x / r.d.y), 20 - 20 / (2 * Math.cos(th)), 1e-9);
});

test('aberrations: edge rays and blue light focus nearer, and a small opening is sharper', () => {
  const el = K.element('convexLens', 15);
  assert.ok(K.sharpest(el, Y, Infinity, 5) < K.paraxial(el, Y, Infinity) - 0.05);
  // Focal length differs between the F and C lines by f / V for a thin lens
  near(K.paraxial(el, 656.3, Infinity) - K.paraxial(el, 486.1, Infinity), 15 / 64.2, 0.01);
  const blur = D => Math.max(...K.spread(el, Y, 30, K.sharpest(el, Y, 30, D), D).map(Math.abs));
  assert.ok(blur(1.5) < blur(5) / 10);
});

const box = [{ x: -100, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 30 }, { x: -100, y: 30 }];
test('slab: the ray leaves parallel to how it came, shifted by t sin(i − r) / cos r', () => {
  for (const i of [15, 40, 65]) {
    const d = { x: Math.sin(i * K.RAD), y: Math.cos(i * K.RAD) }, t = K.through(box, 1.52, { x: -d.x * 50, y: -d.y * 50 }, d), r = K.bend(i, 1.52);
    near(t.exit.d.x, d.x, 1e-9); near(t.exit.angle, i, 1e-7);
    near(Math.abs(t.exit.p.x * d.y - t.exit.p.y * d.x), 30 * Math.sin((i - r) * K.RAD) / Math.cos(r * K.RAD), 1e-7);
    assert.ok(t.share > 0.75 && t.share < 1);
  }
});

test('prism: traced rays match the formula, and the least deviation is at the symmetrical ray', () => {
  const A = 60, n = 1.55, h = 100 * Math.cos(30 * K.RAD), poly = [{ x: 0, y: 0 }, { x: 50, y: h }, { x: -50, y: h }];
  const O = { x: -25, y: h / 2 };
  for (const i of [40, 50, 65]) {
    const a = (30 - i) * K.RAD, d = { x: Math.cos(a), y: Math.sin(a) };   // the left face's inward normal points 30° below the horizontal
    const t = K.through(poly, n, { x: O.x - 80 * d.x, y: O.y - 80 * d.y }, d);
    near((Math.atan2(t.exit.d.y, t.exit.d.x) - a) / K.RAD, K.deviation(A, n, i), 1e-7);
  }
  const D = K.leastDeviation(A, n), im = (A + D) / 2;
  near(K.deviation(A, n, im), D, 1e-9);
  assert.ok(K.deviation(A, n, im - 4) > D && K.deviation(A, n, im + 4) > D);
  near(K.indexFrom(A, D), n, 1e-12);
  assert.strictEqual(K.deviation(A, n, 20), null, 'total internal reflection');
});

test('the image of a far object is upside down, like that of a near one', () => {
  for (const s of ['convexLens', 'concaveMirror']) {
    const el = K.element(s, 15);
    assert.ok(K.scale(el, K.SODIUM, Infinity, K.sharpest(el, K.SODIUM, Infinity, 3)) < 0, s);
    assert.ok(K.scale(el, K.SODIUM, 40, K.sharpest(el, K.SODIUM, 40, 3)) < 0, s);
  }
});

test('edge light meets the axis nearer than middle light, by about one and a half times the shift of the sharpest picture', () => {
  for (const shape of ['convexLens', 'concaveMirror']) {
    const q = K.element(shape, 15), mid = K.paraxial(q, K.SODIUM, Infinity), edge = K.edge(q, K.SODIUM, Infinity, 5), best = K.sharpest(q, K.SODIUM, Infinity, 5);
    assert.ok(Math.abs((mid - edge) / (mid - best) - 1.5) < 0.05, shape + ' ' + (mid - edge) / (mid - best));   // third order theory: best focus is 2/3 of the way
    assert.ok(Math.abs(K.heightAt(q, K.ray(q, K.SODIUM, Infinity, 0, 2.5), edge)) < 1e-9);
  }
  const m = K.element('concaveMirror', 15), h = 2.5;   // exact for a spherical mirror: R - R / (2 cos i), sin i = h / R
  assert.ok(Math.abs(K.edge(m, K.SODIUM, Infinity, 5) - (30 - 15 / Math.sqrt(1 - (h / 30) ** 2))) < 1e-6);
});
