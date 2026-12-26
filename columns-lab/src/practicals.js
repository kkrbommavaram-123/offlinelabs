/* The five practicals: what is hidden, what a student can write down, and the marking.
   No page code and no text: messages are returned as keys of strings.json.
   A row of the notebook is { w, say, ok, truth }: w names what was put together, say is the key of what the student saw.
   When the student reads an instrument, say is "num", v is the reading, unit its unit and truth the right value.
   An answer counts as proved only when the right notes leave no other answer. */
(function (root) {
  const K = root.ColumnsKernel || require('./kernel.js');
  const pick = (rnd, list) => list[Math.floor(rnd() * list.length)], some = (rnd, from, to, step) => from + step * Math.floor(rnd() * ((to - from) / step + 1));
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  /* right: the right prediction.  cfg: the right choice in the set-up.  need: rows before the end can be reached.
     fields(h, w): what can be chosen, which may hang on what is chosen already.
     ask(h): the questions at the end, as [id, list of answers, right answer]. Without a list the student types a number: the third entry is the
     right value and the fourth how far off it may be. */
  const PRACTICALS = {
    // mix: the two painkillers in tablet X, the lower spot first
    tablet: {
      kind: 'tablet', right: 1, cfg: 2, need: 5, says: [], make: rnd => ({ mix: pick(rnd, K.PAIRS).join('+'), front: some(rnd, 80, 94, 0.5) }),
      fields: () => [['lamp', K.LAMPS], ['read', ['front', 'low', 'high', ...Object.keys(K.PILLS)]]], bench: (h, w) => ({ kind: 'tablet', X: h.mix.split('+'), front: h.front, lamp: w.lamp, read: w.read }),
      ask(h) { const x = h.mix.split('+'), list = Object.keys(K.PILLS); return [['low', list, x[0]], ['high', list, x[1]], ['rf', null, K.PILLS[x[1]], 0.04]]; }
    },
    // best: % of ethyl acetate in the best mix;  rf: Rf of the lower spot in it, times 100
    solvent: {
      kind: 'solvent', right: 2, cfg: 0, need: 6, says: [], make: rnd => ({ best: pick(rnd, K.BEST), rf: some(rnd, 24, 31, 1), gap: some(rnd, 28, 36, 1) / 100, front: some(rnd, 82, 92, 0.5) }),
      fields: () => [['share', K.SHARES], ['read', ['front', 'low', 'high']]], bench: (h, w) => ({ kind: 'solvent', best: h.best, rf: h.rf / 100, gap: h.gap, front: h.front, share: w.share, read: w.read }),
      ask: h => [['best', K.SHARES.map(String), String(h.best)], ['rfbest', null, h.rf / 100, 0.035], ['more', ['up', 'same', 'down'], 'up'], ['polar', ['low', 'high'], 'low']]
    },
    // mix: the three compounds in X, in the order in which they leave;  hold: the liquid in the packed column, in mL
    order: {
      kind: 'order', right: 0, cfg: 1, need: 6, says: [], make: rnd => ({ mix: pick(rnd, K.TRIOS).join('+'), hold: some(rnd, 16, 24, 0.5) }),
      fields: (h, w) => [['run', ['X', 'blank', ...K.SUBS]], ...(w.run === 'X' ? [['peak', [1, 2, 3]]] : [])], bench: (h, w) => Object.assign({ kind: 'order', X: h.mix.split('+'), hold: h.hold, run: w.run }, w.run === 'X' ? { peak: w.peak } : {}),
      ask(h) { const x = h.mix.split('+'); return [['first', K.SUBS, x[0]], ['second', K.SUBS, x[1]], ['third', K.SUBS, x[2]], ['rfcol', null, h.hold / K.volume(x[1], h.hold, K.SHARE), 0.09]]; }
    },
    // load: mg of acetylferrocene in 200 mg;  hold: the liquid in the packed column, in mL
    tubes: {
      kind: 'tubes', right: 2, cfg: 1, need: 5, says: ['tube.top', 'tube.both', 'tube.low'], make: rnd => ({ load: pick(rnd, K.LOADS), hold: pick(rnd, K.COLUMNS) }),
      fields: () => [['tube', K.TUBES], ['look', ['spot', 'weigh']]], bench: (h, w) => ({ kind: 'tubes', load: h.load, hold: h.hold, tube: w.tube, look: w.look }),
      ask: h => [['last', K.TUBES.map(String), String(Math.max(...K.pure(h, 0)))], ['start', K.TUBES.map(String), String(Math.min(...K.pure(h, 1)))], ['share', null, collected(h) / K.LOAD * 100, 1.6]]
    },
    // done: the first plate without the starting material, in minutes;  share: % of ethyl acetate in the solvent
    watch: {
      kind: 'watch', right: 1, cfg: 0, need: 5, says: ['lane.top', 'lane.both', 'lane.low'], make: rnd => ({ done: pick(rnd, K.DONE), share: some(rnd, 25, 40, 1), front: some(rnd, 82, 92, 0.5) }),
      fields: () => [['time', K.TIMES], ['read', ['lane', 'front', 'low', 'high']]], bench: (h, w) => ({ kind: 'watch', done: h.done, share: h.share, front: h.front, time: w.time, read: w.read }),
      ask: h => [['time', K.TIMES.slice(1).map(String), String(h.done)], ['product', ['low', 'high'], 'low'], ['rfnew', null, K.rfOf(50, h.share), 0.04]]
    }
  };
  const collected = h => K.pure(h, 1).reduce((a, t) => a + K.mass(h, t), 0);   // mg of acetylferrocene in the tubes that hold nothing else

  const truthOf = b => (K.unit(b) ? K.value(b) : [...K.truths(b)][0]);
  function row(id, h, w, say) {   // say: a key, or the number that was read
    const p = PRACTICALS[id], b = p.bench(h, w), own = Object.fromEntries(p.fields(h, w).map(([f]) => [f, w[f]])), unit = K.unit(b), truth = truthOf(b);
    return unit ? { w: own, say: 'num', v: say, unit, ok: Math.abs(say - truth) <= K.near(b) + 1e-9, truth } : { w: own, say, ok: K.truths(b).has(say), truth };
  }

  // ---------- what the notes prove ----------
  /* exam: { id, h, rows, answers }. Returns one mark for each question: { id, truth, got, right, proved, help }.
     help names a test that would have settled it: { k, ... } with what the sentence needs. */
  function mark(exam) {
    const { id, h, rows, answers } = exam, p = PRACTICALS[id], good = rows.filter(r => r.ok);
    const saw = w => good.some(r => Object.keys(w).every(k => r.w[k] === w[k])), plate = share => ['front', 'low'].every(read => saw({ share, read }));
    return p.ask(h).map(([q, list, truth, far]) => {
      let proved = false, help = null;
      if (id === 'tablet') {
        if (q === 'rf') { proved = saw({ read: 'high' }) && saw({ read: 'front' }); help = { k: 'help.rf' }; } else { proved = saw({ read: q }) && saw({ read: truth }); help = { k: 'help.' + q, s: truth }; }
      } else if (id === 'solvent') {
        const at = K.SHARES.indexOf(h.best), near = [K.SHARES[at - 1], h.best, K.SHARES[at + 1]];
        if (q === 'best') { proved = near.every(plate); help = { k: 'help.best', a: near[0], b: near[1], c: near[2] }; }
        if (q === 'rfbest') { proved = plate(h.best); help = { k: 'help.rfbest', b: h.best }; }
        if (q === 'more') { proved = K.SHARES.filter(plate).length > 1; help = { k: 'help.more' }; }
        if (q === 'polar') { proved = K.SHARES.some(share => saw({ share, read: 'low' }) && saw({ share, read: 'high' })); help = { k: 'help.polar' }; }
      } else if (id === 'order') {
        const peak = { first: 1, second: 2, third: 3, rfcol: 2 }[q];
        if (q === 'rfcol') { proved = saw({ run: 'X', peak }) && saw({ run: 'blank' }); help = { k: 'help.rfcol' }; } else { proved = saw({ run: 'X', peak }) && saw({ run: truth }); help = { k: 'help.peak', n: peak, s: truth }; }
      } else if (id === 'tubes') {
        const spot = tube => saw({ tube, look: 'spot' }), t = Number(truth);
        if (q === 'last') { proved = spot(t) && spot(t + 1); help = { k: 'help.tubes', a: t, b: t + 1 }; }
        if (q === 'start') { proved = spot(t) && spot(t - 1); help = { k: 'help.tubes', a: t - 1, b: t }; }
        if (q === 'share') { const all = K.pure(h, 1); proved = all.every(tube => saw({ tube, look: 'weigh' })); help = { k: 'help.weigh', a: all[0], b: all[all.length - 1] }; }
      } else {
        const seen = time => saw({ time, read: 'lane' });
        if (q === 'time') { proved = seen(h.done) && seen(h.done - 5); help = { k: 'help.time', a: h.done - 5, b: h.done }; }
        if (q === 'product') { proved = K.TIMES.some(t => t < h.done && saw({ time: t, read: 'lane' })) && K.TIMES.some(t => t >= h.done && saw({ time: t, read: 'lane' })); help = { k: 'help.product', b: h.done }; }
        if (q === 'rfnew') { proved = K.TIMES.some(time => saw({ time, read: 'low' }) && saw({ time, read: 'front' })); help = { k: 'help.rfnew', b: h.done }; }
      }
      const got = answers[q], right = list ? got === truth : Math.abs(number(got) - truth) <= far + 1e-9;
      return { id: q, truth, got, right, proved, help: proved ? null : help };
    });
  }
  const number = s => { const t = String(s == null ? '' : s).trim().replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[,٫]/, '.').replace(/\s*(?:mm|mL|mg|[%٪])$/i, ''); return /^\d*\.?\d+$|^\d+\.$/.test(t) ? Number(t) : NaN; };
  /* all: every answer is right and proved, and every note is right;  notes: so are the answers, but a note is wrong;
     some: right, but not all proved;  not: an answer is wrong */
  function grade(exam, marks) { return !marks.every(m => m.right) ? 'not' : !marks.every(m => m.proved) ? 'some' : exam.rows.every(r => r.ok) ? 'all' : 'notes'; }

  // Slips that lead to a wrong answer, found in the answers. Each is told once.
  function slips(exam) {
    const { id, h } = exam, out = new Set(), wrong = mark(exam).filter(m => m.got && !m.right), near = (v, x, far) => Math.abs(v - x) <= (far || 0.04) * Math.max(1, x);
    // An Rf value that is a distance, a fraction upside down, or the value of another spot: others is a list of [slip, value]
    const fraction = (m, others) => { const v = number(m.got), like = others.find(([, x]) => near(v, x, 0.03)); if (v > 1.04) out.add(id === 'order' ? 'slip.volume' : near(v, 1 / m.truth, 0.12) ? 'slip.turned' : 'slip.distance'); else if (like) out.add(like[0]); };
    if (id === 'tablet') {
      const x = h.mix.split('+'), spots = wrong.filter(m => m.id !== 'rf');
      if (spots.length === 2 && spots.every(m => m.got !== m.truth && x.includes(m.got))) out.add('slip.swap'); else if (spots.length) out.add('slip.match');
      wrong.filter(m => m.id === 'rf').forEach(m => fraction(m, [['slip.lower', K.PILLS[x[0]]]]));
    }
    if (id === 'solvent') {
      const b = PRACTICALS.solvent.bench(h, { share: h.best });
      wrong.forEach(m => {
        if (m.id === 'best') out.add(Number(m.got) > h.best ? 'slip.strong' : 'slip.weak'); if (m.id === 'more') out.add('slip.more'); if (m.id === 'polar') out.add('slip.polar');
        if (m.id === 'rfbest') fraction(m, [['slip.upper', K.rfIn(b, h.best, 'high')], ...K.SHARES.filter(s => s !== h.best).map(s => ['slip.plate', K.rfIn(b, s, 'low')])]);
      });
    }
    if (id === 'order') {
      const x = h.mix.split('+'), three = wrong.filter(m => m.id !== 'rfcol'), got = ['first', 'second', 'third'].map(q => exam.answers[q]);
      if (same(got, x.slice().reverse())) out.add('slip.reverse'); else if (three.length && three.every(m => x.includes(m.got))) out.add('slip.mixed'); else if (three.length) out.add('slip.known');
      wrong.filter(m => m.id === 'rfcol').forEach(m => fraction(m, [['slip.peak', h.hold / K.volume(x[0], h.hold, K.SHARE)], ['slip.peak', h.hold / K.volume(x[2], h.hold, K.SHARE)]]));
    }
    if (id === 'tubes') wrong.forEach(m => {
      if (m.id === 'last') out.add(Number(m.got) > Number(m.truth) ? 'slip.both' : 'slip.early'); if (m.id === 'start') out.add(Number(m.got) < Number(m.truth) ? 'slip.both' : 'slip.late'); if (m.id !== 'share') return;
      const v = number(m.got), pure = collected(h), mixed = K.TUBES.filter(t => K.holds(h, t) === 'tube.both').reduce((a, t) => a + K.mass(h, t), 0), top = K.pure(h, 0).reduce((a, t) => a + K.mass(h, t), 0);
      const like = [['slip.sum', pure, 3.2], ['slip.with', (pure + mixed) / 2, 1.6], ['slip.other', top / 2, 1.6], ['slip.one', Math.max(...K.pure(h, 1).map(t => K.mass(h, t))) / 2, 1.2]].filter(([, x, far]) => Math.abs(v - x) <= far).sort((a, b) => Math.abs(v - a[1]) - Math.abs(v - b[1]))[0]; if (like) out.add(like[0]);
    });
    if (id === 'watch') wrong.forEach(m => {
      if (m.id === 'time') out.add(Number(m.got) < Number(m.truth) ? 'slip.soon' : 'slip.long'); if (m.id === 'product') out.add('slip.product');
      if (m.id === 'rfnew') fraction(m, [['slip.start', K.rfOf(10, h.share)]]);
    });
    return [...out];
  }

  const api = { PRACTICALS, collected, truthOf, row, same, mark, grade, slips, number };
  root.ColumnsPracticals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
