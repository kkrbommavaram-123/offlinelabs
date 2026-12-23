// The science is checked against known values and against what must never change: mass and energy.
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a} is not ${b}`);

test('a finer filter gives clearer water, and more mud or less water makes it cloudier', () => {
  const depth = o => K.seeDepth(K.cloudiness(Object.assign({ filter: 'cloth', mud: 2, cups: 1 }, o)));
  const order = ['none', 'cloth', 'cotton', 'sand', 'paper'].map(filter => depth({ filter }));
  order.slice(1).forEach((d, i) => assert.ok(d > order[i] * 1.2, 'filters are easy to tell apart: ' + order));
  assert.ok(depth({ mud: 3 }) < depth({ mud: 2 }) && depth({ cups: 2 }) > depth({ cups: 1 }));
  near(depth({ mud: 2, cups: 2 }), depth({ mud: 1, cups: 1 }), 1e-9, 'the same mixture in a bigger jar');
});
test('the cloudiness tube follows its published fit, and the cross fades with depth', () => {
  near(K.seeDepth(10), 53.2, 0.2, '10 NTU'); near(K.seeDepth(100), 11.6, 0.1, '100 NTU');
  assert.strictEqual(K.crossLeft(50, 0), 1); near(K.crossLeft(50, K.seeDepth(50)), 0.05, 1e-9, 'just lost');
});
test('separating a mixture never makes or loses any iron, sand or salt', () => {
  const start = { iron: 8, sand: 15, salt: 10 }, steps = ['magnet', 'water', 'stir', 'filter', 'heat'];
  const sum = (s, p) => (p === 'iron' ? s.magnet : 0) + (s.pile ? s.pile[p] : 0) + (s.cake ? s.cake[p] : 0) + (s.dish && p === 'salt' ? s.dish.salt : 0);
  let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let run = 0; run < 200; run++) {
    let s = K.mixture(start);
    for (let i = 0; i < 25; i++) {
      s = K.act(s, steps[Math.floor(rnd() * 5)])[0];
      for (const p in start) near(sum(s, p), start[p], 1e-9, p);
      [s.pile, s.cake, s.dish].filter(Boolean).forEach(q => Object.values(q).forEach(v => assert.ok(v >= -1e-9, 'less than nothing')));
      if (s.pile) assert.ok(s.pile.dissolved <= s.pile.water * K.SOLUBLE + 1e-9 && s.pile.dissolved <= s.pile.salt + 1e-9, 'too much salt in the water');
    }
  }
});
test('the right order of tools gives each part back', () => {
  let s = K.mixture({ iron: 8, sand: 15, salt: 10 });
  'magnet magnet magnet magnet water stir stir stir stir filter water water heat heat heat'.split(' ').forEach(q => { s = K.act(s, q)[0]; });
  near(K.weigh(s, 'iron').mass, 8, 0.1, 'iron'); near(K.weigh(s, 'sand').mass, 15, 0.2, 'sand'); near(K.weigh(s, 'salt').mass, 10, 0.2, 'salt');
  assert.strictEqual(K.weigh(s, 'sand').water + K.weigh(s, 'salt').water, 0);
});
test('boiling the water away before filtering gives the mixture back', () => {
  let s = K.mixture({ iron: 0, sand: 15, salt: 10 });
  ['water', 'stir', 'stir', 'heat'].forEach(q => { s = K.act(s, q)[0]; });
  assert.deepStrictEqual([s.pile.salt, s.pile.water, s.pile.dissolved], [10, 0, 0]);
});
test('the voltages round the circuit add up', () => {
  for (const thing of ['nail', 'pencil', 'saltwater']) for (const cells of [2, 3]) for (const lamps of [1, 2]) {
    const { mA, volts } = K.circuit({ thing, cells, lamps }), T = K.THINGS[thing];
    near(mA / 1000 * (cells * 0.3 + 0.4 + T.ohm) + lamps * volts + (T.need || 0), cells * 1.5, 1e-6, thing);
  }
});
test('metals light the bulb, plastic does not, and salt water moves only the needle', () => {
  const now = thing => K.circuit({ thing, cells: 2, lamps: 1 });
  ['nail', 'spoon', 'coin', 'foil', 'pencil'].forEach(q => assert.ok(now(q).glow > 0.2, q));
  ['ruler', 'stick', 'rubber', 'glass', 'paper'].forEach(q => assert.ok(now(q).mA < 0.001 && now(q).glow === 0, q));
  assert.ok(now('saltwater').mA > 4 && now('saltwater').glow === 0 && now('water').mA < 0.2);
  assert.deepStrictEqual(K.circuit({ thing: null, cells: 3, lamps: 1 }), { mA: 0, glow: 0 });
});
test('the liquids have their known pH', () => {
  [['lemon', 2.2, 0.3], ['vinegar', 2.4, 0.2], ['curd', 4.2, 0.4], ['water', 7, 0.01], ['soda', 8.3, 0.1], ['soap', 10, 0.6], ['lime', 12.5, 0.2]].forEach(([q, p, tol]) => near(K.pH(q), p, tol, q));
});
test('the papers tell acids and bases apart, with new strips and any number of drops', () => {
  const seen = (q, drops) => ['red', 'blue', 'turmeric'].map(paper => K.paperNow(paper, K.pH(q), drops, null) > 0.45);
  const want = { acid: [false, true, false], neither: [false, false, false], base: [true, false, true] };
  for (const q in K.LIQUIDS) for (const drops of [1, 2, 3]) assert.deepStrictEqual(seen(q, drops), want[K.kind(q)], q + ' ' + drops);
});
test('ice melts at 0 °C, and the energy is all accounted for', () => {
  let s = K.pot(200), sum = 0;
  for (let i = 0; i < 24 * 60; i++) {
    s = K.warm(s, 150, 1, 100);
    near(s.ice + s.water + s.steam, 200, 1e-6, 'mass');
    if (s.ice > 0 && s.water > 0) assert.strictEqual(s.T, 0);
    assert.ok(s.T <= 100);
  }
  sum = 200 * K.ICE * 10 + 200 * K.MELT + 200 * K.WATER * 100 + s.steam * K.BOIL;
  assert.ok(s.steam > 5); near(s.heat / sum, 1, 1e-6, 'energy');
});
test('water boils at a lower temperature on a mountain', () => {
  near(K.boilsAt(0), 100, 0.05, 'sea'); near(K.boilsAt(1500), 95, 0.3, '1500 m'); near(K.boilsAt(4000), 86.7, 0.5, '4000 m');
});

test('a tipped jar keeps its water, and the water leaves only over the lip', () => {
  const w = 61, H = 81.5, area = pts => Math.abs(pts.reduce((sum, [x, y], i) => { const [X, Y] = pts[(i + 1) % pts.length]; return sum + x * Y - X * y; }, 0)) / 2;
  const lip = a => -H * Math.cos(a) + w / 2 * Math.sin(a), top = pts => Math.min(...pts.map(q => q[1]));   // y points down
  for (const h of [3.5, 10, 25, 40.75, 44, 66]) {
    const spill = K.spillAngle(h, w, H);
    assert.ok(spill > 0 && spill < Math.PI / 2);
    for (const f of [0, 0.3, 0.7, 1]) {
      const water = K.lying(h, w, H, spill * f);
      near(area(water), w * h, 0.01, 'the amount of water');
      if (f < 1) assert.ok(top(water) > lip(spill * f) + 0.1, 'below the lip before it pours');
      else near(top(water), lip(spill), 0.01, 'at the lip when it pours');
      assert.ok(water.filter(q => Math.abs(q[1] - top(water)) < 1e-6).length >= 2, 'a level surface');
    }
  }
  assert.ok(K.spillAngle(10, w, H) > K.spillAngle(40, w, H), 'an emptier jar must be tipped further');
});
