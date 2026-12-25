/* The six practicals: hidden values, what stands on the bench, checks and answers. No page code and no text: messages are returned as keys of strings.json. */
(function (root) {
  const K = root.CallipersKernel || require('./kernel.js'), { tidy } = K;
  const between = (rnd, a, b, d) => Number((a + rnd() * (b - a)).toFixed(d)), pick = (rnd, list) => list[Math.floor(rnd() * list.length)];
  function mixed(rnd, list) { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  // A real thing is not quite the same everywhere. The differences add up to nothing, so the mean of all places is the true value.
  const around = (rnd, n) => mixed(rnd, { 2: [1, -1], 3: [1, 0, -1], 5: [2, -1, 0, 0, -1], 6: [1, 1, 0, 0, -1, -1] }[n]);

  /* What stands on the bench.
     kind: the instrument;  item: what is measured;  size: what it measures there;  open: how far the jaws, the screw or the rod have been moved
     z: what the instrument shows too much. On the spherometer it is the reading on flat glass, in the lens the left edge of the drop.
     tool (vernier): out, in or rod;  pitch (screw): mm for one turn;  phase: rest, go or done */
  const KINDS = ['vernier', 'screw', 'sphere', 'squares', 'film'], OUTSIDE = { coin: 2.55, ball: 1.62, rod: 2.14 }, CUP = { D: 5.38, H: 7.86, wall: 0.21 }, THIN = { wire: 0.56, sheet: 0.32, hair: 0.07, paper: 0.1 }, GLASS = { flat: 0, lens: 20, bowl: -25 };
  const SHAPES = { round: { r: 2.7, a: [0, 0, 0], p: [0, 0, 0], x: 4.5, y: 3.5 }, odd: { r: 2.8, a: [0.13, 0.06, 0.03], p: [0.5, 2, 4], x: 4.4, y: 3.5 } }, LEGS = 5, OIL = 2;
  const START = { vernier: { item: 'rod', tool: 'out', z: 0 }, screw: { item: 'wire', z: 0, pitch: 1 }, sphere: { item: 'lens', z: 5 }, squares: { shape: 'odd', cell: 1 }, film: { d: 0.5, z: 0.12, show: 'drop' }, side: { l: 5, n: 0 } };
  const TOP = { vernier: 12, screw: 10, sphere: 9 };                        // how far each one opens
  const inner = s => s.kind === 'vernier' && s.tool !== 'out';              // these are opened until they touch, the others are closed
  function sizeOf(s) {   // free work: how large the thing on the bench is
    if (s.item === 'none') return 0; if (s.kind === 'screw') return THIN[s.item]; if (s.kind === 'sphere') { const R = GLASS[s.item]; return R ? tidy(Math.sign(R) * K.rise(Math.abs(R), LEGS)) : 0; }
    return s.item === 'cup' ? tidy({ out: CUP.D + 2 * CUP.wall, in: CUP.D, rod: CUP.H }[s.tool]) : OUTSIDE[s.item];
  }
  const away = s => (inner(s) ? 0 : s.kind === 'vernier' ? Math.min(TOP.vernier, s.size + 2.6) : s.kind === 'screw' ? s.size + 3 : Math.max(s.size, 0) + 4);
  function bench(over) {
    const kind = over && over.kind || 'vernier', s = Object.assign({ kind, phase: 'rest', t: 0 }, START[kind], over);
    if (TOP[kind]) { if (s.size == null) s.size = sizeOf(s); if (s.open == null) s.open = tidy(away(s)); }
    if (kind === 'squares') { if (typeof s.shape === 'string') s.shape = SHAPES[s.shape]; s.marks = s.marks || []; }
    if (kind === 'film' && s.P == null) s.P = tidy(K.spread(s.d, OIL), 1);
    return s;
  }
  const free = s => s.item === 'none';                                      // nothing between the jaws: every place can be read
  const touch = s => Math.abs(s.open - s.size) < 0.005;
  const move = (s, v) => { v = tidy(K.clamp(v, Math.min(0, s.size), TOP[s.kind])); s.open = inner(s) ? Math.min(v, s.size) : Math.max(v, s.size); return s.open; };
  const shown = s => (TOP[s.kind] ? tidy(s.open + s.z) : s.kind === 'side' ? s.l : s.kind === 'film' ? (s.show === 'drop' ? tidy(s.d + s.z) : s.P) : 0);
  const stepOf = s => ({ vernier: 0.1, screw: s.pitch, sphere: 1 }[s.kind]);
  // What a careful student writes down: one number, or two
  let known = '', cells = null;
  function squares(s) { const key = JSON.stringify([s.shape, s.cell]); if (key !== known) { known = key; cells = K.cover(s.shape, s.cell); } return cells; }
  function reads(s) { if (s.kind === 'squares') { const q = K.count(squares(s)); return [q.whole, q.half]; } if (!TOP[s.kind]) return [shown(s)]; const p = K.parts(shown(s), stepOf(s)); return [p.main, p.line]; }

  // ---------- the practicals ----------
  /* groups: what is measured. q: its symbol; n: how many readings; kind: the bench; zero: z has to be taken away; need: how many of them at least, if not two; near: how far a reading may be off before the lab speaks up
     answers: from(m, a): the value that the means m of the readings give, or the typed answers a before it. tol: percent errors for "good" and "fair"; near: or this far off, in its own unit; whole: an answer may also be rounded to whole steps of this
     traps(m, a, z): what typical mistakes give */
  const dual = { zero: true, near: 0.0101 };
  const length = (id, g, unit, value, near = [0.0151, 0.031], digits = 2) => ({ id, value, unit, digits, near, from: m => m[g], traps: (m, a, z) => (z ? [['trap.z', m[g] + z], ['trap.sign', m[g] + 2 * z]] : []) });
  const zeros = rnd => pick(rnd, [-0.05, -0.04, -0.03, -0.02, 0.02, 0.03, 0.04, 0.05, 0.06]);
  const at = (h, k, g, i, d = 2) => tidy(h[k] + h.o[g][i] / 10 ** d, d);     // the size at one place
  const PRACTICALS = {
    rod: {
      cfg: 'vernier', unit: 'cm', right: 1, guess: () => 5 * Math.PI, said: 'cm³',
      groups: [{ q: 'D', n: 3, kind: 'vernier', ...dual }, { q: 'L', n: 3, kind: 'vernier', ...dual }],
      make: rnd => ({ D: between(rnd, 2.2, 3.4, 2), L: between(rnd, 4, 8, 2), z: zeros(rnd), o: [around(rnd, 3), around(rnd, 3)] }),
      scene: (h, g, i) => ({ kind: 'vernier', item: g ? 'bar' : 'rod', wide: h.D, size: at(h, g ? 'L' : 'D', g, i) }),
      answers: h => [length('D', 0, 'cm', h.D), length('L', 1, 'cm', h.L), { id: 'V', value: K.tube(h.D, h.L), unit: 'cm³', digits: 1, whole: 1, tol: [5, 8], from: (m, a) => K.tube(a ? a.D : m[0], a ? a.L : m[1]), traps: (m, a) => [['trap.radius', 4 * K.tube(a.D, a.L)]] }]
    },
    beaker: {
      cfg: 'vernier', unit: 'cm', right: 1, guess: () => 40 * Math.PI, said: 'cm³',
      groups: [{ q: 'D', n: 3, kind: 'vernier', tools: ['out', 'in', 'rod'], tool: 'in', ...dual }, { q: 'h', n: 3, kind: 'vernier', tools: ['out', 'in', 'rod'], tool: 'rod', ...dual }],
      make: rnd => ({ D: between(rnd, 4.5, 6.5, 2), H: between(rnd, 7, 9.5, 2), wall: between(rnd, 0.15, 0.3, 2), z: zeros(rnd), o: [around(rnd, 3), around(rnd, 3)] }),
      scene: (h, g, i, tool) => ({ kind: 'vernier', item: 'cup', cup: { D: h.D, H: h.H, wall: h.wall }, tool: tool || 'out', size: g && tool === 'rod' ? at(h, 'H', 1, i) : tidy(at(h, 'D', 0, i) + (tool === 'in' ? 0 : 2 * h.wall)) }),
      answers: h => [length('Di', 0, 'cm', h.D), length('H', 1, 'cm', h.H), { id: 'Vb', value: K.tube(h.D, h.H), unit: 'cm³', digits: 0, tol: [3, 6], from: (m, a) => K.tube(a ? a.Di : m[0], a ? a.H : m[1]), traps: (m, a) => [['trap.radius', 4 * K.tube(a.Di, a.H)]] }]
    },
    wire: {
      cfg: 'screw', unit: 'mm', pitch: 1, right: 1, guess: () => 2.45, said: 'mm',
      groups: [{ q: 'd', n: 6, kind: 'screw', ...dual }, { q: 't', n: 3, kind: 'screw', ...dual }],
      make: rnd => ({ d: between(rnd, 0.4, 1.2, 2), t: between(rnd, 0.15, 0.35, 2), z: zeros(rnd), o: [around(rnd, 6), around(rnd, 3)] }),
      scene: (h, g, i) => ({ kind: 'screw', item: g ? 'sheet' : 'wire', pitch: 1, size: at(h, g ? 't' : 'd', g, i) }),
      answers: h => [length('d', 0, 'mm', h.d), length('s', 1, 'mm', h.t)]
    },
    lamina: {
      cfg: 'screw', unit: 'mm', pitch: 0.5, right: 2, guess: () => 2, said: 'cm³',
      groups: [{ q: 't', n: 5, kind: 'screw', ...dual }, { q: 'A', n: 1, kind: 'squares', near: 1.01 }],
      make: rnd => ({ t: between(rnd, 1.2, 2.5, 2), shape: outline(rnd), z: zeros(rnd), o: [around(rnd, 5), [0]] }),
      scene: (h, g, i) => (g ? { kind: 'squares', shape: h.shape, cell: 1 } : { kind: 'screw', item: 'plate', pitch: 0.5, size: at(h, 't', 0, i) }),
      answers: h => [length('t', 0, 'mm', h.t), { id: 'Vs', value: K.area(h.shape) * h.t / 10, unit: 'cm³', digits: 2, whole: 0.1, tol: [6, 10], from: (m, a) => m[1] * (a ? a.t : m[0]) / 10, traps: (m, a) => [['trap.unit', m[1] * a.t], ['trap.unit', m[1] * a.t / 100], ['trap.unit', m[1] * a.t * 10]] }]
    },
    lens: {
      cfg: 'sphere', unit: 'mm', flat: true, right: 1, guess: () => 2.25, said: 'mm',
      groups: [{ q: 'h', n: 5, kind: 'sphere', ...dual }, { q: 'l', n: 3, kind: 'side', near: 0.11, d: 1, need: 3 }],
      make: rnd => ({ R: between(rnd, 15, 30, 1), l: between(rnd, 4.2, 5.4, 1), z: between(rnd, 3.5, 6.5, 2), o: [around(rnd, 5), around(rnd, 3)] }),
      scene: (h, g, i) => (g ? { kind: 'side', l: at(h, 'l', 1, i, 1), n: i } : { kind: 'sphere', item: 'lens', size: tidy(K.rise(h.R, h.l) + h.o[0][i] / 100) }),
      answers: h => [length('h', 0, 'mm', K.rise(h.R, h.l), [0.0201, 0.041]), length('l', 1, 'cm', h.l, [0.061, 0.15], 1), { id: 'R', value: h.R, unit: 'cm', digits: 1, whole: 1, tol: [4, 8], from: (m, a) => K.radius(a ? a.h : m[0], a ? a.l : m[1]), traps: (m, a) => [['trap.unit', a.l ** 2 / 6 / a.h + a.h / 2], ['trap.unit', a.l ** 2 / 6 / a.h], ['trap.unit', K.radius(a.h, a.l) * 10], ['trap.unit', a.l ** 2 / 6 / (a.h / 10) + a.h / 2], ['trap.six', a.l ** 2 / (a.h / 5) + a.h / 20], ['trap.six', a.l ** 2 / (a.h / 10) + a.h / 20], ['trap.six', a.l * a.l / 6 * a.h / 10 + a.h / 20]] }]
    },
    oil: {
      cfg: 'eye', unit: 'mm', flat: true, right: 2, guess: () => 2, said: 'nm',
      groups: [{ q: 'd', n: 2, kind: 'film', zero: true, near: 0.0101 }, { q: 'D', n: 3, kind: 'film', near: 0.11, d: 1 }],
      make: rnd => ({ d: between(rnd, 0.42, 0.56, 2), t: between(rnd, 1.7, 2.3, 1), z: between(rnd, 0.08, 0.2, 2), o: [around(rnd, 2), around(rnd, 3).map(v => 3 * v)] }),
      scene: (h, g, i) => ({ kind: 'film', show: g ? 'patch' : 'drop', turn: i, d: at(h, 'd', 0, g ? 0 : i), P: tidy(K.spread(h.d, h.t) + h.o[1][g ? i : 0] / 10, 1) }),
      answers: h => [length('dd', 0, 'mm', h.d, [0.0101, 0.021]), length('P', 1, 'cm', K.spread(h.d, h.t), [0.25, 0.5], 1), { id: 'nm', value: h.t, unit: 'nm', digits: 2, whole: 0.1, tol: [8, 16], from: (m, a) => K.film(a ? a.dd : m[0], a ? a.P : m[1]), traps: (m, a) => { const v = K.film(a.dd, a.P); return [['trap.radius', 8 * v], ['trap.radius', v / 4], ['trap.radius', 2 * v], ...[100, 10, 0.1, 0.01, 1e-3, 1e-6].map(k => ['trap.unit', k * v])]; } }]
    }
  };
  // An outline that can be counted without doubt: no square is about half covered, and the count comes close to the true area
  function outline(rnd) {
    for (;;) {   // about one outline in 50 will do. A coarse look first saves time
      const s = { r: between(rnd, 2.6, 3, 2), a: [between(rnd, 0.06, 0.15, 3), between(rnd, 0.02, 0.08, 3), between(rnd, 0, 0.04, 3)], p: [0, 0, 0].map(() => between(rnd, 0, 6.28, 2)), x: between(rnd, 4.2, 4.8, 2), y: between(rnd, 3.3, 3.7, 2) };
      const fits = Array.from({ length: 60 }, (_, i) => i / 9.55).every(w => { const e = K.edge(s, w), x = s.x + e * Math.cos(w), y = s.y + e * Math.sin(w); return x > 0.1 && x < K.W - 0.1 && y > 0.1 && y < K.H - 0.1; });
      const list = fits && K.cover(s, 1, 5, v => v < 0.45 || v > 0.55) && K.cover(s, 1, 12, v => v < 0.4 || v > 0.6), q = list && K.count(list); if (q && Math.abs((q.whole + q.half) / K.area(s) - 1) < 0.025) return s;
    }
  }

  // The bench for one reading. at: { g: which quantity, i: which place, tool }
  const scene = (id, h, a) => bench({ z: h.z, ...PRACTICALS[id].scene(h, a.g, a.i, a.tool) });
  // The bench of the set-up: closed, or on flat glass
  const closed = (id, h) => { const p = PRACTICALS[id]; return p.cfg === 'eye' ? scene(id, h, { g: 0, i: 0 }) : bench({ kind: p.cfg, item: p.flat ? 'flat' : 'none', z: h.z, pitch: p.pitch, size: 0, open: 0, phase: 'done' }); };

  // ---------- readings ----------
  const row = (id, a, s, r) => ({ g: a.g, i: a.i, tool: a.tool || null, r: r || reads(s), truth: reads(s) });
  const total = (id, o, r = o.r) => { const G = PRACTICALS[id].groups[o.g]; return r.length < 2 ? r[0] : G.kind === 'squares' ? r[0] + r[1] : K.joined(r[0], r[1]); };
  // The mean of each quantity, with z taken away where it belongs. Null where nothing was read
  const means = (id, h, rows) => PRACTICALS[id].groups.map((G, g) => { const list = rows.filter(o => o.g === g).map(o => total(id, o)); return list.length ? list.reduce((a, b) => a + b, 0) / list.length - (G.zero ? h.z : 0) : null; });
  // How many readings are still needed: two of each quantity, or the only one, and all three sides between the legs. all: every place
  const lacking = (id, rows, all) => PRACTICALS[id].groups.reduce((sum, G, g) => sum + Math.max(0, (all ? G.n : G.need || Math.min(2, G.n)) - rows.filter(o => o.g === g).length), 0);

  // Can a reading be taken? Null when it can, otherwise the key of what is in the way
  function unready(s) { return s.kind === 'film' && s.show === 'patch' ? (s.phase === 'done' ? null : 'toastDrop') : TOP[s.kind] && !free(s) && !touch(s) ? 'toastTouch' : null; }
  // Does this part of the callipers fit? g: the quantity of the beaker
  const unfit = (id, a) => { const G = PRACTICALS[id].groups[a.g]; return !G.tools || (G.tool === 'rod') === (a.tool === 'rod') ? null : G.tool === 'rod' ? 'toastRod' : 'toastNoRod'; };

  // Is x the value v, rounded to two figures?
  const short = (x, v) => { const u = 10 ** (Math.floor(Math.log10(v)) - 1); return Math.abs(x / u - Math.round(x / u)) < 1e-6 && Math.abs(x - v) <= 0.55 * u; };
  // How many figures were typed? 1.30 has three. The zeros at the end of 1100 do not count: it may be a rounded 1127
  const figures = text => { const s = String(text).split(/e/i)[0], d = s.replace(/\D/g, '').replace(/^0+/, ''); return (/[.,]/.test(s) ? d : d.replace(/0+$/, '')).length; };
  /* The mark. wrote: rows with a reading that is not what the lab showed; half: rows where a line of 0.5 mm was missed; outer: rows with the wrong jaws
     math: the answers that do not follow from the student's readings (or typed answers), with the key of the mistake if it is a known one: [id, key or null, what the readings give]
     coarse: the answers that only the rounding to two figures took out of "good".
     An answer is as good as its error allows, and the whole is "good" only when the other lists are empty. */
  function mark(id, h, rows, result, typed = {}) {
    const brief = (a, v) => short(result[a.id], v) && !(parseFloat(typed[a.id]) === result[a.id] && figures(typed[a.id]) > 2);   // 1.30 is not rounded to two figures, 1.3 is
    const exact = (a, v) => Number(Number(v).toPrecision(3)) === result[a.id];   // 330 for 330.3 is right to three figures
    const close = (a, v) => { const x = result[a.id]; return Math.abs(x - v) <= Math.max(a.near ? 0 : 0.015 * v, 0.6 * 10 ** -a.digits) || (!!a.whole && Math.abs(x / a.whole - Math.round(x / a.whole)) < 1e-6 && Math.abs(x - v) <= 0.6 * a.whole) || (!a.near && brief(a, v)); };
    const p = PRACTICALS[id], list = p.answers(h), m = means(id, h, rows), pickRows = f => rows.map((o, i) => (f(o) ? i : -1)).filter(i => i >= 0), off = o => Math.abs(total(id, o) - total(id, o, o.truth));
    const half = pickRows(o => p.groups[o.g].kind === 'screw' && p.pitch === 0.5 && Math.abs(off(o) - 0.5) < 0.011), wrote = pickRows(o => off(o) > p.groups[o.g].near).filter(i => !half.includes(i)), outer = pickRows(o => { const G = p.groups[o.g]; return G.tools && o.tool !== G.tool; });
    const errors = list.map(a => (result[a.id] / a.value - 1) * 100), math = [];
    const levels = list.map((a, i) => { const e = a.near ? Math.abs(result[a.id] - a.value) : Math.abs(errors[i]), [good, fair] = a.near || a.tol; return e <= good ? 0 : e <= fair ? 1 : 2; });
    for (const a of list) {
      const own = a.from(m), next = a.near ? own : a.from(m, result); if (close(a, own) || close(a, next)) continue;
      const trap = a.traps(m, result, a.near && p.groups[list.indexOf(a)] && p.groups[list.indexOf(a)].zero ? h.z : 0).find(([, v]) => v > 0 && close(a, v)); math.push([a.id, trap ? trap[0] : null, next > 0 ? next : own]);
    }
    const coarse = list.filter((a, i) => levels[i] && !a.near && ![a.from(m), a.from(m, result)].some(v => exact(a, v)) && [a.from(m), a.from(m, result)].some(v => v > 0 && brief(a, v) && Math.abs(v / a.value - 1) * 100 <= a.tol[0])).map(a => a.id);
    const worst = Math.max(...levels), slips = wrote.length + half.length + outer.length + math.length;
    return { errors, wrote, half, outer, math, coarse, level: worst === 2 ? 'poor' : worst || slips ? 'fair' : 'good' };
  }

  // ---------- the set-up ----------
  // What the student types: the size of the zero error and its sign, or the reading itself. Null when it is right, otherwise the key of what to fix
  const zeroOf = (id, h) => ({ sign: PRACTICALS[id].flat ? '' : h.z > 0 ? 'plus' : h.z < 0 ? 'minus' : 'none', size: tidy(Math.abs(h.z)) });
  function check(id, h, sign, read) {
    const z = zeroOf(id, h), p = PRACTICALS[id]; if (!(read >= 0) || (!p.flat && !sign)) return 'chkEmpty'; const round = p.cfg === 'vernier' ? 0.1 : p.pitch, near = (a, b) => Math.abs(a - b) < 0.0051;
    if (!p.flat && read >= 1 && (near(read * K.LC, z.size) || near(read * K.LC, round - z.size))) return 'chkTimes'; if (!p.flat && sign !== z.sign) return 'chkSign';
    if (p.flat ? Math.abs(read - z.size) < 0.0151 : near(read, z.size)) return null; return z.sign === 'minus' && near(read, round - z.size) ? 'chkBack' : 'chkScale';
  }

  const api = { PRACTICALS, KINDS, TOP, CUP, THIN, GLASS, SHAPES, LEGS, OIL, bench, scene, closed, inner, free, touch, move, away, shown, stepOf, squares, reads, row, total, means, lacking, unready, unfit, mark, zeroOf, check };
  root.CallipersPracticals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
