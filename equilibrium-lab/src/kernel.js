/* Chemical equilibrium: what the eye, a colour card, a pH meter and a burette show on five benches.
   No page code and no text. A bench is plain data: { kind, n, ... }. n is 0 before the run and 1 after it.
   red: iron(III) and thiocyanate ions;  cobalt: pink and blue cobalt ions;  ph: a weak acid or a weak base with a salt;
   ester: an acid and an alcohol in sealed tubes;  change: five changes and the way back */
(function (root) {
  const GAS_R = 8.314, KELVIN = 273.15;

  /* ---------- Fe3+ + SCN- <=> [FeSCN]2+ ----------
     Amounts in the tube, in mmol/L after the bottle or the same volume of water went in. Hydroxide takes iron(III) out as a brown solid. */
  const TUBES = ['red', 'iron', 'thio'], BOTTLES = ['iron', 'thio', 'alkali', 'water'], KFE = 0.138;   // 138 for mol/L, so 0.138 for mmol/L
  const complex = (f, s) => { const b = f + s + 1 / KFE; return (b - Math.sqrt(b * b - 4 * f * s)) / 2; };   // mass balance and equilibrium together
  function mixture(b) {
    let f = b.tube === 'thio' ? 0 : 1, s = b.tube === 'iron' ? 0 : 1; if (b.add === 'iron') f += 2; if (b.add === 'thio') s += 2;
    const solid = b.add === 'alkali' ? f : 0; return { solid, red: solid ? 0 : complex(f, s) };
  }
  const RED = ['darker', 'turns', 'solid', 'same'];
  function redLook(b) { const m = mixture(b), was = mixture({ tube: b.tube, add: 'water' }); return m.solid ? 'solid' : m.red > was.red * 1.2 ? (was.red ? 'darker' : 'turns') : 'same'; }

  /* ---------- [Co(H2O)6]2+ + 4Cl- <=> [CoCl4]2- + 6H2O ----------
     ratio: blue ions for each pink one.  The forward reaction takes in heat. A little concentrated acid or water moves the equilibrium.
     The colour card goes from 0 (pink) to 10 (blue). */
  const CO = { heat: 50, at20: 0.45, acid: 8, water: 0.06, none: 1 };
  const ratio = b => CO.at20 * CO[b.add] * Math.exp(CO.heat * 1000 / GAS_R * (1 / (20 + KELVIN) - 1 / (b.t + KELVIN))), blue = b => 10 * ratio(b) / (1 + ratio(b));

  /* ---------- a weak acid or a weak base with a salt ----------
     50 mL of ethanoic acid or ammonia solution, c in mol/L;  g grams of a salt.  The pH comes from the balance of all charges. */
  const PH = { ka: 1.75e-5, kn: 5.62e-10, kw: 1e-14, litres: 0.05, mass: { ethanoate: 82.0, ammonium: 53.5, salt: 58.4 } }, SALTS = ['ethanoate', 'ammonium', 'salt'];
  function pH(b) {
    const s = b.g / PH.mass[b.solid] / PH.litres, A = (b.liquid === 'acid' ? b.c : 0) + (b.solid === 'ethanoate' ? s : 0), N = (b.liquid === 'base' ? b.c : 0) + (b.solid === 'ammonium' ? s : 0), na = b.solid === 'ethanoate' ? s : 0, cl = b.solid === 'ammonium' ? s : 0;   // Na+ and Cl- of common salt cancel
    let lo = 0, hi = 14; for (let i = 0; i < 60; i++) { const p = (lo + hi) / 2, h = Math.pow(10, -p), q = h + na + N * h / (h + PH.kn) - PH.kw / h - cl - A * PH.ka / (h + PH.ka); if (q > 0) lo = p; else hi = p; } return (lo + hi) / 2;
  }

  /* ---------- acid + alcohol <=> ester + water ----------
     mmol in one sealed tube at the start.  NaOH of 1.00 mol/L: 1 mL for each mmol of acid.  blank: mL for the sulfuric acid.
     speed: for each mmol and day. The rate law has a solution in closed form, because the amounts change in step. */
  const FLASKS = { blank: null, one: { a: 40, b: 40, e: 0, w: 0 }, two: { a: 40, b: 80, e: 0, w: 0 }, three: { a: 0, b: 0, e: 40, w: 40 } }, SPEED = 1.1 / 40;
  function made(f, K, day) {   // mmol of ester made up to this day; below 0 when ester is lost
    const p = 1 - 1 / K, q = -(f.a + f.b + (f.e + f.w) / K), r = f.a * f.b - f.e * f.w / K, d = Math.sqrt(q * q - 4 * p * r), x1 = (-q - d) / (2 * p), x2 = (-q + d) / (2 * p); if (day === Infinity) return x1;
    const u = x1 / x2 * Math.exp(-SPEED * d * day); return (x1 - x2 * u) / (1 - u);
  }
  const acidLeft = (f, K, day) => f.a - made(f, K, day), titre = b => b.blank + (b.flask === 'blank' ? 0 : acidLeft(FLASKS[b.flask], b.k, b.day));

  /* ---------- five changes and the way back ----------
     What the eye sees at the start, after the change, and after the try to undo it */
  const CHANGES = { copper: ['blue', 'white', 'blue'], chromate: ['yellow', 'orange', 'yellow'], ammonium: ['white', 'gone', 'white'], carbonate: ['green', 'black', 'black'], sugar: ['white', 'black', 'black'] };
  const STAGES = ['start', 'there', 'back'], SEEN = ['blue', 'white', 'yellow', 'orange', 'green', 'black', 'gone'], undone = x => CHANGES[x][2] === CHANGES[x][0];

  // ---------- instruments ----------
  const INST = { red: 'red', cobalt: 'shade', ph: 'ph', ester: 'titre', change: 'colour' }, inst = b => INST[b.kind], LOOKS = { red: RED, colour: SEEN };
  const NEAR = { shade: 1.2, ph: 0.021, titre: 0.11 };   // how far a reading may be off
  const reading = b => ({ red: redLook, cobalt: blue, ph: b => Math.round(pH(b) * 100) / 100, ester: titre, change: b => CHANGES[b.thing][STAGES.indexOf(b.stage)] })[b.kind](b);
  const near = (i, read, truth) => (LOOKS[i] ? read === truth : Math.abs(read - truth) <= NEAR[i] + 1e-9);

  const api = { KFE, TUBES, BOTTLES, CO, PH, SALTS, FLASKS, CHANGES, STAGES, LOOKS, NEAR, complex, mixture, redLook, ratio, blue, pH, made, acidLeft, titre, undone, inst, reading, near };
  root.EquilibriumKernel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
