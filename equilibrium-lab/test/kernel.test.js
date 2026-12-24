// The science of the five benches against hand calculations and published results. Run: node --test equilibrium-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const near = (a, b, share, what) => assert.ok(Math.abs(a / b - 1) <= share, `${what}: ${a} is not ${b}`);

test('iron thiocyanate: the equilibrium law holds in every tube, and nothing is lost', () => {
  // By hand: 1 mmol/L of each ion gives 0.109 mmol/L of the red ion, because 0.000109 / 0.000891² = 138
  near(K.complex(1, 1), 0.1094, 0.002, 'red ion'); for (const [f, s] of [[1, 1], [3, 1], [1, 3], [0.2, 5]]) { const x = K.complex(f, s); assert.ok(x > 0 && x < Math.min(f, s)); near(x / ((f - x) * (s - x)), 0.138, 1e-9, 'K'); }
  near(K.complex(3, 1), K.complex(1, 3), 1e-12, 'iron and thiocyanate do the same');
});
test('iron thiocyanate: what the eye sees', () => {
  const look = (tube, add) => K.reading({ kind: 'red', tube, add }); const want = { red: ['darker', 'darker', 'solid', 'same'], iron: ['same', 'turns', 'solid', 'same'], thio: ['turns', 'same', 'same', 'same'] };
  for (const tube of K.TUBES) assert.deepStrictEqual(K.BOTTLES.map(add => look(tube, add)), want[tube], tube);
  // No two bottles do the same in all three tubes
  assert.strictEqual(new Set(K.BOTTLES.map(add => K.TUBES.map(tube => look(tube, add)).join())).size, 4);
});
test('cobalt: heat and acid make it blue, ice and water make it pink', () => {
  const v = (t, add = 'none') => K.blue({ t, add }); for (let t = 0; t < 80; t += 5) assert.ok(v(t + 5) > v(t)); assert.ok(v(0) < 2 && v(80) > 9);
  for (const t of [0, 20, 40, 80]) { assert.ok(v(t, 'acid') > v(t) && v(t, 'water') < v(t)); } assert.ok(v(20, 'acid') - v(20) > 3 && v(20) - v(20, 'water') > 2);
  // Van 't Hoff by hand: ln(K2/K1) = 50000 / 8.314 × (1/293.15 − 1/313.15) = 1.310, so 3.71 times
  near(K.ratio({ t: 40, add: 'none' }) / K.ratio({ t: 20, add: 'none' }), 3.707, 0.002, '20 to 40 °C');
});
test('pH: weak acid, weak base and buffers as in the textbook', () => {
  const pH = (liquid, solid, g, c = 0.1) => K.pH({ liquid, solid, g, c }), at = (a, b, what) => assert.ok(Math.abs(a - b) < 0.015, `${what}: ${a} is not ${b}`);
  at(pH('acid', 'salt', 0), 2.88, 'ethanoic acid'); at(pH('base', 'salt', 0), 11.12, 'ammonia');
  // pH = pKa + log(salt / acid): 1 g of sodium ethanoate in 50 mL is 0.244 mol/L, 1 g of ammonium chloride is 0.374 mol/L
  at(pH('acid', 'ethanoate', 1), 4.757 + Math.log10(0.2439 / 0.1), 'acid buffer'); at(pH('base', 'ammonium', 1), 9.25 + Math.log10(0.1 / 0.3738), 'base buffer');
  for (const l of ['acid', 'base']) for (const g of [1, 2, 3]) assert.strictEqual(pH(l, 'salt', g), pH(l, 'salt', 0), 'common salt changes nothing');
});
test('pH: only the common ion makes a change that can be seen', () => {
  for (let c = 0.05; c < 0.201; c += 0.05) for (const g of [1, 2, 3]) { const d = (liquid, solid) => K.pH({ liquid, solid, g, c }) - K.pH({ liquid, solid, g: 0, c }); assert.ok(d('acid', 'ethanoate') > 1.5 && d('base', 'ammonium') < -1); assert.ok(Math.abs(d('acid', 'ammonium')) < 0.005 && Math.abs(d('base', 'ethanoate')) < 0.005); }
});
test('ester: two thirds react when K is 4, and both sides reach the same tube', () => {
  const F = K.FLASKS; near(K.made(F.one, 4, Infinity), 80 / 3, 1e-9, 'one to one'); near(K.acidLeft(F.three, 4, Infinity), 40 / 3, 1e-9, 'from the ester');
  for (const k of [2.4, 3.3, 4, 5]) for (const f of ['one', 'two', 'three']) {
    const x = K.made(F[f], k, Infinity), { a, b, e, w } = F[f]; near((e + x) * (w + x) / ((a - x) * (b - x)), k, 1e-9, f + ' K');
    // The same by small steps: rate = speed × (acid × alcohol − ester × water / K)
    let y = 0; const dt = 0.0005; for (let t = 0; t < 1 - dt / 2; t += dt) y += dt * 1.1 / 40 * ((a - y) * (b - y) - (e + y) * (w + y) / k); near(K.made(F[f], k, 1), y, 0.002, f + ' after a day');
    assert.ok(Math.abs(K.made(F[f], k, 0)) < 1e-9); assert.ok(Math.abs(K.acidLeft(F[f], k, 7) - K.acidLeft(F[f], k, Infinity)) < 0.05, f + ' has settled in a week');
  }
  assert.strictEqual(K.titre({ flask: 'blank', blank: 1.5, k: 4, day: 7 }), 1.5); near(K.titre({ flask: 'one', blank: 1.5, k: 4, day: 0 }), 41.5, 1e-9, 'first day'); assert.ok(5 + 40 < 50, 'one filling of the burette is enough');
});
test('five changes: three can be undone', () => { assert.deepStrictEqual(Object.keys(K.CHANGES).filter(K.undone), ['copper', 'chromate', 'ammonium']); for (const x in K.CHANGES) K.CHANGES[x].forEach(v => assert.ok(K.LOOKS.colour.includes(v))); });
