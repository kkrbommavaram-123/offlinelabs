/* The ten practicals: hidden values, set-ups, checks and answers. No page code and no text: messages are returned as keys of strings.json. */
(function (root) {
  const K = root.WavesKernel || require('./kernel.js');
  const between = (rnd, a, b, d) => Number((a + rnd() * (b - a)).toFixed(d));
  const one = (rnd, list) => list[Math.floor(rnd() * list.length)];
  const KINDS = ['pulse', 'wire', 'mains', 'loops', 'ripple', 'bounce', 'shallow', 'gap', 'echo'];

  /* What is on the bench. The names are explained in kernel.js.
     phase: rest, go or done;  t: time since the start;  clock: time that has passed for the watch;  speed: how fast the film runs
     watch: on; from: the clock when it was started; sum: what it shows after it was stopped */
  const START = {
    pulse: { L: 300, trip: 0.8, n: 6, way: 'side', end: 'fixed' }, wire: { f: 256, M: 4, mu: 0.8, A: 0, P: 10 }, mains: { hz: 50, M: 0.7, mu: 1.6, P: 20, by: 'magnet' }, loops: { f: 5, M: 0.15, mu: 1.6, L: 120, n: 1 },
    ripple: { f: 8, h: 5, mag: 1.8, src: 'bar' }, bounce: { i: 30, zero: 90, f: 12, h: 5 }, shallow: { i: 45, f: 8, h: 10, h2: 2 }, gap: { a: 3, f: 15, h: 8, zero: 90 }, echo: { steps: 100, ten: 700, c: 20, metres: true }
  };
  const still = () => ({ phase: 'rest', t: 0, watch: { on: false, from: 0, sum: 0 } });
  const bench = over => { const kind = over && over.kind || 'pulse'; return Object.assign({ kind, clock: 0, speed: 1 }, still(), START[kind], over); };
  const reset = s => Object.assign(s, still());                             // back to the start, with the watch at zero
  const watchOf = s => (s.watch.on ? s.clock - s.watch.from : s.watch.sum);

  // timed: read from the watch. tuned: moved or turned until it swings most
  const CLAPS = 20, timed = kind => kind === 'pulse' || kind === 'echo', tuned = kind => kind === 'wire' || kind === 'mains' || kind === 'loops';
  const each = s => (s.kind === 'pulse' ? s.trip : K.echo(s)), want = s => ({ pulse: s.n, echo: CLAPS, loops: s.n }[s.kind] || 1);   // the time of one trip or clap; how many trips, claps or loops there should be
  const due = s => (timed(s.kind) ? want(s) * each(s) : s.kind === 'loops' ? K.note(s, s.n) : (s.A || 0) + K.fits(s, 1));             // what is read when all is done right
  const real = s => (timed(s.kind) ? watchOf(s) / each(s) : K.loops(s));                                                               // how many there were
  const SHOWS = { wire: s => s.P, mains: s => s.P, loops: s => s.f, ripple: s => 5 * K.wave(s.h, s.f) * s.mag, bounce: s => s.zero + s.i, shallow: s => K.bend(s), gap: s => s.zero + K.quiet(s) };
  const reads = s => (SHOWS[s.kind] || watchOf)(s);                         // what the student reads

  /* field: what the student changes from row to row, and list: the values. need: readings asked for. tol: percent errors for "good" and "fair".
     cfg: the scale that is read in the set-up. point(o, h): the place of a row on the graph. from(L, h): the answer that the line y = m x gives.
     read: how far a reading may be from the truth before the lab speaks up. digits: of a reading. All ten graphs are lines through zero. */
  const FORK = 256, CM = 100;   // FORK: for the practical with changing loads
  const UNSEEN = [...Array(35).keys()].map(k => 23 + k).filter(v => v % 10 && Math.abs(v - 45) > 1);   // angles for the answer of bounce: none of them can be chosen on the bench, and none is so close to 45° that 90° − u is right too
  const CROOKED = [82, 83, 84, 85, 86, 94, 95, 96, 97, 98];   // what the crooked protractor shows on the normal: so far from 90 that the answer is wrong when it is forgotten
  const PRACTICALS = {
    pulse: {
      field: 'n', list: [2, 4, 6, 8, 10], need: 5, right: 1, cfg: 'tape', tol: [5, 10], read: 0.06, digits: 2,
      make: rnd => ({ L: between(rnd, 250, 400, 0), trip: between(rnd, 0.6, 1, 2) }), setup: h => bench({ kind: 'pulse', L: h.L, trip: h.trip, n: 2 }),
      point: (o, h) => ({ x: o.r[0], y: o.x * h.L / CM }), range: rows => ({ x: tall(rows.map(o => o.r[0] * 1.05), [8, 10, 12]), y: 45, xl: 't (s)', yl: 's (m)' }),
      answers: h => [{ id: 'pulse', value: h.L / CM / h.trip, unit: 'm/s', digits: 2, from: L => L.m }], guess: () => 3, unit: 'm/s'
    },
    length: {
      field: 'f', list: [256, 288, 320, 384, 480, 512], need: 5, right: 2, cfg: 'rule', tol: [3, 6], read: 0.11, digits: 1,
      make: rnd => ({ A: between(rnd, 3, 12, 1), mu: between(rnd, 0.6, 1, 2) }), setup: h => bench({ kind: 'wire', A: h.A, P: h.A + 10, mu: h.mu, M: 4, f: 256 }),
      point: (o, h) => ({ x: CM / Math.max(1, o.r[0] - h.A), y: o.x }), range: (rows, h) => ({ x: tall(rows.map(o => 1.05 * CM / Math.max(1, o.r[0] - h.A)), [3, 4, 5, 6]), y: 600, xl: '1/l (1/m)', yl: 'f (Hz)' }),
      answers: h => [{ id: 'v', value: K.along({ M: 4, mu: h.mu }), unit: 'm/s', digits: 0, from: L => 2 * L.m }], guess: () => 40, unit: 'cm'
    },
    tension: {
      field: 'M', list: [1, 1.5, 2, 2.5, 3, 3.5], need: 5, right: 0, cfg: 'gram', tol: [5, 10], read: 0.11, digits: 1,
      make: rnd => ({ m0: between(rnd, 150, 350, 0), mu: between(rnd, 0.6, 1, 2) }), setup: h => bench({ kind: 'wire', f: FORK, mu: h.mu, m0: h.m0 / 1000, M: 1 + h.m0 / 1000, P: 10 }), load: (s, x) => { s.M = x + s.m0; },
      point: (o, h) => ({ x: force(o, h), y: (o.r[0] / CM) ** 2 }), range: rows => ({ x: 40, y: tall(rows.map(o => (o.r[0] / CM) ** 2 * 1.05), [0.15, 0.2, 0.25, 0.3]), xl: 'T (N)', yl: 'l² (m²)' }),
      answers: h => [{ id: 'mu', value: h.mu, unit: 'g/m', digits: 2, from: L => 1000 / (4 * FORK ** 2 * L.m) }], guess: () => 4, unit: 'kg'
    },
    mains: {
      field: 'M', list: [0.3, 0.5, 0.7, 0.9, 1.1], need: 5, right: 1, cfg: 'fine', tol: [3, 6], read: 0.11, digits: 1,
      make: rnd => ({ mu: between(rnd, 1.4, 1.9, 2), hz: between(rnd, 47, 53, 1) }), setup: h => bench({ kind: 'mains', mu: h.mu, hz: h.hz, M: 0.3 }),
      point: (o, h) => ({ x: 2 * o.r[0] / CM, y: K.along({ M: o.x, mu: h.mu }) }), range: () => ({ x: 2, y: 100, xl: '2l (m)', yl: 'v (m/s)' }),
      answers: h => [{ id: 'hz', value: h.hz, unit: 'Hz', digits: 1, from: L => L.m }], guess: () => 0.8, unit: 'm'
    },
    loops: {
      field: 'n', list: [1, 2, 3, 4, 5, 6], need: 5, right: 2, cfg: 'rule', tol: [3, 6], read: 0.11, digits: 1,
      make: rnd => ({ L: between(rnd, 110, 150, 1), mu: between(rnd, 1, 2.4, 2) }), setup: h => bench({ kind: 'loops', L: h.L, mu: h.mu }),
      point: o => ({ x: o.x, y: o.r[0] }), range: rows => ({ x: 7, y: tall(rows.map(o => o.r[0] * 1.1), [60, 80, 100, 120]), xl: 'n', yl: 'f (Hz)' }),
      answers: h => [{ id: 'v', value: K.along({ M: 0.15, mu: h.mu }), unit: 'm/s', digits: 1, from: (L, g) => 2 * g.L / CM * L.m }], guess: () => 30, unit: 'Hz'
    },
    ripple: {
      field: 'f', list: [5, 6, 8, 10, 12, 15], need: 5, right: 0, cfg: 'rule', tol: [5, 10], read: 0.16, digits: 1,
      make: rnd => ({ h: between(rnd, 4.5, 6.5, 1), mag: between(rnd, 13, 20, 1) }), setup: h => bench({ kind: 'ripple', h: h.h, mag: h.mag / 10, f: 5 }),
      point: (o, h) => ({ x: h.mag / (2 * o.r[0]), y: o.x }), range: () => ({ x: 0.8, y: 16, xl: '1/λ (1/cm)', yl: 'f (Hz)' }),
      answers: h => [{ id: 'cm', value: K.fitZero(PRACTICALS.ripple.list.map(f => ({ x: 1 / K.wave(h.h, f), y: f }))).m, unit: 'cm/s', digits: 1, from: L => L.m }], guess: () => 20, unit: 'cm/s'
    },
    bounce: {
      field: 'i', list: [10, 20, 30, 40, 50, 60], need: 5, right: 1, cfg: 'deg', tol: [4, 8], read: 1.05, digits: 0,
      make: rnd => ({ zero: one(rnd, CROOKED), u: one(rnd, UNSEEN) }), setup: h => bench({ kind: 'bounce', zero: h.zero, i: 10 }),
      point: (o, h) => ({ x: o.x, y: o.r[0] - h.zero }), range: () => ({ x: 70, y: 70, xl: 'i (°)', yl: 'r (°)' }),
      answers: h => [{ id: 'r', value: h.u, unit: '°', digits: 1, from: (L, g) => L.m * g.u }], guess: () => 60, unit: '°'
    },
    shallow: {
      field: 'i', list: [15, 25, 35, 45, 55, 65], need: 5, right: 0, cfg: 'rule', tol: [4, 8], read: 1.6, digits: 0,
      make: rnd => ({ h2: between(rnd, 1.5, 3.5, 1), f: 7 + Math.floor(rnd() * 5) }), setup: h => bench({ kind: 'shallow', h2: h.h2, f: h.f, i: 15 }),
      point: o => ({ x: K.sin(o.x), y: K.sin(o.r[0]) }), range: () => ({ x: 1, y: 1, xl: 'sin i', yl: 'sin r' }),
      answers: h => [{ id: 'l2', value: K.wave(h.h2, h.f), unit: 'cm', digits: 2, from: (L, g) => L.m * setupValue('shallow', g) / 5 }], guess: () => 2, unit: 'cm'
    },
    gap: {
      field: 'a', list: [2, 2.5, 3, 4, 5], need: 5, right: 0, cfg: 'deg', tol: [5, 10], read: 1.6, digits: 0,
      make: rnd => ({ zero: one(rnd, CROOKED), f: between(rnd, 13, 17, 0) }), setup: h => bench({ kind: 'gap', zero: h.zero, f: h.f, a: 2 }),
      point: (o, h) => ({ x: 1 / o.x, y: K.sin(o.r[0] - h.zero) }), range: () => ({ x: 0.6, y: 1, xl: '1/a (1/cm)', yl: 'sin θ' }),
      answers: h => [{ id: 'l', value: K.wave(8, h.f), unit: 'cm', digits: 2, from: L => L.m }], guess: () => 30, unit: '°'
    },
    echo: {
      field: 'steps', list: [100, 120, 140, 170, 200], need: 5, right: 2, cfg: 'tape', tol: [3, 6], read: 0.06, digits: 2,
      make: rnd => ({ ten: between(rnd, 600, 800, 0), c: between(rnd, 10, 35, 0) }), setup: h => bench({ kind: 'echo', metres: false, ten: h.ten, c: h.c, steps: 100 }),
      point: (o, h) => ({ x: o.r[0] / CLAPS, y: 2 * K.away({ steps: o.x, ten: h.ten }) }), range: () => ({ x: 1.1, y: 350, xl: 't₁ (s)', yl: '2d (m)' }),
      answers: h => [{ id: 'air', value: K.sound(h.c), unit: 'm/s', digits: 0, from: L => L.m }], guess: () => 340, unit: 'm'
    }
  };
  const force = (o, h) => (o.x + h.m0 / 1000) * K.G;                        // tension: hanger and weights
  function tall(list, sizes) { const top = Math.max(0, ...list); return sizes.find(v => v >= top) || Number((top * 1.1).toPrecision(2)); }
  // Puts a value of the list on the bench
  const choose = (id, s, x) => { const p = PRACTICALS[id]; if (p.load) p.load(s, x); else s[p.field] = x; };

  // A row of the table. x: what was chosen; r: the reading that was typed; truth: what the lab showed; due: what it shows when all is right; real and want: the trips, claps or loops
  const has = kind => timed(kind) || tuned(kind);
  const row = (id, s, x, r) => ({ x, r: r || [reads(s)], truth: [reads(s)], due: has(s.kind) ? due(s) : null, real: has(s.kind) ? real(s) : 0, want: want(s) });
  const points = (id, rows, h) => rows.map(o => PRACTICALS[id].point(o, h)), axes = (id, rows, h) => ({ x0: 0, y0: 0, ...PRACTICALS[id].range(rows, h) });
  const best = (id, rows, h) => K.fitZero(points(id, rows, h));
  const drawn = (id, L) => ({ m: L[0].y / L[0].x, c: 0 });                  // the line from zero through the student's ring
  // Where the ring starts: so far from every possible answer that a line nobody has moved is never marked as good. a: the axes
  const start = (id, a) => [{ x: a.x * 0.75, y: a.y * 0.1 }];
  // How far the student's line may be from the best one at the last point, as a part of the height of the graph. FINE: also when its answer is not even fair, because a finger hardly lays it better
  const CLOSE = 0.08, FINE = 0.02;
  /* Does the student's line lie away from the points? The answer from it must also be at least fair, beside the true one or the one from the best line. One reading may be a slip that the student rightly passed by, so a line close to the best one through the others is close enough. Its answer still counts beside the true one
     or the one through all the readings: no point is left out to make a wrong line right. */
  function away(id, h, rows, rings) {
    const last = Math.max(...points(id, rows, h).map(q => q.x)), high = axes(id, rows, h).y, L = drawn(id, rings), p = PRACTICALS[id], whole = best(id, rows, h), far = p.answers(h).some(q => [q.value, q.from(whole, h)].every(v => !(Math.abs(q.from(L, h) / v - 1) <= p.tol[1] / 100))), off = list => {
      const b = best(id, list, h);
      return !(Math.abs(L.m - b.m) * last <= (far ? FINE : CLOSE) * high);
    };
    return off(rows) && !(rows.length > LEAST && rows.some(o => !off(rows.filter(q => q !== o))));
  }

  // Is x the value v, rounded to two figures?
  const short = (x, v) => { const u = 10 ** (Math.floor(Math.log10(v)) - 1); return Math.abs(x / u - Math.round(x / u)) < 1e-6 && Math.abs(x - v) <= 0.55 * u; };
  // How many figures were typed? 1.30 has three. The zeros at the end of 1100 do not count: it may be a rounded 1127
  const figures = text => { const s = String(text).split(/e/i)[0], d = s.replace(/\D/g, '').replace(/^0+/, ''); return (/[.,]/.test(s) ? d : d.replace(/0+$/, '')).length; };
  /* The mark. wrote: the rows with a reading that is not what the lab showed. count: rows with a wrong number of trips, claps or loops, with that number.
     late: rows where the watch was stopped at the wrong moment, or where the wire did not swing most. math: the answers that follow neither from the student's line
     nor from the best one. off: the student's line does not lie close to the points. A right answer is "good" only when the first four lists are empty and the line lies close.
     coarse: the answers that only the rounding to two figures took out of "good". */
  const LATE = 0.35, OFF = 0.012;
  function mark(id, h, rows, rings, result, typed = {}) {
    const brief = (a, v) => short(result[a.id], v) && !(parseFloat(typed[a.id]) === result[a.id] && figures(typed[a.id]) > 2);   // 1.30 is not rounded to two figures, 1.3 is
    const exact = (a, v) => Number(Number(v).toPrecision(3)) === result[a.id];   // 330 for 330.3 is right to three figures
    const p = PRACTICALS[id], list = p.answers(h), errors = list.map(a => (result[a.id] / a.value - 1) * 100), worst = Math.max(...errors.map(e => (Number.isFinite(e) ? Math.abs(e) : Infinity)));
    const watch = timed(p.setup(h).kind), pick = f => rows.map((o, i) => (f(o) ? i : -1)).filter(i => i >= 0), wrote = pick(o => Math.abs(o.r[0] - o.truth[0]) > p.read), gone = o => Math.abs(o.truth[0] - o.due);
    const miss = o => o.due != null && (watch ? Math.abs(o.real - o.want) >= 0.6 && gone(o) > 0.3 : Math.round(o.real) !== o.want);
    const count = pick(miss).map(i => [i, Math.round(rows[i].real)]), late = pick(o => o.due != null && !miss(o) && (watch ? gone(o) > LATE : Math.abs(o.real / o.want - 1) > OFF));
    const from = [drawn(id, rings), best(id, rows, h)], math = list.filter(a => !from.some(L => { const v = a.from(L, h); return v > 0 && (Math.abs(result[a.id] - v) <= 0.02 * v + 0.5 * 10 ** -a.digits || brief(a, v)); })).map(a => a.id), off = away(id, h, rows, rings);
    const coarse = list.filter(a => Math.abs(result[a.id] / a.value - 1) * 100 > p.tol[0] && !from.some(L => exact(a, a.from(L, h))) && from.some(L => { const v = a.from(L, h); return v > 0 && brief(a, v) && Math.abs(v / a.value - 1) * 100 <= p.tol[0]; })).map(a => a.id);
    return { errors, wrote, count, late, math, coarse, off, level: worst > p.tol[1] ? 'poor' : worst > p.tol[0] || wrote.length || count.length || late.length || math.length || off ? 'fair' : 'good' };
  }

  // Can the graph be opened? Null when it can, otherwise the key of what is missing
  const LEAST = 3, missing = rows => (rows.length < LEAST ? 'toastMore' : null);
  // Can a reading be taken? Null when it can, otherwise the key of what is in the way
  const WEAK = 0.3, STRONG = 0.85;   // how strongly it swings: below WEAK nothing is seen, from STRONG on the rider is thrown off
  function unready(s) {
    if (timed(s.kind)) return s.watch.on || !s.watch.sum ? 'toastWatch' : null;
    if (tuned(s.kind)) return s.phase === 'rest' ? 'toastRun' : K.strength(s) < WEAK ? (s.kind === 'loops' ? 'toastFlat' : 'toastStill') : null;
    return s.phase !== 'done' ? 'toastRun' : s.kind === 'gap' && K.quiet(s) == null ? 'toastAll' : null;
  }

  // Is the set-up right? setupValue: what the student has to type; check: null when it is right, otherwise the key of what to fix
  const setupValue = (id, h) => ({ pulse: () => h.L, length: () => h.A, tension: () => h.m0, mains: () => h.mu, loops: () => h.L, ripple: () => h.mag, bounce: () => h.zero, shallow: () => Number((5 * K.wave(10, h.f)).toFixed(1)), gap: () => h.zero, echo: () => h.ten })[id]();
  const NEAR = { rule: 0.11, fine: 0.011, tape: 1.1, gram: 1.1, deg: 1.1 };
  const check = (id, h, read) => (!(read >= 0) ? 'chkEmpty' : Math.abs(read - setupValue(id, h)) <= NEAR[PRACTICALS[id].cfg] + 1e-9 ? null : 'chkScale');

  const api = { PRACTICALS, KINDS, LEAST, CLAPS, FORK, WEAK, STRONG, bench, reset, watchOf, timed, tuned, want, due, real, reads, choose, row, points, axes, best, drawn, start, away, mark, missing, unready, setupValue, check };
  root.WavesPracticals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
