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
    b[p.change] = v; b.on = false; assert.strictEqual(p.read(b), 0, id + ' has to be started first'); b.on = true;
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
  E.asks(id, rows, h).forEach(q => { assert.ok(E.right(q, q.of ? q.right : String(E.rounded(id, q.right))), id + ' ' + q.id); if (q.of) assert.ok(q.of.includes(q.right)); });
  return rows;
}
test('every investigation can be finished with everything right', () => E.ORDER.forEach(id => each(id, h => finish(id, h))));
test('and also with any other fair set-up that a child may keep', () => E.ORDER.forEach(id => {
  const [a, b] = E.keep(A[id]);
  for (const x of A[id].choices[a]) for (const y of A[id].choices[b]) each(id, h => finish(id, h, { [a]: x, [b]: y }));
}));
test('the readings give the answers that the feedback explains', () => {
  const by = (id, h, other) => { const rows = finish(id, h, other); return [rows.map(o => o.value), Object.fromEntries(E.asks(id, rows, h).map(q => [q.id, q]))]; };
  each('stick', h => ['strong', 'weak'].forEach(magnet => ['bare', 'paper'].forEach(sheet => { const [v, q] = by('stick', h, { magnet, sheet }); assert.ok(v[1] > v[0] && v[0] >= 0.5); assert.deepStrictEqual(v.slice(2), [0, 0, 0, 0]); assert.strictEqual(q.many.right, 2); })));
  each('cards', h => { const [v, q] = by('cards', h); assert.strictEqual(q.less.right, v[0] - v[4]); v.forEach((x, i) => assert.ok(!i || x < v[i - 1])); assert.strictEqual(K.clips({ cards: 20, magnet: 'strong', clip: 'small' }, h.extra), 0); });
  let [v, q] = by('boat', {}); assert.deepStrictEqual(v, [6, 12, 19, 28]); assert.strictEqual(q.more.right, 22);
  [v, q] = by('chute', {}); assert.deepStrictEqual(v, [1, 1.5, 2.1, 2.7]); assert.ok(E.right(q.longer, '1.7')); assert.ok(!E.right(q.longer, '1.2'));
  each('band', h => ['smooth', 'carpet'].forEach(floor => ['empty', 'full'].forEach(car => { const [r, a] = by('band', h, { floor, car }); assert.strictEqual(a.times.right, 'four'); assert.ok(r[1] / r[0] > 3.2 && r[1] / r[0] < 5, r.join()); assert.strictEqual(a.further.right, r[3] - r[0]); })));
});
// The last screen tells a child whether the first guess was right, so that answer has to follow from the readings.
test('the right guess is what the readings show', () => {
  const S = require('../src/strings.json').en, right = id => S[`q.${id}.${A[id].right}`], by = id => Object.fromEntries(rowsOf(id, A[id].make(seeded(11))).map(o => [o[A[id].change], o.value]));
  const stick = by('stick'), cards = by('cards'), boat = by('boat'), chute = by('chute'), band = by('band');
  assert.strictEqual(right('stick'), stick.wire === 0 ? 'Nothing happens' : 'It sticks a little');
  assert.strictEqual(right('cards'), cards[2] < cards[0] ? 'Fewer than before' : 'More than before');
  assert.strictEqual(right('boat'), boat[12] > boat[6] ? 'More than before' : 'Fewer than before');
  assert.strictEqual(right('chute'), chute[40] > chute[10] ? 'Longer than before' : 'Not as long');
  assert.strictEqual(right('band'), band[8] / band[4] > 3 ? 'Much more than twice as far' : 'Twice as far');
});
test('a child who reads nothing as 0.1 N still finds that two things stick', () => {
  const b = E.BENCH.stick({}), rows = A.stick.choices.thing.map(thing => { Object.assign(b, { thing, on: true, magnet: 'weak', sheet: 'paper' }); const v = E.rounded('stick', A.stick.read(b)), o = E.row('stick', b, v || 0.1); assert.ok(!E.misread('stick', b, o.value)); return o; });
  assert.strictEqual(E.asks('stick', rows)[0].right, 2);
});
test('a typical slip in the last step is not marked right, whatever a child keeps the same', () => {
  for (const toy of ['light', 'heavy']) for (const high of [2, 3]) { const r = rowsOf('chute', {}, { toy, high }), q = E.asks('chute', r)[0]; assert.ok(!E.right(q, String(E.rounded('chute', r[2].value - r[0].value))), 'the 30 cm parachute taken for the biggest'); assert.ok(!E.right(q, String(E.rounded('chute', r[3].value - r[1].value))), 'the 20 cm parachute taken for the smallest'); }
  each('band', h => ['smooth', 'carpet'].forEach(floor => ['empty', 'full'].forEach(car => { const r = rowsOf('band', h, { floor, car }); assert.ok(!E.right(E.asks('band', r)[1], String(r[3].value)), 'the longest way given'); })));
});
test('what Play asks a child to try shows something', () => {
  const read = (id, o) => E.rounded(id, A[id].read(Object.assign(E.BENCH[id]({}), { on: true }, o)));
  assert.ok(read('stick', { thing: 'tin', magnet: 'weak' }) < read('stick', { thing: 'tin' })); assert.ok(read('stick', { sheet: 'paper' }) > 0);
  assert.ok(read('cards', { clip: 'big' }) < read('cards', {})); assert.ok(read('cards', { magnet: 'weak', cards: 2 }) > 0);
  assert.ok(read('boat', { side: 3 }) > read('boat', {})); assert.ok(read('boat', { water: 'salty' }) > read('boat', {}));
  assert.ok(read('chute', { toy: 'heavy' }) < read('chute', {})); assert.ok(read('chute', { high: 3 }) > read('chute', { high: 2 }));
  assert.ok(read('band', { floor: 'carpet' }) < read('band', {})); assert.ok(read('band', { car: 'full' }) < read('band', {}));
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
