/* Heat: a cup that cools, a liquid that freezes, hot metal in cool water, and two liquids that react.
   Everything follows from the masses, the temperatures and the time. No page code and no text.
   Masses in g, heat in J, temperatures in °C, times in seconds. */
(function (root) {
  const WATER = 4.18;   // J to warm 1 g of water by 1 °C

  /* ---------- the cup ----------
     Newton's law of cooling: heat leaves in step with the difference from the room, so the difference dies away by the same share
     in every minute. More water holds more heat behind nearly the same surface. Without a lid, evaporation takes heat too. */
  const CUP = { loss: 0.62, open: 1.7, hot: 80 };   // loss: J per second for each °C, with a lid; open: how many times more without one
  const cupK = m => CUP.loss * (m.lid === false ? CUP.open : 1) / (m.water * WATER);
  const cup = (m, s) => m.room + (CUP.hot - m.room) * Math.exp(-cupK(m) * s);

  /* ---------- the tube ----------
     A molten sample in air. It cools, stays at its freezing point until all of it is solid, and cools again.
     A mixture such as candle wax has no single freezing point: it freezes little by little between two temperatures.
     melt: °C. latent: J/g. liquid, solid: J/g for each °C. */
  const SAMPLES = {
    lauric: { melt: 44, latent: 181, liquid: 2.3, solid: 1.9 }, myristic: { melt: 54, latent: 198, liquid: 2.3, solid: 1.9 },
    palmitic: { melt: 63, latent: 209, liquid: 2.3, solid: 1.9 }, stearic: { melt: 69, latent: 199, liquid: 2.3, solid: 1.9 },
    wax: { from: 62, to: 48, latent: 190, liquid: 2.3, solid: 2.1 }
  };
  const TUBE = { loss: 0.06, mass: 10, over: 22 };   // over: how far above freezing the tube starts
  const tubeStart = m => { const q = SAMPLES[m.sample]; return (q.melt || q.from) + TUBE.over; };
  // Temperature and share still liquid after s seconds
  function tube(m, s) {
    const q = SAMPLES[m.sample], { loss, mass } = TUBE, top = q.melt || q.from, over = tubeStart(m) - m.room, kl = loss / (mass * q.liquid), ks = loss / (mass * q.solid);
    const t1 = Math.log(over / (top - m.room)) / kl; if (s <= t1) return { t: m.room + over * Math.exp(-kl * s), liquid: 1 };
    if (q.melt) { const t2 = t1 + mass * q.latent / (loss * (top - m.room)); return s <= t2 ? { t: top, liquid: 1 - (s - t1) / (t2 - t1) } : { t: m.room + (top - m.room) * Math.exp(-ks * (s - t2)), liquid: 0 }; }
    // the mixture: its latent heat is spread evenly over the range, like a much larger heat capacity
    const km = loss / (mass * (q.liquid + q.latent / (q.from - q.to))), t2 = t1 + Math.log((q.from - m.room) / (q.to - m.room)) / km;
    if (s <= t2) { const t = m.room + (top - m.room) * Math.exp(-km * (s - t1)); return { t, liquid: (t - q.to) / (q.from - q.to) }; }
    return { t: m.room + (q.to - m.room) * Math.exp(-ks * (s - t2)), liquid: 0 };
  }
  const freezeEnd = m => { const q = SAMPLES[m.sample], { loss, mass } = TUBE, top = q.melt; return Math.log((tubeStart(m) - m.room) / (top - m.room)) / (loss / (mass * q.liquid)) + mass * q.latent / (loss * (top - m.room)); };

  /* ---------- hot metal in water, and two liquids ----------
     The heat is shared out within some seconds, and a little of it leaks away all the time, so the temperature climbs,
     turns and falls slowly. The highest reading is the one to write down. */
  const METALS = { aluminium: 0.90, iron: 0.45, copper: 0.385, lead: 0.13 };   // J/g for each °C
  const POT = { heat: 38, warm: 12, leak: 0.0002 };       // heat: J that the copper cup takes in for each °C; warm: s; leak: share of the difference lost in a second
  const FOAM = { warm: 5, leak: 0.0003 };                 // the foam cup takes in almost nothing itself
  const mixEnd = m => { const a = m.water * WATER + POT.heat, b = m.mass * METALS[m.metal]; return (a * m.room + b * m.hot) / (a + b); };
  /* mol of heat-giving change, and kJ given out for each mole. Below zero: the change takes heat in and the cup turns cold.
     acid: 25 mL of acid and 25 mL of alkali of strength c. The salts: that many mol in 50 mL of water.
     blue: copper sulphate with its water, CuSO₄·5H₂O. white: the same salt without water. */
  const CHANGES = { acid: 57, nitrate: -34.9, chloride: 81.3, blue: -11.7, white: 66.5 };
  const MOLAR = { blue: 249.7, white: 159.6 };            // g for one mole
  const SALT = { warm: 15, leak: 0.0002 };                // a salt that is stirred into water: it takes longer to dissolve than acid to mix
  const mol = m => (m.change === 'acid' ? m.c * 0.025 : m.n);
  const LIQUID = 50;   // g in the foam cup, counted as water. Another vessel has its own amount (m.liquid), and takes in heat itself (m.cup, J for each °C)
  const holds = m => (m.liquid || LIQUID) * WATER + (m.cup || 0), vessel = m => (MOLAR[m.change] ? SALT : FOAM);
  const reactHeat = m => mol(m) * CHANGES[m.change] * 1000;
  const reactEnd = m => m.room + reactHeat(m) / holds(m);
  const settle = (start, end, q, s) => start + (end - start) * (1 - Math.exp(-s / q.warm)) * Math.exp(-q.leak * s);
  const mix = (m, s) => settle(m.room, mixEnd(m), POT, s), react = (m, s) => settle(m.room, reactEnd(m), vessel(m), s);
  // The metal itself: it gives its heat away at the same pace, until it is as warm as the water. Then both cool down together.
  const metalTemp = (m, s) => m.room + (m.hot - m.room - (m.hot - mixEnd(m)) * (1 - Math.exp(-s / POT.warm))) * Math.exp(-POT.leak * s);
  const topTime = q => q.warm * Math.log(1 + 1 / (q.leak * q.warm));          // when the reading turns
  const extreme = m => (m.kind === 'mix' ? mix(m, topTime(POT)) : react(m, topTime(vessel(m))));   // the highest reading, or the lowest

  // What the thermometer shows
  const temp = (m, s) => (m.kind === 'cup' ? cup(m, s) : m.kind === 'tube' ? tube(m, s).t : m.kind === 'mix' ? mix(m, s) : react(m, s));
  const potGain = (m, t) => (m.water * WATER + POT.heat) * (t - m.room), foamGain = (m, t) => holds(m) * (t - m.room);   // J

  /* How much heat a beaker takes in for each °C: 100 g of cold water stand in it, and 100 g of hot water are poured in.
     What the hot water gives and the cold water does not take, the beaker has taken. */
  const HALF = 100, mixed = m => ((HALF * WATER + m.cup) * m.room + HALF * WATER * m.hot) / (2 * HALF * WATER + m.cup);

  // The straight line closest to the points, by least squares, and the one through zero
  function fit(p) {
    const n = p.length, mx = p.reduce((a, q) => a + q.x, 0) / n, my = p.reduce((a, q) => a + q.y, 0) / n;
    const m = p.reduce((a, q) => a + (q.x - mx) * (q.y - my), 0) / p.reduce((a, q) => a + (q.x - mx) ** 2, 0);
    return { m, c: my - m * mx };
  }
  const fitZero = p => ({ m: p.reduce((a, q) => a + q.x * q.y, 0) / p.reduce((a, q) => a + q.x * q.x, 0), c: 0 });

  const api = { WATER, CUP, SAMPLES, TUBE, METALS, POT, FOAM, SALT, CHANGES, MOLAR, LIQUID, vessel, mixed, cupK, cup, tubeStart, tube, freezeEnd, mixEnd, mol, reactHeat, reactEnd, mix, metalTemp, react, topTime, extreme, temp, potGain, foamGain, fit, fitZero };
  root.HeatKernel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
