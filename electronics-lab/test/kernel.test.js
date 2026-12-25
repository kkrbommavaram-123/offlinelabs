// The laws against hand calculations. Run: node --test electronics-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const near = (a, b, d, what) => assert.ok(Math.abs(a - b) <= d, `${what}: ${a} is not ${b}`);

test('Zener diode: nothing flows backwards below the breakdown voltage, and above it the resistor carries the rest', () => {
  const s = { vz: 6.8, r: 8, R: 330, way: 'back' };
  for (const E of [0, 2, 4, 6]) { const q = K.zener({ ...s, E }); near(q.I, 0, 0.001, 'I at ' + E); near(q.V, E, 0.001, 'V at ' + E); }
  for (const E of [10, 14, 18]) { const q = K.zener({ ...s, E }); near(q.I, 1000 * (E - 6.8) / 338, 0.05, 'I at ' + E); near(q.V, 6.8 + 8 * q.I / 1000, 0.002, 'V at ' + E); near(q.V + q.I * 0.33, E, 1e-9, 'both parts make the supply'); }
});
test('Zener diode: forwards it is an ordinary silicon diode', () => { const q = K.zener({ vz: 6.8, r: 8, R: 330, E: 5, way: 'forward' }); near(q.V, 0.75, 0.05, 'V'); near(q.I, 1000 * (5 - q.V) / 330, 1e-6, 'I'); });
test('transistor: ten times the base current needs about 59 mV more, without the resistance of the base', () => { const v = ib => K.base({ ib, v50: 0.68, rb: 0 }); near(v(50) - v(5), 0.0592, 0.0002, 'decade'); assert.strictEqual(v(50), 0.68); near(K.base({ ib: 60, v50: 0.68, rb: 0.5 }) - K.base({ ib: 50, v50: 0.68, rb: 0.5 }) - (v(60) - v(50)), 0.005, 1e-9, '10 µA through 500 Ω'); });
test('transistor: the collector current is beta times the base current, rises a little with the voltage, and is gone at 0 V', () => {
  const s = { ib: 40, beta: 150, va: 60 }; near(K.collector({ ...s, vce: 6 }), 6 * 1.1, 1e-6, '6 V'); assert.strictEqual(K.collector({ ...s, vce: 0 }), 0); assert.ok(K.collector({ ...s, vce: 0.05 }) < 3 && K.collector({ ...s, vce: 0.5 }) > 5.9, 'the knee lies below half a volt');
  near((K.collector({ ...s, vce: 10 }) - K.collector({ ...s, vce: 2 })) / 8, 6 / 60, 1e-6, 'slope'); assert.strictEqual(K.collector({ ...s, ib: 0, vce: 5 }), 0);
});
test('rectifiers: one diode takes 0.7 V and every second hill, the bridge 1.4 V and turns the hills up', () => {
  const s = { f: 50, top: 7, cap: 0 }, at = (way, t) => K.bare({ ...s, way }, t);
  assert.deepStrictEqual(['in', 'half', 'full'].map(way => K.period({ ...s, way })), [20, 20, 10]); assert.deepStrictEqual([at('in', 5), at('half', 5), at('full', 5)].map(v => Number(v.toFixed(6))), [7, 6.3, 5.6]);
  assert.deepStrictEqual([at('in', 15), at('half', 15), at('full', 15)].map(v => Number(v.toFixed(6))), [-7, 0, 5.6]); for (const way of ['in', 'half', 'full']) near(Math.max(...K.wave({ ...s, way })), K.peak({ ...s, way }), 0.01, way);
});
test('a larger capacitor, or the bridge, leaves a smaller ripple', () => {
  const r = (way, cap) => K.ripple({ f: 50, top: 7, way, cap }); assert.ok(r('half', 0) > r('half', 47) && r('half', 47) > r('half', 470) && r('half', 470) > r('full', 470)); near(r('full', 470), 5.6 * 10 / 470, 0.02, 'about I T ÷ C'); near(r('full', 0), 5.6, 0.001, 'none');
});
test('gates: the truth tables, and De Morgan for all four settings', () => {
  const all = f => [[0, 0], [0, 1], [1, 0], [1, 1]].map(([A, B]) => f(A, B)).join('');
  assert.deepStrictEqual(Object.keys(K.GATE).slice(0, 5).map(g => all(K.GATE[g])), ['0001', '0111', '1110', '1000', '0110']); assert.deepStrictEqual([K.GATE.not(0), K.GATE.not(1)], [1, 0]);
  for (const n in K.NET) assert.strictEqual(all((A, B) => K.logic({ gate: n, A, B })), all(K.GATE[K.NET[n].same]), n); assert.strictEqual(new Set(Object.values(K.NET).map(n => n.same)).size, 4);
});
test('capacitor: after one time constant 37% is left, or 63% has come in', () => { const s = { R: 100, C: 220, V0: 10 }; near(K.tau(s), 22, 1e-9, 'τ'); near(K.volts({ ...s, way: 'empty' }, 22), 3.679, 0.001, 'empty'); near(K.volts({ ...s, way: 'charge' }, 22), 6.321, 0.001, 'charge'); });
test('capacitor on an alternating voltage: 10 µF at 50 Hz is 318 Ω, and the current grows with C, f and V', () => { const s = { C: 10, f: 50, V: 6 }; near(K.react(s), 318.3, 0.1, 'X'); near(K.flow(s), 18.85, 0.01, 'I'); for (const k of ['C', 'f', 'V']) near(K.flow({ ...s, [k]: 2 * s[k] }) / K.flow(s), 2, 1e-9, k); });
test('the best lines go through points that lie on one', () => { near(K.fitZero([1, 2, 5].map(x => ({ x, y: 3 * x }))).m, 3, 1e-12, 'm'); const L = K.fit([1, 2, 5].map(x => ({ x, y: 3 * x + 4 }))); near(L.m, 3, 1e-12, 'm'); near(L.c, 4, 1e-12, 'c'); });
