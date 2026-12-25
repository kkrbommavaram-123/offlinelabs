/* The nine practicals: what is hidden, what has to be written down, and the marking.
   No page code and no text: messages are returned as keys of strings.json.
   A row of the notebook is { w, n, read, truth, ok }: w the choices, n 1 because the waiting is over, read a number or the key of what was seen.
   An answer counts as proved only when the notes hold the right readings that it needs. */
(function (root) {
  const K = root.BodyKernel || require('./kernel.js');
  const pick = (rnd, list) => list[Math.floor(rnd() * list.length)], between = (rnd, a, b, step) => Number((a + step * Math.floor(rnd() * ((b - a) / step + 1 + 1e-9))).toFixed(4));
  function shuffle(rnd, list) { const l = list.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; }
  const under = (letters, list) => Object.fromEntries([...letters].map((u, i) => [u, list[i]]));
  const abs = tol => () => tol, near = (a, b, tol) => Math.abs(a - b) <= tol + 1e-9, sum = l => l.reduce((a, b) => a + b, 0);
  const PQR = ['P', 'Q', 'R'], PQRS = ['P', 'Q', 'R', 'S'], WHEN = ['rest', 0, 1, 2, 3, 4, 5, 6, 7], BREATHS = [2, 4, 6, 8, 10, 12], DOES = ['rest', 'walk', 'run'], TRIES = [1, 2, 3, 4, 5], CARDS = [6, 8, 10, 12], APART = [1, 2, 3, 4, 6, 8, 10, 12, 20, 30, 35, 40, 45];
  const MM = 17;   // mm from the middle of the lens to the back of the eye
  const SPREAD = [[-2.5, -1, 0, 1, 2.5], [-3, -0.5, 0.5, 1, 2], [-1.5, -1, 0, 0.5, 2], [-2, -1.5, 0.5, 1, 2]];   // five tries around their mean
  const fits = (r, w) => Object.keys(w).every(k => r.w[k] === w[k]), good = (rows, w) => rows.filter(r => r.ok && fits(r, w));
  const last = (rows, w) => { const l = rows.filter(r => fits(r, w)); return l.length ? l[l.length - 1].read : NaN; };
  // The first test in this list that is not in the notes yet
  const lacks = (rows, list) => list.find(w => !good(rows, w).length);
  const lower = v => APART[APART.indexOf(v) - 1];

  /* kind: the bench.  fields: what the student chooses.  bench(h, w, n): what then stands on it.  right, cfg: the right prediction and the right choice in the set-up.
     need: rows before the end can be reached.  ask(h): [id, unit, right number, digits, tolerance] or [id, list, right answer].  know: questions that no reading can answer.
     own(h, rows): the numbers that follow from what the student wrote down.  proof(q, h, rows): null when the notes prove the answer, otherwise what to do: { k, ...words }.
     slips(h, rows, own): numbers that a common mistake gives: [id, value, key, how near]. */
  const PRACTICALS = {
    pulse: {
      kind: 'pulse', right: 1, cfg: 0, need: 7, know: ['why', 'short'], graph: { wide: 7, step: 1, big: 1, tick: 10, x: 'min', y: '' }, fields: [['when', WHEN]],
      make: rnd => ({ rest: between(rnd, 16, 20, 1), top: between(rnd, 32, 38, 1), back: between(rnd, 4, 6, 1) }),
      bench: (h, w, n) => ({ kind: 'pulse', when: w.when, rest: h.rest, top: h.top, back: h.back, n }),
      ask: h => [['rest', '/min', 4 * h.rest, 0, abs(0)], ['after', '/min', 4 * h.top, 0, abs(0)], ['back', 'min', h.back, 0, abs(0)], ['why', ['muscles', 'sweat', 'tired'], 'muscles'], ['short', ['falls', 'bored', 'numb'], 'falls']],
      own(h, rows) { const calm = last(rows, { when: 'rest' }), on = WHEN.slice(1).find(m => last(rows, { when: m }) <= calm); return { rest: 4 * calm, after: 4 * last(rows, { when: 0 }), back: on == null ? NaN : on }; },
      proof(q, h, rows) {
        if (q === 'why' || q === 'short') return null; const w = lacks(rows, { rest: ['rest'], after: [0], back: ['rest', h.back - 1, h.back] }[q].map(when => ({ when })));
        return !w ? null : w.when === 'rest' ? { k: 'help.rest' } : w.when ? { k: 'help.min', n: w.when } : { k: 'help.after' };
      },
      slips: (h, rows, o) => [['rest', o.rest / 4, 'slip.four', 0], ['after', o.after / 4, 'slip.four', 0]]
    },
    air: {
      kind: 'air', right: 1, cfg: 0, need: 6, know: ['gas', 'fresh'], fields: [['flask', ['P', 'Q']], ['breaths', BREATHS]], make: rnd => ({ out: pick(rnd, ['P', 'Q']), m: pick(rnd, [6, 8, 10]) }),
      bench: (h, w, n) => ({ kind: 'air', flask: w.flask, breaths: w.breaths, out: h.out, m: h.m, n }),
      ask: h => [['out', ['P', 'Q'], h.out], ['milky', '', h.m, 0, abs(0)], ['gas', ['co2', 'oxygen', 'steam'], 'co2'], ['fresh', ['little', 'none', 'cold'], 'little']],
      own(h, rows) { const l = rows.filter(r => r.read === 'milky').map(r => r.w.breaths); return { milky: l.length ? Math.min(...l) : NaN }; },
      proof(q, h, rows) {
        if (q === 'gas' || q === 'fresh') return null; if (q === 'out') return good(rows, { flask: h.out }).some(r => r.read !== 'clear') ? null : { k: 'help.flasks' };
        const w = lacks(rows, [h.m - 2, h.m].map(breaths => ({ flask: h.out, breaths }))); return w ? { k: 'help.breaths', n: w.breaths } : null;
      },
      slips: h => [['milky', Math.ceil(h.m / 4) * 2, 'slip.cloudy', 0]]
    },
    breath: {
      kind: 'breath', right: 2, cfg: 0, need: 6, know: ['calm'], fields: [['when', DOES], ['what', ['count', 'depth']]],
      make: rnd => ({ c: { rest: between(rnd, 6, 8, 1), walk: between(rnd, 9, 12, 1), run: between(rnd, 14, 18, 1) }, d: { rest: between(rnd, 0.4, 0.6, 0.1), walk: between(rnd, 0.8, 1.2, 0.1), run: between(rnd, 1.5, 2.2, 0.1) } }),
      bench: (h, w, n) => ({ kind: 'breath', when: w.when, what: w.what, c: h.c, d: h.d, n }),
      ask: h => [['rate', '/min', 2 * h.c.rest, 0, abs(0)], ['calm1', 'L/min', 2 * h.c.rest * h.d.rest, 1, abs(0.8)], ['run1', 'L/min', 2 * h.c.run * h.d.run, 0, abs(2)], ['change', ['both', 'often', 'deep'], 'both'], ['calm', ['repay', 'cool', 'empty'], 'repay']],
      own(h, rows) { const v = (when, what) => last(rows, { when, what }); return { rate: 2 * v('rest', 'count'), calm1: 2 * v('rest', 'count') * v('rest', 'depth'), run1: 2 * v('run', 'count') * v('run', 'depth') }; },
      proof(q, h, rows) {
        if (q === 'calm') return null; const list = { rate: [['rest', 'count']], calm1: [['rest', 'count'], ['rest', 'depth']], run1: [['run', 'count'], ['run', 'depth']], change: DOES.flatMap(d => [[d, 'count'], [d, 'depth']]) }[q];
        const w = lacks(rows, list.map(([when, what]) => ({ when, what }))); return w ? { k: 'help.' + w.what, w: 'when.' + w.when } : null;
      },
      slips: (h, rows, o) => [['rate', o.rate / 2, 'slip.half', 0], ['calm1', o.calm1 / 2, 'slip.half', 0.15], ['run1', o.run1 / 2, 'slip.half', 0.6]]
    },
    jar: {
      kind: 'jar', right: 0, cfg: 1, need: 5, know: ['sheet', 'air'], fields: [['jar', PQR], ['part', ['balloons', 'tube']]], make: rnd => under('PQR', shuffle(rnd, K.JARS)),
      bench: (h, w, n) => ({ kind: 'jar', type: h[w.jar], part: w.part, push: 'down', n }),
      ask: h => [...PQR.map(u => [u, K.JARS, h[u]]), ['sheet', ['muscle', 'ribs', 'skin'], 'muscle'], ['air', ['lower', 'sucked', 'warm'], 'lower']], own: () => ({}),
      // Balloons that fill tell the airtight jar. The other two look alike until the bent tube is read.
      proof(q, h, rows) { if (q === 'sheet' || q === 'air') return null; const list = h[q] === 'tight' ? ['balloons', 'tube'] : ['tube']; return list.some(part => good(rows, { jar: q, part }).length) ? null : { k: 'help.jar', u: q, w: 'part.' + list[0] }; },
      slips: () => []
    },
    urine: {
      kind: 'urine', right: 1, cfg: 1, need: 8, know: ['acid'], fields: [['tube', PQRS], ['test', K.TESTS]],
      make(rnd) { const l = shuffle(rnd, ['water', 'healthy', ...shuffle(rnd, ['sugar', 'protein', 'bile']).slice(0, 2)]), h = under('PQRS', l); h.shade = pick(rnd, K.SHADES); h.salts = pick(rnd, PQRS.filter(u => h[u] !== 'water' && h[u] !== 'protein')); return h; },
      bench: (h, w, n) => ({ kind: 'urine', what: h[w.tube], test: w.test, shade: h.shade, salts: h.salts === w.tube, n }),
      ask: h => [...PQRS.map(u => [u, K.KINDS, h[u]]), ['acid', ['salts', 'smell', 'germs'], 'salts']], own: () => ({}),
      // One test is enough where it finds something. Healthy urine is known only when all four tests are done.
      proof(q, h, rows) {
        if (q === 'acid') return null; const list = { water: ['urea'], sugar: ['sugar'], protein: ['protein'], bile: ['bile'], healthy: K.TESTS }[h[q]], w = lacks(rows, list.map(test => ({ tube: q, test })));
        return w ? { k: 'help.urine', u: q, w: 'test.' + w.test } : null;
      },
      slips: () => []
    },
    ruler: {
      kind: 'ruler', right: 1, cfg: 1, need: 7, know: ['many', 'brain'], fields: [['how', ['calm', 'busy']], ['try', TRIES]],
      make(rnd) { const a = between(rnd, 12, 17, 0.5), b = a + between(rnd, 6, 9, 0.5), five = m => shuffle(rnd, pick(rnd, SPREAD)).map(x => m + x); return { list: { calm: five(a), busy: five(b) } }; },
      bench: (h, w, n) => ({ kind: 'ruler', how: w.how, try: w.try, list: h.list, n }),
      ask: h => { const m = sum(h.list.calm) / 5; return [['mean', 'cm', m, 1, abs(0.3)], ['time', 's', K.time(m), 3, abs(0.007)], ['busy', ['longer', 'shorter', 'equal'], 'longer'], ['many', ['chance', 'strong', 'fair'], 'chance'], ['brain', ['brain', 'spine', 'hand'], 'brain']]; },
      own(h, rows) { const m = sum(TRIES.map(x => last(rows, { how: 'calm', try: x }))) / 5; return { mean: m, time: K.time(m) }; },
      proof(q, h, rows) {
        if (q === 'many' || q === 'brain') return null; const few = how => (good(rows, { how }).length < 2 ? { k: 'help.' + how } : null);
        return q === 'busy' ? few('calm') || few('busy') : lacks(rows, TRIES.map(x => ({ how: 'calm', try: x }))) ? { k: 'help.five' } : null;
      },
      slips: (h, rows, o) => [['time', o.mean / 490, 'slip.root', 0.006]]
    },
    eye: {
      kind: 'eye', right: 0, cfg: 0, need: 5, know: ['nerve', 'both'], graph: { wide: 12, step: 2, big: 2, tick: 10, x: 'cm', y: 'cm' }, fields: [['eye', ['right', 'left']], ['gap', CARDS]], make: rnd => ({ f: between(rnd, 4.3, 4.9, 0.1) }),
      bench: (h, w, n) => ({ kind: 'eye', eye: w.eye, gap: w.gap, f: h.f, n }),
      ask: h => [['times', '', h.f, 1, abs(0.12)], ['mm', 'mm', MM / h.f, 1, abs(0.21)], ['nerve', ['nerve', 'lens', 'pupil'], 'nerve'], ['both', ['other', 'moves', 'tiny'], 'other']],
      own(h, rows) { const far = rows.reduce((a, r) => (a && a.w.gap >= r.w.gap ? a : r), null), f = far ? far.read / far.w.gap : NaN; return { times: f, mm: MM / f }; },
      proof(q, h, rows) { return q === 'nerve' || q === 'both' ? null : good(rows, {}).some(r => r.w.gap >= 10) ? null : { k: 'help.card' }; },
      slips: h => [['times', 1 / h.f, 'slip.turned', 0.03], ['mm', MM * h.f, 'slip.turned', 2]]
    },
    skin: {
      kind: 'skin', right: 1, cfg: 1, need: 9, know: ['why'], fields: [['place', K.PLACES], ['gap', APART]], make: rnd => ({ edge: { finger: pick(rnd, [2, 3, 4]), palm: pick(rnd, [8, 10, 12]), arm: pick(rnd, [30, 35, 40]) } }),
      bench: (h, w, n) => ({ kind: 'skin', place: w.place, gap: w.gap, edge: h.edge, n }),
      ask: h => [...K.PLACES.map(p => [p, 'mm', h.edge[p], 0, abs(0)]), ['why', ['sensors', 'thin', 'hot'], 'sensors']],
      own: (h, rows) => Object.fromEntries(K.PLACES.map(place => { const l = rows.filter(r => r.w.place === place && r.read === 'two').map(r => r.w.gap); return [place, l.length ? Math.min(...l) : NaN]; })),
      // The smallest distance is found only when the next smaller one was tried too.
      proof(q, h, rows) { if (q === 'why') return null; const w = lacks(rows, [h.edge[q], lower(h.edge[q])].map(gap => ({ place: q, gap }))); return w ? { k: 'help.skin', n: w.gap, w: 'place.' + q } : null; },
      slips: h => K.PLACES.map(p => [p, lower(h.edge[p]), 'slip.below', 0])
    },
    knee: {
      kind: 'knee', right: 0, cfg: 1, need: 6, know: ['cord', 'nerve', 'good'], fields: [['spot', PQRS], ['leg', ['loose', 'tense']]], make: rnd => under('PQRS', shuffle(rnd, K.SPOTS)),
      bench: (h, w, n) => ({ kind: 'knee', spot: h[w.spot], leg: w.leg, n }),
      ask: h => [['spot', PQRS, PQRS.find(u => h[u] === 'below')], ['leg', ['loose', 'tense', 'any'], 'loose'], ['cord', ['spine', 'brain', 'foot'], 'spine'], ['nerve', ['sensory', 'motor', 'blood'], 'sensory'], ['good', ['stand', 'jump', 'pain'], 'stand']], own: () => ({}),
      proof(q, h, rows) {
        if (!['spot', 'leg'].includes(q)) return null; const w = lacks(rows, q === 'spot' ? PQRS.map(spot => ({ spot, leg: 'loose' })) : ['loose', 'tense'].map(leg => ({ spot: PQRS.find(u => h[u] === 'below'), leg })));
        return w ? { k: 'help.knee', u: w.spot, w: 'leg.' + w.leg } : null;
      },
      slips: () => []
    }
  };
  // The points of the graph, from left to right
  function points(id, rows) { const [f, list, w] = { pulse: ['when', WHEN.slice(1), {}], eye: ['gap', CARDS, {}] }[id]; return list.map(v => [v, last(rows, { ...w, [f]: v })]).filter(p => Number.isFinite(p[1])); }

  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  // A reading that is taken again replaces the older one
  const kept = rows => rows.filter((r, i) => !rows.slice(i + 1).some(x => same([x.w, x.n], [r.w, r.n])));
  function row(id, h, w, n, read) { const b = PRACTICALS[id].bench(h, w, n), truth = K.reading(b); return { w: Object.assign({}, w), n, read, truth, ok: truth != null && K.near(K.inst(b), read, truth) }; }

  /* exam: { id, h, rows, answers }. Returns one mark for each question: { id, num, unit, digits, truth, got, right, proved, help, know, own }.
     own: the number is wrong, but it follows from what the student wrote down, and a reading in the notes was wrong.  gap: it follows from right readings, but a test is missing.  close: every test is there and right, and the answer is only a little off. */
  function mark(exam) {
    const { id, h, answers } = exam, rows = kept(exam.rows), p = PRACTICALS[id], own = p.own(h, rows), clean = p.own(h, rows.filter(r => r.ok));
    return p.ask(h).map(([q, a, truth, digits, tol]) => {
      const num = typeof a === 'string', got = answers[q], right = num ? near(Number(got), truth, tol()) : got === truth, help = p.proof(q, h, rows), follows = num && !right && near(Number(got), own[q], Math.min(tol(), digits ? 0.3 : 0.5)), same = near(clean[q], own[q], 1e-6);
      return { id: q, num, unit: num ? a : '', digits: num ? digits : 0, truth, got, right, proved: !help, help, know: !!p.know && p.know.includes(q), own: follows && !same, gap: follows && same && !!help, close: follows && same && !help };
    });
  }
  const grade = (exam, marks) => (!marks.every(m => m.right) ? 'not' : !marks.every(m => m.proved) ? 'some' : kept(exam.rows).every(r => r.ok) ? 'all' : 'notes');
  // Mistakes behind a wrong answer. Each is told once. A wrong choice always has its reason: slip.<practical>.<question>, or slip.jar and slip.urine for the letters.
  function slips(exam) {
    const { id, h, answers } = exam, rows = kept(exam.rows), p = PRACTICALS[id], out = new Set(), named = new Set(), marks = mark(exam), wrong = q => marks.some(m => m.id === q && !m.right);
    p.slips(h, rows, p.own(h, rows)).forEach(([q, v, k, tol]) => { if (wrong(q) && !named.has(q) && near(Number(answers[q]), v, tol)) { out.add(k); named.add(q); } });
    marks.forEach(m => { if (!m.num && !m.right) out.add('slip.' + id + (/^[PQRS]$/.test(m.id) ? '' : '.' + m.id)); });
    // Any other wrong number that does not follow from the notes: say how it is worked out
    marks.forEach(m => { if (m.num && !m.right && !m.own && !m.gap && !named.has(m.id)) out.add('how.' + (id === 'skin' ? id : id + '.' + m.id)); });
    return [...out];
  }

  const api = { PRACTICALS, WHEN, BREATHS, DOES, TRIES, CARDS, APART, MM, row, same, kept, points, mark, grade, slips };
  root.BodyPracticals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
