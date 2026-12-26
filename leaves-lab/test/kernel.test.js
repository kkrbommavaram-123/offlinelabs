// The facts behind the five benches, checked against the sources named in NOTES.md. Run: node --test leaves-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const S = K.TAB, by = (kind, look, v) => Object.keys(S[kind]).filter(of => S[kind][of][look] === v), at = (kind, of, look, x) => K.reading(Object.assign({ kind, of, look }, x));
const LOW = { up: 12, low: 13, pit: 6, v1: 56, v2: 46, v3: 3, v4: 9, s1: 80, s2: 340, s3: 230, r1: 2.6, r2: 1.1, r3: 0.12 }, HIGH = { up: 18, low: 16, pit: 8, v1: 64, v2: 50, v3: 7, v4: 13, s1: 110, s2: 400, s3: 290, r1: 3.2, r2: 1.4, r3: 0.2 };

test('every specimen has one entry for each thing to look at', () => { for (const k in S) for (const of in S[k]) { assert.deepStrictEqual(Object.keys(S[k][of]), K.LOOKS[k], k + of); assert.ok(Object.values(S[k][of]).every(Boolean), k + of); } });
test('places: only the cactus has spines, only the mangrove salt and roots that stand up, only the orchid roots in the air', () => {
  assert.deepStrictEqual([by('place', 'leaf', 'spines'), by('place', 'stem', 'pads'), by('place', 'leaf', 'salt'), by('place', 'root', 'up'), by('place', 'root', 'hang'), by('place', 'root', 'tuft'), by('place', 'root', 'mud')], [['cactus'], ['cactus'], ['mangrove'], ['mangrove'], ['orchid'], ['hyacinth'], ['lily', 'hydrilla']]);
  assert.strictEqual(new Set(Object.keys(S.place).map(of => K.name('place', of))).size, 7);
});
test('slices: thick wax in dry places, air rooms and pores on top in the lily, no pores under water', () => {
  assert.deepStrictEqual(by('cut', 'skin', 'thick'), ['oleander', 'marram', 'aloe']); assert.deepStrictEqual(by('cut', 'where', 'pits'), ['oleander']); assert.deepStrictEqual(by('cut', 'where', 'above'), ['lily']); assert.deepStrictEqual(by('cut', 'where', 'none'), ['hydrilla']); assert.deepStrictEqual(by('cut', 'inside', 'store'), ['aloe']);
});
test('pores: the numbers on 1 mm² are those of real leaves', () => {
  for (const x of [LOW, HIGH]) { const mm = (of, look) => at('pores', of, look, x) / K.FIELD, within = (v, a, b) => assert.ok(v >= a && v <= b, String(v));
    within(mm('lily', 'top'), 196, 784); within(mm('bean', 'under'), 250, 330); within(mm('bean', 'top'), 30, 50); within(mm('maize', 'top'), 50, 70); within(mm('oleander', 'under'), 110, 170); assert.deepStrictEqual([mm('lily', 'under'), mm('oleander', 'top'), mm('hydrilla', 'top'), mm('hydrilla', 'under')], [0, 0, 0, 0]); assert.strictEqual(mm('maize', 'top'), mm('maize', 'under')); }
});
test('air: every piece floats, water plants high, and the gain in mass is the volume of the air', () => {
  for (const x of [LOW, HIGH]) for (const of in S.air) { const m0 = at('air', of, 'm0', x), m1 = at('air', of, 'm1', x), share = K.share(Object.assign({ of }, x)); assert.ok(m0 < K.PIECE, of); assert.ok(Math.abs(100 * (m1 - m0) / K.PIECE - share) < 0.01, of); assert.ok(m1 >= 20 && m1 <= 20.5, of + m1); assert.strictEqual(m0 < 15, S.air[of].swim === 'high', of); }
});
test('water loss: the pond leaf loses most from each cm², but the garden bunch loses the most grams', () => {
  for (const x of [LOW, HIGH, { ...LOW, s1: 110, r1: 3.2 }, { ...HIGH, s2: 340, r2: 1.1 }]) {
    const b = of => Object.assign({ of }, x), g = of => K.start(b(of)) - K.end(b(of)); assert.ok(K.rate(b('lily')) > 1.8 * K.rate(b('bean')) && K.rate(b('bean')) > 4 * K.rate(b('oleander'))); assert.ok(g('bean') > g('lily') && g('lily') > g('oleander')); for (const of in S.loss) assert.ok(K.end(b(of)) > 0.3 * K.start(b(of)), of);
  }
  // a leaf that has closed its pores: 0.18 mg for oleander, 1.4 mg for crops (Schuster et al. 2017)
  assert.ok(LOW.r3 < 0.18 && HIGH.r3 > 0.18 && LOW.r2 < 1.4 && HIGH.r2 >= 1.4);
});
test('the numbers that are shown give back the hidden rate', () => { for (const x of [LOW, HIGH]) for (const [of, r] of [['lily', 'r1'], ['bean', 'r2'], ['oleander', 'r3']]) assert.ok(Math.abs(K.rate(Object.assign({ of }, x)) - x[r]) <= 0.0125, of); });
