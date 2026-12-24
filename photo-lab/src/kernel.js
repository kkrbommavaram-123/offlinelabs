/* The photoelectric effect: an electroscope with a metal plate under a lamp, and a photocell with a lamp and two meters.
   No page code and no text. Wavelengths in nm, energies in eV, voltages in V, currents in nA, distances in cm, frequencies in 10¹⁴ Hz. */
(function (root) {
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const HC = 1239.84, HE = 0.413567, C = 2997.92;                              // h c in eV nm;  h ÷ e in V for each 10¹⁴ Hz;  c ÷ (1 nm) in 10¹⁴ Hz
  const METAL = { magnesium: 3.7, zinc: 4.3, copper: 4.7, gold: 5.1 };         // work functions of the plates, in eV
  const CATHODE = { caesium: 2.1, potassium: 2.3, magnesium: 3.7 };            // and of the plates in the photocell
  const LAMPS = [365, 310, 280, 254], LINES = [577, 546, 436, 405, 365], RED = 650;   // ultraviolet lamps for the electroscope; coloured light for the photocell
  const PANE = 330;                                                            // window glass stops light with a shorter wavelength than this
  const energy = nm => HC / nm, wave = nm => C / nm;                           // of one photon;  the frequency

  // ---------- the electroscope ----------
  // Is an electron set free, and does the plate lose it for good? White light holds no ultraviolet: its photons have at most 3.1 eV. A positive plate pulls the electrons back.
  const top = s => (s.lamp === 'white' ? 3.1 : energy(s.lamp));
  const through = s => !(s.pane && s.lamp !== 'white' && s.lamp < PANE);
  const frees = s => through(s) && top(s) > s.phi, falls = s => frees(s) && s.charge < 0;
  const TAU = 1.3;                                                             // seconds in which the charge falls to a third, in full light
  const charge = (s, t) => (falls(s) ? Math.exp(-t * s.bright / 100 / TAU) : 1);   // the part of the charge that is left after t seconds

  // ---------- the photocell ----------
  const stop = s => Math.max(0, energy(s.lam) - s.phi);                        // the voltage that just stops the fastest electrons
  // The current with a voltage V against the electrons. full: what the light at 100% sets free at V = 0. In real cells the curve also bends down gently to its end.
  function current(s) { const v = stop(s), V = s.V || 0; return v > 0 && V < v ? s.full * s.bright / 100 * (1 - V / v) ** 1.5 : 0; }
  // The current of the photocell at a distance d from a small lamp, together with its dark current. k: nA at 1 m
  const far = s => s.k * 1e4 / (s.d * s.d) + s.dark;
  const two = x => Number(x.toFixed(2)), meter = s => two(s.kind === 'lamp' ? far(s) : current(s));   // the meter shows 0.01 nA

  // The lowest voltage of the knob, in steps of 0.01 V, at which the meter shows no current any more
  function zero(s) { let n = Math.max(0, Math.round(100 * stop(s)) - 3); while (meter({ ...s, V: n / 100 }) > 0) n++; return n / 100; }

  const fitZero = p => ({ m: p.reduce((a, q) => a + q.x * q.y, 0) / p.reduce((a, q) => a + q.x * q.x, 0), c: 0 });   // the line through zero closest to the points
  function fit(p) { const n = p.length, X = p.reduce((a, q) => a + q.x, 0) / n, Y = p.reduce((a, q) => a + q.y, 0) / n, m = p.reduce((a, q) => a + (q.x - X) * (q.y - Y), 0) / p.reduce((a, q) => a + (q.x - X) ** 2, 0); return { m, c: Y - m * X }; }

  const api = { HC, HE, C, METAL, CATHODE, LAMPS, LINES, RED, PANE, TAU, clamp, energy, wave, top, through, frees, falls, charge, stop, current, far, two, meter, zero, fitZero, fit };
  root.PhotoKernel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
