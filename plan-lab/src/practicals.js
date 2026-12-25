/* The six practicals: what is hidden, how a plan is marked, and how the answers are marked.
   No page code and no text: messages are returned as keys of strings.json.
   A plan has faults (what a careful scientist would repair) and marks (what an examiner gives, modelled on Cambridge mark schemes, see NOTES.md).
   A row of the notebook is { w, read, truth, ok }: w the run of the helper, read what the student wrote.  A reading that is taken again replaces the older one. */
(function (root) {
  const K = root.PlanKernel || require('./kernel.js');
  const between = (rnd, a, b, step) => Number((a + step * Math.floor(rnd() * ((b - a) / step + 1 + 1e-9))).toFixed(4)), oneOf = (rnd, l) => l[Math.floor(rnd() * l.length)];
  const near = (a, b, tol) => Math.abs(a - b) <= tol + 1e-9, mean = l => l.reduce((a, b) => a + b, 0) / l.length;

  /* ---------- the plan ---------- */
  const COMMON = ['times.once', 'times.best', 'table.bare', 'end.mean'];   // these faults have the same text in every practical
  const faultKey = (id, f) => (f.startsWith('idle.') ? 'no.idle' : COMMON.includes(f) ? 'no.' + f : `no.${id}.${f}`);
  // The faults of a plan. Those that spoil the results come first; loose: the results can still be trusted
  const LOOSE = ['times', 'table', 'end', 'work'];
  function faults(id, h, plan) {
    if (!K.isFair(id)) return K.carry(id, h, plan).faults;
    const { fields, keep } = K.FAIR[id], bad = Object.entries(fields).filter(([f, [list, good]]) => plan[f] && list.indexOf(plan[f]) >= good).map(([f]) => f + '.' + plan[f]);
    if (keep) { bad.push(...keep[0].filter(k => !plan.keep.includes(k)).map(k => 'keep.' + k), ...keep[1].filter(k => plan.keep.includes(k)).map(k => 'keep.' + k)); }
    const loose = f => LOOSE.includes(f.split('.')[0]); return [...bad.filter(f => !loose(f)), ...bad.filter(loose)];
  }
  const spoils = (id, f) => !K.isFair(id) || (!LOOSE.includes(f.split('.')[0]) && !(K.FAIR[id].keep && K.FAIR[id].keep[1].some(k => f === 'keep.' + k)));
  const trusted = (id, h, plan) => !faults(id, h, plan).some(f => spoils(id, f));

  // The marks: [what for, marks earned, marks possible].  most: the sum is cut there, as in "any six from"
  const MOST = { cool: 7, lamp: 7, solub: 6, make: 6, wind: 6, dough: 6 };
  function points(id, h, plan) {
    const is = (f, ...v) => (v.includes(plan[f]) ? 1 : 0), keep = K.isFair(id) && K.FAIR[id].keep, held = keep && !keep[1].some(k => plan.keep.includes(k)) ? keep[0].filter(k => plan.keep.includes(k)).length : 0;   // a thing that cannot stay the same contradicts the plan
    if (id === 'cool') return [['tool', is('how', 'fall', 'five', 'room'), 1], ['method', is('how', 'fall', 'five'), 1], ['again', is('levels', 'four'), 1], ['control', Math.min(1, held), 1], ['table', is('table', 'full'), 1], ['end', is('end', 'graph', 'compare'), 1], ['extra', held > 1 || plan.times === 'three' ? 1 : 0, 1]];
    if (id === 'lamp') return [['circuit', is('circuit', 'right'), 1], ['read', is('read', 'both'), 1], ['work', is('work', 'over'), 1], ['vary', is('vary', 'slider', 'cells'), 1], ['levels', is('levels', 'five'), 1], ['table', is('table', 'full'), 1], ['end', is('end', 'graph', 'compare'), 1]];
    if (id === 'wind') return [['two', is('levels', 'far', 'speed', 'days'), 1], ['set', is('levels', 'far', 'speed'), 1], ['move', is('how', 'both'), 1], ['time', is('how', 'both', 'last'), 1], ['settle', is('wait', 'settle'), 1], ['keep', Math.min(2, held), 2], ['times', is('times', 'three'), 1]];
    if (id === 'dough') return [['two', is('levels', 'four', 'three', 'pinch'), 1], ['weigh', is('levels', 'four', 'three', 'one'), 1], ['knead', is('mix', 'knead'), 1], ['rise', is('how', 'rise'), 1], ['keep', Math.min(3, held), 3], ['times', is('times', 'three'), 1]];
    const x = K.carry(id, h, plan), s = x.state, yes = v => (v ? 1 : 0);
    if (id === 'solub') return [['measure', yes(s.water && s.known), 1], ['heat', yes(x.heated), 1], ['hold', yes(s.water && s.added && x.end === h.t), 1], ['excess', yes(s.water && x.over), 1], ['stir', yes(s.water && s.added), 1], ['filter', yes(s.filtered || (s.few && s.water)), 1], ['work', yes(!x.stuck), 1]];
    return [['mix', yes(s.acid && s.powder && s.vessel === 'beaker'), 1], ['excess', yes(s.acid && s.powder / K.MOL.oxide > K.ACID), 1], ['stir', yes(s.acid && s.powder), 1], ['warm', yes(s.hot), 1], ['filter', yes(s.filtered && !s.lost && !s.late), 1], ['heat', yes(s.dish && s.dish !== 'white'), 1], ['dry', yes(s.dried), 1]];
  }
  // A plan that gives no result, or a fair test with one run only, cannot answer the question. So it never comes near full marks
  const LOW = 3, low = (id, h, plan) => !!K.carry(id, h, plan).stuck || (K.isFair(id) && plan.levels === 'one');
  const marks = (id, h, plan) => ({ got: Math.min(low(id, h, plan) ? LOW : MOST[id], points(id, h, plan).reduce((a, p) => a + p[1], 0)), most: MOST[id] });

  /* ---------- the notebook ---------- */
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), kept = rows => rows.filter((r, i) => !rows.slice(i + 1).some(x => same(x.w, r.w)));
  function row(id, h, plan, key, read) {
    const r = K.carry(id, h, plan).runs.find(x => x.key === key);
    return { w: { run: key }, read, truth: r.read, ok: read.length === r.read.length && read.every((v, i) => (r.look ? v === r.read[i] : K.near(r.inst[i], v, r.read[i]))) };
  }
  // The values of one run: the mean of all three times when the plan says so. true: from what the instruments really showed
  function value(id, h, plan, rows, key, real) {
    const r = K.carry(id, h, plan).runs.find(x => x.key === key), q = rows.find(x => x.w.run === key); if (!r || (!q && !real)) return null;
    const own = real ? r.read : q.read; return plan.times === 'three' ? own.map((v, j) => mean([v, ...r.others.map(o => o[j])])) : own;
  }
  const lastRun = (id, h, plan) => String(K.carry(id, h, plan).runs.length - 1);
  // The number behind each run, for the question and for the graph
  const RESULT = {
    cool: (v, plan, r) => (plan.how === 'five' ? (r.start - v[0]) / 5 : 600 / v[0]),   // °C in a minute
    lamp: v => v[0] / v[1], wind: v => (v[1] - v[0]) / 5, dough: v => (v[1] - v[0]) / v[0] * 100
  };
  // x and y of every run in the notebook, for the graph
  function dots(id, h, plan, all) {
    const rows = kept(all); if (!K.isFair(id)) return [];
    return K.carry(id, h, plan).runs.map(r => { const v = value(id, h, plan, rows, r.key); return v && [id === 'lamp' ? v[1] : r.x, RESULT[id](v, plan, r)]; }).filter(Boolean);
  }

  /* right: the right prediction.  graph: there is one.
     ask: [id, unit, digits, tolerance] for a number or [id, list with the right answer first, true when the answer needs no readings] */
  const PRACTICALS = {
    cool: { right: 0, graph: true, make: rnd => ({ room: between(rnd, 18, 30, 1), loss: between(rnd, 0.6, 0.8, 0.01), s: rnd() }), ask: [['rate', '°C/min', 1, 0.25], ['trend', ['faster', 'slower', 'same']], ['why', ['gap', 'thermo', 'mass'], true]] },
    lamp: { right: 1, graph: true, make: rnd => ({ amps: between(rnd, 0.3, 0.6, 0.01), s: rnd() }), ask: [['ohm', 'Ω', 1, 0.15], ['trend', ['grows', 'falls', 'same']], ['why', ['hot', 'used', 'wide'], true]] },
    solub: { right: 2, make: rnd => ({ salt: oneOf(rnd, Object.keys(K.SOLUBLE)), t: oneOf(rnd, [40, 50, 60]), s: rnd() }), ask: [['mass', 'g', 1, 1.1], ['sure', ['stays', 'clear', 'cools'], true], ['early', ['low', 'high', 'same'], true]] },
    make: { right: 0, make: rnd => ({ y: between(rnd, 60, 88, 1), s: rnd() }), ask: [['yield', '%', 0, 1.2], ['excess', ['acid', 'quick', 'bluer'], true], ['dry', ['lose', 'burn', 'gas'], true]] },
    wind: { right: 1, graph: true, make: rnd => ({ base: between(rnd, 40, 56, 1), s: rnd() }), ask: [['speed', 'mm/min', 1, 0.45], ['trend', ['more', 'less', 'same']], ['why', ['damp', 'push', 'cool'], true]] },
    dough: { right: 2, graph: true, make: rnd => ({ rise: between(rnd, 90, 130, 2), s: rnd() }), ask: [['percent', '%', 0, 6], ['trend', ['less', 'more', 'same']], ['why', ['water', 'heavy', 'eats'], true]] }
  };
  const NUMBER = { cool: 'rate', lamp: 'ohm', solub: 'mass', make: 'yield', wind: 'speed', dough: 'percent' }, WHICH = { cool: () => '0', dough: () => '0', lamp: lastRun, wind: lastRun };   // which run the number asks for

  // The number that follows from the notebook, or from what the instruments really showed
  function number(id, h, plan, all, real) {
    const c = K.carry(id, h, plan), rows = kept(all); if (c.stuck) return NaN;
    if (K.isFair(id)) { const key = WHICH[id](id, h, plan), v = value(id, h, plan, rows, key, real); return v ? RESULT[id](v, plan, c.runs[Number(key)]) : NaN; }
    const g = key => { const v = value(id, h, plan, rows, key, real); return v ? v[0] : null; };
    if (id === 'make') return g('mass') == null ? NaN : g('mass') / K.MOST * 100;
    return g('dish') != null ? g('dish') : g('left') != null ? (g('added') == null ? NaN : g('added') - g('left')) : g('added') == null ? NaN : g('added');
  }
  const truth = (id, h, plan) => (id === 'solub' ? K.SOLUBLE[h.salt][h.t] : number(id, h, plan, [], true));

  /* Numbers that a common mistake gives: [value, key, how near] */
  function mistakes(id, h, plan, all) {
    const c = K.carry(id, h, plan), rows = kept(all), at = key => value(id, h, plan, rows, key) || []; if (c.stuck) return [];
    if (id === 'cool') { const [v] = at('0'); return plan.how === 'five' ? [[v / 5, 'five', 0.3], [80 - v, 'whole', 0.8]] : [[10 / v, 'second', 0.004], [v / 10, 'upside', 0.3], [v / 60, 'time', 0.06]]; }
    if (id === 'lamp') { const [v, i] = at(lastRun(id, h, plan)); return [[v * i, 'times', 0.06], [i / v, 'upside', 0.003]]; }
    if (id === 'wind') { const [a, b] = at(lastRun(id, h, plan)); return [[b / 5, 'start', 0.3], [b - a, 'minute', 1.5]]; }
    if (id === 'dough') { const [a, b] = at('0'); return [[b / a * 100, 'end', 4], [(b - a) / b * 100, 'base', 3], [b - a, 'mm', 1.5]]; }
    if (id === 'make') { const [m] = at('mass'); return [[K.MOST / m * 100, 'upside', 1.5], [m, 'gram', 0.2], [(K.MOST - m) / K.MOST * 100, 'lost', 1]]; }
    return [...(at('left').length ? [[at('left')[0], 'left', 0.5], [at('added')[0], 'added', 0.5]] : []), ...(at('dish').length && at('added').length && at('added')[0] - at('dish')[0] > 2 ? [[at('added')[0], 'added', 0.5]] : [])];
  }

  /* exam: { id, h, plan, rows, answers }. One mark for each question: { id, num, unit, digits, truth, got, right, proved, know, own }.
     own: the number is wrong, but it follows from the readings in the notebook.  Two figures are always enough. */
  function mark(exam) {
    const { id, h, plan, answers } = exam, rows = kept(exam.rows), sure = trusted(id, h, plan), fits = (v, x, tol) => near(v, x, tol) || (Number.isFinite(x) && v === Number(x.toPrecision(2)));
    return PRACTICALS[id].ask.map(([q, a, x, tol]) => {
      const num = typeof a === 'string', got = answers[q], real = num ? truth(id, h, plan) : a[0], mine = num ? number(id, h, plan, rows) : null, follows = num && fits(Number(got), mine, tol);
      const right = num ? fits(Number(got), real, tol) || (follows && rows.every(r => r.ok) && sure) : got === real;
      return { id: q, num, unit: num ? a : '', digits: num ? x : 0, truth: real, got, right, know: !num && !!x, proved: (!num && !!x) || sure, own: num && !right && follows };
    });
  }
  const grade = (exam, list) => (!list.every(m => m.right) ? 'not' : !list.every(m => m.proved) ? 'some' : !kept(exam.rows).every(r => r.ok) ? 'notes' : faults(exam.id, exam.h, exam.plan).length ? 'plan' : 'all');
  // Mistakes behind the wrong answers
  function slips(exam) {
    const { id, h, plan, answers, rows } = exam;
    return mark(exam).filter(m => !m.right && !m.own).map(m => {
      if (!m.num) return `slip.${id}.${m.id}`; const off = ([v]) => Math.abs(Number(answers[m.id]) - v), hit = mistakes(id, h, plan, rows).filter(s => off(s) <= s[2] + 1e-9).sort((a, b) => off(a) - off(b))[0];
      return hit ? `slip.${id}.${hit[1]}` : `slip.${id}.${m.id}`;
    });
  }

  const api = { PRACTICALS, NUMBER, WHICH, RESULT, MOST, LOW, low, COMMON, faults, faultKey, trusted, points, marks, row, same, kept, value, number, truth, dots, mistakes, mark, grade, slips };
  root.PlanPracticals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
