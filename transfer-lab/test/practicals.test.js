// A careful student must reach the marked value from what the lab shows, for any hidden values.
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js');
const P = E.PRACTICALS;
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const STEP = id => (id === 'face' ? 0.05 : 0.1);   // how finely a careful student reads each scale
// The bench as it is when the student reads it. The can is stopped a moment after the mist has changed.
const worked = (id, h, x) => { const s = Object.assign(P[id].setup(h), P[id].field ? { [P[id].field]: x } : { T: h.dew + (x === 'came' ? -0.45 : 0.45), turn: x }); if (id !== 'dew') { s.time = K.limit(s) || 0; s.phase = 'stopped'; } return s; };
const work = (id, h, list = P[id].list) => list.map(x => { const truth = E.truth(id, worked(id, h, x)); return { x, truth, r: truth.map(v => Number((Math.round(v / STEP(id)) * STEP(id)).toFixed(2))) }; });
for (const id in P) test(id + ': careful readings give the answer', () => {
  for (let n = 1; n <= 200; n++) {
    const p = P[id], h = p.make(seeded(n * 7919)), rows = work(id, h), a = p.range(rows, h);
    assert.strictEqual(E.missing(id, rows), null); assert.ok(rows.length >= p.need); assert.strictEqual(E.check(id, h, E.setupValue(id, h)), null); p.list.forEach(x => assert.strictEqual(E.unready(worked(id, h, x)), null));
    if (p.point) E.points(id, rows, h).forEach(q => assert.ok(q.x >= a.x0 && q.x <= a.x && q.y >= 0 && q.y <= a.y, `${id}: off the graph ${q.x}, ${q.y}`));
    p.answers(h).forEach(w => { const got = w.from(E.best(id, rows, h), h, rows); assert.ok(Math.abs(got / w.value - 1) <= 0.8 * p.tol[0] / 100, `${id} ${JSON.stringify(h)}: ${got} is not ${w.value}`); });
  }
});
test('every reading fits on its scale, and every hidden value keeps the ice melting and the can above its coldest', () => {
  for (const c of [1.9, 4.2]) for (const I of [2, 3]) assert.ok(E.truth('elec', worked('elec', { c, I, room: 27 }, 10))[0] < 100);
  for (const warm of [36, 46]) for (const x of E.ICES) assert.ok(E.truth('ice', worked('ice', { warm }, x))[0] > 5);
  for (const part of [0.25, 0.85]) for (const room of [20, 26]) for (const hot of E.HOTS) worked('face', { part, room, zero: 0.9 }, hot) && E.truth('face', worked('face', { part, room, zero: 0.9 }, hot)).forEach(v => assert.ok(v > 0 && v < 10, String(v)));
  for (const far of [0.9, 1.1]) for (const x of E.RODS) assert.ok(E.truth('rods', worked('rods', { kX: 330, far, start: 3 }, x))[0] < 31); assert.ok(10 - 2 > K.COLDEST && 20 + 2 < 24);
});
test('a reading counts only when the bench has been worked', () => {
  const at = o => E.unready(E.bench(o)); assert.strictEqual(at({}), 'toastRun'); assert.strictEqual(at({ kind: 'ice', phase: 'running', time: 3 }), 'toastRun'); assert.strictEqual(at({ kind: 'dew' }), 'toastMist'); assert.strictEqual(at({ kind: 'dew', phase: 'running', turn: 'came' }), 'toastStop');
  assert.strictEqual(at({ kind: 'dew', phase: 'paused', turn: 'came' }), null); assert.strictEqual(at({ kind: 'cans' }), 'toastRun'); assert.strictEqual(at({ kind: 'cans', phase: 'paused', time: 90 }), null); assert.strictEqual(at({ kind: 'face' }), null);
});
test('the graph opens only with enough readings: both kinds of mist, or three with rod X', () => {
  const rows = l => l.map(x => ({ x, r: [1] })); assert.strictEqual(E.missing('dew', rows(['came', 'came', 'came'])), 'toastBoth'); assert.strictEqual(E.missing('dew', rows(['came', 'went'])), null); assert.strictEqual(E.missing('rods', rows(['copper', 'iron', 'brass'])), 'toastRodX'); assert.strictEqual(E.missing('rods', rows(['copper', 'iron', 'X'])), null); assert.strictEqual(E.missing('ice', rows([10, 20])), 'toastMore');
});
test('the set-up checks accept a correct set-up only', () => {
  const at = (id, h, list) => list.map(x => E.check(id, h, x)); assert.deepStrictEqual(at('elec', { I: 2.35 }, [2.3, 2.35, 2.4, 2.5, NaN]), [null, null, null, 'chkScale', 'chkEmpty']); assert.deepStrictEqual(at('ice', { warm: 41.3 }, [41.2, 41.4, 40.8]), [null, null, 'chkThermo']); assert.deepStrictEqual(at('rods', { start: 1.4 }, [1.4, 1.8]), [null, 'chkScale']);
});

// ---------- marking ----------
// One student: careful readings, a ring on the best line, answers worked out from it. The other arguments spoil one part of the work.
function marked(id, n, { spoil = r => r, bench, ring, answer = v => v } = {}) {
  const p = P[id], h = p.make(seeded(n * 7919)), rows = work(id, h).map((o, i) => ({ ...o, ...(bench ? bench(o, i, h) : {}) })).map((o, i) => ({ ...o, r: spoil(o.r, i) })), a = p.range(rows, h), b = E.best(id, rows, h);
  const own = ring ? ring(a, b) : p.graph === 'curve' ? [b] : [{ x: 0, y: 0 }, { x: a.x * 0.7, y: b.m * a.x * 0.7 }], line = E.drawn(id, own);
  return E.mark(id, h, rows, own, Object.fromEntries(p.answers(h).map(q => [q.id, Number(answer(q.from(line, h, rows), q, line, rows, h).toFixed(q.digits))])));
}
const each = f => { for (const id in P) for (let n = 1; n <= 200; n++) f(id, n); };
test('marking: careful work is good, and nothing in it is called wrong', () => each((id, n) => assert.deepStrictEqual((({ level, wrote, late, math }) => ({ level, wrote, late, math }))(marked(id, n)), { level: 'good', wrote: [], late: [], math: [] }, id + n)));
test('marking: a ring that nobody has moved is never good, whatever was typed as the answer', () => each((id, n) => { assert.notStrictEqual(marked(id, n, { ring: a => E.start(id, a) }).level, 'good', id + n); }));
test('marking: a right answer that was worked out without the graph is not good while the ring has not been moved', () => each((id, n) => {
  const p = P[id], h = p.make(seeded(n * 7919)), rows = work(id, h), m = E.mark(id, h, rows, E.start(id, p.range(rows, h)), Object.fromEntries(p.answers(h).map(q => [q.id, Number(q.from(E.best(id, rows, h), h, rows).toFixed(q.digits))])));
  assert.deepStrictEqual([m.off, m.level], [true, 'fair'], id + n);
}));
test('marking: a line near every point is not good when it is tilted so far that its answer is not even fair', () => {
  const h = { warm: 40 }, rows = work('ice', h), b = E.best('ice', rows, h), at = k => E.mark('ice', h, rows, [{ x: 0, y: 0 }, { x: 0.04, y: k * b.m * 0.04 }], { fus: 334 }); assert.deepStrictEqual([at(1.05).level, at(1.12).level], ['good', 'fair']);
});
test('marking: one reading that is a number off is named, and the work is not good', () => each((id, n) => { const m = marked(id, n, { spoil: (r, i) => (i === 2 ? [r[0] + 1, ...r.slice(1)] : r) }); assert.deepStrictEqual(m.wrote, [[2, 0]], id + n); assert.notStrictEqual(m.level, 'good', id + n); }));
test('marking: a can that was stopped far too late is named', () => { for (let n = 1; n <= 50; n++) { const m = marked('dew', n, { bench: (o, i) => (i === 1 ? { truth: [o.truth[0] + 2], r: [o.r[0] + 2] } : {}) }); assert.deepStrictEqual([m.late, m.wrote], [[1], []]); assert.notStrictEqual(m.level, 'good'); } });
test('marking: only mist that comes, without mist that goes, gives a lower dew point, so both are asked for', () => assert.strictEqual(E.missing('dew', [{ x: 'came', r: [12] }, { x: 'came', r: [12] }, { x: 'came', r: [12] }]), 'toastBoth'));
test('marking: a line drawn 2 pixels off on a small phone is still good work', () => { for (let n = 1; n <= 60; n++) for (const e of [2, -2]) for (const id in P) { const m = marked(id, n, { ring: (a, b) => { const px = (a.y - a.y0) / 230; return P[id].graph === 'curve' ? [{ x: b.x + e * (a.x - a.x0) / 280, y: b.y }] : [{ x: 0, y: 0 }, { x: a.x * 0.7, y: b.m * a.x * 0.7 + e * px }]; } }); assert.strictEqual(m.level, 'good', id + n); } });
test('marking: an answer rounded to two figures is no mistake in the arithmetic, an answer 12% off is', () => {
  let seen = 0; for (const id in P) for (let n = 1; n <= 100; n++) for (const q of P[id].answers(P[id].make(seeded(n * 7919))).filter(a => a.from && !a.list)) {
    let v; const math = f => marked(id, n, { answer: (x, a) => (a.id === q.id ? f(v = x) : x) }).math; assert.deepStrictEqual(math(x => Number(x.toPrecision(2))), [], `${id} ${q.id}: ${v}`);
    const m = marked(id, n, { answer: (x, a) => (a.id === q.id ? Number((v = x).toPrecision(2)) : x) }), good = [Number(v.toPrecision(2)), v].map(x => Math.abs(x / q.value - 1) * 100 <= P[id].tol[0]); if (good[1]) assert.strictEqual(m.coarse.includes(q.id), !good[0], `${id} ${q.id}: ${v}`);   // the rounding alone is named when it costs the "good"
    for (const k of [1.12, 0.88]) { const wrong = math(x => Number((k * x).toPrecision(2))); if (0.07 * v > 10 ** -q.digits) { seen++; assert.deepStrictEqual(wrong, [q.id], `${id} ${q.id}: ${v}`); } }
  }
  assert.ok(seen > 100, String(seen));
});
test('marking: typical mistakes in the arithmetic are never good', () => {
  for (let n = 1; n <= 200; n++) {
    for (const id of ['elec', 'joule', 'ice', 'steam', 'face']) assert.notStrictEqual(marked(id, n, { answer: v => (id === 'face' ? 1e4 : 1) / v }).level, 'good', id + ' upside down ' + n);
    assert.notStrictEqual(marked('dew', n, { answer: (v, q, L, rows, h) => (q.id === 'rh' ? 100 * L.x / h.room : v) }).level, 'good', 'temperatures in place of pressures ' + n);
    assert.notStrictEqual(marked('rods', n, { answer: (v, q, L, rows, h) => L.m * rows.find(o => o.x === 'X').r[0] ** 2 }).level, 'good', 'ruler mark not taken away ' + n);
  }
});
test('marking: known values that were only looked up do not pass', () => { for (const id of ['ice', 'steam']) for (let n = 1; n <= 60; n++) assert.notStrictEqual(marked(id, n, { spoil: r => r.map(v => v + (id === 'ice' ? 3 : -3)), ring: a => E.start(id, a), answer: (v, q) => (id === 'ice' ? 334 : 2257) }).level, 'good', id + n); });
test('free work: whatever the student heats, the thermometer still has a scale to read', () => {
  for (const sample in K.SAMPLES) for (const mass of E.masses(sample)) for (const I of E.AMPS) for (const min of E.MINUTES) {
    const t = K.heated(E.bench({ sample, mass, I, min, time: 60 * min }));
    assert.ok(t <= 100, `${mass} g of ${sample} with ${I} A for ${min} min: ${t.toFixed(0)} °C`);
  }
  for (const sample in K.SAMPLES) assert.ok(E.masses(sample).includes(1000), sample + ' cannot be compared with the others');
});
test('marking: an answer from readings with the start of the scale left in is not good, and the lab says so', () => {
  for (const id of ['rods', 'face']) {
    let good = 0, named = 0, all = 0; for (let n = 1; n <= 200; n++) { const p = P[id], h = p.make(seeded(n * 7919)); for (const v of p.ways(work(id, h), h, 0).slice(2)) { const m = marked(id, n, { answer: () => v }); all++; good += m.level === 'good'; named += m.raw; } }
    assert.ok(good <= 0.01 * all, `${id}: ${good} of ${all} good`); assert.ok(named > 0.75 * all, `${id}: ${named} of ${all} named`);   // from one row; with the mean or a line of their own the faults of high and low rods can cancel (NOTES.md)
  }
});
test('marking: a careful student is never told that the start of the scale was left in, whichever way the answer was worked out', () => { for (const id of ['rods', 'face']) for (let n = 1; n <= 200; n++) {
  const p = P[id], h = p.make(seeded(n * 7919)), rows = work(id, h); for (const v of [E.best(id, rows, h)].map(L => p.answers(h)[0].from(L, h, rows)).concat(p.ways(rows, h, E.setupValue(id, h)))) for (const got of [v, Number(v.toPrecision(2))]) assert.strictEqual(marked(id, n, { answer: () => got }).raw, false, `${id} ${n} ${got}`);
} });
test('hidden values: a value from a book is never right by luck', () => { for (let n = 1; n <= 500; n++) {
  const at = id => P[id].make(seeded(n * 7919)); assert.ok(at('elec').c < 4, 'water'); const k = at('rods').kX; for (const rod of E.RODS.filter(r => r !== 'X')) assert.ok(Math.abs(K.RODS[rod] / k - 1) > 0.06, rod);
} });
test('marking: an answer read up to 2% beside the own line is not blamed on the start of the scale', () => { for (const id of ['rods', 'face']) for (let n = 1; n <= 200; n++) for (const k of [0.98, 0.99, 1.01, 1.02]) { const m = marked(id, n, { answer: v => k * v }); assert.deepStrictEqual([m.raw, m.level], [false, 'good'], `${id} ${n} ${k}`); } });
