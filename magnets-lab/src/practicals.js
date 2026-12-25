/* The seven practicals: hidden values, set-ups, checks and answers. No page code and no text: messages are returned as keys of strings.json. */
(function (root) {
  const K = root.MagnetKernel || require('./kernel.js');
  const between = (rnd, a, b, d) => Number((a + rnd() * (b - a)).toFixed(d)), one = (rnd, list) => list[Math.floor(rnd() * list.length)], pick = (make, ok) => { for (;;) { const v = make(); if (ok(v)) return v; } };
  const AMPS = [1, 2, 3, 4, 5], PULLS = [0.5, 1, 1.5, 2, 2.5], SPEEDS = [0.1, 0.2, 0.3, 0.4, 0.5], VOLTS = [2, 4, 6, 8, 10], BALLS = ['P', 'Q', 'R', 'S'], SAYS = ['rises', 'falls', 'same'], CHARGES = ['pos', 'neg', 'none'], KNOWN = ['neg', 'pos'];

  /* What is on the bench. kind: paper, wire, coil, pull, force, push, choke or scope; the other names are explained in kernel.js.
     plain: the ends of the magnet are marked A and B instead of N and S. x, y: the compass of free work, and lines: the places of the lines drawn.
     time: seconds since the start. phase: ready, running, paused, stopped */
  const bench = over => Object.assign({ kind: 'paper', set: 'one', north: 'A', plain: false, x: -3, y: 4, lines: [], dots: null, turn: 0, I: 2, far: 8, way: 'up', earth: 30, alone: false, N: 400, core: 'iron', k: 1.3, B: 80, L: 5, v: 0.2, lead: 'N', zero: 0, V: 6, supply: 'dc', R: 10, f: 50, inside: 'in', mH: K.IN.in, rod: 'polythene', rubbed: false, ball: null, name: null, near: false, Q: 0, time: 0, phase: 'ready' }, over && over.kind === 'pull' ? { I: 1 } : null, over);
  // What the scale of the bench shows. The first value is the one that the round view shows.
  const shown = s => ({ wire: () => K.swing(s), pull: () => K.pulled(s), force: () => K.push(s), push: () => s.zero + K.peak(s), choke: () => K.current(s), scope: () => K.leaf(s) })[s.kind]();

  /* field: what the student changes from row to row, and list: the values. need: readings asked for. tol: percent errors for "good" and "fair".
     graph: zero (lines through zero, as many as `lines` says), map (the dots on the paper) or none.
     point(row, h): its place on the graph, or its places when there are two lines. from(drawing, h): the answer that the drawing gives.
     drawing: { m, m2 } the slopes of the lines, or { y } the height of the ring.
     read: how far a reading may be from the scale before the lab speaks up. truth(s): what a row should say.
     An answer with a list is chosen, not measured. */
  const PRACTICALS = {
    map: {
      kind: 'paper', need: 5, right: 0, cfg: 'rule', graph: 'map', tol: [8, 16], read: K.LIES,
      make: rnd => ({ high: between(rnd, 3.5, 5.5, 1), north: one(rnd, ['A', 'B']) }),
      setup: h => bench({ plain: true, north: h.north, dots: [K.firstDot(h.high)], turn: 90 }),
      truth: s => [K.off(s)], range: () => ({ x0: -8, x: 8, y0: 0, y: 8, xl: 'x (cm)', yl: 'y (cm)' }),
      answers: h => [{ id: 'high', value: h.high, unit: 'cm', digits: 1, from: L => L.y }, { id: 'north', value: h.north, list: ['A', 'B'] }], guess: () => 6, unit: 'mT'
    },
    wire: {
      kind: 'wire', field: 'I', list: AMPS, need: 5, right: 1, cfg: 'rule', graph: 'zero', tol: [6, 12], read: 1.1,
      make: rnd => ({ earth: between(rnd, 25, 42, 0), far: between(rnd, 8, 12, 1) }),
      setup: h => bench({ kind: 'wire', alone: true, earth: h.earth, far: h.far, I: AMPS[0] }),
      point: (o, h) => ({ x: Math.tan(o.r[0] * K.RAD), y: 100 * o.x / h.far }), range: rows => ({ x0: 0, x: tall(rows.map(o => 1.1 * Math.tan(o.r[0] * K.RAD)), [1.2, 1.6, 2, 2.5, 3]), y0: 0, y: 70, xl: 'tan θ', yl: 'B (µT)' }),
      answers: h => [{ id: 'earth', value: h.earth, unit: 'µT', digits: 1, from: L => L.m }], guess: () => 10, unit: 'µT'
    },
    pull: {
      kind: 'pull', field: 'I', list: PULLS, need: 5, right: 2, cfg: 'newton', graph: 'zero', tol: [5, 10], read: 0.11,
      make: rnd => ({ k: between(rnd, 1, 1.5, 2), W: between(rnd, 3, 6, 1) }),
      // The load must not be held at a current of the list, or a student who only looks at the nearest row would be right. k gives way, because a teacher may have set W.
      settle(h) { const ks = Array.from({ length: 51 }, (_, i) => Number((1 + i / 100).toFixed(2))).filter(k => PULLS.every(I => Math.abs(Math.log(Math.sqrt(h.W / k) / I)) >= 0.068)); return { ...h, k: ks.reduce((a, k) => (Math.abs(k - h.k) < Math.abs(a - h.k) ? k : a), ks[0]) }; },
      setup: h => bench({ kind: 'pull', k: h.k, I: PULLS[0] }),
      point: o => ({ x: o.x * o.x, y: o.r[0] }), range: () => ({ x0: 0, x: 7, y0: 0, y: 12, xl: 'I² (A²)', yl: 'F (N)' }),
      answers: h => [{ id: 'hold', value: Math.sqrt(h.W / h.k), unit: 'A', digits: 2, from: (L, g) => Math.sqrt(g.W / L.m) }], guess: () => 18, unit: 'N'
    },
    force: {
      kind: 'force', field: 'I', list: AMPS, need: 5, right: 0, cfg: 'rule', graph: 'zero', tol: [5, 10], read: 0.0051,
      make: rnd => ({ B: between(rnd, 60, 140, 0), L: between(rnd, 4, 6, 1) }),
      setup: h => bench({ kind: 'force', B: h.B, L: h.L, I: AMPS[0] }),
      point: (o, h) => ({ x: o.x * h.L / 100, y: K.G * o.r[0] }), range: rows => ({ x0: 0, x: 0.35, y0: 0, y: tall(rows.map(o => 1.1 * K.G * o.r[0]), [20, 30, 40]), xl: 'I × L (A m)', yl: 'F (mN)' }),
      answers: h => [{ id: 'B', value: h.B, unit: 'mT', digits: 0, from: L => L.m }], guess: () => 12, unit: 'mN'
    },
    push: {
      kind: 'push', field: 'v', list: SPEEDS, need: 5, right: 2, cfg: 'volt', graph: 'zero', tol: [6, 12], read: 0.011,
      make: rnd => ({ N: 10 * Math.round(between(rnd, 25, 60, 1)), zero: between(rnd, 0.02, 0.06, 2) }),
      setup: h => bench({ kind: 'push', N: h.N, zero: h.zero, v: SPEEDS[0] }),
      point: (o, h) => ({ x: o.x, y: o.r[0] - h.zero }), range: rows => ({ x0: 0, x: 0.6, y0: 0, y: tall(rows.map(o => 1.1 * o.r[0]), [0.3, 0.4, 0.5, 0.6]), xl: 'v (m/s)', yl: 'E (V)' }),
      answers: h => [{ id: 'N', value: h.N, unit: '', digits: 0, from: L => L.m / K.EACH }], guess: () => 60, unit: 'mV'
    },
    choke: {
      kind: 'choke', field: 'V', list: VOLTS, need: 5, right: 1, cfg: 'hertz', graph: 'zero', lines: 2, tol: [7, 14], read: 0.011,
      make: rnd => ({ R: between(rnd, 9, 14, 1), mH: between(rnd, 50, 80, 0), f: pick(() => between(rnd, 44, 60, 0), f => Math.abs(f - 50) >= 3) }),   // R so large that Z alone does not give L, and never the usual 50 Hz
      setup: h => bench({ kind: 'choke', R: h.R, mH: h.mH, f: h.f, V: VOLTS[0] }),
      truth: s => ['dc', 'ac'].map(supply => K.current({ ...s, supply })),
      point: o => o.r.map(I => ({ x: I, y: o.x })), range: () => ({ x0: 0, x: 1.4, y0: 0, y: 12, xl: 'I (A)', yl: 'V (V)' }),
      answers: h => [{ id: 'R', value: h.R, unit: 'Ω', digits: 1, from: L => L.m }, { id: 'Z', value: K.impede({ ...h, supply: 'ac' }), unit: 'Ω', digits: 1, from: L => L.m2 }, { id: 'mH', value: h.mH, unit: 'mH', digits: 0, from: (L, g) => henry(L.m, L.m2, g.f), own: (r, g) => henry(r.R, r.Z, g.f) }], guess: () => 5, unit: 'Ω'
    },
    charge: {
      kind: 'scope', need: 5, right: 2, cfg: 'angle', graph: 'none', read: 0,
      make(rnd) { for (;;) { const h = Object.fromEntries(BALLS.map(b => [b, one(rnd, CHARGES)])); if (new Set(Object.values(h)).size === 3) return { ...h, leaf: between(rnd, 30, 40, 0) }; } },
      setup: h => bench({ kind: 'scope', name: 'P', ball: h.P, Q: -h.leaf / K.OPEN }),
      truth: s => [saw(s)], range: () => null,
      answers: h => BALLS.map(b => ({ id: b, value: h[b], list: CHARGES })), guess: () => 4, unit: ''
    }
  };
  function henry(R, Z, f) { return Math.sqrt(Math.max(0, Z * Z - R * R)) / (2 * Math.PI * f) * 1000; }   // mH
  function tall(list, sizes) { const top = Math.max(0, ...list); return sizes.find(v => v >= top) || sizes[sizes.length - 1] * 1.4; }
  // What the leaf does when the ball comes near
  function saw(s) { const a = K.leaf({ ...s, near: false }), b = K.leaf({ ...s, near: true }); return b > a + 1 ? 'rises' : b < a - 1 ? 'falls' : 'same'; }
  const truth = (id, s) => (PRACTICALS[id].truth || (q => [shown(q)]))(s);

  // The points of the n-th line
  const points = (id, rows, h, n = 0) => rows.map(o => [].concat(PRACTICALS[id].point(o, h))[n]);
  // The top of a smooth line through the dots: a parabola through the highest dot and its neighbours
  function top(p) {
    const i = Math.max(1, Math.min(p.length - 2, p.reduce((a, q, n) => (q[1] > p[a][1] ? n : a), 0))), [a, b, c] = [p[i - 1], p[i], p[i + 1]]; if (!a || !b || !c) return NaN;
    const s = (b[1] - a[1]) / (b[0] - a[0]), q = ((c[1] - b[1]) / (c[0] - b[0]) - s) / (c[0] - a[0]); if (!(q < 0)) return b[1]; const x = (a[0] + b[0]) / 2 - s / (2 * q); return a[1] + s * (x - a[0]) + q * (x - a[0]) * (x - b[0]);
  }
  const dots = (rows, h) => [K.firstDot(h.high), ...rows.map(o => o.p)];
  // The best that can be drawn from the readings, and what the student's rings say, both in the form that from() takes
  function best(id, rows, h) { const p = PRACTICALS[id]; if (p.graph === 'map') return { y: top(dots(rows, h)) }; return { m: K.fitZero(points(id, rows, h)), m2: p.lines ? K.fitZero(points(id, rows, h, 1)) : null }; }
  const drawn = (id, rings) => (PRACTICALS[id].graph === 'map' ? { y: rings[0].y } : { m: rings[0].y / rings[0].x, m2: rings[1] ? rings[1].y / rings[1].x : null });
  /* Where the student's rings start: so far from every possible answer that a ring nobody has moved is never marked as good.
     a: the axes of the graph */
  const start = (id, a) => (PRACTICALS[id].graph === 'map' ? [{ x: 0, y: 1.5 }] : [{ x: a.x * 0.75, y: a.y * 0.1 }, { x: a.x * 0.95, y: a.y * 0.25 }].slice(0, PRACTICALS[id].lines || 1));

  /* Which of the student's rings lie away from the readings? None when the drawing is close enough. A line may be at most 8% of the height of the graph from the best one, at the first and
     the last point, and so may the ring on top of the field line. The answer from the drawing must also be at least fair, beside the true one or the one
     from the best line. A drawing within 2% of the height is always close enough: a finger hardly lays it better. */
  const CLOSE = 0.08, FINE = 0.02;
  function away(id, h, rows, rings) {
    const p = PRACTICALS[id], a = p.range(rows, h), L = drawn(id, rings), b = best(id, rows, h);
    const gap = (m, w, line) => { const xs = points(id, rows, h, line).map(q => q.x); return Math.max(...[Math.min(...xs), Math.max(...xs)].map(x => Math.abs((m - w) * x))); };
    const gaps = p.graph === 'map' ? [Math.abs(L.y - b.y)] : [gap(L.m, b.m, 0), ...(p.lines ? [gap(L.m2, b.m2, 1)] : [])];
    const far = l => p.answers(h).some(q => q.from && [q.value, q.from(b, h)].every(v => !(Math.abs(q.from(l, h) / v - 1) <= p.tol[1] / 100)));
    // With two lines, each is tried beside the best other one, then both together
    const each = p.lines ? [far({ ...b, m: L.m }), far({ ...b, m2: L.m2 })] : [far(L)], both = !each.includes(true) && far(L);
    return gaps.flatMap((g, i) => (g <= (each[i] || both ? FINE : CLOSE) * (a.y - a.y0) ? [] : [i]));
  }

  // Is x the value v, rounded to two figures?
  const short = (x, v) => { const u = 10 ** (Math.floor(Math.log10(v)) - 1); return Math.abs(x / u - Math.round(x / u)) < 1e-6 && Math.abs(x - v) <= 0.55 * u; };
  // How many figures were typed? 1.30 has three. The zeros at the end of 1100 do not count: it may be a rounded 1127
  const figures = text => { const s = String(text).split(/e/i)[0], d = s.replace(/\D/g, '').replace(/^0+/, ''); return (/[.,]/.test(s) ? d : d.replace(/0+$/, '')).length; };
  /* The mark. result: the answers by id. wrote: the readings that are not what the scale showed, as [row, column]. math: the answers that
     follow neither from the student's drawing nor from the best one. wrong: the answers that were chosen wrongly. bare: the balls that are named
     rightly, but that no row proves. off: the rings that do not lie close to the readings. A right answer is "good" only when all five
     lists are empty. coarse: the answers that only the rounding to two figures took out of "good". */
  function mark(id, h, rows, rings, result, typed = {}) {
    const brief = (a, v) => short(result[a.id], v) && !(parseFloat(typed[a.id]) === result[a.id] && figures(typed[a.id]) > 2);   // 1.30 is not rounded to two figures, 1.3 is
    const exact = (a, v) => Number(Number(v).toPrecision(3)) === result[a.id];   // 330 for 330.3 is right to three figures
    const p = PRACTICALS[id], list = p.answers(h), wrong = list.filter(a => a.list && result[a.id] !== a.value).map(a => a.id), num = list.filter(a => !a.list), errors = list.map(a => (a.list ? null : (result[a.id] / a.value - 1) * 100)), worst = Math.max(0, ...errors.map(Math.abs));
    if (id === 'charge') {
      const wrote = rows.flatMap((o, i) => (o.r[0] === o.truth[0] ? [] : [[i, 0]])), bare = list.filter(a => a.value === result[a.id] && !proved(rows, a.id, a.value)).map(a => a.id);
      return { errors, wrote, math: [], coarse: [], wrong, bare, off: [], level: wrong.length ? 'poor' : wrote.length || bare.length ? 'fair' : 'good' };
    }
    const from = [drawn(id, rings), best(id, rows, h)], wrote = rows.flatMap((o, i) => o.r.map((v, n) => [i, n])).filter(([i, n]) => Math.abs(id === 'map' ? rows[i].r[n] : rows[i].r[n] - rows[i].truth[n]) > p.read);
    const close = (a, v) => v > 0 && (Math.abs(result[a.id] - v) <= 0.03 * v + 0.5 * 10 ** -a.digits || brief(a, v)), math = num.filter(a => !from.some(L => close(a, a.from(L, h))) && !(a.own && close(a, a.own(result, h)))).map(a => a.id);
    // A line that rightly passes a misread point by is no mistake: the point is named, and the line may fit the other readings.
    const rest = p.point ? rows.filter((o, i) => !wrote.some(w => w[0] === i)) : [], still = rest.length ? away(id, h, rest, rings) : null, off = away(id, h, rows, rings).filter(i => !still || still.includes(i));
    const coarse = num.filter(a => Math.abs(result[a.id] / a.value - 1) * 100 > p.tol[0] && !from.some(L => exact(a, a.from(L, h))) && from.some(L => { const v = a.from(L, h); return v > 0 && brief(a, v) && Math.abs(v / a.value - 1) * 100 <= p.tol[0]; })).map(a => a.id);
    return { errors, wrote, math, coarse, wrong, bare: [], off, level: wrong.length || worst > p.tol[1] ? 'poor' : worst > p.tol[0] || wrote.length || math.length || off.length ? 'fair' : 'good' };
  }
  // Only a leaf that rises proves a charge. A leaf that falls for both charges of the electroscope proves that there is none.
  function proved(rows, ball, value) { const saw = known => rows.filter(o => o.x === ball && o.known === known && o.r[0] === o.truth[0]).map(o => o.r[0]); return value === 'none' ? saw('pos').includes('falls') && saw('neg').includes('falls') : saw(value).includes('rises'); }

  // Can the next step be opened? Null when it can, otherwise the key of what is missing. s: the bench
  const LEAST = 3;
  function missing(id, rows, s) {
    if (id === 'map') return rows.length && K.home({ dots: [rows[rows.length - 1].p] }) ? null : 'toastLine';
    if (id === 'charge') return BALLS.every(b => rows.some(o => o.x === b)) ? null : 'toastBalls';
    return rows.length < LEAST ? 'toastMore' : null;
  }
  // Has the bench been worked properly, so that its scale can be read? Null when it has, otherwise the key of what to do.
  const unready = s => (['pull', 'push'].includes(s.kind) ? (s.phase === 'stopped' ? null : 'toastRun') : s.kind === 'scope' ? (s.near ? null : 'toastNear') : null);
  // Is the set-up right? Null when it is, otherwise the key of what to fix. `read` is the value the student typed.
  const setupValue = (id, h) => ({ map: () => Number(K.firstDot(h.high)[1].toFixed(2)), wire: () => h.far, pull: () => h.W, force: () => h.L, push: () => h.zero, choke: () => h.f, charge: () => h.leaf })[id]();
  const NEAR = { rule: 0.11, newton: 0.11, volt: 0.0051, hertz: 0.6, angle: 1.1 };
  const check = (id, h, read) => (!(read >= 0) ? 'chkEmpty' : Math.abs(read - setupValue(id, h)) <= NEAR[PRACTICALS[id].cfg] + 1e-9 ? null : 'chkScale');

  const api = { PRACTICALS, AMPS, PULLS, SPEEDS, VOLTS, BALLS, SAYS, CHARGES, KNOWN, LEAST, bench, shown, truth, saw, points, dots, top, best, drawn, start, away, mark, proved, missing, unready, setupValue, check };
  root.MagnetPracticals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
