// A careful student must reach the marked value from what the lab shows, for any hidden values. Typical mistakes must not.
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js');
const P = E.PRACTICALS, IDS = Object.keys(P), GRAPHS = IDS.filter(id => P[id].rings);
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const made = (id, n) => P[id].make(seeded(n * 7919));
// Turns the voltage up in steps of 0.1 V until the current is gone, goes one step back and then up in steps of 0.01 V, as the hint says
function turn(s) { let n = 0; const at = v => { s.V = Number(v.toFixed(2)); return K.meter(s); }; while (at(n / 10) > 0) n++; n = Math.max(0, n * 10 - 10); while (at(n / 100) > 0) { assert.strictEqual(E.unready(s, true), 'toastStop'); n++; } }
// A reading at each value of the list. slip: what the student writes instead
function work(id, h, slip = r => r, list = P[id].list) {
  return list.map(x => { const s = P[id].setup(h); E.choose(id, s, x, h); if (id === 'leaf') assert.strictEqual(E.unready(s), 'toastRun'); E.finish(s); if (id === 'stop') turn(s); assert.strictEqual(E.unready(s, id === 'stop'), null); const see = id === 'stop' ? [s.V] : E.reads(s); return E.row(id, s, x, slip(see, x, h, s).map(v => Number(v.toFixed(2)))); });
}
// The student's own line: its rings up to 0.5% of the graph away from the best place. m: too steep by this factor
function ringsOf(id, rows, h, rnd, m = 1) {
  const L = E.best(id, rows, h), a = E.axes(id, rows, h), hand = () => (rnd() - 0.5) * 0.01 * (a.y - a.y0);
  if (P[id].rings === 1) { const x = Math.min(a.x, a.y / L.m) * 0.8; return [{ x, y: (L.m * x + hand()) * m }]; }
  const at = x => ({ x, y: L.c + L.m * x + hand() }), p = at(5), q = at(8.4); return [p, { x: q.x, y: p.y + (q.y - p.y) * m }];
}
const answer = (id, h, L) => Object.fromEntries(P[id].answers(h).map(a => [a.id, Number(a.from(L).toFixed(a.digits))]));
const marked = (id, n, slip, m, list) => { const h = made(id, n), rows = work(id, h, slip, list), rings = ringsOf(id, rows, h, seeded(n * 31 + 7), m), result = answer(id, h, E.drawn(id, rings)); return { h, rows, rings, result, m: E.mark(id, h, rows, rings, result) }; };
const CLEAN = m => [m.level, m.wrote, m.over, m.math, m.dark, m.wrong], GOOD = ['good', [], [], [], false, []];
// The student at the electroscope: takes lamps for each plate, strongest or weakest first, until one metal is left, and names that one
function detect(n, back) {
  const h = made('leaf', n), rows = [], result = {};
  for (const p of E.PLATES) for (const nm of back ? K.LAMPS.slice().reverse() : K.LAMPS) { const L = E.limits(rows, p); if (L.left.length === 1) break; const s = P.leaf.setup(h); E.choose('leaf', s, p + nm, h); E.finish(s); rows.push(E.row('leaf', s, p + nm)); }
  E.PLATES.forEach(p => { result[p] = E.limits(rows, p, 'r').left[0]; }); return { h, rows, result };
}

for (const id of GRAPHS) test(id + ': careful work is good', () => {
  for (let n = 1; n <= 500; n++) {
    const { h, rows, m } = marked(id, n), a = E.axes(id, rows, h);
    E.points(id, rows, h).forEach(q => assert.ok(q.x >= a.x0 && q.x <= a.x && q.y >= a.y0 && q.y <= a.y, `${id}: off the graph ${q.x}, ${q.y}`));
    assert.deepStrictEqual(CLEAN(m), GOOD, `${id} ${n} ${JSON.stringify(h)} ${m.errors}`);
  }
});
test('the fewest readings that the lab asks for are enough', () => { for (const id of GRAPHS) for (let n = 1; n <= 200; n++) { const { m } = marked(id, n, undefined, 1, P[id].list.slice(0, P[id].need)); assert.deepStrictEqual(CLEAN(m), GOOD, `${id} ${n} ${m.errors}`); } });
test('hidden values at both ends of their ranges work too', () => {
  for (const [id, key, ends] of [['stop', 'f0', [3.4, 4.7]], ['bright', 'D', [22, 58]]]) for (const v of ends) for (let n = 1; n <= 60; n++) { const h = { ...made(id, n), [key]: v }, rows = work(id, h), rings = ringsOf(id, rows, h, seeded(n)); assert.deepStrictEqual(CLEAN(E.mark(id, h, rows, rings, answer(id, h, E.drawn(id, rings)))), GOOD, `${id} ${v} ${n}`); }
});
test('leaf: three different metals, and tests that leave one metal for each plate name the right one', () => {
  const all = new Set(); for (let n = 1; n <= 300; n++) for (const back of [false, true]) {
    const { h, rows, result } = detect(n, back); assert.strictEqual(new Set(E.PLATES.map(p => h[p])).size, 3); E.PLATES.forEach(p => all.add(h[p]));
    assert.strictEqual(E.missing('leaf', rows), null); assert.ok(rows.length >= P.leaf.need || back, 'need'); assert.deepStrictEqual(CLEAN(E.mark('leaf', h, rows, null, result)), GOOD, JSON.stringify(h));
    const cut = rows.slice(0, -1); if (E.open(cut).length) assert.strictEqual(E.missing('leaf', cut), 'toastPlates');
  } assert.strictEqual(all.size, 4);
});
test('leaf: a wrong metal is named and never good, and so is a leaf that was noted wrongly', () => {
  for (let n = 1; n <= 200; n++) { const { h, rows, result } = detect(n), other = E.METALS.find(m => m !== h.Q);
    const a = E.mark('leaf', h, rows, null, { ...result, Q: other }); assert.deepStrictEqual([a.level, a.wrong], ['fair', ['Q']]); assert.strictEqual(E.mark('leaf', h, rows, null, { P: h.Q, Q: h.P, R: h.R }).level, 'poor');
    const slip = rows.map((o, i) => (i ? o : { ...o, r: [1 - o.r[0]] })), b = E.mark('leaf', h, slip, null, result); assert.deepStrictEqual([b.level, b.wrote], ['fair', [[0, 0]]]); }
});
test('rings that nobody has moved are never good or fair', () => { for (const id of GRAPHS) for (let n = 1; n <= 300; n++) { const h = made(id, n), rows = work(id, h), rings = E.start(id, E.axes(id, rows, h)), result = answer(id, h, E.drawn(id, rings)); assert.strictEqual(E.mark(id, h, rows, rings, result).level, 'poor', `${id} ${JSON.stringify(result)}`); } });
test('typical mistakes are never good, and the feedback names them', () => {
  for (let n = 1; n <= 200; n++) {
    let a = marked('stop', n, (r, x, h, s) => { if (x === 436) s.V = Number((s.V + 0.3).toFixed(2)); return [s.V]; }).m; assert.deepStrictEqual([a.over, a.wrote], [[2], []], 'turned too far'); assert.notStrictEqual(a.level, 'good');
    a = marked('stop', n, (r, x) => (x === 405 ? [r[0] + 0.1] : r)).m; assert.deepStrictEqual([a.over, a.wrote], [[], [[3, 0]]], 'read wrongly'); assert.notStrictEqual(a.level, 'good');
    a = marked('bright', n, (r, x) => (x === 30 ? [r[0] + 1] : r)).m; assert.deepStrictEqual(a.wrote, [[2, 0]]); assert.notStrictEqual(a.level, 'good');
    for (const id of GRAPHS) assert.notStrictEqual(marked(id, n, undefined, 1.15).m.level, 'good', id + ': a line that is too steep');
    const { h, rows, rings } = marked('bright', n), L = E.drawn('bright', rings), D = Number((100 / Math.sqrt(E.seen(h) / L.m)).toFixed(1)), b = E.mark('bright', h, rows, rings, { D }); if (Math.abs(D / h.D - 1) > 0.02) { assert.ok(b.dark, 'the dark current was left in'); assert.notStrictEqual(b.level, 'good'); }
  }
  const sums = { stop: [['h', (r, L) => L.m], ['h', (r, L) => 16.02 / L.m], ['f0', (r, L) => -L.c]], bright: [['D', (r, L) => r.D / 100], ['D', (r, L) => 1e4 / r.D], ['D', r => r.D * r.D / 100]] };
  for (const id of GRAPHS) for (const [key, wrong] of sums[id]) for (let n = 1; n <= 200; n++) { const { h, rows, rings, result } = marked(id, n), v = Number(wrong(result, E.drawn(id, rings)).toPrecision(3)); if (Math.abs(v / result[key] - 1) < 0.06) continue; const b = E.mark(id, h, rows, rings, { ...result, [key]: v }); assert.notStrictEqual(b.level, 'good', id); assert.ok(b.dark || b.math.includes(key), id + ' ' + key); }
});
test('an answer rounded to two digits stays good and is not called wrong arithmetic', () => { for (const id of GRAPHS) for (let n = 1; n <= 400; n++) { const { h, rows, rings, result } = marked(id, n); for (const key in result) { const m = E.mark(id, h, rows, rings, { ...result, [key]: Number(result[key].toPrecision(2)) }); assert.deepStrictEqual([m.level, m.math, m.dark], ['good', [], false], `${id} ${key} ${result[key]}`); } } });
test('stop: the slope gives h with 16.0 × k as the lab says, for every cathode', () => { for (let n = 1; n <= 200; n++) { const h = made('stop', n), L = E.best('stop', work('stop', h), h); assert.ok(Math.abs(16 * L.m / 6.63 - 1) < 0.02, String(16 * L.m)); assert.ok(Math.abs(-L.c / L.m / h.f0 - 1) < 0.02); } });
test('the set-up: the right value passes, also when it is rounded, and each typical mistake gets its own answer', () => {
  for (let n = 1; n <= 60; n++) {
    let h = made('leaf', n), v = 1240 / h.show; for (const d of [1, 2, 3]) assert.strictEqual(E.check('leaf', h, Number(v.toFixed(d))), null, String(v)); assert.strictEqual(E.check('leaf', h, h.show / 1240), 'chkUpside'); assert.strictEqual(E.check('leaf', h, v + 0.5), 'chkEnergy');
    h = made('stop', n); v = 3000 / h.show; assert.strictEqual(E.check('stop', h, v), null); assert.strictEqual(E.check('stop', h, h.show / 3000), 'chkUpside'); assert.strictEqual(E.check('stop', h, v * 10), 'chkTen'); assert.strictEqual(E.check('stop', h, v + 1), 'chkFreq');
    h = made('bright', n); assert.strictEqual(E.check('bright', h, h.dark), null); assert.strictEqual(E.check('bright', h, h.dark + 0.2), 'chkMeter'); assert.ok(h.dark < 2, 'on the scale');
  }
  for (const id of IDS) { const h = made(id, 1); assert.strictEqual(E.check(id, h, NaN), 'chkEmpty'); assert.strictEqual(E.check(id, h, E.setupValue(id, h)), null); }
});
test('the bench starts with the first value of the list, so that a student who does not press it reads the right thing', () => { for (const id of IDS) { const h = made(id, 3), s = P[id].setup(h), q = P[id].setup(h); E.choose(id, q, P[id].list[0], h); assert.deepStrictEqual(s, q, id); } });
test('the lamp behind the screen gives a current that the meter shows well above the dark current', () => { for (let n = 1; n <= 300; n++) { const h = made('bright', n); assert.ok(E.seen(h) - h.dark > 2); } });
test('the predictions with a number are worked out right', () => { assert.strictEqual(P.leaf.guess(), 3.1); assert.ok(Math.abs(P.stop.guess() - 1.2) < 1e-9); assert.strictEqual(P.bright.guess(), 12 / 4); });
test('the electroscope: a leaf that falls is watched to the end, one that stays for five seconds, and a new choice charges it again', () => {
  const run = lamp => { const s = E.bench({ kind: 'leaf', lamp }); E.begin(s); assert.strictEqual(E.unready(s), 'toastWait'); let n = 0; while (s.phase === 'go') { E.step(s, 1 / 60); n++; } return [Math.round(n / 60), s.q, s]; };
  assert.deepStrictEqual(run(365).slice(0, 2), [E.WATCH, 1]); const [t, q, s] = run(254); assert.ok(t >= 3 && t <= 8); assert.strictEqual(q, 0); E.reset(s); assert.deepStrictEqual([s.phase, s.q, s.t], ['rest', 1, 0]);
});
test('stop: the voltage that the feedback names is the first one at which the meter shows zero', () => {
  for (let n = 68; n <= 94; n++) for (const x of K.LINES) { const s = E.bench({ kind: 'cell', phi: 0.05 * n * K.HE, lam: x, full: 30 }), v = E.reads(s)[0]; s.V = v; assert.strictEqual(K.meter(s), 0, `${n} ${x}`); s.V = Number((v - 0.01).toFixed(2)); assert.ok(v === 0 || K.meter(s) > 0, `${n} ${x}: zero before ${v}`); }
});
test('bright: work with a forgotten dark current is not good', () => {
  for (const digits of [1, 0]) { let good = 0; for (let n = 1; n <= 500; n++) { const { h, rows, rings } = marked('bright', n), L = E.drawn('bright', rings), D = Number((100 / Math.sqrt(E.seen(h) / L.m)).toFixed(digits)); if (E.mark('bright', h, rows, rings, { D }).level === 'good') good++; } assert.ok(good <= (digits ? 0 : 10), `${digits} digits: ${good} of 500 are good`); }
});
test('bright: a dark current that was forgotten on both sides is named when it shifts the answer by more than 1.5%', () => {
  let seen = 0; for (let n = 1; n <= 300; n++) { const { h, rows, rings, result } = marked('bright', n); for (const o of rows) {
    const D = Number((o.x * Math.sqrt(o.r[0] / E.seen(h))).toFixed(1)), m = E.mark('bright', h, rows, rings, { D }); if (Math.abs(D / result.D - 1) < 0.02) continue; seen++; assert.ok(m.dark && m.level !== 'good', `${JSON.stringify(h)}: ${D} from the row at ${o.x} cm`);
  } } assert.ok(seen > 500, String(seen));
});
test('bright: a forgotten dark current is named also when the distance is rounded to a whole cm', () => {
  for (let n = 1; n <= 500; n++) { const { h, rows, rings, result } = marked('bright', n), L = E.drawn('bright', rings), D = Math.round(100 / Math.sqrt(E.seen(h) / L.m)), m = E.mark('bright', h, rows, rings, { D }); assert.deepStrictEqual(m.math, [], `${n} ${D}`); if (result.D - D > 0.6) { assert.ok(m.dark, `${n} ${D} ${result.D}`); assert.notStrictEqual(m.level, 'good'); }
    const right = E.mark('bright', h, rows, rings, { D: Math.round(result.D) }); assert.deepStrictEqual([right.level, right.dark], ['good', false], String(n)); }
});
test('stop: a hand that is about 1% of the paper beside the best line is mostly good', () => {
  const rnd = seeded(4711), bell = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd()); let good = 0;
  for (let n = 1; n <= 1000; n++) { const h = made('stop', n), rows = work('stop', h), L = E.best('stop', rows, h), rings = [5, 8.4].map(x => ({ x, y: L.c + L.m * x + 0.01 * 2.5 * bell() })); good += E.mark('stop', h, rows, rings, answer('stop', h, E.drawn('stop', rings))).level === 'good'; } assert.ok(good > 880, String(good));
});
test('rings that nobody has moved are seen and never good, also when the answer is worked out from the readings', () => {
  for (const id of GRAPHS) for (let n = 1; n <= 300; n++) {
    const { h, rows, rings } = marked(id, n), right = part => answer(id, h, E.best(id, part, h));
    // also with fewer readings: any that follow each other and are enough for the graph
    for (let from = 0; from < rows.length; from++) for (let to = from + 3; to <= rows.length; to++) { const part = rows.slice(from, to), m = E.mark(id, h, part, E.start(id, E.axes(id, part, h)), right(part)); assert.ok(m.off, `${id} ${n} ${from} ${to}`); assert.notStrictEqual(m.level, 'good', `${id} ${n}`); }
    // a line that was laid well is not blamed, also 2 pixels off on a small phone
    const a = E.axes(id, rows, h); for (const d of [0, 2, -2]) assert.strictEqual(E.mark(id, h, rows, rings.map((q, i) => (i === rings.length - 1 ? { x: q.x, y: q.y + d * (a.y - a.y0) / 230 } : q)), right(rows)).off, false, `${id} ${n} ${d}`);
  }
});
test('one misread value: a line that rightly passes it by is not blamed, and the value is named', () => {
  for (const id of GRAPHS) for (let n = 1; n <= 100; n++) for (let bad = 0; bad < 5; bad++) for (const f of [0.6, 1.5]) {
    const h = made(id, n), five = P[id].list.slice(0, 5), clean = work(id, h, undefined, five), rows = clean.map(o => ({ ...o, r: o.r.slice() })), y = rows[bad].r.length - 1; if (rows[bad].truth[y] < 0.3) continue; rows[bad].r[y] = Number((rows[bad].r[y] * f).toFixed(2));
    const rings = ringsOf(id, clean, h, () => 0.5), m = E.mark(id, h, rows, rings, answer(id, h, E.drawn(id, rings))); assert.deepStrictEqual([m.off, m.level, m.wrote.length], [false, 'fair', 1], `${id} ${n} ${bad} ${f}`);
  }
});
test('a line near every point, but tilted so far that its answer is not even fair, is seen; one within 2% of the graph is not blamed', () => {
  let seen = 0; for (const id of GRAPHS) for (let n = 1; n <= 200; n++) for (const d of [0.07, -0.07, 0.019, -0.019]) {
    const { h, rows } = marked(id, n), a = E.axes(id, rows, h), b = E.best(id, rows, h), xs = E.points(id, rows, h).map(q => q.x), x = Math.min(...xs), w = Math.max(...xs), up = d * (a.y - a.y0), one = P[id].rings === 1;
    const L = one ? { m: b.m + up / w, c: 0 } : { m: b.m + 2 * up / (w - x), c: b.c - up * (w + x) / (w - x) }, rings = (one ? [w] : [x, w]).map(v => ({ x: v, y: L.c + L.m * v })), m = E.mark(id, h, rows, rings, answer(id, h, b));
    if (Math.abs(d) < 0.02) assert.strictEqual(m.off, false, `${id} ${n} ${d}`); else if (P[id].answers(h).some((q, i) => [q.value, q.from(b)].every(v => !(Math.abs(q.from(L) / v - 1) <= P[id].tol[i][1] / 100)))) { seen++; assert.ok(m.off && m.level !== 'good', `${id} ${n} ${d}`); }
  }
  assert.ok(seen > 100, String(seen));
});
