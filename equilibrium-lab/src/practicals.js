/* The five practicals: what is hidden, what has to be written down, and the marking.
   No page code and no text: messages are returned as keys of strings.json.
   A row of the notebook is { w, read, truth, ok }: w the choices, read a number or the key of what was seen.
   A reading that is taken again replaces the older one.  An answer counts as proved only when the notes hold the right readings that it needs. */
(function (root) {
  const K = root.EquilibriumKernel || require('./kernel.js');
  const pick = (rnd, list) => list[Math.floor(rnd() * list.length)], between = (rnd, a, b, step) => Number((a + step * Math.floor(rnd() * ((b - a) / step + 1 + 1e-9))).toFixed(4));
  function shuffle(rnd, list) { const l = list.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; }
  const under = (letters, list) => Object.fromEntries([...letters].map((u, i) => [u, list[i]]));
  const abs = tol => () => tol, part = p => v => Math.abs(v) * p, near = (a, b, tol) => Math.abs(a - b) <= tol + 1e-9;
  const ABCD = ['A', 'B', 'C', 'D'], AB = ['A', 'B'], PQR = ['P', 'Q', 'R'], PQRS = ['P', 'Q', 'R', 'S'], WARM = [0, 10, 20, 30, 40, 50, 60, 80], GRAMS = [0, 1, 2, 3], DAYS = [0, 1, 2, 4, 7, 10], FLASKS = ['blank', 'one', 'two', 'three'];
  const fits = (r, w) => Object.keys(w).every(k => r.w[k] === w[k]), good = (rows, w) => rows.filter(r => r.ok && fits(r, w)), has = (rows, w) => good(rows, w).length > 0;
  const last = (rows, w) => { const l = rows.filter(r => fits(r, w)); return l.length ? l[l.length - 1].read : NaN; };

  // What a bottle may hold after the right notes about it
  const maybe = (rows, u) => K.BOTTLES.filter(add => good(rows, { add: u }).every(r => K.redLook({ tube: r.w.tube, add }) === r.read));
  // A salt can be named when a good reading with it differs from the liquid alone, in the right liquid. Common salt has to fail in both liquids.
  const plain = (rows, liquid) => good(rows, { liquid }).some(r => r.w.g === 0), dosed = (rows, liquid, solid) => good(rows, { liquid, solid }).some(r => r.w.g > 0);
  const own2 = { ethanoate: 'acid', ammonium: 'base' };
  // Two sealed tubes of one flask that were opened on different days and show the same: nothing changes any more. This may be so before day 7.
  const settled = (h, rows, flask) => { const end = run('ester', h, { flask, day: Infinity }), l = good(rows, { flask }).filter(r => r.w.day > 0 && (r.w.day >= 7 || Math.abs(r.truth - K.reading(end)) <= K.NEAR.titre)); return l.length > 1; };
  const latest = (rows, flask) => DAYS.slice().reverse().map(day => last(rows, { flask, day })).find(Number.isFinite), blankOf = rows => { const v = DAYS.map(day => last(rows, { flask: 'blank', day })).filter(Number.isFinite); return v.length ? v.reduce((a, x) => a + x, 0) / v.length : NaN; };
  // The bath X on the student's own curve
  function cross(p, level) { for (let i = 1; i < p.length; i++) if ((p[i - 1][1] - level) * (p[i][1] - level) <= 0 && p[i][1] !== p[i - 1][1]) return p[i - 1][0] + (level - p[i - 1][1]) / (p[i][1] - p[i - 1][1]) * (p[i][0] - p[i - 1][0]); return NaN; }

  /* kind: the bench.  fields: what the student chooses.  bench(h, w): what then stands on it.  right, cfg: the right prediction and the right choice in the set-up.
     need: rows before the end can be reached.  graph: there is one.  ask(h): [id, unit, right number, digits, tolerance] or [id, list, right answer].  know: questions that no reading can answer.
     own(h, rows): the numbers that follow from what the student wrote down.  proof(q, h, rows): null when the notes prove the answer, otherwise what to do: { k, ...words }.
     slips(h, rows, own): numbers that a common mistake gives: [id, value, key, how near]. */
  const PRACTICALS = {
    iron: {
      kind: 'red', right: 0, cfg: 1, need: 6, know: ['calm'], fields: [['tube', K.TUBES], ['add', ABCD]], make: rnd => under('ABCD', shuffle(rnd, K.BOTTLES)),
      bench: (h, w) => ({ kind: 'red', tube: w.tube, add: h[w.add] }),
      ask: h => [...ABCD.map(u => [u, K.BOTTLES, h[u]]), ['shift', ['right', 'left', 'stay'], 'right'], ['fade', ['takes', 'thins', 'cools'], 'takes'], ['calm', ['both', 'none', 'one'], 'both']],
      own: () => ({}),
      proof(q, h, rows) {
        if (q === 'calm') return null; const at = t => ABCD.find(u => h[u] === t);
        if (q === 'shift') return has(rows, { tube: 'red', add: at('iron') }) || has(rows, { tube: 'red', add: at('thio') }) ? null : { k: 'help.red', u: at('iron') };
        if (q === 'fade') return has(rows, { tube: 'red', add: at('alkali') }) ? null : { k: 'help.red', u: at('alkali') };
        if (maybe(rows, q).length === 1) return null; const tube = ['red', 'iron', 'thio'].find(x => !has(rows, { tube: x, add: q })); return { k: 'help.' + (tube || 'red'), u: q };
      },
      slips: () => []
    },
    cobalt: {
      kind: 'cobalt', right: 1, cfg: 2, need: 7, graph: true, fields: [['add', ['none', ...AB]], ['t', [...WARM, 'X']]], make: rnd => ({ acid: pick(rnd, AB), x: between(rnd, 14, 44, 1) }),
      bench: (h, w) => ({ kind: 'cobalt', add: w.add === 'none' ? 'none' : w.add === h.acid ? 'acid' : 'water', t: w.t === 'X' ? h.x : w.t }),
      ask: h => [['acid', AB, h.acid], ['x', '°C', h.x, 0, abs(8)], ['warm', ['tored', 'toblue', 'nochange'], 'toblue'], ['heat', ['takesin', 'givesout', 'noheat'], 'takesin']],
      own: (h, rows) => ({ x: cross(points('cobalt', rows), level('cobalt', h, rows)) }),
      proof(q, h, rows) {
        if (q === 'acid') return WARM.some(t => has(rows, { add: 'none', t }) && AB.some(u => has(rows, { add: u, t }) && Math.abs(good(rows, { add: u, t })[0].truth - good(rows, { add: 'none', t })[0].truth) >= 2)) ? null : { k: 'help.bottles' };
        const n = WARM.filter(t => has(rows, { add: 'none', t })); if (q !== 'x') return n.length > 1 && n[n.length - 1] - n[0] >= 20 ? null : { k: 'help.warm' };
        if (!has(rows, { add: 'none', t: 'X' })) return { k: 'help.bath' }; const low = WARM.filter(t => t <= h.x).pop(), high = WARM.find(t => t > h.x), open = [low, high].find(t => !n.includes(t)); if (open == null) return null;
        const p = points('cobalt', good(rows, {})), x = cross(p, level('cobalt', h, rows)); return n.some(t => t <= h.x) && n.some(t => t > h.x) && near(x, h.x, 8) ? null : { k: 'help.near', t: open };   // baths further away will do when the line between them still leads to X
      },
      slips: (h, rows) => [['x', last(rows, { add: 'none', t: 'X' }), 'slip.shade', 0.6]]
    },
    common: {
      kind: 'ph', right: 2, cfg: 0, need: 6, know: ['idle'], fields: [['liquid', ['acid', 'base']], ['solid', PQR], ['g', GRAMS]], make: rnd => Object.assign(under('PQR', shuffle(rnd, K.SALTS)), { ca: between(rnd, 0.05, 0.2, 0.01), cb: between(rnd, 0.05, 0.2, 0.01) }),
      bench: (h, w) => ({ kind: 'ph', liquid: w.liquid, c: w.liquid === 'acid' ? h.ca : h.cb, solid: h[w.solid], g: w.g }),
      ask: h => [...PQR.map(u => [u, K.SALTS, h[u]]), ['times', '', fall(h, K.reading), 0, part(0.1)], ['ions', ['fewer', 'more', 'equal'], 'fewer'], ['idle', ['foreign', 'weak', 'slow'], 'foreign']],
      own(h, rows) { const u = PQR.find(x => h[x] === 'ethanoate'); return { times: Math.pow(10, last(rows, { liquid: 'acid', solid: u, g: 1 }) - last(rows, { liquid: 'acid', g: 0 })) }; },
      proof(q, h, rows) {
        if (q === 'idle') return null; const at = PQR.find(u => h[u] === 'ethanoate');
        if (q === 'times' || q === 'ions') return !plain(rows, 'acid') ? { k: 'help.plain', liquid: 'acid' } : (q === 'ions' ? dosed(rows, 'acid', at) : has(rows, { liquid: 'acid', solid: at, g: 1 })) ? null : { k: 'help.dose', u: at, liquid: 'acid' };
        const need = own2[h[q]] ? [own2[h[q]]] : ['acid', 'base']; for (const l of need) { if (!plain(rows, l)) return { k: 'help.plain', liquid: l }; if (!dosed(rows, l, q)) return { k: 'help.dose', u: q, liquid: l }; } return null;
      },
      slips(h, rows, o) { const u = PQR.find(x => h[x] === 'ethanoate'), a = last(rows, { liquid: 'acid', g: 0 }), b = last(rows, { liquid: 'acid', solid: u, g: 1 }); return [['times', b - a, 'slip.log', 0.06], ['times', b / a, 'slip.divide', 0.06], ['times', 1 / o.times, 'slip.upside', 0.002]]; }
    },
    ester: {
      kind: 'ester', right: 1, cfg: 0, need: 6, graph: true, know: ['cat'], fields: [['flask', FLASKS], ['day', DAYS]], make: rnd => ({ k: between(rnd, 2.4, 5, 0.1), blank: between(rnd, 1, 2.6, 0.1) }),
      bench: (h, w) => ({ kind: 'ester', flask: w.flask, day: w.day, k: h.k, blank: h.blank }),
      ask: h => [['left', 'mol', K.acidLeft(K.FLASKS.one, h.k, Infinity) / 1000, 4, abs(0.0003)], ['k', '', h.k, 1, part(0.08)], ['two', ['same', 'larger', 'smaller'], 'same'], ['sides', ['meet', 'apart', 'part'], 'meet'], ['cat', ['quick', 'push', 'brake'], 'quick']],
      own(h, rows) { const left = latest(rows, 'one') - blankOf(rows), x = 40 - left; return { left: left / 1000, k: x * x / (left * left) }; },
      proof(q, h, rows) {
        if (q === 'cat') return null; if (!has(rows, { flask: 'blank' })) return { k: 'help.blank' };
        const need = q === 'two' ? ['one', 'two'] : q === 'sides' ? ['one', 'three'] : ['one'], open = need.find(f => !settled(h, rows, f)); return open ? { k: 'help.wait', flask: open } : null;
      },
      slips(h, rows, o) { const v = latest(rows, 'one'), n = 40 - v; return [['left', v / 1000, 'slip.blank', 0.0002], ['k', n * n / (v * v), 'slip.blank', 0.06], ['k', 1 / o.k, 'slip.over', 0.03], ['k', Math.sqrt(o.k), 'slip.square', 0.06], ['left', 0.04 - o.left, 'slip.gone', 0.0002]]; }
    },
    reverse: {
      kind: 'change', right: 0, cfg: 1, need: 8, know: ['heat', 'arrow'], fields: [['tube', PQRS], ['stage', K.STAGES]],
      make(rnd) { return under('PQRS', shuffle(rnd, ['copper', 'chromate', ...shuffle(rnd, ['ammonium', 'carbonate', 'sugar']).slice(0, 2)])); },
      bench: (h, w) => ({ kind: 'change', thing: h[w.tube], stage: w.stage }),
      ask: h => [...PQRS.map(u => [u, ['yes', 'no'], K.undone(h[u]) ? 'yes' : 'no']), ['acid', ['tochromate', 'todichromate', 'nowhere'], 'todichromate'], ['heat', ['givesheat', 'takesheat', 'nothing'], 'givesheat'], ['arrow', ['both', 'none', 'one'], 'both']],
      own: () => ({}),
      proof(q, h, rows) {
        if (q === 'heat' || q === 'arrow') return null; const u = q === 'acid' ? PQRS.find(x => h[x] === 'chromate') : q, open = (q === 'acid' ? ['start', 'there'] : K.STAGES).find(stage => !has(rows, { tube: u, stage })); return open ? { k: 'help.stage', u, stage: open } : null;
      },
      slips: () => []
    }
  };
  // How many times smaller [H+] gets when 1 g of ethanoate goes into the acid
  function fall(h, read) { const at = g => read({ kind: 'ph', liquid: 'acid', c: h.ca, solid: 'ethanoate', g }); return Math.pow(10, at(1) - at(0)); }
  // The points of the graph: [x, y], from small to large
  function points(id, rows, flask) {
    return (id === 'cobalt' ? WARM.map(t => [t, last(rows, { add: 'none', t })]) : DAYS.map(day => [day, last(rows, { flask, day })])).filter(p => Number.isFinite(p[1]));
  }
  // The height at which something has to be read off the graph
  const level = (id, h, rows) => (id === 'cobalt' ? last(rows, { add: 'none', t: 'X' }) : NaN);

  // A reading that was taken again replaces the older one
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), kept = rows => rows.filter((r, i) => !rows.slice(i + 1).some(x => same(x.w, r.w)));
  const run = (id, h, w) => Object.assign(PRACTICALS[id].bench(h, w), { n: 1 });   // the bench once it has run
  function row(id, h, w, read) { const b = run(id, h, w), truth = K.reading(b); return { w: Object.assign({}, w), read, truth, ok: K.near(K.inst(b), read, truth) }; }

  /* exam: { id, h, rows, answers }. Returns one mark for each question: { id, num, unit, digits, truth, got, right, proved, help, know, own }.
     own: the number is wrong, but it follows from what the student wrote down. */
  function mark(exam) {
    const { id, h, answers } = exam, rows = kept(exam.rows), p = PRACTICALS[id], own = p.own(h, rows);
    return p.ask(h).map(([q, a, truth, digits, tol]) => {
      const num = typeof a === 'string', got = answers[q], help = p.proof(q, h, rows), right = num ? near(Number(got), truth, tol(truth)) : got === truth;
      return { id: q, num, unit: num ? a : '', digits: num ? digits : 0, truth, got, right, proved: !help, help, know: !!p.know && p.know.includes(q), own: num && !right && near(Number(got), own[q], tol(truth) / 2) };
    });
  }
  const grade = (exam, marks) => (!marks.every(m => m.right) ? 'not' : !marks.every(m => m.proved) ? 'some' : kept(exam.rows).every(r => r.ok) ? 'all' : 'notes');
  // Why a choice was wrong
  const REASON = {
    iron: { A: 'slip.bottles', B: 'slip.bottles', C: 'slip.bottles', D: 'slip.bottles', shift: 'slip.shift', fade: 'slip.fade', calm: 'slip.calm' }, cobalt: { acid: 'slip.acid', warm: 'slip.warm', heat: 'slip.heat' },
    common: { P: 'slip.salts', Q: 'slip.salts', R: 'slip.salts', ions: 'slip.ions', idle: 'slip.idle' }, ester: { two: 'slip.two', sides: 'slip.sides', cat: 'slip.cat' },
    reverse: { P: 'slip.back', Q: 'slip.back', R: 'slip.back', S: 'slip.back', acid: 'slip.chromate', heat: 'slip.warmth', arrow: 'slip.calm' }
  };
  // How a number is worked out, when no known mistake explains the wrong one
  const HOW = { cobalt: { x: 'slip.cross' }, common: { times: 'slip.times' }, ester: { left: 'slip.left', k: 'slip.k' } };
  // Mistakes behind a wrong answer. Each is told once.
  function slips(exam) {
    const { id, h, answers } = exam, rows = kept(exam.rows), p = PRACTICALS[id], out = new Set(), named = new Set(), marks = mark(exam), wrong = q => marks.some(m => m.id === q && !m.right);
    p.slips(h, rows, p.own(h, rows)).forEach(([q, v, k, tol]) => { if (wrong(q) && near(Number(answers[q]), v, tol)) { out.add(k); named.add(q); } });
    marks.forEach(m => { if (!m.right && !m.num) out.add(REASON[id][m.id]); if (!m.right && m.num && !m.own && !named.has(m.id)) out.add(HOW[id][m.id]); });
    return [...out];
  }

  const api = { PRACTICALS, WARM, GRAMS, DAYS, FLASKS, run, row, same, kept, points, level, cross, fall, maybe, mark, grade, slips };
  root.EquilibriumPracticals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
