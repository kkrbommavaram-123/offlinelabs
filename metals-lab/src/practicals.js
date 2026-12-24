/* The eight practicals: what is hidden, what a student can write down, and the marking.
   No page code and no text: messages are returned as keys of strings.json.
   A row of the notebook is { w, say, ok, truth }: w names what was put together, say is the key of what the student saw.
   An answer counts as proved only when the right notes leave no other answer. */
(function (root) {
  const K = root.MetalKernel || require('./kernel.js');
  const pick = (rnd, list) => list[Math.floor(rnd() * list.length)];
  function shuffle(rnd, list) { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  const under = (letters, list) => Object.fromEntries([...letters].map((u, i) => [u, list[i]]));
  const SOLIDS = Object.keys(K.SOLIDS).filter(x => x !== 'Cu'), letters = h => Object.keys(h).filter(u => /^[A-Z]$/.test(u));

  /* kind: the bench.  fields(h, w): what the student chooses before a test: [name in w, list of values].
     bench(h, w): what then stands on the bench.  says: what can be written down.  need: rows before the end can be reached.
     right: the right prediction.  cfg: the right choice in the set-up.  ask(h): the questions at the end, as [id, list of answers, right answer]. */
  const PRACTICALS = {
    order: {
      kind: 'strip', right: 1, cfg: 2, need: 3, says: ['coat.redBrown', 'coat.silver', 'coat.dark', 'fizz', 'cloud', 'fade.blue', 'fade.green', 'turn.blue', 'turn.green'],
      make: rnd => under('ABCD', shuffle(rnd, shuffle(rnd, ['Zn', 'Fe', 'Cu', 'Ag', pick(rnd, ['Mg', 'Al'])]).slice(0, 4))),
      fields: h => [['metal', letters(h)], ['salt', [...letters(h), 'H']]],
      bench: (h, w) => ({ kind: 'strip', metal: h[w.metal], salt: w.salt === 'H' ? 'H' : h[w.salt], rubbed: true }),
      ask: h => ranking(h).map((u, i) => [String(i + 1), letters(h), u])
    },
    acid: {
      kind: 'solid', right: 2, cfg: 0, need: 3, says: ['fizz', 'quiet', 'turn.blue', 'turn.green', 'sign.pop', 'sign.out', 'sign.burns', 'sign.milky', 'sign.clear'],
      make(rnd) { for (;;) { const s = shuffle(rnd, SOLIDS).slice(0, 3); if (new Set(s.map(x => K.SOLIDS[x].sort)).size > 1) return under('PQR', s); } },
      fields: h => [['solid', letters(h)], ['tool', K.TOOLS]],
      bench: (h, w) => ({ kind: 'solid', solid: h[w.solid], acid: 'h2so4', tool: w.tool }),
      ask: h => letters(h).map(u => [u, K.SORTS, K.SOLIDS[h[u]].sort])
    },
    bases: {
      kind: 'pair', right: 1, cfg: 1, need: 5, says: ['lit.red', 'lit.blue', 'fizz', 'quiet', 'sign.pop', 'sign.out', 'sign.burns', 'sign.milky', 'sign.clear'],
      make: rnd => under('PQR', shuffle(rnd, K.BOTTLES)),
      fields: (h, w) => [['bottle', letters(h)], ['test', K.TESTS], ...(w && K.paper(w) ? [] : [['tool', K.TOOLS]])],
      bench: (h, w) => ({ kind: 'pair', bottle: h[w.bottle], test: w.test, tool: w.tool }),
      ask: h => letters(h).map(u => [u, K.BOTTLES, h[u]]).concat([['zn', ['acidOnly', 'alkaliOnly', 'both'], 'both'], ['co', ['acidOnly', 'alkaliOnly', 'both'], 'acidOnly']])
    },
    ph: {
      kind: 'ph', right: 1, cfg: 1, need: 4, says: Array.from({ length: 14 }, (_, n) => 'ph.' + (n + 1)),
      make(rnd) { for (;;) { const s = shuffle(rnd, K.PH_LIST).slice(0, 4), v = s.map(x => K.SAMPLES[x]).sort((a, b) => a - b); if (v[0] < 6 && v[3] > 8 && v.every((x, i) => !i || x - v[i - 1] > 1.3)) return under('ABCD', s); } },
      fields: h => [['sample', letters(h)]],
      bench: (h, w) => ({ kind: 'ph', sample: h[w.sample], ind: 'universal' }),
      ask: h => letters(h).map(u => [u, ['acid', 'neutral', 'alkali'], K.nature(K.SAMPLES[h[u]])]).concat([['low', letters(h), letters(h).reduce((a, u) => (K.SAMPLES[h[u]] < K.SAMPLES[h[a]] ? u : a))]])
    },
    rust: {
      kind: 'rust', right: 0, cfg: 1, need: 3, says: ['rust.none', 'rust.some', 'rust.much'],
      make: rnd => ({ seed: Math.floor(rnd() * 200) }),
      fields: () => [['nail', K.NAILS]],
      bench: (h, w) => ({ kind: 'rust', nail: w.nail, seed: h.seed }),
      ask: () => [['air', ['yes', 'no'], 'yes'], ['water', ['yes', 'no'], 'yes'], ['salt', ['faster', 'slower', 'same'], 'faster'], ['coat', ['stops', 'same'], 'stops']]
    },
    heating: {
      kind: 'heat', right: 1, cfg: 1, need: 6, says: ['h.melts', 'h.vapour', 'h.yellow', 'h.drops', 'h.crackle', 'h.black', 'cold.back', 'cold.changed', 'scale.same', 'scale.less'],
      make: rnd => under('ABCD', shuffle(rnd, shuffle(rnd, K.WAYS).slice(0, 4).map(way => pick(rnd, Object.keys(K.STUFF).filter(x => K.STUFF[x].way === way))))),
      fields: h => [['stuff', letters(h)], ['check', K.CHECKS]],
      bench: (h, w) => ({ kind: 'heat', stuff: h[w.stuff], check: w.check }),
      ask: h => letters(h).map(u => [u, K.WAYS, K.STUFF[h[u]].way]).concat([['new', ['coldOther', 'hotColour', 'itMelts'], 'coldOther']])
    },
    types: {
      kind: 'type', right: 2, cfg: 0, need: 4, says: ['heat', 'white', 'brown', 'coat.redBrown', 'fade.blue', 'turn.green'],
      make: rnd => under('ABCD', shuffle(rnd, Object.keys(K.REACTIONS))),
      fields: h => [['r', letters(h)]],
      bench: (h, w) => ({ kind: 'type', r: h[w.r] }),
      ask: h => letters(h).map(u => [u, K.TYPES, K.REACTIONS[h[u]].type])
    },
    halogen: {
      kind: 'halo', right: 0, cfg: 2, need: 2, says: ['turn.orange', 'turn.brown', 'top.pale', 'top.orange', 'top.purple'],
      make: rnd => under('PQR', shuffle(rnd, K.HALOGENS)),
      fields: h => [['salt', letters(h)], ['water', K.HALOGENS], ['hexane', ['no', 'yes']]],
      bench: (h, w) => ({ kind: 'halo', salt: h[w.salt], water: w.water, hexane: w.hexane === 'yes' }),
      ask: h => letters(h).map(u => [u, K.HALOGENS, h[u]])
    }
  };
  function ranking(h) { return letters(h).sort((a, b) => K.ORDER.indexOf(h[a]) - K.ORDER.indexOf(h[b])); }

  // The most telling true thing to show beside a wrong note
  const RANK = ['h.', 'cold.', 'scale.', 'lit.', 'sign.', 'top.', 'coat.', 'quiet', 'cloud', 'fizz', 'turn.', 'fade.'];
  const best = set => { for (const r of RANK) for (const k of set) if (k.startsWith(r)) return k; return [...set][0]; };
  function bestPh(p) { return 'ph.' + Math.max(1, Math.min(14, Math.round(p))); }
  const truthOf = b => (b.kind === 'ph' ? bestPh(K.SAMPLES[b.sample]) : best(K.truths(b)));
  // w keeps only what the student could see: with litmus paper there is no tool, so a tool chosen before must not make the same test look new
  function row(id, h, w, say) { const b = PRACTICALS[id].bench(h, w); return { w: Object.fromEntries(PRACTICALS[id].fields(h, w).map(([f]) => [f, w[f]])), say, ok: K.truths(b).has(say), truth: truthOf(b) }; }
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  // ---------- what the notes prove ----------
  /* order: which metal is above which. Reacting, or not reacting, is what counts, not the colour that was named.
     Bubbles of magnesium in an aluminium solution say nothing, because no aluminium comes out. */
  function relations(h, rows) {
    const all = [...letters(h), 'H'], up = {}, is = u => (u === 'H' ? 'H' : h[u]); all.forEach(a => { up[a] = {}; });
    rows.forEach(({ w: { metal: a, salt: b }, say, ok }) => { if (!ok || a === b) return; const r = K.strip({ metal: is(a), salt: is(b), rubbed: true }); if (r.odd) return; if (say === 'none') up[b][a] = true; else up[a][b] = true; });
    all.forEach(m => all.forEach(a => all.forEach(b => { if (up[a][m] && up[m][b]) up[a][b] = true; })));   // A above B and B above C
    return up;
  }
  const NEUTRAL = /^turn\./, FITS = { metal: ['fizz', 'sign.pop', 'sign.clear'], oxide: ['quiet', 'sign.burns', 'sign.clear'], carbonate: ['fizz', 'sign.out', 'sign.milky'] };
  const PAIRS = { air: [['boiled', 'rust.none']], water: [['dry', 'rust.none']], salt: [['salt', 'rust.much']], coat: [['grease', 'rust.none'], ['zinc', 'rust.none']] };

  // Every way to fill three bottles
  const orders = (h, list) => [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]].map(o => under(letters(h).join(''), o.map(i => list[i])));
  /* exam: { id, h, rows, answers }. Returns one mark for each question: { id, truth, got, right, proved, help }.
     help names a test that would have settled it: { k, ... } with what the sentence needs. */
  function mark(exam) {
    const { id, h, rows, answers } = exam, good = rows.filter(r => r.ok), out = [];
    PRACTICALS[id].ask(h).forEach(([q, , truth], n) => {
      let proved = false, help = null; const of = f => good.filter(r => r.w[f] === q);
      if (id === 'order') {
        const line = ranking(h), up = relations(h, rows), gaps = [[n - 1, n], [n, n + 1]].filter(([a, b]) => a >= 0 && b < line.length && !up[line[a]][line[b]]);
        proved = !gaps.length;
        if (!proved) { const [a, b] = gaps[0].map(i => line[i]), odd = h[a] === 'Mg' && h[b] === 'Al'; help = { k: 'help.order', a: odd ? b : a, b: odd ? a : b }; }
      } else if (id === 'acid') {
        const mine = of('solid').map(r => r.say).filter(k => !NEUTRAL.test(k)), left = K.SORTS.filter(s => mine.every(k => FITS[s].includes(k)));
        proved = left.length === 1; if (!proved) help = { k: 'help.' + truth };
      } else if (id === 'bases') {   // the three bottles are different, so what is left for one also depends on the others
        const at = b => letters(h).find(u => h[u] === b), saw = (b, test, ...says) => good.some(r => r.w.bottle === at(b) && r.w.test === test && says.includes(r.say));
        if (letters(h).includes(q)) { proved = orders(h, K.BOTTLES).filter(o => good.every(r => K.truths(PRACTICALS.bases.bench(o, r.w)).has(r.say))).every(o => o[q] === truth); if (!proved) help = { k: 'help.bottle' }; }
        else if (q === 'zn') { const no = ['hcl', 'naoh'].find(b => !saw(b, 'zinc', 'sign.pop')); proved = !no; if (no) help = { k: 'help.zn', a: at(no) }; }
        else { const no = !saw('hcl', 'carbonate', 'sign.milky') ? 'hcl' : !saw('naoh', 'carbonate', 'quiet', 'none', 'sign.clear', 'sign.burns') ? 'naoh' : null; proved = !no; if (no) help = { k: 'help.co', a: at(no) }; }
      } else if (id === 'ph') {
        proved = q === 'low' ? letters(h).every(u => good.some(r => r.w.sample === u)) : of('sample').length > 0; if (!proved) help = { k: q === 'low' ? 'help.all' : 'help.ph' };
      } else if (id === 'rust') {
        const saw = (nail, say) => good.some(r => r.w.nail === nail && r.say === say);
        proved = saw('wet', 'rust.some') && PAIRS[q].some(([nail, say]) => saw(nail, say)); if (!proved) help = { k: 'help.rust', a: 'wet', b: PAIRS[q][0][0] };
      } else if (id === 'heating') {   // a change of colour in the flame is not enough to say that something left the tube
        const saw = (u, re) => good.some(r => r.w.stuff === u && re.test(r.say)), far = letters(h).filter(u => K.STUFF[h[u]].less), near = letters(h).filter(u => !K.STUFF[h[u]].less);
        if (q === 'new') { const a = far.find(u => saw(u, /^cold/)), b = near.find(u => saw(u, /^cold/)); proved = !!a && !!b; if (!proved) help = { k: 'help.cool', a: a ? near[0] : far[0] }; }
        else { proved = saw(q, /^h\./) && (!K.STUFF[h[q]].less || saw(q, /^scale/)); if (!proved) help = { k: saw(q, /^h\./) ? 'help.weigh' : 'help.heat', a: q }; }
      } else if (id === 'types') { proved = of('r').length > 0; if (!proved) help = { k: 'help.types' }; }
      else {   // the three bottles hold three different salts, so what is left for one also depends on the others
        const [u] = [q], left = orders(h, K.HALOGENS).filter(o => good.every(r => K.truths(PRACTICALS.halogen.bench(o, r.w)).has(r.say)));
        proved = left.every(o => o[u] === truth); if (!proved) help = { k: 'help.halogen' };
      }
      out.push({ id: q, truth, got: answers[q], right: answers[q] === truth, proved, help });
    });
    return out;
  }
  /* all: every answer is right and proved, and every note is right;  notes: so are the answers, but a note is wrong;
     some: right, but not all proved;  not: an answer is wrong */
  function grade(exam, marks) { return !marks.every(m => m.right) ? 'not' : !marks.every(m => m.proved) ? 'some' : exam.rows.every(r => r.ok) ? 'all' : 'notes'; }
  // Slips that lead to a wrong answer, found in the notes and in the answers. Each is told once.
  function slips(exam) {
    const { id, h, rows } = exam, out = new Set(), marks = mark(exam), wrong = marks.filter(m => m.got && !m.right), read = wrong.filter(m => m.proved);   // read: the notes had it, so they were read wrongly
    const swapped = (a, b) => read.some(m => (m.got === a && m.truth === b) || (m.got === b && m.truth === a)), open = u => marks.some(m => m.id === u && !(m.right && m.proved));
    if (id === 'order' && marks.every((m, i) => m.got === marks[marks.length - 1 - i].truth)) out.add('slip.upside');
    if (id === 'acid' && swapped('metal', 'carbonate')) out.add('slip.gas');
    if (id === 'bases') { const mixed = wrong.some(m => ['hcl', 'naoh'].includes(m.got) && ['hcl', 'naoh'].includes(m.truth)); if (read.some(m => K.BOTTLES.includes(m.got))) out.add('slip.litmus'); if (wrong.some(m => m.id === 'co')) out.add('why.noGas'); if (wrong.some(m => m.id === 'zn') || (mixed && !read.length && rows.some(r => r.w.test === 'zinc'))) out.add('slip.zinc'); }
    if (id === 'heating' && wrong.length) out.add('slip.heat');
    if (id === 'ph' && (swapped('acid', 'alkali') || read.some(m => m.id === 'low'))) out.add('slip.scale');
    if (id === 'rust' && read.length) out.add('slip.rust');
    if (id === 'halogen' && read.length) out.add('slip.colours');
    if (id === 'halogen' && rows.some(r => r.ok && r.w.water === 'Br' && /orange$/.test(r.say) && open(r.w.salt))) out.add('slip.bromine');
    if (id === 'order') { if (rows.some(r => r.w.metal === r.w.salt)) out.add('slip.own'); if (rows.some(r => h[r.w.metal] === 'Mg' && h[r.w.salt] === 'Al')) out.add('slip.odd'); }
    if (id === 'acid' && rows.some(r => r.say === 'sign.clear' && r.ok && K.SOLIDS[h[r.w.solid]].sort === 'metal' && open(r.w.solid)) && !rows.some(r => r.say === 'sign.pop')) out.add('slip.clear');
    if (id === 'halogen' && rows.some(r => r.w.water === 'I')) out.add('slip.iodine');
    if (id === 'rust' && !rows.some(r => r.w.nail === 'wet')) out.add('slip.control');
    return [...out];
  }

  const api = { PRACTICALS, SOLIDS, letters, ranking, relations, best, truthOf, row, same, mark, grade, slips };
  root.MetalPracticals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
