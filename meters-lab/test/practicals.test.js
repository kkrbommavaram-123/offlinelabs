// A careful student must reach the marked value from what the lab shows, for any hidden values.
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js');
const P = E.PRACTICALS;
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const STEP = { length: [0.0125], cell: [0.005, 0.0125], potent: [0.1, 0.1], bridge: [0.1], galv: [0.2, 2], convert: [0.2, 0.001], thermo: [0.1, 0.001], light: [0.001] };   // how finely a careful student reads each scale
for (const id in STEP) test(id + ': careful readings give the answer', () => {
  for (let n = 1; n <= 60; n++) {
    const p = P[id], h = p.make(seeded(n * 7919)); assert.strictEqual(E.check(id, h, p.setting(h)), null); if (id === 'convert') h.add = Math.round(K.seriesFor(h));
    const rows = p.list.map(x => { const s = Object.assign(p.setup(h), { [p.field]: x }); if (id === 'bridge') s.box = E.BOXES.find(b => K.bridgeAt({ ...s, box: b }) < 65); return { x, box: s.box, r: p.truth(s).map((v, i) => Math.round(v / STEP[id][i]) * STEP[id][i]) }; });
    assert.strictEqual(E.missing(id, rows), null); assert.ok(rows.length >= p.need);
    const pts = E.points(id, rows, h), a = p.range(rows, h); assert.strictEqual(pts.length, rows.length);
    pts.forEach(q => assert.ok(q.x >= a.x0 && q.x <= a.x && q.y >= a.y0 && q.y <= a.y, `${id}: off the graph ${q.x}, ${q.y}`));
    p.answers(h).forEach(w => { const got = w.from(E.bestLine(id, pts), h, rows); assert.ok(Math.abs(got / w.value - 1) <= 0.8 * p.tol[0] / 100, `${id} ${w.id} ${JSON.stringify(h)}: ${got} is not ${w.value}`); });
  }
});
test('needles stay on their scales in every practical', () => {
  for (let n = 1; n <= 200; n++) for (const id of ['length', 'cell', 'galv', 'convert']) { const p = P[id], h = p.make(seeded(n * 7919)); p.list.forEach(x => K.meters(Object.assign(p.setup(h), { [p.field]: x })).forEach(m => assert.ok(m.value >= m.min - 1e-9 && m.value <= m.max + 1e-9, `${id} ${JSON.stringify(h)} ${x}: ${m.value} ${m.unit}`))); }
});
test('needles stay on their scales while the benches are explored', () => {
  const on = over => K.meters(E.bench(over)).forEach(m => assert.ok(m.value >= m.min - 1e-9 && m.value <= m.max + 1e-9, JSON.stringify(over)));
  for (const wire in K.WIRES) for (const rheo of [2, 4, 9]) for (const at of [0, 50, 100]) on({ wire, rheo, at });
  for (const cell in K.CELLS) for (const load of [0, 3, 5, 10, 20]) on({ kind: 'cell', cell, load });
  for (const high of E.HIGH) on({ kind: 'galv', high });
  for (const push of E.PUSH) { on({ kind: 'convert', push }); on({ kind: 'convert', way: 'amps', top: 30, push }); }
});
test('the set-up checks accept a correct set-up only', () => {
  const at = (id, h, list) => list.map(x => E.check(id, h, x));
  assert.deepStrictEqual(at('length', { amps: 0.27 }, [0.27, 0.275, 0.28, NaN]), [null, null, 'chkDial', 'chkEmpty']); assert.deepStrictEqual(at('cell', { emf: 1.47 }, [1.45, 1.5, 1.55]), [null, null, 'chkDial']);
  assert.deepStrictEqual(at('potent', { show: 43.7 }, [43.7, 43.8, 44, 4.37]), [null, null, 'chkScale', 'chkScale']); assert.deepStrictEqual(at('convert', { G: 80, k: 20, top: 3 }, [4920, 5000, 5080, 4.92]), [null, null, 'chkSeries', 'chkSeries']);
  assert.deepStrictEqual(at('thermo', { lead: 0.7 }, [0.7, 0.8]), [null, 'chkLead']);
});
test('parts: four different parts, and each sign belongs to one of them', () => {
  for (let n = 1; n <= 100; n++) { const h = P.parts.make(seeded(n * 7919)); assert.deepStrictEqual(h.order.slice().sort(), E.KINDS.slice().sort()); E.TUBES.forEach((b, i) => assert.strictEqual(E.choose(P.parts.setup(h), h, b).part, h.order[i])); }
  assert.strictEqual(new Set(Object.values(E.SIGN)).size, 4);
});
// One whole practical: the readings and the answers of a student, and how they are marked
function play(id, n, read = r => r, answer = v => v) {
  const p = P[id], h = p.make(seeded(n * 7919)); if (id === 'convert') h.add = Math.round(K.seriesFor(h) / 10) * 10;
  const rows = p.list.map(x => { const s = Object.assign(p.setup(h), { [p.field]: x }); if (id === 'bridge') s.box = E.BOXES.find(b => K.bridgeAt({ ...s, box: b }) < 65); const truth = p.truth(s); return { x, box: s.box, truth, r: read(truth.slice()) }; });
  const line = E.bestLine(id, E.points(id, rows, h)), v = answer(p.answers(h).map(a => Number(a.from(line, h, rows).toFixed(a.digits))), h, rows, line), result = {};
  p.answers(h).forEach((a, i) => { result[a.id] = v[i]; });
  return { mark: E.mark(id, h, rows, line, result), named: E.misread(id, rows).length + E.slips(id, h, rows, line, result).length > 0, coarse: E.coarse(id, h, rows, line, result) };
}
const always = (what, id, read, answer, mark, named) => { for (let n = 1; n <= 100; n++) assert.deepStrictEqual((({ mark, named }) => ({ mark, named }))(play(id, n, read, answer)), { mark, named }, `${id}, ${what}, ${n}`); };
test('marking: careful work is good and has nothing to correct', () => { for (const id in STEP) always('careful', id, undefined, undefined, 'pass', false); });
test('marking: right answers from wrong readings or sums are not good work', () => {
  for (let n = 1; n <= 100; n++) { const r = play('cell', n, ([a, v]) => [v, a]); assert.ok(r.mark !== 'pass' && r.named, 'columns swapped ' + n); }
  always('R₀ taken at 10 °C', 'thermo', undefined, (v, h, rows, L) => [L.c + 10 * L.m, v[1], v[2]], 'warn', true);
});
test('marking: the label of the galvanometer is not a measurement', () => { for (let n = 1; n <= 100; n++) assert.strictEqual(play('convert', n, undefined, (v, h) => [h.top, v[1]]).mark, 'warn'); });
test('marking: a rounded answer is not called a mistake in the sums', () => {
  always('one decimal', 'light', undefined, v => [v[0], Number(v[1].toFixed(1))], 'pass', false);
  always('read between the rows by eye', 'thermo', undefined, v => [v[0], v[1], v[2] + 1], 'pass', false);
});
test('marking: an answer rounded to two figures is no mistake in the arithmetic, answers 12% off are', () => {
  for (const id in STEP) for (let n = 1; n <= 100; n++) {
    const two = v => v.map(x => Number(x.toPrecision(2))), up = v => two(v.map(x => 1.12 * x));
    let copy = false; const r = play(id, n, undefined, (v, h) => { copy = id === 'convert' && two(v)[0] === h.top; return two(v); });
    if (!copy) assert.deepStrictEqual([r.named, r.mark === 'warn'], [false, r.coarse.length > 0], id + n);   // the rounding alone is named when it costs the "good"
    assert.strictEqual(play(id, n, undefined, up).named, true, id + n);
  }
});
test('marking: the copied label of the galvanometer is always named, also when the line gives nearly the same', () => {
  for (let n = 1; n <= 400; n++) { let near; const r = play('convert', n, undefined, (v, h) => { near = Math.abs(h.top / v[0] - 1) <= 0.03; return [h.top, v[1]]; }); assert.notStrictEqual(r.mark, 'pass'); if (!near) assert.ok(r.named, String(n)); }
});
test('marking: a sum with the first answer, after that was rounded, is no mistake in the arithmetic', () => {
  const two = x => Number(x.toPrecision(2)), named = (id, f) => { for (let n = 1; n <= 200; n++) assert.strictEqual(play(id, n, undefined, f).named, false, id + n); };
  named('length', (v, h) => [two(v[0]), Number((two(v[0]) / 10 / h.amps).toFixed(2))]); named('thermo', (v, h, rows, L) => [two(v[0]), Number((1000 * L.m / two(v[0])).toFixed(2)), v[2]]);
});
test('a right answer is not good while the line has not been moved', () => {
  for (const id in STEP) for (let n = 1; n <= 60; n++) {
    const p = P[id], h = p.make(seeded(n * 7919)); if (id === 'convert') h.add = K.seriesFor(h);
    const rows = p.list.map(x => { const s = Object.assign(p.setup(h), { [p.field]: x }); if (id === 'bridge') s.box = E.BOXES.find(b => K.bridgeAt({ ...s, box: b }) < 65); const truth = p.truth(s); return { x, box: s.box, truth, r: truth.slice() }; });
    const right = Object.fromEntries(p.answers(h).map(a => [a.id, Number(a.value.toFixed(a.digits))])); assert.strictEqual(E.mark(id, h, rows, E.drawn(E.start(id, rows, h)), right), 'warn', id + n);
  }
});
