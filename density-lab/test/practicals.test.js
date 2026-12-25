// A careful student must reach the marked value from what the lab shows, for any hidden values. Typical mistakes must not.
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js');
const P = E.PRACTICALS, IDS = Object.keys(P);
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const made = (id, n) => P[id].make(seeded(n * 7919));
const LINE = { liquid: 0.4, solid: 0.05 };   // how far a careful eye may be beside the truth: 0.4 mL, and half of a small line of the ruler
// A reading at each value of the list. slip: what the student writes instead
function work(id, h, rnd, slip = r => r, list = P[id].list) {
  return list.map(x => {
    const s = P[id].setup(h); E.choose(id, s, x, h); if (id === 'bars') assert.strictEqual(E.unready(s), 'toastRun'); E.finish(s); assert.strictEqual(E.unready(s), null);
    const o = E.row(id, s, x), scale = id === 'liquid' ? 1 : 3, see = o.truth.map((v, i) => (id === 'bars' || i >= scale || !v ? v : v + (rnd() * 2 - 1) * LINE[id])); if (id === 'liquid') see[0] = Math.round(2 * see[0]) / 2; o.r = slip(see, x, h, o).map(v => Number(v.toFixed(1))); return o;
  });
}
const SCALE = rows => E.SCALES.find(v => !E.paper(rows, v));
const axesOf = (id, rows) => E.axes(id, rows, id === 'bars' ? SCALE(rows) || 20 : undefined);
// The student's own line or lines: their ends up to 0.5% of the graph away from the best place. m: too steep by this factor
function linesOf(id, rows, rnd, m = 1) {
  const L = E.best(id, rows), a = axesOf(id, rows), H = a.y - a.y0, hand = () => (rnd() - 0.5) * 0.01 * H;
  if (P[id].rings === 'bars') return [L.steep * m, L.flat * m].map(k => ({ x: 110, y: 110 * k + hand() }));
  if (P[id].rings === 1) { const x = Math.min(a.x, a.y / L.m) * 0.8; return [{ x, y: (L.m * x + hand()) * m }]; }
  const p = { x: a.x * 0.1, y: L.c + L.m * a.x * 0.1 + hand() }, q = L.c + L.m * a.x * 0.8 + hand(); return [p, { x: a.x * 0.8, y: p.y + (q - p.y) * m }];
}
function answer(id, h, rows, rings) {
  const L = E.drawn(id, rings), out = {}; P[id].answers(h, rows).forEach(a => { if (!a.list) out[a.id] = Number(a.from(L).toFixed(a.digits)); });
  if (id === 'bars') out.fits = Math.abs(E.claim(h) - out.k) <= out.dk ? 'yes' : 'no'; return out;
}
const marked = (id, n, slip, m, list) => { const h = made(id, n), rnd = seeded(n * 31 + 7), rows = work(id, h, rnd, slip, list), rings = linesOf(id, rows, rnd, m), result = answer(id, h, rows, rings); return { h, rows, rings, result, m: E.mark(id, h, rows, rings, result, axesOf(id, rows)) }; };
const CLEAN = m => [m.level, m.swap, m.wrote, m.wide, m.math, m.missed, m.choice], GOOD = ['good', [], [], [], [], [], false];

for (const id of IDS) test(id + ': careful work is good', () => {
  for (let n = 1; n <= 500; n++) {
    const { h, rows, m } = marked(id, n), a = axesOf(id, rows);
    E.points(id, rows).forEach(q => assert.ok(q.x >= 0 && q.x <= a.x && q.y - (q.d || 0) >= a.y0 && q.y + (q.d || 0) <= a.y, `${id}: off the graph ${q.x}, ${q.y}`));
    assert.deepStrictEqual(CLEAN(m), GOOD, `${id} ${n} ${JSON.stringify(h)} ${m.errors}`); assert.strictEqual(E.check(id, h, E.setupValue(id, h)), null);
  }
});
test('the fewest readings that the lab asks for are enough', () => { for (const id of IDS) for (let n = 1; n <= 200; n++) { const { m } = marked(id, n, undefined, 1, P[id].list.slice(0, P[id].need)); assert.deepStrictEqual(CLEAN(m), GOOD, `${id} ${n} ${m.errors}`); } });
test('hidden values at both ends of their ranges work too', () => {
  for (const [id, key, ends] of [['liquid', 'rho', [0.79, 1.26]], ['solid', 'rho', [0.5, 2.9]], ['bars', 'k', [0.5, 0.8]]]) for (const v of ends) for (let n = 1; n <= 60; n++) {
    const h = { ...made(id, n), [key]: v }, rnd = seeded(n), rows = work(id, h, rnd), rings = linesOf(id, rows, rnd); assert.deepStrictEqual(CLEAN(E.mark(id, h, rows, rings, answer(id, h, rows, rings), axesOf(id, rows))), GOOD, `${id} ${v} ${n}`);
  }
});
test('rings that nobody has moved are never good or fair', () => { for (const id of IDS) for (let n = 1; n <= 300; n++) { const h = made(id, n), rows = work(id, h, seeded(n + 5)), a = axesOf(id, rows), rings = E.start(id, a), result = answer(id, h, rows, rings); assert.strictEqual(E.mark(id, h, rows, rings, result, a).level, 'poor', `${id} ${JSON.stringify(result)}`); } });
test('typical mistakes are never good, and the feedback names them', () => {
  for (let n = 1; n <= 200; n++) {
    let a = marked('liquid', n, ([V, m]) => [V ? V + K.CURVE : 0, m]).m; assert.strictEqual(a.wrote.length, 5, 'read at the glass'); assert.notStrictEqual(a.level, 'good');
    a = marked('liquid', n, ([V, m], x, h) => [V, m - h.empty]).m; assert.strictEqual(a.wrote.length, 6, 'only the liquid written down as what the balance shows'); assert.notStrictEqual(a.level, 'good');
    a = marked('liquid', n, ([V, m], x) => (x === 2 ? [m, V] : [V, m])).m; assert.deepStrictEqual([a.swap, a.wrote], [[[2, 0, 1]], []]); assert.notStrictEqual(a.level, 'good');
    a = marked('solid', n, r => [r[0] + 1, r[1], r[2], r[3]]).m; assert.ok(a.wrote.length === 5 && a.wrote.every(q => q[1] === 0), 'one cm too long'); assert.notStrictEqual(a.level, 'good');
    a = marked('bars', n, r => [r[0], 2 * r[1]]).m; assert.strictEqual(a.wide.length, 5, 'the whole spread'); assert.deepStrictEqual(a.wrote, []); assert.notStrictEqual(a.level, 'good');
    a = marked('bars', n, (r, x, h, o) => [o.tops[0], r[1]]); if (a.rows.some(o => Math.abs(o.r[0] - o.truth[0]) > 0.11)) { assert.ok(a.m.wrote.length, 'the first drop as the mean'); assert.notStrictEqual(a.m.level, 'good'); }
  }
  const sums = { liquid: ['rho', v => 1 / v], solid: ['dens', v => 1 / v], bars: ['dk', v => 2 * v] };
  for (const id of IDS) for (let n = 1; n <= 200; n++) { const { h, rows, rings, result } = marked(id, n), [key, wrong] = sums[id]; if (Math.abs(result[key] - 1) < 0.05) continue; const b = E.mark(id, h, rows, rings, { ...result, [key]: Number(wrong(result[key]).toFixed(3)) }, axesOf(id, rows)); assert.notStrictEqual(b.level, 'good', id); assert.deepStrictEqual(b.math, [key], id); assert.notStrictEqual(marked(id, n, undefined, 1.15).m.level, 'good', id + ': lines that are too steep'); }
});
test('the mass of the liquid with its cylinder divided by the volume is not good', () => { for (let n = 1; n <= 200; n++) { const { h, rows, rings } = marked('liquid', n), o = rows[5]; assert.strictEqual(E.mark('liquid', h, rows, rings, { rho: Number((o.r[1] / o.r[0]).toFixed(2)) }).level, 'poor'); } });
test('bars: lines that miss a bar are named, and so are lines that could be steeper or flatter', () => {
  for (let n = 1; n <= 200; n++) {
    const { h, rows } = marked('bars', n), L = E.best('bars', rows), a = axesOf('bars', rows), at = m => ({ x: 110, y: 110 * m }), go = rings => E.mark('bars', h, rows, rings, answer('bars', h, rows, rings), a);
    assert.ok(go([at(L.steep * 1.12), at(L.flat * 0.88)]).missed.length >= 2); const m = go([at(L.steep * 0.3 + L.flat * 0.7), at(L.steep * 0.7 + L.flat * 0.3)]); assert.deepStrictEqual(m.missed, []); assert.notStrictEqual(m.level, 'good', 'two lines too close together');
  }
});
test('bars: the label is judged by the student’s own result, and a wrong choice is never good', () => {
  let yes = 0; for (let n = 1; n <= 400; n++) { const { h, rows, rings, result } = marked('bars', n), right = P.bars.answers(h, rows)[2].value; assert.strictEqual(result.fits, right); yes += right === 'yes'; const m = E.mark('bars', h, rows, rings, { ...result, fits: right === 'yes' ? 'no' : 'yes' }, axesOf('bars', rows)); assert.ok(m.choice); assert.strictEqual(m.level, 'fair'); } assert.ok(yes > 140 && yes < 260, 'both answers are needed: ' + yes);
});
test('bars: a line from zero with the hidden slope passes through every bar, and exactly one scale is right', () => { for (let n = 1; n <= 500; n++) { const h = made('bars', n), L = K.limits(E.whole(h)); assert.ok(L.steep > h.k && L.flat < h.k, JSON.stringify(h)); const rows = work('bars', h, Math.random), ok = E.SCALES.filter(v => !E.paper(rows, v)); assert.strictEqual(ok.length, 1); const i = E.SCALES.indexOf(ok[0]); assert.strictEqual(E.paper(rows, E.SCALES[i - 1]), 'chkScaleSmall'); assert.strictEqual(E.paper(rows, E.SCALES[i + 1]), 'chkScaleBig'); } });
test('an answer rounded to two digits is not called wrong arithmetic', () => { for (const id of IDS) for (let n = 1; n <= 200; n++) { const { h, rows, rings, result } = marked(id, n); for (const key in result) if (key !== 'fits') assert.deepStrictEqual(E.mark(id, h, rows, rings, { ...result, [key]: Number(result[key].toPrecision(2)) }, axesOf(id, rows)).math, [], `${id} ${key} ${result[key]}`); } });
test('a good density stays good when it is rounded to two digits, such as 1.3 for 1.26', () => { for (const id of ['liquid', 'solid']) for (let n = 1; n <= 500; n++) { const { h, rows, rings, result, m } = marked(id, n), key = Object.keys(result)[0]; if (m.level === 'good') assert.strictEqual(E.mark(id, h, rows, rings, { [key]: Number(result[key].toPrecision(2)) }, axesOf(id, rows)).level, 'good', `${id} ${result[key]}`); } });
test('the set-up: one small line beside is right, and each typical mistake gets its own answer', () => {
  for (let n = 1; n <= 100; n++) {
    let h = made('liquid', n); assert.strictEqual(E.check('liquid', h, h.show + 0.5), null); assert.strictEqual(E.check('liquid', h, h.show + 1.5), 'chkCurve'); assert.strictEqual(E.check('liquid', h, h.show - 2), 'chkLines');
    h = made('solid', n); assert.strictEqual(E.check('solid', h, Number((h.show + 0.1).toFixed(1))), null); assert.strictEqual(E.check('solid', h, Number((h.show + h.at).toFixed(1))), 'chkZero'); assert.strictEqual(E.check('solid', h, h.show + 0.4), 'chkSmall'); assert.ok(h.at + h.show < 6.6);
    h = made('bars', n); const v = K.half(h.first); assert.ok(v > 0); assert.strictEqual(E.check('bars', h, 2 * v), 'chkWhole'); assert.strictEqual(E.check('bars', h, v + 0.5), 'chkHalf');
  }
  for (const id of IDS) assert.strictEqual(E.check(id, made(id, 1), NaN), 'chkEmpty');
});
test('the bench starts with the first value of the list, so that a student who does not press it reads the right thing', () => { for (const id of IDS) { const h = made(id, 3), s = P[id].setup(h), q = P[id].setup(h); E.choose(id, q, P[id].list[0], h); assert.deepStrictEqual(s, q, id); } });
test('every reading fits on its scale', () => { for (let n = 1; n <= 300; n++) { let h = made('liquid', n); assert.ok(Math.max(...h.fill) <= 95 && h.empty + 1.26 * 95 < 1000); h = made('solid', n); h.sides.flat().forEach(v => assert.ok(v >= 2 && v <= 6.9)); h = made('bars', n); E.whole(h).forEach(q => assert.ok(q.y + q.d < 150)); } });
test('the predictions with a number are worked out right', () => { assert.strictEqual(P.liquid.guess(), 40 / 50); assert.strictEqual(P.solid.guess(), 2 * 2 * 3 * 4); assert.strictEqual(P.bars.guess(), (33 - 27) / 2); });
test('the ball: five drops, in one step or in many, and a new height begins again', () => {
  const s = E.bench({ kind: 'ball' }); E.begin(s, seeded(5)); const tops = s.tops.slice(); for (let i = 0; i < 2000 && s.phase === 'go'; i++) E.step(s, 1 / 60); assert.deepStrictEqual([s.phase, s.n, s.tops], ['done', 5, tops]);
  const h = made('bars', 4), q = P.bars.setup(h); E.finish(q); const first = q.tops.slice(); E.finish(q); assert.deepStrictEqual(q.tops, first, 'the same drops when they are repeated'); E.choose('bars', q, 80, h); assert.deepStrictEqual([q.phase, q.n, q.tops, q.H], ['rest', 0, [], 80]);
});
test('bars: the uncertainty may be rounded to one digit, as many schools ask', () => { for (let n = 1; n <= 500; n++) { const { h, rows, rings, result } = marked('bars', n), dk = Number(result.dk.toFixed(2)), a = axesOf('bars', rows), fits = Math.abs(E.claim(h) - result.k) <= dk + 1e-9 ? 'yes' : 'no', m = E.mark('bars', h, rows, rings, { ...result, dk, fits }, a); assert.deepStrictEqual(CLEAN(m), GOOD, `${n} ${result.dk}`); } });
test('bars: the slope of one line given as k is named and never good', () => {
  for (let n = 1; n <= 500; n++) { const { h, rows, rings, result } = marked('bars', n), L = E.drawn('bars', rings); for (const one of [L.steep, L.flat]) for (const d of [2, 3]) { if (Math.abs(one - (L.steep + L.flat) / 2) < 0.018) continue; const m = E.mark('bars', h, rows, rings, { ...result, k: Number(one.toFixed(d)) }, axesOf('bars', rows)); assert.ok(m.single, `${n} ${one}`); assert.ok(!m.math.includes('k')); assert.notStrictEqual(m.level, 'good'); } }
});
test('bars: a line that misses a bar by more than 1.3 cm is always named', () => {
  for (let n = 1; n <= 300; n++) { const { h, rows } = marked('bars', n), a = axesOf('bars', rows), o = rows[4], rings = [o.r[0] + o.r[1], o.r[0] - o.r[1]].map(y => ({ x: 120, y })), far = E.misses(rows, rings[0].y / 120, 1.3).concat(E.misses(rows, rings[1].y / 120, 1.3)), m = E.mark('bars', h, rows, rings, answer('bars', h, rows, rings), a); far.forEach(x => assert.ok(m.missed.some(q => q[1] === x), `${n} H ${x}`)); }
});
test('solid: lengths that are all 0.1 cm too long or too short are explained, and careful ones are not', () => {
  for (let n = 1; n <= 300; n++) { assert.strictEqual(marked('solid', n).m.bias, 0, String(n)); for (const d of [0.1, -0.1]) { const m = marked('solid', n, (r, x, h, o) => [0, 1, 2].map(i => o.truth[i] + d).concat(r[3])).m; assert.ok(Math.sign(m.bias) === Math.sign(d) && Math.abs(Math.abs(m.bias) - 0.1) < 0.01); assert.deepStrictEqual(m.wrote, []); } }
});
test('the best bouncer has the highest mean in nearly every try, at any height of the slider', () => {
  const app = require('fs').readFileSync(require('path').join(__dirname, '../src/app.js'), 'utf8'), low = Number(/'do\.bars', (\d+),/.exec(app)[1]), mix = JSON.parse(/id: 'bounce', mix: (\[[^\]]*\])/.exec(app)[1]), rnd = seeded(77); let ok = 0;
  for (let n = 0; n < 4000; n++) { const m = mix.map(k => K.mean(K.tops(k, low, E.chance(rnd)))); ok += m[0] > m[1] && m[0] > m[2]; } assert.ok(ok / 4000 > 0.97, String(ok / 4000));
});
test('rings that nobody has moved are seen and never good, also when the answer is worked out from the readings', () => {
  for (const id of ['liquid', 'solid']) for (let n = 1; n <= 300; n++) {
    const { h, rows, rings } = marked(id, n), right = part => answer(id, h, part, linesOf(id, part, () => 0.5));
    // also with fewer readings: any that follow each other and are enough for the graph
    for (let from = 0; from < rows.length; from++) for (let to = from + 3; to <= rows.length; to++) { const part = rows.slice(from, to), m = E.mark(id, h, part, E.start(id, E.axes(id, part)), right(part)); assert.ok(m.off, `${id} ${n} ${from} ${to}`); assert.notStrictEqual(m.level, 'good', `${id} ${n}`); }
    // a line that was laid well is not blamed, also 2 pixels off on a small phone
    const a = E.axes(id, rows); for (const d of [0, 2, -2]) assert.strictEqual(E.mark(id, h, rows, rings.map((q, i) => (i === rings.length - 1 ? { x: q.x, y: q.y + d * (a.y - a.y0) / 230 } : q)), right(rows)).off, false, `${id} ${n} ${d}`);
  }
});
test('one misread value: a line that rightly passes it by is not blamed, and the value is named', () => {
  for (const id of ['liquid', 'solid']) for (let n = 1; n <= 100; n++) for (let bad = 0; bad < 5; bad++) for (const f of [0.6, 1.5]) {
    const h = made(id, n), five = P[id].list.slice(0, 5), clean = work(id, h, () => 0.5, undefined, five), rows = clean.map(o => ({ ...o, r: o.r.slice() })), y = rows[bad].r.length - 1; if (rows[bad].truth[y] < 0.3) continue; rows[bad].r[y] = Number((rows[bad].r[y] * f).toFixed(2));
    const rings = linesOf(id, clean, () => 0.5), m = E.mark(id, h, rows, rings, answer(id, h, clean, rings)); assert.deepStrictEqual([m.off, m.level, m.wrote.length], [false, 'fair', 1], `${id} ${n} ${bad} ${f}`);
  }
});
test('a line near every point, but tilted so far that its answer is not even fair, is seen; one within 2% of the graph is not blamed', () => {
  let seen = 0; for (const id of ['liquid', 'solid']) for (let n = 1; n <= 200; n++) for (const d of [0.07, -0.07, 0.019, -0.019]) {
    const { h, rows } = marked(id, n), a = E.axes(id, rows), b = E.best(id, rows), xs = E.points(id, rows).map(q => q.x), x = Math.min(...xs), w = Math.max(...xs), up = d * (a.y - a.y0), one = P[id].rings === 1;
    const L = one ? { m: b.m + up / w, c: 0 } : { m: b.m + 2 * up / (w - x), c: b.c - up * (w + x) / (w - x) }, rings = (one ? [w] : [x, w]).map(v => ({ x: v, y: L.c + L.m * v })), m = E.mark(id, h, rows, rings, answer(id, h, rows, linesOf(id, rows, () => 0.5)));
    if (Math.abs(d) < 0.02) assert.strictEqual(m.off, false, `${id} ${n} ${d}`); else if (P[id].answers(h).some((q, i) => [q.value, q.from(b)].every(v => !(Math.abs(q.from(L) / v - 1) <= P[id].tol[i][1] / 100)))) { seen++; assert.ok(m.off && m.level !== 'good', `${id} ${n} ${d}`); }
  }
  assert.ok(seen > 100, String(seen));
});
test('bars: two lines on top of each other are never good, also when the right numbers are typed; careful lines are not blamed', () => {
  for (let n = 1; n <= 500; n++) {
    const { h, rows, m } = marked('bars', n), a = axesOf('bars', rows), L = E.best('bars', rows), mid = (L.steep + L.flat) / 2, half = (L.steep - L.flat) / 2, result = answer('bars', h, rows, linesOf('bars', rows, () => 0.5));
    const at = w => E.mark('bars', h, rows, [mid + w * half, mid - w * half].map(k => ({ x: 110, y: 110 * k })), result, a); assert.strictEqual(m.gap, false, String(n));
    assert.deepStrictEqual([at(0).gap, at(0).level], [true, 'fair'], String(n)); assert.deepStrictEqual([at(0.8).gap, at(0.8).level], [false, 'good'], String(n));
  }
});
test('hidden values: the density is never that of water, so that V ÷ m and “it is 1” are wrong', () => { for (let n = 1; n <= 500; n++) {
  const { h, rows, rings, result } = marked('liquid', n); assert.ok(Math.abs(h.rho - 1) > 0.075, String(h.rho)); for (const rho of [1, Number((1 / result.rho).toFixed(2))]) assert.notStrictEqual(E.mark('liquid', h, rows, rings, { rho }).level, 'good', `${h.rho}: ${rho}`);
  assert.ok(Math.abs(made('solid', n).rho - 1) > 0.075);
} });
