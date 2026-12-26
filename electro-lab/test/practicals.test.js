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
  assert.strictEqual(E.missing(id, rows, h), null); assert.ok(rows.length >= p.need);
  p.answers(h).forEach(w => { const got = w.from(E.bestLine(id, pts, h), h); assert.ok(Math.abs(got / w.value - 1) <= (w.tol || p.tol)[0] / 100 * 0.8, `${id} ${w.id} ${JSON.stringify(h)}: ${got} is not ${w.value}`); });
}
test('cell: five strengths give the standard voltage and the step', () => each('cell', h => marked('cell', h, E.STRENGTHS.map(cl => ({ m: cl, r: [to(K.voltage(Object.assign(P.cell.setup(h), { cl })), 0.001)] })))));
test('plate: five times give the grams for one mole of electrons', () => each('plate', h => marked('plate', h, E.PLATE.map(mins => { const s = Object.assign(P.plate.setup(h), { mins }); return { m: mins, r: [to(h.start + K.plated(s, K.limit(s)), 0.001)] }; }))));
test('water: five times give the charge of one mole of electrons', () => each('water', h => marked('water', h, E.GAS.map(mins => { const s = Object.assign(P.water.setup(h), { mins }); assert.ok(Math.abs(K.limit(s) - mins * 60) < 1e-6, 'the tube is full too soon'); return { m: mins, r: [to(K.hydrogen(s, K.limit(s)), 0.5), to(K.other(s, K.limit(s)), 0.5)] }; }))));
test('distil: a reading every 3 mL gives the boiling point and the share', () => each('distil', h => { const s = P.distil.setup(h); marked('distil', h, [2, 5, 8, 11, 14, 17, 20, 23, 26, 29, 32, 35, 38].map(v => ({ r: [v, to(K.vapour(s, K.WARM + v / K.PACE), 0.5)] }))); }));
test('crystal: six masses give the yield', () => each('crystal', h => marked('crystal', h, E.MASSES.map(mass => { const s = Object.assign(P.crystal.setup(h), { mass }); return { m: mass, r: [to(K.tubeT(K.startAt(s) + 3), 0.5)] }; }))));
test('the graph stays closed until the readings can show the line', () => {
  const T = l => l.map(([v, t]) => ({ r: [v, t] }));
  assert.strictEqual(E.missing('cell', [{}, {}]), 'toastMore'); assert.strictEqual(E.missing('distil', T([[5, 78], [10, 78], [15, 78]])), 'toastJump'); assert.strictEqual(E.missing('distil', T([[5, 78], [30, 100], [35, 100]])), 'toastFlat'); assert.strictEqual(E.missing('distil', T([[5, 78], [10, 78], [15, 78.5], [30, 100]])), null);
});
test('the set-up checks accept a correct set-up only', () => {
  const at = (id, h, list) => list.map(x => E.check(id, h, x));
  assert.deepStrictEqual(at('cell', { ask: 0.05, cr: 0.2 }, [0.25, 4, NaN]), [null, 'chkRatio', 'chkEmpty']); assert.deepStrictEqual(at('plate', { amps: 1.35 }, [1.35, 1.3, 1.5]), [null, 'chkAmmeter', 'chkAmmeter']);
  assert.deepStrictEqual(at('water', { show: 23.5 }, [23.5, 23.7, 24]), [null, null, 'chkBurette']); assert.deepStrictEqual(at('distil', { show: 78.5 }, [78.5, 79]), [null, 'chkThermo']); assert.deepStrictEqual(at('crystal', { ask: 6 }, [60, 6]), [null, 'chkTenfold']);
});
test('the change for ten times may be typed with or without the minus sign of the slope', () => {
  const signed = Object.keys(E.PRACTICALS).flatMap(id => E.PRACTICALS[id].answers(E.PRACTICALS[id].make(() => 0.5)).filter(a => a.signed).map(a => id + ' ' + a.id));
  assert.deepStrictEqual(signed, ['cell step']);
  assert.deepStrictEqual(['-29.6', '29.6', '0', ''].map(v => E.number({ signed: true }, v)), [29.6, 29.6, 0, NaN]); assert.strictEqual(E.number({}, '-29.6'), -29.6, 'any other answer keeps its sign');
});
