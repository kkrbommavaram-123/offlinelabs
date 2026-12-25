// A careful student must reach the marked value from what the lab shows, for any hidden values. Typical mistakes must not.
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js');
const P = E.PRACTICALS, IDS = Object.keys(P);
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const made = (id, n) => P[id].make(seeded(n * 7919));
// A reading at each value of the list, up to half a small line off, and rounded to 0.1 cm or 5 mL. slip: what the student writes instead
function work(id, h, rnd, slip = r => r) {
  return P[id].list.map(x => {
    const s = P[id].setup(h); assert.strictEqual(E.unready(s), 'toastRun'); E.choose(id, s, x, h); E.finish(s); assert.strictEqual(E.unready(s), null);
    const o = E.row(id, s, x), see = o.truth.map((v, i) => { const line = P[id].unit[i] === 'mL' ? 5 : 0.1; return Number((Math.round((v + (rnd() - 0.5) * line) / line) * line).toFixed(1)); }); o.r = slip(see, x, h).map(v => Number(v.toFixed(1))); return o;
  });
}
// The student's own line: up to 0.5% of the graph away from the best one, and steeper by the factor m
function lineOf(id, rows, h, rnd, m = 1) { const L = E.best(id, rows, h), a = E.axes(id, rows, h), x = Math.min(a.x, a.y / L.m) * 0.8; return [{ x, y: L.m * m * x + (rnd() - 0.5) * 0.01 * a.y }]; }
const answer = (id, h, rings) => Object.fromEntries(P[id].answers(h).map(a => [a.id, Number(a.from(E.drawn(id, rings), h).toFixed(a.digits))]));
const marked = (id, n, slip, m) => { const h = made(id, n), rnd = seeded(n * 31 + 7), rows = work(id, h, rnd, slip), rings = lineOf(id, rows, h, rnd, m); return { h, rows, rings, m: E.mark(id, h, rows, rings, answer(id, h, rings)) }; };

for (const id of IDS) test(id + ': careful work is good', () => {
  for (let n = 1; n <= 500; n++) {
    const { h, rows, m } = marked(id, n), a = E.axes(id, rows, h); assert.ok(rows.length >= P[id].need);
    E.points(id, rows, h).forEach(q => assert.ok(q.x >= 0 && q.x <= a.x && q.y >= 0 && q.y <= a.y, `${id}: off the graph ${q.x}, ${q.y}`));
    assert.deepStrictEqual([m.level, m.swap, m.wrote, m.math], ['good', [], [], []], `${id} ${JSON.stringify(h)} ${m.errors}`); assert.strictEqual(E.check(id, h, E.setupValue(id, h)), null);
  }
});
test('every level fits on its scale, and the water in the cylinder too', () => {
  const TOP = { depth: [50, 50], utube: [40, 40, 40], hare: [80, 80], pipe: [1000, 45, 45] };
  for (const id of IDS) for (let n = 1; n <= 300; n++) work(id, made(id, n), () => 0.5).forEach(o => o.truth.forEach((v, i) => assert.ok(v > 1 && v < TOP[id][i], `${id}: ${v}`)));
});
test('a ring that nobody has moved is never good or fair', () => { for (const id of IDS) for (let n = 1; n <= 300; n++) { const h = made(id, n), rows = work(id, h, seeded(n + 5)), rings = E.start(id, E.axes(id, rows, h)); assert.strictEqual(E.mark(id, h, rows, rings, answer(id, h, rings)).level, 'poor', id); } });
test('a right answer from the readings is only fair while the ring is not moved, also with few readings', () => {
  for (const id of IDS) for (let n = 1; n <= 100; n++) {
    const h = made(id, n), all = work(id, h, seeded(n + 5));
    for (let i = 0; i < all.length; i++) for (let j = i + E.LEAST; j <= all.length; j++) {
      const rows = all.slice(i, j), rings = E.start(id, E.axes(id, rows, h)), m = E.mark(id, h, rows, rings, Object.fromEntries(P[id].answers(h).map(a => [a.id, a.value])));
      assert.ok(m.off, `${id} ${n}: readings ${i + 1} to ${j}`); assert.strictEqual(m.level, 'fair', id);
    }
  }
});
test('a line near every point is still refused when its own answer is not even fair, and a line 2% off never is', () => {
  let seen = 0;
  for (const id of IDS) for (let n = 1; n <= 100; n++) {
    const h = made(id, n), rows = work(id, h, () => 0.5), L = E.best(id, rows, h), top = E.axes(id, rows, h).y, far = Math.max(...E.points(id, rows, h).map(q => q.x)), right = answer(id, h, [{ x: 1, y: L.m }]), at = d => E.mark(id, h, rows, [{ x: far, y: L.m * far + d * top }], right);
    for (const d of [0.019, -0.019]) assert.deepStrictEqual([at(d).off, at(d).level], [false, 'good'], id);
    for (const d of [0.09, -0.09]) assert.ok(at(d).off, id);
    for (const d of [0.07, -0.07]) if (P[id].answers(h).some(a => Math.abs(a.from({ m: L.m + d * top / far, c: 0 }, h) / a.value - 1) > 1.4 * P[id].tol[1] / 100)) { seen++; assert.ok(at(d).off, id); assert.strictEqual(at(d).level, 'fair', id); }
  }
  assert.ok(seen > 100, String(seen));
});
test('one misread value: a line that rightly passes it by is not blamed, and the reading is named', () => {
  for (const id of IDS) for (let n = 1; n <= 100; n++) {
    const h = made(id, n), all = work(id, h, () => 0.5), rings = lineOf(id, all, h, () => 0.5);
    all.forEach((o, k) => o.r.forEach((_, i) => {
      const rows = all.map(q => ({ ...q, r: q.r.slice() })); rows[k].r[i] += P[id].unit[i] === 'mL' ? 100 : 5;
      const m = E.mark(id, h, rows, rings, answer(id, h, rings)); assert.ok(!m.off, `${id} ${n}: reading ${k + 1}, place ${i}`); assert.ok(m.wrote.length + m.swap.length > 0, id); assert.notStrictEqual(m.level, 'good', id);
    }));
  }
});
test('a line whose answer is far from the true one and from that of all the readings is refused, also when it is near the others with one left out', () => {
  let seen = 0;
  for (const id of IDS) for (let n = 1; n <= 100; n++) {
    const h = made(id, n), rows = work(id, h, () => 0.5), k = n % rows.length; rows[k].r[P[id].unit.length - 1] += n % 2 ? 4 : -4;   // one misread value
    const top = E.axes(id, rows, h).y, far = Math.max(...E.points(id, rows, h).map(q => q.x)), whole = E.best(id, rows, h), a = P[id].answers(h)[0], fair = P[id].tol[1] / 100;
    for (const o of rows) { const b = E.best(id, rows.filter(q => q !== o), h); for (const d of [1, -1]) {   // 7.5% off the best line through the others
      const L = { m: b.m + d * 0.075 * top / far, c: 0 }, got = a.from(L, h); if ([a.value, a.from(whole, h)].every(v => Math.abs(got / v - 1) > fair)) { seen++; assert.ok(E.away(id, rows, h, [{ x: far, y: L.m * far }]), id); }
    } }
  }
  assert.ok(seen > 100, String(seen));
});
test('two readings in each other’s place are named as such', () => {
  for (const [id, i, j] of [['depth', 0, 1], ['utube', 1, 2], ['utube', 0, 1], ['hare', 0, 1], ['pipe', 1, 2]]) for (let n = 1; n <= 100; n++) {
    let k = 0; const { m } = marked(id, n, r => { if (k++ !== 4) return r; const q = r.slice(); [q[i], q[j]] = [q[j], q[i]]; return q; }); assert.deepStrictEqual([m.swap, m.wrote], [[[4, i, j]], []], id); assert.notStrictEqual(m.level, 'good', id);
  }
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
test('typical mistakes are never good, and the feedback names them', () => {
  const slips = {   // what is written down instead of the right reading, and the places that are then wrong
    depth: [(r) => [r[0], r[1] - r[0]], [1]], utube: [(r, x, h) => [r[0], r[1] - h.z, r[2]], [1]], hare: [(r, x, h) => r.map(v => v - h.z), [0, 1]], pipe: [r => [r[0] / 5, r[1], r[2]], [0]]
  }, sums = { depth: ['rho', v => v * 9.8], utube: ['rd', v => 1 / v], hare: ['rd', v => 1 / v], pipe: ['v', v => v * v] };   // the arithmetic, with the right line
  for (const id of IDS) for (let n = 1; n <= 100; n++) {
    const a = marked(id, n, slips[id][0]), at = i => a.m.wrote.filter(w => w[1] === i).length; assert.notStrictEqual(a.m.level, 'good', id); slips[id][1].forEach(i => assert.strictEqual(at(i), a.rows.length, `${id}: place ${i}`)); assert.strictEqual(a.m.wrote.length, a.rows.length * slips[id][1].length, id);
    const { h, rows, rings } = marked(id, n), right = answer(id, h, rings), [key, wrong] = sums[id], b = E.mark(id, h, rows, rings, { [key]: Number(wrong(right[key]).toFixed(4)) }); if (Math.abs(wrong(right[key]) / right[key] - 1) < 0.1) continue; assert.notStrictEqual(b.level, 'good', id); assert.deepStrictEqual(b.math, [key], id);
    assert.notStrictEqual(marked(id, n, undefined, 1.25).m.level, 'good', id + ': a line that is much too steep');
  }
});
test('the set-up: the scale must be read to one small line', () => { for (const id of IDS) for (let n = 1; n <= 50; n++) { const h = made(id, n), v = E.setupValue(id, h); assert.strictEqual(E.check(id, h, Number((v + 0.1).toFixed(3))), null, id); assert.strictEqual(E.check(id, h, v + 0.25), 'chkScale', id); assert.strictEqual(E.check(id, h, NaN), 'chkEmpty', id); } });
test('the bench starts with the first value of the list, so that a student who does not press it reads the right thing', () => { for (const id of IDS) { const h = made(id, 3), s = P[id].setup(h), q = P[id].setup(h); E.choose(id, q, P[id].list[0], h); assert.deepStrictEqual(s, q, id); } });
test('the predictions with a number are worked out right', () => { assert.strictEqual(K.push(1000, 200), P.depth.guess()); assert.strictEqual(16 / 20, P.utube.guess()); assert.strictEqual(30 / 25, P.hare.guess()); assert.strictEqual(0.5 * 4, P.pipe.guess()); });
test('a bench that moves ends at the value that was chosen, in one step or in many', () => {
  for (const kind of E.KINDS) { const a = E.finish(E.bench({ kind })), b = E.bench({ kind }); E.begin(b); for (let i = 0; i < 500 && b.phase === 'go'; i++) E.step(b, 1 / 60); assert.strictEqual(b.phase, 'done', kind); const f = E.FIELD[kind]; assert.strictEqual(a[f], b[f], kind); assert.strictEqual(b[f], b.to, kind); if (kind === 'pipe') { assert.ok(Math.abs(a.got - b.got) < 1e-9 && Math.abs(a.got - 5 * a.Q) < 1e-9); } }
});
test('Hare’s apparatus: heights with the level in the beakers left in are hardly ever good, and the lab says what is missing', () => {
  let good = 0, named = 0, all = 0; for (let n = 1; n <= 300; n++) {
    const { h, rows, rings } = marked('hare', n), p = P.hare, right = p.ways(rows, h, E.setupValue('hare', h));
    for (const v of p.ways(rows, h, 0)) { const m = E.mark('hare', h, rows, rings, { rd: Number(v.toFixed(2)) }); all++; good += m.level === 'good'; named += m.raw; }
    for (const v of right.concat(E.best('hare', rows, h).m)) for (const d of [2, 3]) assert.strictEqual(E.mark('hare', h, rows, rings, { rd: Number(v.toFixed(d)) }).raw, false, `${n} ${v}`);
    for (const v of right) assert.strictEqual(E.mark('hare', h, rows, rings, { rd: Number(v.toPrecision(2)) }).raw, false, `${n} ${v} to two figures`);
  }
  assert.ok(good < 0.06 * all, `${good} of ${all} good`); assert.ok(named > 0.8 * all, `${named} of ${all} named`);
});
test('hidden values: water is never the liquid, and the speed of no row is the answer', () => { for (let n = 1; n <= 500; n++) {
  assert.ok(Math.abs(made('depth', n).rho / 1000 - 1) > 0.03); const h = P.pipe.settle(made('pipe', n)); assert.deepStrictEqual(P.pipe.settle(h), h, 'settled once and for all');
  const v = P.pipe.answers(h)[0].value; for (const o of work('pipe', h, () => 0.5)) assert.ok(Math.abs(K.speed(o.r[0] / 5, h.thin) / v - 1) > P.pipe.tol[0] / 100, `${n}: ${v}`);
} });
test('Hare’s apparatus: an answer read up to 1% beside the own line is not blamed on the level in the beakers', () => { for (let n = 1; n <= 300; n++) { const { h, rows, rings } = marked('hare', n), v = E.drawn('hare', rings).m; for (const k of [0.99, 0.995, 1.005, 1.01]) { const m = E.mark('hare', h, rows, rings, { rd: Number((k * v).toFixed(3)) }); assert.deepStrictEqual([m.raw, m.level], [false, 'good'], `${n} ${k}`); } } });
