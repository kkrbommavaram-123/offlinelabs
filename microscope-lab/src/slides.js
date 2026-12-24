/* What is on each slide: every cell has a place, a size and a true state, so counts and lengths can be marked.
   Nothing is a photo. Each slide is grown from a seed. Lengths are µm. No page code and no text. */
(function (root) {
  const K = root.ScopeKernel || require('./kernel.js');
  const TAU = Math.PI * 2;
  // The same numbers always give the same answer from 0 to 1.
  function hash(a, b, c, d) {
    let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 2147483647) ^ Math.imul(d | 0, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; h = Math.imul(h, 2246822519); h ^= h >>> 13;
    return (h >>> 0) / 4294967296;
  }
  const bell = (s, i, j, n) => Math.sqrt(-2 * Math.log(1 - hash(s, i, j, n) * 0.9999)) * Math.cos(TAU * hash(s, i, j, n + 50));   // normal, mean 0, sd 1
  const lim = (x, a, b) => Math.max(a, Math.min(b, x));

  // A torn piece of tissue with an uneven edge
  function patch(seed, a, b) {
    const f = [0, 1, 2].map(n => hash(seed, 7, n, 1) * TAU);
    return (x, y) => { const t = Math.atan2(y / b, x / a); return Math.hypot(x / a, y / b) < 1 + 0.09 * Math.sin(3 * t + f[0]) + 0.06 * Math.sin(5 * t + f[1]) + 0.03 * Math.sin(11 * t + f[2]); };
  }
  function bubbles(seed, n, a, b) {   // trapped air, kept away from the middle
    const out = [];
    for (let i = 0; i < n; i++) { const t = hash(seed, i, 3, 9) * TAU, q = 0.55 + 0.6 * hash(seed, i, 4, 9); out.push({ x: a * q * Math.cos(t), y: b * q * Math.sin(t), r: 35 + 120 * hash(seed, i, 5, 9) ** 2 }); }
    return out;
  }

  /* Six-sided cells that share corners. `move(kx, ky, x, y)` places each corner; `wave` bends the walls like a jigsaw. */
  function mesh(seed, px, py, inside, a, b, move, wave) {
    const cells = [], J = Math.ceil(b * 1.2 / py), I = Math.ceil(a * 1.2 / px);
    const corner = (cx, cy, k) => {
      const x = cx + [0, 0.5, 0.5, 0, -0.5, -0.5][k] * px, y = cy + [-2, -1, 1, 2, 1, -1][k] * py / 3;
      const kx = Math.round(x / (px / 2)), ky = Math.round(y / (py / 3));
      return Object.assign({ kx, ky }, move(kx, ky, x, y));
    };
    for (let j = -J; j <= J; j++) for (let i = -I; i <= I; i++) {
      const cx = (i + (j & 1) / 2) * px, cy = j * py;
      if (!inside(cx, cy)) continue;
      const v = [0, 1, 2, 3, 4, 5].map(k => corner(cx, cy, k)), poly = [];
      v.forEach((p, k) => {
        const q = v[(k + 1) % 6];
        poly.push([p.x, p.y]);
        const w = p.fixed && p.fixed === q.fixed ? 0 : wave;
        if (!w) return;
        const up = p.ky < q.ky || (p.ky === q.ky && p.kx < q.kx), A = up ? p : q, B = up ? q : p;
        const L = Math.hypot(B.x - A.x, B.y - A.y), nx = -(B.y - A.y) / L, ny = (B.x - A.x) / L, sgn = hash(seed, A.kx + B.kx, A.ky + B.ky, 5) < 0.5 ? -1 : 1, pts = [];
        const turns = Math.max(1, Math.round(L / 17)) / 2, amp = Math.min(w, L * 0.18) * (0.7 + 0.6 * hash(seed, A.kx + B.kx, A.ky + B.ky, 6));
        const n = 4 + 4 * turns;
        for (let s = 1; s < n; s++) { const t = s / n, o = sgn * amp * Math.sin(TAU * turns * t); pts.push([A.x + (B.x - A.x) * t + nx * o, A.y + (B.y - A.y) * t + ny * o]); }
        if (!up) pts.reverse();
        poly.push(...pts);
      });
      const mx = v.reduce((s, p) => s + p.x, 0) / 6, my = v.reduce((s, p) => s + p.y, 0) / 6;
      cells.push({ id: cells.length, i, j, x: mx, y: my, cx, cy, r: Math.max(px, py) * 0.8, poly });
    }
    return cells;
  }
  function inPoly(p, x, y) {
    let c = false;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c;
    return c;
  }
  const nearest = (list, x, y, reach) => { let b = null, d = reach; list.forEach(c => { const q = Math.hypot(c.x - x, c.y - y); if (q < d) { d = q; b = c; } }); return b; };

  const PHASES = ['inter', 'pro', 'meta', 'ana', 'telo'];
  /* Every maker returns { cells, hit(x, y) -> the countable thing there, part(x, y) -> its name, ... } */
  const MAKE = {
    letter: () => ({ cells: [], hit: () => null, part: (x, y) => (Math.hypot(x, y) < 700 ? 'ink' : null) }),
    micro: () => ({ cells: [], hit: () => null, part: (x, y) => (Math.abs(x) < 510 && Math.abs(y) < 90 ? 'micro' : null) }),

    onion(seed) {
      const a = 2300, b = 1500, inside = patch(seed, a, b), H = 70, cells = [];
      const edge = (j, x) => j * H + 8 * Math.sin(x / 330 + hash(seed, j, 1, 1) * TAU) + 5 * Math.sin(x / 140 + hash(seed, j, 2, 1) * TAU);
      const J = Math.ceil(b * 1.2 / H);
      for (let j = -J; j <= J; j++) {
        let x = -a * 1.2 - 300 * hash(seed, j, 0, 2);
        for (let n = 0; x < a * 1.2; n++) {
          const len = lim(300 + 58 * bell(seed, j, n, 3), 170, 450), x1 = x + len, cx = x + len / 2, cy = (edge(j, cx) + edge(j + 1, cx)) / 2;
          if (inside(cx, cy)) {
            const u = hash(seed, j, n, 4), side = hash(seed, j, n, 5) < 0.5;
            cells.push({ id: cells.length, x: cx, y: cy, r: len / 2 + 30, x0: x, x1, len, j, n, s0: 26 * (hash(seed, j, n, 6) - 0.5), s1: 26 * (hash(seed, j, n + 1, 6) - 0.5),
              nx: x + len * (0.2 + 0.6 * u), ny: (side ? edge(j, x + len * (0.2 + 0.6 * u)) + 17 : edge(j + 1, x + len * (0.2 + 0.6 * u)) - 17), nr: 10 + 2.5 * hash(seed, j, n, 7) });
          }
          x = x1;
        }
      }
      const hit = (x, y) => cells.find(c => Math.abs(x - c.x) < c.r && x > c.x0 && x < c.x1 && y > edge(c.j, x) && y < edge(c.j + 1, x)) || null;
      return { cells, edge, hit, part(x, y) { const c = hit(x, y); if (!c) return null; if (Math.hypot(x - c.nx, y - c.ny) < c.nr + 3) return 'nucleus'; return Math.min(x - c.x0, c.x1 - x, y - edge(c.j, x), edge(c.j + 1, x) - y) < 6 ? 'wall' : 'vacuole'; }, bubbles: bubbles(seed, 5, a, b) };
    },

    cheek(seed) {
      const a = 1700, b = 1300, inside = patch(seed, a, b), cells = [], P = 92;
      for (let j = -17; j <= 17; j++) for (let i = -22; i <= 22; i++) {
        const x = i * P + 60 * (hash(seed, i, j, 1) - 0.5), y = j * P + 60 * (hash(seed, i, j, 2) - 0.5);
        const clump = 0.5 + 0.5 * Math.sin(x / 310 + seed) * Math.cos(y / 260 + seed);
        if (!inside(x, y) || hash(seed, i, j, 3) > 0.22 + 0.6 * clump) continue;
        const R = 27 + 9 * hash(seed, i, j, 4), n = 6 + Math.floor(3 * hash(seed, i, j, 5)), t0 = hash(seed, i, j, 6) * TAU, poly = [];
        for (let k = 0; k < n; k++) { const t = t0 + (k + 0.5 * (hash(seed, i * 9 + k, j, 7) - 0.5)) / n * TAU, q = R * (0.86 + 0.32 * hash(seed, i * 9 + k, j, 8)); poly.push([x + q * Math.cos(t), y + q * Math.sin(t)]); }
        cells.push({ id: cells.length, x, y, r: R * 1.3, poly, nx: x + 7 * (hash(seed, i, j, 9) - 0.5), ny: y + 7 * (hash(seed, i, j, 10) - 0.5), nr: 4.6 + 1.1 * hash(seed, i, j, 11), i, j });
      }
      const hit = (x, y) => cells.slice().reverse().find(c => Math.hypot(c.x - x, c.y - y) < c.r && inPoly(c.poly, x, y)) || null;
      return { cells, hit, part(x, y) { const c = hit(x, y); return !c ? null : Math.hypot(x - c.nx, y - c.ny) < c.nr + 2.5 ? 'nucleus' : 'cytoplasm'; }, bubbles: bubbles(seed, 4, a, b) };
    },

    // Leaf peel. `density` is stomata per mm². Corners around a stoma are pulled in to its two guard cells.
    leaf(seed, o) {
      const a = 1900, b = 1350, inside = patch(seed, a, b), px = 66, py = 52, keep = o.density * px * py * 3 / 1e6;
      const site = (i, j) => { const q = i - (j - (j & 1)) / 2; return ((q - j) % 3 + 3) % 3 === 0 && hash(seed, i, j, 1) < keep; };
      const tilt = (i, j) => (hash(seed, i, j, 2) - 0.5) * 2.4;
      const place = (i, j) => ({ x: (i + (j & 1) / 2) * px + 30 * (hash(seed, i, j, 3) - 0.5), y: j * py + 24 * (hash(seed, i, j, 4) - 0.5) });
      const cells = mesh(seed, px, py, inside, a, b, (kx, ky, x, y) => {
        for (let j = Math.floor(y / py) - 1; j <= Math.floor(y / py) + 2; j++) for (let i = Math.floor(x / px) - 2; i <= Math.floor(x / px) + 2; i++) {
          const cx = (i + (j & 1) / 2) * px, cy = j * py;
          if (Math.abs(x - cx) < px * 0.51 && Math.abs(y - cy) < py * 0.68 && site(i, j)) {
            const t = Math.atan2(y - cy, x - cx), c = place(i, j), w = tilt(i, j), e = 1 / Math.hypot(Math.cos(t - w) / 17.5, Math.sin(t - w) / 12.5);
            return { x: c.x + e * Math.cos(t), y: c.y + e * Math.sin(t), fixed: i + '/' + j };
          }
        }
        return { x: x + 15 * (hash(seed, kx, ky, 8) - 0.5), y: y + 13 * (hash(seed, kx, ky, 9) - 0.5) };
      }, 5.5);
      cells.forEach(c => { if (site(c.i, c.j)) { Object.assign(c, place(c.i, c.j), { stoma: true, tilt: tilt(c.i, c.j), open: 0.45 + 0.55 * hash(seed, c.i, c.j, 11) }); } else { c.nx = c.x + 14 * (hash(seed, c.i, c.j, 12) - 0.5); c.ny = c.y + 10 * (hash(seed, c.i, c.j, 13) - 0.5); } });
      const stomata = cells.filter(c => c.stoma);
      return { cells, items: stomata, hit: (x, y) => nearest(stomata, x, y, 24), bubbles: bubbles(seed, 5, a, b), part(x, y) {
        const s = nearest(stomata, x, y, 19);
        if (s) { const u = (x - s.x) * Math.cos(s.tilt) + (y - s.y) * Math.sin(s.tilt), v = -(x - s.x) * Math.sin(s.tilt) + (y - s.y) * Math.cos(s.tilt); return Math.abs(u) < 9 && Math.abs(v) < 4 ? 'pore' : 'guard'; }
        const c = cells.find(q => Math.hypot(q.x - x, q.y - y) < 60 && inPoly(q.poly, x, y)); return c ? 'epidermis' : null;
      } };
    },

    // Rhoeo peel with purple sap. `sap` is the mean strength of the sap (mol/L) and `sugar` the solution outside.
    rhoeo(seed, o) {
      const a = 1800, b = 1200, inside = patch(seed, a, b), px = 118, py = 64;
      const cells = mesh(seed, px, py, inside, a, b, (kx, ky, x, y) => ({ x: x + 26 * (hash(seed, kx, ky, 8) - 0.5), y: y + 14 * (hash(seed, kx, ky, 9) - 0.5) }), 0);
      cells.forEach(c => { c.sap = lim(o.sap + 0.04 * bell(seed, c.i, c.j, 2), 0.12, 0.6); c.left = K.protoplast(c.sap, o.sugar || 0); c.state = c.left < 1 ? 0 : 1; c.tone = hash(seed, c.i, c.j, 3); c.lean = hash(seed, c.i, c.j, 4) * TAU; });
      const hit = (x, y) => cells.find(c => Math.hypot(c.x - x, c.y - y) < c.r && inPoly(c.poly, x, y)) || null;
      return { cells, items: cells, hit, bubbles: bubbles(seed, 5, a, b), part(x, y) { const c = hit(x, y); if (!c) return null; const k = Math.sqrt(c.left) * 0.97; return inPoly(c.poly, c.x + (x - c.x) / k, c.y + (y - c.y) / k) ? 'sap' : c.left < 1 ? 'gap' : 'wall'; } };
    },

    // Squashed root tip. `mix` is the share of cells in each phase, in the order of PHASES.
    root(seed, o) {
      const a = 1050, b = 560, inside = patch(seed, a, b), H = 33, cells = [], J = Math.ceil(b * 1.2 / H);
      for (let j = -J; j <= J; j++) {
        let x = -a * 1.2 - 40 * hash(seed, j, 0, 2);
        for (let n = 0; x < a * 1.2; n++) {
          const len = 30 + 15 * hash(seed, j, n, 3), cx = x + len / 2 + 5 * (hash(seed, j, n, 4) - 0.5), cy = j * H + 7 * Math.sin(cx / 170 + j * 0.13) + 4 * (hash(seed, j, n, 5) - 0.5);
          if (inside(cx, cy) && hash(seed, j, n, 6) > 0.03) {
            let u = hash(seed, j, n, 7), state = 0;
            while (state < 4 && u >= o.mix[state]) u -= o.mix[state++];
            cells.push({ id: cells.length, x: cx, y: cy, w: len - 2.5, h: H - 2.5, r: 26, state, a: 0.22 * (hash(seed, j, n, 8) - 0.5), j, n });
          }
          x += len;
        }
      }
      const hit = (x, y) => { const c = nearest(cells, x, y, 24); return c && Math.abs(x - c.x) < c.w / 2 + 2 && Math.abs(y - c.y) < c.h / 2 + 2 ? c : null; };
      return { cells, items: cells, hit, part(x, y) { const c = hit(x, y); return c ? 'cls.' + PHASES[c.state] : null; }, bubbles: bubbles(seed, 3, a * 1.6, b * 1.6) };
    },

    // Pollen in sugar solution, `t` minutes after sowing. `rate` is the mean growth of a tube in µm per minute.
    pollen(seed, o) {
      const cells = [], P = 330;
      for (let j = -5; j <= 5; j++) for (let i = -7; i <= 7; i++) {
        if (hash(seed, i, j, 1) < 0.12) continue;
        const g = { id: cells.length, x: i * P + 170 * (hash(seed, i, j, 2) - 0.5), y: j * P + 170 * (hash(seed, i, j, 3) - 0.5), R: 19 + 5 * hash(seed, i, j, 4), dir: hash(seed, i, j, 5) * TAU, bend: (hash(seed, i, j, 6) - 0.5) * 0.12,
          grows: hash(seed, i, j, 7) < 0.8, rate: o.rate * (1 + 0.1 * bell(seed, i, j, 8)), lag: 8 + 14 * hash(seed, i, j, 9), i, j };
        g.len = K.tube(g, o.t || 0); g.r = g.R + g.len + 10; g.state = g.len > g.R ? 0 : 1;
        g.tx = g.x + (g.R + g.len) * Math.cos(g.dir); g.ty = g.y + (g.R + g.len) * Math.sin(g.dir);
        cells.push(g);
      }
      // distance from a point to the grain or to the straight line along its tube
      const off = (g, x, y) => { const s = lim((x - g.x) * Math.cos(g.dir) + (y - g.y) * Math.sin(g.dir), 0, g.R + g.len); return Math.hypot(x - g.x - s * Math.cos(g.dir), y - g.y - s * Math.sin(g.dir)); };
      const hit = (x, y) => { let b = null, d = 70; cells.forEach(g => { const q = off(g, x, y); if (q < d) { d = q; b = g; } }); return b; };
      return { cells, items: cells, hit, part(x, y) { const g = hit(x, y); return !g || off(g, x, y) > g.R + 4 ? null : Math.hypot(x - g.x, y - g.y) < g.R + 3 ? 'grain' : off(g, x, y) < 12 ? 'tube' : null; } };
    },

    yeast(seed) {
      const cells = [], P = 13, inside = patch(seed, 520, 420);
      for (let j = -40; j <= 40; j++) for (let i = -48; i <= 48; i++) {
        const x = i * P + 7 * (hash(seed, i, j, 1) - 0.5), y = j * P + 7 * (hash(seed, i, j, 2) - 0.5), clump = 0.5 + 0.5 * Math.sin(x / 47 + seed) * Math.sin(y / 39 + 2);
        if (!inside(x, y) || hash(seed, i, j, 3) > 0.1 + 0.55 * clump * clump) continue;
        const b = hash(seed, i, j, 4);
        cells.push({ id: cells.length, x, y, r: 11, R: 2.9 + 1.1 * hash(seed, i, j, 5), a: hash(seed, i, j, 6) * TAU, bud: b < 0.45 ? 0.35 + 1.1 * b : 0, a2: hash(seed, i, j, 7) - 0.5, i, j });
      }
      return { cells, hit: (x, y) => nearest(cells, x, y, 7), part(x, y) { const c = nearest(cells, x, y, 7); if (!c) return null; if (!c.bud) return 'yeast'; const d = c.R * (1.1 + c.bud * 0.8), t = c.a + c.a2; return Math.hypot(x - c.x - d * Math.cos(t), y - c.y - d * Math.sin(t)) < c.R * c.bud + 0.8 ? 'bud' : 'yeast'; } };
    },

    // Amoeba at rest and in four steps of splitting in two (split runs from 0 to 1)
    amoeba(seed) {
      const cells = [[-900, -240, 0], [-420, 300, 0.25], [0, -20, 0.6], [470, -330, 0], [560, 330, 0.85], [1050, 20, 0.4], [-1000, 520, 0], [60, 720, 0]].map(([x, y, split], id) => {
        const R = 105 + 25 * hash(seed, id, 1, 1), n = 26, poly = [], a = hash(seed, id, 2, 1) * TAU, half = R * (0.35 + 0.75 * split), ph = hash(seed, id, 3, 1) * TAU;
        for (let k = 0; k < n; k++) {
          const t = k / n * TAU, arms = split ? 0.1 : 0.34, q = R * (split ? 0.74 : 0.8) * (1 + arms * Math.max(-0.5, Math.sin(4 * t + ph)) * (0.5 + hash(seed, id, k, 4)) + 0.05 * Math.sin(9 * t));
          let u = q * Math.cos(t), v = q * Math.sin(t);
          if (split) { u += half * Math.tanh(3 * Math.cos(t)); v *= 1 - 0.95 * split * Math.exp(-Math.pow(u / (R * 0.42), 2)); }
          poly.push([x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a)]);
        }
        const at = (u, v) => ({ x: x + u * Math.cos(a) - v * Math.sin(a), y: y + u * Math.sin(a) + v * Math.cos(a) });
        const nuclei = split < 0.3 ? [at(0, 8)] : [at(-half * 0.95, 6), at(half * 0.95, -6)];
        return { id, x, y, r: R * 2.6, R, split, a, poly, nuclei, vac: at(split ? half * 1.25 : R * 0.36, R * 0.3), food: [0, 1, 2, 3].map(k => Object.assign(at((k % 2 ? 1 : -1) * (split ? half : R * 0.35) + 30 * (hash(seed, id, k, 6) - 0.5), R * (0.7 * hash(seed, id, k, 7) - 0.4)), { q: 6 + 6 * hash(seed, id, k, 8) })) };
      });
      const hit = (x, y) => cells.find(c => inPoly(c.poly, x, y)) || null;
      return { cells, hit, part(x, y) { const c = hit(x, y); if (!c) return null; if (c.nuclei.some(n => Math.hypot(x - n.x, y - n.y) < 24)) return 'nucleus'; if (Math.hypot(x - c.vac.x, y - c.vac.y) < 19) return 'contractile'; if (c.food.some(n => Math.hypot(x - n.x, y - n.y) < n.q + 3)) return 'food'; return Math.hypot(x - c.x, y - c.y) > c.R * 0.85 && !c.split ? 'pseudopod' : 'cytoplasm'; } };
    }
  };

  /* The slide as it lies on the stage, turned by `rot`. World places are µm from the middle of the slide. */
  function slide(type, seed, o) {
    const s = MAKE[type](seed, o || {}), rot = (o && o.rot) || 0, C = Math.cos(rot), S = Math.sin(rot);
    const local = (x, y) => [x * C + y * S, -x * S + y * C], world = (x, y) => [x * C - y * S, x * S + y * C];
    return Object.assign(s, { type, seed, rot, local, world, bubbles: s.bubbles || [],
      hitAt: (x, y) => s.hit(...local(x, y)),
      partAt(x, y) { const p = local(x, y); return s.bubbles.some(b => Math.hypot(p[0] - b.x, p[1] - b.y) < b.r) ? 'bubble' : s.part(...p); },
      within(x, y, r) { const p = local(x, y); return (s.items || s.cells).filter(c => Math.hypot(c.x - p[0], c.y - p[1]) <= r); } });
  }
  const api = { slide, PHASES, hash, TYPES: Object.keys(MAKE), MAKE, tools: { bell, lim, patch, bubbles, mesh, inPoly, nearest } };   // slides-lab adds its own slides to MAKE
  root.ScopeSlides = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
