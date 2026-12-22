// A careful child must be able to finish every investigation, for any hidden values, and an unfair test must not count.
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js');
const A = E.ACTIVITIES;
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const each = (id, f) => { for (let n = 1; n <= 60; n++) f(A[id].make(seeded(n * 7919)), n); };

// Uses the bench as a careful child would, so that there is something to read
const USE = { angle: b => { b.arm = Math.round(E.corner(b)); }, mix: b => { b.poured = true; }, tile: b => { b.laid = K.tiles(b); }, chance: (b, n) => { b.seed = n * 101 + b.throws; } };
function finish(id, h, n = 1, only = () => true) {
  const p = A[id], b = E.BENCH[id](h), rows = [];
  p.choices[p.change].filter(only).forEach(v => {
    b[p.change] = v; if (USE[id]) USE[id](b, n); assert.strictEqual(p.wait(b), null, id + ' ' + v);
    const o = E.row(id, b, E.shows(id, b)); assert.ok(!E.misread(id, b, o.value), `${id}: ${p.read(b)} read as ${o.value}`);
    assert.deepStrictEqual(E.unfair(id, o, h), []); rows.push(o);
  });
  assert.strictEqual(E.missing(id, rows), null, id);
  rows.forEach(o => assert.ok(o.value >= 0 && o.value <= p.top, `${id}: ${o.value} is off the graph`));
  const drawn = E.drawnRight(id, rows);
  assert.deepStrictEqual(E.wrong(id, rows, drawn), [], id + ' graph');
  assert.ok(E.wrong(id, rows, E.drawnStart(id, rows)).length, id + ' starts unsolved');
  if (p.line) { drawn.line = E.bestLine(rows); assert.strictEqual(E.wrongLine(id, rows, drawn.line), null); assert.ok(drawn.line.every(y => y > 0 && y <= p.top), 'the line fits on the graph: ' + drawn.line); }
  const asks = E.asks(id, rows, drawn);
  asks.forEach(q => { assert.ok(E.right(q, q.of ? q.right : String(E.round(q.right, q.step || 1))), id + ' ' + q.id); if (q.of) assert.ok(q.of.includes(q.right)); });
  return { rows, asks };
}
test('every investigation can be finished with everything right', () => E.ORDER.forEach(id => each(id, (h, n) => finish(id, h, n))));
test('the spring also works with any five readings', () => each('spring', (h, n) => { for (let skip = 0; skip < 5; skip++) finish('spring', h, n, v => v >= skip && v < skip + 5); }));
test('the readings show what the feedback explains', () => {
  each('ruler', h => assert.strictEqual(new Set(finish('ruler', h).rows.map(o => o.value)).size, 1, 'the same length everywhere'));
  assert.deepStrictEqual(finish('angle', {}).rows.map(o => o.value), [60, 90, 108, 120, 135]);
  const m = finish('mix', {}).rows.map(o => o.value); assert.deepStrictEqual(m, [33, 40, 44, 47]);
  const s = finish('tile', {}); assert.deepStrictEqual(s.rows.map(o => o.value), [9, 16, 21, 24, 25]); assert.strictEqual(s.asks[0].right, 5);
  let falls = 0, last = 0; each('chance', (h, n) => { const { rows, asks } = finish('chance', h, n); assert.ok(rows[0].value > rows[3].value); if (asks[0].right === 1000) last++; if (rows.every((o, i) => !i || o.value < rows[i - 1].value)) falls++; });
  assert.ok(falls >= 54, 'the gap falls at every step in ' + falls + ' of 60'); assert.ok(last >= 59);
});
test('typical wrong readings get their own hint', () => {
  const r = Object.assign(E.BENCH.ruler({ long: 7.4 }), { start: 3 }); assert.ok(E.misread('ruler', r, 10.4)); assert.strictEqual(E.hint('ruler', r, 10.4), 'hint.end'); assert.strictEqual(E.hint('ruler', r, 5), 'readAgain.ruler');
  const a = Object.assign(E.BENCH.angle(), { arm: 60 }); assert.ok(E.misread('angle', a, 120)); assert.strictEqual(E.hint('angle', a, 120), 'hint.row'); assert.strictEqual(E.hint('angle', a, 66), 'readAgain.angle');
  const c = Object.assign(E.BENCH.chance(), { seed: 5 }), s = E.spread(c); assert.strictEqual(E.hint('chance', c, s.high), 'hint.gap');
});
test('a line that is not good is told apart: too high, too low, too steep, too flat', () => {
  const rows = [0, 2, 4, 6, 8].map(marbles => ({ marbles, value: 8 + 1.2 * marbles })), say = l => E.wrongLine('spring', rows, l);
  assert.deepStrictEqual([say([8, 20]), say([10, 22]), say([6, 18]), say([6, 23]), say([11, 16])], [null, 'high', 'low', 'steep', 'flat']);
});
test('changing a second thing makes the test unfair, and the result does not count', () => E.ORDER.forEach(id => {
  const h = A[id].make(seeded(5)), b = E.BENCH[id](h);
  E.keep(A[id]).forEach(v => {
    const now = Object.assign({}, b, { [v]: A[id].choices[v].find(x => x !== b[v]) }), o = E.row(id, now, 1);
    o.slips = E.unfair(id, o, h); assert.deepStrictEqual(o.slips, [v], id); assert.strictEqual(E.counted([E.row(id, b, 1), o]).length, 1);
  });
}));
test('the plan must change the one thing that the question asks about', () => E.ORDER.forEach(id => {
  const p = A[id], fair = E.plan(p); assert.strictEqual(E.check(p, fair), null); assert.strictEqual(E.check(p, {}), 'fairEmpty');
  assert.strictEqual(E.check(p, Object.assign({}, fair, { [p.things[1]]: 'change' })), 'fairMany');
  assert.strictEqual(E.check(p, Object.assign({}, fair, { [p.change]: 'same', [p.things[1]]: 'change' })), 'fairWrong');
}));
test('the bench tells a child what is still to be done', () => {
  const b = id => E.BENCH[id]({}); assert.deepStrictEqual(['angle', 'mix', 'tile', 'chance'].map(id => A[id].wait(b(id))), ['waitArm', 'waitPour', 'waitFill', 'waitThrow']);
});
test('saved work is plain data', () => E.ORDER.forEach(id => { const b = E.BENCH[id](A[id].make(seeded(3))); assert.deepStrictEqual(JSON.parse(JSON.stringify(b)), b); }));
test('when two rows share the smallest gap, either answer is right', () => {
  const q = E.asks('chance', [[10, 40], [50, 12], [200, 5], [1000, 5]].map(([throws, value]) => ({ throws, value })))[0];
  assert.deepStrictEqual([10, 50, 200, 1000].map(n => E.right(q, String(n))), [false, false, true, true]); assert.strictEqual(q.right, 1000);
});
