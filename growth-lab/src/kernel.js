/* Growth and movement: what a protractor, a ruler, a clock or the eye shows on seven benches.
   No page code and no text. A bench is plain data: { kind, n, ... }. n is 0 before the waiting and 1 after it.
   bend: an oat seedling, a lamp on one side;  dish: a bean seedling on its side, in the dark;  root: a root with nine ink lines;
   chamber: ten small animals in a round dish with two halves;  mimosa: a leaf that folds when it is touched;
   pea: side shoots of a pea plant;  shoot: water that a leafy shoot takes up at one temperature */
(function (root) {
  const PLANTS = ['whole', 'cap', 'collar', 'cut'];   // oat seedling: nothing covered;  foil over the tip;  foil around the lower part;  tip cut off
  const TYPES = ['still', 'turn', 'cut'];             // bean seedling: lying still;  turning on a clinostat;  lying still, 1 mm of the root tip cut off
  const GAPS = 8, HOURS = 6, MINUTES = 5, ANIMALS = 10;

  // Degrees after 6 hours of light from one side. A collar of foil holds the seedling back a little.
  const angle = b => (!b.n || b.light === 'turn' ? 0 : { whole: b.a, collar: Math.round(0.8 * b.a), cap: 0, cut: 0 }[b.seed]);

  // Which way the root or the shoot has grown after 24 hours. Without its tip the root does not feel gravity.
  const way = b => (b.type === 'turn' ? 'level' : b.part === 'shoot' ? 'up' : b.type === 'cut' ? 'level' : 'down');

  /* The gaps between the ink lines after 24 hours, in mm, counted from the tip. At the start each is 1 mm long.
     peak: the gap that grows most;  total: how much all of them grow together. Whole halves of a mm, so that a ruler can show them. */
  function gaps(b) {
    const w = Array.from({ length: GAPS }, (_, i) => Math.exp(-Math.pow((i + 1 - b.peak) / 1.4, 2))), sum = w.reduce((x, y) => x + y, 0), g = w.map(x => 1 + Math.round(2 * b.total * x / sum) / 2);
    g[b.peak - 1] += b.total + GAPS - g.reduce((x, y) => x + y, 0); return g;
  }
  const gap = b => (b.n ? gaps(b)[b.gap - 1] : 1);

  // Animals on the marked side after 10 minutes: damp for the woodlice, dark for the maggots, a mere mark where both halves are alike
  const count = b => (b.n ? b.counts[b.who][b.run - 1] : ANIMALS / 2);

  const time = b => b.mm / b.v;                                        // seconds until the leaflets at this distance fold
  const LAZY = { whole: 0.1, paste: 0.15 };                            // mm a day, while auxin holds the side shoots back
  const side = b => b.start + (b.plant === 'cut' ? b.r : LAZY[b.plant]) * b.day * (b.n ? 1 : 0);
  const bubble = b => (b.n ? b.d * Math.pow(b.f, (b.t - 20) / 10) : 0);   // mm in 5 minutes: d at 20 °C, and f times as much for every 10 °C

  // ---------- instruments ----------
  const INST = { bend: 'angle', dish: 'look', root: 'gap', chamber: 'count', mimosa: 'time', pea: 'side', shoot: 'way' };
  const NEAR = { angle: 2, gap: 0.5, count: 0, time: 0.03, side: 1, way: 1 };   // how far a reading may be off
  const STEP = { angle: 1, gap: 0.5, count: 1, time: 0.01, side: 0.5, way: 0.5 };   // how finely it can be read
  const SAYS = { dish: ['down', 'level', 'up'] }, says = b => SAYS[b.kind], sight = b => (b.n ? way(b) : null);
  const ease = q => q * q * (3 - 2 * q);
  function shown(b, q = 0) {   // what the instrument shows, q of the way through the waiting
    const k = b.n ? 1 : q, end = { ...b, n: 1 };
    if (b.kind === 'bend') return angle(end) * ease(k); if (b.kind === 'root') return 1 + (gap(end) - 1) * k; if (b.kind === 'mimosa') return time(b) * k;
    if (b.kind === 'pea') return b.start + (side(end) - b.start) * k; if (b.kind === 'shoot') return bubble(end) * k; return b.kind === 'chamber' ? count(b) : sight(b);
  }
  const reading = b => { const v = shown(b); return typeof v === 'number' ? Number(v.toFixed(2)) : v; };
  const near = (inst, read, truth) => (inst === 'look' ? read === truth : Math.abs(read - truth) <= NEAR[inst] + 1e-9);

  const api = { PLANTS, TYPES, GAPS, HOURS, MINUTES, ANIMALS, INST, NEAR, STEP, SAYS, angle, way, gaps, gap, count, time, side, bubble, ease, sight, says, shown, reading, near };
  root.GrowthKernel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
