/* The two practicals: what is hidden, what has to be written down, and the marking.
   No page code and no text: messages are returned as keys of strings.json.
   A row of the notebook is { w, n, read, truth, ok }: w the choices, n 1, read a number or the key of what was seen.
   An answer counts as proved only when the notes hold the right readings that it needs. */
(function (root) {
  const K = root.EnvironKernel || require('./kernel.js');
  const pick = (rnd, list) => list[Math.floor(rnd() * list.length)], between = (rnd, a, b, step = 1) => Number((a + step * Math.floor(rnd() * (Math.round((b - a) / step) + 1))).toFixed(4));
  function shuffle(rnd, list) { const l = list.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; }
  const under = (letters, list) => Object.fromEntries([...letters].map((u, i) => [u, list[i]]));
  const abs = tol => () => tol, near = (a, b, tol) => Math.abs(a - b) <= tol + 1e-9, PQ = ['P', 'Q'], PQR = ['P', 'Q', 'R'];
  const fits = (r, w) => Object.keys(w).every(k => r.w[k] === w[k]), good = (rows, w) => rows.some(r => r.ok && fits(r, w));
  const last = (rows, w) => { const l = rows.filter(r => fits(r, w)); return l.length ? l[l.length - 1].read : NaN; };
  const lacks = (rows, list) => list.find(w => !good(rows, w));   // the first test in this list that is not in the notes yet
  const site = (h, u) => (u === h.field ? h.open : h.trees), percent = m => 100 * (K.FRESH - m) / K.FRESH;

  /* kind: the bench.  fields: what the student chooses.  bench(h, w): what then stands on it.  right, cfg: the right prediction and the right choice in the set-up.
     need: rows before the end can be reached.  ask(h): [id, unit, right number, digits, tolerance] or [id, list, right answer].  know: questions that no reading can answer.
     own(h, rows): the numbers that follow from what the student wrote down.  proof(q, h, rows): null when the notes prove the answer, otherwise what to do: { k, ...words }.
     slips(h, rows, own): numbers that a common mistake gives: [id, value, key, how near]. */
  const PRACTICALS = {
    air: {
      kind: 'air', right: 0, cfg: 1, need: 8, know: ['cold'], table: true, fields: [['place', PQ], ['what', ['dry', 'wet', 'wind', 'light']]],
      // field: the open place. The other one lies under trees
      make(rnd) { const top = between(rnd, 29, 34), spot = (dry, d, turns, lux) => { return { dry, wet: dry - between(rnd, ...d), turns: between(rnd, ...turns), light: lux[2] * between(rnd, lux[0], lux[1]) }; }; return { field: pick(rnd, PQ), open: spot(top, [6, 9], [45, 90], [50, 95, 1000]), trees: spot(top - between(rnd, 3, 7), [1, 3], [4, 14], [12, 60, 100]) }; },
      bench: (h, w) => Object.assign({ kind: 'air', what: w.what, name: w.place }, site(h, w.place)),
      ask: h => [...PQ.map(u => { const s = site(h, u); return ['hum' + u, '%', K.table(s.dry, s.dry - s.wet), 0, abs(2)]; }), ['speed', 'm/s', K.speed(h.open.turns), 1, abs(0.06)], ['lux', 'lux', h.open.light, 0, abs(1500)], ['trees', PQ, h.field === 'P' ? 'Q' : 'P'], ['leaf', PQ, h.field], ['cold', ['takes', 'shade', 'cloth'], 'takes']],
      own(h, rows) { const v = (place, what) => last(rows, { place, what }), hum = u => Math.round(K.humidity(v(u, 'dry'), v(u, 'wet'))); return { humP: hum('P'), humQ: hum('Q'), speed: K.speed(Math.max(v('P', 'wind'), v('Q', 'wind'))), lux: Math.max(...PQ.map(u => v(u, 'light') * K.range(site(h, u).light))) }; },
      proof(q, h, rows) {
        if (q === 'cold') return null; const pair = u => [{ place: u, what: 'dry' }, { place: u, what: 'wet' }], w = lacks(rows, { humP: pair('P'), humQ: pair('Q'), speed: PQ.map(place => ({ place, what: 'wind' })), lux: PQ.map(place => ({ place, what: 'light' })), trees: PQ.map(place => ({ place, what: 'light' })), leaf: [...pair('P'), ...pair('Q'), ...PQ.map(place => ({ place, what: 'wind' }))] }[q]);
        return w ? { k: 'help.' + w.what, u: w.place } : null;
      },
      slips(h, rows, o) { const row = u => { const wet = last(rows, { place: u, what: 'wet' }); return Math.round(K.humidity(wet, 2 * wet - last(rows, { place: u, what: 'dry' }))); }; return [['humP', row('P'), 'slip.row', 0.5], ['humQ', row('Q'), 'slip.row', 0.5], ['speed', o.speed / K.TURN, 'slip.turns', 0.06], ['speed', o.speed * K.TIME, 'slip.seconds', 0.5], ['lux', o.lux / 1000, 'slip.times', 1.5], ['lux', o.lux / 10, 'slip.scale', 150]]; }
    },
    soil: {
      kind: 'soil', right: 2, cfg: 0, need: 12, know: ['crops', 'why'], fields: [['sample', PQR], ['what', ['water', 'roll', 'oven', 'ph']]],
      // drain: mL that ran through 50 mL of soil;  mass: g left of 20 g after drying
      make: rnd => Object.assign(under('PQR', shuffle(rnd, K.SOILS)), { drain: { sand: between(rnd, 39, 42), loam: between(rnd, 29, 33), clay: between(rnd, 21, 23) }, mass: { sand: between(rnd, 19, 19.4, 0.1), loam: between(rnd, 16, 17, 0.1), clay: between(rnd, 13.6, 15, 0.1) }, ph: under('PQR', shuffle(rnd, [5, 7, 8])) }),
      bench: (h, w) => ({ kind: 'soil', what: w.what, name: w.sample, type: h[w.sample], drain: h.drain[h[w.sample]], mass: h.mass[h[w.sample]], ph: h.ph[w.sample] }),
      ask: h => [...PQR.map(u => [u, K.SOILS, h[u]]), ['kept', 'mL', K.POUR - h.drain.clay, 0, abs(1)], ['content', '%', percent(h.mass.clay), 1, abs(0.3)], ['acid', PQR, PQR.find(u => h.ph[u] === 5)], ['crops', K.SOILS, 'loam'], ['why', ['small', 'dark', 'air'], 'small']],
      own(h, rows) { const all = what => PQR.map(sample => last(rows, { sample, what })); return { kept: K.POUR - Math.min(...all('water')), content: percent(Math.min(...all('oven'))) }; },
      proof(q, h, rows) {
        if (q === 'crops' || q === 'why') return null; const every = what => PQR.map(sample => ({ sample, what })), w = PQR.includes(q) ? (good(rows, { sample: q, what: 'roll' }) || good(rows, { sample: q, what: 'water' }) ? null : { sample: q, what: 'roll' }) : lacks(rows, every({ kept: 'water', content: 'oven', acid: 'ph' }[q]));
        return w ? { k: 'help.' + w.what, u: w.sample } : null;
      },
      slips: (h, rows, o) => [['kept', K.POUR - o.kept, 'slip.through', 0.5], ['content', 100 - o.content, 'slip.solid', 0.3], ['content', 100 * o.content / (100 - o.content), 'slip.bydry', 0.3]]
    }
  };

  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  // A reading that is taken again replaces the older one
  const kept = rows => rows.filter((r, i) => !rows.slice(i + 1).some(x => same([x.w, x.n], [r.w, r.n])));
  const setups = id => PRACTICALS[id].fields.reduce((all, [f, list]) => all.flatMap(w => list.map(v => Object.assign({}, w, { [f]: v }))), [{}]);   // every reading that can be taken, in order
  function row(id, h, w, n, read) { const b = PRACTICALS[id].bench(h, w, n), truth = K.reading(b); return { w: Object.assign({}, w), n, read, truth, ok: truth != null && K.near(K.inst(b), read, truth) }; }

  /* exam: { id, h, rows, answers }. Returns one mark for each question: { id, num, unit, digits, truth, got, right, proved, help, know, own }.
     own: the number is wrong, but it follows from what the student wrote down, and a reading in the notes was wrong. */
  function mark(exam) {
    const { id, h, answers } = exam, rows = kept(exam.rows), p = PRACTICALS[id], own = p.own(h, rows);
    return p.ask(h).map(([q, a, truth, digits, tol]) => {
      const num = typeof a === 'string', got = answers[q], right = num ? near(Number(got), truth, tol()) : got === truth, help = p.proof(q, h, rows);
      return { id: q, num, unit: num ? a : '', digits: num ? digits : 0, truth, got, right, proved: !help, help, know: !!p.know && p.know.includes(q), own: num && !right && near(Number(got), own[q], Math.min(Math.max(tol(), 0.06), 0.5)) };
    });
  }
  const grade = (exam, marks) => (!marks.every(m => m.right) ? 'not' : !marks.every(m => m.proved) ? 'some' : kept(exam.rows).every(r => r.ok) ? 'all' : 'notes');
  // Mistakes behind a wrong answer. Each is told once. A wrong choice always has its reason: slip.<practical>.<question>, or slip.type for the three soils.
  function slips(exam) {
    const { id, h, answers } = exam, rows = kept(exam.rows), p = PRACTICALS[id], out = new Set(), named = new Set(), marks = mark(exam), open = q => marks.some(m => m.id === q && !m.right && !m.own);   // wrong, and the notes do not explain it
    p.slips(h, rows, p.own(h, rows)).forEach(([q, v, k, tol]) => { if (open(q) && !named.has(q) && near(Number(answers[q]), v, tol)) { out.add(k); named.add(q); } });
    marks.forEach(m => { if (!m.num && !m.right) out.add(PQR.includes(m.id) ? 'slip.type' : 'slip.' + id + '.' + m.id); });
    // Any other wrong number that does not follow from the notes: say how it is worked out
    marks.forEach(m => { if (m.num && !m.right && !m.own && !named.has(m.id)) out.add('how.' + id + '.' + (m.id.startsWith('hum') ? 'hum' : m.id)); });
    return [...out];
  }

  const api = { PRACTICALS, setups, row, same, kept, mark, grade, slips };
  root.EnvironPracticals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
