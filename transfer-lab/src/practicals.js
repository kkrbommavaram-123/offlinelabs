/* The seven practicals: hidden values, set-ups, checks and answers. No page code and no text: messages are returned as keys of strings.json. */
(function (root) {
  const K = root.TransferKernel || require('./kernel.js');
  const between = (rnd, a, b, d) => Number((a + rnd() * (b - a)).toFixed(d)), half = x => Math.round(x * 2) / 2, pick = (make, ok) => { for (;;) { const v = make(); if (ok(v)) return v; } }, twenty = x => Math.round(x * 20) / 20;
  const MINUTES = [2, 4, 6, 8, 10], AMPS = [1, 1.5, 2, 2.5, 3], ICES = [10, 20, 30, 40, 50], STEAMS = [2, 4, 6, 8, 10], RODS = ['copper', 'aluminium', 'brass', 'iron', 'X'], HOTS = [50, 60, 70, 80, 90], VOLTS = 12;

  /* What is on the bench. kind: heater, ice, steam, dew, rods, face, cans, loop, strip or level; the other names are explained in kernel.js.
     hidden: the sample must not be named. T, way, mist, turn, seen: the can that mists over. bell: a contact below the strip. only: one rod alone.
     time: seconds since the start. phase: ready, running, paused, stopped */
  const bench = over => { const s = Object.assign({ kind: 'heater', sample: 'water', mass: 200, I: 2, R: 5, min: 4, room: 20, water: 200, warm: 40, add: 20, rh: 60, dew: null, T: 20, way: null, mist: false, turn: null, seen: false, rod: 'copper', far: 1, kX: null, start: 0, hot: 80, face: 'black', part: null, zero: 0, can: 'white', at: 'left', watts: 20, pair: 'brassIron', temp: 80, bell: false, only: false, liquid: 'water', time: 0, phase: 'ready' }, over && over.kind === 'steam' ? { warm: 20, add: 4 } : null, over); if (!over || over.T == null) s.T = s.room; return s; };
  // Grams to choose from in free work. A block weighs 1 kg or more, as in a real lab: a lighter one would leave the thermometer's scale, which ends at 110 °C
  const masses = sample => (K.SOLID.includes(sample) ? [1000, 2000] : [200, 1000]);
  // What the scale of the bench shows now. The first value is the one that the round view shows.
  const shown = s => ({ heater: () => K.heated(s), ice: () => K.iced(s), steam: () => K.steamed(s), dew: () => s.T, rods: () => s.start + K.wax(s), face: () => K.signal(s), cans: () => K.sunned(s), strip: () => K.bend(s), level: () => K.level(s), loop: () => K.once(s) })[s.kind]();

  /* field: what the student changes from row to row, and list: the values. need: readings asked for. tol: percent errors for "good" and "fair".
     graph: zero (a line through zero) or curve (one ring on the printed curve of full air).
     point(row, h): its place on a line graph. from(drawing, h, rows): the answer that the drawing gives.
     read: how far a reading may be from the scale before the lab speaks up. truth(s): what a row should say
     ways(rows, h, at): the answers that a student gets who works from the rows and takes away `at`: from the best line, from the mean, or from one row */
  const PRACTICALS = {
    elec: {
      kind: 'heater', field: 'min', list: MINUTES, need: 5, right: 1, cfg: 'amps', graph: 'zero', tol: [6, 12], read: 0.25,
      make: rnd => ({ room: half(between(rnd, 18, 27, 1)), I: twenty(between(rnd, 2, 3, 2)), c: between(rnd, 1.9, 3.9, 2) }),
      setup: h => bench({ c: h.c, I: h.I, R: VOLTS / h.I, room: h.room, min: MINUTES[0] }),
      point: (o, h) => ({ x: 0.2 * (o.r[0] - h.room), y: VOLTS * h.I * o.x * 60 / 1000 }), range: (rows, h) => ({ x0: 0, x: tall(rows.map(o => 0.216 * (o.r[0] - h.room))), y0: 0, y: 25, xl: 'm × (T − T₀) (kg °C)', yl: 'Q (kJ)' }),
      answers: h => [{ id: 'c', value: h.c, unit: 'kJ/(kg °C)', digits: 2, from: L => L.m }], guess: () => 4800, unit: 'J'
    },
    joule: {
      kind: 'heater', field: 'I', list: AMPS, need: 5, right: 2, cfg: 'thermo', graph: 'zero', tol: [6, 12], read: 0.25,
      make: rnd => ({ room: between(rnd, 17, 27, 1), R: between(rnd, 2, 5.5, 1) }),
      setup: h => bench({ mass: 100, R: h.R, room: h.room, I: AMPS[0], min: 5 }),
      point: (o, h) => ({ x: o.x * o.x, y: 100 * K.WATER * (o.r[0] - h.room) / 300 }), range: () => ({ x0: 0, x: 10, y0: 0, y: 60, xl: 'I² (A²)', yl: 'P (W)' }),
      answers: h => [{ id: 'R', value: h.R, unit: 'Ω', digits: 1, from: L => L.m }], guess: () => 16, unit: 'W'
    },
    ice: {
      kind: 'ice', field: 'add', list: ICES, need: 5, right: 1, cfg: 'thermo', graph: 'zero', tol: [5, 10], read: 0.25,
      make: rnd => ({ warm: between(rnd, 36, 46, 1) }), setup: h => bench({ kind: 'ice', warm: h.warm, add: ICES[0] }),
      point: (o, h) => ({ x: o.x / 1000, y: K.forIce({ water: 200, warm: h.warm, add: o.x }, o.r[0]) / 1000 }), range: () => ({ x0: 0, x: 0.06, y0: 0, y: 20, xl: 'm (kg)', yl: 'Q (kJ)' }),
      answers: () => [{ id: 'fus', value: K.ICE, unit: 'kJ/kg', digits: 0, from: L => L.m }], guess: () => 10, unit: 'kJ'
    },
    steam: {
      kind: 'steam', field: 'add', list: STEAMS, need: 5, right: 0, cfg: 'thermo', graph: 'zero', tol: [5, 10], read: 0.25,
      make: rnd => ({ warm: between(rnd, 12, 22, 1) }), setup: h => bench({ kind: 'steam', warm: h.warm, add: STEAMS[0] }),
      point: (o, h) => ({ x: o.x / 1000, y: K.fromSteam({ water: 200, warm: h.warm, add: o.x }, o.r[0]) / 1000 }), range: () => ({ x0: 0, x: 0.012, y0: 0, y: 30, xl: 'm (kg)', yl: 'Q (kJ)' }),
      answers: () => [{ id: 'vap', value: K.STEAM, unit: 'kJ/kg', digits: 0, from: L => L.m }], guess: () => 17, unit: 'kJ'
    },
    dew: {
      kind: 'dew', list: ['came', 'went', 'came', 'went'], need: 4, right: 2, cfg: 'thermo', graph: 'curve', tol: [8, 16], read: 0.25,
      make: rnd => ({ room: between(rnd, 26, 31, 1), dew: between(rnd, 10, 20, 1) }), setup: h => bench({ kind: 'dew', room: h.room, dew: h.dew }),
      range: () => ({ x0: 0, x: 35, y0: 0, y: 6, xl: 'T (°C)', yl: 'p (kPa)' }),
      answers: h => [{ id: 'dew', value: h.dew, unit: '°C', digits: 1, from: q => q.x }, { id: 'rh', value: K.humidity(h.dew, h.room), unit: '%', digits: 0, from: (q, g) => 100 * q.y / K.svp(g.room) }], guess: () => 50, unit: '%'
    },
    rods: {
      kind: 'rods', field: 'rod', list: RODS, need: 5, right: 1, cfg: 'rule', graph: 'zero', tol: [6, 12], read: 0.11,
      make: rnd => ({ kX: pick(() => between(rnd, 130, 330, 0), k => k <= 200 || k >= 260), far: between(rnd, 0.9, 1.1, 2), start: between(rnd, 4, 6, 1) }),   // not near aluminium, 230: its k alone must not be right
      setup: h => bench({ kind: 'rods', kX: h.kX, far: h.far, start: h.start }),
      point: (o, h) => ({ x: (o.r[0] - h.start) ** 2, y: o.x === 'X' ? null : K.RODS[o.x] }), range: () => ({ x0: 0, x: 500, y0: 0, y: 450, xl: 'l² (cm²)', yl: 'k (W/(m °C))' }),
      answers: h => [{ id: 'k', value: h.kX, unit: 'W/(m °C)', digits: 0, from: (L, g, rows) => { const o = rows.find(q => q.x === 'X'); return o ? L.m * (o.r[0] - g.start) ** 2 : NaN; } }], guess: () => 20, unit: 'cm',
      ways: (rows, h, at) => { const X = rows.find(o => o.x === 'X'), p = rows.filter(o => o.x !== 'X').map(o => ({ x: (o.r[0] - at) ** 2, y: K.RODS[o.x] })); return X ? every(p).map(m => m * (X.r[0] - at) ** 2) : []; }
    },
    face: {
      kind: 'face', field: 'hot', list: HOTS, need: 5, right: 0, cfg: 'volt', graph: 'zero', tol: [6, 12], read: 0.09,
      make: rnd => ({ room: between(rnd, 20, 26, 0), part: between(rnd, 25, 60, 0), zero: between(rnd, 0.7, 1.2, 1) }),
      setup: h => bench({ kind: 'face', room: h.room, part: h.part / 100, zero: h.zero, hot: HOTS[0], face: 'black' }),
      truth: s => [K.signal(s, 'black'), K.signal(s, 'X')],
      point: (o, h) => ({ x: o.r[0] - h.zero, y: o.r[1] - h.zero }), range: () => ({ x0: 0, x: 10, y0: 0, y: 10, xl: 'E₁ (mV)', yl: 'E₂ (mV)' }),
      answers: h => [{ id: 'part', value: h.part, unit: '%', digits: 0, from: L => 100 * L.m }], guess: () => 2, unit: 'mV',
      ways: (rows, h, at) => every(rows.map(o => ({ x: o.r[0] - at, y: o.r[1] - at }))).map(m => 100 * m)
    }
  };
  // The slopes that points can give: of the best line through zero, of the mean of all points, and of each point alone
  function every(p) { const one = p.map(q => q.y / q.x); return [K.fitZero(p).m, one.reduce((a, v) => a + v, 0) / one.length, ...one]; }
  function tall(list) { const top = Math.max(0, ...list); return [6, 8, 10, 12].find(v => v >= top) || 14; }
  const truth = (id, s) => (PRACTICALS[id].truth || (q => [shown(q)]))(s);

  // The points that a line can go through: the unknown rod has none, because its k is what is asked
  const points = (id, rows, h) => rows.map(o => PRACTICALS[id].point(o, h)).filter(q => q.y != null);
  const mean = list => list.reduce((a, v) => a + v, 0) / list.length, meanOf = (rows, x) => mean(rows.filter(o => o.x === x).map(o => o.r[0]));
  // The best that can be drawn from the readings, and what the student's ring says, both in the form that from() takes
  function best(id, rows, h) {
    if (PRACTICALS[id].graph === 'curve') { const x = (meanOf(rows, 'came') + meanOf(rows, 'went')) / 2; return { x, y: K.svp(x) }; }
    return K.fitZero(points(id, rows, h));
  }
  const drawn = (id, rings) => (PRACTICALS[id].graph === 'curve' ? { x: rings[0].x, y: rings[0].y } : { m: rings[1].y / rings[1].x, c: 0 });
  /* Where the student's rings start: so far from every possible answer that a ring nobody has moved is never marked as good.
     a: the axes of the graph */
  const start = (id, a) => (PRACTICALS[id].graph === 'curve' ? [{ x: 3, y: a.y * 0.9 }] : [{ x: 0, y: 0 }, { x: a.x * 0.75, y: a.y * 0.12 }]);

  /* Does the student's drawing lie away from the readings? A line may be at most 8% of the height of the graph from the best one, at the first and the last point.
     The answer that the drawing gives must also be at least "fair", beside the best drawing's answer or the true one. For the ring on the curve that is all.
     A line within 2% of that height is always close enough (FINE): a finger on a small phone hardly lays it better.
     One reading may be a slip that the student rightly passed by, so a line close to the best one through the others is close enough. Its answer still counts beside the true one
     or the one through all the readings: no point is left out to make a wrong line right. */
  const FINE = 0.02, CLOSE = 0.08;
  function away(id, h, rows, rings) {
    const p = PRACTICALS[id], a = p.range(rows, h), L = drawn(id, rings), whole = best(id, rows, h);
    const off = list => {
      const b = best(id, list, h), far = p.answers(h).some(q => [q.value, q.from(whole, h, rows)].every(v => !(Math.abs(q.from(L, h, rows) / v - 1) <= p.tol[1] / 100)));
      if (p.graph === 'curve') return far;
      const xs = points(id, list, h).map(q => q.x), gaps = [Math.min(...xs), Math.max(...xs)].map(x => Math.abs((L.m - b.m) * x));
      return !(Math.max(...gaps) <= (far ? FINE : CLOSE) * (a.y - a.y0));
    };
    return off(rows) && !(p.graph !== 'curve' && rows.length > LEAST && rows.some(o => !off(rows.filter(q => q !== o))));
  }
  // Is x the value v, rounded to two figures?
  const short = (x, v) => { const u = 10 ** (Math.floor(Math.log10(v)) - 1); return Math.abs(x / u - Math.round(x / u)) < 1e-6 && Math.abs(x - v) <= 0.55 * u; };
  // How many figures were typed? 1.30 has three. The zeros at the end of 1100 do not count: it may be a rounded 1127
  const figures = text => { const s = String(text).split(/e/i)[0], d = s.replace(/\D/g, '').replace(/^0+/, ''); return (/[.,]/.test(s) ? d : d.replace(/0+$/, '')).length; };
  /* The mark. result: the answers by id. wrote: the readings that are not what the scale showed, as [row, column]. late: the rows of the can
     that was stopped too long after the mist changed. math: the answers that follow neither from the student's drawing nor from the best one.
     raw: the answer fits the readings as they stand, from which the start of the scale was not taken away. It then counts as wrong arithmetic too.
     coarse: the answers that only the rounding to two figures took out of "good". off: the student's drawing does not lie close to the readings.
     A right answer is "good" only when the first three lists are empty and the drawing lies close. */
  const LATE = 0.9, edge = (o, h) => h.dew + (o.x === 'came' ? -K.EDGE : K.EDGE);
  function mark(id, h, rows, rings, result, typed = {}) {
    const brief = (a, v) => short(result[a.id], v) && !(parseFloat(typed[a.id]) === result[a.id] && figures(typed[a.id]) > 2);   // 1.30 is not rounded to two figures, 1.3 is
    const exact = (a, v) => Number(Number(v).toPrecision(3)) === result[a.id];   // 330 for 330.3 is right to three figures
    const p = PRACTICALS[id], from = [drawn(id, rings), best(id, rows, h)], errors = p.answers(h).map(a => (result[a.id] / a.value - 1) * 100), worst = Math.max(...errors.map(Math.abs));
    const wrote = rows.flatMap((o, i) => o.r.map((v, n) => [i, n])).filter(([i, n]) => Math.abs(rows[i].r[n] - rows[i].truth[n]) > p.read), late = id === 'dew' ? rows.map((o, i) => i).filter(i => Math.abs(rows[i].truth[0] - edge(rows[i], h)) > LATE) : [];
    const follows = (a, L) => { const v = a.from(L, h, rows); return v > 0 && (Math.abs(result[a.id] - v) <= 0.03 * v + 0.5 * 10 ** -a.digits || brief(a, v)); };
    const near = (a, list, much) => list.some(v => Math.abs(result[a.id] - v) <= much * v + 0.5 * 10 ** -a.digits), zero = setupValue(id, h);
    const raw = !!p.ways && p.answers(h).some(a => { const right = [...from.map(L => a.from(L, h, rows)), ...p.ways(rows, h, zero)]; return !near(a, right, 0.02) && !right.some(v => brief(a, v)) && near(a, p.ways(rows, h, 0), 0.005); });
    const math = p.answers(h).filter(a => raw || !from.some(L => follows(a, L))).map(a => a.id);
    const off = away(id, h, rows, rings), coarse = p.answers(h).filter(a => Math.abs(result[a.id] / a.value - 1) * 100 > p.tol[0] && !from.some(L => exact(a, a.from(L, h, rows))) && from.some(L => { const v = a.from(L, h, rows); return v > 0 && brief(a, v) && Math.abs(v / a.value - 1) * 100 <= p.tol[0]; })).map(a => a.id);
    return { errors, wrote, late, math, raw, coarse, off, level: worst > p.tol[1] ? 'poor' : worst > p.tol[0] || wrote.length || late.length || math.length || off ? 'fair' : 'good' };
  }

  // Can the graph be drawn? Null when it can, otherwise the key of what is missing.
  const LEAST = 3;
  function missing(id, rows) {
    if (id === 'dew') return ['came', 'went'].every(x => rows.some(o => o.x === x)) ? null : 'toastBoth';
    if (id === 'rods' && !rows.some(o => o.x === 'X')) return 'toastRodX';
    return rows.length < LEAST ? 'toastMore' : null;
  }
  // Has the bench been worked properly, so that its scale can be read? Null when it has, otherwise the key of what to do.
  const unready = s => (s.kind === 'face' ? null : s.kind === 'dew' ? (s.phase === 'running' ? 'toastStop' : s.turn ? null : 'toastMist') : ['cans', 'level', 'loop'].includes(s.kind) ? (s.phase === 'running' ? 'toastStop' : s.time > 0 ? null : 'toastRun') : s.phase === 'stopped' ? null : 'toastRun');
  // Is the set-up right? Null when it is, otherwise the key of what to fix. `read` is the value the student typed.
  const setupValue = (id, h) => ({ elec: h.I, joule: h.room, ice: h.warm, steam: h.warm, dew: h.room, rods: h.start, face: h.zero }[id]);
  const NEAR = { amps: 0.06, thermo: 0.21, rule: 0.11, volt: 0.06 }, FIX = { amps: 'chkScale', thermo: 'chkThermo', rule: 'chkScale', volt: 'chkScale' };
  const check = (id, h, read) => { const f = PRACTICALS[id].cfg; return !(read >= 0) ? 'chkEmpty' : Math.abs(read - setupValue(id, h)) <= NEAR[f] + 1e-9 ? null : FIX[f]; };

  const api = { PRACTICALS, MINUTES, AMPS, ICES, STEAMS, RODS, HOTS, VOLTS, LEAST, bench, masses, shown, truth, points, best, drawn, start, away, mark, missing, unready, setupValue, check };
  root.TransferPracticals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
