// A careful student who finds the sharpest place and reads to the nearest division must get close to the true answer.
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js');
const { PRACTICALS: P, check } = E;
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const mm = x => Math.round(x * 10) / 10, half = x => Math.round(x * 2) / 2;

function readings(id, h, s) {
  const set = P[id].setup(h, s);
  if (set.scene === 'board') {
    const n = K.index(set.glass, K.SODIUM);
    return (id === 'slab' ? [20, 30, 40, 50, 60] : [38, 43, 48, 53, 58, 63]).map(i => (id === 'slab' ? [i, half(K.bend(i, n)), i] : [i, half(K.deviation(60, n, i))]));
  }
  const el = K.element(set.shape, set.f), v = u => K.sharpest(el, K.SODIUM, u, set.stop);
  if (id === 'focal') return [20, 25, 30].map(x => [x, mm(x + v(Infinity))]);
  return [1.6, 1.8, 2, 2.5, 3].map(q => Math.round(q * set.f)).map(u => (id === 'lens' ? [u, mm(u + v(u))] : [u, mm(v(u))]));
}

for (const id in P) test(id + ': careful work gives under 3% error', () => {
  for (let k = 0; k < 25; k++) {
    const h = P[id].make(rnd), rows = P[id].stages.map((_, s) => readings(id, h, s));
    const lines = rows.map((r, s) => {
      const pts = r.map((q, n) => P[id].point(q, s, n));
      if (P[id].line === 'slope') return K.fit(pts);
      return { m: 0, c: id === 'prism' ? Math.min(...pts.map(p => p.y)) : pts.reduce((a, p) => a + p.y, 0) / pts.length };
    });
    P[id].answers(h).forEach(a => assert.ok(Math.abs(a.from(lines) / a.value - 1) < 0.03, a.id + ' ' + a.from(lines) + ' vs ' + a.value));
    P[id].stages.forEach((_, s) => rows[s].forEach((q, n) => { const p = P[id].point(q, s, n), g = P[id].range(rows[s].map((w, j) => P[id].point(w, s, j))); assert.ok(p.x >= g.x0 && p.x <= g.x && p.y >= g.y0 && p.y <= g.y, id + ' point on the graph'); }));
  }
});

test('every sharp image a student needs fits on the 120 cm rail', () => {
  for (const id of ['lens', 'mirror']) for (const f of [10, 16]) {
    const el = K.element(id === 'lens' ? 'convexLens' : 'concaveMirror', f), u = 1.5 * f, v = K.sharpest(el, K.SODIUM, u, 3);
    assert.ok((id === 'lens' ? u + v : v) < 120);
  }
});

test('set-ups start out of line, and the check says which part to move', () => {
  for (const id in P) P[id].stages.forEach((_, s) => {
    const set = P[id].setup(P[id].make(rnd), s);
    assert.ok(check(set));
    if (set.scene === 'board') set.tilt = 0.3; else { set.height.opt = 0; assert.strictEqual(check(set), 'chkScreen'); set.height.scr = -0.1; }
    assert.strictEqual(check(set), null);
  });
});

test('the ray leaves every prism at all the angles the student is asked for', () => {
  for (let k = 0; k < 200; k++) {
    const set = P.prism.setup(P.prism.make(rnd), 0), n = K.index(set.glass, K.SODIUM);
    for (let i = 35; i <= 65; i += 5) assert.ok(K.deviation(60, n, i) > 0, 'n = ' + n + ', i = ' + i);
  }
});

test('a right calculation from any point on the line is accepted, a wrong one is not', () => {
  const line = { m: 0.04, c: 0.06 }, rings = [{ x: 0, y: 0.06 }, { x: 100, y: 4.06 }], pts = [{ x: 30, y: 1.26 }, { x: 110, y: 4.46 }];
  const low = E.fromZero(line, rings, pts), ok = m => E.agrees(m, [line.m, low.m], 0.015);
  assert.ok(Math.abs(low.m - 1.26 / 30) < 1e-12);
  assert.deepStrictEqual([0.04, 1.26 / 30, 4.06 / 100, 4.46 / 110, 0.045, 0.036].map(ok), [true, true, true, true, false, false]);
  assert.strictEqual(E.fromZero({ m: 2, c: 0 }, rings, pts).m, 2);
});
test('the focal length of a concave mirror may be typed with or without a minus sign, that of a convex lens only without', () => {
  const signed = Object.keys(E.PRACTICALS).flatMap(id => E.PRACTICALS[id].answers(E.PRACTICALS[id].make(() => 0.5)).filter(a => a.signed).map(a => id + ' ' + a.id));
  assert.deepStrictEqual(signed, ['focal fm', 'mirror f']);
  assert.deepStrictEqual(['-15', '15', '0', ''].map(v => E.number({ signed: true }, v)), [15, 15, 0, NaN]); assert.strictEqual(E.number({}, '-15'), -15, 'any other answer keeps its sign');
});
