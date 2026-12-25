/* Titration kernel: exact acid-base equilibrium by charge balance.
   No DOM, no canvas. Runs in the browser (window.TitrationKernel) and in Node (module.exports).
   Units: concentrations in mol/L, volumes in mL, amounts in mmol (mol/L x mL).
   Assumptions (stated, not hidden):
   - 25 degC, Kw = 1.0e-14.
   - Ideal solution: concentrations stand in for activities (real pH meters read activity;
     at 0.1 M ionic strength this shifts measured pH by roughly 0.1).
   - Indicator, dissolved CO2 and temperature change on mixing are ignored. */
(function (root) {
  'use strict';
  const KW = 1.0e-14;

  // Per mole of substance: weak proton systems ({pKa list, charge of most protonated form}),
  // strong (spectator) cations and anions. pKa values: common textbook values at 25 degC.
  const SUBSTANCES = {
    HCl:    { formula: 'HCl', an: 1 },
    NaOH:   { formula: 'NaOH', cat: 1 },
    AcOH:   { formula: 'CH\u2083COOH', sys: [{ pKa: [4.756], z: 0, names: ['CH\u2083COOH', 'CH\u2083COO\u207B'] }] },
    Oxalic: { formula: 'H\u2082C\u2082O\u2084', sys: [{ pKa: [1.25, 4.27], z: 0, names: ['H\u2082C\u2082O\u2084', 'HC\u2082O\u2084\u207B', 'C\u2082O\u2084\u00B2\u207B'] }] },
    H3PO4:  { formula: 'H\u2083PO\u2084', sys: [{ pKa: [2.148, 7.198, 12.319], z: 0, names: ['H\u2083PO\u2084', 'H\u2082PO\u2084\u207B', 'HPO\u2084\u00B2\u207B', 'PO\u2084\u00B3\u207B'] }] },
    NH3:    { formula: 'NH\u2083', sys: [{ pKa: [9.245], z: 1, names: ['NH\u2084\u207A', 'NH\u2083'] }] },
    Na2CO3: { formula: 'Na\u2082CO\u2083', cat: 2, sys: [{ pKa: [6.351, 10.329], z: 0, names: ['H\u2082CO\u2083', 'HCO\u2083\u207B', 'CO\u2083\u00B2\u207B'] }] }
  };

  // Experiments: analyte in the flask, titrant in the burette.
  // eqs: moles of titrant per mole of analyte at each equivalence point.
  const SYSTEMS = {
    strong_acid: { analyte: 'HCl', titrant: 'NaOH', eqs: [1], i18n: 'sysStrongAcid' },
    weak_acid:   { analyte: 'AcOH', titrant: 'NaOH', eqs: [1], i18n: 'sysWeakAcid' },
    oxalic:      { analyte: 'Oxalic', titrant: 'NaOH', eqs: [1, 2], i18n: 'sysOxalic' },
    phosphoric:  { analyte: 'H3PO4', titrant: 'NaOH', eqs: [1, 2], i18n: 'sysPhosphoric' },
    weak_base:   { analyte: 'NH3', titrant: 'HCl', eqs: [1], i18n: 'sysWeakBase' },
    carbonate:   { analyte: 'Na2CO3', titrant: 'HCl', eqs: [1, 2], i18n: 'sysCarbonate' },
    strong_base: { analyte: 'NaOH', titrant: 'HCl', eqs: [1], i18n: 'sysStrongBase' }
  };

  // Indicators. Colour uses Beer-Lambert mixing: absorbance per RGB channel of the
  // acid form and base form (at the depth of liquid in the flask), weighted by fraction.
  // Absorbance numbers are hand-tuned to look right, not measured spectra (a guess).
  // `seen` is the pH at which the eye sees the change, where that is not the middle of the range: the last
  // (or first) faint pink of phenolphthalein is close to pH 8.3, not 9.3.
  const INDICATORS = {
    phenolphthalein:  { pKIn: 9.3, seen: 8.3, low: 8.2, high: 10.0, i18n: 'indPhen', acid: [0, 0, 0], base: [0.04, 1.25, 0.35], band: '#db2777' },
    methyl_orange:    { pKIn: 3.46, low: 3.1, high: 4.4, i18n: 'indMo', acid: [0.03, 1.05, 0.85], base: [0.0, 0.28, 1.2], band: '#ea580c' },
    methyl_red:       { pKIn: 5.0, low: 4.4, high: 6.2, i18n: 'indMr', acid: [0.02, 1.1, 0.55], base: [0.0, 0.12, 0.95], band: '#e11d48' },
    bromothymol_blue: { pKIn: 7.1, low: 6.0, high: 7.6, i18n: 'indBtb', acid: [0.02, 0.1, 1.0], base: [1.05, 0.5, 0.05], band: '#2563eb' }
  };

  function sub(id) {
    const s = SUBSTANCES[id];
    if (!s) throw new Error('Unknown substance ' + id);
    return s;
  }

  // Build a solution from parts [{id, mmol}] in total volume V (mL).
  function compose(parts, V) {
    const comp = { cat: 0, an: 0, sys: [] };
    for (const p of parts) {
      const s = sub(p.id);
      const c = p.mmol / V;
      comp.cat += (s.cat || 0) * c;
      comp.an += (s.an || 0) * c;
      for (const w of s.sys || []) {
        comp.sys.push({ C: c, Ka: w.pKa.map(k => Math.pow(10, -k)), z: w.z, names: w.names });
      }
    }
    return comp;
  }

  // Fractions alpha_0..alpha_n (0 = most protonated) at [H+] = H.
  function alphas(Ka, H) {
    const n = Ka.length;
    const t = new Array(n + 1);
    let prod = 1;
    for (let i = 0; i <= n; i++) {
      if (i > 0) prod *= Ka[i - 1];
      t[i] = Math.pow(H, n - i) * prod;
    }
    let D = 0;
    for (const x of t) D += x;
    return t.map(x => x / D);
  }

  // Net charge (mol/L) at [H+] = H. Strictly decreasing as pH rises.
  function charge(comp, H) {
    let q = H - KW / H + comp.cat - comp.an;
    for (const w of comp.sys) {
      const a = alphas(w.Ka, H);
      let zbar = 0;
      for (let i = 0; i < a.length; i++) zbar += a[i] * (w.z - i);
      q += w.C * zbar;
    }
    return q;
  }

  // Solve charge balance for pH by bisection on pH in [-2, 16].
  function solvePH(comp) {
    let lo = -2, hi = 16;
    for (let i = 0; i < 60 && hi - lo > 1e-11; i++) {
      const mid = 0.5 * (lo + hi);
      if (charge(comp, Math.pow(10, -mid)) > 0) lo = mid; else hi = mid;
    }
    return 0.5 * (lo + hi);
  }

  // Flask contents after adding Vt mL of titrant.
  function flask(systemId, Ca, Va, Ct, Vt) {
    const sys = SYSTEMS[systemId];
    return compose([{ id: sys.analyte, mmol: Ca * Va }, { id: sys.titrant, mmol: Ct * Vt }], Va + Vt);
  }

  function pH(systemId, Ca, Va, Ct, Vt) {
    return solvePH(flask(systemId, Ca, Va, Ct, Vt));
  }

  // pH where a drop lands, before swirling: a small zone of flask liquid plus one drop.
  function localPH(systemId, Ca, Va, Ct, Vt, dropV, zoneV) {
    const sys = SYSTEMS[systemId];
    const f = zoneV / (Va + Vt);
    return solvePH(compose([
      { id: sys.analyte, mmol: Ca * Va * f },
      { id: sys.titrant, mmol: Ct * (Vt * f + dropV) }
    ], zoneV + dropV));
  }

  function slope(systemId, Ca, Va, Ct, Vt) {
    const d = 0.01, v1 = Math.max(0, Vt - d), v2 = Vt + d;
    return (pH(systemId, Ca, Va, Ct, v2) - pH(systemId, Ca, Va, Ct, v1)) / (v2 - v1);
  }

  // Exact equivalence volumes and the pH at each.
  function equivalences(systemId, Ca, Va, Ct) {
    return SYSTEMS[systemId].eqs.map(n => {
      const V = n * Ca * Va / Ct;
      return { n, V, pH: pH(systemId, Ca, Va, Ct, V) };
    });
  }

  // Titrant volume at which the flask reaches a target pH (monotonic in V), or null.
  function volumeAtPH(systemId, Ca, Va, Ct, target, vMax) {
    const sys = SYSTEMS[systemId];
    const rising = SUBSTANCES[sys.titrant].cat > 0;
    const f = v => (pH(systemId, Ca, Va, Ct, v) - target) * (rising ? 1 : -1);
    if (f(0) > 0 || f(vMax) < 0) return null;
    let lo = 0, hi = vMax;
    for (let i = 0; i < 50; i++) {
      const m = 0.5 * (lo + hi);
      if (f(m) < 0) lo = m; else hi = m;
    }
    return 0.5 * (lo + hi);
  }

  // Species fractions of the analyte's proton system at a given pH.
  function species(systemId, pHv) {
    const w = (SUBSTANCES[SYSTEMS[systemId].analyte].sys || [])[0];
    if (!w) return null;
    const a = alphas(w.pKa.map(k => Math.pow(10, -k)), Math.pow(10, -pHv));
    return a.map((v, i) => ({ name: w.names[i], value: v }));
  }

  // Moles of a strong acid or base in the flask as fractions: left over, neutralised to salt, and excess titrant.
  function strongShares(systemId, Ca, Va, Ct, Vt) {
    const a = Ca * Va, b = Ct * Vt, all = Math.max(a, b), acid = SYSTEMS[systemId].analyte === 'HCl';
    return [
      { name: acid ? 'H\u207A' : 'OH\u207B', value: Math.max(0, a - b) / all },
      { name: 'NaCl', value: Math.min(a, b) / all },
      { name: acid ? 'OH\u207B' : 'H\u207A', value: Math.max(0, b - a) / all }
    ];
  }

  // Fraction of indicator in its base form.
  function indicatorBaseFraction(indId, pHv) {
    return 1 / (1 + Math.pow(10, INDICATORS[indId].pKIn - pHv));
  }

  // Transmitted colour (0..255 RGB) through the flask: Beer-Lambert on mixed absorbances.
  function indicatorRGB(indId, pHv, depth) {
    const ind = INDICATORS[indId];
    const f = indicatorBaseFraction(indId, pHv);
    const k = depth == null ? 1 : depth;
    return [0, 1, 2].map(c => Math.round(255 * Math.pow(10, -k * ((1 - f) * ind.acid[c] + f * ind.base[c]))));
  }

  // The equivalence point an indicator actually signals: the one nearest in volume to where its colour changes.
  // Nearest in pH is not the same: methyl red in oxalic acid changes close to the second point. pH decides only
  // when the colour never changes.
  function signalledEq(systemId, Ca, Va, Ct, indId) {
    const eqs = equivalences(systemId, Ca, Va, Ct), ind = INDICATORS[indId];
    const v = volumeAtPH(systemId, Ca, Va, Ct, ind.seen || ind.pKIn, 50);
    const off = e => (v == null ? Math.abs(e.pH - ind.pKIn) : Math.abs(e.V - v));
    return eqs.reduce((b, e) => (off(e) < off(b) ? e : b));
  }

  // ---------- marking ----------
  // The two latest trials that agree within 0.10 mL. The first trial is the rough one, so it never counts.
  function concordantPair(trials) {
    let best = null;
    for (let i = 1; i < trials.length; i++) for (let j = i + 1; j < trials.length; j++) {
      const d = Math.abs((trials[i].fin - trials[i].init) - (trials[j].fin - trials[j].init));
      if (d <= 0.1 + 1e-9 && (!best || j > best[1] || (j === best[1] && d < best[2]))) best = [i, j, d];
    }
    return best;
  }
  // How far the titre in the table is from what the burette gave, in mL. A careful student is within 0.05; more than WROTE is another reading.
  const WROTE = 0.12, misread = x => (x.fin - x.init) - (x.trueFin - x.trueInit);
  /* Does the answer r = { M, Vm, n1, n2 } follow from the student's own trials? Two trials must agree, each with true readings,
     and V2, the ratio and the sum must fit them. n: moles in the burette for each mole in the flask */
  function proved(trials, r, n, Ca, Va) {
    const p = concordantPair(trials); if (!p) return false;
    const V = (trials[p[0]].fin - trials[p[0]].init + trials[p[1]].fin - trials[p[1]].init) / 2;
    return p.slice(0, 2).every(i => Math.abs(misread(trials[i])) <= WROTE) && Math.abs(r.Vm - V) <= 0.1 + 1e-9 && Math.abs(r.n1 / r.n2 - n) < 1e-9
      && Math.abs(r.M / (r.n1 * Ca * Va / (r.n2 * r.Vm)) - 1) <= 0.01;   // 1%: three figures are fine
  }

  const api = {
    KW, SUBSTANCES, SYSTEMS, INDICATORS,
    compose, alphas, charge, solvePH, flask, pH, localPH, slope,
    equivalences, volumeAtPH, species, strongShares, indicatorBaseFraction, indicatorRGB, signalledEq,
    concordantPair, misread, WROTE, proved
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.TitrationKernel = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
