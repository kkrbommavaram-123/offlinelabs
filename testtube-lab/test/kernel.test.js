// The chemistry of the test-tube bench, checked against the tables in NOTES.md. Run: node --test testtube-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const SALT = { NH4: 'NH4-Cl', Al: 'Al-NO3', Ca: 'Ca-NO3', Cr: 'Cr-NO3', Cu: 'Cu-SO4', Fe2: 'Fe2-SO4', Fe3: 'Fe3-Cl', Zn: 'Zn-NO3', Pb: 'Pb-NO3', Na: 'Na-NO3', K: 'K-NO3', Li: 'Li-Cl', Ba: 'Ba-NO3' };
const FEW = 4, PLENTY = 25;
const run = (salt, ...steps) => {   // steps: [bottle, drops], 'warm', 'foil', 'stand'
  const t = K.tube(salt), gas = {};
  for (const s of steps) { const g = s === 'warm' ? K.warm(t) : s === 'foil' ? K.dropFoil(t) : s === 'stand' ? (K.stand(t), {}) : K.add(t, s[0], s[1]); Object.keys(g).forEach(k => { gas[k] = (gas[k] || 0) + g[k]; }); }
  return Object.assign(K.look(t), { gas, tube: t });
};
const colours = l => l.solids.map(s => s.colour).join('+') || 'none';
const is = (l, solid, liquid, msg) => { assert.strictEqual(colours(l), solid, msg + ': solid'); if (liquid) assert.strictEqual(l.liquid, liquid, msg + ': liquid'); };

test('positive ions with sodium hydroxide and ammonia, a few drops and plenty', () => {
  const T = {   // ion: [NaOH few, NaOH plenty, plenty liquid, NH3 few, NH3 plenty, plenty liquid]
    NH4: ['none', 'none', 'colourless', 'none', 'none', 'colourless'], Al: ['white', 'none', 'colourless', 'white', 'white', 'colourless'],
    Ca: ['white', 'white', 'colourless', 'none', 'none', 'colourless'], Cr: ['greyGreen', 'none', 'darkGreen', 'greyGreen', 'greyGreen', 'colourless'],
    Cu: ['lightBlue', 'lightBlue', 'colourless', 'lightBlue', 'none', 'darkBlue'], Fe2: ['green', 'green', 'colourless', 'green', 'green', 'colourless'],
    Fe3: ['redBrown', 'redBrown', 'colourless', 'redBrown', 'redBrown', 'colourless'], Zn: ['white', 'none', 'colourless', 'white', 'none', 'colourless'],
    Pb: ['white', 'none', 'colourless', 'white', 'white', 'colourless'], Na: ['none', 'none', 'colourless', 'none', 'none', 'colourless'],
    K: ['none', 'none', 'colourless', 'none', 'none', 'colourless'], Li: ['none', 'none', 'colourless', 'none', 'none', 'colourless'], Ba: ['none', 'none', 'colourless', 'none', 'none', 'colourless']
  };
  for (const ion in T) {
    const [a, b, bl, c, d, dl] = T[ion], s = SALT[ion];
    is(run(s, ['naoh', FEW]), a, null, ion + ' few NaOH'); is(run(s, ['naoh', PLENTY]), b, bl, ion + ' plenty NaOH');
    is(run(s, ['ammonia', FEW]), c, null, ion + ' few NH3'); is(run(s, ['ammonia', PLENTY]), d, dl, ion + ' plenty NH3');
  }
  assert.ok(run(SALT.NH4, ['naoh', 6], 'warm').gas.NH3 > 0);
  assert.ok(!run(SALT.NH4, ['naoh', 6]).gas.NH3);
  assert.ok(run(SALT.Fe2, ['naoh', 6], 'stand').solids[0].brownTop && !run(SALT.Fe2, ['naoh', 6]).solids[0].brownTop);
  assert.ok(run(SALT.Ba, ['naoh', 6]).haze && !run(SALT.Ca, ['naoh', 6]).haze && !run(SALT.Ba, ['ammonia', 6]).haze);
});

test('the solid is thickest and gone at the drops in the plan', () => {
  const D = [['Al', 'naoh', 6, 10, 12], ['Zn', 'naoh', 4, 10, 12], ['Pb', 'naoh', 4, 10, 12], ['Cr', 'naoh', 6, 15, 18], ['Cu', 'ammonia', 2, 12, 16], ['Zn', 'ammonia', 2, 12, 16]];
  for (const [ion, bottle, peak, lo, hi] of D) for (const j of [0, 0.25, 0.5, 0.75, 1]) {
    const t = K.tube(SALT[ion], j), amounts = [0];
    for (let d = 1; d <= 30; d++) { K.add(t, bottle, 1); amounts.push(K.look(t).solids.reduce((a, s) => a + s.amount, 0)); }
    assert.strictEqual(amounts.indexOf(Math.max(...amounts)), peak, ion + ' ' + bottle + ' peak');
    const gone = amounts.findIndex((a, d) => d > peak && a === 0);
    assert.ok(gone >= lo && gone <= hi, `${ion} ${bottle} clears at ${gone}`);
    assert.ok(amounts.slice(gone).every(a => a === 0), 'stays clear');
  }
});

test('potassium iodide tells lead from aluminium', () => {
  is(run(SALT.Pb, ['ki', 4]), 'brightYellow', null, 'lead'); is(run(SALT.Al, ['ki', 4]), 'none', 'colourless', 'aluminium');
});

test('negative ions', () => {
  for (const m of ['Na', 'K']) {
    for (const [a, c] of [['Cl', 'white'], ['Br', 'cream'], ['I', 'yellow'], ['NO3', 'none'], ['SO4', 'none'], ['CO3', 'none'], ['SO3', 'none']]) is(run(m + '-' + a, ['hno3', 6], ['agno3', 5]), c, 'colourless', a + ' with silver nitrate');
    for (const a of ['Cl', 'Br', 'I', 'NO3', 'SO4', 'CO3', 'SO3']) is(run(m + '-' + a, ['hno3', 6], ['bano3', 5]), a === 'SO4' ? 'white' : 'none', null, a + ' with barium nitrate');
    for (const a of ['Cl', 'Br', 'I', 'NO3', 'SO4', 'CO3', 'SO3']) for (const acid of ['hcl', 'h2so4', 'hno3']) assert.strictEqual(run(m + '-' + a, [acid, 6]).gas.CO2 > 0, a === 'CO3', a + ' fizz');
    assert.strictEqual(run(m + '-SO3', ['kmno4', 3]).liquid, 'colourless'); assert.strictEqual(run(m + '-SO4', ['kmno4', 3]).liquid, 'purple');
    assert.ok(!run(m + '-SO3', ['hcl', 6]).gas.SO2, 'quiet when cold'); assert.ok(run(m + '-SO3', ['hcl', 6], 'warm').gas.SO2 > 0);
    assert.ok(run(m + '-NO3', ['naoh', 6], 'foil', 'warm').gas.NH3 > 0); assert.ok(!run(m + '-Cl', ['naoh', 6], 'foil', 'warm').gas.NH3);
  }
});

test('the wrong bottles', () => {
  is(run('Pb-NO3', ['hcl', 4]), 'white', null, 'lead chloride'); is(run('Pb-NO3', ['hcl', 4], 'warm'), 'none', null, 'lead chloride, hot');
  for (const s of ['Pb-NO3', 'Ba-Cl', 'Ca-Cl']) {
    is(run(s, ['h2so4', 4]), 'white', null, s + ' sulfuric acid'); is(run(s, ['kmno4', 3]), 'white', 'purple', s + ' manganate');
    assert.strictEqual(run(s, ['h2so4', 4]).solids[0].slight, s === 'Ca-Cl');
  }
  is(run('Cu-SO4', ['ki', 6]), 'offWhite', 'brown', 'copper and iodide'); is(run('Fe3-Cl', ['ki', 6]), 'none', 'brown', 'iron(III) and iodide');
  assert.notStrictEqual(run('Fe2-SO4', ['kmno4', 3]).liquid, 'purple'); assert.strictEqual(run('K-I', ['kmno4', 3]).liquid, 'brown');
  assert.strictEqual(run('Fe2-SO4', ['hno3', 4]).liquid, 'paleGreen'); assert.strictEqual(run('Fe2-SO4', ['hno3', 4], 'warm').liquid, 'yellowBrown');
  assert.strictEqual(run('K-Br', ['kmno4', 3]).liquid, 'purple'); assert.strictEqual(run('K-Br', ['kmno4', 3], 'warm').liquid, 'yellowOrange');
  is(run('Na-CO3', ['agno3', 5]), 'paleYellow', null, 'silver carbonate');
  is(run('Na-SO3', ['agno3', 5]), 'none', 'colourless', 'sulfite holds a little silver in solution'); is(run('Na-SO3', ['agno3', 24]), 'white', null, 'more silver stays as a solid');
  is(run('Na-CO3', ['bano3', 5]), 'white', null, 'barium carbonate'); is(run('Na-SO3', ['bano3', 5]), 'white', null, 'barium sulfite');
  is(run(null, ['agno3', 20], ['naoh', 3]), 'brown', null, 'silver oxide'); is(run(null, ['agno3', 20], ['naoh', PLENTY]), 'brown', null, 'silver oxide stays');
  is(run(null, ['agno3', 20], ['ammonia', 1]), 'brown', null, 'silver and a drop of ammonia'); is(run(null, ['agno3', 20], ['ammonia', 6]), 'none', 'colourless', 'silver in ammonia');
  for (const [a, c] of [['Cl', 'none'], ['Br', 'cream'], ['I', 'yellow']]) is(run('K-' + a, ['agno3', 5], ['ammonia', PLENTY]), c, null, a + ' in ammonia');
  is(run('Cu-SO4', ['naoh', 6], 'warm'), 'black', null, 'copper oxide');
  const lead = run('Pb-NO3', ['naoh', 14], 'foil', 'warm'); is(lead, 'darkGrey', null, 'spongy lead'); assert.ok(lead.gas.NH3 > 0);
  const bare = run('Na-Cl', ['naoh', 6], 'foil'); assert.ok(bare.gas.H2 > 0 && !bare.gas.NH3);
  const chalk = run('Ca-CO3', ['h2so4', 10]); assert.ok(chalk.gas.CO2 > 0 && chalk.gas.CO2 < 0.03 && chalk.tube.n.CO3 > 0.07, 'chalk stalls in sulfuric acid');
  assert.ok(Math.abs(run('Ca-CO3', ['hno3', 10]).gas.CO2 - 0.1) < 1e-9, 'and dissolves in nitric acid');
  is(run('Na-SO3', ['hno3', 6], 'warm', ['bano3', 5]), 'white', null, 'nitric acid turns sulfite into sulfate'); is(run('Na-SO3', ['hcl', 6], 'warm', ['bano3', 5]), 'none', null, 'hydrochloric acid does not');
  assert.ok(run('Na-SO3', ['hno3', 6], 'warm').gas.SO2 < 0.5 * run('Na-SO3', ['hcl', 6], 'warm').gas.SO2);
  is(run('Na-SO4', ['agno3', 5]), 'none', null, 'a few drops of silver nitrate on a sulfate'); is(run('Na-SO4', ['agno3', 12]), 'white', null, 'too many'); is(run('Na-SO4', ['hno3', 4], ['agno3', 12]), 'none', null, 'too many, with acid');
});

test('the mistakes give the wrong answers they should', () => {
  is(run('Na-NO3', ['hcl', 4], ['agno3', 5]), 'white', null, 'hydrochloric acid before silver nitrate'); is(run('Na-NO3', ['h2so4', 4], ['bano3', 5]), 'white', null, 'sulfuric acid before barium nitrate');
  assert.ok(run('NH4-Cl', ['naoh', 6], 'foil', 'warm').gas.NH3 > 0, 'ammonium looks like nitrate');
  assert.ok(run('Zn-CO3', ['hno3', 6], ['naoh', 20], 'foil', 'warm').gas.NH3 > 0, 'nitrate from the acid');
  const t = K.tube('NH4-NO3'); K.add(t, 'naoh', 10); for (let i = 0; i < 12; i++) K.warm(t);
  assert.ok(!K.warm(t).NH3, 'all the ammonia can be boiled off'); K.dropFoil(t); assert.ok(K.warm(t).NH3 > 0, 'and then the nitrate shows');
});

test('a precipitate and a gas can be in the same tube', () => {
  const l = run('Cu-NO3', ['naoh', 8], 'foil', 'warm'); is(l, 'black', null, 'copper(II) nitrate'); assert.ok(l.gas.NH3 > 0 && l.gas.H2 > 0);
  const f = run('Fe3-NO3', ['naoh', 12], 'foil', 'warm'); is(f, 'redBrown', null, 'iron(III) nitrate'); assert.ok(f.gas.NH3 > 0);
});

test('solids and solutions have their own colours', () => {
  assert.strictEqual(K.solidColour('Cu-CO3'), 'green'); assert.strictEqual(K.solidColour('Fe3-NO3'), 'paleViolet'); assert.strictEqual(K.solidColour('Na-Cl'), 'white');
  const liquid = s => run(s).liquid;
  assert.deepStrictEqual(['Cr-Cl', 'Cr-SO4', 'Cr-NO3', 'Cu-SO4', 'Fe2-SO4', 'Fe3-Cl', 'Zn-SO4'].map(liquid), ['green', 'violet', 'violet', 'blue', 'paleGreen', 'yellowBrown', 'colourless']);
  assert.strictEqual(run('Cr-SO4', 'warm').liquid, 'green'); assert.strictEqual(run('Cr-NO3', 'warm').liquid, 'violet');
  assert.strictEqual(run('Cu-CO3', ['hno3', 8]).liquid, 'blue');
  for (const s of K.SALTS) assert.strictEqual(run(s).solids.length > 0, K.INSOLUBLE.includes(s), s + ' in water');
});

test('every bottle with every salt has an answer, and no atom is made or lost', () => {
  const metals = ['Al', 'Ca', 'Cr', 'Cu', 'Zn', 'Ba', 'Ag', 'Pb'];
  const total = (t, m) => (t.n[m] || 0) + (m === 'Cu' ? (t.n.CuI || 0) + (t.n.CuO || 0) : 0) + (m === 'Pb' ? t.n.PbMetal || 0 : 0);
  for (const salt of K.SALTS) for (const one of Object.keys(K.BOTTLES)) for (const two of Object.keys(K.BOTTLES)) {
    const t = K.tube(salt), before = {}; metals.forEach(m => { before[m] = total(t, m); });
    const step = (b, d) => { K.add(t, b, d); metals.forEach(m => { before[m] += (K.BOTTLES[b][m] || 0) * K.DROP * d; }); };
    step(one, 5); K.warm(t); step(two, 20); K.warm(t);
    const l = K.look(t); assert.ok(l.liquid && l.solids.every(s => s.colour && s.form && s.amount > 0));
    metals.forEach(m => assert.ok(Math.abs(total(t, m) - before[m]) < 1e-6, `${salt} ${one} ${two}: ${m}`));
    Object.keys(t.n).forEach(k => assert.ok(Number.isFinite(t.n[k]) && t.n[k] >= 0, k)); assert.ok(Number.isFinite(t.base));
  }
});

test('gases: each one can be named, and no single test names them all', () => {
  const sign = g => Object.keys(K.PROBES).map(p => K.probe(p, g)).join();
  assert.strictEqual(new Set(K.GASES.map(sign)).size, K.GASES.length);
  const T = { NH3: ['redLitmus', 'blue'], CO2: ['limewater', 'milky'], Cl2: ['redLitmus', 'bleached'], H2: ['litSplint', 'pop'], O2: ['glowingSplint', 'relights'], SO2: ['manganatePaper', 'colourless'], HCl: ['ammoniaRod', 'whiteSmoke'] };
  for (const g in T) assert.strictEqual(K.probe(T[g][0], g), T[g][1]);
  // The traps: one sign shared by several gases.
  assert.deepStrictEqual(K.GASES.filter(g => K.probe('limewater', g) === 'milky'), ['CO2', 'SO2']);
  assert.deepStrictEqual(K.GASES.filter(g => K.probe('ammoniaRod', g) === 'whiteSmoke'), ['Cl2', 'SO2', 'HCl']);
});

test('flames and foods', () => {
  assert.deepStrictEqual(['Li-Cl', 'Na-Cl', 'K-Cl', 'Ca-Cl', 'Ba-Cl', 'Cu-SO4', 'Zn-SO4'].map(s => K.flame(s)), ['red', 'yellow', 'lilac', 'orangeRed', 'lightGreen', 'blueGreen', 'none']);
  assert.strictEqual(K.flame('K-Cl', true), 'yellow');
  assert.strictEqual(new Set(Object.values(K.FOODS).map(String)).size, Object.keys(K.FOODS).length, 'no two foods look the same');
  K.FOOD_TESTS.forEach((f, i) => assert.ok(Object.values(K.FOODS).some(v => v[i] === 2) && Object.values(K.FOODS).some(v => v[i] === 0), f));
  assert.strictEqual(K.food('glucose', 'sugar', false), 'blue'); assert.strictEqual(K.food('glucose', 'sugar', true), 'brickRed'); assert.strictEqual(K.food('sucrose', 'sugar', true), 'blue');
});

/* A careful student with no inside knowledge: it sees only colours, solids, gases and flames, and never the salt.
   `make` gives a fresh tube of the unknown each time. Every answer has to rest on a test, not on the colour of the salt. */
function analyse(make, burn) {
  const go = (...steps) => { const t = make(), gas = {}; for (const s of steps) { const g = s === 'warm' ? K.warm(t) : s === 'foil' ? K.dropFoil(t) : K.add(t, s[0], s[1]); Object.assign(gas, g); } return { l: K.look(t), gas, c: colours(K.look(t)) }; };
  const smells = (gas, p, want) => Object.keys(gas).some(g => K.probe(p, g) === want);
  const solid = go().l.solids.length > 0;
  const pre = solid ? [['hno3', 6]] : [];
  // The positive ion.
  let ion;
  const few = go(...pre, ['naoh', solid ? 8 : 4]), lots = go(...pre, ['naoh', 30]), nh = go(...pre, ['ammonia', 25]);
  if (few.c === 'none') ion = smells(go(...pre, ['naoh', 6], 'warm').gas, 'redLitmus', 'blue') ? 'NH4' : { red: 'Li', yellow: 'Na', lilac: 'K', lightGreen: 'Ba' }[burn()];
  else if (few.c === 'lightBlue') ion = 'Cu';
  else if (few.c === 'redBrown') ion = 'Fe3';
  else if (few.c === 'white') ion = lots.c === 'white' ? 'Ca' : nh.c === 'none' ? 'Zn' : go(...pre, ['ki', 5]).c === 'brightYellow' ? 'Pb' : 'Al';
  else ion = lots.c === 'none' ? 'Cr' : 'Fe2';
  // The negative ion.
  let other = null;
  if (smells(go(['hno3', 6]).gas, 'limewater', 'milky')) other = 'CO3';
  else if (smells(go(['hcl', 6], 'warm').gas, 'manganatePaper', 'colourless')) other = 'SO3';
  else {
    const ag = go(['hno3', 6], ['agno3', 5]).c;
    if (ag !== 'none') other = { white: 'Cl', cream: 'Br', yellow: 'I' }[ag];
    else if (go(['hno3', 6], ['bano3', 5]).c === 'white') other = 'SO4';
    else if (ion !== 'NH4' && smells(go(['naoh', 25], 'foil', 'warm').gas, 'redLitmus', 'blue')) other = 'NO3';
  }
  return ion + '-' + other;
}

test('every unknown can be named from the tests alone', () => {
  for (const salt of K.UNKNOWNS) for (const j of [0, 0.5, 1]) assert.strictEqual(analyse(() => K.tube(salt, j), () => K.flame(salt)), salt);
  assert.strictEqual(K.UNKNOWNS.length, K.SALTS.length - 1);
  assert.strictEqual(analyse(() => K.tube('NH4-NO3'), () => K.flame('NH4-NO3')), 'NH4-null', 'ammonium nitrate is left out because it cannot be proved this way');
});

test('lead chloride falls as a fine solid and comes back from hot water as needles', () => {
  const t = K.tube('Pb-NO3'), form = () => K.look(t).solids.map(s => s.id + ' ' + s.form).join();
  K.add(t, 'hcl', 5); assert.strictEqual(form(), 'PbCl2 powder'); K.warm(t); assert.strictEqual(form(), ''); K.cool(t); assert.strictEqual(form(), 'PbCl2 needles');
});
