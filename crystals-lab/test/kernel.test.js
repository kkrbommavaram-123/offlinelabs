// The chemistry of the eight benches. Run: node --test crystals-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');

// Counts the atoms and the charges on one side of an equation
const DIGIT = '₀₁₂₃₄₅₆₇₈₉', POWER = '⁰¹²³⁴⁵⁶⁷⁸⁹', num = s => Number([...(s || '₁')].map(c => DIGIT.indexOf(c)).join('')), WEIGHT = { H: 1.008, C: 12.011, N: 14.007, O: 15.999, Na: 22.99, Al: 26.98, S: 32.06, Cl: 35.45, K: 39.10, Fe: 55.85, Cu: 63.55 };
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

test('every equation has the same atoms and charges on both sides', () => {
  const all = [
    ...K.TARGETS.flatMap(target => K.WAYS.map(method => ({ kind: 'way', target, method }))), { kind: 'excess', step: 'stir' }, { kind: 'excess', step: 'heat', how: 'dry' }, { kind: 'neutral' },
    ...K.WITHS.flatMap(x => ['mix', 'acid'].map(d => ({ kind: 'precip', do: d, with: x }))), { kind: 'precip', do: 'wash', n: 1, need: 3 }, ...K.DOUBLES.flatMap(salt => ['with', 'without'].map(acid => ({ kind: 'double', salt, step: 'colour', acid }))),
    { kind: 'oxalate', step: 'mix' }, { kind: 'oxalate', step: 'dissolve', liquid: 'oxalate' }, { kind: 'oxalate', step: 'grow', place: 'light' }
  ].map(K.equation).filter(Boolean);
  all.forEach(balanced); assert.strictEqual(new Set(all).size, 20); assert.throws(() => balanced('CuSO₄·5H₂O → CuSO₄ + 4H₂O'));
});

test('molar masses follow from the formulas', () => {
  const F = { CuO: 'CuO', CuSO4: 'CuSO₄', vitriol: 'CuSO₄·5H₂O', NaCl: 'NaCl', FeSO4: 'FeSO₄·7H₂O', NH4: '(NH₄)₂SO₄', mohr: '(NH₄)₂Fe(SO₄)₂·6H₂O', K2SO4: 'K₂SO₄', Al2: 'Al₂(SO₄)₃·18H₂O', FeCl3: 'FeCl₃', oxalate: 'K₃[Fe(C₂O₄)₃]·3H₂O' };
  for (const k in F) assert.ok(Math.abs(molar(F[k]) - K.M[k]) < 0.11, k + ' ' + molar(F[k])); assert.ok(Math.abs(2 * molar('KAl(SO₄)₂·12H₂O') - K.M.alum) < 0.1);
});

test('each salt has one method that works, and each method makes two of them', () => {
  const good = ['left', 'exact', 'falls'];
  for (const s of K.TARGETS) assert.deepStrictEqual(K.WAYS.filter(m => good.includes(K.WAY[s][1][m][0])), [K.best(s)], s);
  for (const m of K.WAYS) assert.strictEqual(K.TARGETS.filter(s => K.best(s) === m).length, 2, m);
});

test('copper(II) sulfate: never more crystals than the acid or the powder allows', () => {
  for (const c of K.ACIDS) {
    const m = K.POWDERS.map(powder => K.value({ kind: 'excess', step: 'weigh', c, y: 100, powder })), top = 0.05 * c * 249.7, i = K.POWDERS.indexOf(K.least(c)); assert.ok(i > 0 && i < K.POWDERS.length - 1);
    m.forEach((x, k) => { assert.ok(x <= top + 0.006); if (k) assert.ok(k <= i ? x > m[k - 1] : x === m[k - 1]); }); assert.ok(Math.abs(m[i] - top) < 0.006);
    const need = 0.05 * c * 79.55; assert.ok(K.least(c) - need > 0.1 && need - K.POWDERS[i - 1] > 0.05, 'too close to call: ' + c);
  }
});

test('washing: clean exactly on time', () => { for (const need of K.NEEDS) for (const n of K.WASHES) assert.strictEqual([...K.truths({ kind: 'precip', do: 'wash', need, n })][0], n >= need ? 'none' : n === need - 1 ? 'solid.faint' : 'solid.white'); });

test('crystals: the smallest volume that dissolves everything gives the most, and ice gives more than a cool room', () => {
  for (const p of K.PURES) {
    const [sample, x] = p.split('-'), pure = Number(x), v = K.IMPURE[sample].volumes, at = (volume, cool) => K.back({ sample, pure, volume, cool }), best = K.volumeFor(sample, pure), i = v.indexOf(best); assert.ok(i > 0 && i < v.length - 1, p);
    assert.strictEqual(Math.max(...v.map(w => at(w, 'ice'))), at(best, 'ice'), p); for (const w of v) { assert.ok(at(w, 'ice') >= at(w, 'room') && at(w, 'ice') < K.pureMass({ sample, pure })); if (w !== best) assert.ok(at(best, 'ice') - at(w, 'ice') > 0.01, p + ' ' + w); }
  }
});

test('crystals: the samples of the teacher codes stay in their places, with the same right volume', () => {
  // [sample, first and last purity, right volume]. A code holds a place in this list. If a number of the lab must change, choose the rest so that this still holds.
  const RUNS = [['benzoic', 59, 65, 60], ['benzoic', 70, 76, 70], ['benzoic', 82, 87, 80], ['alum', 55, 61, 15], ['alum', 68, 82, 20], ['alum', 89, 90, 25], ['vitriol', 55, 58, 15], ['vitriol', 69, 78, 20], ['vitriol', 89, 90, 25]];
  const all = RUNS.flatMap(([sample, a, b, volume]) => Array.from({ length: b - a + 1 }, (_, i) => [`${sample}-${a + i}`, volume])); assert.deepStrictEqual(K.PURES.map(p => [p, K.volumeFor(p.split('-')[0], Number(p.split('-')[1]))]), all);
});

test('alum: 57 to 59 g of crystals dissolve in 100 g of water at 60 °C, about 11 g at 20 °C', () => {
  const at = t => K.holds(K.IMPURE.alum, 100, t); assert.ok(at('hot') > 57 && at('hot') < 59, at('hot')); assert.ok(at('room') > 11 && at('room') < 12, at('room')); assert.ok(at('ice') > 5 && at('ice') < 6, at('ice'));
});

test('crystals: the mass of salt and of water is the same before and after', () => {
  const x = K.IMPURE.vitriol, b = { sample: 'vitriol', pure: 74, volume: 20, cool: 'ice' }, p = K.pureMass(b), c = K.back(b), salt = x.dry * (p - c), water = 20 + (1 - x.dry) * (p - c); assert.ok(Math.abs(salt / water * 100 - x.s.ice) < 1e-9);
  assert.ok(Math.abs(K.holds(K.IMPURE.benzoic, 100, 'room') - 0.29) < 1e-9);
});

test('melting: sharp when pure, sooner and wider with another substance', () => {
  for (const a of K.SUBSTANCES) {
    const mp = K.MELT[a][0]; assert.deepStrictEqual(K.range(a, 'clean'), [mp - 1, mp]); assert.deepStrictEqual(K.range(a, a), [mp - 1, mp]);
    for (let imp = 6; imp <= 10; imp++) { const [s, e] = K.range(a, 'crude', imp); assert.ok(e <= mp - 2 && e - s > 4, a + imp); }
    for (const b of K.SUBSTANCES) if (a !== b) { const [s, e] = K.range(a, b); assert.deepStrictEqual([s, e], K.range(b, a)); assert.ok(s < Math.min(mp, K.MELT[b][0]) - 5 && s <= e, a + b + s); }
  }
  // An ideal mixture of 7 % by the slope of the melting curve: RT²/H × x
  const T = 122 + 273.15; assert.ok(Math.abs((122 - K.range('benzoic', 'crude', 7)[1]) - 8.314e-3 * T * T / 18 * 0.07) < 1);
});

test('double salts: the right mass of the second salt gives as many moles of each', () => {
  for (const salt of K.DOUBLES) for (let size = 0; size < 4; size++) {
    const d = K.DOUBLE[salt], b = { kind: 'double', step: 'weigh', salt, size, y: 100 }, need = d.first[size] / d.a * d.b, fit = K.fits(b), i = d.seconds.indexOf(fit), m = second => K.value(Object.assign({ second }, b));
    assert.ok(i > 0 && i < d.seconds.length - 1); assert.ok(fit - need > 0.1 && need - d.seconds[i - 1] > 0.3, salt + size); assert.ok(m(d.seconds[i - 1]) < m(fit) - 0.3); assert.strictEqual(m(fit), m(d.seconds[i + 1])); assert.ok(m(fit) <= d.first[size] / d.a * d.c + 0.006);
  }
});
