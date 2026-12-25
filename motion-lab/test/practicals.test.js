// A careful student must reach the marked value from what the lab shows, for any hidden values. Typical mistakes must not.
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js');
const P = E.PRACTICALS, IDS = Object.keys(P), COUNTED = Object.keys(E.TURNS);
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const made = (id, n) => P[id].make(seeded(n * 7919));
// A finished run at each value of the list. The watch is stopped up to 0.1 s early or late. slip: what the student writes instead. stop: another time on the watch
function work(id, h, rnd, { slip = r => r, stop = t => t } = {}) {
  return P[id].list.map((v, i) => {
    const s = P[id].setup(h); s[P[id].field] = v; if (E.timed(id)) s.watch.sum = Number((stop(E.due(s), i) + (rnd() - 0.5) * 0.2).toFixed(2)); else s.phase = 'done';
    assert.strictEqual(E.unready(s), null, id); const o = E.row(id, s); o.r = [Number(slip(Number(o.truth[0].toFixed(P[id].digits)), v, h).toFixed(P[id].digits))]; return o;
  });
}
// The student's own line: up to 0.5% of the graph away from the best one, and steeper by the factor m
function lineOf(id, rows, h, rnd, m = 1) {
  const L = E.best(id, rows, h), a = E.axes(id, rows, h), miss = () => (rnd() - 0.5) * 0.01 * a.y, at = x => ({ x, y: L.c + L.m * m * x + miss() }); return P[id].graph === 'zero' ? [at(a.x * 0.8)] : [at(a.x * 0.1), at(a.x * 0.8)];
}
const answer = (id, h, rings) => Object.fromEntries(P[id].answers(h).map(a => [a.id, Number(a.from(E.drawn(id, rings), h).toFixed(a.digits))]));
const marked = (id, n, how, m) => { const h = made(id, n), rnd = seeded(n * 31 + 7), rows = work(id, h, rnd, how), rings = lineOf(id, rows, h, rnd, m); return { h, rows, rings, m: E.mark(id, h, rows, rings, answer(id, h, rings)) }; };

for (const id of IDS) test(id + ': careful work is good', () => {
  let fair = 0;
  for (let n = 1; n <= 300; n++) {
    const { h, rows, m } = marked(id, n), a = E.axes(id, rows, h), on = (q, x, y) => assert.ok(q.x >= 0 && q.x <= x && q.y >= 0 && q.y <= y, `${id}: off the graph ${q.x}, ${q.y}`); assert.ok(rows.length >= P[id].need);
    E.points(id, rows, h).forEach(q => on(q, a.x, a.y)); if (P[id].first) P[id].first(rows, h).forEach(q => on(q, a.x, P[id].firstRange().y));
    assert.deepStrictEqual([m.wrote, m.count, m.late, m.math, m.off], [[], [], [], [], false], `${id} ${JSON.stringify(h)}`); assert.notStrictEqual(m.level, 'poor'); if (m.level !== 'good') fair++;
    assert.strictEqual(E.check(id, h, E.setupValue(id, h)), null);
  }
  assert.ok(fair <= (E.timed(id) || P[id].graph === 'free' ? 6 : 0), `${id}: only fair in ${fair} of 300`);   // a stopwatch in the hand is not exact, and two rings can miss in opposite ways
});
test('rings that nobody has moved are never good or fair', () => {
  for (const id of IDS) for (let n = 1; n <= 300; n++) { const h = made(id, n), rows = work(id, h, seeded(n + 5)), rings = E.start(id, E.axes(id, rows, h)); assert.strictEqual(E.mark(id, h, rows, rings, answer(id, h, rings)).level, 'poor', id); }
});
test('the right answer from the readings is not good when the line was never laid, and the feedback says so', () => {
  for (const id of IDS) for (let n = 1; n <= 200; n++) for (let from = 0; from <= P[id].list.length - E.LEAST; from++) for (const to of [from + E.LEAST, P[id].list.length]) {   // also with three readings from any part of the list
    const h = made(id, n), rows = work(id, h, seeded(n + 5)).slice(from, to), a = E.axes(id, rows, h), own = Object.fromEntries(P[id].answers(h).map(q => [q.id, Number(q.from(E.best(id, rows, h), h).toFixed(q.digits))])), m = E.mark(id, h, rows, E.start(id, a), own);
    assert.notStrictEqual(m.level, 'good', id); assert.deepStrictEqual([m.off, m.math], [true, []], id);
    assert.strictEqual(E.mark(id, h, rows, lineOf(id, rows, h, seeded(n)), own).off, false, `${id}: a line that was laid`);
  }
});
test('a line near every point is seen too when its answer is not even fair, and a line 4 pixels off is not', () => {
  let seen = 0; for (const id of IDS) for (let n = 1; n <= 100; n++) for (const d of [0.07, -0.07, 4 / 230, -4 / 230]) {
    const h = made(id, n), rows = work(id, h, seeded(n + 5)), a = E.axes(id, rows, h), b = E.best(id, rows, h), xs = E.points(id, rows, h).map(q => q.x), at = (x, up) => ({ x, y: b.c + b.m * x + up * (a.y - a.y0) });
    const rings = P[id].graph === 'zero' ? [at(Math.max(...xs), d)] : [at(Math.min(...xs), -d), at(Math.max(...xs), d)], L = E.drawn(id, rings), off = E.away(id, rows, h, rings);
    if (Math.abs(d) < 0.02) assert.ok(!off, id); else if (P[id].answers(h).some(q => !(Math.abs(q.from(L, h) / q.value - 1) <= 1.4 * P[id].tol[1] / 100))) { seen++; assert.ok(off, `${id} ${JSON.stringify(h)}`); }
  }
  assert.ok(seen > 100, String(seen));
});
test('no reading may be left out to make a leaning line right, when none of them is a slip', () => {
  let seen = 0; for (const id of IDS) for (let n = 1; n <= 150; n++) for (const [d, e] of [[0.055, -0.055], [-0.055, 0.055], [0.07, -0.07], [-0.07, 0.07], [0.078, 0], [0, 0.078], [0, -0.078]]) {
    const h = made(id, n), rows = work(id, h, seeded(n + 77)), a = E.axes(id, rows, h), b = E.best(id, rows, h), xs = E.points(id, rows, h).map(q => q.x), x0 = Math.min(...xs), x1 = Math.max(...xs), at = (x, up) => ({ x, y: b.c + b.m * x + up * a.y }), rings = P[id].graph === 'zero' ? [at(x1, e)] : [at(x0, d), at(x1, e)], L = E.drawn(id, rings);
    if (P[id].answers(h).some(q => [q.value, q.from(b, h)].every(v => !(Math.abs(q.from(L, h) / v - 1) <= 1.05 * P[id].tol[1] / 100)))) { seen++; assert.ok(E.away(id, rows, h, rings), `${id} ${JSON.stringify(h)}, ${d}, ${e}`); }
  }
  assert.ok(seen > 500, String(seen));
});
test('a line that rightly passes by one wrong reading is not blamed, but the reading is named', () => {
  for (const id of IDS) for (let n = 1; n <= 100; n++) P[id].list.forEach((v, i) => {
    const { h, rows, rings } = marked(id, n), all = rows.map((o, k) => (k === i ? { ...o, r: [o.r[0] * 0.8] } : o)), m = E.mark(id, h, all, rings, answer(id, h, rings)); assert.strictEqual(m.off, false, `${id}, reading ${i + 1}`); assert.deepStrictEqual(m.wrote, [i], id); assert.notStrictEqual(m.level, 'good', id);
  });
});
test('one swing too few or too many is named with its number, and is never good', () => {   // swings faster than 0.42 s are too close to the error of a hand to be sure
  for (const id of COUNTED) for (const by of [-1, 1]) for (let n = 1; n <= 100; n++) { const N = E.TURNS[id], { m, rows } = marked(id, n, { stop: t => t * (N + by) / N }); assert.notStrictEqual(m.level, 'good', id); assert.ok(m.count.every(c => c[1] === N + by), id); rows.forEach((o, i) => assert.ok(m.count.some(c => c[0] === i) || o.due / N < 0.42, id)); assert.deepStrictEqual(m.late, []); }
});
test('a watch that was stopped late is named, and is not mistaken for a wrong count', () => {
  for (const id of [...COUNTED, 'ramp']) for (let n = 1; n <= 100; n++) { const h = made(id, n), T = id === 'ramp' ? Infinity : Math.min(...work(id, h, () => 0.5).map(o => o.due / E.TURNS[id])); if (T < 1) continue; const { m } = marked(id, n, { stop: (t, i) => t + (i === 1 ? 0.5 : 0) }); assert.deepStrictEqual([m.late, m.count], [[1], []], id); assert.notStrictEqual(m.level, 'good'); }
});
test('on the ramp, a hand that is a little late or early in every run is named, and a careful one is not', () => {   // the watch starts by itself, so the late stop is not balanced
  let wrong = 0;
  for (let n = 1; n <= 300; n++) {
    for (const off of [0.15, 0.2, 0.25, 0.3, -0.2, -0.25]) { const { m } = marked('ramp', n, { stop: t => t + off }); assert.ok(m.level === 'good' && Math.abs(off) < 0.2 || m.by * off > 0, `${off} s: ${m.level}, but no reason`); }
    if (marked('ramp', n).m.by) wrong++;
  }
  assert.ok(wrong <= 6, `a careful hand is blamed in ${wrong} of 300`);
  const one = marked('ramp', 1, { stop: (t, i) => t + (i === 1 ? 0.9 : 0) }).m; assert.deepStrictEqual([one.late, one.by], [[1], null], 'one slip is not a slow hand');
});
test('right sums from the printed places of the rings are never called wrong', () => {   // also when the rings are close together, where the rounding matters most
  for (const id of IDS) for (const gap of [0.6, 0.25, 0.15]) for (let n = 1; n <= 200; n++) {
    const h = made(id, n), rnd = seeded(n * 31 + 7), rows = work(id, h, rnd), L = E.best(id, rows, h), a = E.axes(id, rows, h), at = x => ({ x, y: L.c + L.m * x }), x0 = a.x * (0.1 + rnd() * 0.2), rings = P[id].graph === 'zero' ? [at(a.x * gap)] : [at(x0), at(x0 + a.x * gap)];
    assert.deepStrictEqual(E.mark(id, h, rows, rings, answer(id, h, E.printed(id, rings))).math, [], `${id}, rings ${gap} of the graph apart`);
  }
});
test('every menu of the free work opens with a value that is in its list', () => {
  for (const kind of E.KINDS) { const s = E.bench({ kind }), C = E.CHOICES[kind]; Object.keys(C).forEach(f => assert.ok(C[f].includes(s[f]), `${kind}.${f} = ${s[f]}`)); if (P[kind] && !['ramp', 'shot', 'ticker'].includes(kind)) assert.ok(P[kind].list.includes(s[P[kind].field]), `${kind}: ${s[P[kind].field]}`); }
});
test('back to the start ties the bung to its string again', () => { const s = E.bench({ kind: 'whirl', phase: 'go', t: 2, cut: 3 }); assert.ok(K.end(s) < Infinity); E.reset(s); assert.strictEqual(s.cut, null); assert.strictEqual(K.end(s), Infinity); });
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
test('typical mistakes are never good, and the feedback names them', () => {
  const slips = {   // what is written down instead of the right reading
    ticker: r => r + 1, trolley: r => r * 10, shot: (r, v, h) => r - h.zero, double: r => r - 1, drop: r => r / 10, ramp: r => r + 1
  }, sums = {   // the answer from the student's own line, with a typical mistake in the arithmetic
    ramp: a => a / 2, ticker: a => a * 100, trolley: M => 1 / M, shot: v => v * v, double: k => k / 100, drop: g => g * 2, spring: k => k / (4 * Math.PI ** 2), tube: r => r * 4, whirl: b => b / 1000, rule: g => g / 100
  };
  for (const id of IDS) for (let n = 1; n <= 100; n++) {
    const { h, rows, rings } = marked(id, n), a = P[id].answers(h)[0].id, wrong = { [a]: sums[id](answer(id, h, rings)[a]) }; { const m = E.mark(id, h, rows, rings, wrong); assert.notStrictEqual(m.level, 'good', id); assert.deepStrictEqual(m.math, [a], id); }
    if (slips[id]) { const { m } = marked(id, n, { slip: slips[id] }); assert.notStrictEqual(m.level, 'good', id); assert.strictEqual(m.wrote.length, P[id].list.length, id + ': the wrong readings are named'); }
    assert.strictEqual(marked(id, n, {}, 1.4).m.level, 'poor', id + ': a line that misses the points');
  }
});
test('the set-up checks accept a correct value only, and know a student who counted the dots', () => {
  const at = (id, h, list) => list.map(x => E.check(id, h, x)), h = { gaps: 5, hz: 50 };
  assert.deepStrictEqual(at('ticker', h, [0.1, 0.12, 0.2, NaN]), [null, 'chkDots', 'chkTime', 'chkEmpty']); assert.deepStrictEqual(at('ticker', { gaps: 4, hz: 100 }, [0.08, 0.09]), [null, 'chkDots']);
  assert.deepStrictEqual(at('ramp', { z: 8.4 }, [8.4, 8.5, 8.6]), [null, null, 'chkScale']); assert.deepStrictEqual(at('drop', { d: 2.46 }, [2.46, 2.4]), [null, 'chkScale']); assert.deepStrictEqual(at('spring', { hang: 47 }, [47, 50]), [null, 'chkScale']);
});
test('the bench refuses a reading that makes no sense', () => {
  const ready = over => E.unready(E.bench(over)); assert.strictEqual(ready({ kind: 'spring' }), 'toastWatch'); assert.strictEqual(ready({ kind: 'shot' }), 'toastRun'); assert.strictEqual(ready({ kind: 'trolley', m: 4, phase: 'done' }), 'toastStill'); assert.strictEqual(ready({ kind: 'double', h: 12, right: 5, c: 0, phase: 'done' }), 'toastOver'); assert.strictEqual(ready({ kind: 'spring', watch: { on: true, from: 0, sum: 3 } }), 'toastWatch');
});
test('no hidden value stops a run: every trolley moves, no ball leaves the board, every rule can balance', () => {
  for (let n = 1; n <= 500; n++) { assert.ok(P.trolley.list.every(m => K.accel({ ...P.trolley.setup(made('trolley', n)), m }) > 0)); assert.ok(P.double.list.every(h => K.climbs({ ...P.double.setup(made('double', n)), h }) < 100)); assert.ok(P.rule.list.every(r => r > made('rule', n).w / 2)); }
});
test('the graph opens only with three readings', () => { assert.strictEqual(E.missing([{}, {}]), 'toastMore'); assert.strictEqual(E.missing([{}, {}, {}]), null); });
test('a wrong way to the answer is never good by luck: a slope upside down, a step left out, or a spring without mass', () => {
  const ways = {   // L: the student's line. far, near: two places on it, as far apart as the readings
    ticker: [L => 1 / L.m, L => L.c, (L, far, near) => L.c + L.m * near, (L, far) => L.c + L.m * far, (L, far) => (L.c + L.m * far) / far, (L, far, near) => L.m * (far - near)], trolley: [L => 1 / L.m, (L, far) => (L.c + L.m * far) / far, (L, far) => (L.c + L.m * far) * far, (L, far, near) => L.m * (far - near)],
    spring: [(L, far) => 4 * Math.PI ** 2 * far / (L.c + L.m * far), (L, far, near) => 4 * Math.PI ** 2 * near / (L.c + L.m * near)], double: [L => 100 / L.m], drop: [L => L.m, L => 1 / L.m]
  };
  for (const id in ways) for (let n = 1; n <= 300; n++) {
    const h = made(id, n), rows = work(id, h, seeded(n + 5)), L = E.best(id, rows, h), a = E.axes(id, rows, h), xs = E.points(id, rows, h).map(q => q.x), far = Math.max(...xs), near = Math.min(...xs), at = x => ({ x, y: L.c + L.m * x }), rings = P[id].graph === 'zero' ? [at(far)] : [at(near), at(far)], [q] = P[id].answers(h);
    assert.ok(far <= a.x, id); ways[id].forEach((f, i) => assert.notStrictEqual(E.mark(id, h, rows, rings, { [q.id]: Number(f(L, far, near).toFixed(q.digits)) }).level, 'good', `${id} ${i} ${JSON.stringify(h)}`));
  }
});
