// A careful child must be able to finish every investigation, for any hidden values, and an unfair test must not count.
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js');
const A = E.ACTIVITIES;
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const each = (id, f) => { for (let n = 1; n <= 20; n++) f(A[id].make(seeded(n * 7919))); };

// Uses the bench as a careful child would, so that there is something to read
const USE = { season: b => { b.aim = Math.round(E.sun(b).height); }, tilt: b => { b.spin = E.FULL; }, eclipse: b => { b.pass = E.MIDDLE; } };
function rowsOf(id, h) {
  const b = E.BENCH[id](h), rows = [], p = A[id];
  p.choices[p.change].forEach(v => {
    b[p.change] = v; if (USE[id]) USE[id](b); assert.strictEqual(p.wait(b), null, id + ' ' + v + JSON.stringify(h));
    const o = E.row(id, b, Math.round(p.read(b))); assert.ok(!E.misread(id, b, o.value), `${id}: ${p.read(b)} read as ${o.value}`);
    assert.deepStrictEqual(E.unfair(id, o, h), []); rows.push(o);
  });
  return rows;
}
function finish(id, h) {
  const rows = rowsOf(id, h);
  assert.strictEqual(E.missing(id, rows), null, id);
  rows.forEach(o => assert.ok(o.value >= 0 && o.value <= A[id].top, `${id}: ${o.value} is off the graph`));
  assert.deepStrictEqual(E.wrong(id, rows, E.drawnRight(id, rows)), [], id + ' graph');
  assert.ok(E.wrong(id, rows, E.drawnStart(id, rows)).length, id + ' starts unsolved');
  E.asks(id, rows).forEach(q => { assert.ok(E.right(q, q.of ? q.right : String(q.right)), id + ' ' + q.id); if (q.of) assert.ok(q.of.includes(q.right)); });
  return rows.map(o => o.value);
}
test('every investigation can be finished with everything right', () => E.ORDER.forEach(id => each(id, h => finish(id, h))));
test('the readings show what the feedback explains, for every set-up', () => {
  each('shadow', h => { const v = finish('shadow', h); assert.strictEqual(Math.min(...v), v[2]); assert.ok(v[1] > v[2] && v[0] > v[1]); assert.deepStrictEqual([v[0], v[1]], [v[4], v[3]]); });
  each('season', h => { const v = finish('season', h), top = E.asks('season', rowsOf('season', h))[0].right; assert.strictEqual(top, h.place === 'sydney' ? 'dec' : 'jun'); assert.strictEqual(v.filter(x => x === Math.max(...v)).length, 1); });
  each('tilt', h => { const v = finish('tilt', h), up = v[3] > 12; assert.strictEqual(v[0], 12); v.slice(1).forEach((x, i) => assert.ok(up ? x > v[i] : x < v[i], h.place + v)); });
  each('moon', h => assert.deepStrictEqual(finish('moon', h), [0, 3, 8, 10, 7, 2]));
  assert.deepStrictEqual(finish('eclipse', {}), [10, 10, 7, 4, 1, 0]);
});
test('4 o\'clock may be written as 16 or as 4', () => { const q = E.asks('shadow', [])[2]; assert.ok(E.right(q, '16') && E.right(q, '4') && !E.right(q, '14') && !E.right(q, '')); });
test('changing a second thing makes the test unfair, and the result does not count', () => E.ORDER.forEach(id => {
  const h = A[id].make(seeded(5)), b = E.BENCH[id](h);
  E.keep(A[id]).forEach(v => {
    const o = E.row(id, Object.assign({}, b, { [v]: A[id].choices[v].find(x => x !== b[v]) }), 1);
    o.slips = E.unfair(id, o, h); assert.deepStrictEqual(o.slips, [v], id); assert.strictEqual(E.counted([E.row(id, b, 1), o]).length, 1);
  });
}));
test('the plan must change the one thing that the question asks about', () => E.ORDER.forEach(id => {
  const p = A[id], fair = E.plan(p); assert.strictEqual(E.check(p, fair), null); assert.strictEqual(E.check(p, {}), 'fairEmpty');
  assert.strictEqual(E.check(p, Object.assign({}, fair, { [p.things[1]]: 'change' })), 'fairMany');
  assert.strictEqual(E.check(p, Object.assign({}, fair, { [p.change]: 'same', [p.things[1]]: 'change' })), 'fairWrong');
}));
test('the bench tells a child what is still to be done', () => {
  const see = (id, o) => A[id].wait(Object.assign(E.BENCH[id]({}), o));
  assert.strictEqual(see('shadow', { hour: 5 }), 'waitNight'); assert.strictEqual(see('shadow', { hour: 12, place: 'london', month: 'dec' }), 'waitLong'); assert.strictEqual(see('shadow', { hour: 12 }), null);
  assert.strictEqual(see('season', { place: 'tromso', month: 'dec' }), 'waitNight'); assert.strictEqual(see('season', { aim: 5 }), 'waitAim'); assert.strictEqual(see('tilt', { spin: 23 }), 'waitSpin'); assert.strictEqual(see('eclipse', {}), 'waitMiddle');
});
test('saved work is plain data', () => E.ORDER.forEach(id => { const b = E.BENCH[id](A[id].make(seeded(3))); assert.deepStrictEqual(JSON.parse(JSON.stringify(b)), b); }));
