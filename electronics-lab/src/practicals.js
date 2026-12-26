/* The nine practicals: hidden values, set-ups, checks and answers. No page code and no text: messages are returned as keys of strings.json. */
(function (root) {
  const K = root.ElectronicsKernel || require('./kernel.js');
  const between = (rnd, a, b, d) => Number((a + rnd() * (b - a)).toFixed(d)), pick = (rnd, list) => list[Math.floor(rnd() * list.length)];
  const deal = (rnd, list, names) => { const bag = list.slice(), h = {}; names.forEach(n => { h[n] = bag.splice(Math.floor(rnd() * bag.length), 1)[0]; }); return h; };
  const cut = (x, d) => Number(x.toFixed(d));
  const KINDS = ['zener', 'trans', 'rect', 'logic', 'rc', 'ac'], CHIPS = ['P', 'Q', 'R'], GATES = ['and', 'or', 'nand', 'nor', 'xor'], SAME = GATES.slice(0, 4), NETS = Object.keys(K.NET);

  // The capacitor in the closed box is never within 8% of one on the list: naming the nearest one must not be right
  const ROW = [1, 2.2, 3.3, 4.7, 6.8, 10], BOXED = Array.from({ length: 73 }, (_, i) => cut(1.6 + i / 10, 1)).filter(x => ROW.every(c => Math.abs(c / x - 1) > 0.08));

  /* What is on the bench. The names are explained in kernel.js.
     zener: way 'back' or 'forward'.  rect: way 'in', 'half' or 'full';  vdiv, tdiv: V and ms for one square of the screen
     logic: name: the letter on the chip, instead of its gate.  tried: which of the four settings have been seen, for the puzzles
     rc: way 'charge' or 'empty';  t: seconds since the start;  stop: when the timer opens the switch;  phase: rest, go or done */
  const START = {
    zener: { way: 'back', vz: 6.8, r: 8, R: 330, E: 0 }, trans: { ib: 20, vce: 5, v50: 0.68, rb: 0.5, beta: 150, va: 60 }, rect: { way: 'in', top: 7, f: 50, cap: 0, vdiv: 2, tdiv: 5 },
    logic: { gate: 'and', A: 0, B: 0, tried: 1 }, rc: { way: 'empty', R: 100, C: 220, V0: 9, t: 0, stop: 120, phase: 'rest' }, ac: { C: 4.7, f: 50, V: 6 }
  };
  const bench = over => { const kind = over && over.kind || 'zener'; return Object.assign({ kind }, START[kind], over); };
  const SPEED = 5;                                                          // the clock of the capacitor circuit runs five times faster than a real one
  const begin = s => { if (s.kind === 'rc') Object.assign(s, { phase: 'go', t: 0 }); };
  function step(s, dt) { if (s.phase !== 'go') return; s.t = Math.min(s.stop, s.t + dt * SPEED); if (s.t >= s.stop) s.phase = 'done'; }
  const reset = s => (s.kind === 'rc' ? Object.assign(s, { phase: 'rest', t: 0 }) : s);
  const finish = s => { if (s.kind === 'rc') { begin(s); step(s, 1e3); } return s; };   // all at once, for the tests

  // What the two digital meters show
  const shows = s => ({ zener: () => { const q = K.zener(s); return [cut(q.V, 2), cut(q.I, 1)]; }, trans: () => [cut(K.base(s), 3), cut(K.collector(s), 2)], rect: () => [K.peak(s), K.period(s)], logic: () => [K.logic(s)], rc: () => [cut(K.volts(s, s.t), 2)], ac: () => [cut(K.flow(s), 2)] })[s.kind]();

  /* The base current of the output practical comes from 5 V through the resistor RB (kΩ): the base itself keeps 0.7 V */
  const baseFrom = RB => 1000 * (5 - K.DROP) / RB;
  // The upright scale of the output practical begins near the readings, so that their small rise can be seen
  function zoom(low, high) { const span = [0.5, 1, 2, 2.5, 5].find(v => v >= 1.5 * (high - low)) || 10, y0 = Math.floor((low - 0.12 * span) / (span / 5)) * (span / 5); return { y0: cut(y0, 3), y: cut(y0 + span, 3) }; }
  function tall(list, sizes) { const top = 1.02 * Math.max(0, ...list); return sizes.find(v => v >= top) || Number((top * 1.1).toPrecision(2)); }

  /* list: what the student changes from row to row, set(s, x, h): how it gets on the bench. need: readings asked for. tol: percent errors for "good" and "fair" of each answer. sum: how far an answer may be from the student's own line, when 3% is too much.
     names, unit, digits: of the readings. read: how far each may be from the truth before the lab speaks up.
     line: 'zero' runs through zero, 'free' has two free ends, 'steep' too, but it is so steep that everything is compared sideways, 'none': no graph. on(o): is the reading on the part where the line belongs?
     point(o, h): the place of a row on the graph. from(L, h, rows): the answer that the work gives; table: it comes from the table and not from the line; own(result, h): the same, from another answer that was typed.
     range: the scales of the graph. zener and input: a practical that was saved with an older, larger hidden value gets a wider scale, so that all its points stay on the paper.
     spot: digits of a point on the line, enough to work out the answer from two rings that stand close together.
     setting(h): what the student has to type to check the set-up; near: how close is close enough; fix: what to say, and trap(h): a typical wrong value with its own message. */
  const PRACTICALS = {
    zener: {
      kind: 'zener', list: [4, 8, 10, 12, 14, 16, 18], need: 6, right: 1, tol: [[2.5, 5]], sum: 0.02, line: 'steep', close: 0.04, names: ['V', 'I'], unit: ['V', 'mA'], digits: [2, 1], read: [0.02, 0.11],
      make: rnd => ({ vz: between(rnd, 5.6, 7.5, 2), r: between(rnd, 7, 10, 1), most: pick(rnd, [40, 45, 50]) }),
      setup: h => bench({ kind: 'zener', vz: h.vz, r: h.r, R: 330, E: 4 }), set: (s, x) => { s.E = x; }, on: o => o.r[1] >= 2,
      setting: h => 1000 * (18 - 5) / h.most, near: 0.02, fix: 'chkLeast', trap: h => [[18000 / h.most, 'chkHeld'], [13 / h.most, 'chkMilli']],
      point: o => ({ x: o.r[0], y: o.r[1] }), range: (rows, h) => ({ x0: 3, x: K.zener({ ...h, way: 'back', R: 330, E: 18 }).V < 7.95 ? 8 : 9, y0: 0, y: 40, xl: 'V (V)', yl: 'I (mA)' }),
      answers: () => [{ id: 'vz', signed: true, value: h => h.vz, unit: 'V', digits: 2, from: L => L.c }], spot: [2, 1], guess: 12, said: 'mA'
    },
    input: {
      kind: 'trans', list: [5, 10, 20, 40, 60, 80, 100], need: 6, right: 2, tol: [[12, 24]], line: 'steep', names: ['VBE'], unit: ['V'], digits: [3], read: [0.0015],
      make: rnd => ({ v50: between(rnd, 0.66, 0.71, 3), rb: between(rnd, 0.2, 0.5, 2), beta: between(rnd, 100, 200, 0), pin: pick(rnd, [1, 2, 3]) }),
      setup: h => bench({ kind: 'trans', v50: h.v50, rb: h.rb, beta: h.beta, ib: 5, vce: 5 }), set: (s, x) => { s.ib = x; }, on: o => o.x >= 40,
      setting: h => h.pin, near: 0, fix: 'chkPin',
      point: o => ({ x: o.r[0], y: o.x }), range: (rows, h) => { const x0 = cut(Math.floor((K.base({ ...h, ib: 5 }) - 0.005) / 0.01) * 0.01, 2); return { x0, x: cut(x0 + (K.base({ ...h, ib: 100 }) < x0 + 0.147 ? 0.15 : 0.2), 2), y0: 0, y: 100, xl: 'VBE (V)', yl: 'IB (µA)' }; },
      answers: () => [{ id: 'ri', value: inputOhms, unit: 'Ω', digits: 0, from: L => 1e6 * L.m }], spot: [4, 1], guess: 1500, said: 'Ω'
    },
    output: {
      kind: 'trans', list: [2, 4, 6, 8, 10], need: 5, right: 0, tol: [[8, 16]], line: 'free', names: ['IC'], unit: ['mA'], digits: [2], read: [0.015],
      make: rnd => ({ beta: between(rnd, 100, 190, 0), va: between(rnd, 40, 80, 0), RB: pick(rnd, [82, 100, 120]) }),
      setup: h => bench({ kind: 'trans', beta: h.beta, va: h.va, ib: baseFrom(h.RB), vce: 2 }), set: (s, x) => { s.vce = x; },
      setting: h => baseFrom(h.RB), near: 0.02, fix: 'chkBase', trap: h => [[5000 / h.RB, 'chkForgot'], [baseFrom(h.RB) / 1000, 'chkMicro']],
      point: o => ({ x: o.x, y: o.r[0] }), range: rows => ({ x0: 0, x: 10, xl: 'VCE (V)', yl: 'IC (mA)', ...zoom(Math.min(...rows.map(o => o.r[0]), 99), Math.max(...rows.map(o => o.r[0]), 0)) }),
      answers: () => [{ id: 'ro', value: h => 1e3 * h.va / (h.beta * baseFrom(h.RB)), unit: 'kΩ', digits: 1, from: L => 1 / L.m }], spot: [1, 3], guess: 12, said: 'kΩ'
    },
    gain: {
      kind: 'trans', list: [10, 20, 30, 40, 50, 60], need: 5, right: 1, tol: [[3, 6]], line: 'zero', names: ['IC'], unit: ['mA'], digits: [2], read: [0.015],
      make: rnd => ({ beta: between(rnd, 80, 220, 0), show: 2 * between(rnd, 11, 46, 0) }),
      setup: h => bench({ kind: 'trans', beta: h.beta, va: 1e9, ib: 10, vce: 5 }), set: (s, x) => { s.ib = x; },
      setting: h => h.show, near: 1.01, fix: 'chkScale',
      point: o => ({ x: o.x, y: o.r[0] }), range: rows => ({ x0: 0, x: 70, y0: 0, y: tall(rows.map(o => o.r[0]), [5, 10, 15]), xl: 'IB (µA)', yl: 'IC (mA)' }),
      answers: () => [{ id: 'beta', value: h => h.beta, unit: '', digits: 0, from: L => 1000 * L.m }], spot: [1, 2], guess: 160, said: ''
    },
    rect: {
      kind: 'rect', list: ['in', 'half', 'full'], need: 3, right: 0, tol: [[5, 10], [5, 10], [6, 12]], line: 'none', names: ['Vₚ', 'T'], unit: ['V', 'ms'], digits: [1, 1], read: [0.16, 0.16],
      make: rnd => ({ f: between(rnd, 64, 95, 0), top: between(rnd, 6, 7.8, 1), cells: pick(rnd, [3, 4, 6, 7]), div: pick(rnd, [2, 5, 10]) }),
      setup: h => bench({ kind: 'rect', way: 'in', f: h.f, top: h.top }), set: (s, x) => { s.way = x; },
      setting: h => h.cells * h.div, near: 0.02, fix: 'chkSquares',
      answers: () => [
        { id: 'f', value: h => h.f, unit: 'Hz', digits: 1, table: true, from: (L, h, rows) => 1000 / got(rows, 'in')[1] },
        { id: 'f2', value: h => 2 * h.f, unit: 'Hz', digits: 1, table: true, from: (L, h, rows) => 1000 / got(rows, 'full')[1] },
        { id: 'rms', value: h => h.top / Math.SQRT2, unit: 'V', digits: 2, table: true, from: (L, h, rows) => got(rows, 'in')[0] / Math.SQRT2 }], guess: 40, said: ''
    },
    gates: chips(GATES, 'gates', { right: 1, guess: 8, make: rnd => ({ pin: pick(rnd, [3, 5, 6, 8, 9, 10, 11, 12, 13]) }), setting: h => h.pin, near: 0, fix: 'chkCount' }),
    morgan: chips(SAME, 'morgan', { right: 2, guess: 3, make: rnd => ({ most: pick(rnd, [2.5, 3, 4, 5]) }), setting: h => 3000 / h.most, near: 0.02, fix: 'chkLed', trap: h => [[5000 / h.most, 'chkGlow'], [3 / h.most, 'chkMilli']] }),
    charge: {
      kind: 'rc', list: [5, 10, 15, 20, 25, 30], need: 5, right: 2, tol: [[4, 8], [4, 8]], line: 'zero', names: ['V'], unit: ['V'], digits: [2], read: [0.02],
      make: rnd => ({ R: pick(rnd, [68, 82, 100]), C: 10 * between(rnd, 18, 40, 0), V0: between(rnd, 8, 12, 1) }),
      setup: h => bench({ kind: 'rc', R: h.R, C: h.C, V0: h.V0, stop: 5 }), set: (s, x) => { reset(Object.assign(s, { stop: x })); },
      setting: h => h.R, near: 0.02, fix: 'chkBands', trap: h => [10, 100, 1000, 0.1, 0.01].map(q => [h.R * q, 'chkThird']),
      point: (o, h) => ({ x: o.x, y: o.r[0] > 0 ? Math.log(h.V0 / o.r[0]) : 0 }), range: () => ({ x0: 0, x: 32, y0: 0, y: 3, xl: 't (s)', yl: 'ln(V₀/V)' }),
      answers: () => [{ id: 'tau', value: K.tau, unit: 's', digits: 1, from: L => 1 / L.m }, { id: 'C', value: h => h.C, unit: 'µF', digits: 0, from: (L, h) => 1000 / L.m / h.R, own: (r, h) => 1000 * r.tau / h.R }], spot: [1, 2], guess: 10, said: 's'
    },
    accap: {
      kind: 'ac', list: ROW, need: 5, right: 0, tol: [[4, 8], [4, 8]], line: 'zero', names: ['I'], unit: ['mA'], digits: [2], read: [0.02],
      make: rnd => ({ f: between(rnd, 64, 95, 0), V: 0.2 * between(rnd, 21, 44, 0), X: pick(rnd, BOXED) }),
      setup: h => bench({ kind: 'ac', f: h.f, V: cut(h.V, 1), C: 1 }), set: (s, x) => { s.C = x; },
      setting: h => cut(h.V, 1), near: 0.11, fix: 'chkScale',
      point: o => ({ x: o.x, y: o.r[0] }), range: rows => ({ x0: 0, x: 11, y0: 0, y: tall(rows.map(o => o.r[0]), [15, 20, 25, 30, 40, 50, 60]), xl: 'C (µF)', yl: 'I (mA)' }),
      answers: () => [{ id: 'freq', value: h => h.f, unit: 'Hz', digits: 1, from: (L, h) => 159.155 * L.m / h.V }, { id: 'X', value: h => h.X, unit: 'µF', digits: 2, from: (L, h) => hiddenFlow(h) / L.m }], spot: [2, 1], guess: 15, said: 'mA'
    }
  };
  // The two practicals with three closed boxes. One setting of the switches is a row: P01 is chip P with A = 0 and B = 1
  function chips(list, id, more) {
    const nets = id === 'morgan';
    return { kind: 'logic', list: CHIPS.flatMap(c => ['00', '01', '10', '11'].map(x => c + x)), need: 6, tol: null, line: 'none', names: ['Y'], unit: [''], digits: [0], read: [0.5], said: '', gates: list, ...more,
      make: rnd => ({ ...deal(rnd, nets ? NETS : GATES, CHIPS), ...more.make(rnd) }), setup: h => { const s = bench({ kind: 'logic' }); PRACTICALS[id].set(s, 'P00', h); return s; },
      set: (s, x, h) => { Object.assign(s, { gate: h[x[0]], name: x[0], shut: !nets, A: Number(x[1]), B: Number(x[2]) }); },
      answers: h => CHIPS.map(c => ({ id: c, value: () => (h ? nets ? K.NET[h[c]].same : h[c] : null), list })) };
  }
  const got = (rows, x) => (rows.find(o => o.x === x) || { r: [NaN, NaN] }).r;
  const hiddenFlow = h => cut(K.flow({ f: h.f, V: cut(h.V, 1), C: h.X }), 2);
  // The steep part of the base curve between 40 and 100 µA, as the slope of the best line through the readings that a perfect meter would give there
  function inputOhms(h) { return 1e6 * K.fit([40, 60, 80, 100].map(ib => ({ x: ib, y: K.base({ ...h, ib }) }))).m; }

  const answers = (id, h) => PRACTICALS[id].answers(h).map(a => ({ ...a, value: a.value(h) }));
  const graphed = id => PRACTICALS[id].line !== 'none';
  const choose = (id, s, x, h) => PRACTICALS[id].set(s, x, h);
  // A row of the table. x: what was chosen; r: the readings that were typed; truth: what the lab showed; room: how exactly it can be read there
  const row = (id, s, x, r) => { const all = shows(s), truth = id === 'input' ? all.slice(0, 1) : all.slice(-PRACTICALS[id].names.length); return { x, r: r || truth, truth, room: id === 'rect' ? [0.16 * s.vdiv, 0.16 * s.tdiv] : PRACTICALS[id].read }; };
  const points = (id, rows, h) => (graphed(id) ? rows.map(o => PRACTICALS[id].point(o, h)) : []);
  const fitted = (id, rows) => (PRACTICALS[id].on ? rows.filter(PRACTICALS[id].on) : rows);                  // the readings that the line belongs to
  const axes = (id, rows, h) => (graphed(id) ? PRACTICALS[id].range(rows, h) : { x0: 0, x: 1, y0: 0, y: 1, xl: '', yl: '' });
  // A steep line is kept as x = c + m y, every other one as y = c + m x
  const steep = id => PRACTICALS[id].line === 'steep', turned = q => ({ x: q.y, y: q.x });
  function best(id, rows, h) { if (!graphed(id)) return null; const pts = points(id, fitted(id, rows), h); return PRACTICALS[id].line === 'zero' ? K.fitZero(pts) : K.fit(steep(id) ? pts.map(turned) : pts); }
  function drawn(id, rings) {                                                                                  // the student's line, from its rings
    if (!graphed(id) || !rings) return null; const [p, q] = (rings.length === 1 ? [{ x: 0, y: 0 }, rings[0]] : rings).map(r => (steep(id) ? turned(r) : r));
    const m = (q.y - p.y) / (q.x - p.x); return { m, c: p.y - m * p.x };
  }
  // Where the rings start: so far from every possible answer that a line nobody has moved is never marked as good
  function start(id, a) {
    const at = (x, y) => ({ x: a.x0 + (a.x - a.x0) * x, y: a.y0 + (a.y - a.y0) * y });
    return { zero: [at(0.75, 0.08)], free: [at(0.2, 0.85), at(0.8, 0.15)], steep: [at(0.3, 0.2), at(0.15, 0.8)] }[PRACTICALS[id].line];
  }

  /* Does the student's line lie away from the readings? At the first and the last point it may be at most 8% of the height of the graph from the best one
     (a steep line: of its width; 4% for the Zener diode, where that is 0.2 V).
     The answer that the line gives must also be at least "fair", beside the true one or that of the best line through all the readings.
     A line within 2% is always close enough (FINE): a finger on a small phone hardly lays it better.
     One reading may be a slip that the student rightly passed by, so a line close to the best one through the others is close enough, but its answer is still compared as above. */
  const FINE = 0.02, CLOSE = 0.08, LEAST = 3;
  function away(id, rows, h, rings) {
    if (!graphed(id)) return false; const p = PRACTICALS[id], a = axes(id, rows, h), L = drawn(id, rings), whole = best(id, rows, h), across = steep(id) ? a.x - a.x0 : a.y - a.y0;
    const far = answers(id, h).some((q, i) => [q.value, q.from(whole, h, rows)].every(v => !(Math.abs(q.from(L, h, rows) / v - 1) <= p.tol[i][1] / 100)));
    const off = list => { const b = best(id, list, h), xs = points(id, fitted(id, list), h).map(q => (steep(id) ? q.y : q.x)); return !([Math.min(...xs), Math.max(...xs)].every(x => Math.abs(L.c + L.m * x - b.c - b.m * x) <= (far ? FINE : p.close || CLOSE) * across)); };
    return off(rows) && !(fitted(id, rows).length > LEAST && fitted(id, rows).some(o => !off(rows.filter(q => q !== o))));
  }

  // Is x the value v, rounded to two figures? How many figures were typed? 1.30 has three; the zeros at the end of 1100 do not count, because it may be a rounded 1127
  const short = (x, v) => { const u = 10 ** (Math.floor(Math.log10(v)) - 1); return Math.abs(x / u - Math.round(x / u)) < 1e-6 && Math.abs(x - v) <= 0.55 * u; };
  const figures = text => { const s = String(text).split(/e/i)[0], d = s.replace(/\D/g, '').replace(/^0+/, ''); return (/[.,]/.test(s) ? d : d.replace(/0+$/, '')).length; };
  const exact = (x, v) => x === Number(v.toPrecision(3));   // 330 for 330.3 is right to three figures
  const rounded = (a, x, v, text) => short(x, v) && !(number(a, text) === x && figures(text) > 2);

  // What the tests of one chip leave open: the gates that would have done the same
  const table = (id, rows, c, key = 'truth') => { const list = rows.filter(o => o.x[0] === c); return PRACTICALS[id].gates.filter(g => list.every(o => K.GATE[g](Number(o.x[1]), Number(o.x[2])) === o[key][0])); };
  const open = (id, rows) => CHIPS.filter(c => table(id, rows, c).length > 1);

  /* The mark. wrote: the readings that are not what the lab showed, as [row, place]. math: the answers that do not follow from the student's own line or table. unit: such an answer has the right figures, but is a thousand times too large or too small.
     coarse: an answer that only the rounding to two figures took out of "good". off: the line lies away from the readings. wrong: the chips with the wrong gate. "Good" needs all lists to be empty. */
  function mark(id, h, rows, rings, result, typed = {}) {
    const p = PRACTICALS[id], list = answers(id, h), wrote = [], math = [], unit = [], coarse = [], wrong = [];
    rows.forEach((o, n) => o.r.forEach((v, i) => { if (Math.abs(v - o.truth[i]) > o.room[i] + 1e-9) wrote.push([n, i]); }));
    if (p.gates) { list.forEach(q => { if (result[q.id] !== q.value) wrong.push(q.id); }); return { errors: list.map(() => null), wrote, math, unit, coarse, wrong, off: false, level: wrong.length > 1 ? 'poor' : wrong.length || wrote.length ? 'fair' : 'good' }; }
    const errors = list.map(q => (result[q.id] / q.value - 1) * 100), L = drawn(id, rings);
    list.forEach((q, i) => {
      const x = result[q.id], own = q.from(L, h, rows); if (!(own > 0)) return;
      const right = [own, q.own ? q.own(result, h) : own], near = v => Math.abs(x / v - 1) <= (p.sum || 0.03) || rounded(q, x, v, typed[q.id]);
      if (!right.some(near)) { math.push(q.id); if (right.some(v => [1e3, 1e-3, 1e6, 1e-6].some(f => Math.abs(x / v / f - 1) <= 0.03))) unit.push(q.id); }
      else if (Math.abs(errors[i]) > p.tol[i][0] && Math.abs(own / q.value - 1) * 100 <= p.tol[i][0] && rounded(q, x, own, typed[q.id]) && !exact(x, own)) coarse.push(q.id);
    });
    const within = n => errors.every((e, i) => Math.abs(e) <= p.tol[i][n]), off = away(id, rows, h, rings), clean = !wrote.length && !math.length && !off;
    return { errors, wrote, math, unit, coarse, wrong, off, level: !within(1) ? 'poor' : !within(0) || !clean ? 'fair' : 'good' };
  }

  // Can the next step be opened? Null when it can, otherwise the key of what is missing.
  const missing = (id, rows) => (PRACTICALS[id].gates ? (open(id, rows).length ? 'needChips' : null) : id === 'rect' ? (rows.length < 3 ? 'toastAll' : null) : rows.length < LEAST ? 'toastMore' : fitted(id, rows).length < LEAST ? 'toastSteep' : null);
  // Can a reading be taken? Null when it can, otherwise the key of what is in the way. The screen is 10 squares wide and has 4 above its middle line
  const unready = s => (s.phase === 'rest' ? 'toastRun' : s.phase === 'go' ? 'toastWait' : s.kind !== 'rect' ? null : K.peak(s) > 4 * s.vdiv ? 'toastHigh' : 1.02 * K.period(s) > 10 * s.tdiv ? 'toastWide' : null);

  // Is the set-up right? Null when it is, otherwise the key of what to fix. near: a part of the value where it is worked out, otherwise its own unit
  function check(id, h, read) {
    const p = PRACTICALS[id], v = p.setting(h), like = x => Math.abs(read / x - 1) <= 0.02; if (!(read >= 0)) return 'chkEmpty';
    if (p.near === 0.02 ? like(v) : Math.abs(read - v) <= p.near + 1e-9) return null;
    const known = (p.trap ? p.trap(h) : []).find(([x]) => like(x)); return known ? known[1] : p.fix;
  }
  // What "work it out for me" types
  const helped = (id, h) => String(Number(PRACTICALS[id].setting(h).toPrecision(3)));

  // The number a student typed. signed: this value can also be written with a minus sign, so −7.2 and 7.2 are the same answer.
  const number = (a, text) => (a.signed ? Math.abs(parseFloat(text)) : parseFloat(text));

  const api = { PRACTICALS, KINDS, CHIPS, GATES, SAME, NETS, SPEED, LEAST, bench, begin, step, reset, finish, shows, choose, answers, graphed, steep, row, points, fitted, axes, best, drawn, start, away, table, open, mark, missing, unready, check, helped, baseFrom, inputOhms, hiddenFlow, number };
  root.ElectronicsPracticals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
