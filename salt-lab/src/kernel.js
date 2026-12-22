/* Chemistry of the unknown salt lab: 53 salts, what every test shows with each of them, and why sulphides and
   hydroxides fall at one pH and not at another. No DOM and no text: observations are keys of strings.json. */
(function (root) {
  const CATIONS = { NH4: ['NH₄⁺', 1], Pb: ['Pb²⁺', 2], Cu: ['Cu²⁺', 2], Al: ['Al³⁺', 3], Fe: ['Fe³⁺', 3], Mn: ['Mn²⁺', 2], Ni: ['Ni²⁺', 2], Zn: ['Zn²⁺', 2], Co: ['Co²⁺', 2], Ca: ['Ca²⁺', 2], Sr: ['Sr²⁺', 2], Ba: ['Ba²⁺', 2], Mg: ['Mg²⁺', 2] };
  const ANIONS = { CO3: ['CO₃²⁻', 2], S: ['S²⁻', 2], SO3: ['SO₃²⁻', 2], NO2: ['NO₂⁻', 1], Ac: ['CH₃COO⁻', 1], Cl: ['Cl⁻', 1], Br: ['Br⁻', 1], I: ['I⁻', 1], NO3: ['NO₃⁻', 1], SO4: ['SO₄²⁻', 2], PO4: ['PO₄³⁻', 3], Ox: ['C₂O₄²⁻', 2] };
  const IONS = Object.assign({}, CATIONS, ANIONS);

  /* The salts: cation, anion, water of crystallisation, colour of the solid, what it does in a dry hot tube.
     acid: it needs dilute hydrochloric acid to dissolve;  alt: other fair ways to describe what the hot tube shows */
  const SALTS = {};
  const add = (cation, colour, list) => list.forEach(([anion, water, heat, more]) => { SALTS[cation + anion] = Object.assign({ cation, anion, water, colour, heat, alt: [] }, more); });
  const acid = true;
  add('NH4', 'cWhite', [['Cl', 0, 'htSub'], ['Br', 0, 'htSub'], ['I', 0, 'htSub'], ['CO3', 0, 'ammonia', { smell: 'ammonia' }], ['SO3', 1, 'ammonia', { alt: ['match'] }], ['SO4', 0, 'ammonia'], ['PO4', 3, 'ammonia', { smell: 'ammonia' }], ['Ox', 1, 'ammonia', { alt: ['htWater'] }], ['Ac', 0, 'ammonia', { alt: ['vinegar'], smell: 'vinegar' }]]);
  add('Pb', 'cWhite', [['NO3', 0, 'brownGas', { rest: 'yellow' }], ['Ac', 3, 'vinegar', { alt: ['htWater'], smell: 'vinegar' }]]);
  add('Cu', 'cBlue', [['SO4', 5, 'htWhite', { alt: ['htWater'] }], ['Cl', 2, 'htWater', { colour: 'cGreen', altColour: ['cBlue'] }], ['NO3', 3, 'brownGas', { alt: ['htBlack'], rest: 'black' }]]);
  add('Al', 'cWhite', [['SO4', 18, 'htWater'], ['Cl', 6, 'hclGas', { alt: ['htWater'] }], ['NO3', 9, 'brownGas', { alt: ['htWater'] }]]);
  add('Fe', 'cYellow', [['Cl', 6, 'hclGas', { alt: ['htWater'], rest: 'brown' }], ['SO4', 9, 'htWater']]);
  add('Mn', 'cPale', [['Cl', 4, 'htWater', { altColour: ['cPink'] }], ['SO4', 1, 'htWater', { altColour: ['cPink', 'cWhite'] }], ['CO3', 0, 'htBlack', { acid, altColour: ['cPink', 'cWhite'] }]]);
  add('Ni', 'cGreen', [['Cl', 6, 'htWater'], ['SO4', 7, 'htWater'], ['NO3', 6, 'brownGas', { alt: ['htBlack'], rest: 'black' }]]);
  add('Zn', 'cWhite', [['SO4', 7, 'htWater'], ['Cl', 0, 'none', { alt: ['htWater'] }], ['I', 0, 'none', { alt: ['iodine'] }], ['NO3', 6, 'brownGas', { alt: ['htZinc', 'htWater'], rest: 'zinc' }], ['Ac', 2, 'vinegar', { alt: ['htWater', 'htZinc'], smell: 'vinegar' }], ['CO3', 0, 'htZinc', { acid }], ['S', 0, 'htZinc', { acid, alt: ['none'] }]]);
  add('Co', 'cPink', [['Cl', 6, 'htBlue', { alt: ['htWater'] }], ['SO4', 7, 'htWater'], ['NO3', 6, 'brownGas', { alt: ['htBlack'], rest: 'black' }]]);
  add('Ca', 'cWhite', [['Cl', 2, 'htWater'], ['NO3', 4, 'brownGas', { alt: ['htWater'] }], ['CO3', 0, 'none', { acid }], ['Ac', 1, 'htWater', { alt: ['none', 'vinegar'], smell: 'vinegar' }]]);
  add('Sr', 'cWhite', [['Cl', 6, 'htWater'], ['Br', 6, 'htWater'], ['NO3', 0, 'brownGas', { alt: ['none'] }], ['CO3', 0, 'none', { acid }]]);
  add('Ba', 'cWhite', [['Cl', 2, 'htWater'], ['Br', 2, 'htWater'], ['NO3', 0, 'brownGas', { alt: ['none'] }], ['NO2', 1, 'brownGas', { alt: ['htWater'] }], ['CO3', 0, 'none', { acid }]]);
  add('Mg', 'cWhite', [['SO4', 7, 'htWater'], ['Cl', 6, 'htWater', { alt: ['hclGas'] }], ['NO3', 6, 'brownGas', { alt: ['htWater'] }], ['CO3', 0, 'none', { acid }], ['SO3', 6, 'htWater', { acid, alt: ['match'] }]]);

  // ---------- formulas ----------
  const SUB = n => String(n).replace(/\d/g, d => '₀₁₂₃₄₅₆₇₈₉'[d]);
  const bare = ion => IONS[ion][0].replace(/[⁰¹²³⁴-⁹⁺⁻]+$/, '');
  const part = (ion, n) => (n === 1 ? bare(ion) : /[A-Z].*[A-Z]|[₂-₉]/.test(bare(ion)) ? '(' + bare(ion) + ')' + SUB(n) : bare(ion) + SUB(n));
  const write = (c, a, nc, na) => (a === 'Ac' ? part(a, na) + part(c, nc) : part(c, nc) + part(a, na));   // acetates are written with the acetate first
  function balance(c, a) {   // how many of each ion make a neutral salt
    const p = IONS[c][1], q = IONS[a][1], g = p === q ? p : 1;
    return [q / g, p / g];
  }
  const formula = (c, a) => write(c, a, ...balance(c, a));
  const saltName = id => formula(SALTS[id].cation, SALTS[id].anion) + (SALTS[id].water ? '·' + (SALTS[id].water > 1 ? SALTS[id].water : '') + 'H₂O' : '');
  function choices(c, a) {   // the right formula and three that are not neutral
    const [x, y] = balance(c, a), out = [[x, y]];
    [[1, 1], [2, 1], [1, 2], [y, x], [1, 3], [3, 1], [3, 2], [2, 3]].forEach(([m, n]) => {
      if (out.length < 4 && m * IONS[c][1] !== n * IONS[a][1] && !out.some(o => o[0] === m && o[1] === n)) out.push([m, n]);
    });
    return out.map(([m, n]) => write(c, a, m, n)).sort();
  }

  // ---------- tests ----------
  /* about: the ion that the test tells you about;  cat: the shelf it stands on;  show: observation for each ion ('' is any other ion)
     also: other fair ways to describe it;  eq: what happens, as an equation;  more: observations offered beside those that can occur
     gate: the group precipitates it is done with;  gas: a gas that can be tested */
  const ACIDGAS = ['lime', 'lead', 'dichromate', 'starch', 'rodNH3'], NH3GAS = ['litmus', 'rodHCl', 'nessler'];
  const TESTS = {
    look: { cat: 'dry', about: 'cation' }, heat: { cat: 'dry', about: 'both' },
    flame: { cat: 'dry', about: 'cation', show: { '': 'flNone', Ca: 'flBrick', Sr: 'flCrimson', Ba: 'flApple', Cu: 'flGreen' }, also: { Pb: ['flGreen'] } },
    bead: { cat: 'dry', about: 'cation', show: { '': 'bdNone', Cu: 'bdCu', Fe: 'bdFe', Mn: 'bdMn', Co: 'bdCo', Ni: 'bdNi' } },
    dilute: { cat: 'gas', about: 'anion', gas: ACIDGAS, show: { '': 'noGas', CO3: 'bubbles', S: 'eggs', SO3: 'match', NO2: 'brownGas', Ac: 'vinegar' },
      eq: { CO3: 'CO₃²⁻ + 2 H⁺ → H₂O + CO₂↑', S: 'S²⁻ + 2 H⁺ → H₂S↑', SO3: 'SO₃²⁻ + 2 H⁺ → H₂O + SO₂↑', NO2: '3 HNO₂ → HNO₃ + 2 NO↑ + H₂O; 2 NO + O₂ → 2 NO₂↑', Ac: 'CH₃COO⁻ + H⁺ → CH₃COOH↑' } },
    conc: { cat: 'gas', about: 'anion', gas: ACIDGAS, show: { '': 'noGas', CO3: 'bubbles', S: 'eggs', SO3: 'match', NO2: 'brownGas', Ac: 'vinegar', Cl: 'hclGas', Br: 'bromine', I: 'iodine', NO3: 'brownGas', Ox: 'bubbles' }, also: { S: ['match'] },
      eq: { CO3: 'CO₃²⁻ + 2 H⁺ → H₂O + CO₂↑', S: 'S²⁻ + 2 H⁺ → H₂S↑', SO3: 'SO₃²⁻ + 2 H⁺ → H₂O + SO₂↑', NO2: '3 HNO₂ → HNO₃ + 2 NO↑ + H₂O; 2 NO + O₂ → 2 NO₂↑', Ac: 'CH₃COO⁻ + H⁺ → CH₃COOH↑', Cl: 'Cl⁻ + H₂SO₄ → HSO₄⁻ + HCl↑', Br: '2 HBr + H₂SO₄ → Br₂↑ + SO₂↑ + 2 H₂O', I: '2 HI + H₂SO₄ → I₂↑ + SO₂↑ + 2 H₂O', NO3: '4 HNO₃ → 4 NO₂↑ + O₂↑ + 2 H₂O', Ox: 'H₂C₂O₄ → CO↑ + CO₂↑ + H₂O' } },
    warmNaOH: { cat: 'gas', about: 'cation', gas: NH3GAS, show: { '': 'noAmmonia', NH4: 'ammonia' }, eq: { NH4: 'NH₄⁺ + OH⁻ → NH₃↑ + H₂O' }, more: ['bubbles'] },

    silver: { cat: 'anion', about: 'anion', show: { '': 'none', Cl: 'agCl', Br: 'agBr', I: 'agI' }, also: { S: ['pBlack', 'pCloudy'], SO3: ['pCloudy'], PO4: ['pCloudy'], Ox: ['pCloudy'], SO4: ['pCloudy'] },
      eq: { Cl: 'Ag⁺ + Cl⁻ → AgCl↓; AgCl + 2 NH₃ → [Ag(NH₃)₂]⁺ + Cl⁻', Br: 'Ag⁺ + Br⁻ → AgBr↓', I: 'Ag⁺ + I⁻ → AgI↓' } },
    barium: { cat: 'anion', about: 'anion', show: { '': 'none', SO4: 'pWhite' }, also: { SO3: ['pCloudy'], S: ['pCloudy'] }, eq: { SO4: 'Ba²⁺ + SO₄²⁻ → BaSO₄↓' }, more: ['pYellow', 'pCloudy'] },
    layer: { cat: 'anion', about: 'anion', show: { '': 'none', Br: 'layBrown', I: 'layViolet' }, eq: { Br: 'Cl₂ + 2 Br⁻ → 2 Cl⁻ + Br₂', I: 'Cl₂ + 2 I⁻ → 2 Cl⁻ + I₂' } },
    ring: { cat: 'anion', about: 'anion', show: { '': 'none', NO3: 'ring', Br: 'ring', I: 'ring', NO2: 'allBrown' }, also: { S: ['pBlack', 'pCloudy'], NO2: ['ring'] },
      eq: { NO3: 'NO₃⁻ + 3 Fe²⁺ + 4 H⁺ → NO + 3 Fe³⁺ + 2 H₂O; NO + Fe²⁺ → [Fe(NO)]²⁺', NO2: 'NO₂⁻ + Fe²⁺ + 2 H⁺ → NO + Fe³⁺ + H₂O; NO + Fe²⁺ → [Fe(NO)]²⁺', Br: '2 HBr + H₂SO₄ → Br₂ + SO₂ + 2 H₂O', I: '2 HI + H₂SO₄ → I₂ + SO₂ + 2 H₂O' } },
    starchKI: { cat: 'anion', about: 'anion', show: { '': 'none', NO2: 'starchBlue' }, eq: { NO2: '2 NO₂⁻ + 2 I⁻ + 4 H⁺ → I₂ + 2 NO + 2 H₂O' }, more: ['pWhite'] },
    prusside: { cat: 'anion', about: 'anion', show: { '': 'none', S: 'sPurple' }, also: { SO3: ['sPurple'] }, eq: { S: '[Fe(CN)₅NO]²⁻ + S²⁻ → [Fe(CN)₅NOS]⁴⁻' }, more: ['pBlack'] },
    molybdate: { cat: 'anion', about: 'anion', show: { '': 'none', PO4: 'pYellow' }, also: { S: ['starchBlue'], SO3: ['starchBlue'], I: ['sBrown'] }, eq: { PO4: 'PO₄³⁻ + 12 MoO₄²⁻ + 3 NH₄⁺ + 24 H⁺ → (NH₄)₃[PMo₁₂O₄₀]↓ + 12 H₂O' }, more: ['pWhite'] },
    ester: { cat: 'anion', about: 'anion', show: { '': 'noFruit', Ac: 'fruit' }, eq: { Ac: 'CH₃COOH + C₂H₅OH → CH₃COOC₂H₅↑ + H₂O' }, more: ['vinegar'] },
    calcium: { cat: 'anion', about: 'anion', show: { '': 'none', Ox: 'pWhite' }, also: { SO4: ['pCloudy'], SO3: ['pCloudy'], PO4: ['pCloudy'] }, eq: { Ox: 'Ca²⁺ + C₂O₄²⁻ → CaC₂O₄↓' }, more: ['pYellow', 'pCloudy'] },
    permanganate: { cat: 'anion', about: 'anion', show: { '': 'none', S: 'fades', SO3: 'fades', NO2: 'fades', Ox: 'fades', I: 'sBrown', Br: 'fades' }, also: { I: ['fades'], Br: ['none', 'sBrown'], Cl: ['fades'] },
      eq: { S: '2 MnO₄⁻ + 5 H₂S + 6 H⁺ → 2 Mn²⁺ + 5 S + 8 H₂O', SO3: '2 MnO₄⁻ + 5 SO₂ + 2 H₂O → 2 Mn²⁺ + 5 SO₄²⁻ + 4 H⁺', NO2: '2 MnO₄⁻ + 5 NO₂⁻ + 6 H⁺ → 2 Mn²⁺ + 5 NO₃⁻ + 3 H₂O', Ox: '2 MnO₄⁻ + 5 C₂O₄²⁻ + 16 H⁺ → 2 Mn²⁺ + 10 CO₂ + 8 H₂O', I: '2 MnO₄⁻ + 10 I⁻ + 16 H⁺ → 2 Mn²⁺ + 5 I₂ + 8 H₂O', Br: '2 MnO₄⁻ + 10 Br⁻ + 16 H⁺ → 2 Mn²⁺ + 5 Br₂ + 8 H₂O' } },

    // the groups, one after the other in one tube; a solid that falls is filtered off
    g1: { cat: 'group', about: 'cation', step: 1, show: { '': 'none', Pb: 'pWhite' }, eq: { Pb: 'Pb²⁺ + 2 Cl⁻ → PbCl₂↓' }, more: ['pBlack'] },
    g2: { cat: 'group', about: 'cation', step: 2, show: { '': 'none', Pb: 'pBlack', Cu: 'pBlack', Fe: 'pCloudy' }, also: { Fe: ['none'] }, eq: { Pb: 'Pb²⁺ + H₂S → PbS↓ + 2 H⁺', Cu: 'Cu²⁺ + H₂S → CuS↓ + 2 H⁺', Fe: '2 Fe³⁺ + H₂S → 2 Fe²⁺ + S↓ + 2 H⁺' }, more: ['pWhite'] },
    g3: { cat: 'group', about: 'cation', step: 3, show: { '': 'none', Al: 'pWhite', Fe: 'pBrown' }, also: { Mn: ['pCloudy'] }, eq: { Al: 'Al³⁺ + 3 NH₃ + 3 H₂O → Al(OH)₃↓ + 3 NH₄⁺', Fe: 'Fe³⁺ + 3 NH₃ + 3 H₂O → Fe(OH)₃↓ + 3 NH₄⁺' }, more: ['pBlack'] },
    g4: { cat: 'group', about: 'cation', step: 4, show: { '': 'none', Zn: 'pWhite', Mn: 'pFlesh', Ni: 'pBlack', Co: 'pBlack' }, eq: { Zn: 'Zn²⁺ + S²⁻ → ZnS↓', Mn: 'Mn²⁺ + S²⁻ → MnS↓', Ni: 'Ni²⁺ + S²⁻ → NiS↓', Co: 'Co²⁺ + S²⁻ → CoS↓' } },
    g5: { cat: 'group', about: 'cation', step: 5, show: { '': 'none', Ba: 'pWhite', Sr: 'pWhite', Ca: 'pWhite' }, also: { Mg: ['pCloudy'] }, eq: { Ba: 'Ba²⁺ + CO₃²⁻ → BaCO₃↓', Sr: 'Sr²⁺ + CO₃²⁻ → SrCO₃↓', Ca: 'Ca²⁺ + CO₃²⁻ → CaCO₃↓' }, more: ['pYellow'] },
    g6: { cat: 'group', about: 'cation', step: 6, show: { '': 'none', Mg: 'pWhite' }, eq: { Mg: 'Mg²⁺ + NH₃ + HPO₄²⁻ → MgNH₄PO₄↓' }, more: ['pYellow'] },

    // with the solid of a group, dissolved again
    iodide: { cat: 'sure', about: 'cation', gate: [1, 2], show: { Pb: 'pYellow', Cu: 'brownPale' }, also: { Cu: ['sBrown'] }, eq: { Pb: 'Pb²⁺ + 2 I⁻ → PbI₂↓', Cu: '2 Cu²⁺ + 4 I⁻ → 2 CuI↓ + I₂' }, more: ['pWhite'] },
    chromate: { cat: 'sure', about: 'cation', gate: [1, 2, 5], show: { Pb: 'pYellow', Ba: 'pYellow', Cu: 'none', Sr: 'none', Ca: 'none' }, eq: { Pb: 'Pb²⁺ + CrO₄²⁻ → PbCrO₄↓', Ba: 'Ba²⁺ + CrO₄²⁻ → BaCrO₄↓' }, more: ['pWhite'] },
    sulphate: { cat: 'sure', about: 'cation', gate: [1, 2, 5], show: { Pb: 'pWhite', Ba: 'pWhite', Sr: 'pWhite', Cu: 'none', Ca: 'none' }, also: { Ca: ['pCloudy'] }, eq: { Pb: 'Pb²⁺ + SO₄²⁻ → PbSO₄↓', Ba: 'Ba²⁺ + SO₄²⁻ → BaSO₄↓', Sr: 'Sr²⁺ + SO₄²⁻ → SrSO₄↓' }, more: ['pCloudy'] },
    ammonia: { cat: 'sure', about: 'cation', gate: [2], show: { Pb: 'pWhite', Cu: 'sDeepBlue' }, eq: { Pb: 'Pb²⁺ + 2 NH₃ + 2 H₂O → Pb(OH)₂↓ + 2 NH₄⁺', Cu: 'Cu²⁺ + 4 NH₃ → [Cu(NH₃)₄]²⁺' }, more: ['pBrown'] },
    ferro: { cat: 'sure', about: 'cation', gate: [2, 3, 4], show: { Pb: 'pWhite', Cu: 'pChoc', Fe: 'pPrussian', Al: 'none', Zn: 'pWhite', Mn: 'pWhite', Ni: 'pGreen', Co: 'pGreen' }, also: { Mn: ['pFlesh'] },
      eq: { Pb: '2 Pb²⁺ + [Fe(CN)₆]⁴⁻ → Pb₂[Fe(CN)₆]↓', Cu: '2 Cu²⁺ + [Fe(CN)₆]⁴⁻ → Cu₂[Fe(CN)₆]↓', Fe: '4 Fe³⁺ + 3 [Fe(CN)₆]⁴⁻ → Fe₄[Fe(CN)₆]₃↓', Zn: '2 Zn²⁺ + [Fe(CN)₆]⁴⁻ → Zn₂[Fe(CN)₆]↓', Mn: '2 Mn²⁺ + [Fe(CN)₆]⁴⁻ → Mn₂[Fe(CN)₆]↓', Ni: '2 Ni²⁺ + [Fe(CN)₆]⁴⁻ → Ni₂[Fe(CN)₆]↓', Co: '2 Co²⁺ + [Fe(CN)₆]⁴⁻ → Co₂[Fe(CN)₆]↓' } },
    naoh: { cat: 'sure', about: 'cation', gate: [3, 4], show: { Fe: 'pBrown', Al: 'pWhiteEx', Zn: 'pWhiteEx', Mn: 'pBrowning', Ni: 'pGreen', Co: 'pBluePink' }, also: { Co: ['pPink'] },
      eq: { Fe: 'Fe³⁺ + 3 OH⁻ → Fe(OH)₃↓', Al: 'Al³⁺ + 3 OH⁻ → Al(OH)₃↓; Al(OH)₃ + OH⁻ → [Al(OH)₄]⁻', Zn: 'Zn²⁺ + 2 OH⁻ → Zn(OH)₂↓; Zn(OH)₂ + 2 OH⁻ → [Zn(OH)₄]²⁻', Mn: 'Mn²⁺ + 2 OH⁻ → Mn(OH)₂↓; 4 Mn(OH)₂ + O₂ → 4 MnO(OH) + 2 H₂O', Ni: 'Ni²⁺ + 2 OH⁻ → Ni(OH)₂↓', Co: 'Co²⁺ + 2 OH⁻ → Co(OH)₂↓' } },
    thio: { cat: 'sure', about: 'cation', gate: [3, 4], show: { Fe: 'sRed', Al: 'none', Zn: 'none', Mn: 'none', Ni: 'none', Co: 'layBlue' }, eq: { Fe: 'Fe³⁺ + SCN⁻ → [Fe(SCN)]²⁺', Co: 'Co²⁺ + 4 SCN⁻ → [Co(SCN)₄]²⁻' } },
    lake: { cat: 'sure', about: 'cation', gate: [3], show: { Al: 'lake', Fe: 'pBrown' }, eq: { Al: 'Al³⁺ + 3 NH₃ + 3 H₂O → Al(OH)₃↓ + 3 NH₄⁺', Fe: 'Fe³⁺ + 3 NH₃ + 3 H₂O → Fe(OH)₃↓ + 3 NH₄⁺' }, more: ['none'] },
    dmg: { cat: 'sure', about: 'cation', gate: [4], show: { Zn: 'none', Mn: 'none', Ni: 'pRed', Co: 'sBrown' }, also: { Mn: ['pBrowning', 'sBrown'], Co: ['none'] }, eq: { Ni: 'Ni²⁺ + 2 C₄H₈N₂O₂ + 2 NH₃ → Ni(C₄H₇N₂O₂)₂↓ + 2 NH₄⁺' } },
    oxalate: { cat: 'sure', about: 'cation', gate: [5], show: { Ba: 'pWhite', Sr: 'pWhite', Ca: 'pWhite' }, also: { Ba: ['pCloudy'] }, eq: { Ba: 'Ba²⁺ + C₂O₄²⁻ → BaC₂O₄↓', Sr: 'Sr²⁺ + C₂O₄²⁻ → SrC₂O₄↓', Ca: 'Ca²⁺ + C₂O₄²⁻ → CaC₂O₄↓' }, more: ['none', 'pCloudy'] }
  };

  /* Testing a gas. Keys are the observations of the gas; anything else gives no change.
     fair: gases that also give a little white smoke with ammonia, so that answer is not marked wrong */
  const TESTERS = {
    lime: { shows: 'milky', yes: ['bubbles', 'match'] },
    lead: { shows: 'paperBlack', yes: ['eggs'] },
    dichromate: { shows: 'paperGreen', yes: ['match', 'eggs'] },
    starch: { shows: 'paperBlue', yes: ['brownGas', 'bromine', 'iodine'] },
    rodNH3: { shows: 'smoke', yes: ['hclGas', 'bromine'], fair: ['match', 'vinegar', 'brownGas', 'eggs', 'iodine'] },
    litmus: { shows: 'litmusBlue', yes: ['ammonia'] }, rodHCl: { shows: 'smoke', yes: ['ammonia'] }, nessler: { shows: 'pBrown', yes: ['ammonia'] }
  };
  const TESTER_EQ = {
    lime: { bubbles: 'Ca(OH)₂ + CO₂ → CaCO₃↓ + H₂O', match: 'Ca(OH)₂ + SO₂ → CaSO₃↓ + H₂O' }, lead: { eggs: '(CH₃COO)₂Pb + H₂S → PbS↓ + 2 CH₃COOH' },
    dichromate: { match: 'Cr₂O₇²⁻ + 3 SO₂ + 2 H⁺ → 2 Cr³⁺ + 3 SO₄²⁻ + H₂O', eggs: 'Cr₂O₇²⁻ + 3 H₂S + 8 H⁺ → 2 Cr³⁺ + 3 S + 7 H₂O' },
    starch: { brownGas: '2 NO₂ + 2 I⁻ → I₂ + 2 NO₂⁻', bromine: 'Br₂ + 2 I⁻ → I₂ + 2 Br⁻' }, rodNH3: { hclGas: 'NH₃ + HCl → NH₄Cl', bromine: 'NH₃ + HBr → NH₄Br' }, rodHCl: { ammonia: 'NH₃ + HCl → NH₄Cl' },
    nessler: { ammonia: '2 [HgI₄]²⁻ + NH₃ + 3 OH⁻ → HgO·Hg(NH₂)I↓ + 7 I⁻ + 2 H₂O' }
  };

  // What the hot dry tube tells: the ions that each observation points to. Anything not listed fits every ion.
  const HEAT_FITS = {
    cation: { htSub: ['NH4'], ammonia: ['NH4'], htWhite: ['Cu'], htBlue: ['Co'], htZinc: ['Zn'], htBlack: ['Cu', 'Mn', 'Ni', 'Co'] },
    anion: { htSub: ['Cl', 'Br', 'I'], brownGas: ['NO3', 'NO2'], vinegar: ['Ac'], hclGas: ['Cl'], match: ['SO3'], iodine: ['I'] }
  };

  // What a test shows with a salt: { obs, also, eq, gas }. `tester` tests the gas that the test gives off.
  function run(salt, test, tester) {
    const s = SALTS[salt], T = TESTS[test];
    if (test === 'look') return { obs: s.colour, also: s.altColour || [], eq: '' };
    if (test === 'heat') return { obs: s.heat, also: s.alt, eq: '' };
    const ion = s[T.about], obs = T.show[ion] || T.show[''] || 'none', base = { obs, also: (T.also || {})[ion] || [], eq: (T.eq || {})[ion] || '' };
    if (!tester) return base;
    const P = TESTERS[tester], yes = P.yes.includes(obs);
    return { obs: yes ? P.shows : 'none', also: !yes && (P.fair || []).includes(obs) ? [P.shows] : [], eq: yes ? (TESTER_EQ[tester] || {})[obs] || '' : '' };
  }
  const right = (salt, row) => { const r = run(salt, row.test, row.tester); return r.obs === row.obs || r.also.includes(row.obs); };

  // The ions of one kind that could give this observation in this test. Null when the test says nothing about that kind.
  function fits(kind, test, tester, obs) {
    const T = TESTS[test], all = Object.keys(kind === 'cation' ? CATIONS : ANIONS);
    if (T.about !== kind && T.about !== 'both') return null;
    if (test === 'heat') return HEAT_FITS[kind][obs] || all;
    return all.filter(ion => {
      if (T.gate && !T.gate.some(g => falls(ion, g))) return false;   // an ion that never gives this solid cannot be in it
      return Object.keys(SALTS).some(id => SALTS[id][kind] === ion && right(id, { test, tester, obs }));
    });
  }
  // What is left when every row of a table is taken together
  const left = (kind, rows) => rows.reduce((list, r) => { const f = fits(kind, r.test, r.tester, r.obs); return f ? list.filter(i => f.includes(i)) : list; }, Object.keys(kind === 'cation' ? CATIONS : ANIONS));

  // The observations a student chooses from: all that can occur in this test, and a few more
  function options(test, tester) {
    if (tester) return [TESTERS[tester].shows, 'none'];
    const T = TESTS[test], seen = new Set();
    Object.keys(SALTS).forEach(id => { const r = run(id, test); [r.obs, ...r.also].forEach(o => seen.add(o)); });
    if (T.show) Object.values(T.show).forEach(o => seen.add(o));
    (T.more || []).forEach(o => seen.add(o));
    const last = ['none', 'noGas', 'noAmmonia', 'noFruit', 'flNone', 'bdNone'];
    return [...seen].filter(o => !last.includes(o)).concat(last.filter(o => seen.has(o)));
  }

  // ---------- the group tube ----------
  const SOLID = ['pWhite', 'pBlack', 'pBrown', 'pFlesh'];   // milky sulphur is not a group precipitate
  const falls = (cation, step) => SOLID.includes(TESTS['g' + step].show[cation]);
  const found = (cation, done) => [1, 2, 3, 4, 5].filter(g => g <= done && falls(cation, g));   // groups whose solid is in hand
  function ready(test, cation, done) {   // can this test be done now?
    const T = TESTS[test];
    if (T.step) return done === T.step - 1;
    return !T.gate || found(cation, done).some(g => T.gate.includes(g));
  }

  // ---------- why a solid falls ----------
  /* Solubility products at 25 °C as pKsp. Sulphides: the form that falls first from solution (Martell and Smith).
     In water saturated with hydrogen sulphide, [H2S] = 0.1 M and [S2-] = K1 K2 [H2S] / [H+]^2. */
  const SULPHIDE = { Cu: 36.1, Pb: 27.5, Zn: 22.5, Co: 21.3, Ni: 19.4, Mn: 10.5 }, HYDROXIDE = { Fe: [38.8, 3], Al: [33.5, 3], Mn: [12.8, 2], Mg: [11.15, 2] };
  const K1K2 = 20.9, H2S = 0.1, AMOUNT = 0.03, PH_ACID = 0.3, PH_AMMONIA = 8.25;   // mol/L of each ion in the tube; pH in group 2, and in groups 3 and 4
  const mostS = (ion, pH) => -SULPHIDE[ion] + K1K2 + 1 - 2 * pH;                  // log of the most of the ion that stays dissolved with H2S
  const mostOH = (ion, pH) => -HYDROXIDE[ion][0] + HYDROXIDE[ion][1] * (14 - pH);  // the same without H2S
  const dropped = (kind, pH) => (kind === 'sulphide' ? Object.keys(SULPHIDE).filter(i => mostS(i, pH) < Math.log10(AMOUNT)) : Object.keys(HYDROXIDE).filter(i => mostOH(i, pH) < Math.log10(AMOUNT)));

  const api = { CATIONS, ANIONS, IONS, SALTS, TESTS, TESTERS, SULPHIDE, HYDROXIDE, AMOUNT, H2S, PH_ACID, PH_AMMONIA, formula, balance, saltName, choices, run, right, fits, left, options, falls, found, ready, mostS, mostOH, dropped };
  root.SaltKernel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
