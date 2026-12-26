/* The five CBSE light practicals: hidden values, set-ups, checks and answers.
   No DOM and no text: messages are returned as keys of strings.json. */
(function (root) {
  const K = root.OpticsKernel || require('./kernel.js');
  const RAD = K.RAD;
  const between = (rnd, a, b, d) => Number((a + rnd() * (b - a)).toFixed(d));

  /* A bench set-up. Places are cm on the rail; heights are cm above the line of the light.
     `move` names the two parts that slide. With a lens the light goes right; with a mirror it comes back to the right. */
  const bench = over => Object.assign({ scene: 'bench', shape: 'convexLens', f: 15, glass: 'crown', stop: 3, far: false, light: 'white',
    pos: { obj: 0, opt: 35, scr: 80 }, height: { opt: 0, scr: 0 }, move: ['opt', 'scr'] }, over);
  /* A drawing board set-up. Angles in degrees. `arm` is the sighting arm, `at` the ray it follows:
     r (inside the glass), e (leaving the slab) or d (deviation by the prism). */
  const board = over => Object.assign({ scene: 'board', shape: 'slab', glass: 'crown', A: 60, i: 40, arm: 20, at: 'r', tilt: 0, light: 'yellow' }, over);

  const uv = {   // straight line of 1/v against 1/u; both ends of it give 1/f
    line: 'slope', point: r => ({ x: 1 / r[0], y: 1 / r[1] }),
    range: () => ({ x0: 0, x: 0.12, y0: 0, y: 0.12, xl: '1/u (cm⁻¹)', yl: '1/v (cm⁻¹)' }),
    from: L => { const a = -L.c / L.m, b = L.c; return a > 0 && b > 0 ? 2 / (a + b) : null; }
  };
  const span = (list, step, pad) => ({ y0: Math.max(0, Math.floor((Math.min(...list) - pad) / step) * step), y: Math.ceil((Math.max(...list) + pad) / step) * step });

  const PRACTICALS = {
    focal: {
      stages: ['lens', 'mirror'], need: 3, right: 0,
      make: rnd => ({ f: [between(rnd, 10, 18, 1), between(rnd, 10, 18, 1)], up: [between(rnd, 0.6, 1.2, 1), -between(rnd, 0.6, 1.2, 1)] }),
      setup: (h, s) => bench({ shape: s ? 'concaveMirror' : 'convexLens', f: h.f[s], far: true, pos: { obj: 0, opt: 20, scr: 20 + Math.round(h.f[s]) }, height: { opt: h.up[s], scr: -h.up[s] } }),
      start: s => { s.pos.scr = s.pos.opt + 24; },
      line: 'level', point: (r, s, n) => ({ x: n + 1, y: Math.abs(r[1] - r[0]) }),
      range: pts => Object.assign({ x0: 0, x: Math.max(5, pts.length + 1), xl: '#', yl: 'f (cm)' }, span(pts.length ? pts.map(p => p.y) : [15], 1, 0.6)),
      answers: h => [0, 1].map(s => ({ id: s ? 'fm' : 'fl', signed: s === 1, value: h.f[s], unit: 'cm', digits: 1, from: L => L[s] && L[s].c }))
    },
    lens: {
      stages: ['one'], need: 5, right: 0,
      make: rnd => { const f = between(rnd, 10, 16, 1); return { f, label: Math.round(f), up: between(rnd, 0.6, 1.1, 1) }; },
      setup: h => bench({ f: h.f, pos: { obj: 0, opt: Math.round(2.2 * h.f), scr: Math.round(2.2 * h.f + 2.2 / 1.2 * h.f) }, height: { opt: h.up, scr: -h.up } }),
      start: (s, h) => { s.pos.opt = 50; s.pos.scr = 50 + Math.round(3 * h.f); },
      line: uv.line, range: uv.range, point: r => uv.point([r[0], r[1] - r[0]]),
      answers: h => [{ id: 'f', value: h.f, unit: 'cm', digits: 1, from: L => L[0] && uv.from(L[0]) }],
      ask: h => ({ a: h.label, b: 2 * h.label }),   // worked out from the marked value, which is all the student has
      guess: h => 2 * h.label
    },
    mirror: {
      stages: ['one'], need: 5, right: 1,
      make: rnd => { const f = between(rnd, 10, 16, 1); return { f, label: Math.round(f), up: -between(rnd, 0.6, 1.1, 1) }; },
      setup: h => bench({ shape: 'concaveMirror', f: h.f, pos: { obj: Math.round(2.4 * h.f), opt: 0, scr: Math.round(2.4 / 1.4 * h.f) }, height: { opt: h.up, scr: -h.up }, move: ['obj', 'scr'] }),
      start: (s, h) => { s.pos.obj = 50; s.pos.scr = Math.round(3 * h.f); },
      line: uv.line, range: uv.range, point: uv.point,
      answers: h => [{ id: 'f', signed: true, value: h.f, unit: 'cm', digits: 1, from: L => L[0] && uv.from(L[0]) }],
      ask: h => ({ a: h.label, b: 3 * h.label }), guess: h => 1.5 * h.label
    },
    slab: {
      stages: ['one'], need: 5, right: 0,
      make: rnd => ({ glass: { nd: between(rnd, 1.48, 1.62, 3), V: 55 }, tilt: between(rnd, 5, 11, 0) * (rnd() < 0.5 ? -1 : 1) }),
      setup: h => board({ glass: h.glass, tilt: h.tilt, i: 40, arm: 10 }),
      start: s => { s.i = 30; s.arm = 10; s.at = 'r'; },
      line: 'slope', zero: true, point: r => ({ x: Math.sin(r[1] * RAD), y: Math.sin(r[0] * RAD) }),
      range: () => ({ x0: 0, x: 0.7, y0: 0, y: 1, xl: 'sin r', yl: 'sin i' }),
      answers: h => [{ id: 'n', value: K.index(h.glass, K.SODIUM), unit: '', digits: 2, from: L => L[0] && L[0].m }]
    },
    prism: {
      stages: ['one'], need: 6, right: 0,
      // Above n = 1.59 the ray is trapped in the prism at i = 35°, where the readings start.
      make: rnd => ({ glass: { nd: between(rnd, 1.50, 1.58, 3), V: 50 }, tilt: between(rnd, 5, 11, 0) * (rnd() < 0.5 ? -1 : 1) }),
      setup: h => board({ shape: 'prism', glass: h.glass, tilt: h.tilt, i: 50, arm: 20, at: 'd' }),
      start: s => { s.i = 40; s.arm = 20; },
      line: 'level', curve: true, point: r => ({ x: r[0], y: r[1] }),
      range: pts => Object.assign({ x0: 30, x: 70, xl: 'i (°)', yl: 'D (°)' }, span(pts.length ? pts.map(p => p.y) : [40, 50], 5, 1.5)),
      answers: h => {
        const D = K.leastDeviation(60, K.index(h.glass, K.SODIUM));
        return [{ id: 'Dm', value: D, unit: '°', digits: 1, from: L => L[0] && L[0].c }, { id: 'n', value: K.indexFrom(60, D), unit: '', digits: 2, from: L => L[0] && K.indexFrom(60, L[0].c) }];
      }
    }
  };

  // Is the apparatus lined up? Null when it is, otherwise the key of the first thing to fix.
  const LEVEL = 0.1, SQUARE = 0.5;
  function check(s) {
    if (s.scene === 'board') return Math.abs(s.tilt) <= SQUARE ? null : 'chkTilt';
    if (Math.abs(s.height.opt) > LEVEL + 1e-9) return s.shape.endsWith('Mirror') ? 'chkMirror' : 'chkLens';
    return Math.abs(s.height.scr) > LEVEL + 1e-9 ? 'chkScreen' : null;
  }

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
  const points = (id, rows, s) => rows.map((o, n) => PRACTICALS[id].point(o.r, s, n));
  // The best line through the readings of one stage. For the prism it touches the lowest point of the curve.
  function bestLine(id, rows, s) {
    const p = PRACTICALS[id], q = points(id, rows, s), mean = q.reduce((a, w) => a + w.y, 0) / q.length;
    return p.zero ? K.fitZero(q) : (p.line === 'slope' && K.fit(q)) || { m: 0, c: p.curve ? Math.min(...q.map(w => w.y)) : mean };
  }
  /* Where the rings start: so far from every possible answer that a line nobody has moved is never taken for one that was laid. */
  function start(id, rows, h, s) {
    const a = PRACTICALS[id].range(points(id, rows, s)), at = (x, y) => ({ x: a.x0 + (a.x - a.x0) * x, y: a.y0 + (a.y - a.y0) * y });
    return { focal: [at(0.5, 0.96)], prism: [at(0.5, 0)], slab: [at(0.2, 0.9), at(0.8, 0.1)] }[id] || [at(0.2, 0.1), at(0.8, 0.9)];
  }
  /* Does the student's line for one stage lie away from the readings? A sloping line may be at most 8% of the height of the graph from the best one, at the first and
     the last point. A level line may lie anywhere between the lowest and the highest point, or 8% from their mean. The line under the curve of the prism may be 1° off.
     The answer that the line gives must also be at least "fair", beside the best line's answer or the true one.
     A line within 2% of that height is always close enough (FINE): a finger on a small phone hardly lays it better.
     One reading may be a slip that the student rightly passed by, so a line close to the best one through the others is close enough. Its answer still counts beside the true one
     or the one through all the readings: no point is left out to make a wrong line right. */
  const FINE = 0.02, CLOSE = 0.08, LEAST = 3;
  function away(id, rows, h, rings, s) {
    const p = PRACTICALS[id], L = drawn(rings), a = p.range(points(id, rows, s)), whole = bestLine(id, rows, s);
    const off = list => {
      const pts = points(id, list, s), b = bestLine(id, list, s), xs = pts.map(q => q.x), ys = pts.map(q => q.y);
      if (p.curve) return !(Math.abs(L.c - b.c) <= 1);
      const q = p.answers(h)[s], says = l => q.from(Array(s).concat(l)), far = [q.value, says(whole)].every(v => !(Math.abs(says(L) / v - 1) <= 0.1));
      if (p.line === 'level') return far || !((L.c >= Math.min(...ys) && L.c <= Math.max(...ys)) || Math.abs(L.c - b.c) <= CLOSE * (a.y - a.y0));
      const gaps = [Math.min(...xs), Math.max(...xs)].map(x => Math.abs(L.c + L.m * x - b.c - b.m * x));
      return !(Math.max(...gaps) <= (far ? FINE : CLOSE) * (a.y - a.y0));
    };
    return off(rows) && !(rows.length > LEAST && rows.some(o => !off(rows.filter(q => q !== o))));
  }

  // The number a student typed. signed: books give this value with a minus sign, so −15 and 15 are the same answer.
  const number = (a, text) => (a.signed ? Math.abs(parseFloat(text)) : parseFloat(text));

  const api = { PRACTICALS, drawn, bestLine, start, away, LEAST, bench, board, check, uv, fromZero, agrees, number };
  root.OpticsPracticals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
