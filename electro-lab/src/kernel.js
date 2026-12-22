/* Electrolysis and separation: a cell of two metals, metal that settles on a plate, gas from water, two liquids that are distilled
   and salt that crystallises. No page code and no text.
   Time in seconds, current in A, charge in C, volumes in mL, masses in g, temperatures in °C, voltages in V, concentrations in mol/L. */
(function (root) {
  const F = 96485, R = 8.31446;                                             // C for one mole of electrons; J/(mol K)

  /* ---------- the cell ----------
     E0: standard potentials against hydrogen. ions: electrons that one atom gives. left: the metal that gives electrons away, right: the one whose ions take them.
     Nernst at 25 °C: the voltage falls by 0.0592 V ÷ 2 when the left solution is ten times as strong. Without the salt bridge no current can flow. */
  const E0 = { zinc: -0.76, iron: -0.44, nickel: -0.25, copper: 0.34, silver: 0.80 }, IONS = { zinc: 2, iron: 2, nickel: 2, copper: 2, silver: 1 };
  const STEP = Math.LN10 * R * 298.15 / F;                                // 0.0592 V
  const standard = m => E0[m.right] - E0[m.left];
  const ratio = m => m.cl / Math.pow(m.cr, 2 / IONS[m.right]);            // [left ion] ÷ [right ion], squared for silver
  const voltage = m => (m.bridge === false ? 0 : standard(m) - STEP / 2 * Math.log10(ratio(m)));

  /* ---------- metal on a plate ----------
     Every ion takes as many electrons as its charge. EQ: grams that one mole of electrons brings down */
  const MOLAR = { copper: 63.55, silver: 107.87, nickel: 58.69, zinc: 65.38 }, eq = metal => MOLAR[metal] / IONS[metal];
  const charge = (m, s) => m.amps * s, plated = (m, s) => charge(m, s) * eq(m.metal) / F;   // g

  /* ---------- gas from water ----------
     Two electrons make one molecule of hydrogen, four make one of oxygen. In salt water chlorine comes instead of oxygen, and two electrons make one molecule;
     a part of it stays in the water. Sugar gives no ions, and pure water has almost none: hardly any current flows. */
  const LIQUIDS = { acid: { flows: 1, gas: 'oxygen' }, salt: { flows: 1, gas: 'chlorine' }, sugar: { flows: 0, gas: 'oxygen' }, pure: { flows: 0.002, gas: 'oxygen' } };
  const molar = t => R * (t + 273.15) / 101.325 * 1000;                   // mL of any gas in one mole at t °C and normal pressure
  const amps = m => m.amps * LIQUIDS[m.liquid].flows;
  const hydrogen = (m, s) => amps(m) * s / (2 * F) * molar(m.t);
  const other = (m, s) => (LIQUIDS[m.liquid].gas === 'oxygen' ? hydrogen(m, s) / 2 : hydrogen(m, s) * 0.6);
  const TUBE = 50;                                                        // mL that each tube holds

  /* ---------- distilling ----------
     A column over the flask lets nearly only the lower boiling liquid over at first. first: its boiling point, part: mL of it in 50 mL of the mixture.
     Warming up takes 4 minutes, then 2 mL come over in a minute. 45 mL are collected: a flask is never heated dry. */
  const BOIL = { acetone: 56, methanol: 65, alcohol: 78 }, WARM = 240, PACE = 2 / 60, MIX = 50, LAST = 45;
  const collected = (m, s) => Math.max(0, Math.min(LAST, (s - WARM) * PACE));
  const bell = x => 1 / (1 + Math.exp(-x));
  function vapour(m, s) {                                                  // what the thermometer at the top of the column shows
    if (s < WARM) return 20 + (BOIL[m.first] - 20) * Math.pow(s / WARM, 5);
    const v = collected(m, s); return BOIL[m.first] + (100 - BOIL[m.first]) * bell((v - m.part) / 0.42) + 0.6 * Math.min(1, v / m.part) * (1 - bell((v - m.part) / 0.42));
  }

  /* ---------- crystals ----------
     TABLE: grams that dissolve in 100 g of water at 0, 10, 20 ... 90 °C. The tube holds 10 g of water. It cools in air from 85 °C, and in ice water below room temperature. */
  const TABLE = { nitrate: [13.3, 20.9, 31.6, 45.8, 63.9, 85.5, 110, 138, 169, 202], ammonium: [29.4, 33.3, 37.2, 41.4, 45.8, 50.4, 55.3, 60.2, 65.6, 71.2], potassium: [28.0, 31.2, 34.2, 37.2, 40.1, 42.9, 45.8, 48.6, 51.3, 53.9], sodium: [35.7, 35.8, 35.9, 36.1, 36.4, 36.7, 37.1, 37.5, 38.0, 38.5] };
  function solves(salt, t) { const q = TABLE[salt], x = Math.max(0, Math.min(89.999, t)) / 10, i = Math.floor(x), f = x - i, a = q[i], b = q[i + 1], l = i ? q[i - 1] : 2 * a - b, r = i < 8 ? q[i + 2] : 2 * b - a; return a + f * (b - a) - f * (1 - f) / 2 * ((1 - f) * (l - 2 * a + b) + f * (a - 2 * b + r)) / 1; }
  function begins(salt, per100) { let lo = 0, hi = 90; if (solves(salt, 0) >= per100) return null; if (solves(salt, 90) < per100) return 90; for (let i = 0; i < 50; i++) { const t = (lo + hi) / 2; if (solves(salt, t) < per100) lo = t; else hi = t; } return (lo + hi) / 2; }   // °C at which the first crystals show; null: they never do
  const HOT = 85, COLD = 2, COOL = 420, WATER = 10;                       // s in which the difference from the ice water shrinks to 37%
  const tubeT = s => COLD + (HOT - COLD) * Math.exp(-s / COOL);
  const crystals = (m, s) => Math.max(0, m.mass - Math.min(m.mass, solves(m.salt, tubeT(s)) * WATER / 100));   // g
  const startAt = m => { const t = begins(m.salt, m.mass / WATER * 100); return t == null || t <= COLD ? Infinity : Math.max(0, COOL * Math.log((HOT - COLD) / (Math.min(t, HOT) - COLD))); };   // s

  // How long each run can go, and what its graph shows after s seconds. The cell has no clock.
  const limit = m => ({ cell: 0, plate: (m.mins || 30) * 60, water: amps(m) > 0.01 ? Math.min(1800, (m.mins || 30) * 60, TUBE / hydrogen(m, 1)) : 600, distil: WARM + LAST / PACE, crystal: 1500 })[m.kind];
  const shown = (m, s) => ({ cell: () => voltage(m), plate: () => plated(m, s), water: () => hydrogen(m, s), distil: () => vapour(m, s), crystal: () => crystals(m, s) })[m.kind]();

  // ---------- lines through points, by least squares ----------
  const fitZero = p => ({ m: p.reduce((a, q) => a + q.x * q.y, 0) / p.reduce((a, q) => a + q.x * q.x, 0), c: 0, x: 0 });
  function fit(p) { const n = p.length, sx = p.reduce((a, q) => a + q.x, 0), sy = p.reduce((a, q) => a + q.y, 0), sxx = p.reduce((a, q) => a + q.x * q.x, 0), sxy = p.reduce((a, q) => a + q.x * q.y, 0), m = (n * sxy - sx * sy) / (n * sxx - sx * sx); return { m, c: (sy - m * sx) / n }; }
  // Level first, then a jump: y is the level, x the place of the jump. The jump lies half way between the last low and the first high point.
  function fitStep(p) {
    const q = p.slice().sort((a, b) => a.x - b.x), low = Math.min(...q.map(o => o.y)), high = Math.max(...q.map(o => o.y)), half = (low + high) / 2, i = q.findIndex(o => o.y > half);
    if (i < 1) return { x: q[q.length - 1].x, y: low, m: 0, c: low };
    const a = q[i - 1], b = q[i], under = q.slice(0, i).filter(o => o.y < low + 0.06 * (high - low)), y = under.reduce((w, o) => w + o.y, 0) / under.length;
    return { x: a.y < low + 0.2 * (high - low) && b.y > high - 0.2 * (high - low) ? (a.x + b.x) / 2 : a.x + (half - a.y) / (b.y - a.y) * (b.x - a.x), y, m: 0, c: y };
  }
  // A smooth line through the points themselves (monotone cubic), for reading between them
  function smooth(p) {
    const q = p.slice().sort((a, b) => a.x - b.x).filter((o, i, l) => !i || o.x - l[i - 1].x > 1e-6), n = q.length; if (n < 2) return () => (n ? q[0].y : 0);
    const d = q.slice(1).map((o, i) => (o.y - q[i].y) / (o.x - q[i].x)), t = q.map((o, i) => (i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i])));
    if (n > 2) { t[0] = Math.max(0, Math.min(3 * d[0], 1.5 * d[0] - t[1] / 2)); t[n - 1] = 1.5 * d[n - 2] - t[n - 2] / 2; }
    return x => { if (x <= q[0].x) return q[0].y + t[0] * (x - q[0].x); if (x >= q[n - 1].x) return q[n - 1].y + t[n - 1] * (x - q[n - 1].x); let i = 0; while (x > q[i + 1].x) i++; const h = q[i + 1].x - q[i].x, u = (x - q[i].x) / h; return (1 + 2 * u) * (1 - u) ** 2 * q[i].y + u * (1 - u) ** 2 * h * t[i] + u * u * (3 - 2 * u) * q[i + 1].y + u * u * (u - 1) * h * t[i + 1]; };
  }

  const api = { F, E0, IONS, STEP, MOLAR, LIQUIDS, TUBE, BOIL, WARM, PACE, MIX, LAST, TABLE, WATER, HOT, COLD, standard, ratio, voltage, eq, charge, plated, molar, amps, hydrogen, other, collected, vapour, solves, begins, tubeT, crystals, startAt, limit, shown, fit, fitZero, fitStep, smooth };
  root.ElectroKernel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
