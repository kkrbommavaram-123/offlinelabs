// A careful student must reach the marked value from what the lab shows, for any hidden values.
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js');
const P = E.PRACTICALS;
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const each = (id, f) => { for (let n = 1; n <= 40; n++) f(P[id].make(seeded(n * 7919)), n); };
const near = (a, b, share, what) => assert.ok(Math.abs(a / b - 1) <= share, `${what}: ${a} is not ${b}`);
function marked(id, h, rows, share = 0.8) {
  const p = P[id], pts = rows.map(p.point), a = p.range(rows);
  pts.forEach(q => assert.ok(q.x >= a.x0 && q.x <= a.x && q.y >= a.y0 && q.y <= a.y, `${id}: a point is off the graph: ${q.x}, ${q.y}`));
  assert.strictEqual(E.missing(id, rows), null); assert.ok(rows.length >= p.need);
  p.answers(h).forEach(w => near(w.from(E.bestLine(id, pts), { h, rows }), w.value, p.tol[0] / 100 * share, id + ' ' + w.id));
}
const tenth = x => Number(x.toFixed(1));

test('conc: five amounts give the time for a sixth', () => each('conc', h => {
  const rows = E.AMOUNTS.map(v => { const s = Object.assign(P.conc.setup(h), { v }); return { v, t: h.t, r: [tenth(E.due(s))] }; });
  rows.forEach(o => assert.ok(o.r[0] > 15 && o.r[0] < 260, 'too quick or too slow: ' + o.r)); marked('conc', h, rows);
}));
test('conc: a student who always stops a little early or late is still right', () => each('conc', h => {
  for (const f of [0.93, 1.07]) marked('conc', h, E.AMOUNTS.map(v => ({ v, r: [E.due(Object.assign(P.conc.setup(h), { v })) * f] })), 1);
}));
test('temp: five baths give the activation energy', () => each('temp', h => {
  assert.strictEqual(new Set(h.baths).size, 5);
  marked('temp', h, h.baths.map(t => ({ t, r: [t, tenth(E.due(Object.assign(P.temp.setup(h), { t })))] })));
  marked('temp', h, h.baths.map(t => ({ t, r: [t, E.due(Object.assign(P.temp.setup(h), { t })) * 0.92] })));   // the same habit each time does no harm
}));
test('gas: readings every 15 s give the start and the end', () => each('gas', h => {
  const s = P.gas.setup(h), rows = [10, 20, 30, 45, 60, 90, 120, 180, 240].map(t => ({ r: [t, Math.round(K.gas(s, t))] }));
  assert.ok(K.gasEnd(s) < 97, 'more gas than the syringe holds: ' + K.gasEnd(s)); assert.ok(rows[8].r[1] > 0.95 * K.gasEnd(s), 'not finished in time'); marked('gas', h, rows);
}));
test('starch: nine baths show the best temperature', () => each('starch', h => {
  const rows = E.WARM.map(t => { const d = E.due(Object.assign(P.starch.setup(h), { t })); return { t, r: [d === Infinity ? 0 : d] }; });
  marked('starch', h, rows.filter(o => [20, 30, 35, 40, 45, 50, 60].includes(o.t)));
  assert.ok(rows.every(o => o.r[0] <= E.LIMIT)); assert.deepStrictEqual(rows.filter(o => !o.r[0]).map(o => o.t), [50, 60, 70]); marked('starch', h, rows);
}));
test('what is still missing is named', () => {
  const r = (...x) => ({ r: x });
  assert.strictEqual(E.missing('conc', [r(1), r(2)]), 'toastMore'); assert.strictEqual(E.missing('gas', [r(60, 9), r(90, 9), r(120, 9)]), 'toastEarly'); assert.strictEqual(E.missing('gas', [r(10, 9), r(30, 9), r(120, 9)]), null);
  const s = (t, x) => ({ t, r: [x] }); assert.strictEqual(E.missing('starch', [s(10, 500), s(20, 300), s(30, 170)]), 'toastSides'); assert.strictEqual(E.missing('starch', [s(30, 170), s(40, 110), s(60, 0)]), null);
});
test('the set-up checks accept a correct set-up only', () => {
  const at = (id, h, list) => list.map(x => E.check(P[id], h, x));
  assert.deepStrictEqual(at('conc', { take: 20 }, [30, 20, 50, NaN]), [null, 'chkMix', 'chkMix', 'chkEmpty']);
  assert.deepStrictEqual(at('temp', { t: 21.5 }, [21.5, 21.7, 22, NaN]), [null, null, 'chkThermo', 'chkEmpty']); assert.deepStrictEqual(at('gas', { show: 43 }, [43, 43.5, 45]), [null, null, 'chkSyringe']);
});
