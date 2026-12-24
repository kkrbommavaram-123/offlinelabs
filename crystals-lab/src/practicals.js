/* The eight practicals: what is hidden, what a student can write down, and the marking.
   No page code and no text: messages are returned as keys of strings.json.
   A row of the notebook is { w, say, ok, truth }: w names what was done, say is the key of what the student saw.
   When the student reads an instrument, say is "num", v is the reading, unit its unit and truth the right value.
   An answer counts as proved only when the right notes leave no other answer. */
(function (root) {
  const K = root.CrystalsKernel || require('./kernel.js');
  const pick = (rnd, list) => list[Math.floor(rnd() * list.length)], some = (rnd, from, to, step) => Math.round((from + Math.floor(rnd() * (Math.round((to - from) / step) + 1)) * step) * 100) / 100;
  const texts = list => list.map(String), what = h => ({ sample: h.what.split('-')[0], pure: Number(h.what.split('-')[1]) }), tubes = ['A', 'B'];
  const PLACES = ['paper', 'liquid', 'crystals'];
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  /* right: the right prediction.  cfg: the right choice in the set-up.  need: rows before the end can be reached.
     fields(h, w): what can be chosen, which may hang on what is chosen already.
     ask(h): the questions at the end, as [id, list of answers, right answer]. Without a list the student types a number: the third entry is the
     right value, the fourth how far off it may be, and the fifth the results of wrong work that may lie so near that they are refused by name. */
  const PRACTICALS = {
    way: {
      right: 1, cfg: 0, need: 6, says: ['left', 'dissolves', 'stops', 'flask', 'exact', 'falls'], make: () => ({}),
      fields: () => [['target', K.TARGETS], ['method', K.WAYS]], bench: (h, w) => ({ kind: 'way', target: w.target, method: w.method }), ask: () => K.TARGETS.map(s => [s, K.WAYS, K.best(s)])
    },
    excess: {
      right: 2, cfg: 1, need: 5, says: ['powder.left', 'powder.gone', 'crystals.blue', 'powder.white'], make: rnd => ({ c: pick(rnd, K.ACIDS), y: some(rnd, 60, 88, 1) }),
      fields: (h, w) => [['step', ['stir', 'heat', 'weigh']], w.step === 'heat' ? ['how', ['cool', 'dry']] : ['powder', K.POWDERS]], bench: (h, w) => ({ kind: 'excess', c: h.c, y: h.y, step: w.step, how: w.how, powder: w.step === 'heat' ? K.least(h.c) : w.powder }),
      ask: h => [['least', texts(K.POWDERS), String(K.least(h.c))], ['rest', ['oxide', 'vitriol', 'acid'], 'oxide'], ['how', ['cool', 'dry'], 'cool'], ['yield', null, h.y, 2]]
    },
    neutral: {
      right: 0, cfg: 2, need: 4, says: ['salt.white', 'salt.tinted'], make: rnd => ({ V: some(rnd, 18, 28, 0.1), s0: some(rnd, 0, 3, 0.1) }),
      fields: (h, w) => [['run', ['indicator', 'plain']], ...(w.run === 'plain' ? [] : [['see', ['before', 'after', 'salt']]])], bench: (h, w) => ({ kind: 'neutral', V: h.V, s0: h.s0, run: w.run, see: w.run === 'plain' ? 'salt' : w.see }),
      ask: h => [['volume', null, h.V, 0.21], ['run', ['indicator', 'plain'], 'plain'], ['mass', null, K.saltMass(h.V), 0.03 * K.saltMass(h.V)]]
    },
    precip: {
      right: 1, cfg: 2, need: 5, says: ['solid.white', 'solid.faint', 'acid.stays', 'acid.fizz'], make: rnd => ({ need: pick(rnd, K.NEEDS) }),
      fields: (h, w) => [['do', ['mix', 'acid', 'wash']], w.do === 'wash' ? ['n', K.WASHES] : ['with', K.WITHS]], bench: (h, w) => ({ kind: 'precip', need: h.need, do: w.do, with: w.do === 'wash' ? 'sulfate' : w.with, n: w.n }),
      ask: h => [['maker', K.WITHS, 'sulfate'], ['washes', texts(K.WASHES.slice(1)), String(h.need)], ['away', ['common', 'barium', 'silver'], 'common']]
    },
    clean: {
      right: 0, cfg: 1, need: 6, says: ['hot.clear', 'hot.left', 'paper.dirt', 'paper.both', 'liquor', 'empty'], make: rnd => { const s = pick(rnd, K.SAMPLES); return { what: pick(rnd, K.PURES.filter(x => x.startsWith(s))) }; },
      fields: (h, w) => [['step', ['hot', 'paper', 'crystals', 'weigh']], ['volume', K.IMPURE[what(h).sample].volumes], ...(/crystals|weigh/.test(w.step) ? [['cool', ['ice', 'room']]] : [])], bench: (h, w) => Object.assign({ kind: 'clean', step: w.step, volume: w.volume, cool: w.cool || 'ice' }, what(h)),
      ask(h) { const x = what(h), v = K.volumeFor(x.sample, x.pure); return [['volume', texts(K.IMPURE[x.sample].volumes), String(v)], ['dirt', PLACES, 'paper'], ['tint', PLACES, 'liquid'], ['share', null, share(h), 2, [share(h, 'room'), ...K.IMPURE[x.sample].volumes.filter(y => y !== v).map(y => share(h, 'ice', y)).filter(y => Math.abs(y - share(h)) > 1.05)]]]; }
    },
    melt: {
      right: 2, cfg: 0, need: 5, says: [], make: rnd => { const a = rnd() < 0.5; return { X: pick(rnd, K.SUBSTANCES), A: a ? 'crude' : 'clean', B: a ? 'clean' : 'crude', imp: some(rnd, 6, 10, 1) }; },
      fields: () => [['tube', [...tubes, ...K.SUBSTANCES]], ['rate', ['slow', 'fast']], ['read', ['start', 'end']]], bench: (h, w) => ({ kind: 'melt', X: h.X, imp: h.imp, tube: h[w.tube] || w.tube, rate: w.rate, read: w.read }),
      ask: h => [['purer', tubes, purest(h)], ['mp', null, K.MELT[h.X][0] - 0.5, 2.05], ['who', K.SUBSTANCES, h.X]]
    },
    double: {
      right: 1, cfg: 2, need: 6, says: ['green.pale', 'brown', 'stays.clear', 'cloudy', 'large', 'small'], make: rnd => ({ salt: pick(rnd, K.DOUBLES), size: Math.floor(rnd() * 4), y: some(rnd, 60, 88, 1) }),
      fields: (h, w) => [['step', ['colour', 'size', 'weigh']], w.step === 'size' ? ['speed', ['slow', 'fast']] : w.step === 'weigh' ? ['second', K.DOUBLE[h.salt].seconds] : ['acid', ['with', 'without']]],
      bench: (h, w) => ({ kind: 'double', salt: h.salt, size: h.size, y: h.y, step: w.step, acid: w.acid || 'with', speed: w.speed || 'slow', second: w.second || K.fits(h) }),
      ask: h => [['second', texts(K.DOUBLE[h.salt].seconds), String(K.fits(h))], ['acid', ['with', 'without'], 'with'], ['speed', ['slow', 'fast'], 'slow'], ['yield', null, h.y, 2]]
    },
    oxalate: {
      right: 0, cfg: 1, need: 6, says: ['brown.solid', 'solid.stays', 'green.liquid', 'green.crystals', 'yellow.powder'], make: rnd => ({ m: some(rnd, 3, 4.5, 0.1), y: some(rnd, 60, 88, 1) }),
      fields: (h, w) => [['step', ['mix', 'dissolve', 'grow', 'weigh']], ...(w.step === 'dissolve' ? [['liquid', ['water', 'oxalate']]] : w.step === 'grow' ? [['place', ['dark', 'light']]] : [])],
      bench: (h, w) => ({ kind: 'oxalate', m: h.m, y: h.y, step: w.step, liquid: w.liquid || 'oxalate', place: w.place || 'dark' }), ask: h => [['liquid', ['water', 'oxalate'], 'oxalate'], ['place', ['dark', 'light'], 'dark'], ['yield', null, h.y, 2]]
    }
  };
  for (const id in PRACTICALS) PRACTICALS[id].kind = id;
  const purest = h => (h.A === 'clean' ? 'A' : 'B');
  // The balance as a percentage of the impure sample. Without more words: at the smallest volume that dissolves everything, in ice water
  function share(h, cool = 'ice', volume) { const x = what(h); return K.value({ kind: 'clean', step: 'weigh', sample: x.sample, pure: x.pure, volume: volume || K.volumeFor(x.sample, x.pure), cool }) / K.IMPURE[x.sample].total * 100; }

  const truthOf = b => (K.unit(b) ? K.value(b) : [...K.truths(b)][0]);
  function row(id, h, w, say) {   // say: a key, or the number that was read
    const p = PRACTICALS[id], b = p.bench(h, w), own = Object.fromEntries(p.fields(h, w).map(([f]) => [f, w[f]])), unit = K.unit(b), truth = truthOf(b);
    return unit ? { w: own, say: 'num', v: say, unit, ok: Math.abs(say - truth) <= K.near(b), truth } : { w: own, say, ok: K.truths(b).has(say), truth };
  }

  /* A practical that was saved before a number of the lab was corrected (alum, December 2026): rows that the bench no longer shows are taken out,
     and the student does these tests again. Everything else stays. */
  function current(exam) {
    const p = PRACTICALS[exam.id], rows = exam.rows.filter(r => truthOf(p.bench(exam.h, r.w)) === r.truth); if (rows.length === exam.rows.length) return exam;
    return Object.assign({}, exam, { rows, result: null, step: Math.min(exam.step, 2), maxStep: Math.min(exam.maxStep, 2) });
  }

  // ---------- what the notes prove ----------
  // The substances that fit every right note about the purer tube and about the mixtures. Readings from a bath that was heated too fast do not count.
  const suspects = (h, good) => K.SUBSTANCES.filter(s => good.every(r => { const tube = h[r.w.tube] || r.w.tube; return r.w.rate !== 'slow' || tube === 'crude' || Math.abs(K.melt({ X: s, tube, imp: h.imp, rate: 'slow', read: r.w.read }) - r.v) <= 1.51; }));
  /* exam: { id, h, rows, answers }. Returns one mark for each question: { id, truth, got, right, proved, help }.
     help names a test that would have settled it: { k, ... } with what the sentence needs. */
  function mark(exam) {
    const { id, h, rows, answers } = exam, p = PRACTICALS[id], good = rows.filter(r => r.ok);
    const saw = (w, says) => good.some(r => Object.keys(w).every(k => r.w[k] === w[k]) && (!says || says.includes(r.say))), before = (list, v) => list[list.indexOf(v) - 1];
    return p.ask(h).map(([q, list, truth, far, not = []]) => {
      let proved = false, help = { k: 'help.' + id + '.' + q };
      if (id === 'way') { proved = saw({ target: q, method: truth }); help = { k: 'help.way', s: q, w: truth }; }
      if (id === 'excess') {
        const b = Number(truth), a = before(K.POWDERS, b); if (q === 'least') { proved = saw({ step: 'stir', powder: a }) && saw({ step: 'stir', powder: b }); Object.assign(help, { a, b }); }
        if (q === 'rest') proved = saw({ step: 'stir' }, ['powder.left']); if (q === 'how') proved = saw({ how: 'cool' }) && saw({ how: 'dry' });
        if (q === 'yield') { proved = good.some(r => r.w.step === 'weigh' && r.w.powder >= K.least(h.c)); help.b = K.least(h.c); }
      }
      if (id === 'neutral') { proved = q === 'run' ? saw({ run: 'indicator', see: 'salt' }) && saw({ run: 'plain' }) : saw({ see: 'before' }) && saw({ see: 'after' }); if (q !== 'run') help.k = 'help.neutral.volume'; }
      if (id === 'precip') {
        if (q === 'maker') proved = saw({ do: 'mix', with: 'sulfate' }) && saw({ do: 'acid', with: 'sulfate' }) && saw({ do: 'acid', with: 'carbonate' });
        if (q === 'washes') { proved = saw({ do: 'wash', n: h.need }) && saw({ do: 'wash', n: h.need - 1 }); Object.assign(help, { a: h.need - 1, b: h.need }); } if (q === 'away') proved = saw({ do: 'wash' }, ['solid.white', 'solid.faint']);
      }
      if (id === 'clean') {
        const { sample, pure } = what(h), b = K.volumeFor(sample, pure), a = before(K.IMPURE[sample].volumes, b);
        if (q === 'volume') { proved = saw({ step: 'hot', volume: a }) && saw({ step: 'hot', volume: b }); Object.assign(help, { a, b }); } if (q === 'dirt') proved = saw({ step: 'paper' });
        if (q === 'tint') proved = saw({ step: 'crystals' }, ['liquor']); if (q === 'share') { proved = saw({ step: 'weigh', volume: b, cool: 'ice' }); help.b = b; }
      }
      if (id === 'melt') {
        const u = purest(h), slow = (tube, read) => saw({ tube, rate: 'slow', read }), other = tubes.find(x => x !== u);
        if (q === 'purer') proved = ['start', 'end'].some(read => slow(u, read) && slow(other, read)) || tubes.every(x => slow(x, 'start') && slow(x, 'end')); if (q === 'mp') { proved = slow(u, 'end') || slow(u, 'start'); help.u = u; }
        if (q === 'who') { proved = suspects(h, good).length === 1; help = slow(u, 'end') || slow(u, 'start') ? { k: 'help.melt.who', s: h.X } : { k: 'help.melt.mp', u }; }
      }
      if (id === 'double') {
        const b = K.fits(h), a = before(K.DOUBLE[h.salt].seconds, b); if (q === 'second') { proved = saw({ step: 'weigh', second: a }) && saw({ step: 'weigh', second: b }); Object.assign(help, { a, b }); }
        if (q === 'acid') proved = saw({ acid: 'with' }) && saw({ acid: 'without' }); if (q === 'speed') proved = saw({ speed: 'slow' }) && saw({ speed: 'fast' }); if (q === 'yield') { proved = good.some(r => r.w.step === 'weigh' && r.w.second >= b); help.b = b; }
      }
      if (id === 'oxalate') { if (q === 'liquid') proved = saw({ liquid: 'water' }) && saw({ liquid: 'oxalate' }); if (q === 'place') proved = saw({ place: 'dark' }) && saw({ place: 'light' }); if (q === 'yield') proved = saw({ step: 'weigh' }); }
      const got = answers[q], right = list ? got === truth : Math.abs(number(got) - truth) <= far + 1e-9 && !not.some(x => Math.abs(number(got) - x) <= 0.3);
      return { id: q, truth, got, right, proved, help: proved ? null : help };
    });
  }
  const number = s => { const t = String(s == null ? '' : s).trim().replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[,٫]/, '.').replace(/\s*(?:mL|g|°C|%|٪)$/i, ''); return /^\d*\.?\d+$|^\d+\.$/.test(t) ? Number(t) : NaN; };
  /* all: every answer is right and proved, and every note is right;  notes: so are the answers, but a note is wrong;
     some: right, but not all proved;  not: an answer is wrong */
  function grade(exam, marks) { return !marks.every(m => m.right) ? 'not' : !marks.every(m => m.proved) ? 'some' : exam.rows.every(r => r.ok) ? 'all' : 'notes'; }

  // The full mass of crystals, and the mass of what was weighed out for them
  const full = (id, h) => (id === 'excess' ? K.ACID * h.c * K.M.vitriol : id === 'double' ? K.fullDouble(h) : K.fullOxalate(h));
  // Slips that lead to a wrong answer, found in the answers. Each is told once.
  function slips(exam) {
    const { id, h, rows } = exam, out = new Set(), wrong = mark(exam).filter(m => m.got && !m.right), less = m => Number(m.got) < Number(m.truth);
    const nearest = (v, list) => { const x = list.filter(([, a, far]) => Math.abs(v - a) <= (far || 0.02 * a)).sort((a, b) => Math.abs(v - a[1]) - Math.abs(v - b[1]))[0]; if (x) out.add(x[0]); };
    for (const m of wrong) {
      const v = number(m.got);
      if (id === 'way') out.add(m.got === 'mix' ? 'slip.ions' : m.got === 'titrate' ? 'slip.base' : m.truth === 'titrate' ? 'slip.soluble' : m.id === 'leadSulfate' ? 'slip.coat' : 'slip.silver');
      else if (m.id === 'yield') {
        const g = K.value(PRACTICALS[id].bench(h, id === 'excess' ? { step: 'weigh', powder: K.least(h.c) } : { step: 'weigh' })), list = [['slip.upside', full(id, h) / g * 100], ['slip.grams', g], ['slip.grams', full(id, h)]];
        if (id === 'excess') { list.push(['slip.water', g / (K.ACID * h.c * K.M.CuSO4) * 100]); K.POWDERS.filter(x => x > K.least(h.c) - 0.1).forEach(x => list.push(['slip.limit', g / (x / K.M.CuO * K.M.vitriol) * 100], ['slip.moles', g / x * 100])); }
        if (id === 'double') { const d = K.DOUBLE[h.salt]; d.seconds.filter(x => x >= K.fits(h)).forEach(x => list.push(['slip.limit', g / (x / d.b * d.c) * 100])); list.push(['slip.moles', g / K.firstOf(h) * 100]); if (h.salt === 'alum') list.push(['slip.two', 2 * m.truth]); }
        if (id === 'oxalate') list.push(['slip.moles', g / h.m * 100], ['slip.ferric', g / (h.m / K.M.FeCl3 * (K.M.oxalate - 3 * 18.02)) * 100]); nearest(v, list);
      } else if (id === 'excess') out.add(m.id === 'least' ? (less(m) ? 'slip.few' : 'slip.many') : m.id === 'rest' ? 'slip.rest' : 'slip.dry');
      else if (id === 'neutral') {
        if (m.id === 'run') out.add('slip.indicator'); if (m.id === 'volume') nearest(v, [['slip.after', h.V + h.s0, 0.11], ['slip.alkali', 25, 0.01]]);
        if (m.id === 'mass') nearest(v, [['slip.litre', m.truth * 1000], ['slip.alkali', K.saltMass(25)], ['slip.after', K.saltMass(h.V + h.s0)], ['slip.salt', h.V / 1000 * K.HCL * 40], ['slip.salt', h.V / 1000 * K.HCL * 36.46]]);
      } else if (id === 'precip') out.add(m.id === 'maker' ? (m.got === 'carbonate' ? 'slip.carbonate' : 'slip.nosolid') : m.id === 'washes' ? (less(m) ? 'slip.early' : 'slip.late') : 'slip.away');
      else if (id === 'clean') {
        const x = what(h), at = (volume, cool) => K.value(Object.assign({ kind: 'clean', step: 'weigh', volume, cool }, x)), T = K.IMPURE[x.sample].total;
        if (m.id === 'volume') out.add(less(m) ? 'slip.little' : 'slip.much'); if (m.id === 'dirt') out.add('slip.dirt'); if (m.id === 'tint') out.add('slip.tint');
        if (m.id === 'share') nearest(v, [['slip.upside', 10000 / m.truth], ['slip.grams', m.truth * T / 100], ['slip.room', at(K.volumeFor(x.sample, x.pure), 'room') / T * 100, 0.6], ...K.IMPURE[x.sample].volumes.filter(y => y !== K.volumeFor(x.sample, x.pure)).map(y => ['slip.other', at(y, 'ice') / T * 100, 0.6])]);
      } else if (id === 'melt') {
        if (m.id === 'purer') out.add('slip.purer'); if (m.id === 'who') out.add(K.MELT[m.got][0] === K.MELT[h.X][0] ? 'slip.twin' : 'slip.table');
        if (m.id === 'mp') nearest(v, [['slip.fast', K.MELT[h.X][0] + 7, 1.6], ['slip.fast', K.MELT[h.X][0] + 2, 0.6], ...K.range(h.X, 'crude', h.imp).map(a => ['slip.crude', a, 1.6])]);
      } else if (id === 'double') out.add(m.id === 'second' ? (Number(m.got) === K.firstOf(h) ? 'slip.equal' : less(m) ? 'slip.short' : 'slip.over') : m.id === 'acid' ? 'slip.acid' : 'slip.speed');
      else out.add(m.id === 'liquid' ? 'slip.liquid' : 'slip.light');
    }
    if (rows.some(r => !r.ok && r.unit === 'mL' && Math.abs(r.v + r.truth - 2 * Math.floor(r.truth) - 1) < 0.11)) out.add('slip.down'); return [...out];
  }

  const api = { PRACTICALS, same, what, tubes, purest, share, full, truthOf, row, current, suspects, mark, grade, slips, number };
  root.CrystalsPracticals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
