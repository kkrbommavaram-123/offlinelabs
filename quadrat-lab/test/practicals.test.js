// A careful student must reach the marked value from what the lab shows, for any hidden values.
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js');
const P = E.PRACTICALS;
const each = (id, f, most = 60) => { for (let n = 1; n <= most; n++) f(P[id].make(K.dice(n * 7919)), n); };
const every = s => { const out = []; for (let x = 0; x < K.SIDE; x++) for (let y = 0; y < K.SIDE; y++) out.push([x, y]); return out; };
const close = (a, b, d, what) => assert.ok(Math.abs(a - b) <= d, `${what}: ${a} is not ${b}`);

test('density: a student who counts every square finds the marked values exactly', () => each('density', h => {
  const s = P.density.setup(h), rows = every(s).map(([x, y]) => ({ r: [K.count(s, h.who, x, y)] }));
  P.density.answers(h).forEach(a => close(a.from(null, h, rows), a.value, 1e-6, a.id));
}, 20));
test('frequency: the same for all four plants, and the two equally many plants differ', () => each('frequency', h => {
  const s = P.frequency.setup(h), rows = every(s).map(([x, y]) => ({ r: K.WHO.map(w => (K.count(s, w, x, y) ? 1 : 0)) })), list = P.frequency.answers(h);
  list.forEach(a => close(a.from(null, h, rows), a.value, 1e-6, a.id));
  const g = K.WHO.indexOf(h.group), n = K.WHO[(g + 1) % 4]; assert.strictEqual(K.whole(s, h.group).total, K.whole(s, n).total); assert.ok(list[g].value < list[(g + 1) % 4].value - 20);
}, 20));
test('shade: eight places give the light within the marked error, also at the ends of the range', () => {
  const tryOut = h => {
    const s = P.shade.setup(h), rows = K.STATIONS.map(x => ({ r: [Math.round(K.light(x)), K.covered(s, x)] })), pts = E.points('shade', rows, h), a = P.shade.answers(h)[0];
    assert.strictEqual(E.missing('shade', rows), null); close(a.from(E.bestLine('shade', pts), h) / a.value, 1, P.shade.tol[0] / 100, JSON.stringify(h));
  };
  each('shade', tryOut, 300); for (const half of [36, 52]) for (let i = 1; i < 100; i++) tryOut(Object.assign(P.shade.make(K.dice(i)), { half }));
});
test('the graph stays closed until the readings can show the result', () => {
  assert.strictEqual(E.missing('density', [{}, {}, {}, {}]), 'toastFiveQ'); assert.strictEqual(E.missing('density', Array(5).fill({})), null); assert.strictEqual(E.missing('shade', [{}]), 'toastFive');
  const at = list => E.missing('shade', list.map(l => ({ r: [l, 3] }))); assert.strictEqual(at([10, 12, 15, 20, 25]), 'toastBoth'); assert.strictEqual(at([60, 62, 65, 70, 78]), 'toastBoth'); assert.strictEqual(at([10, 20, 40, 60, 70]), null);
});
test('the points lie on the graph', () => {
  each('density', h => { const s = P.density.setup(h), rnd = K.dice(h.seed), rows = Array.from({ length: 14 }, () => { const p = E.lot(s, rnd); s.places.push(p); return { r: [K.count(s, h.who, ...p)] }; }), a = P.density.range(rows); E.points('density', rows, h).forEach((q, i) => { assert.ok(q.x === i + 1 && q.x <= a.x && q.y >= 0 && q.y <= a.y); }); });
});
test('the lot never gives a square twice and ends when none is left', () => {
  const s = E.bench({ size: 2 }), rnd = K.dice(3); let p; while ((p = E.lot(s, rnd))) s.places.push(p);
  assert.strictEqual(new Set(s.places.map(String)).size, 100); s.places.forEach(q => q.forEach(v => assert.ok(v >= 0 && v <= 18 && v % 2 === 0)));
  const e = E.bench({ way: 'edge' }); while ((p = E.lot(e, rnd))) e.places.push(p); assert.strictEqual(e.places.length, 20); assert.ok(e.places.every(q => q[0] === 0));
});
test('the square to practise on has plants on the border, none of them doubtful', () => {
  for (let i = 1; i <= 200; i++) { const { list, n } = E.trial(i), inn = p => p.every(v => v > 0 && v < 1); assert.strictEqual(list.filter(inn).length, n); assert.ok(n > 5 && n < 14); list.forEach(p => p.forEach(v => assert.ok(Math.abs(v) > 0.03 && Math.abs(v - 1) > 0.03))); }
});
test('the set-up checks accept a correct set-up only', () => each('density', (h, i) => {
  for (const id in P) { const q = P[id].make(K.dice(i)), v = E.setupValue(id, q); assert.strictEqual(E.check(id, q, v), null); assert.match(E.check(id, q, v + 1), /^chk(Edge|Boxes|Grid)$/); assert.strictEqual(E.check(id, q, NaN), 'chkEmpty'); assert.ok(v > 0 && v < 100); }
}));
