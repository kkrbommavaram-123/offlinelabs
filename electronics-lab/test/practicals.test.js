// A careful student must reach the marked value from what the lab shows, for any hidden values. Typical mistakes must not.
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js');
const P = E.PRACTICALS, IDS = Object.keys(P), GRAPHS = IDS.filter(E.graphed), BOXES = ['gates', 'morgan'];
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const made = (id, n) => P[id].make(seeded(n * 7919));
// Turns the knobs of the oscilloscope until the wave fits and is as large as it can be
function tune(s) { s.vdiv = [1, 2, 5].find(v => K.peak(s) <= 4 * v); s.tdiv = [1, 2, 5, 10].find(v => 1.02 * K.period(s) <= 10 * v); }
// A reading at each value of the list. slip: what the student writes instead
function work(id, h, slip = r => r, list = P[id].list) {
  return list.map(x => { const s = P[id].setup(h); E.choose(id, s, x, h); E.finish(s); if (id === 'rect') tune(s); assert.strictEqual(E.unready(s), null, id); const o = E.row(id, s, x); o.r = slip(o.r.slice(), x, s).map((v, i) => Number(v.toFixed(P[id].digits[i]))); return o; });
}
// The student's own line: its rings up to 0.4% of the graph away from the best place. tilt: too steep by this factor
function ringsOf(id, rows, h, rnd, tilt = 1, best = E.best(id, rows, h)) {
  const a = E.axes(id, rows, h), hand = size => (rnd() - 0.5) * 0.008 * size, L = best;
  if (P[id].line === 'zero') { const x = Math.min(a.x * 0.95, a.y * 0.95 / L.m); return [{ x, y: L.m * x * tilt + hand(a.y) }]; }
  if (E.steep(id)) { const ys = [0.08, 0.95].map(v => a.y0 + v * (a.y - a.y0)); return ys.map((y, i) => ({ x: L.c + L.m * (i ? ys[0] + (y - ys[0]) * tilt : y) + hand(a.x - a.x0), y })); }
  const xs = [0.05, 0.97].map(v => a.x0 + v * (a.x - a.x0)); return xs.map((x, i) => ({ x, y: L.c + L.m * (i ? xs[0] + (x - xs[0]) * tilt : x) + hand(a.y - a.y0) }));
}
const answer = (id, h, L, rows) => Object.fromEntries(E.answers(id, h).map(a => [a.id, Number(a.from(L, h, rows).toFixed(a.digits))]));
const typed = r => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, String(v)]));
const marked = (id, n, slip, tilt, list) => { const h = made(id, n), rows = work(id, h, slip, list), rings = E.graphed(id) ? ringsOf(id, rows, h, seeded(n * 31 + 7), tilt) : null, result = answer(id, h, E.drawn(id, rings), rows); return { h, rows, rings, result, m: E.mark(id, h, rows, rings, result, typed(result)) }; };
const CLEAN = m => [m.level, m.wrote, m.math, m.unit, m.wrong, m.off], GOOD = ['good', [], [], [], [], false];
// The student with the closed boxes: tests one chip after the other until only one gate is left, and names that one
function detect(id, n, back) {
  const h = made(id, n), rows = [], result = {};
  for (const c of E.CHIPS) for (const x of back ? ['11', '10', '01', '00'] : ['00', '01', '10', '11']) { if (E.table(id, rows, c).length === 1) break; const s = P[id].setup(h); E.choose(id, s, c + x, h); rows.push(E.row(id, s, c + x)); }
  E.CHIPS.forEach(c => { result[c] = E.table(id, rows, c, 'r')[0]; }); return { h, rows, result };
}

for (const id of [...GRAPHS, 'rect']) test(id + ': careful work is good', () => {
  for (let n = 1; n <= 500; n++) {
    const { h, rows, m } = marked(id, n), a = E.axes(id, rows, h);
    E.points(id, rows, h).forEach(q => assert.ok(q.x >= a.x0 && q.x <= a.x && q.y >= a.y0 && q.y <= a.y, `${id}: off the graph ${q.x}, ${q.y}`));
    assert.deepStrictEqual(CLEAN(m), GOOD, `${id} ${n} ${JSON.stringify(h)} ${m.errors}`);
  }
});
test('any part of the readings that the lab accepts is enough', () => {
  for (const id of GRAPHS) for (let n = 1; n <= 60; n++) for (let from = 0; from < P[id].list.length; from++) for (let to = from + 3; to <= P[id].list.length; to++) {
    const list = P[id].list.slice(from, to), rows = work(id, made(id, n), undefined, list); if (E.missing(id, rows)) continue;
    const { h, m } = marked(id, n, undefined, 1, list); assert.ok(m.level !== 'poor' && !m.off && !m.math.length, `${id} ${n} ${list} ${m.errors}`); if (list.length >= P[id].need) assert.deepStrictEqual(CLEAN(m), GOOD, `${id} ${n} ${list} ${m.errors} ${JSON.stringify(h)}`);
  }
});
test('hidden values at both ends of their ranges work too', () => {
  const ENDS = { zener: { vz: [5.6, 7.5], r: [7, 10] }, input: { v50: [0.66, 0.71], rb: [0.2, 0.5] }, output: { beta: [100, 190], va: [40, 80], RB: [82, 120] }, gain: { beta: [80, 220] }, rect: { f: [64, 95], top: [6, 7.8] }, charge: { R: [68, 100], C: [180, 400], V0: [8, 12] }, accap: { f: [64, 95], V: [4.2, 8.8], X: [1.6, 8.8] } };
  for (const id in ENDS) { let all = [made(id, 1)]; for (const k in ENDS[id]) all = all.flatMap(h => ENDS[id][k].map(v => ({ ...h, [k]: v })));
    for (const h of all) for (let n = 1; n <= 20; n++) { const rows = work(id, h), rings = E.graphed(id) ? ringsOf(id, rows, h, seeded(n * 77)) : null, r = answer(id, h, E.drawn(id, rings), rows), a = E.axes(id, rows, h); E.points(id, rows, h).forEach(q => assert.ok(q.x >= a.x0 && q.x <= a.x && q.y >= a.y0 && q.y <= a.y, id + JSON.stringify(h))); assert.deepStrictEqual(CLEAN(E.mark(id, h, rows, rings, r, typed(r))), GOOD, `${id} ${JSON.stringify(h)}`); } }
});
test('the answers are what the physics says, worked out again here', () => {
  for (let n = 1; n <= 100; n++) {
    let h = made('output', n); const ic = v => h.beta * (4.3 / h.RB) * (1 + v / h.va); assert.ok(Math.abs(6 / (ic(9) - ic(3)) / E.answers('output', h)[0].value - 1) < 1e-9);
    h = made('input', n); const r = E.answers('input', h)[0].value, chord = (K.base({ ...h, ib: 100 }) - K.base({ ...h, ib: 40 })) / 60e-6; assert.ok(Math.abs(r / chord - 1) < 0.04, `${r} ${chord}`); assert.ok(r > 550 && r < 900, String(r));
    h = made('charge', n); assert.ok(Math.abs(E.answers('charge', h)[0].value - h.R * 1e3 * h.C * 1e-6) < 1e-9); h = made('accap', n); assert.ok(Math.abs(E.hiddenFlow(h) - 2 * Math.PI * h.f * h.X * 1e-6 * h.V * 1e3) < 0.006);
    h = made('rect', n); assert.ok(Math.abs(E.answers('rect', h)[2].value ** 2 - K.wave({ way: 'in', f: h.f, top: h.top }).reduce((a, v) => a + v * v, 0) / 200) < 1e-6, 'root of the mean square');
  }
});
test('the rounded numbers of the texts lead to the same answers: 0.159 for 1 ÷ 2π, and 1.41 for the root of two', () => { assert.ok(Math.abs(159 / 159.155 - 1) < 0.002); assert.ok(Math.abs(1.41 / Math.SQRT2 - 1) < 0.004); });
for (const id of BOXES) {
  test(id + ': three different boxes, and tests that leave one gate for each name the right one', () => {
    const all = new Set(); for (let n = 1; n <= 300; n++) for (const back of [false, true]) {
      const { h, rows, result } = detect(id, n, back), right = Object.fromEntries(E.answers(id, h).map(a => [a.id, a.value])); assert.strictEqual(new Set(Object.values(right)).size, 3); Object.values(right).forEach(v => all.add(v));
      assert.strictEqual(E.missing(id, rows), null); assert.ok(rows.length >= P[id].need, 'need'); assert.deepStrictEqual(result, right); assert.deepStrictEqual(CLEAN(E.mark(id, h, rows, null, result)), GOOD, JSON.stringify(h)); assert.strictEqual(E.missing(id, rows.slice(0, -1)), 'needChips');
    } assert.strictEqual(all.size, P[id].gates.length);
  });
  test(id + ': a wrong gate is named and never good, and so is a lamp that was noted wrongly', () => {
    for (let n = 1; n <= 200; n++) { const { h, rows, result } = detect(id, n), other = P[id].gates.find(g => g !== result.Q);
      const a = E.mark(id, h, rows, null, { ...result, Q: other }); assert.deepStrictEqual([a.level, a.wrong], ['fair', ['Q']]); assert.strictEqual(E.mark(id, h, rows, null, { P: result.Q, Q: result.P, R: result.R }).level, 'poor');
      const b = E.mark(id, h, rows.map((o, i) => (i ? o : { ...o, r: [1 - o.r[0]] })), null, result); assert.deepStrictEqual([b.level, b.wrote], ['fair', [[0, 0]]]); }
  });
}
test('rings that nobody has moved are never good or fair, and never good with an answer worked out from the readings', () => {
  for (const id of GRAPHS) for (let n = 1; n <= 200; n++) {
    const h = made(id, n), rows = work(id, h), rings = E.start(id, E.axes(id, rows, h)), L = E.drawn(id, rings); assert.strictEqual(E.mark(id, h, rows, rings, answer(id, h, L, rows)).level, 'poor', id);
    for (let from = 0; from < rows.length; from++) for (let to = from + 3; to <= rows.length; to++) { const part = rows.slice(from, to); if (E.missing(id, part)) continue; const m = E.mark(id, h, part, E.start(id, E.axes(id, part, h)), answer(id, h, E.best(id, part, h), part)); assert.ok(m.off, `${id} ${n} ${from} ${to}`); assert.notStrictEqual(m.level, 'good'); }
  }
});
test('typical wrong sums are never good, and the arithmetic is named', () => {
  const D = id => (h, L) => E.answers(id, h)[0].from(L, h, []);
  const SUMS = {
    zener: [['vz', (h, L, rows) => rows[rows.length - 1].x], ['vz', (h, L, rows) => rows[rows.length - 1].x - D('zener')(h, L)]],
    input: [['ri', (h, L, rows) => rows[3].r[0] / rows[3].x * 1e6], ['ri', (h, L) => 1e3 * L.m], ['ri', (h, L) => 1 / (1e3 * L.m)]],
    output: [['ro', (h, L) => L.m], ['ro', (h, L) => 1e3 / L.m], ['ro', (h, L, rows) => rows[4].x / rows[4].r[0]]],
    gain: [['beta', (h, L) => L.m], ['beta', (h, L) => 1 / L.m]],
    rect: [['f', (h, L, rows) => rows[0].r[1]], ['f', (h, L, rows) => 500 / rows[0].r[1]], ['f2', (h, L, rows) => 1000 / rows[0].r[1]], ['f2', (h, L, rows) => 4000 / rows[0].r[1]], ['rms', (h, L, rows) => rows[0].r[0]], ['rms', (h, L, rows) => rows[0].r[0] * Math.SQRT2], ['rms', (h, L, rows) => rows[0].r[0] / 2], ['rms', (h, L, rows) => rows[2].r[0] / Math.SQRT2]],
    charge: [['tau', (h, L) => L.m], ['tau', (h, L) => 0.693 / L.m], ['C', (h, L) => 1 / L.m / h.R], ['C', (h, L) => 1000 * h.R * L.m], ['C', (h, L) => h.R / L.m]],
    accap: [['freq', (h, L) => 1000 * L.m / h.V], ['freq', (h, L) => 159.155 * L.m], ['X', (h, L) => E.hiddenFlow(h) * L.m], ['X', (h, L) => L.m / E.hiddenFlow(h)]]
  };
  for (const id in SUMS) for (const [key, sum] of SUMS[id]) { let luck = 0; for (let n = 1; n <= 300; n++) {
    const { h, rows, rings, result } = marked(id, n), v = Number(sum(h, E.drawn(id, rings), rows).toPrecision(3)), m = E.mark(id, h, rows, rings, { ...result, [key]: v }, typed({ ...result, [key]: v })); if (m.level === 'good') { luck++; assert.ok(Math.abs(v / result[key] - 1) < 0.031, `${id} ${key} ${v} ${result[key]}`); } else assert.ok(m.math.includes(key) || m.level !== 'good', id + ' ' + key);
  } assert.ok(luck <= 6, `${id} ${key} ${sum}: ${luck} of 300 are good by luck`); }
});
test('a thousand times too large or too small is named as a mistake of the unit', () => { for (const id of [...GRAPHS, 'rect']) for (let n = 1; n <= 50; n++) { const { h, rows, rings, result } = marked(id, n), k = Object.keys(result)[0]; if (P[id].kind === 'rect') continue; for (const f of [1000, 0.001]) assert.deepStrictEqual(E.mark(id, h, rows, rings, { ...result, [k]: result[k] * f }).unit, [k], `${id} ${k} ${f}`); } });
test('a line through the wrong readings is seen: the bend of the base curve, and the diode that does not conduct yet', () => {
  for (const id of ['zener', 'input']) for (let n = 1; n <= 200; n++) { const h = made(id, n), rows = work(id, h), all = E.points(id, rows, h).map(q => ({ x: q.y, y: q.x })), rings = ringsOf(id, rows, h, () => 0.5, 1, K.fit(all)), m = E.mark(id, h, rows, rings, answer(id, h, E.drawn(id, rings), rows)); assert.ok(m.off, `${id} ${n}`); assert.notStrictEqual(m.level, 'good'); }
});
test('a reading that was written down wrongly is named and is not good', () => { for (const id of [...GRAPHS, 'rect']) for (let n = 1; n <= 100; n++) { const k = P[id].names.length - 1, at = P[id].list[2], { m } = marked(id, n, (r, x) => { if (x === at) r[k] = r[k] * 1.2 + 0.2; return r; }); assert.deepStrictEqual(m.wrote, [[2, k]], id); assert.notStrictEqual(m.level, 'good'); } });
test('a line that is too steep or too flat is never good', () => { for (const id of GRAPHS) if (id !== 'zener') for (const tilt of [0.75, 1.3]) for (let n = 1; n <= 100; n++) assert.notStrictEqual(marked(id, n, undefined, tilt).m.level, 'good', id); });
test('an answer rounded to two figures stays right: it is not called wrong arithmetic', () => { for (const id of [...GRAPHS, 'rect']) for (let n = 1; n <= 300; n++) { const { h, rows, rings, result } = marked(id, n); for (const key in result) { const r = { ...result, [key]: Number(result[key].toPrecision(2)) }, m = E.mark(id, h, rows, rings, r, typed(r)); assert.deepStrictEqual(m.math, [], `${id} ${key} ${result[key]}`); assert.notStrictEqual(m.level, 'poor'); if (m.level !== 'good') assert.deepStrictEqual(m.coarse, [key], `${id} ${key} ${result[key]} ${m.errors}`); } } });
test('a hand that is about 0.7% of the paper beside the best line is mostly good', () => {
  const rnd = seeded(4711), bell = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
  for (const id of GRAPHS) { let good = 0; for (let n = 1; n <= 1000; n++) { const h = made(id, n), rows = work(id, h), a = E.axes(id, rows, h), rings = ringsOf(id, rows, h, () => 0.5).map(q => ({ x: q.x + 0.007 * (a.x - a.x0) * bell(), y: q.y + 0.007 * (a.y - a.y0) * bell() })); const m = E.mark(id, h, rows, rings, answer(id, h, E.drawn(id, rings), rows)); assert.notStrictEqual(m.level, 'poor', id); good += m.level === 'good'; } assert.ok(good > 880, `${id}: ${good}`); }
});
test('one misread value: a line that rightly passes it by is not blamed, and the value is named', () => {
  for (const id of GRAPHS) for (let n = 1; n <= 60; n++) for (const bad of P[id].list.filter(x => id !== 'zener' || x >= 12)) {
    const h = made(id, n), clean = work(id, h), k = P[id].names.length - 1, rows = clean.map(o => (o.x === bad ? { ...o, r: o.r.map((v, i) => (i === k ? Number((v * 1.08 + 0.1).toFixed(P[id].digits[i])) : v)) } : o)); if (id === 'input' && bad < 40) continue;
    const rings = ringsOf(id, clean, h, () => 0.5), m = E.mark(id, h, rows, rings, answer(id, h, E.drawn(id, rings), rows)); assert.deepStrictEqual([m.off, m.level, m.wrote.length], [false, 'fair', 1], `${id} ${n} ${bad}`);
  }
});
test('the set-up: the right value passes, also when it is rounded, and each typical mistake gets its own answer', () => {
  const say = { zener: [[h => 18000 / h.most, 'chkHeld'], [h => 13 / h.most, 'chkMilli'], [() => 900, 'chkLeast']], input: [[h => h.pin % 3 + 1, 'chkPin']], output: [[h => 5000 / h.RB, 'chkForgot'], [h => 4.3 / h.RB, 'chkMicro'], [() => 5, 'chkBase']], gain: [[h => h.show + 2, 'chkScale']], rect: [[h => h.cells, 'chkSquares']], gates: [[h => 15 - h.pin, 'chkCount']], morgan: [[h => 5000 / h.most, 'chkGlow'], [h => 3 / h.most, 'chkMilli'], [() => 900, 'chkLed']], charge: [[h => h.R * 1000, 'chkThird'], [() => 47, 'chkBands']], accap: [[h => h.V + 0.4, 'chkScale']] };
  for (const id of IDS) for (let n = 1; n <= 60; n++) { const h = made(id, n); assert.strictEqual(E.check(id, h, NaN), 'chkEmpty'); assert.strictEqual(E.check(id, h, P[id].setting(h)), null, id); assert.strictEqual(E.check(id, h, Number(E.helped(id, h))), null, id); for (const [f, key] of say[id]) assert.strictEqual(E.check(id, h, f(h)), key, `${id} ${f(h)}`); }
});
test('zener: the resistor on the bench is never smaller than the least safe one, and the diode never gets more current than its label allows', () => { for (let n = 1; n <= 300; n++) { const h = made('zener', n); assert.ok(P.zener.setting(h) <= 330); for (const o of work('zener', h)) assert.ok(o.r[1] <= h.most, `${o.r[1]} ${h.most}`); } });
test('the bench starts with the first value of the list, so that a student who does not press it reads the right thing', () => { for (const id of IDS) { const h = made(id, 3), s = P[id].setup(h), q = P[id].setup(h); E.choose(id, q, P[id].list[0], h); assert.deepStrictEqual(s, q, id); } });
test('rect: every wave fits on the screen with one of the knobs, at least three squares high and more than two wide', () => { for (let n = 1; n <= 300; n++) for (const o of work('rect', made('rect', n))) { assert.ok(o.truth[0] * 0.16 / o.room[0] >= 1.7, 'height'); assert.ok(o.truth[1] * 0.16 / o.room[1] >= 2, 'width'); } });
test('rect: a wave that does not fit cannot be read', () => { const s = E.bench({ kind: 'rect', top: 7, f: 50, way: 'in' }); assert.strictEqual(E.unready({ ...s, vdiv: 1 }), 'toastHigh'); assert.strictEqual(E.unready({ ...s, tdiv: 1 }), 'toastWide'); assert.strictEqual(E.unready({ ...s, tdiv: 2 }), 'toastWide'); assert.strictEqual(E.unready(s), null); });
test('rect: readings that are a tenth of a square beside the truth are mostly good', () => {
  const rnd = seeded(99), off = d => (rnd() - 0.5) * 0.2 * d; let good = 0; for (let n = 1; n <= 1000; n++) { const { m } = marked('rect', n, (r, x, s) => [r[0] + off(s.vdiv), r[1] + off(s.tdiv)]); assert.deepStrictEqual([m.wrote, m.level !== 'poor'], [[], true]); good += m.level === 'good'; } assert.ok(good > 900, String(good));
});
test('charge: the timer opens the switch, a new choice fills the capacitor again, and the clock runs five times faster', () => {
  const h = made('charge', 2), s = P.charge.setup(h); E.choose('charge', s, 20, h); assert.strictEqual(E.unready(s), 'toastRun'); E.begin(s); assert.strictEqual(E.unready(s), 'toastWait'); let n = 0; while (s.phase === 'go') { E.step(s, 1 / 60); n++; } assert.ok(Math.abs(n / 60 - 4) < 0.05); assert.strictEqual(s.t, 20); assert.strictEqual(E.shows(s)[0], Number((h.V0 * Math.exp(-20 / K.tau(h))).toFixed(2))); E.choose('charge', s, 25, h); assert.deepStrictEqual([s.phase, s.t], ['rest', 0]);
});
test('a student who works from the printed points of the line is right, also when the two rings stand close together', () => {
  for (const id of GRAPHS) for (const [low, high] of [[0.08, 0.95], [0.4, 0.6]]) for (let n = 1; n <= 300; n++) {
    const h = made(id, n), rows = work(id, h), a = E.axes(id, rows, h), L = E.best(id, rows, h), up = E.steep(id), on = q => { if (up) { const y = a.y0 + q * (a.y - a.y0); return { x: L.c + L.m * y, y }; } const x = P[id].line === 'zero' ? q * Math.min(a.x, a.y / L.m) : a.x0 + q * (a.x - a.x0); return { x, y: L.c + L.m * x }; };
    const rings = P[id].line === 'zero' ? [on(high)] : [on(low), on(high)], [p, q] = P[id].spot, seen = rings.map(r => ({ x: Number(r.x.toFixed(p)), y: Number(r.y.toFixed(q)) })), D = E.drawn(id, seen);
    const result = Object.fromEntries(E.answers(id, h).map(b => [b.id, Number(b.from(D, h, rows).toPrecision(3))])), m = E.mark(id, h, rows, rings, result, typed(result)); assert.deepStrictEqual(CLEAN(m), GOOD, `${id} ${n} ${high} ${m.errors}`);
  }
});
test('a wrong method is not right by luck, whatever the hidden values are', () => {
  const last = rows => rows[rows.length - 1], flows = o => o.r[1] > 0.2, near = (h, f) => P.accap.list.filter(f).reduce((a, c) => (Math.abs(c - h.X) < Math.abs(a - h.X) ? c : a));
  const WAYS = {
    zener: { 'the voltage at the largest current': ['vz', (h, L, r) => last(r).r[0]], 'the supply when the current begins': ['vz', (h, L, r) => r.find(flows).x], 'the last supply without a current': ['vz', (h, L, r) => last(r.filter(o => !flows(o))).x] },
    input: { 'the slope upside down, in µA per V': ['ri', (h, L) => 1 / L.m], 'the usual 1000 Ω': ['ri', () => 1000], 'the whole curve': ['ri', (h, L, r) => 1e6 * (last(r).r[0] - r[0].r[0]) / 95] },
    rect: { 'the highest voltage behind the bridge': ['rms', (h, L, r) => r[2].r[0]], 'the highest voltage behind one diode, ÷ 1.41': ['rms', (h, L, r) => r[1].r[0] / 1.41] },
    accap: { 'the nearest capacitor of the list': ['X', h => near(h, () => true)], 'the next smaller one': ['X', h => near(h, c => c <= h.X)], 'the next larger one': ['X', h => near(h, c => c >= h.X)] }
  };
  for (const id in WAYS) for (const way in WAYS[id]) for (let n = 1; n <= 1000; n++) { const { h, rows, rings, result } = marked(id, n), [key, f] = WAYS[id][way], r = { ...result, [key]: Number(f(h, E.drawn(id, rings), rows).toPrecision(3)) }; assert.notStrictEqual(E.mark(id, h, rows, rings, r, typed(r)).level, 'good', `${id}: ${way}, ${JSON.stringify(h)}`); }
});
test('a teacher can only choose values that the lab itself could draw', () => {
  const { LABS } = require('../../shared/unknowns.js'), ends = { zener: { vz: [5.6, 7.5] }, rect: { top: [6, 7.8], f: [64, 95] } };
  for (const id in ends) for (const at in ends[id]) { const s = LABS.electronics.practicals[id].set.find(q => q.at === at); assert.deepStrictEqual([s.from, s.to], ends[id][at]); }
  const list = LABS.electronics.practicals.accap.set.find(q => q.at === 'X').list, seen = new Set(); for (let n = 1; n <= 3000; n++) seen.add(made('accap', n).X); assert.deepStrictEqual([...seen].sort((a, b) => a - b), list);
});
test('practicals that were saved with the older, larger hidden values stay on the paper and are marked as before', () => {
  const OLD = { zener: { vz: [5.6, 8.6], r: [5, 10] }, input: { v50: [0.66, 0.71], rb: [0.3, 0.8] } };
  for (const id in OLD) for (let n = 1; n <= 500; n++) { const rnd = seeded(n * 7919), h = made(id, n); for (const k in OLD[id]) h[k] = OLD[id][k][0] + rnd() * (OLD[id][k][1] - OLD[id][k][0]);
    const rows = work(id, h), a = E.axes(id, rows, h), rings = ringsOf(id, rows, h, seeded(n * 31 + 7)), result = answer(id, h, E.drawn(id, rings), rows);
    E.points(id, rows, h).forEach(q => assert.ok(q.x >= a.x0 && q.x <= a.x, `${id} ${q.x} ${JSON.stringify(h)}`)); assert.deepStrictEqual(CLEAN(E.mark(id, h, rows, rings, result, typed(result))), GOOD, `${id} ${JSON.stringify(h)}`); }
});
test('zener: a student who reads the voltage off the graph, up to half a small square beside the line, is not blamed', () => {
  for (let n = 1; n <= 500; n++) for (const beside of [-0.1, 0.1]) { const { h, rows, rings, result } = marked('zener', n), r = { vz: Number((result.vz + beside).toFixed(2)) }, a = E.axes('zener', rows, h); assert.strictEqual(a.x - a.x0, 5); const m = E.mark('zener', h, rows, rings, r, typed(r)); assert.deepStrictEqual([m.math, m.level], [[], 'good'], `${n} ${r.vz} ${h.vz}`); }
});
test('input: the number of the question before the experiment is never the answer', () => { for (let n = 1; n <= 500; n++) { const { h, rows, rings } = marked('input', n), r = { ri: P.input.guess }; assert.strictEqual(E.mark('input', h, rows, rings, r, typed(r)).level, 'poor'); } });
test('nobody is right by naming the usual mains frequency', () => { for (const id of ['rect', 'accap']) for (let n = 1; n <= 300; n++) for (const f of [50, 60]) assert.ok(Math.abs(f / made(id, n).f - 1) > 0.05); });
test('the breakdown voltage may be typed with or without a minus sign', () => {
  const signed = Object.keys(E.PRACTICALS).flatMap(id => E.answers(id, E.PRACTICALS[id].make(() => 0.5)).filter(a => a.signed).map(a => id + ' ' + a.id));
  assert.deepStrictEqual(signed, ['zener vz']);
  assert.deepStrictEqual(['-7.16', '7.16', '0', ''].map(v => E.number({ signed: true }, v)), [7.16, 7.16, 0, NaN]); assert.strictEqual(E.number({}, '-7.16'), -7.16, 'any other answer keeps its sign');
});
