// A careful student must be able to prove both ions of every salt, and only then gets all the points.
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js');
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

// The route that the lab suggests: gases, a few tests of the negative ion, then the groups down to the first solid
function route(salt) {
  const s = K.SALTS[salt], rows = [], log = (test, tester = '') => {
    const r = K.run(salt, test, tester), fit = ['anion', 'cation'].map(k => K.fits(k, test, tester, r.obs)).filter(Boolean).find(l => l.length === 1);
    rows.push({ test, tester, obs: r.obs, inf: fit ? fit[0] : 'no' });
  };
  log('dilute'); log('conc');
  for (const t of ['silver', 'barium', 'molybdate', 'calcium', 'layer', 'ring', 'starchKI', 'prusside', 'ester']) if (K.left('anion', rows).length > 1) log(t);
  if (K.left('anion', rows).length > 1) log('dilute', 'dichromate');
  log('warmNaOH');
  let done = 0;
  while (done < 6 && !K.found(s.cation, done).length && K.left('cation', rows).length > 1) log('g' + ++done);
  for (const t in K.TESTS) if (K.TESTS[t].gate && K.left('cation', rows).length > 1 && K.ready(t, s.cation, done)) log(t);
  return rows;
}
test('every salt can be proved, and the full route earns 8 points', () => {
  for (const id in K.SALTS) {
    const s = K.SALTS[id], rows = route(id), m = E.mark(id, rows, { anion: s.anion, cation: s.cation, formula: K.formula(s.cation, s.anion) });
    assert.deepStrictEqual(m.still, { anion: [s.anion], cation: [s.cation] }, id);
    assert.strictEqual(m.total, 8, id); assert.ok(m.checked.every(c => c.obs && c.inf), id);
    assert.ok(rows.length >= E.LEAST && rows.length <= 20, `${id}: ${rows.length} tests`);
  }
});
test('guessing without proof, and wrong observations, cost points', () => {
  const right = { anion: 'SO4', cation: 'Cu', formula: 'CuSO₄' }, look = { test: 'look', tester: '', obs: 'cBlue', inf: 'Cu' };
  assert.strictEqual(E.mark('CuSO4', [look], right).total, 6);   // the colour is a hint and proves nothing
  assert.strictEqual(E.mark('CuSO4', [Object.assign({}, look, { obs: 'cWhite' })], right).total, 5);
  const deep = { test: 'ammonia', tester: '', obs: 'sDeepBlue', inf: 'Cu' };
  assert.strictEqual(E.mark('CuSO4', [look, deep], right).total, 7);
  assert.strictEqual(E.mark('CuSO4', [], right).total, 5);
  assert.strictEqual(E.mark('CuSO4', [look], { anion: 'Cl', cation: 'Cu', formula: 'CuCl₂' }).total, 3);
});
test('inferences', () => {
  const inf = (salt, test, inf, tester = '') => E.inference({ test, tester, inf }, K.run(salt, test, tester));
  assert.ok(inf('CaCO3', 'dilute', 'CO3')); assert.ok(!inf('CaCO3', 'dilute', 'SO3')); assert.ok(!inf('CaCO3', 'dilute', 'no'));
  assert.ok(inf('CaCl', 'dilute', 'no')); assert.ok(!inf('CaCl', 'dilute', 'Cl'));
  assert.ok(inf('CaCO3', 'g5', 'Ca')); assert.ok(inf('CaCO3', 'g5', 'no'));
});
test('inferences follow what the student saw, and the rows before', () => {
  const row = (test, obs, inf, tester = '') => ({ test, tester, obs, inf }), none = { anion: 'Cl', cation: 'Na', formula: '' };
  const last = (salt, ...rows) => E.mark(salt, rows, none).checked[rows.length - 1];
  const ring = row('ring', 'ring', 'NO3'), silver = row('silver', 'none', 'no'), dilute = row('dilute', 'noGas', 'no');
  assert.ok(!last('CaNO3', ring).inf, 'halides and nitrite are still possible');
  assert.ok(last('CaNO3', silver, dilute, ring).inf, 'they are ruled out');
  assert.ok(!E.mark('CaNO3', [ring, silver, dilute], none).checked[0].inf, 'later rows do not count');
  assert.ok(!last('CaCl', row('silver', 'agCl', 'Cl'), row('dilute', 'noGas', 'Cl')).inf, 'no gas does not prove chloride');
});
test('the salts of each practical', () => {
  for (const id in E.PRACTICALS) {
    const list = E.PRACTICALS[id].salts, seen = new Set(), rnd = seeded(77); let last = '';
    assert.ok(list.length >= 10, id + ' ' + list.length);
    for (let n = 0; n < 4000; n++) { const s = E.draw(id, rnd, last); assert.notStrictEqual(s, last); seen.add(s); last = s; }
    assert.deepStrictEqual([...seen].sort(), [...list].sort(), id);
  }
  assert.ok(E.PRACTICALS.white.salts.every(s => K.SALTS[s].colour === 'cWhite')); assert.ok(E.PRACTICALS.colour.salts.every(s => K.SALTS[s].colour !== 'cWhite'));
});
test('the liquid: the mildest one that dissolves the salt', () => {
  assert.strictEqual(E.check('CuSO4', 'water'), null); assert.strictEqual(E.check('CuSO4', 'hcl'), 'chkEarly'); assert.strictEqual(E.check('CaCO3', 'water'), 'chkCloudy');
  assert.strictEqual(E.check('CaCO3', 'hcl'), null); assert.strictEqual(E.check('CaCO3', 'h2so4'), 'chkSulphate'); assert.strictEqual(E.check('CaCO3', ''), 'chkSolvent');
});
