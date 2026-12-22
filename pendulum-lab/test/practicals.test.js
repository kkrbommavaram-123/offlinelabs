// A careful student must reach the marked value from what the lab shows, for any hidden values.
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js');
const P = E.PRACTICALS;
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const near = (a, b, share, what) => assert.ok(Math.abs(a / b - 1) <= share, `${what}: ${a} is not ${b}`);
const each = (id, f) => { for (let n = 1; n <= 12; n++) f(P[id].make(seeded(n * 7919)), n); };

for (const id of ['second', 'planet']) test(id + ': careful timing gives the marked values', () => each(id, h => {
  const p = P[id], pts = [30, 50, 70, 90, 110].map(top => {
    const s = Object.assign(p.setup(h), { top }), t = p.swings * K.period(E.systemOf(s), 8 * K.RAD);
    return p.point([top, Number(t.toFixed(2))], h.d, p.swings);
  });
  const L = K.fit(pts), a = p.range(pts);
  pts.forEach(q => assert.ok(q.x <= a.x && q.y <= a.y, 'point off the graph'));
  p.answers(h).forEach(w => near(w.from(L), w.value, 0.01, w.id));
}));
test('second: the graph reaches T² = 4, where the answer is read', () => { const a = P.second.range([]); assert.ok(a.y > 4 && a.x > 100); near(P.second.answers()[0].value, 99.4, 0.001, "second's pendulum"); });
test('mass: all five bobs give the marked time', () => each('mass', h => {
  const p = P.mass, w = p.answers(h)[0];
  const masses = Object.keys(K.BOBS).map(bob => { const s = Object.assign(p.setup(h), { bob }), m = E.massOf(bob, h.d); near(K.period(E.systemOf(s), 8 * K.RAD), w.value, 0.004, bob); return m; });
  assert.ok(masses.at(-1) > 10 * masses[0] && Math.max(...masses) < p.range(masses.map(x => ({ x, y: 1.7 }))).x);
}));
test('damping: readings at the turns give the marked half time', () => each('damping', h => {
  const p = P.damping, s = p.setup(h), S = E.systemOf(s), rows = [];
  let q = { th: s.angle * K.RAD, om: 0 }, t = 0, next = 0;
  while (rows.length < 9) {
    const n = K.step(S, q); t += K.STEP;
    if (q.om > 0 && n.om <= 0 && t >= next) { const A = E.lengthOf(s) * Math.sin(n.th); rows.push({ r: [Number(t.toFixed(1)), Number(A.toFixed(1))], truth: [t, A] }); next = t + 15; }
    q = n;
  }
  const pts = rows.map(o => p.point(o.r)), w = p.answers(h, rows)[0];
  assert.ok(w.value > 30 && w.value < 100, 'half time ' + w.value);
  near(w.from({ m: 0, c: pts[0].y / 2 }, pts), w.value, 0.06, 'half time');
}));
test('the set-up checks accept a correct set-up only', () => {
  const v = P.second, h = { d: 2.34 }, s = v.setup(h);
  assert.deepStrictEqual([2.34, 2.35, 2.4, 23.4, NaN].map(x => E.check(v, h, s, x)), [null, null, 'chkVernier', 'chkUnit', 'chkEmpty']);
  const d = P.damping, q = d.setup(d.make(seeded(5)));
  assert.strictEqual(E.check(d, {}, q), 'chkZero'); d.start(q); assert.strictEqual(E.check(d, {}, q), null);
});
test('saved work is plain data', () => { for (const id in P) { const s = P[id].setup(P[id].make(seeded(3))); assert.deepStrictEqual(JSON.parse(JSON.stringify(s)), s); } });

test('a right calculation from any point on the line is accepted, a wrong one is not', () => {
  const line = { m: 0.04, c: 0.06 }, rings = [{ x: 0, y: 0.06 }, { x: 100, y: 4.06 }], pts = [{ x: 30, y: 1.26 }, { x: 110, y: 4.46 }];
  const low = E.fromZero(line, rings, pts), ok = m => E.agrees(m, [line.m, low.m], 0.015);
  assert.ok(Math.abs(low.m - 1.26 / 30) < 1e-12);
  assert.deepStrictEqual([0.04, 1.26 / 30, 4.06 / 100, 4.46 / 110, 0.045, 0.036].map(ok), [true, true, true, true, false, false]);
  assert.strictEqual(E.fromZero({ m: 2, c: 0 }, rings, pts).m, 2);
});

test('mass: one swing counted wrongly in every reading does not pass', () => { const off = 100 / P.mass.swings; assert.ok(off - 1 > P.mass.tol[0] && off < P.mass.tol[1]); });
