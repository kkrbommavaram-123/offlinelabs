// The chemistry of the six benches. Run: node --test synthesis-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');

// Counts the atoms and the charges on one side of an equation
const DIGIT = '₀₁₂₃₄₅₆₇₈₉', POWER = '⁰¹²³⁴⁵⁶⁷⁸⁹', num = s => Number([...(s || '₁')].map(c => DIGIT.indexOf(c)).join('')), WEIGHT = { H: 1.008, C: 12.011, N: 14.007, O: 15.999, Na: 22.99, I: 126.904 };
function count(side) {
  const total = {}; let charge = 0;
  for (const part of side.split(' + ')) {
    const [, n, body] = part.match(/^(\d*)(.*)$/), k = Number(n || 1), sign = body.match(/([²³⁴]?)([⁺⁻])$/);
    if (sign) charge += k * (sign[1] ? POWER.indexOf(sign[1]) : 1) * (sign[2] === '⁺' ? 1 : -1);
    const read = (s, f) => {
      for (const open of [/\[([^\]]+)\]([₀-₉]*)/g, /\(([^()]+)\)([₀-₉]*)/g]) s = s.replace(open, (_, a, b) => { read(a, f * num(b)); return ''; });
      for (const [, el, m] of s.matchAll(/([A-Z][a-z]?)([₀-₉]*)/g)) total[el] = (total[el] || 0) + f * num(m);
    };
    for (const piece of body.replace(/[²³⁴]?[⁺⁻]$/, '').split('·')) { const [, m, rest] = piece.match(/^(\d*)(.*)$/); read(rest, k * Number(m || 1)); }   // water of crystallisation
  }
  return { total: Object.fromEntries(Object.entries(total).sort()), charge };
}
const balanced = eq => { const [a, b] = eq.split(' → ').map(count); assert.deepStrictEqual(a, b, eq); }, molar = f => Object.entries(count(f).total).reduce((m, [e, n]) => m + WEIGHT[e] * n, 0);

test('every equation has the same atoms on both sides', () => {
  const all = Object.values(K.EQ); all.forEach(balanced); assert.strictEqual(new Set(all).size, 13); assert.throws(() => balanced('C₆H₅CHO + CH₃COCH₃ → (C₆H₅CH=CH)₂CO + 2H₂O'));
});

test('an equation stands only where that reaction happens', () => {
  for (const sub of K.TESTS) assert.strictEqual(!!K.equation({ kind: 'pair', step: 'test', sub }), K.SUBS[sub], sub); for (const sub of K.SHELF) assert.strictEqual(!!K.equation({ kind: 'iodoform', step: 'test', sub }), K.LIQUIDS[sub], sub);
  assert.strictEqual(K.equation({ kind: 'dba', step: 'mix', ratio: 'ketone' }), K.EQ.one); assert.strictEqual(K.equation({ kind: 'dba', step: 'mix', ratio: 'two' }), K.EQ.dba); assert.strictEqual(K.equation({ kind: 'dba', step: 'melt', sample: 'pure' }), null); assert.strictEqual(K.equation({ kind: 'amide', step: 'pour', agent: 'acid' }), null);
  const eq = (kind, step, more) => K.equation(Object.assign({ kind, step }, more));
  assert.strictEqual(eq('nitro', 'nitrate', { start: 'anilide' }), K.EQ.nitro); assert.strictEqual(eq('nitro', 'nitrate', { start: 'aniline' }), null); assert.strictEqual(eq('nitro', 'melt', { powder: 'para' }), null);
  assert.strictEqual(eq('yellow', 'couple', { medium: 'ethanoate' }), K.EQ.couple); assert.strictEqual(eq('yellow', 'couple', { medium: 'hcl' }), null); assert.strictEqual(eq('yellow', 'melt', { stage: 'first' }), null); assert.strictEqual(eq('yellow', 'melt', { stage: 'warmed' }), K.EQ.turn);
});

test('molar masses follow from the formulas', () => {
  const F = { acetone: 'CH₃COCH₃', benzal: 'C₆H₅CHO', dba: '(C₆H₅CH=CH)₂CO', aniline: 'C₆H₅NH₂', anhydride: '(CH₃CO)₂O', amide: 'C₆H₅NHCOCH₃', iodine: 'I₂', iodoform: 'CHI₃', nitro: 'O₂NC₆H₄NHCOCH₃', dye: 'C₆H₅N=NC₆H₄NH₂' };
  assert.deepStrictEqual(Object.keys(F), Object.keys(K.M)); for (const k in F) assert.ok(Math.abs(molar(F[k]) - K.M[k]) < 0.06, k + ' ' + molar(F[k]));
});

test('iodoform: a CH₃CO group on carbon or hydrogen, or a CH₃CH(OH) group, and nothing else', () => {
  const FORMULA = { ethanol: 'CH₃CH(OH)H', methanol: 'CH₃OH', propan2: 'CH₃CH(OH)CH₃', propan1: 'CH₃CH₂CH₂OH', propanone: 'CH₃COCH₃', pentan2: 'CH₃COCH₂CH₂CH₃', pentan3: 'CH₃CH₂COCH₂CH₃', ethanal: 'CH₃COH' };
  assert.deepStrictEqual(Object.keys(FORMULA), K.SHELF); for (const k in FORMULA) assert.strictEqual(/^CH₃(CO|CH\(OH\))/.test(FORMULA[k]), K.LIQUIDS[k], k);
});

test('dibenzalacetone: two benzaldehydes for one propanone, and one gram of propanone gives about four of crystals', () => {
  assert.ok(Math.abs(K.needBenzal(1) - 3.654) < 0.001); assert.ok(Math.abs(K.fullDba({ m: 1 }) - 4.034) < 0.001);
  assert.deepStrictEqual(K.RATIOS.map(ratio => [...K.truths({ kind: 'dba', step: 'mix', ratio })][0]), ['oil', 'crystals', 'sticky']);
  // Organic Syntheses: from 5.8 g of propanone, 21 to 22 g of crystals are 90 to 94 %
  assert.ok(Math.abs(21 / K.fullDba({ m: 5.8 }) - 0.90) < 0.01 && Math.abs(22 / K.fullDba({ m: 5.8 }) - 0.94) < 0.01);
});

test('the melting points of the products are far enough apart to name both compounds', () => {
  const all = K.ALDS.flatMap(a => K.KETS.map(k => K.product(a, k))).sort((a, b) => a - b); assert.strictEqual(all.length, 9); all.forEach((x, i) => { if (i) assert.ok(x - all[i - 1] > 2 * 1.51, x); });
  assert.strictEqual(K.product('benzal', 'propanone'), K.value({ kind: 'dba', step: 'melt', sample: 'pure' }));
});

test('acetanilide: the right mass of anhydride is clearly enough, and the next smaller one clearly not', () => {
  K.FIRSTS.forEach((first, size) => {
    const b = { kind: 'amide', step: 'weigh', size, y: 100 }, need = first / K.M.aniline * K.M.anhydride, fit = K.fits(b), i = K.SECONDS.indexOf(fit), m = second => K.value(Object.assign({ second }, b));
    assert.ok(i > 0 && i < K.SECONDS.length - 1); assert.ok(fit - need > 0.3 && need - K.SECONDS[i - 1] > 0.3, first + ' ' + need); assert.ok(m(K.SECONDS[i - 1]) < m(fit) - 0.3); assert.strictEqual(m(fit), m(K.SECONDS[i + 1])); assert.ok(m(fit) <= K.fullAmide(b) + 0.006);
  });
});

test('iodoform: three I₂ for one CHI₃', () => { assert.ok(Math.abs(K.fullIodoform({ m: 3 * K.M.iodine }) - K.M.iodoform) < 1e-9); });

test('p-nitroacetanilide and aniline yellow: one molecule gives one, and both solids of a pair are far apart on the thermometer', () => {
  assert.ok(Math.abs(K.FULL.nitro({ m: K.M.amide }) - K.M.nitro) < 1e-9); assert.ok(Math.abs(K.FULL.yellow({ m: K.M.aniline }) - K.M.dye) < 1e-9);
  // The rearrangement keeps every atom: the first solid weighs per mole what the dye weighs
  assert.ok(Math.abs(molar('C₆H₅N=NNHC₆H₅') - K.M.dye) < 0.06);
  assert.deepStrictEqual(K.NITRO, { para: 215, ortho: 93 }); assert.deepStrictEqual(K.STAGES, { first: 98, warmed: 125 });
});
