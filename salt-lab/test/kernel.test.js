// The chemistry is checked in two ways: against tables written out again from the lab manual, and by counting atoms and charge.
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const S = K.SALTS, T = K.TESTS;

// ---------- a small reader of formulas ----------
const plain = s => s.replace(/[₀-₉]/g, c => '₀₁₂₃₄₅₆₇₈₉'.indexOf(c));
function charge(s) { const m = /([⁰¹²³⁴-⁹]*)([⁺⁻])$/.exec(s); return m ? (m[1] ? [...m[1]].reduce((n, c) => n * 10 + '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c), 0) : 1) * (m[2] === '⁺' ? 1 : -1) : 0; }
function atoms(s) {
  const out = {}, put = (o, k) => Object.entries(o).forEach(([a, n]) => { out[a] = (out[a] || 0) + n * k; });
  plain(s.replace(/[⁰¹²³⁴-⁹]*[⁺⁻]$/, '')).split('·').forEach(part => {
    const lead = /^\d+/.exec(part), stack = [{}]; let rest = part.slice(lead ? lead[0].length : 0);
    while (rest) {
      let m;
      if (/^[([]/.test(rest)) { stack.push({}); rest = rest.slice(1); continue; }
      if ((m = /^[)\]](\d*)/.exec(rest))) { const g = stack.pop(), top = stack[stack.length - 1]; Object.entries(g).forEach(([a, n]) => { top[a] = (top[a] || 0) + n * (m[1] || 1); }); rest = rest.slice(m[0].length); continue; }
      m = /^([A-Z][a-z]?)(\d*)/.exec(rest); assert.ok(m, 'cannot read ' + s);
      stack[stack.length - 1][m[1]] = (stack[stack.length - 1][m[1]] || 0) + Number(m[2] || 1); rest = rest.slice(m[0].length);
    }
    assert.strictEqual(stack.length, 1, s); put(stack[0], lead ? Number(lead[0]) : 1);
  });
  return out;
}
function side(s) {
  const sum = { charge: 0 };
  s.split(' + ').forEach(x => {
    const m = /^(?:(\d+) )?(\S+)$/.exec(x.trim().replace(/[↓↑]/g, '')), n = Number(m[1] || 1);
    sum.charge += n * charge(m[2]); Object.entries(atoms(m[2])).forEach(([a, k]) => { sum[a] = (sum[a] || 0) + n * k; });
  });
  return sum;
}
test('every equation keeps its atoms and its charge', () => {
  let n = 0;
  const all = new Set();
  Object.keys(S).forEach(id => Object.keys(T).forEach(t => [undefined, ...(T[t].gas || [])].forEach(w => { const e = K.run(id, t, w).eq; if (e) all.add(e); })));
  all.forEach(eqs => eqs.split('; ').forEach(e => { const [a, b] = e.split(' → '); assert.deepStrictEqual(side(b), side(a), e); n++; }));
  assert.ok(n > 60, n + ' equations');
});
test('formulas: neutral, and written as in the books', () => {
  Object.keys(S).forEach(id => assert.strictEqual(side(K.formula(S[id].cation, S[id].anion)).charge, 0));
  for (const c in K.CATIONS) for (const a in K.ANIONS) {
    const [m, n] = K.balance(c, a), list = K.choices(c, a);
    assert.strictEqual(m * K.IONS[c][1], n * K.IONS[a][1]); assert.strictEqual(new Set(list).size, 4); assert.ok(list.includes(K.formula(c, a)));
  }
  assert.deepStrictEqual(['NH4PO4', 'PbAc', 'AlSO4', 'CuSO4', 'BaNO2', 'ZnS', 'FeCl'].map(K.saltName), ['(NH₄)₃PO₄·3H₂O', '(CH₃COO)₂Pb·3H₂O', 'Al₂(SO₄)₃·18H₂O', 'CuSO₄·5H₂O', 'Ba(NO₂)₂·H₂O', 'ZnS', 'FeCl₃·6H₂O']);
});
test('no salt that a school would call insoluble or that is dangerous to keep', () => {
  ['PbCl', 'PbSO4', 'BaSO4', 'SrSO4', 'CaSO4', 'PbS', 'CuS', 'PbI', 'CaOx', 'CaPO4', 'NH4NO2', 'NH4NO3', 'FeI', 'CuI'].forEach(id => assert.ok(!S[id], id));
  Object.keys(S).forEach(id => assert.strictEqual(!!S[id].acid, ['CO3', 'S', 'SO3'].includes(S[id].anion) && S[id].cation !== 'NH4', id));
});

// ---------- tables from the lab manual, written out again ----------
const of = kind => ion => Object.keys(S).find(id => S[id][kind] === ion);
const only = (t, kind, want, other) => Object.keys(kind === 'cation' ? K.CATIONS : K.ANIONS).forEach(ion => assert.strictEqual(K.run(of(kind)(ion), t).obs, want[ion] || other, t + ' with ' + ion));
test('gases and tests of the negative ions', () => {
  only('dilute', 'anion', { CO3: 'bubbles', S: 'eggs', SO3: 'match', NO2: 'brownGas', Ac: 'vinegar' }, 'noGas');
  const conc = { Cl: 'hclGas', Br: 'bromine', I: 'iodine', NO3: 'brownGas', Ox: 'bubbles', SO4: 'noGas', PO4: 'noGas' };
  Object.keys(conc).forEach(a => assert.strictEqual(K.run(of('anion')(a), 'conc').obs, conc[a]));
  only('silver', 'anion', { Cl: 'agCl', Br: 'agBr', I: 'agI' }, 'none'); only('barium', 'anion', { SO4: 'pWhite' }, 'none');
  only('layer', 'anion', { Br: 'layBrown', I: 'layViolet' }, 'none'); only('molybdate', 'anion', { PO4: 'pYellow' }, 'none');
  only('calcium', 'anion', { Ox: 'pWhite' }, 'none'); only('starchKI', 'anion', { NO2: 'starchBlue' }, 'none'); only('ester', 'anion', { Ac: 'fruit' }, 'noFruit'); only('prusside', 'anion', { S: 'sPurple' }, 'none');
  assert.deepStrictEqual(K.fits('anion', 'ring', '', 'ring'), ['NO2', 'Br', 'I', 'NO3']);
  const lime = a => K.run(of('anion')(a), 'dilute', 'lime').obs, chrome = a => K.run(of('anion')(a), 'dilute', 'dichromate').obs;
  assert.deepStrictEqual(['CO3', 'SO3', 'S'].map(lime), ['milky', 'milky', 'none']); assert.deepStrictEqual(['CO3', 'SO3', 'S'].map(chrome), ['none', 'paperGreen', 'paperGreen']);
});
test('groups and tests of the positive ions', () => {
  only('g1', 'cation', { Pb: 'pWhite' }, 'none'); only('g2', 'cation', { Pb: 'pBlack', Cu: 'pBlack', Fe: 'pCloudy' }, 'none'); only('g3', 'cation', { Al: 'pWhite', Fe: 'pBrown' }, 'none');
  only('g4', 'cation', { Zn: 'pWhite', Mn: 'pFlesh', Ni: 'pBlack', Co: 'pBlack' }, 'none'); only('g5', 'cation', { Ba: 'pWhite', Sr: 'pWhite', Ca: 'pWhite' }, 'none'); only('g6', 'cation', { Mg: 'pWhite' }, 'none');
  only('warmNaOH', 'cation', { NH4: 'ammonia' }, 'noAmmonia'); only('flame', 'cation', { Ca: 'flBrick', Sr: 'flCrimson', Ba: 'flApple', Cu: 'flGreen' }, 'flNone');
  const proof = { iodide: { Pb: 'pYellow' }, ammonia: { Cu: 'sDeepBlue' }, ferro: { Cu: 'pChoc', Fe: 'pPrussian' }, thio: { Fe: 'sRed', Co: 'layBlue' }, lake: { Al: 'lake' }, naoh: { Zn: 'pWhiteEx', Al: 'pWhiteEx', Mn: 'pBrowning' }, dmg: { Ni: 'pRed' }, chromate: { Ba: 'pYellow', Sr: 'none', Ca: 'none' }, sulphate: { Sr: 'pWhite', Ca: 'none' }, oxalate: { Ca: 'pWhite' } };
  for (const t in proof) for (const c in proof[t]) assert.strictEqual(K.run(of('cation')(c), t).obs, proof[t][c], t + ' ' + c);
});
test('the groups come in order, and a test needs the solid of its group', () => {
  assert.ok(K.ready('g1', 'Zn', 0)); assert.ok(!K.ready('g4', 'Zn', 0)); assert.ok(!K.ready('g1', 'Zn', 1));
  assert.ok(!K.ready('naoh', 'Zn', 3)); assert.ok(K.ready('naoh', 'Zn', 4)); assert.ok(!K.ready('naoh', 'Ca', 6));
  assert.deepStrictEqual(K.found('Pb', 6), [1, 2]); assert.deepStrictEqual(K.found('Fe', 6), [3]); assert.deepStrictEqual(K.found('Mg', 6), []);
  for (const t in T) if (T[t].gate) for (const c in K.CATIONS) if (K.found(c, 6).some(g => T[t].gate.includes(g))) assert.ok(T[t].show[c], `${t} has nothing to show for ${c}`);
});
test('solubility products give the same groups as the tests', () => {
  const list = (kind, pH) => K.dropped(kind, pH).sort().join();
  assert.strictEqual(list('sulphide', K.PH_ACID), 'Cu,Pb'); assert.strictEqual(list('sulphide', K.PH_AMMONIA), 'Co,Cu,Mn,Ni,Pb,Zn');
  assert.strictEqual(list('hydroxide', K.PH_AMMONIA), 'Al,Fe'); assert.strictEqual(list('hydroxide', 11.5), 'Al,Fe,Mg,Mn');
  Object.keys(K.SULPHIDE).forEach(c => { assert.strictEqual(K.falls(c, 2), K.dropped('sulphide', K.PH_ACID).includes(c)); assert.ok(K.falls(c, 2) || K.falls(c, 4)); });
  Object.keys(K.HYDROXIDE).forEach(c => assert.strictEqual(K.falls(c, 3), K.dropped('hydroxide', K.PH_AMMONIA).includes(c)));
});
test('what can be seen is always on the list, and fits the ion that gave it', () => {
  for (const id in S) for (const t in T) for (const w of ['', ...(T[t].gas || [])]) {
    const r = K.run(id, t, w), list = K.options(t, w);
    if (w && ['noGas', 'noAmmonia'].includes(K.run(id, t).obs)) continue;
    if (T[t].gate && !K.found(S[id].cation, 6).some(g => T[t].gate.includes(g))) continue;
    for (const o of [r.obs, ...r.also]) {
      assert.ok(list.includes(o), `${id} ${t} ${w}: ${o}`);
      ['anion', 'cation'].forEach(k => { const f = K.fits(k, t, w, o); if (f) assert.ok(f.includes(S[id][k]), `${id} ${t} ${w} ${o}: ${k}`); });
    }
  }
});
