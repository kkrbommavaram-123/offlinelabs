// A careful student must reach the marked value from what the lab shows, for any hidden values. Typical mistakes must not.
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js');
const P = E.PRACTICALS, IDS = Object.keys(P);
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const STEP = { angle: 1, fine: 0.01, tape: 1, rule: 0.1 };   // how finely a careful student reads each scale
const made = (id, n) => P[id].make(seeded(n * 7919));
// What a careful student does: every image is sharp, somewhere in the range that looks sharp, and each scale is read to the nearest small line. slip: a change of the readings
function work(id, h, rnd, slip = r => r) {
  return P[id].list.filter(v => E.takes(id, v)).map(v => {
    const s = P[id].setup(h); s[P[id].field] = v; if (P[id].put) P[id].put(s, v, h);
    if (s.at) E.eyes(id).forEach(e => { const [lo, hi, by, wide] = K.FOCUS[id], to = K.target(s, e); assert.ok(to > lo + wide && to < hi - wide, `${id}: ${to} is off the scale`); let a; do a = Math.round((to + (rnd() * 2 - 1) * wide) / by) * by; while (Math.abs(a - to) > wide); s.at[e || 'one'] = a; });
    assert.strictEqual(E.unready(s), null, id); const o = E.row(id, s), q = STEP[P[id].cfg]; o.r = slip(o.truth.map(x => Number((Math.round(x / q) * q).toFixed(3))), v, s); return o;
  });
}
const lineOf = (id, rows, h, m = 1) => { const L = E.best(id, rows, h), a = E.axes(id, rows, h); return P[id].graph === 'level' ? { x: 1, y: L.y * m } : { x: a.x * 0.7, y: L.m * m * a.x * 0.7 }; };
// The answers that a student works out from the own line; the second lens is the one closest to what is needed
function answer(id, h, ring) {
  const L = E.drawn(id, ring), r = {}; P[id].answers(h).filter(a => !a.list).forEach(a => { r[a.id] = Number(a.from(L, h).toFixed(a.digits)); });
  if (id === 'pair') { const need = 1 / E.wanted(h) - 1 / r.fx; r.pick = E.LENSES.reduce((b, c) => (Math.abs(1 / c - need) < Math.abs(1 / b - need) ? c : b)); } return r;
}

for (const id of IDS) test(id + ': careful work is good', () => {
  for (let n = 1; n <= 300; n++) {
    const h = made(id, n), rnd = seeded(n * 31 + 7), rows = work(id, h, rnd), a = E.axes(id, rows, h); assert.ok(rows.length >= P[id].need);
    E.points(id, rows, h).forEach(q => assert.ok(q.x >= a.x0 && q.x <= a.x && q.y >= a.y0 && q.y <= a.y, `${id}: off the graph ${q.x}, ${q.y}`));
    const ring = lineOf(id, rows, h, 0.99 + 0.02 * rnd()), m = E.mark(id, h, rows, ring, answer(id, h, ring)); assert.strictEqual(m.level, 'good', `${id} ${JSON.stringify(h)}: ${JSON.stringify(m)}`);
    assert.strictEqual(E.check(id, h, E.setupValue(id, h)), null);
  }
});
test('a ring that nobody has moved is never good or fair', () => {
  for (const id of IDS) for (let n = 1; n <= 100; n++) { const h = made(id, n), rows = work(id, h, seeded(n + 5)), ring = E.start(id, E.axes(id, rows, h)); assert.strictEqual(E.mark(id, h, rows, ring, answer(id, h, ring)).level, 'poor', id); }
});
test('a line near every point is seen too when its answer is not even fair, and a line 4 pixels off is not', () => {
  let seen = 0; for (const id of IDS.filter(q => P[q].graph === 'zero')) for (let n = 1; n <= 100; n++) for (const d of [0.07, -0.07, 4 / 230, -4 / 230]) {
    const h = made(id, n), rows = work(id, h, seeded(n + 5)), a = E.axes(id, rows, h), far = Math.max(...E.points(id, rows, h).map(q => q.x)), ring = { x: far, y: E.best(id, rows, h).m * far + d * (a.y - a.y0) }, L = E.drawn(id, ring), off = E.away(id, rows, h, ring);
    if (Math.abs(d) < 0.02) assert.ok(!off, id); else if (P[id].answers(h).some(q => q.from && !(Math.abs(q.from(L, h) / q.value - 1) <= 1.3 * P[id].tol[1] / 100))) { seen++; assert.ok(off, `${id} ${JSON.stringify(h)}`); }
  }
  assert.ok(seen > 100, String(seen));
});
test('an answer rounded to two figures is no mistake in the arithmetic, an answer 12% off is', () => {
  let seen = 0; for (const id of IDS) for (let n = 1; n <= 100; n++) {
    const h = made(id, n), rows = work(id, h, seeded(n * 31 + 7)), ring = lineOf(id, rows, h), own = answer(id, h, ring), L = E.drawn(id, ring);
    for (const q of P[id].answers(h).filter(a => !a.list)) {
      const v = q.from(L, h), got = Number(v.toPrecision(2)), math = x => E.mark(id, h, rows, ring, { ...own, [q.id]: x }).math; assert.ok(!math(got).includes(q.id), `${id} ${q.id}: ${got} for ${v}`);
      const rough = [got, v].map(x => Math.abs(x / q.value - 1) * 100 <= P[id].tol[0]); if (rough[1]) assert.strictEqual(E.mark(id, h, rows, ring, { ...own, [q.id]: got }).coarse.includes(q.id), !rough[0], `${id} ${q.id}: ${got} for ${v}`);   // the rounding alone is named when it costs the "good"
      for (const x of [1.12 * v, 0.88 * v].map(y => Number(y.toPrecision(2)))) if (Math.abs(x - v) > 10 ** -q.digits) { seen++; assert.ok(math(x).includes(q.id), `${id} ${q.id}: ${x} for ${v}`); }
    }
  }
  assert.ok(seen > 100, String(seen));
});
test('an answer typed with three figures is not called rounded: 1.30 is wrong arithmetic, 1.3 is a rounded 1.33', () => {
  const h = { n: 1.33, half: 0.8 }, rows = work('liquid', h, seeded(5)), ring = lineOf('liquid', rows, h), m = text => E.mark('liquid', h, rows, ring, { n: 1.3 }, { n: text });
  assert.deepStrictEqual([m('1.30').coarse, m('1.30').math, m('1.3').coarse, m('1.3').math], [[], ['n'], ['n'], []]); assert.strictEqual(m('1.30').level, 'fair');
});
test('a reading one small line beside the nearest one is not called wrong, two lines are', () => {
  for (const id of ['plane', 'half', 'slit']) for (let n = 1; n <= 100; n++) for (const d of [1, -1]) {
    const h = made(id, n), rows = work(id, h, seeded(n + 3)), last = rows[2], c = last.r.length - 1, near = Math.round(last.truth[c]), ring = lineOf(id, rows, h), wrote = v => { last.r[c] = v; return E.mark(id, h, rows, ring, answer(id, h, ring)).wrote.length; };
    assert.deepStrictEqual([wrote(near + d), wrote(near + 2.2 * d)], [0, 1], id);
  }
});
test('typical mistakes are never good', () => {
  const wrong = {   // what the student writes down or works out wrongly
    plane: { ring: 1.2 }, half: { slip: (r, v, s) => [r[0] - 6] }, depth: { slip: (r, v, s) => [r[1], r[0]] }, convex: { result: r => ({ fm: 2 * r.fm }) }, concave: { slip: r => [r[0] + 1] }, liquid: { slip: r => [r[1], r[0]] }, pool: { slip: r => [r[1], r[0]] }, pair: { result: r => ({ ...r, pick: r.pick === 10 ? 15 : 10 }) }, slit: { result: r => ({ nm: r.nm / 2 }) }
  };
  for (const id of IDS) for (let n = 1; n <= 100; n++) {
    const h = made(id, n), w = wrong[id], rows = work(id, h, seeded(n + 9), w.slip), ring = lineOf(id, rows, h, w.ring), r = answer(id, h, { ...ring, y: Math.abs(ring.y) }), m = E.mark(id, h, rows, ring, w.result ? w.result(r) : r); assert.notStrictEqual(m.level, 'good', id);
    if (w.slip) assert.ok(m.wrote.length, id + ': the wrong readings are named'); if (w.result && id !== 'pair') assert.ok(m.math.length, id + ': the arithmetic is named'); if (id === 'pair') assert.deepStrictEqual(m.wrong, ['pick']);
  }
});
test('a correction from the set-up that was forgotten, or has the wrong sign, is not good', () => {
  const other = { half: h => [{ ...h, zero: 0 }, { ...h, zero: -h.zero }], convex: h => [{ ...h, gap: 0 }, { ...h, gap: -h.gap }], liquid: h => [{ ...h, half: 0 }], pair: h => [{ ...h, zero: 0 }], concave: h => [{ ...h, spot: h.spot + 1 }] };
  for (const id of Object.keys(other)) { let good = 0, all = 0; for (let n = 1; n <= 300; n++) { const h = made(id, n), rows = work(id, h, seeded(n + 17)), ring = lineOf(id, rows, h); for (const wrong of other[id](h)) { all++; if (E.mark(id, h, rows, ring, answer(id, h, lineOf(id, rows, wrong))).level === 'good') good++; } } assert.ok(good <= all / 100, `${id}: ${good} of ${all} are good`); }
});
test('a reading of an image that was not sharp is named, and right answers are then only fair', () => {
  for (const id of Object.keys(K.FOCUS)) { const h = made(id, 3), rows = work(id, h, seeded(4)); rows[1].blur[0] = 5 * K.FOCUS[id][3]; const ring = lineOf(id, rows, h), m = E.mark(id, h, rows, ring, answer(id, h, ring)); assert.deepStrictEqual(m.blurred, [[1, 0]]); assert.strictEqual(m.level, 'fair'); }
});
test('the bench refuses a reading that makes no sense', () => {
  assert.strictEqual(E.unready(E.bench({ kind: 'half', i: 45 })), 'toastTrapped'); assert.strictEqual(E.unready(E.bench({ kind: 'concave', u: 12, f: 10 })), 'toastFar'); assert.strictEqual(E.unready(E.bench({ kind: 'pair', f: 20, g: 20, at: { one: 40 } })), 'toastBlur'); for (const kind of E.KINDS) assert.strictEqual(E.unready(E.settle(E.bench({ kind }))), null, kind);
  for (let n = 1; n <= 200; n++) assert.strictEqual(K.leaves({ i: 45, n: made('half', n).n }), null, 'at 45° all light stays inside');
});
test('the set-up checks accept a correct value only, and know the angle to the mirror', () => {
  const at = (id, h, list) => list.map(x => E.check(id, h, x)); assert.deepStrictEqual(at('plane', { g: 30 }, [60, 61, 30, 45, NaN]), [null, null, 'chkNormal', 'chkScale', 'chkEmpty']); assert.deepStrictEqual(at('depth', { base: 2.18 }, [2.18, 2.19, 2.2]), [null, null, 'chkScale']); assert.deepStrictEqual(at('slit', { D: 2.05 }, [2.05, 2.5]), [null, 'chkScale']); assert.deepStrictEqual(at('convex', { gap: 0.5 }, [20.5, 20]), [null, 'chkScale']);
});
test('two lenses: only one lens of the box fits, whatever X is', () => {
  for (let f = 15; f <= 28; f += 0.1) for (const pick of E.LENSES) { const F = E.wanted({ f, pick }); assert.ok(F > 0 && F < 60); const fit = E.LENSES.map(g => Math.abs(K.join(f, g) / F - 1)).sort((a, b) => a - b); assert.ok(fit[0] < 0.01 && fit[1] > 0.1, `${f} ${pick}`); }
});
test('the graph opens only with three readings', () => { assert.strictEqual(E.missing([{}, {}]), 'toastMore'); assert.strictEqual(E.missing([{}, {}, {}]), null); });

test('the picture of the set-up shows the value that the set-up asks for', () => {
  for (const id of IDS) for (let n = 1; n <= 100; n++) {
    const h = made(id, n), s = E.scene(id, h), at = e => K.target(s, e); assert.strictEqual(s.first.v, E.shown(id, h)); assert.strictEqual(s.first.rule, P[id].cfg);
    if (id === 'plane') { assert.ok(Math.abs(K.meets(s) - E.setupValue(id, h)) < 1e-6 && s.x <= 10, 'the first ray stands at ' + K.meets(s)); assert.strictEqual(s.d, h.d); }
    if (id === 'half') assert.strictEqual(at(), h.zero);
    if (id === 'depth') { assert.strictEqual(at('cross'), h.base); assert.ok(K.sharp(s, 'cross')); assert.strictEqual(K.deep(s), 0); }
    if (id === 'convex') assert.ok(Math.abs(s.rod + s.gap - E.shown(id, h)) < 1e-9);
    if (id === 'concave') assert.ok(at() === h.spot && K.sharp(s));
    assert.strictEqual(P[id].setup(h).first, undefined);
  }
});

test('a reading that cannot be worked out is refused, a wrong one is not', () => {
  const ok = (id, r) => { const h = made(id, 3), s = P[id].setup(h); return E.possible(id, E.row(id, s, r), h); }, t = made('liquid', 3).half;
  assert.deepStrictEqual([ok('plane', [30, 90]), ok('plane', [30, 120]), ok('plane', [30, 89]), ok('plane', [30, 50])], [false, false, true, true]);
  assert.deepStrictEqual([ok('half', [90]), ok('half', [40]), ok('liquid', [10, t]), ok('liquid', [t, 10]), ok('liquid', [25, 10])], [false, true, false, false, true]);
  assert.strictEqual(ok('pair', [made('pair', 3).zero]), false);
  for (const id of IDS) for (const o of work(id, made(id, 5), seeded(6))) assert.ok(E.possible(id, o, made(id, 5)), id);
});

test('"good" needs a line that the student laid, also when the answers come from the readings', () => {
  for (const id of IDS) for (let n = 1; n <= 200; n++) {
    const h = made(id, n), all = work(id, h, seeded(n + 11)), right = lineOf(id, all, h), result = answer(id, h, right), what = `${id} ${JSON.stringify(h)}`;
    // the ring where the lab puts it, also with fewer readings: any that follow each other and are enough for the graph
    for (let from = 0; from < all.length; from++) for (let to = from + E.LEAST; to <= all.length; to++) {
      const rows = all.slice(from, to), m = E.mark(id, h, rows, E.start(id, E.axes(id, rows, h)), result);
      assert.ok(m.off && m.level !== 'good', `${what}: not moved, readings ${from + 1} to ${to}`);
    }
    const a = E.axes(id, all, h), px = (a.y - a.y0) / 230;
    for (const d of [0, 3, -3]) { const m = E.mark(id, h, all, { x: right.x, y: right.y + d * px }, result); assert.ok(!m.off, `${what}: a line ${d} pixels off on a small phone`); assert.strictEqual(m.level, 'good', what); }
  }
});

test('a line that passes by a misread point is not blamed; the reading is', () => {
  for (const id of IDS) for (let n = 1; n <= 100; n++) for (const size of [1.3, 0.7]) {
    const h = made(id, n), rows = work(id, h, seeded(n + 13)), right = lineOf(id, rows, h), result = answer(id, h, right), last = rows[rows.length - 1], c = last.r.length - 1;
    last.r[c] = Number((last.r[c] * size).toFixed(2)); if (!E.possible(id, last, h) || E.points(id, [last], h).some(q => !(q.x > 0 && q.y > 0))) continue;
    const m = E.mark(id, h, rows, right, result), what = `${id} ${JSON.stringify(h)}`; assert.ok(m.wrote.length && !m.off, what); assert.notStrictEqual(m.level, 'good', what);
    assert.ok(E.mark(id, h, rows, E.start(id, E.axes(id, rows, h)), result).off, what + ': not moved');
  }
});

test('the focal length of a convex mirror and of a concave lens may be typed with or without a minus sign', () => {
  const signed = Object.keys(E.PRACTICALS).flatMap(id => E.PRACTICALS[id].answers(E.PRACTICALS[id].make(() => 0.5)).filter(a => a.signed).map(a => id + ' ' + a.id));
  assert.deepStrictEqual(signed, ['convex fm', 'concave fl']);
  assert.deepStrictEqual(['-20', '20', '0', ''].map(v => E.number({ signed: true }, v)), [20, 20, 0, NaN]); assert.strictEqual(E.number({}, '-20'), -20, 'any other answer keeps its sign');
});
test('a focal length typed as -20.0 is marked like 20.0', () => {
  for (const id of ['convex', 'concave']) for (let n = 1; n <= 100; n++) {
    const h = made(id, n), rows = work(id, h, seeded(n + 13)), line = lineOf(id, rows, h), a = E.PRACTICALS[id].answers(h)[0], text = a.from(E.drawn(id, line), h).toFixed(1);
    const [plain, minus] = [text, '-' + text].map(typed => E.mark(id, h, rows, line, { [a.id]: E.number(a, typed) }, { [a.id]: typed }));
    assert.deepStrictEqual(minus, plain); assert.strictEqual(minus.level, 'good', id + ' ' + JSON.stringify(h));
  }
});
