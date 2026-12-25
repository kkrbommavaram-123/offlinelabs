// The science of the pushes and pulls bench, checked against known values and against a slow step-by-step calculation.
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const near = (a, b, d, m) => assert.ok(Math.abs(a - b) <= d, `${m || ''} ${a} is not ${b}`);

test('a magnet pulls iron and steel, and nothing else on the bench', () => {
  const f = o => K.force(Object.assign({ thing: 'nail', magnet: 'strong', sheet: 'bare' }, o));
  assert.deepStrictEqual(Object.keys(K.PULL).filter(thing => f({ thing }) > 0), ['nail', 'tin']);
  assert.ok(f({ magnet: 'weak' }) < f({})); assert.ok(f({ sheet: 'paper' }) < f({})); assert.ok(f({ sheet: 'paper' }) > 0);   // the pull goes through paper
});
test('paper clips: fewer with each card, fewer big ones, none behind a thick book', () => {
  const n = o => K.clips(Object.assign({ cards: 0, magnet: 'strong', clip: 'small' }, o)), row = [0, 1, 2, 3, 4].map(cards => n({ cards }));
  row.forEach((x, i) => assert.ok(!i || x < row[i - 1], row.join())); assert.strictEqual(n({ clip: 'big' }), n({}) / 1.5); assert.ok(n({ clip: 'big', magnet: 'weak' }) > n({ clip: 'big', magnet: 'weak', cards: 1 }) && n({ clip: 'big', magnet: 'weak', cards: 1 }) > n({ clip: 'big', magnet: 'weak', cards: 2 })); assert.ok(n({ magnet: 'weak' }) < n({}));
  assert.strictEqual(K.clips({ cards: 20, magnet: 'strong', clip: 'small' }, 1.07), 0);
});
test('a boat floats until the water it pushes aside weighs less than the boat and its load', () => {
  for (const base of [6, 8, 10, 12]) for (const side of [2, 3]) for (const water of ['fresh', 'salty']) {
    const b = { base, side, water }, n = K.carries(b), room = K.WATER[water] * base * base * side;   // g of water that the whole boat can push aside
    assert.ok(K.shell(b) + n * 10 <= room && K.shell(b) + (n + 1) * 10 > room, JSON.stringify(b));
    assert.ok(K.deep(b, n) <= side && K.deep(b, n + 1) > side); assert.ok(K.deep(b, 0) > 0 && K.deep(b, 0) < side / 2);
  }
  near(K.shell({ base: 10, side: 2 }), 180 * 0.01 * 2.7, 1e-9);   // 180 cm² of foil, 0.1 mm thick, 2.7 g for each cm³
  assert.ok(K.carries({ base: 8, side: 2, water: 'salty' }) > K.carries({ base: 8, side: 2, water: 'fresh' }));
});
test('a parachute: the formula agrees with a fall worked out in small steps', () => {
  for (const size of [10, 20, 30, 40]) for (const toy of ['light', 'heavy']) for (const high of [2, 3]) {
    let v = 0, y = 0, t = 0; const m = K.TOY[toy], a = (size / 100) ** 2, dt = 1e-4;
    while (y < high) { v += (9.8 - 0.5 * 1.2 * 0.8 * a * v * v / m) * dt; y += v * dt; t += dt; }
    near(K.fall({ size, toy, high }), t, 0.002); near(K.fallen({ size, toy, high }, t / 2), (() => { let u = 0, z = 0; for (let q = 0; q < t / 2; q += dt) { u += (9.8 - 0.5 * 1.2 * 0.8 * a * u * u / m) * dt; z += u * dt; } return z; })(), 0.002);
    assert.ok(K.fall({ size, toy, high }) > Math.sqrt(2 * high / 9.8));   // never faster than without air
  }
  near(K.fall({ size: 0, high: 3 }), 0.782, 0.001); near(K.fall({ size: 0.1, toy: 'light', high: 3 }), 0.782, 0.001);
});
test('a rubber band: twice the stretch, four times the way', () => {
  const f = o => K.roll(Object.assign({ back: 4, floor: 'smooth', car: 'empty' }, o));
  near(f({ back: 8 }) / f({}), 4, 1e-12); near(f({ back: 4 }) / f({ back: 2 }), 4, 1e-12); assert.ok(f({ floor: 'carpet' }) < f({})); assert.ok(f({ car: 'full' }) < f({}));
});
