/* Metals and reactions: what happens when two things meet on one of the nine benches.
   No page code and no text: it returns keys such as "coat.redBrown", and equations, which are the same in every language.
   kind   pair: an acid, an alkali or salt water with litmus, warm zinc or solid sodium carbonate;  strip: a strip of metal in a liquid;  water: a metal with cold water or steam;  solid: a solid and an acid;
          ph: a drop on indicator paper;  rust: six nails;  heat: a solid in a hot tube;  type: four reactions;  halo: a halogen and a salt */
(function (root) {
  // ---------- metals ----------
  // The most reactive first. H stands for hydrogen: a metal above it pushes hydrogen out of a dilute acid.
  const ORDER = ['K', 'Na', 'Ca', 'Mg', 'Al', 'Zn', 'Fe', 'H', 'Cu', 'Ag'], CHARGE = { K: 1, Na: 1, Ca: 2, Mg: 2, Al: 3, Zn: 2, Fe: 2, H: 1, Cu: 2, Ag: 1 };
  const STRIPS = ['Mg', 'Al', 'Zn', 'Fe', 'Cu', 'Ag'];
  const above = (a, b) => ORDER.indexOf(a) < ORDER.indexOf(b);
  const SUP = { 1: '⁺', 2: '²⁺', 3: '³⁺' }, SUB = '₀₁₂₃₄₅₆₇₈₉', ion = x => x + SUP[CHARGE[x]], times = n => (n === 1 ? '' : String(n));

  /* A strip of `metal` in the liquid of `salt`: a solution with ions of that metal, or dilute acid for H.
     rubbed: the oxide skin was taken off. Only the skin of aluminium is tight enough to stop everything.
     Magnesium in an aluminium solution makes bubbles of hydrogen and a white cloud. No aluminium metal forms in water. */
  const ION = { Mg: 'colourless', Al: 'colourless', Zn: 'colourless', Fe: 'paleGreen', Cu: 'blue', Ag: 'colourless', H: 'colourless' };
  const COAT = { Zn: 'dark', Fe: 'dark', Cu: 'redBrown', Ag: 'silver' };
  function strip(s) {
    const on = above(s.metal, s.salt) && !(s.metal === 'Al' && s.rubbed === false), acid = s.salt === 'H', odd = on && s.metal === 'Mg' && s.salt === 'Al';
    return { on, odd, coat: on && !acid && !odd ? COAT[s.salt] : null, fizz: on && (acid || s.metal === 'Mg') ? (acid ? { Mg: 1, Al: 0.5, Zn: 0.5, Fe: 0.2 }[s.metal] : 0.25) : 0, cloud: odd, before: ION[s.salt], after: on && !odd ? ION[s.metal] : ION[s.salt] };
  }
  function ionic(a, b) {   // a pushes b out of its solution
    const p = CHARGE[a], q = CHARGE[b]; let n = q, m = p; if (n % 2 === 0 && m % 2 === 0) { n /= 2; m /= 2; }
    if (b === 'H') { if (m % 2) { n *= 2; m *= 2; } return `${times(n)}${a} + ${times(m)}H⁺ → ${times(n)}${ion(a)} + ${times(m / 2)}H₂`; }
    return `${times(n)}${a} + ${times(m)}${ion(b)} → ${times(n)}${ion(a)} + ${times(m)}${b}`;
  }

  /* Metals with water. cold: what a small piece does in cold water; steam: what the hot metal does in steam.
     Potassium, sodium and calcium are never put into steam, copper does nothing in either. */
  const WATER = {
    K: { cold: ['flame', 1], eq: '2K + 2H₂O → 2KOH + H₂' }, Na: { cold: ['ball', 0.8], eq: '2Na + 2H₂O → 2NaOH + H₂' }, Ca: { cold: ['stream', 0.6], eq: 'Ca + 2H₂O → Ca(OH)₂ + H₂' },
    Mg: { cold: ['few', 0.05], eq: 'Mg + 2H₂O → Mg(OH)₂ + H₂', steam: ['bright', 1], eqSteam: 'Mg + H₂O → MgO + H₂' }, Zn: { steam: ['yellow', 0.5], eqSteam: 'Zn + H₂O → ZnO + H₂' }, Fe: { steam: ['glow', 0.3], eqSteam: '3Fe + 4H₂O ⇌ Fe₃O₄ + 4H₂' }, Cu: {}
  };
  const NEVER = ['K', 'Na', 'Ca'];
  function water(s) { const w = WATER[s.metal], a = s.by === 'steam' ? w.steam : w.cold; return { never: s.by === 'steam' && NEVER.includes(s.metal), id: a ? a[0] : 'none', force: a ? a[1] : 0, eq: a ? (s.by === 'steam' ? w.eqSteam : w.eq) : null }; }

  // ---------- a solid and a dilute acid ----------
  // sort: metal, oxide or carbonate;  gas: what comes off;  liquid: the colour of the salt solution, with sulfuric and with hydrochloric acid
  const METAL = m => ({ sort: 'metal', of: m }), OXIDE = m => ({ sort: 'oxide', of: m }), CARBONATE = m => ({ sort: 'carbonate', of: m });
  const SOLIDS = { Mg: METAL('Mg'), Zn: METAL('Zn'), Fe: METAL('Fe'), Cu: METAL('Cu'), MgO: OXIDE('Mg'), ZnO: OXIDE('Zn'), CuO: OXIDE('Cu'), MgCO3: CARBONATE('Mg'), CuCO3: CARBONATE('Cu'), Na2CO3: CARBONATE('Na') };
  const LOOK = { Mg: 'grey', Zn: 'grey', Fe: 'darkGrey', Cu: 'redBrown', MgO: 'white', ZnO: 'white', CuO: 'black', MgCO3: 'white', CuCO3: 'green', Na2CO3: 'white' };
  const SORTS = ['metal', 'oxide', 'carbonate'], TOOLS = ['none', 'litSplint', 'limewater'];
  const SIGN = { H2: { litSplint: 'pop', limewater: 'clear' }, CO2: { litSplint: 'out', limewater: 'milky' }, none: { litSplint: 'burns', limewater: 'clear' } };
  const FORCE = { Mg: 1, Zn: 0.5, Fe: 0.2, MgCO3: 0.8, CuCO3: 0.7, Na2CO3: 0.9 };
  const pretty = x => x.replace(/\d/g, d => SUB[d]);
  function solid(s) {
    const { sort, of } = SOLIDS[s.solid], on = !(sort === 'metal' && of === 'Cu'), gas = !on || sort === 'oxide' ? 'none' : sort === 'metal' ? 'H2' : 'CO2';
    const liquid = !on ? 'colourless' : of === 'Cu' ? (s.acid === 'hcl' ? 'blueGreen' : 'blue') : of === 'Fe' ? 'paleGreen' : 'colourless';
    return { on, sort, of, gas, liquid, colour: LOOK[s.solid], force: gas === 'none' ? 0 : FORCE[s.solid], sign: s.tool && s.tool !== 'none' ? SIGN[gas][s.tool] : null };
  }
  function solidEq(s) {
    const { sort, of } = SOLIDS[s.solid], hcl = s.acid === 'hcl', one = of === 'Na', x = pretty(s.solid);
    if (!solid(s).on) return null;
    const salt = hcl ? (one ? '2NaCl' : of + 'Cl₂') : (one ? 'Na₂SO₄' : of + 'SO₄');
    return `${x} + ${hcl ? '2HCl' : 'H₂SO₄'} → ${salt} + ${{ metal: 'H₂', oxide: 'H₂O', carbonate: 'H₂O + CO₂' }[sort]}`;
  }

  /* ---------- an acid, an alkali and salt water, with four tests ----------
     The zinc stands in hot water. It gives hydrogen with both the acid and the alkali, so it cannot tell them apart.
     Sodium carbonate dissolves in all three, and only the acid sets carbon dioxide free. The result has the shape of solid(). */
  const BOTTLES = ['hcl', 'naoh', 'nacl'], TESTS = ['litmusRed', 'litmusBlue', 'zinc', 'carbonate'], paper = s => s.test.startsWith('litmus');
  function pair(s) {
    if (paper(s)) return { turns: s.test === 'litmusRed' && s.bottle === 'naoh' ? 'blue' : s.test === 'litmusBlue' && s.bottle === 'hcl' ? 'red' : null };
    const zn = s.test === 'zinc', gas = s.bottle === 'hcl' ? (zn ? 'H2' : 'CO2') : zn && s.bottle === 'naoh' ? 'H2' : 'none';
    return { on: !zn || gas !== 'none', sort: zn ? 'metal' : 'carbonate', of: zn ? 'Zn' : 'Na', gas, liquid: 'colourless', colour: zn ? 'grey' : 'white', force: gas === 'none' ? 0 : !zn ? 0.9 : s.bottle === 'hcl' ? 0.6 : 0.3, sign: s.tool && s.tool !== 'none' ? SIGN[gas][s.tool] : null };
  }
  const PAIR_EQ = { hclzinc: 'Zn + 2HCl → ZnCl₂ + H₂', naohzinc: 'Zn + 2NaOH → Na₂ZnO₂ + H₂', hclcarbonate: 'Na₂CO₃ + 2HCl → 2NaCl + H₂O + CO₂' };

  // ---------- pH ----------
  // Typical values. The first nine are used in the practical. Real lemons, soaps and rain differ from these by one unit or more.
  const SAMPLES = { hcl: 1, lemon: 2.2, vinegar: 2.9, rain: 5.6, water: 7, soda: 8.3, soap: 9.8, limewater: 12.4, naoh: 13, milk: 6.6, washing: 11.4 };
  const PH_LIST = Object.keys(SAMPLES).slice(0, 9);
  const nature = p => (p < 6.95 ? 'acid' : p > 7.05 ? 'alkali' : 'neutral');
  /* The colour of an indicator between two values of pH is mixed. paper: litmus and universal indicator paper are strips.
     Universal indicator: the usual school chart. Red cabbage: the chart of the Royal Horticultural Society. The others: their usual ranges. */
  const INDICATORS = {
    universal: { paper: true, stops: [[1, '#d8232a'], [2, '#e23a26'], [3, '#ee6a22'], [4, '#f6931e'], [5, '#fbb91c'], [6, '#f4dc26'], [7, '#58b947'], [8, '#1f9d78'], [9, '#1b86b0'], [10, '#2263b4'], [11, '#3d4bab'], [12, '#55389b'], [13, '#5f2a88'], [14, '#5a1d76']] },
    litmusRed: { paper: true, stops: [[7, '#e0567a'], [8.3, '#4a63c9']] }, litmusBlue: { paper: true, stops: [[4.5, '#dc4a6e'], [7, '#5b74d6']] },   // a neutral liquid changes neither paper
    phenolphthalein: { stops: [[8.2, '#eef5f6'], [10, '#e0218a']] }, methylOrange: { stops: [[3.1, '#e5383b'], [4.4, '#f7c62f']] }, thymolphthalein: { stops: [[9.3, '#eef5f6'], [10.5, '#2456c4']] },
    cabbage: { stops: [[1, '#d92546'], [2, '#e14a80'], [4, '#b4559f'], [6, '#7d4a9e'], [8, '#4b52a6'], [10, '#2b7fb0'], [12, '#3f9d5a'], [14, '#d6c832']] }
  };
  const blend = (a, b, q) => { const n = parseInt(a.slice(1), 16), m = parseInt(b.slice(1), 16), f = s => Math.round((n >> s & 255) + ((m >> s & 255) - (n >> s & 255)) * q); return '#' + [16, 8, 0].map(s => f(s).toString(16).padStart(2, '0')).join(''); };
  function indicator(id, ph) { const q = INDICATORS[id].stops, i = q.findIndex(x => x[0] >= ph); return i < 0 ? q[q.length - 1][1] : i === 0 ? q[0][1] : blend(q[i - 1][1], q[i][1], (ph - q[i - 1][0]) / (q[i][0] - q[i - 1][0])); }
  // The names of the colours on the chart, for students who cannot tell them apart
  const NAMES = ['red', 'red', 'orangeRed', 'orange', 'yellowOrange', 'yellow', 'green', 'blueGreen', 'blue', 'blue', 'violet', 'violet', 'violet', 'violet'];

  // ---------- rust ----------
  /* Six nails. wet: water and air;  dry: air kept dry by calcium chloride;  boiled: boiled water under oil, so no air;
     salt: salt water and air;  grease and zinc: a coat on the nail, with water and air.
     `DAYS`: days in which the rust grows to 63% of what the picture can show. */
  const NAILS = ['wet', 'dry', 'boiled', 'salt', 'grease', 'zinc'], DAYS = { wet: 9, salt: 3.2 }, WEEK = 7;
  const rust = (nail, day) => (DAYS[nail] ? 1 - Math.exp(-day / DAYS[nail]) : 0);
  const rustName = r => (r < 0.03 ? 'none' : r < 0.7 ? 'some' : 'much');

  /* ---------- six solids in a hot tube ----------
     way: what happens;  hot: what can be seen in the flame;  less: the part of the mass that leaves the tube.
     A plug of wool keeps the iodine in the tube. Zinc oxide loses a trace of oxygen while it is hot and takes it back, too little to weigh here. */
  const WAYS = ['melt', 'sublime', 'colour', 'water', 'gas'], CHECKS = ['hot', 'cold', 'scale'], TUBE = 24.5, TAKEN = 2;   // g
  const STUFF = {
    wax: { way: 'melt', hot: 'melts', less: 0 }, iodine: { way: 'sublime', hot: 'vapour', less: 0 }, znO: { way: 'colour', hot: 'yellow', less: 0 },
    vitriol: { way: 'water', hot: 'drops', less: 90.08 / 249.69, eq: 'CuSO₄·5H₂O → CuSO₄ + 5H₂O' }, manganate: { way: 'gas', hot: 'crackle', less: 32 / 316.07, eq: '2KMnO₄ → K₂MnO₄ + MnO₂ + O₂' }, malachite: { way: 'gas', hot: 'black', less: 44.01 / 123.55, eq: 'CuCO₃ → CuO + CO₂' }
  };
  const weigh = (stuff, q) => TUBE + TAKEN * (1 - STUFF[stuff].less * q);

  // ---------- four reactions, one of each type ----------
  const TYPES = ['combine', 'decompose', 'displace', 'double'];
  const REACTIONS = {
    lime: { type: 'combine', shows: ['heat'], eq: 'CaO + H₂O → Ca(OH)₂' }, ferrous: { type: 'decompose', shows: ['brown'], eq: '2FeSO₄ → Fe₂O₃ + SO₂ + SO₃' },
    nails: { type: 'displace', shows: ['coat.redBrown', 'turn.green', 'fade.blue'], eq: 'Fe + CuSO₄ → FeSO₄ + Cu' }, barium: { type: 'double', shows: ['white'], eq: 'Na₂SO₄ + BaCl₂ → BaSO₄ + 2NaCl' }
  };

  // ---------- halogens ----------
  // free: the halogen that is there as such at the end. It colours the water, or the hexane on top once the tube was shaken with it.
  const HALOGENS = ['Cl', 'Br', 'I'], IN_WATER = { Cl: 'faintGreen', Br: 'orange', I: 'brown' }, IN_HEXANE = { Cl: 'pale', Br: 'orange', I: 'purple' };
  function halo(s) { const on = HALOGENS.indexOf(s.water) < HALOGENS.indexOf(s.salt), free = on ? s.salt : s.water; return { on, free, water: IN_WATER[free], top: s.hexane ? IN_HEXANE[free] : null }; }
  const HAL = { Cl: ['Cl₂', '2Cl⁻'], Br: ['Br₂', '2Br⁻'], I: ['I₂', '2I⁻'] };

  // ---------- what is true to say about a bench once the reaction is over ----------
  function truths(s) {
    const out = new Set(), add = (...k) => k.forEach(x => out.add(x));
    if (s.kind === 'strip') {
      const r = strip(s);
      if (r.coat) add('coat.' + r.coat); if (r.fizz) add('fizz'); if (r.cloud) add('cloud');
      if (r.on && !r.odd) { if (s.salt === 'Cu') add('fade.blue'); if (s.salt === 'Fe') add('fade.green'); if (s.metal === 'Fe') add('turn.green'); if (s.metal === 'Cu') add('turn.blue'); }
    } else if (s.kind === 'solid') {
      const r = solid(s);
      if (r.gas !== 'none') add('fizz'); else if (r.on) add('quiet');
      if (r.liquid === 'blue') add('turn.blue'); if (r.liquid === 'blueGreen') add('turn.blueGreen'); if (r.liquid === 'paleGreen') add('turn.green');
      if (r.sign) add('sign.' + r.sign); if (!r.on) add('none');
    } else if (s.kind === 'pair') {
      const r = pair(s); if (r.turns) add('lit.' + r.turns); else if (!paper(s)) { if (r.gas !== 'none') add('fizz'); else { add('none'); if (r.on) add('quiet'); } if (r.sign) add('sign.' + r.sign); }
    } else if (s.kind === 'ph') for (let n = 0; n <= 14; n++) { if (Math.abs(n - SAMPLES[s.sample]) <= 1) add('ph.' + n); }
    else if (s.kind === 'rust') add('rust.' + rustName(rust(s.nail, WEEK)));
    else if (s.kind === 'heat') { const r = STUFF[s.stuff]; add(s.check === 'hot' ? 'h.' + r.hot : s.check === 'cold' ? (r.less ? 'cold.changed' : 'cold.back') : r.less ? 'scale.less' : 'scale.same'); }
    else if (s.kind === 'type') add(...REACTIONS[s.r].shows);
    else if (s.kind === 'halo') {   // bromine and iodine colour the water even if nothing reacts, so a student may write down the colour or "No change"
      const r = halo(s); if (r.top) add('top.' + r.top); else { if (r.free !== 'Cl') add(r.free === 'Br' ? 'turn.orange' : 'turn.brown'); if (!r.on) add('none'); }
    }
    if (!out.size) add('none');
    return out;
  }
  function equation(s) {
    if (s.kind === 'strip') { const r = strip(s); return r.odd ? ionic('Mg', 'H') : r.on ? ionic(s.metal, s.salt) : null; }   // a solution of an aluminium salt is a weak acid
    if (s.kind === 'water') return water(s).eq;
    if (s.kind === 'solid') return solidEq(s); if (s.kind === 'pair') return PAIR_EQ[s.bottle + s.test] || null;
    if (s.kind === 'rust') return !DAYS[s.nail] ? null : '4Fe + 3O₂ + 2xH₂O → 2Fe₂O₃·xH₂O';
    if (s.kind === 'heat') return STUFF[s.stuff].eq || null;
    if (s.kind === 'type') return REACTIONS[s.r].eq;
    if (s.kind === 'halo') return halo(s).on ? `${HAL[s.water][0]} + ${HAL[s.salt][1]} → ${HAL[s.water][1]} + ${HAL[s.salt][0]}` : null;
    return null;
  }

  const api = { ORDER, CHARGE, STRIPS, above, ion, ionic, ION, strip, WATER, NEVER, water, SOLIDS, SORTS, TOOLS, SIGN, LOOK, pretty, solid, BOTTLES, TESTS, paper, pair, SAMPLES, PH_LIST, nature, INDICATORS, indicator, NAMES, NAILS, WEEK, rust, rustName, STUFF, WAYS, CHECKS, weigh, TYPES, REACTIONS, HALOGENS, halo, truths, equation };
  root.MetalKernel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
