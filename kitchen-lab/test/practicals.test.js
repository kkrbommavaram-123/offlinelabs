// A careful child must be able to finish every investigation, for any hidden values, and an unfair test must not count.
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js');
const F = require('../../shared/fair.js');
const A = E.ACTIVITIES;
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const each = (id, f) => { for (let n = 1; n <= 20; n++) f(A[id].make(seeded(n * 7919))); };

// Takes the readings as a careful child would
function rowsOf(id, h) {
  const b = E.BENCH[id](h), rows = [];
  const add = () => { assert.strictEqual(A[id].wait(b), null, id); const v = A[id].read(b), o = E.row(id, b, id === 'colour' ? v : Math.round(v)); assert.ok(!E.misread(id, b, o.value)); assert.deepStrictEqual(E.slips(id, rows, o), []); rows.push(o); };
  if (id === 'filter') A.filter.choices.filter.forEach(q => { b.filter = q; b.ran = true; b.level = Math.min(60, Math.round(K.seeDepth(E.ntu(b)))); add(); });
  if (id === 'wire') A.wire.choices.thing.forEach(q => { b.thing = q; add(); });
  if (id === 'colour') [...A.colour.choices.liquid, 'mystery'].forEach(q => { b.liquid = q; b.used = null; b.dipped = true; add(); });
  if (id === 'sort') { 'magnet magnet magnet magnet water stir stir stir stir filter water heat heat heat'.split(' ').forEach(q => { b.s = K.act(b.s, q)[0]; }); E.PARTS.forEach(q => { b.pan = q; add(); }); }
  if (id === 'heat') for (let m = 0; m <= 24; m += 2) { add(); b.pot = K.warm(b.pot, K.FLAMES[b.flame], 120, E.boils(b)); }
  return rows;
}
test('every investigation can be finished with everything right', () => E.ORDER.forEach(id => each(id, h => {
  const rows = rowsOf(id, h);
  assert.strictEqual(E.missing(id, rows), null, id);
  if (A[id].graph === 'bars') rows.forEach(o => assert.ok(o.value >= 0 && o.value <= A[id].top, `${id}: ${o.value} is off the graph`));
  assert.deepStrictEqual(E.wrong(id, rows, E.drawnRight(id, rows)), [], id + ' graph');
  assert.ok(E.wrong(id, rows, E.drawnStart(id, rows)).length, id + ' starts unsolved');
  E.asks(id, rows, h).forEach(q => { assert.ok(E.right(q, q.of ? q.right : String(Math.round(q.right))), id + ' ' + q.id); if (q.of) assert.ok(q.of.includes(q.right)); });
})));
test('the answers are the ones the feedback explains', () => {
  each('filter', h => assert.strictEqual(E.asks('filter', rowsOf('filter', h), h)[0].right, 'paper'));
  each('sort', h => { const q = E.asks('sort', rowsOf('sort', h), h); assert.strictEqual(q[1].right, 'sand'); assert.ok(Math.abs(q[0].right - h.mix.iron - h.mix.sand - h.mix.salt) <= 2); });
  each('heat', h => { const rows = rowsOf('heat', h), [melt, boil] = E.levels(rows); assert.ok(Math.abs(melt) < 1 && Math.abs(boil - K.boilsAt(h.place)) < 1); assert.ok(rows.filter(o => o.stage === 'melting').length >= 2 && rows.length >= 8); });
  assert.strictEqual(E.asks('wire', rowsOf('wire', {}), {})[0].right, 5);
});
test('changing a second thing makes the test unfair, and the result does not count', () => {
  const b = E.BENCH.filter({ soil: 1 }); b.ran = true; b.level = 5;
  const first = E.row('filter', b, 5); b.filter = 'cloth'; b.mud = 3;
  const o = E.row('filter', b, 7); o.slips = E.slips('filter', [first], o);
  assert.deepStrictEqual(o.slips, ['mud']); assert.strictEqual(E.counted([first, o]).length, 1);
  assert.deepStrictEqual(E.slips('sort', [{ part: 'iron' }], { part: 'sand' }), []);
});
test('the plan must change the one thing that the question asks about', () => {
  const all = ['a', 'b', 'c'], marks = (a, b, c) => ({ a, b, c });
  assert.strictEqual(F.plan(all, 'a', marks('change', 'same', 'same')), null);
  assert.strictEqual(F.plan(all, 'a', marks('change', 'same')), 'fairEmpty'); assert.strictEqual(F.plan(all, 'a', marks('same', 'same', 'same')), 'fairNone');
  assert.strictEqual(F.plan(all, 'a', marks('change', 'change', 'same')), 'fairMany'); assert.strictEqual(F.plan(all, 'a', marks('same', 'change', 'same')), 'fairWrong');
  E.ORDER.forEach(id => { assert.strictEqual(E.check(A[id], E.plan(A[id])), null, id); assert.ok(E.check(A[id], {})); });
  assert.strictEqual(E.check(A.sort, { iron: 'filter', sand: 'filter', salt: 'heat' }), 'tool.iron');
});
test('the cross tells a child who stops too early or too late', () => {
  const b = Object.assign(E.BENCH.filter({ soil: 1 }), { filter: 'sand', ran: true }), d = K.seeDepth(E.ntu(b));
  assert.deepStrictEqual([5, d, 60].map(level => A.filter.wait(Object.assign({}, b, { level }))), ['waitSee', null, 'waitGone']);
  const clear = Object.assign({}, b, { filter: 'paper', mud: 1, level: 60 }); assert.strictEqual(A.filter.wait(clear), null, 'a full tube is enough');
});
test('saved work is plain data', () => { for (const id in A) { const b = E.BENCH[id](A[id].make(seeded(3))); assert.deepStrictEqual(JSON.parse(JSON.stringify(b)), b); } });
test('two waters that both fill the tube: the clearer one is right, and the other is not an answer', () => {
  const rows = A.filter.choices.filter.map(filter => { const b = Object.assign(E.BENCH.filter({}), { filter, mud: 1, cups: 2 }); return E.row('filter', b, Math.min(60, Math.round(K.seeDepth(E.ntu(b))))); });
  assert.deepStrictEqual(rows.slice(3).map(o => o.value), [60, 60]);
  const q = E.asks('filter', rows, {})[0]; assert.strictEqual(q.right, 'paper'); assert.ok(!q.of.includes('sand')); assert.strictEqual(q.of.length, 4);
});
test('water is never called an insulator', () => {
  for (const thing of A.wire.choices.thing.concat(A.wire.extra)) for (const cells of [1, 2, 3]) for (const lamps of [1, 2]) {
    const says = E.passes({ thing, cells, lamps });
    if (K.THINGS[thing].need) assert.ok(['wire.wet', 'wire.little'].includes(says), thing + ' ' + says);
    else assert.strictEqual(says, K.THINGS[thing].ohm < 100 ? 'wire.yes' : 'wire.no', thing);
  }
});
