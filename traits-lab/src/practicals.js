/* The five practicals: what is hidden, what has to be written down, and the marking.
   No page code and no text: messages are returned as keys of strings.json.
   A row of the notebook is { w, n, read, truth, ok }: w the choices, n 1, read a number or the key of what was seen.
   An answer counts as proved only when the notes hold the right readings that it needs. */
(function (root) {
  const K = root.TraitsKernel || require('./kernel.js');
  const pick = (rnd, list) => list[Math.floor(rnd() * list.length)], between = (rnd, a, b) => a + Math.floor(rnd() * (b - a + 1)), sum = l => l.reduce((a, b) => a + b, 0);
  const abs = tol => () => tol, near = (a, b, tol) => Math.abs(a - b) <= tol + 1e-9;
  const TRAYS = [1, 2, 3, 4], BANDS = [0, 1, 2, 3, 4, 5, 6], GROUPS = ['O', 'A', 'B', 'AB'];
  const good = (rows, f, v) => rows.some(r => r.ok && r.w[f] === v), last = (rows, f, v) => { const l = rows.filter(r => r.w[f] === v); return l.length ? l[l.length - 1].read : NaN; };
  const lacks = (rows, f, list) => list.find(v => !good(rows, f, v));   // the first test in this list that is not in the notes yet
  const until = (f, ok) => { for (;;) { const x = f(); if (ok(x)) return x; } };

  /* kind: the bench.  fields: what the student chooses.  bench(h, w, n): what then lies on it.  right, cfg: the right prediction and the right choice in the set-up.
     need: rows before the end can be reached.  ask(h): [id, unit, right number, digits, tolerance] or [id, list, right answer].  know: questions that no reading can answer.
     own(h, rows): the numbers that follow from what the student wrote down.  proof(q, h, rows): null when the notes prove the answer, otherwise what to do: { k, ...words }.
     slips(h, rows, own): numbers that a common mistake gives: [id, value, key, how near]. */
  const PRACTICALS = {
    peas: {
      kind: 'cross', right: 1, cfg: 0, need: 6, know: ['exact'], fields: [['tray', [...TRAYS, 'P', 'Q']]],
      // f2: green seeds on each tray of the second generation.  half: green seeds after the cross with yy, when the plant is Yy
      make: rnd => ({ f2: until(() => TRAYS.map(() => between(rnd, 6, 14)), l => sum(l) >= 35 && sum(l) <= 45), P: pick(rnd, ['YY', 'Yy']), Q: pick(rnd, ['YY', 'Yy']), half: { P: between(rnd, 15, 25), Q: between(rnd, 15, 25) }, seed: between(rnd, 1, 9999) }),
      bench(h, w) { const t = w.tray, back = t === 'P' || t === 'Q'; return { kind: 'cross', trait: 'colour', a: back ? h[t] : 'Yy', b: back ? 'yy' : 'Yy', green: back ? (h[t] === 'Yy' ? h.half[t] : 0) : h.f2[t - 1], seed: h.seed + (back ? t.charCodeAt(0) : t), name: back ? t : '' }; },
      ask: h => { const g = sum(h.f2); return [['ratio', '', (160 - g) / g, 1, abs(0.06)], ['near', ['r11', 'r31', 'r91'], 'r31'], ['strong', ['yellow', 'green', 'both'], 'yellow'], ['P', K.PAIRS.colour, h.P], ['Q', K.PAIRS.colour, h.Q], ['exact', ['chance', 'sick', 'few'], 'chance']]; },
      own(h, rows) { const g = sum(TRAYS.map(t => last(rows, 'tray', t))); return { ratio: (160 - g) / g }; },
      proof(q, h, rows) { if (q === 'exact') return null; const w = lacks(rows, 'tray', { P: ['P'], Q: ['Q'], strong: [TRAYS.find(t => good(rows, 'tray', t)) || 1] }[q] || TRAYS); return w == null ? null : { k: 'help.tray', u: w }; },
      slips: (h, rows, o) => [['ratio', 1 / o.ratio, 'slip.turned', 0.03], ['ratio', 1 + o.ratio, 'slip.whole', 0.06]]
    },
    two: {
      kind: 'dish', right: 2, cfg: 1, need: 4, know: ['alone'], fields: [['dish', K.DISHES]],
      // first: the two pure plants at the start. same: round yellow and wrinkled green;  other: round green and wrinkled yellow
      make: rnd => ({ first: pick(rnd, ['same', 'other']), count: until(() => { const c = { RY: 0, Ry: between(rnd, 26, 34), rY: between(rnd, 26, 34), ry: between(rnd, 7, 13) }; c.RY = K.SEEDS - c.Ry - c.rY - c.ry; return c; }, c => [c.rY + c.ry, c.Ry + c.ry].every(n => n >= 35 && n <= 45)) }),
      bench: (h, w) => ({ kind: 'dish', from: 'f1', count: h.count, dish: w.dish, first: h.first }),
      ask: h => { const c = h.count; return [['shape', '', (c.RY + c.Ry) / (c.rY + c.ry), 1, abs(0.06)], ['colour', '', (c.RY + c.rY) / (c.Ry + c.ry), 1, abs(0.06)], ['fits', ['r31', 'r1111', 'r9331'], 'r9331'], ['new', ['newcross', 'newpure', 'newnone'], h.first === 'same' ? 'newcross' : 'newpure'], ['alone', ['alone', 'tied', 'onegene'], 'alone']]; },
      own(h, rows) { const c = Object.fromEntries(K.DISHES.map(d => [d, last(rows, 'dish', d)])); return { shape: (c.RY + c.Ry) / (c.rY + c.ry), colour: (c.RY + c.rY) / (c.Ry + c.ry) }; },
      proof(q, h, rows) { if (q === 'alone') return null; const d = lacks(rows, 'dish', q === 'new' ? (h.first === 'same' ? ['Ry', 'rY'] : ['RY', 'ry']) : K.DISHES); return d ? { k: 'help.dish', w: 'dish.' + d } : null; },
      slips: (h, rows, o) => ['shape', 'colour'].flatMap(q => [[q, 1 / o[q], 'slip.turned', 0.03], [q, 1 + o[q], 'slip.whole', 0.06]])
    },
    family: {
      kind: 'family', right: 2, cfg: 0, need: 11, know: ['pair', 'men'], graph: true, fields: [['who', K.PEOPLE]],
      make: rnd => ({ way: pick(rnd, K.WAYS), seed: between(rnd, 1, 9999) }),
      bench: (h, w) => ({ kind: 'family', way: h.way, people: K.family(h.way, h.seed), who: w.who }),
      ask(h) { const f = K.family(h.way, h.seed), g = f.II2.g; return [['way', K.WAYS, h.way], ['genes', ['two', 'one', 'none'], (h.way === 'dominant' ? { AA: 'two', Aa: 'one', aa: 'none' } : { aa: 'two', Aa: 'one', AA: 'none' })[g]], ['chance', '%', K.chance(h.way, f, 'II1', 'II2'), 0, abs(0)], ['pair', ['couple', 'twins', 'parent'], 'couple'], ['men', ['onex', 'light', 'weak'], 'onex']]; },
      own: () => ({}),
      proof(q, h, rows) { if (q === 'pair' || q === 'men') return null; const p = lacks(rows, 'who', K.PEOPLE); return p ? { k: 'help.person', u: K.name(p) } : null; },
      slips: h => (h.way === 'xlinked' ? [['chance', 50, 'slip.sons', 0]] : [])
    },
    heights: {
      kind: 'class', right: 1, cfg: 2, need: 9, know: ['why'], graph: true, fields: [['see', ['short', 'tall', ...BANDS]]],
      make: rnd => ({ base: pick(rnd, [125, 130, 135]), hump: between(rnd, 0, K.HUMPS.length - 1), seed: between(rnd, 1, 9999) }),
      bench: (h, w) => ({ kind: 'class', feature: 'height', base: h.base, list: K.heights(h.base, h.hump, h.seed), see: w.see }),
      ask: h => { const l = K.heights(h.base, h.hump, h.seed), n = Math.max(...K.HUMPS[h.hump]); return [['most', BANDS.map(i => String(h.base + K.WIDE * i)), String(h.base + K.WIDE * K.HUMPS[h.hump].indexOf(n))], ['share', '%', 100 * n / K.CLASS, 0, abs(0)], ['range', 'cm', Math.max(...l) - Math.min(...l), 0, abs(1)], ['shape', ['hump', 'flat', 'apart'], 'hump'], ['why', ['genes', 'food', 'mixed'], 'mixed']]; },
      own: (h, rows) => ({ share: 100 * Math.max(...BANDS.map(i => last(rows, 'see', i))) / K.CLASS, range: last(rows, 'see', 'tall') - last(rows, 'see', 'short') }),
      proof(q, h, rows) { if (q === 'why') return null; const v = lacks(rows, 'see', q === 'range' ? ['short', 'tall'] : BANDS); return v == null ? null : typeof v === 'string' ? { k: 'help.' + v } : { k: 'help.band', n: K.band(h.base, v) }; },
      slips: (h, rows, o) => [['share', o.share / 4, 'slip.count', 0]]
    },
    kinds: {
      kind: 'class', right: 1, cfg: 2, need: 8, know: ['graph', 'food'], fields: [['see', ['small', 'large', ...GROUPS, 'can', 'not']]],
      make(rnd) { const AB = between(rnd, 1, 3), O = between(rnd, 8, 12), A = between(rnd, 5, 7); return { blood: { O, A, B: K.CLASS - AB - O - A, AB }, can: between(rnd, 15, 20), seed: between(rnd, 1, 9999) }; },
      bench(h, w) { const see = w.see, feature = see === 'small' || see === 'large' ? 'hand' : see === 'can' || see === 'not' ? 'tongue' : 'blood', deal = o => K.mixed(Object.keys(o).flatMap(k => Array(o[k]).fill(k)), K.random(h.seed)); return Object.assign({ kind: 'class', feature, see }, feature === 'hand' ? { list: K.spans(h.seed) } : { cards: deal(feature === 'blood' ? h.blood : { can: h.can, not: K.CLASS - h.can }) }); },
      ask(h) { const l = K.spans(h.seed), kinds = ['smooth', 'groups', 'same']; return [['range', 'cm', Math.max(...l) - Math.min(...l), 1, abs(0.21)], ['share', '%', 100 * h.blood.O / K.CLASS, 0, abs(0)], ['hand', kinds, 'smooth'], ['blood', kinds, 'groups'], ['tongue', kinds, 'groups'], ['graph', ['gaps', 'touch', 'line'], 'gaps'], ['food', ['span', 'type', 'neither'], 'span']]; },
      own: (h, rows) => ({ share: 100 * last(rows, 'see', 'O') / K.CLASS, range: last(rows, 'see', 'large') - last(rows, 'see', 'small') }),
      proof(q, h, rows) { if (q === 'graph' || q === 'food') return null; const v = lacks(rows, 'see', { range: ['small', 'large'], hand: ['small', 'large'], share: ['O'], blood: GROUPS, tongue: ['can', 'not'] }[q]); return v ? (GROUPS.includes(v) ? { k: 'help.blood', u: v } : { k: 'help.' + v }) : null; },
      slips: (h, rows, o) => [['share', o.share / 4, 'slip.count', 0]]
    }
  };
  // The bars of the graph, from left to right: [where the bar starts in cm, pupils]
  const points = (id, rows, h) => BANDS.map(i => [h.base + K.WIDE * i, last(rows, 'see', i)]);

  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  // A reading that is taken again replaces the older one
  const kept = rows => rows.filter((r, i) => !rows.slice(i + 1).some(x => same([x.w, x.n], [r.w, r.n])));
  function row(id, h, w, n, read) { const b = PRACTICALS[id].bench(h, w, n), truth = K.reading(b); return { w: Object.assign({}, w), n, read, truth, ok: truth != null && K.near(K.inst(b), read, truth) }; }

  /* exam: { id, h, rows, answers }. Returns one mark for each question: { id, num, unit, digits, truth, got, right, proved, help, know, own, gap }.
     own: the number is wrong, but it follows from what the student wrote down, and a reading in the notes was wrong. */
  function mark(exam) {
    const { id, h, answers } = exam, rows = kept(exam.rows), p = PRACTICALS[id], own = p.own(h, rows);
    return p.ask(h).map(([q, a, truth, digits, tol]) => {
      const num = typeof a === 'string', got = answers[q], right = num ? near(Number(got), truth, tol()) : got === truth, help = p.proof(q, h, rows);
      return { id: q, num, unit: num ? a : '', digits: num ? digits : 0, truth, got, right, proved: !help, help, know: !!p.know && p.know.includes(q), own: num && !right && near(Number(got), own[q], Math.min(Math.max(tol(), 0.06), 0.3)) };
    });
  }
  const grade = (exam, marks) => (!marks.every(m => m.right) ? 'not' : !marks.every(m => m.proved) ? 'some' : kept(exam.rows).every(r => r.ok) ? 'all' : 'notes');
  // Mistakes behind a wrong answer. Each is told once. A wrong choice always has its reason: slip.<practical>.<question>, or slip.plant for the plants P and Q.
  function slips(exam) {
    const { id, h, answers } = exam, rows = kept(exam.rows), p = PRACTICALS[id], out = new Set(), named = new Set(), marks = mark(exam), wrong = q => marks.some(m => m.id === q && !m.right);
    p.slips(h, rows, p.own(h, rows)).forEach(([q, v, k, tol]) => { if (wrong(q) && !named.has(q) && near(Number(answers[q]), v, tol)) { out.add(k); named.add(q); } });
    marks.forEach(m => { if (!m.num && !m.right) out.add(/^[PQ]$/.test(m.id) ? 'slip.plant' : 'slip.' + id + '.' + m.id); });
    // Any other wrong number that does not follow from the notes: say how it is worked out
    marks.forEach(m => { if (m.num && !m.right && !m.own && !named.has(m.id)) out.add('how.' + id + '.' + m.id); });
    return [...out];
  }

  const api = { PRACTICALS, TRAYS, BANDS, GROUPS, row, same, kept, points, mark, grade, slips };
  root.TraitsPracticals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
