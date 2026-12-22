// A careful student must reach the marked value from what the lab shows, for any hidden values.
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js');
const P = E.PRACTICALS;
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const near = (a, b, share, what) => assert.ok(Math.abs(a / b - 1) <= share, `${what}: ${a} is not ${b}`);
const each = (id, f) => { for (let n = 1; n <= 12; n++) f(P[id].make(seeded(n * 7919)), n); };
const mm = x => Number(x.toFixed(1));
const row = s => ({ r: E.loudPlaces(s).map(mm), f: s.f, d: s.d, unknown: s.unknown });

function marked(id, h, rows, read) {
  const p = P[id], pts = rows.map(p.point).filter(Boolean), a = p.range(pts);
  pts.forEach(q => assert.ok(q.x > a.x0 && q.x <= a.x && q.y > a.y0 && q.y <= a.y, `${id}: a point is off the graph`));
  assert.strictEqual(E.missing(p, rows), null);
  p.answers(h).forEach(w => near(w.from(K.fit(pts), { h, rows, read }), w.value, p.tol[0] / 100 * 0.8, id + ' ' + w.id));
}
test('speed: every fork reaches two loud places, and the graph gives the speed', () => each('speed', h => {
  const rows = E.FORKS.map(f => row(Object.assign(P.speed.setup(h), { f })));
  rows.forEach(o => assert.ok(o.r[0] > E.LOW + 1 && o.r[1] < E.HIGH - 1, 'a loud place is out of reach: ' + o.r));
  marked('speed', h, rows);
}));
test('end: the five tubes give the end correction', () => each('end', h => { marked('end', h, E.TUBES.map(d => row(Object.assign(P.end.setup(h), { d })))); near(P.end.answers(h)[0].value, 0.3, 0.05, 'the textbook value'); }));
test('fork: the unknown fork is found from its wave', () => each('fork', h => {
  const p = P.fork, rows = p.known.map(f => row(Object.assign(p.setup(h), { f })));
  assert.strictEqual(E.missing(p, rows), 'toastUnknown');
  marked('fork', h, [...rows, row(Object.assign(p.setup(h), { f: h.x, unknown: true }))]);
}));
test('modes: the loud notes give the speed', () => each('modes', h => {
  const s = P.modes.setup(h), S = E.systemOf(s), rows = [1, 2, 3, 4].map(n => ({ r: [2 * n - 1, Math.round(K.note(S, s.level / 100, n))] }));
  rows.forEach(o => { assert.ok(o.r[1] > E.NOTES[0] && o.r[1] < E.NOTES[1]); assert.strictEqual(E.loudNote(Object.assign({}, s, { f: o.r[1] }))[0], o.r[0]); });
  marked('modes', h, rows, h.level);
}));
test('modes: a loud note with nine quarter waves is still on the graph', () => { const a = P.modes.range([{ x: 9, y: 1180 }]); assert.ok(a.x > 9); assert.strictEqual(P.modes.range([{ x: 7, y: 900 }]).x, 8); });
test('the set-up checks accept a correct set-up only', () => {
  const h = { t: 27.5, level: 61.3 };
  assert.deepStrictEqual([27.5, 28, 26, NaN].map(x => E.check(P.speed, h, {}, x)), [null, null, 'chkThermo', 'chkEmpty']);
  assert.deepStrictEqual([61.3, 61.4, 62, 613, NaN].map(x => E.check(P.modes, h, {}, x)), [null, null, 'chkLevel', 'chkLevel', 'chkEmpty']);
  assert.deepStrictEqual([0, 0.1, -0.1, 1.2].map(shift => E.check(P.end, h, { shift })), [null, null, null, 'chkZero']);
});
test('saved work is plain data', () => { for (const id in P) { const s = P[id].setup(P[id].make(seeded(3))); assert.deepStrictEqual(JSON.parse(JSON.stringify(s)), s); } });

test('a right calculation from any point on the line is accepted, a wrong one is not', () => {
  const line = { m: 0.04, c: 0.06 }, rings = [{ x: 0, y: 0.06 }, { x: 100, y: 4.06 }], pts = [{ x: 30, y: 1.26 }, { x: 110, y: 4.46 }];
  const low = E.fromZero(line, rings, pts), ok = m => E.agrees(m, [line.m, low.m], 0.015);
  assert.ok(Math.abs(low.m - 1.26 / 30) < 1e-12);
  assert.deepStrictEqual([0.04, 1.26 / 30, 4.06 / 100, 4.46 / 110, 0.045, 0.036].map(ok), [true, true, true, true, false, false]);
  assert.strictEqual(E.fromZero({ m: 2, c: 0 }, rings, pts).m, 2);
});
