/* The four practicals: what is hidden, what has to be written down, and the marking.
   No page code and no text: messages are returned as keys of strings.json.
   A row of the notebook is { w, read, truth, ok }: w the choices, read a number or the key of what was seen.
   A reading that is taken again replaces the older one.  An answer counts as proved only when the notes hold the right readings that it needs. */
(function (root) {
  const K = root.HardwaterKernel || require('./kernel.js');
  const pick = (rnd, list) => list[Math.floor(rnd() * list.length)], between = (rnd, a, b, step) => Number((a + step * Math.floor(rnd() * ((b - a) / step + 1 + 1e-9))).toFixed(4));
  function shuffle(rnd, list) { const l = list.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; }
  const under = (letters, list) => Object.fromEntries([...letters].map((u, i) => [u, list[i]]));
  const near = (a, b, tol) => Math.abs(a - b) <= tol + 1e-9;
  const PQR = ['P', 'Q', 'R'], ABC = ['A', 'B', 'C'], XY = ['X', 'Y'], KINDS = ['least', 'medium', 'most'], TYPES = ['temp', 'perm', 'both'];
  const KNOWN = [0, 75, 150, 225, 300];   // mg/L of the waters that are made for the graph
  // Hardness of bottle X: never close to a limit between two names, never the same as a known water, and never close to 100, where a fraction turned over looks right
  const XS = [80, 85, 90, 135, 140, 145, 155, 160, 165, 195, 200, 205, 210, 235, 240, 245, 250, 255, 260];
  // Hardness that boiling takes away and that stays, in the water that has both. The share is never close to one half.
  const MIXES = ['120-200', '140-200', '200-100', '220-100', '240-120', '260-80'], parts = m => { const [temp, perm] = m.split('-').map(Number); return { temp, perm }; };
  const fits = (r, w) => Object.keys(w).every(k => r.w[k] === w[k]), good = (rows, w) => rows.filter(r => r.ok && fits(r, w)), has = (rows, w) => good(rows, w).length > 0;
  const last = (rows, w) => { const l = rows.filter(r => fits(r, w)); return l.length ? l[l.length - 1].read : NaN; }, at = (h, letters, what) => letters.find(u => h[u] === what);
  // The place of a height on the student's own line
  function cross(p, y) { for (let i = 1; i < p.length; i++) if ((p[i - 1][1] - y) * (p[i][1] - y) <= 0 && p[i][1] !== p[i - 1][1]) return p[i - 1][0] + (y - p[i - 1][1]) / (p[i][1] - p[i - 1][1]) * (p[i][0] - p[i - 1][0]); return NaN; }
  const line = rows => KNOWN.map(hard => [hard, last(rows, { water: hard })]).filter(p => Number.isFinite(p[1]));   // the points of the graph
  const share = (none, boiled, blank) => 100 * (none - boiled) / (none - blank);

  /* kind: the bench.  fields: what the student chooses.  bench(h, w): what then stands on it.  right, cfg: the right prediction and the right choice in the set-up.
     need: rows before the end can be reached.  graph: there is one.  ask(h): [id, unit, right number, digits, tolerance] or [id, list, right answer].  know: questions that no reading can answer.
     own(h, rows): the numbers that follow from what the student wrote down.  proof(q, h, rows): null when the notes prove the answer, otherwise what to do: { k, ...words }.
     slips(h, rows, own): numbers that a common mistake gives: [id, value, key, how near]. */
  const PRACTICALS = {
    clean: {
      kind: 'foam', right: 1, cfg: 2, need: 4, know: ['why'], fields: [['water', PQR], ['wash', K.WASH]], make: rnd => Object.assign(under('PQR', shuffle(rnd, KINDS)), { medium: between(rnd, 130, 160, 10), most: between(rnd, 240, 280, 10) }),
      bench: (h, w) => ({ kind: 'foam', wash: w.wash, hard: hardOf(h, h[w.water]) }),
      ask: h => [...PQR.map(u => [u, KINDS, h[u]]), ['left', '%', 100 * K.foam({ wash: 'soap', hard: h.most }) / K.foam({ wash: 'soap', hard: 5 }), 0, 4], ['best', ['soap', 'detergent', 'alike'], 'detergent'], ['why', ['binds', 'thick', 'cold'], 'binds']],
      own: (h, rows) => ({ left: 100 * last(rows, { water: at(h, PQR, 'most'), wash: 'soap' }) / last(rows, { water: at(h, PQR, 'least'), wash: 'soap' }) }),
      proof(q, h, rows) {
        if (q === 'why') return null; const open = PQR.find(u => !has(rows, { water: u, wash: 'soap' })), most = at(h, PQR, 'most');
        if (q === 'best') return !has(rows, { water: most, wash: 'soap' }) ? { k: 'help.foam', u: most, wash: 'soap' } : has(rows, { water: most, wash: 'detergent' }) ? null : { k: 'help.foam', u: most, wash: 'detergent' };
        return open ? { k: 'help.foam', u: open, wash: 'soap' } : null;
      },
      slips(h, rows, o) { const most = at(h, PQR, 'most'), least = at(h, PQR, 'least'); return [['left', 100 - o.left, 'slip.lost', 2], ['left', 1e4 / o.left, 'slip.upside', 6], ['left', 100 * last(rows, { water: most, wash: 'detergent' }) / last(rows, { water: least, wash: 'detergent' }), 'slip.wash', 3], ['left', o.left / 100, 'slip.hundred', 0.02]]; }
    },
    ions: {
      kind: 'salts', right: 2, cfg: 0, need: 7, know: ['bits'], fields: [['salt', [...K.SHELF, ...XY]], ['test', K.TESTS]], make: rnd => ({ X: pick(rnd, ['hard', 'soft']), Y: pick(rnd, ['hard', 'soft']) }),
      bench: (h, w) => ({ kind: 'salts', salt: XY.includes(w.salt) ? h[w.salt] : w.salt, test: w.test }),
      ask: h => [['which', ['pair', 'sodium', 'minus'], 'pair'], ...XY.map(u => [u, ['hard', 'soft'], h[u]]), ['soda', ['falls', 'gas', 'stays'], 'falls'], ['bits', ['made', 'undone', 'chalk'], 'made']],
      own: () => ({}),
      proof(q, h, rows) {
        if (q === 'bits' || (q === 'soda' && has(rows, { salt: 'calciumNitrate', test: 'soda' }))) return null; const need = { which: ['calciumChloride', 'magnesiumSulfate', 'sodiumChloride', 'sodiumSulfate'], soda: ['calciumChloride'] }[q] || [q], test = q === 'soda' ? 'soda' : 'soap', open = need.find(salt => !has(rows, { salt, test }));
        return open ? { k: 'help.salt', salt: open, test } : null;
      },
      slips: () => []
    },
    measure: {
      kind: 'soap', right: 0, cfg: 1, need: 5, graph: true, know: ['blank'], fields: [['water', [...KNOWN, 'X']]], make: rnd => ({ x: pick(rnd, XS), blank: between(rnd, 1, 1.8, 0.1), k: between(rnd, 0.036, 0.046, 0.002) }),
      bench: (h, w) => ({ kind: 'soap', hard: w.water === 'X' ? h.x : w.water, blank: h.blank, k: h.k }),
      ask: h => [['x', 'mg/L', h.x, 0, 7], ['name', K.LEVELS, K.level(h.x)], ['mol', 'mmol/L', h.x / K.MOLAR, 2, 0.1], ['blank', ['lather', 'dirty', 'leak'], 'lather']],
      own(h, rows) { const x = cross(line(rows), last(rows, { water: 'X' })); return { x, mol: x / K.MOLAR }; },
      proof(q, h, rows) {
        if (q === 'blank') return null; if (!has(rows, { water: 'X' })) return { k: 'help.x' };
        const open = [KNOWN.filter(v => v <= h.x).pop(), KNOWN.find(v => v > h.x)].find(v => !has(rows, { water: v })); return open == null ? null : { k: 'help.near', hard: open };
      },
      // Plain proportion forgets the soap that distilled water needs. In very hard water this makes so little difference that the answer is right, but the student is told.
      watch(h, rows, o) { const v = 300 * last(rows, { water: 'X' }) / last(rows, { water: 300 }); return Math.abs(v - o.x) > 3 ? [['x', v, 'slip.nought', 0.5]] : []; },
      slips(h, rows, o) { const V = last(rows, { water: 'X' }), z = last(rows, { water: 0 }), k = (last(rows, { water: 300 }) - z) / 300; return [['x', V, 'slip.volume', 0.3], ['x', V / k, 'slip.nought', 6], ['x', o.mol, 'slip.unit', 0.1], ['mol', o.x, 'slip.convert', 10], ['mol', K.MOLAR / o.x, 'slip.over', 0.04], ['mol', o.x / 1000, 'slip.grams', 0.02]]; }
    },
    soften: {
      kind: 'treat', right: 1, cfg: 2, need: 8, know: ['resin', 'crust'], fields: [['water', ABC], ['how', K.TREAT]], make: rnd => Object.assign(under('ABC', shuffle(rnd, TYPES)), { mix: pick(rnd, MIXES), temp: between(rnd, 180, 280, 10), perm: between(rnd, 180, 280, 10) }),
      bench: (h, w) => Object.assign({ kind: 'treat', how: w.how, blank: BLANK, k: 0.04 }, typeOf(h, h[w.water])),
      ask(h) { const m = how => K.reading(PRACTICALS.soften.bench(h, { water: at(h, ABC, 'both'), how })); return [...ABC.map(u => [u, TYPES, h[u]]), ['part', '%', share(m('none'), m('boil'), BLANK), 0, 2.5], ['all', ['boil', 'soda', 'filter'], 'soda'], ['resin', ['swaps', 'sieve', 'eats'], 'swaps'], ['crust', ['carbonate', 'salt', 'soap'], 'carbonate']]; },
      own(h, rows) { const u = at(h, ABC, 'both'); return { part: share(last(rows, { water: u, how: 'none' }), last(rows, { water: u, how: 'boil' }), BLANK) }; },
      proof(q, h, rows) {
        if (this.know.includes(q)) return null; const need = q === 'all' ? [...ABC.map(u => [u, 'none']), [at(h, ABC, 'perm'), 'boil'], ...ABC.map(u => [u, 'soda'])] : ['none', 'boil'].map(how => [q === 'part' ? at(h, ABC, 'both') : q, how]), open = need.find(([water, how]) => !has(rows, { water, how }));
        return open ? { k: 'help.treat', u: open[0], how: open[1] } : null;
      },
      slips(h, rows, o) { const u = at(h, ABC, 'both'), V = last(rows, { water: u, how: 'none' }), b = last(rows, { water: u, how: 'boil' }); return [['part', 100 * (V - b) / V, 'slip.distilled', 1.4], ['part', 100 - o.part, 'slip.stays', 2.5], ['part', 100 * b / V, 'slip.stays', 1.4], ['part', o.part / 100, 'slip.hundred', 0.02], ['part', V - b, 'slip.percent', 0.2]]; }
    }
  };
  const BLANK = 2;   // mL that distilled water needs in the last practical. The text of the page says so.
  const hardOf = (h, what) => (what === 'least' ? 5 : h[what]);
  function typeOf(h, type) { return type === 'both' ? parts(h.mix) : { temp: type === 'temp' ? h.temp : 0, perm: type === 'perm' ? h.perm : 0 }; }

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
    clean: { P: 'slip.order', Q: 'slip.order', R: 'slip.order', best: 'slip.best', why: 'slip.binds' }, ions: { which: 'slip.which', X: 'slip.bottle', Y: 'slip.bottle', soda: 'slip.soda', bits: 'slip.binds' },
    measure: { name: 'slip.name', blank: 'slip.lather' }, soften: { A: 'slip.types', B: 'slip.types', C: 'slip.types', all: 'slip.all', resin: 'slip.resin', crust: 'slip.crust' }
  };
  // How a number is worked out, when no known mistake explains the wrong one
  const HOW = { clean: { left: 'slip.left' }, measure: { x: 'slip.cross', mol: 'slip.convert' }, soften: { part: 'slip.part' } };
  const follows = (q, a) => (q === 'mol' ? near(Number(a.mol), Number(a.x) / K.MOLAR, 0.02) : q === 'name' && a.name === K.level(Number(a.x)));
  // Mistakes behind a wrong answer. Each is told once.
  function slips(exam) {
    const { id, h, answers } = exam, rows = kept(exam.rows), p = PRACTICALS[id], out = new Set(), named = new Set();
    // An answer that was worked out rightly from a wrong hardness is not a second mistake
    const marks = mark(exam).filter(m => m.right || !(id === 'measure' && follows(m.id, answers))), wrong = q => marks.some(m => m.id === q && !m.right);
    if (p.watch) p.watch(h, rows, p.own(h, rows)).forEach(([q, v, k, tol]) => { if (near(Number(answers[q]), v, tol)) { out.add(k); named.add(q); } });   // told even when the answer is right
    p.slips(h, rows, p.own(h, rows)).forEach(([q, v, k, tol]) => { if (wrong(q) && !named.has(q) && near(Number(answers[q]), v, tol)) { out.add(k); named.add(q); } });
    marks.forEach(m => { if (!m.right && !m.num) out.add(REASON[id][m.id]); if (!m.right && m.num && !m.own && !named.has(m.id)) out.add(HOW[id][m.id]); });
    return [...out];
  }

  const api = { PRACTICALS, KNOWN, XS, MIXES, BLANK, run, row, same, kept, line, last, cross, mark, grade, slips };
  root.HardwaterPracticals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
