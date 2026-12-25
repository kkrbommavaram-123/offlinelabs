// The facts behind the eleven benches, checked against the sources named in NOTES.md. Run: node --test flowers-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const S = K.TAB, by = (kind, look, v) => Object.keys(S[kind]).filter(of => S[kind][of][look] === v);

test('every specimen has one entry for each thing to look at', () => { for (const k in S) for (const of in S[k]) { assert.deepStrictEqual(Object.keys(S[k][of]), K.LOOKS[k], k + of); assert.ok(Object.values(S[k][of]).every(Boolean), k + of); } });
test('flower: sepals, petals, stamens and pistil from outside to inside', () => { assert.deepStrictEqual([by('parts', 'place', 'outer'), by('parts', 'place', 'second'), by('parts', 'place', 'third'), by('parts', 'place', 'centre')], [['sepal'], ['petal'], ['anther', 'filament'], ['stigma', 'style', 'ovary', 'ovule']]); assert.deepStrictEqual(by('parts', 'has', 'dust'), ['anther']); });
test('families: only the lily family is a monocot, and the formulas agree with what is seen', () => {
  assert.deepStrictEqual(by('family', 'veins', 'parallel'), ['lili']); const count = f => f.match(/A(\S+)/)[1].replace(/[()]/g, '');
  const stamens = { solan: '5', faba: '9+1', lili: '3+3', brassi: '2+4', malva: '∞' }; for (const of in stamens) assert.strictEqual(count(K.FORMULA[of]), stamens[of], of);
  assert.deepStrictEqual(Object.fromEntries(Object.keys(K.FORMULA).map(of => [of, K.FORMULA[of].match(/G\(?(\d)/)[1]])), { solan: '2', faba: '1', lili: '3', brassi: '2', malva: '5' });
  assert.deepStrictEqual(Object.fromEntries(Object.keys(K.FORMULA).map(of => [of, S.family[of].ovary])), { solan: 'thick', faba: 'one', lili: 'three', brassi: 'thin', malva: 'five' });
});
test('clusters: racemose ones have buds at the tip, cymose ones end in a flower', () => { assert.deepStrictEqual(by('inflo', 'tip', 'young'), K.RACEMOSE); assert.deepStrictEqual(by('inflo', 'axis', 'ends'), ['cyme2', 'cyme1']); assert.deepStrictEqual(by('inflo', 'stalks', 'none'), ['spike', 'head']); });
test('pollen: wind flowers have much dry pollen, night flowers smell at night', () => { assert.deepStrictEqual(by('agent', 'dust', 'clouds'), ['maize']); assert.deepStrictEqual(by('agent', 'catch', 'feather'), ['maize']); assert.deepStrictEqual(by('agent', 'sweet', 'dry'), ['maize']); assert.deepStrictEqual(by('agent', 'smell', 'nosmell'), ['maize', 'coral']); });
test('a cross is safe only with early cutting, a bag and chosen pollen, and no pollen gives no seeds', () => { for (const of in S.cross) { const r = S.cross[of], safe = r.anthers === 'shut' && r.bag === 'whole' && r.brush === 'chosen'; assert.strictEqual(K.name('cross', of) === 'purecross', safe, of); assert.strictEqual(r.pods === 'empty', r.brush === 'nobrush', of); } });
test('fruits: what opens when ripe is dry; seeds inside', () => { for (const of in S.fruit) if (S.fruit[of].opens !== 'closed') assert.strictEqual(S.fruit[of].wall, 'dry', of); assert.deepStrictEqual(by('fruit', 'opens', 'two'), ['bean']); assert.deepStrictEqual(by('fruit', 'opens', 'slits'), ['okra']); });
test('falling: a stone needs 0.64 s for 2 m, so nothing is faster than that by more than the clock shows', () => {
  const stone = Math.sqrt(2 * K.HEIGHT / 9.81); for (const of in K.FALL) assert.ok(K.FALL[of] > stone - 0.05 && K.slow(K.FALL[of]) === 0, of);
  assert.ok(Math.abs(K.HEIGHT / 5.1 - 0.39) < 0.01 && Math.abs(K.HEIGHT / 1.9 - 1.05) < 0.01);
  for (const [of, l] of [['parachute', [4.6, 5.8]], ['winged', [1.7, 2.1]]]) for (const v of l) for (const d of [-0.05, 0, 0.05]) assert.ok(K.fits('spread', of, 'drop', v + d), of + v + d);
});
test('seeds: only food stores turn blue-black, the root comes first', () => { assert.deepStrictEqual(by('seed', 'iodine', 'blue'), ['cotyledon', 'endosperm']); assert.deepStrictEqual(Object.values(K.HOME).flat().sort(), Object.keys(S.seed).sort()); assert.deepStrictEqual(by('seed', 'later', 'down'), ['radicle', 'mradicle']); });
test('seedlings: monocots have one seed leaf; those above the soil were lifted by the stem below them or by themselves', () => {
  assert.deepStrictEqual(by('sprout', 'number', 'one'), ['onion', 'maize']); assert.deepStrictEqual(by('sprout', 'leaves', 'above'), ['bean', 'castor', 'onion']); assert.deepStrictEqual(by('sprout', 'grew', 'under'), ['bean', 'castor']); assert.deepStrictEqual(by('sprout', 'grew', 'over'), ['pea']);
  for (const start of [12, 20]) for (const rate of [9, 13]) for (const of in S.sprout) { const b = { start, rate }; assert.ok(K.tall(b, of, 6) >= 9 && K.grows(b, of) > 0); assert.strictEqual(K.tall(b, of, 8) - K.tall(b, of, 6), 2 * K.grows(b, of)); }
});
test('groups: only moss, alga, fungus and lichen have no veins; only plants with flowers have fruits', () => { assert.deepStrictEqual(by('kinds', 'veins', 'noveins'), ['alga', 'fungus', 'lichen', 'moss']); assert.deepStrictEqual(by('kinds', 'make', 'fruit'), ['monocot', 'dicot']); });
test('partners: a parasite taps the other one, a lodger does not', () => { assert.deepStrictEqual(by('partner', 'host', 'weaker'), ['cuscuta', 'mistletoe']); assert.deepStrictEqual(by('partner', 'link', 'bothtubes'), ['cuscuta']); assert.deepStrictEqual(by('partner', 'host', 'same'), ['orchid']); });
test('no two specimens with different names look the same in every way', () => {
  const home = of => Object.keys(K.HOME).find(h => K.HOME[h].includes(of));
  for (const kind in S) for (const a in S[kind]) for (const b in S[kind]) if (K.name(kind, a) !== K.name(kind, b) && home(a) === home(b)) assert.ok(K.LOOKS[kind].some(l => S[kind][a][l] !== S[kind][b][l]), kind + a + b);
});
