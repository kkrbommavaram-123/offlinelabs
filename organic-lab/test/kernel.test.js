// The chemistry of the eight benches. Run: node --test organic-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const see = (sample, t) => K.see(sample, t);

// Counts the atoms and the charges on one side of an equation. R stands for a long chain, and counts as one atom.
const DIGIT = '₀₁₂₃₄₅₆₇₈₉', POWER = '⁰¹²³⁴⁵⁶⁷⁸⁹', num = s => Number([...(s || '₁')].map(c => DIGIT.indexOf(c)).join(''));
function count(side) {
  const total = {}; let charge = 0;
  for (const part of side.split(' + ')) {
    const [, n, body] = part.match(/^(\d*)(.*)$/), k = Number(n || 1), sign = body.match(/([²³⁴]?)([⁺⁻])$/);
    if (sign) charge += k * (sign[1] ? POWER.indexOf(sign[1]) : 1) * (sign[2] === '⁺' ? 1 : -1);
    const read = (s, f) => {
      for (const open of [/\[([^\]]+)\]([₀-₉]*)/g, /\(([^()]+)\)([₀-₉]*)/g]) s = s.replace(open, (_, a, b) => { read(a, f * num(b)); return ''; });
      for (const [, el, m] of s.matchAll(/([A-Z][a-z]?)([₀-₉]*)/g)) total[el] = (total[el] || 0) + f * num(m);
    };
    read(body.replace(/[²³⁴]?[⁺⁻]$/, ''), k);
  }
  return { total: Object.fromEntries(Object.entries(total).sort()), charge };
}
const balanced = eq => { const [a, b] = eq.split(' → ').map(count); assert.deepStrictEqual(a, b, eq); };
const allTubes = f => { for (const kind in K.KINDS) for (const sample of K.KINDS[kind].samples) for (const t of K.KINDS[kind].tests) f({ kind, sample, test: t }); };

test('every equation has the same atoms and charges on both sides', () => {
  let n = 0; const check = s => { const eq = K.equation(s); if (eq) { balanced(eq); n++; } };
  allTubes(check); for (const min of K.TIMES) check({ kind: 'soap', with: 'naoh', min, need: 20 }); for (const temp of K.TEMPS) check({ kind: 'dye', naph: 'naoh', temp }); balanced(K.DIAZO); balanced(K.COUPLE);
  assert.ok(n > 40, String(n));
  assert.throws(() => balanced('C₂H₅OH + 3O₂ → 2CO₂ + 2H₂O')); assert.throws(() => balanced('Ag⁺ + Cl⁻ → [AgCl]⁺'));
});

test('an equation stands only where something can be seen', () => {
  allTubes(s => { if (K.equation(s)) assert.notDeepStrictEqual(see(s.sample, s.test), ['none'], JSON.stringify(s)); });
});

test('the formulas agree with the molar masses and with the elements that are tested', () => {
  const M = { C: 12, H: 1, N: 14, O: 16 }, mass = f => Object.entries(count(f).total).reduce((a, [el, n]) => a + M[el] * n, 0);
  assert.strictEqual(mass(K.FORMULA.aniline), K.ANILINE); assert.strictEqual(mass('C₆H₅N=NC₁₀H₆OH'), K.DYE);
  for (const s in K.ELEMENTS) { const has = count(K.FORMULA[s]).total, e = K.ELEMENTS[s]; assert.strictEqual(!!has.N, e.n, s); assert.strictEqual(!!has.S, e.s, s); assert.strictEqual(['Cl', 'Br', 'I'].find(x => has[x]) || 'none', e.x, s); }
});

test('acids: litmus, carbonate, metal and oxide', () => {
  for (const a of ['ethanoicAcid', 'hcl']) { assert.deepStrictEqual(see(a, 'litmusBlue'), ['paper.red']); assert.deepStrictEqual(see(a, 'litmusRed'), ['none']); for (const t of ['bicarb', 'mg']) assert.deepStrictEqual(see(a, t), ['fizz']); assert.deepStrictEqual(see(a, 'cuo'), ['turn.blue']); }
  for (const s of ['ethanol', 'water', 'naoh', 'oil']) for (const t of ['litmusBlue', 'bicarb', 'mg', 'cuo']) assert.deepStrictEqual(see(s, t), ['none'], s + t);
  assert.deepStrictEqual(see('naoh', 'litmusRed'), ['paper.blue']); assert.deepStrictEqual(see('ethanoicAcid', 'smell'), ['smell.vinegar']); assert.deepStrictEqual(see('hcl', 'smell'), ['none']);
  assert.ok(K.force('ethanoicAcid', 'mg') < K.force('hcl', 'mg'));   // a weak acid is slower
});

test('families: only the alkene takes the colour from bromine water, and permanganate does not part it from the alkanol', () => {
  const s = K.KINDS.family.samples; assert.deepStrictEqual(s.filter(x => see(x, 'br').includes('fade.orange')), ['hexene']);
  assert.deepStrictEqual(s.filter(x => see(x, 'mno4').includes('fade.purple')), ['hexene', 'ethanol']); assert.deepStrictEqual(s.filter(x => see(x, 'bicarb').includes('fizz')), ['ethanoicAcid']);
});

test('functional groups: each test finds the right compounds', () => {
  const s = K.KINDS.groups.samples, sure = (t, k) => s.filter(x => see(x, t)[0] === k && !see(x, t).includes('none'));
  assert.deepStrictEqual(sure('ceric', 'turn.red'), ['ethanol']); assert.deepStrictEqual(sure('ferric', 'turn.violet'), ['phenol']); assert.deepStrictEqual(sure('dnp', 'solid.orange'), ['ethanal', 'benzaldehyde', 'propanone']);
  assert.deepStrictEqual(sure('tollens', 'mirror'), ['ethanal', 'benzaldehyde']); assert.deepStrictEqual(sure('fehling', 'solid.red'), ['ethanal']);   // not benzaldehyde
  assert.deepStrictEqual(sure('bicarb', 'fizz'), ['ethanoicAcid', 'benzoicAcid']); assert.deepStrictEqual(sure('azo', 'dye'), ['aniline']); assert.deepStrictEqual(sure('br', 'solid.white'), ['phenol', 'aniline']);
});

test('the nitro group: iron(II) hydroxide finds it alone, tin and zinc find the traps as well', () => {
  const s = K.KINDS.nitro.samples, found = t => s.filter(x => see(x, t)[0] !== 'none'), group = g => s.filter(x => K.GROUP[x] === g);
  assert.deepStrictEqual([...new Set(s.map(x => K.GROUP[x]))].sort(), [...K.NITRO].sort());
  assert.deepStrictEqual(found('ferrous'), group('nitro')); assert.deepStrictEqual(found('azo'), group('amine')); assert.deepStrictEqual(found('tollens'), group('aldehyde'));
  assert.deepStrictEqual(found('tin'), [...group('nitro'), ...group('amine')]); assert.deepStrictEqual(found('zinc'), [...group('nitro'), ...group('aldehyde')]);
  // The silver is a grey or black solid or a mirror, and both notes count
  for (const x of found('zinc')) assert.deepStrictEqual([...see(x, 'zinc')].sort(), ['mirror', 'solid.dark']);
  // A compound shows the same on each of the benches that has it
  for (const x of ['aniline', 'benzaldehyde']) for (const t of ['azo', 'tollens']) assert.deepStrictEqual(K.truths({ kind: 'nitro', sample: x, test: t }), K.truths({ kind: 'groups', sample: x, test: t }));
});

test('food: sucrose is found only after acid, and the biuret test only finds the protein', () => {
  const s = K.KINDS.food.samples, first = (t, k) => s.filter(x => see(x, t)[0] === k);
  assert.deepStrictEqual(first('fehling', 'solid.red'), ['glucose']); assert.deepStrictEqual(first('hydro', 'solid.red'), ['glucose', 'sucrose', 'starch']); assert.deepStrictEqual(first('iodine', 'turn.black'), ['starch']);
  assert.deepStrictEqual(first('biuret', 'turn.violet'), ['eggWhite']); assert.deepStrictEqual(first('ninhydrin', 'turn.violet'), ['eggWhite', 'glycine']); assert.deepStrictEqual(first('xantho', 'turn.orange'), ['eggWhite']); assert.deepStrictEqual(first('millon', 'solid.red'), ['eggWhite']);
});

test('elements: Prussian blue, violet, black, and the three silver solids', () => {
  assert.deepStrictEqual(see('thiourea', 'iron'), ['turn.blue']); assert.deepStrictEqual(see('thiourea', 'prusside'), ['turn.violet']); assert.deepStrictEqual(see('thiourea', 'lead'), ['solid.black']); assert.deepStrictEqual(see('thiourea', 'silver'), ['none']);
  assert.deepStrictEqual(see('chlorobenzoic', 'silver'), ['solid.white']); assert.deepStrictEqual(see('chlorobenzoic', 'ammonia'), ['solid.goes']); assert.deepStrictEqual(see('bromoacetanilide', 'ammonia'), ['solid.partly']); assert.deepStrictEqual(see('iodoform', 'ammonia'), ['solid.stays']);
  // Silver bromide may be called cream or pale yellow (Cambridge says cream, NCERT pale yellow)
  assert.ok(see('bromoacetanilide', 'silver').includes('solid.yellow')); K.KINDS.elements.tests.forEach(t => assert.deepStrictEqual(see('naphthalene', t), ['none']));
});

test('soap needs an alkali and enough time', () => {
  const at = (w, min, look) => K.soap({ with: w, min, look, need: 20 });
  assert.deepStrictEqual(at('water', 30, 'drop'), ['drop.oil']); assert.deepStrictEqual(at('water', 30, 'salt'), ['salt.oil']); assert.deepStrictEqual(at('water', 30, 'shake'), ['lather.none']);
  assert.deepStrictEqual(at('naoh', 10, 'drop'), ['drop.oil']); assert.deepStrictEqual(at('naoh', 10, 'shake'), ['lather.little']); assert.deepStrictEqual(at('naoh', 20, 'drop'), ['drop.clear']); assert.deepStrictEqual(at('naoh', 20, 'salt'), ['salt.solid']); assert.deepStrictEqual(at('naoh', 30, 'shake'), ['lather.much']);
});

test('the dye: cold and alkaline is best, and no yield is above 100 %', () => {
  const s = { m: 2, y: 80, temp: 3, naph: 'naoh', look: 'dry' };
  assert.ok(Math.abs(K.theory(2) - 5.33) < 0.005); assert.ok(Math.abs(K.dry(s) - 4.27) < 0.006); assert.ok(Math.abs(K.percent(s) - 80) < 0.2);
  const g = K.TEMPS.map(temp => K.dry(Object.assign({}, s, { temp }))); assert.ok(g[0] > g[1] && g[1] > g[2]); assert.ok(K.dry(Object.assign({}, s, { naph: 'water' })) < g[2]); assert.ok(K.weigh(Object.assign({}, s, { look: 'damp' })) > g[0]);
  for (let m = 16; m <= 24; m++) for (let y = 70; y <= 88; y++) { const p = K.percent({ m: m / 10, y }); assert.ok(Math.abs(p - y) < 0.3 && p < 100); }
  assert.deepStrictEqual(K.TEMPS.map(temp => K.dye({ temp, naph: 'naoh' })[0]), ['dye.much', 'dye.little', 'dye.tar']);
});
