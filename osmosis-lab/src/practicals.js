/* The seven practicals: what is hidden, what has to be written down, and the marking.
   No page code and no text: messages are returned as keys of strings.json.
   A row of the notebook is { w, n, read, truth, ok }: w the choices, n whether the waiting is over, read a number or the key of what was seen.
   An answer counts as proved only when the notes hold the right readings that it needs. */
(function (root) {
  const K = root.OsmosisKernel || require('./kernel.js');
  const pick = (rnd, list) => list[Math.floor(rnd() * list.length)], between = (rnd, a, b, step) => Number((a + step * Math.floor(rnd() * ((b - a) / step + 1 + 1e-9))).toFixed(4));
  function shuffle(rnd, list) { const l = list.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; }
  const under = (letters, list) => Object.fromEntries([...letters].map((u, i) => [u, list[i]]));
  const abs = tol => () => tol, near = (a, b, tol) => Math.abs(a - b) <= tol + 1e-9;
  const PQR = ['P', 'Q', 'R'], ABC = ['A', 'B', 'C'], STARTS = [0, 0.5, 1], C = [0, 0.2, 0.4, 0.6, 0.8, 1];
  // The rows with these choices and this n that hold a right reading; the last one that was written
  const good = (rows, w, n = 1) => rows.filter(r => r.ok && r.n === n && Object.keys(w).every(k => r.w[k] === w[k]));
  const last = (rows, w, n = 1) => { const l = rows.filter(r => r.n === n && Object.keys(w).every(k => r.w[k] === w[k])); return l.length ? l[l.length - 1].read : NaN; };
  const percent = (a, b) => 100 * (b - a) / a;
  // Two timed cubes that differ in one choice only
  const pair = (rows, f) => rows.some(a => a.ok && rows.some(b => b.ok && a.w[f] !== b.w[f] && ['side', 'temp', 'acid'].every(g => g === f || a.w[g] === b.w[g])));

  /* kind: the bench.  fields: what the student chooses.  keep: a choice that does not start the bench again.
     bench(h, w, n): what then stands on it.  right, cfg: the right prediction and the right choice in the set-up.  need: rows before the end can be reached.
     ask(h): [id, unit, right number, digits, tolerance] or [id, list, right answer].
     know: questions that no reading can answer.  own(h, rows): the numbers that follow from what the student wrote down.
     proof(q, h, rows): null when the notes prove the answer, otherwise what to do: { k, ...words }.
     slips(h, rows, own): numbers that a common mistake gives: [id, value, key, how near]. */
  const PRACTICALS = {
    size: {
      kind: 'cube', right: 0, cfg: 1, need: 3, know: ['ratio', 'body'], fields: [['side', [5, 10, 20]]], keep: true, make: rnd => ({ acid: pick(rnd, [0.05, 0.1, 0.2]), temp: between(rnd, 15, 30, 5) }),
      bench: (h, w, n) => ({ kind: 'cube', side: w.side, temp: h.temp, acid: h.acid, n }),
      ask(h) { const o = PRACTICALS.size.own(h, [5, 10, 20].map(side => row('size', h, { side }, 1, halves(K.pink({ side, temp: h.temp, acid: h.acid }, K.SOAK))))); return [['dist', 'mm', o.dist, 1, abs(0.35)], ['half', '%', o.half, 0, abs(7.5)], ['ratio', '', 3, 0, abs(0.05)], ['even', ['same', 'small', 'large'], 'same'], ['body', ['deep', 'heavy', 'slow'], 'deep']]; },
      own(h, rows) { const a = last(rows, { side: 10 }), b = last(rows, { side: 20 }); return { dist: (20 - b) / 2, half: 100 * (1 - Math.pow(a / 10, 3)), ratio: 3 }; },
      proof: (q, h, rows) => (q === 'ratio' || q === 'body' ? null : (q === 'half' ? [10] : q === 'dist' ? [20] : [10, 20]).map(side => (good(rows, { side }).length ? null : { k: 'help.cube', s: side })).find(Boolean) || null),
      slips: (h, rows, o) => [['dist', o.dist * 2, 'slip.sides', 0.5], ['half', 100 - o.half, 'slip.stays', 4], ['half', o.dist * 20, 'slip.length', 3], ['ratio', 24, 'slip.ratio', 0.1], ['ratio', 8, 'slip.ratio', 0.1], ['ratio', 0.3, 'slip.ratio', 0.01], ['ratio', 0.33, 'slip.ratio', 0.01]]
    },
    speed: {
      kind: 'race', right: 2, cfg: 0, need: 4, fields: [['side', [5, 10]], ['temp', [20, 40]], ['acid', [0.1, 0.5]]], make: rnd => ({ gel: between(rnd, 0.8, 1.25, 0.01) }),
      bench: (h, w, n) => ({ kind: 'race', side: w.side, temp: w.temp, acid: w.acid, gel: h.gel, n }),
      ask: () => [['warm', ['faster', 'slower', 'equal'], 'faster'], ['strong', ['faster', 'slower', 'equal'], 'faster'], ['wide', ['faster', 'slower', 'equal'], 'slower'], ['times', '', 4, 0, abs(0.5)]],
      own(h, rows) { for (const a of rows) for (const b of rows) if (a.w.side === 10 && b.w.side === 5 && a.w.temp === b.w.temp && a.w.acid === b.w.acid) return { times: a.read / b.read }; return { times: NaN }; },
      proof: (q, h, rows) => { const f = { warm: 'temp', strong: 'acid', wide: 'side', times: 'side' }[q]; return pair(rows, f) ? null : { k: 'help.pair', f }; },
      slips: () => [['times', 2, 'slip.twice', 0.2], ['times', 0.25, 'slip.upside', 0.03]]
    },
    bag: {
      kind: 'bag', right: 1, cfg: 2, need: 6, fields: [['bag', PQR], ['out', [0, 0.5]]], make: rnd => Object.assign(under('PQR', shuffle(rnd, STARTS)), { mP: between(rnd, 11, 16, 0.01), mQ: between(rnd, 11, 16, 0.01), mR: between(rnd, 11, 16, 0.01) }),
      bench: (h, w, n) => ({ kind: 'bag', in: h[w.bag], out: w.out, start: h['m' + w.bag], n }),
      ask(h) { const top = PQR.find(u => h[u] === 1), a = K.reading(PRACTICALS.bag.bench(h, { bag: top, out: 0 }, 0)), b = K.reading(PRACTICALS.bag.bench(h, { bag: top, out: 0 }, 1)); return [...PQR.map(u => [u, ['s0', 's05', 's1'], { 0: 's0', 0.5: 's05', 1: 's1' }[h[u]]]), ['gain', '%', percent(a, b), 1, abs(0.35)], ['moved', ['water', 'sugar', 'air'], 'water']]; },
      own(h, rows) { const top = PQR.find(u => h[u] === 1); return { gain: percent(last(rows, { bag: top, out: 0 }, 0), last(rows, { bag: top, out: 0 }, 1)) }; },
      // In 0.5 mol/L one bag loses, one stays and one gains, so each speaks for itself. In water the bags must be compared.
      proof(q, h, rows) {
        const both = (u, out) => good(rows, { bag: u, out }, 0).length && good(rows, { bag: u, out }, 1).length, top = PQR.find(u => h[u] === 1);
        if (q === 'gain') return both(top, 0) ? null : { k: 'help.top' }; if (q === 'moved') return PQR.some(u => (both(u, 0) && h[u]) || (both(u, 0.5) && h[u] !== 0.5)) ? null : { k: 'help.any' };
        if (both(q, 0.5)) return null; const open = PQR.find(u => !both(u, 0)); return open ? { k: 'help.bag', u: both(q, 0) ? open : q } : null;
      },
      slips(h, rows) { const top = PQR.find(u => h[u] === 1), a = last(rows, { bag: top, out: 0 }, 0), b = last(rows, { bag: top, out: 0 }, 1); return [['gain', b - a, 'slip.grams', 0.03], ['gain', percent(b, 2 * b - a), 'slip.end', 0.06], ['gain', 100 * b / a, 'slip.whole', 0.5]]; }
    },
    pores: {
      kind: 'pores', right: 0, cfg: 1, need: 6, fields: [['bag', PQR], ['test', ['iodine', 'benedict']]], make: rnd => under('PQR', shuffle(rnd, Object.keys(K.FILLS))),
      bench: (h, w, n) => ({ kind: 'pores', fill: h[w.bag], test: w.test, n }),
      ask: h => [...PQR.map(u => [u, Object.keys(K.FILLS), h[u]]), ['large', ['starchM', 'glucoseM', 'iodineM'], 'starchM']], own: () => ({}),
      proof(q, h, rows) {
        if (q === 'large') return PQR.some(u => K.FILLS[h[u]][0] && good(rows, { bag: u, test: 'iodine' }).length) ? null : { k: 'help.starch' };
        const open = ['iodine', 'benedict'].find(test => !good(rows, { bag: q, test }).length); return open ? { k: 'help.test', u: q, t: open } : null;
      },
      slips: () => []
    },
    strip: {
      kind: 'strip', right: 1, cfg: 0, need: 6, know: ['why'], graph: true, fields: [['c', C]], make: rnd => ({ iso: between(rnd, 0.24, 0.42, 0.02), m0: between(rnd, 3.2, 4.8, 0.01), m1: between(rnd, 3.2, 4.8, 0.01), m2: between(rnd, 3.2, 4.8, 0.01), m3: between(rnd, 3.2, 4.8, 0.01), m4: between(rnd, 3.2, 4.8, 0.01), m5: between(rnd, 3.2, 4.8, 0.01) }),
      bench: (h, w, n) => ({ kind: 'strip', c: w.c, iso: h.iso, start: h['m' + C.indexOf(w.c)], n }),
      // The start mass stands on the tag of each tube, so only the mass at the end is read
      ask(h) { const v = K.reading(PRACTICALS.strip.bench(h, { c: 0 }, 1)); return [['gain', '%', percent(h.m0, v), 1, abs(0.35)], ['zero', 'mol/L', h.iso, 2, abs(0.045)], ['cells', ['shrunk', 'full', 'burst'], 'shrunk'], ['why', ['notEqual', 'sugarHeavy', 'neat'], 'notEqual']]; },
      own(h, rows) { const p = points(h, rows), up = p.filter(x => x[1] >= 0).pop(), down = p.find(x => x[1] < 0); return { gain: percent(h.m0, last(rows, { c: 0 })), zero: up && down ? up[0] + (down[0] - up[0]) * up[1] / (up[1] - down[1]) : NaN }; },
      proof(q, h, rows) {
        const has = c => good(rows, { c }).length > 0; if (q === 'gain') return has(0) ? null : { k: 'help.strip', c: 0 }; if (q === 'why') return null;
        if (q === 'cells') return has(1) ? null : { k: 'help.strip', c: 1 };
        const open = C.find((c, i) => !has(c) && (c < h.iso ? C[i + 1] > h.iso - 1e-9 : C[i - 1] < h.iso)); return open == null ? null : { k: 'help.strip', c: open };   // the two solutions on both sides of the answer
      },
      slips(h, rows) { const v = last(rows, { c: 0 }); return [['gain', v - h.m0, 'slip.grams', 0.03], ['gain', percent(v, 2 * v - h.m0), 'slip.end', 0.06], ['gain', 100 * v / h.m0, 'slip.whole', 0.5]]; }
    },
    cup: {
      kind: 'cup', right: 0, cfg: 2, need: 6, know: ['dead'], fields: [['cup', PQR]], make: rnd => Object.assign(under('PQR', shuffle(rnd, ['sugar', 'water', 'boiled'])), { rise: between(rnd, 4, 9, 0.5), pin: between(rnd, 12, 16, 0.5) }),
      bench: (h, w, n) => ({ kind: 'cup', type: h[w.cup], rise: h.rise, pin: h.pin, n }),
      ask: h => [...PQR.map(u => [u, ['sugar', 'water', 'boiled'], h[u]]), ['rise', 'mm', h.rise, 1, abs(1.3)], ['dead', ['membranes', 'noSugar', 'thick'], 'membranes']],
      own(h, rows) { const u = PQR.find(x => h[x] === 'sugar'); return { rise: last(rows, { cup: u }, 1) - last(rows, { cup: u }, 0) }; },
      proof(q, h, rows) { const u = q === 'rise' ? PQR.find(x => h[x] === 'sugar') : q === 'dead' ? PQR.find(x => h[x] === 'boiled') : q, n = [0, 1].find(k => !good(rows, { cup: u }, k).length); return n == null ? null : { k: 'help.cup' + n, u }; },
      slips(h, rows) { const u = PQR.find(x => h[x] === 'sugar'); return [['rise', last(rows, { cup: u }, 1), 'slip.level', 0.3], ['rise', PRACTICALS.cup.own(h, rows).rise / 10, 'slip.cm', 0.06]]; }
    },
    stem: {
      kind: 'stem', right: 2, cfg: 1, need: 6, fields: [['twig', ABC], ['look', ['section', 'leaves', 'bark']]], make: rnd => under('ABC', shuffle(rnd, K.TWIGS)),
      bench: (h, w, n) => ({ kind: 'stem', twig: h[w.twig], look: w.look, n }),
      ask: h => [['water', ['wood', 'bark', 'pith'], 'wood'], ...ABC.map(u => [u, K.TWIGS, h[u]]), ['sugar', ['wood', 'bark', 'pith'], 'bark']], own: () => ({}),
      proof(q, h, rows) {
        const has = (u, look) => good(rows, { twig: u, look }).length > 0, of = t => ABC.find(u => h[u] === t);
        if (q === 'water') return ABC.some(u => h[u] !== 'wood' && has(u, 'section')) ? null : { k: 'help.section' };
        if (q === 'sugar') return has(of('ring'), 'bark') ? null : { k: 'help.bark' };
        return has(q, 'bark') || (h[q] === 'wood' && (has(q, 'leaves') || has(q, 'section'))) ? null : { k: 'help.twig', u: q };   // the bark after four weeks tells all three apart
      },
      slips: () => []
    }
  };
  const halves = v => Math.round(v * 2) / 2;
  // Percentage change in mass for each solution in the notes, in order of strength
  function points(h, rows) { return C.map((c, i) => [c, percent(h['m' + i], last(rows, { c }))]).filter(p => Number.isFinite(p[1])); }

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
    size: { even: 'slip.even', body: 'slip.body' }, speed: { warm: 'slip.warm', strong: 'slip.steep', wide: 'slip.far' }, bag: { P: 'slip.bag', Q: 'slip.bag', R: 'slip.bag', moved: 'slip.moved' }, pores: { P: 'slip.pores', Q: 'slip.pores', R: 'slip.pores', large: 'slip.large' },
    strip: { cells: 'slip.cells', why: 'slip.why' }, cup: { P: 'slip.cup', Q: 'slip.cup', R: 'slip.cup', dead: 'slip.dead' }, stem: { water: 'slip.wood', A: 'slip.twig', B: 'slip.twig', C: 'slip.twig', sugar: 'slip.bark' }
  };
  // Mistakes behind a wrong answer. Each is told once.
  function slips(exam) {
    const { id, h, answers } = exam, rows = kept(exam.rows), p = PRACTICALS[id], out = new Set(), marks = mark(exam), wrong = q => marks.some(m => m.id === q && !m.right), open = q => marks.some(m => m.id === q && !m.right && !m.own && !m.gap);   // open: wrong, and the notes do not explain it
    p.slips(h, rows, p.own(h, rows)).forEach(([q, v, k, tol]) => { if (open(q) && near(Number(answers[q]), v, tol)) out.add(k); });
    marks.forEach(m => { if (m.num && !m.right && m.truth && near(Number(m.got), -m.truth, Math.abs(m.truth) * 0.06)) out.add('slip.minus'); });
    marks.forEach(m => { if (!m.num && !m.right && REASON[id][m.id]) out.add(REASON[id][m.id]); });
    if (id === 'strip' && wrong('zero')) out.add('slip.zero');
    if (id === 'speed' && ['temp', 'acid', 'side'].some(f => !pair(rows, f)) && rows.length > 1) out.add('slip.unfair');
    return [...out];
  }

  const api = { PRACTICALS, C, row, same, kept, points, mark, grade, slips, pair };
  root.OsmosisPracticals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
