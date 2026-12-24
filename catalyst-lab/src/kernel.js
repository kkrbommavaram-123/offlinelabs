/* Catalysts, clocks and enzymes: what a clock, a cylinder, a balance, a ruler, a colour card or the eye shows on seven benches.
   No page code and no text. A bench is plain data: { kind, n, ... }. n is 0 before the run and 1 after it.
   blue: hydrogen peroxide and iodide, the iodine clock;  flash: iodate and sulfite, another iodine clock;  gas: powders in hydrogen peroxide;
   scale: marble chips and acid on a balance;  foam: catalase in four tissues;  discs: catalase in potato discs;  wash: two washing powders */
(function (root) {
  const GAS_R = 8.314, KELVIN = 273.15;
  const faster = (ea, t, from) => Math.exp(ea * 1000 / GAS_R * (1 / (from + KELVIN) - 1 / (t + KELVIN)));   // ea in kJ/mol

  /* ---------- H2O2 + 2I- + 2H+ -> I2 + 2H2O ----------
     Rate = (k1 + k2 [H+]) [H2O2] [I-], in mol/L and seconds at 25 °C. A little thiosulfate turns the iodine back into iodide at once,
     so the iodide stays the same. The glass turns blue when the thiosulfate is used up. Strengths are those in the mixture of 50 mL.
     v: mL of iodide solution, made up to 25 mL with water;  c: its strength in mol/L */
  const BLUE = { k1: 0.0115, k2: 0.17, ea: 50, peroxide: 0.02, acid: 0.1, thio: 0.001, total: 50, stock: 0.1, most: 25 };
  const iodide = b => b.c * b.v / BLUE.total;
  const blueTime = b => Math.log(BLUE.peroxide / (BLUE.peroxide - BLUE.thio / 2)) / ((BLUE.k1 + BLUE.k2 * BLUE.acid) * faster(BLUE.ea, b.t, 25) * iodide(b));

  /* ---------- IO3- + 3HSO3- -> I- + 3SO4 2- + 3H+, then IO3- + 5I- + 6H+ -> 3I2 + 3H2O ----------
     v mL of iodate and always the same sulfite in 125 mL. School results: 86, 41, 26 and 19 s for 10, 20, 30 and 40 mL, so time × volume hardly changes.
     f: how fresh and how warm the solutions are */
  const FLASH = 820, flashTime = b => FLASH * b.f / b.v;
  const due = b => (b.kind === 'blue' ? blueTime(b) : flashTime(b));   // seconds until the glass turns blue
  const LIMIT = 300;                                                    // the clock stops by itself

  /* ---------- 2H2O2 -> 2H2O + O2 ----------
     top: cm³ of oxygen when all the peroxide is gone.  k: per second, for a good and a poor catalyst */
  const POWDERS = ['good', 'poor', 'inert'], SEE = ['minute', 'hour', 'mass'], GRAMS = 0.5;
  const oxygen = (b, s) => (b.k > 0 ? b.top * (1 - Math.exp(-b.k * s)) : 0);
  const SECONDS = { minute: 60, hour: 3600, mass: 3600 };

  /* ---------- CaCO3 + 2HCl -> CaCl2 + H2O + CO2 ----------
     start: grams on the balance;  lost: grams of gas in the end;  k: per minute. Chips are left over, so the acid sets the end. */
  const M = { chalk: 100, gas: 44 }, loss = (b, min) => b.lost * (1 - Math.exp(-b.k * min));
  const grams = (b, min) => Math.round((b.start - loss(b, min)) * 100) / 100;   // the balance shows 0.01 g

  /* ---------- catalase ----------
     foam: mm in one minute.  per: mm for each gram;  g: grams in the tube.   discs: cm³ of oxygen in 5 minutes, a for each disc */
  const TISSUES = ['liver', 'muscle', 'potato', 'leaf'], foam = b => (b.boiled ? 0 : b.per * b.g), discs = b => (b.boiled ? 0 : b.a * b.n0);
  const SPLINT = ['flares', 'glows', 'dies'], splint = b => (foam(b) > 0 ? 'flares' : 'glows');

  /* ---------- washing ----------
     The shade of an egg stain after 20 minutes, from 0 (clean) to 10 (as before). Soap works a little better when it is warm,
     but above 50 °C hot water cooks the egg, and it sticks.
     The enzyme gets faster with every degree, until it loses its shape. bell is 1 at the best temperature. It is steeper than for most enzymes
     (three times for 10 °C), so that shades read by eye settle the question. */
  const K10 = Math.log(3) / 10, FAIL = 0.35, R = K10 / (FAIL - K10), bell = (t, best) => Math.exp(K10 * (t - best)) * (1 + R) / (1 + R * Math.exp(FAIL * (t - best)));
  const soap = t => 0.08 + 0.008 * (Math.min(t, 50) - 20) - 0.004 * Math.max(0, t - 50), shade = b => 10 * Math.exp(-soap(b.t) - (b.bio ? 1.6 * bell(b.t, b.best) : 0));

  // ---------- instruments ----------
  const inst = b => ({ blue: 'time', flash: 'time', gas: b.see === 'mass' ? 'mass' : 'gas', scale: 'mass', foam: b.see === 'splint' ? 'look' : 'foam', discs: 'gas', wash: 'shade' })[b.kind];
  const NEAR = { time: 0.6, gas: 1, mass: 0.005, foam: 2, shade: 1.2 };   // how far a reading may be off
  function shown(b, q = 0) {   // what the instrument shows, q of the way through the waiting
    const k = b.n ? 1 : q; if (b.kind === 'blue' || b.kind === 'flash') return b.time;
    if (b.kind === 'gas') return b.see === 'mass' ? (b.empty ? 0 : GRAMS) : oxygen(b, SECONDS[b.see] * k); if (b.kind === 'scale') return grams(b, b.n ? b.t : b.from + (b.t - b.from) * k);
    if (b.kind === 'foam') return b.see === 'splint' ? (b.n ? splint(b) : null) : foam(b) * (1 - Math.exp(-3 * k)) / (1 - Math.exp(-3)); if (b.kind === 'discs') return discs(b) * k;
    return 10 + (shade(b) - 10) * k;
  }
  const reading = b => shown(b), near = (i, read, truth) => (i === 'look' ? read === truth : Math.abs(read - truth) <= NEAR[i] + 1e-9);
  // Was the clock stopped at the right moment? Below 0: too early, above 0: too late, 0: fine
  const slack = d => Math.max(1, 0.06 * d), offTime = b => { const d = due(b), x = b.time - d; return x < -0.05 ? -1 : x > slack(d) ? 1 : 0; };

  const api = { BLUE, FLASH, LIMIT, POWDERS, SEE, GRAMS, M, TISSUES, SPLINT, NEAR, faster, iodide, blueTime, flashTime, due, oxygen, loss, grams, foam, discs, splint, bell, shade, inst, shown, reading, near, slack, offTime };
  root.CatalystKernel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
