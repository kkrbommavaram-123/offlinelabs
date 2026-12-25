/* The seven practicals: hidden values, set-ups, checks and answers.
   No DOM and no text: messages are returned as keys of strings.json. */
(function (root) {
  const K = root.ProblemsKernel || require('./kernel.js'), M = K.M;
  const between = (rnd, a, b, d) => Number((a + rnd() * (b - a)).toFixed(d)), pick = (rnd, list) => list[Math.floor(rnd() * list.length)];
  const FLASK = 0.25, V = 25, PART = 10;   // L of the volumetric flask, mL in the pipette, flask ÷ pipette
  const ACID = 50, STRONG = 1;             // mL and mol/L of the hydrochloric acid that dissolves the limestone

  const hydrate = x => M.soda + x * M.water;
  const acidOf = h => K.ACIDS[h.acid], gramsOf = h => Number((h.q / acidOf(h).n * acidOf(h).M).toFixed(2));   // g/L on the label
  const all = ['phen', 'mo', 'btb', 'none'], noColour = { none: 'chkNoInd' };

  /* The limestone and its range are chosen so that acid used and acid left over are never equal: otherwise a student who
     mixes them up would get the right percentage.
     set: job of the kernel;  weigh: g to weigh, and how far off is still fine
     choose: menus of the set-up, with the right choices (ok) and what to say about the others (no)
     bench(h, g): the flask and the burette;  answers(h, g): what to work out. from(v): the value that the
     student's own titres v give;  tol: percent errors for "good" and "fair";  whole: a whole number, right or wrong
     slips(v, h, g): well-known wrong turns, as [answer, value that it gives, what to say] */
  const PRACTICALS = {
    water: {   // which hydrate of sodium carbonate is it?
      set: 'soda', weigh: 2, near: 0.1, M: 0.1, right: 0,
      choose: [{ id: 'ind', list: all, ok: ['mo'], no: { phen: 'chkHalf', btb: 'chkGas', none: 'chkNoInd' } }],
      make: rnd => ({ x: pick(rnd, K.HYDRATES) }),
      bench: (h, g) => ({ C: g / hydrate(h.x) / FLASK }),
      answers(h, g) {
        const from = v => g / (0.1 * v[0] / 1000 / 2 * PART);
        return [{ id: 'mass', value: hydrate(h.x), unit: 'g/mol', digits: 1, tol: [1.5, 4], from }, { id: 'x', value: h.x, unit: '', digits: 0, whole: true, from: v => (from(v) - M.soda) / M.water }];
      },
      slips(v, h, g) { const m = this.answers(h, g)[0].from(v); return [['mass', m / 2, 'slipTwo'], ['mass', m * PART, 'slipTen']]; },
      guess: () => 2 * 2 / hydrate(10) / FLASK * V / 0.1
    },
    basic: {   // how many hydrogens of one acid molecule react?
      set: 'acid', M: 0.1, right: 2,
      choose: [{ id: 'ind', list: all, ok: ['phen'], no: { mo: 'chkEarly', btb: 'chkSlow', none: 'chkNoInd' } }],
      make: rnd => ({ acid: pick(rnd, Object.keys(K.ACIDS)), q: between(rnd, 0.07, 0.11, 3) }),
      bench: h => ({ C: gramsOf(h) / acidOf(h).M, acid: h.acid }),
      label: h => ({ g: gramsOf(h).toFixed(2), m: acidOf(h).M.toFixed(1) }),
      answers(h) {
        const from = v => 0.1 * v[0] / V / (gramsOf(h) / acidOf(h).M);
        return [{ id: 'ratio', value: acidOf(h).n, unit: '', digits: 2, tol: [2, 5], from }, { id: 'n', value: acidOf(h).n, unit: '', digits: 0, whole: true, from }];
      },
      slips(v, h) { return acidOf(h).n > 1 ? [['ratio', 1 / this.answers(h)[0].from(v), 'slipUpside']] : []; },
      guess: () => 2 * 0.04 * V / 0.1
    },
    chalk: {   // back titration: the acid that limestone did not use
      set: 'chalk', weigh: 1.3, near: 0.04, M: 0.1, right: 1,
      choose: [{ id: 'acid', list: ['10', '25', '50'], ok: ['50'], no: { 10: 'chkAcid', 25: 'chkAcid' } }, { id: 'ind', list: all, ok: ['phen', 'mo', 'btb'], no: noColour }],
      make: rnd => ({ pc: between(rnd, 65, 88, 1) }),
      bench: (h, g) => ({ C: (ACID * STRONG - 2 * 1000 * g * h.pc / 100 / M.chalk) / (FLASK * 1000) }),
      answers: (h, g) => [{ id: 'pc', value: h.pc, unit: '%', digits: 1, tol: [1.5, 4], from: v => (ACID * STRONG - 0.1 * v[0] * PART) / 2 * M.chalk / 1000 / g * 100 }],
      slips: (v, h, g) => [['pc', 0.1 * v[0] * PART / 2 * M.chalk / 1000 / g * 100, 'slipLeft'], ['pc', (ACID * STRONG - 0.1 * v[0] * PART) * M.chalk / 1000 / g * 100, 'slipTwo'], ['pc', (ACID * STRONG - 0.1 * v[0]) / 2 * M.chalk / 1000 / g * 100, 'slipTen']],
      guess: () => (ACID - 2 * 1300 / M.chalk) / (FLASK * 1000) * V / 0.1
    },
    lime: {   // the solubility of calcium hydroxide at the temperature of the store room
      set: 'lime', M: 0.05, right: 1,
      choose: [{ id: 'take', list: ['cloudy', 'clear', 'thin'], ok: ['clear'], no: { cloudy: 'chkCloudy', thin: 'chkThin' } }, { id: 'ind', list: all, ok: ['phen', 'mo', 'btb'], no: noColour }],
      make: rnd => ({ T: Math.round(10 + rnd() * 30) }),
      bench: h => ({ C: K.limeAt(h.T) / M.lime }),
      answers(h) {
        const from = v => 0.05 * v[0] / 2 / V;
        return [{ id: 'mol', value: K.limeAt(h.T) / M.lime, unit: 'mol/L', digits: 4, tol: [1.5, 4], from }, { id: 'gl', value: K.limeAt(h.T), unit: 'g/L', digits: 2, tol: [1.5, 4], from: v => from(v) * M.lime }];
      },
      slips(v) { const c = 0.05 * v[0] / V; return [['mol', c, 'slipTwo'], ['gl', c * M.lime, 'slipTwo']]; },
      guess: () => 2 * 0.0234 * V / 0.05
    },
    pair: {   // carbonate and hydrogencarbonate in one flask, two end points
      set: 'pair', M: 0.1, ends: 2, right: 1,
      choose: [{ id: 'order', list: ['phenmo', 'mophen', 'both'], ok: ['phenmo'], no: { mophen: 'chkOrder', both: 'chkBoth' } }],
      make: rnd => ({ a: between(rnd, 0.02, 0.04, 4), b: between(rnd, 0.02, 0.04, 4) }),
      bench: h => ({ C: h.a, C2: h.b }),
      answers: h => [{ id: 'a', value: h.a, unit: 'mol/L', digits: 4, tol: [4, 9], from: v => 0.1 * v[0] / V }, { id: 'b', value: h.b, unit: 'mol/L', digits: 4, tol: [10, 20], from: v => 0.1 * (v[1] - 2 * v[0]) / V }],
      slips: v => [['b', 0.1 * v[1] / V, 'slipAll'], ['b', 0.1 * (v[1] - v[0]) / V, 'slipOnce'], ['a', 0.1 * v[0] / 2 / V, 'slipWhole']],
      guess: () => 0.03 * V / 0.1
    },
    iodine: {
      set: 'iodine', M: 0.1, right: 0,
      choose: [{ id: 'starch', list: ['start', 'pale', 'never'], ok: ['pale'], no: { start: 'chkStarch', never: 'chkNever' } }],
      make: rnd => ({ c: between(rnd, 0.04, 0.06, 4) }),
      bench: h => ({ C: h.c }),
      answers(h) {
        const from = v => 0.1 * v[0] / 2 / V;
        return [{ id: 'mol', value: h.c, unit: 'mol/L', digits: 4, tol: [1.5, 4], from }, { id: 'gl', value: h.c * M.iodine, unit: 'g/L', digits: 2, tol: [1.5, 4], from: v => from(v) * M.iodine }];
      },
      slips(v) { const c = 0.1 * v[0] / V; return [['mol', c, 'slipTwo'], ['gl', c * M.iodine, 'slipTwo']]; },
      guess: () => 2 * 0.05 * V / 0.1
    },
    iron: {   // green iron(II) sulfate that has partly gone brown
      set: 'iron', weigh: 7, near: 0.04, M: 0.015, right: 2,
      choose: [{ id: 'mix', list: ['both', 'sulfuric', 'plain'], ok: ['both'], no: { sulfuric: 'chkPhos', plain: 'chkPlain' } }],
      make: rnd => ({ pc: between(rnd, 75, 96, 1) }),
      bench: (h, g) => ({ C: g * h.pc / 100 / M.vitriol / FLASK, rust: (100 - h.pc) / h.pc }),
      answers(h, g) {
        const from = v => 6 * 0.015 * v[0] / V, all = g / M.vitriol / FLASK;
        return [{ id: 'fe', value: all * h.pc / 100, unit: 'mol/L', digits: 4, tol: [1.5, 4], from }, { id: 'left', value: h.pc, unit: '%', digits: 1, tol: [1.5, 4], from: v => from(v) / all * 100 }];
      },
      slips: v => [['fe', 0.015 * v[0] / V, 'slipSix'], ['fe', 0.015 * v[0] / V / 6, 'slipSix'], ['fe', 5 * 0.015 * v[0] / V, 'slipSix']],
      guess: () => 0.101 * V / (6 * 0.015)   // the question gives the concentration, rounded
    }
  };

  const AGREE = [0.2, 0.1], LEAST = 3;   // mL between trials that agree, for the first of two end points and for the last; trials, with the rough one
  // Titres of a row: its readings without the first one. The last is the end of the titration.
  const titres = o => o.r.slice(1).map(x => x - o.r[0]), last = o => o.r[o.r.length - 1] - o.r[0];
  // The two latest trials that agree, as positions in the table, or null. The first trial is the rough one and never counts.
  function pair(rows) {
    let best = null;
    for (let i = 1; i < rows.length; i++) for (let j = i + 1; j < rows.length; j++) {
      const a = titres(rows[i]), b = titres(rows[j]), d = Math.abs(last(rows[i]) - last(rows[j]));
      if (d <= AGREE[1] + 1e-9 && (a.length < 2 || Math.abs(a[0] - b[0]) <= AGREE[0] + 1e-9) && (!best || j > best[1] || (j === best[1] && d < best[2]))) best = [i, j, d];
    }
    return best;
  }
  const means = rows => { const p = pair(rows); return p && titres(rows[p[0]]).map((x, k) => (x + titres(rows[p[1]])[k]) / 2); };
  const missing = rows => (rows.length < LEAST ? 'toastThree' : pair(rows) ? null : rows[0].r.length > 2 ? 'concNoTwo' : 'concNo');

  // Is the set-up right? Null when it is, otherwise the key of what to fix.
  function check(p, choice, g) {
    if (p.weigh && Math.abs(g / p.weigh - 1) > p.near) return 'chkMass';
    for (const c of p.choose) { const v = choice[c.id]; if (!v) return 'chkChoose'; if (!c.ok.includes(v)) return c.no[v]; }
    return null;
  }
  // The flask of a practical, as the kernel wants it
  const flaskOf = (id, h, g, choice) => { const p = PRACTICALS[id]; return Object.assign({ job: p.set, V, M: p.M, ind: p.set === 'pair' ? 'phen' : (choice && choice.ind) || p.choose[p.choose.length - 1].ok[0], phos: true }, p.bench(h, g)); };
  // How well an answer does: 0 good, 1 fair, 2 wrong
  const level = (a, got) => (a.whole ? (got === a.value ? 0 : Math.abs(got - a.value) < 0.3 ? 1 : 2) : [...a.tol, Infinity].findIndex(t => Math.abs(got / a.value - 1) * 100 <= t + 1e-9));
  /* What to say about the arithmetic: null when the answer follows from the student's own lines (or is rounded a little
     more than asked, or to two figures), the key of a well-known slip, or 'fbMath'. */
  function arithmetic(p, a, got, v, h, g) {
    const own = a.from(v);
    if (a.whole) return got === Math.round(own) ? null : Number.isInteger(got) ? 'fbMath' : 'fbWhole';
    if (got === Number(own.toPrecision(2)) || Math.abs(got - own) <= Math.max(0.006 * Math.abs(own), Math.min(0.02 * Math.abs(own), 0.55 * Math.pow(10, 1 - a.digits)))) return null;
    const slip = p.slips(v, h, g).find(([id, value]) => id === a.id && Math.abs(got / value - 1) < 0.02);
    return slip ? slip[2] : 'fbMath';
  }

  const api = { PRACTICALS, AGREE, V, titres, last, pair, means, missing, check, flaskOf, level, arithmetic, gramsOf, hydrate };
  root.ProblemsPracticals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
