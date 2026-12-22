// The maths of the lab against values that can be checked by hand or with other formulas.
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const near = (a, b, d = 1e-9) => assert.ok(Math.abs(a - b) <= d, `${a} is not ${b}`);

test('a thing has the same length wherever it lies along the ruler, and seems shorter at a slant', () => {
  for (let start = 0; start <= 5; start++) near(K.endsAt({ start, slanted: false }, 7.4) - start, 7.4);
  const seems = K.endsAt({ start: 2, slanted: true }, 10) - 2; assert.ok(seems < 10); near(seems, 9.063, 0.001);
});
test('corners of shapes with equal sides', () => {
  assert.deepStrictEqual([3, 4, 5, 6, 8].map(K.corner), [60, 90, 108, 120, 135]);
  [3, 4, 5, 6, 8].forEach(n => {   // the drawing has those corners: all sides equal, and the corner at (0, 0) as wide as it should be
    const p = K.outline(n, 2); assert.strictEqual(p.length, n);
    p.forEach(([x, y], i) => { const [u, v] = p[(i + 1) % n]; near(Math.hypot(u - x, v - y), 2); });
    const [x, y] = p[n - 1]; near(Math.atan2(y, x) / K.RAD, K.corner(n)); near(p[1][1], 0);
  });
});
test('mixed water: heat given is heat taken, and it never gets hotter than the hot water', () => {
  near(K.mix(1, 1, 80), 50); near(K.mix(2, 1, 60), 100 / 3); near(K.mix(2, 4, 60), 140 / 3);
  for (const c of [1, 2, 3]) for (const h of [1, 2, 3, 4]) for (const t of [40, 60, 80]) { const m = K.mix(c, h, t); near(h * (t - m), c * (m - 20)); assert.ok(m > 20 && m < t); }
});
test('tiles: the string always goes round exactly, and the square holds the most', () => {
  for (const string of [12, 16, 20]) for (let w = 1; w <= 5; w++) {
    const l = K.longSide(w, string); assert.ok(Number.isInteger(l) && l > 0); assert.strictEqual(2 * (w + l), string);
    assert.strictEqual(K.tiles({ wide: w, string, layers: 3 }), 3 * w * l); assert.ok(w * l <= (string / 4) ** 2);
  }
  assert.deepStrictEqual([1, 2, 3, 4, 5].map(wide => K.tiles({ wide, string: 20, layers: 1 })), [9, 16, 21, 24, 25]);
});
test('the spring grows by the same bit for equal marbles, and the fitted line is the least squares line', () => {
  const even = Array(8).fill(1), len = marbles => K.spring({ marbles, spring: 'soft', size: 'small' }, even);
  for (let n = 0; n < 8; n++) near(len(n + 1) - len(n), 1.2);
  const f = K.fit([[0, 1], [1, 3], [2, 5]]); near(f.a, 1); near(f.b, 2);
  const g = K.fit([[1, 2], [2, 3], [3, 5], [4, 4]]); near(g.b, 0.8); near(g.a, 1.5);
});
test('chance: every throw is fair and does not depend on the one before', () => {
  for (const what in K.CHANCE) {
    let hits = 0, n = 0, after = 0, both = 0; const p = K.CHANCE[what];
    for (let kid = 1; kid <= 400; kid++) { const next = K.random(12345, kid); let was = false; for (let i = 0; i < 1000; i++) { const hit = next() < p; n++; if (hit) hits++; if (was) { after++; if (hit) both++; } was = hit; } }
    near(hits / n, p, 4 * Math.sqrt(p * (1 - p) / n)); near(both / after, p, 4 * Math.sqrt(p * (1 - p) / after));
  }
});
test('chance: the spread between children is what the binomial law says, and shrinks with more throws', () => {
  for (const throws of [10, 200, 1000]) {   // standard deviation of the share: sqrt(p(1-p)/n)
    let s2 = 0, n = 0; for (let seed = 1; seed <= 200; seed++) K.run({ what: 'coin', throws, kids: 10, seed }).paths.forEach(p => { s2 += (p[p.length - 1] / throws - 0.5) ** 2; n++; });
    near(Math.sqrt(s2 / n) / (0.5 / Math.sqrt(throws)), 1, 0.08);
  }
  const gap = (throws, seed) => { const s = K.spread(K.run({ what: 'coin', throws, kids: 10, seed })); return s.high - s.low; };
  let fine = 0; for (let seed = 1; seed <= 500; seed++) if (gap(10, seed) > gap(1000, seed + 999)) fine++;
  assert.strictEqual(fine, 500, '1000 throws lie closer together than 10');
});
test('a set of throws can be made again after a reload', () => {
  const b = { what: 'die', throws: 1000, kids: 20, seed: 77 }, one = JSON.stringify(K.run(b)); K.run({ ...b, seed: 78 }); assert.strictEqual(JSON.stringify(K.run(b)), one);
  const r = K.run(b); assert.strictEqual(r.steps[r.steps.length - 1], 1000); assert.strictEqual(r.steps.length, r.paths[0].length);
  const small = K.run({ ...b, throws: 10 }); assert.deepStrictEqual(small.steps, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
});
