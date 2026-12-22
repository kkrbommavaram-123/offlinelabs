/* Reaction rates: a cross that disappears, gas from marble chips, and an enzyme that digests starch.
   Everything follows from the amounts, the temperature and the time. No page code and no text.
   Volumes in mL, concentrations in mol/L, temperatures in °C, times in seconds. */
(function (root) {
  const GAS_R = 8.314, KELVIN = 273.15, ROOM = 20;
  // How many times faster than at `from`, for an activation energy in kJ/mol
  const faster = (ea, t, from) => Math.exp(ea * 1000 / GAS_R * (1 / (from + KELVIN) - 1 / (t + KELVIN)));

  /* ---------- the cross ----------
     Na2S2O3 + 2HCl -> 2NaCl + H2O + SO2 + S. The sulfur makes the liquid cloudy.
     The rate goes with the thiosulfate. Less than 5% of it, and of the acid, is used up when the cross goes. The cross is gone when `HIDE` mol/L of sulfur is there.
     The grains grow as well as multiply, so the cloudiness goes with the square of the sulfur. */
  const CROSS = { ea: 52, k: 2.367e-4, hide: 0.0015, acid: 5, total: 50 };
  const thio = m => m.stock * m.v / (CROSS.total + CROSS.acid);          // mol/L once the acid is in
  const crossK = m => CROSS.k * faster(CROSS.ea, m.t, ROOM);
  const sulfur = (m, s) => thio(m) * (1 - Math.exp(-crossK(m) * s));
  // 1: sharp. At `crossTime` only 1% is left, which nobody can see, and a moment later nothing at all.
  const crossSeen = (m, s) => Math.max(0, (Math.exp(-3.5 * Math.pow(sulfur(m, s) / CROSS.hide, 2)) - 0.02) / 0.98);
  const crossTime = m => -Math.log(1 - CROSS.hide / thio(m)) / crossK(m);

  /* ---------- the gas ----------
     CaCO3 + 2HCl -> CaCl2 + H2O + CO2. There is more marble than the acid can use, so the acid sets the final volume.
     The rate goes with the surface of the chips and with the acid that is left. */
  const GAS = { ea: 35, acid: 25, size: { large: 0.009, medium: 0.018, small: 0.036 } };   // size: per second at 20 °C
  const molar = t => 22.414 * (t + KELVIN) / KELVIN;                       // L of gas in a mole at ordinary pressure
  const gasEnd = m => m.c * GAS.acid / 2 * molar(m.room == null ? ROOM : m.room);   // mL: the gas cools to room temperature in the syringe
  const gasK = m => (m.k || GAS.size[m.size]) * faster(GAS.ea, m.t, ROOM);
  const gas = (m, s) => gasEnd(m) * (1 - Math.exp(-gasK(m) * s));
  const gasRate = (m, s) => gasEnd(m) * gasK(m) * Math.exp(-gasK(m) * s);

  /* ---------- the enzyme ----------
     Amylase turns starch into maltose. Warmth speeds it up, and also unfolds it for good. Both tubes stand in the bath for
     `SOAK` seconds before they are mixed. Iodine no longer turns blue-black when less than `LEFT` of the starch is there. */
  const ENZYME = { ea: 40, k: 0.0265, best: 37, down: 200, half: 70, at: 50, soak: 180, left: 0.05, low: 5.2, high: 8.8 };
  const unfold = t => Math.LN2 / ENZYME.half * faster(ENZYME.down, t, ENZYME.at);
  const alive = (m, s) => Math.exp(-unfold(m.t) * (ENZYME.soak + s));     // the share of the enzyme that still works
  const acidity = ph => 1 / (1 + Math.pow(10, ENZYME.low - ph) + Math.pow(10, ph - ENZYME.high));
  const starchK = m => ENZYME.k * faster(ENZYME.ea, m.t, ENZYME.best) * acidity(m.ph == null ? 7 : m.ph) / acidity(7);
  function starch(m, s) { const u = unfold(m.t); return Math.exp(-starchK(m) * Math.exp(-u * ENZYME.soak) * (1 - Math.exp(-u * s)) / u); }
  function starchTime(m) {   // seconds, or Infinity when the enzyme gives up first
    const u = unfold(m.t), x = 1 - Math.log(1 / ENZYME.left) * u / (starchK(m) * Math.exp(-u * ENZYME.soak));
    return x > 0 ? -Math.log(x) / u : Infinity;
  }
  function starchBest(ph) { let best = 0, at = 0; for (let t = 0; t <= 80; t += 0.1) { const r = 1 / starchTime({ t, ph }); if (r > best) { best = r; at = t; } } return at; }

  // The straight line closest to the points, by least squares
  function fit(p) {
    const n = p.length, mx = p.reduce((a, q) => a + q.x, 0) / n, my = p.reduce((a, q) => a + q.y, 0) / n;
    const m = p.reduce((a, q) => a + (q.x - mx) * (q.y - my), 0) / p.reduce((a, q) => a + (q.x - mx) ** 2, 0);
    return { m, c: my - m * mx };
  }

  const api = { ROOM, KELVIN, GAS_R, CROSS, GAS, ENZYME, faster, thio, crossK, sulfur, crossSeen, crossTime, molar, gasEnd, gasK, gas, gasRate, unfold, alive, acidity, starchK, starch, starchTime, starchBest, fit };
  root.RateKernel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
