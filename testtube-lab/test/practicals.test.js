// The three practicals and their marking. Run: node --test testtube-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js');
function seeded(a) { return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; }
// A row as the lab writes it: `say` is what the student picked; by default, the most telling true thing.
const row = (exam, u, acts, say) => { const { salt, j } = exam.h[u], set = E.truths(salt, acts, j), truth = E.best(set, acts), s = say || truth; return { u, acts, say: s, ok: E.agrees(set, s), truth }; };
const begin = (id, salts) => { const h = {}; salts.forEach((salt, i) => { h[E.LETTERS[i]] = { salt, j: 0.5 }; }); return { id, h, rows: [], answers: {} }; };
const C = { alkali: [['naoh', 4]], plenty: [['naoh', 24]], nh3: [['ammonia', 24]], ki: [['ki', 5]], warm: [['naoh', 6], ['warm'], ['hold', 'redLitmus']], flame: [['flame', false]] };
const FOOD = { starch: [['iodine', 4]], sugar: [['benedict', 5], ['warm']], protein: [['biuret', 5]], fat: [['ethanol', 6], ['shake'], ['water', 5]], vitaminC: [['dcpip', 3]] };
const A = { acid: [['hno3', 6], ['hold', 'limewater']], so2: [['hcl', 6], ['warm'], ['hold', 'manganatePaper']], silver: [['hno3', 6], ['agno3', 5]], barium: [['hno3', 6], ['bano3', 5]], nitrate: [['naoh', 24], ['foil'], ['warm'], ['hold', 'redLitmus']] };

test('three unknowns are always different, soluble and on the shelf', () => {
  for (const id of ['positive', 'negative']) {
    const met = new Set();
    for (let s = 1; s < 400; s++) {
      const h = E.PRACTICALS[id].make(seeded(s * 7919)), salts = Object.values(h).map(x => x.salt), ions = salts.map(E.half[E.PRACTICALS[id].ask[0]]);
      assert.deepStrictEqual(Object.keys(h), ['A', 'B', 'C']); assert.strictEqual(new Set(ions).size, 3);
      salts.forEach(x => { assert.ok(K.SALTS.includes(x) && !K.INSOLUBLE.includes(x), x); }); ions.forEach(x => met.add(x));
    }
    assert.deepStrictEqual([...met].sort(), Object.values(E.PRACTICALS[id].list)[0].slice().sort(), 'every ion comes up');
  }
});

test('what a tube shows, in the words a student can pick', () => {
  const says = (salt, acts, k) => assert.ok(E.truths(salt, acts, 0.5).has(k), `${salt} ${JSON.stringify(acts)}: ${k} not in ${[...E.truths(salt, acts, 0.5)]}`);
  says('Al-NO3', C.alkali, 'solid.white'); says('Al-NO3', C.plenty, 'gone.colourless'); says('Cu-SO4', C.nh3, 'gone.darkBlue'); says('Cr-Cl', C.plenty, 'gone.darkGreen'); says('Cr-Cl', C.alkali, 'solid.green');
  says('NH4-Cl', C.alkali, 'none'); says('NH4-Cl', C.warm, 'sign.redLitmus.blue'); says('Na-Cl', C.warm, 'none'); says('Ba-Cl', C.alkali, 'haze'); says('Pb-NO3', C.ki, 'solid.brightYellow');
  says('Na-CO3', [['hno3', 4]], 'fizz'); says('Na-CO3', A.acid, 'sign.limewater.milky'); says('Na-SO3', [['kmno4', 3]], 'purple.gone'); says('Na-SO4', [['kmno4', 3]], 'purple.stays'); says('K-I', [['kmno4', 3]], 'liquid.brown');
  says('Na-NO3', A.nitrate, 'sign.redLitmus.blue'); says('Na-SO4', A.barium, 'solid.white'); says('Na-NO3', A.barium, 'none'); says('K-Cl', C.flame, 'flame.lilac'); says('K-Cl', [['flame', true]], 'flame.yellow');
  assert.ok(!E.truths('Al-NO3', C.alkali, 0.5).has('none') && !E.truths('Al-NO3', C.plenty, 0.5).has('solid.white'));
  says('Pb-NO3', [['hcl', 5], ['warm']], 'gone.colourless'); says('Pb-NO3', [['hcl', 5], ['warm']], 'solid.white');   // hot, and then cold again
  // everything true can be picked, and every pick can be true
  const met = new Set();
  for (const s of K.SALTS) for (const acts of [...Object.values(C), ...Object.values(A), [['kmno4', 3]], [['naoh', 6], ['warm']], [['naoh', 14], ['foil'], ['warm']], [['naoh', 6], ['foil'], ['hold', 'litSplint']], [['agno3', 5]], [['hcl', 6], ['hold', 'blueLitmus']], [['hcl', 6], ['warm'], ['hold', 'blueLitmus']], [['hcl', 6], ['warm'], ['hold', 'ammoniaRod']], [['hcl', 6], ['hold', 'litSplint']], [['agno3', 20], ['naoh', 6]], [['naoh', 6], ['hcl', 12]]]) E.truths(s, acts, 0.5).forEach(k => met.add(k));
  for (const g of K.GASES) for (const p in K.PROBES) E.truths('gas-' + g, [['start'], ['hold', p]], 0.5).forEach(k => met.add(k));
  for (const x of Object.keys(K.FOODS)) for (const acts of Object.values(FOOD)) E.truths('food-' + x, acts, 0.5).forEach(k => met.add(k));
  const odd = [...met].filter(k => !E.ALL.includes(k) && !/^(none\.last|gone\.(brown|purple|yellowOrange))$/.test(k)); assert.deepStrictEqual(odd, []);
  assert.deepStrictEqual(E.ALL.filter(k => !met.has(k)), []);
});

test('a careful student proves every ion', () => {
  for (const c of E.POSITIVE) for (const a of K.SHELF[c].filter(x => x !== 'CO3')) {
    const x = begin('positive', [c + '-' + a]); x.rows = Object.keys(C).filter(k => k !== 'flame').map(k => row(x, 'A', C[k])); x.answers.Ac = c;
    const m = E.mark(x).marks[0]; assert.ok(m.right && m.proved, `${c}-${a} still fits ${m.also}`);
  }
  for (const a of E.NEGATIVE) {
    const x = begin('negative', ['Na-' + a]); x.rows = Object.values(A).map(q => row(x, 'A', q)); x.answers.Aa = a;
    const m = E.mark(x).marks[0]; assert.ok(m.right && m.proved, `${a} still fits ${m.also}`);
  }
  for (const s of K.UNKNOWNS) {
    const x = begin('salt', [s]), pre = K.INSOLUBLE.includes(s) ? [['hno3', 8]] : [];
    x.rows = Object.values(C).map(q => row(x, 'A', q[0][0] === 'flame' ? q : pre.concat(q))).concat(Object.values(A).map(q => row(x, 'A', q))); [x.answers.Ac, x.answers.Aa] = s.split('-');
    E.mark(x).marks.forEach(m => assert.ok(m.right && m.proved, `${s} ${m.part} still fits ${m.also}`));
  }
});

test('a lucky guess is not proof, and the lab names the test that was missing', () => {
  const x = begin('positive', ['Al-NO3']); x.answers.Ac = 'Al';
  const now = () => { const m = E.mark(x).marks[0]; return [m.right, m.proved, m.also.slice().sort().join(), m.help]; };
  assert.deepStrictEqual(now().slice(0, 3), [true, false, 'Ca,Cr,Cu,Fe2,Fe3,NH4,Pb,Zn']);
  x.rows.push(row(x, 'A', C.alkali)); assert.deepStrictEqual(now().slice(0, 3), [true, false, 'Ca,Pb,Zn']);
  x.rows.push(row(x, 'A', C.plenty)); assert.deepStrictEqual(now().slice(0, 3), [true, false, 'Pb,Zn']);
  x.rows.push(row(x, 'A', C.nh3)); assert.deepStrictEqual(now(), [true, false, 'Pb', 'ki']);
  x.rows.push(row(x, 'A', C.ki)); assert.deepStrictEqual(now(), [true, true, '', null]);
});

test('the suggested test always parts the true ion from the one that was chosen', () => {
  const look = (s, h) => [...E.truths(s, E.HELP[h], 0.5)].sort().join();
  for (const [id, salts, part] of [['positive', E.POSITIVE.map(c => c + '-' + (K.SHELF[c].includes('NO3') && c !== 'NH4' ? 'NO3' : K.SHELF[c][0])), 'c'], ['negative', E.NEGATIVE.map(a => 'Na-' + a), 'a']]) for (const s of salts) for (const w of salts) if (s !== w) {
    const x = begin(id, [s]); x.answers['A' + part] = E.half[part](w); const m = E.mark(x).marks[0];
    assert.ok(m.help && look(s, m.help) !== look(w, m.help), `${s} taken for ${w}: ${m.help}`);
  }
  const x = begin('negative', ['Na-Br']); x.answers.Aa = 'I'; assert.strictEqual(E.mark(x).marks[0].help, 'silver');
  for (const s of K.UNKNOWNS) {   // in "Find the salt": following the advice again and again ends in proof
    const x = begin('salt', [s]); [x.answers.Ac, x.answers.Aa] = s.split('-'); let n = 0;
    for (let m; (m = E.mark(x).marks.find(q => !q.proved)); n++) { assert.ok(m.help && n < 12, `${s}: no advice, ${m.part} still fits ${m.also}`); x.rows.push(row(x, 'A', (m.dissolve ? [['hno3', 8]] : []).concat(E.HELP[m.help]))); }
    assert.strictEqual(K.INSOLUBLE.includes(s) && E.solidFirst('c', s, 'naoh'), K.INSOLUBLE.includes(s));
  }
});

test('a wrong observation proves nothing', () => {
  const x = begin('negative', ['Na-Br']); x.answers.Aa = 'Cl'; x.rows = [row(x, 'A', A.silver, 'solid.white')];
  assert.strictEqual(x.rows[0].ok, false); assert.strictEqual(x.rows[0].truth, 'solid.cream');
  const m = E.mark(x).marks[0]; assert.ok(!m.right && !m.proved && m.also.length === 6);
});

test('the true salt is never ruled out, whatever is done to it', () => {
  const acts = [...Object.values(C), ...Object.values(A), [['agno3', 5]], [['hcl', 3], ['agno3', 4]], [['kmno4', 4], ['warm']]];
  for (const s of K.UNKNOWNS) for (const j of [0, 0.4, 1]) { const x = begin('salt', [s]); x.h.A.j = j; x.rows = acts.map(q => row(x, 'A', q)); assert.ok(x.rows.every(r => r.ok), s); assert.ok(E.fitting('salt', s, x.rows, j).includes(s)); }
});

test('slips are found and explained', () => {
  const slip = (id, salt, acts, say) => { const x = begin(id, [salt]); x.rows = [row(x, 'A', acts, say)]; return E.mark(x).notes; };
  assert.deepStrictEqual(slip('negative', 'Na-NO3', [['hcl', 4], ['agno3', 4]]), ['slip.hcl']);
  assert.deepStrictEqual(slip('negative', 'Na-NO3', [['h2so4', 4], ['bano3', 4]]), ['slip.h2so4']);
  assert.deepStrictEqual(slip('negative', 'Na-CO3', [['agno3', 4]]), ['slip.noAcid']); assert.deepStrictEqual(slip('negative', 'Na-Cl', [['agno3', 4]]), []);
  assert.deepStrictEqual(slip('negative', 'Na-SO3', [['bano3', 4]]), ['slip.noAcid']);
  assert.deepStrictEqual(slip('salt', 'Zn-CO3', [['hno3', 6], ['naoh', 24], ['foil'], ['warm'], ['hold', 'redLitmus']]), ['slip.nitric']);
  assert.deepStrictEqual(slip('salt', 'NH4-Cl', A.nitrate), ['slip.ammonium']); assert.deepStrictEqual(slip('salt', 'Fe2-SO4', [['kmno4', 3]]), ['slip.manganate']);
  assert.deepStrictEqual(slip('positive', 'Zn-Cl', C.plenty, 'none'), ['slip.fast']); assert.deepStrictEqual(slip('salt', 'K-Cl', [['flame', true]]), ['slip.wire']);
});

test('choosing the bottles', () => {
  assert.strictEqual(E.missing('positive', ['naoh']), 'cfg.twoAlkalis'); assert.strictEqual(E.missing('positive', ['naoh', 'ammonia']), 'cfg.noLead');
  for (const b of ['ki', 'hcl', 'h2so4']) { assert.strictEqual(E.missing('positive', ['naoh', 'ammonia', b]), null); assert.notDeepStrictEqual([...E.truths('Pb-NO3', [[b, 5]], 0.5)], [...E.truths('Al-NO3', [[b, 5]], 0.5)]); }
  assert.strictEqual(E.missing('negative', ['agno3', 'hcl']), 'cfg.wrongAcid'); assert.strictEqual(E.missing('negative', ['agno3']), 'cfg.noAcid');
  for (const id of ['positive', 'negative']) assert.strictEqual(E.missing(id, E.KIT[id]), null);
  K.UNKNOWNS.forEach(s => assert.ok(E.COLOURS.includes(K.solidColour(s)), s));
});

test('flames: four different metals, and a dirty wire hides potassium', () => {
  const met = new Set();
  for (let i = 1; i < 300; i++) { const h = E.PRACTICALS.flame.make(seeded(i * 7919)), c = Object.values(h).map(x => E.half.c(x.salt)); assert.strictEqual(new Set(c).size, 4); assert.deepStrictEqual(Object.keys(h), ['A', 'B', 'C', 'D']); c.forEach(x => met.add(x)); }
  assert.strictEqual(met.size, 6);
  for (const c of E.COLOURED) { const x = begin('flame', [c + '-Cl']); x.answers.Ac = c; let m = E.mark(x).marks[0]; assert.ok(m.right && !m.proved && m.help === 'flame'); x.rows = [row(x, 'A', C.flame)]; m = E.mark(x).marks[0]; assert.ok(m.right && m.proved, c); }
  const x = begin('flame', ['K-Cl']); x.answers.Ac = 'Na'; x.rows = [row(x, 'A', [['flame', true]], 'flame.yellow')]; const m = E.mark(x);
  assert.ok(x.rows[0].ok && !m.marks[0].right && m.marks[0].also.includes('Na')); assert.deepStrictEqual(m.notes, ['slip.wire']);
});

test('gases: any kit that passes can name all seven, and no label gives a gas away', () => {
  const all = Object.keys(K.PROBES), sign = (g, kit) => kit.map(p => K.probe(p, g)).join(); let passed = 0;
  for (let n = 0; n < 1 << all.length; n++) {
    const kit = all.filter((p, i) => n >> i & 1), why = E.missing('gas', kit), apart = new Set(K.GASES.map(g => sign(g, kit))).size === 7;
    if (!why) { passed++; assert.ok(apart, kit.join()); }
  }
  assert.ok(passed > 1 && !E.missing('gas', E.KIT.gas));
  for (const how of Object.values(K.MAKERS)) assert.ok(Object.values(K.MAKERS).filter(x => x === how).length > 1);
  for (const g of K.GASES) {
    const x = begin('gas', ['gas-' + g]); x.answers.Ag = g; let n = 0;
    assert.ok([...E.truths('gas-' + g, [['hold', 'redLitmus']], 0.5)].join() === 'none', 'nothing before the tube is started');
    for (let m; !(m = E.mark(x).marks[0]).proved; n++) { assert.ok(m.help && n < 4, `${g} still fits ${m.also}`); x.rows.push(row(x, 'A', E.HELP[m.help])); }
    for (const w of K.GASES) if (w !== g) { const y = begin('gas', ['gas-' + g]); y.answers.Ag = w; const h = E.mark(y).marks[0].help; assert.notStrictEqual(K.probe(h, g), K.probe(h, w), `${g} taken for ${w}`); }
  }
  const lime = begin('gas', ['gas-SO2']); lime.answers.Ag = 'CO2'; lime.rows = [row(lime, 'A', E.HELP.limewater)]; const m = E.mark(lime);
  assert.ok(m.marks[0].also.includes('CO2') && !m.marks[0].right); assert.deepStrictEqual(m.notes, ['slip.limewater']);
  const cl = begin('gas', ['gas-Cl2']); cl.answers.Ag = 'HCl'; cl.rows = [row(cl, 'A', E.HELP.ammoniaRod)]; assert.deepStrictEqual(E.mark(cl).notes, ['slip.smoke']);
});

test('foods: each nutrient is proved by its own test and no other', () => {
  const met = new Set();
  for (let i = 1; i < 400; i++) { const f = Object.values(E.PRACTICALS.food.make(seeded(i * 7919))).map(x => x.salt); assert.strictEqual(new Set(f).size, 3); f.forEach(x => met.add(x)); }
  assert.strictEqual(met.size, Object.keys(K.FOODS).length);
  for (const f of Object.keys(K.FOODS)) {
    const x = begin('food', ['food-' + f]); K.FOOD_TESTS.forEach((n, i) => { x.answers['A' + n] = K.FOODS[f][i] > 0; });
    K.FOOD_TESTS.forEach((n, i) => {
      let m = E.mark(x).marks[0]; assert.ok(m.right && !m.proved); assert.deepStrictEqual(m.sheet.map(q => q.proved), K.FOOD_TESTS.map((q, z) => z < i), `${f} before ${n}`);
      x.rows.push(row(x, 'A', FOOD[n])); assert.ok(x.rows[i].ok);
      m = E.mark(x).marks[0]; assert.ok(m.sheet[i].proved, `${f}: ${n} is not proved by ${x.rows[i].say}`);
    });
    assert.deepStrictEqual(E.mark(x).notes, []); x.answers.Astarch = !x.answers.Astarch; assert.ok(!E.mark(x).marks[0].right);
  }
});

test('foods: slips give no proof, and are explained', () => {
  const slip = (f, acts, say) => { const x = begin('food', ['food-' + f]); x.answers.Astarch = true; x.rows = [row(x, 'A', acts, say)]; const m = E.mark(x); return [x.rows[0].say, m.marks[0].sheet.filter(q => q.proved).map(q => q.test).join(), ...m.notes]; };
  assert.deepStrictEqual(slip('glucose', [['benedict', 5]]), ['food.staysBlue', '', 'slip.benedict']);
  assert.deepStrictEqual(slip('sucrose', FOOD.sugar), ['food.staysBlue', 'sugar']);
  assert.deepStrictEqual(slip('oil', [['ethanol', 5], ['water', 5]]), ['food.clear', '', 'slip.ethanol']); assert.deepStrictEqual(slip('oil', [['ethanol', 5], ['shake']]), ['food.clear', '', 'slip.ethanol']);
  assert.deepStrictEqual(slip('potato', [['dcpip', 9]], 'food.staysBlue'), ['food.staysBlue', '', 'slip.dcpip']); assert.deepStrictEqual(slip('potato', [['dcpip', 9]]), ['food.colourless', 'vitaminC']);
  assert.deepStrictEqual(slip('peanuts', FOOD.starch, 'food.orangeBrown'), ['food.orangeBrown', '', 'slip.peanuts']);
  const nut = begin('food', ['food-peanuts']); nut.rows = [row(nut, 'A', FOOD.starch)]; assert.deepStrictEqual(E.mark(nut).notes, ['slip.peanuts']);
  assert.deepStrictEqual(slip('rice', FOOD.starch, 'none'), ['none', '']); assert.deepStrictEqual(slip('glucose', FOOD.starch, 'none'), ['none', 'starch']);
  const t = K.tube('food-rice'); K.add(t, 'iodine', 3); assert.ok(!K.fits(t, 'biuret') && K.fits(t, 'iodine')); K.add(t, 'biuret', 3); assert.strictEqual(t.r, 'iodine');
});

test('the look of a food tube agrees with the table of results', () => {
  for (const f of Object.keys(K.FOODS)) for (const n of K.FOOD_TESTS) {
    const t = K.tube('food-' + f), x = K.FOODS[f][K.FOOD_TESTS.indexOf(n)]; FOOD[n].forEach(a => (a[0] === 'warm' ? K.warm(t) : a[0] === 'shake' ? K.shake(t) : K.add(t, a[0], a[1]))); const l = K.look(t);
    const want = { starch: x ? 'blueBlack' : 'orangeBrown', sugar: x ? 'colourless' : 'blue', protein: x ? 'violet' : 'blue', fat: x ? 'cloudyWhite' : null, vitaminC: x ? null : 'darkBlue' }[n];
    assert.strictEqual(l.liquid, want, f + ' ' + n); assert.strictEqual(l.solids.length, n === 'sugar' && x ? 1 : 0);
  }
});

test('a colour that another school book uses is not marked wrong, but proves less', () => {
  const after = (salt, acts) => E.truths(salt, acts, 0.5), silver = [['hno3', 6], ['agno3', 5]];
  for (const [salt, acts, say] of [['Na-Br', silver, 'solid.cream'], ['Na-Br', silver, 'solid.paleYellow'], ['Na-I', silver, 'solid.yellow'], ['Na-I', silver, 'solid.paleYellow'], ['Pb-NO3', [['ki', 5]], 'solid.yellow'], ['Fe3-Cl', [['naoh', 5]], 'solid.brown']]) assert.ok(E.agrees(after(salt, acts), say), salt + ' ' + say);
  for (const [salt, acts, say] of [['Na-Cl', silver, 'solid.paleYellow'], ['Na-Br', silver, 'solid.yellow'], ['Na-I', silver, 'solid.cream'], ['Fe2-Cl', [['naoh', 5]], 'solid.brown']]) assert.ok(!E.agrees(after(salt, acts), say), salt + ' ' + say);
  const row = say => ({ u: 'A', acts: silver, say, ok: true }), fits = say => E.fitting('negative', 'Na-Br', [row(say)], 0.5);
  assert.deepStrictEqual(fits('solid.cream'), ['Na-Br']); assert.deepStrictEqual(fits('solid.paleYellow').sort(), ['Na-Br', 'Na-I']);
});

// ---------- the notes count, not only the answers ----------
const FULL = { positive: [C.alkali, C.plenty, C.nh3, C.ki, C.warm], negative: Object.values(A), salt: [...Object.values(C), ...Object.values(A)], flame: [C.flame], gas: Object.keys(K.PROBES).map(p => [['start'], ['hold', p]]), food: Object.values(FOOD) };
function answered(id, seed) {   // a careful student: every test on every sample, every note true, every answer right
  const x = { id, h: E.PRACTICALS[id].make(seeded(seed)), rows: [], answers: {} };
  Object.keys(x.h).forEach(u => {
    const h = x.h[u], [c, a] = h.salt.split('-'), wet = id === 'salt' && K.INSOLUBLE.includes(h.salt) ? [['hno3', 8]] : []; h.j = seeded(seed + 1)();
    FULL[id].forEach(q => x.rows.push(row(x, u, (q[0][0] === 'flame' ? [] : wet).concat(q)))); if (wet.length) Object.values(A).forEach(q => x.rows.push(row(x, u, q)));
    if (id === 'food') K.FOOD_TESTS.forEach((n, i) => { if (K.FOODS[a][i]) x.answers[u + n] = true; }); else E.PRACTICALS[id].ask.forEach(k => { x.answers[u + k] = k === 'c' ? c : a; });
  });
  return x;
}
const headline = x => E.grade(x, E.mark(x).marks);

test('one false note among right and proved answers is never praised', () => {
  for (const id of Object.keys(E.PRACTICALS)) for (let i = 1; i < 25; i++) {
    const x = answered(id, i * 7919), says = ['none', ...E.PRACTICALS[id].says.flatMap(g => E.SAY[g])]; assert.strictEqual(headline(x), 'all', id);
    const r = x.rows[i % x.rows.length], { salt, j } = x.h[r.u], wrong = says.filter(k => !E.agrees(E.truths(salt, r.acts, j), k));
    for (const say of wrong) { x.rows.push(Object.assign({}, r, { say, ok: false })); assert.strictEqual(headline(x), 'notes', id + ' ' + say); x.rows.pop(); }
    const u = Object.keys(x.answers)[0], was = x.answers[u]; x.answers[u] = id === 'food' ? false : Object.values(E.PRACTICALS[id].list).flat().find(k => k !== was); assert.strictEqual(headline(x), 'not', id);
    x.answers[u] = was; x.rows = []; assert.strictEqual(headline(x), 'some', id);
  }
});

test('whatever is done to a tube, something true can be written down', () => {
  const steps = [['warm'], ['foil']].concat(Object.keys(K.BOTTLES).flatMap(b => [[b, 4], [b, 25]])), picks = ['none', ...E.PRACTICALS.salt.says.flatMap(g => E.SAY[g])];
  for (const s of ['Cr-SO4', 'Cr-Cl', 'Cu-SO4', 'Cu-CO3', 'Fe2-Cl', 'Fe3-NO3', 'Pb-NO3', 'Al-Cl', 'NH4-Br', 'Ca-CO3', 'Na-SO3', 'K-I', 'Ba-Cl']) for (const a of steps) for (const b of steps) for (const acts of [[a, b], [a, b, ['warm']]]) {
    const set = E.truths(s, acts, 0.5), what = s + ' ' + JSON.stringify(acts);
    assert.ok(picks.some(k => E.agrees(set, k)), what); assert.ok(E.agrees(set, E.best(set, acts)), what + ' says ' + E.best(set, acts));
  }
});

test('notes that are true to the eye are accepted', () => {
  const ok = (salt, acts, ...list) => list.forEach(k => assert.ok(E.agrees(E.truths(salt, acts, 0.5), k), salt + ' ' + JSON.stringify(acts) + ' ' + k)), not = (salt, acts, k) => assert.ok(!E.agrees(E.truths(salt, acts, 0.5), k), salt + ' ' + k);
  const back = [['naoh', 6], ['hcl', 12]];   // the hydroxide forms, and acid dissolves it
  ok('Cu-SO4', back, 'gone.blue'); ok('Fe2-SO4', back, 'gone.green'); ok('Fe3-Cl', back, 'gone.yellowBrown'); ok('Cr-SO4', back, 'gone.violet'); ok('Cr-Cl', back, 'gone.green'); not('Cu-SO4', back, 'gone.darkBlue'); not('Cu-SO4', back, 'none');
  ok('Cu-SO4', C.nh3, 'gone.darkBlue', 'gone.blue'); ok('Cr-Cl', C.plenty, 'gone.darkGreen', 'gone.green'); not('Cu-SO4', C.nh3, 'gone.colourless');
  ok('Cr-SO4', [['hcl', 6], ['warm']], 'liquid.changed'); ok('Fe2-SO4', [['hno3', 6], ['warm']], 'liquid.changed', 'liquid.brown'); not('Cr-SO4', [['hcl', 6]], 'liquid.changed'); not('Na-Cl', [['kmno4', 3]], 'liquid.changed');
  // With manganate(VII) too, and when a colour comes back. A liquid that only stays purple has not changed.
  ok('Na-I', [['h2so4', 5], ['kmno4', 4]], 'liquid.changed', 'liquid.brown'); ok('Na-SO3', [['h2so4', 5], ['kmno4', 4]], 'liquid.changed', 'purple.gone'); ok('Cu-SO4', [['naoh', 6], ['hcl', 12]], 'liquid.changed'); not('Na-Cl', [['hcl', 5], ['naoh', 5]], 'liquid.changed');
  for (const s of ['Na-I', 'K-I', 'Fe2-Cl', 'Fe2-SO4']) ok(s, [['kmno4', 26]], 'liquid.changed', 'purple.stays'); not('Na-Cl', [['kmno4', 26]], 'liquid.changed'); not('Na-SO3', [['kmno4', 26]], 'liquid.brown');
  ok('Ca-Cl', [['h2so4', 6]], 'haze', 'solid.white'); not('Ba-Cl', [['h2so4', 6]], 'haze'); not('Ca-Cl', [['h2so4', 4], ['naoh', 20]], 'haze'); not('Na-SO4', [['naoh', 5], ['bano3', 25]], 'haze'); ok('Na-Cl', [['naoh', 5], ['bano3', 25]], 'haze');
  // "No change" is fair when the last step did nothing, whatever happened before; it is wrong when the last step did something
  ok('Na-CO3', A.silver, 'none', 'fizz'); ok('Na-CO3', A.barium, 'none'); ok('Ca-CO3', [['hno3', 8], ['ammonia', 5]], 'none'); not('Na-CO3', [['hno3', 6]], 'none'); not('Na-Cl', A.silver, 'none'); not('Al-NO3', C.plenty, 'none'); not('Al-NO3', [['ammonia', 5], ['naoh', 25]], 'none'); not('Na-CO3', A.acid, 'none');
  ok('food-oil', [['ethanol', 5], ['shake']], 'food.clear', 'none'); not('food-oil', FOOD.fat, 'food.clear');
});

test('a colour of chromium, or only a change of colour, is no proof of the negative ion', () => {
  const x = begin('salt', ['Cr-SO4']), left = rows => E.fitting('salt', 'Cr-SO4', rows, 0.5);
  assert.deepStrictEqual(left([row(x, 'A', [['naoh', 6], ['hcl', 12]], 'gone.violet')]).sort(), ['Cr-Cl', 'Cr-NO3', 'Cr-SO4']);
  assert.strictEqual(left([row(x, 'A', [['hcl', 6], ['warm']], 'liquid.changed')]).length, K.UNKNOWNS.length);
});

test('"No change" after a fizz is accepted, but proves no more than it did', () => {
  const x = begin('negative', ['Na-CO3']), left = (salt, rows) => E.fitting('negative', salt, rows, 0.5).map(E.half.a).sort().join(), told = (salt, acts) => E.best(E.truths(salt, acts, 0.5), acts);
  assert.strictEqual(told('Na-CO3', A.silver), 'none'); assert.strictEqual(told('Na-CO3', [['hno3', 6]]), 'fizz'); assert.strictEqual(told('Al-NO3', [['naoh', 5], ['ki', 5]]), 'solid.white');
  assert.strictEqual(left('Na-CO3', [row(x, 'A', A.silver, 'none')]), 'CO3,NO3,SO3,SO4');
  const y = begin('negative', ['Na-NO3']); assert.strictEqual(left('Na-NO3', [row(y, 'A', A.silver, 'none')]), 'NO3,SO3,SO4', 'nothing happened at all, so it is no carbonate');
  const z = begin('positive', ['Al-NO3']); z.answers.Ac = 'Al'; z.rows = [row(z, 'A', [['naoh', 25], ['hcl', 0]], 'none')]; assert.deepStrictEqual(E.mark(z).notes, []);
});
