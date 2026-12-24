/* The four pendulum practicals: hidden values, set-ups, checks and answers.
   No DOM and no text: messages are returned as keys of strings.json. */
(function (root) {
  const K = root.PendulumKernel || require('./kernel.js');
  const between = (rnd, a, b, d) => Number((a + rnd() * (b - a)).toFixed(d));
  const LOW = 15, HIGH = 120;   // cm: where the top of the bob can hang

  /* A pendulum on the stand. Lengths in cm, angles in degrees, time in seconds.
     top    reading of the metre scale at the top of the bob; its zero is at the support
     d      diameter of the bob;  shift: how far the zero of the sideways scale is from the resting bob
     phase  rest (hanging), held (pulled aside to `angle`) or swing
     th, om the motion now, in radians;  t: the lab's clock
     watch  on, from (clock at the last start), sum (time before that), and what was swinging when it started */
  const stand = over => Object.assign({ world: 'earth', bob: 'steel', top: 60, d: 2.4, air: true, loss: 0.004, angle: 8, shift: 0, ruler: false,
    phase: 'rest', th: 0, om: 0, t: 0, speed: 1, photo: false, shot: false, watch: { on: false, from: 0, sum: 0, start: null } }, over);
  const lengthOf = s => s.top + s.d / 2;   // support to the centre of the bob
  const systemOf = s => K.system({ g: K.WORLDS[s.world], L: lengthOf(s) / 100, d: s.d / 100, rho: K.BOBS[s.bob], air: s.air, loss: s.loss });
  const massOf = (bob, d) => Number((K.BOBS[bob] * K.volume(d / 100) * 1000).toFixed(1));   // grams, as stamped on the bob
  const watchOf = s => s.watch.sum + (s.watch.on ? s.t - s.watch.from : 0);

  const up = (x, step) => Math.ceil(x / step - 1e-9) * step;
  const tidy = x => { const p = 10 ** Math.floor(Math.log10(x)); return [1, 2, 3, 4, 5, 6, 8, 10].map(m => m * p).find(v => v >= x * 0.999); };
  const G = m => 4 * Math.PI ** 2 / (m * 100);   // slope in s²/cm to g in m/s²
  const square = {   // T² against L
    line: 'slope', cfg: 'vernier', free: ['top'], tol: [5, 10],
    point: (r, d, n) => ({ x: r[0] + d / 2, y: (r[1] / n) ** 2 }),
    start: s => { s.top = 60; }
  };

  // tol: percent errors for "good" and "fair". Counting one swing of 20 wrongly changes T by 5%, which must not pass as good timing.
  const PRACTICALS = {
    second: Object.assign({}, square, {
      need: 6, swings: 20, right: 1,
      make: rnd => ({ d: between(rnd, 1.8, 3, 2) }),
      setup: h => stand({ d: h.d }),
      range: pts => ({ x0: 0, x: 140, y0: 0, y: Math.max(6, up(Math.max(0, ...pts.map(p => p.y)), 1)), xl: 'L (cm)', yl: 'T² (s²)' }),
      answers: () => [
        { id: 'Ls', value: K.WORLDS.earth * 100 / Math.PI ** 2, unit: 'cm', digits: 1, from: L => L.m > 0 && (4 - L.c) / L.m },
        { id: 'g', value: K.WORLDS.earth, unit: 'm/s²', digits: 2, any: true, from: L => L.m > 0 && G(L.m) }],
      guess: () => 2
    }),
    mass: {
      need: 5, swings: 20, right: 2, line: 'level', cfg: 'vernier', free: ['bob'], tol: [2, 6],
      make: rnd => ({ d: between(rnd, 2.2, 3, 2), top: between(rnd, 50, 95, 0) }),
      setup: h => stand({ d: h.d, top: h.top, bob: 'wood' }),
      start: () => {},
      point: (r, d, n) => ({ x: r[0], y: r[1] / n }),
      range: pts => { const y = pts.length ? pts.map(p => p.y) : [1.7]; return { x0: 0, x: Math.max(100, up(Math.max(0, ...pts.map(p => p.x)) + 5, 20)), y0: Math.max(0, Math.floor((Math.min(...y) - 0.12) * 10) / 10), y: Math.ceil((Math.max(...y) + 0.12) * 10) / 10, xl: 'm (g)', yl: 'T (s)' }; },
      answers: h => [{ id: 'T', value: K.period(systemOf(stand({ d: h.d, top: h.top })), 0.05), unit: 's', digits: 2, from: L => L.c }]
    },
    damping: {
      need: 7, right: 0, line: 'level', curve: true, cfg: 'zero', free: [], camera: true, tol: [5, 10],
      make: rnd => ({ d: 3, top: between(rnd, 70, 95, 0), loss: between(rnd, 0.007, 0.013, 4), shift: between(rnd, 1.2, 2.6, 1) * (rnd() < 0.5 ? -1 : 1) }),
      setup: h => stand({ d: h.d, top: h.top, bob: 'aluminium', loss: h.loss, shift: h.shift, ruler: true, angle: 6 }),
      start: s => { s.shift = 0; },
      point: r => ({ x: r[0], y: r[1] ** 2 }),
      range: pts => ({ x0: 0, x: Math.max(60, up(Math.max(0, ...pts.map(p => p.x)) + 2, 20)), y0: 0, y: tidy(Math.max(20, ...pts.map(p => p.y * 1.05))), xl: 't (s)', yl: 'A² (cm²)' }),
      // The half time runs from the student's own first reading, so it depends on how far out the bob was then.
      answers: (h, rows) => {
        const s = stand({ d: h.d, top: h.top, bob: 'aluminium', loss: h.loss }), A = rows && rows.length ? rows[0].truth[1] : 8;
        return [{ id: 'half', value: K.halfTime(systemOf(s), Math.asin(A / lengthOf(s))), unit: 's', digits: 0, from: (L, pts) => { const t = crossing(pts, L.c); return t == null ? null : t - pts[0].x; } }];
      },
      ask: () => ({ a: 8 }), guess: () => 8 / Math.SQRT2, unit: 'cm'
    },
    planet: Object.assign({}, square, {
      need: 5, swings: 10, right: 1, secret: true,
      make: rnd => ({ d: between(rnd, 1.8, 3, 2), world: ['moon', 'mars', 'venus', 'jupiter', 'titan'][Math.floor(rnd() * 5)] }),
      setup: h => stand({ d: h.d, world: h.world }),
      range: pts => ({ x0: 0, x: 140, y0: 0, y: tidy(Math.max(2, ...pts.map(p => p.y * 1.1))), xl: 'L (cm)', yl: 'T² (s²)' }),
      answers: h => [{ id: 'g', value: K.WORLDS[h.world], unit: 'm/s²', digits: 2, any: true, from: L => L.m > 0 && G(L.m) }],
      guess: () => 4
    })
  };
  // Where the line through the points, taken in order of x, comes down to the height y
  function crossing(pts, y) {
    for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; if (a.y >= y && b.y < y) return a.x + (b.x - a.x) * (a.y - y) / (a.y - b.y); }
    return null;
  }

  // Is the set-up right? Null when it is, otherwise the key of what to fix. `read` is the diameter the student typed.
  const check = (p, h, s, read) => (p.cfg === 'zero' ? (Math.abs(s.shift) <= 0.1 + 1e-9 ? null : 'chkZero')
    : !(read > 0) ? 'chkEmpty' : Math.abs(read - h.d) <= 0.011 ? null : Math.abs(read - h.d * 10) <= 0.11 ? 'chkUnit' : 'chkVernier');

  /* "Any point on the line" gives the slope only when the line runs exactly through zero. This is the line from zero to its lowest
     point in use (a ring or a reading), so an answer between the two was worked out correctly. */
  function fromZero(L, rings, pts) {
    const x = Math.min(...[...rings, ...pts].map(q => q.x).filter(v => v > 0 && L.m * v + L.c > 0));
    return { m: L.m + L.c / x, c: 0 };
  }
  const agrees = (got, list, share) => { const own = list.filter(v => v > 0); return got >= Math.min(...own) * (1 - share) && got <= Math.max(...own) * (1 + share); };

  // ---------- the student's own line ----------
  // What the student's rings say, in the form that from() takes
  function drawn(L) { const m = L.length > 1 ? (L[1].y - L[0].y) / (L[1].x - L[0].x) : 0; return { m, c: L[0].y - m * L[0].x }; }
  /* The points on the graph, and the best line through them. d: the diameter that the student read, which start() and away() find
     in h.d. The line of the damping practical is at half of the first A². */
  function points(id, rows, d) { const p = PRACTICALS[id], q = rows.map(o => p.point(o.r, d, p.swings)); return p.curve ? q.sort((a, b) => a.x - b.x) : q; }
  const bestLine = (id, pts) => (PRACTICALS[id].line === 'slope' ? K.fitZero(pts) : { m: 0, c: PRACTICALS[id].curve ? pts[0].y / 2 : pts.reduce((s, q) => s + q.y, 0) / pts.length });
  /* Where the rings start: so far from every possible answer that a line nobody has moved is never taken for one that was laid. */
  function start(id, rows, h) {
    const p = PRACTICALS[id], a = p.range(points(id, rows, h.d)), at = (x, y) => ({ x: a.x0 + (a.x - a.x0) * x, y: a.y0 + (a.y - a.y0) * y });
    return p.line === 'level' ? [at(0.5, 0.96)] : [at(0.2, 0.9), at(0.8, 0.1)];
  }
  /* Does the student's line lie away from the readings? A sloping line may be at most 8% of the height of the graph from the best one, at the first and
     the last point. A level line may lie anywhere between the lowest and the highest point, or 8% from their mean. The line at half of the first A² may be
     as far off as a fair answer.
     The answer that the line gives must also be at least "fair", beside the best line's answer or the true one.
     A line within 2% of that height is always close enough (FINE): a finger on a small phone hardly lays it better.
     One reading may be a slip that the student rightly passed by, so a line close to the best one through the others is close enough. Its answer still counts beside the true one
     or the one through all the readings: no point is left out to make a wrong line right. */
  const FINE = 0.02, CLOSE = 0.08, LEAST = 3;
  function away(id, rows, h, rings) {
    const p = PRACTICALS[id], L = drawn(rings), all = points(id, rows, h.d), a = p.range(all);
    if (p.curve) return !(Math.abs(L.c / bestLine(id, all).c - 1) <= p.tol[1] / 100);
    const whole = bestLine(id, all), off = list => {
      const pts = points(id, list, h.d), b = bestLine(id, pts), xs = pts.map(q => q.x), ys = pts.map(q => q.y);
      const far = p.answers(h, list).some(q => [q.value, q.from(whole, all)].every(v => !(Math.abs(q.from(L, pts) / v - 1) <= p.tol[1] / 100)));
      if (p.line === 'level') return far || !((L.c >= Math.min(...ys) && L.c <= Math.max(...ys)) || Math.abs(L.c - b.c) <= CLOSE * (a.y - a.y0));
      const gaps = [Math.min(...xs), Math.max(...xs)].map(x => Math.abs(L.c + L.m * x - b.c - b.m * x));
      return !(Math.max(...gaps) <= (far ? FINE : CLOSE) * (a.y - a.y0));
    };
    return off(rows) && !(rows.length > LEAST && rows.some(o => !off(rows.filter(q => q !== o))));
  }

  const api = { PRACTICALS, LEAST, points, bestLine, drawn, start, away, fromZero, agrees, LOW, HIGH, stand, lengthOf, systemOf, massOf, watchOf, check, crossing };
  root.PendulumPracticals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
