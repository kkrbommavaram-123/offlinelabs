// A careful child must be able to finish every investigation, for any hidden values, and an unfair test must not count.
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js');
const A = E.ACTIVITIES;
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const each = (id, f) => { for (let n = 1; n <= 20; n++) f(A[id].make(seeded(n * 7919))); };

// Uses the bench as a careful child would, so that there is something to read
function rowsOf(id, h, other = {}) {
  const b = Object.assign(E.BENCH[id](h), other), rows = [], p = A[id];
  p.choices[p.change].forEach(v => {
    b[p.change] = v; if (id !== 'mirrors') { b.on = false; assert.ok(p.wait(b), id + ' has to be started first'); b.on = true; } assert.strictEqual(p.wait(b), null, id + ' ' + v);
    const o = E.row(id, b, E.rounded(id, p.read(b))); assert.ok(!E.misread(id, b, o.value), `${id}: ${p.read(b)} read as ${o.value}`);
    assert.deepStrictEqual(E.unfair(id, rows, o), []); rows.push(o);
  });
  return rows;
}
function finish(id, h, other) {
  const rows = rowsOf(id, h, other);
  assert.strictEqual(E.missing(id, rows), null, id);
  rows.forEach(o => assert.ok(o.value >= 0 && o.value <= A[id].top, `${id}: ${o.value} is off the graph`));
  assert.deepStrictEqual(E.wrong(id, rows, E.drawnRight(id, rows)), [], id + ' graph');
  assert.ok(E.wrong(id, rows, E.drawnStart(id, rows)).length, id + ' starts unsolved');
  E.asks(id, rows, h).forEach(q => { assert.ok(E.right(q, q.of ? q.right : String(Math.round(q.right))), id + ' ' + q.id); if (q.of) assert.ok(q.of.includes(q.right)); });
  return rows;
}
test('every investigation can be finished with everything right', () => E.ORDER.forEach(id => each(id, h => finish(id, h))));
test('and also with any other fair set-up that a child may keep', () => E.ORDER.forEach(id => {
  const [a, b] = E.keep(A[id]);
  for (const x of A[id].choices[a]) for (const y of A[id].choices[b]) each(id, h => finish(id, h, { [a]: x, [b]: y }));
}));
test('the readings give the answers that the feedback explains', () => {
  const by = (id, h, other) => { const rows = finish(id, h, other); return [rows, Object.fromEntries(E.asks(id, rows, h).map(q => [q.id, q]))]; };
  let [rows, q] = by('cast', {}); assert.deepStrictEqual(rows.map(o => o.value), [30, 20, 15, 10]); assert.strictEqual(q.touch.right, 5);
  [rows, q] = by('cast', {}, { toy: 'cat', wall: 75 }); assert.strictEqual(q.touch.right, 6); assert.strictEqual(K.shadow({ toy: 'cat', gap: 75, wall: 75 }), 6);   // at the wall it is as tall as the toy
  each('sheet', h => { const [r, a] = by('sheet', h); assert.strictEqual(a.less.right, r[0].value - r[3].value); assert.ok(r.every((o, i) => !i || o.value < r[i - 1].value)); assert.strictEqual(r[4].value, 0); });
  [rows, q] = by('mirrors', {}); assert.deepStrictEqual(rows.map(o => o.value), [2, 4, 6, 8, 12]); rows.forEach(o => assert.strictEqual(o.value * o.angle, 360)); assert.strictEqual(q.next.right, 10);
  each('string', h => { const [r, a] = by('string', h); assert.ok(Math.abs(r[0].value / r[2].value - 2) < 0.02); const real = K.shakes({ long: 10, pull: 'tight', thick: 'thin' }, h.extra); assert.ok(Math.abs(real - a.short.right) < 3); });
  [rows, q] = by('thunder', {}); assert.deepStrictEqual(rows.map(o => o.value), [2.9, 5.7, 8.6, 11.4]); assert.ok(Math.abs(q.each.right - 3) < 0.2); assert.ok(E.right(q.each, '3')); assert.ok(!E.right(q.each, '6'));
});
// The last screen tells a child whether the first guess was right, so that answer has to follow from the readings.
test('the right guess is what the readings show', () => {
  const S = require('../src/strings.json').en, right = id => S[`q.${id}.${A[id].right}`], by = id => Object.fromEntries(rowsOf(id, A[id].make(seeded(11))).map(o => [o[A[id].change], o.value]));
  const cast = by('cast'), sheet = by('sheet'), mirrors = by('mirrors'), string = by('string'), thunder = by('thunder');
  assert.strictEqual(right('cast'), cast[10] > cast[30] ? 'It gets bigger' : 'It gets smaller');                       // closer to the torch
  assert.strictEqual(right('sheet'), sheet.paper < 2 ? 'None at all' : sheet.paper < 40 ? 'A little' : 'Nearly all of it');
  assert.strictEqual(right('mirrors'), mirrors[30] > mirrors[90] ? 'More toys' : 'Fewer toys');                         // a smaller angle
  assert.strictEqual(right('string'), string[20] > string[60] ? 'It gets higher' : 'It gets lower');                   // a shorter string
  assert.ok(Math.abs(thunder[4] / thunder[2] - 2) < 0.05); assert.strictEqual(right('thunder'), 'After twice as many seconds');
});
test('the flash and the toy\'s place change nothing, and the graph has room for every reading', () => {
  ['big', 'small'].forEach(flash => assert.strictEqual(A.thunder.read(Object.assign(E.BENCH.thunder(), { on: true, flash })), A.thunder.read(Object.assign(E.BENCH.thunder(), { on: true }))));
  ['near', 'far'].forEach(place => ['bird', 'cat'].forEach(toy => assert.strictEqual(A.mirrors.read(Object.assign(E.BENCH.mirrors(), { place, toy })), 4)));
});
test('changing a second thing makes the test unfair, and the result does not count', () => E.ORDER.forEach(id => {
  const h = A[id].make(seeded(5)), b = E.BENCH[id](h), first = E.row(id, b, 1);
  E.keep(A[id]).forEach(v => {
    const now = Object.assign({}, b, { [v]: A[id].choices[v].find(x => x !== b[v]) }), o = E.row(id, now, 1);
    o.slips = E.unfair(id, [first], o); assert.deepStrictEqual(o.slips, [v], id); assert.strictEqual(E.counted([first, o]).length, 1);
  });
}));
test('the plan must change the one thing that the question asks about', () => E.ORDER.forEach(id => {
  const p = A[id], fair = E.plan(p); assert.strictEqual(E.check(p, fair), null); assert.strictEqual(E.check(p, {}), 'fairEmpty');
  assert.strictEqual(E.check(p, Object.assign({}, fair, { [p.things[1]]: 'change' })), 'fairMany');
  assert.strictEqual(E.check(p, Object.assign({}, fair, { [p.change]: 'same', [p.things[1]]: 'change' })), 'fairWrong');
}));
test('saved work is plain data', () => E.ORDER.forEach(id => { const b = E.BENCH[id](A[id].make(seeded(3))); assert.deepStrictEqual(JSON.parse(JSON.stringify(b)), b); }));
