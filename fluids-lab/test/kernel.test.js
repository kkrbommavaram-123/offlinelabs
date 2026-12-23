// The laws against hand calculations. Run: node --test fluids-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const near = (a, b, share, what) => assert.ok(Math.abs(a - b) <= share * Math.abs(b), `${what}: ${a} is not ${b}`);

test('spring: 150 g on 30 N/m stretches it by 4.9 cm; two in a row twice as far, two side by side half as far', () => {
  const m = { spring: 'medium', way: 'one', mass: 150, zero: 10 };
  near(K.stretch(m), 4.9, 1e-9, 'one'); near(K.pointer(m), 14.9, 1e-9, 'pointer'); near(K.stretch({ ...m, way: 'series' }), 9.8, 1e-9, 'series'); near(K.stretch({ ...m, way: 'parallel' }), 2.45, 1e-9, 'parallel'); near(K.stretch({ ...m, mass: 300 }), 9.8, 1e-9, 'twice the load');
});
test('block: the upthrust is the weight of the liquid pushed aside, and wood floats with 0.6 of it under water', () => {
  const m = { block: 'aluminium', volume: 100, liquid: 'water', dip: 1 };
  near(K.weight(m), 2.646, 1e-9, 'weight'); near(K.upthrust(m), 0.98, 1e-9, 'upthrust'); near(K.balance(m), 1.666, 1e-9, 'balance'); near(K.balance({ ...m, dip: 0.5 }), 2.646 - 0.49, 1e-9, 'half under'); near(K.upthrust({ ...m, liquid: 'glycerine' }), 0.98 * 1.26, 1e-9, 'glycerine');
  const w = { block: 'wood', volume: 100, liquid: 'water', dip: 1 }; near(K.under(w), 0.6, 1e-9, 'floating wood'); assert.ok(Math.abs(K.balance(w)) < 1e-9); near(K.under({ ...w, liquid: 'alcohol' }), 0.6 / 0.79, 1e-9, 'wood in alcohol'); near(K.under({ ...w, dip: 0.3 }), 0.3, 1e-9, 'held up'); assert.strictEqual(K.upthrust({ ...m, dip: 1.6 }), K.upthrust(m), 'deeper makes no difference'); assert.ok(K.balance({ ...w, dip: 0.3 }) > 0);
});
test('ball: at its steady speed the drag and the upthrust carry the weight', () => {
  for (const thick in K.THICK) for (const ball in K.BALLS) for (const r of [1, 2]) {
    const m = { thick, ball, r }, v = K.fall(m) / 100, R = r / 1000, V = 4 / 3 * Math.PI * R ** 3;
    near(6 * Math.PI * K.eta(m) * R * v + V * K.THICK[thick].rho * 1000 * K.G, V * K.BALLS[ball] * 1000 * K.G, 1e-9, thick + ' ' + ball); assert.ok(K.reynolds(m) < 1, 'too fast for Stokes: ' + thick + ' ' + ball + ' ' + r + ' ' + K.reynolds(m));
    near(K.stokes(m) / (K.fall(m) / (r * r)), K.eta(m), 1e-9, 'viscosity from the slope');
  }
  near(K.between({ thick: 'glycerine', ball: 'steel', r: 1 }), 20 / 1.0172, 0.001, 'steel, 1 mm, in glycerine');
});
test('narrow tube: water climbs 4.9 cm at 0.3 mm, mercury goes down', () => {
  near(K.climb({ wet: 'water', bore: 0.3 }), 4.898, 0.001, 'water'); near(K.climb({ wet: 'water', bore: 0.15 }), 2 * 4.898, 0.001, 'half as wide'); near(K.climb({ wet: 'mercury', bore: 0.3 }), -1.869, 0.002, 'mercury');
  near(K.PULL * K.climb({ wet: 'water', bore: 0.3 }) * 0.3, 72, 1e-9, 'surface tension from the slope'); assert.ok(K.climb({ wet: 'soap', bore: 0.3 }) < K.climb({ wet: 'water', bore: 0.3 }) / 2);
});
test('gas: pressure times volume stays the same; warmer gas presses harder', () => {
  const m = { gasV: 50, t: 20 }; near(K.pressure(m), 100, 1e-9, 'start'); for (const v of [20, 25, 40]) near(K.pressure({ ...m, gasV: v }) * v, 5000, 1e-9, 'P V'); near(K.pressure({ ...m, t: 60 }) / K.pressure(m), 333 / 293, 1e-9, 'warm');
});
test('density: the mass, and the rise of the water, give back the density of the metal', () => {
  const m = { metal: 'gold', size: 15, where: 'pan' }, wet = { ...m, where: 'water' }; near(K.shown(m), 289.5, 1e-9, '15 cm³ of gold'); assert.strictEqual(K.level(m), 50); assert.strictEqual(K.shown(wet), 0); assert.strictEqual(K.level(wet), 65);
  for (const metal in K.METALS) for (const size of [10, 15, 20, 30]) { const b = { metal, size }, rise = K.level({ ...b, where: 'water' }) - K.level({ ...b, where: 'pan' }); near(K.shown({ ...b, where: 'pan' }) / rise, K.METALS[metal], 1e-9, metal); }
});
test('heated gas: 12 cm of air at 20 °C are 12.82 cm at 40 °C; twice the kelvin, twice the length; the line meets zero at -273 °C', () => {
  const at = (bath, air = 12) => K.airLength({ air, bath }); near(at(20), 12, 1e-9, '20 °C'); near(at(40), 12 * 313 / 293, 1e-9, '40 °C'); near(at(2 * 293 - 273), 24, 1e-9, 'twice the kelvin'); assert.strictEqual(at(-273), 0);
  for (const air of [9, 12, 15]) { const L = K.fitLine([5, 35, 80].map(x => ({ x, y: at(x, air) }))); near(L.x, -273, 1e-9, 'zero for ' + air); near(L.m * 100 + L.c, at(100, air), 1e-9, 'beyond the points'); }
});
