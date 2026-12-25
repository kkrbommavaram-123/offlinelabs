/* The three practicals: hidden values, set-ups, checks and answers. No page code and no text: messages are returned as keys of strings.json. */
(function (root) {
  const K = root.PhotoKernel || require('./kernel.js');
  const between = (rnd, a, b, d) => Number((a + rnd() * (b - a)).toFixed(d)), pick = (rnd, list) => list[Math.floor(rnd() * list.length)];
  const KINDS = ['leaf', 'cell', 'lamp'], METALS = Object.keys(K.METAL);

  /* What is on the bench.
     leaf: a plate with the work function phi on an electroscope with the charge −1 or 1. lamp: nm or 'white'; pane: a sheet of glass lies between; bright: 20 to 100%;  q: the part of the charge that is left
       phase: rest (freshly charged), go (the lamp is on) or done;  t: seconds since the lamp was switched on
     cell: a photocell with light of lam nm and a voltage V against the electrons. lamp: the same cell at d cm from a small lamp, without a voltage. */
  const START = { leaf: { phi: 4.3, mat: 'zinc', charge: -1, lamp: 'white', pane: false, bright: 100, q: 1, phase: 'rest' }, cell: { phi: 2.1, mat: 'caesium', lam: 436, V: 0, bright: 100, full: 24, phase: 'done' }, lamp: { phi: 2.1, mat: 'caesium', d: 30, k: 1.2, dark: 0.6, phase: 'done' } };
  const bench = over => { const kind = over && over.kind || 'leaf'; return Object.assign({ kind, t: 0 }, START[kind], over); };
  const WATCH = 5;                                                          // seconds that a leaf is watched. A leaf that falls is watched until it hangs down
  const begin = s => { if (s.kind === 'leaf') Object.assign(s, { phase: 'go', t: 0, q: 1 }); };
  function step(s, dt) { if (s.phase !== 'go') return; s.t += dt; s.q = K.charge(s, s.t); if (K.falls(s) ? s.q < 0.02 : s.t >= WATCH) { s.phase = 'done'; if (K.falls(s)) s.q = 0; } }
  const reset = s => (s.kind === 'leaf' ? Object.assign(s, { phase: 'rest', t: 0, q: 1 }) : s);
  const finish = s => { if (s.kind === 'leaf') { begin(s); step(s, 1e3); } return s; };   // all at once, for the tests

  // What the student writes down, in this order. For the electroscope: 1 when the leaf falls, otherwise 0
  const reads = s => (s.kind === 'leaf' ? [K.falls(s) ? 1 : 0] : s.kind === 'cell' ? [K.zero(s)] : [K.meter(s)]);

  /* list: what the student changes from row to row. need: readings asked for. tol: percent errors for "good" and "fair" of each answer. cfg: the picture of the set-up.
     read: how far each reading may be from the truth before the lab speaks up. digits: of each reading. names: their signs. point(o, h): the place of a row on the graph.
     rings: 1 for a line through zero, 2 for a line with any start, 0 for no graph */
  const PLATES = ['P', 'Q', 'R'], AT = [20, 25, 30, 40, 50];
  const PRACTICALS = {
    leaf: {
      kind: 'leaf', list: PLATES.flatMap(p => K.LAMPS.map(n => p + n)), need: 3, right: 2, cfg: 'photon', read: [0.5], digits: [0], names: ['leaf'], unit: [''], rings: 0,
      make: rnd => { const bag = METALS.slice(), h = {}; PLATES.forEach(p => { h[p] = bag.splice(Math.floor(rnd() * bag.length), 1)[0]; }); h.show = pick(rnd, [265, 290, 340, 380]); return h; },
      setup: h => bench({ kind: 'leaf', ...plate(h, 'P'), lamp: K.LAMPS[0] }),
      answers: h => PLATES.map(p => ({ id: p, value: h[p], list: METALS })), guess: () => 1240 / 400, said: 'eV'
    },
    // The light with the frequency f0 just sets electrons free. The slope of the line is h ÷ e.
    stop: {
      kind: 'cell', list: K.LINES, need: 4, right: 1, cfg: 'wave', tol: [[4, 8], [5, 10]], read: [0.04], digits: [2], names: ['Vₛ'], unit: ['V'], rings: 2,
      make: rnd => ({ f0: Number((0.05 * between(rnd, 68, 94, 0)).toFixed(2)), full: between(rnd, 18, 30, 1), show: pick(rnd, [500, 600, 400, 480, 625]) }),
      setup: h => bench({ kind: 'cell', phi: h.f0 * K.HE, mat: 'secret', lam: K.LINES[0], full: h.full }),
      point: o => ({ x: K.wave(o.x), y: o.r[0] }), range: () => ({ x0: 3, x: 9, y: 2.5, sx: 1, sy: 0.5, xl: 'f (10¹⁴ Hz)', yl: 'Vₛ (V)' }),
      answers: h => [{ id: 'f0', value: h.f0, unit: '', digits: 2, from: L => -L.c / L.m }, { id: 'h', value: 6.63, unit: '', digits: 2, from: L => 16.02 * L.m }], guess: () => 3 - 1.8, said: 'eV'
    },
    // seen: what the meter shows with the lamp at the hidden distance D
    bright: {
      kind: 'lamp', list: AT, need: 4, right: 1, cfg: 'meter', tol: [[3, 6]], read: [0.02], digits: [2], names: ['I'], unit: ['nA'], rings: 1,
      make: rnd => ({ D: between(rnd, 22, 58, 0), k: between(rnd, 0.8, 1.6, 2), dark: between(rnd, 1, 1.9, 1) }),
      setup: h => bench({ kind: 'lamp', mat: 'secret', d: AT[0], k: h.k, dark: h.dark }),
      point: (o, h) => ({ x: 1e4 / (o.x * o.x), y: o.r[0] - h.dark }), range: (rows, pts) => ({ x0: 0, x: 30, y: tall(pts.map(q => q.y), [20, 25, 30, 40, 50]), sx: 5, xl: '1/d² (1/m²)', yl: 'I − I₀ (nA)' }),
      answers: h => [{ id: 'D', value: h.D, unit: 'cm', digits: 1, from: L => 100 / Math.sqrt((seen(h) - h.dark) / L.m) }], guess: () => 3, said: 'nA'
    }
  };
  const plate = (h, p) => ({ phi: K.METAL[h[p]], mat: 'secret', name: p });
  const seen = h => K.meter({ kind: 'lamp', d: h.D, k: h.k, dark: h.dark });
  function tall(list, sizes) { const top = 1.02 * Math.max(0, ...list); return sizes.find(v => v >= top) || Number((top * 1.1).toPrecision(2)); }
  // Puts a value of the list on the bench. leaf: a plate and a lamp, such as P310
  function choose(id, s, x, h) { if (id === 'stop') Object.assign(s, { lam: x, V: 0 }); else if (id === 'bright') s.d = x; else reset(Object.assign(s, plate(h, x[0]), { lamp: Number(x.slice(1)) })); }

  // A row of the table. x: what was chosen; r: the readings that were typed; truth: what the lab showed; V: the voltage that was really set
  const row = (id, s, x, r) => ({ x, r: r || reads(s), truth: reads(s), ...(id === 'stop' ? { V: s.V } : {}) });
  const points = (id, rows, h) => (PRACTICALS[id].rings ? rows.map(o => PRACTICALS[id].point(o, h)) : []);
  const axes = (id, rows, h) => (PRACTICALS[id].rings ? { x0: 0, y0: 0, ...PRACTICALS[id].range(rows, points(id, rows, h)) } : { x0: 0, x: 1, y0: 0, y: 1, xl: '', yl: '' });
  const best = (id, rows, h) => (PRACTICALS[id].rings ? (PRACTICALS[id].rings === 1 ? K.fitZero : K.fit)(points(id, rows, h)) : null);
  function drawn(id, L) { if (!PRACTICALS[id].rings) return null; if (L.length === 1) return { m: L[0].y / L[0].x, c: 0 }; const m = (L[1].y - L[0].y) / (L[1].x - L[0].x); return { m, c: L[0].y - m * L[0].x }; }   // the student's line, from its rings
  // Where the rings start: so far from every possible answer that a line nobody has moved is never marked as good
  const start = (id, a) => { const at = (x, y) => ({ x: a.x0 + (a.x - a.x0) * x, y: a.y0 + (a.y - a.y0) * y }); return PRACTICALS[id].rings === 1 ? [at(0.7, 0.1)] : [at(0.2, 0.75), at(0.8, 0.85)]; };

  /* Does the student's line lie away from the readings? It may be at most 8% of the height of the graph from the best one, at the first and the last point.
     The answer that the line gives must also be at least "fair", beside the true one or that of the best line through all the readings.
     A line within 2% of that height is always close enough (FINE): a finger on a small phone hardly lays it better.
     Without these rules, work with rings that nobody has moved would be "good" when the answer is worked out from the readings.
     One reading may be a slip that the student rightly passed by, so a line close to the best one through the others is close enough, but its answer is still compared as above. */
  const FINE = 0.02, CLOSE = 0.08;
  function away(id, rows, h, rings) {
    if (!PRACTICALS[id].rings) return false; const a = axes(id, rows, h), L = drawn(id, rings), whole = best(id, rows, h);
    const far = PRACTICALS[id].answers(h).some((q, i) => [q.value, q.from(whole)].every(v => !(Math.abs(q.from(L) / v - 1) <= PRACTICALS[id].tol[i][1] / 100)));
    const off = list => {
      const xs = points(id, list, h).map(q => q.x), b = best(id, list, h);
      return !([Math.min(...xs), Math.max(...xs)].every(x => Math.abs(L.c + L.m * x - b.c - b.m * x) <= (far ? FINE : CLOSE) * (a.y - a.y0)));
    };
    return off(rows) && !(rows.length > 3 && rows.some(o => !off(rows.filter(q => q !== o))));
  }

  // Is x the value v, rounded to two digits?
  const short = (x, v) => { const u = 10 ** (Math.floor(Math.log10(v)) - 1); return Math.abs(x / u - Math.round(x / u)) < 1e-6 && Math.abs(x - v) <= 0.55 * u; };

  // What the tests of one plate say about its work function: it lies between low and high. The metals that fit are left
  function limits(rows, p, key = 'truth') { let low = 0, high = 99; rows.filter(o => o.x[0] === p).forEach(o => { const e = K.energy(Number(o.x.slice(1))); if (o[key][0]) high = Math.min(high, e); else low = Math.max(low, e); }); return { low, high, left: METALS.filter(m => K.METAL[m] > low && K.METAL[m] < high) }; }

  /* The mark. wrote: the readings that are not what the lab showed, as [row, place]. over: the rows in which the voltage was turned further than needed.
     math: the answers that follow neither from the student's line nor from the best one. dark: the dark current was left in. off: the student's line lies away from the readings. wrong: the plates with the wrong metal. "Good" needs all lists to be empty. */
  function mark(id, h, rows, rings, result) {
    const p = PRACTICALS[id], list = p.answers(h), wrote = [], over = [], math = [], wrong = []; let dark = false;
    rows.forEach((o, n) => { if (id === 'stop' && o.V > o.truth[0] + p.read[0] && Math.abs(o.r[0] - o.V) <= 0.011) over.push(n); else o.r.forEach((v, i) => { if (Math.abs(v - o.truth[i]) > p.read[i] + 1e-9) wrote.push([n, i]); }); });
    if (id === 'leaf') {
      list.forEach(q => { if (result[q.id] !== q.value) wrong.push(q.id); });
      return { errors: list.map(() => null), wrote, over, math, dark, off: false, wrong, level: wrong.length > 1 ? 'poor' : wrong.length || wrote.length ? 'fair' : 'good' };
    }
    const errors = list.map(q => (result[q.id] / q.value - 1) * 100), from = [drawn(id, rings), best(id, rows, h)].filter(L => L.m > 0);
    // With the dark current left in, D comes out too small by v. The answer may be rounded to a whole cm, but then the right one must not round to the same number.
    if (id === 'bright' && from.some(L => { const D = result.D, v = 100 / Math.sqrt(seen(h) / L.m), right = p.answers(h)[0].from(L), full = Number.isInteger(D), room = full ? 0.51 : 0; return Math.abs(D - v) <= Math.max(room, 0.006 * v) && right - D > Math.max(room, 0.015 * right); })) dark = true;
    // The same mistake on both sides: D from one row of the table, with the raw current there and the raw current of the hidden lamp. Such an answer lies between d and the right D, and follows from no line
    else if (id === 'bright' && raw(h, rows, from.map(list[0].from), result.D)) dark = true;
    else list.forEach(q => { if (!from.some(L => { const v = q.from(L); return v > 0 && (Math.abs(result[q.id] - v) <= 0.03 * v || short(result[q.id], v)); })) math.push(q.id); });
    // An answer rounded to two digits counts as the number that it was rounded from: 3.5 for 3.45 is not wrong
    const exact = list.map((q, i) => { const v = from.map(L => q.from(L)).find(x => x > 0 && short(result[q.id], x)); return v ? Math.min(Math.abs(errors[i]), Math.abs(v / q.value - 1) * 100) : Math.abs(errors[i]); });
    const within = n => exact.every((e, i) => e <= p.tol[i][n]), off = away(id, rows, h, rings), clean = !wrote.length && !over.length && !math.length && !dark && !off;
    return { errors, wrote, over, math, dark, off, wrong, level: !within(1) ? 'poor' : !within(0) || !clean ? 'fair' : 'good' };
  }

  // Was D worked out from the raw currents, D = d x root(I at d / I at D)? right: the answers that the lines give
  function raw(h, rows, right, D) {
    const room = Number.isInteger(D) ? 0.51 : 0.06, near = (v, wide) => Math.abs(D - v) <= wide;
    return !right.some(v => near(v, Math.max(room, 0.015 * v))) && rows.some(o => near(o.x * Math.sqrt(o.r[0] / seen(h)), room));
  }

  // Can the next step be opened? Null when it can, otherwise the key of what is missing. For the electroscope the tests must leave one metal for each plate.
  const missing = (id, rows) => (id === 'leaf' ? (open(rows).length ? 'toastPlates' : null) : rows.length < 3 ? 'toastMore' : null);
  const open = rows => PLATES.filter(p => limits(rows, p).left.length > 1);
  // Can a reading be taken? Null when it can, otherwise the key of what is in the way. looking: the student works on the stopping voltage
  const unready = (s, looking) => (s.phase === 'rest' ? 'toastRun' : s.phase === 'go' ? 'toastWait' : looking && K.meter(s) > 0 ? 'toastStop' : null);

  // Is the set-up right? setupValue: what the student has to type; check: null when it is right, otherwise the key of what to fix
  const setupValue = (id, h) => (id === 'leaf' ? Number(K.energy(h.show).toFixed(2)) : id === 'stop' ? 3000 / h.show : h.dark);
  function check(id, h, read) {
    const v = setupValue(id, h); if (!(read >= 0)) return 'chkEmpty';
    if (id === 'bright') return Math.abs(read - v) <= 0.051 ? null : 'chkMeter';
    if (Math.abs(read / v - 1) <= 0.015) return null; if (Math.abs(read * v - 1) <= 0.02) return 'chkUpside';
    return id === 'leaf' ? 'chkEnergy' : [0.1, 10, 100, 1000].some(q => Math.abs(read / v / q - 1) <= 0.015) ? 'chkTen' : 'chkFreq';
  }

  const api = { PRACTICALS, KINDS, METALS, PLATES, WATCH, bench, begin, step, reset, finish, reads, choose, row, points, axes, best, drawn, start, away, limits, open, mark, missing, unready, seen, setupValue, check };
  root.PhotoPracticals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
