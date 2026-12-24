/* Making and purifying salts: what happens on one of the eight benches.
   No page code and no text: it returns keys such as "powder.left", numbers, and equations, which are the same in every language.
   kind   way: which method makes a salt;  excess: copper(II) sulfate from an oxide;  neutral: common salt from an acid and an alkali;
          precip: an insoluble salt;  clean: crystals from an impure sample;  melt: melting points;
          double: Mohr's salt and potash alum;  oxalate: a complex salt of iron */
(function (root) {
  const TOL = 1e-9, two = x => Math.round(x * 100 + TOL) / 100;

  // ---------- which method? ----------
  /* excess: a solid that does not dissolve is added to an acid until some is left.  titrate: an acid and an alkali, measured with an indicator.
     mix: two salt solutions. For each salt the first entry is the method that works, then what each method shows and its equation. */
  const LEFT = 'left', WAYS = ['excess', 'titrate', 'mix'];
  const WAY = {
    copperSulfate: ['excess', { excess: [LEFT, 'CuO + H₂SO₄ → CuSO₄ + H₂O'], titrate: ['flask'], mix: ['none'] }],
    magnesiumSulfate: ['excess', { excess: [LEFT, 'MgCO₃ + H₂SO₄ → MgSO₄ + H₂O + CO₂'], titrate: ['flask'], mix: ['none'] }],
    sodiumChloride: ['titrate', { excess: ['dissolves', 'Na₂CO₃ + 2HCl → 2NaCl + H₂O + CO₂'], titrate: ['exact', 'NaOH + HCl → NaCl + H₂O'], mix: ['none'] }],
    potassiumNitrate: ['titrate', { excess: ['dissolves', 'K₂CO₃ + 2HNO₃ → 2KNO₃ + H₂O + CO₂'], titrate: ['exact', 'KOH + HNO₃ → KNO₃ + H₂O'], mix: ['none'] }],
    silverChloride: ['mix', { excess: ['none'], titrate: ['flask'], mix: ['falls', 'Ag⁺ + Cl⁻ → AgCl'] }],
    leadSulfate: ['mix', { excess: ['stops', 'PbCO₃ + H₂SO₄ → PbSO₄ + H₂O + CO₂'], titrate: ['flask'], mix: ['falls', 'Pb²⁺ + SO₄²⁻ → PbSO₄'] }]
  };
  const TARGETS = Object.keys(WAY), best = salt => WAY[salt][0], way = b => [WAY[b.target][1][b.method][0]];

  // ---------- molar masses, g/mol ----------
  const M = { CuO: 79.55, CuSO4: 159.6, vitriol: 249.7, NaCl: 58.44, FeSO4: 278.0, NH4: 132.1, mohr: 392.1, K2SO4: 174.3, Al2: 666.4, alum: 948.8, FeCl3: 162.2, oxalate: 491.2 };   // alum: K₂SO₄·Al₂(SO₄)₃·24H₂O, two moles of KAl(SO₄)₂·12H₂O

  // ---------- copper(II) sulfate ----------
  /* 50.0 mL of sulfuric acid of c mol/L.  powder: grams of copper(II) oxide;  y: the share of the crystals that is not lost on the way */
  const ACID = 0.05, ACIDS = [0.4, 0.55, 0.7, 0.8], POWDERS = [1, 1.5, 2, 2.5, 3, 3.5, 4];
  const least = c => POWDERS.find(p => p / M.CuO > ACID * c), blue = b => Math.min(b.powder / M.CuO, ACID * b.c) * M.vitriol * b.y / 100;
  const excess = b => (b.step === 'stir' ? [b.powder / M.CuO > ACID * b.c ? 'powder.left' : 'powder.gone'] : [b.how === 'cool' ? 'crystals.blue' : 'powder.white']);

  // ---------- common salt by titration ----------
  /* 25.0 mL of sodium hydroxide solution and hydrochloric acid of 0.40 mol/L.  V: mL of acid until the indicator changes;  s0: the burette before */
  const HCL = 0.4, neutral = b => [b.run === 'indicator' ? 'salt.tinted' : 'salt.white'], saltMass = V => V / 1000 * HCL * M.NaCl;

  // ---------- an insoluble salt ----------
  /* Barium chloride solution and another solution;  wash: the solid is washed n times, and silver nitrate is added to the last wash water.
     need: the first wash whose water stays clear */
  const WITHS = ['sulfate', 'carbonate', 'nitrate', 'chloride'], WASHES = [1, 2, 3, 4, 5, 6], NEEDS = [3, 4, 5, 6];
  function precip(b) {
    if (b.do === 'wash') return [b.n >= b.need ? 'none' : b.n === b.need - 1 ? 'solid.faint' : 'solid.white']; if (b.with === 'nitrate' || b.with === 'chloride') return ['none'];
    return [b.do === 'mix' ? 'solid.white' : b.with === 'sulfate' ? 'acid.stays' : 'acid.fizz'];
  }

  // ---------- crystals from an impure sample ----------
  /* total: grams of the impure sample.  dry: the share of the crystals that is not water of crystallisation.
     s: grams without that water which dissolve in 100 g of water: hot, in a cool room (20 °C), and in ice water (0 °C). */
  const IMPURE = {
    benzoic: { total: 5, dry: 1, hot: 100, s: { hot: 5.631, room: 0.29, ice: 0.17 }, volumes: [40, 50, 60, 70, 80, 100, 150] },
    alum: { total: 13.5, dry: 258.2 / 474.4, hot: 60, s: { hot: 24.75, room: 6.01, ice: 2.96 }, volumes: [10, 15, 20, 25, 30, 50] },
    vitriol: { total: 20, dry: M.CuSO4 / M.vitriol, hot: 60, s: { hot: 40, room: 20.7, ice: 14.3 }, volumes: [10, 15, 20, 25, 30, 50] }
  };
  const SAMPLES = Object.keys(IMPURE);
  // Grams of crystals that dissolve in W g of water. The crystals bring water of their own.
  const holds = (x, W, at) => W * x.s[at] / 100 / (x.dry - (1 - x.dry) * x.s[at] / 100);
  const pureMass = b => IMPURE[b.sample].total * b.pure / 100, melted = b => Math.min(pureMass(b), holds(IMPURE[b.sample], b.volume, 'hot'));   // what has dissolved in the hot water
  const back = b => Math.max(0, melted(b) - holds(IMPURE[b.sample], b.volume, b.cool)), enough = b => pureMass(b) <= holds(IMPURE[b.sample], b.volume, 'hot');
  const volumeFor = (sample, pure) => IMPURE[sample].volumes.find(volume => enough({ sample, pure, volume }));
  /* What a practical may use, such as "alum-72": the smallest volume that dissolves everything is clear of the limit by 3 %, is not the first or the last one, and gives the most crystals.
     Teacher codes hold the place in this list, so it must never change: kernel.test.js knows it by heart. */
  const PURES = SAMPLES.flatMap(sample => Array.from({ length: 36 }, (_, i) => 55 + i).filter(pure => {
    const v = IMPURE[sample].volumes, W = pure / 100 * IMPURE[sample].total / holds(IMPURE[sample], 1, 'hot'), i = v.findIndex(x => x >= W), ice = k => back({ sample, pure, volume: v[k], cool: 'ice' });
    return i > 0 && i < v.length - 1 && v[i] > W * 1.03 && v[i - 1] < W * 0.97 && ice(i) > ice(i - 1) + 0.019 * IMPURE[sample].total;
  }).map(pure => sample + '-' + pure));
  function clean(b) {
    if (b.step === 'hot') return [enough(b) ? 'hot.clear' : 'hot.left']; if (b.step === 'paper') return [enough(b) ? 'paper.dirt' : 'paper.both'];
    return [back(b) < 0.02 ? 'empty' : 'liquor'];
  }

  // ---------- melting points ----------
  /* mp in °C and the heat of melting in kJ/mol. A mixture is worked out as an ideal one: each substance stops being solid where
     ln x = -H/R (1/T - 1/Tm). An equal mixture starts to melt at its eutectic point and is all liquid at the higher of the two curves. */
  const MELT = { naphthalene: [80, 19.1], acetanilide: [114, 21.7], benzoic: [122, 18.0], cinnamic: [133, 22.2], urea: [133, 14.5], salicylic: [159, 24.6] }, SUBSTANCES = Object.keys(MELT);
  const liquid = (k, x) => 1 / (1 / (MELT[k][0] + 273.15) - Math.log(x) * 8.314e-3 / MELT[k][1]) - 273.15;
  function eutectic(a, b) { let lo = 1e-6, hi = 1 - 1e-6; for (let i = 0; i < 60; i++) { const x = (lo + hi) / 2; if (liquid(a, x) < liquid(b, 1 - x)) lo = x; else hi = x; } return liquid(a, lo); }
  const FAST = { start: 3, end: 7 };   // when the bath is heated too fast, the thermometer is ahead of the sample
  // [first drop, all liquid].  tube: crude, clean, or the name of a known substance that is mixed with the clean sample
  function range(X, tube, imp) {
    const mp = MELT[X][0]; if (tube === 'clean' || tube === X) return [mp - 1, mp]; if (tube === 'crude') { const end = Math.round(liquid(X, 1 - imp / 100)); return [end - 6, end]; }
    return [Math.round(eutectic(X, tube)), Math.round(Math.max(liquid(X, 0.5), liquid(tube, 0.5)))];
  }
  const melt = b => range(b.X, b.tube, b.imp)[b.read === 'start' ? 0 : 1] + (b.rate === 'fast' ? FAST[b.read] : 0);

  // ---------- double salts ----------
  /* first: grams of the salt that is given, one for each size;  a, b: molar masses of the first and the second salt;  c: of the crystals, for one mole of each */
  const DOUBLE = {
    mohr: { first: [5, 6, 7, 8], a: M.FeSO4, b: M.NH4, c: M.mohr, seconds: [2, 2.5, 3, 3.5, 4, 4.5], signs: ['FeSO₄·7H₂O', '(NH₄)₂SO₄', '(NH₄)₂Fe(SO₄)₂·6H₂O'], eq: '(NH₄)₂SO₄ + FeSO₄ + 6H₂O → (NH₄)₂Fe(SO₄)₂·6H₂O' },
    alum: { first: [2, 2.2, 2.5, 2.8], a: M.K2SO4, b: M.Al2, c: M.alum, seconds: [7, 8, 9, 10, 11, 12], signs: ['K₂SO₄', 'Al₂(SO₄)₃·18H₂O', 'KAl(SO₄)₂·12H₂O'], eq: 'K₂SO₄ + Al₂(SO₄)₃ + 24H₂O → 2KAl(SO₄)₂·12H₂O' }
  };
  const DOUBLES = Object.keys(DOUBLE), firstOf = b => DOUBLE[b.salt].first[b.size], fits = b => DOUBLE[b.salt].seconds.find(m => m / DOUBLE[b.salt].b > firstOf(b) / DOUBLE[b.salt].a);
  const fullDouble = b => firstOf(b) / DOUBLE[b.salt].a * DOUBLE[b.salt].c, doubled = b => Math.min(firstOf(b) / DOUBLE[b.salt].a, b.second / DOUBLE[b.salt].b) * DOUBLE[b.salt].c * b.y / 100;
  const double = b => (b.step === 'colour' ? [b.salt === 'mohr' ? (b.acid === 'with' ? 'green.pale' : 'brown') : b.acid === 'with' ? 'stays.clear' : 'cloudy'] : [b.speed === 'slow' ? 'large' : 'small']);

  // ---------- potassium iron(III) oxalate ----------
  // m: grams of iron(III) chloride. All the other substances are added in a small excess.
  const fullOxalate = b => b.m / M.FeCl3 * M.oxalate;
  const oxalate = b => ({ mix: ['brown.solid'], dissolve: [b.liquid === 'water' ? 'solid.stays' : 'green.liquid'], grow: [b.place === 'dark' ? 'green.crystals' : 'yellow.powder'] }[b.step]);

  // ---------- all benches ----------
  // The unit of what is read from an instrument, or null when the student says in words what there is to see
  const unit = b => (b.kind === 'melt' ? '°C' : b.kind === 'neutral' && b.see !== 'salt' ? 'mL' : b.step === 'weigh' ? 'g' : null);
  const value = b => (b.kind === 'melt' ? melt(b) : b.kind === 'neutral' ? two(b.s0 + (b.see === 'after' ? b.V : 0)) : two({ excess: blue, clean: back, double: doubled, oxalate: () => fullOxalate(b) * b.y / 100 }[b.kind](b)));
  // How far off a reading may be: the thermometer and the burette are read by eye; the balance shows digits, which may be rounded
  const near = b => ({ '°C': 1.51, mL: 0.101, g: 0.051 }[unit(b)]);
  const truths = b => new Set(unit(b) ? [] : { way, excess, neutral, precip, clean, double, oxalate }[b.kind](b));
  function equation(b) {
    if (b.kind === 'way') return WAY[b.target][1][b.method][1] || null;
    if (b.kind === 'excess') return b.step === 'stir' ? 'CuO + H₂SO₄ → CuSO₄ + H₂O' : b.step === 'heat' && b.how === 'dry' ? 'CuSO₄·5H₂O → CuSO₄ + 5H₂O' : null;
    if (b.kind === 'neutral') return 'NaOH + HCl → NaCl + H₂O';
    if (b.kind === 'precip') return b.do === 'wash' ? (b.n < b.need ? 'Ag⁺ + Cl⁻ → AgCl' : null) : b.with === 'sulfate' ? 'Ba²⁺ + SO₄²⁻ → BaSO₄' : b.with === 'carbonate' ? (b.do === 'mix' ? 'Ba²⁺ + CO₃²⁻ → BaCO₃' : 'BaCO₃ + 2HCl → BaCl₂ + H₂O + CO₂') : null;
    if (b.kind === 'double') return b.step === 'colour' && b.acid === 'without' ? (b.salt === 'mohr' ? '4Fe²⁺ + O₂ + 10H₂O → 4Fe(OH)₃ + 8H⁺' : 'Al³⁺ + 3H₂O → Al(OH)₃ + 3H⁺') : DOUBLE[b.salt].eq;
    if (b.kind === 'oxalate') return { mix: 'FeCl₃ + 3KOH → Fe(OH)₃ + 3KCl', dissolve: b.liquid === 'water' ? null : '2Fe(OH)₃ + 3H₂C₂O₄ + 3K₂C₂O₄ → 2K₃[Fe(C₂O₄)₃] + 6H₂O', grow: b.place === 'light' ? '2K₃[Fe(C₂O₄)₃] → 2FeC₂O₄ + 3K₂C₂O₄ + 2CO₂' : null }[b.step] || null;
    return null;
  }

  const api = { WAYS, WAY, TARGETS, best, M, ACID, ACIDS, POWDERS, least, HCL, saltMass, WITHS, WASHES, NEEDS, IMPURE, SAMPLES, PURES, holds, pureMass, melted, back, enough, volumeFor, MELT, SUBSTANCES, eutectic, range, melt, DOUBLE, DOUBLES, firstOf, fits, fullDouble, fullOxalate, unit, value, near, truths, equation };
  root.CrystalsKernel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
