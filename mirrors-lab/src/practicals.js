/* The nine practicals: hidden values, set-ups, checks and answers. No page code and no text: messages are returned as keys of strings.json. */
(function (root) {
  const K = root.MirrorKernel || require('./kernel.js');
  const between = (rnd, a, b, d) => Number((a + rnd() * (b - a)).toFixed(d)), one = (rnd, list) => list[Math.floor(rnd() * list.length)];
  const LENSES = [10, 15, 20, 30, -60], KINDS = ['plane', 'half', 'depth', 'convex', 'concave', 'liquid', 'pool', 'pair', 'slit'];

  /* What is on the bench. The names are explained in kernel.js. eye: which of two things is measured now.
     at: where the part to move stands, for each eye. A bench with one thing to measure uses the name `one`. */
  const START = {
    plane: { d: 5, x: 5, eye: 'in' }, half: { n: 1.52, i: 30, zero: 0 }, depth: { n: 1.52, k: 3, t: 1, base: 2, eye: 'cross', at: { cross: 2.5, dust: 4 } },
    convex: { u: 28, R: 24, gap: 0, eye: 'mirror', at: { mirror: 50, pin: 80 } }, concave: { u: 8, f: 20, spot: 70, at: { one: 100 } }, liquid: { R: 15, n: 1.33, half: 0, eye: 'dry', at: { dry: 8, wet: 30 } },
    pool: { R: 28, n: 1.33, d: 1, eye: 'dry', at: { dry: 20, wet: 12 } }, pair: { f: 20, g: 30, zero: 0, at: { one: 25 } }, slit: { a: 0.1, nm: 633, D: 2, mid: 50, eye: 'left' }
  };
  const bench = over => { const kind = over && over.kind || 'half', s = Object.assign({ kind }, START[kind], over); if (s.at) s.at = { ...s.at }; return s; };
  const settle = s => { Object.keys(s.at || {}).forEach(e => { const [lo, hi, by] = K.FOCUS[s.kind], v = K.target(s, e === 'one' ? undefined : e); s.at[e] = Number((Math.round(K.clamp(v < 0 ? hi : v, lo, hi) / by) * by).toFixed(2)); }); return s; };   // everything made sharp

  /* field: what the student changes from row to row, and list: the values. need: readings asked for. tol: percent errors for "good" and "fair".
     cfg: the scale that is read in the set-up. graph: zero (a line through zero) or level (a line across).
     point(row, h): its place on the graph. from(drawing, h): the answer that the drawing gives, where the drawing is the slope m or the height y.
     own(answers, h): the answer that follows from the student's other answers. read: how far a reading may be from the scale before the lab speaks up.
     put(s, v, h): what changes on the bench with the field, when it is more than the field itself. An answer with a list is chosen, not measured. */
  const PRACTICALS = {
    plane: {
      field: 'x', list: [2, 4, 6, 8, 10], need: 5, right: 1, cfg: 'angle', graph: 'zero', tol: [6, 12], read: 1.6,
      make: rnd => ({ d: between(rnd, 3.5, 7.5, 1), g: between(rnd, 37, 43, 0) }), setup: h => bench({ kind: 'plane', d: h.d, x: 2 }),
      point: o => ({ x: Math.tan(o.r[1] * K.RAD), y: o.x }), range: rows => ({ x0: 0, x: tall(rows.map(o => 1.05 * Math.tan(o.r[1] * K.RAD)), [1.6, 2, 2.5, 3.2]), y0: 0, y: 12, xl: 'tan r', yl: 'x (cm)' }),
      answers: h => [{ id: 'behind', value: h.d, unit: 'cm', digits: 1, from: L => L.m }], guess: () => 4, unit: 'm'
    },
    half: {
      field: 'i', list: [10, 15, 20, 25, 30, 35, 45], need: 5, right: 1, cfg: 'angle', graph: 'zero', tol: [4, 8], read: 1.6,
      make: rnd => ({ n: between(rnd, 1.45, 1.62, 2), zero: between(rnd, 3, 6, 0) }), setup: h => bench({ kind: 'half', n: h.n, zero: h.zero, i: 10 }),
      point: (o, h) => ({ x: Math.sin(o.x * K.RAD), y: Math.sin((o.r[0] - h.zero) * K.RAD) }), range: () => ({ x0: 0, x: 0.7, y0: 0, y: 1, xl: 'sin i', yl: 'sin r' }),
      answers: h => [{ id: 'n', value: h.n, unit: '', digits: 2, from: L => L.m }, { id: 'crit', value: K.critical(h.n), unit: '°', digits: 1, from: L => (L.m > 1 ? K.critical(L.m) : NaN), own: r => (r.n > 1 ? K.critical(r.n) : NaN) }], guess: () => 0.6, unit: ''
    },
    depth: {
      field: 'k', list: [1, 2, 3, 4, 5], need: 5, right: 0, cfg: 'fine', graph: 'zero', tol: [3, 6], read: 0.011,
      make: rnd => ({ n: between(rnd, 1.48, 1.66, 2), t: between(rnd, 0.8, 1.2, 2), base: between(rnd, 1, 4, 2) }), setup: h => bench({ kind: 'depth', n: h.n, t: h.t, base: h.base, k: 1, at: { cross: 6, dust: 6 } }),
      point: (o, h) => ({ x: o.r[1] - o.r[0], y: o.r[1] - h.base }), range: () => ({ x0: 0, x: 5, y0: 0, y: 7, xl: 'dₐ (cm)', yl: 'd (cm)' }),
      answers: h => [{ id: 'n', value: h.n, unit: '', digits: 2, from: L => L.m }], guess: () => 3, unit: 'm'
    },
    convex: {
      field: 'u', list: [24, 26, 28, 30, 33], need: 5, right: 0, cfg: 'rule', graph: 'level', tol: [5, 10], read: 0.11,
      make: rnd => ({ f: between(rnd, 10, 16, 1), gap: between(rnd, 1.4, 2.2, 1) }), setup: h => bench({ kind: 'convex', R: 2 * h.f, gap: h.gap, u: 24, at: { mirror: 60, pin: 70 } }),
      point: (o, h, i) => ({ x: i + 1, y: o.r[1] - o.r[0] - h.gap }), range: rows => ({ x0: 0, x: Math.max(6, rows.length + 1), y0: 10, y: 40, xl: '#', yl: 'R (cm)' }),
      answers: h => [{ id: 'fm', signed: true, value: h.f, unit: 'cm', digits: 1, from: L => L.y / 2 }], guess: () => 15, unit: 'cm'
    },
    concave: {
      field: 'u', list: [6, 7, 8, 9, 10], need: 5, right: 1, cfg: 'rule', graph: 'zero', tol: [5, 10], read: 0.11,
      make: rnd => ({ f: between(rnd, 16, 24, 1), spot: between(rnd, 70, 80, 1) }), setup: h => bench({ kind: 'concave', f: h.f, spot: h.spot, u: 6, at: { one: 100 } }),
      point: (o, h) => { const v = o.r[0] - h.spot + o.x; return { x: v - o.x, y: v * o.x }; }, range: (rows, h) => ({ x0: 0, x: tall(rows.map(o => 1.05 * (o.r[0] - h.spot)), [8, 10, 14, 18]), y0: 0, y: 300, xl: 'v − u (cm)', yl: 'u × v (cm²)' }),
      answers: h => [{ id: 'fl', signed: true, value: h.f, unit: 'cm', digits: 1, from: L => L.m }], guess: () => 20, unit: 'cm'
    },
    liquid: {
      field: 'R', list: [10, 12, 15, 18, 22], need: 5, right: 0, cfg: 'rule', graph: 'zero', tol: [2, 4], read: 0.11,
      make: rnd => ({ n: between(rnd, 1.33, 1.48, 2), half: between(rnd, 0.7, 1.2, 1) }), setup: h => bench({ kind: 'liquid', n: h.n, half: h.half, R: 10, at: { dry: 25, wet: 25 } }),
      point: (o, h) => ({ x: 1 / o.x, y: 1 / (o.r[0] - h.half) - 1 / (o.r[1] - h.half) }), range: () => ({ x0: 0, x: 0.12, y0: 0, y: 0.06, xl: '1/R (cm⁻¹)', yl: '1/f₁ − 1/F (cm⁻¹)' }),
      answers: h => [{ id: 'n', value: h.n, unit: '', digits: 2, from: L => 1 + L.m }], guess: () => 20, unit: 'cm'
    },
    pool: {
      field: 'm', list: [1, 2, 3, 4, 5], need: 5, right: 1, cfg: 'rule', graph: 'zero', tol: [3, 6], read: 0.11,
      make: rnd => ({ n: between(rnd, 1.33, 1.48, 2), d: between(rnd, 0.5, 1.2, 1), more: between(rnd, 0, 3, 1) }), setup: h => bench({ kind: 'pool', n: h.n, d: h.d, m: 1, R: 20 + h.more, at: { dry: 12, wet: 30 } }), put: (s, v, h) => { s.R = 16 + 4 * v + h.more; },
      point: (o, h) => ({ x: o.r[1] - h.d, y: o.r[0] - h.d }), range: () => ({ x0: 0, x: 35, y0: 0, y: 45, xl: 'h₂ − d (cm)', yl: 'h₁ − d (cm)' }),
      answers: h => [{ id: 'n', value: h.n, unit: '', digits: 2, from: L => L.m }], guess: () => 20, unit: 'cm'
    },
    pair: {
      field: 'g', list: LENSES, need: 5, right: 2, cfg: 'rule', graph: 'level', tol: [5, 10], read: 0.11,
      make: rnd => ({ f: between(rnd, 15, 28, 1), zero: between(rnd, 3, 7, 1), pick: one(rnd, LENSES) }), setup: h => bench({ kind: 'pair', f: h.f, zero: h.zero, g: 10, at: { one: 40 } }),
      point: (o, h, i) => ({ x: i + 1, y: 100 / (o.r[0] - h.zero) - 100 / o.x }), range: rows => ({ x0: 0, x: Math.max(6, rows.length + 1), y0: 2, y: 8, xl: '#', yl: 'Pₓ (D)' }),
      answers: h => [{ id: 'fx', value: h.f, unit: 'cm', digits: 1, from: L => 100 / L.y }, { id: 'pick', value: h.pick, list: LENSES }], guess: () => 10, unit: 'cm'
    },
    slit: {
      field: 'a', list: [0.08, 0.1, 0.15, 0.2, 0.3], need: 5, right: 2, cfg: 'tape', graph: 'zero', tol: [6, 12], read: 1.6,
      make: rnd => ({ nm: between(rnd, 510, 670, 0), D: between(rnd, 1.8, 2.5, 2), mid: between(rnd, 45, 55, 0) }), setup: h => bench({ kind: 'slit', nm: h.nm, D: h.D, mid: h.mid, a: 0.08 }),
      point: o => ({ x: 1 / o.x, y: o.r[1] - o.r[0] }), range: () => ({ x0: 0, x: 14, y0: 0, y: 50, xl: '1/a (mm⁻¹)', yl: 'w (mm)' }),
      answers: h => [{ id: 'nm', value: h.nm, unit: 'nm', digits: 0, from: (L, g) => L.m / (2 * g.D) * 1000 }], guess: () => 20, unit: 'mm'
    }
  };
  function tall(list, sizes) { const top = Math.max(0, ...list); return sizes.find(v => v >= top) || sizes[sizes.length - 1] * 1.4; }
  /* The bench before the first reading, as the set-up describes it. first: the scale that is read there and what it shows, the same as in the set-up.
     The angle g between the first ray and the plane mirror is never so small that the ray would meet the mirror beside the paper. */
  const FIRST = {
    plane: (s, h) => { s.x = h.d / Math.tan(h.g * K.RAD); }, half: s => { s.i = 0; }, depth: (s, h) => { s.k = 0; s.at.cross = h.base; },
    convex: s => { s.rod = 20; s.at.mirror = 60; }, concave: (s, h) => { s.alone = true; s.at.one = h.spot; }, pool: s => { s.eye = 'wet'; }
  };
  const scene = (id, h) => { const s = PRACTICALS[id].setup(h); if (FIRST[id]) FIRST[id](s, h); s.first = { v: shown(id, h), rule: PRACTICALS[id].cfg }; return s; };
  const eyes = kind => K.EYES[kind] || [undefined];
  const wanted = h => Number(K.join(h.f, h.pick).toFixed(1));   // pair: the focal length that the student has to build
  // A row of the table: r, the readings that were typed; truth, what the scale showed; blur, how far from the sharp place
  const row = (id, s, r) => { const e = eyes(s.kind), v = e.map(q => K.reads(s, q)); return { x: s[PRACTICALS[id].field], r: r || v, truth: v, blur: e.map(q => K.off(s, q)) }; };
  const points = (id, rows, h) => rows.map((o, i) => PRACTICALS[id].point(o, h, i));
  const axes = (id, rows, h) => PRACTICALS[id].range(rows, h);
  // The best that can be drawn from the readings, and what the student's ring says, both in the form that from() takes
  const best = (id, rows, h) => { const p = points(id, rows, h); return PRACTICALS[id].graph === 'level' ? { y: K.mean(p) } : { m: K.fitZero(p) }; };
  const drawn = (id, ring) => (PRACTICALS[id].graph === 'level' ? { y: ring.y } : { m: ring.y / ring.x });
  // Where the student's ring starts: so far from every possible answer that a ring nobody has moved is never marked as good. a: the axes
  const start = (id, a) => (PRACTICALS[id].graph === 'level' ? { x: a.x / 2, y: a.y0 + (a.y - a.y0) * 0.05 } : { x: a.x * 0.75, y: a.y * 0.1 });
  /* Does the student's line lie away from the readings? A line through zero may be at most 8% of the height of the graph from the best one, at the last
     point, and the answer from it must be at least fair, beside the true one or the one from the best line. A line within 2% of the height is always close enough:
     a finger hardly lays it better. A level line may be as far off as a fair answer. The same rule as in the other labs. */
  const CLOSE = 0.08, FINE = 0.02, LEAST = 3;   // the fewest readings that make a graph
  function away(id, rows, h, ring) {
    const p = PRACTICALS[id], L = drawn(id, ring), b = best(id, rows, h), a = axes(id, rows, h);
    if (p.graph === 'level') return !(Math.abs(L.y / b.y - 1) <= p.tol[1] / 100);
    const far = p.answers(h).some(q => q.from && [q.value, q.from(b, h)].every(v => !(Math.abs(q.from(L, h) / v - 1) <= p.tol[1] / 100)));
    return !(Math.abs(L.m - b.m) * Math.max(...points(id, rows, h).map(q => q.x)) <= (far ? FINE : CLOSE) * (a.y - a.y0));
  }

  // Is x the value v, rounded to two figures?
  const short = (x, v) => { const u = 10 ** (Math.floor(Math.log10(v)) - 1); return Math.abs(x / u - Math.round(x / u)) < 1e-6 && Math.abs(x - v) <= 0.55 * u; };
  // How many figures were typed? 1.30 has three. The zeros at the end of 1100 do not count: it may be a rounded 1127
  const figures = text => { const s = String(text).split(/e/i)[0], d = s.replace(/\D/g, '').replace(/^0+/, ''); return (/[.,]/.test(s) ? d : d.replace(/0+$/, '')).length; };
  /* The mark. result: the answers by id. wrote: the readings that are not what the scale showed, as [row, column]. blurred: the readings of an
     image that was not sharp. math: the answers that follow neither from the student's drawing nor from the best one. wrong: the answers that were
     chosen wrongly. off: the student's line lies away from the readings. A right answer is "good" only when all these lists are empty and the line is laid.
     coarse: the answers that only the rounding to two figures took out of "good". */
  function mark(id, h, rows, ring, result, typed = {}) {
    const brief = (a, v) => short(result[a.id], v) && !(number(a, typed[a.id]) === result[a.id] && figures(typed[a.id]) > 2);   // 1.30 is not rounded to two figures, 1.3 is
    const exact = (a, v) => Number(Number(v).toPrecision(3)) === result[a.id];   // 330 for 330.3 is right to three figures
    const p = PRACTICALS[id], list = p.answers(h), wrong = list.filter(a => a.list && Number(result[a.id]) !== a.value).map(a => a.id), num = list.filter(a => !a.list), errors = list.map(a => (a.list ? null : (result[a.id] / a.value - 1) * 100)), worst = Math.max(...errors.map(e => (e == null ? 0 : Number.isFinite(e) ? Math.abs(e) : Infinity)));
    const cells = rows.flatMap((o, i) => o.r.map((v, n) => [i, n])), wrote = cells.filter(([i, n]) => Math.abs(rows[i].r[n] - rows[i].truth[n]) > p.read), wide = K.FOCUS[id] ? K.FOCUS[id][3] + 1e-9 : 0, blurred = wide ? cells.filter(([i, n]) => Math.abs(rows[i].blur[n]) > wide) : [];
    // A line that passes by a misread or blurred point, close to all the others, is laid well
    const bad = new Set([...wrote, ...blurred].map(q => q[0])), sound = rows.filter((o, i) => !bad.has(i)), off = away(id, rows, h, ring) && (sound.length < LEAST || away(id, sound, h, ring));
    const from = [drawn(id, ring), best(id, rows, h)], close = (a, v) => v > 0 && (Math.abs(result[a.id] - v) <= 0.03 * (id === 'liquid' ? v - 1 : v) + 0.5 * 10 ** -a.digits || brief(a, v));
    const math = num.filter(a => !from.some(L => close(a, a.from(L, h))) && !(a.own && close(a, a.own(result, h)))).map(a => a.id);
    const coarse = num.filter(a => Math.abs(result[a.id] / a.value - 1) * 100 > p.tol[0] && !from.some(L => exact(a, a.from(L, h))) && from.some(L => { const v = a.from(L, h); return v > 0 && brief(a, v) && Math.abs(v / a.value - 1) * 100 <= p.tol[0]; })).map(a => a.id);
    return { errors, wrote, blurred, math, coarse, wrong, off, level: wrong.length || worst > p.tol[1] ? 'poor' : worst > p.tol[0] || wrote.length || blurred.length || math.length || off ? 'fair' : 'good' };
  }

  // Can the graph be opened? Null when it can, otherwise the key of what is missing
  const takes = (id, v) => id !== 'half' || v < 38;   // half: at 45° no light leaves any of the blocks, which is there to be seen
  const missing = rows => (rows.length < LEAST ? 'toastMore' : null);
  // Can a reading be taken? Null when it can, otherwise the key of what is in the way. A slightly blurred image may be read, and the feedback says so.
  const unready = s => (eyes(s.kind).some(e => !K.reachable(s, e)) ? (s.kind === 'half' ? 'toastTrapped' : 'toastFar') : K.FOCUS[s.kind] && eyes(s.kind).some(e => Math.abs(K.off(s, e)) > 10 * K.FOCUS[s.kind][3]) ? 'toastBlur' : null);

  // Can a row be worked out at all? Not with a ray at 90° or more, or with a height that gives a division by zero. Such a reading was typed wrongly.
  const possible = (id, o, h) => { const q = PRACTICALS[id].point(o, h, 0); return Number.isFinite(q.x) && Number.isFinite(q.y) && !(PRACTICALS[id].cfg === 'angle' && o.r.some(v => v >= 90)); };

  // Is the set-up right? shown: what the scale shows; setupValue: what the student has to type; check: null when it is right, otherwise the key of what to fix
  const setupValue = (id, h) => ({ plane: 90 - h.g, half: h.zero, depth: h.base, convex: Number((20 + h.gap).toFixed(1)), concave: h.spot, liquid: h.half, pool: h.d, pair: h.zero, slit: h.D })[id], shown = (id, h) => (id === 'plane' ? h.g : setupValue(id, h));
  const NEAR = { rule: 0.11, fine: 0.011, tape: 0.011, angle: 1.1 };
  const check = (id, h, read) => (!(read >= 0) ? 'chkEmpty' : Math.abs(read - setupValue(id, h)) <= NEAR[PRACTICALS[id].cfg] + 1e-9 ? null : Math.abs(read - shown(id, h)) <= NEAR[PRACTICALS[id].cfg] + 1e-9 ? 'chkNormal' : 'chkScale');

  // The number a student typed. signed: books give this value with a minus sign, so −20 and 20 are the same answer.
  const number = (a, text) => (a.signed ? Math.abs(parseFloat(text)) : parseFloat(text));

  const api = { PRACTICALS, LENSES, KINDS, LEAST, bench, settle, eyes, wanted, row, points, axes, best, drawn, start, away, mark, missing, unready, possible, scene, takes, setupValue, shown, check, number };
  root.MirrorPracticals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
