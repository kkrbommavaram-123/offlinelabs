/* The six practicals: what is hidden, what has to be written down, and the marking.
   No page code and no text: messages are returned as keys of strings.json.
   A row of the notebook is { w, n, inst, read, truth, ok }: w the choices, n how many steps were done, inst the instrument.
   An answer counts as proved only when the notes hold the right readings that it needs. */
(function (root) {
  const K = root.WeighKernel || require('./kernel.js');
  const pick = (rnd, list) => list[Math.floor(rnd() * list.length)], between = (rnd, a, b, step) => Number((a + step * Math.floor(rnd() * ((b - a) / step + 1 + 1e-9))).toFixed(4));
  const abs = tol => () => tol, rel = p => v => Math.abs(v) * p, near = (a, b, tol) => Math.abs(a - b) <= tol + 1e-9;

  /* kind: the bench.  fields: what the student still chooses in Practical Mode.  bench(h, w, n): what then stands on it.
     right, cfg: the right prediction and the right choice in the set-up.  need: rows before the end can be reached.
     slots: the readings that the answers need: [n or 'end', instrument, choices].  'end' is the last reading, once two in a row are the same.
     work(h, r): the answers from the readings r, in the order of slots.
     ask: [id, unit, digits, tolerance] for a number, [id, list, right answer] for a choice.  uses: the slots that prove it.
     minus: the question that may also be answered with a minus sign, as ΔH.
     slips(h, r, a): numbers that a common mistake gives: [id, value, key, how near (3% if left out)]. */
  const PRACTICALS = {
    mass: {
      kind: 'flask', right: 0, cfg: 1, need: 4, fields: [['mix', ['soda', 'barium']], ['neck', ['closed', 'open']]],
      // At most 1 g of carbonate: a strong plastic bottle can hold the gas from it
      make: rnd => ({ salt: between(rnd, 0.5, 1, 0.05), base: between(rnd, 142, 186, 0.01) }),
      bench: (h, w, n) => ({ kind: 'flask', mix: w.mix, neck: w.neck, salt: h.salt, total: h.base + (w.mix === 'soda' ? h.salt : 3.4), n }),
      slots: [[0, 'mass', { mix: 'soda', neck: 'open' }], [1, 'mass', { mix: 'soda', neck: 'open' }], [0, 'mass', { mix: 'soda', neck: 'closed' }], [1, 'mass', { mix: 'soda', neck: 'closed' }], [0, 'mass', { mix: 'barium', neck: 'closed' }], [1, 'mass', { mix: 'barium', neck: 'closed' }]],
      work: (h, r) => ({ gone: r[0] - r[1] }), ask: [['gone', 'g', 2, abs(0.02)], ['shut', ['same', 'less', 'more'], 'same'], ['why', ['gasOut', 'destroyed', 'warmLess'], 'gasOut']], uses: { gone: [0, 1], shut: [2, 3, 4, 5], why: [0, 1, 2, 3] }, slips: () => []
    },
    air: {   // well below 100 cm³ at the start, or the volume used up would look like the percentage
      kind: 'jar', right: 1, cfg: 0, need: 3, fields: [], make: rnd => ({ air: between(rnd, 60, 80, 1) }), bench: (h, w, n) => ({ kind: 'jar', wool: 'damp', air: h.air, n }),
      slots: [[0, 'vol'], ['end', 'vol']], work: (h, r) => ({ used: r[0] - r[1], share: 100 * (r[0] - r[1]) / r[0] }),
      ask: [['used', 'cm³', 0, abs(1.7)], ['share', '%', 0, abs(2.5)], ['left', ['nitrogen', 'oxygen', 'co2'], 'nitrogen']], uses: { used: [0, 1], share: [0, 1], left: [0, 1] },
      slips: (h, r) => [['share', r[0] - r[1], 'slip.volume', 1.1], ['share', 100 * r[1] / r[0], 'slip.left'], ['share', 100 * (r[0] - r[1]) / r[1], 'slip.start']]
    },
    crystal: {
      kind: 'crystal', right: 2, cfg: 2, need: 4, fields: [], make: rnd => ({ salt: pick(rnd, Object.keys(K.SALTS)), mass: between(rnd, 2.5, 4.5, 0.05), pot: between(rnd, 18, 26, 0.01) }), bench: (h, w, n) => Object.assign({ kind: 'crystal', flame: 'gentle', n }, h),
      slots: [[0, 'mass'], [1, 'mass'], ['end', 'mass']], work: (h, r) => ({ water: r[1] - r[2], dry: r[2] - r[0], x: (r[1] - r[2]) / K.M.H2O / ((r[2] - r[0]) / K.SALTS[h.salt].dry) }),
      ask: [['water', 'g', 2, abs(0.02)], ['dry', 'g', 2, abs(0.02)], ['x', '', 0, abs(0.35)]], uses: { water: [1, 2], dry: [0, 2], x: [0, 1, 2] },
      slips: (h, r) => [['x', (r[1] - r[2]) / (r[2] - r[0]), 'slip.moles'], ['dry', r[2], 'slip.pot'], ['water', r[1], 'slip.pot'], ['water', r[1] - r[0], 'slip.both'], ['dry', r[1] - r[0], 'slip.both']]
    },
    oxide: {
      kind: 'ribbon', right: 0, cfg: 0, need: 4, fields: [], make: rnd => ({ mass: between(rnd, 0.72, 1.32, 0.02), pot: between(rnd, 18, 26, 0.01) }), bench: (h, w, n) => Object.assign({ kind: 'ribbon', lid: 'lift', n }, h),
      slots: [[0, 'mass'], [1, 'mass'], ['end', 'mass']], work: (h, r) => ({ oxygen: r[2] - r[1], nMg: (r[1] - r[0]) / K.M.Mg, nO: (r[2] - r[1]) / K.M.O }),
      ask: [['oxygen', 'g', 2, abs(0.02)], ['nMg', 'mol', 3, abs(0.0055)], ['nO', 'mol', 3, abs(0.0055)], ['formula', ['Mg₂O', 'MgO', 'MgO₂'], 'MgO']], uses: { oxygen: [1, 2], nMg: [0, 1], nO: [1, 2], formula: [0, 1, 2] },
      slips: (h, r) => [['nO', (r[2] - r[1]) / 32, 'slip.atoms'], ['nMg', r[1] / K.M.Mg, 'slip.pot'], ['oxygen', r[2] - r[0], 'slip.both'], ['oxygen', r[2], 'slip.pot']]
    },
    swap: {
      kind: 'cup', right: 1, cfg: 1, need: 2, fields: [], make: rnd => ({ metal: pick(rnd, ['Zn', 'Fe']), vol: pick(rnd, [25, 50]), c: pick(rnd, [0.4, 0.5]), room: between(rnd, 17, 27, 0.5) }), bench: (h, w, n) => Object.assign({ kind: 'cup', n }, h),
      slots: [[0, 'temp'], [1, 'temp']], work: (h, r) => { const heat = h.vol * K.C * (r[1] - r[0]) / 1000; return { rise: r[1] - r[0], heat, perMol: heat / (h.c * h.vol / 1000) }; },
      ask: [['rise', '°C', 1, abs(1.1)], ['heat', 'kJ', 2, rel(0.1)], ['perMol', 'kJ/mol', 0, rel(0.1)], ['way', ['out', 'in'], 'out']], uses: { rise: [0, 1], heat: [0, 1], perMol: [0, 1], way: [0, 1] }, minus: 'perMol',
      slips: (h, r, a) => [['heat', a.heat * 1000, 'slip.joule'], ['perMol', a.perMol * 1000, 'slip.joule'], ['heat', h.vol * K.C * r[1] / 1000, 'slip.rise'], ['perMol', a.heat / h.c, 'slip.amount'], ['perMol', a.heat * h.c * h.vol / 1000, 'slip.amount']]
    },
    fuel: {
      kind: 'burner', right: 2, cfg: 1, need: 4, fields: [],
      make(rnd) { const h = { fuel: pick(rnd, Object.keys(K.FUELS)), water: pick(rnd, [100, 150, 200]), room: between(rnd, 17, 27, 0.5), lamp: between(rnd, 62, 88, 0.01), warm: between(rnd, 24, 36, 1) }; return h; },
      bench: (h, w, n) => ({ kind: 'burner', fuel: h.fuel, water: h.water, room: h.room, lamp: h.lamp, shield: 'yes', burnt: burntFor(h), n }),
      slots: [[0, 'mass'], [1, 'mass'], [0, 'temp'], [1, 'temp']], work: (h, r) => { const burnt = r[0] - r[1], heat = h.water * K.C * (r[3] - r[2]) / 1000; return { burnt, heat, perGram: heat / burnt, perMol: heat / burnt * K.FUELS[h.fuel].m }; },
      ask: [['burnt', 'g', 2, abs(0.02)], ['heat', 'kJ', 1, rel(0.06)], ['perGram', 'kJ/g', 1, rel(0.08)], ['perMol', 'kJ/mol', 0, rel(0.08)], ['lost', ['toAir', 'badBook', 'pure'], 'toAir']], uses: { burnt: [0, 1], heat: [2, 3], perGram: [0, 1, 2, 3], perMol: [0, 1, 2, 3], lost: [0, 1, 2, 3] }, minus: 'perMol',
      slips: (h, r, a) => [['heat', a.burnt * K.C * (r[3] - r[2]) / 1000, 'slip.water'], ['heat', a.heat * 1000, 'slip.joule'], ['perGram', a.perGram * 1000, 'slip.joule'], ['perMol', a.perMol * 1000, 'slip.joule'], ['heat', h.water * K.C * r[3] / 1000, 'slip.rise'], ['perMol', a.perGram / K.FUELS[h.fuel].m, 'slip.molar'], ['perMol', a.perGram, 'slip.molar']]
    }
  };
  // The fuel that has to burn to warm the water by h.warm degrees
  function burntFor(h) { return Math.round(100 * h.warm * K.C * h.water / 1000 / (K.CAUGHT.yes * K.FUELS[h.fuel].burns / K.FUELS[h.fuel].m)) / 100; }

  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  function row(id, h, w, n, inst, read) { const truth = K.reading(PRACTICALS[id].bench(h, w, n), inst); return { w: Object.assign({}, w), n, inst, read, truth, ok: K.near(inst, read, truth) }; }

  // Has the crucible, or the gas, stopped changing between step n and the step before?
  const steady = (id, h, n) => n > (PRACTICALS[id].kind === 'jar' ? 1 : 2) && Math.abs(K.reading(PRACTICALS[id].bench(h, {}, n), PRACTICALS[id].slots[0][1]) - K.reading(PRACTICALS[id].bench(h, {}, n - 1), PRACTICALS[id].slots[0][1])) < 0.005;
  // The rows that belong to a slot, the last one last
  function rowsFor(id, h, rows, [n, inst, w]) { return rows.filter(r => r.inst === inst && (!w || same(r.w, w)) && (n === 'end' ? r.n > (PRACTICALS[id].kind === 'jar' ? 0 : 1) : r.n === n)); }
  function held(id, h, rows, slot) {   // the notes hold a right reading for this slot; at the end also the one before, which was the same
    const mine = rowsFor(id, h, rows, slot).filter(r => r.ok);
    return slot[0] === 'end' ? mine.some(r => steady(id, h, r.n) && mine.some(q => q.n === r.n - 1)) : mine.length > 0;
  }
  // The right answers, from what was really there at the very end. seen: from what a careful student reads, to half a division.
  const truly = (id, h, seen) => { const p = PRACTICALS[id]; return p.slots.map(([n, inst, w]) => { const v = K.reading(p.bench(h, w || {}, n === 'end' ? K.LAST[p.kind] : n), inst); return seen && inst !== 'mass' ? Math.round(v * 2) / 2 : v; }); };
  const solution = (id, h, seen) => PRACTICALS[id].work(h, truly(id, h, seen));

  /* exam: { id, h, rows, answers }. Returns one mark for each question: { id, num, truth, got, right, proved, help, own }.
     own: the number is wrong, but it follows from what the student wrote down. */
  function mark(exam) {
    const { id, h, rows, answers } = exam, p = PRACTICALS[id], best = solution(id, h), read = solution(id, h, true);
    const mine = p.slots.map(s => { const l = rowsFor(id, h, rows, s); return l.length ? l[l.length - 1].read : NaN; }), own = p.work(h, mine);
    return p.ask.map(([q, a, digits, tol]) => {
      const num = typeof a === 'string', truth = num ? read[q] : digits, got = answers[q], open = p.uses[q].map(i => p.slots[i]).find(s => !held(id, h, rows, s));
      const value = q === p.minus ? Math.abs(got) : Number(got), right = num ? [best[q], truth].some(v => near(value, v, tol(v))) : got === truth;
      return { id: q, num, unit: num ? a : '', digits: num ? digits : 0, truth, got, right, proved: !open, help: open ? helpFor(id, open) : null, own: num && !right && near(value, own[q], tol(own[q])) };
    });
  }
  function helpFor(id, [n, inst, w]) {
    if (w) return { k: 'help.flask', w, n }; if (n === 'end') return { k: PRACTICALS[id].kind === 'jar' ? 'help.days' : 'help.steady' };
    return { k: n ? 'help.after' : 'help.before', inst };
  }
  const grade = (exam, marks) => (!marks.every(m => m.right) ? 'not' : !marks.every(m => m.proved) ? 'some' : exam.rows.every(r => r.ok) ? 'all' : 'notes');
  // Mistakes behind a wrong answer. Each is told once.
  function slips(exam) {
    const { id, h, rows, answers } = exam, p = PRACTICALS[id], out = new Set(), marks = mark(exam), best = solution(id, h), wrong = q => marks.some(m => m.id === q && !m.right);
    p.slips(h, truly(id, h), best).forEach(([q, v, k, tol]) => { if (wrong(q) && near(Number(answers[q]), v, tol || Math.abs(v) * 0.03)) out.add(k); });
    marks.forEach(m => { if (m.num && !m.right && near(Number(m.got), -m.truth, Math.abs(m.truth) * 0.05)) out.add('slip.minus'); });
    if (id === 'mass' && (wrong('shut') || wrong('why'))) out.add('slip.matter'); if (id === 'swap' && wrong('way')) out.add('slip.way'); if (id === 'fuel' && wrong('lost')) out.add('slip.lost'); if (id === 'air' && wrong('left')) out.add('slip.nitrogen'); if (id === 'oxide' && wrong('formula')) out.add('slip.ratio');
    if (p.slots.some(s => s[0] === 'end') && rows.length && !rows.some(r => steady(id, h, r.n))) out.add(p.kind === 'jar' ? 'slip.early' : 'slip.wet');
    return [...out];
  }

  const api = { PRACTICALS, burntFor, row, same, steady, held, solution, mark, grade, slips };
  root.WeighPracticals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
