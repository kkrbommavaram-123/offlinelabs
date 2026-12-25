/* The six practicals: hidden values, set-ups, checks and answers. No page code and no text: messages are returned as keys of strings.json. */
(function (root) {
  const K = root.ForceKernel || require('./kernel.js');
  const between = (rnd, a, b, d) => Number((a + rnd() * (b - a)).toFixed(d));
  const pick = (make, ok) => { let v = make(); for (let n = 0; n < 50 && !ok(v); n++) v = make(); return v; };
  const ARMS = [10, 15, 20, 25, 30], HOLES = [1, 2, 3, 4, 5], PUT = [0, 1, 2, 3, 4, 5], ANGLES = [10, 15, 20, 25, 30, 35, 40], COUNTS = [0, 1, 2, 3, 4, 5];
  /* The loads P and Q of the knot. The practical uses the last five: √(P² + Q²) is above every hidden weight there, so an answer without the angle is never right.
     The first five were used until December 2026. They stay, because saved work names its loads by their place in this list. */
  const PAIRS = [[2.5, 2.5], [2, 3], [3, 3], [3, 3.5], [4, 4], [3, 3.5], [3.5, 3.5], [3.5, 4], [4, 4], [4.5, 4.5]], LOADS = [5, 6, 7, 8, 9];
  // The balancing point of a rule: 1.5 to 2.2 cm from the middle, so that a student who measures from 50 cm gets another answer
  const lopsided = rnd => { const d = between(rnd, -0.7, 0.7, 1); return Number((50 + (d < 0 ? d - 1.5 : d + 1.5)).toFixed(1)); };
  const none = () => K.WEIGHTS.map(() => false);

  /* What is on the bench. kind: lever, card, knot, block, slope or beam; the other names are explained in kernel.js.
     X: the mass on the left is hidden. pair: number of a pair of loads in PAIRS. plain: the surface is covered, so that it cannot be told by its look.
     time: seconds since the pull began. phase: ready, running, stopped */
  const bench = over => Object.assign({ kind: 'lever', load: 100, arm: 20, eff: 100, pos: 80, cog: 50, shape: 'triangle', hole: 1, P: 3, Q: 3, S: 4, pair: null, base: 'wood', block: 2, put: 0, plain: false, phase: 'ready', time: 0, W: 5, angle: 20, box: 20, ball: 'glass', n: 0, used: none(), rest: 10 }, over);
  const setPair = s => { if (s.pair != null) [s.P, s.Q] = PAIRS[s.pair]; return s; };
  // What the scale shows once the bench is worked properly
  const reading = s => ({ lever: K.needs, card: K.plumb, knot: q => K.between(setPair({ ...q })), block: K.limit, slope: K.along, beam: q => Number(K.inPan(q).toFixed(1)) }[s.kind](s));

  /* field: what the student changes from row to row, and list: the values. need: readings asked for. tol: percent errors for "good" and "fair".
     graph: zero (a line through zero), up (a free line; its first end slides on the upright axis), card (one ring on a drawing of the card)
     or arms (a drawing to scale for each reading, with a ring for the far corner).
     point(row, h): its place on a line graph. from(line, h): the answer that the drawing gives.
     read: how far a reading may be from the scale before the lab speaks up */
  const PRACTICALS = {
    lever: {
      kind: 'lever', field: 'arm', list: ARMS, need: 5, right: 2, cfg: 'rule', graph: 'zero', tol: [5, 10], read: 0.25,
      // not near 100 g: there a slope the wrong way up gives nearly the same answer
      make: rnd => ({ X: pick(() => between(rnd, 70, 145, 0), X => Math.abs(X - 100) > 5), cog: lopsided(rnd) }),
      setup: h => bench({ X: true, load: h.X, cog: h.cog, arm: ARMS[0], eff: 100, pos: 80 }),
      point: (o, h) => ({ x: o.x, y: o.r[0] - h.cog }), range: () => ({ x0: 0, x: 35, y0: 0, y: 50, xl: 'a (cm)', yl: 'b (cm)' }),
      answers: h => [{ id: 'X', value: h.X, unit: 'g', digits: 0, from: L => 100 * L.m }], guess: () => 30, unit: 'cm',
      // The answer worked out in the usual ways, with every distance b measured from the mark `at`: from a drawing with the slope m, the best line, the mean of all rows, or one row
      ways: (rows, h, at, m) => { const b = rows.map(o => ({ x: o.x, y: o.r[0] - at })), one = b.map(q => q.y / q.x); return [m + K.fitZero(rows.map(o => ({ x: o.x, y: h.cog - at }))).m, K.fitZero(b).m, mean(one), ...one].map(v => 100 * v); }
    },
    card: {
      kind: 'card', field: 'hole', list: HOLES, need: 3, right: 1, cfg: 'edge', graph: 'card', tol: [5, 10], read: 0.25,
      // x and y differ, so that an answer with both in the wrong places is seen
      make: rnd => { const shape = pick(() => { const w = between(rnd, 13, 15, 1); return [[0, 0], [w, 0], [w, between(rnd, 4, 6, 1)], [between(rnd, 4, 9, 1), between(rnd, 15, 16.5, 1)], [0, between(rnd, 9, 11, 1)]]; }, q => { const c = K.centre(q); return Math.abs(c.x / c.y - 1) > 0.08; }); return { shape, holes: K.drill(shape) }; },
      setup: h => bench({ kind: 'card', shape: { shape: h.shape, holes: h.holes }, hole: 1 }),
      range: (rows, h) => ({ x0: -1, x: h.shape[1][0] + 1, y0: -0.6, y: 17, xl: 'x (cm)', yl: 'y (cm)' }),
      answers: h => { const c = K.centre(h.shape); return [{ id: 'gx', value: c.x, unit: 'cm', digits: 1, from: q => q.x }, { id: 'gy', value: c.y, unit: 'cm', digits: 1, from: q => q.y }]; }, guess: () => 6, unit: 'cm'
    },
    knot: {
      kind: 'knot', field: 'pair', list: LOADS, need: 3, right: 0, cfg: 'angle', graph: 'arms', tol: [5, 10], read: 2.6,
      make: rnd => ({ S: between(rnd, 3.2, 4.4, 2), show: between(rnd, 42, 128, 0) }),
      setup: h => bench({ kind: 'knot', S: h.S, pair: LOADS[0], P: PAIRS[LOADS[0]][0], Q: PAIRS[LOADS[0]][1] }),
      range: () => ({ x0: -3.5, x: 5.2, y0: -0.2, y: 4.4, xl: 'P (N)', yl: '' }),
      answers: h => [{ id: 'S', value: h.S, unit: 'N', digits: 2, from: q => q.R }], guess: () => 5, unit: 'N'
    },
    block: {
      kind: 'block', field: 'put', list: PUT, need: 5, right: 1, cfg: 'balance', graph: 'zero', tol: [6, 12], read: 0.09,
      make: rnd => ({ mu: between(rnd, 0.25, 0.55, 2), block: between(rnd, 1.5, 3, 1) }),
      setup: h => bench({ kind: 'block', mu: h.mu, block: h.block, put: 0 }),
      point: (o, h) => ({ x: o.x + h.block, y: o.r[0] }), range: () => ({ x0: 0, x: 9, y0: 0, y: 5, xl: 'R (N)', yl: 'F (N)' }),
      answers: h => [{ id: 'mu', value: h.mu, unit: '', digits: 2, from: L => L.m }], guess: () => 3, unit: 'N'
    },
    slope: {
      kind: 'slope', field: 'angle', list: ANGLES, need: 5, right: 1, cfg: 'angle', graph: 'zero', tol: [5, 10], read: 0.09,
      make: rnd => ({ W: between(rnd, 3.5, 6.5, 1), show: between(rnd, 11, 43, 0) }),
      setup: h => bench({ kind: 'slope', W: h.W, angle: ANGLES[0] }),
      point: o => ({ x: Math.sin(o.x * K.RAD), y: o.r[0] }), range: () => ({ x0: 0, x: 0.7, y0: 0, y: 5, xl: 'sin θ', yl: 'F (N)' }),
      answers: h => [{ id: 'W', value: h.W, unit: 'N', digits: 1, from: L => L.m }], guess: () => 5, unit: 'N'
    },
    beam: {
      kind: 'beam', field: 'n', list: COUNTS, need: 4, right: 1, cfg: 'pointer', graph: 'up', tol: [7, 14], read: 0.12,
      make: rnd => ({ box: between(rnd, 18, 32, 1), one: between(rnd, 4.5, 8, 1), rest: Math.round(between(rnd, 8, 12, 2) * 2) / 2 }),
      setup: h => bench({ kind: 'beam', box: h.box, one: h.one, rest: h.rest, n: 0 }),
      point: o => ({ x: o.x, y: o.r[0] }), range: rows => ({ x0: 0, x: 5.5, y0: 0, y: Math.max(40, Math.ceil((Math.max(0, ...rows.map(o => o.r[0])) + 2) / 10) * 10), xl: 'n', yl: 'm (g)' }),
      answers: h => [{ id: 'box', value: h.box, unit: 'g', digits: 1, from: L => L.c }, { id: 'one', value: h.one, unit: 'g', digits: 1, from: L => L.m }], guess: () => 36, unit: 'g'
    }
  };

  // The two sides of the drawing for one reading of the knot: P along the lower line, Q at the angle that was read
  const arms = o => { const [P, Q] = PAIRS[o.x], a = o.r[0] * K.RAD; return { p: { x: P, y: 0 }, q: { x: Q * Math.cos(a), y: Q * Math.sin(a) }, far: { x: P + Q * Math.cos(a), y: Q * Math.sin(a) } }; };
  const mean = list => list.reduce((a, v) => a + v, 0) / list.length;
  // The best that can be drawn from the readings, and what the student's rings and lines say, both in the form that from() takes
  function best(id, rows, h) {
    const p = PRACTICALS[id];
    if (p.graph === 'card') return K.meet(rows.map(o => [h.holes[o.x - 1], o.r[0]]));
    if (p.graph === 'arms') return { R: mean(rows.map(o => { const f = arms(o).far; return Math.hypot(f.x, f.y); })) };
    return (p.graph === 'zero' ? K.fitZero : K.fitLine)(rows.map(o => p.point(o, h)));
  }
  function drawn(id, rings) {
    const g = PRACTICALS[id].graph;
    if (g === 'card') return { x: rings[0].x, y: rings[0].y };
    if (g === 'arms') return { R: mean(rings.map(q => Math.hypot(q.x, q.y))) };
    const m = (rings[1].y - rings[0].y) / (rings[1].x - rings[0].x); return { m, c: rings[0].y - m * rings[0].x };
  }

  /* Where the student's rings start: so far from every possible answer that a ring nobody has moved is never marked as good.
     a: the axes of the graph */
  function start(id, a, count) {
    const g = PRACTICALS[id].graph;
    if (g === 'card') return [{ x: a.x * 0.8, y: a.y * 0.75 }];
    if (g === 'arms') return Array.from({ length: count }, () => ({ x: -1, y: 1.5 }));
    return g === 'up' ? [{ x: 0, y: a.y * 0.9 }, { x: a.x * 0.75, y: a.y * 0.9 }] : [{ x: 0, y: 0 }, { x: a.x * 0.75, y: a.y * 0.15 }];
  }
  const FINE = 0.02, CLOSE = 0.08;   // how far the student's drawing may be from the best one, as a part of the height of the graph
  /* Does the student's drawing lie away from the readings? A line is compared at the first and the last point, and each ring with its own right place.
     The answer that the drawing gives must also be at least "fair", beside the best drawing's answer or the true one.
     A line within 2% of that height is always close enough (FINE): a finger on a small phone hardly lays it better.
     One reading may be a slip that the student rightly passed by, so a line close to the best one through the others is close enough. Its answer still counts beside the true one
     or the one through all the readings: no point is left out to make a wrong line right. */
  function away(id, h, rows, rings) {
    const p = PRACTICALS[id], a = p.range(rows, h), L = drawn(id, rings), whole = best(id, rows, h), apart = (q, w) => Math.hypot(q.x - w.x, q.y - w.y);
    const off = list => {
      const b = best(id, list, h), xs = p.point && list.map(o => p.point(o, h).x);
      const far = p.answers(h).some(q => [q.value, q.from(whole, h)].every(v => !(Math.abs(q.from(L, h) / v - 1) <= p.tol[1] / 100)));
      const gaps = p.graph === 'card' ? [apart(rings[0], b)] : p.graph === 'arms' ? rows.map((o, i) => apart(rings[i], arms(o).far)) : [Math.min(...xs), Math.max(...xs)].map(x => Math.abs(L.c + L.m * x - b.c - b.m * x));
      return !(Math.max(...gaps) <= (far ? FINE : CLOSE) * (a.y - a.y0));
    };
    return off(rows) && !(p.point && rows.length > LEAST && rows.some(o => !off(rows.filter(q => q !== o))));
  }
  /* Which rings of the knot lie far from their right place, as places in rows? Those over the wide limit, or, when there are none, those over the narrow one. */
  function astray(id, h, rows, rings) {
    if (PRACTICALS[id].graph !== 'arms') return [];
    const a = PRACTICALS[id].range(rows, h), gaps = rows.map((o, i) => { const f = arms(o).far; return Math.hypot(rings[i].x - f.x, rings[i].y - f.y) / (a.y - a.y0); }), over = k => gaps.flatMap((g, i) => (g <= k ? [] : [i])), wide = over(CLOSE);
    return wide.length ? wide : over(FINE);
  }
  /* The mark. result: the answers by id. wrote: the rows whose reading is not what the scale showed. math: the answers that follow
     neither from the student's drawing nor from the best one. off: the student's drawing does not lie close to the readings.
     A right answer is "good" only when both lists are empty and the drawing lies close. */
  function mark(id, h, rows, rings, result) {
    const p = PRACTICALS[id], from = [drawn(id, rings), best(id, rows, h)], errors = p.answers(h).map(a => (result[a.id] / a.value - 1) * 100), worst = Math.max(...errors.map(Math.abs));
    const wrote = rows.map((o, i) => i).filter(i => Math.abs(rows[i].r[0] - rows[i].truth) > p.read);
    const round = (got, v, a) => got === Number(got.toPrecision(2)) && Math.abs(got - v) <= 0.5 * 10 ** (Math.floor(Math.log10(got)) - 1) + 10 ** -a.digits;   // v rounded to two figures, perhaps after it was rounded to the usual ones
    const close = (got, v, a, part) => v > 0 && (Math.abs(got - v) <= part * v + 0.5 * 10 ** -a.digits || round(got, v, a));
    // Metre rule: does the answer fit distances measured from the middle of the rule, 50 cm, and not from its balancing point?
    const way = at => p.ways(rows, h, at, from[0].m).some(v => close(result.X, v, p.answers(h)[0], 0.01)), middle = !!p.ways && !way(h.cog) && way(50);
    const math = p.answers(h).filter(a => middle || !from.some(L => close(result[a.id], a.from(L, h), a, 0.03))).map(a => a.id);
    const off = away(id, h, rows, rings);
    return { errors, wrote, math, middle, off, level: worst > p.tol[1] ? 'poor' : worst > p.tol[0] || wrote.length || math.length || off ? 'fair' : 'good' };
  }

  // Can the graph be drawn? Null when it can, otherwise the key of what is missing.
  const LEAST = 3, missing = (id, rows) => (rows.length < LEAST ? 'toastMore' : null);
  // Has the bench been worked properly, so that its scale can be read? Null when it has, otherwise the key of what to do.
  const unready = s => (s.kind === 'lever' && !K.isLevel(s) ? 'toastTilt' : s.kind === 'beam' && !K.isEven(s) ? 'toastEven' : s.kind === 'block' && s.phase !== 'stopped' ? 'toastPull' : null);
  // Is the set-up right? Null when it is, otherwise the key of what to fix. `read` is the value the student typed.
  const setupValue = (id, h) => ({ lever: h.cog, card: h.shape && h.shape[1][0], knot: h.show, block: h.block, slope: h.show, beam: h.rest }[id]);
  const NEAR = { lever: 0.11, card: 0.11, knot: 1.1, block: 0.06, slope: 1.1, beam: 0.3 }, FIX = { lever: 'chkRule', card: 'chkRule', knot: 'chkAngle', block: 'chkBalance', slope: 'chkAngle', beam: 'chkPointer' };
  const check = (id, h, read) => (!(read >= 0) ? 'chkEmpty' : Math.abs(read - setupValue(id, h)) <= NEAR[id] + 1e-9 ? null : FIX[id]);

  const api = { PRACTICALS, ARMS, HOLES, PAIRS, PUT, ANGLES, COUNTS, LEAST, none, bench, setPair, reading, arms, best, drawn, start, away, astray, mark, missing, unready, setupValue, check };
  root.ForcePracticals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
