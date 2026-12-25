// A careful student must reach the marked value from what the lab shows, for any hidden values.
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js');
const P = E.PRACTICALS;
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const STEP = { lever: 0.1, card: 0.1, knot: 1, block: 0.05, slope: 0.05, beam: 0.1 };   // how finely a careful student reads each scale
const work = (id, h, list = P[id].list) => list.map(x => { const v = E.reading(Object.assign(P[id].setup(h), { [P[id].field]: x })); return { x, r: [Math.round(v / STEP[id]) * STEP[id]] }; });
for (const id in P) test(id + ': careful readings give the answer', () => {
  for (let n = 1; n <= 60; n++) {
    const p = P[id], h = p.make(seeded(n * 7919)), rows = work(id, h), a = p.range(rows, h);
    assert.strictEqual(E.missing(id, rows), null); assert.ok(rows.length >= p.need); assert.strictEqual(E.check(id, h, E.setupValue(id, h)), null);
    if (p.point) rows.map(o => p.point(o, h)).forEach(q => assert.ok(q.x >= a.x0 && q.x <= a.x && q.y >= 0 && q.y <= a.y, `${id}: off the graph ${q.x}, ${q.y}`));
    for (const some of [rows, rows.filter((_, i) => i % 2 === 0)]) p.answers(h).forEach(w => { const got = w.from(E.best(id, some, h), h); assert.ok(Math.abs(got / w.value - 1) <= 0.8 * p.tol[0] / 100, `${id} ${JSON.stringify(h)}: ${got} is not ${w.value}`); });
  }
});
test('the rings of a careful drawing give the same as the best line', () => {
  for (const id in P) {
    const h = P[id].make(seeded(77)), rows = work(id, h), b = E.best(id, rows, h), on = x => ({ x, y: b.c + b.m * x });
    const rings = { zero: () => [on(0), on(4)], up: () => [on(0), on(4)], card: () => [b], arms: () => rows.map(o => E.arms(o).far) }[P[id].graph]();
    P[id].answers(h).forEach(w => assert.ok(Math.abs(w.from(E.drawn(id, rings), h) - w.from(b, h)) < 1e-9, id));
  }
});
test('card: five different holes inside the card, and threads that cross at a good angle', () => {
  for (let n = 1; n <= 300; n++) {
    const h = P.card.make(seeded(n * 7919)), marks = work('card', h).map(o => o.r[0]), c = K.centre(h.shape), w = h.shape[1][0], turn = h.holes.map(([x, y]) => Math.atan2(x - c.x, y - c.y) / K.RAD);
    assert.strictEqual(new Set(h.holes.map(String)).size, 5); marks.forEach(x => assert.ok(x > 0.6 && x < w - 0.6, x + ' of ' + w)); assert.ok(Math.max(...turn) - Math.min(...turn) > 35, 'threads almost in one line: ' + turn);
  }
});
test('knot: every pair of loads holds every hidden weight with both strings well above the level', () => {
  for (let S = 3.2; S <= 4.4; S += 0.05) E.PAIRS.forEach(([p, q]) => { const a = K.lean({ P: p, Q: q, S }); assert.ok(a.p > 10 && a.q > 10 && a.p < 74 && a.q < 74, [p, q, S, a.p, a.q].join()); });
});
test('lever: the 100 g mass always stays on the rule', () => { for (const X of [70, 145]) for (const cog of [47.8, 52.2]) for (const arm of E.ARMS) { const at = K.needs({ load: X, arm, eff: 100, cog }); assert.ok(at > 54 && at < 97, at); } });
test('a reading counts only when the bench has been worked', () => {
  assert.strictEqual(E.unready(E.bench({ load: 100, arm: 20, pos: 70 })), null); assert.strictEqual(E.unready(E.bench({ load: 100, arm: 20, pos: 75 })), 'toastTilt');
  assert.strictEqual(E.unready(E.bench({ kind: 'block' })), 'toastPull'); assert.strictEqual(E.unready(E.bench({ kind: 'block', phase: 'stopped', time: 9 })), null);
  assert.strictEqual(E.unready(E.bench({ kind: 'beam' })), 'toastEven'); assert.strictEqual(E.unready(E.bench({ kind: 'beam', used: K.weigh(20) })), null); assert.strictEqual(E.unready(E.bench({ kind: 'slope' })), null);
});
test('the set-up checks accept a correct set-up only', () => {
  const at = (id, h, list) => list.map(x => E.check(id, h, x));
  assert.deepStrictEqual(at('lever', { cog: 49.7 }, [49.7, 49.8, 50, NaN]), [null, null, 'chkRule', 'chkEmpty']); assert.deepStrictEqual(at('card', { shape: [[0, 0], [14.2, 0]] }, [14.2, 14.5]), [null, 'chkRule']);
  assert.deepStrictEqual(at('knot', { show: 97 }, [97, 98, 103]), [null, null, 'chkAngle']); assert.deepStrictEqual(at('block', { block: 2.3 }, [2.3, 2.4]), [null, 'chkBalance']); assert.deepStrictEqual(at('beam', { rest: 9.5 }, [9.5, 10.5]), [null, 'chkPointer']); assert.deepStrictEqual(at('slope', { show: 23 }, [23, 27]), [null, 'chkAngle']);
});

// ---------- marking ----------
// One student: careful readings, rings on the best line, answers worked out from them. The other arguments spoil one part of the work.
function marked(id, n, { spoil = r => r, rings, answer = v => v } = {}) {
  const p = P[id], h = p.make(seeded(n * 7919)), truth = list => list.map(x => ({ x, truth: E.reading(Object.assign(p.setup(h), { [p.field]: x })) }));
  const rows = truth(p.list).map((o, i) => ({ ...o, r: [Number(spoil(Math.round(o.truth / STEP[id]) * STEP[id], i).toFixed(2))] })), a = p.range(rows, h), b = E.best(id, rows, h), on = x => ({ x, y: b.c + b.m * x });
  const own = rings ? rings(a, rows) : { card: () => [b], arms: () => rows.map(o => E.arms(o).far) }[p.graph]?.() || [on(0), on(4)], line = E.drawn(id, own);
  return E.mark(id, h, rows, own, Object.fromEntries(p.answers(h).map(q => [q.id, Number(answer(q.from(line, h), q, line, rows).toFixed(q.digits))])));
}
// Rings that nobody has moved, and answers worked out from the readings without the drawing
const untouched = (id, n, rings) => { const p = P[id], h = p.make(seeded(n * 7919)); return marked(id, n, { rings, answer: (v, q, L, rows) => q.from(E.best(id, rows, h), h) }); };
const each = f => { for (const id in P) for (let n = 1; n <= 60; n++) f(id, n); };
test('marking: careful work is good, and nothing in it is called wrong', () => each((id, n) => assert.deepStrictEqual((({ level, wrote, math }) => ({ level, wrote, math }))(marked(id, n)), { level: 'good', wrote: [], math: [] }, id + n)));
test('marking: rings that nobody has moved are never good', () => each((id, n) => assert.notStrictEqual(marked(id, n, { rings: (a, rows) => E.start(id, a, rows.length) }).level, 'good', id + n)));
test('marking: a right answer without a drawing is not good, and the drawing is named', () => each((id, n) => { const m = untouched(id, n, (a, rows) => E.start(id, a, rows.length)); assert.deepStrictEqual([m.level, m.math, m.off], ['fair', [], true], id + n); }));
test('marking: three readings are enough to see that nobody has moved the rings', () => {
  for (const id in P) for (let n = 1; n <= 60; n++) for (let from = 0; from + 3 <= P[id].list.length; from++) {
    const h = P[id].make(seeded(n * 7919)), rows = work(id, h, P[id].list.slice(from, from + 3)); assert.ok(E.away(id, h, rows, E.start(id, P[id].range(rows, h), 3)), id + n + ' from ' + from);
  }
});
test('knot: one ring of five that nobody has moved is seen', () => { for (let n = 1; n <= 60; n++) for (let i = 0; i < 5; i++) { const m = untouched('knot', n, (a, rows) => rows.map((o, k) => (k === i ? E.start('knot', a, 5)[k] : E.arms(o).far))); assert.deepStrictEqual([m.level, m.off], ['fair', true], n + ' ring ' + i); } });
test('knot: the feedback can name the rings that are off, and only those', () => {
  for (let n = 1; n <= 60; n++) { const h = P.knot.make(seeded(n * 7919)), rows = work('knot', h, P.knot.list), a = P.knot.range(rows, h), begin = E.start('knot', a, 5), at = off => rows.map((o, k) => (off.includes(k) ? begin[k] : E.arms(o).far)); for (const off of [[0], [3], [1, 4], [0, 1, 2, 3, 4]]) assert.deepStrictEqual(E.astray('knot', h, rows, at(off)), off); }
  assert.deepStrictEqual(E.astray('card', {}, [], []), []);
});
test('marking: one reading that is a number off is named, and the work is not good', () => each((id, n) => { const m = marked(id, n, { spoil: (v, i) => (i === 2 ? v + (id === 'knot' ? 10 : 1) : v) }); assert.deepStrictEqual(m.wrote, [2], id + n); assert.notStrictEqual(m.level, 'good', id + n); }));
test('marking: wrong arithmetic is named and is not good, even when it lands near the true value', () => {
  const h = { X: 103, cog: 50 }, rows = E.ARMS.map(x => { const p = Number(K.needs({ load: 103, arm: x, eff: 100, cog: 50 }).toFixed(1)); return { x, truth: p, r: [p] }; }), rings = [{ x: 0, y: 0 }, { x: 20, y: 20.6 }];
  const m = E.mark('lever', h, rows, rings, { X: 98 }); assert.deepStrictEqual([m.level, m.math], ['fair', ['X']]);
});
test('marking: an answer worked out from the readings is right, also when the ring stands a little off', () => {
  const h = { mu: 0.4, block: 2 }, rows = E.PUT.map(x => ({ x, truth: 0.4 * (2 + x), r: [0.4 * (2 + x)] })), m = E.mark('block', h, rows, [{ x: 0, y: 0 }, { x: 5, y: 2.15 }], { mu: 0.4 });
  assert.deepStrictEqual([m.level, m.math], ['good', []]);
});
test('marking: a line near every point is not good when it is tilted so far that its answer is not even fair', () => {
  const h = { mu: 0.4, block: 2 }, rows = E.PUT.map(x => ({ x, truth: 0.4 * (2 + x), r: [0.4 * (2 + x)] })), at = m => E.mark('block', h, rows, [{ x: 0, y: 0 }, { x: 5, y: 5 * m }], { mu: 0.4 }).level;
  assert.deepStrictEqual([at(0.44), at(0.455)], ['good', 'fair']);
});
test('marking: an answer rounded to two figures is no mistake in the arithmetic', () => {
  const h = P.lever.make(seeded(7919)); h.X = 106; const id = 'lever', rows = work(id, h).map(o => Object.assign(o, { truth: o.r[0] })), a = P[id].range(rows, h), b = E.best(id, rows, h), on = x => ({ x, y: b.c + b.m * x }), rings = [on(0), on(a.x)];
  assert.strictEqual(Number(b && P[id].answers(h)[0].from(b, h).toPrecision(2)), 110);
  assert.deepStrictEqual(E.mark(id, h, rows, rings, { X: 110 }).math, []); assert.deepStrictEqual(E.mark(id, h, rows, rings, { X: 111 }).math, ['X']);
  h.X = 134; const more = work(id, h).map(o => Object.assign(o, { truth: o.r[0] })), m = E.best(id, more, h).m; assert.deepStrictEqual(E.mark(id, h, more, [on(0), { x: 20, y: 20 * m }], { X: 140 }).math, []);   // 134.5, then 135, then 140
});
test('knot: an answer without the angle is never right, whichever three pairs are used, or one alone', () => {
  const plain = P.knot.list.map(i => Math.hypot(...E.PAIRS[i])).sort((a, b) => a - b); assert.ok((plain[0] + plain[1] + plain[2]) / 3 > 4.4 * 1.1, plain.join());
  for (let n = 1; n <= 300; n++) {
    assert.strictEqual(marked('knot', n, { answer: (v, q, L, rows) => rows.reduce((a, o) => a + Math.hypot(...E.PAIRS[o.x]), 0) / rows.length }).level, 'poor', 'mean ' + n);
    assert.notStrictEqual(marked('knot', n, { answer: () => plain[0] }).level, 'good', 'one ' + n);
  }
});
test('knot: work saved with the loads used before December 2026 is still read and marked', () => {
  const h = { S: 3.8, show: 90 }, rows = work('knot', h, [0, 1, 2, 3, 4]).map(o => Object.assign(o, { truth: o.r[0] }));
  assert.deepStrictEqual(E.PAIRS.slice(0, 5), [[2.5, 2.5], [2, 3], [3, 3], [3, 3.5], [4, 4]]); assert.strictEqual(E.mark('knot', h, rows, rows.map(o => E.arms(o).far), { S: 3.8 }).level, 'good');
});
test('lever: an answer with distances from 50 cm is named and never good, and the balancing point is never near 50 cm', () => {
  for (let n = 1; n <= 300; n++) {
    const h = P.lever.make(seeded(n * 7919)); assert.ok(Math.abs(h.cog - 50) > 1.45 && Math.abs(h.cog - 50) < 2.25, h.cog); assert.strictEqual(marked('lever', n).middle, false, 'right ' + n);
    for (const f of [rows => rows.reduce((a, o) => a + (o.r[0] - 50) / o.x, 0) / rows.length, rows => K.fitZero(rows.map(o => ({ x: o.x, y: o.r[0] - 50 }))).m, rows => (rows[4].r[0] - 50) / rows[4].x]) {
      let got; const m = marked('lever', n, { answer: (v, q, L, rows) => (got = Math.round(100 * f(rows))) }); if (got >= 100 && got % 10 === 0) continue;   // such as 150: it may also be a right 145, rounded to two figures
      assert.ok(m.middle && m.level !== 'good', n + ' ' + JSON.stringify([h, m]));
    }
  }
});
test('marking: a line drawn 2 pixels off on a small phone is still good work', () => {
  for (let n = 1; n <= 60; n++) for (const [s, e] of [[2, -2], [-2, 2]]) for (const id of ['lever', 'block', 'slope', 'beam']) {
    const m = marked(id, n, { rings: (a, rows) => { const b = E.best(id, rows, P[id].make(seeded(n * 7919))), px = (a.y - a.y0) / 230, x = a.x * 0.75; return [{ x: 0, y: id === 'beam' ? b.c + s * px : 0 }, { x, y: b.c + b.m * x + e * px }]; } }); assert.strictEqual(m.level, 'good', id + n);
  }
});
test('marking: a slope the wrong way up, or x and y in the wrong places, is never good', () => {
  for (let n = 1; n <= 300; n++) {
    assert.notStrictEqual(marked('lever', n, { answer: (v, q, L) => 100 / L.m }).level, 'good', 'lever ' + n);
    assert.notStrictEqual(marked('card', n, { answer: (v, q, c) => (q.id === 'gx' ? c.y : c.x) }).level, 'good', 'card ' + n);
  }
});
