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
    assert.deepStrictEqual([m.wrote, m.count, m.late, m.math], [[], [], [], []], `${id} ${JSON.stringify(h)}`); assert.notStrictEqual(m.level, 'poor'); if (m.level !== 'good') fair++;
    assert.strictEqual(E.check(id, h, E.setupValue(id, h)), null);
  }
  assert.ok(fair <= (E.timed(id) || P[id].graph === 'free' ? 6 : 0), `${id}: only fair in ${fair} of 300`);   // a stopwatch in the hand is not exact, and two rings can miss in opposite ways
});
test('rings that nobody has moved are never good or fair', () => {
  for (const id of IDS) for (let n = 1; n <= 300; n++) { const h = made(id, n), rows = work(id, h, seeded(n + 5)), rings = E.start(id, E.axes(id, rows, h)); assert.strictEqual(E.mark(id, h, rows, rings, answer(id, h, rings)).level, 'poor', id); }
});
test('one swing too few or too many is named with its number, and is never good', () => {   // swings faster than 0.42 s are too close to the error of a hand to be sure
  for (const id of COUNTED) for (const by of [-1, 1]) for (let n = 1; n <= 100; n++) { const N = E.TURNS[id], { m, rows } = marked(id, n, { stop: t => t * (N + by) / N }); assert.notStrictEqual(m.level, 'good', id); assert.ok(m.count.every(c => c[1] === N + by), id); rows.forEach((o, i) => assert.ok(m.count.some(c => c[0] === i) || o.due / N < 0.42, id)); assert.deepStrictEqual(m.late, []); }
});
test('a watch that was stopped late is named, and is not mistaken for a wrong count', () => {
  for (const id of [...COUNTED, 'ramp']) for (let n = 1; n <= 100; n++) { const h = made(id, n), T = id === 'ramp' ? Infinity : Math.min(...work(id, h, () => 0.5).map(o => o.due / E.TURNS[id])); if (T < 1) continue; const { m } = marked(id, n, { stop: (t, i) => t + (i === 1 ? 0.5 : 0) }); assert.deepStrictEqual([m.late, m.count], [[1], []], id); assert.notStrictEqual(m.level, 'good'); }
});
test('typical mistakes are never good, and the feedback names them', () => {
  const slips = {   // what is written down instead of the right reading
    ticker: r => r + 1, trolley: r => r * 10, shot: (r, v, h) => r - h.zero, double: r => r - 1, drop: r => r / 10, ramp: r => r + 1
  }, sums = {   // the answer from the student's own line, with a typical mistake in the arithmetic
    ramp: a => a / 2, ticker: a => a * 100, trolley: M => 1 / M, shot: v => v * v, double: k => k / 100, drop: g => g * 2, spring: k => k / (4 * Math.PI ** 2), tube: r => r * 4, whirl: b => b / 1000, rule: g => g / 100
  };
  for (const id of IDS) for (let n = 1; n <= 100; n++) {
    const { h, rows, rings } = marked(id, n), a = P[id].answers(h)[0].id, wrong = { [a]: sums[id](answer(id, h, rings)[a]) }; if (id !== 'trolley' || Math.abs(h.M - 1) > 0.05) { const m = E.mark(id, h, rows, rings, wrong); assert.notStrictEqual(m.level, 'good', id); assert.deepStrictEqual(m.math, [a], id); }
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
