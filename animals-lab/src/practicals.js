/* The nine practicals: what is hidden, what has to be written down, and the marking.
   No page code and no text: messages are returned as keys of strings.json.
   A row of the notebook is { w, n, read, truth, ok }: w the choices, n 1 because the closer look is over, read a number or the key of what was seen.
   A name is proved when the right rows of the notebook rule out every other name. */
(function (root) {
  const K = root.AnimalsKernel || require('./kernel.js');
  const pick = (rnd, list) => list[Math.floor(rnd() * list.length)], between = (rnd, a, b, step) => Number((a + step * Math.floor(rnd() * ((b - a) / step + 1 + 1e-9))).toFixed(4));
  function shuffle(rnd, list) { const l = list.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; }
  const under = (letters, list) => Object.fromEntries(letters.map((u, i) => [u, list[i]])), near = (a, b, tol) => Math.abs(a - b) <= tol + 1e-9, itself = of => of;
  const L = n => ['P', 'Q', 'R', 'S', 'T', 'U'].slice(0, n), SETS = { groups: Object.keys(K.GROUP), classes: Object.keys(K.CLASS), bones: Object.keys(K.TAB.bones), spine: Object.keys(K.TAB.spine), joints: K.JOINTS, limbs: Object.keys(K.TAB.limbs), teeth: Object.keys(K.TEETH), heart: ['ra', 'la', 'rv', 'lv'] };
  const DEG = () => [0, 0, 0];
  const ofFish = u => ({ S: 'fish', T: 'pigeon', U: 'insect' }[u] || 'rat');       // the animal in which a pin of the ninth bench sits

  const good = (rows, w) => rows.filter(r => r.ok && Object.keys(w).every(k => r.w[k] === w[k]));
  const last = (rows, u, look) => { const l = rows.filter(r => r.w.u === u && r.w.look === look); return l.length ? l[l.length - 1].read : NaN; };
  const letterOf = (h, of) => Object.keys(h).find(u => /^[P-U]$/.test(u) && h[u] === of);

  /* letters: the specimens.  could(u): what a letter can be.  name(of): the answer for a specimen.  names: the list to choose from.  right, cfg: the right prediction and the right choice in the set-up.
     need: rows before the end can be reached.  know: questions about what every student should know: [id, list], the right one first.
     more(h): other questions: [id, unit, right number, digits, tolerance] or [id, list, right answer].  own(h, rows): the numbers that follow from what the student wrote down.
     needs: for other questions the rows that prove them.  slips(h, own): numbers that a common mistake gives: [id, value, key, how near]. */
  const PRACTICALS = {
    groups: {
      right: 2, cfg: 0, need: 8, letters: L(5), name: of => K.GROUP[of], know: [['backbone', ['nospine', 'small', 'nolegs']], ['legs', ['six', 'eight', 'ten']]],
      // Five specimens from five groups. One is a worm or a fluke, because these are mixed up most often.
      make(rnd) { const l = []; for (const of of [pick(rnd, ['fluke', 'tapeworm', 'ascaris', 'earthworm', 'leech']), ...shuffle(rnd, SETS.groups)]) if (l.length < 5 && !l.some(x => K.GROUP[x] === K.GROUP[of])) l.push(of); return under(L(5), shuffle(rnd, l)); }
    },
    classes: {
      right: 1, cfg: 1, need: 8, letters: L(5), name: of => K.CLASS[of], know: [['warm', ['birdmam', 'onlymam', 'allfive']], ['batwhy', ['furmilk', 'nightfly', 'bigears']]],
      make(rnd) { const l = [pick(rnd, ['bat', 'dolphin', 'rabbit'])]; for (const of of shuffle(rnd, SETS.classes)) if (l.length < 5 && !l.some(x => K.CLASS[x] === K.CLASS[of])) l.push(of); return under(L(5), shuffle(rnd, l)); }
    },
    bones: {
      right: 0, cfg: 2, need: 7, letters: L(5), name: itself, know: [['trunk', ['rib', 'hip', 'scapula']], ['fits', ['humerus', 'femur', 'rib']]], extra: ['femur'],
      make(rnd) { return Object.assign(under(L(5), shuffle(rnd, ['femur', ...shuffle(rnd, SETS.bones.filter(x => x !== 'femur')).slice(0, 4)])), { femur: between(rnd, 40, 49, 0.5) }); },
      more: h => [['height', 'cm', h.femur * K.TIMES, 0, () => 2.4]], needs: { height: h => [[letterOf(h, 'femur'), 'length']] },
      own: (h, rows) => ({ height: last(rows, letterOf(h, 'femur'), 'length') * K.TIMES }), slips: (h, o) => [['height', o.height / K.TIMES / K.TIMES, 'slip.divided', 0.3], ['height', o.height / K.TIMES, 'slip.times', 0.4]]
    },
    spine: { right: 1, cfg: 0, need: 7, letters: L(5), name: itself, know: [['giraffe', ['seven', 'fifteen', 'thirty']], ['no', ['atlasaxis', 'lastneck', 'skulljaw']], ['cord', ['spinalcord', 'foodpipe', 'marrow']]], make: rnd => under(L(5), shuffle(rnd, SETS.spine)) },
    joints: {
      right: 0, cfg: 1, need: 9, letters: L(5), name: itself, know: [['shoulder', ['ball', 'hinge', 'pivot']], ['gristle', ['smooth', 'glue', 'blood']]], extra: ['angles'],
      make(rnd) {
        const five = (a, b) => between(rnd, a, b, 5);
        return Object.assign(under(L(5), shuffle(rnd, K.JOINTS)), { angles: { ball: [five(110, 130), five(40, 50), five(80, 90)], hinge: [five(135, 150), 0, 0], pivot: [0, 0, five(150, 170)], saddle: [five(45, 55), five(35, 45), five(10, 15)], glide: [five(10, 15), five(5, 10), five(5, 10)], fixed: DEG() } });
      }
    },
    limbs: {
      right: 2, cfg: 0, need: 7, letters: L(4), name: itself, know: [['kin', ['ancestor', 'food', 'place']]],
      // Always the wing without bones, one wing with bones and the flipper
      make(rnd) { const wing = pick(rnd, ['bat', 'bird']); return under(L(4), shuffle(rnd, ['butterfly', 'dolphin', wing, pick(rnd, SETS.limbs.filter(x => !['butterfly', 'dolphin', wing].includes(x)))])); },
      more: () => [['wings', ['homo', 'ana', 'neither'], 'ana'], ['flipper', ['homo', 'ana', 'neither'], 'homo']],
      needs: { wings: h => [[letterOf(h, 'butterfly'), 'upper'], [letterOf(h, 'bat') || letterOf(h, 'bird'), 'upper']], flipper: h => [[letterOf(h, 'dolphin'), 'upper'], [letterOf(h, 'bat') || letterOf(h, 'bird'), 'upper']] }
    },
    teeth: {
      right: 1, cfg: 2, need: 6, letters: L(3), name: itself, know: [['canine', ['grip', 'grind', 'gnaw']], ['gap', ['hold', 'lost', 'breathe']]], make: rnd => under(L(3), shuffle(rnd, SETS.teeth)),
      more: h => L(3).map(u => ['n' + u, '', K.total(h[u]), 0, () => 0]), needs: Object.fromEntries(L(3).map(u => ['n' + u, () => [[u, 'upjaw'], [u, 'lowjaw']]])),
      own: (h, rows) => Object.fromEntries(L(3).map(u => ['n' + u, 2 * (K.add(last(rows, u, 'upjaw')) + K.add(last(rows, u, 'lowjaw')))])), slips: (h, o) => L(3).map(u => ['n' + u, o['n' + u] / 2, 'slip.half', 0])
    },
    heart: {
      right: 1, cfg: 1, need: 6, letters: L(4), name: itself, know: [['thick', ['farther', 'more', 'warmer']], ['oxygen', ['left', 'right', 'both']], ['valves', ['oneway', 'filter', 'beat']]], extra: ['left', 'right'],
      make: rnd => Object.assign(under(L(4), shuffle(rnd, SETS.heart)), { left: between(rnd, 11, 14, 0.5), right: between(rnd, 3, 4.5, 0.5) }),
      more: h => [['ratio', '', h.left / h.right, 1, t => 0.13 * t]], needs: { ratio: h => [[letterOf(h, 'lv'), 'wall'], [letterOf(h, 'rv'), 'wall']] },
      own: (h, rows) => ({ ratio: last(rows, letterOf(h, 'lv'), 'wall') / last(rows, letterOf(h, 'rv'), 'wall') }), slips: (h, o) => [['ratio', 1 / o.ratio, 'slip.turned', 0.04]]
    },
    organs: {
      right: 2, cfg: 1, need: 8, letters: L(6), name: itself, know: [['long', ['surface', 'weight', 'warmth']], ['stones', ['noteeth', 'heavy', 'hunger']]],
      make: rnd => under(L(6), [...shuffle(rnd, K.HOME.rat).slice(0, 3), ...['fish', 'pigeon', 'insect'].map(a => pick(rnd, K.HOME[a]))])
    }
  };
  for (const id in PRACTICALS) { const p = PRACTICALS[id]; p.fields = [['u', p.letters], ['look', K.LOOKS[id]]]; p.bench = (h, w, n) => Object.assign({ kind: id, of: h[w.u], look: w.look, n }, Object.fromEntries((p.extra || []).map(k => [k, h[k]]))); }

  const could = (id, u) => (id === 'organs' ? K.HOME[ofFish(u)] : SETS[id]), names = (id, u) => [...new Set(could(id, u).map(PRACTICALS[id].name))];
  // Every question: [id, unit, right number, digits, tolerance] or [id, list, right answer]
  const ask = (id, h) => { const p = PRACTICALS[id]; return [...p.letters.map(u => [u, names(id, u), p.name(h[u])]), ...(p.more ? p.more(h) : []), ...p.know.map(([q, list]) => [q, [...list].sort(), list[0]])]; };
  for (const id in PRACTICALS) PRACTICALS[id].ask = h => ask(id, h);

  // What a letter can still be, after the right rows about it. skip: a look that is left out
  const left = (id, u, rows) => could(id, u).filter(of => good(rows, { u }).every(r => K.fits(id, of, r.w.look, r.read)));
  // null when the notes prove the answer. Otherwise the test that helps most: { k, u, w }
  function proof(id, q, h, rows) {
    const p = PRACTICALS[id], see = (u, look) => ({ k: 'help.look', u, w: 'look.' + look });
    if (p.know.some(([k]) => k === q)) return null;
    if (p.needs && p.needs[q]) { const x = p.needs[q](h).find(([u, look]) => !good(rows, { u, look }).length); return x ? see(...x) : null; }
    const name = p.name(h[q]), others = list => list.filter(of => p.name(of) !== name).length, now = left(id, q, rows); if (!others(now)) return null;
    const after = look => { const b = Object.assign(p.bench(h, { u: q, look }, 1)); return others(now.filter(of => K.fits(id, of, look, K.reading(b)))); };
    return see(q, K.LOOKS[id].slice().sort((a, b) => after(a) - after(b))[0]);
  }

  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  // A reading that is taken again replaces the older one
  const kept = rows => rows.filter((r, i) => !rows.slice(i + 1).some(x => same([x.w, x.n], [r.w, r.n])));
  function row(id, h, w, n, read) { const b = PRACTICALS[id].bench(h, w, n), truth = K.reading(b); return { w: Object.assign({}, w), n, read, truth, ok: K.near(K.inst(b), read, truth) }; }
  const own = (id, h, rows) => { const p = PRACTICALS[id]; return p.own ? p.own(h, rows) : {}; };
  for (const id in PRACTICALS) { const p = PRACTICALS[id], calc = p.own; p.own = (h, rows) => (calc ? calc(h, rows) : {}); }

  /* exam: { id, h, rows, answers }. Returns one mark for each question: { id, num, unit, digits, truth, got, right, proved, help, know, own }.
     own: the number is wrong, but it follows from what the student wrote down, and a reading in the notes was wrong.  gap: it follows from right readings, but a test is missing.  close: every test is there and right, and the answer is only a little off. */
  function mark(exam) {
    const { id, h, answers } = exam, rows = kept(exam.rows), p = PRACTICALS[id], mine = own(id, h, rows), clean = own(id, h, rows.filter(r => r.ok));
    return ask(id, h).map(([q, a, truth, digits, tol]) => {
      const num = typeof a === 'string', got = answers[q], right = num ? near(Number(got), truth, tol(truth)) : got === truth, help = proof(id, q, h, rows), follows = num && !right && near(Number(got), mine[q], Math.min(tol(truth), digits ? 0.1 : 0.5)), alike = near(clean[q], mine[q], 1e-6);
      return { id: q, num, unit: num ? a : '', digits: num ? digits : 0, truth, got, right, proved: !help, help, know: p.know.some(([k]) => k === q), own: follows && !alike, gap: follows && alike && !!help, close: follows && alike && !help };
    });
  }
  const grade = (exam, marks) => (!marks.every(m => m.right) ? 'not' : !marks.every(m => m.proved) ? 'some' : kept(exam.rows).every(r => r.ok) ? 'all' : 'notes');
  // Mistakes behind a wrong answer. Each is told once. A wrong name gets the signs of the right one: why.<practical>.<name>.
  function slips(exam) {
    const { id, h, answers } = exam, rows = kept(exam.rows), p = PRACTICALS[id], out = new Set(), named = new Set(), marks = mark(exam), wrong = q => marks.some(m => m.id === q && !m.right);
    if (p.slips) p.slips(h, own(id, h, rows)).forEach(([q, v, k, tol]) => { if (wrong(q) && !named.has(q) && near(Number(answers[q]), v, tol)) { out.add(k); named.add(q); } });
    marks.forEach(m => { if (!m.num && !m.right) out.add(p.letters.includes(m.id) ? 'why.' + id + '.' + m.truth : 'slip.' + id + '.' + m.id); });
    // Any other wrong number that does not follow from the notes: say how it is worked out
    marks.forEach(m => { if (m.num && !m.right && !m.own && !m.gap && !named.has(m.id)) out.add('how.' + id); });
    return [...out];
  }

  const api = { PRACTICALS, SETS, could, names, left, ofFish, letterOf, row, same, kept, mark, grade, slips };
  root.AnimalsPracticals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
