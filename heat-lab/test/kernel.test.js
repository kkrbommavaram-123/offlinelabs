// The physics against hand calculations. Run: node --test heat-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const near = (a, b, share, what) => assert.ok(Math.abs(a - b) <= share * Math.abs(b), `${what}: ${a} is not ${b}`);
const step = (f, s) => (f(s + 0.001) - f(s - 0.001)) / 0.002;

test('the cup: the same share of the difference goes in every minute', () => {
  for (const m of [{ room: 20, water: 200, lid: true }, { room: 28, water: 100, lid: false }]) {
    const f = s => K.cup(m, s) - m.room, h = Math.LN2 / K.cupK(m);
    near(f(0), 80 - m.room, 1e-9, 'start'); near(f(h), f(0) / 2, 1e-9, 'half'); near(f(3 * h), f(0) / 8, 1e-9, 'three halves');
    near(-step(f, 600) * m.water * K.WATER, K.CUP.loss * (m.lid ? 1 : 1.7) * f(600), 1e-5, 'heat lost each second');
  }
  near(K.cupK({ water: 100 }), 2 * K.cupK({ water: 200 }), 1e-9, 'half the water, twice as fast'); assert.ok(K.cupK({ water: 200, lid: false }) > K.cupK({ water: 200, lid: true }));
});
test('the tube: heat lost is heat given out, before, while and after it freezes', () => {
  for (const sample of Object.keys(K.SAMPLES)) for (const room of [17, 26]) {
    const m = { sample, room }, q = K.SAMPLES[sample], { loss, mass } = K.TUBE; let lost = 0, last = K.tube(m, 0).t; const dt = 0.5;
    for (let s = 0; s < 3000; s += dt) { const t = K.tube(m, s + dt / 2).t; lost += loss * (t - room) * dt; const now = K.tube(m, s + dt).t; assert.ok(now <= last + 1e-9, sample + ' warms up'); last = now; }
    const top = q.melt || q.from, low = q.melt || q.to, given = mass * (q.liquid * (K.tubeStart(m) - top) + (q.melt ? 0 : q.liquid * (top - low)) + q.latent + q.solid * (low - last));
    assert.strictEqual(K.tube(m, 3000).liquid, 0); near(lost, given, 0.002, sample + ' heat');
  }
  const m = { sample: 'stearic', room: 20 }, flat = [200, 400, 600, 750].map(s => K.tube(m, s)); flat.forEach(q => assert.strictEqual(q.t, 69)); assert.ok(flat[0].liquid > flat[1].liquid && flat[3].liquid > 0);
  const w = [250, 450, 650].map(s => K.tube({ sample: 'wax', room: 20 }, s).t); assert.ok(w[0] - w[1] > 1.5 && w[1] - w[2] > 1.5, 'candle wax has no level part');
});
test('hot metal in water: nothing is gained or lost but the small leak', () => {
  for (const metal in K.METALS) for (const mass of [50, 250]) {
    const m = { kind: 'mix', metal, mass, water: 100, room: 20, hot: 100 }, t = K.mixEnd(m);
    near(mass * K.METALS[metal] * (100 - t), K.potGain(m, t), 1e-9, 'heat given is heat taken'); const top = K.extreme(m);
    assert.ok(top < t && top - 20 > 0.975 * (t - 20), 'leak: ' + top + ' of ' + t); [20, 60, 90, 300].forEach(s => assert.ok(K.mix(m, s) <= top + 1e-9));
  }
  // 100 g of copper at 100 °C in 100 g of water and a 38 J/°C cup at 20 °C: (456 x 20 + 38.5 x 100) / 494.5
  near(K.mixEnd({ metal: 'copper', mass: 100, water: 100, room: 20, hot: 100 }), 26.23, 0.001, 'copper');
});
test('reactions: 25 mL of 2 mol/L acid warm 50 g by 13.6 °C, and potassium nitrate cools', () => {
  near(K.reactEnd({ change: 'acid', c: 2, room: 20 }) - 20, 0.05 * 57000 / (50 * 4.18), 1e-9, 'acid'); near(K.reactEnd({ change: 'acid', c: 2, room: 20 }), 33.64, 0.001, 'acid');
  const cold = { kind: 'react', change: 'nitrate', n: 0.05, room: 20 }; near(K.reactEnd(cold), 20 - 0.05 * 34900 / 209, 1e-9, 'nitrate'); assert.ok(K.extreme(cold) < 12.2 && K.extreme(cold) >= K.reactEnd(cold));
  near(K.fitZero([{ x: 1, y: 2 }, { x: 2, y: 4.1 }]).m, 2.04, 1e-9, 'line through zero');
});
test('copper sulphate: the blue crystals cool 100 g of water a little, the white powder warms it', () => {
  // 25 g of CuSO₄·5H₂O is 0.1 mol and takes in 1.17 kJ; 16 g of CuSO₄ is 0.1 mol and gives out 6.67 kJ. 100 g of water and the beaker: 418 + 60 J/°C
  const at = (change, g) => ({ kind: 'react', change, n: g / K.MOLAR[change], liquid: 100, cup: 60, room: 20 });
  near(K.reactEnd(at('blue', 25)) - 20, -25 / 249.7 * 11700 / 478, 1e-9, 'blue'); near(K.reactEnd(at('white', 16)) - 20, 16 / 159.6 * 66500 / 478, 1e-9, 'white');
  for (const m of [at('blue', 5), at('blue', 25), at('white', 4), at('white', 16)]) {
    const end = K.reactEnd(m) - 20, top = K.extreme(m) - 20; assert.ok(top / end > 0.97 && top / end <= 1, 'leak: ' + top / end); near(K.foamGain(m, K.reactEnd(m)), K.CHANGES[m.change] * 1000 * m.n, 1e-9, 'heat');
  }
  near(K.MOLAR.blue - K.MOLAR.white, 5 * 18.015, 0.002, 'five molecules of water');
  const t = K.mixed({ room: 20, hot: 60, cup: 60 }); near(418 * (60 - t), 478 * (t - 20), 1e-9, 'hot and cold water');
});
test('hot metal: it only ever cools, and ends as warm as the water', () => {
  for (const metal of Object.keys(K.METALS)) {
    const m = { kind: 'mix', metal, mass: 100, water: 100, hot: 100, room: 20 }; let before = K.metalTemp(m, 0); assert.strictEqual(before, 100);
    for (let s = 5; s <= 600; s += 5) { const now = K.metalTemp(m, s); assert.ok(now < before && now >= K.mix(m, s) - 1e-9, metal + ' ' + s); before = now; }
    assert.ok(Math.abs(before - K.mix(m, 600)) < 0.01);
  }
});
