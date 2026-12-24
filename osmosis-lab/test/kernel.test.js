// The science of the seven benches. Run: node --test osmosis-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const close = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what || ''} ${a} is not near ${b}`);
const cube = (side, temp = 20, acid = 0.1) => ({ kind: 'cube', side, temp, acid, n: 1 });

test('the acid gets equally far into a cube of 10 mm and one of 20 mm', () => {
  for (const temp of [15, 20, 30]) for (const acid of [0.05, 0.1, 0.2]) close((10 - K.pink(cube(10, temp, acid), K.SOAK)) / 2, (20 - K.pink(cube(20, temp, acid), K.SOAK)) / 2, 0.08);
});
test('twice the way takes four times as long', () => { for (const temp of [5, 20, 40]) for (const acid of [0.1, 0.5]) for (const side of [5, 10]) close(K.clear(cube(2 * side, temp, acid)) / K.clear(cube(side, temp, acid)), 4, 0.02); });
test('warmer and stronger acid is faster', () => {
  for (const side of [5, 10, 20]) { assert.ok(K.clear(cube(side, 40)) < 0.7 * K.clear(cube(side, 20))); assert.ok(K.clear(cube(side, 20, 0.5)) < 0.8 * K.clear(cube(side, 20, 0.1))); }
  close(K.clear(cube(10, 20)) / K.clear(cube(10, 40)), 1.64, 0.03);   // (313 / 293) times the viscosity of water at 20 °C over that at 40 °C
});
test('the pink part only shrinks, and is the whole cube at the start', () => { let was = 20.0001; for (let s = 0; s <= 4000; s += 100) { const p = K.pink(cube(20), s); assert.ok(p <= was); was = p; } close(K.pink(cube(20), 1), 20, 0.4); });
test('the outline of the pink part reaches as far as its width, and its corners go first', () => {
  const p = K.front(cube(20), K.SOAK, 64), w = K.pink(cube(20), K.SOAK) / 2; close(p[0][0], w, 0.05); close(p[16][1], w, 0.05); assert.ok(Math.hypot(...p[8]) < w * Math.SQRT2 - 0.5); assert.deepStrictEqual(K.front(cube(5), 4000), []);
});
test('water moves to the stronger side of the tubing', () => {
  const bag = (i, o, n) => K.reading({ kind: 'bag', in: i, out: o, start: 10, n });
  assert.ok(bag(1, 0, 1) > bag(1, 0, 0)); assert.ok(bag(0, 0.5, 1) < 10); assert.strictEqual(bag(0.5, 0.5, 1), 10); close(bag(1, 0, 1), 11.4, 0.01);
});
test('a potato strip gains in weak and loses in strong solutions, and keeps its mass in between', () => {
  for (const iso of [0.24, 0.3, 0.42]) { let was = 99; for (const c of [0, 0.2, 0.4, 0.6, 0.8, 1]) { const v = K.change({ c, iso }); assert.ok(v < was); was = v; assert.strictEqual(Math.sign(v), Math.sign(iso - c)); } close(K.change({ c: iso, iso }), 0, 1e-9); assert.ok(K.change({ c: 0, iso }) < 20 && K.change({ c: 1, iso }) > -20); }
});
test('the level follows the sugar, and boiling stops it', () => {
  const cup = (type, n) => K.reading({ kind: 'cup', type, rise: 6, pin: 14, n }); assert.deepStrictEqual(['sugar', 'water', 'boiled'].map(t => cup(t, 0)), [14, 14, 14]); assert.strictEqual(cup('sugar', 1), 20); assert.ok(cup('water', 1) < 14 && cup('water', 1) > 0); assert.strictEqual(cup('boiled', 1), 14);
});
test('starch stays in the bag, glucose comes out and iodine goes in', () => {
  const see = (fill, t) => K.sight({ kind: 'pores', fill, test: t }); assert.deepStrictEqual(['starch', 'glucose', 'both', 'none'].map(f => [see(f, 'iodine'), see(f, 'benedict')]), [['black', 'blue'], ['brown', 'red'], ['black', 'red'], ['brown', 'blue']]);
});
test('wood carries water and bark carries sugar', () => {
  const see = (twig, look) => K.sight({ kind: 'stem', twig, look }); assert.deepStrictEqual(K.TWIGS.map(t => ['section', 'leaves', 'bark'].map(l => see(t, l))), [['sec.red', 'leaf.fresh', 'bark.smooth'], ['sec.red', 'leaf.fresh', 'bark.bulge'], ['sec.none', 'leaf.wilt', 'bark.dead']]);
});
test('whatever can be seen is in the list to choose from', () => {
  for (const fill in K.FILLS) for (const t of ['iodine', 'benedict']) { const b = { kind: 'pores', fill, test: t }; assert.ok(K.says(b).includes(K.sight(b))); }
  for (const twig of K.TWIGS) for (const look of ['section', 'leaves', 'bark']) { const b = { kind: 'stem', twig, look }; assert.ok(K.says(b).includes(K.sight(b))); }
});
test('nothing can be read before the waiting where there is nothing to read', () => { assert.strictEqual(K.shown({ kind: 'pores', fill: 'both', test: 'iodine', n: 0 }), null); assert.strictEqual(K.shown({ kind: 'stem', twig: 'ring', look: 'bark', n: 0 }), null); });
