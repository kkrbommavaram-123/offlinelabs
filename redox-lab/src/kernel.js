/* Permanganate titration kernel: what reacts in the flask, how fast, what colour it is and what a platinum wire reads.
   No DOM, no canvas. Runs in the browser (window.RedoxKernel) and in Node (module.exports).
   Units: amounts in mmol, volumes in mL, concentrations in mol/L, temperature in °C, time in s, potential in V.
   Every electron given by the sample is taken by manganese (or, with the wrong acid, by the acid): see `account`.
   Rates are fitted to what is seen at the bench, not taken from a table. The constants marked "guess" are in NOTES.md. */
(function (root) {
  'use strict';
  const ROOM = 25, ACID_ML = 10, ACID_M = 1;

  /* e: electrons that one particle gives;  M: molar mass of what is weighed or asked for, g/mol
     hMn, hOx: H⁺ used per MnO₄⁻ that ends as Mn²⁺, or as MnO₂
     k0: rate without Mn²⁺ and kMn: with it, both at 60 °C;  Ea in J/mol (guesses) */
  const SAMPLES = {
    oxalic:   { e: 2, M: 126.07, hMn: 3, hOx: 1, k0: 9, kMn: 3000, Ea: 70000, gas: 5, chloride: 0.015, nitrate: 0.02 },
    iron:     { e: 1, M: 392.14, hMn: 8, hOx: 4, k0: 1e5, kMn: 0, Ea: 0, gas: 0, chloride: 0.05, nitrate: 0.08 },
    peroxide: { e: 2, M: 34.015, hMn: 3, hOx: 1, k0: 60, kMn: 9000, Ea: 45000, gas: 2.5, chloride: 0.02, nitrate: 0.02 }
  };
  const ACIDS = ['sulphuric', 'hydrochloric', 'nitric', 'none'];
  const KM = 5e-4, KS2 = 0.012, K_OX = 0.056;   // mol/L: half-speed oxalate; second step of H₂SO₄; first step of oxalic acid

  // A new flask: C mol/L of sample, V mL, one acid, at T °C.
  function flask(sample, C, V, acid) {
    const s = SAMPLES[sample], n = C * V, taken = acid === 'nitric' ? s.nitrate * n : 0;   // nitric acid oxidises some of the sample itself
    return { sample, acid, vol: V + ACID_ML, T: ROOM, start: n, left: n - taken, byAcid: taken, lost: 0,
      h: acid === 'none' ? 0 : ACID_ML * ACID_M * (acid === 'sulphuric' ? 2 : 1), mn7: 0, mn4: 0, mn2: 0, added: 0, chlorine: 0 };
  }
  const pour = (f, mL, M) => { f.vol += mL; f.mn7 += mL * M; f.added += mL * M; };

  // Free H⁺ (mol/L). HSO₄⁻ holds on to part of the second proton of sulphuric acid.
  function acidity(f) {
    const a = Math.max(0, f.h) / f.vol;
    let H = a;
    if (f.acid === 'sulphuric') {
      const S = ACID_ML * ACID_M / f.vol, b = KS2 + S - a;
      H = (-b + Math.sqrt(b * b + 4 * a * KS2)) / 2;
    }
    const c = f.sample === 'oxalic' ? f.left / f.vol : 0, own = (-K_OX + Math.sqrt(K_OX * K_OX + 4 * K_OX * c)) / 2;
    return Math.max(H, own, 1e-4);
  }
  // Share of permanganate that stops at brown MnO₂ because there is too little acid (guess for the shape)
  const brownShare = f => 1 / (1 + Math.pow(acidity(f) / 0.03, 4));

  // How fast the purple fades now, per second
  function rate(f) {
    const s = SAMPLES[f.sample], c = f.left / f.vol, hot = Math.exp(-s.Ea / 8.314 * (1 / (f.T + 273.15) - 1 / 333.15));
    return hot * (s.k0 * c + s.kMn * (f.mn2 / f.vol) * c / (KM + c));
  }
  const FADED = 1e-7;   // mol/L: far below what the eye can see
  // Let dt seconds pass. heat: °C per second from the hot plate.
  function step(f, dt, heat) {
    f.T = Math.min(96, f.T + (heat || 0) * dt - (f.T - ROOM) * (heat ? 0 : 1 - Math.exp(-dt / COOL)));
    if (f.sample === 'oxalic' && f.left > 0 && f.T > 60) {   // hot oxalic acid falls apart: H₂C₂O₄ → CO + CO₂ + H₂O (guess for the rate)
      const gone = f.left * (1 - Math.exp(-dt * 5e-4 * Math.exp(-120000 / 8.314 * (1 / (f.T + 273.15) - 1 / 368.15))));
      f.left -= gone; f.lost += gone;
    }
    const s = SAMPLES[f.sample], n = Math.min(40, Math.max(1, Math.ceil(dt * rate(f) / 0.2)));
    for (let i = 0; i < n && f.mn7 > 0; i++) react(f, s, f.mn7 * (1 - Math.exp(-rate(f) * dt / n)));
    if (f.mn7 / f.vol < FADED && f.left > 0) react(f, s, f.mn7);
    if (f.acid === 'hydrochloric' && f.mn7 > 0) {   // chloride slowly eats what is left (guess for the rate)
      const x = f.mn7 * (1 - Math.exp(-dt * 0.01)); f.mn7 -= x; f.mn2 += x; f.h -= 8 * x; f.chlorine += 2.5 * x;
    }
  }
  const COOL = 420;   // s for a hot flask to lose 63% of its extra warmth (guess)
  function react(f, s, want) {   // up to `want` mmol of permanganate, as far as the sample lasts
    if (!(want > 0) || !(f.left > 0)) return;
    const q = brownShare(f), side = f.acid === 'hydrochloric' ? s.chloride : 0;
    const each = (5 - 2 * q) * (1 - side) / s.e;   // mmol of sample for one mmol of MnO₄⁻
    const x = Math.min(want, f.left / each);
    f.mn7 -= x; f.mn4 += q * x; f.mn2 += (1 - q) * x; f.chlorine += (5 - 2 * q) * side * x / 2;
    f.left = x === want ? Math.max(0, f.left - x * each) : 0;
    f.h -= x * ((1 - q) * s.hMn + q * s.hOx);
  }
  // Let the flask stand until nothing more happens.
  function settle(f) { react(f, SAMPLES[f.sample], f.mn7); return f; }

  // Volume of permanganate that exactly uses up the sample (mL), with enough of the right acid
  const exact = (sample, C, V, M) => SAMPLES[sample].e * C * V / (5 * M);
  // Electrons, in mmol: given by the sample and the chloride, taken by manganese. The two must always agree.
  const account = f => ({
    given: SAMPLES[f.sample].e * (f.start - f.left - f.lost - f.byAcid) + 2 * f.chlorine,
    taken: 5 * f.mn2 + 3 * f.mn4, manganese: f.mn7 + f.mn4 + f.mn2 });

  /* What a platinum wire reads against a standard hydrogen electrode in an iron(II) solution, at 25 °C.
     Both couples share one potential E, so E follows from the electron balance. Formal potential of iron in
     sulphuric acid 0.68 V; permanganate 1.507 V with 8 H⁺ for 5 electrons. */
  const NERNST = 0.05916, E_FE = 0.68, E_MN = 1.507;
  function potential(C, V, M, mL, H) {
    const iron = C * V, mn = M * mL, top = E_MN + NERNST * 8 / 5 * Math.log10(H);
    const oxidised = E => 1 / (1 + Math.pow(10, (E_FE - E) / NERNST)), kept = E => 1 / (1 + Math.pow(10, 5 * (top - E) / NERNST));
    let lo = 0, hi = 2;
    for (let i = 0; i < 60; i++) { const E = (lo + hi) / 2; if (iron * oxidised(E) < 5 * mn * (1 - kept(E))) lo = E; else hi = E; }
    return (lo + hi) / 2;
  }
  function wire(f) {
    const V = 1, iron = f.start - f.byAcid, mn = Math.max(1e-6, (5 * (f.mn7 + f.mn2) - 2 * f.chlorine) / 5);
    return potential(iron, V, mn, 1, acidity(f));
  }

  /* Colour of light that has crossed `depth` cm. Beer-Lambert in three broad bands (red, green, blue), L/mol/cm.
     Permanganate absorbs green most (peak near 525 nm, about 2400). MnO₂ is a brown cloud that stops getting darker
     when it is thick, and iron(III) in sulphuric acid is hardly yellow at all. Tuned by eye (guess). */
  const INK = { mn7: [100, 1900, 170], mn4: [240, 420, 740], iron: [0, 0.05, 0.5] }, THICK = 5e-4;
  function colour(f, depth) {
    const c = [f.mn7, f.mn4, f.sample === 'iron' ? f.start - f.left : 0].map(n => n / f.vol);
    c[1] = THICK * (1 - Math.exp(-c[1] / THICK));
    return [0, 1, 2].map(i => Math.round(255 * Math.pow(10, -depth * (c[0] * INK.mn7[i] + c[1] * INK.mn4[i] + c[2] * INK.iron[i]))));
  }
  const SEEN = 5e-6;   // mol/L of permanganate: the palest pink an eye can see in a flask (guess)
  const pink = f => f.mn7 / f.vol > SEEN;

  const api = { SAMPLES, ACIDS, ROOM, ACID_ML, ACID_M, SEEN, flask, pour, step, settle, rate, acidity, brownShare, exact, account, potential, wire, colour, pink };
  root.RedoxKernel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
