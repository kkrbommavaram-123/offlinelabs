/* The three practicals: what is hidden, what has to be written down, and the marking.
   No page code and no text: messages are returned as keys of strings.json.
   A row of the notebook is { w, read, truth, ok }: w the choices, read a number or the key of what was seen.
   A reading that is taken again replaces the older one.  An answer counts as proved only when the notes hold the right readings that it needs. */
(function (root) {
  const K = root.ElectrodesKernel || require('./kernel.js');
  const between = (rnd, a, b, step) => Number((a + step * Math.floor(rnd() * ((b - a) / step + 1 + 1e-9))).toFixed(4));
  function shuffle(rnd, list) { const l = list.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; }
  const under = (letters, list) => Object.fromEntries([...letters].map((u, i) => [u, list[i]]));
  const near = (a, b, tol) => Math.abs(a - b) <= tol + 1e-9;
  const PQR = ['P', 'Q', 'R'], XYZ = ['X', 'Y', 'Z'], CLEAR = ['acid', 'brine', 'weak'], BLUE = ['copperSulfate', 'copperChloride'];   // what can be in X and Y, and in Z
  const TWO = CLEAR.flatMap(a => CLEAR.filter(b => b !== a).map(b => a + '-' + b)), inside = (h, u) => (u === 'Z' ? h.Z : h.XY.split('-')['XY'.indexOf(u)]);   // XY: the first liquid is in X, the second in Y
  const fits = (r, w) => Object.keys(w).every(k => r.w[k] === w[k]), good = (rows, w) => rows.filter(r => r.ok && fits(r, w)), has = (rows, w) => good(rows, w).length > 0;
  const last = (rows, w) => { const l = rows.filter(r => fits(r, w)); return l.length ? l[l.length - 1].read : NaN; }, isSalt = v => K.SOLIDS[v].type === 'salt';
  /* Which test is still needed to know what is in bottle u? Null when the right notes leave only one thing of the list.
     f: the field with the bottle.  make(x, check): the bench with thing x.  tests: in the order in which they are suggested */
  function tell(truth, rows, f, u, list, tests, make) {
    const seen = (x, check) => K.reading(make(x, check)), open = list.filter(x => tests.every(check => !has(rows, { [f]: u, check }) || seen(x, check) === seen(truth, check))).filter(x => x !== truth);
    return open.length ? { k: 'help.test', [f]: u, check: tests.find(check => open.some(x => seen(x, check) !== seen(truth, check))) } : null;
  }
  const first = (rows, list) => { const w = list.find(w => !has(rows, w)); return w ? Object.assign({ k: 'help.test' }, w) : null; };   // the first reading of a list that is still missing

  /* kind: the bench.  fields: what the student chooses.  bench(h, w): what then stands on it.  right, cfg: the right prediction and the right choice in the set-up.
     need: rows before the end can be reached.  ask(h): [id, unit, right number, digits, tolerance] or [id, list, right answer].  know: questions that no reading can answer.
     own(h, rows): the numbers that follow from what the student wrote down.  proof(q, h, rows): null when the notes prove the answer, otherwise what to do: { k, ...words }.
     slips(h, rows, own): numbers that a common mistake gives: [id, value, key, how near]. */
  const PRACTICALS = {
    melt: {
      kind: 'melt', right: 1, cfg: 2, need: 7, know: ['why'], fields: [['stuff', PQR], ['check', K.MELT]],
      make(rnd) { let l; do l = shuffle(rnd, K.SHELF).slice(0, 3); while (l.every(isSalt)); return under('PQR', l); },
      bench: (h, w) => ({ kind: 'melt', stuff: h[w.stuff], check: w.check }),
      ask: h => [...PQR.map(u => [u, K.SHELF, h[u]]), ['point', '°C', Math.min(...salts(h).map(u => K.SOLIDS[h[u]].melts)), 0, 5], ['forms', ['metal', 'halogen', 'hydrogen'], 'metal'], ['why', ['free', 'born', 'thin'], 'free']],
      own: (h, rows) => ({ point: Math.min(...salts(h).map(u => last(rows, { stuff: u, check: 'point' })).filter(Number.isFinite)) }),
      proof(q, h, rows) {
        if (q === 'why') return null; if (PQR.includes(q)) return tell(h[q], rows, 'stuff', q, K.SHELF, ['cold', 'hot', 'plus', 'minus'], (stuff, check) => ({ kind: 'melt', stuff, check }));
        if (q === 'point') return first(rows, salts(h).map(stuff => ({ stuff, check: 'point' }))); return salts(h).some(stuff => has(rows, { stuff, check: 'minus' })) ? null : { k: 'help.test', stuff: salts(h)[0], check: 'minus' };
      },
      slips: (h, rows, o) => PQR.map(u => [u, last(rows, { stuff: u, check: 'point' })]).filter(([, v]) => Number.isFinite(v) && Math.abs(v - o.point) > 8).map(([u, v]) => ['point', v, { wax: 'slip.wax', metal: 'slip.tin', salt: 'slip.lowest' }[K.SOLIDS[h[u]].type], 3])
    },
    gases: {
      kind: 'gases', right: 1, cfg: 0, need: 10, know: ['why'], fields: [['liquid', [...CLEAR, ...XYZ]], ['check', K.GASES]],
      make: rnd => ({ XY: shuffle(rnd, TWO)[0], Z: shuffle(rnd, BLUE)[0] }),
      bench: (h, w) => ({ kind: 'gases', liquid: XYZ.includes(w.liquid) ? inside(h, w.liquid) : w.liquid, check: w.check }),
      ask: h => [...XYZ.map(u => [u, u === 'Z' ? BLUE : CLEAR, inside(h, u)]), ['strong', ['chlorine', 'oxygen', 'alike'], 'chlorine'], ['left', ['alkali', 'acidic', 'plain'], 'alkali'], ['why', ['lazy', 'heavy', 'many'], 'lazy']],
      own: () => ({}),
      proof(q, h, rows) {
        if (q === 'why') return null; if (XYZ.includes(q)) return tell(inside(h, q), rows, 'liquid', q, q === 'Z' ? BLUE : CLEAR, ['splint', 'litmus', 'seeP', 'paper', 'seeM', 'flame'], (liquid, check) => ({ kind: 'gases', liquid, check }));
        if (q === 'left') return ['X', 'Y'].some(u => inside(h, u) === 'brine' && has(rows, { liquid: u, check: 'paper' })) ? null : first(rows, [{ liquid: 'brine', check: 'paper' }]); const open = ['brine', 'weak'].find(liquid => !K.AT_PLUS.some(check => has(rows, { liquid, check }))); return open ? { k: 'help.test', liquid: open, check: 'splint' } : null;
      },
      slips: () => []
    },
    copper: {
      kind: 'copper', right: 2, cfg: 1, need: 9, know: ['mud'], fields: [['pair', K.PAIRS], ['check', K.COPPERS]], make: rnd => ({ amps: between(rnd, 1.2, 1.8, 0.05), pure: between(rnd, 80, 95, 1) }),
      bench: (h, w) => ({ kind: 'copper', pair: w.pair, check: w.check, amps: h.amps, pure: h.pure / 100 }),
      ask: h => [['gain', 'g', K.settled(h), 2, 0.02], ['gas', ['oxygen', 'chlorine', 'hydrogen'], 'oxygen'], ['loss', ['equal', 'none', 'double'], 'equal'], ['blue', ['feeds', 'idle', 'back'], 'feeds'], ['pure', '%', h.pure, 0, 1.5], ['mud', ['noble', 'eager', 'soot'], 'noble']],
      // The same copper settles with every pair, so the last reading of any pair will do
      own: (h, rows) => ({ gain: last(rows, { check: 'gain' }) - K.START, pure: 100 * (last(rows, { pair: 'raw', check: 'gain' }) - K.START) / (K.START - last(rows, { pair: 'raw', check: 'lost' })) }),
      proof(q, h, rows) {
        const w = (pair, check) => ({ pair, check });
        return first(rows, { gain: has(rows, { check: 'gain' }) ? [] : [w('copper', 'gain')], gas: [w('carbon', 'seen')], loss: [w('copper', 'lost'), w('copper', 'gain')], blue: [w('carbon', 'blue'), w('copper', 'blue')], pure: [w('raw', 'lost'), w('raw', 'gain')], mud: [] }[q]);
      },
      slips(h, rows, o) { const l = last(rows, { pair: 'raw', check: 'lost' }), g = last(rows, { pair: 'raw', check: 'gain' }); return [['gain', o.gain + K.START, 'slip.end', 0.02], ['pure', 1e4 / o.pure, 'slip.upside', 2], ['pure', 100 - o.pure, 'slip.rest', 1.5], ['pure', 100 * l / g, 'slip.masses', 1], ['pure', 100 * g / l, 'slip.masses', 1], ['pure', o.pure / 100, 'slip.hundred', 0.02]]; }
    }
  };
  const salts = h => PQR.filter(u => isSalt(h[u]));

  // A reading that was taken again replaces the older one
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), kept = rows => rows.filter((r, i) => !rows.slice(i + 1).some(x => same(x.w, r.w)));
  const run = (id, h, w) => Object.assign(PRACTICALS[id].bench(h, w), { n: 1 });   // the bench once it has run
  function row(id, h, w, read) { const b = run(id, h, w), truth = K.reading(b); return { w: Object.assign({}, w), read, truth, ok: K.near(K.inst(b), read, truth) }; }

  /* exam: { id, h, rows, answers }. Returns one mark for each question: { id, num, unit, digits, truth, got, right, proved, help, know, own }.
     own: the number is wrong, but it follows from what the student wrote down. */
  function mark(exam) {
    const { id, h, answers } = exam, rows = kept(exam.rows), p = PRACTICALS[id], own = p.own(h, rows);
    return p.ask(h).map(([q, a, truth, digits, tol]) => {
      const num = typeof a === 'string', got = answers[q], help = p.proof(q, h, rows), right = num ? near(Number(got), truth, tol) : got === truth;
      return { id: q, num, unit: num ? a : '', digits: num ? digits : 0, truth, got, right, proved: !help, help, know: !!p.know && p.know.includes(q), own: num && !right && near(Number(got), own[q], tol / 2) };
    });
  }
  const grade = (exam, marks) => (!marks.every(m => m.right) ? 'not' : !marks.every(m => m.proved) ? 'some' : kept(exam.rows).every(r => r.ok) ? 'all' : 'notes');
  // Why a choice was wrong
  const REASON = {
    melt: { P: 'slip.stuff', Q: 'slip.stuff', R: 'slip.stuff', forms: 'slip.forms', why: 'slip.free' }, gases: { X: 'slip.bottle', Y: 'slip.bottle', Z: 'slip.blue', strong: 'slip.strong', left: 'slip.left', why: 'slip.lazy' },
    copper: { gas: 'slip.gas', loss: 'slip.loss', blue: 'slip.feeds', mud: 'slip.mud' }
  };
  // How a number is worked out, when no known mistake explains the wrong one
  const HOW = { melt: { point: 'slip.point' }, copper: { gain: 'slip.gain', pure: 'slip.pure' } };
  // Mistakes behind a wrong answer. Each is told once.
  function slips(exam) {
    const { id, h, answers } = exam, rows = kept(exam.rows), p = PRACTICALS[id], out = new Set(), named = new Set();
    const marks = mark(exam), wrong = q => marks.some(m => m.id === q && !m.right);
    p.slips(h, rows, p.own(h, rows)).forEach(([q, v, k, tol]) => { if (wrong(q) && !named.has(q) && near(Number(answers[q]), v, tol)) { out.add(k); named.add(q); } });
    marks.forEach(m => { if (!m.right && !m.num) out.add(REASON[id][m.id]); if (!m.right && m.num && !m.own && !named.has(m.id)) out.add(HOW[id][m.id]); });
    return [...out];
  }

  const api = { PRACTICALS, CLEAR, BLUE, TWO, inside, run, row, same, kept, last, mark, grade, slips };
  root.ElectrodesPracticals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
