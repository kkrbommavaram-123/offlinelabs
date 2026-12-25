// A careful student must reach the marked value from what the lab shows, for any hidden values.
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js');
const P = E.PRACTICALS;
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const LINES = Object.keys(P).filter(id => P[id].point), STEP = { wire: 1, pull: 0.05, force: 0.01, push: 0.005, choke: 0.005 };   // how finely a careful student reads each scale
const made = (id, n) => P[id].make(seeded(n * 7919));
// Dots drawn with a compass that is turned `slip` degrees too far or not far enough
function dotted(h, slip = () => 0) {
  const s = P.map.setup(h), rows = [];
  while (!K.home(s) && rows.length < 14) { s.turn = K.settle(s) + slip(rows.length); const off = K.off(s), p = K.next(s); s.dots.push(p); rows.push({ x: rows.length + 2, r: [off], truth: [0], p }); }
  return rows;
}
const noted = (h, list = E.BALLS.flatMap(b => E.KNOWN.map(k => [b, k]))) => list.map(([x, known]) => { const truth = E.truth('charge', { ...P.charge.setup(h), ball: h[x], name: x, Q: K.SIGN[known] * h.leaf / K.OPEN }); return { x, known, r: truth.slice(), truth }; });
const work = (id, h, n = 1) => (id === 'map' ? dotted(h, i => 2 * Math.sin(i * 7 + n)) : id === 'charge' ? noted(h) : P[id].list.map(x => { const s = Object.assign(P[id].setup(h), { [P[id].field]: x }); s.time = K.limit(s) || 0; const truth = E.truth(id, s); return { x, truth, r: truth.map(v => Number((Math.round(v / STEP[id]) * STEP[id]).toFixed(3))) }; }));

for (const id in P) test(id + ': careful readings give the answer', () => {
  for (let n = 1; n <= 200; n++) {
    const p = P[id], h = made(id, n), rows = work(id, h, n), a = p.range(rows, h);
    assert.strictEqual(E.missing(id, rows), null); assert.ok(rows.length >= Math.min(p.need, 4), rows.length + ' rows'); assert.strictEqual(E.check(id, h, E.setupValue(id, h)), null);
    if (p.point) for (let l = 0; l < (p.lines || 1); l++) E.points(id, rows, h, l).forEach(q => assert.ok(q.x >= a.x0 && q.x <= a.x && q.y >= 0 && q.y <= a.y, `${id}: off the graph ${q.x}, ${q.y}`));
    if (id === 'map') E.dots(rows, h).forEach(q => assert.ok(q[0] > a.x0 && q[0] < a.x && q[1] >= 0 && q[1] < a.y, 'off the graph ' + q));
    if (p.graph !== 'none') p.answers(h).filter(w => !w.list).forEach(w => { const got = w.from(E.best(id, rows, h), h); assert.ok(Math.abs(got / w.value - 1) <= 0.8 * p.tol[0] / 100, `${id} ${JSON.stringify(h)}: ${w.id} ${got} is not ${w.value}`); });
  }
});
test('every reading fits on its scale, and there is always something to read', () => {
  for (let n = 1; n <= 200; n++) for (const [id, low, top] of [['wire', 5, 80], ['pull', 0.2, 10], ['force', 0.1, 9], ['push', 0.05, 0.8], ['choke', 0.04, 1.5]]) work(id, made(id, n)).forEach(o => o.truth.forEach(v => assert.ok(v >= low && v <= top, `${id}: ${v}`)));
});
test('a reading counts only when the bench has been worked', () => {
  const at = o => E.unready(E.bench(o)); assert.strictEqual(at({ kind: 'pull' }), 'toastRun'); assert.strictEqual(at({ kind: 'push', phase: 'paused', time: 1 }), 'toastRun'); assert.strictEqual(at({ kind: 'push', phase: 'stopped' }), null); assert.strictEqual(at({ kind: 'scope' }), 'toastNear'); assert.strictEqual(at({ kind: 'scope', near: true }), null); assert.strictEqual(at({ kind: 'choke' }), null);
});
test('the next step opens only with enough work', () => {
  const h = made('map', 3), rows = dotted(h); assert.strictEqual(E.missing('map', rows.slice(0, -1)), 'toastLine'); assert.strictEqual(E.missing('map', []), 'toastLine'); assert.strictEqual(E.missing('charge', noted(made('charge', 1), [['P', 'pos'], ['Q', 'pos'], ['R', 'pos']])), 'toastBalls'); assert.strictEqual(E.missing('wire', [{}, {}]), 'toastMore'); assert.strictEqual(E.missing('wire', [{}, {}, {}]), null);
});
test('the set-up checks accept a correct set-up only', () => {
  const at = (id, h, list) => list.map(x => E.check(id, h, x)); assert.deepStrictEqual(at('wire', { far: 9.4 }, [9.3, 9.5, 9.7, NaN]), [null, null, 'chkScale', 'chkEmpty']); assert.deepStrictEqual(at('push', { zero: 0.04 }, [0.04, 0.05]), [null, 'chkScale']); assert.deepStrictEqual(at('choke', { f: 52 }, [52, 53]), [null, 'chkScale']); assert.deepStrictEqual(at('charge', { leaf: 36 }, [35, 37, 40]), [null, null, 'chkScale']);
});

// ---------- marking ----------
// One student: careful readings, rings on the best lines, answers worked out from them. The other arguments spoil one part of the work.
function marked(id, n, { rows: other, spoil = r => r, ring, answer = v => v } = {}) {
  const p = P[id], h = made(id, n), rows = (other ? other(h) : work(id, h, n)).map((o, i) => ({ ...o, r: spoil(o.r, i, o) })), a = p.range(rows, h), list = p.answers(h);
  if (id === 'charge') return E.mark(id, h, rows, null, Object.fromEntries(list.map(q => [q.id, answer(q.value, q, null, h)])));
  const b = E.best(id, rows, h), own = ring ? ring(a, b) : p.graph === 'map' ? [{ x: 0, y: b.y }] : [b.m, b.m2].slice(0, p.lines || 1).map(m => { const x = Math.min(a.x * 0.8, a.y * 0.9 / m); return { x, y: m * x }; }), L = E.drawn(id, own);
  return E.mark(id, h, rows, own, Object.fromEntries(list.map(q => { const v = answer(q.list ? q.value : q.from(L, h), q, L, h); return [q.id, q.list ? v : Number(v.toFixed(q.digits))]; })));
}
const each = (f, list = Object.keys(P)) => { for (const id of list) for (let n = 1; n <= 200; n++) f(id, n); }, drawnOnes = Object.keys(P).filter(id => id !== 'charge');
test('marking: careful work is good, and nothing in it is called wrong', () => each((id, n) => assert.deepStrictEqual((({ level, wrote, math, wrong, bare }) => ({ level, wrote, math, wrong, bare }))(marked(id, n)), { level: 'good', wrote: [], math: [], wrong: [], bare: [] }, id + n)));
test('marking: rings that nobody has moved are never good, whatever was typed as the answer', () => each((id, n) => { assert.notStrictEqual(marked(id, n, { ring: a => E.start(id, a) }).level, 'good', id + n); assert.notStrictEqual(marked(id, n, { ring: a => E.start(id, a), spoil: (r, i) => (id === 'map' ? r : r.map(v => v * 1.6)), answer: (v, q) => q.value }).level, 'good', id + n); }, drawnOnes.filter(id => id !== 'map')));
// Right answers, worked out from the readings without a drawing
test('marking: a right answer without a drawing is not good, and the drawing is named', () => each((id, n) => {
  const h = made(id, n), b = E.best(id, work(id, h, n), h), m = marked(id, n, { ring: a => E.start(id, a), answer: (v, q) => (q.list ? v : q.from(b, h)) });
  assert.deepStrictEqual([m.level, m.math, m.off], ['fair', [], P[id].lines ? [0, 1] : [0]], id + n);
}, drawnOnes));
test('marking: three readings are enough to see that nobody has moved the rings', () => each((id, n) => { const h = made(id, n), rows = work(id, h, n); for (let from = 0; from + 3 <= rows.length; from++) { const part = rows.slice(from, from + 3); assert.strictEqual(E.away(id, h, part, E.start(id, P[id].range(part, h))).length, P[id].lines || 1, id + n + ' from ' + from); } }, LINES));
test('marking: a line that rightly passes a misread point by is not called wrong, and the point is named', () => each((id, n) => {
  const h = made(id, n), fair = E.best(id, work(id, h, n), h);
  for (let i = 0; i < P[id].list.length; i++) { const m = marked(id, n, { spoil: (r, k) => (k === i ? r.map(v => v * 1.5 + 0.1) : r), ring: a => [fair.m, fair.m2].slice(0, P[id].lines || 1).map(k => { const x = Math.min(a.x * 0.8, a.y * 0.9 / k); return { x, y: k * x }; }) }); assert.ok(m.wrote.length && m.wrote.every(w => w[0] === i), id + n); assert.deepStrictEqual([m.off, m.level], [[], 'fair'], id + n + ' reading ' + i); }
}, LINES));
test('choke: one line of the two that nobody has moved is named', () => { for (let n = 1; n <= 200; n++) for (const i of [0, 1]) { const m = marked('choke', n, { ring: (a, b) => { const own = [b.m, b.m2].map(k => ({ x: 9 / k, y: 9 })); own[i] = E.start('choke', a)[i]; return own; }, answer: (v, q) => q.value }); assert.deepStrictEqual(m.off, [i], n + ' line ' + i); assert.notStrictEqual(m.level, 'good'); } });
test('marking: a height read from a ring that nobody has moved is never good', () => each((id, n) => assert.notStrictEqual(marked(id, n, { ring: a => E.start(id, a) }).level, 'good', id + n), ['map']));
test('marking: one reading that is a number off is named, and the work is not good', () => each((id, n) => { const m = marked(id, n, { spoil: (r, i) => (i === 2 ? [r[0] + { wire: 10, pull: 1, force: 0.1, push: 0.1, choke: 0.1 }[id], ...r.slice(1)] : r) }); assert.deepStrictEqual(m.wrote, [[2, 0]], id + n); assert.notStrictEqual(m.level, 'good', id + n); }, LINES));
test('marking: a dot that was marked with the needle beside the last dot is named', () => { for (let n = 1; n <= 100; n++) { const m = marked('map', n, { rows: h => dotted(h, i => (i === 1 ? 15 : 0)) }); assert.deepStrictEqual(m.wrote, [[1, 0]]); assert.notStrictEqual(m.level, 'good'); } });
test('marking: a line near every point is seen too when its answer is not even fair, and a line 4 pixels off is not', () => {
  let seen = 0; for (const id of LINES) for (let n = 1; n <= 200; n++) for (let l = 0; l < (P[id].lines || 1); l++) for (const d of [0.079, -0.079, 4 / 230, -4 / 230]) {
    const h = made(id, n), rows = work(id, h, n), a = P[id].range(rows, h), b = E.best(id, rows, h), ms = [b.m, b.m2].slice(0, P[id].lines || 1); ms[l] += d * a.y / Math.max(...E.points(id, rows, h, l).map(q => q.x));
    const own = ms.map(m => { const x = Math.min(a.x * 0.8, a.y * 0.9 / m); return { x, y: m * x }; }), L = E.drawn(id, own), off = E.away(id, h, rows, own); if (Math.abs(d) < 0.02) { assert.deepStrictEqual(off, [], id + n); continue; }
    if (P[id].answers(h).some(q => [q.value, q.from(b, h)].every(v => !(Math.abs(q.from(L, h) / v - 1) <= P[id].tol[1] / 100)))) { seen++; assert.ok(off.includes(l), `${id} ${n}: line ${l}`); }
  }
  assert.ok(seen > 30, String(seen));
});
test('marking: a line drawn 2 pixels off on a small phone is still good work', () => each((id, n) => { for (const e of [2, -2]) assert.strictEqual(marked(id, n, { ring: (a, b) => { const px = (a.y - a.y0) / 230; return P[id].graph === 'map' ? [{ x: 0, y: b.y + e * px }] : [b.m, b.m2].slice(0, P[id].lines || 1).map(m => { const x = Math.min(a.x * 0.8, a.y * 0.9 / m); return { x, y: m * x + e * px }; }); } }).level, 'good', id + n); }, drawnOnes));
test('marking: an answer rounded to two figures is no mistake in the arithmetic, an answer 12% off is', () => {
  let seen = 0; for (const id in P) for (let n = 1; n <= 100; n++) for (const q of P[id].answers(made(id, n)).filter(a => a.from && !a.list)) {
    let v; const math = f => marked(id, n, { answer: (x, a) => (a.id === q.id ? f(v = x) : x) }).math; assert.deepStrictEqual(math(x => Number(x.toPrecision(2))), [], `${id} ${q.id}: ${v}`);
    const m = marked(id, n, { answer: (x, a) => (a.id === q.id ? Number((v = x).toPrecision(2)) : x) }), good = [Number(v.toPrecision(2)), v].map(x => Math.abs(x / q.value - 1) * 100 <= P[id].tol[0]); if (good[1]) assert.strictEqual(m.coarse.includes(q.id), !good[0], `${id} ${q.id}: ${v}`);   // the rounding alone is named when it costs the "good"
    for (const k of [1.12, 0.88]) { const wrong = math(x => Number((k * x).toPrecision(2))); if (0.07 * v > 10 ** -q.digits) { seen++; assert.deepStrictEqual(wrong, [q.id], `${id} ${q.id}: ${v}`); } }
  }
  assert.ok(seen > 100, String(seen));
});
test('marking: typical mistakes in the arithmetic are never good', () => {
  for (let n = 1; n <= 200; n++) {
    const bad = (id, answer, why) => assert.notStrictEqual(marked(id, n, { answer }).level, 'good', why + ' ' + n);
    bad('wire', v => v / 5, 'field of one wire only'); bad('pull', v => v * v, 'root forgotten'); bad('force', v => v / 100, 'cm in place of m'); bad('push', v => v / 10, 'a wrong power of ten');
    bad('choke', (v, q, L, h) => (q.id === 'mH' ? (L.m2 - L.m) / (2 * Math.PI * h.f) * 1000 : v), 'R taken away from Z'); bad('choke', (v, q, L) => (q.id === 'R' ? L.m2 : q.id === 'Z' ? L.m : v), 'R and Z mixed up'); bad('map', (v, q) => (q.list ? (v === 'A' ? 'B' : 'A') : v), 'wrong pole');
  }
});
test('marking: readings with the zero mark left in are not good', () => each((id, n) => { const h = made(id, n), wrong = E.best(id, work(id, h).map(o => ({ ...o, r: [o.r[0] + h.zero] })), h).m / K.EACH; const m = marked(id, n, { answer: () => wrong }); if (Math.abs(wrong / h.N - 1) > 0.06) assert.notStrictEqual(m.level, 'good', id + n); }, ['push']));
test('charge: a wrong ball is poor, a wrong note is named, and an answer that no row proves is not good', () => {
  for (let n = 1; n <= 100; n++) {
    const h = made('charge', n), other = v => E.CHARGES.find(c => c !== v); assert.strictEqual(marked('charge', n, { answer: (v, q) => (q.id === 'Q' ? other(v) : v) }).level, 'poor'); const m = marked('charge', n, { spoil: (r, i) => (i === 0 ? ['same'] : r) }); assert.deepStrictEqual(m.wrote, [[0, 0]]); assert.notStrictEqual(m.level, 'good');
    const half = marked('charge', n, { rows: g => noted(g, E.BALLS.map(b => [b, 'neg'])) }); assert.deepStrictEqual(half.bare, E.BALLS.filter(b => h[b] !== 'neg')); assert.strictEqual(half.level, 'fair');   // tested with one charge only: the others only make the leaf fall
  }
});
test('charge: among the four balls there is always one of each kind', () => { for (let n = 1; n <= 200; n++) assert.strictEqual(new Set(E.BALLS.map(b => made('charge', n)[b])).size, 3); });
test('any dots that the bench takes can give good work, and it refuses the first dot when the compass has not been turned', () => {
  for (let n = 1; n <= 200; n++) { const roll = seeded(n * 31 + 5), h = made('map', n), rows = dotted(h, () => (2 * roll() - 1) * 0.6 * K.LIES), y = E.best('map', rows, h).y; assert.ok(rows.every(o => Math.abs(o.r[0]) <= K.LIES), 'a dot that the bench takes'); assert.strictEqual(E.mark('map', h, rows, [{ x: 0, y }], { high: Number(y.toFixed(1)), north: h.north }).level, 'good', JSON.stringify(h)); assert.ok(Math.abs(K.off(P.map.setup(h))) > K.LIES, 'the first dot'); }
});
test('hidden values: the current of no row holds the load, and 50 Hz is never right', () => { for (let n = 1; n <= 500; n++) {
  const h = P.pull.settle(made('pull', n)), v = P.pull.answers(h)[0].value; assert.deepStrictEqual(P.pull.settle(h), h, 'settled once and for all'); for (const I of P.pull.list) assert.ok(Math.abs(I / v - 1) > P.pull.tol[0] / 100, `${n}: ${v}`);
  const f = made('choke', n).f; assert.notStrictEqual(marked('choke', n, { answer: (v, q) => (q.id === 'mH' ? v * f / 50 : v) }).level, 'good', 'f ' + f);
} });
test('settle works for every load that a teacher can set', () => { for (let w = 30; w <= 60; w++) for (let k = 100; k <= 150; k++) { const h = P.pull.settle({ W: w / 10, k: k / 100 }); assert.strictEqual(h.W, w / 10); assert.ok(h.k >= 1 && h.k <= 1.5); } });
