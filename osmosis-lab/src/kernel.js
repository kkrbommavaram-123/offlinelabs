/* Osmosis and diffusion: what a ruler, a stopwatch, a balance or the eye shows on seven benches.
   No page code and no text. A bench is plain data: { kind, n, ... }. n is 0 before the waiting and 1 after it.
   cube: three agar cubes in acid for five minutes, side is the one that is cut open;  race: one cube, timed until its colour has gone;
   bag: dialysis tubing with a sugar solution on a balance;  pores: a bag of starch or glucose in water, with two tests;
   strip: a potato strip in a sugar solution;  cup: a potato with a hole, as an osmometer;  stem: a twig in red dye, cut in one of three ways */
(function (root) {
  const LAST = { cube: 1, race: 1, bag: 1, pores: 1, strip: 1, cup: 1, stem: 1 };

  // ---------- agar cubes ----------
  /* Acid and alkali move at about the same speed and cancel each other. Then acid minus alkali spreads like one substance,
     and the colour ends where the two are equal. left(x): how much of the start is still there, x from the middle of a plate of half width L. */
  const ALKALI = 0.01, SPEED = 0.0024;   // mol/L of alkali in the agar; mm² each second at 20 °C, for hydrochloric acid in 2% agar
  const erfc = x => { if (x < 0) return 2 - erfc(-x); const t = 1 / (1 + 0.5 * x); return t * Math.exp(-x * x - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277))))))))); };
  // Water gets thinner when it is warm, and diffusion faster: D goes with T divided by the viscosity of water
  const thick = t => 2.414e-5 * Math.pow(10, 247.8 / (t + 133.15)), speed = b => SPEED * (b.gel || 1) * (b.temp + 273.15) / 293.15 * thick(20) / thick(b.temp);
  function left(x, L, s) { if (s <= 0) return 1; const r = 2 * Math.sqrt(s); let f = 1; for (let k = 0; k < 6; k++) f -= (k % 2 ? -1 : 1) * (erfc(((2 * k + 1) * L - x) / r) + erfc(((2 * k + 1) * L + x) / r)); return Math.max(0, Math.min(1, f)); }
  const edge = b => b.acid / (b.acid + ALKALI);   // the colour is there while more than this part is left
  // The width of the pink part across the middle of the cut, in mm, after so many seconds
  function pink(b, seconds) {
    const L = b.side / 2, s = speed(b) * seconds, mid = left(0, L, s), e = edge(b); if (mid * mid * mid <= e) return 0;
    let lo = 0, hi = L; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (left(m, L, s) * mid * mid > e) lo = m; else hi = m; } return 2 * lo;
  }
  // The edge of the pink part on the cut, as points around the middle, in mm. The corners go first, because acid reaches them from two sides.
  function front(b, seconds, n = 64) {
    const L = b.side / 2, s = speed(b) * seconds, mid = left(0, L, s), e = edge(b), out = []; if (mid * mid * mid <= e) return out;
    for (let i = 0; i < n; i++) { const a = 2 * Math.PI * i / n, x = Math.abs(Math.cos(a)), y = Math.abs(Math.sin(a)); let lo = 0, hi = L / Math.max(x, y); for (let k = 0; k < 14; k++) { const m = (lo + hi) / 2; if (left(m * x, L, s) * left(m * y, L, s) * mid > e) lo = m; else hi = m; } out.push([lo * Math.cos(a), lo * Math.sin(a)]); }
    return out;
  }
  function clear(b) { let lo = 0, hi = 40000; for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (pink(b, m) > 0) lo = m; else hi = m; } return hi / 60; }   // minutes until no pink is left
  const SOAK = 300;   // the three cubes stay in the acid for five minutes

  // ---------- bags, strips and potato cups ----------
  const GAIN = 14;    // % of its mass that a bag gains in 30 minutes for each mol/L more sugar inside than outside
  const bag = b => b.start * (1 + (b.n ? GAIN * (b.in - b.out) / 100 : 0));
  const SWING = 34, BEND = 0.6;   // how far the mass of a strip can swing, in %, and how fast the curve bends
  const change = b => SWING * (Math.exp(-b.c / BEND) - Math.exp(-b.iso / BEND));   // % after one hour. iso: the solution in which nothing changes
  const strip = b => b.start * (1 + (b.n ? change(b) / 100 : 0));
  const FALL = 0.8;
  const cup = b => b.pin + (b.n ? { sugar: b.rise, water: -b.rise * FALL, boiled: 0 }[b.type] : 0);   // height of the liquid in the hole, in mm

  // ---------- what can be seen ----------
  const FILLS = { starch: [1, 0], glucose: [0, 1], both: [1, 1], none: [0, 0] };   // starch, glucose
  const TWIGS = ['whole', 'ring', 'wood'];   // whole;  ring: a ring of bark is gone;  wood: the wood is cut out and the bark is left
  function sight(b) {
    if (b.kind === 'pores') return b.test === 'iodine' ? (FILLS[b.fill][0] ? 'black' : 'brown') : FILLS[b.fill][1] ? 'red' : 'blue';
    if (b.look === 'section') return b.twig === 'wood' ? 'sec.none' : 'sec.red';
    if (b.look === 'leaves') return b.twig === 'wood' ? 'leaf.wilt' : 'leaf.fresh';
    return { whole: 'bark.smooth', ring: 'bark.bulge', wood: 'bark.dead' }[b.twig];
  }
  const SAYS = { iodine: ['black', 'brown'], benedict: ['red', 'blue'], section: ['sec.red', 'sec.none'], leaves: ['leaf.fresh', 'leaf.wilt'], bark: ['bark.smooth', 'bark.bulge', 'bark.dead'] };
  const says = b => SAYS[b.test || b.look];

  // ---------- instruments ----------
  const INST = { cube: 'pink', race: 'time', bag: 'mass', pores: 'look', strip: 'mass', cup: 'level', stem: 'look' };
  const NEAR = { pink: 0.4, time: 0.05, mass: 0.005, level: 0.6 };   // how far a reading may be off
  // What the instrument shows, q of the way through the waiting. Null when there is nothing to read yet.
  function shown(b, q = 0) {
    const k = b.n ? 1 : q, between = f => f({ ...b, n: 0 }) + (f({ ...b, n: 1 }) - f({ ...b, n: 0 })) * k;
    if (b.kind === 'cube') return pink(b, SOAK * k); if (b.kind === 'race') return clear(b) * k;
    if (b.kind === 'bag') return between(bag); if (b.kind === 'strip') return between(strip); if (b.kind === 'cup') return between(cup);
    return b.n ? sight(b) : null;
  }
  const DIGITS = { mass: 2, time: 1 };
  function reading(b) { const v = shown(b), i = INST[b.kind]; return i in DIGITS ? Number(v.toFixed(DIGITS[i])) : v; }
  const near = (inst, read, truth) => (inst === 'look' ? read === truth : Math.abs(read - truth) <= NEAR[inst] + 1e-9);

  const api = { LAST, SOAK, GAIN, FALL, FILLS, TWIGS, INST, NEAR, pink, front, clear, change, sight, says, shown, reading, near };
  root.OsmosisKernel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
