// The chemistry of the benches. Sources: weigh-lab/NOTES.md. Run: node --test weigh-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const close = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what || ''} ${a} is not ${b}`);
const at = (b, n, inst) => K.reading(Object.assign({}, b, { n }), inst);

// Atoms on both sides of an equation: "2Mg + O₂ → 2MgO"
function atoms(side) {
  const total = {}, plain = side.replace(/[₀-₉]/g, d => '₀₁₂₃₄₅₆₇₈₉'.indexOf(d));
  for (const term of plain.split('+')) {
    const [, many, body] = /^\s*(\d*)(.+?)\s*$/.exec(term);
    for (const part of body.split('·')) {
      const [, inner, f] = /^(\d*)(.+)$/.exec(part), k = (Number(many) || 1) * (Number(inner) || 1);
      for (const [, el, m] of f.replace(/\((\w+)\)(\d*)/g, (x, g, r) => g.repeat(Number(r) || 1)).matchAll(/([A-Z][a-z]?)(\d*)/g)) total[el] = (total[el] || 0) + k * (Number(m) || 1);
    }
  }
  return total;
}
test('every equation has the same atoms on both sides', () => {
  const benches = [{ kind: 'flask', mix: 'soda', neck: 'open' }, { kind: 'flask', mix: 'barium', neck: 'closed' }, { kind: 'ribbon', lid: 'lift' }, { kind: 'crystal', salt: 'vitriol', flame: 'strong' }, { kind: 'drop', test: 'sulfate', liquid: 'water' }, { kind: 'drop', test: 'cobalt', liquid: 'water' }];
  for (const salt in K.SALTS) benches.push({ kind: 'crystal', salt, flame: 'gentle' });
  for (const metal in K.SWAP) benches.push({ kind: 'cup', metal }); for (const fuel in K.FUELS) benches.push({ kind: 'burner', fuel });
  for (const b of benches) { const eq = K.equation(Object.assign({ n: K.LAST[b.kind] }, b)); assert.ok(eq, JSON.stringify(b)); const [l, r] = eq.split('→'); assert.deepStrictEqual(atoms(l), Object.fromEntries(Object.entries(atoms(r)).sort((x, y) => Object.keys(atoms(l)).indexOf(x[0]) - Object.keys(atoms(l)).indexOf(y[0]))), eq); }
});

test('a closed bottle keeps its mass, and an open one loses the carbon dioxide', () => {
  const soda = { kind: 'flask', mix: 'soda', salt: 1, total: 170 }, barium = { kind: 'flask', mix: 'barium', salt: 0, total: 170 };
  assert.strictEqual(at({ ...soda, neck: 'closed' }, 0, 'mass'), at({ ...soda, neck: 'closed' }, 1, 'mass'));
  for (const neck of ['open', 'closed']) assert.strictEqual(at({ ...barium, neck }, 0, 'mass'), at({ ...barium, neck }, 1, 'mass'));
  close(at({ ...soda, neck: 'open' }, 0, 'mass') - at({ ...soda, neck: 'open' }, 1, 'mass'), 44.01 / 105.99, 0.01, '1 g of sodium carbonate gives 0.415 g of gas');
});
test('damp iron takes the oxygen and nothing else, dry iron takes nothing', () => {
  const jar = { kind: 'jar', wool: 'damp', air: 100 }; close(at(jar, 0, 'vol') - at(jar, 7, 'vol'), 20.9, 0.3); assert.strictEqual(at(jar, 6, 'vol').toFixed(1), at(jar, 7, 'vol').toFixed(1));
  for (let n = 0; n < 7; n++) assert.ok(at(jar, n + 1, 'vol') <= at(jar, n, 'vol')); assert.strictEqual(at({ ...jar, wool: 'dry' }, 7, 'vol'), 100);
});
test('crystals lose all their water, and overheated copper(II) sulfate loses more', () => {
  for (const [salt, whole] of [['vitriol', 249.7], ['epsom', 246.5], ['barium', 244.3]]) {
    const s = K.SALTS[salt], b = { kind: 'crystal', salt, flame: 'gentle', mass: 3, pot: 20 }; close(s.dry + s.x * K.M.H2O, whole, 0.2, salt);
    close(at(b, 5, 'mass'), 20 + 3 * s.dry / whole, 0.011, salt); assert.strictEqual(at(b, 4, 'mass'), at(b, 5, 'mass')); assert.strictEqual(at(b, 0, 'mass'), 20); assert.strictEqual(at(b, 1, 'mass'), 23);
  }
  const hot = { kind: 'crystal', salt: 'vitriol', flame: 'strong', mass: 3, pot: 20 }; assert.ok(at(hot, 5, 'mass') < 20 + 3 * 159.6 / 249.7 - 0.05); assert.ok(at(hot, 5, 'mass') >= 20 + 3 * 79.5 / 249.7 - 0.01, 'never lighter than copper(II) oxide');
});
test('magnesium takes up one oxygen atom for each of its own, unless smoke escapes', () => {
  const b = { kind: 'ribbon', lid: 'lift', mass: 1, pot: 20 }; close(at(b, 5, 'mass') - at(b, 1, 'mass'), 16 / 24.3, 0.011); assert.strictEqual(at(b, 4, 'mass'), at(b, 5, 'mass'));
  assert.ok(at({ ...b, lid: 'off' }, 5, 'mass') < at(b, 5, 'mass')); assert.ok(at({ ...b, lid: 'shut' }, 5, 'mass') < at(b, 5, 'mass') && at({ ...b, lid: 'shut' }, 5, 'mass') > 21);
});
test('the heats are the ones in the data books', () => {
  const ion = { Cu: 64.8, Zn: -153.9, Fe: -89.1, Mg: -466.9 }; for (const m in K.SWAP) close(K.SWAP[m], ion.Cu - ion[m], 0.3, m);
  for (const [fuel, burns] of [['methanol', 726], ['ethanol', 1367], ['propanol', 2021], ['butanol', 2676]]) assert.strictEqual(K.FUELS[fuel].burns, burns);
});
test('the rise in the cup is the one that zinc gives in a class: 49 °C in 1 mol/L', () => {
  const cup = { kind: 'cup', metal: 'Zn', c: 1, vol: 20, room: 20 }; close(at(cup, 1, 'temp') - 20, 49, 1);
  assert.ok(at({ ...cup, metal: 'Mg', c: 0.4 }, 1, 'temp') > at({ ...cup, c: 0.4 }, 1, 'temp') && at({ ...cup, c: 0.4 }, 1, 'temp') > at({ ...cup, metal: 'Fe', c: 0.4 }, 1, 'temp'));
  for (const metal in K.SWAP) assert.ok(at({ ...cup, metal, c: 0.4, vol: 50, room: 27 }, 1, 'temp') < 90, 'nothing boils');
});
test('a can of water catches a part of the heat, and less without a shield', () => {
  const b = { kind: 'burner', fuel: 'ethanol', shield: 'yes', water: 150, room: 20, lamp: 80, burnt: 1 }, rise = x => at(x, 1, 'temp') - at(x, 0, 'temp');
  close(rise(b) * 150 * 4.18 / 1000 / (1367 / 46.1), 0.58, 0.01); assert.ok(rise({ ...b, shield: 'no' }) < rise(b)); close(at(b, 0, 'mass') - at(b, 1, 'mass'), 1, 0.001);
});
test('only liquids with water turn the test colours', () => { assert.deepStrictEqual(K.WET, { water: true, lemon: true, oil: false }); });
test('the highest temperature stays in the lens, which shows 5 °C on each side', () => {
  for (const metal of Object.keys(K.SWAP)) for (const c of [0.2, 0.4, 0.5]) { const b = { kind: 'cup', metal, c, vol: 50, room: 21, n: 1 }, s = K.shown(b); assert.ok(s.top - s.temp <= 2.5 + 1e-9 && s.top > s.temp, metal + c); }
});
test('magnesium is called an oxide only when all of it has burnt', () => {
  for (const lid of ['lift', 'shut', 'off']) for (let n = 0; n <= 6; n++) assert.strictEqual(K.oxidised({ lid, n }) === 1, lid !== 'shut' && n >= (lid === 'off' ? 3 : 4), lid + n);
});
