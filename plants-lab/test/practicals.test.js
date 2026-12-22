// A careful student must reach the marked value from what the lab shows, for any hidden values.
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js');
const P = E.PRACTICALS;
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const each = (id, f) => { for (let n = 1; n <= 60; n++) f(P[id].make(seeded(n * 7919)), n); };
const to = (x, d) => Math.round(x / d) * d;
function marked(id, h, rows) {
  const p = P[id], pts = rows.map(o => p.point(o, h)), a = p.range(rows, h);
  pts.forEach(q => assert.ok(q.x >= a.x0 && q.x <= a.x && q.y >= a.y0 && q.y <= a.y, `${id}: a point is off the graph: ${q.x}, ${q.y} ${JSON.stringify(h)}`));
  assert.strictEqual(E.missing(id, rows, h), null); assert.ok(rows.length >= p.need - 1);
  p.answers(h).forEach(w => { const got = w.from(E.bestLine(id, pts), h); assert.ok(Math.abs(got / w.value - 1) <= p.tol[0] / 100 * 0.8, `${id} ${w.id} ${JSON.stringify(h)}: ${got} is not ${w.value}`); });
}
test('light: seven distances give the most gas and the distance where it is reached', () => each('light', h => {
  marked('light', h, E.WAYS.map(d => ({ m: d, r: [to(K.shown(Object.assign(P.light.setup(h), { d }), K.LIGHT_RUN), 0.5)] })));
}));
test('shoot: a reading every so often gives the water for each cm²', () => each('shoot', h => {
  const s = P.shoot.setup(h), end = K.limit(s); marked('shoot', h, [1, 2, 3, 4, 5, 6].map(i => { const t = to(end * i / 6 / 60, 0.1); return { r: [t, to(K.bubble(s, t * 60), 1)] }; }));
}));
test('seed: five masses give the oxygen for each gram', () => each('seed', h => {
  marked('seed', h, E.MASSES.map(mass => ({ m: mass, r: [to(K.drop(Object.assign(P.seed.setup(h), { mass }), K.SEED_RUN), 0.5)] })));
}));
test('sprout: five temperatures give the lowest temperature', () => each('sprout', h => {
  marked('sprout', h, E.WARM.map(t => { const s = Object.assign(P.sprout.setup(h), { t }), q = K.halfTime(s) / 3600; assert.ok(q * 3600 < K.limit(s)); return { m: t, r: [to(q * 1.005, 0.1)] }; }));
}));
test('leaf: five moments give Rf', () => each('leaf', h => {
  const s = P.leaf.setup(h); marked('leaf', h, [60, 180, 400, 700, 1100].map(t => ({ r: [to(K.front(t), 1), to(K.spotAt(s, t), 1)] })));
}));
test('the graph stays closed until the readings can show the line', () => {
  assert.strictEqual(E.missing('seed', [{}, {}]), 'toastMore'); assert.strictEqual(E.missing('light', [20, 30, 40].map(m => ({ m, r: [9] }))), 'toastBoth'); assert.strictEqual(E.missing('light', [8, 10, 12].map(m => ({ m, r: [9] }))), 'toastBoth'); assert.strictEqual(E.missing('light', [8, 20, 40].map(m => ({ m, r: [9] }))), null);
  assert.strictEqual(E.missing('shoot', [1, 2, 3].map(t => ({ r: [t, 5 * t] }))), 'toastLonger'); assert.strictEqual(E.missing('leaf', [10, 20, 60].map(t => ({ r: [t, t / 2] }))), null);
});
test('the set-up checks accept a correct set-up only', () => {
  const at = (id, h, list) => list.map(x => E.check(id, h, x));
  assert.deepStrictEqual(at('light', { ask: 25 }, [1.6, 40, NaN]), [null, 'chkLamp', 'chkEmpty']); assert.deepStrictEqual(at('seed', { r: 1.2 }, [4.52, 4.5, 3.77, 1.44]), [null, null, 'chkBore', 'chkBore']);
  assert.deepStrictEqual(at('sprout', { out: 12 }, [12, 13]), [null, 'chkCount']); assert.deepStrictEqual(at('leaf', { show: 84 }, [84, 84.5, 85]), [null, null, 'chkStrip']); assert.deepStrictEqual(at('shoot', { one: 14 }, [14, 15, 18]), [null, null, 'chkGrid']);
});
test('the squared leaf has a size that can be counted', () => { const seen = new Set(); each('shoot', h => { assert.ok(h.one >= 8 && h.one <= 26, String(h.one)); seen.add(h.one); }); assert.ok(seen.size > 6); });
