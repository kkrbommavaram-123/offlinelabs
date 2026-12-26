// The chemistry of the five benches. Run: node --test columns-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');

// Counts the atoms on one side of an equation
const DIGIT = '₀₁₂₃₄₅₆₇₈₉', num = s => Number([...(s || '₁')].map(c => DIGIT.indexOf(c)).join(''));
const atoms = side => { const n = {}; for (const [, el, m] of side.matchAll(/([A-Z][a-z]?)([₀-₉]*)/g)) n[el] = (n[el] || 0) + num(m); return Object.fromEntries(Object.entries(n).sort()); };

test('the reaction has the same atoms on both sides, and the formulas are right', () => {
  const [a, b] = K.STEP.split(' → ').map(atoms); assert.deepStrictEqual(a, b); assert.deepStrictEqual(a, { C: 11, H: 16, O: 3 });
  assert.deepStrictEqual(Object.values(K.FORMULA).map(atoms), [{ C: 10, H: 8 }, { C: 8, H: 8, O: 2 }, { C: 8, H: 8, O: 1 }, { C: 13, H: 11, N: 1, O: 1 }, { C: 7, H: 8, O: 1 }, { C: 6, H: 7, N: 1 }]);
});

test('Rf lies between 0 and 1, grows with the solvent, and is one half at HALF', () => {
  for (const s of K.SUBS) { let last = 0; for (let share = 5; share <= 80; share += 5) { const r = K.rfOf(K.HALF[s], share); assert.ok(r > last && r < 1); last = r; } assert.ok(Math.abs(K.rfOf(K.HALF[s], K.HALF[s]) - 0.5) < 1e-9); }
  for (const r of [0.1, 0.3, 0.8]) assert.ok(Math.abs(K.rfOf(K.halfOf(r, 20), 20) - r) < 1e-9);
});

test('the order on silica is the one in the books: hydrocarbon, ester, ketone, amide, alcohol, amine', () => {
  assert.deepStrictEqual(K.SUBS, ['naph', 'ester', 'ketone', 'amide', 'alcohol', 'aniline']);
  // JEE Main, 7 January 2020: benzanilide, aniline and acetophenone on silica, hexane and ethyl acetate 20:80
  const at = s => K.volume(s, 20, 80); assert.ok(at('ketone') < at('amide') && at('amide') < at('aniline'));
  // Books disagree about alcohols and amines, and an amide lies close to an alcohol. They never stand in one mixture.
  for (const x of K.TRIOS) { assert.deepStrictEqual(K.inOrder(x), x); assert.ok(!(x.includes('alcohol') && (x.includes('aniline') || x.includes('amide'))), x.join()); }
});

test('a column: volume = V0 / Rf, everything comes out before the paper ends, and the peaks do not touch', () => {
  for (let hold = 16; hold <= 24; hold += 0.5) for (const X of K.TRIOS) {
    const v = X.map(s => K.volume(s, hold, K.SHARE)), wide = x => 2.2 * x / Math.sqrt(K.PLATES); X.forEach((s, i) => assert.ok(Math.abs(hold / v[i] - K.rfOf(K.HALF[s], K.SHARE)) < 0.01));
    assert.ok(v[0] > hold && v[2] + wide(v[2]) < K.LONGEST, `${X} ${hold}`); for (const i of [0, 1]) assert.ok(v[i] + wide(v[i]) < v[i + 1] - wide(v[i + 1]), `${X} ${hold}`);
  }
  assert.strictEqual(K.comes({ kind: 'order', run: 'blank', hold: 17.5 }), 17.5);
});

test('tablets: the published Rf values, and spots that are far enough apart', () => {
  assert.deepStrictEqual(K.PILLS, { caffeine: 0.08, paracetamol: 0.24, aspirin: 0.45, ibuprofen: 0.60 });
  for (const [a, b] of K.PAIRS) assert.ok(K.PILLS[b] - K.PILLS[a] > 0.15);
  const b = { kind: 'tablet', X: ['caffeine', 'aspirin'], front: 80, read: 'high' }; assert.strictEqual(K.value(b), 36); assert.ok(!K.seenOn(Object.assign({ lamp: 'day' }, b)) && K.seenOn(Object.assign({ lamp: 'uv' }, b)) && K.seenOn(Object.assign({ lamp: 'iodine' }, b)));
});

test('exactly one mix gives the lower spot an Rf from 0.2 to 0.35', () => {
  for (const best of K.BEST) for (let rf = 24; rf <= 31; rf++) for (const gap of [0.28, 0.32, 0.36]) {
    const b = { best, rf: rf / 100, gap }, fits = K.SHARES.filter(s => { const r = K.rfIn(b, s, 'low'); return r > K.GOOD[0] - 0.02 && r < K.GOOD[1] + 0.02; }); assert.deepStrictEqual(fits, [best], JSON.stringify(b));
    assert.ok(Math.abs(K.rfIn(b, best, 'low') - rf / 100) < 1e-9); assert.ok(K.rfIn(b, best, 'high') - rf / 100 > 0.2);
  }
});

test('ten tubes: all the substance is there, one tube holds both, and pure tubes stand on both sides', () => {
  for (const load of K.LOADS) for (const hold of K.COLUMNS) {
    const b = { load, hold }, sum = K.TUBES.reduce((a, t) => a + K.parts(b, t)[0] + K.parts(b, t)[1], 0); assert.ok(Math.abs(sum - K.LOAD) < 0.7, `${load} ${hold} ${sum}`);
    const said = K.TUBES.map(t => K.holds(b, t)).filter(k => k !== 'tube.none'), order = ['tube.top', 'tube.both', 'tube.low']; assert.deepStrictEqual(said, said.slice().sort((x, y) => order.indexOf(x) - order.indexOf(y)));
    assert.strictEqual(said.filter(k => k === 'tube.both').length, 1); assert.ok(K.pure(b, 0).length >= 1 && K.pure(b, 1).length >= 2, `${load} ${hold}`);
    // No spot is so weak that a student could argue about it
    for (const t of K.TUBES) K.parts(b, t).forEach(m => assert.ok(m < K.FEW * 0.9 || m > K.FEW * 1.1, `${load} ${hold} ${t}: ${m}`));
  }
});

test('the reaction: the starting material fades and is gone on the right plate', () => {
  for (const done of K.DONE) { const said = K.TIMES.map(time => K.lane({ kind: 'watch', done, time })); assert.deepStrictEqual(said, K.TIMES.map(t => (t === 0 ? 'lane.top' : t < done ? 'lane.both' : 'lane.low'))); assert.ok(!K.there({ kind: 'watch', done, time: 0, read: 'low' }) && !K.there({ kind: 'watch', done, time: done, read: 'high' }) && K.there({ kind: 'watch', done, time: done - 5, read: 'high' })); }
  for (let share = 25; share <= 40; share++) { const b = { kind: 'watch', share }; assert.ok(K.rf(b, 'high') - K.rf(b, 'low') > 0.25); }
});

test('the equation under the bench uses the numbers that the bench shows', () => {
  assert.strictEqual(K.equation({ kind: 'tablet', X: ['caffeine', 'aspirin'], front: 80, read: 'high', lamp: 'uv' }), 'Rf = 36.0 mm ÷ 80.0 mm = 0.45'); assert.strictEqual(K.equation({ kind: 'tablet', X: ['caffeine', 'aspirin'], front: 80, read: 'high', lamp: 'day' }), null);
  assert.strictEqual(K.equation({ kind: 'order', run: 'blank', hold: 20 }), null); assert.match(K.equation({ kind: 'order', run: 'ketone', hold: 20 }), /^Rf = 20\.0 mL ÷ 37\.4 mL = 0\.53$/);
});

test('the puzzle "Three peaks, please": only in the best mix do the three peaks stay apart down to the base line', () => {
  // How high two neighbours cross, as a part of the whole height of a peak
  const cross = (a, b) => Math.exp(-Math.pow((b - a) * Math.sqrt(K.PLATES) / (a + b), 2) / 2), X = K.inOrder(K.TRIOS[3]);
  const worst = share => { const v = X.map(s => K.volume(s, 20, share)); return v[2] > K.LONGEST ? 1 : Math.max(cross(v[0], v[1]), cross(v[1], v[2])); };
  assert.ok(worst(20) < 0.005, 'the feet of two peaks touch'); for (const share of K.SHARES) if (share !== 20) assert.ok(worst(share) > 0.2, share + ' % would be a second answer');
});

test('a tube without a spot can still hold a little, and the text says so', () => {
  const b = { kind: 'tubes', load: 120, hold: 18, tube: 7 }, none = K.COLUMNS.flatMap(hold => K.TUBES.map(tube => ({ ...b, hold, tube }))).filter(b => K.holds(b, b.tube) === 'tube.none');
  assert.ok(none.some(b => K.mass(b, b.tube) > 0)); assert.match(require('../src/strings.json').en['why.tube.none'], /too little/);
});
