/* The seven practicals: hidden values, set-ups, checks and answers. No page code and no text: messages are returned as keys of strings.json. */
(function (root) {
  const K = root.FluidKernel || require('./kernel.js');
  const between = (rnd, a, b, d) => Number((a + rnd() * (b - a)).toFixed(d));
  const half = (rnd, a, b) => Math.round(between(rnd, a, b, 2) * 2) / 2;   // to the nearest half
  const pick = (rnd, list) => list[Math.floor(rnd() * list.length)];
  const MASSES = [50, 100, 150, 200, 250, 300], DIPS = [0.25, 0.5, 0.75, 1, 1.6], BORES = [0.2, 0.25, 0.3, 0.4, 0.5], RADII = [1, 1.25, 1.5, 1.75, 2], VOLUMES = [20, 25, 30, 40, 50], BATHS = [5, 20, 35, 50, 65, 80], SIZES = [10, 15, 20, 30], PIECES = [1, 2, 3, 4, 5];

  /* What is on the bench. kind: spring, float, ball, tube, gas, warm or density; the other names are explained in kernel.js.
     paint: the block is painted, whatever it is made of: true for gold, or the name of a colour in draw.js.
     time: seconds since the ball was let go. watch: seconds on the stopwatch. on: the stopwatch runs. phase: ready, running, stopped */
  const bench = over => Object.assign({ kind: 'spring', spring: 'medium', way: 'one', mass: 100, zero: 10, block: 'aluminium', volume: 100, liquid: 'water', dip: 0, thick: 'glycerine', ball: 'steel', r: 1.5, wet: 'water', bore: 0.3, gasV: 50, t: 20, air: 12, bath: 20, metal: 'iron', size: 20, where: 'pan', paint: false, time: 0, watch: 0, on: false, phase: 'ready', speed: 1 }, over);
  // What the scale on the bench shows; for a block two values: the grams on the balance and the water level with the block in it
  const reading = s => ({ spring: K.pointer, float: K.balance, ball: K.between, tube: K.climb, gas: K.pressure, warm: K.airLength, density: q => [K.mass(q), K.level({ ...q, where: 'water' })] }[s.kind](s));

  /* field: what the student changes from row to row, and list: the values. need: readings asked for. tol: percent errors for "good" and "fair".
     point(row, h): its place on the graph. Every line here goes through zero, except where line is 'axis':
     there it is free, and its lower end slides along the axis. from(line, h): the answer that the line gives.
     read: how far a reading may be from the scale before the lab speaks up */
  const PRACTICALS = {
    spring: {
      kind: 'spring', field: 'mass', list: MASSES, need: 5, right: 1, cfg: 'ruler', tol: [6, 12], read: 0.12,
      make: rnd => ({ k: between(rnd, 20, 45, 1), zero: between(rnd, 8, 14, 1) + pick(rnd, [0, 0.05]) }),
      setup: h => bench({ k: h.k, zero: h.zero, mass: 0 }),
      point: (o, h) => ({ x: o.r[0] - h.zero, y: o.x / 1000 * K.G }), range: (rows, h) => ({ x0: 0, x: round(rows.map(o => o.r[0] - h.zero), [10, 20]), y0: 0, y: 3.5, xl: 'x (cm)', yl: 'F (N)' }),
      answers: h => [{ id: 'k', value: h.k, unit: 'N/m', digits: 1, from: L => 100 * L.m }], guess: () => 6, unit: 'cm'
    },
    float: {
      kind: 'float', field: 'dip', list: DIPS, need: 5, right: 1, cfg: 'balance', tol: [8, 16], read: 0.06,
      make: rnd => ({ rho: pick(rnd, Object.values(K.LIQUIDS)), weight: between(rnd, 3.6, 7.6, 1), volume: 120 }),
      setup: h => bench({ kind: 'float', rho: h.rho, weight: h.weight, volume: h.volume, dip: 0 }),
      point: (o, h) => ({ x: Math.min(1, o.x) * h.volume, y: h.weight - o.r[0] }), range: () => ({ x0: 0, x: 140, y0: 0, y: 2, xl: 'V (cm³)', yl: 'U (N)' }),
      answers: h => [{ id: 'rho', value: h.rho, unit: 'g/cm³', digits: 2, from: L => 1000 * L.m / K.G }], guess: () => 2, unit: 'N'
    },
    ball: {
      kind: 'ball', field: 'r', list: RADII, need: 5, right: 1, cfg: 'gauge', tol: [10, 20], read: 0.15,
      make: rnd => ({ eta: between(rnd, 0.95, 1.6, 2), size: pick(rnd, [2, 3, 4]) + between(rnd, 0.08, 0.92, 2) }),
      setup: h => bench({ kind: 'ball', eta: h.eta, r: RADII[0] }),
      point: o => ({ x: o.x * o.x, y: K.MARKS.gap / o.r[0] }), range: () => ({ x0: 0, x: 5, y0: 0, y: 7, xl: 'r² (mm²)', yl: 'v (cm/s)' }),
      answers: h => [{ id: 'eta', value: h.eta, unit: 'Pa s', digits: 2, from: L => K.stokes(PRACTICALS.ball.setup(h)) / L.m }], guess: () => 4, unit: 'cm/s'
    },
    tube: {
      kind: 'tube', field: 'bore', list: BORES, need: 5, right: 0, cfg: 'meniscus', tol: [6, 12], read: 0.12,
      make: rnd => ({ T: between(rnd, 38, 73, 0), show: between(rnd, 3, 8, 1) + pick(rnd, [0, 0.05]) }),
      setup: h => bench({ kind: 'tube', T: h.T, bore: BORES[2] }),
      point: o => ({ x: 1 / o.x, y: o.r[0] }), range: () => ({ x0: 0, x: 6, y0: 0, y: 9, xl: '1/r (1/mm)', yl: 'h (cm)' }),
      answers: h => [{ id: 'T', value: h.T, unit: 'mN/m', digits: 0, from: L => K.PULL * L.m }], guess: () => 6, unit: 'cm'
    },
    gas: {
      kind: 'gas', field: 'gasV', list: VOLUMES, need: 5, right: 1, cfg: 'dial', tol: [5, 10], read: 4,
      make: rnd => ({ fill: between(rnd, 4300, 5400, 0), ask: pick(rnd, [22, 28, 35, 45]) }),
      setup: h => bench({ kind: 'gas', fill: h.fill, gasV: 50 }),
      point: o => ({ x: 1 / o.x, y: o.r[0] }), range: () => ({ x0: 0, x: 0.06, y0: 0, y: 300, xl: '1/V (1/mL)', yl: 'P (kPa)' }),
      answers: h => [{ id: 'P', value: h.fill / h.ask, unit: 'kPa', digits: 0, from: (L, h) => L.m / h.ask }], guess: () => 400, unit: 'kPa'
    },
    // The points lie close together and the line is drawn far beyond them, so a steady hand misses by a few percent.
    warm: {
      kind: 'warm', field: 'bath', list: BATHS, need: 5, right: 1, cfg: 'thermo', tol: [6, 12], read: 0.12, line: 'axis',
      make: rnd => ({ air: between(rnd, 12, 15.5, 1), ask: pick(rnd, [12, 28, 42, 58, 72]), show: between(rnd, 18, 62, 0) }),
      setup: h => bench({ kind: 'warm', air: h.air, bath: 20 }),
      point: o => ({ x: o.x, y: o.r[0] }), range: () => ({ x0: -300, x: 100, y0: 0, y: 20, xl: 't (°C)', yl: 'L (cm)' }),
      answers: h => [{ id: 'zero', signed: true, value: -K.ZERO, unit: '°C', digits: 0, from: L => L.c / L.m }, { id: 'long', value: K.airLength({ air: h.air, bath: h.ask }), unit: 'cm', digits: 1, from: (L, h) => L.c + L.m * h.ask }], guess: () => 80, unit: 'mL'
    },
    // Five painted blocks of one metal. Their volumes are not told: the water has to show them.
    density: {
      kind: 'density', field: 'piece', list: PIECES, need: 5, right: 1, cfg: 'cylinder', tol: [5, 10], read: [0.6, 1.2],
      make: rnd => ({ metal: pick(rnd, ['lead', 'copper', 'brass', 'iron', 'aluminium']), start: half(rnd, 41, 54), sizes: [[9, 12], [14, 17], [19, 22], [24, 26], [28, 31]].map(([a, b]) => half(rnd, a, b)) }),
      setup: h => bench({ kind: 'density', metal: h.metal, start: h.start, sizes: h.sizes, piece: 1, paint: 'blue' }),
      point: (o, h) => ({ x: o.r[1] - h.start, y: o.r[0] }), range: rows => ({ x0: 0, x: 35, y0: 0, y: round(rows.map(o => o.r[0]), [100, 200, 300, 400]), xl: 'V (cm³)', yl: 'm (g)' }),
      answers: h => [{ id: 'dens', value: K.METALS[h.metal], unit: 'g/cm³', digits: 2, from: L => L.m }], guess: () => 2.7, unit: 'g/cm³'
    }
  };
  function round(list, steps) { const top = Math.max(0, ...list); return steps.find(v => v >= top) || 10 * Math.ceil(top / 10); }
  const bestLine = (id, pts) => (PRACTICALS[id].line ? K.fitLine : K.fitZero)(pts);

  // ---------- the student's own line ----------
  // What the student's rings say, in the form that from() takes
  function drawn(id, L) { const m = (L[1].y - L[0].y) / (L[1].x - L[0].x); return { m, c: L[0].y - m * L[0].x, x: L[0].x }; }
  /* Where the rings start: so far from every possible answer that a line nobody has moved is never taken for one that was laid. */
  function start(id, rows, h) {
    const p = PRACTICALS[id], a = p.range(rows, h);
    return p.line === 'axis' ? [{ x: a.x0 / 3, y: 0 }, { x: a.x * 0.6, y: a.y * 0.2 }] : [{ x: 0, y: 0 }, { x: a.x * 0.75, y: a.y * 0.08 }];
  }
  /* Does the student's line lie away from the readings? It may be at most 8% of the height of the graph from the best one, at the first and the last point.
     The answer that the line gives must also be at least "fair", beside the best line's answer or the true one.
     A line within 2% of that height is always close enough (FINE): a finger on a small phone hardly lays it better.
     One reading may be a slip that the student rightly passed by, so a line close to the best one through the others is close enough. Its answer still counts beside the true one
     or the one through all the readings: no point is left out to make a wrong line right. */
  const FINE = 0.02, CLOSE = 0.08;
  function away(id, rows, h, rings) {
    const p = PRACTICALS[id], L = drawn(id, rings), a = p.range(rows, h), whole = bestLine(id, rows.map(o => p.point(o, h)));
    const off = list => {
      const pts = list.map(o => p.point(o, h)), b = bestLine(id, pts), xs = pts.map(q => q.x);
      const far = p.answers(h).some(q => [q.value, q.from(whole, h)].every(v => !(Math.abs(q.from(L, h) / v - 1) <= p.tol[1] / 100)));
      const gaps = [Math.min(...xs), Math.max(...xs)].map(x => Math.abs(L.c + L.m * x - b.c - b.m * x));
      return !(Math.max(...gaps) <= (far ? FINE : CLOSE) * (a.y - a.y0));
    };
    return off(rows) && !(rows.length > LEAST && rows.some(o => !off(rows.filter(q => q !== o))));
  }

  // Can the graph be drawn? Null when it can, otherwise the key of what is missing.
  const LEAST = 3, missing = (id, rows) => (rows.length < LEAST ? 'toastMore' : null);
  // Is the set-up right? Null when it is, otherwise the key of what to fix. `read` is the value the student typed.
  const setupValue = (id, h) => ({ spring: h.zero, float: h.weight, ball: h.size, tube: h.show, gas: h.fill / 50, warm: h.show, density: h.start }[id]);
  const NEAR = { spring: 0.06, float: 0.05, ball: 0.015, tube: 0.06, gas: 2.5, warm: 0.6, density: 0.6 }, FIX = { spring: 'chkRuler', float: 'chkBalance', ball: 'chkGauge', tube: 'chkMeniscus', gas: 'chkDial', warm: 'chkThermo', density: 'chkCylinder' };
  const check = (id, h, read) => (!(read >= 0) ? 'chkEmpty' : Math.abs(read - setupValue(id, h)) <= NEAR[id] + 1e-9 ? null : FIX[id]);

  // The number a student typed. signed: books give this value with a minus sign, so −273 and 273 are the same answer.
  const number = (a, text) => (a.signed ? Math.abs(parseFloat(text)) : parseFloat(text));

  const api = { PRACTICALS, MASSES, DIPS, BORES, RADII, VOLUMES, BATHS, SIZES, PIECES, LEAST, bench, reading, bestLine, drawn, start, away, missing, setupValue, check, number };
  root.FluidPracticals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
