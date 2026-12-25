// The facts behind the nine benches, checked against the books named in NOTES.md. Run: node --test animals-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const S = K.TAB, by = (kind, look, v) => Object.keys(S[kind]).filter(of => S[kind][of][look] === v);

test('every specimen has one entry for each thing to look at', () => { for (const k in S) for (const of in S[k]) { assert.deepStrictEqual(Object.keys(S[k][of]), K.LOOKS[k], k + of); assert.ok(Object.values(S[k][of]).every(Boolean), k + of); } });
test('animals without a backbone', () => {
  assert.deepStrictEqual(by('groups', 'move', 'jointed'), ['prawn', 'bee', 'silkmoth']); assert.deepStrictEqual(by('groups', 'rings', 'rings'), ['earthworm', 'leech']); assert.deepStrictEqual(by('groups', 'gut', 'nogut'), ['tapeworm']);
  assert.deepStrictEqual(by('groups', 'gut', 'one'), ['hydra', 'fluke']); assert.deepStrictEqual(by('groups', 'build', 'rays'), ['hydra', 'starfish']); assert.strictEqual(new Set(Object.values(K.GROUP)).size, 8); assert.deepStrictEqual(Object.keys(K.GROUP), Object.keys(S.groups));
});
test('animals with a backbone', () => {
  assert.deepStrictEqual(Object.keys(K.CLASS), Object.keys(S.classes)); assert.deepStrictEqual(by('classes', 'air', 'slits'), ['shark']); assert.deepStrictEqual(by('classes', 'air', 'flap'), ['rohu']);
  for (const of in K.CLASS) { const cls = K.CLASS[of]; assert.strictEqual(S.classes[of].young === 'milk', cls === 'mammal', of); assert.strictEqual(S.classes[of].pump, { gristlefish: 'c2', bonyfish: 'c2', amphibian: 'c3', reptile: 'c3part', birds: 'c4', mammal: 'c4' }[cls], of); }
});
test('teeth: the formulas in the books give 32, 42, 30, 32, 28 and 16', () => {
  assert.deepStrictEqual(Object.fromEntries(Object.keys(K.TEETH).map(of => [of, K.total(of)])), { human: 32, dog: 42, cat: 30, sheep: 32, rabbit: 28, rat: 16 });
  assert.strictEqual(K.number({ kind: 'teeth', of: 'sheep', look: 'upjaw' }), 33); assert.strictEqual(K.add('0033'), 6); assert.strictEqual(new Set(Object.values(K.TEETH).map(String)).size, 6);
});
test('fingers: bat 5, bird 3, dolphin 5, horse 1, cat 5, and a butterfly has none', () => assert.deepStrictEqual(K.FINGERS, { bat: 5, bird: 3, dolphin: 5, horse: 1, cat: 5, butterfly: 0 }));
test('a femur of 45 cm belongs to a person of about 168 cm, and is the longest bone', () => { assert.ok(Math.abs(45 * K.TIMES - 168.3) < 0.1); for (const of in K.PART) if (of !== 'femur') assert.ok(K.number({ kind: 'bones', of, femur: 45 }) < 45, of); });
test('no two specimens with different names look the same in every way', () => {
  const home = of => Object.keys(K.HOME).find(h => K.HOME[h].includes(of)), alike = (kind, a, b) => (kind === 'groups' ? K.GROUP[a] === K.GROUP[b] : kind === 'classes' ? K.CLASS[a] === K.CLASS[b] : a === b) || (kind === 'organs' && home(a) !== home(b));
  for (const kind in S) for (const a in S[kind]) for (const b in S[kind]) {
    if (!alike(kind, a, b)) assert.ok(K.LOOKS[kind].some(l => { const v = S[kind][a][l], w = S[kind][b][l]; return v !== w || (v === '#' && !['bones', 'heart'].includes(kind) && K.number({ kind, of: a, look: l }) !== K.number({ kind, of: b, look: l })); }), kind + a + b);
  }
});
test('a reading a little off still tells the same story', () => {
  for (const right of [0, 5, 10, 15, 35, 170]) for (let d = -3; d <= 3; d++) if (right + d >= 0 && K.near('angle', right + d, right)) assert.strictEqual(K.much(right + d), K.much(right), right + ' ' + d);
  assert.ok(!K.near('angle', 5, 0) && !K.near('angle', 0, 5) && K.near('angle', 113, 110) && !K.near('angle', 114, 110));
  for (const [of, wall] of [['ra', 2], ['la', 2], ['rv', 3], ['rv', 4.5], ['lv', 11], ['lv', 14]]) for (const d of [-0.25, 0, 0.25]) assert.ok(K.fits('heart', of, 'wall', wall + d), of + wall + d);
  assert.ok(!K.fits('heart', 'rv', 'wall', 2) && !K.fits('heart', 'ra', 'wall', 3) && !K.fits('heart', 'rv', 'wall', 11));
});
