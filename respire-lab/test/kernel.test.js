// The science of the six benches. Run: node --test respire-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const close = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what || ''} ${a} is not near ${b}`);
const see = b => K.reading(Object.assign({ n: 1 }, b));

test('a leaf makes starch only with light, carbon dioxide and chlorophyll', () => {
  for (const light of ['on', 'off']) for (const air of ['air', 'none']) for (const part of ['green', 'white']) assert.strictEqual(see({ kind: 'leaf', light, air, part }), light === 'on' && air === 'air' && part === 'green' ? 'black' : 'pale');
});
test('life is twice as fast with 10 °C more, has one best temperature, and is much faster to fail than to grow', () => {
  for (const best of [28, 32, 38, 42]) {
    close(K.bell(20, best) / K.bell(10, best), 2, 0.08, 'times'); close(K.bell(best, best), 1, 1e-9); for (let t = 5; t < 70; t++) if (t !== best) assert.ok(K.bell(t, best) < 1, best + ' ' + t);
    for (let t = 5; t < best; t++) assert.ok(K.bell(t, best) < K.bell(t + 1, best)); for (let t = best; t < 70; t++) assert.ok(K.bell(t, best) > K.bell(t + 1, best)); assert.ok(K.bell(best + 20, best) < 0.03 && K.bell(best - 20, best) > 0.2);
  }
});
test('a plant in bright light uses carbon dioxide, in weak light and in the dark it gives it off', () => {
  for (const same of [30, 40, 50]) {
    const at = d => see({ kind: 'tube', what: 'plant', d, same }), rank = K.CARD; assert.strictEqual(at(10), 'purple'); assert.strictEqual(at(same), 'red'); assert.strictEqual(at(0), 'yellow'); assert.strictEqual(at(80), same === 50 ? 'orange' : 'yellow');
    let was = 9; for (const d of [10, 20, 30, 40, 50, 60, 80]) { const x = rank.indexOf(at(d)); assert.ok(x <= was); was = x; assert.strictEqual(Math.sign(x - 2), Math.sign(same - d)); }
  }
});
test('a snail gives off carbon dioxide in light and dark, and the indicator alone stays red', () => { for (const d of [0, 10, 40, 80]) { assert.strictEqual(see({ kind: 'tube', what: 'snail', d, same: 40 }), 'yellow'); assert.strictEqual(see({ kind: 'tube', what: 'none', d, same: 40 }), 'red'); } });
test('water rises only for living seeds with potash, and only living seeds without it turn limewater milky', () => {
  assert.deepStrictEqual(K.SEEDS.map(type => ['level', 'lime'].map(t => see({ kind: 'flask', type, test: t }))), [['rise', 'clear'], ['stay', 'milky'], ['stay', 'clear']]);
});
test('living seeds warm their flask from the first day, mould needs longer, clean dead seeds stay cool', () => {
  const at = (type, day) => see({ kind: 'thermos', type, day, room: 20, rise: 8 }); for (const t of K.FLASKS) assert.strictEqual(at(t, 0), 20);
  assert.deepStrictEqual([1, 2, 3].map(d => at('boiled', d)), [20, 20, 20]); assert.strictEqual(at('alive', 3), 28); assert.ok(at('alive', 1) >= 23 && at('alive', 1) < at('alive', 2) && at('alive', 2) < 28); assert.strictEqual(at('mould', 1), 20); assert.ok(at('mould', 2) > 21 && at('mould', 3) > at('mould', 2) && at('mould', 3) < 28);
});
test('yeast: warmth helps, 60 °C kills, and without sugar there is hardly any gas', () => {
  for (const best of [35, 38, 42]) { const at = (t, food) => see({ kind: 'yeast', t, food, best, top: 40 }); assert.ok(at(10, 'sugar') < at(20, 'sugar') && at(20, 'sugar') < at(30, 'sugar') && at(30, 'sugar') < 40); assert.ok(at(60, 'sugar') < 0.05 * 40); for (const t of [10, 20, 30, 40, 50, 60]) close(at(t, 'none') / at(t, 'sugar'), 0.05, 1e-9); }
});
test('whatever can be seen is in the list to choose from', () => {
  const all = [...['on', 'off'].flatMap(light => ['air', 'none'].map(air => ({ kind: 'leaf', light, air, part: 'green' }))), ...['plant', 'snail', 'none'].flatMap(what => [0, 10, 20, 30, 40, 50, 60, 80].map(d => ({ kind: 'tube', what, d, same: 40 }))), ...K.SEEDS.flatMap(type => ['level', 'lime'].map(t => ({ kind: 'flask', type, test: t })))];
  for (const b of all) assert.ok(K.says(b).includes(see(b)), JSON.stringify(b));
});
test('nothing can be seen before the waiting', () => { for (const b of [{ kind: 'leaf', light: 'on', air: 'air', part: 'green' }, { kind: 'tube', what: 'plant', d: 10, same: 40 }, { kind: 'flask', type: 'live', test: 'level' }]) assert.strictEqual(K.shown({ ...b, n: 0 }), null); assert.strictEqual(K.shown({ kind: 'yeast', t: 30, food: 'sugar', best: 38, top: 40, n: 0 }), 0); });
