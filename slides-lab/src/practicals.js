/* The eight practicals: which slide hides behind each letter, what has to be written down, and the marking.
   No page code and no text: messages are returned as keys of strings.json.
   A row of the notebook is { w, read, truth, ok }: w the slide and the look, read the key of what was seen.
   An answer counts as proved only when the notes hold the right observations that it needs. */
(function (root) {
  const K = root.SlidesKernel || require('./kernel.js'), { GROUPS } = K;
  const pick = (rnd, list) => list[Math.floor(rnd() * list.length)], seed = rnd => 1 + Math.floor(rnd() * 90000);
  function shuffle(rnd, list) { const l = list.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; }
  const letters = n => K.LETTERS.slice(0, n).split('');
  const fits = (r, w) => Object.keys(w).every(k => r.w[k] === w[k]), good = (rows, w) => rows.filter(r => r.ok && fits(r, w));

  /* One of these sets of looks is enough to tell what a slide is, because no other slide of the same practical shows the same. */
  const TELLS = {
    par: [['walls']], col: [['walls']], scl: [['walls'], ['inside'], ['colour']],
    str: [['shape'], ['nuclei']], smo: [['shape'], ['bands']], car: [['shape'], ['bands', 'nuclei']],
    droot: [['whole'], ['centre']], mroot: [['whole'], ['skin', 'centre']], dstem: [['whole'], ['skin']], mstem: [['whole'], ['skin'], ['centre']],
    dleaf: [['layers'], ['pores']], mleaf: [['layers'], ['pores']],
    hydra: [['close']], paramecium: [['close']], spirogyra: [['close'], ['many']], mould: [['close']],
    testis: [['whole'], ['close']], ovary: [['whole'], ['close']], blast: [['whole'], ['close']], stigma: [['whole'], ['close']],
    entamoeba: [['what']], malaria: [['what'], ['around']], ascaris: [['what']], ringworm: [['what'], ['around']]
  };
  // Null when the notes prove what the slide is, otherwise the look that is missing
  function unproved(rows, slide, type) { return TELLS[type].some(set => set.every(look => good(rows, { slide, look }).length)) ? null : { k: 'help.look', u: slide, w: 'look.' + TELLS[type][0].find(look => !good(rows, { slide, look }).length) }; }

  /* A practical with a letter on each slide.  more: questions that no look can answer: [id, list, right answer] */
  const named = (group, o) => {
    const types = GROUPS[group], L = letters(types.length);
    return Object.assign({
      group, right: o.right, cfg: o.cfg, need: o.need, know: o.more.map(m => m[0]), fields: [['slide', L], ['look', K.looks(group)]],
      make: rnd => Object.assign({ seed: seed(rnd) }, Object.fromEntries(shuffle(rnd, types).map((t, i) => [L[i], t]))),
      bench: (h, w) => ({ type: h[w.slide], look: w.look, seed: h.seed, name: w.slide }),
      ask: h => [...L.map(u => [u, types, h[u]]), ...o.more],
      proof(q, h, rows) { return L.includes(q) ? unproved(rows, q, h[q]) : null; }
    }, o.also && o.also(L));
  };

  const leafOn = (h, u) => (u === 'P' ? h.P : GROUPS.leaf.find(t => t !== h.P));
  const PRACTICALS = {
    tissue: named('tissue', { right: 2, cfg: 0, need: 5, more: [['bend', ['col', 'scl', 'par'], 'col'], ['dead', ['scl', 'par', 'col'], 'scl']] }),
    muscle: named('muscle', { right: 1, cfg: 0, need: 5, more: [['will', ['str', 'smo', 'car'], 'str'], ['tire', ['car', 'str', 'smo'], 'car']] }),
    section: named('section', { right: 0, cfg: 1, need: 6, more: [['grow', ['cambium', 'pith', 'skin'], 'cambium'], ['water', ['xylem', 'phloem', 'cortex'], 'xylem']] }),
    leaf: named('leaf', { right: 1, cfg: 2, need: 4, more: [['light', ['light', 'rain', 'wind'], 'light'], ['gaps', ['gases', 'store', 'nothing'], 'gases']], also: () => ({   // P is one of the two leaves, and Q is the other one
      make: rnd => ({ seed: seed(rnd), P: pick(rnd, GROUPS.leaf), up: pick(rnd, ['A', 'B']) }),
      bench: (h, w) => ({ type: leafOn(h, w.slide), look: w.look, seed: h.seed, name: w.slide, up: h.up, o: { flip: h.up === 'B' ? 1 : 0 } }),
      ask: h => [...['P', 'Q'].map(u => [u, GROUPS.leaf, leafOn(h, u)]), ['up', ['A', 'B'], h.up], ['light', ['light', 'rain', 'wind'], 'light'], ['gaps', ['gases', 'store', 'nothing'], 'gases']],
      proof(q, h, rows) {
        if (q === 'P' || q === 'Q') return unproved(rows, q, leafOn(h, q)); if (q !== 'up') return null; const u = leafOn(h, 'P') === 'dleaf' ? 'P' : 'Q';   // the vein of any leaf shows it, and so do the pores of the dicot leaf
        return good(rows, { look: 'vein' }).length || good(rows, { slide: u, look: 'pores' }).length ? null : { k: 'help.look', u, w: 'look.vein' };
      }
    }) }),
    multiply: named('multiply', { right: 2, cfg: 0, need: 5, more: [['same', ['copies', 'mixed', 'bigger'], 'copies'], ['sex', ['spirogyra', 'hydra', 'mould'], 'spirogyra']] }),
    meiosis: {
      group: 'meiosis', right: 2, cfg: 1, need: 5, know: ['why'], fields: [['cell', letters(5)]], make: rnd => ({ seed: seed(rnd), n: pick(rnd, [6, 7, 8]), order: shuffle(rnd, [0, 1, 2, 3, 4]) }),
      bench: (h, w) => ({ type: 'meiosis', look: 'cell', cell: w.cell, order: h.order, seed: h.seed, name: w.cell, o: { n: h.n, order: h.order } }),
      ask: h => [...[0, 1, 2, 3, 4].map(st => ['o' + st, letters(5), K.LETTERS[h.order.indexOf(st)]]), ['pairs', '', h.n], ['each', '', h.n], ['why', ['half', 'food', 'speed'], 'half']],
      proof(q, h, rows) { if (q === 'why') return null; const st = q[0] === 'o' ? Number(q[1]) : 1, cell = K.LETTERS[h.order.indexOf(st)]; return good(rows, { cell }).length ? null : { k: 'help.cell', u: cell }; }
    },
    newlife: named('newlife', { right: 1, cfg: 2, need: 5, more: [['baby', ['inner', 'outer', 'space'], 'inner'], ['tube', ['carry', 'drink', 'hold'], 'carry']] }),
    germs: named('germs', { right: 0, cfg: 1, need: 5, more: [['bite', ['malaria', 'ascaris', 'ringworm'], 'malaria'], ['wash', ['hands', 'nets', 'coats'], 'hands']] })
  };

  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  function row(id, h, w, read) { const truth = K.reading(PRACTICALS[id].bench(h, w)); return { w: Object.assign({}, w), read, truth, ok: K.near(read, truth) }; }

  /* exam: { id, h, rows, answers }. Returns one mark for each question: { id, num, truth, got, right, proved, help, know }. */
  function mark(exam) {
    const { id, h, rows, answers } = exam, p = PRACTICALS[id];
    return p.ask(h).map(([q, a, truth]) => { const num = typeof a === 'string', got = answers[q], help = p.proof(q, h, rows); return { id: q, num, truth, got, right: num ? Number(got) === truth : got === truth, proved: !help, help, know: p.know.includes(q) }; });
  }
  const grade = (exam, marks) => (!marks.every(m => m.right) ? 'not' : !marks.every(m => m.proved) ? 'some' : exam.rows.every(r => r.ok) ? 'all' : 'notes');
  // The reasons behind wrong answers, each told once. A wrong name has the reason of the slide that it really is.
  function slips(exam) {
    const { id, answers } = exam, out = new Set();
    mark(exam).forEach(m => {
      if (m.right) return; if (/^[PQRS]$/.test(m.id)) out.add('tell.' + m.truth); else if (/^o\d$/.test(m.id)) out.add('slip.meiosis.order');
      else if (m.id === 'pairs') out.add(Number(answers.pairs) === 2 * m.truth ? 'slip.meiosis.twice' : 'slip.meiosis.pairs'); else if (m.id === 'each') out.add(Number(answers.each) === 2 * m.truth ? 'slip.meiosis.half' : 'slip.meiosis.each');
      else out.add('slip.' + id + '.' + m.id);
    });
    return [...out];
  }
  const api = { PRACTICALS, TELLS, row, same, mark, grade, slips };
  root.SlidesPracticals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
