/* The eleven practicals: what is hidden, what has to be written down, and the marking.
   No page code and no text: messages are returned as keys of strings.json.
   A row of the notebook is { w, n, read, truth, ok }: w the choices, n 1 because the closer look is over, read a number or the key of what was seen.
   A name is proved when the right rows of the notebook rule out every other name. */
(function (root) {
  const K = root.DnaKernel || require('./kernel.js');
  const pick = (rnd, list) => list[Math.floor(rnd() * list.length)], between = (rnd, a, b, step) => Number((a + step * Math.floor(rnd() * ((b - a) / step + 1 - 1e-9))).toFixed(4));
  function shuffle(rnd, list) { const l = list.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; }
  const under = (letters, list) => Object.fromEntries(letters.map((u, i) => [u, list[i]])), near = (a, b, tol) => Math.abs(a - b) <= tol + 1e-9;
  const L = n => ['P', 'Q', 'R', 'S', 'T'].slice(0, n), SETS = Object.fromEntries(Object.keys(K.TAB).map(k => [k, Object.keys(K.TAB[k])]));

  const good = (rows, w) => rows.filter(r => r.ok && Object.keys(w).every(k => r.w[k] === w[k]));
  const last = (rows, u, look) => { const l = rows.filter(r => r.w.u === u && r.w.look === look); return l.length ? l[l.length - 1].read : NaN; };
  const letterOf = (h, of) => Object.keys(h).find(u => /^[P-T]$/.test(u) && h[u] === of);
  const notFirst = (l, x) => (l[0] === x ? l.slice().reverse() : l);
  // n specimens with n different names; first: those that must be there; notP: one that is never the first
  function unlike(rnd, id, n, first, notP) { const l = []; for (const of of [...first, ...shuffle(rnd, SETS[id])]) if (l.length < n && !l.some(x => K.name(id, x) === K.name(id, of))) l.push(of); return under(L(n), notFirst(shuffle(rnd, l), notP)); }
  const NEW = u => [u, 'new'], area = d => Math.PI * d * d / 4, pct = (rows, u) => 100 * last(rows, u, 'new') / (last(rows, u, 'new') + last(rows, u, 'like'));
  const middle = h => K.ORDER[h.k][1], linked = h => ['near', 'middle', 'far'].map(of => letterOf(h, of));

  /* letters: the specimens.  make(rnd): what is hidden.  right, cfg: the right prediction and the right choice in the set-up.
     need: rows before the end can be reached.  know: questions about what every student should know: [id, list], the right one first.
     more(h): other questions: [id, unit, right number, digits, tolerance] or [id, list, right answer].
     extra(u): hidden numbers that the bench needs, as names or as { name on the bench: name in h }.  own(h, rows): the numbers that follow from what the student wrote down.
     needs: for other questions the rows that prove them, or the letter whose name proves them.  slips(h, own): numbers that a common mistake gives: [id, value, key, how near]. */
  const PRACTICALS = {
    thread: { right: 1, cfg: 2, need: 8, letters: L(4), know: [['cold', ['nodissolve', 'killsit', 'paintsit']], ['rna', ['ribonuclease', 'protease', 'cellulase']]], make: rnd => unlike(rnd, 'thread', 4, []) },
    bases: {   // always all four kinds
      right: 0, cfg: 1, need: 8, letters: L(4), know: [['partner', ['T', 'C', 'G']], ['bonds', ['3', '2', '1']]], extra: () => ['a'], make: rnd => Object.assign(unlike(rnd, 'bases', 4, []), { a: between(rnd, 27, 33, 1) }),
      more: h => [['g', '%', 50 - h.a, 0, () => 1]], needs: { g: h => [[letterOf(h, 'dsdna'), 'a']] },
      own: (h, rows) => ({ g: 50 - last(rows, letterOf(h, 'dsdna'), 'a') }), slips: (h, o) => [['g', 2 * o.g, 'slip.both', 0.5], ['g', 50 - o.g, 'slip.samea', 0.5], ['g', 50 + o.g, 'slip.rest', 0.5]]
    },
    gene: { right: 2, cfg: 0, need: 7, letters: L(4), know: [['copyrna', ['GUA', 'GTA', 'CAU']], ['sickle', ['oneletter', 'manyletters', 'avirus']]], extra: () => ['site'], make: rnd => Object.assign(unlike(rnd, 'gene', 4, []), { site: between(rnd, 0, 2, 1) }) },
    match: {   // always one man who fits, and one who fits in all tests but one
      right: 1, cfg: 0, need: 8, letters: L(4), know: [['faster', ['short', 'long', 'equal']], ['chance', ['1000', '30', '10']]], extra: () => ['k'],
      make: rnd => { const m = pick(rnd, ['man2', 'man3', 'man4']); return Object.assign(under(L(4), shuffle(rnd, ['man1', m, ...shuffle(rnd, SETS.match.filter(x => x !== 'man1' && x !== m)).slice(0, 2)])), { k: between(rnd, 0, 5, 1) }); }
    },
    link: {   // always all four pairs of genes. P is a linked pair: for the other one, old and new mixtures are nearly the same number
      right: 2, cfg: 1, need: 8, letters: L(4), know: [['why', ['crossing', 'mutation', 'food']]], extra: () => ['k', 't', 'r1', 'r2', 'r3'],
      make: rnd => Object.assign(under(L(4), notFirst(shuffle(rnd, SETS.link), 'free')), { k: between(rnd, 0, 11, 1), t: between(rnd, 392, 408, 1), r1: between(rnd, 5, 8, 0.5), r2: between(rnd, 16, 20, 0.5), r3: between(rnd, 47, 53, 0.5) }),
      more: h => [['share', '%', 100 * K.mixed(P.link.bench(h, { u: 'P', look: 'new' })) / h.t, 1, () => 0.1], ['mid', ['A', 'B', 'C', 'D'], middle(h)]], needs: { share: () => [['P', 'new'], ['P', 'like']], mid: h => linked(h).map(NEW) },
      own: (h, rows) => ({ share: pct(rows, 'P') }), slips: (h, o) => [['share', 100 - o.share, 'slip.parents', 0.1], ['share', 100 * o.share / (100 - o.share), 'slip.total', 0.1], ['share', o.share * h.t / 100, 'slip.percent', 0.5]]
    },
    finger: {   // five fingers of one hand, with at least three patterns
      right: 0, cfg: 2, need: 10, letters: L(5), know: [['twins', ['alike', 'same', 'unlike']]], extra: u => ({ count: 'c' + u }),
      make: rnd => { const h = under(L(5), shuffle(rnd, [...shuffle(rnd, SETS.finger).slice(0, 3), pick(rnd, SETS.finger), pick(rnd, ['loop', 'whorl'])])); L(5).forEach(u => { h['c' + u] = h[u] === 'arch' ? 0 : between(rnd, 9, 17, 1); }); return h; },
      more: h => [['sum', '', L(5).reduce((s, u) => s + h['c' + u], 0), 0, () => 5]], needs: { sum: () => L(5).map(u => [u, 'ridges']) },
      own: (h, rows) => ({ sum: L(5).reduce((s, u) => s + last(rows, u, 'ridges'), 0) }), slips: (h, o) => [['sum', o.sum / 5, 'slip.average', 1]]
    },
    who: {   // always the bacterium
      right: 1, cfg: 0, need: 8, letters: L(4), know: [['curd', ['bacteria', 'moulds', 'viruses']], ['notliving', ['virus', 'fungus', 'bacterium']]], extra: () => ['len'],
      make: rnd => Object.assign(unlike(rnd, 'who', 4, ['rods']), { len: between(rnd, 16, 30, 1) }),
      more: h => [['size', 'µm', h.len / 10, 1, () => 0.1]], needs: { size: h => [[letterOf(h, 'rods'), 'image']] },
      own: (h, rows) => ({ size: last(rows, letterOf(h, 'rods'), 'image') / 10 }), slips: (h, o) => [['size', o.size * 10, 'slip.mm', 0.5], ['size', o.size / 1000, 'slip.micro', 0.0005], ['size', o.size * 100000, 'slip.times', 5000]]
    },
    gram: { right: 2, cfg: 1, need: 10, letters: L(5), know: [['order', ['vias', 'svia', 'vsai']], ['toolong', ['pinkpos', 'purpleneg', 'nocolour']]], make: rnd => unlike(rnd, 'gram', 5, []) },
    plate: {   // always the pond water
      right: 0, cfg: 2, need: 8, letters: L(4), know: [['control', ['compare', 'spare', 'feed']], ['colony', ['fromone', 'fromdust', 'oneisone']]], extra: () => ['m'],
      make: rnd => Object.assign(unlike(rnd, 'plate', 4, ['pond']), { m: between(rnd, 10, 18, 1) }),
      more: h => [['perml', '', h.m * 400, 0, () => 400]], needs: { perml: h => [[letterOf(h, 'pond'), 'quarter']] },
      own: (h, rows) => ({ perml: last(rows, letterOf(h, 'pond'), 'quarter') * 400 }), slips: (h, o) => [['perml', o.perml / 4, 'slip.quarter', 5], ['perml', o.perml / 10, 'slip.dilute', 5], ['perml', o.perml / 100, 'slip.plate', 2], ['perml', o.perml / 400, 'slip.plate', 1]]
    },
    disc: {   // P always makes a clear circle, because its area is asked for
      right: 0, cfg: 0, need: 8, letters: L(4), know: [['cold', ['novirus', 'yesfast', 'yeshigh']], ['often', ['selects', 'learn', 'weaker']]], extra: () => ['d1', 'd2', 'd3', 'd4'],
      make: rnd => Object.assign(unlike(rnd, 'disc', 4, [], 'useless'), { d1: between(rnd, 20, 28, 1), d2: between(rnd, 20, 28, 1), d3: between(rnd, 10, 13, 1), d4: between(rnd, 20, 28, 1) }),
      more: h => [['area', 'mm²', area(K.wide(P.disc.bench(h, { u: 'P', look: 'across' }))), 0, t => { const d = Math.sqrt(4 * t / Math.PI); return area(d + 1) - t + 1; }]], needs: { area: () => [['P', 'across']] },
      own: (h, rows) => ({ area: area(last(rows, 'P', 'across')) }), slips: (h, o) => { const d = Math.sqrt(4 * o.area / Math.PI); return [['area', 4 * o.area, 'slip.radius', 4], ['area', Math.PI * d, 'slip.around', 1]]; }
    },
    keep: {   // always the open jar
      right: 1, cfg: 2, need: 10, letters: L(4), know: [['boiling', ['spores', 'allgone', 'more']], ['fridge', ['slower', 'killed', 'nothing']]], extra: () => ['times'],
      make: rnd => Object.assign(unlike(rnd, 'keep', 4, ['open']), { times: between(rnd, 3, 6, 1) }),
      more: h => [['double', 'min', 120 / h.times, 0, () => 1]], needs: { double: h => [[letterOf(h, 'open'), 'n0'], [letterOf(h, 'open'), 'n2']] },
      own: (h, rows) => { const u = letterOf(h, 'open'), n = Math.log(last(rows, u, 'n2') / last(rows, u, 'n0')) / Math.LN2; return { double: n > 0 ? 120 / n : NaN }; },
      slips: (h, o) => [['double', 120 / Math.pow(2, 120 / o.double), 'slip.ratio', 0.6], ['double', 120 / o.double, 'slip.howoften', 0.1]]
    }
  };
  const P = PRACTICALS;
  for (const id in PRACTICALS) { const p = PRACTICALS[id]; p.fields = [['u', p.letters], ['look', K.LOOKS[id]]]; p.name = of => K.name(id, of); p.bench = (h, w, n) => Object.assign({ kind: id, of: h[w.u], look: w.look, n }, (x => (Array.isArray(x) ? Object.fromEntries(x.map(k => [k, h[k]])) : Object.fromEntries(Object.keys(x).map(k => [k, h[x[k]]]))))(p.extra ? p.extra(w.u) : [])); }

  const could = id => SETS[id], names = (id, u) => [...new Set(could(id, u).map(PRACTICALS[id].name))];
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

  const api = { PRACTICALS, SETS, could, names, left, letterOf, row, same, kept, mark, grade, slips };
  root.DnaPracticals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
