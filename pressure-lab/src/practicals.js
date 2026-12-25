/* The four practicals: hidden values, set-ups, checks and answers. No page code and no text: messages are returned as keys of strings.json. */
(function (root) {
  const K = root.PressureKernel || require('./kernel.js');
  const between = (rnd, a, b, d) => Number((a + rnd() * (b - a)).toFixed(d));
  const pick = (make, ok) => { for (;;) { const v = make(); if (ok(v)) return v; } };
  const KINDS = ['depth', 'utube', 'hare', 'holes', 'pipe', 'balls'];

  /* What is on the bench. The names are explained in kernel.js.
     phase: rest, go (it is moving) or done;  t: time since it began to move;  from and to: the value that is changed, before and after;  look: which scale is seen close up */
  const START = {
    depth: { P: 0, z: 0, rho: 1000, liquid: 'water', mid: 25, face: 'down', jar: 'wide' }, utube: { V: 0, bore: 1.3, rho: 920, liquid: 'oil', z: 20 }, hare: { V: 0, one: 1000, rho: 1150, liquid: 'salt', z: 0 },
    holes: { d: 5, H: 30, up: 0 }, pipe: { Q: 0, wide: 20, thin: 8, H0: 40, got: 0 }, balls: { v: 0, m: 2.7 }
  };
  const FIELD = { depth: 'P', utube: 'V', hare: 'V', holes: 'd', pipe: 'Q', balls: 'v' };   // what is changed on each bench
  const GOAL = { depth: 10, utube: 15, hare: 30, holes: 5, pipe: 60, balls: 1 };            // what it is changed to at first in Explore Mode
  const MOVE = 1.4, CATCH = 5, lasts = s => (s.kind === 'pipe' ? MOVE + CATCH : s.kind === 'holes' ? 1.6 : MOVE);   // CATCH: the seconds in which the cylinder catches the water
  const bench = over => { const kind = over && over.kind || 'depth'; return Object.assign({ kind, phase: 'rest', t: 0, from: 0, to: GOAL[kind], look: 0 }, START[kind], over); };
  // Moves the bench on by dt seconds. It slows down softly at the end.
  function step(s, dt) {
    if (s.phase !== 'go') return; s.t += dt; const u = Math.min(1, s.t / MOVE), soft = u * u * (3 - 2 * u), f = FIELD[s.kind]; if (f !== 'd') s[f] = u >= 1 ? s.to : s.from + (s.to - s.from) * soft;
    if (s.kind === 'pipe') s.got = s.Q * K.clamp(s.t - MOVE, 0, CATCH); if (s.t >= lasts(s) - 1e-9) s.phase = 'done';
  }
  const begin = s => { s.from = s.kind === 'holes' ? s.d : s[FIELD[s.kind]]; if (s.kind === 'holes') s.d = s.to; s.t = 0; s.got = 0; s.phase = 'go'; };
  const finish = s => { begin(s); step(s, 1e3); return s; };                // all at once, for the tests
  // The new value. On a bench that is running it moves there at once.
  function aim(s, x) { s.to = x; if (s.kind === 'holes' && s.phase === 'rest') s.d = x; if (s.phase !== 'rest') begin(s); }
  const reset = s => Object.assign(s, { phase: 'rest', t: 0, got: 0 }, FIELD[s.kind] === 'd' ? {} : { [FIELD[s.kind]]: 0 });

  // What the scales show, in the order in which the student writes it down
  const SHOWS = {
    depth: s => { const q = K.arms(s); return [q.a, q.b]; }, utube: s => { const q = K.columns(s); return [q.A, q.W, q.L]; }, hare: s => { const q = K.climb(s); return [s.z + q.one, s.z + q.two]; },
    pipe: s => { const q = K.levels(s); return [s.got, q.H1, q.H2]; }, holes: () => [], balls: () => []
  };
  const reads = s => SHOWS[s.kind](s);

  /* field: the list of what the student changes from row to row. need: readings asked for. tol: percent errors for "good" and "fair". cfg: the scale that is read in the set-up.
     read: how far each reading may be from the truth before the lab speaks up. digits: of each reading. names: their signs. point(o, h): the place of a row on the graph.
     from(L, h): the answer that the line y = m x gives. All four graphs are lines through zero.
     ways(rows, h, at): the answers that a student gets who works from the rows and takes away `at`: from the best line, from the mean, or from one row.
     settle(h): brings a hidden value into line with one that a teacher may have set */
  const CATCHES = [0.11, 0.11, 0.11];
  const PRACTICALS = {
    depth: {
      list: [10, 15, 20, 25, 30, 35], need: 5, right: 2, cfg: 'down', tol: [3, 6], read: CATCHES, digits: [1, 1], names: ['a', 'b'], unit: ['cm', 'cm'],
      make: rnd => ({ rho: pick(() => Math.round(between(rnd, 160, 250, 0)) * 5, v => Math.abs(v - 1000) >= 40), z: between(rnd, 2, 5, 1), mid: between(rnd, 24, 26, 1) }), setup: h => bench({ kind: 'depth', rho: h.rho, liquid: 'secret', z: h.z, mid: h.mid, to: 10 }), step: x => x,
      point: (o, h) => ({ x: (o.x - h.z) / 100, y: (o.r[1] - o.r[0]) * K.PA }), range: rows => ({ x: 0.4, y: tall(rows.map(o => (o.r[1] - o.r[0]) * K.PA * 1.05), [3000, 4000, 5000]), xl: 'h (m)', yl: 'p (Pa)' }),
      answers: h => [{ id: 'rho', value: h.rho, unit: 'kg/m³', digits: 0, from: L => L.m / K.G }], guess: () => 19600, said: 'Pa'
    },
    utube: {
      list: [5, 10, 15, 20, 25, 30], need: 5, right: 0, cfg: 'up', tol: [3, 6], read: CATCHES, digits: [1, 1, 1], names: ['A', 'W', 'L'], unit: ['cm', 'cm', 'cm'],
      make: rnd => ({ rd: between(rnd, 0.78, 0.9, 2), z: between(rnd, 17, 21, 1), bore: between(rnd, 1.2, 1.5, 2) }), setup: h => bench({ kind: 'utube', rho: h.rd * 1000, liquid: 'secret', z: h.z, bore: h.bore, to: 5 }), step: x => x,
      point: o => ({ x: o.r[2] - o.r[0], y: o.r[1] - o.r[0] }), range: rows => ({ x: tall(rows.map(o => (o.r[2] - o.r[0]) * 1.05), [25, 30]), y: tall(rows.map(o => (o.r[1] - o.r[0]) * 1.05), [20, 25, 30]), xl: 'h₂ (cm)', yl: 'h₁ (cm)' }),
      answers: h => [{ id: 'rd', value: h.rd, unit: '', digits: 2, from: L => L.m }], guess: () => 0.8, said: ''
    },
    hare: {
      list: [10, 20, 30, 40, 50, 60], need: 5, right: 1, cfg: 'up', tol: [3, 6], read: CATCHES, digits: [1, 1], names: ['T₁', 'T₂'], unit: ['cm', 'cm'],
      make: rnd => ({ rd: between(rnd, 1.15, 1.3, 2), z: between(rnd, 9, 13, 1) }), setup: h => bench({ kind: 'hare', rho: h.rd * 1000, liquid: 'secret', z: h.z, to: 10 }), step: x => x,
      point: (o, h) => ({ x: o.r[1] - h.z, y: o.r[0] - h.z }), range: () => ({ x: 70, y: 70, xl: 'h₂ (cm)', yl: 'h₁ (cm)' }),
      answers: h => [{ id: 'rd', value: h.rd, unit: '', digits: 2, from: L => L.m }], guess: () => 1.2, said: '',
      ways: (rows, h, at) => { const p = rows.map(o => ({ x: o.r[1] - at, y: o.r[0] - at })), one = p.map(q => q.y / q.x); return [K.fitZero(p).m, one.reduce((a, v) => a + v, 0) / one.length, ...one]; }
    },
    pipe: {
      list: [2, 3, 4, 5, 6, 7], need: 5, right: 2, cfg: 'width', tol: [4, 8], read: [10.5, 0.11, 0.11], digits: [0, 1, 1], names: ['V', 'H₁', 'H₂'], unit: ['mL', 'cm', 'cm'],
      make: rnd => ({ thin: between(rnd, 7, 9, 1), top: between(rnd, 2.2, 2.6, 2), H0: between(rnd, 38, 42, 1), u: between(rnd, 16, 44, 0) / 2 }),
      // The speed must not be that of a row, or a student who only looks at the nearest row would be right
      settle(h) { const list = Array.from({ length: 29 }, (_, i) => 8 + i / 2).filter(u => PRACTICALS.pipe.list.every(n => Math.abs(Math.log(K.thrown({ thin: h.thin, wide: 20, u }) / (n / TURNS * h.top))) >= 0.055)); return { ...h, u: list.reduce((a, u) => (Math.abs(u - h.u) < Math.abs(a - h.u) ? u : a), list[0]) }; }, setup: h => bench({ kind: 'pipe', thin: h.thin, H0: h.H0, n: 2, to: flow(2, h) }), step: (x, h) => flow(x, h),
      point: (o, h) => ({ x: fast(o, h) ** 2, y: o.r[1] - o.r[2] }), range: rows => ({ x: tall(rows.map(o => o.fast), [6, 7, 8]), y: 40, xl: 'v² (m²/s²)', yl: 'H₁ − H₂ (cm)' }),
      answers: h => [{ id: 'v', value: K.thrown({ thin: h.thin, wide: 20, u: h.u }), unit: 'm/s', digits: 2, from: (L, g) => Math.sqrt(g.u / L.m) }], guess: () => 2, said: 'm/s'
    }
  };
  const TURNS = 7, flow = (n, h) => n / TURNS * h.top * 100 * K.area(h.thin);   // the flow when the tap is open n of 7 marks
  const fast = (o, h) => K.speed(o.r[0] / CATCH, h.thin);                       // the speed in the narrow part, from the water caught
  function tall(list, sizes) { const top = Math.max(0, ...list); return sizes.find(v => v >= top) || Number((top * 1.1).toPrecision(2)); }
  // Puts a value of the list on the bench
  const choose = (id, s, x, h) => { if (id === 'pipe') s.n = x; aim(s, PRACTICALS[id].step(x, h)); };

  // A row of the table. x: what was chosen; r: the readings that were typed; truth: what the lab showed
  const row = (id, s, x, r) => ({ x, r: r || reads(s), truth: reads(s) });
  const points = (id, rows, h) => rows.map(o => PRACTICALS[id].point(o, h));
  const axes = (id, rows, h) => ({ x0: 0, y0: 0, ...PRACTICALS[id].range(rows.map(o => (id === 'pipe' ? { ...o, fast: fast(o, h) ** 2 * 1.05 } : o)), h) });
  const best = (id, rows, h) => K.fitZero(points(id, rows, h));
  const drawn = (id, L) => ({ m: L[0].y / L[0].x, c: 0 });                  // the line from zero through the student's ring
  // Where the ring starts: so far from every possible answer that a line nobody has moved is never marked as good. a: the axes
  const start = (id, a) => [{ x: a.x * 0.75, y: a.y * 0.1 }];

  /* Does the student's line lie away from the points? It may be at most 8% of the height of the graph from the best one, at the last point.
     The answer that the line gives must also be at least "fair", beside the true one or that of the best line through all the readings.
     A line within 2% of that height is always close enough (FINE): a finger on a small phone hardly lays it better.
     One reading may be a slip that the student rightly passed by, so a line close to the best one through the others is close enough. */
  const FINE = 0.02, CLOSE = 0.08, LEAST = 3;   // LEAST: the readings that the graph needs
  function away(id, rows, h, rings) {
    const p = PRACTICALS[id], L = drawn(id, rings), top = axes(id, rows, h).y, last = Math.max(...points(id, rows, h).map(q => q.x));
    const whole = best(id, rows, h), far = p.answers(h).some(q => [q.value, q.from(whole, h)].every(v => !(Math.abs(q.from(L, h) / v - 1) <= p.tol[1] / 100)));
    const off = list => !(Math.abs(L.m - best(id, list, h).m) * last <= (far ? FINE : CLOSE) * top);
    return off(rows) && !(rows.length > LEAST && rows.some(o => !off(rows.filter(q => q !== o))));
  }

  // Is x the value v, rounded to two figures?
  const short = (x, v) => { const u = 10 ** (Math.floor(Math.log10(v)) - 1); return Math.abs(x / u - Math.round(x / u)) < 1e-6 && Math.abs(x - v) <= 0.55 * u; };
  // How many figures were typed? 1.30 has three. The zeros at the end of 1100 do not count: it may be a rounded 1127
  const figures = text => { const s = String(text).split(/e/i)[0], d = s.replace(/\D/g, '').replace(/^0+/, ''); return (/[.,]/.test(s) ? d : d.replace(/0+$/, '')).length; };
  /* The mark. swap: the rows in which two readings stand in each other's place. wrote: the other readings that are not what the lab showed, as [row, place].
     raw: the answer fits the marks on the ruler, from which the level in the beakers was not taken away. It then counts as wrong arithmetic too.
     math: the answers that follow neither from the student's line nor from the best one. off: the line lies away from the points.
     coarse: the answers that only the rounding to two figures took out of "good". A right answer is "good" only when the first three lists are empty and the line is not off. */
  function mark(id, h, rows, rings, result, typed = {}) {
    const brief = (a, v) => short(result[a.id], v) && !(parseFloat(typed[a.id]) === result[a.id] && figures(typed[a.id]) > 2);   // 1.30 is not rounded to two figures, 1.3 is
    const exact = (a, v) => Number(Number(v).toPrecision(3)) === result[a.id];   // 330 for 330.3 is right to three figures
    const p = PRACTICALS[id], list = p.answers(h), errors = list.map(a => (result[a.id] / a.value - 1) * 100), worst = Math.max(...errors.map(e => (Number.isFinite(e) ? Math.abs(e) : Infinity)));
    const amiss = (o, i, j = i) => Math.abs(o.r[i] - o.truth[j]) > p.read[j], swap = [], wrote = [];
    rows.forEach((o, n) => {
      const bad = o.r.map((_, i) => i).filter(i => amiss(o, i)), pair = bad.length === 2 && !amiss(o, bad[0], bad[1]) && !amiss(o, bad[1], bad[0]);
      if (pair) swap.push([n, ...bad]); else bad.forEach(i => wrote.push([n, i]));
    });
    const from = [drawn(id, rings), best(id, rows, h)], near = (a, all, much) => all.some(v => Math.abs(result[a.id] - v) <= much * v + 0.5 * 10 ** -a.digits);
    const raw = !!p.ways && list.some(a => { const right = [...from.map(L => a.from(L, h)), ...p.ways(rows, h, setupValue(id, h))]; return !near(a, right, 0.01) && !right.some(v => brief(a, v)) && near(a, p.ways(rows, h, 0), 0.002); });
    const math = list.filter(a => raw || !from.some(L => { const v = a.from(L, h); return v > 0 && (Math.abs(result[a.id] - v) <= 0.02 * v + 0.5 * 10 ** -a.digits || brief(a, v)); })).map(a => a.id);
    const off = away(id, rows, h, rings), coarse = list.filter(a => Math.abs(result[a.id] / a.value - 1) * 100 > p.tol[0] && !from.some(L => exact(a, a.from(L, h))) && from.some(L => { const v = a.from(L, h); return v > 0 && brief(a, v) && Math.abs(v / a.value - 1) * 100 <= p.tol[0]; })).map(a => a.id);
    return { errors, swap, wrote, math, raw, coarse, off, level: worst > p.tol[1] ? 'poor' : worst > p.tol[0] || swap.length || wrote.length || math.length || off ? 'fair' : 'good' };
  }

  // Can the graph be opened? Null when it can, otherwise the key of what is missing
  const missing = rows => (rows.length < LEAST ? 'toastMore' : null);
  // Can a reading be taken? Null when it can, otherwise the key of what is in the way
  const unready = s => (s.phase === 'rest' ? 'toastRun' : s.phase === 'go' ? 'toastWait' : null);

  // Is the set-up right? setupValue: what the student has to type; check: null when it is right, otherwise the key of what to fix
  const setupValue = (id, h) => (id === 'pipe' ? h.thin : h.z);
  const check = (id, h, read) => (!(read >= 0) ? 'chkEmpty' : Math.abs(read - setupValue(id, h)) <= 0.11 ? null : 'chkScale');

  const api = { PRACTICALS, KINDS, FIELD, GOAL, LEAST, CATCH, MOVE, TURNS, bench, step, begin, finish, aim, reset, reads, choose, row, points, axes, best, drawn, start, away, mark, missing, unready, setupValue, check, fast };
  root.PressurePracticals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
