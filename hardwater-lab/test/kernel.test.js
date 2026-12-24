// The science of the four benches against hand calculations and published results. Run: node --test hardwater-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a} is not ${b}`);

test('foam: harder water gives less foam with soap, and none when all the soap is bound', () => {
  const f = hard => K.foam({ wash: 'soap', hard }); for (let h = 0; h < 400; h += 20) assert.ok(f(h + 20) < f(h)); assert.strictEqual(f(400), 0); assert.strictEqual(f(K.NATURE.sea), 0);
  assert.ok(f(K.NATURE.rain) > 5 && f(K.NATURE.well) < 1.5);
});
test('foam: a detergent makes no scum and foams in every water', () => { for (const hard of Object.values(K.NATURE)) { const b = { wash: 'detergent', hard }; assert.ok(K.foam(b) > 4 && K.foam(b) < 5.5); assert.strictEqual(K.scum(b), 0); } });
test('salts: only calcium and magnesium salts give scum with soap and a solid with washing soda', () => {
  const hard = { sodiumChloride: 0, potassiumNitrate: 0, sodiumSulfate: 0, calciumChloride: 1, calciumNitrate: 1, magnesiumSulfate: 1 }; assert.deepStrictEqual(K.SHELF, Object.keys(hard));
  for (const salt of K.SHELF) { assert.strictEqual(K.look({ salt, test: 'soap' }), hard[salt] ? 'scum' : 'foam'); assert.strictEqual(K.look({ salt, test: 'soda' }), hard[salt] ? 'cloud' : 'clear'); }
  // Each negative ion is found with a metal that foams and with one that does not, so it cannot be to blame
  for (const minus of ['Chloride', 'Nitrate', 'Sulfate']) assert.deepStrictEqual(new Set(K.SHELF.filter(s => s.endsWith(minus)).map(s => hard[s])), new Set([0, 1]), minus);
});
test('soap from the burette: a straight line, near the volumes of the WJEC practical', () => {
  // 0.45 g/L of calcium sulfate: 0.45 / 136.1 × 100.1 = 331 mg/L. The teacher notes give about 15 mL for it and about 1 mL for pure water, so 0.042 mL for each mg/L.
  near(14 / (0.45 / 136.1 * 100.1 * 1000), 0.0423, 0.0002, 'mL for each mg/L'); near(K.titre(331, 1, 0.042), 15, 0.2, 'calcium sulfate');
  near(K.titre(200, 1.4, 0.04) - K.titre(100, 1.4, 0.04), K.titre(100, 1.4, 0.04) - K.titre(0, 1.4, 0.04), 1e-9, 'equal steps');
});
test('treatments: what each one leaves', () => {
  const left = how => Object.fromEntries(Object.keys(K.WATERS).map(w => [w, K.after(how, K.WATERS[w])]));
  assert.deepStrictEqual(left('none'), { temp: 240, perm: 240, both: 300 }); assert.deepStrictEqual(left('filter'), left('none'), 'a filter does nothing');
  assert.deepStrictEqual(left('boil'), { temp: 20, perm: 240, both: 160 }); for (const how of ['soda', 'resin', 'distil']) for (const v of Object.values(left(how))) assert.ok(v <= 20, how); assert.deepStrictEqual(left('distil'), { temp: 0, perm: 0, both: 0 });
  for (const w of Object.values(K.WATERS)) for (const how of K.TREAT) assert.ok(K.after(how, w) <= w.temp + w.perm);
  assert.strictEqual(K.solid({ how: 'boil', ...K.WATERS.perm }), 0, 'no crust without hydrogencarbonate'); assert.ok(K.solid({ how: 'boil', ...K.WATERS.temp }) === 220 && K.solid({ how: 'soda', ...K.WATERS.perm }) === 220);
});
test('the names follow the limits of the U.S. Geological Survey', () => { assert.deepStrictEqual([0, 60, 61, 120, 121, 180, 181, 900].map(K.level), ['low', 'low', 'middle', 'middle', 'high', 'high', 'top', 'top']); });
