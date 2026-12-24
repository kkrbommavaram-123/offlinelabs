/* The eight practicals: what is hidden, what a student can write down, and the marking.
   No page code and no text: messages are returned as keys of strings.json.
   A row of the notebook is { w, say, ok, truth }: w names what was put together, say is the key of what the student saw.
   When the student reads an instrument, say is "num", v is the reading, unit its unit and truth the right value.
   An answer counts as proved only when the right notes leave no other answer. */
(function (root) {
  const K = root.MixturesKernel || require('./kernel.js');
  const pick = (rnd, list) => list[Math.floor(rnd() * list.length)];
  function shuffle(rnd, list) { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  const under = (letters, list) => Object.fromEntries([...letters].map((u, i) => [u, list[i]])), letters = h => Object.keys(h).filter(u => /^[A-DPQ]$/.test(u));
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  // The unknown on a sheet of paper is a pair such as "tartrazine+brilliant", the lower spot first
  const paper = (kind, more) => Object.assign({
    kind, says: [], make: rnd => ({ mix: pick(rnd, K.pairs(kind)).join('+'), front: 80 + Math.floor(rnd() * 29) / 2 }),
    fields: () => [...(K.PAPER[kind].sprays.length > 1 ? [['spray', K.PAPER[kind].sprays]] : []), ['read', ['front', 'low', 'high', ...Object.keys(K.PAPER[kind].rf)]]],
    bench: (h, w) => ({ kind, X: h.mix.split('+'), front: h.front, spray: w.spray || 'bare', read: w.read }),
    ask(h) { const x = h.mix.split('+'), rf = K.PAPER[kind].rf, list = Object.keys(rf); return [['low', list, x[0]], ['high', list, x[1]], ['rf', null, rf[x[1]], 0.04]]; }
  }, more);
  /* right: the right prediction.  cfg: the right choice in the set-up.  need: rows before the end can be reached.
     fields(h, w): what can be chosen, which may hang on what is chosen already.
     ask(h): the questions at the end, as [id, list of answers, right answer]. Without a list the student types a number: the third entry is the
     right value and the fourth how far off it may be. */
  const PRACTICALS = {
    tell: {
      kind: 'tell', right: 1, cfg: 2, need: 4, says: ['clear', 'dim', 'grains', 'beam.none', 'beam.path', 'paper.clean', 'paper.solid', 'stays', 'sinks'],
      make(rnd) { for (;;) { const s = shuffle(rnd, K.SAMPLES).slice(0, 4); if (new Set(s.map(x => K.TYPE[x])).size === 3) return under('ABCD', s); } },
      fields: h => [['sample', letters(h)], ['test', K.TESTS]], bench: (h, w) => ({ kind: 'tell', sample: h[w.sample], test: w.test }),
      ask: h => letters(h).map(u => [u, K.TYPES, K.TYPE[h[u]]])
    },
    split: {
      kind: 'split', right: 2, cfg: 0, need: 5, says: ['part.layers', 'part.frost', 'part.violet', 'part.oil', 'part.paper', 'part.still'],
      make: () => ({}), fields: () => [['mixture', K.MIXTURES], ['method', K.METHODS]], bench: (h, w) => ({ kind: 'split', mixture: w.mixture, method: w.method }),
      ask: () => K.MIXTURES.map(m => [m, K.METHODS, K.BEST[m][0]])
    },
    dyes: paper('dyes', { right: 0, cfg: 1, need: 4 }),
    ions: paper('ions', { right: 1, cfg: 2, need: 4 }),
    sol: {
      kind: 'sol', right: 2, cfg: 1, need: 5, says: ['red', 'yellow', 'dim', 'clear', 'beam.none', 'beam.path', 'flakes', 'sinks'],
      make: rnd => under('PQ', shuffle(rnd, K.SOLS)),
      fields: (h, w) => [['what', ['iron', 'starch', 'P', 'Q']], ...(h[w.what] ? [] : [['water', ['boil', 'cold']]]), ['look', K.LOOKS]],
      bench: (h, w) => (h[w.what] ? { kind: 'sol', what: 'ready', sol: h[w.what], look: w.look } : { kind: 'sol', what: w.what, water: w.water, look: w.look }),
      ask: h => [['iron', ['boil', 'cold'], 'boil'], ['starch', ['boil', 'cold'], 'boil'], ...['P', 'Q'].map(u => [u, ['philic', 'phobic'], K.PHOBIC[h[u]] ? 'phobic' : 'philic'])]
    },
    dialysis: {
      kind: 'dialysis', right: 0, cfg: 1, need: 4, says: ['solid.white', 'solid.faint', 'bag.red'],
      make: rnd => ({ need: pick(rnd, K.NEEDS) }), fields: () => [['trough', ['fresh', 'same']], ['n', K.HALVES], ['test', ['silver', 'colour']]],
      bench: (h, w) => ({ kind: 'dialysis', need: h.need, water: w.trough, n: w.n, test: w.test }),
      ask: h => [['time', ['3', '4', '5', '6', '7', '8'], String(h.need)], ['change', ['yes', 'no'], 'yes'], ['stays', ['sol', 'ions', 'both'], 'sol']]
    },
    emulsion: {
      kind: 'emulsion', right: 1, cfg: 0, need: 4, says: [],
      make(rnd) { for (;;) { const s = shuffle(rnd, Object.keys(K.AGENTS)).slice(0, 3); if (new Set(s.map(K.holds)).size === 2) return Object.assign(under('ABC', s), { speed: Math.round(80 + rnd() * 40) / 100 }); } },
      fields: h => [['agent', ['nothing', ...letters(h)]], ['oil', Object.keys(K.OILS)]], bench: (h, w) => ({ kind: 'emulsion', agent: h[w.agent] || w.agent, oil: w.oil, speed: h.speed }),
      ask(h) { const t = bestTime(h) / K.apart({ agent: 'nothing', oil: 'mustard', speed: h.speed }); return [...letters(h).map(u => [u, ['yes', 'no'], K.holds(h[u]) ? 'yes' : 'no']), ['times', null, t, 0.08 * t]]; }
    },
    water: {
      kind: 'water', right: 1, cfg: 2, need: 6, says: ['smell.mud', 'smell.none', 'smell.pool', 'germs.many', 'germs.few', 'germs.none'],
      make: rnd => ({ best: pick(rnd, [20, 30, 40, 50]) }), fields: () => [['dose', K.DOSES], ['step', K.STEPS], ['test', K.CHECKS]],
      bench: (h, w) => ({ kind: 'water', best: h.best, dose: w.dose, step: w.step, test: w.test }),
      ask: h => [['dose', K.DOSES.slice(1).map(String), String(h.best)], ['smell', K.STEPS.slice(1), 'carbon'], ['germs', K.STEPS.slice(1), 'chlorine']]
    }
  };
  // The longest time that mustard oil and water stay mixed with one of the three
  const bestTime = h => Math.max(...letters(h).map(u => K.apart({ agent: h[u], oil: 'mustard', speed: h.speed })));

  const truthOf = b => (K.unit(b) ? K.value(b) : [...K.truths(b)][0]);   // the most telling true thing
  function row(id, h, w, say) {   // say: a key, or the number that was read
    const p = PRACTICALS[id], b = p.bench(h, w), own = Object.fromEntries(p.fields(h, w).map(([f]) => [f, w[f]])), unit = K.unit(b), truth = truthOf(b);
    return unit ? { w: own, say: 'num', v: say, unit, ok: Math.abs(say - truth) <= K.near(b), truth } : { w: own, say, ok: K.truths(b).has(say), truth };
  }

  // ---------- what the notes prove ----------
  // For the jars with letters: every sample that fits the right notes, and the types that are still possible
  const fits = (u, notes) => K.SAMPLES.filter(s => notes.filter(r => r.w.sample === u).every(r => K.see(s, r.w.test).includes(r.say)));
  const types = (u, notes) => new Set(fits(u, notes).map(s => K.TYPE[s]));
  function advice(h, notes, u) {   // the test that leaves the fewest types
    const list = K.TESTS.map(test => { const more = [...notes, row('tell', h, { sample: u, test }, K.see(h[u], test)[0])]; return { test, n: types(u, more).size, left: fits(u, more).length }; });
    const now = fits(u, notes).length; return { k: 'help.test', u, test: list.filter(x => x.left < now).sort((a, b) => a.n - b.n || a.left - b.left)[0].test };
  }
  // The same test with boiling and with cold water proves something only when one of the two notes could not have come from the other glass
  function apart(good, what, look) {
    const at = water => good.filter(r => r.w.what === what && r.w.water === water && r.w.look === look).map(r => r.say), truths = water => K.sol({ what, water, look });
    return at('boil').some(a => at('cold').some(b => !truths('cold').includes(a) || !truths('boil').includes(b)));
  }
  const CLOUDY = ['solid.white', 'solid.faint'];
  /* exam: { id, h, rows, answers }. Returns one mark for each question: { id, truth, got, right, proved, help }.
     help names a test that would have settled it: { k, ... } with what the sentence needs. */
  function mark(exam) {
    const { id, h, rows, answers } = exam, p = PRACTICALS[id], good = rows.filter(r => r.ok && !(id === 'tell' && h[r.w.sample] === 'sand' && r.say === 'clear'));   // clear liquid over sand is seen rightly, but it proves nothing
    const saw = (w, says) => good.some(r => Object.keys(w).every(k => r.w[k] === w[k]) && (!says || says.includes(r.say)));
    return p.ask(h).map(([q, list, truth, far]) => {
      let proved = false, help = null;
      if (id === 'tell') { proved = types(q, good).size === 1; if (!proved) help = advice(h, good, q); }
      else if (id === 'split') { proved = saw({ mixture: q, method: truth }); help = { k: 'help.split', m: q, w: truth }; }
      else if (p.kind in K.PAPER) {
        if (q === 'rf') { proved = saw({ read: 'high' }) && saw({ read: 'front' }); help = { k: 'help.rf' }; }
        else { proved = saw({ read: q }) && saw({ read: truth }); help = { k: 'help.' + q, s: truth }; }
      } else if (id === 'sol') {
        if (h[q]) { proved = saw({ what: q, look: 'drops' }); help = { k: 'help.drops', u: q }; }
        else { proved = K.LOOKS.some(look => apart(good, q, look)); help = { k: 'help.' + q }; }
      } else if (id === 'dialysis') {
        const n = h.need, at = (trough, k, says) => saw({ trough, n: k, test: 'silver' }, says);
        if (q === 'time') { proved = at('fresh', n, ['none']) && at('fresh', n - 1, CLOUDY); help = { k: 'help.time', a: n - 1, b: n }; }
        if (q === 'change') { proved = K.HALVES.some(k => at('fresh', k, ['none']) && at('same', k, CLOUDY)); help = { k: 'help.change', b: n }; }
        if (q === 'stays') { proved = saw({ test: 'colour' }) && saw({ test: 'silver' }, CLOUDY); help = { k: 'help.stays' }; }
      } else if (id === 'emulsion') {
        const both = (u, oil) => saw({ agent: 'nothing', oil }) && saw({ agent: u, oil });
        if (q === 'times') { proved = letters(h).filter(u => K.holds(h[u])).every(u => both(u, 'mustard')) && letters(h).some(u => both(u, 'mustard')); help = { k: 'help.times' }; }
        else { proved = Object.keys(K.OILS).some(oil => both(q, oil)); help = { k: 'help.agent', u: q }; }
      } else {
        const ntu = d => saw({ dose: d, step: 'stand', test: 'ntu' }), b = h.best;
        if (q === 'dose') { proved = [b - 10, b, b + 10].every(ntu); help = { k: 'help.dose', a: b - 10, b, c: b + 10 }; }
        if (q === 'smell') { proved = saw({ step: 'sand', test: 'smell' }) && saw({ step: 'carbon', test: 'smell' }); help = { k: 'help.smell' }; }
        if (q === 'germs') { proved = saw({ step: 'carbon', test: 'germs' }) && saw({ step: 'chlorine', test: 'germs' }); help = { k: 'help.germs' }; }
      }
      const got = answers[q], right = list ? got === truth : Math.abs(number(got) - truth) <= far;
      return { id: q, truth, got, right, proved, help: proved ? null : help };
    });
  }
  const number = s => { const t = String(s == null ? '' : s).trim().replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[,٫]/, '.').replace(/\s*(?:mm|min|NTU|×)$/i, ''); return /^\d*\.?\d+$|^\d+\.$/.test(t) ? Number(t) : NaN; };
  /* all: every answer is right and proved, and every note is right;  notes: so are the answers, but a note is wrong;
     some: right, but not all proved;  not: an answer is wrong */
  function grade(exam, marks) { return !marks.every(m => m.right) ? 'not' : !marks.every(m => m.proved) ? 'some' : exam.rows.every(r => r.ok) ? 'all' : 'notes'; }
  // Slips that lead to a wrong answer, found in the answers. Each is told once.
  function slips(exam) {
    const { id, h } = exam, out = new Set(), wrong = mark(exam).filter(m => m.got && !m.right), took = (a, b) => wrong.some(m => m.got === a && m.truth === b), swapped = (a, b) => took(a, b) || took(b, a);
    if (id === 'tell') { if (swapped('colloid', 'solution')) out.add('slip.beam'); if (swapped('colloid', 'suspension')) out.add('slip.settle'); if (swapped('solution', 'suspension')) out.add('slip.filter'); }
    if (id === 'split') wrong.forEach(m => out.add(m.got === 'funnel' ? 'slip.funnel' : m.id === 'amSalt' && m.got === 'filter' ? 'slip.dissolve' : m.got === 'filter' ? 'slip.paper' : m.got === 'sublime' ? 'slip.heat' : m.id === 'oilWater' ? 'slip.oil' : 'slip.extract'));
    if (PRACTICALS[id].kind in K.PAPER) {
      const x = h.mix.split('+'), rf = K.PAPER[id].rf, spots = wrong.filter(m => m.id !== 'rf');
      if (spots.length === 2 && spots.every(m => m.got !== m.truth && x.includes(m.got))) out.add('slip.swap'); else if (swapped('brilliant', 'indigo') || swapped('allura', 'erythrosine')) out.add('slip.colour'); else if (spots.length) out.add('slip.match');
      wrong.filter(m => m.id === 'rf').forEach(m => { const v = number(m.got), near = a => Math.abs(v - a) <= 0.04 * Math.max(1, a); if (v > 4) out.add('slip.distance'); else if (near(1 / rf[x[1]]) || v > 1.04) out.add('slip.turned'); else if (near(rf[x[0]])) out.add('slip.lower'); });
    }
    if (id === 'sol') wrong.forEach(m => { if (h[m.id]) out.add('slip.phobic'); else if (exam.rows.some(r => r.w.what === m.id && r.w.water === 'cold')) out.add('slip.cold'); });
    if (id === 'dialysis') wrong.forEach(m => out.add(m.id === 'time' ? (Number(m.got) < Number(m.truth) ? 'slip.early' : 'slip.late') : m.id === 'change' ? 'slip.same' : 'slip.bag'));
    if (id === 'emulsion') wrong.forEach(m => {
      if (m.id !== 'times') { out.add('slip.agent'); return; } const v = number(m.got), a = bestTime(h), b = a / m.truth, near = x => Math.abs(v - x) <= 0.08 * x;
      const used = Object.keys(K.OILS).filter(oil => exam.rows.some(r => r.w.oil === oil)), mixed = used.flatMap(p => used.filter(q => q !== p).map(q => ['slip.oils', m.truth * K.OILS[p] / K.OILS[q]]));   // one time from each of two oils
      const like = [['slip.upside', 1 / m.truth], ['slip.minus', a - b], ['slip.divide', a], ...mixed].filter(([, x]) => near(x)).sort((x, y) => Math.abs(v / x[1] - 1) - Math.abs(v / y[1] - 1))[0]; if (like) out.add(like[0]);
    });
    if (id === 'water') wrong.forEach(m => out.add(m.id === 'dose' ? (Number(m.got) > Number(m.truth) ? 'slip.more' : 'slip.less') : m.id === 'smell' ? 'slip.smell' : 'slip.germs'));
    return [...out];
  }

  const api = { PRACTICALS, letters, bestTime, truthOf, row, same, mark, grade, slips, number };
  root.MixturesPracticals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
