/* Making organic compounds: what happens on one of the four benches.
   No page code and no text: it returns keys such as "crystals", numbers, and equations, which are the same in every language.
   kind   dba: dibenzalacetone;  pair: which compounds can condense;  amide: acetanilide;  iodoform: the iodoform reaction */
(function (root) {
  const TOL = 1e-9, two = x => Math.round(x * 100 + TOL) / 100;

  // ---------- molar masses, g/mol ----------
  const M = { acetone: 58.08, benzal: 106.12, dba: 234.29, aniline: 93.13, anhydride: 102.09, amide: 135.17, iodine: 253.8, iodoform: 393.7 };

  // ---------- dibenzalacetone ----------
  /* m: grams of propanone.  ratio: moles of benzaldehyde to moles of propanone. One propanone has two ends that can react.
     ketone 1 : 4, most of it stops after one end;  two 2 : 1;  aldehyde 4 : 1, benzaldehyde is left over and makes the solid sticky */
  const RATIOS = ['ketone', 'two', 'aldehyde'], MIXED = { ketone: 'oil', two: 'crystals', aldehyde: 'sticky' };
  const MELTS = { crude: 107, pure: 111 };   // °C, when all of it is liquid
  const needBenzal = m => 2 * m / M.acetone * M.benzal, fullDba = b => b.m / M.acetone * M.dba;

  // ---------- which compounds can condense? ----------
  // sub: a compound that is mixed with benzaldehyde and dilute alkali. true: it has hydrogen on the carbon next to C=O
  const SUBS = { propanone: true, acetophenone: true, benzophenone: false, dimethyl: false }, TESTS = Object.keys(SUBS);
  // Melting points of the products with two aldehydes for one ketone, °C
  const ALDS = ['benzal', 'cinnamal', 'tolual'], KETS = ['propanone', 'pentanone', 'hexanone'];
  const PRODUCT = { benzal: [111, 189, 118], cinnamal: [144, 225, 180], tolual: [175, 236, 170] };
  const product = (ald, ket) => PRODUCT[ald][KETS.indexOf(ket)];

  // ---------- acetanilide ----------
  // first: grams of aniline, one for each size;  second: grams of ethanoic anhydride
  const FIRSTS = [4, 5, 6, 7], SECONDS = [3, 4, 5, 6, 7, 8, 9];
  const firstOf = b => FIRSTS[b.size], fits = b => SECONDS.find(m => m / M.anhydride > firstOf(b) / M.aniline), fullAmide = b => firstOf(b) / M.aniline * M.amide;
  const amide = b => Math.min(firstOf(b) / M.aniline, b.second / M.anhydride) * M.amide * b.y / 100;

  // ---------- iodoform ----------
  // m: grams of iodine, with more than enough propanone. LIQUIDS: true when the compound has a CH₃CO group, or a CH₃CH(OH) group that iodine turns into one
  const LIQUIDS = { ethanol: true, methanol: false, propan2: true, propan1: false, propanone: true, pentan2: true, pentan3: false, ethanal: true }, SHELF = Object.keys(LIQUIDS);
  const fullIodoform = b => b.m / M.iodine / 3 * M.iodoform;

  // ---------- all benches ----------
  const unit = b => (b.step === 'melt' ? '°C' : b.step === 'weigh' ? 'g' : null);   // of what is read from an instrument, or null when the student says in words what there is to see
  const value = b => (b.step === 'melt' ? (b.kind === 'dba' ? MELTS[b.sample] : product(b.ald, b.ket)) : two(b.kind === 'amide' ? amide(b) : (b.kind === 'dba' ? fullDba : fullIodoform)(b) * b.y / 100));
  const near = b => ({ '°C': 1.51, g: 0.051 }[unit(b)]);   // how far off a reading may be: the thermometer is read by eye; the balance shows digits, which may be rounded
  function truth(b) {
    if (b.kind === 'dba') return MIXED[b.ratio]; if (b.kind === 'pair') return SUBS[b.sub] ? 'solid.yellow' : 'no.solid';
    if (b.kind === 'amide') return b.step === 'pour' ? (b.agent === 'anhydride' ? 'solid.white' : 'little.solid') : b.zinc === 'with' ? 'white.crystals' : 'brown.crystals';
    return b.step === 'alkali' ? (b.amount === 'few' ? 'brown.stays' : 'solid.pale') : LIQUIDS[b.sub] ? 'solid.pale' : 'fades';
  }
  const truths = b => new Set(unit(b) ? [] : [truth(b)]);
  const EQ = {
    dba: '2C₆H₅CHO + CH₃COCH₃ → (C₆H₅CH=CH)₂CO + 2H₂O', one: 'C₆H₅CHO + CH₃COCH₃ → C₆H₅CH=CHCOCH₃ + H₂O', chalcone: 'C₆H₅CHO + C₆H₅COCH₃ → C₆H₅CH=CHCOC₆H₅ + H₂O',
    amide: 'C₆H₅NH₂ + (CH₃CO)₂O → C₆H₅NHCOCH₃ + CH₃COOH', iodoform: 'CH₃COCH₃ + 3I₂ + 4NaOH → CHI₃ + CH₃COONa + 3NaI + 3H₂O',
    ethanol: 'CH₃CH₂OH + 4I₂ + 6NaOH → CHI₃ + HCOONa + 5NaI + 5H₂O', ethanal: 'CH₃CHO + 3I₂ + 4NaOH → CHI₃ + HCOONa + 3NaI + 3H₂O', propan2: 'CH₃CH(OH)CH₃ + 4I₂ + 6NaOH → CHI₃ + CH₃COONa + 5NaI + 5H₂O', pentan2: 'CH₃COCH₂CH₂CH₃ + 3I₂ + 4NaOH → CHI₃ + CH₃CH₂CH₂COONa + 3NaI + 3H₂O'
  };
  function equation(b) {
    if (b.kind === 'dba') return b.step === 'melt' ? null : b.step === 'mix' && b.ratio === 'ketone' ? EQ.one : EQ.dba;
    if (b.kind === 'pair') return b.step === 'melt' ? null : { propanone: EQ.dba, acetophenone: EQ.chalcone }[b.sub] || null;
    if (b.kind === 'amide') return b.step === 'pour' && b.agent === 'acid' ? null : EQ.amide;
    return b.step === 'test' ? (b.sub === 'propanone' ? EQ.iodoform : EQ[b.sub]) || null : EQ.iodoform;
  }

  const api = { M, RATIOS, needBenzal, fullDba, SUBS, TESTS, ALDS, KETS, product, FIRSTS, SECONDS, firstOf, fits, fullAmide, LIQUIDS, SHELF, fullIodoform, EQ, unit, value, near, truths, equation };
  root.SynthesisKernel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
