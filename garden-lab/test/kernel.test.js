// The science of the garden bench, checked against known values and against what must always be true.
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const near = (a, b, d) => assert.ok(Math.abs(a - b) <= d, a + ' is not ' + b);

test('beans come up after the days in the table of J. F. Harrington, and never in dry soil', () => {
  // 59, 68, 77 and 86 °F: 16.1, 11.4, 8.1 and 6.4 days
  Object.entries({ 15: 16.1, 20: 11.4, 25: 8.1, 30: 6.4 }).forEach(([warm, days]) => near(K.comesUp({ warm, water: 'damp' }), days, 0.5));
  assert.strictEqual(K.comesUp({ warm: 25, water: 'dry' }), Infinity);
});
test('less light makes a taller plant, and less water a shorter one', () => {
  const h = ['dark', 'shade', 'window', 'sun'].map(light => K.height({ light, water: 'plenty' })); assert.deepStrictEqual(h, h.slice().sort((a, b) => b - a));
  assert.ok(K.height({ light: 'sun', water: 'little' }) < h[3]);
});
test('a twig drinks in step with its leaves, and more in wind and sun', () => {
  const d = o => K.drunk(Object.assign({ leaves: 4, wind: 'still', place: 'sunny' }, o));
  near(d({ leaves: 8 }) / d({}), 2, 1e-12); assert.ok(d({ wind: 'windy' }) > d({}) && d({ place: 'shady' }) < d({}));
});
test('water in the jar and water in the soil make up what was poured; the shares are those of the soils lab', () => {
  const t = o => K.through(Object.assign({ soil: 'sand', deep: 10, pour: 200 }, o));
  for (const soil in K.THROUGH) for (const deep of [10, 15]) for (const pour of [200, 300]) for (const extra of [0.93, 1.07]) { const q = K.through({ soil, deep, pour }, extra); assert.ok(q > 0 && q < pour); }
  assert.ok(t({ deep: 15 }) < t({})); near(t({ pour: 300 }) / t({}), 1.5, 1e-12);
  // sand 39 to 42 mL, loam 29 to 33, clay 21 to 23 of 50 mL (environ-lab/NOTES.md)
  near(K.THROUGH.sand, 40.5 / 50, 0.02); near(K.THROUGH.loam, 31 / 50, 0.02); near(K.THROUGH.clay, 22 / 50, 0.02);
});
test('plastic does not rot, and dry or cold soil slows everything down', () => {
  const r = o => K.left(Object.assign({ stuff: 'peel', water: 'damp', air: 'warm' }, o));
  ['damp', 'dry'].forEach(water => ['warm', 'cold'].forEach(air => assert.strictEqual(r({ stuff: 'bag', water, air }), 100)));
  assert.ok(r({}) < r({ air: 'cold' }) && r({ air: 'cold' }) < r({ water: 'dry' })); assert.ok(r({ water: 'dry' }) > 90);
});
