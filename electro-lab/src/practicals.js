/* The five practicals of electrolysis and separation: hidden values, set-ups, checks and answers. No page code and no text: messages are returned as keys. */
(function (root) {
  const K = root.ElectroKernel || require('./kernel.js');
  const between = (rnd, a, b, d) => Number((a + rnd() * (b - a)).toFixed(d));
  const pick = (rnd, list) => list[Math.floor(rnd() * list.length)];
  const STRENGTHS = [1, 0.2, 0.05, 0.01, 0.002], PLATE = [5, 10, 15, 20, 30], GAS = [1, 2, 3, 4, 5], MASSES = [3, 5, 7, 9, 11, 13], AMPS = [0.5, 1, 1.5, 2];
  // How many times faster than life the clock can run. The cell has no clock.
  const BENCH = { cell: { speeds: [1] }, plate: { speeds: [60, 120, 240] }, water: { speeds: [10, 20, 40] }, distil: { speeds: [20, 40, 80] }, crystal: { speeds: [5, 10, 20] } };

  /* What is on the bench. kind: cell, plate, water, distil or crystal; the other names are explained in kernel.js.
     phase: ready, running, stopped. speed: 0 is the first of the list above */
  const bench = over => Object.assign({ kind: 'cell', left: 'zinc', right: 'copper', cl: 1, cr: 1, bridge: true, metal: 'copper', amps: 1, mins: 30, start: 24, liquid: 'acid', t: 20, first: 'alcohol', part: 20, salt: 'nitrate', mass: 9, time: 0, phase: 'ready', speed: 0 }, over);

  /* inputs: what the student reads and types. need: readings asked for. tol: percent errors for "good" and "fair", for all answers or on one of them.
     read: how far each value may be from the scale before the lab speaks up. run: 'none' (no clock), 'end' (the clock must run to its end),
     'stop' (stopping at the right moment is the reading) or 'read' (pause as often as you like).
     line: 'start' (through zero), 'free' (two rings), 'step' (level up to one ring, then a jump) or 'curve' (two rings that slide along the smooth line through the points).
     point(row, h): its place on the graph. from(line, h): the answer that the line gives */
  const PRACTICALS = {
    cell: {
      kind: 'cell', field: 'cl', list: STRENGTHS, inputs: ['volt'], need: 5, right: 0, cfg: 'ratio', tol: [2, 4], read: [0.0025], run: 'none', line: 'free',
      make: rnd => { const cr = pick(rnd, [1, 0.5, 0.2]); return { left: pick(rnd, ['zinc', 'iron', 'nickel']), cr, ask: pick(rnd, [0.2, 0.05, 0.01].filter(v => v !== cr)) }; },
      setup: h => bench({ left: h.left, cr: h.cr, cl: 1 }),
      point: (o, h) => ({ x: Math.log10(o.m / h.cr), y: o.r[0] }), range: (rows, h) => { const low = Math.floor((K.E0.copper - K.E0[h.left] - 0.045) * 20 + 1e-6) / 20; return { x0: -3, x: 1, y0: low, y: low + 0.2, xl: 'log₁₀(c₁ ÷ c₂)', yl: 'E (V)' }; },
      answers: h => [{ id: 'e0', value: K.E0.copper - K.E0[h.left], unit: 'V', digits: 2, from: L => L.c }, { id: 'step', signed: true, value: K.STEP * 500, unit: 'mV', digits: 1, tol: [12, 24], from: L => -1000 * L.m }], guess: () => 1.1, unit: 'V'
    },
    plate: {
      kind: 'plate', field: 'mins', list: PLATE, inputs: ['mass'], need: 5, right: 0, cfg: 'ammeter', tol: [4, 8], read: [0.003], run: 'end', line: 'start',
      make: rnd => ({ metal: pick(rnd, ['copper', 'silver', 'nickel', 'zinc']), amps: Math.round(between(rnd, 0.9, 2, 3) * 20) / 20, start: between(rnd, 18, 34, 3) }),
      setup: h => bench({ kind: 'plate', metal: h.metal, amps: h.amps, start: h.start, mins: PLATE[4] }),
      point: (o, h) => ({ x: h.amps * o.m * 60, y: o.r[0] - h.start }), range: (rows, h) => ({ x0: 0, x: 4000, y0: 0, y: [1.5, 5].find(v => v >= Math.max(0, ...rows.map(o => o.r[0] - h.start))) || 5, xl: 'Q (C)', yl: 'm (g)' }),
      answers: h => [{ id: 'eq', value: K.eq(h.metal), unit: 'g', digits: 1, from: L => L.m * 96500 }], guess: () => 600, unit: 'C'
    },
    water: {
      kind: 'water', field: 'mins', list: GAS, inputs: ['h2', 'o2'], need: 5, right: 0, cfg: 'burette', tol: [4, 8], read: [0.7, 0.7], run: 'end', line: 'start',
      make: rnd => ({ amps: Math.round(between(rnd, 0.8, 1.25, 3) * 20) / 20, t: between(rnd, 16, 32, 0), show: between(rnd, 12, 44, 0) + pick(rnd, [0, 0.5]) }),
      setup: h => bench({ kind: 'water', amps: h.amps, t: h.t, mins: GAS[4] }),
      point: (o, h) => ({ x: h.amps * o.m * 60, y: o.r[0] }), range: () => ({ x0: 0, x: 400, y0: 0, y: 50, xl: 'Q (C)', yl: 'V(H₂) (mL)' }),
      answers: () => [{ id: 'f', value: K.F, unit: 'C', digits: 0, from: (L, h) => K.molar(h.t) / (2 * L.m) }], guess: () => 15, unit: 'mL'
    },
    distil: {
      kind: 'distil', inputs: ['vol', 'temp'], need: 8, right: 0, cfg: 'thermo', tol: [2, 4], read: [0.7, 0.8], run: 'read', line: 'step',
      make: rnd => ({ first: pick(rnd, Object.keys(K.BOIL)), part: between(rnd, 11, 31, 0), show: 60 + Math.floor(rnd() * 30) + pick(rnd, [0, 0.5]) }),
      setup: h => bench({ kind: 'distil', first: h.first, part: h.part }),
      point: o => ({ x: o.r[0], y: o.r[1] }), range: () => ({ x0: 0, x: 50, y0: 40, y: 110, xl: 'V (mL)', yl: 'T (°C)' }),
      answers: h => [{ id: 'boil', value: K.BOIL[h.first], unit: '°C', digits: 0, from: L => L.y }, { id: 'share', value: h.part / K.MIX * 100, unit: '%', digits: 0, tol: [8, 16], from: L => L.x / K.MIX * 100 }], guess: () => 20, unit: 'mL'
    },
    crystal: {
      kind: 'crystal', field: 'mass', list: MASSES, inputs: ['temp'], need: 6, right: 0, cfg: 'tenfold', tol: [6, 12], read: [0.8], run: 'stop', line: 'curve',
      make: rnd => ({ hot: pick(rnd, [50, 55, 60, 65]), cold: pick(rnd, [20, 25, 30]), ask: pick(rnd, [4, 6, 8, 12]) }),
      setup: () => bench({ kind: 'crystal', salt: 'nitrate', mass: MASSES[3] }),
      point: o => ({ x: o.r[0], y: o.m / K.WATER * 100 }), range: () => ({ x0: 0, x: 80, y0: 0, y: 140, xl: 'T (°C)', yl: 'S (g)' }),
      answers: h => [{ id: 'yield', value: K.solves('nitrate', h.hot) - K.solves('nitrate', h.cold), unit: 'g', digits: 0, from: L => Math.abs(L.y2 - L.y1) }], guess: () => 78, unit: 'g'
    }
  };
  // The best line through the points, of the kind that this practical draws
  function bestLine(id, pts, h) {
    if (id === 'crystal') { const f = K.smooth(pts); return { x1: h.cold, y1: f(h.cold), x2: h.hot, y2: f(h.hot) }; }
    return { start: K.fitZero, free: K.fit, step: K.fitStep }[PRACTICALS[id].line](pts);
  }

  // ---------- the student's own line ----------
  // What the student's rings say, in the form that from() takes
  function drawn(id, L) {
    if (L.length < 2) return { m: 0, c: L[0].y, x: L[0].x, y: L[0].y };
    if (PRACTICALS[id].line === 'curve') { const [p, q] = L[0].x <= L[1].x ? L : [L[1], L[0]]; return { m: 0, c: 0, x1: p.x, y1: p.y, x2: q.x, y2: q.y }; }
    const m = (L[1].y - L[0].y) / (L[1].x - L[0].x); return { m, c: L[0].y - m * L[0].x, x: L[0].x };
  }
  /* Where the rings start: so far from every possible answer that a line nobody has moved is never taken for one that was laid. */
  function start(id, rows, h) {
    const a = PRACTICALS[id].range(rows, h), at = (x, y) => ({ x: a.x0 + (a.x - a.x0) * x, y: a.y0 + (a.y - a.y0) * y }), w = PRACTICALS[id].line;
    if (w === 'curve') { const f = K.smooth(rows.map(o => PRACTICALS[id].point(o, h))); return [0.1, 0.5].map(q => ({ x: a.x * q, y: f(a.x * q) })); }
    return w === 'step' ? [at(0.8, 0.45)] : w === 'start' ? [{ x: 0, y: 0 }, at(0.75, 0.08)] : [at(0.2, 0.15), at(0.85, 0.85)];
  }
  /* Does the student's line lie away from the readings? A sloping line may be at most 8% of the height of the graph from the best one, at the first and
     the last point. The ring at the jump may be as far off as a fair answer, and so may the height of each ring on the curve.
     The answer that the line gives must also be at least "fair", beside the best line's answer or the true one.
     A line within 2% of that height is always close enough (FINE): a finger on a small phone hardly lays it better.
     One reading may be a slip that the student rightly passed by, so a line close to the best one through the others is close enough. Its answer still counts beside the true one
     or the one through all the readings: no point is left out to make a wrong line right. */
  const FINE = 0.02, CLOSE = 0.08;
  function away(id, rows, h, rings) {
    const p = PRACTICALS[id], L = drawn(id, rings), a = p.range(rows, h), whole = bestLine(id, rows.map(o => p.point(o, h)), h);
    const off = list => {
      const pts = list.map(o => p.point(o, h)), b = bestLine(id, pts, h), xs = pts.map(q => q.x);
      if (p.line === 'curve') return ['y1', 'y2'].some(k => !(Math.abs(L[k] / b[k] - 1) <= p.tol[1] / 100));
      const far = p.answers(h).some(q => [q.value, q.from(whole, h)].every(v => !(Math.abs(q.from(L, h) / v - 1) <= (q.tol || p.tol)[1] / 100)));
      if (p.line === 'step') return far;
      const gaps = [Math.min(...xs), Math.max(...xs)].map(x => Math.abs(L.c + L.m * x - b.c - b.m * x));
      return !(Math.max(...gaps) <= (far ? FINE : CLOSE) * (a.y - a.y0));
    };
    return off(rows) && !(rows.length > LEAST && rows.some(o => !off(rows.filter(q => q !== o))));
  }

  // Can the graph be drawn? Null when it can, otherwise the key of what is missing.
  const LEAST = 3;
  function missing(id, rows) {
    if (rows.length < LEAST) return 'toastMore';
    if (id === 'distil') { const T = rows.map(o => o.r[1]), low = Math.min(...T); return Math.max(...T) < 96 ? 'toastJump' : T.filter(v => v < low + 4).length < 3 ? 'toastFlat' : null; }
    return null;
  }
  // Is the set-up right? Null when it is, otherwise the key of what to fix. `read` is the value the student typed.
  const setupValue = (id, h) => ({ cell: () => h.ask / h.cr, plate: () => h.amps, water: () => h.show, distil: () => h.show, crystal: () => h.ask * 10 })[id]();
  const NEAR = { cell: h => 0.011 * h.ask / h.cr, plate: () => 0.03, water: () => 0.3, distil: () => 0.3, crystal: () => 0.01 }, WRONG = { cell: 'chkRatio', plate: 'chkAmmeter', water: 'chkBurette', distil: 'chkThermo', crystal: 'chkTenfold' };
  function check(id, h, read) { if (!(read > 0)) return 'chkEmpty'; return Math.abs(read - setupValue(id, h)) <= NEAR[id](h) + 1e-9 ? null : WRONG[id]; }

  // The number a student typed. signed: this value can also be written with a minus sign, so −29.6 and 29.6 are the same answer.
  const number = (a, text) => (a.signed ? Math.abs(parseFloat(text)) : parseFloat(text));

  const api = { PRACTICALS, STRENGTHS, PLATE, GAS, MASSES, AMPS, BENCH, LEAST, bench, bestLine, drawn, start, away, missing, setupValue, check, number };
  root.ElectroPracticals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
