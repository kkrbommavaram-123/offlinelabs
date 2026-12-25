/* The ten practicals: hidden values, set-ups, checks and answers. No page code and no text: messages are returned as keys of strings.json. */
(function (root) {
  const K = root.MotionKernel || require('./kernel.js'), FOUR = 4 * Math.PI ** 2;
  const between = (rnd, a, b, d) => Number((a + rnd() * (b - a)).toFixed(d));
  const KINDS = ['ramp', 'ticker', 'trolley', 'coin', 'shot', 'double', 'drop', 'spring', 'tube', 'whirl', 'rule'];

  /* What is on the bench. The names are explained in kernel.js.
     phase: rest, go or done;  t: time since letting go;  clock: time that has passed for the watch;  speed: how fast the film runs
     cut: the angle where the string of the bung was let go, null while it holds
     watch: on; from: the clock when it was started; sum: what it shows after it was stopped */
  const START = {
    ramp: { body: 'ball', slope: 2, z: 10, mark: 200 }, ticker: { a: 0.8, u: 0.4, hz: 50, gaps: 5, piece: 1 }, trolley: { M: 0.8, m: 60, f: 0.05, D: 80 }, coin: { A: 12, mu: 0.25 },
    shot: { v: 4, ang: 30, zero: 0 }, double: { h: 8, right: 10, c: 0.01 }, drop: { L: 80, h: 6, d: 2.4 }, spring: { k: 20, load: 150, hang: 50, own: 0 }, tube: { shot: 15, rho: 1, d: 2.4 }, whirl: { bung: 20, r: 50, load: 100 }, rule: { r: 2.5, w: 0.6 }
  };
  const still = () => ({ phase: 'rest', t: 0, cut: null, watch: { on: false, from: 0, sum: 0 } });
  const bench = over => { const kind = over && over.kind || 'ramp'; return Object.assign({ kind, clock: 0, speed: 1 }, still(), START[kind], over); };
  const reset = s => Object.assign(s, still());                             // back to the start, with the watch at zero
  const watchOf = s => (s.watch.on ? s.clock - s.watch.from : s.watch.sum);

  // The values that can be chosen in free work, besides the list of each practical. The values of START must be among them.
  const CHOICES = {
    ramp: { slope: [1, 2, 3, 4, 5] }, ticker: { a: [-0.4, 0, 0.4, 0.8, 1.2], u: [0.4, 0.6] }, trolley: { M: [0.5, 0.8, 1.2], f: [0, 0.05, 0.1, 0.3] }, coin: { mu: [0.1, 0.25, 0.5] }, shot: { v: [3, 3.5, 4, 4.5] },
    double: { right: [5, 10, 15, 20], c: [0, 0.01, 0.03] }, drop: { L: [40, 60, 80] }, spring: { k: [10, 20, 40] }, tube: { rho: Object.values(K.LIQUIDS), d: [2.2, 2.4, 2.8] }, whirl: { bung: [10, 20, 40], r: [30, 40, 50] }, rule: {}
  };

  // How many swings or turns are timed. ramp: the ball is timed up to its mark
  const TURNS = { spring: 20, tube: 10, whirl: 20, rule: 5 }, timed = kind => kind === 'ramp' || kind in TURNS;
  const due = s => (s.kind === 'ramp' ? K.arrive(s) : TURNS[s.kind] * K.period(s));   // what the watch shows when it is stopped at the right moment
  // What the student reads when the run is over
  const reads = s => ({ ticker: () => K.strip(s, s.piece), trolley: () => K.blocks(s), shot: () => s.zero + K.range(s), double: () => K.climbs(s), drop: () => K.gate(s) }[s.kind] || (() => watchOf(s)))();

  /* field: what the student changes from row to row, and list: the values. need: readings asked for. tol: percent errors for "good" and "fair".
     cfg: the scale that is read in the set-up. graph: zero (a line through zero) or free (any straight line).
     point(o, h): the place of a row on the graph. first(rows, h): the points of the distance-time graph, which is shown while readings are taken.
     from(L, h): the answer that the line y = m x + c gives. read: how far a reading may be from the truth before the lab speaks up. digits: of a reading. */
  const way = (o, h) => (o.x - h.z) / 100;
  const PRACTICALS = {
    ramp: {
      field: 'mark', list: [50, 80, 110, 140, 170, 200], need: 5, right: 2, cfg: 'rule', graph: 'zero', tol: [8, 16], read: 0.06, digits: 2,
      make: rnd => ({ slope: between(rnd, 1.4, 2.6, 2), z: between(rnd, 5, 15, 1) }), setup: h => bench({ kind: 'ramp', slope: h.slope, z: h.z, mark: 50 }),
      point: (o, h) => ({ x: o.r[0], y: 2 * way(o, h) / o.r[0] }), range: rows => ({ x0: 0, x: tall(rows.map(o => o.r[0] * 1.05), [5, 6, 8]), y0: 0, y: 1.4, xl: 't (s)', yl: 'v (m/s)' }),
      first: (rows, h) => rows.map(o => ({ x: o.r[0], y: way(o, h) })), firstRange: () => ({ y: 2, yl: 's (m)' }),
      answers: h => [{ id: 'a', value: K.accel({ kind: 'ramp', body: 'ball', slope: h.slope }) / 100, unit: 'm/s²', digits: 2, from: L => L.m }], guess: () => 4, unit: 'm'
    },
    ticker: {
      field: 'piece', list: [1, 2, 3, 4, 5, 6, 7, 8], need: 6, right: 0, cfg: 'dots', graph: 'free', tol: [6, 12], read: 0.11, digits: 1,
      make: rnd => ({ a: between(rnd, 0.6, 0.9, 2), u: between(rnd, 0.35, 0.5, 2), gaps: 5 + Math.floor(rnd() * 2), hz: rnd() < 0.5 ? 50 : 100 }), setup: h => bench({ kind: 'ticker', a: h.a, u: h.u, ...tape(h) }),
      point: (o, h) => ({ x: (o.x - 0.5) * time(h), y: o.r[0] / 100 / time(h) }), range: (rows, h) => ({ x0: 0, x: 1, y0: 0, y: tall(rows.map(o => 1.05 * o.r[0] / 100 / time(h)), [1, 1.5, 2]), xl: 't (s)', yl: 'v (m/s)' }),
      first: (rows, h) => { const by = rows.slice().sort((a, b) => a.x - b.x), out = [{ x: 0, y: 0 }]; by.every((o, i) => o.x === i + 1 && out.push({ x: o.x * time(h), y: out[i].y + o.r[0] / 100 })); return out; }, firstRange: () => ({ y: 1, yl: 's (m)' }),
      answers: h => [{ id: 'a', value: h.a, unit: 'm/s²', digits: 2, from: L => L.m }], guess: () => 0.5, unit: 'm/s'
    },
    trolley: {
      field: 'm', list: [20, 40, 60, 80, 100], need: 5, right: 0, cfg: 'rule', graph: 'free', tol: [4, 8], read: 0.11, digits: 1,
      make: rnd => ({ M: between(rnd, 1.1, 1.5, 2), f: between(rnd, 0.04, 0.1, 2), D: between(rnd, 70, 95, 1) }), setup: h => bench({ kind: 'trolley', M: h.M, f: h.f, D: h.D, m: 20 }),
      point: (o, h) => ({ x: (K.CARD * 10 / o.r[0]) ** 2 / (h.D / 50), y: o.x * 0.0098 }), range: (rows, h) => ({ x0: 0, x: tall(rows.map(o => 1.05 * (K.CARD * 10 / o.r[0]) ** 2 / (h.D / 50)), [1, 1.2, 1.6, 1.8]), y0: 0, y: 1.2, xl: 'a (m/s²)', yl: 'F (N)' }),
      answers: h => [{ id: 'M', value: h.M, unit: 'kg', digits: 2, from: L => L.m }], guess: () => 1, unit: 'm/s²'
    },
    shot: {
      field: 'ang', list: [15, 25, 35, 45, 55, 65, 75], need: 5, right: 1, cfg: 'tape', graph: 'zero', tol: [3, 6], read: 1.05, digits: 0,
      make: rnd => ({ v: between(rnd, 3.2, 4.6, 2), zero: between(rnd, 5, 20, 0) }), setup: h => bench({ kind: 'shot', v: h.v, zero: h.zero, ang: 15 }),
      point: (o, h) => ({ x: Math.sin(2 * o.x * K.RAD), y: (o.r[0] - h.zero) / 100 }), range: () => ({ x0: 0, x: 1.1, y0: 0, y: 2.4, xl: 'sin 2θ', yl: 'R (m)' }),
      answers: h => [{ id: 'v', value: h.v, unit: 'm/s', digits: 2, from: L => Math.sqrt(L.m * 9.8) }], guess: () => 60, unit: '°'
    },
    double: {
      field: 'h', list: [4, 6, 8, 10, 12], need: 5, right: 1, cfg: 'rule', graph: 'zero', tol: [3, 6], read: 0.11, digits: 1,
      make: rnd => ({ keep: between(rnd, 78, 92, 0), right: between(rnd, 8, 12, 1) }), setup: h => bench({ kind: 'double', right: h.right, c: K.frictionFor(h.keep / 100, h.right), h: 4 }),
      point: (o, h) => ({ x: o.x, y: o.r[0] * setupValue('double', h) / 100 }), range: () => ({ x0: 0, x: 14, y0: 0, y: 14, xl: 'h₁ (cm)', yl: 'h₂ (cm)' }),
      answers: h => [{ id: 'keep', value: h.keep, unit: '%', digits: 0, from: L => L.m * 100 }], guess: () => 10, unit: 'cm'
    },
    drop: {
      field: 'h', list: [2, 4, 6, 8, 10, 12], need: 5, right: 0, cfg: 'fine', graph: 'zero', tol: [3, 6], read: 0.11, digits: 1,
      make: rnd => ({ d: between(rnd, 1.8, 3, 2) }), setup: h => bench({ kind: 'drop', d: h.d, h: 2 }),
      point: (o, h) => ({ x: o.x / 100, y: (10 * h.d / o.r[0]) ** 2 }), range: () => ({ x0: 0, x: 0.14, y0: 0, y: 3, xl: 'h (m)', yl: 'v² (m²/s²)' }),
      answers: () => [{ id: 'g', value: 9.8, unit: 'm/s²', digits: 1, from: L => L.m / 2 }], guess: () => 1.4, unit: 'm/s'
    },
    spring: {
      field: 'load', list: [50, 100, 150, 200, 250], need: 5, right: 2, cfg: 'gram', graph: 'free', tol: [7, 14], read: 0.06, digits: 2,
      make: rnd => ({ k: between(rnd, 14, 28, 1), hang: between(rnd, 40, 55, 0), own: between(rnd, 75, 95, 0) }), setup: h => bench({ kind: 'spring', k: h.k, hang: h.hang, own: h.own, load: 50 }),
      point: (o, h) => ({ x: (o.x + h.hang) / 1000, y: (o.r[0] / TURNS.spring) ** 2 }), range: () => ({ x0: 0, x: 0.35, y0: 0, y: 1, xl: 'm (kg)', yl: 'T² (s²)' }),
      answers: h => [{ id: 'k', value: h.k, unit: 'N/m', digits: 1, from: L => FOUR / L.m }], guess: () => 2, unit: 's'
    },
    tube: {
      field: 'shot', list: [5, 10, 15, 20, 25], need: 5, right: 0, cfg: 'fine', graph: 'zero', tol: [7, 14], read: 0.06, digits: 2,
      make: rnd => ({ rho: between(rnd, 0.8, 1.25, 2), d: between(rnd, 2.2, 2.6, 2) }), setup: h => bench({ kind: 'tube', rho: h.rho, d: h.d, shot: 5 }),
      point: o => ({ x: (o.r[0] / TURNS.tube) ** 2, y: K.TUBE + o.x }), range: () => ({ x0: 0, x: 0.7, y0: 0, y: 50, xl: 'T² (s²)', yl: 'm (g)' }),
      answers: h => [{ id: 'rho', value: h.rho, unit: 'g/cm³', digits: 2, from: (L, g) => FOUR * L.m / (Number(K.area(g.d).toFixed(2)) * K.G) }], guess: () => 10, unit: 'cm'
    },
    whirl: {
      field: 'load', list: [50, 75, 100, 150, 200], need: 5, right: 1, cfg: 'rule', graph: 'zero', tol: [6, 12], read: 0.06, digits: 2,
      make: rnd => ({ bung: between(rnd, 16, 28, 1), r: between(rnd, 45, 60, 1) }), setup: h => bench({ kind: 'whirl', bung: h.bung, r: h.r, load: 50 }),
      point: o => ({ x: (2 * Math.PI * TURNS.whirl / o.r[0]) ** 2, y: o.x * 0.0098 }), range: rows => ({ x0: 0, x: tall(rows.map(o => 1.05 * (2 * Math.PI * TURNS.whirl / o.r[0]) ** 2), [150, 200, 250, 300, 350]), y0: 0, y: 2.4, xl: 'ω² (1/s²)', yl: 'F (N)' }),
      answers: h => [{ id: 'bung', value: h.bung, unit: 'g', digits: 1, from: (L, g) => L.m / g.r * 1e5 }], guess: () => 4, unit: 'N'
    },
    rule: {
      field: 'r', list: [1.5, 2, 2.5, 3.5, 5], need: 5, right: 1, cfg: 'fine', graph: 'zero', tol: [6, 12], read: 0.06, digits: 2,
      make: rnd => ({ w: between(rnd, 0.5, 0.8, 2) }), setup: h => bench({ kind: 'rule', w: h.w, r: 1.5 }),
      point: (o, h) => ({ x: 1 / (o.x - h.w / 2), y: (o.r[0] / TURNS.rule) ** 2 }), range: () => ({ x0: 0, x: 1, y0: 0, y: 9, xl: '1/(r − w/2) (1/cm)', yl: 'T² (s²)' }),
      answers: () => [{ id: 'g', value: 9.8, unit: 'm/s²', digits: 1, from: L => FOUR * K.STICK ** 2 / 12 / L.m / 100 }], guess: () => 1.6, unit: 's'
    }
  };
  function tall(list, sizes) { const top = Math.max(0, ...list); return sizes.find(v => v >= top) || Number((top * 1.1).toPrecision(2)); }
  // ticker: dots per second, and spaces in one piece of tape. A timer with 100 dots a second gets twice as many
  const tape = h => ({ hz: h.hz, gaps: h.gaps * h.hz / 50 }), time = h => h.gaps / 50;

  // A row of the table: r, the reading that was typed; truth, what the lab showed; due: for a watch, what it shows when it is stopped at the right moment
  const row = (id, s, r) => ({ x: s[PRACTICALS[id].field], r: r || [reads(s)], truth: [reads(s)], due: timed(id) ? due(s) : null });
  const points = (id, rows, h) => rows.map(o => PRACTICALS[id].point(o, h)), axes = (id, rows, h) => PRACTICALS[id].range(rows, h);
  const best = (id, rows, h) => K[PRACTICALS[id].graph === 'zero' ? 'fitZero' : 'fit'](points(id, rows, h));
  // The line through the student's rings: one ring and zero, or two rings
  const drawn = (id, L) => (PRACTICALS[id].graph === 'zero' ? { m: L[0].y / L[0].x, c: 0 } : { m: (L[1].y - L[0].y) / (L[1].x - L[0].x), c: L[0].y - L[0].x * (L[1].y - L[0].y) / (L[1].x - L[0].x) });
  // The places of the rings as the page prints them, with these decimals for x and y. A student may work with these numbers
  const SHOWN = { ramp: [2, 2], ticker: [2, 2], trolley: [2, 2], shot: [2, 2], double: [1, 1], drop: [3, 2], spring: [3, 3], tube: [3, 1], whirl: [0, 2], rule: [3, 2] };
  const printed = (id, L) => L.map(q => ({ x: Number(q.x.toFixed(SHOWN[id][0])), y: Number(q.y.toFixed(SHOWN[id][1])) }));
  // Where the rings start: so far from every possible answer that a line nobody has moved is never marked as good. Two rings start as a line that falls, and no graph of this lab falls. a: the axes
  const start = (id, a) => (PRACTICALS[id].graph === 'zero' ? [{ x: a.x * 0.75, y: a.y * 0.1 }] : [{ x: a.x * 0.12, y: a.y * 0.9 }, { x: a.x * 0.85, y: a.y * 0.15 }]);

  /* Does the student's line lie away from the readings? It may be at most 8% of the height of the graph from the best one, at the first and the last point, and the answer from it must be at
     least fair, beside the true one or the one from the best line. A line within 2% of the height is always close enough: a finger hardly lays it better.
     One reading may be a slip that the student rightly passed by, so a line close to the best one through the others is close enough. Its answer still counts beside the true one
     or the one through all the readings: no point is left out to make a wrong line right. */
  const CLOSE = 0.08, FINE = 0.02;
  function away(id, rows, h, rings) {
    const a = axes(id, rows, h), L = drawn(id, rings), whole = best(id, rows, h), off = list => {
      const b = best(id, list, h), xs = points(id, list, h).map(q => q.x), gaps = [Math.min(...xs), Math.max(...xs)].map(x => Math.abs(L.c + L.m * x - b.c - b.m * x));
      const far = PRACTICALS[id].answers(h).some(q => [q.value, q.from(whole, h)].every(v => !(Math.abs(q.from(L, h) / v - 1) <= PRACTICALS[id].tol[1] / 100)));
      return !(Math.max(...gaps) <= (far ? FINE : CLOSE) * (a.y - a.y0));
    };
    return off(rows) && !(rows.length > LEAST && rows.some(o => !off(rows.filter(q => q !== o))));
  }

  // Is x the value v, rounded to two figures?
  const short = (x, v) => { const u = 10 ** (Math.floor(Math.log10(v)) - 1); return Math.abs(x / u - Math.round(x / u)) < 1e-6 && Math.abs(x - v) <= 0.55 * u; };
  // How many figures were typed? 1.30 has three. The zeros at the end of 1100 do not count: it may be a rounded 1127
  const figures = text => { const s = String(text).split(/e/i)[0], d = s.replace(/\D/g, '').replace(/^0+/, ''); return (/[.,]/.test(s) ? d : d.replace(/0+$/, '')).length; };
  /* The mark. result: the answers by id. wrote: the rows with a reading that is not what the lab showed. count: rows with a wrong number of swings, with that number.
     late: rows where the watch was started or stopped at the wrong moment. math: the answers that follow neither from the student's line, exact or as printed, nor from the best one.
     by: how many seconds the watch was stopped too late on average, or null. Only for the ramp, where the watch starts by itself, so that a slow hand is not balanced.
     Half as much is named when the answer is not good.
     off: the student's line does not lie close to the points. A right answer is "good" only when the first four lists are empty and the line was laid.
     coarse: the answers that only the rounding to two figures took out of "good". */
  const LATE = 0.35, SLOW = 0.1;
  function mark(id, h, rows, rings, result, typed = {}) {
    const brief = (a, v) => short(result[a.id], v) && !(parseFloat(typed[a.id]) === result[a.id] && figures(typed[a.id]) > 2);   // 1.30 is not rounded to two figures, 1.3 is
    const exact = (a, v) => Number(Number(v).toPrecision(3)) === result[a.id];   // 330 for 330.3 is right to three figures
    const p = PRACTICALS[id], list = p.answers(h), errors = list.map(a => (result[a.id] / a.value - 1) * 100), worst = Math.max(...errors.map(e => (Number.isFinite(e) ? Math.abs(e) : Infinity)));
    const pick = f => rows.map((o, i) => (f(o) ? i : -1)).filter(i => i >= 0), wrote = pick(o => Math.abs(o.r[0] - o.truth[0]) > p.read), n = TURNS[id];
    const swings = o => o.truth[0] / o.due * n, miss = o => n && Math.abs(swings(o) - n) >= 0.6 && Math.abs(o.truth[0] - o.due) > 0.3, count = pick(miss).map(i => [i, Math.round(swings(rows[i]))]), late = pick(o => o.due && !miss(o) && Math.abs(o.truth[0] - o.due) > LATE);
    const steady = id !== 'ramp' ? [] : late.length * 2 < rows.length ? rows.filter((o, i) => !late.includes(i)) : rows, mean = steady.length < LEAST ? 0 : steady.reduce((a, o) => a + o.truth[0] - o.due, 0) / steady.length;
    const from = [drawn(id, rings), drawn(id, printed(id, rings)), best(id, rows, h)], math = list.filter(a => !from.some(L => { const v = a.from(L, h); return v > 0 && (Math.abs(result[a.id] - v) <= 0.02 * v + 0.5 * 10 ** -a.digits || brief(a, v)); })).map(a => a.id);
    const off = away(id, rows, h, rings), coarse = list.filter(a => Math.abs(result[a.id] / a.value - 1) * 100 > p.tol[0] && !from.some(L => exact(a, a.from(L, h))) && from.some(L => { const v = a.from(L, h); return v > 0 && brief(a, v) && Math.abs(v / a.value - 1) * 100 <= p.tol[0]; })).map(a => a.id);
    return { errors, wrote, count, late, math, coarse, off, by: Math.abs(mean) > (worst > p.tol[0] ? SLOW / 2 : SLOW) ? mean : null, level: worst > p.tol[1] ? 'poor' : worst > p.tol[0] || wrote.length || count.length || late.length || math.length || off ? 'fair' : 'good' };
  }

  // Can the graph be opened? Null when it can, otherwise the key of what is missing
  const LEAST = 3, missing = rows => (rows.length < LEAST ? 'toastMore' : null);
  // Can a reading be taken? Null when it can, otherwise the key of what is in the way
  function unready(s) {
    if (timed(s.kind)) return s.watch.on || !s.watch.sum ? 'toastWatch' : null;
    return s.phase !== 'done' ? 'toastRun' : s.kind === 'trolley' && !K.accel(s) ? 'toastStill' : s.kind === 'double' && K.climbs(s) > 100 ? 'toastOver' : null;
  }

  // Is the set-up right? setupValue: what the student has to type; check: null when it is right, otherwise the key of what to fix
  const setupValue = (id, h) => ({ ramp: () => h.z, ticker: () => Number(time(h).toFixed(2)), trolley: () => h.D, shot: () => h.zero, double: () => Number((100 * Math.sin(h.right * K.RAD)).toFixed(1)), drop: () => h.d, spring: () => h.hang, tube: () => h.d, whirl: () => h.r, rule: () => h.w })[id]();
  const NEAR = { rule: 0.11, fine: 0.011, tape: 1.1, gram: 1.1, dots: 0.0005 };
  function check(id, h, read) {
    const v = setupValue(id, h); if (!(read >= 0)) return 'chkEmpty'; if (Math.abs(read - v) <= NEAR[PRACTICALS[id].cfg] + 1e-9) return null;
    return id !== 'ticker' ? 'chkScale' : Math.abs(read - (tape(h).gaps + 1) / h.hz) < 6e-4 ? 'chkDots' : 'chkTime';
  }

  const api = { PRACTICALS, KINDS, CHOICES, SHOWN, LEAST, TURNS, bench, reset, watchOf, timed, due, reads, tape, row, points, axes, best, drawn, printed, start, away, mark, missing, unready, setupValue, check };
  root.MotionPracticals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
