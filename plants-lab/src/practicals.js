/* The five plant practicals: hidden values, set-ups, checks and answers. No page code and no text: messages are returned as keys. */
(function (root) {
  const K = root.PlantKernel || require('./kernel.js');
  const between = (rnd, a, b, d) => Number((a + rnd() * (b - a)).toFixed(d));
  const pick = (rnd, list) => list[Math.floor(rnd() * list.length)];
  const WAYS = [8, 10, 12, 15, 20, 30, 40], MASSES = [2, 4, 6, 8, 10], WARM = [15, 18, 21, 25, 30], LEAVES = 8, HOUR = 3600;
  // How many times faster than life the clock can run, and in what unit it counts
  const BENCH = {
    light: { speeds: [30, 60, 120], unit: 'min', per: 60 }, shoot: { speeds: [10, 30, 60], unit: 'min', per: 60 }, seed: { speeds: [60, 120, 240], unit: 'min', per: 60 },
    sprout: { speeds: [2 * HOUR, 4 * HOUR, 8 * HOUR], unit: 'h', per: HOUR }, leaf: { speeds: [30, 60, 120], unit: 'min', per: 60 }
  };

  /* What is on the bench. kind: light, shoot, seed, sprout or leaf; the other names are explained in kernel.js.
     phase: ready, running, stopped. speed: 0 is the first of the list above */
  const bench = over => Object.assign({ kind: 'light', d: 20, colour: 'white', soda: 'plenty', air: 'still', grease: 'none', area: 90, seeds: 'sprouting', mass: 10, r: 1.2, t: 25, missing: 'none', strip: 'green', spot: 'chlorophyllA', time: 0, phase: 'ready', speed: 0 }, over);

  // The leaf on squared paper: a pointed oval, turned a little. A square counts when more than half of it is covered.
  const inLeaf = (q, x, y) => { const a = q.turn, u = (x - q.x) * Math.cos(a) + (y - q.y) * Math.sin(a), v = -(x - q.x) * Math.sin(a) + (y - q.y) * Math.cos(a), k = u / q.long; return Math.abs(k) < 1 && Math.abs(v) < q.wide * Math.pow(1 - k * k, 0.8); };
  function squares(q) { let n = 0; for (let i = 0; i < 9; i++) for (let j = 0; j < 6; j++) { let c = 0; for (let a = 0; a < 10; a++) for (let b = 0; b < 10; b++) if (inLeaf(q, i + (a + 0.5) / 10, j + (b + 0.5) / 10)) c++; if (c > 50) n++; } return n; }

  /* inputs: what the student reads and types. need: readings asked for. tol: percent errors for "good" and "fair". read: how far each value may be
     from the scale before the lab speaks up. run: 'end' (the clock must run to its end), 'stop' (stopping at the right moment is the reading) or 'read'
     (pause as often as you like). line: 'start' (through zero), 'free' (two rings) or 'corner' (one ring: up to it, then level).
     point(row, h): its place on the graph. from(line, h): the answer that the line gives.
     settle(h): after a teacher has set one value, brings the values that go with it into line */
  const PRACTICALS = {
    light: {
      kind: 'light', field: 'd', list: WAYS, inputs: ['gas'], need: 6, right: 1, cfg: 'lamp', tol: [8, 16], read: [1.2], run: 'end', line: 'corner',
      make: rnd => { const k = between(rnd, 1.2, 1.8, 2), bend = between(rnd, 5, 8, 2); return { k, bend, cap: Number((k * bend).toFixed(1)), ask: pick(rnd, [25, 50, 16]) }; },
      // k stays between 1.2 and 1.8 and the bend between 5 and 8, as in make
      settle: h => { const lo = Math.max(5, h.cap / 1.8), hi = Math.min(8, h.cap / 1.2); h.bend = lo + (hi - lo) * (h.bend - 5) / 3; h.k = h.cap / h.bend; },
      setup: h => bench({ d: WAYS[4], k: h.k, cap: h.cap }),
      point: o => ({ x: 1000 / (o.m * o.m), y: o.r[0] }), range: () => ({ x0: 0, x: 16, y0: 0, y: 80, xl: '1000 ÷ d²', yl: 'V (mm³)' }),
      answers: h => [{ id: 'cap', value: h.cap, unit: 'mm³', digits: 1, from: L => L.y / 5 }, { id: 'near', value: Math.sqrt(1000 * h.k / h.cap), unit: 'cm', digits: 1, from: L => Math.sqrt(1000 / L.x) }], guess: () => 16, unit: 'mm³'
    },
    shoot: {
      kind: 'shoot', inputs: ['time', 'way'], need: 6, right: 1, cfg: 'grid', tol: [8, 16], read: [0.25, 2], run: 'read', line: 'start',
      make: rnd => { const air = pick(rnd, ['still', 'wind', 'humid']), q = { x: 4.5, y: 3, turn: between(rnd, -0.35, 0.35, 2), long: between(rnd, 2.9, 3.9, 2), wide: between(rnd, 1.2, 1.8, 2) }; return { air, leaf: q, one: squares(q), loss: between(rnd, ...{ still: [8, 12], wind: [15, 20], humid: [3, 4.5] }[air], 1) }; },
      settle: h => { h.air = h.loss < 6 ? 'humid' : h.loss < 13.5 ? 'still' : 'wind'; },
      setup: h => bench({ kind: 'shoot', air: h.air, area: h.one * LEAVES, loss: h.loss }),
      point: o => ({ x: o.r[0], y: o.r[1] }), range: rows => ({ x0: 0, x: [5, 10, 20].find(v => v >= Math.max(0, ...rows.map(o => o.r[0]))) || 30, y0: 0, y: 200, xl: 't (min)', yl: 's (mm)' }),
      answers: h => [{ id: 'loss', value: h.loss, unit: 'mm³', digits: 1, from: (L, h) => L.m * K.HOLDS * 60 / (h.one * LEAVES) }], guess: () => 150, unit: 'mm'
    },
    seed: {
      kind: 'seed', field: 'mass', list: MASSES, inputs: ['way'], need: 5, right: 0, cfg: 'bore', tol: [6, 12], read: [1.2], run: 'end', line: 'start',
      make: rnd => ({ use: between(rnd, 140, 250, 0), r: pick(rnd, [1, 1.1, 1.2, 1.3]) }),
      setup: h => bench({ kind: 'seed', use: h.use, r: h.r, mass: MASSES[4] }),
      point: o => ({ x: o.m, y: o.r[0] }), range: rows => ({ x0: 0, x: 12, y0: 0, y: Math.max(0, ...rows.map(o => o.r[0])) > 78 ? 150 : 80, xl: 'm (g)', yl: 's (mm)' }),
      answers: h => [{ id: 'use', value: h.use, unit: 'mm³', digits: 0, from: (L, h) => L.m * K.holds(h.r) * 6 }], guess: () => 250, unit: 'mm³'
    },
    sprout: {
      kind: 'sprout', field: 't', list: WARM, inputs: ['hours'], need: 5, right: 2, cfg: 'count', tol: [12, 24], read: [0.6], run: 'stop', line: 'free',
      make: rnd => ({ base: between(rnd, 6, 11, 1), sum: between(rnd, 480, 720, 0), out: 6 + Math.floor(rnd() * 10) }),
      setup: h => bench({ kind: 'sprout', base: h.base, sum: h.sum, t: WARM[3] }),
      point: o => ({ x: o.m, y: 1000 / o.r[0] }), range: rows => ({ x0: 0, x: 35, y0: 0, y: Math.max(0, ...rows.map(o => 1000 / o.r[0])) > 39 ? 60 : 40, xl: 'T (°C)', yl: '1000 ÷ t (1/h)' }),
      answers: h => [{ id: 'base', value: h.base, unit: '°C', digits: 1, from: L => -L.c / L.m }], guess: () => 20, unit: 'h'
    },
    leaf: {
      kind: 'leaf', inputs: ['front', 'spot'], need: 5, right: 0, cfg: 'strip', tol: [5, 10], read: [1.6, 1.6], run: 'read', line: 'start',
      make: rnd => { const spot = pick(rnd, K.STRIPS.green); const shift = between(rnd, -0.02, 0.02, 2); return { spot, shift, rf: Number((K.RF[spot] + shift).toFixed(2)), show: between(rnd, 62, 118, 0) }; },
      settle: h => { h.rf = Number((K.RF[h.spot] + h.shift).toFixed(2)); },
      setup: h => bench({ kind: 'leaf', spot: h.spot, rf: h.rf }),
      point: o => ({ x: o.r[0], y: o.r[1] }), range: () => ({ x0: 0, x: 140, y0: 0, y: 140, xl: 'F (mm)', yl: 's (mm)' }),
      answers: h => [{ id: 'rf', value: h.rf, unit: '', digits: 2, from: L => L.m }], guess: () => 50, unit: 'mm'
    }
  };
  // The best line through the points, of the kind that this practical draws
  const bestLine = (id, pts) => ({ start: K.fitZero, free: K.fit, corner: K.fitCorner })[PRACTICALS[id].line](pts);

  // ---------- the student's own line ----------
  // What the student's rings say, in the form that from() takes
  function drawn(id, L) { if (L.length < 2) return { m: L[0].y / L[0].x, c: 0, x: L[0].x, y: L[0].y }; const m = (L[1].y - L[0].y) / (L[1].x - L[0].x); return { m, c: L[0].y - m * L[0].x, x: L[0].x }; }
  /* Where the rings start: so far from every possible answer that a line nobody has moved is never taken for one that was laid. */
  function start(id, rows, h) {
    const a = PRACTICALS[id].range(rows, h), at = (x, y) => ({ x: a.x0 + (a.x - a.x0) * x, y: a.y0 + (a.y - a.y0) * y }), w = PRACTICALS[id].line;
    return w === 'corner' ? [at(0.9, 0.1)] : w === 'start' ? [{ x: 0, y: 0 }, at(0.75, 0.06)] : [at(0.2, 0.9), at(0.8, 0.9)];
  }
  /* Does the student's line lie away from the readings? A sloping line may be at most 8% of the height of the graph from the best one, at the first and
     the last point. The ring at the corner may be as far off as a fair answer.
     The answer that the line gives must also be at least "fair", beside the best line's answer or the true one.
     A line within 2% of that height is always close enough (FINE): a finger on a small phone hardly lays it better.
     One reading may be a slip that the student rightly passed by, so a line close to the best one through the others is close enough. Its answer still counts beside the true one
     or the one through all the readings: no point is left out to make a wrong line right. */
  const FINE = 0.02, CLOSE = 0.08;
  function away(id, rows, h, rings) {
    const p = PRACTICALS[id], L = drawn(id, rings), a = p.range(rows, h), whole = bestLine(id, rows.map(o => p.point(o, h)));
    const off = list => {
      const pts = list.map(o => p.point(o, h)), b = bestLine(id, pts), xs = pts.map(q => q.x);
      const far = p.answers(h).some(q => [q.value, q.from(whole, h)].every(v => !(Math.abs(q.from(L, h) / v - 1) <= p.tol[1] / 100)));
      if (p.line === 'corner') return far;
      const gaps = [Math.min(...xs), Math.max(...xs)].map(x => Math.abs(L.c + L.m * x - b.c - b.m * x));
      return !(Math.max(...gaps) <= (far ? FINE : CLOSE) * (a.y - a.y0));
    };
    return off(rows) && !(rows.length > LEAST && rows.some(o => !off(rows.filter(q => q !== o))));
  }

  // Can the graph be drawn? Null when it can, otherwise the key of what is missing.
  const LEAST = 3;
  function missing(id, rows) {
    if (rows.length < LEAST) return 'toastMore';
    if (id === 'light') return rows.some(o => o.m <= 10) && rows.filter(o => o.m >= 15).length > 1 ? null : 'toastBoth';
    if (id === 'shoot' || id === 'leaf') return Math.max(...rows.map(o => o.r[id === 'leaf' ? 0 : 1])) < 40 ? 'toastLonger' : null;
    return null;
  }
  // Is the set-up right? Null when it is, otherwise the key of what to fix. `read` is the value the student typed.
  const setupValue = (id, h) => ({ light: () => 1000 / (h.ask * h.ask), shoot: () => h.one, seed: () => K.holds(h.r), sprout: () => h.out, leaf: () => h.show })[id]();
  const NEAR = { light: h => 0.02 * 1000 / (h.ask * h.ask), shoot: () => 1, seed: h => 0.012 * K.holds(h.r), sprout: () => 0, leaf: () => 0.6 }, WRONG = { light: 'chkLamp', shoot: 'chkGrid', seed: 'chkBore', sprout: 'chkCount', leaf: 'chkStrip' };
  function check(id, h, read) { if (!(read > 0)) return 'chkEmpty'; return Math.abs(read - setupValue(id, h)) <= NEAR[id](h) + 1e-9 ? null : WRONG[id]; }

  const api = { PRACTICALS, WAYS, MASSES, WARM, LEAVES, BENCH, LEAST, bench, inLeaf, squares, bestLine, drawn, start, away, missing, setupValue, check };
  root.PlantPracticals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
