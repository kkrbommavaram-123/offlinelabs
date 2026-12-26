/* The six practicals: what is hidden, what a student can write down, and the marking.
   No page code and no text: messages are returned as keys of strings.json.
   A row of the notebook is { w, say, ok, truth }: w names what was done, say is the key of what the student saw.
   When the student reads an instrument, say is "num", v is the reading, unit its unit and truth the right value.
   An answer counts as proved only when the right notes leave no other answer. */
(function (root) {
  const K = root.SynthesisKernel || require('./kernel.js');
  const pick = (rnd, list) => list[Math.floor(rnd() * list.length)], some = (rnd, from, to, step) => Math.round((from + Math.floor(rnd() * (Math.round((to - from) / step) + 1)) * step) * 100) / 100;
  const texts = list => list.map(String), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const ALCOHOLS = ['P', 'Q'], KETONES = ['R', 'S'], LIQUIDS = [...ALCOHOLS, ...KETONES], MADE = ['XY', 'X', 'Y'], YES = ['yes', 'no'], POWDERS = ['A', 'B'];
  const behind = (h, u) => (ALCOHOLS.includes(u) ? (u === h.alcohol ? 'propan2' : 'propan1') : u === h.ketone ? 'pentan2' : 'pentan3');   // what a bottle holds
  const parts = (h, made) => ({ ald: made === 'Y' ? 'benzal' : h.X, ket: made === 'X' ? 'propanone' : h.Y });   // XY: both unknowns;  X: with propanone;  Y: with benzaldehyde
  /* right: the right prediction.  cfg: the right choice in the set-up.  need: rows before the end can be reached.
     fields(h, w): what can be chosen, which may hang on what is chosen already.
     ask(h): the questions at the end, as [id, list of answers, right answer]. Without a list the student types a number: the third entry is the
     right value, the fourth how far off it may be. */
  const PRACTICALS = {
    dba: {
      right: 1, cfg: 2, need: 5, says: ['oil', 'crystals', 'sticky'], make: rnd => ({ m: some(rnd, 1, 2, 0.1), y: some(rnd, 60, 85, 1) }),
      fields: (h, w) => [['step', ['mix', 'melt', 'weigh']], ...(w.step === 'melt' ? [['sample', ['crude', 'pure']]] : w.step === 'weigh' ? [] : [['ratio', K.RATIOS]])],
      bench: (h, w) => ({ kind: 'dba', m: h.m, y: h.y, step: w.step, ratio: w.ratio || 'two', sample: w.sample || 'pure' }),
      ask: h => [['ratio', K.RATIOS, 'two'], ['need', null, K.needBenzal(h.m), 0.03 * K.needBenzal(h.m)], ['mp', null, 111, 2.05], ['yield', null, h.y, 2]]
    },
    pair: {
      right: 0, cfg: 1, need: 5, says: ['solid.yellow', 'no.solid'], make: rnd => ({ X: pick(rnd, K.ALDS), Y: pick(rnd, K.KETS) }),
      fields: (h, w) => [['step', ['test', 'melt']], w.step === 'melt' ? ['made', MADE] : ['sub', K.TESTS]],
      bench: (h, w) => Object.assign({ kind: 'pair', step: w.step, sub: w.sub || 'propanone' }, parts(h, w.made || 'XY')),
      ask: h => [...K.TESTS.map(s => [s, YES, K.SUBS[s] ? 'yes' : 'no']), ['X', K.ALDS, h.X], ['Y', K.KETS, h.Y]]
    },
    amide: {
      right: 2, cfg: 0, need: 6, says: ['solid.white', 'little.solid', 'white.crystals', 'brown.crystals'], make: rnd => ({ size: Math.floor(rnd() * 4), y: some(rnd, 55, 80, 1) }),
      fields: (h, w) => [['step', ['pour', 'colour', 'weigh']], w.step === 'colour' ? ['zinc', ['with', 'without']] : w.step === 'weigh' ? ['second', K.SECONDS] : ['agent', ['anhydride', 'acid']]],
      bench: (h, w) => ({ kind: 'amide', size: h.size, y: h.y, step: w.step, agent: w.agent || 'anhydride', zinc: w.zinc || 'with', second: w.second || K.fits(h) }),
      ask: h => [['agent', ['anhydride', 'acid'], 'anhydride'], ['zinc', ['with', 'without'], 'with'], ['second', texts(K.SECONDS), String(K.fits(h))], ['yield', null, h.y, 1.5]]   // 1.5: with 7 g of aniline, working with the substance left over is only 2.3 points off
    },
    iodoform: {
      right: 0, cfg: 1, need: 5, says: ['solid.pale', 'fades', 'brown.stays'], make: rnd => ({ alcohol: pick(rnd, ALCOHOLS), ketone: pick(rnd, KETONES), m: some(rnd, 7, 10, 0.1), y: some(rnd, 50, 80, 1) }),
      fields: (h, w) => [['step', ['test', 'alkali', 'weigh']], ...(w.step === 'alkali' ? [['amount', ['few', 'enough']]] : w.step === 'weigh' ? [] : [['liquid', LIQUIDS]])],
      bench: (h, w) => ({ kind: 'iodoform', m: h.m, y: h.y, step: w.step, sub: w.step === 'test' ? behind(h, w.liquid) : 'propanone', amount: w.amount || 'enough', tag: w.liquid }),
      ask: h => [['alcohol', ALCOHOLS, h.alcohol], ['ketone', KETONES, h.ketone], ['amount', ['few', 'enough'], 'enough'], ['yield', null, h.y, 2]]
    },
    // para: the powder that came out of the cold ethanol. In Explore Mode the powders have names instead of letters
    nitro: {
      right: 1, cfg: 2, need: 4, says: ['solid.nitro', 'tar'], make: rnd => ({ para: pick(rnd, POWDERS), m: some(rnd, 3, 5, 0.1), y: some(rnd, 50, 75, 1) }),
      fields: (h, w) => [['step', ['nitrate', 'melt', 'weigh']], ...(w.step === 'melt' ? [['powder', POWDERS]] : w.step === 'weigh' ? [] : [['start', K.STARTS]])],
      bench: (h, w) => ({ kind: 'nitro', m: h.m, y: h.y, step: w.step, start: w.start || 'anilide', powder: w.powder === h.para || w.powder === 'crystals' ? 'para' : 'ortho' }),
      ask: h => [['start', K.STARTS, 'anilide'], ['para', POWDERS, h.para], ['yield', null, h.y, 2]]
    },
    yellow: {
      right: 2, cfg: 1, need: 4, says: ['solid.first', 'clear'], make: rnd => ({ m: some(rnd, 2, 4, 0.1), y: some(rnd, 40, 65, 1) }),
      fields: (h, w) => [['step', ['couple', 'melt', 'weigh']], ...(w.step === 'melt' ? [['stage', Object.keys(K.STAGES)]] : w.step === 'weigh' ? [] : [['medium', K.MEDIA]])],
      bench: (h, w) => ({ kind: 'yellow', m: h.m, y: h.y, step: w.step, medium: w.medium || 'ethanoate', stage: w.stage || 'warmed' }),
      ask: h => [['medium', K.MEDIA, 'ethanoate'], ['stage', Object.keys(K.STAGES), 'warmed'], ['yield', null, h.y, 2]]
    }
  };
  for (const id in PRACTICALS) PRACTICALS[id].kind = id;

  const truthOf = b => (K.unit(b) ? K.value(b) : [...K.truths(b)][0]);
  function row(id, h, w, say) {   // say: a key, or the number that was read
    const p = PRACTICALS[id], b = p.bench(h, w), own = Object.fromEntries(p.fields(h, w).map(([f]) => [f, w[f]])), unit = K.unit(b), truth = truthOf(b);
    return unit ? { w: own, say: 'num', v: say, unit, ok: Math.abs(say - truth) <= K.near(b), truth } : { w: own, say, ok: K.truths(b).has(say), truth };
  }

  // ---------- what the notes prove ----------
  // The pairs [aldehyde, ketone] that fit every right melting point in the notes
  const suspects = good => K.ALDS.flatMap(X => K.KETS.map(Y => [X, Y])).filter(([X, Y]) => good.every(r => { if (r.w.step !== 'melt') return true; const q = parts({ X, Y }, r.w.made); return Math.abs(K.product(q.ald, q.ket) - r.v) <= 1.51; }));
  /* exam: { id, h, rows, answers }. Returns one mark for each question: { id, truth, got, right, proved, help }.
     help names a test that would have settled it: { k, ... } with what the sentence needs. */
  function mark(exam) {
    const { id, h, rows, answers } = exam, p = PRACTICALS[id], good = rows.filter(r => r.ok), saw = w => good.some(r => Object.keys(w).every(k => r.w[k] === w[k]));
    return p.ask(h).map(([q, list, truth, far]) => {
      let proved = false, help = { k: 'help.' + id + '.' + q };
      if (id === 'dba') {
        if (q === 'ratio' || q === 'need') { proved = K.RATIOS.every(ratio => saw({ step: 'mix', ratio })); help.k = 'help.dba.ratio'; }
        if (q === 'mp') proved = saw({ step: 'melt', sample: 'pure' }); if (q === 'yield') proved = saw({ step: 'weigh' });
      }
      if (id === 'pair') {
        if (q in K.SUBS) { proved = saw({ step: 'test', sub: q }); help = { k: 'help.pair.sub', s: q }; }
        else { const left = new Set(suspects(good).map(x => x[q === 'X' ? 0 : 1])); proved = left.size === 1; help = { k: 'help.pair.melt' }; }
      }
      if (id === 'amide') {
        const b = K.fits(h), a = K.SECONDS[K.SECONDS.indexOf(b) - 1];
        if (q === 'agent') proved = saw({ agent: 'anhydride' }) && saw({ agent: 'acid' }); if (q === 'zinc') proved = saw({ zinc: 'with' }) && saw({ zinc: 'without' });
        if (q === 'second') { proved = saw({ step: 'weigh', second: a }) && saw({ step: 'weigh', second: b }); Object.assign(help, { a, b }); } if (q === 'yield') { proved = good.some(r => r.w.step === 'weigh' && r.w.second >= b); help.b = b; }
      }
      if (id === 'iodoform') {   // each pair of bottles holds the same two compounds, so one test is enough
        if (q === 'alcohol') proved = ALCOHOLS.some(liquid => saw({ step: 'test', liquid })); if (q === 'ketone') proved = KETONES.some(liquid => saw({ step: 'test', liquid }));
        if (q === 'amount') proved = saw({ amount: 'few' }) && saw({ amount: 'enough' }); if (q === 'yield') proved = saw({ step: 'weigh' });
      }
      if (id === 'nitro') {   // the list gives both melting points, so one powder settles the other
        if (q === 'start') proved = K.STARTS.every(start => saw({ step: 'nitrate', start })); if (q === 'para') proved = saw({ step: 'melt' }); if (q === 'yield') proved = saw({ step: 'weigh' });
      }
      if (id === 'yellow') {
        if (q === 'medium') proved = K.MEDIA.every(medium => saw({ step: 'couple', medium })); if (q === 'stage') proved = saw({ step: 'melt', stage: 'warmed' }); if (q === 'yield') proved = saw({ step: 'weigh' });
      }
      const got = answers[q], right = list ? got === truth : Math.abs(number(got) - truth) <= far + 1e-9;
      return { id: q, truth, got, right, proved, help: proved ? null : help };
    });
  }
  const number = s => { const t = String(s == null ? '' : s).trim().replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[,٫]/, '.').replace(/\s*(?:g|°C|%|٪)$/i, ''); return /^\d*\.?\d+$|^\d+\.$/.test(t) ? Number(t) : NaN; };
  /* all: every answer is right and proved, and every note is right;  notes: so are the answers, but a note is wrong;
     some: right, but not all proved;  not: an answer is wrong */
  function grade(exam, marks) { return !marks.every(m => m.right) ? 'not' : !marks.every(m => m.proved) ? 'some' : exam.rows.every(r => r.ok) ? 'all' : 'notes'; }

  // The largest mass that can form, and what the balance shows when enough of everything else was used; NaN for a practical in which nothing is weighed
  const full = (id, h) => (id in K.FULL ? K.FULL[id](h) : NaN), weighed = (id, h) => K.value(PRACTICALS[id].bench(h, { step: 'weigh' }));
  // Slips that lead to a wrong answer, found in the answers. Each is told once.
  function slips(exam) {
    const { id, h, rows } = exam, out = new Set(), wrong = mark(exam).filter(m => m.got && !m.right), less = m => Number(m.got) < Number(m.truth);
    const nearest = (v, list) => { const off = ([, a]) => Math.abs(v - a), x = list.filter(x => off(x) <= (x[2] || 0.02 * x[1])).sort((a, b) => off(a) - off(b))[0]; if (x) out.add(x[0]); return !!x; };
    for (const m of wrong) {
      const v = number(m.got);
      if (m.id === 'yield') {
        const g = weighed(id, h), F = full(id, h), list = [['slip.upside', F / g * 100], ['slip.grams', g, Math.max(0.051, 0.02 * g)], ['slip.grams', F, Math.max(0.051, 0.02 * F)], ['slip.fraction', m.truth / 100, 0.02], ['slip.moles', g / (id === 'amide' ? K.firstOf(h) : h.m) * 100]];
        if (id === 'dba') list.push(['slip.half', m.truth / 2], ['slip.moles', g / K.needBenzal(h.m) * 100], ['slip.moles', g / (h.m + K.needBenzal(h.m)) * 100]); if (id === 'iodoform') list.push(['slip.three', m.truth / 3], ['slip.atoms', m.truth / 2]); if (id === 'yellow') list.push(['slip.twice', 2 * m.truth]);
        if (id === 'nitro' || id === 'yellow') { const [from, to] = id === 'nitro' ? [K.M.amide, K.M.nitro] : [K.M.aniline, K.M.dye]; list.push(['slip.swapped', m.truth * to / from * to / from]); if (id === 'nitro') list.push(['slip.aniline', m.truth * K.M.aniline / K.M.amide]); }
        if (id === 'amide') {   // only masses that the student weighed; the substance left over is the likelier slip when two lie close together
          const used = [...new Set((rows || []).filter(r => r.ok && r.w.step === 'weigh').map(r => r.w.second))], over = used.filter(x => x >= K.fits(h)); if (!over.length) over.push(K.fits(h));
          if (nearest(v, over.map(x => ['slip.limit', g / (x / K.M.anhydride * K.M.amide) * 100]))) continue;
          over.forEach(x => list.push(['slip.moles', g / x * 100])); used.filter(x => x < K.fits(h)).forEach(x => list.push(['slip.short', K.value(PRACTICALS.amide.bench(h, { step: 'weigh', second: x })) / F * 100]));
        }
        nearest(v, list);
      } else if (id === 'dba') {
        if (m.id === 'ratio') out.add(m.got === 'ketone' ? 'slip.oil' : 'slip.sticky'); if (m.id === 'mp') nearest(v, [['slip.crude', 106, 2.9]]);
        if (m.id === 'need') nearest(v, [['slip.one', m.truth / 2], ['slip.equal', h.m, 0.005], ['slip.equal', 2 * h.m, 0.005], ['slip.turned', h.m / K.M.benzal * K.M.acetone], ['slip.turned', 2 * h.m / K.M.benzal * K.M.acetone]]);
      } else if (id === 'pair') out.add(m.id === 'X' || m.id === 'Y' ? 'slip.table' : m.got === 'yes' ? 'slip.none' : 'slip.has');
      else if (id === 'amide') out.add(m.id === 'agent' ? 'slip.slow' : m.id === 'zinc' ? 'slip.zinc' : Number(m.got) === K.firstOf(h) ? 'slip.equal' : less(m) ? 'slip.short' : 'slip.over');
      else if (id === 'nitro') out.add(m.id === 'start' ? 'slip.tar' : 'slip.ortho'); else if (id === 'yellow') out.add(m.id === 'medium' ? 'slip.salt' : 'slip.first');
      else out.add({ alcohol: 'slip.alcohol', ketone: 'slip.ketone', amount: 'slip.few' }[m.id]);
    }
    return [...out];
  }

  const api = { PRACTICALS, LIQUIDS, POWDERS, MADE, same, behind, parts, full, weighed, truthOf, row, suspects, mark, grade, slips, number };
  root.SynthesisPracticals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
