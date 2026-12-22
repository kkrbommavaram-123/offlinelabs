/* The six activities: what can be changed, what stays the same, hidden values, readings, graphs and questions.
   No DOM and no text: messages are returned as keys of strings.json. */
(function (root) {
  const K = root.MeasureKernel || require('./kernel.js');
  const F = root.OfflineFair || require('../../shared/fair.js');
  const between = (rnd, a, b, d = 0) => Number((a + rnd() * (b - a)).toFixed(d));
  const round = (x, step) => Number((Math.round(x / step) * step).toFixed(2));

  const SIDES = { three: 3, four: 4, five: 5, six: 6, eight: 8 };
  const LONG = { pencil: 7.4, key: 5.2, leaf: 6.3 };   // cm
  const BAG = [1.1, 0.8, 1.25, 0.9, 1.2, 0.75, 1, 1.15];

  /* A bench is plain data. Things a child can change have the same names as in `choices`.
     ruler:  long: cm, the real length of the pencil     angle: arm: where the arm of the protractor points
     mix:    poured: the hot water is in the jug         tile:  laid: tiles or cubes laid so far
     spring: bag: how heavy each marble is               chance: seed: makes this set of throws, or null before the throw */
  const BENCH = {
    ruler: h => ({ start: 0, thing: 'pencil', lie: 'along', long: h.long || LONG.pencil }),
    angle: () => ({ shape: 'three', size: 'small', stand: 'flat', arm: 0 }),
    mix: () => ({ hot: 1, cold: 2, temp: 60, poured: false }),
    tile: () => ({ wide: 1, string: 20, layers: 1, laid: 0 }),
    spring: h => ({ marbles: 0, spring: 'soft', size: 'small', bag: h.bag || BAG }),
    chance: () => ({ throws: 10, what: 'coin', kids: 10, seed: null })
  };
  const long = b => (b.thing === 'pencil' ? b.long : LONG[b.thing]);
  const end = b => K.endsAt({ start: b.start, slanted: b.lie === 'slant' }, long(b));
  const corner = b => K.corner(SIDES[b.shape]);
  const spread = b => K.spread(K.run(b));

  /* choices: what the bench lets a child change;  things: the cards of the plan;  change: what the question asks about
     need: readings asked for;  right: number of the right guess
     read(b): what the instrument shows now;  step: how finely it is read;  slack: how far off a reading may be
     wait(b): key of what is still to be done;  top, tick, grid, major, near: the axis of the graph, its smallest step, its
     lines, its numbers, and how far off a bar or a point may be */
  const ACTIVITIES = {
    ruler: {
      choices: { start: [0, 1, 2, 3, 4, 5], thing: ['pencil', 'key', 'leaf'], lie: ['along', 'slant'] },
      things: ['start', 'thing', 'lie'], change: 'start', need: 4, right: 2, unit: 'cm', step: 0.1, slack: 0.15,
      top: 10, tick: 0.1, grid: 0.5, major: 1, near: 0.2,
      make: rnd => ({ long: between(rnd, 6.1, 8.9, 1) }),
      read: b => end(b) - b.start, wait: () => null,
      hint: (b, v) => (b.start && Math.abs(v - end(b)) < 0.2 ? 'hint.end' : null),
      asks: () => [
        { id: 'gap', right: 7, slack: 0, unit: 'cm' },
        { id: 'small', right: 10, slack: 0, unit: '' },
        { id: 'slant', of: ['short', 'long', 'true'], text: 'len', right: 'short' }]
    },
    angle: {
      choices: { shape: ['three', 'four', 'five', 'six', 'eight'], size: ['small', 'big'], stand: ['flat', 'turned'] },
      things: ['shape', 'size', 'stand'], change: 'shape', need: 5, right: 0, unit: '°', step: 1, slack: 1,
      top: 180, tick: 1, grid: 10, major: 30, near: 2,
      make: () => ({}),
      read: b => b.arm, wait: b => (Math.abs(b.arm - corner(b)) > 1 ? 'waitArm' : null),
      hint: (b, v) => (b.shape !== 'four' && Math.abs(v - (180 - b.arm)) <= 2 ? 'hint.row' : null),
      asks: rows => [
        { id: 'square', of: rows.map(o => o.shape), text: 'shape', right: 'four' },
        { id: 'sum', right: 180, slack: 3, unit: '°' },
        { id: 'big', of: ['wide', 'narrow', 'same'], text: 'turn', right: 'same' }]
    },
    mix: {
      choices: { hot: [1, 2, 3, 4], cold: [1, 2, 3], temp: [40, 60, 80] },
      things: ['hot', 'cold', 'temp'], change: 'hot', need: 4, right: 1, unit: '°C', step: 1, slack: 1.05,
      top: 80, tick: 1, grid: 2, major: 10, near: 1.5,
      make: () => ({}),
      read: b => (b.poured ? K.mix(b.cold, b.hot, b.temp) : K.COLD), wait: b => (b.poured ? null : 'waitPour'),
      asks: () => [
        { id: 'half', right: 50, slack: 0.5, unit: '°C' },
        { id: 'same', right: 40, slack: 0.5, unit: '°C' },
        { id: 'line', right: 2, slack: 0, unit: '°C' }]
    },
    tile: {
      choices: { wide: [1, 2, 3, 4, 5], string: [12, 16, 20], layers: [1, 2, 3] },
      things: ['wide', 'string', 'layers'], change: 'wide', need: 5, right: 1, unit: '', step: 1, slack: 0,
      top: 30, tick: 1, grid: 1, major: 5, near: 0,
      make: () => ({}),
      read: b => b.laid, wait: b => (b.laid < K.tiles(b) ? 'waitFill' : null),
      asks: rows => [
        { id: 'best', right: rows.reduce((a, o) => (o.value > a.value ? o : a)).wide, slack: 0, unit: 'cm' },
        { id: 'rows', right: 28, slack: 0, unit: '' },
        { id: 'box', right: 36, slack: 0, unit: '' }]
    },
    spring: {   // the only graph with points and a line
      choices: { marbles: [0, 1, 2, 3, 4, 5, 6, 7, 8], spring: ['soft', 'stiff'], size: ['small', 'big'] },
      things: ['marbles', 'spring', 'size'], change: 'marbles', need: 5, right: 0, unit: 'cm', step: 0.1, slack: 0.15, line: true,
      top: 25, tick: 0.2, grid: 1, major: 5, near: 0.4, across: 10, lineNear: 0.7,
      make: rnd => ({ bag: BAG.map(() => between(rnd, 0.7, 1.3, 2)) }),
      read: b => K.spring(b, b.bag), wait: () => null,
      asks: (rows, line) => [
        { id: 'ten', right: line[1], slack: 0.6, unit: 'cm', step: 0.1 },
        { id: 'each', right: (line[1] - line[0]) / 10, slack: 0.25, unit: 'cm', step: 0.1 },
        { id: 'off', of: ['small', 'join', 'bad'], text: 'off', right: 'small' }]
    },
    chance: {
      choices: { throws: [10, 50, 200, 1000], what: ['coin', 'spinner', 'die'], kids: [5, 10, 20] },
      things: ['throws', 'what', 'kids'], change: 'throws', need: 4, right: 1, unit: '', step: 1, slack: 1.1,
      top: 100, tick: 1, grid: 5, major: 10, near: 1.5,
      make: () => ({}),
      read: b => { if (b.seed == null) return 0; const s = spread(b); return s.high - s.low; }, wait: b => (b.seed == null ? 'waitThrow' : null),
      hint: (b, v) => { const s = spread(b); return Math.abs(v - s.high) <= 1 || Math.abs(v - s.low) <= 1 ? 'hint.gap' : null; },
      // When two rows share the smallest gap, both are right, and the feedback names the one with more throws.
      asks: rows => { const least = Math.min(...rows.map(o => o.value)), all = rows.filter(o => o.value === least).map(o => o.throws); return [
        { id: 'close', right: Math.max(...all), also: all, slack: 0, unit: '' },
        { id: 'next', of: ['star', 'number', 'equal'], text: 'next', right: 'equal' },
        { id: 'fifty', of: ['always', 'near', 'never'], text: 'fifty', right: 'near' }]; }
    }
  };
  const ORDER = Object.keys(ACTIVITIES);
  const keep = p => p.things.filter(v => v !== p.change);
  const check = (p, marks) => F.plan(p.things, p.change, marks);
  const plan = p => Object.fromEntries(p.things.map(v => [v, v === p.change ? 'change' : 'same']));

  // One line of the table, from the bench and what the child read
  function row(id, b, value) {
    const o = { value };
    Object.keys(ACTIVITIES[id].choices).forEach(v => { o[v] = b[v]; });
    return o;
  }
  const about = Object.fromEntries(ORDER.map(id => [id, ACTIVITIES[id].change]));   // what each line is about
  const shows = (id, b) => round(ACTIVITIES[id].read(b), ACTIVITIES[id].step);      // the reading as a careful child writes it down
  const misread = (id, b, value) => Math.abs(value - ACTIVITIES[id].read(b)) > ACTIVITIES[id].slack + 1e-9;
  const hint = (id, b, value) => (ACTIVITIES[id].hint && ACTIVITIES[id].hint(b, value)) || 'readAgain.' + id;   // what to say about a wrong reading
  // Things that changed although they should stay as they were given: the reading does not count.
  const unfair = (id, o, h) => F.slips(keep(ACTIVITIES[id]), BENCH[id](h), o);
  const counted = rows => rows.filter(o => !o.slips);
  const missing = (id, rows) => (counted(rows).length < ACTIVITIES[id].need ? 'more' : null);
  // Lines stand in the order of the choices, so that the graph shows a pattern
  const sorted = (id, rows) => { const all = ACTIVITIES[id].choices[about[id]]; return rows.slice().sort((x, y) => all.indexOf(x[about[id]]) - all.indexOf(y[about[id]])); };

  // ---------- the graph ----------
  /* Bars: `drawn` holds the height of each bar. Points (spring): it is { at: [[across, up], ...], line: null or [height at 0, height at 10] }.
     wrong() gives the positions of the bars or points that are not right yet. */
  const points = rows => counted(rows).map(o => [o.marbles, o.value]);
  const wrong = (id, rows, drawn) => {
    const p = ACTIVITIES[id], off = (a, b) => !(Math.abs(a - b) <= p.near + 1e-9);
    return counted(rows).map((o, i) => i).filter(i => (p.line ? drawn.at[i][0] !== counted(rows)[i].marbles || off(drawn.at[i][1], counted(rows)[i].value) : off(drawn[i] || 0, counted(rows)[i].value)));
  };
  // The line against the best line through the child's readings: null when it is good, otherwise what is wrong with it
  function wrongLine(id, rows, line) {
    const pts = points(rows), best = K.fit(pts), at = x => line[0] + (line[1] - line[0]) * x / 10 - best.a - best.b * x, u = at(pts[0][0]), v = at(pts[pts.length - 1][0]), near = ACTIVITIES[id].lineNear;
    if (Math.abs(u) <= near && Math.abs(v) <= near) return null;
    if (Math.abs(u + v) >= Math.abs(v - u)) return u + v > 0 ? 'high' : 'low';
    return v > u ? 'steep' : 'flat';
  }
  const bestLine = rows => { const f = K.fit(points(rows)); return [round(f.a, 0.2), round(f.a + 10 * f.b, 0.2)]; };
  const drawnRight = (id, rows) => { const p = ACTIVITIES[id]; return p.line ? { at: points(rows).map(([x, y]) => [x, round(y, p.tick)]), line: null } : counted(rows).map(o => round(o.value, p.tick)); };
  const drawnStart = (id, rows) => (ACTIVITIES[id].line ? { at: counted(rows).map(() => [0, 0]), line: null } : counted(rows).map(() => 0));

  // ---------- the questions at the end ----------
  const asks = (id, rows, drawn) => ACTIVITIES[id].asks(counted(rows), drawn && drawn.line);
  const right = (q, a) => (q.of ? a === q.right : a !== '' && a != null && [q.right, ...(q.also || [])].some(x => Math.abs(Number(a) - x) <= q.slack + 1e-9));

  const api = { ACTIVITIES, ORDER, BENCH, SIDES, LONG, round, long, end, corner, spread, about, shows, keep, check, plan, row, misread, hint, unfair, counted, missing, sorted, wrong, wrongLine, bestLine, drawnRight, drawnStart, asks, right };
  root.MeasurePracticals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
