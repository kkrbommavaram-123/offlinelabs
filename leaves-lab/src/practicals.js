/* The five practicals: what is hidden, what has to be written down, and the marking.
   No page code and no text: messages are returned as keys of strings.json.
   A row of the notebook is { w, n, read, truth, ok }: w the choices, n 1 because the closer look is over, read a number or the key of what was seen.
   A name is proved when the right rows of the notebook rule out every other name. */
(function (root) {
  const K = root.LeavesKernel || require('./kernel.js');
  const pick = (rnd, list) => list[Math.floor(rnd() * list.length)], between = (rnd, a, b, step) => Number((a + step * Math.floor(rnd() * ((b - a) / step + 1 - 1e-9))).toFixed(4));
  function shuffle(rnd, list) { const l = list.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; }
  const under = (letters, list) => Object.fromEntries(letters.map((u, i) => [u, list[i]])), near = (a, b, tol) => Math.abs(a - b) <= tol + 1e-9;
  const L = n => ['P', 'Q', 'R', 'S', 'T'].slice(0, n), SETS = Object.fromEntries(Object.keys(K.TAB).map(k => [k, Object.keys(K.TAB[k])]));

  const good = (rows, w) => rows.filter(r => r.ok && Object.keys(w).every(k => r.w[k] === w[k]));
  const last = (rows, u, look) => { const l = rows.filter(r => r.w.u === u && r.w.look === look); return l.length ? l[l.length - 1].read : NaN; };
  const letterOf = (h, of) => Object.keys(h).find(u => /^[P-T]$/.test(u) && h[u] === of);
  // n specimens with n different names; first: those that must be there
  function unlike(rnd, id, n, first) { const l = []; for (const of of [...first, ...shuffle(rnd, SETS[id])]) if (l.length < n && !l.some(x => K.name(id, x) === K.name(id, of))) l.push(of); return under(L(n), shuffle(rnd, l)); }
  const unlikeAll = (rnd, id) => under(L(SETS[id].length), shuffle(rnd, SETS[id]));   // every specimen, in any order
  // loss: the three readings of one bunch, and what they give
  const TRIO = u => K.LOOKS.loss.map(look => [u, look]), lost = (rows, u) => K.rateOf(...K.LOOKS.loss.map(look => last(rows, u, look)));
  const most = h => letterOf(h, 'lily'), least = h => letterOf(h, 'oleander'), airy = h => letterOf(h, 'hyacinth'), rate = (h, u) => K.rate(P.loss.bench(h, { u, look: 'end' }));

  /* letters: the specimens.  make(rnd): what is hidden.  right, cfg: the right prediction and the right choice in the set-up.
     need: rows before the end can be reached.  know: questions about what every student should know: [id, list], the right one first.
     more(h): other questions: [id, unit, right number, digits, tolerance] or [id, list, right answer].
     extra: names of the hidden numbers that the bench needs.  own(h, rows): the numbers that follow from what the student wrote down.
     needs: for other questions the rows that prove them, or the letter whose name proves them.  slips(h, own): numbers that a common mistake gives: [id, value, key, how near]. */
  const PRACTICALS = {
    place: { right: 1, cfg: 2, need: 10, letters: L(5), know: [['breath', ['airin', 'lightin', 'saltin']], ['food', ['greenstem', 'thespines', 'theroots']]], make: rnd => unlike(rnd, 'place', 5, []) },
    cut: { right: 0, cfg: 1, need: 10, letters: L(5), know: [['pit', ['moistair', 'drinksrain', 'morelight']], ['nopores', ['allover', 'sleeps', 'viaroots']]], make: rnd => unlike(rnd, 'cut', 5, []) },
    pores: {   // always the floating leaf
      right: 2, cfg: 0, need: 8, letters: L(4), know: [['ontop', ['meetsair', 'catchrain', 'nearsun']], ['below', ['cooler', 'nearsoil', 'heavier']]], extra: ['up', 'low', 'pit'],
      make: rnd => Object.assign(unlike(rnd, 'pores', 4, ['lily']), { up: between(rnd, 12, 18, 1), low: between(rnd, 13, 16, 1), pit: between(rnd, 6, 8, 1) }),
      more: h => [['dense', '', h.up / K.FIELD, 0, () => 1 / K.FIELD]], needs: { dense: h => [[letterOf(h, 'lily'), 'top']] },
      own: (h, rows) => ({ dense: last(rows, letterOf(h, 'lily'), 'top') / K.FIELD }), slips: (h, o) => { const n = o.dense * K.FIELD; return [['dense', n, 'slip.square', 0.5], ['dense', n * K.FIELD, 'slip.multiplied', 0.05], ['dense', n * 2, 'slip.point', 0.5]]; }
    },
    air: {   // always all four stalks. The share is asked for the piece with the most air: a piece of a land plant weighs about as many g as it has cm³, so there a division by its mass would come out right
      right: 1, cfg: 2, need: 9, letters: L(4), know: [['good', ['lightair', 'keepswarm', 'keepsfood']]], extra: ['v1', 'v2', 'v3', 'v4'],
      make: rnd => Object.assign(unlikeAll(rnd, 'air'), { v1: between(rnd, 56, 64, 1), v2: between(rnd, 46, 50, 1), v3: between(rnd, 3, 7, 1), v4: between(rnd, 9, 13, 1) }),
      more: h => [['mostair', L(4), airy(h)], ['share', '%', K.share(P.air.bench(h, { u: airy(h), look: 'm1' })), 0, () => 1]], needs: Object.fromEntries(['mostair', 'share'].map(q => [q, () => L(4).flatMap(u => [[u, 'm0'], [u, 'm1']])])),
      own: (h, rows) => ({ share: 100 * (last(rows, airy(h), 'm1') - last(rows, airy(h), 'm0')) / K.PIECE }),
      slips: (h, o) => { const m0 = K.number(P.air.bench(h, { u: airy(h), look: 'm0' })), gas = o.share * K.PIECE / 100; return [['share', gas, 'slip.gain', 0.06], ['share', 100 * gas / m0, 'slip.bymass', 0.6], ['share', 100 - o.share, 'slip.solid', 0.6], ...['v2', 'v3', 'v4'].map(k => ['share', h[k], 'slip.air.mostair', 0.6])]; }
    },
    loss: {   // always all three bunches
      right: 1, cfg: 0, need: 9, letters: L(3), know: [['night', ['atnight', 'atnoon', 'neveropen']], ['slower', ['closing', 'growing', 'getsheavy']]], extra: ['s1', 's2', 's3', 'r1', 'r2', 'r3'],
      make: rnd => Object.assign(unlikeAll(rnd, 'loss'), { s1: between(rnd, 80, 110, 1), s2: between(rnd, 340, 400, 1), s3: between(rnd, 230, 290, 1), r1: between(rnd, 2.6, 3.2, 0.05), r2: between(rnd, 1.1, 1.4, 0.05), r3: between(rnd, 0.12, 0.2, 0.01) }),
      more: h => [['rate', 'mg', rate(h, 'P'), 2, t => Math.max(0.006, 0.01 * t)], ['times', '', rate(h, most(h)) / rate(h, least(h)), 0, t => 0.08 * t]],
      needs: Object.assign(Object.fromEntries(L(3).map(u => [u, () => L(3).flatMap(TRIO)])), { rate: () => TRIO('P'), times: h => [...TRIO(most(h)), ...TRIO(least(h))] }),
      own: (h, rows) => ({ rate: lost(rows, 'P'), times: lost(rows, most(h)) / lost(rows, least(h)) }),
      slips: (h, o) => { const m = u => K.start(P.loss.bench(h, { u, look: 'end' })) - K.end(P.loss.bench(h, { u, look: 'end' })), s = K.area(P.loss.bench(h, { u: 'P', look: 'end' })), r = o.rate; return [['rate', 5 * r, 'slip.hours', Math.max(0.0055, 0.02 * r)], ['rate', r / 1000, 'slip.milli', 0.02 * r / 1000], ['rate', r * s / 1000, 'slip.perarea', 0.0055], ['rate', r * s * 5 / 1000, 'slip.perarea', 0.006], ['rate', r * s, 'slip.perarea', 0.02 * r * s], ['rate', r * s * 5, 'slip.perarea', 0.1 * r * s], ['times', rate(h, most(h)).toFixed(1) / rate(h, least(h)).toFixed(1), 'slip.digits', 0.51], ['times', m(most(h)) / m(least(h)), 'slip.grams', 0.6], ['times', 1 / o.times, 'slip.turned', 0.01]]; }
    }
  };
  const P = PRACTICALS;
  for (const id in PRACTICALS) { const p = PRACTICALS[id]; p.fields = [['u', p.letters], ['look', K.LOOKS[id]]]; p.name = of => K.name(id, of); p.bench = (h, w, n) => Object.assign({ kind: id, of: h[w.u], look: w.look, n }, Object.fromEntries((p.extra || []).map(k => [k, h[k]]))); }

  const could = id => SETS[id], names = id => [...new Set(could(id).map(PRACTICALS[id].name))];
  // Every question: [id, unit, right number, digits, tolerance] or [id, list, right answer]
  const ask = (id, h) => { const p = PRACTICALS[id]; return [...p.letters.map(u => [u, names(id), p.name(h[u])]), ...(p.more ? p.more(h) : []), ...p.know.map(([q, list]) => [q, [...list].sort(), list[0]])]; };
  for (const id in PRACTICALS) PRACTICALS[id].ask = h => ask(id, h);

  // What a letter can still be, after the right rows about it
  const left = (id, u, rows) => could(id).filter(of => good(rows, { u }).every(r => K.fits(id, of, r.w.look, r.read)));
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
    marks.forEach(m => { if (m.num && !m.right && !m.own && !m.gap && !named.has(m.id)) out.add(m.id === 'times' ? 'slip.grams' : 'how.' + id); });
    return [...out];
  }

  const api = { PRACTICALS, SETS, could, names, left, letterOf, row, same, kept, mark, grade, slips };
  root.LeavesPracticals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
