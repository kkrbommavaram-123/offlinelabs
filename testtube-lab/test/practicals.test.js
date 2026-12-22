// The three practicals and their marking. Run: node --test testtube-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js');
function seeded(a) { return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; }
// A row as the lab writes it: `say` is what the student picked; by default, the most telling true thing.
const row = (exam, u, acts, say) => { const { salt, j } = exam.h[u], set = E.truths(salt, acts, j), truth = E.best(set, acts), s = say || truth; return { u, acts, say: s, ok: set.has(s), truth }; };
const begin = (id, salts) => { const h = {}; salts.forEach((salt, i) => { h[E.LETTERS[i]] = { salt, j: 0.5 }; }); return { id, h, rows: [], answers: {} }; };
const C = { alkali: [['naoh', 4]], plenty: [['naoh', 24]], nh3: [['ammonia', 24]], ki: [['ki', 5]], warm: [['naoh', 6], ['warm'], ['hold', 'redLitmus']], flame: [['flame', false]] };
const A = { acid: [['hno3', 6], ['hold', 'limewater']], so2: [['hcl', 6], ['warm'], ['hold', 'manganatePaper']], silver: [['hno3', 6], ['agno3', 5]], barium: [['hno3', 6], ['bano3', 5]], nitrate: [['naoh', 24], ['foil'], ['warm'], ['hold', 'redLitmus']] };

test('three unknowns are always different, soluble and on the shelf', () => {
  for (const id of ['positive', 'negative']) {
    const met = new Set();
    for (let s = 1; s < 400; s++) {
      const h = E.PRACTICALS[id].make(seeded(s * 7919)), salts = Object.values(h).map(x => x.salt), ions = salts.map(E.half[E.PRACTICALS[id].ask[0]]);
      assert.deepStrictEqual(Object.keys(h), E.LETTERS); assert.strictEqual(new Set(ions).size, 3);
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
  for (const s of K.SALTS) for (const acts of [...Object.values(C), ...Object.values(A), [['kmno4', 3]], [['naoh', 6], ['warm']], [['naoh', 14], ['foil'], ['warm']], [['naoh', 6], ['foil'], ['hold', 'litSplint']], [['agno3', 5]], [['hcl', 6], ['hold', 'blueLitmus']], [['hcl', 6], ['warm'], ['hold', 'blueLitmus']], [['hcl', 6], ['warm'], ['hold', 'ammoniaRod']], [['hcl', 6], ['hold', 'litSplint']], [['agno3', 20], ['naoh', 6]]]) E.truths(s, acts, 0.5).forEach(k => met.add(k));
  const odd = [...met].filter(k => !E.ALL.includes(k) && !/^gone\./.test(k) ); assert.deepStrictEqual(odd, []);
  assert.deepStrictEqual(E.ALL.filter(k => !met.has(k)).sort(), ['sign.glowingSplint.relights', 'sign.redLitmus.bleached'], 'oxygen and chlorine come with the gas practical');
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
