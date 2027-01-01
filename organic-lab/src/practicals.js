/* The eight practicals: what is hidden, what a student can write down, and the marking.
   No page code and no text: messages are returned as keys of strings.json.
   A row of the notebook is { w, say, ok, truth }: w names what was put together, say is the key of what the student saw.
   When the student weighs, say is "mass", v is the reading and truth the mass on the balance.
   An answer counts as proved only when the right notes leave no other answer. */
(function (root) {
  const K = root.OrganicKernel || require('./kernel.js');
  const pick = (rnd, list) => list[Math.floor(rnd() * list.length)];
  function shuffle(rnd, list) { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  const under = (letters, list) => Object.fromEntries([...letters].map((u, i) => [u, list[i]])), letters = h => Object.keys(h).filter(u => /^[A-DP-R]$/.test(u));
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  /* A practical with letters on the bottles. of: what the question asks about a sample.  differ: no two bottles hold the same, and the student is told so */
  const unknown = (kind, more) => Object.assign({
    kind, tube: true, fields: h => [['sample', letters(h)], ['test', K.KINDS[kind].tests]], bench: (h, w) => ({ kind, sample: h[w.sample], test: w.test }),
    says: [...new Set(K.KINDS[kind].tests.flatMap(t => K.KINDS[kind].samples.flatMap(s => K.see(s, t))))].filter(k => k !== 'none')
  }, more);
  const each = (list, of) => h => letters(h).map(u => [u, list, of(h[u])]);
  /* right: the right prediction.  cfg: the right choice in the set-up.  need: rows before the end can be reached.
     ask(h): the questions at the end, as [id, list of answers, right answer]. Without a list the student types a number: the third entry is the
     right value and the fourth how far off it may be. */
  const PRACTICALS = {
    acid: unknown('acid', {
      right: 0, cfg: 1, need: 4, differ: true, of: s => s,
      make: rnd => under('ABCD', shuffle(rnd, ['ethanoicAcid', ...shuffle(rnd, K.KINDS.acid.samples.slice(1)).slice(0, 3)])), ask: each(K.KINDS.acid.samples, s => s)
    }),
    family: unknown('family', {
      right: 2, cfg: 2, need: 4, differ: true, of: s => K.FAMILY[s],
      make: rnd => under('ABCD', shuffle(rnd, K.KINDS.family.samples)), ask: each(K.FAMILIES, s => K.FAMILY[s])
    }),
    groups: unknown('groups', {
      right: 1, cfg: 0, need: 3, of: s => K.GROUP[s],
      make(rnd) { for (;;) { const s = shuffle(rnd, K.KINDS.groups.samples).slice(0, 3); if (new Set(s.map(x => K.GROUP[x])).size === 3) return under('PQR', s); } }, ask: each(K.GROUPS, s => K.GROUP[s])
    }),
    // At least one nitro compound, and at least one that looks like one after tin or after zinc
    nitro: unknown('nitro', {
      right: 2, cfg: 1, need: 4, of: s => K.GROUP[s],
      make(rnd) { for (;;) { const s = shuffle(rnd, K.KINDS.nitro.samples).slice(0, 3), g = s.map(x => K.GROUP[x]); if (g.includes('nitro') && (g.includes('amine') || g.includes('aldehyde'))) return under('PQR', s); } }, ask: each(K.NITRO, s => K.GROUP[s])
    }),
    elements: unknown('elements', {
      right: 0, cfg: 1, need: 6,
      make(rnd) { for (;;) { const s = shuffle(rnd, K.KINDS.elements.samples).slice(0, 2), e = s.map(x => K.ELEMENTS[x]); if (e.filter(x => x.n).length + e.filter(x => x.s).length + e.filter(x => x.x !== 'none').length > 1) return under('PQ', s); } },
      ask: h => letters(h).flatMap(u => { const e = K.ELEMENTS[h[u]]; return [[u + 'n', ['yes', 'no'], e.n ? 'yes' : 'no'], [u + 's', ['yes', 'no'], e.s ? 'yes' : 'no'], [u + 'x', ['none', 'Cl', 'Br', 'I'], e.x]]; })
    }),
    food: unknown('food', {
      right: 2, cfg: 0, need: 4, differ: true, of: s => s,
      make: rnd => under('ABCD', shuffle(rnd, K.KINDS.food.samples)), ask: each(K.KINDS.food.samples, s => s)
    }),
    soap: {
      kind: 'soap', right: 1, cfg: 2, need: 4, says: ['drop.clear', 'drop.oil', 'salt.solid', 'salt.oil', 'lather.much', 'lather.little', 'lather.none'],
      make: rnd => ({ need: pick(rnd, [10, 20, 30]) }), fields: () => [['with', ['naoh', 'water']], ['min', K.TIMES], ['look', K.LOOKS]],
      bench: (h, w) => ({ kind: 'soap', with: w.with, min: w.min, look: w.look, need: h.need }),
      ask: h => [['alkali', ['yes', 'no'], 'no'], ['time', K.TIMES.map(String), String(h.need)], ['salt', ['makes', 'apart', 'foam'], 'apart']]
    },
    dye: {
      kind: 'dye', right: 0, cfg: 1, need: 4, says: ['dye.much', 'dye.little', 'dye.tar', 'dye.none'],
      make: rnd => ({ m: Math.round(16 + rnd() * 8) / 10, y: Math.round(70 + rnd() * 18) }), fields: () => [['temp', K.TEMPS], ['naph', ['naoh', 'water']], ['look', ['see', 'damp', 'dry']]],
      bench: (h, w) => ({ kind: 'dye', temp: w.temp, naph: w.naph, look: w.look, m: h.m, y: h.y }),
      ask: h => [['temp', K.TEMPS.map(String), '3'], ['naph', ['naoh', 'water'], 'naoh'], ['yield', null, K.percent(h), 2.6]]   // 2.6: so far off is a student who rounds the moles of aniline to two digits
    }
  };
  const weighs = b => b.kind === 'dye' && b.look !== 'see';

  function row(id, h, w, say) {   // say: a key, or the mass that was read from the balance
    const b = PRACTICALS[id].bench(h, w), own = Object.assign({}, w);
    if (weighs(b)) { const truth = K.weigh(b); return { w: own, say: 'mass', v: say, ok: Math.abs(say - truth) < 0.011, truth }; }
    return { w: own, say, ok: K.truths(b).has(say), truth: truthOf(b) };
  }
  const truthOf = b => (weighs(b) ? K.weigh(b) : [...K.truths(b)][0]);   // the most telling true thing

  // ---------- what the notes prove ----------
  // Every sample that fits the right notes about one bottle. For the elements: every mixture of elements, not only those of the compounds in the list
  const MIXES = [true, false].flatMap(n => [true, false].flatMap(s => ['none', 'Cl', 'Br', 'I'].map(x => ({ n, s, x }))));
  function fits(p, u, notes) {
    const mine = notes.filter(r => r.w.sample === u), all = f => mine.every(r => f(r.w.test).includes(r.say));
    return p.kind === 'elements' ? MIXES.filter(e => all(t => K.extract(e, t))) : K.KINDS[p.kind].samples.filter(s => all(t => K.see(s, t)));
  }
  // The answers that are still possible for each question
  function open(id, h, notes) {
    const p = PRACTICALS[id], us = letters(h), can = us.map(u => fits(p, u, notes)), out = {};
    if (id === 'elements') { us.forEach((u, i) => { out[u + 'n'] = new Set(can[i].map(e => (e.n ? 'yes' : 'no'))); out[u + 's'] = new Set(can[i].map(e => (e.s ? 'yes' : 'no'))); out[u + 'x'] = new Set(can[i].map(e => e.x)); }); return out; }
    us.forEach(u => { out[u] = new Set(); });
    const go = (i, used) => { if (i === us.length) { used.forEach((s, j) => out[us[j]].add(p.of(s))); return; } can[i].forEach(s => { if (!p.differ || !used.includes(s)) go(i + 1, [...used, s]); }); };
    go(0, []); return out;
  }
  // The test that leaves the fewest answers for a question
  function advice(id, h, notes, q) {
    const u = q[0], p = PRACTICALS[id], list = K.KINDS[p.kind].tests.map(test => { const more = [...notes, row(id, h, { sample: u, test }, truthOf(p.bench(h, { sample: u, test })))]; return { test, n: open(id, h, more)[q].size, left: fits(p, u, more).length }; });
    const now = fits(p, u, notes).length, best = list.filter(x => x.left < now || x.n === 1).sort((a, b) => a.n - b.n || a.left - b.left)[0]; return { k: 'help.test', u, test: best.test };
  }
  const SOAPY = ['drop.clear', 'lather.much'], OILY = ['drop.oil', 'salt.oil'];
  /* exam: { id, h, rows, answers }. Returns one mark for each question: { id, truth, got, right, proved, help }.
     help names a test that would have settled it: { k, ... } with what the sentence needs. */
  function mark(exam) {
    const { id, h, rows, answers } = exam, p = PRACTICALS[id], good = rows.filter(r => r.ok), left = p.tube && open(id, h, good);
    const saw = (w, says) => good.some(r => Object.keys(w).every(k => r.w[k] === w[k]) && (!says || says.includes(r.say)));
    return p.ask(h).map(([q, list, truth, far]) => {
      let proved = false, help = null;
      if (p.tube) { proved = left[q].size === 1; if (!proved) help = advice(id, h, good, q); }
      else if (id === 'soap') {
        const n = h.need, before = K.TIMES[K.TIMES.indexOf(n) - 1];
        // Without the alkali there is still oil, with it there is none after the same time or sooner
        if (q === 'alkali') { proved = K.TIMES.some(a => saw({ with: 'water', min: a }, [...OILY, 'lather.none']) && K.TIMES.some(b => b <= a && saw({ with: 'naoh', min: b }, SOAPY))); help = { k: 'help.alkali', n }; }
        if (q === 'time') { proved = saw({ with: 'naoh', min: n }, SOAPY) && saw({ with: 'naoh', min: before }, [...OILY, 'lather.little']); help = { k: 'help.time', a: before, b: n }; }
        if (q === 'salt') { proved = K.TIMES.some(m => m >= n && saw({ with: 'naoh', min: m, look: 'salt' }, ['salt.solid']) && saw({ with: 'naoh', min: m }, SOAPY)) && saw({}, ['lather.much']); help = { k: 'help.salt', n }; }
      } else {
        if (q === 'temp') { proved = ['see', 'damp', 'dry'].some(look => K.TEMPS.every(temp => saw({ temp, naph: 'naoh', look }))); help = { k: 'help.temp' }; }
        if (q === 'naph') { proved = K.TEMPS.some(temp => ['see', 'damp', 'dry'].some(look => ['naoh', 'water'].every(naph => saw({ temp, naph, look })))); help = { k: 'help.naph' }; }
        if (q === 'yield') { proved = saw({ temp: 3, naph: 'naoh', look: 'dry' }); help = { k: 'help.yield' }; }
      }
      const got = answers[q], right = list ? got === truth : Math.abs(number(got) - truth) <= far;
      return { id: q, truth, got, right, proved, help: proved ? null : help };
    });
  }
  /* The first right row that rules a wrong answer out: { row, say }, with what it would have shown instead. null when no single row does:
     then the other bottles or no notes at all speak against the answer. */
  function against(exam, mark) {
    const { id, h, rows } = exam, p = PRACTICALS[id], u = mark.id[0], q = mark.id[1]; if (!p.tube || !mark.got || mark.right) return null;
    const could = id === 'elements' ? [Object.assign({}, K.ELEMENTS[h[u]], { [q]: q === 'x' ? mark.got : mark.got === 'yes' })] : K.KINDS[p.kind].samples.filter(s => p.of(s) === mark.got);
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i]; if (!r.ok || r.w.sample !== u) continue; const shows = could.map(s => (id === 'elements' ? K.extract(s, r.w.test) : K.see(s, r.w.test)));
      if (shows.every(x => !x.includes(r.say) && x[0] === shows[0][0])) return { row: i, say: shows[0][0] };
    }
    return null;
  }
  const number = s => { const t = String(s == null ? '' : s).trim().replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[,٫]/, '.').replace(/\s*[%g٪]$/, ''); return /^\d*\.?\d+$|^\d+\.$/.test(t) ? Number(t) : NaN; };
  /* all: every answer is right and proved, and every note is right;  notes: so are the answers, but a note is wrong;
     some: right, but not all proved;  not: an answer is wrong */
  function grade(exam, marks) { return !marks.every(m => m.right) ? 'not' : !marks.every(m => m.proved) ? 'some' : exam.rows.every(r => r.ok) ? 'all' : 'notes'; }
  // Slips that lead to a wrong answer, found in the notes and in the answers. Each is told once.
  function slips(exam) {
    const { id, h, rows } = exam, out = new Set(), marks = mark(exam), wrong = marks.filter(m => m.got && !m.right), took = (a, b) => wrong.some(m => m.got === a && m.truth === b), swapped = (a, b) => took(a, b) || took(b, a), of = r => h[r.w.sample];
    if (id === 'acid' && swapped('ethanoicAcid', 'hcl')) out.add('slip.acids');
    if (id === 'family') { if (rows.some(r => of(r) === 'hexane' && r.w.test === 'br' && r.say === 'fade.orange')) out.add('slip.layer'); if (swapped('alkanol', 'alkene')) out.add('slip.purple'); }
    if (id === 'groups') {
      if (swapped('aldehyde', 'ketone')) out.add('slip.carbonyl'); if (wrong.some(m => m.got === 'alkene' && ['phenol', 'amine', 'aldehyde', 'alcohol'].includes(m.truth))) out.add('slip.decolour');
      if (swapped('phenol', 'acid')) out.add('slip.phenol'); if (swapped('phenol', 'alcohol')) out.add('slip.oh'); if (rows.some(r => of(r) === 'benzaldehyde' && r.w.test === 'fehling' && r.ok) && wrong.some(m => h[m.id] === 'benzaldehyde')) out.add('slip.ring');
    }
    if (id === 'nitro') { if (swapped('nitro', 'amine')) out.add('slip.tin'); if (swapped('nitro', 'aldehyde')) out.add('slip.zinc'); }
    if (id === 'elements') { if (['Cl', 'Br', 'I'].some(a => ['Cl', 'Br', 'I'].some(b => a !== b && took(a, b)))) out.add('slip.silver'); if (letters(h).some(u => wrong.some(m => m.id === u + 'n') && wrong.some(m => m.id === u + 's'))) out.add('slip.blue'); }
    if (id === 'food') { if (wrong.some(m => m.truth === 'sucrose')) out.add('slip.sucrose'); if (swapped('eggWhite', 'glycine')) out.add('slip.protein'); }
    if (id === 'soap') wrong.forEach(m => { if (m.id === 'time') out.add(Number(m.got) < Number(m.truth) ? 'slip.early' : 'slip.late'); if (m.id === 'salt') out.add('slip.salt'); if (m.id === 'alkali') out.add('why.oil'); });
    if (id === 'dye') wrong.forEach(m => {
      if (m.id === 'temp') out.add(m.got === '30' ? 'why.warm' : 'why.cool'); if (m.id === 'naph') out.add('why.naph');
      if (m.id !== 'yield') return; const v = number(m.got), s = { m: h.m, y: h.y, temp: 3, naph: 'naoh' }, d = K.dry(s), near = x => Math.abs(v - x) <= 1.5;
      if (near(K.weigh(Object.assign({ look: 'damp' }, s)) / K.theory(h.m) * 100)) out.add('slip.damp'); else if (near(d / h.m * 100) || near(h.m / d * 100)) out.add('slip.mole'); else if (near(K.theory(h.m) / d * 100)) out.add('slip.turned'); else if (near(K.percent(h) / 100)) out.add('slip.hundred'); else if (v > 100) out.add('slip.over');
    });
    return [...out];
  }

  const api = { PRACTICALS, letters, weighs, truthOf, row, same, open, mark, against, grade, slips, number };
  root.OrganicPracticals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
