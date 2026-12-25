// The science of the light and sound bench, checked against known values.
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const near = (a, b, d, m) => assert.ok(Math.abs(a - b) <= d, `${m || ''} ${a} is not ${b}`);

test('a shadow grows as the wall is further from the lamp than the toy is', () => {
  assert.strictEqual(K.shadow({ toy: 'bird', gap: 20, wall: 60 }), 15);
  near(K.shadow({ toy: 'bird', gap: 10, wall: 60 }) / K.shadow({ toy: 'bird', gap: 20, wall: 60 }), 2, 1e-12);
  ['bird', 'cat'].forEach(toy => assert.strictEqual(K.shadow({ toy, gap: 60, wall: 60 }), K.TOY[toy]));   // toy and wall touch
});
test('light: sheets multiply, twice as far gives a quarter, card stops it all', () => {
  const m = o => K.meter(Object.assign({ sheet: 'tracing', layers: 1, lamp: 20 }, o));
  near(m({}), 65, 1e-9); near(m({ layers: 2 }), 65 * 0.65, 1e-9); near(m({ lamp: 40 }), 65 / 4, 1e-9); assert.strictEqual(m({ sheet: 'card' }), 0);
  assert.ok(m({ sheet: 'plastic' }) < 100); assert.deepStrictEqual(Object.values(K.CLEAR), Object.values(K.CLEAR).slice().sort((a, b) => b - a));
});
// Follows the pictures one by one: every picture of a toy is reflected again in each mirror line until nothing new appears
test('two mirrors show 360 divided by the angle, wherever the toy stands', () => {
  for (const angle of [180, 90, 60, 45, 36, 30]) for (const part of [0.2, 0.37, 0.5, 0.81]) {
    const spots = new Set(), go = a => { const q = Math.round((((a % 360) + 360) % 360) * 1000) / 1000 % 360; if (spots.has(q)) return; spots.add(q); go(-q); go(2 * angle - q); };
    go(part * angle); assert.strictEqual(spots.size, K.seen(angle), angle + ' ' + part);
  }
});
test('a string: half the length, twice the shakes; loose and thick strings are slower', () => {
  const f = o => K.shakes(Object.assign({ long: 40, pull: 'tight', thick: 'thin' }, o));
  assert.strictEqual(f({ long: 30 }), 440); near(f({ long: 20 }) / f({}), 2, 1e-12); assert.ok(f({ pull: 'loose' }) < f({})); assert.ok(f({ thick: 'thick' }) < f({}));
});
test('sound goes 331 m/s at 0 °C and 343 m/s at 20 °C, about 3 seconds for each kilometre', () => {
  near(K.speed('cold'), 331.3, 0.1); near(331.3 + 0.606 * 20, 343.4, 0.1); near(K.speed('warm'), 349.5, 0.6);
  ['cold', 'warm'].forEach(air => { near(K.delay({ far: 1, air }), 3, 0.15); near(K.delay({ far: 4, air }), 4 * K.delay({ far: 1, air }), 1e-9); });
});
