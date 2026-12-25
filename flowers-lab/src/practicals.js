/* The eleven practicals: what is hidden, what has to be written down, and the marking.
   No page code and no text: messages are returned as keys of strings.json.
   A row of the notebook is { w, n, read, truth, ok }: w the choices, n 1 because the closer look is over, read a number or the key of what was seen.
   A name is proved when the right rows of the notebook rule out every other name. */
(function (root) {
  const K = root.FlowersKernel || require('./kernel.js');
  const pick = (rnd, list) => list[Math.floor(rnd() * list.length)], between = (rnd, a, b, step) => Number((a + step * Math.floor(rnd() * ((b - a) / step + 1 + 1e-9))).toFixed(4));
  function shuffle(rnd, list) { const l = list.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; }
  const under = (letters, list) => Object.fromEntries(letters.map((u, i) => [u, list[i]])), near = (a, b, tol) => Math.abs(a - b) <= tol + 1e-9;
  const L = n => ['P', 'Q', 'R', 'S', 'T'].slice(0, n), SETS = Object.fromEntries(Object.keys(K.TAB).map(k => [k, Object.keys(K.TAB[k])]));
  const seedOf = u => (u === 'S' || u === 'T' ? 'maize' : 'bean');       // the seed in which a pin of the bench "seed" sits

  const good = (rows, w) => rows.filter(r => r.ok && Object.keys(w).every(k => r.w[k] === w[k]));
  const last = (rows, u, look) => { const l = rows.filter(r => r.w.u === u && r.w.look === look); return l.length ? l[l.length - 1].read : NaN; };
  const letterOf = (h, of) => Object.keys(h).find(u => /^[P-T]$/.test(u) && h[u] === of);
  // n specimens with n different names; first: those that must be there
  function unlike(rnd, id, n, first) { const l = []; for (const of of [...first, ...shuffle(rnd, SETS[id])]) if (l.length < n && !l.some(x => K.name(id, x) === K.name(id, of))) l.push(of); return under(L(n), shuffle(rnd, l)); }

  /* letters: the specimens.  make(rnd): what is hidden.  right, cfg: the right prediction and the right choice in the set-up.
     need: rows before the end can be reached.  know: questions about what every student should know: [id, list], the right one first.
     more(h): other questions: [id, unit, right number, digits, tolerance] or [id, list, right answer].  own(h, rows): the numbers that follow from what the student wrote down.
     needs: for other questions the rows that prove them, or the letter whose name proves them.  slips(h, own): numbers that a common mistake gives: [id, value, key, how near]. */
  const PRACTICALS = {
    parts: { right: 1, cfg: 0, need: 7, letters: L(5), know: [['male', ['stamen', 'pistil', 'sepals']], ['toseed', ['ovule', 'grain', 'stigma']]], make: rnd => unlike(rnd, 'parts', 5, []) },
    family: {
      right: 2, cfg: 0, need: 6, letters: L(4), know: [['letter', ['sepals', 'petals', 'stamens']], ['brackets', ['joined', 'many', 'missing']]], make: rnd => unlike(rnd, 'family', 4, []),
      more: h => [['formula', Object.keys(K.FORMULA), h.P]], needs: { formula: () => 'P' }
    },
    inflo: {   // one or two of the five are cymose
      right: 0, cfg: 2, need: 8, letters: L(5), know: [['sun', ['manyflowers', 'oneflower', 'greenleaves']]], make: rnd => unlike(rnd, 'inflo', 5, [pick(rnd, ['cyme1', 'cyme2'])]),
      more: h => [['race', '', L(5).filter(u => K.RACEMOSE.includes(h[u])).length, 0, () => 0]], needs: { race: () => L(5).map(u => [u, 'tip']) },
      own: (h, rows) => ({ race: L(5).every(u => last(rows, u, 'tip')) ? L(5).filter(u => last(rows, u, 'tip') === 'young').length : NaN }), slips: (h, o) => [['race', 5 - o.race, 'slip.cymose', 0]]
    },
    agent: { right: 2, cfg: 1, need: 8, letters: L(4), know: [['whymuch', ['chance', 'heavy', 'feeds']], ['means', ['tostigma', 'tosoil', 'toleaf']]], make: rnd => unlike(rnd, 'agent', 4, []) },
    cross: { right: 0, cfg: 2, need: 8, letters: L(4), know: [['order', ['cutbag', 'bagcut', 'dustbag']], ['tag', ['parents', 'price', 'weather']]], make: rnd => unlike(rnd, 'cross', 4, []) },
    fruit: { right: 1, cfg: 0, need: 8, letters: L(5), know: [['from', ['theovary', 'thepetals', 'theroot']], ['eat', ['base', 'theseed', 'thestyle']], ['scars', ['two', 'one', 'none']]], make: rnd => unlike(rnd, 'fruit', 5, []) },
    spread: {   // always the fruit with a parachute
      right: 0, cfg: 1, need: 8, letters: L(5), know: [['floats', ['airy', 'sweet', 'round']]], extra: ['fall', 'spin'],
      make: rnd => Object.assign(under(L(5), shuffle(rnd, ['parachute', ...shuffle(rnd, SETS.spread.slice(1)).slice(0, 4)])), { fall: between(rnd, 4.6, 5.8, 0.1), spin: between(rnd, 1.7, 2.1, 0.1) }),
      more: h => [['speed', 'm/s', K.HEIGHT / h.fall, 2, () => 0.011], ['far', 'm', K.WIND * h.fall, 1, () => 0.3]], needs: { speed: h => [[letterOf(h, 'parachute'), 'drop']], far: h => [[letterOf(h, 'parachute'), 'drop']] },
      own: (h, rows) => { const s = last(rows, letterOf(h, 'parachute'), 'drop'); return { speed: K.HEIGHT / s, far: K.WIND * s }; }, slips: (h, o) => [['speed', 1 / o.speed, 'slip.turned', 0.05], ['far', K.WIND * K.HEIGHT, 'slip.height', 0], ['far', K.WIND * o.speed, 'slip.height', 0.05]]
    },
    seed: { right: 1, cfg: 2, need: 8, letters: L(5), know: [['cots', ['one', 'two', 'none']], ['store', ['endosperm', 'mplumule', 'scutellum']]], make: rnd => under(L(5), [...shuffle(rnd, K.HOME.bean).slice(0, 3), ...shuffle(rnd, K.HOME.maize).slice(0, 2)]) },
    sprout: {
      right: 1, cfg: 0, need: 8, letters: L(4), know: [['bend', ['guards', 'thirsty', 'heavytip']], ['called', ['epigeal', 'hypogeal', 'dormant']]], extra: ['start', 'rate'],
      make: rnd => Object.assign(unlike(rnd, 'sprout', 4, []), { start: between(rnd, 12, 20, 1), rate: between(rnd, 9, 13, 1) }),
      more: h => [['grow', 'mm', K.grows(h, h.P), 1, () => 1]], needs: { grow: () => [['P', 'd6'], ['P', 'd8']] },
      own: (h, rows) => ({ grow: (last(rows, 'P', 'd8') - last(rows, 'P', 'd6')) / 2 }), slips: (h, o) => [['grow', o.grow * 2, 'slip.twodays', 0.3], ['grow', K.tall(h, h.P, 8) / 8, 'slip.day8', 0.2]]
    },
    kinds: { right: 2, cfg: 0, need: 8, letters: L(5), know: [['naked', ['openseeds', 'noseeds', 'noleaves']], ['small', ['nopipes', 'nolight', 'young']]], make: rnd => unlike(rnd, 'kinds', 5, []) },
    partner: { right: 0, cfg: 1, need: 7, letters: L(4), know: [['gives', ['nitrogen', 'sunlight', 'rain']], ['pair', ['fungusalga', 'twoalgae', 'mossfern']]], make: rnd => unlike(rnd, 'partner', 4, []) }
  };
  for (const id in PRACTICALS) { const p = PRACTICALS[id]; p.fields = [['u', p.letters], ['look', K.LOOKS[id]]]; p.name = of => K.name(id, of); p.bench = (h, w, n) => Object.assign({ kind: id, of: h[w.u], look: w.look, n }, Object.fromEntries((p.extra || []).map(k => [k, h[k]]))); }

  const could = (id, u) => (id === 'seed' ? K.HOME[seedOf(u)] : SETS[id]), names = (id, u) => [...new Set(could(id, u).map(PRACTICALS[id].name))];
  // Every question: [id, unit, right number, digits, tolerance] or [id, list, right answer]
  const ask = (id, h) => { const p = PRACTICALS[id]; return [...p.letters.map(u => [u, names(id, u), p.name(h[u])]), ...(p.more ? p.more(h) : []), ...p.know.map(([q, list]) => [q, [...list].sort(), list[0]])]; };
  for (const id in PRACTICALS) PRACTICALS[id].ask = h => ask(id, h);

  // What a letter can still be, after the right rows about it. skip: a look that is left out
  const left = (id, u, rows) => could(id, u).filter(of => good(rows, { u }).every(r => K.fits(id, of, r.w.look, r.read)));
  // null when the notes prove the answer. Otherwise the test that helps most: { k, u, w }
  function proof(id, q, h, rows) {
    const p = PRACTICALS[id], see = (u, look) => ({ k: 'help.look', u, w: 'look.' + look });
    if (p.know.some(([k]) => k === q)) return null;
    if (p.needs && p.needs[q]) { const by = p.needs[q](h); if (typeof by === 'string') return proof(id, by, h, rows); const x = by.find(([u, look]) => !good(rows, { u, look }).length); return x ? see(...x) : null; }
    const name = p.name(h[q]), others = list => list.filter(of => p.name(of) !== name).length, now = left(id, q, rows); if (!others(now)) return null;
    const after = look => { const b = p.bench(h, { u: q, look }, 1); return others(now.filter(of => K.fits(id, of, look, K.reading(b)))); };
    return see(q, K.LOOKS[id].slice().sort((a, b) => after(a) - after(b))[0]);
  }

  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  // A reading that is taken again replaces the older one
  const kept = rows => rows.filter((r, i) => !rows.slice(i + 1).some(x => same([x.w, x.n], [r.w, r.n])));
  function row(id, h, w, n, read) { const b = PRACTICALS[id].bench(h, w, n), truth = K.reading(b); return { w: Object.assign({}, w), n, read, truth, ok: K.near(K.inst(b), read, truth) }; }
  const own = (id, h, rows) => { const p = PRACTICALS[id]; return p.own ? p.own(h, rows) : {}; };
  for (const id in PRACTICALS) { const p = PRACTICALS[id], calc = p.own; p.own = (h, rows) => (calc ? calc(h, rows) : {}); }

  /* exam: { id, h, rows, answers }. Returns one mark for each question: { id, num, unit, digits, truth, got, right, proved, help, know, own }.
     own: the number is wrong, but it follows from what the student wrote down, and a reading in the notes was wrong.  gap: it follows from right readings, but a test is missing.  close: every test is there and right, and the answer is only a little off. */
  function mark(exam) {
    const { id, h, answers } = exam, rows = kept(exam.rows), p = PRACTICALS[id], mine = own(id, h, rows), clean = own(id, h, rows.filter(r => r.ok));
    return ask(id, h).map(([q, a, truth, digits, tol]) => {
      const num = typeof a === 'string', got = answers[q], right = num ? near(Number(got), truth, tol(truth)) : got === truth, help = proof(id, q, h, rows), follows = num && !right && near(Number(got), mine[q], Math.min(tol(truth), digits ? 0.1 : 0.5)), alike = near(clean[q], mine[q], 1e-6);
      return { id: q, num, unit: num ? a : '', digits: num ? digits : 0, truth, got, right, proved: !help, help, know: p.know.some(([k]) => k === q), own: follows && !alike, gap: follows && alike && !!help, close: follows && alike && !help };
    });
  }
  const grade = (exam, marks) => (!marks.every(m => m.right) ? 'not' : !marks.every(m => m.proved) ? 'some' : kept(exam.rows).every(r => r.ok) ? 'all' : 'notes');
  // Mistakes behind a wrong answer. Each is told once. A wrong name gets the signs of the right one: why.<practical>.<name>.
  function slips(exam) {
    const { id, h, answers } = exam, rows = kept(exam.rows), p = PRACTICALS[id], out = new Set(), named = new Set(), marks = mark(exam), wrong = q => marks.some(m => m.id === q && !m.right);
    if (p.slips) p.slips(h, own(id, h, rows)).forEach(([q, v, k, tol]) => { if (wrong(q) && !named.has(q) && near(Number(answers[q]), v, tol)) { out.add(k); named.add(q); } });
    marks.forEach(m => { if (!m.num && !m.right) out.add(p.letters.includes(m.id) ? 'why.' + id + '.' + m.truth : 'slip.' + id + '.' + m.id); });
    // Any other wrong number that does not follow from the notes: say how it is worked out
    marks.forEach(m => { if (m.num && !m.right && !m.own && !m.gap && !named.has(m.id)) out.add('how.' + id); });
    return [...out];
  }

  const api = { PRACTICALS, SETS, could, names, left, seedOf, letterOf, row, same, kept, mark, grade, slips };
  root.FlowersPracticals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
