/* The six practicals: what is hidden, what has to be written down, and the marking.
   No page code and no text: messages are returned as keys of strings.json.
   A row of the notebook is { w, n, read, truth, ok }: w the choices, n 1 because the waiting is over, read a number or the key of what was seen.
   An answer counts as proved only when the notes hold the right readings that it needs. */
(function (root) {
  const K = root.RespireKernel || require('./kernel.js');
  const pick = (rnd, list) => list[Math.floor(rnd() * list.length)], between = (rnd, a, b, step) => Number((a + step * Math.floor(rnd() * ((b - a) / step + 1 + 1e-9))).toFixed(4));
  function shuffle(rnd, list) { const l = list.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; }
  const under = (letters, list) => Object.fromEntries([...letters].map((u, i) => [u, list[i]]));
  const abs = tol => () => tol, near = (a, b, tol) => Math.abs(a - b) <= tol + 1e-9, half = v => Math.round(v * 2) / 2;
  const PQR = ['P', 'Q', 'R'], WARM = [10, 15, 20, 25, 30, 35, 40, 45], BATHS = [10, 20, 30, 40, 50, 60], FAR = [10, 20, 30, 40, 50, 60, 80, 0], DAYS = [0, 1, 2, 3];
  const fits = (r, w) => Object.keys(w).every(k => r.w[k] === w[k]), good = (rows, w) => rows.filter(r => r.ok && fits(r, w));
  const last = (rows, w) => { const l = rows.filter(r => fits(r, w)); return l.length ? l[l.length - 1].read : NaN; };
  const FULL = { light: 'on', air: 'air', part: 'green' }, LACK = { dark: { light: 'off' }, air: { air: 'none' }, white: { part: 'white' } };   // a leaf with everything, and what is missing in each question

  /* kind: the bench.  fields: what the student chooses.  bench(h, w, n): what then stands on it.  right, cfg: the right prediction and the right choice in the set-up.
     need: rows before the end can be reached.  ask(h): [id, unit, right number, digits, tolerance] or [id, list, right answer].  know: questions that no reading can answer.
     own(h, rows): the numbers that follow from what the student wrote down.  proof(q, h, rows): null when the notes prove the answer, otherwise what to do: { k, ...words }.
     slips(h, rows, own): numbers that a common mistake gives: [id, value, key, how near]. */
  const PRACTICALS = {
    starch: {
      kind: 'leaf', right: 2, cfg: 1, need: 4, know: ['store'], fields: [['light', ['on', 'off']], ['air', ['air', 'none']], ['part', ['green', 'white']]], make: () => ({}),
      bench: (h, w, n) => ({ kind: 'leaf', light: w.light, air: w.air, part: w.part, n }),
      ask: () => [...['dark', 'air', 'white'].map(q => [q, ['none', 'less', 'same'], 'none']), ['store', ['used', 'sleep', 'pale'], 'used']], own: () => ({}),
      proof: (q, h, rows) => (q === 'store' ? null : !good(rows, FULL).length ? { k: 'help.full' } : good(rows, { ...FULL, ...LACK[q] }).length ? null : { k: 'help.' + q }),
      slips: () => []
    },
    warm: {
      kind: 'warm', right: 1, cfg: 0, need: 6, graph: true, know: ['hot', 'gas'], fields: [['t', WARM]], make: rnd => ({ best: between(rnd, 24, 36, 1), top: between(rnd, 40, 64, 1) }),
      bench: (h, w, n) => ({ kind: 'warm', t: w.t, best: h.best, top: h.top, n }),
      ask(h) { const v = t => half(K.gas({ t, best: h.best, top: h.top, n: 1 })); return [['best', '°C', h.best, 0, abs(4)], ['times', '', v(20) / v(10), 1, abs(0.25)], ['hot', ['enzymes', 'dim', 'dry'], 'enzymes'], ['gas', ['oxygen', 'carbon', 'nitrogen'], 'oxygen']]; },
      own(h, rows) { const p = points('warm', rows), m = p.reduce((a, x) => (a && a[1] >= x[1] ? a : x), null); return { best: m ? m[0] : NaN, times: last(rows, { t: 20 }) / last(rows, { t: 10 }) }; },
      proof(q, h, rows) { if (q === 'hot' || q === 'gas') return null; const open = (q === 'times' ? [10, 20] : around(WARM, h.best)).find(t => !good(rows, { t }).length); return open == null ? null : { k: 'help.warm', t: open }; },
      slips: () => [['times', 0.5, 'slip.upside', 0.06], ['best', 45, 'slip.hottest', 0.5]]
    },
    shade: {
      kind: 'tube', right: 0, cfg: 2, need: 5, fields: [['d', FAR]], make: rnd => ({ same: pick(rnd, [30, 40, 50]) }),
      bench: (h, w, n) => ({ kind: 'tube', what: 'plant', d: w.d, same: h.same, n }),
      ask: h => [['still', 'cm', h.same, 0, abs(0.5)], ['purple', ['takes', 'gives', 'neither'], 'takes'], ['red', ['even', 'dead', 'paused'], 'even'], ['dark', ['respires', 'rests', 'feeds'], 'respires']],
      own(h, rows) { const r = rows.find(x => x.w.d && x.read === 'red'); return { still: r ? r.w.d : NaN }; },
      proof(q, h, rows) {
        if (q === 'still' || q === 'red') return good(rows, { d: h.same }).length ? null : { k: 'help.still' }; if (q === 'dark') return good(rows, { d: 0 }).length ? null : { k: 'help.foil' };
        return FAR.some(d => d && d < h.same && good(rows, { d }).length) ? null : { k: 'help.close' };
      },
      slips: () => []
    },
    seeds: {
      kind: 'flask', right: 0, cfg: 1, need: 6, know: ['why'], fields: [['flask', PQR], ['test', ['level', 'lime']]], make: rnd => under('PQR', shuffle(rnd, K.SEEDS)),
      bench: (h, w, n) => ({ kind: 'flask', type: h[w.flask], test: w.test, n }),
      ask: h => [...PQR.map(u => [u, K.SEEDS, h[u]]), ['gas', ['carbon', 'oxygen', 'nitrogen'], 'carbon'], ['why', ['uses', 'drink', 'cold'], 'uses']], own: () => ({}),
      // The rise tells the living seeds with potash, milky limewater those without it. The third flask needs both tests.
      proof(q, h, rows) {
        const has = (u, test) => good(rows, { flask: u, test }).length > 0, of = t => PQR.find(u => h[u] === t); if (q === 'why') return null; if (q === 'gas') return has(of('bare'), 'lime') ? null : { k: 'help.milky' };
        if ((h[q] === 'live' && has(q, 'level')) || (h[q] === 'bare' && has(q, 'lime'))) return null; const open = ['level', 'lime'].find(test => !has(q, test)); return open ? { k: 'help.test', u: q, w: open } : null;
      },
      slips: () => []
    },
    heat: {
      kind: 'thermos', right: 0, cfg: 2, need: 6, know: ['source'], fields: [['flask', PQR], ['day', DAYS]], make: rnd => Object.assign(under('PQR', shuffle(rnd, K.FLASKS)), { room: between(rnd, 18, 24, 0.5), rise: between(rnd, 6, 11, 0.5) }),
      bench: (h, w, n) => ({ kind: 'thermos', type: h[w.flask], day: w.day, room: h.room, rise: h.rise, n }),
      ask: h => [...PQR.map(u => [u, K.FLASKS, h[u]]), ['rise', '°C', h.rise, 1, abs(1.3)], ['source', ['mould', 'seeds', 'glass'], 'mould']],
      own(h, rows) { const u = PQR.find(x => h[x] === 'alive'); return { rise: last(rows, { flask: u, day: 3 }) - last(rows, { flask: u, day: 0 }) }; },
      // Day 1 shows the living seeds, day 3 tells the boiled seeds with mould from the clean ones
      proof(q, h, rows) {
        const has = (u, day) => good(rows, { flask: u, day }).length > 0, u = q === 'rise' ? PQR.find(x => h[x] === 'alive') : q; if (q === 'source') return null;
        const open = (q === 'rise' ? [0, 3] : h[q] === 'alive' ? [0, 1] : h[q] === 'boiled' ? [0, 3] : [0, 1, 3]).find(d => !has(u, d) && !(d === 0 && q !== 'rise' && PQR.some(x => has(x, 0)))); return open == null ? null : { k: 'help.day', u, d: open };
      },
      slips(h, rows) { const u = PQR.find(x => h[x] === 'alive'); return [['rise', last(rows, { flask: u, day: 3 }), 'slip.level', 0.3]]; }
    },
    yeast: {
      kind: 'yeast', right: 1, cfg: 0, need: 6, graph: true, know: ['hot'], fields: [['t', BATHS], ['food', ['sugar', 'none']]], make: rnd => ({ best: between(rnd, 35, 42, 1), top: between(rnd, 28, 46, 1) }),
      bench: (h, w, n) => ({ kind: 'yeast', t: w.t, food: w.food, best: h.best, top: h.top, n }),
      ask(h) { return [['best', '°C', h.best, 0, abs(6)], ['rate', 'cm³/min', half(K.foam({ t: 30, food: 'sugar', best: h.best, top: h.top, n: 1 })) / 10, 1, abs(0.11)], ['sugar', ['hardly', 'halfgas', 'samegas'], 'hardly'], ['hot', ['killed', 'asleep', 'full'], 'killed']]; },
      own(h, rows) { const p = points('yeast', rows), m = p.reduce((a, x) => (a && a[1] >= x[1] ? a : x), null); return { best: m ? m[0] : NaN, rate: last(rows, { t: 30, food: 'sugar' }) / 10 }; },
      proof(q, h, rows) {
        const has = (t, food) => good(rows, { t, food }).length > 0; if (q === 'hot') return null; if (q === 'rate') return has(30, 'sugar') ? null : { k: 'help.bath', t: 30 };
        if (q === 'sugar') return BATHS.some(t => t > 10 && t < 50 && has(t, 'sugar') && has(t, 'none')) ? null : { k: 'help.hungry' }; const open = around(BATHS, h.best).find(t => !has(t, 'sugar')); return open == null ? null : { k: 'help.bath', t: open };
      },
      slips: (h, rows, o) => [['rate', o.rate * 10, 'slip.perMinute', 0.3], ['best', 60, 'slip.hottest', 0.5]]
    }
  };
  // The temperatures on both sides of the best one, and the next on the hot side: only then the notes show that it falls again
  function around(list, best) { const i = list.findIndex(t => t >= best); return [...new Set([list[i - 1], list[i], list[i + 1]])].filter(t => t != null); }
  // Gas for each temperature in the notes, from cold to hot
  function points(id, rows) { const w = id === 'yeast' ? { food: 'sugar' } : {}; return (id === 'yeast' ? BATHS : WARM).map(t => [t, last(rows, { ...w, t })]).filter(p => Number.isFinite(p[1])); }

  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  // A reading that is taken again replaces the older one
  const kept = rows => rows.filter((r, i) => !rows.slice(i + 1).some(x => same([x.w, x.n], [r.w, r.n])));
  function row(id, h, w, n, read) { const b = PRACTICALS[id].bench(h, w, n), truth = K.reading(b); return { w: Object.assign({}, w), n, read, truth, ok: truth != null && K.near(K.INST[b.kind], read, truth) }; }

  /* exam: { id, h, rows, answers }. Returns one mark for each question: { id, num, unit, digits, truth, got, right, proved, help, know, own }.
     own: the number is wrong, but it follows from what the student wrote down, and a reading in the notes was wrong.  gap: it follows from right readings, but a test is missing.  close: every test is there and right, and the answer is only a little off. */
  function mark(exam) {
    const { id, h, answers } = exam, rows = kept(exam.rows), p = PRACTICALS[id], own = p.own(h, rows), clean = p.own(h, rows.filter(r => r.ok));
    return p.ask(h).map(([q, a, truth, digits, tol]) => {
      const num = typeof a === 'string', got = answers[q], help = p.proof(q, h, rows), right = num ? near(Number(got), truth, tol()) : got === truth, follows = num && !right && near(Number(got), own[q], tol()), same = near(clean[q], own[q], 1e-6);
      return { id: q, num, unit: num ? a : '', digits: num ? digits : 0, truth, got, right, proved: !help, help, know: !!p.know && p.know.includes(q), own: follows && !same, gap: follows && same && !!help, close: follows && same && !help };
    });
  }
  const grade = (exam, marks) => (!marks.every(m => m.right) ? 'not' : !marks.every(m => m.proved) ? 'some' : kept(exam.rows).every(r => r.ok) ? 'all' : 'notes');
  // Why a choice was wrong
  const REASON = {
    starch: { dark: 'slip.dark', air: 'slip.air', white: 'slip.white', store: 'slip.store' }, warm: { hot: 'slip.enzymes', gas: 'slip.oxygen' }, shade: { purple: 'slip.purple', red: 'slip.even', dark: 'slip.night' },
    seeds: { P: 'slip.seeds', Q: 'slip.seeds', R: 'slip.seeds', gas: 'slip.lime', why: 'slip.rise' }, heat: { P: 'slip.flasks', Q: 'slip.flasks', R: 'slip.flasks', source: 'slip.mould' }, yeast: { sugar: 'slip.sugar', hot: 'slip.killed' }
  };
  // Mistakes behind a wrong answer. Each is told once.
  function slips(exam) {
    const { id, h, answers } = exam, rows = kept(exam.rows), p = PRACTICALS[id], out = new Set(), named = new Set(), marks = mark(exam), wrong = q => marks.some(m => m.id === q && !m.right), open = q => marks.some(m => m.id === q && !m.right && !m.own && !m.gap);   // open: wrong, and the notes do not explain it
    p.slips(h, rows, p.own(h, rows)).forEach(([q, v, k, tol]) => { if (open(q) && near(Number(answers[q]), v, tol)) { out.add(k); named.add(q); } });
    marks.forEach(m => { if (!m.num && !m.right && REASON[id][m.id]) out.add(REASON[id][m.id]); });
    // A wrong number that none of these mistakes explains, and that does not follow from the notes: say how it is worked out
    Object.entries({ times: 'slip.upside', rate: 'slip.rate', rise: 'slip.days' }).forEach(([q, k]) => { if (!named.has(q) && marks.some(m => m.id === q && !m.right && !m.own && !m.gap)) out.add(k); });
    if (id === 'shade' && wrong('still')) out.add('slip.still'); if ((id === 'warm' || id === 'yeast') && wrong('best') && !out.has('slip.hottest')) out.add('slip.top');
    return [...out];
  }

  const api = { PRACTICALS, WARM, BATHS, FAR, row, same, kept, points, mark, grade, slips, around };
  root.RespirePracticals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
