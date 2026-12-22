const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js');
const near = (a, b, d, m) => assert.ok(Math.abs(a - b) <= d, `${m || ''} ${a} is not ${b}`);
const B = o => E.bench(o);

test('light: half the distance is four times the light, and more light helps only up to the cap', () => {
  near(K.light({ d: 10 }) / K.light({ d: 20 }), 4, 1e-9);
  const far = d => K.gasRate(B({ d })); near(far(20) / far(40), 4, 0.02); near(far(8), 18, 0.6); assert.ok(far(10) < 18 && far(8) > far(10));
  near(K.gasRate(B({ d: 8, soda: 'none' })), 1.5, 0.02); near(K.gasRate(B({ d: 8, soda: 'little' })) / K.gasRate(B({ d: 10, soda: 'little' })), 1, 0.02, 'level');
  assert.ok(K.gasRate(B({ colour: 'green' })) < K.gasRate(B({ colour: 'blue' })) && K.gasRate(B({ colour: 'blue' })) < K.gasRate(B({ colour: 'red' })));
});
test('shoot: a bubble in a tube 1 mm wide', () => {
  near(K.HOLDS, 0.7854, 1e-4); const s = B({ kind: 'shoot', area: 90 }); near(K.waterRate(s), 15, 1e-9); near(K.bubble(s, 60), 19.1, 0.01); near(K.bubble(s, 99999), 200, 1e-9);
  near(K.bubble(s, K.limit(s)), 200, 1e-6); assert.ok(K.loss(B({ air: 'wind' })) > K.loss(B({})) && K.loss(B({ air: 'humid' })) < K.loss(B({}))); assert.ok(K.loss(B({ grease: 'lower' })) < K.loss(B({ grease: 'upper' })));
});
test('seeds: oxygen by mass and time, more when it is warm, none when they are dead', () => {
  const s = B({ kind: 'seed' }); near(K.drop(s, 600), 200 * 10 / 6 / (Math.PI * 1.44), 1e-9); near(K.use(B({ t: 30 })) / K.use(B({ t: 20 })), 2.2, 1e-9);
  assert.strictEqual(K.drop(B({ kind: 'seed', seeds: 'boiled' }), 600), 0); assert.strictEqual(K.drop(B({ kind: 'seed', seeds: 'beads' }), 600), 0); assert.ok(K.drop(B({ kind: 'seed', seeds: 'dry' }), 600) < 2);
});
test('sprouting: the tenth seed marks the half time, a sum of warmth, and what seeds need', () => {
  const s = B({ kind: 'sprout', t: 25 }), half = K.halfTime(s); near(half / 3600, 40, 1e-9); assert.strictEqual(K.sprouted(s, half), 10); assert.strictEqual(K.sprouted(s, half * 0.985), 9); assert.strictEqual(K.sprouted(s, 0), 0); assert.strictEqual(K.sprouted(s, half * 1.6), 20);
  near(K.halfTime(B({ kind: 'sprout', t: 20 })) / K.halfTime(B({ kind: 'sprout', t: 30 })), 2, 1e-9);
  for (const missing of ['water', 'air']) assert.strictEqual(K.sprouted(B({ kind: 'sprout', missing }), 1e7), 0); assert.strictEqual(K.sprouted(B({ kind: 'sprout', missing: 'light' }), 1e7), 20); assert.strictEqual(K.sprouted(B({ kind: 'sprout', t: 10 }), 1e7), 0);
});
test('paper strip: every pigment keeps its share of the way', () => {
  near(K.front(720), 100, 1e-9); near(K.front(180), 50, 1e-9);
  for (const spot of K.STRIPS.red) for (const s of [60, 400, 1200]) near(K.spotAt({ spot }, s) / K.front(s), K.RF[spot], 1e-9);
  assert.ok(K.RF.carotene > K.RF.xanthophyll && K.RF.xanthophyll > K.RF.chlorophyllA && K.RF.chlorophyllA > K.RF.chlorophyllB);
});
test('the corner of a line that turns level is found', () => {
  const p = [0.6, 1.1, 2.5, 4.4, 6.9, 10, 15.6].map(x => ({ x, y: 7 * Math.min(x, 6.2) })), b = K.fitCorner(p); near(b.x, 6.2, 0.1); near(b.y, 43.4, 0.5);
});
