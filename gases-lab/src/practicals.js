/* The three practicals: what is hidden, what has to be written down, and the marking.
   No page code and no text: messages are returned as keys of strings.json.
   A row of the notebook is { w, read, truth, ok }: w the choices, read a number or the key of what was seen.
   A reading that is taken again replaces the older one.  An answer counts as proved only when the notes hold the right readings that it needs. */
(function (root) {
  const K = root.GasesKernel || require('./kernel.js');
  const between = (rnd, a, b, step) => Number((a + step * Math.floor(rnd() * ((b - a) / step + 1 + 1e-9))).toFixed(4));
  function shuffle(rnd, list) { const l = list.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; }
  const under = (letters, list) => Object.fromEntries([...letters].map((u, i) => [u, list[i]]));
  const near = (a, b, tol) => Math.abs(a - b) <= tol + 1e-9;
  const PQR = ['P', 'Q', 'R'], ABC = ['A', 'B', 'C'], LUMPS = ['lime', 'chloride', 'beads'];   // LUMPS: what can be in the tubes A, B and C
  const fits = (r, w) => Object.keys(w).every(k => r.w[k] === w[k]), good = (rows, w) => rows.filter(r => r.ok && fits(r, w)), has = (rows, w) => good(rows, w).length > 0;
  const last = (rows, w) => { const l = rows.filter(r => fits(r, w)); return l.length ? l[l.length - 1].read : NaN; };
  /* Which test is still needed to know what is behind letter u? Null when the right notes leave only one thing of the list.
     f: the field with the letter.  tests: choices for the other fields, in the order in which they are suggested.  make(x, test): the bench with thing x */
  function tell(truth, rows, f, u, list, tests, make) {
    const alike = (x, w) => { const b = make(truth, w); return K.alike(K.inst(b), K.reading(make(x, w)), K.reading(b)); }, open = list.filter(x => x !== truth && tests.every(w => !has(rows, { [f]: u, ...w }) || alike(x, w)));
    return open.length ? { k: 'help.test', ...tests.find(w => open.some(x => !alike(x, w))), [f]: u } : null;
  }
  const first = (rows, list) => { const w = list.find(w => !has(rows, w)); return w ? { k: 'help.test', ...w } : null; };   // the first reading of a list that is still missing
  const heaviest = h => PQR.reduce((a, u) => (K.GASES[h[u]].m > K.GASES[h[a]].m ? u : a)), jarOf = (gas, check) => ({ kind: 'jar', gas, check });
  const wayTo = g => K.WAYS.filter(w => K.filled(g, w) === 'all');   // every way that fills the jar
  const TRIALS = [...new Set(['ammonium', 'manganese', ...K.SHELVES])].flatMap(mix => K.DRY.map(check => ({ mix, check })));
  // Every volume of gas, divided by the liquid that gave it, as one mean for the whole notebook
  function slope(rows) { const l = rows.filter(r => r.w.check === 'volume' && Number.isFinite(r.read)); return l.reduce((s, r) => s + r.read, 0) / l.reduce((s, r) => s + r.w.ml, 0); }
  const points = rows => kept(rows).filter(r => r.w.check === 'volume').map(r => [r.w.ml, r.read]).sort((a, b) => a[0] - b[0]);   // for the graph

  /* kind: the bench.  fields: what the student chooses.  bench(h, w): what then stands on it.  right, cfg: the right prediction and the right choice in the set-up.
     need: rows before the end can be reached.  graph: there is one.  know: questions that no reading can answer.
     ask(h): [id, unit, right number, digits, tolerance] or [id, list, right answer, all answers that are right].
     own(h, rows, a): the numbers that follow from what the student wrote down.  proof(q, h, rows, a): null when the notes prove the answer, otherwise what to do: { k, ...choices }.
     slips(h, rows, own): numbers that a common mistake gives: [id, value, key, how near]. */
  const PRACTICALS = {
    jar: {
      kind: 'jar', right: 1, cfg: 2, need: 9, know: ['why'], fields: [['gas', PQR], ['check', K.JAR]],
      make(rnd) { let l; const m = g => K.GASES[g].m; do l = shuffle(rnd, K.SHELF).slice(0, 3); while (!l.some(g => m(g) < K.AIR) || !l.some(g => m(g) > K.AIR)); return under('PQR', l); },
      bench: (h, w) => jarOf(h[w.gas], w.check),
      ask: h => [...PQR.map(u => [u, K.SHELF, h[u]]), ...PQR.map(u => ['way' + u, K.WAYS, wayTo(h[u])[0], wayTo(h[u])]), ['molar', 'g/mol', K.GASES[h[heaviest(h)]].m, 0, 1.2], ['why', ['dissolves', 'sinks', 'burns'], 'dissolves']],
      own: (h, rows) => ({ molar: Math.max(...PQR.map(u => last(rows, { gas: u, check: 'mass' })).filter(Number.isFinite)) * K.MOLE / K.SYRINGE }),
      proof(q, h, rows, a) {
        if (q === 'why') return null; if (PQR.includes(q)) return tell(h[q], rows, 'gas', q, K.SHELF, ['mass', 'litmus', 'shake', ...K.WAYS].map(check => ({ check })), (g, w) => jarOf(g, w.check));
        if (q === 'molar') return first(rows, PQR.map(gas => ({ gas, check: 'mass' }))); const u = q.slice(3), ways = wayTo(h[u]); return first(rows, [{ gas: u, check: ways.includes(a[q]) ? a[q] : ways[0] }]);
      },
      slips(h, rows, o) {
        const m = o.molar / 240, lighter = PQR.map(u => last(rows, { gas: u, check: 'mass' })).filter(v => Number.isFinite(v) && Math.abs(v - m) > 0.012);
        return [...lighter.map(v => ['molar', v * 240, 'slip.lighter', 0.6]), ['molar', m * 24, 'slip.litre', 0.3], ['molar', m * K.MOLE, 'slip.hundredth', 200], ['molar', (m - 0.121) * 240, 'slip.air', 0.6]];
      }
    },
    dry: {
      kind: 'dry', right: 2, cfg: 1, need: 7, know: [], fields: [['mix', K.SHELVES], ['dryer', ['none', 'acid', ...ABC]], ['check', K.DRY]],
      make: rnd => under('ABC', shuffle(rnd, LUMPS)),
      bench: (h, w) => ({ kind: 'dry', mix: w.mix, dryer: ABC.includes(w.dryer) ? h[w.dryer] : w.dryer, check: w.check }),
      ask: h => [...ABC.map(u => [u, LUMPS, h[u]]), ['alkali', K.SHELVES, 'ammonium'], ['bleach', K.SHELVES, 'manganese'], ['acid', ['stuck', 'dried', 'sour'], 'stuck']], own: () => ({}),
      proof(q, h, rows) {
        if (ABC.includes(q)) return tell(h[q], rows, 'dryer', q, LUMPS, TRIALS, (dryer, w) => ({ kind: 'dry', dryer, ...w }));
        const sure = { alkali: ['ammonium', 'blue'], bleach: ['manganese', 'white'] }[q]; if (sure) return good(rows, { mix: sure[0], check: 'litmus' }).some(r => r.read === sure[1]) ? null : { k: 'help.test', mix: sure[0], dryer: 'none', check: 'litmus' };
        return first(rows, [{ mix: 'ammonium', dryer: 'acid', check: 'litmus' }]);
      },
      slips: () => []
    },
    oxygen: {
      kind: 'oxygen', right: 1, cfg: 0, need: 7, graph: true, know: ['why'], fields: [['ml', K.ML], ['powder', K.POWDER], ['check', K.OXYGEN]],
      make: rnd => ({ c: between(rnd, 0.3, 0.8, 0.02) }),
      bench: (h, w) => ({ kind: 'oxygen', c: h.c, ml: w.ml, powder: w.powder, check: w.check }),
      ask: h => [['per', 'mL', K.each(h.c), 1, 0.25], ['conc', 'mol/L', h.c, 2, 0.021], ['more', ['alike', 'twice', 'half'], 'alike'], ['lost', ['none', 'part', 'all'], 'none'], ['first', ['air', 'steam', 'pure'], 'air'], ['why', ['hardly', 'light', 'heavy'], 'hardly']],
      own: (h, rows, a = {}) => ({ per: slope(rows), conc: [slope(rows) / 12, Number(a.per) / 12] }),   // the second one follows from the student's own first answer
      proof(q, h, rows) {
        const v = (ml, powder, check = 'volume') => ({ ml, powder, check }), some = (list, w) => (list.some(x => has(rows, x)) ? null : { k: 'help.test', ...w });
        if (q === 'why') return null; if (q === 'per' || q === 'conc') { const done = K.ML.filter(ml => has(rows, { ml, check: 'volume' })); return done.length > 1 ? null : { k: 'help.test', ...v([20, 10].find(ml => !done.includes(ml)), 0.5) }; }
        if (q === 'more') { const ml = K.ML.slice().sort((a, b) => good(rows, { ml: b, check: 'volume' }).length - good(rows, { ml: a, check: 'volume' }).length)[0]; return K.ML.some(ml => K.POWDER.every(p => has(rows, v(ml, p)))) ? null : first(rows, K.POWDER.map(p => v(ml, p))); }
        return q === 'lost' ? some([{ check: 'left' }], v(10, 0.5, 'left')) : some([{ check: 'early' }], v(10, 0.5, 'early')) || some([{ check: 'late' }], v(10, 0.5, 'late'));
      },
      slips(h, rows, o) {
        const c = o.conc[0], whole = rows.filter(r => r.w.check === 'volume' && Number.isFinite(r.read)).map(r => ['per', r.read, 'slip.whole', 0.5]);
        return [['per', 1 / o.per, 'slip.upside', 0.03], ...whole, ['conc', c / 2, 'slip.two', 0.01], ['conc', c / 4, 'slip.half', 0.01], ['conc', c / 1000, 'slip.kilo', 0.0001], ['conc', o.per, 'slip.volume', 0.2]];
      }
    }
  };

  // A reading that was taken again replaces the older one
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), kept = rows => rows.filter((r, i) => !rows.slice(i + 1).some(x => same(x.w, r.w)));
  const run = (id, h, w) => Object.assign(PRACTICALS[id].bench(h, w), { n: 1 });   // the bench once it has run
  function row(id, h, w, read) { const b = run(id, h, w), truth = K.reading(b); return { w: Object.assign({}, w), read, truth, ok: K.near(K.inst(b), read, truth) }; }

  /* exam: { id, h, rows, answers }. Returns one mark for each question: { id, num, unit, digits, truth, got, right, proved, help, know, own }.
     own: the number is wrong, but it follows from what the student wrote down: 'notes' from the readings, 'first' from another answer.
     When every reading was near enough to be accepted, a number that follows from them is right. */
  function mark(exam) {
    const { id, h, answers } = exam, rows = kept(exam.rows), p = PRACTICALS[id], own = p.own(h, rows, answers);
    return p.ask(h).map(([q, a, truth, x, tol]) => {
      const num = typeof a === 'string', got = answers[q], help = p.proof(q, h, rows, answers), from = [].concat(num ? own[q] : []), follows = v => near(Number(got), v, tol / 2);
      const right = num ? near(Number(got), truth, tol) || (!help && rows.every(r => r.ok) && follows(from[0])) : (x || [truth]).includes(got);
      return { id: q, num, unit: num ? a : '', digits: num ? x : 0, truth: !num && right ? got : truth, got, right, proved: !help, help, know: p.know.includes(q), own: num && !right && (follows(from[0]) ? 'notes' : from.some(follows) && 'first') };
    });
  }
  const grade = (exam, marks) => (!marks.every(m => m.right) ? 'not' : !marks.every(m => m.proved) ? 'some' : kept(exam.rows).every(r => r.ok) ? 'all' : 'notes');
  // Why a choice was wrong
  const REASON = {
    jar: { P: 'slip.gas', Q: 'slip.gas', R: 'slip.gas', wayP: 'slip.way', wayQ: 'slip.way', wayR: 'slip.way', why: 'slip.dissolves' },
    dry: { A: 'slip.tube', B: 'slip.tube', C: 'slip.tube', alkali: 'slip.alkali', bleach: 'slip.bleach', acid: 'slip.stuck' }, oxygen: { more: 'slip.more', lost: 'slip.lost', first: 'slip.first', why: 'slip.hardly' }
  };
  // How a number is worked out, when no known mistake explains the wrong one
  const HOW = { jar: { molar: 'slip.molar' }, oxygen: { per: 'slip.per', conc: 'slip.conc' } };
  // Mistakes behind a wrong answer. Each is told once.
  function slips(exam) {
    const { id, h, answers } = exam, rows = kept(exam.rows), p = PRACTICALS[id], out = new Set(), named = new Set();
    const marks = mark(exam), wrong = q => marks.some(m => m.id === q && !m.right && !m.own);
    const off = ([q, v]) => Math.abs(Number(answers[q]) - v);   // two mistakes can give numbers that lie close together: the nearest one is told
    p.slips(h, rows, p.own(h, rows, answers)).filter(s => wrong(s[0]) && near(off(s), 0, s[3])).sort((a, b) => off(a) - off(b)).forEach(([q, , k]) => { if (!named.has(q)) { out.add(k); named.add(q); } });
    marks.forEach(m => { if (!m.right && !m.num) out.add(REASON[id][m.id]); if (!m.right && m.num && !m.own && !named.has(m.id)) out.add(HOW[id][m.id]); });
    return [...out];
  }

  const api = { PRACTICALS, LUMPS, wayTo, points, slope, run, row, same, kept, last, mark, grade, slips };
  root.GasesPracticals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
