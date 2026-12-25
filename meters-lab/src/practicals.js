/* The nine practicals: hidden values, set-ups, checks and answers. No page code and no text: messages are returned as keys of strings.json. */
(function (root) {
  const K = root.MeterKernel || require('./kernel.js');
  const between = (rnd, a, b, d) => Number((a + rnd() * (b - a)).toFixed(d));
  const pick = (rnd, list) => list[Math.floor(rnd() * list.length)];
  const mean = list => list.reduce((a, b) => a + b, 0) / list.length;
  const PLACES = [10, 20, 40, 60, 80, 100], LOADS = [1, 1.5, 2, 3, 5, 10], RHEO = [0.5, 2, 4, 6, 9], BOXES = [1, 2, 3, 5, 7, 10, 15], HIGH = [3, 3.5, 4, 5, 6, 8], PUSH = [0.2, 0.4, 0.6, 0.8, 0.9], BATHS = [10, 20, 30, 40, 50, 60, 70, 80], FAR = [10, 15, 20, 30, 40, 60];
  const OHMS = [220, 330, 470, 680, 1000, 1500, 2200, 3300, 4700, 6800], KINDS = ['resistor', 'capacitor', 'diode', 'led'], TUBES = ['A', 'B', 'C', 'D'];

  /* What is on the bench. at: the contact on the wire, cm; the other names are explained in kernel.js.
     touch: the leads of the multimeter touch each other, and it shows their own resistance, lead */
  const bench = over => Object.assign({ kind: 'length', wire: 'medium', rheo: 4, at: 50, cell: 'fresh', load: 0, which: 'one', other: 'dry', join: 'one', R1: 4, R2: 6, box: 5, high: 4, G: 80, k: 25, shunt: false, S: 100, way: 'volts', top: 3, add: 3920, push: 0.6, bath: 20, lamp: 'medium', d: 20, part: 'resistor', value: 1000, turn: 1, dir: 1, swap: false, test: 'ohm', time: 0, done: 1, touch: false, lead: 0, wiring: 'parallel', lamps: [1, 0, 0], kettle: false, blown: false, volt: 'side', amp: 'row', turned: false }, over);

  // R·l/(100-l), and the resistance of a galvanometer from its half deflection
  const byBridge = o => o.box * o.r[0] / (100 - o.r[0]), byHalf = o => o.x * 1000 * o.r[1] / (o.x * 1000 - o.r[1]);
  const got = (rows, x) => { const o = rows.find(q => q.x === x); return o ? byBridge(o) : null; };
  // The temperature at which the thermistor of this table shows R: between two readings its logarithm runs almost straight.
  function fromTable(rows, R) {
    const s = rows.slice().sort((a, b) => a.x - b.x), y = o => Math.log(o.r[1]); let i = s.findIndex(o => o.r[1] <= R); i = Math.min(s.length - 1, Math.max(1, i < 0 ? s.length - 1 : i));
    return s[i - 1].x + (s[i].x - s[i - 1].x) * (Math.log(R) - y(s[i - 1])) / (y(s[i]) - y(s[i - 1]));
  }

  /* field: what the student changes from row to row, and list: the values. need: readings asked for. tol: percent errors for "good" and "fair".
     truth(s): what the scales show, or where they balance. read: how far a reading may be from that before the lab speaks up.
     point(o, h, rows): its place on the graph, or null. line: 'zero' leaves from zero, 'axis' has one end that slides on the upright axis,
     'free' has two free ends, 'none': no graph. from(line, h, rows): the answer that the work gives; table: it comes from the table, not from the line.
     first(h): the bench while the set-up is checked. setting(h): the right value there, near: how close is close enough, fix: what to say. */
  const scale = { setting: h => h.show, near: 0.11, fix: 'chkScale' };
  const PRACTICALS = {
    length: {
      kind: 'length', field: 'at', list: PLACES, need: 5, right: 1, tol: [5, 10], read: [0.04],
      make: rnd => ({ ohm: between(rnd, 4, 8, 1), amps: between(rnd, 0.2, 0.34, 2) }),
      setup: h => bench({ ohm: h.ohm, amps: h.amps, at: 0 }), first: () => ({ at: 100 }), setting: h => h.amps, near: 0.006, fix: 'chkDial',
      truth: s => [K.wire(s).volts], point: o => ({ x: o.x, y: o.r[0] }), range: () => ({ x0: 0, x: 100, y0: 0, y: 3, xl: 'L (cm)', yl: 'V (V)' }),
      answers: h => [{ id: 'k', value: h.ohm * h.amps * 10, unit: 'mV/cm', digits: 1, from: L => 1000 * L.m }, { id: 'ohm', value: h.ohm, unit: 'Ω', digits: 2, from: (L, h) => 100 * L.m / h.amps, own: (r, h) => r.k / 10 / h.amps }], guess: () => 0.6, unit: 'V'
    },
    cell: {
      kind: 'cell', field: 'load', list: LOADS, need: 5, right: 2, tol: [8, 16], read: [0.03, 0.04], line: 'axis',
      make: rnd => ({ emf: between(rnd, 1.4, 1.6, 2), r: between(rnd, 0.7, 1.6, 1) }),
      setup: h => bench({ kind: 'cell', emf: h.emf, r: h.r }), first: () => ({ load: 0 }), setting: h => h.emf, near: 0.03, fix: 'chkDial',
      truth: s => { const c = K.cell(s); return [c.amps, c.volts]; }, point: o => ({ x: o.r[0], y: o.r[1] }), range: () => ({ x0: 0, x: 1, y0: 0, y: 2, xl: 'I (A)', yl: 'V (V)' }),
      answers: h => [{ id: 'emf', value: h.emf, unit: 'V', digits: 2, from: L => L.c }, { id: 'r', value: h.r, unit: 'Ω', digits: 2, from: L => -L.m }], guess: () => 1.2, unit: 'V'
    },
    potent: {
      kind: 'potent', field: 'rheo', list: RHEO, need: 5, right: 0, tol: [4, 8], read: [0.7, 0.7],
      make: rnd => ({ emf: between(rnd, 1.2, 1.55, 2), show: between(rnd, 22, 78, 1) }),
      setup: h => bench({ kind: 'potent', emf: h.emf, rheo: 2 }), first: h => ({ at: h.show }), ...scale,
      truth: s => ['one', 'two'].map(which => K.potentAt({ ...s, which })), point: o => ({ x: o.r[0], y: o.r[1] }), range: () => ({ x0: 0, x: 80, y0: 0, y: 100, xl: 'l₁ (cm)', yl: 'l₂ (cm)' }),
      answers: h => [{ id: 'two', value: h.emf, unit: 'V', digits: 2, from: L => K.STANDARD * L.m }], guess: () => 60, unit: 'cm'
    },
    // R1 and R2 stand on the line by themselves. The other two points show whether the laws hold.
    bridge: {
      kind: 'bridge', field: 'join', list: K.JOIN, need: 4, right: 2, tol: [5, 10], read: [0.7],
      make: rnd => ({ R1: between(rnd, 3, 5, 1), R2: between(rnd, 6, 9, 1), show: between(rnd, 22, 78, 1) }),
      setup: h => bench({ kind: 'bridge', R1: h.R1, R2: h.R2, box: 5 }), first: h => ({ at: h.show }), ...scale,
      truth: s => [K.bridgeAt(s)],
      point: (o, h, rows) => { const a = got(rows, 'one'), b = got(rows, 'two'), x = { one: a, two: b, series: a && b && a + b, parallel: a && b && a * b / (a + b) }[o.x]; return x ? { x, y: byBridge(o) } : null; }, range: () => ({ x0: 0, x: 16, y0: 0, y: 16, xl: 'R₁, R₂ → X (Ω)', yl: 'X (Ω)' }),
      answers: h => ['series', 'parallel'].map(join => ({ id: join, value: K.joined({ ...h, join }), unit: 'Ω', digits: 2, table: true, from: (L, q, rows) => got(rows, join) })), guess: () => 2, unit: 'Ω'
    },
    galv: {
      kind: 'galv', field: 'high', list: HIGH, need: 5, right: 0, tol: [8, 16], read: [0.6, 9],
      make: rnd => ({ G: between(rnd, 60, 110, 0), k: between(rnd, 22, 28, 1) }),
      setup: h => bench({ kind: 'galv', G: h.G, k: h.k, high: 3 }), setting: h => K.galv({ high: 3, G: h.G, k: h.k }), near: 0.35, fix: 'chkDial',
      truth: s => [K.galv({ ...s, shunt: false }), K.halfShunt(s)], point: o => ({ x: o.x + byHalf(o) / 1000, y: 1 / o.r[0] }), range: () => ({ x0: 0, x: 9, y0: 0, y: 0.14, xl: 'R + G (kΩ)', yl: '1/θ' }),
      answers: h => [{ id: 'G', value: h.G, unit: 'Ω', digits: 0, table: true, from: (L, q, rows) => mean(rows.map(byHalf)) }, { id: 'fom', value: h.k, unit: 'µA', digits: 1, from: L => 1000 * K.SUPPLY * L.m }], guess: () => 100, unit: 'Ω'
    },
    // What the label says about the galvanometer is a little wrong, so the finished voltmeter has to be compared with a good one.
    // The knob stops at 0.9 of the wanted range: with a needle that shows 5% too much, all of it would lie beyond the scale.
    convert: {
      kind: 'convert', field: 'push', list: PUSH, need: 5, right: 0, tol: [2.5, 6], read: [0.6, null],
      make: rnd => ({ G: between(rnd, 60, 110, 0), k: between(rnd, 18, 25, 0), top: pick(rnd, [1.5, 3, 6, 15]), amps: pick(rnd, [30, 60, 150]), real: pick(rnd, [1, -1]) * between(rnd, 0.03, 0.05, 3) + 1 }),
      setup: h => bench({ kind: 'convert', G: h.G, k: h.k, top: h.top, add: h.add || K.seriesFor(h), real: h.real, push: h.add ? 0.6 : 0 }), setting: h => K.seriesFor(h), near: null, fix: 'chkSeries',
      truth: s => { const c = K.convert(s); return [c.div, c.real]; }, point: o => ({ x: o.r[0], y: o.r[1] }), range: (rows, h) => ({ x0: 0, x: 35, y0: 0, y: h.top * 1.2, xl: 'θ', yl: 'V (V)' }),
      answers: h => [{ id: 'top', value: 30 * h.k * h.real * 1e-6 * ((h.add || K.seriesFor(h)) + h.G), unit: 'V', digits: 2, label: h.top, from: L => 30 * L.m }, { id: 'shunt', value: K.shuntFor(h, h.amps / 1000), unit: 'Ω', digits: 2, table: true, from: (L, h) => K.shuntFor(h, h.amps / 1000) }], guess: () => 5900, unit: 'Ω'
    },
    thermo: {
      kind: 'thermo', field: 'bath', list: BATHS, need: 6, right: 1, tol: [6, 12], read: [0.3, null], line: 'axis',
      make: rnd => ({ R0: between(rnd, 80, 120, 0), alpha: between(rnd, 0.0038, 0.0044, 5), lead: between(rnd, 0.4, 1.2, 1), cup: between(rnd, 22, 68, 0) }),
      setup: h => bench({ kind: 'thermo', R0: h.R0, alpha: h.alpha, lead: h.lead, bath: 20 }), first: () => ({ touch: true }), setting: h => h.lead, near: 0.05, fix: 'chkLead',
      truth: s => [K.coil(s) + s.lead, Number(K.thermistor(s.bath).toPrecision(3))], point: (o, h) => ({ x: o.x, y: o.r[0] - h.lead }), range: (rows, h) => { const low = 10 * Math.floor(h.R0 / 10) - 10; return { x0: 0, x: 100, y0: low, y: low + 70, xl: 't (°C)', yl: 'R (Ω)' }; },
      answers: h => [{ id: 'R0', value: h.R0, unit: 'Ω', digits: 1, from: L => L.c }, { id: 'alpha', value: h.alpha * 1000, unit: '×10⁻³ /°C', digits: 2, from: L => 1000 * L.m / L.c, own: (r, h, L) => 1000 * L.m / r.R0 }, { id: 'cup', value: h.cup, unit: '°C', digits: 1, table: true, slip: 0.06, from: (L, h, rows) => fromTable(rows, cupShows(h)) }], guess: () => 60, unit: 'Ω'
    },
    // The light falls with the square of the distance d, and R grows with a power of d. Logarithms turn that into a straight line.
    light: {
      kind: 'light', field: 'd', list: FAR, need: 5, right: 2, tol: [6, 12], read: [null], line: 'free',
      make: rnd => ({ n: Number((1.2 + 0.05 * Math.floor(rnd() * 11)).toFixed(2)), R10: between(rnd, 8, 20, 1), ask: pick(rnd, [12, 25, 35, 50]), show: between(rnd, 22, 58, 1) }),
      setup: h => bench({ kind: 'light', gamma: h.n / 2, R10: h.R10, d: 20 }), first: h => ({ d: h.show }), ...scale,
      truth: s => [Number(K.ldr(s).toPrecision(3))], point: o => ({ x: Math.log10(o.x), y: Math.log10(o.r[0]) }), range: () => ({ x0: 0.8, x: 2, y0: -0.6, y: 1.4, xl: 'log d', yl: 'log R' }),
      answers: h => [{ id: 'n', value: h.n, unit: '', digits: 2, from: L => L.m }, { id: 'far', value: K.ldr({ lamp: 'medium', gamma: h.n / 2, R10: h.R10, d: h.ask }), unit: 'kΩ', digits: 2, slip: 0.06, from: (L, h) => Math.pow(10, L.c + L.m * Math.log10(h.ask)) }], guess: () => 4, unit: ''
    },
    parts: {
      kind: 'parts', field: 'tube', list: TUBES, need: 4, right: 0, tol: [5, 10], read: [null], line: 'none',
      make: rnd => { const left = KINDS.slice(), order = TUBES.map(() => left.splice(Math.floor(rnd() * left.length), 1)[0]); return { ohm: pick(rnd, OHMS), order, turn: TUBES.map(() => (rnd() < 0.5 ? 1 : -1)), lead: between(rnd, 0.2, 0.9, 1) }; },
      setup: h => choose(bench({ kind: 'parts', value: h.ohm, lead: h.lead }), h, 'A'), first: () => ({ touch: true }), setting: h => h.lead, near: 0.05, fix: 'chkLead',
      truth: s => [s.part], answers: h => [{ id: 'value', value: h.ohm, unit: 'Ω', digits: 0, table: true, from: () => null }], guess: () => 2, unit: 'V'
    }
  };
  // Puts part A, B, C or D between the leads. turn: which of its ends lies on the left
  function choose(s, h, tube) { const i = TUBES.indexOf(tube); return Object.assign(s, { tube, part: h.order[i], turn: h.turn[i], dir: h.turn[i], swap: false, time: 0, done: 1 }); }
  const bestLine = (id, pts) => (PRACTICALS[id].line ? K.fitLine : K.fitZero)(pts);
  const points = (id, rows, h) => (PRACTICALS[id].point ? rows.map(o => PRACTICALS[id].point(o, h, rows)).filter(Boolean) : []);
  // What the student's rings say, in the form that from() takes
  const drawn = rings => { const m = (rings[1].y - rings[0].y) / (rings[1].x - rings[0].x); return { m, c: rings[0].y - m * rings[0].x }; };
  /* Where the rings start: so far from every possible answer that a line nobody has moved is never taken for one that was laid. */
  function start(id, rows, h) {
    const a = PRACTICALS[id].range(rows, h), at = (x, y) => ({ x: a.x0 + (a.x - a.x0) * x, y: a.y0 + (a.y - a.y0) * y });
    return { axis: [at(0, 0.5), at(0.7, 0.5)], free: [at(0.2, 0.5), at(0.8, 0.5)] }[PRACTICALS[id].line] || [{ x: 0, y: 0 }, at(0.75, 0.08)];
  }
  /* Does the student's line L lie away from the readings? It may be at most 8% of the height of the graph from the best one, at the first and the last point.
     The answer that the line gives must also be at least "fair", beside the best line's answer or the true one. The bridge takes its answers from the table,
     so there the slope counts, which is 1.
     A line within 2% of that height is always close enough (FINE): a finger on a small phone hardly lays it better.
     One reading may be a slip that the student rightly passed by, so a line close to the best one through the others is close enough. Its answer still counts beside the true one
     or the one through all the readings: no point is left out to make a wrong line right. */
  const FINE = 0.02, CLOSE = 0.08, LEAST = 3;
  function apart(id, rows, h, L) {
    const p = PRACTICALS[id]; if (!L) return false;
    const a = p.range(rows, h), asked = id === 'bridge' ? [{ value: 1, from: l => l.m }] : p.answers(h).filter(q => !q.table), whole = bestLine(id, points(id, rows, h));
    const off = list => {
      const pts = points(id, list, h), b = bestLine(id, pts), xs = pts.map(q => q.x);
      const far = asked.some(q => [q.value, q.from(whole, h, rows)].every(v => !(Math.abs(q.from(L, h, list) / v - 1) <= p.tol[1] / 100)));
      const gaps = [Math.min(...xs), Math.max(...xs)].map(x => Math.abs(L.c + L.m * x - b.c - b.m * x));
      return !(Math.max(...gaps) <= (far ? FINE : CLOSE) * (a.y - a.y0));
    };
    return off(rows) && !(rows.length > LEAST && rows.some(o => !off(rows.filter(q => q !== o))));
  }
  const away = (id, rows, h, rings) => apart(id, rows, h, drawn(rings));

  // Is x the value v, rounded to two figures?
  const short = (x, v) => { const u = 10 ** (Math.floor(Math.log10(v)) - 1); return Math.abs(x / u - Math.round(x / u)) < 1e-6 && Math.abs(x - v) <= 0.55 * u; };
  // How many figures were typed? 1.30 has three. The zeros at the end of 1100 do not count: it may be a rounded 1127
  const figures = text => { const s = String(text).split(/e/i)[0], d = s.replace(/\D/g, '').replace(/^0+/, ''); return (/[.,]/.test(s) ? d : d.replace(/0+$/, '')).length; };
  // The label of the meter is a copy and not a rounded answer, however close it lies
  const rounded = (a, x, v, text) => x !== a.label && short(x, v) && !(parseFloat(text) === x && figures(text) > 2);   // 1.30 is not rounded to two figures, 1.3 is
  /* How the finished work is marked. misread: [row, column] of each reading that was written down wrongly; slips: the answers that do not follow
     from the student's own line or table, or from the typed answer before (own). slip: how far an answer may be from that (more where it is estimated by eye).
     coarse: the answers that only the rounding to two figures took out of "good".
     Good work lies close to the true values, and not by luck: at most one wrong row, no slips, and a line that lies close to the readings. */
  const misread = (id, rows) => rows.flatMap((o, i) => o.r.flatMap((v, n) => ((id === 'parts' ? v !== SIGN[o.truth[n]] : Math.abs(v - o.truth[n]) > (PRACTICALS[id].read[n] || 0.025 * o.truth[n])) ? [[i, n]] : [])));
  const slips = (id, h, rows, line, result, typed = {}) => PRACTICALS[id].answers(h).filter(a => { const own = a.from(line, h, rows); return own > 0 && ![own, a.own ? a.own(result, h, line) : own].some(v => Math.abs(result[a.id] / v - 1) <= (a.slip || 0.03) || rounded(a, result[a.id], v, typed[a.id])); }).map(a => a.id);
  const coarse = (id, h, rows, line, result, typed = {}) => { const good = PRACTICALS[id].tol[0] / 100; return PRACTICALS[id].answers(h).filter(a => { const own = a.from(line, h, rows); return own > 0 && Math.abs(result[a.id] / a.value - 1) > good && Math.abs(own / a.value - 1) <= good && Number(own.toPrecision(3)) !== result[a.id] && rounded(a, result[a.id], own, typed[a.id]); }).map(a => a.id); };   // 330 for 330.3 is right to three figures
  function mark(id, h, rows, line, result, typed) {
    const p = PRACTICALS[id], worst = Math.max(...p.answers(h).map(a => Math.abs(result[a.id] / a.value - 1) * 100)), wrong = id === 'parts' && TUBES.some((b, i) => result[b] !== h.order[i]);
    const honest = new Set(misread(id, rows).map(([i]) => i)).size < 2 && !slips(id, h, rows, line, result, typed).length && !apart(id, rows, h, line);
    return wrong || worst > p.tol[1] ? 'fail' : worst <= p.tol[0] && honest ? 'pass' : 'warn';
  }
  const cupShows = h => Number(K.thermistor(h.cup).toPrecision(3));                                 // kilo-ohms
  // What each part does between the leads: one way round and then the other
  const SIGN = { resistor: 'same', capacitor: 'climb', diode: 'oneway', led: 'glow' };

  // Can the work go on? Null when it can, otherwise the key of what is missing.
  const missing = (id, rows) => (['bridge', 'parts'].includes(id) ? (rows.length < 4 ? 'toastAll' : null) : rows.length < LEAST ? 'toastMore' : null);
  // Is the set-up right? Null when it is, otherwise the key of what to fix. `read` is the value the student typed.
  function check(id, h, read) {
    const p = PRACTICALS[id], v = p.setting(h);
    return !(read >= 0) ? 'chkEmpty' : Math.abs(read - v) <= (p.near || 0.02 * v) + 1e-9 ? null : p.fix;
  }

  const api = { PRACTICALS, PLACES, LOADS, RHEO, BOXES, HIGH, PUSH, BATHS, FAR, OHMS, KINDS, TUBES, SIGN, bench, byBridge, byHalf, fromTable, cupShows, choose, points, bestLine, drawn, start, apart, away, LEAST, missing, check, misread, slips, coarse, mark };
  root.MeterPracticals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
