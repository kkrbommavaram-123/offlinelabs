/* Density and error bars: a liquid in a measuring cylinder on a balance, a block between rulers, and a ball that bounces.
   No page code and no text. Volumes in cm³ (1 mL is 1 cm³), lengths and heights in cm, masses in g, densities in g/cm³. */
(function (root) {
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const LIQUID = { alcohol: 0.79, oil: 0.92, water: 1, brine: 1.15, glycerine: 1.26 };
  const SOLID = { wood: 0.6, plastic: 1.18, glass: 2.5, aluminium: 2.7, iron: 7.9 };
  const BALL = { old: 0.45, tennis: 0.55, rubber: 0.8 };                       // the part of its height that a ball bounces back to

  // ---------- a liquid and a block ----------
  const one = x => Number(x.toFixed(1));                                       // the balance shows 0.1 g
  const room = s => s.l * s.b * s.h, mass = s => one(s.kind === 'liquid' ? s.empty + s.rho * s.V : s.rho * room(s));
  const CURVE = 1.8;                                                           // so much higher stands the liquid at the glass than in the middle, in mL as it is drawn

  // ---------- a ball ----------
  const DROPS = 5, SCATTER = 5;                                                // drops from one height; a bounce ends up to so many cm above or below k × H
  // The tops of the bounces to a whole cm. noise: five numbers from −1 to 1
  const tops = (k, H, noise) => noise.map(q => Math.max(0, Math.round(k * H + SCATTER * q)));
  const mean = list => list.reduce((a, b) => a + b, 0) / list.length, spread = list => Math.max(...list) - Math.min(...list), half = list => spread(list) / 2;   // half of the spread is the uncertainty
  /* The steepest and the shallowest line from zero that still pass through every bar. p: points {x, y, d} with a bar from y − d to y + d.
     When no line passes through all of them, steep comes out smaller than flat. */
  const limits = p => ({ steep: Math.min(...p.map(q => (q.y + q.d) / q.x)), flat: Math.max(...p.map(q => (q.y - q.d) / q.x)) });

  const fitZero = p => ({ m: p.reduce((a, q) => a + q.x * q.y, 0) / p.reduce((a, q) => a + q.x * q.x, 0), c: 0 });   // the line through zero closest to the points
  function fit(p) { const n = p.length, X = p.reduce((a, q) => a + q.x, 0) / n, Y = p.reduce((a, q) => a + q.y, 0) / n, m = p.reduce((a, q) => a + (q.x - X) * (q.y - Y), 0) / p.reduce((a, q) => a + (q.x - X) ** 2, 0); return { m, c: Y - m * X }; }

  const api = { LIQUID, SOLID, BALL, CURVE, DROPS, SCATTER, clamp, room, mass, tops, mean, spread, half, limits, fitZero, fit };
  root.DensityKernel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
