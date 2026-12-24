// The laws against hand calculations. Run: node --test transfer-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const near = (a, b, d, what) => assert.ok(Math.abs(a - b) <= d, `${what}: ${a} is not ${b}`);

test('heater: 24 W for 300 s warm 200 g of water by almost 8.6 °C, and a little is lost', () => {
  const m = { I: 2, R: 6, mass: 200, sample: 'water', room: 20 }, ideal = 24 * 300 / (200 * 4.18); assert.strictEqual(K.power(m), 24); assert.strictEqual(K.volts(m), 12);
  const got = K.heated(m, 300) - 20; assert.ok(got < ideal && got > 0.98 * ideal, got + ' of ' + ideal); assert.strictEqual(K.heated(m, 0), 20);
  near((K.heated({ ...m, I: 1 }, 300) - 20) * 4, got, 1e-9, 'half the current, a quarter of the heat'); assert.ok(K.heated({ ...m, sample: 'copper' }, 300) > K.heated({ ...m, sample: 'aluminium' }, 300));
});
test('ice: 50 g in 200 g of water at 40 °C, by hand', () => {
  const m = { water: 200, warm: 40, add: 50, time: 999 }, t = (200 * 4.18 * 40 - 50 * 334) / (250 * 4.18); near(K.iced(m), t, 1e-9, 'lowest'); near(t, 16.02, 0.01, 'worked out before'); near(K.forIce(m, t), 50 * 334, 1e-6, 'heat for melting');
  assert.strictEqual(K.iced({ ...m, time: 0 }), 40); assert.strictEqual(K.melted({ ...m, time: 15 }), 10);
  for (const warm of [30, 36, 46]) assert.ok(K.iced({ ...m, warm }) > 0, 'all the ice melts');
});
test('steam: 10 g in 200 g of water at 20 °C, by hand', () => {
  const m = { water: 200, warm: 20, add: 10, time: 999 }, t = (200 * 4.18 * 20 + 10 * (2257 + 418)) / (210 * 4.18); near(K.steamed(m), t, 1e-9, 'highest'); near(t, 49.5, 0.05, 'worked out before'); near(K.fromSteam(m, t), 22570, 1e-6, 'heat of the steam alone');
});
test('air that is full: table values, and the dew point there and back', () => {
  for (const [t, p] of [[5, 0.8726], [10, 1.2281], [15, 1.7056], [20, 2.3388], [25, 3.169], [30, 4.2455]]) near(K.svp(t), p, 0.004, t + ' °C');   // Lide, CRC Handbook
  for (const rh of [40, 60, 80]) near(K.humidity(K.dewAt(rh, 25), 25), rh, 1e-9, 'there and back'); near(K.dewAt(100, 25), 25, 1e-9, 'full air'); near(K.dewAt(50, 25), 13.9, 0.1, '50% at 25 °C');
});
test('can: the mist comes a little below the dew point and goes a little above it', () => {
  const m = { room: 25, dew: 14, T: 25, way: 'cool', mist: false, turn: null, seen: false }; let n = 0; while (!m.mist && n++ < 5000) K.cool(m, 0.01); near(m.T, 13.7, 0.02, 'comes'); assert.strictEqual(m.turn, 'came');
  m.way = 'warm'; while (m.mist && n++ < 9000) K.cool(m, 0.01); near(m.T, 14.3, 0.02, 'goes'); assert.strictEqual(m.turn, 'went'); for (let i = 0; i < 9000; i++) K.cool(m, 0.01); assert.strictEqual(m.T, 25);
});
test('rods: a rod that conducts four times as well is free of wax twice as far, and glass hardly at all', () => {
  const m = { far: 1, time: 1200, kX: 312 }, l = r => K.wax(m, r); near(l('X') / l('iron'), 2, 1e-9, '312 and 78'); assert.ok(l('copper') < 25 && l('glass') < 1); assert.strictEqual(K.wax({ ...m, time: 0 }, 'copper'), 0); assert.ok(K.wax({ ...m, time: 600 }, 'copper') < l('copper'));
});
test('cube: matt black first, white paint close behind, shiny metal last; no signal at the temperature of the room', () => {
  const m = { hot: 90, room: 22, zero: 0 }, e = ['black', 'white', 'dull', 'shiny'].map(f => K.signal(m, f)); near(e[0], 8, 1e-9, 'black at 90 °C'); assert.ok(e[1] > 0.9 * e[0]); for (let i = 1; i < 4; i++) assert.ok(e[i] < e[i - 1]);
  near(K.signal({ ...m, hot: 22, zero: 0.4 }, 'black'), 0.4, 1e-9, 'zero'); near(K.signal({ ...m, part: 0.5 }, 'X') * 2, e[0], 1e-9, 'half as strong');
});
test('cans: black takes in most of the light', () => { const m = { room: 20, time: 600 }; assert.ok(K.sunned(m, 'black') > K.sunned(m, 'white') + 10 && K.sunned(m, 'white') > K.sunned(m, 'shiny') + 1); assert.strictEqual(K.sunned({ ...m, time: 0 }, 'black'), 20); });
test('ring: up on the heated side, and no flow when it is heated at the top', () => {
  const m = { at: 'left', watts: 20, time: 60 }; assert.ok(K.turns(m) > 0.5); near(K.turns({ ...m, at: 'right' }), -K.turns(m), 1e-9, 'the other way'); assert.strictEqual(K.turns({ ...m, at: 'top' }), 0); assert.ok(K.turns({ ...m, watts: 40 }) > K.turns(m));
});
test('strip: brass on iron, 60 °C warmer, bends 7 mm down; cooled it bends up; one metal alone stays straight', () => {
  const b = (pair, temp) => K.bend({ pair, temp, time: 4 }); near(b('brassIron', 80), 1.5 * 7e-6 * 60 * 150 * 150 / 2, 0.05, 'by hand'); assert.ok(b('brassIron', 0) < 0); assert.strictEqual(b('brassBrass', 140), 0); assert.ok(b('brassInvar', 80) > 15 && b('alIron', 80) < 15, 'only one pair rings the bell at 80 °C'); assert.strictEqual(b('brassInvar', 20), 0);
});
test('flask: the level falls first, then rises far above the start', () => {
  for (const liquid of ['water', 'glycerol']) { const h = time => K.level({ liquid, time }); assert.strictEqual(h(0), 30); assert.ok(h(4) < 29 && h(300) > 90 && h(300) < 150, liquid); let low = 0; for (let t = 0; t < 60; t++) if (h(t) < h(low)) low = t; assert.ok(low >= 2 && low <= 8, 'lowest at ' + low); }
  near(K.level({ liquid: 'water', time: 1e4 }) - 30, 100 * (998.2 / 983.2 - 1 - 2.7e-5 * 40) / 0.2 * 10, 1.5, 'water from 20 to 60 °C');
});
