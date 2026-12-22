// A careful child must be able to finish every investigation, for any hidden values, and an unfair test must not count.
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js');
const A = E.ACTIVITIES;
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const each = (id, f) => { for (let n = 1; n <= 20; n++) f(A[id].make(seeded(n * 7919))); };

// Uses the bench as a careful child would, so that there is something to read
const USE = {
  seesaw: b => { b.blocks = K.blocksFor(b.place, E.weighs(b), b.loadAt); }, pulley: b => { b.rope = E.LIFT * b.ropes; }, slope: b => { b.way = b.length; },
  tilt: b => { b.angle = 0; while (!E.slides(b)) b.angle++; }, slide: b => { b.gone = true; }
};
function rowsOf(id, h, other = {}) {
  const b = Object.assign(E.BENCH[id](h), other), rows = [], p = A[id];
  p.choices[p.change].filter(v => id !== 'seesaw' || v !== 5).forEach(v => {
    b[p.change] = v; USE[id](b); assert.strictEqual(p.wait(b), null, id + ' ' + v);
    const o = E.row(id, b, Math.round(p.read(b))); assert.ok(!E.misread(id, b, o.value), `${id}: ${p.read(b)} read as ${o.value}`);
    if (id !== 'seesaw' || !Object.keys(other).length) assert.deepStrictEqual(E.unfair(id, rows, o, h), []);
    rows.push(o);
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
test('and also with any other fair set-up that a child may keep', () => ['pulley', 'slope', 'tilt', 'slide'].forEach(id => {
  const [a, b] = E.keep(A[id]);
  for (const x of A[id].choices[a]) for (const y of A[id].choices[b]) each(id, h => finish(id, h, { [a]: x, [b]: y }));
}));
test('the readings give the answers that the feedback explains', () => {
  each('seesaw', h => { const rows = finish('seesaw', h), q = E.asks('seesaw', rows, h); rows.forEach(o => assert.strictEqual(o.value * o.place, 12)); assert.deepStrictEqual([q[0].right, q[1].right], [12, h.gift]); });
  each('tilt', h => { const rows = finish('tilt', h), q = E.asks('tilt', rows, h); assert.strictEqual(q[0].right, 'sand'); assert.strictEqual(q[1].right, rows[4].value - rows[0].value); });
  each('slide', h => { const rows = finish('slide', h), real = K.onFloor({ height: 50, floor: 'tiles' }, h.extra), q = E.asks('slide', rows, h)[0]; assert.ok(Math.abs(real - q.right) < q.slack / 2); assert.ok(Math.abs(rows[1].value / rows[0].value - 2) < 0.1, 'twice as far'); });
  const s = finish('slope', {}); assert.ok(s[0].value > s[1].value && s[1].value > s[2].value && s[2].value > s[3].value); assert.ok(Math.abs(s[3].value / s[1].value - 0.5) < 0.1);
  const p = finish('pulley', {}); assert.deepStrictEqual(p.map(o => o.value), [12, 6, 4, 3]); assert.deepStrictEqual(p.map(o => o.rope), [20, 40, 60, 80]);
});
test('weight changes neither the angle where a block slips nor how far it slides', () => {
  [1, 2, 3].forEach(weight => {
    assert.strictEqual(E.slips(Object.assign(E.BENCH.tilt({}), { weight })), E.slips(E.BENCH.tilt({})));
    assert.strictEqual(A.slide.read(Object.assign(E.BENCH.slide({}), { weight, gone: true })), A.slide.read(Object.assign(E.BENCH.slide({}), { gone: true })));
  });
});
test('changing a second thing makes the test unfair, and the result does not count', () => E.ORDER.forEach(id => {
  const h = A[id].make(seeded(5)), b = E.BENCH[id](h), first = E.row(id, b, 1);
  E.keep(A[id]).forEach(v => {
    const now = Object.assign({}, b, { [v]: A[id].choices[v].find(x => x !== b[v]) }), o = E.row(id, now, 1);
    o.slips = E.unfair(id, [first], o, h); assert.deepStrictEqual(o.slips, [v], id); assert.strictEqual(E.counted([first, o]).length, 1);
  });
}));
test('the plan must change the one thing that the question asks about', () => E.ORDER.forEach(id => {
  const p = A[id], fair = E.plan(p); assert.strictEqual(E.check(p, fair), null); assert.strictEqual(E.check(p, {}), 'fairEmpty');
  assert.strictEqual(E.check(p, Object.assign({}, fair, { [p.things[1]]: 'change' })), 'fairMany');
  assert.strictEqual(E.check(p, Object.assign({}, fair, { [p.change]: 'same', [p.things[1]]: 'change' })), 'fairWrong');
}));
test('the bench tells a child what is still to be done', () => {
  const see = o => A.seesaw.wait(Object.assign(E.BENCH.seesaw({ loadAt: 3, gift: 4 }), o));
  assert.deepStrictEqual([see({}), see({ place: 2, blocks: 7 }), see({ place: 2, blocks: 6 }), see({ place: 5, blocks: 2 })], ['waitLight', 'waitHeavy', null, 'waitNever']);
  const tilt = angle => A.tilt.wait(Object.assign(E.BENCH.tilt({}), { angle })); assert.deepStrictEqual([tilt(21), tilt(22), tilt(23), tilt(30)], ['waitStill', null, null, 'waitPast']);
  assert.strictEqual(A.pulley.wait(Object.assign(E.BENCH.pulley(), { ropes: 2, rope: 39 })), 'waitLift'); assert.strictEqual(A.slope.wait(E.BENCH.slope()), 'waitTop'); assert.strictEqual(A.slide.wait(E.BENCH.slide({})), 'waitGo');
});
test('saved work is plain data', () => E.ORDER.forEach(id => { const b = E.BENCH[id](A[id].make(seeded(3))); assert.deepStrictEqual(JSON.parse(JSON.stringify(b)), b); }));
