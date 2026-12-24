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
test('typical mistakes are never good', () => {
  const wrong = {   // what the student writes down or works out wrongly
    plane: { ring: 1.2 }, half: { slip: (r, v, s) => [r[0] - 6] }, depth: { slip: (r, v, s) => [r[1], r[0]] }, convex: { result: r => ({ fm: 2 * r.fm }) }, concave: { slip: r => [r[0] + 1] }, liquid: { slip: r => [r[1], r[0]] }, pool: { slip: r => [r[1], r[0]] }, pair: { result: r => ({ ...r, pick: r.pick === 10 ? 15 : 10 }) }, slit: { result: r => ({ nm: r.nm / 2 }) }
  };
  for (const id of IDS) for (let n = 1; n <= 100; n++) {
    const h = made(id, n), w = wrong[id], rows = work(id, h, seeded(n + 9), w.slip), ring = lineOf(id, rows, h, w.ring), r = answer(id, h, { ...ring, y: Math.abs(ring.y) }), m = E.mark(id, h, rows, ring, w.result ? w.result(r) : r); assert.notStrictEqual(m.level, 'good', id);
    if (w.slip) assert.ok(m.wrote.length, id + ': the wrong readings are named'); if (w.result && id !== 'pair') assert.ok(m.math.length, id + ': the arithmetic is named'); if (id === 'pair') assert.deepStrictEqual(m.wrong, ['pick']);
  }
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
