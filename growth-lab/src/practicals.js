/* The seven practicals: what is hidden, what has to be written down, and the marking.
   No page code and no text: messages are returned as keys of strings.json.
   A row of the notebook is { w, n, read, truth, ok }: w the choices, n 1 because the waiting is over, read a number or the key of what was seen.
   An answer counts as proved only when the notes hold the right readings that it needs. */
(function (root) {
  const K = root.GrowthKernel || require('./kernel.js');
  const pick = (rnd, list) => list[Math.floor(rnd() * list.length)], between = (rnd, a, b, step) => Number((a + step * Math.floor(rnd() * ((b - a) / step + 1 + 1e-9))).toFixed(4));
  function shuffle(rnd, list) { const l = list.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; }
  const under = (letters, list) => Object.fromEntries([...letters].map((u, i) => [u, list[i]]));
  const abs = tol => () => tol, near = (a, b, tol) => Math.abs(a - b) <= tol + 1e-9, sum = l => l.reduce((a, b) => a + b, 0);
  const PQR = ['P', 'Q', 'R'], GAPS = [1, 2, 3, 4, 5, 6, 7, 8], RUNS = [1, 2, 3, 4], AT = [10, 20, 30, 40, 50], DAYS = [0, 3, 6, 9, 12], WARM = [10, 15, 20, 25, 30, 35];
  const fits = (r, w) => Object.keys(w).every(k => r.w[k] === w[k]), good = (rows, w) => rows.filter(r => r.ok && fits(r, w));
  const last = (rows, w) => { const l = rows.filter(r => fits(r, w)); return l.length ? l[l.length - 1].read : NaN; };
  // The first test in this list that is not in the notes yet
  const lacks = (rows, list) => list.find(w => !good(rows, w).length);

  /* kind: the bench.  fields: what the student chooses.  bench(h, w, n): what then stands on it.  right, cfg: the right prediction and the right choice in the set-up.
     need: rows before the end can be reached.  ask(h): [id, unit, right number, digits, tolerance, farther] or [id, list, right answer].  know: questions that no reading can answer.
     farther: a sum of many readings may be this far off, if it follows from the notes and every reading in them is right.
     own(h, rows): the numbers that follow from what the student wrote down.  proof(q, h, rows): null when the notes prove the answer, otherwise what to do: { k, ...words }.
     slips(h, rows, own): numbers that a common mistake gives: [id, value, key, how near]. */
  const PRACTICALS = {
    tip: {
      kind: 'bend', right: 2, cfg: 0, need: 5, know: ['shady'], fields: [['seed', K.PLANTS], ['light', ['side', 'turn']]], make: rnd => ({ a: between(rnd, 30, 54, 1) }),
      bench: (h, w, n) => ({ kind: 'bend', seed: w.seed, light: w.light, a: h.a, n }),
      ask: h => [['rate', '°/h', h.a / K.HOURS, 1, abs(0.5)], ['sense', ['tip', 'lower', 'every'], 'tip'], ['turn', ['allround', 'nolight', 'tired'], 'allround'], ['shady', ['shaded', 'lit', 'both'], 'shaded']],
      own: (h, rows) => ({ rate: last(rows, { seed: 'whole', light: 'side' }) / K.HOURS }),
      proof(q, h, rows) {
        if (q === 'shady') return null; const w = lacks(rows, { rate: [['whole', 'side']], sense: [['whole', 'side'], ['cap', 'side'], ['collar', 'side']], turn: [['whole', 'side'], ['whole', 'turn']] }[q].map(([seed, light]) => ({ seed, light })));
        return w ? { k: 'help.' + (w.light === 'turn' ? 'turn' : w.seed) } : null;
      },
      slips: () => []
    },
    down: {
      kind: 'dish', right: 0, cfg: 1, need: 6, know: ['dark'], fields: [['dish', PQR], ['part', ['root', 'shoot']]], make: rnd => under('PQR', shuffle(rnd, K.TYPES)),
      bench: (h, w, n) => ({ kind: 'dish', type: h[w.dish], part: w.part, n }),
      ask: h => [...PQR.map(u => [u, K.TYPES, h[u]]), ['feel', ['tip', 'middle', 'seed'], 'tip'], ['dark', ['nobend', 'sleep', 'cool'], 'nobend']], own: () => ({}),
      // A root that bends tells the still dish, a shoot that does not bend tells the turning one. The dish without the root tip needs both.
      proof(q, h, rows) {
        if (q === 'dark') return null; const has = (u, part) => good(rows, { dish: u, part }).length > 0, of = t => PQR.find(u => h[u] === t);
        const open = (q === 'feel' ? [[of('still'), 'root'], [of('cut'), 'root'], [of('cut'), 'shoot']] : h[q] === 'still' ? [[q, 'root']] : h[q] === 'turn' ? [[q, 'shoot']] : [[q, 'root'], [q, 'shoot']]).find(([u, part]) => !has(u, part));
        return open ? { k: 'help.dish', u: open[0], w: open[1] } : null;
      },
      slips: () => []
    },
    zones: {
      kind: 'root', right: 1, cfg: 2, need: 8, know: ['cells'], fields: [['gap', GAPS]], make: rnd => ({ peak: pick(rnd, [3, 4, 5]), total: between(rnd, 12, 22, 1) }),
      bench: (h, w, n) => ({ kind: 'root', gap: w.gap, peak: h.peak, total: h.total, n }),
      ask: h => [['peak', '', h.peak, 0, abs(0)], ['total', 'mm', h.total, 1, abs(0.9), K.GAPS * K.NEAR.gap], ['old', ['stays', 'grows', 'shrinks'], 'stays'], ['cells', ['stretch', 'wide', 'die'], 'stretch']],
      own(h, rows) { const g = GAPS.map(gap => last(rows, { gap })), top = g.reduce((a, x, i) => (x > g[a] || !Number.isFinite(g[a]) ? i : a), 0); return { peak: Number.isFinite(g[top]) ? top + 1 : NaN, total: sum(g) - K.GAPS }; },
      proof(q, h, rows) { if (q === 'cells') return null; const w = lacks(rows, (q === 'old' ? [8] : GAPS).map(gap => ({ gap }))); return w ? { k: 'help.gap', n: w.gap } : null; },
      slips: h => [['peak', K.GAPS + 1 - h.peak, 'slip.count', 0]]
    },
    crawl: {
      kind: 'chamber', right: 0, cfg: 2, need: 8, know: ['name', 'slow'], fields: [['who', ['lice', 'maggot', 'same']], ['run', RUNS]],
      make: rnd => ({ counts: { lice: RUNS.map(() => between(rnd, 7, 10, 1)), maggot: RUNS.map(() => between(rnd, 8, 10, 1)), same: RUNS.map(() => between(rnd, 3, 7, 1)) } }),
      bench: (h, w, n) => ({ kind: 'chamber', who: w.who, run: w.run, counts: h.counts, n }),
      ask: h => [['mean', '', sum(h.counts.lice) / 4, 2, abs(0.15)], ['alike', ['chance', 'oneside', 'nomove'], 'chance'], ['maggot', ['away', 'towards', 'noway'], 'away'], ['name', ['taxis', 'tropism', 'nastic'], 'taxis'], ['slow', ['slowly', 'see', 'blown'], 'slowly']],
      own: (h, rows) => ({ mean: sum(RUNS.map(run => last(rows, { who: 'lice', run }))) / 4 }),
      proof(q, h, rows) {
        if (q === 'name' || q === 'slow') return null; const who = { mean: 'lice', alike: 'same', maggot: 'maggot' }[q], w = lacks(rows, (q === 'mean' ? RUNS : [1, 2]).map(run => ({ who, run })));
        return !w || (q !== 'mean' && good(rows, { who }).length > 1) ? null : { k: 'help.' + who };
      },
      slips: (h, rows, o) => [['mean', K.ANIMALS - o.mean, 'slip.other', 0.15]]
    },
    touch: {
      kind: 'mimosa', right: 0, cfg: 1, need: 5, know: ['work', 'kind'], fields: [['from', ['above', 'below']], ['mm', AT]], make: rnd => ({ v: between(rnd, 20, 30, 1) }),
      bench: (h, w, n) => ({ kind: 'mimosa', from: w.from, mm: w.mm, v: h.v, n }),
      ask: h => [['speed', 'mm/s', h.v, 1, abs(1.2)], ['fold', ['upwards', 'fromfinger', 'tofinger'], 'upwards'], ['work', ['water', 'cellgrow', 'muscle'], 'water'], ['kind', ['nastic', 'tropism', 'taxis'], 'nastic']],
      own(h, rows) { const far = rows.reduce((a, r) => (a && a.w.mm >= r.w.mm ? a : r), null); return { speed: far && far.read > 0 ? far.w.mm / far.read : NaN }; },
      proof(q, h, rows) {
        if (q === 'work' || q === 'kind') return null; if (q === 'speed') return good(rows, {}).some(r => r.w.mm >= 30) ? null : { k: 'help.far' };
        const w = lacks(rows, [{ from: 'above' }, { from: 'below' }]); return w ? { k: 'help.' + w.from } : null;
      },
      slips: () => []
    },
    side: {
      kind: 'pea', right: 1, cfg: 1, need: 6, know: ['hedge'], graph: { wide: 12, step: 3, tick: 20 }, fields: [['plant', ['whole', 'cut', 'paste']], ['day', DAYS]], make: rnd => ({ start: between(rnd, 8, 14, 1), r: between(rnd, 3.5, 5.5, 0.5) }),
      bench: (h, w, n) => ({ kind: 'pea', plant: w.plant, day: w.day, start: h.start, r: h.r, n }),
      ask: h => [['rate', 'mm/d', h.r, 1, abs(0.25)], ['paste', ['holds', 'pushes', 'nothing'], 'holds'], ['before', ['auxin', 'shade', 'thirst'], 'auxin'], ['hedge', ['bushy', 'high', 'bare'], 'bushy']],
      own(h, rows) { const day = Math.max(0, ...rows.filter(r => r.w.plant === 'cut').map(r => r.w.day)); return { rate: (last(rows, { plant: 'cut', day }) - last(rows, { plant: 'cut', day: 0 })) / day }; },
      proof(q, h, rows) {
        if (q === 'hedge') return null; const late = plant => good(rows, { plant }).some(r => r.w.day >= 6);
        if (q === 'rate' && !good(rows, { plant: 'cut', day: 0 }).length) return { k: 'help.day0' }; if (!late('cut')) return { k: 'help.cut' };
        return q === 'paste' && !late('paste') ? { k: 'help.paste' } : q === 'before' && !late('whole') ? { k: 'help.tipped' } : null;
      },
      slips: () => []
    },
    warm: {
      kind: 'shoot', right: 1, cfg: 0, need: 5, know: ['why', 'means'], graph: { wide: 40, step: 5, tick: 10 }, fields: [['t', WARM]], make: rnd => ({ d: between(rnd, 16, 26, 1), f: between(rnd, 1.6, 2.4, 0.1) }),
      bench: (h, w, n) => ({ kind: 'shoot', t: w.t, d: h.d, f: h.f, n }),
      ask: h => [['times', '', h.f, 1, abs(0.15)], ['rate', 'mm/min', h.d * h.f / K.MINUTES, 1, abs(0.3)], ['why', ['evaporates', 'pump', 'grow'], 'evaporates'], ['means', ['uptake', 'sugar', 'length'], 'uptake']],
      own: (h, rows) => ({ times: last(rows, { t: 30 }) / last(rows, { t: 20 }), rate: last(rows, { t: 30 }) / K.MINUTES }),
      proof(q, h, rows) { if (q === 'why' || q === 'means') return null; const w = lacks(rows, (q === 'times' ? [20, 30] : [30]).map(t => ({ t }))); return w ? { k: 'help.warm', t: w.t } : null; },
      slips: () => []
    }
  };
  // The points of the graph, from left to right
  function points(id, rows) { const [f, list, w] = { side: ['day', DAYS, { plant: 'cut' }], warm: ['t', WARM, {}] }[id]; return list.map(v => [v, last(rows, { ...w, [f]: v })]).filter(p => Number.isFinite(p[1])); }

  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  // A reading that is taken again replaces the older one
  const kept = rows => rows.filter((r, i) => !rows.slice(i + 1).some(x => same([x.w, x.n], [r.w, r.n])));
  function row(id, h, w, n, read) { const b = PRACTICALS[id].bench(h, w, n), truth = K.reading(b); return { w: Object.assign({}, w), n, read, truth, ok: truth != null && K.near(K.INST[b.kind], read, truth) }; }

  /* exam: { id, h, rows, answers }. Returns one mark for each question: { id, num, unit, digits, truth, got, right, proved, help, know, own }.
     own: the number is wrong, but it follows from what the student wrote down, and a reading in the notes was wrong.  gap: it follows from right readings, but a test is missing.  close: every test is there and right, and the answer is only a little off. */
  function mark(exam) {
    const { id, h, answers } = exam, rows = kept(exam.rows), p = PRACTICALS[id], own = p.own(h, rows), clean = p.own(h, rows.filter(r => r.ok));
    return p.ask(h).map(([q, a, truth, digits, tol, farther]) => {
      const num = typeof a === 'string', got = answers[q], help = p.proof(q, h, rows), follows = num && near(Number(got), own[q], Math.min(tol(), 0.3)), right = num ? near(Number(got), truth, tol()) || (!!farther && !help && follows && near(own[q], truth, farther)) : got === truth, same = near(clean[q], own[q], 1e-6);
      return { id: q, num, unit: num ? a : '', digits: num ? digits : 0, truth, got, right, proved: !help, help, know: !!p.know && p.know.includes(q), own: follows && !right && !same, gap: follows && !right && same && !!help, close: follows && !right && same && !help };
    });
  }
  const grade = (exam, marks) => (!marks.every(m => m.right) ? 'not' : !marks.every(m => m.proved) ? 'some' : kept(exam.rows).every(r => r.ok) ? 'all' : 'notes');
  // Why a choice was wrong
  const REASON = {
    tip: { sense: 'slip.sense', turn: 'slip.turn', shady: 'slip.shady' }, down: { P: 'slip.dish', Q: 'slip.dish', R: 'slip.dish', feel: 'slip.feel', dark: 'slip.dark' }, zones: { old: 'slip.old', cells: 'slip.cells' },
    crawl: { alike: 'slip.alike', maggot: 'slip.maggot', name: 'slip.name', slow: 'slip.slow' }, touch: { fold: 'slip.fold', work: 'slip.work', kind: 'slip.kind' }, side: { paste: 'slip.paste', before: 'slip.before', hedge: 'slip.hedge' }, warm: { why: 'slip.why', means: 'slip.means' }
  };
  // Mistakes behind a wrong answer. Each is told once.
  function slips(exam) {
    const { id, h, answers } = exam, rows = kept(exam.rows), p = PRACTICALS[id], out = new Set(), named = new Set(), marks = mark(exam), open = q => marks.some(m => m.id === q && !m.right && !m.own && !m.gap);   // wrong, and the notes do not explain it
    p.slips(h, rows, p.own(h, rows)).forEach(([q, v, k, tol]) => { if (open(q) && !named.has(q) && near(Number(answers[q]), v, tol)) { out.add(k); named.add(q); } });
    marks.forEach(m => { if (!m.num && !m.right && REASON[id][m.id]) out.add(REASON[id][m.id]); });
    // Any other wrong number that does not follow from the notes: say how it is worked out
    marks.forEach(m => { if (m.num && !m.right && !m.own && !m.gap && !named.has(m.id)) out.add('how.' + id + '.' + m.id); });
    return [...out];
  }

  const api = { PRACTICALS, GAPS, RUNS, AT, DAYS, WARM, row, same, kept, points, mark, grade, slips };
  root.GrowthPracticals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
