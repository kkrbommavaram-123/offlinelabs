/* Titration problems kernel: what is in the flask, its pH or voltage, its colour, and the exact end points.
   No DOM, no canvas. Runs in the browser (window.ProblemsKernel) and in Node (module.exports).
   Units: amounts in mmol, volumes in mL, concentrations in mol/L, potentials in V, time in s. 25 °C.
   Three kinds of flask: acid and base (exact charge balance), iodine with thiosulfate, iron(II) with dichromate.
   Constants marked "guess" are listed in NOTES.md. */
(function (root) {
  'use strict';
  const KW = 1e-14, H2CO3 = [6.351, 10.329];
  // Molar masses, g/mol
  const M = { soda: 105.99, water: 18.015, bicarb: 84.007, chalk: 100.09, lime: 74.09, iodine: 253.81, vitriol: 278.01 };
  // Acids with 1, 2 or 3 hydrogens that sodium hydroxide takes away
  const ACIDS = {
    ethanoic: { n: 1, M: 60.05, pKa: [4.756] }, lactic: { n: 1, M: 90.08, pKa: [3.86] },
    malonic: { n: 2, M: 104.06, pKa: [2.84, 5.7] }, succinic: { n: 2, M: 118.09, pKa: [4.21, 5.64] },
    malic: { n: 2, M: 134.09, pKa: [3.4, 5.11] }, tartaric: { n: 2, M: 150.09, pKa: [2.96, 4.24] },
    citric: { n: 3, M: 192.12, pKa: [3.13, 4.76, 6.4] }
  };
  const HYDRATES = [1, 7, 10];   // molecules of water in the hydrates of sodium carbonate
  const LIME = [[0, 1.89], [10, 1.82], [20, 1.73], [30, 1.6], [40, 1.41]];   // solubility of calcium hydroxide, g/L
  function limeAt(T) {
    const i = Math.min(LIME.length - 2, Math.max(0, LIME.filter(([t]) => t <= T).length - 1)), [a, b] = [LIME[i], LIME[i + 1]];
    return a[1] + (b[1] - a[1]) * (T - a[0]) / (b[0] - a[0]);
  }

  /* The jobs.  kind of flask;  base: true when the flask holds a base and the burette an acid;
     C, M: [least, most, step, usual] for Explore Mode, mol/L */
  const JOBS = {
    soda:   { kind: 'acid', titrant: 'HCl', base: true, C: [0.02, 0.08, 0.005, 0.04], M: [0.05, 0.2, 0.01, 0.1] },
    acid:   { kind: 'acid', titrant: 'NaOH', C: [0.02, 0.06, 0.005, 0.04], M: [0.1, 0.2, 0.01, 0.1] },
    chalk:  { kind: 'acid', titrant: 'NaOH', C: [0.04, 0.12, 0.005, 0.1], M: [0.05, 0.2, 0.01, 0.1] },
    lime:   { kind: 'acid', titrant: 'HCl', base: true, C: [0.01, 0.024, 0.001, 0.023], M: [0.03, 0.1, 0.01, 0.05] },
    pair:   { kind: 'acid', titrant: 'HCl', base: true, C: [0.01, 0.05, 0.005, 0.03], C2: [0, 0.05, 0.005, 0.03], M: [0.1, 0.2, 0.01, 0.1] },
    iodine: { kind: 'iodine', titrant: 'Na₂S₂O₃', C: [0.02, 0.08, 0.005, 0.05], M: [0.05, 0.2, 0.01, 0.1] },
    iron:   { kind: 'iron', titrant: 'K₂Cr₂O₇', C: [0.04, 0.12, 0.005, 0.09], M: [0.01, 0.025, 0.0005, 0.015] }
  };
  const INDICATORS = ['phen', 'mo', 'btb', 'none'];
  const WATER = 15;   // mL of rinsing water, or of the acid that iron(II) needs

  /* A new flask.  s: { job, C, C2, V, ind, acid, phos, early }
     ind: list of indicators in the flask;  acid: name in ACIDS;  phos: phosphoric acid is there */
  function flask(s) {
    const job = JOBS[s.job], n = s.C * s.V, f = { job: s.job, kind: job.kind, vol: s.V + WATER, start: n, added: 0 };
    if (job.kind === 'acid') {
      const carbon = x => ({ n: x, pKa: H2CO3 });
      Object.assign(f, { ind: s.ind === 'none' ? [] : [s.ind], cat: 0, an: 0, weak: [], second: (s.C2 || 0) * s.V });
      if (s.job === 'soda') { f.cat = 2 * n; f.weak = [carbon(n)]; }
      if (s.job === 'acid') f.weak = [{ n, pKa: ACIDS[s.acid].pKa }];
      if (s.job === 'chalk') f.an = n;
      if (s.job === 'lime') f.cat = 2 * n;
      if (s.job === 'pair') { f.cat = 2 * n + f.second; f.weak = [carbon(n + f.second)]; }
    } else if (job.kind === 'iodine') Object.assign(f, { iodine: n, thio: 0, made: 0, held: 0, starch: false, early: false });
    else Object.assign(f, { fe2: n, fe3: (s.rust || 0) * n, cr6: 0, cr3: 0, phos: s.phos !== false });
    return f;
  }

  // ---------- acid and base ----------
  function charge(f, H) {   // net charge in mol/L: falls steadily as the pH rises
    let q = H - KW / H + (f.cat - f.an) / f.vol;
    for (const w of f.weak) {
      let top = 0, sum = 1, x = 1;
      w.pKa.forEach((p, i) => { x *= Math.pow(10, -p) / H; sum += x; top += (i + 1) * x; });
      q -= w.n / f.vol * top / sum;
    }
    return q;
  }
  function pH(f) {
    let lo = -1, hi = 15;
    for (let i = 0; i < 50; i++) { const p = (lo + hi) / 2; if (charge(f, Math.pow(10, -p)) > 0) lo = p; else hi = p; }
    return (lo + hi) / 2;
  }

  // ---------- redox ----------
  const HELD = 0.03, RELEASE = 15, STRONG = 1.5e-3;   // share of iodine that early starch holds on to, s to let it go, mol/L that is "too early" (guesses)
  function addStarch(f) {
    if (f.starch) return;
    f.starch = true;
    if (f.iodine / f.vol > STRONG) { f.early = true; f.held = HELD * f.iodine; f.iodine -= f.held; }
  }
  function react(f) {
    if (f.kind === 'iodine') { const x = Math.min(f.iodine, f.thio / 2); f.iodine = x === f.iodine ? 0 : f.iodine - x; f.thio = Math.max(0, f.thio - 2 * x); f.made += x; }
    if (f.kind === 'iron') { const x = Math.min(f.cr6, f.fe2 / 6); f.cr6 = x === f.cr6 ? 0 : f.cr6 - x; f.fe2 = Math.max(0, f.fe2 - 6 * x); f.fe3 += 6 * x; f.cr3 += 2 * x; }
  }
  function pour(f, mL, conc) {
    const n = mL * conc;
    f.vol += mL; f.added += n;
    if (f.kind === 'acid') { if (JOBS[f.job].base) f.an += n; else f.cat += n; }
    if (f.kind === 'iodine') f.thio += n;
    if (f.kind === 'iron') f.cr6 += n;
    react(f);
  }
  function step(f, dt) {   // only early starch needs time
    if (f.kind !== 'iodine' || !(f.held > 0) || !(f.thio > 0)) return;
    const out = Math.min(f.held, f.held * (1 - Math.exp(-dt / RELEASE)) + 1e-5 * dt);
    f.held = out === f.held ? 0 : f.held - out; f.iodine += out; react(f);
  }
  /* Potential of a platinum wire. Formal potentials: iron 0.68 V in sulphuric acid, 0.61 V with phosphoric acid,
     which holds on to iron(III); dichromate about 1.1 V in dilute acid (guess). */
  const NERNST = 0.05916, E_IRON = f => (f.phos ? 0.61 : 0.68), E_CR = 1.1, E_IND = 0.85;
  function volts(f) {
    const tiny = 1e-6 * f.start;
    return f.fe2 > tiny ? E_IRON(f) + NERNST * Math.log10(Math.max(f.fe3, tiny) / f.fe2) : f.cr6 > 0 ? E_CR + NERNST / 6 * Math.log10(f.cr6 / f.vol / Math.pow(f.cr3 / f.vol, 2)) : (E_IRON(f) + 6 * E_CR) / 7;
  }
  const violet = f => 1 / (1 + Math.pow(10, 2 * (E_IND - volts(f)) / NERNST));

  // ---------- exact end points, in mL of titrant ----------
  function exact(s) {
    const n = s.C * s.V, per = { soda: 2, chalk: 1, lime: 2, iodine: 2, iron: 1 / 6 };
    if (s.job === 'pair') return [n / s.M, (2 * n + s.C2 * s.V) / s.M];
    return [n * (s.job === 'acid' ? ACIDS[s.acid].n : per[s.job]) / s.M];
  }

  /* ---------- colour ----------
     Light through `depth` (1 is the flask) in three broad bands (red, green, blue). Absorbances are tuned by eye (guess).
     Phenolphthalein turns pink when it loses two H⁺, so its colour goes faster with pH than that of the others. */
  const INK = {
    phen: { pK: 9.3, n: 2, acid: [0, 0, 0], base: [0.04, 1.1, 0.3] },
    mo: { pK: 3.46, n: 1, acid: [0.03, 0.95, 0.75], base: [0, 0.09, 0.85] },
    btb: { pK: 7.1, n: 1, acid: [0.02, 0.1, 0.9], base: [0.95, 0.45, 0.05] }
  };
  const share = (ind, p) => 1 / (1 + Math.pow(10, INK[ind].n * (INK[ind].pK - p)));   // of the indicator in its base form
  function dye(f) {   // absorbance in each band
    const a = [0, 0, 0], add = (list, k) => list.forEach((x, i) => { a[i] += x * k; });
    if (f.kind === 'acid') { const p = pH(f); f.ind.forEach(ind => { const q = share(ind, p); add(INK[ind].acid, 1 - q); add(INK[ind].base, q); }); }
    if (f.kind === 'iodine') {
      const c = f.iodine / f.vol, held = f.held / f.vol;
      if (f.starch) add([1.5, 1.2, 0.62], 1 - Math.exp(-(c + held) / 1.2e-4));   // blue-black with the least iodine
      add([4, 40, 420], c / (1 + c * 90));
    }
    if (f.kind === 'iron') {
      add([9, 2, 6.5], f.cr3 / f.vol); add([0, 0.6, 9], f.phos ? 0.08 * f.fe3 / f.vol : f.fe3 / f.vol); add([1.2, 0.2, 0.7], f.fe2 / f.vol); add([0, 60, 900], f.cr6 / f.vol);
      add([0.55, 1.15, 0.12], violet(f));
    }
    return a;
  }
  const colour = (f, depth = 1) => dye(f).map(x => Math.round(255 * Math.pow(10, -depth * x)));

  // Has the end point come? `which` is 0 or 1 in the carbonate mixture. For the colours that the eye waits for.
  function reached(f, which = 0) {
    if (f.kind === 'iodine') return f.starch ? (f.iodine + f.held) / f.vol < 4e-6 : f.iodine / f.vol < 4e-5;
    if (f.kind === 'iron') return violet(f) > 0.3;
    const p = pH(f), acid = JOBS[f.job].base;
    if (f.job === 'pair') return which ? p < 4.2 : p < 8.4;
    if (f.ind.includes('phen')) return acid ? p < 8.4 : p > 8.4;
    if (f.ind.includes('mo')) return acid ? p < 4.2 : p > 4;
    return acid ? p < 7 : p > 7;
  }

  const api = { M, ACIDS, HYDRATES, LIME, JOBS, INDICATORS, WATER, limeAt, flask, pour, step, addStarch, pH, volts, violet, exact, colour, reached, share };
  root.ProblemsKernel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
