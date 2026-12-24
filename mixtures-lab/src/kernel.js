/* Separating mixtures: what happens on one of the nine benches.
   No page code and no text: it returns keys such as "beam.path", numbers, and equations, which are the same in every language.
   kind   tell: solution, colloid or suspension;  split: a mixture and a method;  dyes, ions, amino: paper chromatography;
          sol: two sols are made, and unknown ones are tested;  dialysis;  emulsion: oil, water and an additive;  water: alum and four steps */
(function (root) {
  // ---------- solution, colloid, suspension ----------
  const TYPE = { salt: 'solution', sugar: 'solution', alum: 'solution', starch: 'colloid', milk: 'colloid', eggWhite: 'colloid', soil: 'suspension', chalk: 'suspension', sand: 'suspension' };
  const TYPES = ['solution', 'colloid', 'suspension'], SAMPLES = Object.keys(TYPE), TESTS = ['look', 'beam', 'filter', 'stand'];
  /* What can be seen. The first key is the clearest one, the others are true as well: thin starch or egg white can look almost clear,
     and grains of sand may or may not cross the beam while they sink. The liquid over sand is clear as well (truths), but this alone would hide the sand. */
  const LOOK = { salt: ['clear'], sugar: ['clear'], alum: ['clear'], starch: ['dim', 'clear'], milk: ['dim'], eggWhite: ['dim', 'clear'], soil: ['dim', 'grains'], chalk: ['dim', 'grains'], sand: ['grains', 'sinks'] };
  function see(sample, test) {
    const type = TYPE[sample];
    if (test === 'look') return LOOK[sample];
    if (test === 'beam') return type === 'solution' ? ['beam.none'] : sample === 'sand' ? ['beam.path', 'beam.none'] : ['beam.path'];
    if (test === 'filter') return type === 'suspension' ? ['paper.solid'] : ['paper.clean'];
    return type === 'suspension' ? ['sinks'] : ['stays'];
  }

  // ---------- a mixture and a method ----------
  const METHODS = ['funnel', 'sublime', 'extract', 'filter'];
  const BEST = { oilWater: ['funnel', 'part.layers'], amSalt: ['sublime', 'part.frost'], iodineWater: ['extract', 'part.violet'], nuts: ['extract', 'part.oil'], chalkWater: ['filter', 'part.paper'] };
  const MIXTURES = Object.keys(BEST), split = s => (BEST[s.mixture][0] === s.method ? [BEST[s.mixture][1]] : ['part.still']);

  // ---------- paper chromatography ----------
  /* Rf values. dyes: 0.1 % salt solution (Flinn Scientific, sample data). ions: acetone and hydrochloric acid (New Mexico Tech; cobalt is our estimate
     between nickel and copper). amino: butanol and ethanoic acid (biotopics.co.uk). bare: the colour before anything is sprayed on, spray: after it.
     All lanes stand on one sheet of paper, so the spots of the unknown are compared with known ones, as in a real test. */
  const PAPER = {
    dyes: { sprays: ['bare'], rf: { erythrosine: 0.10, allura: 0.31, indigo: 0.35, sunset: 0.52, tartrazine: 0.71, brilliant: 0.88 } },
    ions: { sprays: ['bare', 'ammonia', 'dmg'], rf: { Ni: 0.18, Co: 0.34, Cu: 0.50, Fe: 0.96 } },
    amino: { sprays: ['bare', 'ninhydrin'], rf: { lysine: 0.14, glycine: 0.26, alanine: 0.38, proline: 0.43, leucine: 0.73 } }
  };
  const isPaper = kind => kind in PAPER, HIDE = { dyes: 0, ions: 1, amino: 1 };   // with HIDE the spots can only be measured after a spray
  const pairs = kind => { const rf = PAPER[kind].rf, k = Object.keys(rf); return k.flatMap((a, i) => k.slice(i + 1).map(b => [a, b])).filter(([a, b]) => rf[b] - rf[a] >= (kind === 'ions' ? 0.3 : 0.12)); };
  // b: { kind, X: [lower, upper], front: mm, spray, read }.  read: front, low, high, or the name of a known substance
  const spotOf = b => (b.read === 'low' ? b.X[0] : b.read === 'high' ? b.X[1] : b.read), seenOn = b => b.read === 'front' || !HIDE[b.kind] || b.spray !== 'bare';
  const travel = b => (b.read === 'front' ? b.front : Math.round(PAPER[b.kind].rf[spotOf(b)] * b.front * 10) / 10);

  // ---------- sols ----------
  /* b: { what: iron, starch or ready;  sol: the sol in a bottle;  water: boil or cold;  look: see, beam or drops (a few drops of sodium sulfate solution) } */
  const PHOBIC = { ironSol: true, aluminiumSol: true, starchSol: false, gumSol: false, gelatinSol: false }, SOLS = Object.keys(PHOBIC), LOOKS = ['see', 'beam', 'drops'];
  function sol(s) {
    const made = s.what === 'ready' ? s.sol : s.water === 'boil' ? s.what + 'Sol' : s.what + 'Cold';
    if (made === 'ironCold') return s.look === 'see' ? ['yellow'] : s.look === 'beam' ? ['beam.none'] : ['none'];
    if (made === 'starchCold') return s.look === 'beam' ? ['beam.path', 'beam.none'] : s.look === 'drops' ? ['sinks', 'none'] : ['sinks', 'dim'];   // the salt changes nothing here
    if (s.look === 'beam') return ['beam.path'];
    if (s.look === 'drops') return PHOBIC[made] ? ['flakes'] : ['none'];
    return made === 'ironSol' ? ['red'] : made === 'aluminiumSol' ? ['dim'] : ['dim', 'clear'];
  }

  // ---------- dialysis ----------
  /* 100 mL of iron(III) hydroxide sol in a bag, in 1000 mL of water. FeCl3 solution (2 %, 10 mL) into 100 mL of boiling water leaves about 0.034 mol/L of chloride.
     In each half hour a share of the chloride leaves the bag. need: the half hour after which silver nitrate shows nothing any more, if the water is changed each time. */
  const START = 0.034, BAG = 100, TROUGH = 1000, EVEN = TROUGH / (TROUGH + BAG), CLOUDY = 3e-5, WHITE = 3e-4;   // mol/L of chloride that silver nitrate shows faintly, and clearly
  const NEEDS = [4, 5, 6, 7], HALVES = [1, 2, 3, 4, 5, 6, 7, 8], KEEP = {};
  // The share that stays in the bag after half an hour, so that the water of half hour need - 1 still turns faintly cloudy
  function keep(need) {
    if (KEEP[need]) return KEEP[need]; let a = 1 - EVEN, b = 0.6;
    for (let i = 0; i < 60; i++) { const f = (a + b) / 2; if (START * (1 - f) * Math.pow(f, need - 2) * BAG / TROUGH < 5e-5) a = f; else b = f; }
    return (KEEP[need] = a);
  }
  function chloride(s) {   // in the water around the bag, after s.n half hours
    const f = keep(s.need); if (s.water === 'fresh') return START * Math.pow(f, s.n - 1) * (1 - f) * BAG / TROUGH;
    return START * BAG / (TROUGH + BAG) * (1 - Math.pow(1 - (1 - f) / EVEN, s.n));
  }
  function dialysis(s) { if (s.test === 'colour') return ['bag.red']; const c = chloride(s); return c < CLOUDY ? ['none'] : c < WHITE ? ['solid.faint'] : ['solid.white']; }

  // ---------- emulsions ----------
  /* Minutes until the two layers are back. speed: differs from run to run, as the shaking does. Detergent, soap and egg yolk hold the drops apart, sugar and salt do not. */
  const AGENTS = { soap: 12, detergent: 16, eggYolk: 20, sugar: 1.1, saltAdd: 0.9 }, OILS = { mustard: 2, machine: 2.6, castor: 3.8 };
  const holds = a => AGENTS[a] > 5, apart = s => Math.round(OILS[s.oil] * (s.agent === 'nothing' ? 1 : AGENTS[s.agent]) * s.speed * 10) / 10;

  // ---------- muddy water ----------
  /* dose: alum in mg/L;  best: the dose that clears this water best;  step: stand (20 minutes), then sand, then carbon, then chlorine, one after the other */
  const DOSES = [0, 10, 20, 30, 40, 50, 60], STEPS = ['stand', 'sand', 'carbon', 'chlorine'], CHECKS = ['ntu', 'smell', 'germs'], RAW = 80, LEAST = 4;
  function cloud(s) {   // in NTU: too little alum leaves mud, too much holds the grains apart again
    const d = s.dose, b = s.best, t = d <= b ? LEAST + (RAW - LEAST) * Math.pow((b - d) / b, 1.5) : Math.min(0.9 * RAW, LEAST + 0.06 * Math.pow(d - b, 2));
    const fine = Math.min(1, Math.abs(d - b) / b);   // sand holds back flakes, but most of the fine mud that made no flakes runs through
    return Math.round(t * (s.step === 'stand' ? 1 : 0.1 + 0.6 * fine) * 10) / 10;
  }
  function water(s) {
    if (s.test === 'smell') return { stand: ['smell.mud'], sand: ['smell.mud'], carbon: ['smell.none'], chlorine: ['smell.pool', 'smell.none'] }[s.step];
    return { stand: ['germs.many'], sand: ['germs.few', 'germs.many'], carbon: ['germs.few', 'germs.many'], chlorine: ['germs.none'] }[s.step];
  }

  // ---------- all benches ----------
  // The unit of what is read from an instrument, or null when the student says in words what there is to see
  const unit = b => (isPaper(b.kind) ? 'mm' : b.kind === 'emulsion' ? 'min' : b.kind === 'water' && b.test === 'ntu' ? 'NTU' : null);
  const value = b => (isPaper(b.kind) ? travel(b) : b.kind === 'emulsion' ? apart(b) : cloud(b));
  // How far off a reading may be: the ruler is read by eye; the clock and the meter show digits, which may be rounded
  const near = b => (isPaper(b.kind) ? 1.51 : Math.max(0.051, 0.03 * value(b)));
  const truths = b => new Set(unit(b) ? [] : b.kind === 'tell' ? see(b.sample, b.test).concat(b.sample === 'sand' && b.test === 'look' ? ['clear'] : []) : { split, sol, dialysis, water }[b.kind](b));
  const LAKE = 'Al³⁺ + 3H₂O → Al(OH)₃ + 3H⁺';
  function equation(b) {
    if (isPaper(b.kind)) { if (b.read === 'front' || !seenOn(b)) return null; const d = travel(b); return `Rf = ${d.toFixed(1)} mm ÷ ${b.front.toFixed(1)} mm = ${(d / b.front).toFixed(2)}`; }
    if (b.kind === 'split') return b.mixture === 'amSalt' && b.method === 'sublime' ? 'NH₄Cl → NH₃ + HCl → NH₄Cl' : null;
    if (b.kind === 'sol') return b.what === 'iron' && b.water === 'boil' ? 'FeCl₃ + 3H₂O → Fe(OH)₃ + 3HCl' : null;
    if (b.kind === 'dialysis') return b.test === 'silver' && !truths(b).has('none') ? 'Ag⁺ + Cl⁻ → AgCl' : null;
    if (b.kind === 'water') return b.dose && b.test === 'ntu' ? LAKE : null; return null;
  }

  const api = { TYPE, TYPES, SAMPLES, TESTS, METHODS, BEST, MIXTURES, PAPER, isPaper, pairs, spotOf, seenOn, travel, PHOBIC, SOLS, LOOKS, NEEDS, HALVES, keep, chloride, CLOUDY, AGENTS, OILS, holds, apart, DOSES, STEPS, CHECKS, cloud, see, split, sol, dialysis, water, unit, value, near, truths, equation, LAKE };
  root.MixturesKernel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
