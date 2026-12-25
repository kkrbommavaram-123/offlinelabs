/* The three practicals: hidden values, set-ups, checks and answers. No page code and no text: messages are returned as keys of strings.json. */
(function (root) {
  const K = root.DensityKernel || require('./kernel.js');
  const between = (rnd, a, b, d) => Number((a + rnd() * (b - a)).toFixed(d)), half = (rnd, a, b) => Math.round(2 * (a + rnd() * (b - a))) / 2, pick = (make, ok) => { for (;;) { const v = make(); if (ok(v)) return v; } };
  const KINDS = ['liquid', 'solid', 'ball'];

  /* What is on the bench. liquid: V in a cylinder that weighs empty grams. solid: the sides l, b and h of a block. ball: it falls from H, k: the part of H that it bounces back to.
     noise: the scatter of its five drops, as in kernel.js; tops: how high the drops so far have bounced; n: how many of them are over
     phase: rest, go (the ball is moving) or done;  t: seconds since the first drop. Only the ball needs time. */
  const START = { liquid: { rho: 1, mat: 'water', empty: 82.4, V: 40, phase: 'done' }, solid: { rho: 2.7, mat: 'aluminium', l: 5, b: 4, h: 2, phase: 'done' }, ball: { k: 0.55, mat: 'tennis', H: 100, noise: null, tops: [], n: 0, phase: 'rest' } };
  const bench = over => { const kind = over && over.kind || 'liquid'; return Object.assign({ kind, t: 0 }, START[kind], over); };
  const FALL = 1.1;                                                         // seconds for one drop and its bounce
  const chance = rnd => Array.from({ length: K.DROPS }, () => 2 * rnd() - 1);
  function begin(s, rnd = Math.random) { if (s.kind !== 'ball') return; s.tops = K.tops(s.k, s.H, s.noise || chance(rnd)); s.n = 0; s.t = 0; s.phase = 'go'; }
  function step(s, dt) { if (s.phase !== 'go') return; s.t += dt; s.n = Math.min(K.DROPS, Math.floor(s.t / FALL + 1e-9)); if (s.n >= K.DROPS) s.phase = 'done'; }
  const reset = s => (s.kind === 'ball' ? Object.assign(s, { phase: 'rest', t: 0, n: 0, tops: [] }) : s);
  const finish = s => { if (s.kind === 'ball') { begin(s); step(s, 1e3); } return s; };   // all at once, for the tests

  // What the student writes down, in this order. For the ball it is worked out from the five tops.
  const reads = s => (s.kind === 'liquid' ? [s.V, K.mass(s)] : s.kind === 'solid' ? [s.l, s.b, s.h, K.mass(s)] : [K.mean(s.tops), K.half(s.tops)]);

  /* list: what the student changes from row to row. need: readings asked for. tol: percent errors for "good" and "fair" of each answer. hand: how far a careful hand may be off besides, because the rings are moved by hand. sum: room for slopes that were rounded. near: how far an answer may be from what the lines give, in place of 3%. one: it may be rounded to a single digit, as an uncertainty often is. cfg: the scale that is read in the set-up.
     read: how far each reading may be from the truth before the lab speaks up. digits: of each reading. names: their signs. point(o): the place of a row on the graph, with d for its bar.
     rings: 1 for a line through zero, 2 for a line with any start, 'bars' for two lines through zero that still pass through every bar */
  const HEIGHTS = [40, 60, 80, 100, 120], ACROSS = 6, HIGH = 8, SCALES = [5, 10, 20, 50];   // the paper is 6 large squares wide and 8 high
  const PRACTICALS = {
    liquid: {
      kind: 'liquid', list: [0, 1, 2, 3, 4, 5], need: 5, right: 1, cfg: 'curve', tol: [[3, 6]], read: [0.6, 0.06], digits: [1, 1], names: ['V', 'm'], unit: ['cm³', 'g'], rings: 2,
      // Never close to 1: V ÷ m would be as good as m ÷ V, and the density of water a lucky guess
      make: rnd => ({ rho: pick(() => between(rnd, 0.79, 1.26, 2), v => Math.abs(v - 1) >= 0.0799), empty: between(rnd, 60, 110, 1), fill: [[18, 24], [35, 41], [52, 58], [69, 75], [86, 94]].map(([a, b]) => half(rnd, a, b)), show: half(rnd, 32, 68) }),
      setup: h => bench({ kind: 'liquid', rho: h.rho, mat: 'secret', empty: h.empty, V: 0 }),
      point: o => ({ x: o.r[0], y: o.r[1] }), range: rows => ({ x: 100, ...tight(rows.map(o => o.r[1]), 20), xl: 'V (cm³)', yl: 'm (g)' }),
      answers: h => [{ id: 'rho', value: h.rho, unit: 'g/cm³', digits: 2, from: L => L.m }], guess: () => 0.8, said: 'g/cm³'
    },
    solid: {
      kind: 'solid', list: [1, 2, 3, 4, 5], need: 4, right: 2, cfg: 'ruler', tol: [[4, 8]], read: [0.11, 0.11, 0.11, 0.06], digits: [1, 1, 1, 1], names: ['l', 'b', 'h', 'm'], unit: ['cm', 'cm', 'cm', 'g'], rings: 1,
      make: rnd => ({ rho: pick(() => Number((0.05 * between(rnd, 10, 58, 0)).toFixed(2)), v => Math.abs(v - 1) >= 0.0799), sides: [[3, 2, 2], [4, 3, 2.2], [5, 3, 3], [5.4, 4, 3], [6, 4.4, 3.2]].map(q => q.map(v => between(rnd, v, v + 0.8, 1))), at: between(rnd, 1, 2, 1), show: between(rnd, 2.4, 4.2, 1) }),
      setup: h => bench({ kind: 'solid', rho: h.rho, mat: 'secret', ...sides(h, 1) }),
      point: o => ({ x: o.r[0] * o.r[1] * o.r[2], y: o.r[3] }), range: (rows, pts) => ({ x: tall(pts.map(q => q.x), [40, 60, 80, 100, 120, 140]), y: tall(pts.map(q => q.y), [40, 60, 80, 100, 150, 200, 250, 300, 350, 400]), xl: 'V (cm³)', yl: 'm (g)' }),
      answers: h => [{ id: 'dens', value: h.rho, unit: 'g/cm³', digits: 2, from: L => L.m }], guess: () => 48, said: 'g'
    },
    /* The answers follow from two lines: k is half-way between their slopes and dk is half of the gap. fits: can the ball be the one with the value c?
       c is chosen well inside or well outside of k ± dk, whatever the scatter was. */
    bars: {
      kind: 'ball', list: HEIGHTS, need: 5, right: 2, cfg: 'five', tol: [[5, 10], [20, 40]], read: [0.11, 0.06], digits: [1, 1], names: ['h', 'Δh'], unit: ['cm', 'cm'], rings: 'bars',
      make: rnd => { const noise = scatter(rnd), first = Array.from({ length: K.DROPS }, () => between(rnd, -4, 4, 0)), side = rnd() < 0.5 ? -1 : 1, inside = rnd() < 0.5; first[0] = -4; first[3] = between(rnd, 1, 4, 0); return { k: between(rnd, 0.5, 0.8, 2), noise, first: first.map(v => 38 + v), far: side * (inside ? 0.3 : 2.6) }; },
      setup: h => bench({ kind: 'ball', k: h.k, mat: 'secret', H: HEIGHTS[0], noise: h.noise[0] }),
      point: o => ({ x: o.x, y: o.r[0], d: o.r[1] }), range: (rows, pts, by) => ({ x: 120, y: HIGH * by, sx: 20, sy: by, xl: 'H (cm)', yl: 'h (cm)' }),
      answers: (h, rows) => { const T = K.limits(whole(h)), own = rows && rows.length ? K.limits(rows.map(o => ({ x: o.x, y: o.truth[0], d: o.truth[1] }))) : T; return [{ id: 'k', value: h.k, unit: '', digits: 2, near: 0.011, from: L => (L.steep + L.flat) / 2 }, { id: 'dk', value: (own.steep - own.flat) / 2, unit: '', digits: 3, hand: 0.006, sum: 0.001, one: true, from: L => (L.steep - L.flat) / 2, best: true }, { id: 'fits', value: Math.abs(claim(h) - (own.steep + own.flat) / 2) <= (own.steep - own.flat) / 2 ? 'yes' : 'no', list: ['yes', 'no'] }]; },
      guess: () => 3, said: 'cm'
    }
  };
  const sides = (h, n) => { const [l, b, H] = h.sides[n - 1]; return { l, b, h: H }; };
  // Scatter in which the straight line of the ball passes through the bar with room to spare, also after rounding to whole cm
  function calm(rnd) { for (;;) { const q = chance(rnd); if (K.half(q) >= 0.6 && Math.abs(K.mean(q)) * K.SCATTER <= K.half(q) * K.SCATTER - 1.05) return q; } }
  // The scatter of all heights. The two lines must lie so far apart that moving a ring by hand does not decide the result, and about evenly around the true one.
  function scatter(rnd) { for (;;) { const all = HEIGHTS.map(() => calm(rnd)), L = K.limits(all.map((q, i) => ({ x: HEIGHTS[i], y: K.SCATTER * K.mean(q), d: K.SCATTER * K.half(q) }))); if (L.steep - L.flat >= 0.048 && Math.abs(L.steep + L.flat) <= 0.028) return all; } }
  const whole = h => HEIGHTS.map((x, i) => { const q = K.tops(h.k, x, h.noise[i]); return { x, y: K.mean(q), d: K.half(q) }; });   // the graph that every reading of this ball gives
  const claim = h => { const L = K.limits(whole(h)); return Number(((L.steep + L.flat) / 2 + h.far * (L.steep - L.flat) / 2).toFixed(2)); };
  function tall(list, sizes) { const top = 1.02 * Math.max(0, ...list); return sizes.find(v => v >= top) || Number((top * 1.1).toPrecision(2)); }
  // A scale that begins near the lowest reading, in whole steps
  function tight(list, by) { const lo = Math.floor(Math.min(...list, 1e4) / by) * by, hi = Math.ceil(Math.max(...list, 0) / by + 0.1) * by; return list.length ? { y0: Math.max(0, lo), y: Math.max(hi, lo + 3 * by) } : { y: 200 }; }
  // Puts a value of the list on the bench
  function choose(id, s, x, h) { if (id === 'liquid') s.V = x ? h.fill[x - 1] : 0; else if (id === 'solid') Object.assign(s, sides(h, x)); else { reset(s); s.H = x; s.noise = h.noise[HEIGHTS.indexOf(x)]; } }

  // A row of the table. x: what was chosen; r: the readings that were typed; truth: what the lab showed; tops: the five bounces
  const row = (id, s, x, r) => ({ x, r: r || reads(s), truth: reads(s), ...(id === 'bars' ? { tops: s.tops.slice() } : {}) });
  const points = (id, rows) => rows.map(o => PRACTICALS[id].point(o));
  const axes = (id, rows, by) => ({ x0: 0, y0: 0, ...PRACTICALS[id].range(rows, points(id, rows), by) });
  const best = (id, rows) => { const p = points(id, rows), n = PRACTICALS[id].rings; return n === 'bars' ? K.limits(p) : (n === 1 ? K.fitZero : K.fit)(p); };
  // The student's line, or the two lines, from the rings
  function drawn(id, L) {
    const n = PRACTICALS[id].rings, m = q => q.y / q.x; if (n === 'bars') return { steep: Math.max(m(L[0]), m(L[1])), flat: Math.min(m(L[0]), m(L[1])) };
    if (n === 1) return { m: m(L[0]), c: 0 }; const k = (L[1].y - L[0].y) / (L[1].x - L[0].x); return { m: k, c: L[0].y - k * L[0].x };
  }
  // Where the rings start: so far from every possible answer that lines nobody has moved are never marked as good. a: the axes
  const start = (id, a) => { const at = (x, y) => ({ x: a.x * x, y: a.y0 + (a.y - a.y0) * y }), n = PRACTICALS[id].rings; return n === 'bars' ? [at(0.5, 0.93), at(0.92, 0.07)] : n === 1 ? [at(0.75, 0.1)] : [at(0.2, 0.9), at(0.8, 0.9)]; };

  /* Does the student's line lie away from the readings? It may be at most 8% of the height of the graph from the best one, at the first and the last point. The two lines of the error bars are checked in mark(), by the bars that they miss and by the gap between them.
     The answer that the line gives must also be at least "fair", beside the true one or that of the best line through all the readings.
     A line within 2% of that height is always close enough (FINE): a finger on a small phone hardly lays it better.
     Without these rules, work with rings that nobody has moved would be "good" when the answer is worked out from the readings.
     One reading may be a slip that the student rightly passed by, so a line close to the best one through the others is close enough, but its answer is still compared as above. */
  const FINE = 0.02, CLOSE = 0.08;
  function away(id, rows, h, rings) {
    if (PRACTICALS[id].rings === 'bars') return false; const a = axes(id, rows), L = drawn(id, rings), whole = best(id, rows);
    const far = PRACTICALS[id].answers(h).some((q, i) => [q.value, q.from(whole)].every(v => !(Math.abs(q.from(L) / v - 1) <= PRACTICALS[id].tol[i][1] / 100)));
    const off = list => {
      const xs = points(id, list).map(q => q.x), b = best(id, list);
      return !([Math.min(...xs), Math.max(...xs)].every(x => Math.abs(L.c + L.m * x - b.c - b.m * x) <= (far ? FINE : CLOSE) * (a.y - a.y0)));
    };
    return off(rows) && !(rows.length > LEAST && rows.some(o => !off(rows.filter(q => q !== o))));
  }

  // The scale up the side of the paper: null when it is right, otherwise what is wrong with it. Every bar must fit, and the bars must use more than half of the paper.
  function paper(rows, by) { const top = Math.max(...rows.map(o => o.r[0] + o.r[1])), low = SCALES.find(v => v * HIGH >= top); return by == null ? 'chkScaleNone' : by * HIGH < top ? 'chkScaleSmall' : by > (low || SCALES[SCALES.length - 1]) ? 'chkScaleBig' : null; }
  // The bars that a line misses. slack: as much as a careful hand may be beside them
  const misses = (rows, m, slack) => points('bars', rows).filter(q => Math.abs(m * q.x - q.y) > q.d + slack).map(q => q.x);

  // Is x the value v, rounded to two digits, or to n digits?
  const short = (x, v, n = 2) => { const u = 10 ** (Math.floor(Math.log10(v)) - n + 1); return Math.abs(x / u - Math.round(x / u)) < 1e-6 && Math.abs(x - v) <= 0.55 * u; };

  const rounded = (q, x, v) => short(x, v) || (!!q.one && short(x, v, 1));

  /* The mark. swap: the rows in which two readings stand in each other's place. wrote: the other readings that are not what the lab showed, as [row, place].
     wide: the rows with the whole spread in place of half of it. math: the answers that follow neither from the student's line nor from the best one. choice: the answer from a list is wrong.
     single: the slope of one line was given as k. bias: how far the lengths are off on average, when they are all off to one side.
     off: the student's line lies away from the readings. missed: the bars that each of the two lines misses, as [which line, height]. gap: the two lines lie so close together that the Δk between them is not even fair. "Good" needs all lists to be empty. */
  function mark(id, h, rows, rings, result, a) {
    const p = PRACTICALS[id], list = p.answers(h, rows), plain = list.filter(q => !q.list), errors = list.map(q => (q.list ? null : (result[q.id] / q.value - 1) * 100));
    const off = (o, i, j = i) => Math.abs(o.r[i] - o.truth[j]) > p.read[j], swap = [], wrote = [], wide = [];
    rows.forEach((o, n) => {
      const bad = o.r.map((_, i) => i).filter(i => off(o, i)), pair = id !== 'solid' && bad.length === 2 && !off(o, bad[0], bad[1]) && !off(o, bad[1], bad[0]);
      if (pair) swap.push([n, ...bad]); else bad.forEach(i => (id === 'bars' && i === 1 && Math.abs(o.r[1] - 2 * o.truth[1]) <= p.read[1] ? wide.push(n) : wrote.push([n, i])));
    });
    const own = drawn(id, rings), from = [own, best(id, rows)], math = plain.filter(q => !from.some(L => { const v = q.from(L); return v > 0 && (Math.abs(result[q.id] - v) <= (q.near || 0.03 * v + 0.5 * 10 ** -q.digits + (q.sum || 0)) || rounded(q, result[q.id], v)); })).map(q => q.id);
    const missed = []; let gap = false, choice = false, single = false, bias = 0;
    if (id === 'solid') { const all = rows.flatMap(o => [0, 1, 2].filter(i => !off(o, i)).map(i => o.r[i] - o.truth[i])), mean = all.reduce((s, v) => s + v, 0) / (all.length || 1); if (Math.abs(mean) >= 0.06) bias = mean; }
    if (id === 'bars') {
      if (math.includes('k') && [own.steep, own.flat].some(m => Math.abs(result.k - m) <= 0.0055)) { single = true; math.splice(math.indexOf('k'), 1); }
      const slack = 0.008 * (a ? a.y : 160); [own.steep, own.flat].forEach((m, i) => misses(rows, m, slack).forEach(x => missed.push([i, x])));
      const q = list[1], b = q.from(best(id, rows)); gap = b > 0 && [q.value, b].every(v => q.from(own) < Math.max(0.2 * v, v * (1 - p.tol[1][1] / 100) - 2 * q.hand));
      const c = claim(h), k = result.k, d = result.dk, right = list[2].value, mine = k > 0 && d > 0 ? Math.abs(c - k) <= d + 1e-9 ? 'yes' : 'no' : right; choice = result.fits !== right && result.fits !== mine;
    }
    // An answer rounded to two digits counts as the number that it was rounded from: 1.3 for 1.26 is not 3% wrong
    const exact = list.map((q, i) => { if (q.list) return null; const v = from.map(L => q.from(L)).find(x => x > 0 && rounded(q, result[q.id], x)); return v ? Math.min(Math.abs(errors[i]), Math.abs(v / q.value - 1) * 100) : errors[i]; });
    const within = n => exact.every((e, i) => e == null || Math.abs(e) <= p.tol[i][n] + 100 * (n + 1) * (list[i].hand || 0) / list[i].value), far = away(id, rows, h, rings), clean = !far && !gap && !swap.length && !wrote.length && !wide.length && !math.length && !missed.length && !choice && !single;
    return { errors, swap, wrote, wide, math, missed, gap, choice, single, bias, off: far, level: !within(1) ? 'poor' : !within(0) || !clean ? 'fair' : 'good' };
  }

  // Can the graph be opened? Null when it can, otherwise the key of what is missing
  const LEAST = 3, missing = rows => (rows.length < LEAST ? 'toastMore' : null);
  // Can a reading be taken? Null when it can, otherwise the key of what is in the way
  const unready = s => (s.phase === 'rest' ? 'toastRun' : s.phase === 'go' ? 'toastWait' : null);

  // Is the set-up right? setupValue: what the student has to type; check: null when it is right, otherwise the key of what to fix
  const setupValue = (id, h) => (id === 'liquid' ? h.show : id === 'solid' ? h.show : K.half(h.first));
  function check(id, h, read) {
    const v = setupValue(id, h); if (!(read >= 0)) return 'chkEmpty';
    if (id === 'liquid') return Math.abs(read - v) <= 0.6 ? null : read > v && read <= v + K.CURVE + 0.6 ? 'chkCurve' : 'chkLines';
    if (id === 'solid') return Math.abs(read - v) <= 0.11 ? null : Math.abs(read - v - h.at) <= 0.11 ? 'chkZero' : 'chkSmall';
    return Math.abs(read - v) <= 0.06 ? null : Math.abs(read - 2 * v) <= 0.06 ? 'chkWhole' : 'chkHalf';
  }

  const api = { PRACTICALS, KINDS, LEAST, HEIGHTS, SCALES, ACROSS, HIGH, FALL, bench, chance, begin, step, reset, finish, reads, choose, row, points, axes, best, drawn, start, away, paper, misses, mark, missing, unready, setupValue, check, claim, whole };
  root.DensityPracticals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
