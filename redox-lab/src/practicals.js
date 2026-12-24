/* The four permanganate practicals: hidden values, set-ups, checks and answers.
   No DOM and no text: messages are returned as keys of strings.json. */
(function (root) {
  const K = root.RedoxKernel || require('./kernel.js');
  const between = (rnd, a, b, d) => Number((a + rnd() * (b - a)).toFixed(d));
  const KMNO4 = 158.034, IRON = 55.845, FLASK = 250;   // g/mol, g/mol, mL of the volumetric flask
  const TARGET = 0.1;                                   // mol/L of the standard solutions that the student makes
  const PIPETTE = 10, BIG = 25;                         // mL

  const needed = sample => TARGET * K.SAMPLES[sample].M * FLASK / 1000;          // g to weigh
  const strength = (sample, g) => g / K.SAMPLES[sample].M / (FLASK / 1000);      // mol/L that this mass gives
  const standard = sample => ({   // permanganate of unknown strength against a solution made by weighing
    sample, weigh: true, V: PIPETTE, tol: [1, 3], label: 0.02,
    make: rnd => ({ M: between(rnd, 0.0175, 0.0225, 5) }),
    bench: (h, g) => ({ C: strength(sample, g), M: h.M }),
    answers: (h, g) => {
      const from = V => K.SAMPLES[sample].e * strength(sample, g) * PIPETTE / (5 * V);
      return [{ id: 'M', value: h.M, unit: 'M', digits: 5, from }, { id: 'g', value: h.M * KMNO4, unit: 'g/L', digits: 3, from: V => from(V) * KMNO4 }];
    },
    guess: () => K.exact(sample, TARGET, PIPETTE, 0.02)
  });

  /* weigh: the student weighs the solid;  V: mL in the pipette;  tol: percent errors for "good" and "fair"
     bench(h, g): concentrations of the sample and of the permanganate;  from(V): the answer that a titre of V mL gives */
  const PRACTICALS = {
    oxalic: Object.assign(standard('oxalic'), { right: 1 }),
    mohr: Object.assign(standard('iron'), { right: 2 }),
    tablet: {   // five iron tablets dissolved and made up to 250 mL
      sample: 'iron', V: BIG, tol: [1.5, 4], right: 0, known: 0.005,
      make: rnd => ({ mg: between(rnd, 54, 68, 1) }),
      bench: h => ({ C: 5 * h.mg / IRON / FLASK, M: 0.005 }),
      answers: h => [{ id: 'mg', value: h.mg, unit: 'mg', digits: 1, from: V => 5 * 0.005 * V * (FLASK / BIG) * IRON / 5 }],
      guess: () => K.exact('iron', 5 * 60 / IRON / FLASK, BIG, 0.005)
    },
    peroxide: {   // 10 mL from the bottle made up to 250 mL
      sample: 'peroxide', V: BIG, tol: [1.5, 4], right: 1, known: 0.02,
      make: rnd => ({ pc: between(rnd, 2.1, 3.1, 2) }),
      bench: h => ({ C: h.pc * 10 / 34.015 * (10 / FLASK), M: 0.02 }),
      answers: h => [{ id: 'pc', value: h.pc, unit: '%', digits: 2, from: V => 5 * 0.02 * V / 2 / BIG * (FLASK / 10) * 34.015 / 10 }],
      guess: () => K.exact('peroxide', 3 * 10 / 34.015 * (10 / FLASK), BIG, 0.02)
    }
  };

  const titre = o => o.r[1] - o.r[0];
  const AGREE = 0.1, LEAST = 3;   // mL between titres that agree; trials, with the rough one
  // The two latest trials that agree, as positions in the table, or null. The first trial is the rough one and never counts.
  function pair(rows) {
    let best = null;
    for (let i = 1; i < rows.length; i++) for (let j = i + 1; j < rows.length; j++) {
      const d = Math.abs(titre(rows[i]) - titre(rows[j]));
      if (d <= AGREE + 1e-9 && (!best || j > best[1] || (j === best[1] && d < best[2]))) best = [i, j, d];
    }
    return best;
  }
  const mean = rows => { const p = pair(rows); return p && (titre(rows[p[0]]) + titre(rows[p[1]])) / 2; };
  const missing = rows => (rows.length < LEAST ? 'toastThree' : pair(rows) ? null : 'concNo');

  // ---------- the student's own line ----------
  // The graph shows 2 mL around the trials that agree. foot: the titre at its lower edge
  const foot = mid => Math.max(0, Math.round(mid * 2) / 2 - 1);
  // The line starts 0.4 to 0.9 mL below the trials that agree, so a line that nobody has moved is never taken for one that was laid.
  const start = rows => foot(mean(rows)) + 0.35;
  // Does the student's line lie away from the two trials that agree? It may be 8% of the height of the graph from their mean.
  const away = (rows, y) => !(Math.abs(y - mean(rows)) <= 0.08 * 2);

  // Is the set-up right? Null when it is, otherwise the key of what to fix.
  function check(p, acid, g) {
    if (p.weigh && Math.abs(g / needed(p.sample) - 1) > 0.03) return 'chkMass';
    return { sulphuric: null, hydrochloric: 'chkChloride', nitric: 'chkNitric', none: 'chkNone' }[acid];
  }

  const api = { PRACTICALS, KMNO4, FLASK, TARGET, AGREE, needed, strength, titre, pair, mean, missing, foot, start, away, check };
  root.RedoxPracticals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
