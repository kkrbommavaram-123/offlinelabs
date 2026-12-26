/* The five practicals: hidden values, slides, counting rules, graphs and answers.
   No DOM and no text: messages are returned as keys of strings.json. */
(function (root) {
  const K = root.ScopeKernel || require('./kernel.js'), S = root.ScopeSlides || require('./slides.js');
  const between = (rnd, a, b, d) => Number((a + rnd() * (b - a)).toFixed(d)), seed = rnd => 1 + Math.floor(rnd() * 90000);
  const mean = (list, f) => list.reduce((a, r) => a + f(r), 0) / list.length;
  const HIGH = 2, MID = 1, AREA = K.fieldArea(K.OBJECTIVES[HIGH]);   // mm² seen with the 40x lens
  const HOURS = 24;                                                  // one whole cell cycle, as school sheets take it
  const span = (list, step, pad) => ({ y0: Math.max(0, Math.floor((Math.min(...list) - pad) / step) * step), y: Math.ceil((Math.max(...list) + pad) / step) * step });
  const level = (yl, empty, step, pad) => pts => Object.assign({ x0: 0, x: Math.max(5, pts.length + 1), xl: '#', yl }, span(pts.length ? pts.map(p => p.y) : empty, step, pad));
  const sum = (rows, i) => rows.reduce((a, o) => a + o.r[i], 0);

  /* The cells that lie between the marks of one patch and were passed over: inside the outline round all marks. Returns their states.
     ids: the marked cells. used: cells that were counted in an earlier patch. */
  function passed(set, ids, used) {
    const on = new Set(ids), p = set.cells.filter(c => on.has(c.id)).sort((a, b) => a.x - b.x || a.y - b.y), turn = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
    const half = list => { const q = []; list.forEach(c => { while (q.length > 1 && turn(q[q.length - 2], q[q.length - 1], c) <= 0) q.pop(); q.push(c); }); return q.slice(0, -1); };
    const edge = half(p).concat(half(p.slice().reverse()));
    return edge.length < 3 ? [] : set.cells.filter(c => !on.has(c.id) && !used.has(c.id) && edge.every((a, i) => turn(a, edge[(i + 1) % edge.length], c) > 0)).map(c => c.state || 0);
  }
  /* The cells that the true value of mitosis is taken from. A patch with an uneven edge or a gap leaves cells out by chance, and that is fine:
     those cells divide as often as the marked ones. When so few of them divide that chance would do it less than once in RARE times,
     the student has picked the dividing cells, and the ones between the marks count too. */
  const RARE = 100;
  function patches(rows) {
    const marked = rows.reduce((a, o) => a.concat(o.states), []), over = rows.reduce((a, o) => a.concat(o.passed || []), []), all = marked.concat(over);
    const busy = list => list.filter(q => q > 0).length, n = all.length, d = busy(all), picked = over.length > 0 && fewer(n, d, over.length, busy(over)) < 1 / RARE;
    return { all: picked ? all : marked, over, picked };
  }
  // The chance that at most k of `drawn` cells divide, when they are drawn by lot from n cells of which d divide
  function fewer(n, d, drawn, k) {
    const ln = (a, b) => { let q = 0; for (let i = 1; i <= b; i++) q += Math.log((a - b + i) / i); return q; };   // ways to take b out of a
    let sum = 0;
    for (let i = Math.max(0, drawn - (n - d)); i <= k; i++) sum += Math.exp(ln(d, i) + ln(n - d, drawn - i) - ln(n, drawn));
    return sum;
  }

  // Order of the steps that make each slide, and the part of the drawing that each step adds
  const PREP = {
    micro: ['ruler', 'none', 'none', 'none'], onion: ['peel', 'stain', 'cover', 'blot'], leaf: ['peel', 'stain', 'drop', 'cover'],
    rhoeo: ['peel', 'drop', 'wait', 'cover'], root: ['stain', 'cut', 'cover', 'press'], pollen: ['drop', 'dust', 'cover', 'wait']
  };

  /* kind: 'ruler' (two readings), 'length' (one reading) or 'count' (marks put on the picture).
     A row is { r: what was written down, truth: what a perfect reader would write }. */
  const PRACTICALS = {
    size: {
      stages: ['micro', 'onion'], need: [3, 5], right: 1, prep: ['micro', 'onion'], obj: MID,
      kind: s => (s ? 'length' : 'ruler'), scale: true,
      make: rnd => ({ seed: seed(rnd), cal: between(rnd, 0.93, 1.07, 3), rot: [between(rnd, -0.5, 0.5, 2), between(rnd, 0.35, 1.1, 2) * (rnd() < 0.5 ? -1 : 1)] }),
      slide: (h, s) => S.slide(s ? 'onion' : 'micro', h.seed, { rot: h.rot[s] }),
      line: s => (s ? 'level' : 'slope'), point: (r, s, n) => (s ? { x: n + 1, y: r[0] } : { x: r[0], y: r[1] * 10 }),
      range: (pts, s) => (s ? level('N', [25, 35], 5, 3)(pts) : { x0: 0, x: 100, y0: 0, y: 1200, xl: 'N', yl: 'µm' }),
      answers: (h, rows) => [
        { id: 'cal', value: 10 * h.cal, unit: 'µm', digits: 1, from: L => L[0] && L[0].m },
        { id: 'len', value: rows[1].length ? mean(rows[1], o => o.truth[0]) * 10 * h.cal : 300, unit: 'µm', digits: 0, from: L => L[0] && L[1] && L[0].m * L[1].c }]
    },
    stomata: {
      stages: ['lower', 'upper'], need: [4, 4], right: 1, prep: ['leaf', null], obj: HIGH, kind: () => 'count', classes: ['stoma'], fields: true,
      make: rnd => ({ seed: seed(rnd), density: [between(rnd, 65, 105, 0), between(rnd, 18, 40, 0)] }),
      slide: (h, s) => S.slide('leaf', h.seed + s, { density: h.density[s], rot: 0.4 + s }),
      line: () => 'level', point: (r, s, n) => ({ x: n + 1, y: r[0] }), range: level('N', [4, 14], 2, 1.5),
      answers: (h, rows) => [0, 1].map(s => ({ id: s ? 'upper' : 'lower', value: rows[s].length ? mean(rows[s], o => o.truth[0]) / AREA : h.density[s], unit: '/mm²', digits: 0, from: L => L[s] && L[s].c / AREA }))
    },
    plasmolysis: {
      stages: ['one'], need: [6], right: 1, prep: ['rhoeo'], obj: HIGH, kind: () => 'count', classes: ['plas', 'full'], least: 10, vary: 'sugar',
      make: rnd => ({ seed: seed(rnd), sap: between(rnd, 0.24, 0.42, 2) }),
      slide: (h, s, v) => S.slide('rhoeo', h.seed + Math.round(v.sugar * 10), { sap: h.sap, sugar: v.sugar, rot: 0.3 }),
      line: () => 'cross', curve: true, point: r => ({ x: r[0], y: 100 * r[1] / (r[1] + r[2]) }), range: () => ({ x0: 0, x: 0.7, y0: 0, y: 100, xl: 'mol/L', yl: '%' }),
      answers: h => [{ id: 'half', value: h.sap, unit: 'mol/L', digits: 2, from: L => L[0] && L[0].x }, { id: 'psi', signed: true, value: -K.waterPotential(h.sap), unit: 'MPa', digits: 2, from: L => L[0] && -K.waterPotential(L[0].x) }]
    },
    mitosis: {
      stages: ['one'], need: [3], right: 0, prep: ['root'], obj: HIGH, kind: () => 'count', classes: S.PHASES, least: 25,
      enough: rows => rows.some(o => o.states.includes(1)),   // the time in prophase needs at least one such cell
      make: rnd => { const d = between(rnd, 0.11, 0.17, 3), q = [0.48, 0.2, 0.14, 0.18].map(x => x * (0.85 + 0.3 * rnd())), t = q.reduce((a, b) => a + b, 0); return { seed: seed(rnd), mix: [1 - d, ...q.map(x => d * x / t)] }; },
      slide: h => S.slide('root', h.seed, { mix: h.mix, rot: 0.5 }),
      line: () => 'bars', point: null,
      points: rows => { const n = S.PHASES.map((_, i) => sum(rows, i)), all = n.reduce((a, b) => a + b, 0) || 1; return n.map((v, i) => ({ x: i + 1, y: 100 * v / all })); },
      range: () => ({ x0: 0.4, x: 5.6, y0: 0, y: 100, xl: '', yl: '%' }),
      answers: (h, rows) => {
        const { all } = patches(rows[0]), n = i => all.filter(q => q === i).length, share = i => (all.length ? n(i) / all.length : h.mix[i]);
        return [{ id: 'index', value: 100 * (1 - share(0)), unit: '%', digits: 1, from: L => L[0] && 100 - L[0].bars[0] }, { id: 'pro', value: HOURS * share(1), unit: 'h', digits: 1, from: L => L[0] && HOURS * L[0].bars[1] / 100 }];
      }
    },
    pollen: {
      stages: ['one'], need: [5], right: 2, prep: ['pollen'], obj: MID, kind: () => 'length', scale: true, vary: 't',
      make: rnd => ({ seed: seed(rnd), rate: between(rnd, 3, 6, 2) }),
      slide: (h, s, v) => S.slide('pollen', h.seed, { rate: h.rate, t: v.t }),
      line: () => 'slope', point: r => ({ x: r[0], y: r[1] * 10 }), range: () => ({ x0: 0, x: 120, y0: 0, y: 900, xl: 'min', yl: 'µm' }),
      answers: (h, rows) => [{ id: 'rate', value: rows[0].length > 1 ? K.fit(rows[0].map(o => ({ x: o.r[0], y: o.truth[1] * 10 }))).m : h.rate, unit: 'µm/min', digits: 1, from: L => L[0] && L[0].m }]
    }
  };
  const points = (p, rows, s) => (p.points ? p.points(rows) : rows.map((o, n) => p.point(o.r, s, n)));

  // The best line a careful student could draw through the points
  function best(p, s, pts) {
    const kind = p.line(s);
    if (kind === 'slope') return K.fit(pts);
    if (kind === 'level') return { m: 0, c: mean(pts, q => q.y) };
    if (kind === 'cross') return { x: K.crossing(pts, 50) };
    return { bars: pts.map(q => q.y) };
  }
  // ---------- the student's own line ----------
  // What the student's rings say, in the form that from() takes
  function drawn(how, L) {
    if (how === 'cross') return { x: L[0].x };
    if (how === 'bars') return { bars: L.map(q => q.y) };
    const m = L.length > 1 ? (L[1].y - L[0].y) / (L[1].x - L[0].x) : 0; return { m, c: L[0].y - m * L[0].x };
  }
  /* Where the rings start: so far from every possible answer that a line nobody has moved is never taken for one that was laid. */
  function start(id, rows, h, s) {
    const p = PRACTICALS[id], a = p.range(points(p, rows, s), s), at = (x, y) => ({ x: a.x0 + (a.x - a.x0) * x, y: a.y0 + (a.y - a.y0) * y });
    return { slope: () => [at(0.15, 0.9), at(0.85, 0.1)], level: () => [at(0.5, 0.96)], cross: () => [at(0.12, 0.5)], bars: () => S.PHASES.map((_, i) => ({ x: i + 1, y: 20 })) }[p.line(s)]();
  }
  /* Does the student's line for one stage lie away from the readings? A sloping line may be at most 8% of the height of the graph from the best one, at the first and
     the last point. A level line may lie anywhere between the lowest and the highest point, or 8% from their mean. The top of a bar may be 4% from its mark.
     The line at 50% may be 20% off, as far as a fair answer. If the curve never crosses 50%, it is compared with the true value.
     The answer that the line gives must also be at least "fair", beside the best line's answer or the true one.
     A line within 2% of that height is always close enough (FINE): a finger on a small phone hardly lays it better.
     One reading may be a slip that the student rightly passed by, so a line close to the best one through the others is close enough. Its answer still counts beside the true one
     or the one through all the readings: no point is left out to make a wrong line right.
     The bars show all fields together, so there no field can be passed by. */
  const FINE = 0.02, CLOSE = 0.08, LEAST = 3;
  const barsOff = (want, bars) => want.map((y, i) => i).filter(i => !(Math.abs(bars[i] - want[i]) <= 4));   // which bars, in points
  function away(id, rows, h, rings, s) {
    const p = PRACTICALS[id], how = p.line(s), L = drawn(how, rings), a = p.range(points(p, rows, s), s);
    const fit = list => best(p, s, points(p, list, s)) || best({ line: () => 'level' }, s, points(p, list, s)), whole = fit(rows);
    const off = list => {
      const pts = points(p, list, s), b = fit(list), xs = pts.map(q => q.x), ys = pts.map(q => q.y), near = CLOSE * (a.y - a.y0);
      if (how === 'cross') return !(Math.abs(L.x / (b.x == null ? h.sap : b.x) - 1) <= 0.2);
      if (how === 'bars') return barsOff(b.bars, L.bars).length > 0;
      const right = how === 'level' ? [b.c] : [whole.m, p.answers(h, p.stages.map((_, i) => (i === s ? rows : [])))[0].value];
      const far = right.every(v => !(Math.abs((how === 'level' ? L.c : L.m) / v - 1) <= 0.2));
      if (how === 'level') return far || !((L.c >= Math.min(...ys) && L.c <= Math.max(...ys)) || Math.abs(L.c - b.c) <= near);
      const gaps = [Math.min(...xs), Math.max(...xs)].map(x => Math.abs(L.c + L.m * x - b.c - b.m * x));
      return !(Math.max(...gaps) <= (far ? FINE : CLOSE) * (a.y - a.y0));
    };
    return off(rows) && !(how !== 'bars' && rows.length > LEAST && rows.some(o => !off(rows.filter(q => q !== o))));
  }

  // The number a student typed. signed: books give this value with a minus sign, so −0.75 and 0.75 are the same answer.
  const number = (a, text) => (a.signed ? Math.abs(parseFloat(text)) : parseFloat(text));

  const api = { PRACTICALS, PREP, AREA, HOURS, LEAST, RARE, passed, patches, points, best, drawn, start, barsOff, away, number };
  root.ScopePracticals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
