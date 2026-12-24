// The science of the three benches against hand calculations and published results. Run: node --test gases-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a} is not ${b}`);
const jar = (gas, check) => K.reading({ kind: 'jar', gas, check }), dry = (mix, dryer, check) => K.reading({ kind: 'dry', mix, dryer, check }), oxygen = (check, ml = 10, powder = 0.5, c = 0.5) => K.reading({ kind: 'oxygen', check, ml, powder, c });

test('jar: 100 mL weigh one 240th of the molar mass, and hydrogen and ammonia are lighter than air', () => {
  const want = { hydrogen: 0.008, oxygen: 0.133, carbonDioxide: 0.183, ammonia: 0.071, chlorine: 0.295, hydrogenChloride: 0.152, sulfurDioxide: 0.267 }; for (const g of K.SHELF) near(jar(g, 'mass'), want[g], 0.0005, g);
  near(K.mass(K.AIR), 0.121, 0.0005, 'air'); assert.deepStrictEqual(K.SHELF.filter(g => K.GASES[g].m < K.AIR), ['hydrogen', 'ammonia']);
});
test('jar: solubility as in Kaye and Laby, in g of gas for 100 g of water at 20 °C', () => {
  const grams = { ammonia: 52.9, chlorine: 0.729, sulfurDioxide: 11.28, carbonDioxide: 0.169, oxygen: 0.0043, hydrogen: 0.00016 };   // 1 atm above the solution
  for (const g in grams) near(K.GASES[g].sol / (grams[g] / K.GASES[g].m * K.MOLE / 100), 1, 0.02, g);
  assert.deepStrictEqual(K.SHELF.map(g => Math.round(jar(g, 'shake'))), [100, 99, 82, 0, 51, 0, 0]);
});
test('jar: the ways to catch a gas as in school books', () => {
  const full = Object.fromEntries(K.SHELF.map(g => [g, K.WAYS.filter(w => jar(g, w) === 'all').join()]));
  assert.deepStrictEqual(full, { hydrogen: 'over,down', oxygen: 'over', carbonDioxide: 'over,up', ammonia: 'down', chlorine: 'up', hydrogenChloride: 'up', sulfurDioxide: 'up' }); assert.strictEqual(jar('oxygen', 'up'), 'some'); assert.strictEqual(jar('chlorine', 'over'), 'some');
});
test('litmus: an alkaline gas, acidic gases, chlorine that bleaches, and gases without effect', () => assert.deepStrictEqual(K.SHELF.map(g => jar(g, 'litmus')), ['same', 'same', 'red', 'blue', 'white', 'red', 'red']));
test('dry: what holds back which gas', () => {
  const stopped = Object.fromEntries(K.DRYERS.map(d => [d, K.SHELVES.filter(m => !K.passes(K.MIXES[m], d)).join()]));
  assert.deepStrictEqual(stopped, { none: '', acid: 'ammonium', lime: 'marble,manganese,sulfite', chloride: 'ammonium', beads: '' }); assert.strictEqual(dry('ammonium', 'lime', 'litmus') + dry('ammonium', 'lime', 'ice'), 'blueclear', 'dry ammonia');
});
test('dry: every gas is damp at first, and only a drying agent changes that', () => { for (const m of K.SHELVES) { for (const d of ['none', 'beads']) assert.strictEqual(dry(m, d, 'ice'), 'dew', m + d); for (const d of ['acid', 'lime', 'chloride']) assert.strictEqual(dry(m, d, 'ice'), 'clear', m + d); } });
test('oxygen: 10 mL with 0.5 mol/L hold 5 mmol, which give 2.5 mmol or 60 mL', () => {
  near(oxygen('volume'), 0.01 * 0.5 / 2 * 24000, 1e-9, 'volume'); near(oxygen('volume', 20), 120, 1e-9, 'twice'); near(oxygen('volume', 10, 1), 60, 1e-9, 'more powder'); assert.strictEqual(oxygen('left', 10, 1), 1, 'the catalyst is still there');
  assert.ok(K.volume({ ml: 20, c: 1 }) <= K.TUBE, 'the cylinder is big enough');
});
test('oxygen: air comes first', () => {
  const share = v => 1 - 0.79 * Math.exp(-v / 30);   // oxygen in the gas that leaves a flask with 30 mL of air, mixed well, after v mL
  assert.ok(share(5) < 0.35); assert.ok(share(18) > 0.5, 'also for the smallest amount of a practical'); assert.strictEqual(oxygen('early') + oxygen('late'), 'glowsrelights');
});
