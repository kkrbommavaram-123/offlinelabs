/* The four practicals: hidden values, set-ups, checks and answers. No page code and no text: messages are returned as keys of strings.json. */
(function (root) {
  const K = root.StretchKernel || require('./kernel.js');
  const between = (rnd, a, b, d) => Number((a + rnd() * (b - a)).toFixed(d));
  const KINDS = ['wire', 'end', 'middle'];

  /* What is on the bench. M: the load that hangs there;  to: the load that was chosen. x0, z: where the scales begin;  m: the micrometer screw. The rest is explained in kernel.js.
     phase: rest (the load is off), go (it is moving) or done;  t: time since it began to move;  from: the load before;  axis: what the free graph shows along the bottom */
  const RULED = { M: 0, b: 28, Y: K.RULE.wood.Y, rho: K.RULE.wood.rho, mat: 'wood', lie: 'flat', z: 3, axis: 'M' };
  const START = { wire: { M: 0, Y: K.METAL.steel, metal: 'steel', d: 0.6, L: 2, x0: 1, m: 0 }, end: { ...RULED, d: 6, L: 70 }, middle: { ...RULED, d: 5, L: 90 } };
  const GOAL = { wire: 1, end: 100, middle: 200 };                          // the load at first in Explore Mode
  const MOVE = 1.4;                                                         // seconds until the load hangs still
  const bench = over => { const kind = over && over.kind || 'wire'; return Object.assign({ kind, phase: 'rest', t: 0, from: 0, to: GOAL[kind] }, START[kind], over); };
  // Moves the bench on by dt seconds. It slows down softly at the end.
  function step(s, dt) { if (s.phase !== 'go') return; s.t += dt; const u = Math.min(1, s.t / MOVE); s.M = u >= 1 ? s.to : s.from + (s.to - s.from) * u * u * (3 - 2 * u); if (u >= 1 - 1e-9) { s.M = s.to; s.phase = 'done'; } }
  const begin = s => { s.from = s.M; s.t = 0; s.phase = 'go'; };
  const finish = s => { begin(s); step(s, 1e3); return s; };                // all at once, for the tests
  function aim(s, x) { s.to = x; if (s.phase !== 'rest') begin(s); }        // a new load. On a bench with a load it moves there at once
  const reset = s => Object.assign(s, { phase: 'rest', t: 0, M: 0 });
  const turn = (s, x) => { s.m = K.clamp(Number(x.toFixed(2)), 0, 10); };   // the micrometer screw, by whole lines
  const settle = s => turn(s, K.needs(s));                                  // the bubble to the middle, for the tests

  // What the scales show, in the order in which the student writes it down. pair: the pointer without the load, and with it
  const reads = s => (s.kind === 'wire' ? [s.m] : s.pair ? [K.pointer({ ...s, M: 0 }), K.pointer(s)] : [K.pointer(s)]);

  /* list: what the student changes from row to row. need: readings asked for. tol: percent errors for "good" and "fair". cfg: the scale that is read in the set-up.
     read: how far each reading may be from the truth before the lab speaks up. digits: of each reading. names: their signs. point(o, h): the place of a row on the graph.
     rings: 1 for a line through zero, 2 for a line with any start. from(L, h): the answer that the line gives. */
  const WIRE = 2.5, SPAN = 90, FREE = 70, LOAD = 500, up = (L, f) => (L.m > 0 ? f(L.m) : NaN);
  const beam = (rnd, lo, hi) => ({ Y: between(rnd, 9, 13, 1), d: between(rnd, lo, hi, 2), z: between(rnd, 2, 4, 1) });
  const PRACTICALS = {
    wire: {
      kind: 'wire', list: [0, 0.5, 1, 1.5, 2, 2.5, 3], need: 6, right: 1, cfg: 'screw', tol: [4, 8], read: [0.015], digits: [2], names: ['x'], unit: ['mm'], rings: 2,
      make: rnd => ({ Y: between(rnd, 20, 42, 0) * 5, d: between(rnd, 0.59, 0.69, 2), x0: between(rnd, 1, 2.5, 2) }), setup: h => bench({ kind: 'wire', Y: h.Y, metal: 'secret', d: h.d, L: WIRE, x0: h.x0, to: 0 }),
      point: o => ({ x: o.x, y: o.r[0] }), range: rows => ({ x: 3.5, ...tight(rows.map(o => o.r[0]), 0.5), xl: 'm (kg)', yl: 'x (mm)' }),
      answers: h => [{ id: 'Y', value: h.Y, unit: 'GPa', digits: 0, from: L => up(L, m => K.G * WIRE / (K.face(h.d) * m)) }], guess: () => 1, said: 'mm'
    },
    end: {
      kind: 'end', list: [50, 100, 150, 200, 250, 300], need: 5, right: 0, cfg: 'down', tol: [4, 8], read: [0.11], digits: [1], names: ['x'], unit: ['cm'], rings: 1,
      make: rnd => ({ ...beam(rnd, 6, 6), stone: between(rnd, 24, 58, 0) * 5 }), setup: h => bench({ kind: 'end', Y: h.Y, d: h.d, z: h.z, mat: 'secret', L: FREE, to: 50 }),
      point: (o, h) => ({ x: o.x, y: o.r[0] - Number(zero(h).toFixed(1)) }), range: rows => ({ x: 350, y: tall(rows.map(o => o.sag), [6, 8, 10]), xl: 'm (g)', yl: 'δ (cm)' }),
      answers: h => [{ id: 'stone', value: h.stone, unit: 'g', digits: 0, from: L => up(L, m => sunk(h) / m) }], guess: () => 6, said: 'cm'
    },
    middle: {
      kind: 'middle', list: [0, 100, 200, 300, 400, 600, 800], need: 6, right: 2, cfg: 'screw', tol: [4, 8], read: [0.11], digits: [1], names: ['y'], unit: ['cm'], rings: 2,
      make: rnd => ({ Y: between(rnd, 9, 14, 1), d: between(rnd, 4.3, 4.7, 2), z: between(rnd, 2, 4, 1) }), setup: h => bench({ kind: 'middle', Y: h.Y, d: h.d, z: h.z, mat: 'secret', L: SPAN, to: 0 }),
      point: o => ({ x: o.x * K.G / 1000, y: o.r[0] }), range: rows => ({ x: 9, ...tight(rows.map(o => o.r[0]), 0.5), xl: 'F (N)', yl: 'y (cm)' }),
      answers: h => [{ id: 'E', value: h.Y, unit: 'GPa', digits: 1, from: L => up(L, m => BAR / (h.d ** 3 * m)) }], guess: () => 7.5, said: 'cm'
    },
    span: {
      kind: 'middle', list: [40, 50, 60, 70, 80, 90], need: 5, right: 2, cfg: 'across', tol: [3, 6], read: [0.11, 0.11], digits: [1, 1], names: ['y₀', 'y₁'], unit: ['cm', 'cm'], rings: 1,
      make: rnd => ({ ...beam(rnd, 4, 4.6), a: between(rnd, 8, 22, 1), far: between(rnd, 60, 88, 0) }), setup: h => bench({ kind: 'middle', Y: h.Y, d: h.d, z: h.z, mat: 'secret', L: 40, to: LOAD, pair: true }),
      point: o => ({ x: (o.x / 100) ** 3, y: o.r[1] - o.r[0] }), range: rows => ({ x: 0.8, y: tall(rows.map(o => o.r[1] - o.r[0]), [4, 5, 6, 8]), xl: 'L³ (m³)', yl: 'δ (cm)' }),
      answers: h => [{ id: 'far', value: h.far, unit: 'cm', digits: 1, from: L => up(L, m => 100 * Math.cbrt(sunk(h) / m)) }], guess: () => 8, said: 'mm'
    }
  };
  // BAR: L³ ÷ (4 × width) for the rule of "middle", so that Y comes out in GPa with the thickness in mm and the slope in cm/N
  const BAR = Math.round((SPAN / 100) ** 3 / (4 * 0.028) * 100);
  const zero = h => K.pointer(PRACTICALS.end.setup(h));                         // the pointer of the clamped rule without a load
  // How far the rule sinks in the last question, to 0.1 cm: under the stone, or with the knife edges as far apart as they may be
  const sunk = h => Number(K.sag(h.stone ? { ...PRACTICALS.end.setup(h), M: h.stone } : { ...PRACTICALS.span.setup(h), M: LOAD, L: h.far }).toFixed(1));
  function tall(list, sizes) { const top = 1.05 * Math.max(0, ...list); return sizes.find(v => v >= top) || Number((top * 1.1).toPrecision(2)); }
  // A scale that begins near the lowest reading, in whole steps
  function tight(list, by) { const lo = Math.floor(Math.min(...list, 99) / by - 0.1) * by, hi = Math.ceil(Math.max(...list, 0) / by + 0.1) * by; return list.length ? { y0: Math.max(0, lo), y: Math.max(hi, lo + by) } : { y: by }; }
  // Puts a value of the list on the bench. A new distance takes the load off first.
  const choose = (id, s, x) => { if (id === 'span') { reset(s); s.L = x; s.to = LOAD; } else aim(s, x); };

  // A row of the table. x: what was chosen; r: the readings that were typed; truth: what the lab showed
  const row = (id, s, x, r) => ({ x, r: r || reads(s), truth: reads(s) });
  const points = (id, rows, h) => rows.map(o => PRACTICALS[id].point(o, h));
  const axes = (id, rows, h) => ({ x0: 0, y0: 0, ...PRACTICALS[id].range(id === 'end' ? rows.map(o => ({ sag: PRACTICALS.end.point(o, h).y })) : rows, h) });
  const best = (id, rows, h) => (PRACTICALS[id].rings === 1 ? K.fitZero : K.fit)(points(id, rows, h));
  const drawn = (id, L) => { if (L.length === 1) return { m: L[0].y / L[0].x, c: 0 }; const m = (L[1].y - L[0].y) / (L[1].x - L[0].x); return { m, c: L[0].y - m * L[0].x }; };   // the line through the student's rings
  // Where the rings start: so far from every possible answer that a line nobody has moved is never marked as good. a: the axes
  const start = (id, a) => { const at = (x, y) => ({ x: a.x * x, y: a.y0 + (a.y - a.y0) * y }); return PRACTICALS[id].rings === 1 ? [at(0.75, 0.1)] : [at(0.2, 0.9), at(0.8, 0.9)]; };

  const HAND = 0.02, NEAR = 0.08;   // NEAR: how far the student's line may be from the best one at the first and the last point, as a part of the height of the graph
  // Does the student's line lie away from the points? The answer that it gives must also be at least "fair", beside the best line's answer or the true one, but a line within HAND is always close enough: a finger on a small phone hardly lays it better. One reading may be a slip that the student rightly passed by, so a line close to the best one through the others is close enough. Its answer still counts beside the true one or the one through all the readings: no point is left out to make a wrong line right.
  function away(id, rows, h, rings) {
    const p = PRACTICALS[id], L = drawn(id, rings), a = axes(id, rows, h), whole = best(id, rows, h);
    const far = list => {
      const b = best(id, list, h), xs = points(id, list, h).map(q => q.x);
      const poor = p.answers(h).some(q => [q.value, q.from(whole, h)].every(v => !(Math.abs(q.from(L, h) / v - 1) * 100 <= p.tol[1])));
      return !(Math.max(...[Math.min(...xs), Math.max(...xs)].map(x => Math.abs(L.c + L.m * x - b.c - b.m * x))) <= (poor ? HAND : NEAR) * (a.y - a.y0));
    };
    return far(rows) && !(rows.length > LEAST && rows.some(o => !far(rows.filter(q => q !== o))));
  }
  // Is x the value v, rounded to two digits?
  const short = (x, v) => { const u = 10 ** (Math.floor(Math.log10(v)) - 1); return Math.abs(x / u - Math.round(x / u)) < 1e-9 && Math.abs(x - v) <= 0.55 * u; };
  // How many figures were typed? 1.30 has three. The zeros at the end of 1100 do not count: it may be a rounded 1127
  const figures = text => { const s = String(text).split(/e/i)[0], d = s.replace(/\D/g, '').replace(/^0+/, ''); return (/[.,]/.test(s) ? d : d.replace(/0+$/, '')).length; };

  /* The mark. swap: the rows in which two readings stand in each other's place. wrote: the other readings that are not what the lab showed, as [row, place].
     math: the answers that follow neither from the student's line nor from the best one. off: the student's line does not lie close to the points.
     round: the working is right, and only the rounding to two digits took the answer out of "good". A right answer is "good" only when the three lists are empty and the line lies close to the points. */
  function mark(id, h, rows, rings, result, typed = {}) {
    const brief = (a, v) => short(result[a.id], v) && !(parseFloat(typed[a.id]) === result[a.id] && figures(typed[a.id]) > 2);   // 1.30 is not rounded to two figures, 1.3 is
    const exact = (a, v) => Number(Number(v).toPrecision(3)) === result[a.id];   // 330 for 330.3 is right to three figures
    const p = PRACTICALS[id], list = p.answers(h), errors = list.map(a => (result[a.id] / a.value - 1) * 100), worst = Math.max(...errors.map(e => (Number.isFinite(e) ? Math.abs(e) : Infinity)));
    const off = (o, i, j = i) => Math.abs(o.r[i] - o.truth[j]) > p.read[j], swap = [], wrote = [];
    rows.forEach((o, n) => {
      const bad = o.r.map((_, i) => i).filter(i => off(o, i)), pair = bad.length === 2 && !off(o, bad[0], bad[1]) && !off(o, bad[1], bad[0]);
      if (pair) swap.push([n, ...bad]); else bad.forEach(i => wrote.push([n, i]));
    });
    const from = [drawn(id, rings), best(id, rows, h)], math = list.filter(a => !from.some(L => { const v = a.from(L, h); return v > 0 && (Math.abs(result[a.id] - v) <= 0.03 * v + 0.5 * 10 ** -a.digits || brief(a, v)); })).map(a => a.id);
    const apart = away(id, rows, h, rings);
    const round = worst > p.tol[0] && list.some(b => !from.some(L => exact(b, b.from(L, h))) && from.some(L => { const v = b.from(L, h); return v > 0 && brief(b, v) && Math.abs(v / b.value - 1) * 100 <= p.tol[0]; }));
    return { errors, swap, wrote, math, off: apart, round, level: worst > p.tol[1] ? 'poor' : worst > p.tol[0] || swap.length || wrote.length || math.length || apart ? 'fair' : 'good' };
  }

  // Can the graph be opened? Null when it can, otherwise the key of what is missing
  const LEAST = 3, missing = rows => (rows.length < LEAST ? 'toastMore' : null);
  // Can a reading be taken? Null when it can, otherwise the key of what is in the way. free: only the load matters
  const unready = (s, free) => (s.phase === 'rest' && s.to ? 'toastRun' : s.phase === 'go' ? 'toastWait' : s.kind === 'wire' && !free && !K.level(s) ? 'toastLevel' : null);

  // Is the set-up right? setupValue: what the student has to type; check: null when it is right, otherwise the key of what to fix
  const FINE = { screw: 0.011, down: 0.11, across: 0.11 };
  const setupValue = (id, h) => (id === 'span' ? 100 - h.a : id === 'end' ? Number(zero(h).toFixed(1)) : h.d);
  function check(id, h, read) {
    const v = setupValue(id, h), cfg = PRACTICALS[id].cfg; if (!(read >= 0)) return 'chkEmpty'; if (Math.abs(read - v) <= FINE[cfg]) return null;
    return cfg === 'across' ? (Math.abs(read - h.a) <= 0.11 ? 'chkLeft' : 'chkOther') : cfg === 'screw' ? 'chkScrew' : 'chkScale';
  }

  const api = { PRACTICALS, KINDS, GOAL, LEAST, MOVE, WIRE, SPAN, FREE, LOAD, BAR, bench, step, begin, finish, aim, reset, turn, settle, reads, choose, row, points, axes, best, drawn, start, away, mark, missing, unready, setupValue, check, zero, sunk };
  root.StretchPracticals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
