// A careful student must reach the marked value from what the lab shows, for any hidden values. Typical mistakes must not.
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js');
const P = E.PRACTICALS, IDS = Object.keys(P);
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const made = (id, n) => P[id].make(seeded(n * 7919));
// A reading at each value of the list: rulers up to half a small line off and rounded to 0.1 cm, the screw up to one line beside the exact place. slip: what the student writes instead
function work(id, h, rnd, slip = r => r) {
  return P[id].list.map(x => {
    const s = P[id].setup(h); E.choose(id, s, x); if (s.to) assert.strictEqual(E.unready(s), 'toastRun'); E.finish(s);
    if (id === 'wire') { assert.strictEqual(E.unready(s), 'toastLevel'); E.settle(s); const m = s.m; E.turn(s, m + (rnd() < 0.5 ? 0.01 : -0.01)); if (!K.level(s)) E.turn(s, m); } assert.strictEqual(E.unready(s), null);
    const o = E.row(id, s, x), see = o.truth.map(v => (id === 'wire' ? v : Number((v + (rnd() - 0.5) * 0.1).toFixed(1)))); o.r = slip(see, x, h).map(v => Number(v.toFixed(2))); return o;
  });
}
// The student's own line: its ends up to 0.5% of the graph away from the best one, and steeper by the factor m
function lineOf(id, rows, h, rnd, m = 1) {
  const L = E.best(id, rows, h), a = E.axes(id, rows, h), H = a.y - a.y0, at = x => ({ x, y: L.c + L.m * x + (rnd() - 0.5) * 0.01 * H });
  if (P[id].rings === 1) { const x = Math.min(a.x, a.y / L.m) * 0.8, q = at(x); return [{ x, y: q.y * m }]; } const p = at(a.x * 0.1), q = at(a.x * 0.8); return [p, { x: q.x, y: p.y + (q.y - p.y) * m }];
}
const answer = (id, h, rings) => Object.fromEntries(P[id].answers(h).map(a => [a.id, Number(a.from(E.drawn(id, rings), h).toFixed(a.digits))]));
const marked = (id, n, slip, m) => { const h = made(id, n), rnd = seeded(n * 31 + 7), rows = work(id, h, rnd, slip), rings = lineOf(id, rows, h, rnd, m); return { h, rows, rings, m: E.mark(id, h, rows, rings, answer(id, h, rings)) }; };

for (const id of IDS) test(id + ': careful work is good', () => {
  for (let n = 1; n <= 500; n++) {
    const { h, rows, m } = marked(id, n), a = E.axes(id, rows, h); assert.ok(rows.length >= P[id].need);
    E.points(id, rows, h).forEach(q => assert.ok(q.x >= 0 && q.x <= a.x && q.y >= a.y0 && q.y <= a.y, `${id}: off the graph ${q.x}, ${q.y}`));
    assert.deepStrictEqual([m.level, m.swap, m.wrote, m.math], ['good', [], [], []], `${id} ${JSON.stringify(h)} ${m.errors}`); assert.strictEqual(E.check(id, h, E.setupValue(id, h)), null);
  }
});
test('every reading fits on its scale, and the rule never bends by more than an eighth of its length', () => {
  for (const id of IDS) for (let n = 1; n <= 300; n++) { const h = made(id, n); work(id, h, () => 0.5).forEach(o => { o.truth.forEach(v => assert.ok(v >= 1 && v < (id === 'wire' ? 9 : 15.5), `${id}: ${v}`)); if (id !== 'wire') { const q = P[id].setup(h); E.choose(id, q, o.x); E.finish(q); assert.ok(K.sag(q) < q.L / 8, `${id} ${K.sag(q)}`); } }); }
});
test('rings that nobody has moved are never good or fair', () => { for (const id of IDS) for (let n = 1; n <= 300; n++) { const h = made(id, n), rows = work(id, h, seeded(n + 5)), rings = E.start(id, E.axes(id, rows, h)), a = P[id].answers(h)[0], own = a.from(E.drawn(id, rings), h); if (own > 0) assert.strictEqual(E.mark(id, h, rows, rings, { [a.id]: own }).level, 'poor', id); else assert.ok(Number.isNaN(own), id); } });
test('a line that nobody has laid is not good, even with the answer that the points give', () => {
  for (const id of IDS) for (let n = 1; n <= 300; n++) { const { h, rows } = marked(id, n), a = P[id].answers(h)[0], rings = E.start(id, E.axes(id, rows, h)), m = E.mark(id, h, rows, rings, { [a.id]: Number(a.from(E.best(id, rows, h), h).toFixed(a.digits)) }); assert.deepStrictEqual([m.off, m.level], [true, 'fair'], id); }
});
test('a line that rightly passes by one wrong reading is not blamed, but the wrong reading still costs the good mark', () => {
  for (const id of IDS) for (let n = 1; n <= 100; n++) { const { h, rows, rings } = marked(id, n); rows.forEach((o, i) => { const list = rows.slice(), last = o.r.length - 1; list[i] = { ...o, r: o.r.map((v, k) => (k === last ? Number((v * 0.8).toFixed(2)) : v)) }; const m = E.mark(id, h, list, rings, answer(id, h, rings)); assert.deepStrictEqual([m.off, m.wrote, m.level], [false, [[i, last]], 'fair'], `${id} ${i}`); }); }
});
test('rings that nobody has moved are seen with any readings that are enough for the graph', () => {
  for (const id of IDS) for (let n = 1; n <= 60; n++) { const { h, rows } = marked(id, n); for (let from = 0; from < rows.length; from++) for (let to = from + E.LEAST; to <= rows.length; to++) { const some = rows.slice(from, to); assert.ok(E.away(id, some, h, E.start(id, E.axes(id, some, h))), `${id} ${JSON.stringify(h)} ${from} ${to}`); } }
});
test('no reading may be left out to make a leaning line right, when none of them is a slip', () => {
  let seen = 0; for (const id of IDS) for (let n = 1; n <= 300; n++) for (const [d, e] of [[0.055, -0.055], [-0.055, 0.055], [0.07, -0.07], [-0.07, 0.07], [0.078, 0], [-0.078, 0], [0, 0.078], [0, -0.078]]) {
    const { h, rows } = marked(id, n), a = E.axes(id, rows, h), b = E.best(id, rows, h), xs = E.points(id, rows, h).map(q => q.x), x0 = Math.min(...xs), x1 = Math.max(...xs), at = (x, up) => ({ x, y: b.c + b.m * x + up * (a.y - a.y0) }), rings = P[id].rings === 1 ? [at(x1, e)] : [at(x0, d), at(x1, e)], L = E.drawn(id, rings);
    if (P[id].answers(h).some(q => [q.value, q.from(b, h)].every(v => !(Math.abs(q.from(L, h) / v - 1) <= 1.05 * P[id].tol[1] / 100)))) { seen++; assert.ok(E.away(id, rows, h, rings), `${id} ${JSON.stringify(h)}, ${d}, ${e}`); }
  }
  assert.ok(seen > 500, String(seen));
});
test('a line that is tilted too far is not good, even with the right answer, and one that is only a little off is', () => {
  for (const id of IDS) for (let n = 1; n <= 200; n++) {
    const { h, rows } = marked(id, n), a = E.axes(id, rows, h), H = a.y - a.y0, xs = E.points(id, rows, h).map(q => q.x), B = E.best(id, rows, h), [q] = P[id].answers(h), right = { [q.id]: Number(q.value.toFixed(q.digits)) };
    const lo = P[id].rings === 1 ? 0 : Math.min(...xs), hi = Math.max(...xs), at = d => { const y = x => B.c + B.m * x, up = { x: hi, y: y(hi) + d * H }; return P[id].rings === 1 ? [up] : [{ x: lo, y: y(lo) - d * H }, up]; };
    for (const d of [0.07, -0.07]) { const own = q.from(E.drawn(id, at(d)), h), out = [q.value, q.from(B, h)].every(v => !(Math.abs(own / v - 1) * 100 <= P[id].tol[1] * 1.1)); if (out) assert.deepStrictEqual([E.mark(id, h, rows, at(d), right).off, E.mark(id, h, rows, at(d), right).level], [true, 'fair'], `${id} ${d}`); }
    for (const d of [0.0195, -0.0195]) assert.strictEqual(E.mark(id, h, rows, at(d), right).off, false, `${id} ${d}`);
  }
});
test('when only the rounding costs the good mark, the feedback says so', () => {
  let seen = 0;
  for (const id of IDS) for (let n = 1; n <= 300; n++) { const { h, rows, rings, m } = marked(id, n), [[key, v]] = Object.entries(answer(id, h, rings)); assert.deepStrictEqual([m.off, m.round], [false, false], id); const q = E.mark(id, h, rows, rings, { [key]: Number(v.toPrecision(2)) }); assert.strictEqual(q.round, q.level !== 'good', id); seen += q.round; assert.strictEqual(E.mark(id, h, rows, rings, { [key]: Number(v.toPrecision(3)) }).level, 'good', id); }
  assert.ok(seen > 20, 'only ' + seen);
});
test('the two pins of one distance in each other’s place are named as such', () => { for (let n = 1; n <= 100; n++) { let k = 0; const { m } = marked('span', n, r => (k++ === 4 ? [r[1], r[0]] : r)); assert.deepStrictEqual([m.swap, m.wrote], [[[4, 0, 1]], []]); assert.notStrictEqual(m.level, 'good'); } });
test('typical mistakes are never good, and the feedback names them', () => {
  const slips = {   // what is written down instead of the right reading, and how many places are then wrong
    wire: [r => [Math.floor(r[0]) + (r[0] % 1) / 10], 1], end: [(r, x, h) => [r[0] - E.setupValue('end', h)], 1], middle: [(r, x, h) => [r[0] - h.z], 1], span: [r => [r[0], r[1] - r[0]], 1]
  }, sums = {   // the arithmetic, with the right line
    wire: ['Y', v => v / 4], end: ['stone', v => 1 / v], middle: ['E', (v, h) => v * h.d], span: ['far', v => v ** 3 / 1e4]
  };
  for (const id of IDS) for (let n = 1; n <= 100; n++) {
    const a = marked(id, n, slips[id][0]); assert.notStrictEqual(a.m.level, 'good', id); assert.ok(a.m.wrote.length >= a.rows.length - 2, `${id}: ${a.m.wrote.length} of ${a.rows.length}`);
    const { h, rows, rings } = marked(id, n), right = answer(id, h, rings), [key, wrong] = sums[id], b = E.mark(id, h, rows, rings, { [key]: Number(wrong(right[key], h).toFixed(4)) }); assert.notStrictEqual(b.level, 'good', id); assert.deepStrictEqual(b.math, [key], id);
    assert.notStrictEqual(marked(id, n, undefined, 1.25).m.level, 'good', id + ': a line that is much too steep');
  }
});
test('a balance without the zero of the pin: the reading itself must not pass as the depression', () => { for (let n = 1; n <= 100; n++) { const h = made('end', n), rows = work('end', h, () => 0.5), L = K.fitZero(rows.map(o => ({ x: o.x, y: o.r[0] }))); assert.ok(Math.abs(E.sunk(h) / L.m / h.stone - 1) > 0.08); } });
test('an answer rounded to two digits is not called wrong arithmetic', () => { for (const id of IDS) for (let n = 1; n <= 200; n++) { const { h, rows, rings } = marked(id, n), [[key, v]] = Object.entries(answer(id, h, rings)); assert.deepStrictEqual(E.mark(id, h, rows, rings, { [key]: Number(v.toPrecision(2)) }).math, [], `${id} ${v}`); } });
test('the set-up: the scale must be read to one small line, and the left knife edge is not the right one', () => {
  for (const id of IDS) for (let n = 1; n <= 50; n++) { const h = made(id, n), v = E.setupValue(id, h), one = P[id].cfg === 'screw' ? 0.01 : 0.1; assert.strictEqual(E.check(id, h, Number((v + one).toFixed(3))), null, id); assert.match(E.check(id, h, v + 2.5 * one), /^chk(Screw|Scale|Other)$/, id); assert.strictEqual(E.check(id, h, NaN), 'chkEmpty', id); if (id === 'span') assert.strictEqual(E.check(id, h, h.a), 'chkLeft'); }
});
test('the bench starts with the first value of the list, so that a student who does not press it reads the right thing', () => { for (const id of IDS) { const h = made(id, 3), s = P[id].setup(h), q = P[id].setup(h); E.choose(id, q, P[id].list[0]); assert.deepStrictEqual(s, q, id); } });
test('a load of zero can be read at once, and only the wire needs its bubble', () => { assert.strictEqual(E.unready(P.middle.setup(made('middle', 1))), null); assert.strictEqual(E.unready(P.wire.setup(made('wire', 1))), 'toastLevel'); });
test('a new distance takes the load off, so that the pin can be read without it', () => { const h = made('span', 2), s = P.span.setup(h); E.finish(s); E.choose('span', s, 70); assert.deepStrictEqual([s.phase, s.M, s.L], ['rest', 0, 70]); assert.strictEqual(E.unready(s), 'toastRun'); });
test('the constant and the predictions with a number are worked out right', () => {
  assert.ok(Math.abs(E.BAR - 0.9 ** 3 / (4 * 0.028 * 1e-9 * 0.01) / 1e9) < 0.5); assert.strictEqual(P.wire.guess(), 0.5 * 2); assert.strictEqual(P.end.guess(), 2 * 3); assert.strictEqual(P.middle.guess(), 1.5 * 5); assert.strictEqual(P.span.guess(), 2 ** 3);
});
test('a bench that moves ends at the load that was chosen, in one step or in many', () => { for (const kind of E.KINDS) { const a = E.finish(E.bench({ kind })), b = E.bench({ kind }); E.begin(b); for (let i = 0; i < 500 && b.phase === 'go'; i++) E.step(b, 1 / 60); assert.strictEqual(b.phase, 'done', kind); assert.strictEqual(a.M, b.M, kind); assert.strictEqual(b.M, b.to, kind); } });
test('Explore Mode: no choice bends a rule by more than an eighth of its length or passes the end of a scale', () => {
  for (const [kind, top, lengths] of [['end', 250, [30, 70]], ['middle', 1000, [40, 90]]]) for (const v of Object.values(K.RULE)) for (const d of [5, 8]) for (const L of lengths) for (const lie of ['flat', 'edge']) { const s = E.bench({ kind, d, L, lie, ...v, M: top }); assert.ok(K.sag(s) <= L / 7.9, `${kind} ${d} ${L} ${K.sag(s)}`); assert.ok(K.pointer(s) < 15.5); }
  for (const Y of Object.values(K.METAL)) assert.ok(K.needs(E.bench({ kind: 'wire', Y, d: 0.6, L: 3, M: 3 })) < 10);
});
test('a slope upside down, or left out, is never good by luck', () => {
  for (const [id, key, k] of [['wire', 'Y', h => K.G * E.WIRE / K.face(h.d)], ['middle', 'E', h => E.BAR / h.d ** 3]]) for (let n = 1; n <= 500; n++) { const { h, rows, rings } = marked(id, n), m = E.drawn(id, rings).m; for (const v of [k(h) * m, k(h)]) assert.strictEqual(E.mark(id, h, rows, rings, { [key]: Number(v.toPrecision(3)) }).level, 'poor', `${id} ${JSON.stringify(h)}`); }
});
