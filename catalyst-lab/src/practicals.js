/* The seven practicals: what is hidden, what has to be written down, and the marking.
   No page code and no text: messages are returned as keys of strings.json.
   A row of the notebook is { w, time, read, truth, ok, off }: w the choices, time what the clock showed, read a number or the key of what was seen,
   off: -1 or 1 when the clock was stopped too early or too late.  An answer counts as proved only when the notes hold the right readings that it needs. */
(function (root) {
  const K = root.CatalystKernel || require('./kernel.js');
  const pick = (rnd, list) => list[Math.floor(rnd() * list.length)], between = (rnd, a, b, step) => Number((a + step * Math.floor(rnd() * ((b - a) / step + 1 + 1e-9))).toFixed(4));
  function shuffle(rnd, list) { const l = list.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; }
  const under = (letters, list) => Object.fromEntries([...letters].map((u, i) => [u, list[i]]));
  const abs = tol => () => tol, part = p => v => Math.abs(v) * p, near = (a, b, tol) => Math.abs(a - b) <= tol + 1e-9;
  const PQR = ['P', 'Q', 'R'], AB = ['A', 'B'], VOL = [5, 10, 15, 20, 25], IODATE = [10, 15, 20, 25, 30, 35, 40], MINUTES = [0, 0.5, 1, 2, 3, 4, 6, 8, 10], DISCS = [2, 4, 6, 8, 10, 12], WARM = [20, 30, 40, 50, 60, 70, 80];
  const fits = (r, w) => Object.keys(w).every(k => r.w[k] === w[k]), good = (rows, w) => rows.filter(r => r.ok && fits(r, w)), has = (rows, w) => good(rows, w).length > 0;
  const last = (rows, w) => { const l = rows.filter(r => fits(r, w)); return l.length ? l[l.length - 1].read : NaN; };
  const per = t => (t > 0 ? 1000 / t : NaN);                                                  // 1000/t stands for the rate
  // The slope of the best line through zero
  const slope = p => p.reduce((a, q) => a + q[0] * q[1], 0) / p.reduce((a, q) => a + q[0] * q[0], 0);
  const lineOf = id => (id === 'discs' ? { f: 'n', list: DISCS, y: v => v } : { f: 'v', list: id === 'iodide' ? VOL : IODATE, y: per });
  const heap = (h, u) => h[u + 'g'];                                                           // grams in a tube

  /* kind: the bench.  fields: what the student chooses.  bench(h, w): what then stands on it.  right, cfg: the right prediction and the right choice in the set-up.
     need: rows before the end can be reached.  graph: there is one.  ask(h): [id, unit, right number, digits, tolerance] or [id, list, right answer].  know: questions that no reading can answer.
     own(h, rows): the numbers that follow from what the student wrote down.  proof(q, h, rows): null when the notes prove the answer, otherwise what to do: { k, ...words }.
     slips(h, rows, own): numbers that a common mistake gives: [id, value, key, how near]. */
  const PRACTICALS = {
    iodide: {
      kind: 'blue', right: 0, cfg: 1, need: 5, graph: true, know: ['job'], fields: [['v', [...VOL, 'X']]], make: rnd => ({ t: between(rnd, 18, 28, 1), c: between(rnd, 0.03, 0.09, 0.002) }),
      bench: (h, w) => ({ kind: 'blue', v: w.v === 'X' ? K.BLUE.most : w.v, c: w.v === 'X' ? h.c : K.BLUE.stock, t: h.t }),
      ask: h => [['c', 'mol/L', h.c, 3, part(0.1)], ['twice', ['double', 'equal', 'half'], 'double'], ['job', ['eats', 'dyes', 'heats'], 'eats']],
      own: (h, rows) => { const m = slope(points('iodide', rows)); return { c: K.BLUE.stock * per(last(rows, { v: 'X' })) / m / K.BLUE.most }; },
      proof(q, h, rows) { if (q === 'job') return null; const n = VOL.filter(v => has(rows, { v })); if (q === 'twice') return enough(n) ? null : { k: 'help.pair', a: 10, b: 20 }; return !has(rows, { v: 'X' }) ? { k: 'help.x' } : n.length < 3 ? { k: 'help.three' } : null; },
      slips(h, rows, o) { const v = o.c * K.BLUE.most / K.BLUE.stock; return [['c', K.BLUE.stock * K.BLUE.most / v, 'slip.upside', 0.03], ['c', v, 'slip.volume', 0.04 * v], ['c', K.BLUE.stock * v / K.BLUE.total, 'slip.fifty', 0.0012]]; }
    },
    iodate: {
      kind: 'flash', right: 2, cfg: 2, need: 5, graph: true, know: ['sudden'], fields: [['v', IODATE]], make: rnd => ({ want: between(rnd, 32, 50, 1), f: between(rnd, 0.75, 1, 0.01) }),
      bench: (h, w) => ({ kind: 'flash', v: w.v, f: h.f }),
      ask: h => [['v', 'mL', K.FLASH * h.f / h.want, 1, part(0.1)], ['halfas', ['doubled', 'halved', 'level'], 'doubled'], ['sudden', ['gone', 'late', 'warm'], 'gone']],
      own: (h, rows) => ({ v: per(h.want) / slope(points('iodate', rows)) }),
      proof(q, h, rows) { if (q === 'sudden') return null; const n = IODATE.filter(v => has(rows, { v })); if (q === 'halfas') return enough(n) ? null : { k: 'help.pair', a: 10, b: 20 }; return n.length < 3 ? { k: 'help.three' } : null; },
      slips: (h, rows, o) => [['v', per(h.want), 'slip.height', 0.5], ['v', h.want, 'slip.time', 0.5]]
    },
    powder: {
      kind: 'gas', right: 0, cfg: 0, need: 6, fields: [['p', PQR], ['see', K.SEE]], make: rnd => Object.assign(under('PQR', shuffle(rnd, K.POWDERS)), { top: between(rnd, 60, 90, 2), fast: between(rnd, 0.022, 0.035, 0.001), slow: between(rnd, 0.0016, 0.0025, 0.0001) }),
      bench: (h, w) => ({ kind: 'gas', see: w.see, top: h.top, k: { good: h.fast, poor: h.slow, inert: 0 }[h[w.p]] }),
      ask(h) { return [...PQR.map(u => [u, K.POWDERS, h[u]]), ['rate', 'cm³/s', Math.round(K.oxygen({ top: h.top, k: h.fast }, 60)) / 60, 2, abs(0.04)], ['end', ['alike', 'faster', 'slower'], 'alike'], ['mass', ['kept', 'less', 'more'], 'kept']]; },
      own: (h, rows) => ({ rate: last(rows, { p: PQR.find(u => h[u] === 'good'), see: 'minute' }) / 60 }),
      proof(q, h, rows) {
        const at = t => PQR.find(u => h[u] === t); if (q === 'rate') return has(rows, { p: at('good'), see: 'minute' }) ? null : { k: 'help.gas', u: at('good'), w: 'minute' };
        if (q === 'mass') return PQR.some(u => h[u] !== 'inert' && has(rows, { p: u, see: 'mass' })) ? null : { k: 'help.mass' };
        const need = q === 'end' ? [[at('good'), 'hour'], [at('poor'), 'hour']] : h[q] === 'inert' ? [[q, 'hour']] : [[q, 'minute']], open = need.find(([p, see]) => !has(rows, { p, see })); return open ? { k: 'help.gas', u: open[0], w: open[1] } : null;
      },
      slips: (h, rows, o) => [['rate', o.rate * 60, 'slip.second', 1]]
    },
    loss: {
      kind: 'scale', right: 1, cfg: 1, need: 6, graph: true, know: ['stop'], fields: [['t', MINUTES]], make: rnd => ({ start: between(rnd, 205, 245, 0.01), lost: between(rnd, 0.6, 1.2, 0.01), k: between(rnd, 0.65, 0.9, 0.01) }),
      bench: (h, w) => ({ kind: 'scale', t: w.t, start: h.start, lost: h.lost, k: h.k }),
      ask: h => [['lost', 'g', h.lost, 2, abs(0.021)], ['first', 'g/min', h.start - K.grams({ start: h.start, lost: h.lost, k: h.k }, 1), 2, abs(0.021)], ['chalk', 'g', h.lost * K.M.chalk / K.M.gas, 2, part(0.04)], ['stop', ['acid', 'chips', 'wool'], 'acid']],
      own(h, rows) { const a = last(rows, { t: 0 }), end = Math.min(...[8, 10].map(t => last(rows, { t })).filter(Number.isFinite)), lost = a - end; return { lost, first: a - last(rows, { t: 1 }), chalk: lost * K.M.chalk / K.M.gas }; },
      proof(q, h, rows) { if (q === 'stop') return null; if (!has(rows, { t: 0 })) return { k: 'help.minute', t: 0 }; return q === 'first' ? (has(rows, { t: 1 }) ? null : { k: 'help.minute', t: 1 }) : has(rows, { t: 8 }) || has(rows, { t: 10 }) ? null : { k: 'help.minute', t: 10 }; },
      slips: (h, rows, o) => [['chalk', o.lost * K.M.gas / K.M.chalk, 'slip.molar', 0.012], ['chalk', o.lost, 'slip.same', 0.012], ['first', o.lost / 10, 'slip.mean', 0.012], ['lost', last(rows, { t: 10 }), 'slip.balance', 1], ['first', last(rows, { t: 1 }), 'slip.balance', 1]]
    },
    tissue: {
      kind: 'foam', right: 2, cfg: 0, need: 5, know: ['why'], fields: [['tube', K.TISSUES], ['see', ['foam', 'splint']]],
      make: rnd => ({ boiled: pick(rnd, K.TISSUES), liver: between(rnd, 60, 76, 1), liverg: 0.5, muscle: between(rnd, 3.5, 5, 0.5), muscleg: 4, potato: between(rnd, 9, 11.5, 0.5), potatog: 5, leaf: between(rnd, 15, 20, 1), leafg: 2 }),
      bench: (h, w) => ({ kind: 'foam', tissue: w.tube, see: w.see, per: h[w.tube], g: heap(h, w.tube), boiled: h.boiled === w.tube }),
      ask(h) { const m = top(h); return [['boiled', K.TISSUES, h.boiled], ['most', K.TISSUES, m], ['each', 'mm/g', h[m], 0, part(0.1)], ['gas', ['oxygen', 'carbon', 'hydrogen'], 'oxygen'], ['why', ['shape', 'water', 'steam'], 'shape']]; },
      own: (h, rows) => ({ each: last(rows, { tube: top(h), see: 'foam' }) / heap(h, top(h)) }),
      proof(q, h, rows) {
        if (q === 'why') return null; if (q === 'gas') return K.TISSUES.some(u => u !== h.boiled && has(rows, { tube: u, see: 'splint' })) ? null : { k: 'help.splint' };
        const open = (q === 'most' ? K.TISSUES : [q === 'each' ? top(h) : h.boiled]).find(u => !has(rows, { tube: u, see: 'foam' })); return open ? { k: 'help.foam', u: open } : null;
      },
      slips(h, rows, o) { const g = heap(h, top(h)), v = o.each * g; return [['each', v, 'slip.gram', 1.4], ['each', v * g, 'slip.times', 1.4]]; }
    },
    discs: {
      kind: 'discs', right: 1, cfg: 2, need: 5, graph: true, know: ['limit'], fields: [['n', [...DISCS, 'X']]], make: rnd => ({ a: between(rnd, 2, 2.6, 0.1), x: between(rnd, 3, 11, 2) }),
      bench: (h, w) => ({ kind: 'discs', a: h.a, n0: w.n === 'X' ? h.x : w.n }),
      ask: h => [['x', '', h.x, 0, abs(0.4)], ['per', 'cm³', h.a, 1, part(0.1)], ['twice', ['twofold', 'samegas', 'halfgas'], 'twofold'], ['limit', ['short', 'spent', 'block'], 'short']],
      own(h, rows) { const a = slope(points('discs', rows)); return { per: a, x: Math.round(last(rows, { n: 'X' }) / a) }; },
      proof(q, h, rows) { if (q === 'limit') return null; const n = DISCS.filter(v => has(rows, { n: v })); if (q === 'twice') return enough(n) ? null : { k: 'help.pair', a: 4, b: 8 }; return q === 'x' && !has(rows, { n: 'X' }) ? { k: 'help.x' } : n.length < 3 ? { k: 'help.three' } : null; },
      slips: (h, rows, o) => [['x', last(rows, { n: 'X' }), 'slip.count', 0.3], ['per', 1 / o.per, 'slip.disc', 0.06]]
    },
    wash: {
      kind: 'wash', right: 1, cfg: 0, need: 7, graph: true, know: ['hot', 'wool'], fields: [['box', AB], ['t', WARM]], make: rnd => ({ bio: pick(rnd, AB), best: between(rnd, 40, 60, 10) }),
      bench: (h, w) => ({ kind: 'wash', t: w.t, bio: w.box === h.bio, best: h.best }),
      ask: h => [['bio', AB, h.bio], ['best', '°C', h.best, 0, abs(5)], ['hot', ['shape', 'boils', 'grows'], 'shape'], ['wool', ['protein', 'dye', 'cotton'], 'protein']],
      own(h, rows) { const p = points('wash', rows, h.bio), m = p.reduce((a, x) => (a && a[1] <= x[1] ? a : x), null); return { best: m ? m[0] : NaN }; },
      proof(q, h, rows) {
        if (q === 'hot' || q === 'wool') return null; if (q === 'bio') return WARM.some(t => Math.abs(t - h.best) <= 10 && AB.every(u => has(rows, { box: u, t }))) ? null : { k: 'help.both', t: h.best };
        const open = [h.best - 10, h.best, h.best + 10].find(t => !has(rows, { box: h.bio, t })); return open == null ? null : { k: 'help.wash', u: h.bio, t: open };
      },
      slips: h => [['best', 80, 'slip.hottest', 0.5]]
    }
  };
  // Two amounts, one twice the other, or three points on a line through zero, show what happens with twice as much
  const enough = list => list.length > 2 || list.some(v => list.includes(2 * v));
  // The fresh tissue with the most catalase in each gram
  const top = h => K.TISSUES.filter(u => u !== h.boiled).reduce((a, u) => (h[u] > h[a] ? u : a));
  // The points of the graph: [x, y], from small to large
  function points(id, rows, box) {
    if (id === 'loss') { const a = last(rows, { t: 0 }); return MINUTES.map(t => [t, a - last(rows, { t })]).filter(p => Number.isFinite(p[1])); }
    if (id === 'wash') return WARM.map(t => [t, last(rows, { box, t })]).filter(p => Number.isFinite(p[1]));
    const { f, list, y } = lineOf(id); return list.map(v => [v, y(last(rows, { [f]: v }))]).filter(p => Number.isFinite(p[1]));
  }
  // The height at which something has to be read off the graph: sample X, or the time that is wanted
  const level = (id, h, rows) => (id === 'iodide' ? per(last(rows, { v: 'X' })) : id === 'iodate' ? per(h.want) : id === 'discs' ? last(rows, { n: 'X' }) : NaN);

  // A reading that was taken again replaces the older one
  const kept = rows => rows.filter((r, i) => !rows.slice(i + 1).some(x => same(x.w, r.w)));
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), TIMED = { blue: 1, flash: 1 };
  const run = (id, h, w, time) => Object.assign(PRACTICALS[id].bench(h, w), { n: 1 }, time == null ? {} : { time });   // the bench once it has run
  function row(id, h, w, read, time) {
    const b = run(id, h, w, time), i = K.inst(b), truth = K.reading(b), off = TIMED[b.kind] ? K.offTime(b) : 0;
    return { w: Object.assign({}, w), time: time == null ? null : time, read, truth, off, ok: truth != null && !off && K.near(i, read, truth) };
  }

  /* exam: { id, h, rows, answers }. Returns one mark for each question: { id, num, unit, digits, truth, got, right, proved, help, know, own }.
     own: the number is wrong, but it follows from what the student wrote down. */
  function mark(exam) {
    const { id, h, rows, answers } = exam, p = PRACTICALS[id], own = p.own(h, rows);
    return p.ask(h).map(([q, a, truth, digits, tol]) => {
      const num = typeof a === 'string', got = answers[q], help = p.proof(q, h, rows), right = num ? near(Number(got), truth, tol(truth)) : got === truth;
      return { id: q, num, unit: num ? a : '', digits: num ? digits : 0, truth, got, right, proved: !help, help, know: !!p.know && p.know.includes(q), own: num && !right && near(Number(got), own[q], tol(truth) / 2) };
    });
  }
  const grade = (exam, marks) => (!marks.every(m => m.right) ? 'not' : !marks.every(m => m.proved) ? 'some' : kept(exam.rows).every(r => r.ok) ? 'all' : 'notes');
  // Why a choice was wrong
  const REASON = {
    iodide: { twice: 'slip.twice', job: 'slip.job' }, iodate: { halfas: 'slip.halfas', sudden: 'slip.sudden' }, powder: { P: 'slip.powders', Q: 'slip.powders', R: 'slip.powders', end: 'slip.end', mass: 'slip.mass' }, loss: { stop: 'slip.stop' },
    tissue: { boiled: 'slip.boiled', most: 'slip.most', gas: 'slip.gas', why: 'slip.shape' }, discs: { twice: 'slip.discs', limit: 'slip.limit' }, wash: { bio: 'slip.bio', hot: 'slip.hot', wool: 'slip.wool' }
  };
  // How a number is worked out, when no known mistake explains the wrong one
  const HOW = { iodide: { c: 'slip.read' }, iodate: { v: 'slip.wanted' }, powder: { rate: 'slip.rate' }, loss: { lost: 'slip.lost', first: 'slip.first', chalk: 'slip.chalk' }, tissue: { each: 'slip.each' }, discs: { x: 'slip.cross', per: 'slip.per' }, wash: { best: 'slip.lowest' } };
  // Mistakes behind a wrong answer. Each is told once.
  function slips(exam) {
    const { id, h, rows, answers } = exam, p = PRACTICALS[id], out = new Set(), named = new Set(), marks = mark(exam), wrong = q => marks.some(m => m.id === q && !m.right);
    p.slips(h, rows, p.own(h, rows)).forEach(([q, v, k, tol]) => { if (wrong(q) && near(Number(answers[q]), v, tol)) { out.add(k); named.add(q); } });
    marks.forEach(m => { if (!m.right && !m.num) out.add(REASON[id][m.id]); if (!m.right && m.num && !m.own && !named.has(m.id)) out.add(HOW[id][m.id]); });
    return [...out];
  }

  const api = { PRACTICALS, VOL, IODATE, MINUTES, DISCS, WARM, TIMED, run, row, same, kept, points, slope, level, top, mark, grade, slips };
  root.CatalystPracticals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
