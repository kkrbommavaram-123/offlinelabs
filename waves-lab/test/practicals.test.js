// A careful student must reach the marked value from what the lab shows, for any hidden values. Typical mistakes must not.
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js');
const P = E.PRACTICALS, IDS = Object.keys(P), kind = id => P[id].setup(made(id, 1)).kind, TIMED = ['pulse', 'echo'], TUNED = ['length', 'tension', 'mains', 'loops'];
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const made = (id, n) => P[id].make(seeded(n * 7919));
/* A reading at each value of the list. The watch is stopped up to 0.1 s early or late, and the bridge or the dial stands up to half a step from the best place.
   slip: what the student writes instead. stop: another time on the watch. tune: another place of the bridge or the dial */
function work(id, h, rnd, { slip = r => r, stop = t => t, tune = x => x } = {}) {
  return P[id].list.map((v, i) => {
    const s = P[id].setup(h), about = (rnd() - 0.5); E.choose(id, s, v); s.phase = 'done';
    if (E.timed(s.kind)) s.watch.sum = Number((stop(E.due(s), i) + about * 0.2).toFixed(2)); else if (E.tuned(s.kind)) s[s.kind === 'loops' ? 'f' : 'P'] = Number((tune(E.due(s), s, i) + about * 0.1).toFixed(1));
    const why = E.unready(s), o = E.row(id, s, v); if (tune.weak) assert.ok(why, `${id}: a reading was taken where nothing swings`); else assert.strictEqual(why, null, id); o.r = [Number(slip(Number(o.truth[0].toFixed(P[id].digits)), v, h).toFixed(P[id].digits))]; return o;
  });
}
// The student's own line: up to 0.5% of the graph away from the best one, and steeper by the factor m
function lineOf(id, rows, h, rnd, m = 1) { const L = E.best(id, rows, h), a = E.axes(id, rows, h), x = Math.min(a.x, a.y / L.m) * 0.8; return [{ x, y: L.m * m * x + (rnd() - 0.5) * 0.01 * a.y }]; }
const answer = (id, h, rings) => Object.fromEntries(P[id].answers(h).map(a => [a.id, Number(a.from(E.drawn(id, rings), h).toFixed(a.digits))]));
const marked = (id, n, how, m) => { const h = made(id, n), rnd = seeded(n * 31 + 7), rows = work(id, h, rnd, how), rings = lineOf(id, rows, h, rnd, m); return { h, rows, rings, m: E.mark(id, h, rows, rings, answer(id, h, rings)) }; };

for (const id of IDS) test(id + ': careful work is good', () => {
  let fair = 0;
  for (let n = 1; n <= 300; n++) {
    const { h, rows, m } = marked(id, n), a = E.axes(id, rows, h); assert.ok(rows.length >= P[id].need);
    E.points(id, rows, h).forEach(q => assert.ok(q.x >= 0 && q.x <= a.x && q.y >= 0 && q.y <= a.y, `${id}: off the graph ${q.x}, ${q.y}`));
    assert.deepStrictEqual([m.wrote, m.count, m.late, m.math], [[], [], [], []], `${id} ${JSON.stringify(h)}`); assert.notStrictEqual(m.level, 'poor'); if (m.level !== 'good') fair++;
    assert.strictEqual(E.check(id, h, E.setupValue(id, h)), null);
  }
  assert.ok(fair <= (TIMED.includes(id) ? 3 : 0), `${id}: only fair in ${fair} of 300`);   // a stopwatch in the hand is not exact
});
test('a ring that nobody has moved is never good or fair', () => { for (const id of IDS) for (let n = 1; n <= 300; n++) { const h = made(id, n), rows = work(id, h, seeded(n + 5)), rings = E.start(id, E.axes(id, rows, h)); assert.strictEqual(E.mark(id, h, rows, rings, answer(id, h, rings)).level, 'poor', id); } });
test('a line near every point is seen too when its answer is not even fair, and a line 4 pixels off is not', () => {
  let seen = 0; for (const id of IDS) for (let n = 1; n <= 100; n++) for (const d of [0.07, -0.07, 4 / 230, -4 / 230]) {
    const h = made(id, n), rows = work(id, h, seeded(n + 5)), a = E.axes(id, rows, h), far = Math.max(...E.points(id, rows, h).map(q => q.x)), rings = [{ x: far, y: E.best(id, rows, h).m * far + d * a.y }], L = E.drawn(id, rings), off = E.away(id, h, rows, rings);
    if (Math.abs(d) < 0.02) assert.ok(!off, id); else if (P[id].answers(h).some(q => !(Math.abs(q.from(L, h) / q.value - 1) <= 1.3 * P[id].tol[1] / 100))) { seen++; assert.ok(off, `${id} ${JSON.stringify(h)}`); }
  }
  assert.ok(seen > 100, String(seen));
});
test('no reading may be left out to make a leaning line right, when none of them is a slip', () => {
  let seen = 0; for (const id of IDS) for (let n = 1; n <= 150; n++) for (const [d, e] of [[0.055, -0.055], [-0.055, 0.055], [0.07, -0.07], [-0.07, 0.07], [0.078, 0], [0, 0.078], [0, -0.078]]) {
    const h = made(id, n), rows = work(id, h, seeded(n + 77)), a = E.axes(id, rows, h), b = E.best(id, rows, h), xs = E.points(id, rows, h).map(q => q.x), x0 = Math.min(...xs), x1 = Math.max(...xs), at = (x, up) => ({ x, y: b.m * x + up * a.y }), rings = [at(x1, e)], L = E.drawn(id, rings);
    if (P[id].answers(h).some(q => [q.value, q.from(b, h)].every(v => !(Math.abs(q.from(L, h) / v - 1) <= 1.05 * P[id].tol[1] / 100)))) { seen++; assert.ok(E.away(id, h, rows, rings), `${id} ${JSON.stringify(h)}, ${d}, ${e}`); }
  }
  assert.ok(seen > 500, String(seen));
});
test('one trip or clap too few or too many is named with its number, and is never good', () => {
  for (const id of TIMED) for (const by of [-1, 1]) for (let n = 1; n <= 100; n++) { const N = v => (id === 'pulse' ? v : E.CLAPS), { m, rows } = marked(id, n, { stop: (t, i) => t * (N(P[id].list[i]) + by) / N(P[id].list[i]) }); assert.notStrictEqual(m.level, 'good', id); const clear = rows.map((o, i) => [i, N(o.x) + by]).filter(([i]) => rows[i].due / N(rows[i].x) > 0.42); clear.forEach(c => assert.deepStrictEqual(m.count.find(k => k[0] === c[0]), c, id)); assert.ok(clear.length >= 3 && m.count.every(([i, k]) => k === N(rows[i].x) + by) && !m.late.length); }   // an echo from close by is back in 0.3 s, no more than the hand is late
});
test('a watch that was stopped 0.5 s late is named, in that row only', () => {
  for (let n = 1; n <= 100; n++) for (const id of TIMED) { const { m } = marked(id, n, { stop: (t, i) => t + (i === 1 ? 0.5 : 0) }); assert.deepStrictEqual([...m.late, ...m.count.map(c => c[0])], [1], id); assert.notStrictEqual(m.level, 'good', id); }
});
test('a wire in two loops, and a string in one loop too many, are named with the number', () => {
  for (const id of ['length', 'tension']) for (let n = 1; n <= 100; n++) { const { m } = marked(id, n, { tune: (x, s, i) => (i === 1 ? (s.A || 0) + K.fits(s, 2) : x) }); assert.deepStrictEqual(m.count, [[1, 2]], id); assert.notStrictEqual(m.level, 'good', id); }
  for (let n = 1; n <= 100; n++) { const { m, rows } = marked('loops', n, { tune: (x, s) => K.note(s, s.n + 1) }); assert.deepStrictEqual(m.count, rows.map((o, i) => [i, o.x + 1])); assert.notStrictEqual(m.level, 'good'); }
});
test('a wire or string that does not swing most is named, and where it hardly moves no reading is taken', () => {
  for (const id of TUNED) for (let n = 1; n <= 100; n++) { const off = k => (x, s) => (s.A || 0) + (x - (s.A || 0)) * k, { m, rows } = marked(id, n, { tune: off(id === 'loops' ? 1.03 : 1.02) }); assert.ok(m.late.length >= rows.length - 2, `${id}: ${m.late}`); assert.notStrictEqual(m.level, 'good', id); const far = id === 'loops' ? (x, s) => K.note(s, s.n + 0.5) : off(1.12); far.weak = true; work(id, made(id, n), seeded(n), { tune: far }); }
});
test('an answer rounded to two figures is no mistake in the arithmetic, an answer 12% off is', () => {
  let seen = 0; for (const id of IDS) for (let n = 1; n <= 100; n++) {
    const { h, rows, rings } = marked(id, n), own = answer(id, h, rings), L = E.drawn(id, rings);
    for (const q of P[id].answers(h)) {
      const v = q.from(L, h), got = Number(v.toPrecision(2)), math = x => E.mark(id, h, rows, rings, { ...own, [q.id]: x }).math; assert.deepStrictEqual(math(got), [], `${id} ${q.id}: ${got} for ${v}`);
      const rough = [got, v].map(x => Math.abs(x / q.value - 1) * 100 <= P[id].tol[0]); if (rough[1]) assert.strictEqual(E.mark(id, h, rows, rings, { ...own, [q.id]: got }).coarse.includes(q.id), !rough[0], `${id} ${q.id}: ${got} for ${v}`);   // the rounding alone is named when it costs the "good"
      for (const x of [1.12 * v, 0.88 * v].map(y => Number(y.toPrecision(2)))) if (Math.abs(x - v) > 10 ** -q.digits) { seen++; assert.deepStrictEqual(math(x), [q.id], `${id} ${q.id}: ${x} for ${v}`); }
    }
  }
  assert.ok(seen > 100, String(seen));
});
test('a crooked protractor taken for a straight one, or angles from the barrier, are not good', () => {
  for (const id of ['bounce', 'gap']) { let good = 0; for (let n = 1; n <= 500; n++) {
    const { h, rows, rings } = marked(id, n), x = P[id].answers(h)[0]; assert.ok(Math.abs(h.zero - 90) >= 4);
    const wrong = Number(x.from({ m: K.fitZero(rows.map(o => P[id].point(o, { ...h, zero: 90 }))).m }, h).toFixed(x.digits)); if (E.mark(id, h, rows, rings, { [x.id]: wrong }).level === 'good') good++;
    if (id === 'bounce') assert.notStrictEqual(E.mark(id, h, rows, rings, { r: 90 - h.u }).level, 'good', JSON.stringify(h));
  } assert.ok(good <= 5, `${id}: ${good} of 500 are good`); }
});
test('free work: every fork can throw the rider off every wire, and the dial reaches four loops on every string', () => {
  const app = require('fs').readFileSync(require('path').join(__dirname, '../src/app.js'), 'utf8'), line = k => app.split('\n').find(l => l.trim().startsWith(k + ': () => {') && l.includes('selWire')), sizes = (l, id) => JSON.parse(l.match(new RegExp("'" + id + "', '[\\w.]+', (\\[[\\d., ]+\\])"))[1]), mus = l => [...l.matchAll(/\[([\d.]+), 'string\./g)].map(m => Number(m[1]));
  const wire = line('wire'), loops = line('loops'), top = Number(app.match(/slider\('inTurn', t\('turn'\), 5, (\d+)/)[1]); assert.ok(mus(wire).length === 2 && mus(loops).length === 2);
  for (const M of sizes(wire, 'selLoad')) for (const mu of mus(wire)) for (const f of P.length.list) { let best = 0; for (let k = 80; k <= 1000; k++) { const s = E.bench({ kind: 'wire', M, mu, f, P: k / 10, phase: 'go' }); if (Math.round(K.loops(s)) === 1) best = Math.max(best, K.strength(s)); } assert.ok(best >= E.STRONG, `${M} kg, ${mu} g/m, ${f} Hz: ${best}`); }
  for (const M of sizes(loops, 'selLoad')) for (const mu of mus(loops)) for (const L of sizes(loops, 'selLong')) { const f = K.note(E.bench({ kind: 'loops', M, mu, L }), 4); assert.ok(f <= top, `${M} kg, ${mu} g/m, ${L} cm: ${f} Hz`); }
});
test('a reading one small line beside the nearest one is not called wrong, two lines are', () => {
  for (const [id, q] of [['shallow', 1], ['gap', 1], ['ripple', 0.1]]) for (let n = 1; n <= 100; n++) for (const d of [q, -q]) {
    const { h, rows, rings } = marked(id, n), o = rows[2], near = Math.round(o.truth[0] / q) * q, wrote = v => { o.r[0] = Number(v.toFixed(2)); return E.mark(id, h, rows, rings, answer(id, h, rings)).wrote.length; };
    assert.deepStrictEqual([wrote(near + d), wrote(near + 2.2 * d)], [0, 1], id);
  }
});
test('an answer typed with three figures is not called rounded', () => {
  const { h, rows, rings } = marked('gap', 4), a = P.gap.answers(h)[0], v = a.from(E.best('gap', rows, h), h), two = Number((v * 1.03).toPrecision(2)), m = text => E.mark('gap', h, rows, rings, { l: two }, { l: text });
  assert.ok(Math.abs(two / v - 1) > 0.02 && two !== Number(v.toFixed(2)), `${two} for ${v}`); assert.deepStrictEqual([m(String(two)).math, m(two.toFixed(2)).math], [[], ['l']]);
});
test('typical mistakes are never good, and the feedback names them', () => {
  const slips = {   // what is written down instead of the right reading
    pulse: r => r + 1, length: (r, v, h) => r - h.A, tension: r => r * 10, mains: r => r / 100, loops: r => r * 2, ripple: r => r / 5, bounce: (r, v, h) => r - h.zero, shallow: r => 90 - r, gap: (r, v, h) => r - h.zero, echo: r => r / 20
  }, sums = {   // the arithmetic, with the right line
    pulse: ['pulse', v => 1 / v], length: ['v', v => v / 2], tension: ['mu', v => v / 1000], mains: ['hz', v => v / 2], loops: ['v', v => v / 2], ripple: ['cm', v => v / 100], bounce: ['r', v => 90 - v], shallow: ['l2', v => v * 5], gap: ['l', v => 1 / v], echo: ['air', v => v / 2]
  };
  for (const id of IDS) for (let n = 1; n <= 100; n++) {
    const a = marked(id, n, { slip: slips[id] }).m; assert.notStrictEqual(a.level, 'good', id); assert.ok(a.wrote.length >= P[id].need - 1, `${id}: ${a.wrote}`);
    const { h, rows, rings } = marked(id, n), right = answer(id, h, rings), [key, wrong] = sums[id], b = E.mark(id, h, rows, rings, { ...right, [key]: Number(wrong(right[key]).toFixed(4)) }); if (Math.abs(wrong(right[key]) / right[key] - 1) < 0.1) continue; assert.notStrictEqual(b.level, 'good', id); assert.deepStrictEqual(b.math, [key], id);
    assert.notStrictEqual(marked(id, n, undefined, 1.25).m.level, 'good', id + ': a line that is much too steep');
  }
});
test('the set-up: the scale must be read to one small line', () => { for (const id of IDS) for (let n = 1; n <= 50; n++) { const h = made(id, n), v = E.setupValue(id, h), step = { rule: 0.1, fine: 0.01, tape: 1, gram: 1, deg: 1 }[P[id].cfg]; assert.strictEqual(E.check(id, h, Number((v + step).toFixed(3))), null, id); assert.strictEqual(E.check(id, h, v + 2.5 * step), 'chkScale', id); assert.strictEqual(E.check(id, h, NaN), 'chkEmpty', id); } });
test('gap: every gap of the practical has a quiet direction inside the protractor', () => { for (let f = 13; f <= 17; f++) for (const a of P.gap.list) { const q = K.quiet({ a, f, h: 8 }); assert.ok(q > 10 && q < 80, `${a} cm, ${f} Hz: ${q}`); } });
test('the bench starts with the first value of the list, so that a student who does not press it reads the right thing', () => { for (const id of IDS) { const h = made(id, 3), s = P[id].setup(h), q = P[id].setup(h); E.choose(id, q, P[id].list[0]); assert.deepStrictEqual(s, q, id); } });
test('bounce: the angle in the question is never one that the student has measured', () => { const seen = new Set(); for (let n = 1; n <= 2000; n++) seen.add(made('bounce', n).u); assert.ok(seen.size > 25 && ![...seen].some(u => P.bounce.list.includes(u) || u < 23 || u > 57 || u % 1), [...seen].join()); });
test('without the student\'s own line nothing is good, even when the answer comes from the readings', () => {
  for (const id of IDS) for (let n = 1; n <= 300; n++) {
    const h = made(id, n), rnd = seeded(n * 31 + 7), rows = work(id, h, rnd), a = E.axes(id, rows, h), top = Object.fromEntries(P[id].answers(h).map(q => [q.id, Number(q.from(E.best(id, rows, h), h).toFixed(q.digits))]));
    const never = E.mark(id, h, rows, E.start(id, a), top); assert.ok(never.off, `${id} ${JSON.stringify(h)}: a ring that nobody has moved lies on the line`); assert.notStrictEqual(never.level, 'good', id); assert.deepStrictEqual(never.math, [], id);
    const L = E.best(id, rows, h).m, far = Math.max(...E.points(id, rows, h).map(q => q.x)), at = k => E.mark(id, h, rows, [{ x: far, y: L * far + k * a.y }], top).off;   // the ring at the last point, a part k of the height too high or too low
    assert.deepStrictEqual([-0.1, -0.019, 0, 0.019, 0.1].map(at), [true, false, false, false, true], id);
  }
});
test('a line that rightly passes by one slip is not blamed: the feedback names the slip only', () => {
  for (const id of IDS) for (let n = 1; n <= 60; n++) for (let i = 0; i < P[id].list.length; i++) for (const k of [0.5, 0.8, 1.25, 2]) {
    const h = made(id, n), rnd = seeded(n * 31 + 7), rows = work(id, h, rnd), rings = lineOf(id, rows, h, rnd); rows[i].r = [Number((rows[i].truth[0] * k).toFixed(P[id].digits))]; if (Math.abs(rows[i].r[0] - rows[i].truth[0]) <= P[id].read) continue;   // 6° for 7.5° is no slip
    const m = E.mark(id, h, rows, rings, answer(id, h, rings)); assert.ok(!m.off, `${id} ${JSON.stringify(h)}: reading ${i + 1} times ${k}`); assert.ok(m.wrote.includes(i), id); assert.notStrictEqual(m.level, 'good', id);
  }
});
test('a ring that nobody has moved lies away from the points with fewer readings too', () => {
  for (const id of IDS) for (let n = 1; n <= 60; n++) { const h = made(id, n), all = work(id, h, seeded(n)); for (let from = 0; from < all.length; from++) for (let to = from + E.LEAST; to <= all.length; to++) { const rows = all.slice(from, to), a = E.axes(id, rows, h); assert.ok(E.mark(id, h, rows, E.start(id, a), answer(id, h, E.start(id, a))).off, `${id} ${JSON.stringify(h)}: readings ${from + 1} to ${to}`); } }
});
