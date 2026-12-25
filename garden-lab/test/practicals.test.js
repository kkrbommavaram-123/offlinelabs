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
    b[p.change] = v; b.on = false; b.day = 0; assert.ok(p.wait(b), id + ' has to be started first');
    if (id === 'sprout') while (!E.shows(b)) b.day++; else b.on = true;
    assert.strictEqual(p.wait(b), null, id + ' ' + v);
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
  for (const x of A[id].choices[a]) for (const y of b ? A[id].choices[b] : [null]) if (id !== 'sprout' || x !== 'dry') each(id, h => finish(id, h, b ? { [a]: x, [b]: y } : { [a]: x }));
}));
test('the readings give the answers that the feedback explains', () => {
  const by = (id, h, other) => { const rows = finish(id, h, other); return [rows, Object.fromEntries(E.asks(id, rows, h).map(q => [q.id, q]))]; };
  let [rows, q] = by('sprout', {}); assert.deepStrictEqual(rows.map(o => o.value), [16, 11, 8, 6]); assert.strictEqual(q.sooner.right, 10);
  each('grow', h => { const [r, a] = by('grow', h); assert.ok(r.every((o, i) => !i || o.value < r[i - 1].value)); assert.ok(a.more.right >= 13 && a.more.right <= 17); });
  each('drink', h => { const [r, a] = by('drink', h); assert.ok(Math.abs(K.drunk({ leaves: 16, wind: 'still', place: 'sunny' }, h.extra) - a.sixteen.right) < 1.5); assert.ok(Math.abs(r[3].value / r[1].value - 2) < 0.2); });
  each('soil', h => { const [r, a] = by('soil', h); assert.strictEqual(a.kept.right, 200 - r[3].value); assert.ok(r.every((o, i) => !i || o.value < r[i - 1].value)); });
  each('rot', h => { const [r, a] = by('rot', h); assert.strictEqual(a.gone.right, 100 - r[0].value); assert.strictEqual(r[3].value, 100); });
});
// 16 leaves: any line of the table is a good start, and so are lines added up to 16 leaves. Two lines that are not 16 leaves are not.
test('what 16 leaves drink may be worked out from any line of the table', () => {
  for (const wind of A.drink.choices.wind) for (const place of A.drink.choices.place) each('drink', h => {
    const rows = finish('drink', h, { wind, place }), q = E.asks('drink', rows, h)[0], ok = x => E.right(q, String(Math.round(x))), v = rows.map(o => o.value);
    rows.forEach(o => assert.ok(ok(o.value * 16 / o.leaves), `${wind} ${place}: ${o.leaves} leaves drink ${o.value}`)); assert.ok(ok(v[0] + v[2] + v[3]) && ok(2 * v[1] + v[3]) && ok(q.right));
    assert.ok(!ok(v[3]) && !ok(v[3] + v[1]));
  });
  const row = (leaves, value) => ({ leaves, value, wind: 'windy', place: 'sunny' }), ask = v => A.drink.asks([2, 4, 6, 8].map((n, i) => row(n, v[i])))[0];
  assert.ok([40, 36, 37].every(x => E.right(ask([5, 9, 14, 18]), String(x)))); assert.ok(!E.right(ask([5, 9, 14, 18]), '32')); assert.ok(!E.right(ask([3, 6, 9, 12]), '21') && E.right(ask([3, 6, 9, 12]), '24'));
});
// What ran through must never pass for what the clay kept.
test('the water that clay kept is not the water in the jar', () => {
  for (const deep of A.soil.choices.deep) for (const pour of A.soil.choices.pour) for (const extra of [0.93, 1, 1.07]) {
    const rows = finish('soil', { extra }, { deep, pour }), q = E.asks('soil', rows, {})[0], jar = rows.find(o => o.soil === 'clay').value;
    assert.ok(E.right(q, String(pour - jar))); assert.ok(!E.right(q, String(jar)), `${deep} cm, ${pour} mL: ${jar}`);
  }
});
// The last screen tells a child whether the first guess was right, so that answer has to follow from the readings.
test('the right guess is what the readings show', () => {
  const S = require('../src/strings.json').en, right = id => S[`q.${id}.${A[id].right}`], by = id => Object.fromEntries(rowsOf(id, A[id].make(seeded(11))).map(o => [o[A[id].change], o.value]));
  const sprout = by('sprout'), grow = by('grow'), drink = by('drink'), soil = by('soil'), rot = by('rot'), least = o => Object.keys(o).reduce((a, b) => (o[b] < o[a] ? b : a));
  assert.strictEqual(right('sprout'), sprout[30] < sprout[15] ? 'The one in warm soil' : 'The one in cool soil');
  assert.strictEqual(right('grow'), grow.dark > grow.sun ? 'The one in the dark' : 'The one in the sun');
  assert.ok(Math.abs(drink[8] / drink[4] - 2) < 0.2); assert.strictEqual(right('drink'), 'About twice as much');
  assert.strictEqual(right('soil'), S['soil.' + least(soil)]);
  assert.strictEqual(right('rot'), rot.bag === 100 ? 'All of it' : 'Nothing');
});
test('a bean needs water and no light, and the bench says what is still to be done', () => {
  const b = o => A.sprout.wait(Object.assign(E.BENCH.sprout(), o));
  assert.deepStrictEqual([b({ warm: 25, day: 7 }), b({ warm: 25, day: 8 }), b({ warm: 25, day: 9 }), b({ warm: 25, day: 8, light: 'cupboard' })], ['waitDay', null, 'waitPast', null]);
  assert.deepStrictEqual([b({ water: 'dry', day: 16 }), b({ water: 'dry', day: E.LAST })], ['waitDay', 'waitDry']);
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
