/* The five heat practicals: hidden values, set-ups, checks and answers.
   No page code and no text: messages are returned as keys of strings.json. */
(function (root) {
  const K = root.HeatKernel || require('./kernel.js');
  const between = (rnd, a, b, d) => Number((a + rnd() * (b - a)).toFixed(d));
  const pick = (rnd, list) => list[Math.floor(rnd() * list.length)];
  const half = x => Math.round(x * 2) / 2;
  const WATERS = [100, 200, 300], PURE = ['lauric', 'myristic', 'palmitic', 'stearic'], METALS = ['aluminium', 'iron', 'copper', 'lead'], MASSES = [50, 100, 150, 200, 250], STRENGTHS = [0.4, 0.8, 1.2, 1.6, 2];
  const GRAMS = { blue: [5, 10, 15, 20, 25], white: [4, 8, 12, 16] };   // copper sulphate in 100 mL of water: less than can dissolve
  // For each bench: the longest run in seconds, how many times faster than life the clock can run, and whether time is read in minutes
  const BENCH = { cup: { limit: 3600, speeds: [10, 30, 60], minutes: true }, tube: { limit: 3600, speeds: [10, 30, 60], minutes: true }, mix: { limit: 600, speeds: [1, 5, 20] }, react: { limit: 600, speeds: [1, 5, 20] } };

  /* What is on the bench. kind: cup, tube, mix or react. water: g. lid: on the cup. sample: in the tube. metal, mass, hot: the metal and its
     temperature. change: acid, nitrate, chloride, blue or white. c: strength of the acid, mol/L. n: mol of the salt, and g: its grams. liquid, cup: see the kernel. room: °C. phase: ready, running, stopped */
  const bench = over => Object.assign({ kind: 'cup', water: 200, lid: true, sample: 'stearic', metal: 'iron', mass: 100, hot: 100, change: 'acid', c: 1.2, n: 0.03, room: 20, time: 0, phase: 'ready', speed: 0 }, over);

  /* inputs: the values that the student reads and types. need: readings asked for. tol: percent errors for "good" and "fair".
     point(row, h): its place on the graph. line: 'free' (two rings), 'start' (through zero) or 'flat' (one level line).
     on(row): is this row a point of the graph? Without it every row is one. fine: the thermometer shows tenths of a degree.
     An answer with table comes from the table and not from the line; with sign it needs its plus or minus.
     from(line): the answer that the line gives. top: the highest reading counts, not the time */
  const PRACTICALS = {
    cool: {
      kind: 'cup', inputs: ['time', 'temp'], need: 7, right: 0, cfg: 'thermo', tol: [8, 16], line: 'free',
      make: rnd => ({ room: half(between(rnd, 17, 28, 1)), water: pick(rnd, [200, 220, 240, 260, 280, 300]) }),
      setup: h => bench({ water: h.water, room: h.room }),
      point: (o, h) => ({ x: o.r[0], y: Math.log(Math.max(0.1, o.r[1] - h.room)) }), range: rows => ({ x0: 0, x: wide(rows, 40), y0: 1, y: 4.5, xl: 't (min)', yl: 'ln(T − T₀)' }),
      answers: h => [{ id: 'half', value: Math.LN2 / K.cupK(PRACTICALS.cool.setup(h)) / 60, unit: 'min', digits: 1, from: L => -Math.LN2 / L.m }],
      guess: () => 10, unit: '°C'
    },
    melt: {
      kind: 'tube', inputs: ['time', 'temp'], need: 9, right: 1, cfg: 'thermo', tol: [2, 4], line: 'flat',
      make: rnd => ({ room: half(between(rnd, 17, 26, 1)), sample: pick(rnd, PURE) }),
      setup: h => bench({ kind: 'tube', sample: h.sample, room: h.room }),
      point: o => ({ x: o.r[0], y: o.r[1] }), range: rows => ({ x0: 0, x: wide(rows, 40), y0: 10, y: 100, xl: 't (min)', yl: 'T (°C)' }),
      answers: h => [{ id: 'melt', value: K.SAMPLES[h.sample].melt, unit: '°C', digits: 0, from: L => L.c }],
      guess: () => 60, unit: '°C'
    },
    mix: {
      kind: 'mix', inputs: ['temp'], need: 5, right: 1, cfg: 'weigh', tol: [10, 20], line: 'start', top: true,
      make: rnd => ({ room: half(between(rnd, 18, 27, 1)), metal: pick(rnd, METALS), water: between(rnd, 92, 112, 1), empty: between(rnd, 96, 104, 1), hot: pick(rnd, [98, 99, 100]) }),
      setup: h => bench({ kind: 'mix', metal: h.metal, water: h.water, hot: h.hot, room: h.room, mass: MASSES[0] }),
      point: (o, h) => ({ x: o.m * (h.hot - o.r[0]) / 1000, y: K.potGain(h, o.r[0]) / 1000 }), range: (rows, h) => ({ x0: 0, x: 20, y0: 0, y: tall(rows.map(o => K.potGain(h, o.r[0]) / 1000)), xl: 'm × (T₁ − T) (kg °C)', yl: 'Q (kJ)' }),
      answers: h => [{ id: 'c', value: K.METALS[h.metal], unit: 'J/(g °C)', digits: 2, from: L => L.m }],
      guess: () => 40, unit: '°C'
    },
    neut: {
      kind: 'react', inputs: ['temp'], need: 5, right: 1, cfg: 'moles', tol: [8, 16], line: 'start', top: true,
      make: rnd => ({ room: half(between(rnd, 18, 27, 1)), take: pick(rnd, [0.6, 1, 1.4, 1.8]) }),
      setup: h => bench({ kind: 'react', change: 'acid', c: STRENGTHS[0], room: h.room }),
      point: (o, h) => ({ x: o.m * 0.025, y: K.foamGain(h, o.r[0]) / 1000 }), range: () => ({ x0: 0, x: 0.06, y0: 0, y: 4, xl: 'n (mol)', yl: 'Q (kJ)' }),
      answers: () => [{ id: 'dh', signed: true, value: K.CHANGES.acid, unit: 'kJ/mol', digits: 0, from: L => L.m }],
      guess: () => 2.2, unit: 'kJ'
    },
    // The blue salt makes the graph. The white one warms the water far more, so one cup of it is enough, and Hess's law gives the rest.
    dissolve: {
      kind: 'react', inputs: ['temp'], need: 6, right: 0, cfg: 'beaker', tol: [8, 16], line: 'start', top: true, fine: true, on: o => o.salt === 'blue',
      make: rnd => ({ room: between(rnd, 18, 27, 1), hot: between(rnd, 58, 62, 1), cup: between(rnd, 30, 90, 0) }),
      setup: h => pour(bench({ kind: 'react', change: 'blue', liquid: 100, cup: h.cup, room: h.room }), 'blue', GRAMS.blue[0]),
      point: (o, h) => ({ x: o.m / K.MOLAR[o.salt], y: taken(o, h) }), range: () => ({ x0: 0, x: 0.12, y0: 0, y: 1.5, xl: 'n (mol)', yl: 'Q (kJ)' }),
      answers: () => [{ id: 'blue', sign: true, value: -K.CHANGES.blue, unit: 'kJ/mol', digits: 1, from: L => L.m },
        { id: 'white', sign: true, table: true, value: -K.CHANGES.white, unit: 'kJ/mol', digits: 1, from: (L, e) => white(e) },
        { id: 'water', sign: true, table: true, value: K.CHANGES.blue - K.CHANGES.white, unit: 'kJ/mol', digits: 1, from: (L, e) => white(e) - L.m }],
      guess: () => 0.6, unit: 'kJ'
    }
  };
  // Copper sulphate: g grams of one of the two go into the beaker
  function pour(s, salt, g) { s.change = salt; s.g = g; s.n = g / K.MOLAR[salt]; return s; }
  // kJ that the salt of a row took in. Below zero: it gave heat out
  const taken = (o, h) => -K.foamGain({ liquid: 100, cup: h.cup, room: h.room }, o.r[0]) / 1000;
  // kJ/mol of the white salt, as the mean of its rows
  function white(e) { const list = e.rows.filter(o => o.salt === 'white').map(o => taken(o, e.h) / (o.m / K.MOLAR.white)); return list.reduce((a, v) => a + v, 0) / list.length; }
  const points = (id, rows, h) => { const p = PRACTICALS[id]; return (p.on ? rows.filter(p.on) : rows).map(o => p.point(o, h)); };
  function wide(rows, least) { return Math.max(least, 10 * Math.ceil(Math.max(0, ...rows.map(o => o.r[0])) / 10)); }
  function tall(list) { const top = 1.15 * Math.max(0, ...list); return [2.5, 5, 10, 15].find(v => v >= top) || 20; }

  // The longest run of readings that stay level and then fall again: where a pure sample freezes. The end of the curve is level too, at the
  // temperature of the room, so a run counts first when a later reading is more than 2 °C lower.
  function level(pts) {
    const p = pts.slice().sort((a, b) => a.x - b.x), runs = []; let run = [];
    p.forEach(q => { run = run.length && Math.abs(q.y - run[0].y) <= 1 ? [...run, q] : [q]; if (run.length === 1) runs.push(run); else runs[runs.length - 1] = run; });
    const longest = l => l.reduce((a, r) => (r.length > a.length ? r : a), []), falls = r => p[p.length - 1].y < r[0].y - 2;
    let best = longest(runs.filter(r => r.length > 2 && falls(r))); if (!best.length) best = longest(runs);
    return { best, after: p.filter(q => best.length && q.x > best[best.length - 1].x) };
  }
  const bestLine = (id, pts) => (id === 'melt' ? (l => ({ m: 0, c: l.reduce((a, q) => a + q.y, 0) / l.length, x: 0 }))(level(pts).best) : Object.assign({ x: 0 }, PRACTICALS[id].line === 'start' ? K.fitZero(pts) : K.fit(pts)));

  // ---------- the student's own line ----------
  // What the student's rings say, in the form that from() takes
  function drawn(id, L) { if (L.length < 2) return { m: 0, c: L[0].y, x: L[0].x }; const m = (L[1].y - L[0].y) / (L[1].x - L[0].x); return { m, c: L[0].y - m * L[0].x, x: L[0].x }; }
  /* Where the rings start: so far from every possible answer that a line nobody has moved is never taken for one that was laid. */
  function start(id, rows, h) {
    const a = PRACTICALS[id].range(rows, h), at = (x, y) => ({ x: a.x0 + (a.x - a.x0) * x, y: a.y0 + (a.y - a.y0) * y }), w = PRACTICALS[id].line;
    return w === 'flat' ? [at(0.5, 0.1)] : w === 'start' ? [{ x: 0, y: 0 }, at(0.75, 0.08)] : [at(0.2, 0.1), at(0.8, 0.1)];
  }
  /* Does the student's line lie away from the readings? A sloping line may be at most 8% of the height of the graph from the best one, at the first and
     the last point. A level line may be as far from the right temperature as a fair answer.
     The answer that the line gives must also be at least "fair", beside the best line's answer or the true one.
     A line within 2% of that height is always close enough (FINE): a finger on a small phone hardly lays it better.
     One reading may be a slip that the student rightly passed by, so a line close to the best one through the others is close enough. Its answer still counts beside the true one
     or the one through all the readings: no point is left out to make a wrong line right. */
  const FINE = 0.02, CLOSE = 0.08;
  function away(id, all, h, rings) {
    const p = PRACTICALS[id], rows = p.on ? all.filter(p.on) : all, L = drawn(id, rings), a = p.range(rows, h), whole = bestLine(id, rows.map(o => p.point(o, h)));
    const off = list => {
      const pts = list.map(o => p.point(o, h)), b = bestLine(id, pts), xs = pts.map(q => q.x);
      const far = p.answers(h).filter(q => !q.table).some(q => [q.value, q.from(whole, { h, rows })].every(v => !(Math.abs(q.from(L, { h, rows: list }) / v - 1) <= p.tol[1] / 100)));
      if (p.line === 'flat') return far;
      const gaps = [Math.min(...xs), Math.max(...xs)].map(x => Math.abs(L.c + L.m * x - b.c - b.m * x));
      return !(Math.max(...gaps) <= (far ? FINE : CLOSE) * (a.y - a.y0));
    };
    return off(rows) && !(rows.length > LEAST && rows.some(o => !off(rows.filter(q => q !== o))));
  }

  // Can the graph be drawn? Null when it can, otherwise the key of what is missing.
  const LEAST = 3;
  function missing(id, rows, h) {
    if (points(id, rows, h).length < LEAST) return 'toastMore';
    if (id === 'dissolve' && !rows.some(o => o.salt === 'white')) return 'toastWhite';
    if (id === 'cool') { const over = rows.slice().sort((a, b) => a.r[0] - b.r[0]).map(o => o.r[1] - h.room); return over[over.length - 1] > 0.6 * over[0] ? 'toastLonger' : null; }
    if (id === 'melt') { const l = level(rows.map(PRACTICALS.melt.point)); return l.best.length < 3 ? 'toastFlat' : l.after.some(q => q.y < l.best[0].y - 2) ? null : 'toastSolid'; }
    return null;
  }
  // Is the set-up right? Null when it is, otherwise the key of what to fix. `read` is the value the student typed.
  const setupValue = (p, h) => (p.cfg === 'thermo' ? h.room : p.cfg === 'weigh' ? h.water : p.cfg === 'beaker' ? h.cup : h.take * 0.025);
  function check(p, h, read) {
    if (typeof read !== 'number' || isNaN(read)) return 'chkEmpty';   // a negative number is a wrong sum, not an empty box
    const off = Math.abs(read - setupValue(p, h));
    return off <= { thermo: 0.3, weigh: 0.15, moles: 0.0004, beaker: 5 }[p.cfg] + 1e-9 ? null : { thermo: 'chkThermo', weigh: 'chkWeigh', moles: 'chkMoles', beaker: 'chkBeaker' }[p.cfg];
  }

  // The number a student typed. signed: books give this value with a minus sign, so −57 and 57 are the same answer.
  const number = (a, text) => (a.signed ? Math.abs(parseFloat(text)) : parseFloat(text));

  const api = { PRACTICALS, WATERS, PURE, METALS, MASSES, STRENGTHS, GRAMS, BENCH, LEAST, bench, pour, points, level, bestLine, drawn, start, away, missing, setupValue, check, number };
  root.HeatPracticals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
