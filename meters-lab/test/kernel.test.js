// The laws against hand calculations. Run: node --test meters-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js');
const near = (a, b, share, what) => assert.ok(Math.abs(a - b) <= share * Math.abs(b), `${what}: ${a} is not ${b}`);

test('circuits: 6 V over 2 Ω and then 3 Ω beside 6 Ω; the currents add up at each joint', () => {
  const c = K.solve([{ a: 1, b: 0, emf: 6, ohm: 1e-9 }, { a: 1, b: 2, ohm: 2 }, { a: 2, b: 0, ohm: 3 }, { a: 2, b: 0, ohm: 6 }]);
  near(c.v[2], 3, 1e-6, 'middle'); near(c.i[1], 1.5, 1e-6, 'all'); near(c.i[2], 1, 1e-6, '3 Ω'); near(c.i[3], 0.5, 1e-6, '6 Ω'); near(-c.i[0], 1.5, 1e-6, 'the cell');
});
test('wire: the voltage grows evenly with the length', () => {
  const s = E.bench({ ohm: 5, amps: 0.3, at: 100 }), all = K.wire(s).volts; near(all, 1.5, 0.003, '100 cm'); near(K.wire(s).amps, 0.3, 0.003, 'current');
  for (const at of [10, 40, 80]) near(K.wire({ ...s, at }).volts, all * at / 100, 0.002, at + ' cm');
  assert.ok(K.wire({ ...s, at: 0 }).volts < 0.001);
  near(K.wire(E.bench({ wire: 'medium', rheo: 4, at: 100 })).amps, 3 / (4.5 + 4 + 0.4 + 0.1), 0.002, 'free work');
});
test('cell: V = E - I r, and nothing is lost inside while no current flows', () => {
  const s = E.bench({ kind: 'cell', emf: 1.5, r: 1 }); near(K.cell({ ...s, load: 0 }).volts, 1.5, 0.001, 'open');
  for (const load of E.LOADS) { const c = K.cell({ ...s, load }); near(c.volts, 1.5 - c.amps, 0.001, load + ' Ω'); near(c.amps, 1.5 / (1 + load + 0.1), 0.001, 'I at ' + load); }
});
test('potentiometer and bridge: the needle is at zero at the calculated place and crosses it there', () => {
  for (const which of ['one', 'two']) for (const rheo of E.RHEO) {
    const s = E.bench({ kind: 'potent', emf: 1.4, which, rheo }), at = K.potentAt(s); assert.ok(at > 20 && at < 98, at);
    assert.ok(Math.abs(K.potent({ ...s, at })) < 1e-6); assert.ok(K.potent({ ...s, at: at - 0.5 }) * K.potent({ ...s, at: at + 0.5 }) < 0); assert.ok(Math.abs(K.potent({ ...s, at: at + 0.5 })) > 2, 'too weak to see');
  }
  for (const join of K.JOIN) for (const box of E.BOXES) {
    const s = E.bench({ kind: 'bridge', join, box }), at = K.bridgeAt(s); assert.ok(Math.abs(K.bridge({ ...s, at })) < 1e-6); assert.ok(K.bridge({ ...s, at: at - 0.5 }) * K.bridge({ ...s, at: at + 0.5 }) < 0);
    near(box * at / (100 - at), K.joined(s), 1e-9, join);
  }
  near(K.joined({ R1: 4, R2: 6, join: 'parallel' }), 2.4, 1e-9, '4 Ω beside 6 Ω');
});
test('galvanometer: 2 V, 5000 Ω, 80 Ω and 25 µA for a division give 15.7 divisions; the right shunt halves them', () => {
  const s = E.bench({ kind: 'galv', high: 5, G: 80, k: 25 }); near(K.galv(s), 2 / 5080 / 25e-6, 1e-4, 'deflection');
  const S = K.halfShunt(s); near(K.galv({ ...s, shunt: true, S }), K.galv(s) / 2, 1e-4, 'half'); near(5000 * S / (5000 - S), 80, 1e-9, 'G = R S / (R - S)');
});
test('conversion: 80 Ω and 20 µA for a division need 4920 Ω for 3 V, and 1.63 Ω side by side for 30 mA', () => {
  const s = E.bench({ kind: 'convert', G: 80, k: 20, top: 3, push: 1 }); near(K.seriesFor(s), 4920, 1e-9, 'series'); near(K.shuntFor(s, 0.03), 1.6327, 1e-4, 'shunt');
  near(K.convert({ ...s, add: 4920 }).div, 30, 1e-9, '3 V'); near(K.convert({ ...s, way: 'amps', top: 30 }).div, 30, 1e-9, '30 mA'); near(K.convert({ ...s, way: 'amps', top: 30, push: 0.5 }).div, 15, 1e-9, '15 mA');
});
test('temperature: copper gains 0.427 Ω for each degree, the thermistor has 10 kΩ at 25 °C and about 3.6 kΩ at 50 °C', () => {
  near(K.coil({ bath: 0 }), 100, 1e-9, '0 °C'); near(K.coil({ bath: 50 }), 121.35, 1e-9, '50 °C'); near(K.thermistor(25), 10, 1e-9, '25 °C'); near(K.thermistor(50), 3.59, 0.003, '50 °C'); near(K.thermistor(10), 20.2, 0.005, '10 °C');
});
test('light: twice as far gives a quarter of the light, and the resistance grows', () => {
  const s = { lamp: 'medium', d: 20 }; near(K.lux(s), 100, 1e-9, 'lux'); near(K.lux({ ...s, d: 40 }), 25, 1e-9, 'twice as far'); near(K.ldr({ ...s, d: 40 }) / K.ldr(s), 4 ** 0.7, 1e-9, 'resistance');
});
test('multimeter: each part gives itself away', () => {
  const at = o => K.probe(E.bench({ kind: 'parts', ...o })), both = o => [1, -1].map(dir => at({ ...o, dir }));
  both({ part: 'resistor', value: 470 }).forEach(p => near(p.ohms, 470, 1e-9, 'resistor'));
  const d = both({ part: 'diode', test: 'diode' }), l = both({ part: 'led', test: 'diode' }); near(d[0].volts, 0.55, 0.05, 'silicon'); assert.ok(d[1].ol && l[1].ol && !l[0].ol && l[0].glow === 1 && !l[1].glow); near(l[0].volts, 1.79, 0.03, 'red LED');
  assert.ok(!at({ part: 'capacitor', time: 1 }).ol && at({ part: 'capacitor', time: 5 }).ol); assert.ok(at({ part: 'capacitor', time: 2 }).ohms > at({ part: 'capacitor', time: 1 }).ohms);
  for (const value of E.OHMS) assert.ok(!at({ part: 'resistor', value }).ol, value + ' Ω is over the limit');
});
test('house: side by side every lamp has 230 V; in a row they share it; the kettle blows the fuse, the lamps do not', () => {
  const s = E.bench({ kind: 'house', lamps: [1, 1, 1] }); near(K.house(s).amps, 180 / 230, 1e-9, 'three lamps'); near(K.house(s).watts, 180, 1e-9, 'power'); assert.ok(!K.blows(s) && K.blows({ ...s, kettle: true }));
  const r = { ...s, wiring: 'series' }; near(K.house(r).lamp[0], 230 / 3, 1e-9, 'a third'); near(K.house(r).watts, 20, 1e-9, 'a ninth of 180 W'); assert.strictEqual(K.house({ ...r, lamps: [1, 0, 1] }).amps, 0); assert.strictEqual(K.house({ ...s, blown: true }).amps, 0);
});
test('mistakes: only one way of joining gives both readings', () => {
  const at = o => K.fix(E.bench({ kind: 'fix', ...o })), good = at({}); near(good.amps, 3 / 10.6, 0.005, 'I'); near(good.volts, 30 / 10.6, 0.005, 'V');
  assert.ok(at({ volt: 'row' }).amps < 0.002 && at({ volt: 'row' }).volts > 2.9); assert.ok(at({ amp: 'side' }).amps > 4); assert.ok(at({ turned: true }).amps < 0 && at({ turned: true }).volts < 0);
});
