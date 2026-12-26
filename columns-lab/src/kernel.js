/* Column and thin-layer chromatography: what happens on one of the five benches.
   No page code and no text: it returns keys such as "tube.both", numbers, and equations, which are the same in every language.
   kind   tablet: painkillers on a plate;  solvent: which mix of hexane and ethyl acetate suits a column;  order: what leaves a silica column first;
          tubes: two compounds collected in ten tubes;  watch: a reaction followed on plates */
(function (root) {
  // ---------- how far a compound moves on silica ----------
  /* HALF is the share of ethyl acetate in hexane (in %) at which the compound spends half of its time on the silica, so that Rf = 0.5.
     k is the time on the silica divided by the time in the solvent. In a stronger solvent k falls as a power of its share (Snyder, Soczewiński).
     On a plate Rf = 1 / (1 + k). From a column the same compound comes out after V = V0 / Rf, where V0 is the liquid that the packed column holds. */
  const POWER = 1.3, kOf = (half, share) => Math.pow(half / share, POWER), rfOf = (half, share) => 1 / (1 + kOf(half, share)), halfOf = (rf, share) => share * Math.pow(1 / rf - 1, 1 / POWER);
  const HALF = { naph: 2.5, ester: 9, ketone: 18, amide: 35, alcohol: 50, aniline: 60 }, SUBS = Object.keys(HALF);
  const FORMULA = { naph: 'C₁₀H₈', ester: 'C₆H₅COOCH₃', ketone: 'C₆H₅COCH₃', amide: 'C₆H₅CONHC₆H₅', alcohol: 'C₆H₅CH₂OH', aniline: 'C₆H₅NH₂' };
  const tenth = x => Math.round(x * 10) / 10;

  // ---------- painkillers on a plate ----------
  // Rf on silica in ethyl acetate (Stevens Institute of Technology, student report). All lanes stand on one plate. The spots can only be seen with a lamp or iodine.
  const PILLS = { caffeine: 0.08, paracetamol: 0.24, aspirin: 0.45, ibuprofen: 0.60 }, LAMPS = ['day', 'uv', 'iodine'];
  const PAIRS = [['caffeine', 'paracetamol'], ['caffeine', 'aspirin'], ['caffeine', 'ibuprofen'], ['paracetamol', 'aspirin'], ['paracetamol', 'ibuprofen']];   // aspirin and ibuprofen are not sold in one tablet
  const seenOn = b => b.kind !== 'tablet' || b.read === 'front' || b.lamp !== 'day';

  // ---------- the best solvent for a column ----------
  /* b: { kind, best, rf, gap, front, share, read }. rf: Rf of the lower spot in the best mix;  gap: how much less the upper spot sticks.
     GOOD: the lower spot, which is the product, must have an Rf in this range. Then the column parts the two and does not take all day. */
  const SHARES = [5, 10, 20, 40, 80], BEST = [10, 20, 40], GOOD = [0.2, 0.35], SHIFT = { 5: 1.5, 10: -2, 20: 0, 40: 2.5, 80: -1 };   // the solvent never climbs exactly as far
  const lowHalf = b => halfOf(b.rf, b.best), rfIn = (b, share, spot) => rfOf(lowHalf(b) * (spot === 'high' ? b.gap : 1), share);

  // ---------- what leaves the column first ----------
  /* b: { kind, X: [three compounds], hold: V0 in mL, share, run: X, blank or a compound, peak: 1, 2, 3 }.
     A lamp at the tap shows when something comes out. PLATES: how sharp the peaks are. blank: a compound that does not stick at all. */
  const TRIOS = [['naph', 'ketone', 'aniline'], ['naph', 'ketone', 'alcohol'], ['naph', 'ester', 'aniline'], ['naph', 'ester', 'alcohol'], ['ketone', 'amide', 'aniline'], ['naph', 'amide', 'aniline']];
  const PLATES = 500, SHARE = 20, LONGEST = 150, volume = (sub, hold, share) => tenth(hold / rfOf(HALF[sub], share)), inOrder = X => X.slice().sort((a, b) => HALF[a] - HALF[b]);
  const nth = b => (b.run === 'X' ? inOrder(b.X)[b.peak - 1] : b.run), wash = b => b.share || SHARE;
  const comes = b => (b.run === 'blank' ? b.hold : volume(nth(b), b.hold, wash(b)));

  // ---------- ten tubes ----------
  /* 200 mg of ferrocene and acetylferrocene, 10 mL in each tube.  b: { kind, load: mg of acetylferrocene, hold, tube, look: spot or weigh }.
     Rf 0.79 and 0.31 (University of Delaware). A column that drips by its own weight is not very sharp. FEW: the least mass, in mg, that still gives a spot.
     COLUMNS: values of V0 for which one tube, and only one, holds both compounds. */
  const LOAD = 200, TUBES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], ML = 10, PAIR = [0.79, 0.31], SHARP = 30, FEW = 1, LOADS = Array.from({ length: 21 }, (_, i) => 110 + i), COLUMNS = [10, 12, 12.5, 14.5, 18, 18.5];
  function below(x) { const t = 1 / (1 + 0.2316419 * Math.abs(x)), d = 0.3989423 * Math.exp(-x * x / 2) * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return x > 0 ? 1 - d : d; }   // the normal distribution
  const share = (tube, at) => { const s = at / Math.sqrt(SHARP); return below((tube * ML - at) / s) - below(((tube - 1) * ML - at) / s); };
  const parts = (b, tube) => [(LOAD - b.load) * share(tube, b.hold / PAIR[0]), b.load * share(tube, b.hold / PAIR[1])];
  const mass = (b, tube) => tenth(parts(b, tube).reduce((a, m) => a + (m < 0.05 ? 0 : m), 0));
  function holds(b, tube) { const [a, c] = parts(b, tube).map(m => m >= FEW); return a && c ? 'tube.both' : a ? 'tube.top' : c ? 'tube.low' : 'tube.none'; }
  const pure = (b, k) => TUBES.filter(t => holds(b, t) === (k ? 'tube.low' : 'tube.top'));

  // ---------- a reaction on plates ----------
  /* Benzyl acetate and ethanol give benzyl alcohol. b: { kind, done, share, front, time, read }.  done: the first plate, in minutes, without the spot of the starting material. */
  const TIMES = [0, 5, 10, 15, 20, 25, 30, 35, 40], DONE = [15, 20, 25, 30], GONE = 0.012, FAINT = 0.018, WATCH = { start: 10, product: 50 };
  const left = b => Math.pow(GONE, b.time / b.done), lane = b => (left(b) > 0.995 ? 'lane.top' : left(b) > FAINT ? 'lane.both' : 'lane.low');
  const frontOn = b => (b.kind === 'solvent' ? b.front + SHIFT[b.share] : b.kind === 'watch' ? b.front + [0, 1.5, -1, 2, -2, 0.5, -1.5, 1, -0.5][TIMES.indexOf(b.time)] : b.front);

  // ---------- all benches ----------
  function rf(b, spot) {   // the Rf of what is measured
    if (b.kind === 'tablet') return PILLS[spot === 'low' ? b.X[0] : spot === 'high' ? b.X[1] : spot];
    if (b.kind === 'solvent') return rfIn(b, b.share, spot);
    return rfOf(WATCH[spot === 'low' ? 'product' : 'start'], b.share);
  }
  const isPlate = kind => kind === 'tablet' || kind === 'solvent' || kind === 'watch';
  const there = b => b.kind !== 'watch' || (b.read === 'low' ? left(b) <= 0.995 : b.read === 'high' ? left(b) > FAINT : true);   // is there such a spot on the plate at all?
  const travel = b => (b.read === 'front' ? frontOn(b) : tenth(rf(b, b.read) * frontOn(b)));
  // The unit of what is read from an instrument, or null when the student says in words what there is to see
  const unit = b => (b.kind === 'order' ? 'mL' : b.kind === 'tubes' ? (b.look === 'weigh' ? 'mg' : null) : b.read === 'lane' ? null : 'mm');
  const value = b => (b.kind === 'order' ? comes(b) : b.kind === 'tubes' ? mass(b, b.tube) : travel(b));
  // How far off a reading may be: the ruler and the paper of the recorder are read by eye, the balance shows digits, which may be rounded
  const near = b => ({ mm: 1.51, mL: 1.51, mg: 0.51 }[unit(b)]);
  const truths = b => new Set(unit(b) ? [] : [b.kind === 'tubes' ? holds(b, b.tube) : lane(b)]);
  const STEP = 'CH₃COOCH₂C₆H₅ + C₂H₅OH → C₆H₅CH₂OH + CH₃COOC₂H₅';
  const over = (a, u, b, r) => `Rf = ${a.toFixed(1)} ${u} ÷ ${b.toFixed(1)} ${u} = ${r.toFixed(2)}`;
  function equation(b) {
    if (isPlate(b.kind)) { if (b.read === 'lane') return STEP; if (b.read === 'front' || !seenOn(b) || !there(b)) return null; const d = travel(b), f = frontOn(b); return over(d, 'mm', f, d / f); }
    if (b.kind === 'order') return b.run === 'blank' ? null : over(b.hold, 'mL', comes(b), b.hold / comes(b)); return null;
  }

  const api = { rfOf, halfOf, HALF, SUBS, FORMULA, PILLS, LAMPS, PAIRS, seenOn, SHARES, BEST, GOOD, rfIn, TRIOS, SHARE, LONGEST, volume, inOrder, nth, wash, comes, PLATES, LOAD, LOADS, COLUMNS, PAIR, FEW, TUBES, ML, parts, mass, holds, pure, TIMES, DONE, FAINT, left, lane, frontOn, rf, isPlate, there, travel, unit, value, near, truths, equation, STEP };
  root.ColumnsKernel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
