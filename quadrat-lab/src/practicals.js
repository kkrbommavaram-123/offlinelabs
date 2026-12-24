/* The three quadrat practicals: hidden values, set-ups, checks and answers. No page code and no text: messages are returned as keys. */
(function (root) {
  const K = root.QuadratKernel || require('./kernel.js');
  const between = (rnd, a, b, d) => Number((a + rnd() * (b - a)).toFixed(d));
  const pick = (rnd, list) => list[Math.floor(rnd() * list.length)], seed = rnd => 1 + Math.floor(rnd() * 99999);
  const SIZES = [0.5, 1, 2], WAYS = ['lot', 'tap', 'edge'], KINDS = ['field', 'line'], MEANS = [2, 5, 10];
  const next = (s, n) => K.WHO[(K.WHO.indexOf(s) + n) % 4];

  /* What is on the bench. kind: field or line. places: the squares drawn so far, the last one is open. way: how a place is chosen
     (by lot, by tapping the map, or beside the path). pick: the plant that is counted. all: the true value of the whole field is shown.
     tall: high grass, so the map shows no plants. x: place on the line, or null. The rest is explained in kernel.js */
  const bench = over => Object.assign({ kind: 'field', seed: 11, plants: { A: [5, 'even'], B: [2, 'groups'], C: [1, 'even'], D: [0.6, 'edge'] }, pick: 'A', size: 1, way: 'lot', places: [], all: false, tall: false, half: 42, gain: 1.05, x: null, seen: [] }, over);
  // A new place by lot, never one that was used before
  function lot(s, rnd) {
    const n = K.SIDE / s.size, used = new Set(s.places.map(String)); let p;
    for (let t = 0; t < 4000; t++) { p = [(s.way === 'edge' ? 0 : Math.floor(rnd() * n)) * s.size, Math.floor(rnd() * n) * s.size]; if (!used.has(String(p))) return p; }
    return null;
  }

  // The square to practise on: plants inside, and at least three that lie across the frame
  function trial(show) {
    for (let t = 0; ; t++) {
      const rnd = K.dice(show * 17 + t), list = [];
      for (let i = 0; i < 90 && list.length < 17; i++) { const p = [rnd() * 1.3 - 0.15, rnd() * 1.3 - 0.15]; if (p.every(v => Math.abs(v) > 0.035 && Math.abs(v - 1) > 0.035) && !list.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.15)) list.push(p); }
      const inn = p => p.every(v => v > 0 && v < 1), across = p => p.some(v => Math.min(Math.abs(v), Math.abs(v - 1)) < 0.055), n = list.filter(inn).length;
      if (n > 5 && n < 14 && list.filter(p => across(p) && inn(p)).length > 0 && list.filter(p => across(p) && !inn(p)).length > 1) return { list, n };
    }
  }

  /* inputs: what the student types (or 'found': the four plants to tick). need: readings asked for. least: readings without which the graph stays closed.
     sampled: the result depends on the luck of the draw, so it is marked by how far n quadrats usually are from the whole field.
     tol: percent errors for "good" and "fair", when it is not sampled. line: level (one ring), bars (four rings) or free (two rings).
     point(row, h, all rows): its place on the graph. from(line, h, rows): the answer that the student's own work gives */
  const PRACTICALS = {
    density: {
      kind: 'field', inputs: ['count'], need: 10, least: 5, right: 1, cfg: 'edge', sampled: true, line: 'level',
      make: rnd => ({ seed: seed(rnd), who: pick(rnd, K.WHO), d: 6 + 0.5 * Math.floor(rnd() * 17), show: seed(rnd) }),
      setup: h => bench({ seed: h.seed, pick: h.who, plants: { [h.who]: [h.d, 'even'], [next(h.who, 1)]: [2, 'groups'], [next(h.who, 2)]: [1.5, 'even'], [next(h.who, 3)]: [0.8, 'edge'] } }),
      point: (o, h, rows) => { const n = rows.indexOf(o) + 1; return { x: n, y: K.mean(rows.slice(0, n).map(q => q.r[0])) }; },
      range: rows => ({ x0: 0, x: [12, 20, 30, 40, 60, 100, 200].find(v => v >= rows.length) || 400, y0: 0, y: [15, 20, 30, 50, 100].find(v => v >= 1.1 * Math.max(0, ...K.running(rows.map(o => o.r[0])))) || 1000, xl: 'n', yl: '1/m²' }),
      answers: h => [{ id: 'dens', value: h.d, unit: '/m²', digits: 1, from: (L, h, rows) => K.mean(rows.map(o => o.r[0])) }, { id: 'total', value: h.d * K.AREA, unit: '', digits: 0, from: (L, h, rows) => K.mean(rows.map(o => o.r[0])) * K.AREA }],
      chance: (h, n) => { const c = K.chanceDensity(PRACTICALS.density.setup(h), h.who, n); return [c, c * K.AREA]; }, guess: () => 2400, unit: ''
    },
    frequency: {
      kind: 'field', inputs: ['found'], need: 10, least: 5, right: 0, cfg: 'boxes', sampled: true, line: 'bars',
      make: rnd => { const k = 3 + Math.floor(rnd() * 6), show = Array.from({ length: 10 }, (_, i) => (i < k ? 1 : 0)); for (let i = 9; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [show[i], show[j]] = [show[j], show[i]]; } return { seed: seed(rnd), group: pick(rnd, K.WHO), show }; },
      // The plant that grows in groups and the next one are equally many. Only their patterns differ.
      setup: h => bench({ seed: h.seed, pick: h.group, plants: { [h.group]: [2, 'groups'], [next(h.group, 1)]: [2, 'even'], [next(h.group, 2)]: [0.7, 'even'], [next(h.group, 3)]: [0.3, 'even'] } }),
      point: null, range: () => ({ x0: 0, x: 5, y0: 0, y: 100, xl: '', yl: '%' }),
      answers: h => K.WHO.map((s, i) => ({ id: s, value: K.whole(PRACTICALS.frequency.setup(h), s).frequency, unit: '%', digits: 0, from: (L, h, rows) => 100 * K.mean(rows.map(o => o.r[i])) })),
      chance: (h, n) => K.WHO.map(s => K.chanceFrequency(PRACTICALS.frequency.setup(h), s, n)), guess: () => 30, unit: '%'
    },
    shade: {
      kind: 'line', inputs: ['light', 'parts'], need: 8, least: 5, right: 0, cfg: 'grid', tol: [7, 14], read: [2.6, 0], line: 'free',
      make: rnd => ({ seed: seed(rnd), half: 36 + Math.floor(rnd() * 17), gain: between(rnd, 1, 1.1, 2), show: [6 + Math.floor(rnd() * 14), seed(rnd)] }),
      setup: h => bench({ kind: 'line', seed: h.seed, half: h.half, gain: h.gain }),
      point: o => ({ x: o.r[0], y: 4 * o.r[1] }), range: () => ({ x0: 0, x: 100, y0: 0, y: 100, xl: 'klx', yl: '%' }),
      answers: h => [{ id: 'half', value: h.half, unit: 'klx', digits: 1, from: L => (50 - L.c) / L.m }], guess: () => 36, unit: '%'
    }
  };
  // The points on the graph, and the best line (level: the last mean; bars: four heights; free: least squares)
  function points(id, rows, h) { return id === 'frequency' ? K.WHO.map((s, i) => ({ x: i + 1, y: rows.length ? 100 * K.mean(rows.map(o => o.r[i])) : 0 })) : rows.map(o => PRACTICALS[id].point(o, h, rows)); }
  const bestLine = (id, pts) => (id === 'density' ? { m: 0, c: pts[pts.length - 1].y } : id === 'shade' ? K.fit(pts) : { bars: pts });

  const drawn = rings => { const m = rings.length > 1 ? (rings[1].y - rings[0].y) / (rings[1].x - rings[0].x) : 0; return { m, c: rings[0].y - m * rings[0].x }; };
  /* Where the rings start: so far from every possible answer that a line nobody has moved is never taken for one that was laid. */
  function start(id, rows, h) {
    const a = PRACTICALS[id].range(rows), at = (x, y) => ({ x: a.x0 + (a.x - a.x0) * x, y: a.y0 + (a.y - a.y0) * y }), w = PRACTICALS[id].line;
    return w === 'level' ? [at(0.6, bestLine(id, points(id, rows, h)).c > a.y / 2 ? 0.15 : 0.9)] : w === 'bars' ? K.WHO.map((s, i) => ({ x: i + 1, y: 10 })) : [at(0.2, 0.15), at(0.7, 0.55)];
  }
  /* Does the student's drawing lie away from the readings? The level line belongs at the last mean, at most 6% or 0.5 off, and each bar at most 4 points from
     its height. The sloping line may be at most 8% of the height of the graph from the best one, at the first and the last point, and the answer that it gives
     must be at least "fair", beside the best line's answer or the true one, unless the line is within 2% (FINE): a finger hardly lays it better. There one reading may be a slip that the student rightly passed by, so a line
     close to the best one through the others is close enough. Its answer still counts beside the true one
     or the one through all the readings: no point is left out to make a wrong line right. */
  const FINE = 0.02, CLOSE = 0.08, levelOff = (y, best) => Math.abs(y - best) > Math.max(0.5, best * 0.06), barOff = (y, want) => Math.abs(y - want) > 4;
  function away(id, rows, h, rings) {
    const p = PRACTICALS[id], pts = points(id, rows, h), best = bestLine(id, pts);
    if (p.line === 'level') return levelOff(rings[0].y, best.c);
    if (p.line === 'bars') return rings.some((q, i) => barOff(q.y, pts[i].y));
    const L = drawn(rings), a = p.range(rows), [q] = p.answers(h);
    const off = list => {
      const b = bestLine(id, list), xs = list.map(o => o.x), far = [q.value, q.from(best)].every(v => !(Math.abs(q.from(L) / v - 1) <= p.tol[1] / 100));
      const gaps = [Math.min(...xs), Math.max(...xs)].map(x => Math.abs(L.c + L.m * x - b.c - b.m * x));
      return !(Math.max(...gaps) <= (far ? FINE : CLOSE) * (a.y - a.y0));
    };
    return off(pts) && !(pts.length > p.least && pts.some(o => !off(pts.filter(w => w !== o))));
  }

  // Can the graph be drawn? Null when it can, otherwise the key of what is missing.
  function missing(id, rows) {
    if (rows.length < PRACTICALS[id].least) return id === 'shade' ? 'toastFive' : 'toastFiveQ';
    if (id === 'shade') return rows.some(o => o.r[0] < 35) && rows.some(o => o.r[0] > 55) ? null : 'toastBoth';
    return null;
  }
  // Is the set-up right? Null when it is, otherwise the key of what to fix. `read` is the value the student typed.
  const setupValue = (id, h) => ({ density: () => trial(h.show).n, frequency: () => 10 * h.show.reduce((a, b) => a + b, 0), shade: () => 4 * h.show[0] })[id]();
  const WRONG = { density: 'chkEdge', frequency: 'chkBoxes', shade: 'chkGrid' };
  function check(id, h, read) { if (!(read > 0)) return 'chkEmpty'; return Math.abs(read - setupValue(id, h)) < 0.05 ? null : WRONG[id]; }

  const api = { PRACTICALS, SIZES, WAYS, KINDS, MEANS, bench, lot, trial, points, bestLine, start, levelOff, barOff, away, missing, setupValue, check };
  root.QuadratPracticals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
