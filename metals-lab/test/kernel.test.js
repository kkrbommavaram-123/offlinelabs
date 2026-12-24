// The chemistry of the nine benches. Run: node --test metals-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const strip = (metal, salt, rubbed = true) => ({ kind: 'strip', metal, salt, rubbed });
const says = (s, ...keys) => assert.deepStrictEqual([...K.truths(s)].sort(), keys.sort(), JSON.stringify(s));

// Counts the atoms and the charges on one side of an equation
const DIGIT = '₀₁₂₃₄₅₆₇₈₉';
function count(side) {
  const total = {}; let charge = 0;
  for (const part of side.split(' + ')) {
    const [, n, body] = part.match(/^(\d*)(.*)$/), k = Number(n || 1), sign = body.match(/([²³]?)([⁺⁻])$/), plain = body.replace(/[²³]?[⁺⁻]$/, '');
    if (sign) charge += k * (sign[1] === '²' ? 2 : sign[1] === '³' ? 3 : 1) * (sign[2] === '⁺' ? 1 : -1);
    const num = s => Number([...(s || '₁')].map(c => DIGIT.indexOf(c)).join(''));
    const read = (s, f) => { s = s.replace(/\(([^)]+)\)([₀-₉]*)/g, (_, a, b) => { read(a, f * num(b)); return ''; }); for (const [, el, m] of s.matchAll(/([A-Z][a-z]?)([₀-₉]*)/g)) total[el] = (total[el] || 0) + f * num(m); };
    const [salt, water] = plain.split('·'); read(salt, k); if (water) { const [, m, h] = water.match(/^(\d*)(.*)$/); read(h, k * Number(m || 1)); }   // CuSO₄·5H₂O
  }
  return { total, charge };
}
const balanced = eq => { const [a, b] = eq.split(/ [→⇌] /).map(count); assert.deepStrictEqual(a, Object.assign({}, b, { total: Object.fromEntries(Object.keys(a.total).map(k => [k, b.total[k]])) }), eq); assert.deepStrictEqual(Object.keys(a.total).sort(), Object.keys(b.total).sort(), eq); };

test('every equation has the same atoms and charges on both sides', () => {
  let n = 0; const see = s => { const eq = K.equation(s); if (eq && !eq.includes('x')) { balanced(eq); n++; } };
  for (const m of K.STRIPS) for (const s of [...K.STRIPS, 'H']) see(strip(m, s));
  for (const m in K.WATER) for (const by of ['cold', 'steam']) see({ kind: 'water', metal: m, by });
  for (const x in K.SOLIDS) for (const acid of ['h2so4', 'hcl']) see({ kind: 'solid', solid: x, acid });
  for (const r in K.REACTIONS) see({ kind: 'type', r });
  for (const w of K.HALOGENS) for (const s of K.HALOGENS) see({ kind: 'halo', water: w, salt: s });
  for (const bottle of K.BOTTLES) for (const q of K.TESTS) see({ kind: 'pair', bottle, test: q });
  for (const stuff in K.STUFF) see({ kind: 'heat', stuff });
  assert.strictEqual(n, 19 + 7 + 18 + 4 + 3 + 3 + 3);   // strips, water and steam, acids, types, halogens, acid and alkali, heating
  assert.throws(() => balanced('Al + H₂O → Al₂O₃ + H₂'));   // the check itself works
});

test('a metal pushes out only the metals below it', () => {
  for (const a of K.STRIPS) for (const b of [...K.STRIPS, 'H']) assert.strictEqual(K.strip(strip(a, b)).on, K.above(a, b), a + ' ' + b);
  says(strip('Zn', 'Cu'), 'coat.redBrown', 'fade.blue'); says(strip('Fe', 'Cu'), 'coat.redBrown', 'fade.blue', 'turn.green'); says(strip('Zn', 'Fe'), 'coat.dark', 'fade.green');
  says(strip('Cu', 'Ag'), 'coat.silver', 'turn.blue'); says(strip('Al', 'Zn'), 'coat.dark'); says(strip('Cu', 'Zn'), 'none'); says(strip('Cu', 'H'), 'none'); says(strip('Ag', 'Cu'), 'none'); says(strip('Mg', 'Mg'), 'none');
  says(strip('Zn', 'H'), 'fizz'); says(strip('Mg', 'Cu'), 'coat.redBrown', 'fade.blue', 'fizz');
  assert.strictEqual(K.equation(strip('Zn', 'Cu')), 'Zn + Cu²⁺ → Zn²⁺ + Cu'); assert.strictEqual(K.equation(strip('Al', 'Cu')), '2Al + 3Cu²⁺ → 2Al³⁺ + 3Cu'); assert.strictEqual(K.equation(strip('Cu', 'Ag')), 'Cu + 2Ag⁺ → Cu²⁺ + 2Ag');
  assert.strictEqual(K.equation(strip('Al', 'H')), '2Al + 6H⁺ → 2Al³⁺ + 3H₂');
});

test('aluminium: its skin stops everything until it is rubbed off, and it never comes out of water', () => {
  for (const s of ['Zn', 'Fe', 'Cu', 'Ag', 'H']) says(strip('Al', s, false), 'none');
  says(strip('Zn', 'Cu', false), 'coat.redBrown', 'fade.blue');
  says(strip('Mg', 'Al'), 'cloud', 'fizz'); assert.strictEqual(K.strip(strip('Mg', 'Al')).coat, null);
});

test('metals in cold water and in steam, as in Cambridge IGCSE 0620', () => {
  const at = (metal, by) => K.water({ metal, by });
  assert.deepStrictEqual(['K', 'Na', 'Ca', 'Mg', 'Zn', 'Fe', 'Cu'].map(m => at(m, 'cold').id), ['flame', 'ball', 'stream', 'few', 'none', 'none', 'none']);
  assert.deepStrictEqual(['Mg', 'Zn', 'Fe', 'Cu'].map(m => at(m, 'steam').id), ['bright', 'yellow', 'glow', 'none']);
  for (const m of ['K', 'Na', 'Ca']) assert.ok(at(m, 'steam').never);
  assert.match(at('Ca', 'cold').eq, /Ca\(OH\)₂/); assert.match(at('Mg', 'steam').eq, /MgO /);   // a hydroxide with cold water, an oxide with steam
});

test('an acid, an alkali and salt water with litmus, zinc and sodium carbonate, as in the CBSE practical', () => {
  const q = (bottle, t, tool = 'none') => ({ kind: 'pair', bottle, test: t, tool });
  says(q('hcl', 'litmusBlue'), 'lit.red'); says(q('hcl', 'litmusRed'), 'none'); says(q('naoh', 'litmusRed'), 'lit.blue'); says(q('naoh', 'litmusBlue'), 'none'); says(q('nacl', 'litmusRed'), 'none'); says(q('nacl', 'litmusBlue'), 'none');
  says(q('hcl', 'zinc', 'litSplint'), 'fizz', 'sign.pop'); says(q('naoh', 'zinc', 'litSplint'), 'fizz', 'sign.pop'); says(q('naoh', 'zinc', 'limewater'), 'fizz', 'sign.clear'); says(q('nacl', 'zinc'), 'none');
  says(q('hcl', 'carbonate', 'limewater'), 'fizz', 'sign.milky'); says(q('naoh', 'carbonate', 'limewater'), 'none', 'quiet', 'sign.clear'); says(q('nacl', 'carbonate'), 'none', 'quiet');
  assert.strictEqual(K.equation(q('naoh', 'zinc')), 'Zn + 2NaOH → Na₂ZnO₂ + H₂'); assert.strictEqual(K.equation(q('naoh', 'carbonate')), null);
});

test('heating: what is seen hot and cold agrees with what the balance shows', () => {
  const q = (stuff, check) => ({ kind: 'heat', stuff, check });
  says(q('wax', 'hot'), 'h.melts'); says(q('wax', 'cold'), 'cold.back'); says(q('wax', 'scale'), 'scale.same'); says(q('iodine', 'cold'), 'cold.back'); says(q('znO', 'hot'), 'h.yellow'); says(q('znO', 'scale'), 'scale.same');
  says(q('vitriol', 'hot'), 'h.drops'); says(q('vitriol', 'scale'), 'scale.less'); says(q('manganate', 'cold'), 'cold.changed'); says(q('malachite', 'hot'), 'h.black');
  for (const x in K.STUFF) { const r = K.STUFF[x]; assert.strictEqual(!!r.less, ['water', 'gas'].includes(r.way), x); assert.strictEqual(!!r.less, !!r.eq, x); assert.ok(K.WAYS.includes(r.way)); assert.strictEqual(K.weigh(x, 0).toFixed(2), '26.50'); }
  // 5 H₂O of CuSO₄·5H₂O, one O₂ from two KMnO₄ and the CO₂ of CuCO₃, from the atomic masses
  const M = { H: 1.008, C: 12.011, O: 15.999, S: 32.06, K: 39.098, Mn: 54.938, Cu: 63.546 }, water = 5 * (2 * M.H + M.O);
  for (const [x, want] of [['vitriol', water / (M.Cu + M.S + 4 * M.O + water)], ['manganate', M.O / (M.K + M.Mn + 4 * M.O)], ['malachite', (M.C + 2 * M.O) / (M.Cu + M.C + 3 * M.O)]]) assert.ok(Math.abs(K.STUFF[x].less - want) < 0.0005, x + ' ' + want);
});

test('acids with metals, oxides and carbonates', () => {
  const q = (solid, tool, acid = 'h2so4') => ({ kind: 'solid', solid, tool, acid });
  says(q('Zn', 'none'), 'fizz'); says(q('Zn', 'litSplint'), 'fizz', 'sign.pop'); says(q('Zn', 'limewater'), 'fizz', 'sign.clear'); says(q('Fe', 'none'), 'fizz', 'turn.green');
  says(q('CuO', 'none'), 'quiet', 'turn.blue'); says(q('MgO', 'litSplint'), 'quiet', 'sign.burns'); says(q('CuCO3', 'limewater'), 'fizz', 'sign.milky', 'turn.blue'); says(q('Na2CO3', 'litSplint'), 'fizz', 'sign.out');
  says(q('Cu', 'none'), 'none'); says(q('Cu', 'litSplint'), 'none', 'sign.burns');
  assert.strictEqual(K.solid(q('CuO', 'none', 'hcl')).liquid, 'blueGreen');
});

test('indicators change where the books say', () => {
  const c = (id, ph) => K.indicator(id, ph);
  assert.strictEqual(c('phenolphthalein', 7), '#eef5f6'); assert.strictEqual(c('phenolphthalein', 11), '#e0218a'); assert.strictEqual(c('methylOrange', 2), '#e5383b'); assert.strictEqual(c('methylOrange', 7), '#f7c62f');
  assert.strictEqual(c('thymolphthalein', 9), '#eef5f6'); assert.strictEqual(c('thymolphthalein', 12), '#2456c4'); assert.notStrictEqual(c('phenolphthalein', 9), c('phenolphthalein', 10));
  assert.strictEqual(c('universal', 0.5), '#d8232a'); assert.strictEqual(c('universal', 7), '#58b947'); assert.strictEqual(K.NAMES.length, 14);
  for (const s in K.SAMPLES) { const p = K.SAMPLES[s]; assert.ok(p >= 1 && p <= 13); says({ kind: 'ph', sample: s }, ...Array.from({ length: 15 }, (_, n) => n).filter(n => Math.abs(n - p) <= 1).map(n => 'ph.' + n)); }
  assert.deepStrictEqual(['lemon', 'rain', 'milk', 'water', 'soda', 'naoh'].map(s => K.nature(K.SAMPLES[s])), ['acid', 'acid', 'acid', 'neutral', 'alkali', 'alkali']);
});

test('only iron with air and water rusts, and salt makes it quicker', () => {
  const week = K.NAILS.map(n => K.rustName(K.rust(n, K.WEEK)));
  assert.deepStrictEqual(week, ['some', 'none', 'none', 'much', 'none', 'none']);
  for (let d = 1; d < 30; d++) assert.ok(K.rust('salt', d) > K.rust('wet', d) && K.rust('wet', d) > K.rust('wet', d - 1));
  assert.strictEqual(K.rust('wet', 0), 0);
});

test('a halogen pushes out only the halogens below it', () => {
  const q = (water, salt, hexane) => ({ kind: 'halo', water, salt, hexane });
  says(q('Cl', 'Br'), 'turn.orange'); says(q('Cl', 'I'), 'turn.brown'); says(q('Br', 'I'), 'turn.brown'); says(q('Cl', 'Cl'), 'none');
  // Nothing reacts, but bromine and iodine keep their own colour
  says(q('Br', 'Cl'), 'none', 'turn.orange'); says(q('I', 'Cl'), 'none', 'turn.brown');
  says(q('Cl', 'Cl', true), 'top.pale'); says(q('Cl', 'Br', true), 'top.orange'); says(q('Cl', 'I', true), 'top.purple'); says(q('Br', 'Cl', true), 'top.orange'); says(q('I', 'Br', true), 'top.purple');
  assert.strictEqual(K.equation(q('Cl', 'I')), 'Cl₂ + 2I⁻ → 2Cl⁻ + I₂');
});

test('litmus: a neutral liquid changes neither paper, and only an acid or an alkali changes one of them', () => {
  const at = (id, p) => K.indicator(id, p), red = at('litmusRed', 1), blue = at('litmusBlue', 14);
  assert.strictEqual(at('litmusRed', 7), red); assert.strictEqual(at('litmusBlue', 7), blue);
  for (const p of [1, 2.9, 5.6]) assert.strictEqual(at('litmusRed', p), red); for (const p of [8.3, 9.8, 13]) assert.strictEqual(at('litmusBlue', p), blue);
  assert.notStrictEqual(at('litmusBlue', 2.9), blue); assert.notStrictEqual(at('litmusRed', 8.3), red);
});
