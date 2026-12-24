/* The four rate practicals: hidden values, set-ups, checks and answers.
   No page code and no text: messages are returned as keys of strings.json. */
(function (root) {
  const K = root.RateKernel || require('./kernel.js');
  const between = (rnd, a, b, d) => Number((a + rnd() * (b - a)).toFixed(d));
  const pick = (rnd, list) => list[Math.floor(rnd() * list.length)];
  const AMOUNTS = [10, 20, 30, 40, 50], BATHS = [15, 25, 35, 45, 55], WARM = [10, 20, 30, 35, 40, 45, 50, 60, 70], SIZES = ['large', 'medium', 'small'];
  const LIMIT = 600, DROP = { cross: 0, gas: 0, starch: 10 };   // seconds: the longest run; how often a drop goes on the tile

  /* What is on the bench. kind: cross, gas or starch. v: mL of thiosulfate, made up to 50 mL with water. stock: its strength.
     t: temperature of the mixture. c: strength of the acid for the chips. k: their speed, when it is hidden.
     time: seconds on the clock. phase: ready, running, stopped */
  const bench = over => Object.assign({ kind: 'cross', v: 50, stock: 0.2, t: 20, room: 20, size: 'medium', c: 0.3, k: null, ph: 7, time: 0, phase: 'ready', speed: 1 }, over);
  // When the thing to watch for happens, or Infinity
  const endOf = s => (s.kind === 'cross' ? K.crossTime(s) : s.kind === 'starch' ? K.starchTime(s) : Infinity);
  // The first drop on the tile that stays brown
  const lastDrop = s => { const e = endOf(s); return e === Infinity ? Infinity : Math.ceil(e / DROP.starch - 1e-9) * DROP.starch; };
  const due = s => (s.kind === 'starch' ? lastDrop(s) : endOf(s));

  const rate = t => (t > 0 ? 1000 / t : 0);
  /* inputs: the values that the student reads and types. need: readings asked for. tol: percent errors for "good" and "fair".
     point(row): its place on the graph. line: 'free' (two rings), 'start' (through zero) or 'top' (one upright line).
     from(line, exam): the answer that the line gives */
  const PRACTICALS = {
    conc: {
      kind: 'cross', inputs: ['time'], need: 5, right: 1, cfg: 'mix', tol: [10, 20], line: 'free',
      make: rnd => ({ t: between(rnd, 18, 28, 0), ask: pick(rnd, [15, 25, 35, 45]), take: pick(rnd, [10, 15, 20, 30, 35]) }),
      setup: h => bench({ t: h.t, room: h.t, v: 50 }),
      point: o => ({ x: o.v, y: rate(o.r[0]) }), range: () => ({ x0: 0, x: 60, y0: 0, y: 60, xl: 'V (mL)', yl: '1000/t (1/s)' }),
      answers: h => [{ id: 'ask', value: K.crossTime({ v: h.ask, t: h.t, stock: 0.2 }), unit: 's', digits: 0, from: L => 1000 / (L.m * h.ask + L.c) }],
      guess: () => 30, unit: 's'
    },
    temp: {
      kind: 'cross', inputs: ['temp', 'time'], need: 5, right: 0, cfg: 'thermo', tol: [10, 20], line: 'free',
      make: rnd => ({ t: between(rnd, 34, 50, 0) / 2, stock: between(rnd, 0.17, 0.24, 2), baths: BATHS.map(b => Number((b + (rnd() - 0.5) * 3).toFixed(0))) }),
      setup: h => bench({ t: h.baths[0], room: h.t, v: 10, stock: h.stock }),
      point: o => ({ x: 1000 / (o.r[0] + K.KELVIN), y: Math.log(rate(o.r[1]) || 1) }), range: () => ({ x0: 3, x: 3.5, y0: 1, y: 4.5, xl: '1000/T (1/K)', yl: 'ln(1000/t)' }),
      answers: () => [{ id: 'ea', value: K.CROSS.ea, unit: 'kJ/mol', digits: 0, from: L => -L.m * K.GAS_R }],
      guess: () => 25, unit: 's'
    },
    gas: {
      kind: 'gas', inputs: ['time', 'volume'], need: 7, right: 0, cfg: 'syringe', tol: [12, 25], line: 'start',
      make: rnd => ({ c: between(rnd, 0.22, 0.31, 2), k: between(rnd, 0.014, 0.024, 3), show: between(rnd, 21, 78, 0) }),
      setup: h => bench({ kind: 'gas', c: h.c, k: h.k }),
      point: o => ({ x: o.r[0], y: o.r[1] }), range: rows => ({ x0: 0, x: Math.max(240, 60 * Math.ceil(Math.max(0, ...rows.map(o => o.r[0])) / 60)), y0: 0, y: 100, xl: 't (s)', yl: 'V (mL)' }),
      answers: h => { const s = PRACTICALS.gas.setup(h); return [
        { id: 'start', value: K.gasRate(s, 0), unit: 'mL/s', digits: 2, from: L => L.m },
        { id: 'end', value: K.gasEnd(s), unit: 'mL', digits: 0, from: (L, e) => Math.max(...e.rows.map(o => o.r[1])) }]; },
      guess: () => 80, unit: 'mL'
    },
    starch: {
      kind: 'starch', inputs: ['time'], need: 7, right: 1, cfg: 'thermo', tol: [12, 25], line: 'top', zero: true,
      make: rnd => ({ t: between(rnd, 34, 60, 0) / 2 }),
      setup: h => bench({ kind: 'starch', t: WARM[0], room: h.t }),
      point: o => ({ x: o.t, y: rate(o.r[0]) }), range: () => ({ x0: 0, x: 80, y0: 0, y: 12, xl: 'T (°C)', yl: '1000/t (1/s)' }),
      answers: () => [{ id: 'best', value: K.starchBest(7), unit: '°C', digits: 0, from: L => L.x }],
      guess: () => 20, unit: ''
    }
  };

  // The line that fits the points best, in the form that each graph needs. For the curve of gas it is the slope at the start.
  function bestLine(id, pts) {
    if (id === 'gas') {   // V = A (1 - exp(-k t)), found by trying k: for each k the best A is known
      let best = null; for (let k = 0.004; k < 0.08; k += 0.0002) { let u = 0, w = 0; pts.forEach(p => { const f = 1 - Math.exp(-k * p.x); u += f * p.y; w += f * f; }); const A = u / w, e = pts.reduce((a, p) => a + (p.y - A * (1 - Math.exp(-k * p.x))) ** 2, 0); if (!best || e < best.e) best = { e, m: A * k }; }
      return { m: best.m, c: 0, x: 0 };
    }
    if (id === 'starch') {   // the top of the parabola through the highest point and its neighbours
      const p = pts.slice().sort((a, b) => a.x - b.x), n = p.reduce((a, q, i) => (q.y > p[a].y ? i : a), 0), a = p[n - 1], b = p[n], c = p[n + 1];
      if (!a || !c) return { m: 0, c: 0, x: b.x };
      const d = (a.x - b.x) * (a.x - c.x) * (b.x - c.x), A = (c.x * (b.y - a.y) + b.x * (a.y - c.y) + a.x * (c.y - b.y)) / d, B = (c.x * c.x * (a.y - b.y) + b.x * b.x * (c.y - a.y) + a.x * a.x * (b.y - c.y)) / d;
      return { m: 0, c: 0, x: A < 0 ? -B / (2 * A) : b.x };
    }
    return Object.assign({ x: 0 }, K.fit(pts));
  }

  // ---------- the student's own line ----------
  // What the student's rings say, in the form that from() takes
  function drawn(id, L) { if (L.length < 2) return { m: 0, c: L[0].y, x: L[0].x }; const m = (L[1].y - L[0].y) / (L[1].x - L[0].x); return { m, c: L[0].y - m * L[0].x, x: L[0].x }; }
  /* Where the rings start: so far from every possible answer that a line nobody has moved is never taken for one that was laid. */
  function start(id, rows, h) {
    const a = PRACTICALS[id].range(rows, h), at = (x, y) => ({ x: a.x0 + (a.x - a.x0) * x, y: a.y0 + (a.y - a.y0) * y }), w = PRACTICALS[id].line;
    return w === 'top' ? [at(0.25, 0.8)] : w === 'start' ? [{ x: 0, y: 0 }, at(0.75, 0.08)] : [at(0.15, 0.9), at(0.8, 0.9)];
  }
  /* Does the student's line lie away from the readings? A sloping line may be at most 8% of the height of the graph from the best one, at the first and
     the last point. The upright line, and the line that leaves zero with the curve, may be as far off as a fair answer.
     The answer that the line gives must also be at least "fair", beside the best line's answer or the true one.
     A line within 2% of that height is always close enough (FINE): a finger on a small phone hardly lays it better.
     One reading may be a slip that the student rightly passed by, so a line close to the best one through the others is close enough. Its answer still counts beside the true one
     or the one through all the readings: no point is left out to make a wrong line right. */
  const FINE = 0.02, CLOSE = 0.08;
  function away(id, rows, h, rings) {
    const p = PRACTICALS[id], L = drawn(id, rings), a = p.range(rows, h), whole = bestLine(id, rows.map(o => p.point(o, h)));
    const off = list => {
      const pts = list.map(o => p.point(o, h)), b = bestLine(id, pts), xs = pts.map(q => q.x);
      const far = p.answers(h).some(q => [q.value, q.from(whole, { h, rows })].every(v => !(Math.abs(q.from(L, { h, rows: list }) / v - 1) <= p.tol[1] / 100)));
      if (p.line !== 'free') return far;
      const gaps = [Math.min(...xs), Math.max(...xs)].map(x => Math.abs(L.c + L.m * x - b.c - b.m * x));
      return !(Math.max(...gaps) <= (far ? FINE : CLOSE) * (a.y - a.y0));
    };
    return off(rows) && !(rows.length > LEAST && rows.some(o => !off(rows.filter(q => q !== o))));
  }

  // Can the graph be drawn? Null when it can, otherwise the key of what is missing.
  const LEAST = 3;
  function missing(id, rows) {
    if (rows.length < LEAST) return 'toastMore';
    if (id === 'gas') return rows.filter(o => o.r[0] <= 45).length < 2 ? 'toastEarly' : null;
    if (id === 'starch') { const top = rows.reduce((a, o) => (rate(o.r[0]) > rate(a.r[0]) ? o : a)); return rows.some(o => o.t < top.t) && rows.some(o => o.t > top.t) ? null : 'toastSides'; }
    return null;
  }
  // Is the set-up right? Null when it is, otherwise the key of what to fix. `read` is the value the student typed.
  function check(p, h, read) {
    if (!(read >= 0)) return 'chkEmpty';
    if (p.cfg === 'mix') return Math.abs(read - (K.CROSS.total - h.take)) < 0.01 ? null : 'chkMix';
    if (p.cfg === 'syringe') return Math.abs(read - h.show) <= 0.6 ? null : 'chkSyringe';
    return Math.abs(read - h.t) <= 0.3 ? null : 'chkThermo';
  }

  const api = { PRACTICALS, AMOUNTS, BATHS, WARM, SIZES, LIMIT, DROP, LEAST, bench, endOf, due, rate, bestLine, drawn, start, away, missing, check };
  root.RatePracticals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
