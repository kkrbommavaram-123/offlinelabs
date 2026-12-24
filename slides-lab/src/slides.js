/* The 25 prepared slides: where every cell lies, and the name of the part at every place. Lengths are µm.
   They are added to the slides of microscope-lab (window.ScopeSlides), whose optics and eyepiece this lab uses too.
   Nothing is a photo. No page code and no text. */
(function (root) {
  const S = root.ScopeSlides || require('../../microscope-lab/src/slides.js'), { hash: H, tools: { lim, patch, mesh, inPoly, nearest } } = S;
  const TAU = Math.PI * 2, polar = (r, t) => [r * Math.cos(t), r * Math.sin(t)], near = (a, b, r) => Math.hypot(a[0] - b[0], a[1] - b[1]) < r;
  const range = n => Array.from({ length: n }, (_, i) => i);
  // Six-sided cells with uneven corners. keep(x, y) says where they may lie.
  const tissue = (seed, size, a, b, keep, shake) => { const m = size * (shake == null ? 0.28 : shake); return mesh(seed, size, size * 0.87, keep, a, b, (kx, ky, x, y) => ({ x: x + m * (H(seed, kx, ky, 8) - 0.5), y: y + m * (H(seed, kx, ky, 9) - 0.5) }), 0).map(c => Object.assign(c, { r: size, tone: H(seed, c.i, c.j, 3), nx: c.x + size * 0.36 * (H(seed, c.i, c.j, 4) - 0.5), ny: c.y + size * 0.36 * (H(seed, c.i, c.j, 5) - 0.5) })); };
  const cellAt = (cells, x, y) => cells.find(c => Math.abs(c.x - x) < c.r && Math.abs(c.y - y) < c.r && inPoly(c.poly, x, y)) || null;
  // One layer of cells around a circle, as four-sided pieces
  const ringOf = (seed, r0, r1, size) => { const n = Math.round(TAU * r0 / size); return range(n).map(i => { const t0 = (i + 0.24 * (H(seed, i, 1, 41) - 0.5)) / n * TAU, t1 = (i + 1 + 0.24 * (H(seed, (i + 1) % n, 1, 41) - 0.5)) / n * TAU, m = (t0 + t1) / 2; return { x: (r0 + r1) / 2 * Math.cos(m), y: (r0 + r1) / 2 * Math.sin(m), r: size + r1 - r0, t: m, poly: [polar(r0, t0), polar(r1, t0), polar(r1 + (r1 - r0) * 0.12, m), polar(r1, t1), polar(r0, t1)], tone: H(seed, i, 2, 41) }; }); };
  // Round cells packed loosely in a round patch: food pipes seen from the end
  const packed = (seed, n, x, y, a, b, turn, size) => range(n).map(k => { const q = Math.sqrt((k + 0.5) / n), t = k * 2.39996 + seed, u = a * q * Math.cos(t), v = b * q * Math.sin(t); return { x: x + u * Math.cos(turn) - v * Math.sin(turn), y: y + u * Math.sin(turn) + v * Math.cos(turn), r: size * (0.75 + 0.5 * H(seed, k, 3, 43)) }; });
  // The two skins of a leaf: flat cells that end where a pore (or a fan of big cells) begins
  const skins = (out, seed, stomata, L, y, w0, w1, fans) => [1, -1].forEach(sd => {
    const stops = stomata.filter(s => Math.sign(s.y) === sd).map(s => [s.x - 15, s.x + 15]).concat((fans || []).filter(f => Math.sign(f.y) === sd).map(f => [f.x - 51, f.x + 51])).sort((a, b) => a[0] - b[0]).concat([[L, L]]); let x = -L;
    stops.forEach(([a, b], n) => { const m = Math.max(1, Math.round((a - x) / (w0 + w1 / 2))); if (a - x > 4) for (let k = 0; k < m; k++) out.push({ x: x + (a - x) * (k + 0.5) / m, y: sd * y, w: (a - x) / m, r: 60, sd }); x = Math.max(x, b); });
  });
  const done = (o, find, spots) => Object.assign({ cells: [], hit: () => null, find: find || {}, spots: spots || {} }, o);   // find: a place for each part;  spots: other places to look at
  // Middle of the piece that lies nearest to the middle of the slide
  const first = (list, at) => { const c = nearest(list, (at || [0, 0])[0], (at || [0, 0])[1], 1e9); return c ? [c.x, c.y] : [0, 0]; };

  Object.assign(S.MAKE, {
    // ---------- plant tissues ----------
    par(seed) {
      const cells = tissue(seed, 72, 900, 700, patch(seed, 900, 700), 0.2), gaps = [];
      cells.forEach(c => c.poly.forEach(p => { if (!gaps.some(g => near([g.x, g.y], p, 12))) gaps.push({ x: p[0], y: p[1], r: 7 + 4 * H(seed, c.id, 1, 44) }); }));
      const c0 = cells.find(c => Math.hypot(c.x, c.y) < 60) || cells[0], g0 = first(gaps, [30, 30]);
      return done({ cells, gaps, part(x, y) { if (nearest(gaps, x, y, 9)) return 'gap'; const c = cellAt(cells, x, y); if (!c) return null; return Math.hypot(x - c.nx, y - c.ny) < 9 ? 'nucleus' : Math.hypot(x - c.x, y - c.y) > 27 ? 'thinwall' : 'sap'; } }, { thinwall: [(c0.poly[0][0] + c0.poly[1][0]) / 2 - 2, (c0.poly[0][1] + c0.poly[1][1]) / 2 + 2], nucleus: [c0.nx, c0.ny], gap: g0 });
    },
    col(seed) {
      const cells = tissue(seed, 40, 620, 480, patch(seed, 620, 480), 0.25), c0 = cells.find(c => Math.hypot(c.x, c.y) < 34) || cells[0];
      const corner = (c, x, y) => c.poly.some(p => near(p, [x, y], 9));
      return done({ cells, part(x, y) { const c = cellAt(cells, x, y); if (!c) return null; return corner(c, x, y) ? 'corner' : Math.hypot(x - c.nx, y - c.ny) < 6 ? 'nucleus' : 'sap'; } }, { corner: c0.poly[2], nucleus: [c0.nx, c0.ny] });
    },
    scl(seed) {
      const cells = tissue(seed, 27, 460, 360, patch(seed, 460, 360), 0.22), c0 = cells.find(c => Math.hypot(c.x, c.y) < 24) || cells[0];
      cells.forEach(c => { c.hole = 3.2 + 2.6 * c.tone; });
      return done({ cells, part(x, y) { const c = cellAt(cells, x, y); return !c ? null : Math.hypot(x - c.x, y - c.y) < c.hole + 1.5 ? 'lumen' : 'thickwall'; } }, { thickwall: [c0.x + 9, c0.y], lumen: [c0.x, c0.y] });
    },

    // ---------- muscle, cut lengthwise ----------
    str(seed) {
      const cells = range(13).map(j => { const y = (j - 6) * 58; return { id: j, x: 0, y, r: 1400, w: 25 + 1.5 * H(seed, j, 1, 45), nuclei: range(26).map(k => ({ x: (k - 13) * 88 + 60 * H(seed, j, k, 46), y: y + (H(seed, j, k, 47) < 0.5 ? -1 : 1) * 22, a: 0.1 * (H(seed, j, k, 48) - 0.5) })) }; });
      const f = cells[6], n0 = first(f.nuclei);
      return done({ cells, len: 1150, part(x, y) { const c = cells.find(q => Math.abs(y - q.y) < q.w); if (!c || Math.abs(x) > 1150) return null; return c.nuclei.some(n => Math.abs(x - n.x) < 9 && Math.abs(y - n.y) < 5) ? 'edgenucleus' : 'band'; } }, { band: [n0[0] + 34, f.y], edgenucleus: n0 });
    },
    smo(seed) {
      const cells = []; range(47).forEach(j => range(16).forEach(k => { const x = (k - 8 + (j % 3) / 3) * 158 + 26 * (H(seed, j, k, 1) - 0.5), y = (j - 23) * 7.6 + 5 * Math.sin(x / 190); if (Math.abs(x) < 1100) cells.push({ id: cells.length, x, y, r: 130, l: 104 + 16 * H(seed, j, k, 2), w: 5.4, a: 0.026 * Math.cos(x / 190) }); }));
      const c0 = first(cells);
      return done({ cells, part(x, y) { const c = cells.find(q => Math.abs(x - q.x) < q.l && Math.abs(y - q.y - q.a * (x - q.x)) < q.w * (1 - Math.pow((x - q.x) / q.l, 2))); return !c ? null : Math.abs(x - c.x) < 11 && Math.abs(y - c.y) < 3 ? 'onenucleus' : 'spindle'; } }, { spindle: [c0[0] + 46, c0[1]], onenucleus: c0 });
    },
    car(seed) {
      // Rows of cells that lean against each other: every second joint sends a branch to the row above
      const cells = [], links = [], P = 96, Q = 30, joint = (i, j) => (i - 12 + (j & 1) / 2) * P + 18 * (H(seed, i, j, 1) - 0.5);
      range(17).forEach(j => range(24).forEach(i => { const x0 = joint(i, j), x1 = joint(i + 1, j), x = (x0 + x1) / 2, y = (j - 8) * Q; cells.push({ id: cells.length, i, j, x, y, r: 80, w: 10, l: (x1 - x0) / 2 }); if ((i + 2 * j) % 3 === 0 && j < 16) links.push({ x: x + 16, y, x1: x + 58, y1: y + Q, r: 60 }); }));
      const c0 = cells.find(c => Math.hypot(c.x, c.y) < 55) || cells[0], l0 = first(links);
      const near2 = (l, x, y) => { const t = lim((y - l.y) / (l.y1 - l.y), 0, 1); return Math.abs(x - l.x - t * (l.x1 - l.x)) < 7 && y > l.y + 8 && y < l.y1 - 8; };
      return done({ cells, links, part(x, y) { const c = cells.find(q => Math.abs(x - q.x) <= q.l && Math.abs(y - q.y) < q.w); if (!c) return links.some(l => near2(l, x, y)) ? 'branch' : null; if (Math.abs(x - c.x) < 8 && Math.abs(y - c.y) < 4.5) return 'onenucleus'; return Math.abs(Math.abs(x - c.x) - c.l) < 4 ? 'disc' : 'band'; } }, { branch: [l0[0] + 16, l0[1] + Q / 2], disc: [c0.x + c0.l, c0.y], onenucleus: [c0.x, c0.y], band: [c0.x + 26, c0.y] });
    },

    // ---------- roots and stems, cut across ----------
    droot(seed) {
      const arms = 4, turn = 0.4 + H(seed, 1, 1, 50), xylem = [{ x: 0, y: 0, r: 23 }], phloem = [], hairs = range(30).map(k => ({ t: k / 30 * TAU + 0.12 * H(seed, k, 1, 51), l: 60 + 240 * H(seed, k, 2, 51), b: 0.4 * (H(seed, k, 3, 51) - 0.5) }));
      range(arms).forEach(a => { const t = turn + a / arms * TAU; [[32, 18, 0], [64, 15, 9], [64, 14, -10], [92, 11.5, 0], [112, 9, 5], [128, 7, -3], [140, 5.5, 1]].forEach(([r, q, o]) => { const p = polar(r, t); xylem.push({ x: p[0] - o * Math.sin(t), y: p[1] + o * Math.cos(t), r: q }); }); phloem.push(...packed(seed + a, 17, ...polar(98, t + Math.PI / arms), 26, 20, t + Math.PI / arms, 5.5)); });
      const cortex = tissue(seed, 46, 600, 600, (x, y) => { const r = Math.hypot(x, y); return r > 212 && r < 560; }, 0.3), stele = tissue(seed + 1, 17, 170, 170, (x, y) => Math.hypot(x, y) < 158, 0.3), endo = ringOf(seed, 184, 206, 27), skin = ringOf(seed + 2, 574, 600, 30);
      const t1 = turn + Math.PI / arms, h0 = hairs[3];
      return done({ cells: cortex, stele, endo, peri: ringOf(seed + 9, 159, 182, 19), skin, xylem, phloem, hairs, R: 600, part(x, y) { const r = Math.hypot(x, y); if (r > 602) { const t = Math.atan2(y, x); return hairs.some(h => r < 600 + h.l && Math.abs(Math.atan2(Math.sin(t - h.t), Math.cos(t - h.t))) * r < 16) ? 'roothair' : null; } if (r > 572) return 'epidermis'; if (r > 208) return 'cortex'; if (r > 182) return 'endodermis'; if (r > 160) return 'pericycle'; if (nearest(xylem, x, y, 30) && xylem.some(q => Math.hypot(q.x - x, q.y - y) < q.r + 2)) return 'xylem'; return phloem.some(q => Math.hypot(q.x - x, q.y - y) < q.r + 3) ? 'phloem' : null; } },
        { roothair: polar(600 + h0.l * 0.5, h0.t), epidermis: polar(588, 1.2), cortex: polar(390, 0.9), endodermis: polar(196, 0.7), pericycle: polar(171, 0.8), xylem: polar(64, turn), phloem: polar(98, t1) });
    },
    mroot(seed) {
      const n = 10, turn = H(seed, 1, 1, 50), xylem = [], phloem = [], hairs = range(34).map(k => ({ t: k / 34 * TAU + 0.1 * H(seed, k, 1, 51), l: 60 + 230 * H(seed, k, 2, 51), b: 0.4 * (H(seed, k, 3, 51) - 0.5) }));
      range(n).forEach(a => { const t = turn + a / n * TAU; [[318, 31, 0], [364, 13, 0], [386, 9, 5], [400, 6.5, -3]].forEach(([r, q, o]) => { const p = polar(r, t); xylem.push({ x: p[0] - o * Math.sin(t), y: p[1] + o * Math.cos(t), r: q }); }); phloem.push(...packed(seed + a, 14, ...polar(384, t + Math.PI / n), 17, 24, t + Math.PI / n, 5.5)); });
      const out = tissue(seed, 48, 760, 760, (x, y) => { const r = Math.hypot(x, y); return r > 470 && r < 712; }, 0.3), pith = tissue(seed + 3, 50, 300, 300, (x, y) => Math.hypot(x, y) < 262, 0.26), stele = tissue(seed + 1, 21, 430, 430, (x, y) => { const r = Math.hypot(x, y); return r > 268 && r < 420; }, 0.3), endo = ringOf(seed, 442, 466, 28), skin = ringOf(seed + 2, 726, 752, 30), h0 = hairs[4];
      return done({ cells: out, pith, stele, endo, peri: ringOf(seed + 9, 420, 441, 20), skin, xylem, phloem, hairs, R: 752, part(x, y) { const r = Math.hypot(x, y); if (r > 754) { const t = Math.atan2(y, x); return hairs.some(h => r < 752 + h.l && Math.abs(Math.atan2(Math.sin(t - h.t), Math.cos(t - h.t))) * r < 16) ? 'roothair' : null; } if (r > 724) return 'epidermis'; if (r > 468) return 'cortex'; if (r > 440) return 'endodermis'; if (r > 422) return 'pericycle'; if (r < 268) return 'pith'; if (xylem.some(q => Math.hypot(q.x - x, q.y - y) < q.r + 2)) return 'xylem'; return phloem.some(q => Math.hypot(q.x - x, q.y - y) < q.r + 3) ? 'phloem' : null; } },
        { roothair: polar(752 + h0.l * 0.5, h0.t), epidermis: polar(740, 1.2), cortex: polar(590, 0.9), endodermis: polar(454, 0.7), pericycle: polar(431, 0.8), xylem: polar(318, turn), phloem: polar(384, turn + Math.PI / n), pith: [0, 0] });
    },
    dstem(seed) {
      const n = 13, turn = H(seed, 1, 1, 50), bundles = range(n).map(a => { const t = turn + a / n * TAU, X = [], P = [], F = []; const put = (l, r, o, q) => { const p = polar(r, t); l.push({ x: p[0] - o * Math.sin(t), y: p[1] + o * Math.cos(t), r: q }); };
        range(5).forEach(k => range(7).forEach(i => put(X, 846 + i * 29 + 8 * H(seed, a, k * 9 + i, 52), (k - 2) * (15 + 2.6 * i), 5.5 + 1.25 * i + 1.5 * H(seed, a, k * 9 + i, 53)))); P.push(...packed(seed + a, 40, ...polar(1096, t), 25, 72, t, 7)); F.push(...packed(seed + a + 50, 44, ...polar(1160, t), 27, 74, t, 8.5));
        return { t, x: 1010 * Math.cos(t), y: 1010 * Math.sin(t), r: 230, xylem: X, phloem: P, fibres: F }; });
      const inBundle = (x, y) => { const r = Math.hypot(x, y), t = Math.atan2(y, x); if (r < 830 || r > 1192) return null; return bundles.find(b => Math.abs(Math.atan2(Math.sin(t - b.t), Math.cos(t - b.t))) * r < 46 + (r - 830) * 0.12) || null; };
      const ground = tissue(seed, 84, 1240, 1240, (x, y) => { const r = Math.hypot(x, y); return r < 1206 && !inBundle(x, y); }, 0.24), cortex = tissue(seed + 1, 62, 1430, 1430, (x, y) => { const r = Math.hypot(x, y); return r > 1236 && r < 1392; }, 0.28), hypo = tissue(seed + 2, 32, 1480, 1480, (x, y) => { const r = Math.hypot(x, y); return r > 1398 && r < 1472; }, 0.24), skin = ringOf(seed + 3, 1480, 1506, 33), sheath = ringOf(seed + 4, 1208, 1230, 40);
      const hairs = range(22).map(k => ({ t: k / 22 * TAU + 0.2 * H(seed, k, 1, 54), l: 150 + 170 * H(seed, k, 2, 54), n: 3 + Math.floor(3 * H(seed, k, 3, 54)) })), b0 = bundles[0].t;
      return done({ cells: ground, cortex, hypo, skin, sheath, bundles, hairs, R: 1506, part(x, y) { const r = Math.hypot(x, y), t = Math.atan2(y, x); if (r > 1514) return hairs.some(h => r < 1506 + h.l && Math.abs(Math.atan2(Math.sin(t - h.t), Math.cos(t - h.t))) * r < 24) ? 'stemhair' : null; if (r > 1504) return 'cuticle'; if (r > 1478) return 'epidermis'; if (r > 1396) return 'collenchyma'; if (r > 1232) return 'cortex'; if (r > 1206) return 'endodermis'; const b = inBundle(x, y); if (b) return r > 1134 ? 'fibres' : r > 1070 ? 'phloem' : r > 1050 ? 'cambium' : 'xylem'; return r < 830 ? 'pith' : null; } },
        { stemhair: polar(1506 + hairs[2].l * 0.5, hairs[2].t), cuticle: polar(1509, 1), collenchyma: polar(1434, 0.95), cortex: polar(1310, 0.9), fibres: polar(1160, b0), phloem: polar(1096, b0), cambium: polar(1060, b0), xylem: polar(970, b0), pith: [0, 0] });
    },
    mstem(seed) {
      const bundles = [];   // crowded and small near the outside, few and large further in
      [[1840, 44, 0.62], [1650, 32, 0.74], [1410, 22, 0.88], [1110, 15, 1], [760, 9, 1.08], [380, 5, 1.12]].forEach(([r, n, k], ri) => range(n).forEach(i => { const t = (i + 0.5 * (ri & 1) + 0.35 * (H(seed, ri, i, 55) - 0.5)) / n * TAU, q = r + 70 * (H(seed, ri, i, 56) - 0.5), p = polar(q, t); bundles.push({ x: p[0], y: p[1], t, k, r: 95 * k }); }));
      const inBundle = (x, y) => bundles.find(b => Math.hypot(b.x - x, b.y - y) < 88 * b.k) || null;
      const ground = tissue(seed, 96, 1960, 1960, (x, y) => Math.hypot(x, y) < 1925 && !bundles.some(b => Math.hypot(b.x - x, b.y - y) < 66 * b.k), 0.22), hypo = tissue(seed + 2, 30, 2050, 2050, (x, y) => { const r = Math.hypot(x, y); return r > 1938 && r < 2016; }, 0.2), skin = ringOf(seed + 3, 2024, 2048, 30), b0 = nearest(bundles, 700, 200, 1e9);
      const inside = (b, u, v) => { const c = Math.cos(b.t), s = Math.sin(b.t); return [b.x + b.k * (u * c - v * s), b.y + b.k * (u * s + v * c)]; };   // u points to the outside of the stem
      return done({ cells: ground, hypo, skin, bundles, inside, R: 2048, part(x, y) { const r = Math.hypot(x, y); if (r > 2058) return null; if (r > 2046) return 'cuticle'; if (r > 2022) return 'epidermis'; if (r > 1934) return 'sclerenchyma'; const b = inBundle(x, y); if (!b) return 'ground'; const c = Math.cos(b.t), s = Math.sin(b.t), u = ((x - b.x) * c + (y - b.y) * s) / b.k, v = (-(x - b.x) * s + (y - b.y) * c) / b.k; if (Math.hypot(u + 44, v) < 17) return 'lacuna'; if (Math.hypot(u, Math.abs(v) - 34) < 21 || Math.hypot(u + 14, v) < 14) return 'xylem'; return Math.hypot(u - 38, v) < 25 ? 'phloem' : 'bundlesheath'; } },
        { cuticle: polar(2052, 1), sclerenchyma: polar(1978, 0.95), ground: first(ground.filter(c => !inBundle(c.x, c.y)), [560, 520]), bundlesheath: inside(b0, 6, 74), phloem: inside(b0, 38, 0), xylem: inside(b0, 0, 34), lacuna: inside(b0, -44, 0) });
    },

    // ---------- leaves, cut across. y runs down on the slide; side is +1 when the upper side lies at the top ----------
    dleaf(seed, o) {
      const up = o.flip ? 1 : -1, L = 1250, T = 118, stomata = [], tall = [], loose = [], skin = [], veins = [{ x: 0, y: 0, r: 74 }, { x: -760, y: 0, r: 34 }, { x: 640, y: 0, r: 36 }];
      const clear = (x, r) => !veins.some(v => Math.abs(v.x - x) < v.r + (r || 0));
      range(15).forEach(k => { const x = (k - 7) * 168 + 60 * (H(seed, k, 1, 57) - 0.5); if (clear(x, 30)) stomata.push({ x, y: -up * (T - 10), side: 'low', r: 20 }); }); [-470, 330].forEach(x => stomata.push({ x, y: up * (T - 10), side: 'top', r: 20 }));
      range(Math.floor(2 * L / 15)).forEach(i => { const x = -L + i * 15 + 7; if (clear(x, 4)) tall.push({ x, y: up * (T - 57 + 3 * (H(seed, i, 1, 58) - 0.5)), w: 12.4, h: 66 + 7 * H(seed, i, 2, 58), r: 45, i }); });
      range(4).forEach(j => range(Math.floor(2 * L / 36)).forEach(i => { const x = -L + (i + (j & 1) / 2) * 36 + 16 * (H(seed, i, j, 59) - 0.5), y = up * (T - 112 - j * 27 + 9 * (H(seed, i, j, 60) - 0.5)); if (clear(x, 8) && H(seed, i, j, 61) > 0.14 && !stomata.some(s => s.side === 'low' && Math.abs(s.x - x) < 24 && j === 3)) loose.push({ x, y, a: 15 + 4 * H(seed, i, j, 62), b: 11 + 3 * H(seed, i, j, 63), t: 3 * H(seed, i, j, 64), r: 22, i: i * 7 + j }); }));
     skins(skin, seed, stomata, L, T - 10, 30, 14);
      const pad = []; range(10).forEach(j => range(Math.floor(2 * L / 21)).forEach(i => { const x = -L + (i + (j & 1) / 2) * 21, y = (j - 4.5) * 19; if (!clear(x, 9) && !veins.some(v => Math.hypot(v.x - x, y) < v.r + 8)) pad.push({ x, y, r: 12, id: i * 11 + j }); }));
      const at = (x, y) => { const u = y * up; if (Math.abs(x) > L || Math.abs(y) > T + 5) return null; if (Math.abs(y) > T - 1) return 'cuticle'; if (stomata.some(s => Math.hypot(s.x - x, s.y - y) < 17)) return 'stoma'; if (Math.abs(y) > T - 21) return u > 0 ? 'topskin' : 'lowskin'; const v = veins.find(q => Math.hypot(q.x - x, y) < q.r); if (v) return u > v.r * 0.08 ? 'xylem' : u > -v.r * 0.62 ? 'phloem' : 'ground'; if (pad.some(q => Math.hypot(q.x - x, q.y - y) < 11)) return 'ground'; if (u > 18) return 'palisade'; return loose.some(c => Math.hypot(c.x - x, c.y - y) < 14) ? 'spongy' : 'airspace'; };
      const l0 = first(loose, [200, -up * 30]), s0 = stomata.find(s => s.side === 'low' && s.x > 80);
      return done({ cells: tall, loose, pad, skin, stomata, veins, up, L, T, part: at }, { cuticle: [220, up * T], topskin: [200, up * (T - 10)], palisade: [first(tall, [210, up * 60])[0], up * 62], spongy: l0, airspace: range(200).map(k => [120 + (k % 20) * 6, -up * (20 + Math.floor(k / 20) * 6)]).find(p => at(...p) === 'airspace') || l0, stoma: [s0.x, s0.y], lowskin: [s0.x + 46, s0.y], xylem: [0, up * 34], phloem: [0, -up * 20] });
    },
    mleaf(seed, o) {
      const up = o.flip ? 1 : -1, L = 1250, T = 88, veins = range(17).map(k => ({ x: (k - 8) * 148, y: 0, r: k % 4 === 0 ? 42 : 30, big: k % 4 === 0 })), stomata = [], skin = [], fans = [], mes = [];
      veins.forEach((v, k) => { [1, -1].forEach(sd => { const x = v.x + (sd > 0 ? (k % 2 ? -52 : 40) : (H(seed, k, sd, 66) < 0.5 ? 48 : -48)); stomata.push({ x, y: sd * up * (T - 9), side: sd > 0 ? 'top' : 'low', r: 18 }); }); if (k % 2 && k < 16) fans.push({ x: v.x + 74, y: up * (T - 26), r: 45 }); });
      skins(skin, seed, stomata, L, T - 9, 22, 10, fans);
      range(6).forEach(j => range(Math.floor(2 * L / 23)).forEach(i => { const x = -L + (i + (j & 1) / 2) * 23 + 7 * (H(seed, i, j, 68) - 0.5), y = (j - 2.5) * 22 + 6 * (H(seed, i, j, 69) - 0.5); if (!veins.some(v => Math.hypot(v.x - x, y) < v.r + 9) && !fans.some(f => Math.hypot(f.x - x, (f.y - y)) < 34) && !stomata.some(s => Math.hypot(s.x - x, s.y - y) < 27)) mes.push({ x, y, a: 11.5, b: 10, t: 3 * H(seed, i, j, 70), r: 16, i: i * 7 + j }); }));
      const v0 = veins[8], s0 = stomata.find(s => s.side === 'low' && s.x > 60), f0 = first(fans, [80, 0]);
      return done({ cells: mes, skin, stomata, veins, fans, up, L, T, part(x, y) { const u = y * up; if (Math.abs(x) > L || Math.abs(y) > T + 5) return null; if (Math.abs(y) > T - 1) return 'cuticle'; if (stomata.some(s => Math.hypot(s.x - x, s.y - y) < 15)) return 'stoma'; if (fans.some(f => Math.hypot(f.x - x, f.y - y) < 32)) return 'bulliform'; if (Math.abs(y) > T - 19) return u > 0 ? 'topskin' : 'lowskin'; const v = veins.find(q => Math.hypot(q.x - x, y) < q.r); if (v) return Math.hypot(v.x - x, y) > v.r * 0.58 ? 'greensheath' : u > 0 ? 'xylem' : 'phloem'; return mes.some(c => Math.hypot(c.x - x, c.y - y) < 12) ? 'mesophyll' : 'airspace'; } },
        { cuticle: [220, up * T], bulliform: f0, mesophyll: first(mes, [150, 0]), greensheath: [v0.x + v0.r * 0.8, 0], xylem: [v0.x, up * 10], phloem: [v0.x, -up * 11], stoma: [s0.x, s0.y] });
    },

    // ---------- small living things that multiply ----------
    hydra(seed) {
      // A body as a bent tube with a mouth and arms. The bud is a smaller one that grows out of its side.
      const tube = (x, y, a, len, w, bend) => range(21).map(k => { const q = k / 20, t = a + bend * q; return { x: x + len * q * Math.cos((a + t) / 2), y: y + len * q * Math.sin((a + t) / 2), t, w: w * (0.55 + 0.5 * Math.sin(Math.PI * Math.min(1, q * 1.15 + 0.12))) }; });
      const body = tube(-300, 1500, -1.42, 2300, 210, 0.34), j = body[9], bud = tube(j.x + 120, j.y - 30, -0.62, 720, 120, -0.5);
      const arms = (b, n, l) => { const e = b[20]; return range(n).map(k => ({ x: e.x, y: e.y, t: e.t + (k - (n - 1) / 2) * (2.5 / n), l: l * (0.8 + 0.4 * H(seed, k, n, 71)), b: 0.9 * (H(seed, k, n, 72) - 0.5), w: b[20].w * 0.34 })); };
      const A = arms(body, 6, 1150), B = arms(bud, 5, 330), on = (b, x, y) => b.some(p => Math.hypot(p.x - x, p.y - y) < p.w), arm = (l, x, y) => l.some(q => range(9).some(k => { const d = q.l * (k + 0.5) / 9, t = q.t + q.b * (k + 0.5) / 9; return Math.hypot(q.x + d * Math.cos(t) - x, q.y + d * Math.sin(t) - y) < q.w + q.l / 18; }));
      const inner = (x, y) => body.some(p => Math.hypot(p.x - x, p.y - y) < p.w * 0.45), m = body[15], a0 = A[1];
      return done({ cells: [], body, bud, arms: A, budArms: B, part(x, y) { if (on(bud, x, y) || arm(B, x, y)) return 'bud'; if (Math.hypot(body[20].x - x, body[20].y - y) < 80) return 'mouth'; if (on(body, x, y)) return inner(x, y) ? 'cavity' : 'bodywall'; return arm(A, x, y) ? 'tentacle' : null; } }, { bud: [bud[10].x, bud[10].y], tentacle: [a0.x + 0.5 * a0.l * Math.cos(a0.t + a0.b / 2), a0.y + 0.5 * a0.l * Math.sin(a0.t + a0.b / 2)], mouth: [body[20].x, body[20].y], bodywall: [m.x + m.w * 0.8, m.y], cavity: [m.x, m.y] });
    },
    paramecium(seed) {
      // split 0: at rest.  1: almost two. The body pinches in across the middle.
      const cells = [[0, -10, 0.75, 0.3], [-430, -250, 0, 1.2], [420, 260, 0, -0.5], [-330, 330, 0.4, 2.2], [470, -300, 0, 0.7], [80, -420, 0, 2.7], [-620, 60, 0, 0.1]].map(([x, y, split, a], id) => { const l = 105 + 46 * split, w = 31; const half = u => w * Math.sqrt(Math.max(0, 1 - Math.pow(u / l, 2))) * (1 - 0.9 * split * Math.exp(-Math.pow(u / 26, 2))) * (1 + (split ? 0.12 * Math.abs(u) / l : 0.16 * u / l)); return { id, x, y, split, a, l, w, half, r: l + 12 }; });
      const local = (c, x, y) => { const X = x - c.x, Y = y - c.y; return [X * Math.cos(c.a) + Y * Math.sin(c.a), -X * Math.sin(c.a) + Y * Math.cos(c.a)]; }, world = (c, u, v) => [c.x + u * Math.cos(c.a) - v * Math.sin(c.a), c.y + u * Math.sin(c.a) + v * Math.cos(c.a)];
      const c0 = cells[0], c1 = cells[1];
      return done({ cells, on: world, part(x, y) { for (const c of cells) { const [u, v] = local(c, x, y); if (Math.abs(u) > c.l + 6 || Math.abs(v) > c.half(u) + 7) continue; if (Math.abs(v) > c.half(u)) return 'cilia'; if (c.split > 0.3 && Math.abs(u) < 14) return 'waist'; const m = c.split ? 0.5 * c.l * Math.sign(u || 1) : 0; if (Math.abs(u - m) < (c.split ? 21 : 26) && Math.abs(v + 3) < 11) return 'bignucleus'; if (Math.hypot(Math.abs(u) - c.l * 0.72, v) < 9) return 'contractile'; return 'cytoplasm'; } return null; } }, { waist: [c0.x, c0.y], bignucleus: world(c0, c0.l * 0.5, -3), cilia: world(c1, 10, c1.half(10) + 4), contractile: world(c1, c1.l * 0.72, 0) });
    },
    spirogyra(seed) {
      // Two threads side by side. In the joined cells the contents of the left cell move over and make one dark spore.
      const C = 128, W = 27, X = 52, cells = range(17).map(k => { const y = (k - 8) * C, state = k < 5 ? 0 : k < 8 ? 1 : k < 14 ? 2 : 0; return { id: k, x: 0, y, r: 190, state }; });   // 0: apart;  1: a bridge, contents moving;  2: one spore in the right cell
      const more = [-420, 400].map((x, i) => ({ x, a: i ? 0.12 : -0.1 }));   // two threads that take no part
      return done({ cells, more, C, W, X, part(x, y) { for (const m of more) { const u = x - m.x - m.a * y; if (Math.abs(u) < W) return Math.abs(((y / C + 1000.5) % 1) - 0.5) > 0.47 ? 'crosswall' : 'spiral'; } const c = cells.find(q => Math.abs(y - q.y) < C / 2); if (!c) return null; const ax = Math.abs(x); if (c.state && ax < X - W && Math.abs(y - c.y) < 13) return 'bridge'; if (Math.abs(ax - X) > W) return null; if (C / 2 - Math.abs(y - c.y) < 3) return 'crosswall'; if (c.state === 2) return x > 0 && Math.hypot((x - X) / 20, (y - c.y) / 34) < 1 ? 'zygospore' : 'emptycell'; return 'spiral'; } }, { bridge: [0, cells[6].y], zygospore: [X, cells[9].y], emptycell: [-X, cells[9].y], spiral: [X, cells[2].y + 10] });
    },
    mould(seed) {
      const nodes = [-900, 0, 860].map((x, i) => ({ x, y: 620 + 40 * (i & 1), r: 1500, stalks: range(3).map(k => ({ t: -Math.PI / 2 + (k - 1) * 0.36 + 0.12 * (H(seed, i, k, 73) - 0.5), l: 980 + 240 * H(seed, i, k, 74), R: 66 + 16 * H(seed, i, k, 75), ripe: !(i === 0 && k === 0), open: i === 2 && k === 2 })), roots: range(5).map(k => ({ t: Math.PI / 2 + (k - 2) * 0.4, l: 230 + 130 * H(seed, i, k, 76) })) }));
      const head = (n, s) => [n.x + s.l * Math.cos(s.t), n.y + s.l * Math.sin(s.t)], n1 = nodes[1], s1 = n1.stalks[1], h1 = head(n1, s1), along = (n, s, x, y) => { const u = (x - n.x) * Math.cos(s.t) + (y - n.y) * Math.sin(s.t), v = -(x - n.x) * Math.sin(s.t) + (y - n.y) * Math.cos(s.t); return u > 0 && u < s.l && Math.abs(v) < 14; };
      return done({ cells: nodes, head, spores: range(46).map(k => { const h = head(nodes[2], nodes[2].stalks[2]), t = H(seed, k, 1, 77) * TAU, d = 90 + 330 * H(seed, k, 2, 77); return { x: h[0] + d * Math.cos(t), y: h[1] + d * Math.sin(t) }; }), part(x, y) { for (const n of nodes) for (const s of n.stalks) { const h = head(n, s), d = Math.hypot(h[0] - x, h[1] - y); if (d < s.R + 4) return s.open ? 'spore' : 'sporecase'; if (along(n, s, x, y)) return 'stalk'; } for (const n of nodes) for (const s of n.roots) if (along(n, s, x, y)) return 'rhizoid'; return Math.abs(y - 630) < 26 && Math.abs(x) < 1250 ? 'hypha' : null; } }, { sporecase: h1, spore: head(nodes[2], nodes[2].stalks[2]), stalk: [n1.x + s1.l * 0.5 * Math.cos(s1.t), n1.y + s1.l * 0.5 * Math.sin(s1.t)], hypha: [420, 640], rhizoid: [n1.x + 110 * Math.cos(n1.roots[2].t), n1.y + 110 * Math.sin(n1.roots[2].t)] });
    },

    // ---------- meiosis in a flower bud ----------
    /* Five marked cells and many others. n: pairs of chromosomes.  order: the stage of each marked cell, 0 to 4:
       0 threads lie in pairs;  1 pairs in the middle;  2 the pairs part;  3 two cells;  4 four cells */
    meiosis(seed, o) {
      const n = o.n || 8, order = o.order || [0, 1, 2, 3, 4], cells = [], P = 74;
      order.forEach((st, k) => cells.push({ id: k, x: (k - 2) * 84, y: k & 1 ? 26 : -26, r: 34, R: 25, st, tag: k, a: 0.5 * (H(seed, k, 1, 78) - 0.5) }));
      range(23).forEach(j => range(27).forEach(i => { const x = (i - 13 + (j & 1) / 2) * P + 20 * (H(seed, i, j, 79) - 0.5), y = (j - 11) * P * 0.86 + 18 * (H(seed, i, j, 80) - 0.5); if (Math.hypot(x / 950, y / 760) > 1 || (Math.abs(x) < 232 && Math.abs(y) < 92) || H(seed, i, j, 81) < 0.1) return; const u = H(seed, i, j, 82); cells.push({ id: cells.length, x, y, r: 34, R: 22 + 4 * H(seed, i, j, 83), st: u < 0.42 ? 0 : u < 0.55 ? 1 : u < 0.64 ? 2 : u < 0.8 ? 3 : 4, a: TAU * H(seed, i, j, 84) }); }));
      const of = st => cells.find(c => c.tag != null && c.st === st);
      return done({ cells, n, items: cells, part(x, y) { const c = nearest(cells, x, y, 30); return c && Math.hypot(c.x - x, c.y - y) < c.R + 3 ? 'stage' + c.st : null; } }, Object.fromEntries(range(5).map(st => ['stage' + st, [of(st).x, of(st).y]])));
    },

    // ---------- how a new life starts ----------
    testis(seed) {
      const cells = []; range(15).forEach(j => range(15).forEach(i => { const x = (i - 7 + (j & 1) / 2) * 236 + 24 * (H(seed, i, j, 1) - 0.5), y = (j - 7) * 205 + 22 * (H(seed, i, j, 2) - 0.5); if (Math.hypot(x / 1650, y / 1350) < 1) cells.push({ id: cells.length, x, y, r: 125, R: 100 + 9 * H(seed, i, j, 3), i, j, sq: 0.9 + 0.16 * H(seed, i, j, 4), a: 3 * H(seed, i, j, 5) }); }));
      const c0 = nearest(cells, 0, 0, 1e9), gap = first([[1, 0.58], [-1, 0.58], [0, -1.16]].map(q => ({ x: c0.x + q[0] * 118, y: c0.y + q[1] * 118 })), [c0.x + 118, c0.y + 68]);
      return done({ cells, part(x, y) { const c = nearest(cells, x, y, 118), d = c ? Math.hypot(c.x - x, c.y - y) / c.R : 9; return Math.hypot(x / 1650, y / 1350) > 1.05 ? null : d > 1.02 ? 'leydig' : d > 0.8 ? 'germcell' : d > 0.42 ? 'spermatocyte' : 'sperm'; } }, { germcell: [c0.x + c0.R * 0.9, c0.y], spermatocyte: [c0.x, c0.y - c0.R * 0.62], sperm: [c0.x + 14, c0.y + 10], leydig: gap });
    },
    ovary(seed) {
      const F = [[640, 260, 330, 4], [-620, -420, 210, 3], [-150, 560, 165, 3], [180, -640, 120, 2], [-1010, 160, 105, 2], [-420, 120, 88, 2], [900, -470, 92, 2]].map(([x, y, R, st], id) => ({ id, x, y, R, st, r: R + 10, ex: st > 2 ? x + R * 0.42 : x, ey: st > 2 ? y + R * 0.4 : y, er: st > 2 ? 46 : 30 + 4 * st }));   // 4: ripe, with a large space;  3: with a space;  2: several layers of cells
      const young = range(64).map(k => { const t = k / 64 * TAU + 0.05 * (H(seed, k, 1, 85) - 0.5), d = 0.9 - 0.07 * H(seed, k, 2, 85); return { x: 1500 * d * Math.cos(t), y: 1150 * d * Math.sin(t), R: 23, r: 30 }; }).filter(y => !F.some(f => Math.hypot(f.x - y.x, f.y - y.y) < f.R + 40)), body = { x: -760, y: 640, R: 215, r: 230 }, g = F[0];
      return done({ cells: F, young, body, A: 1500, B: 1150, part(x, y) { if (Math.hypot(x / 1500, y / 1150) > 1) return null; if (Math.hypot(body.x - x, body.y - y) < body.R) return 'yellowbody'; const f = F.find(q => Math.hypot(q.x - x, q.y - y) < q.R); if (f) { const d = Math.hypot(f.ex - x, f.ey - y); if (d < f.er + 4) return 'eggcell'; return f.st > 2 && d > f.er + 40 && Math.hypot(f.x - x, f.y - y) < f.R * 0.8 ? 'antrum' : 'folliclecells'; } return young.some(q => Math.hypot(q.x - x, q.y - y) < 25) ? 'youngfollicle' : 'stroma'; } }, { eggcell: [g.ex, g.ey], antrum: [g.x - 90, g.y - 90], folliclecells: [g.x - g.R * 0.93, g.y], youngfollicle: [young[3].x, young[3].y], yellowbody: [body.x, body.y] });
    },
    blast(seed) {
      const R = 74, t0 = 2.3, skin = range(26).map(k => ({ t: k / 26 * TAU, k })), inner = packed(seed, 26, ...polar(R - 29, t0), 17, 38, t0, 7.4), i0 = first(inner, polar(R - 26, t0));
      return done({ cells: [{ x: 0, y: 0, r: 110 }], skin, inner, R, t0, part(x, y) { const r = Math.hypot(x, y); if (r > R + 15) return null; if (r > R + 5) return 'eggcoat'; if (r > R - 9) return 'outerlayer'; return inner.some(c => Math.hypot(c.x - x, c.y - y) < 9.5) ? 'innermass' : 'blastocoel'; } }, { outerlayer: polar(R - 2, t0 + Math.PI), innermass: i0, blastocoel: [18, -14] });
    },
    stigma(seed) {
      // A stigma and its style, cut lengthwise. Grains lie on the bumps; those that sprout send a tube down.
      const W = 620, bumps = range(31).map(k => { const q = (k - 15) / 15; return { x: W * q, y: -430 + 230 * q * q, t: -Math.PI / 2 + 0.75 * q, l: 95 + 30 * H(seed, k, 1, 86), r: 130 }; });
      const grains = range(11).map(k => { const b = bumps[2 + Math.round(k * 2.6)], g = { id: k, x: b.x + (b.l + 14) * Math.cos(b.t), y: b.y + (b.l + 14) * Math.sin(b.t), R: 19 + 3 * H(seed, k, 2, 86), r: 1200, grows: k !== 1 && k !== 6 && k !== 9 }; g.len = g.grows ? 0.35 + 0.65 * H(seed, k, 3, 86) : 0; return g; });
      const outline = y => { const q = lim((y + 200) / 330, 0, 1); return y < -200 ? W * Math.sqrt(Math.max(0, (y + 430) / 230)) : 190 + (W - 190) * (1 - q * q * (3 - 2 * q)); };
      const path = (g, q) => { const y = g.y + q * 1250, most = 0.82 * outline(Math.max(-200, y)), f = lim(q * 1.6, 0, 1), x0 = g.x * (1 - 0.8 * f * f * (3 - 2 * f)); return [lim(x0, -most, most) + 6 * Math.sin(q * 14 + g.id), y]; };   // the tubes bend towards the style
      const g0 = grains.reduce((a, g) => (g.len > a.len ? g : a)), g1 = grains.find(g => !g.grows);
      const onTube = (x, y) => grains.some(g => g.grows && range(80).some(k => { const p = path(g, k / 79 * g.len); return Math.hypot(p[0] - x, p[1] - y) < 12; })), bare = range(15).map(k => [(k & 1 ? -1 : 1) * Math.ceil(k / 2) * 20, 600]).find(p => !onTube(...p)) || [140, 860], g2 = grains.find(g => g.grows && Math.abs(g.x) < 330);
      return done({ cells: grains, bumps, path, outline, bottom: 900, part(x, y) { if (grains.some(g => Math.hypot(g.x - x, g.y - y) < g.R + 3)) return 'grain'; if (onTube(x, y)) return 'tube'; if (y > -430 && y < 900 && Math.abs(x) < outline(y)) return y > 60 ? 'style' : 'stigmatissue'; return bumps.some(b => range(5).some(k => Math.hypot(b.x + b.l * k / 4 * Math.cos(b.t) - x, b.y + b.l * k / 4 * Math.sin(b.t) - y) < 20)) ? 'papilla' : null; } }, { grain: [g1.x, g1.y], tube: path(g0, g0.len * 0.6), papilla: [bumps[13].x, bumps[13].y - 50], style: bare }, { sprout: [g2.x, g2.y + 60] });
    },

    // ---------- organisms that make people ill ----------
    entamoeba(seed) {
      const red = [], A = [[0, 0, 0], [-104, 62, 1], [96, -78, 0], [120, 74, 1], [-90, -92, 0], [-190, -30, 0], [206, -10, 1], [20, 142, 0], [10, -150, 1]].map(([x, y, cyst], id) => ({ id, x: x + 14 * (H(seed, id, 1, 87) - 0.5), y: y + 14 * (H(seed, id, 2, 87) - 0.5), cyst, R: cyst ? 6.8 : 10.5 + 1.6 * H(seed, id, 3, 87), r: 26, a: TAU * H(seed, id, 4, 87) }));
      range(190).forEach(k => { const x = 640 * (H(seed, k, 5, 87) - 0.5), y = 560 * (H(seed, k, 6, 87) - 0.5), kind = H(seed, k, 7, 87) < 0.3 ? 'red' : 'food'; if (!A.some(a => Math.hypot(a.x - x, a.y - y) < 30) && !red.some(q => Math.hypot(q.x - x, q.y - y) < 12)) red.push({ x, y, r: 12, kind, a: TAU * H(seed, k, 8, 87), k }); });
      const eaten = a => (a.cyst ? [] : range(3).map(k => { const t = a.a + 1.7 + k * 1.1; return { x: a.x + a.R * 0.58 * Math.cos(t), y: a.y + a.R * 0.58 * Math.sin(t) }; })), nuclei = a => (a.cyst ? range(4).map(k => ({ x: a.x + 3.1 * Math.cos(a.a + k * TAU / 4), y: a.y + 3.1 * Math.sin(a.a + k * TAU / 4) })) : [{ x: a.x + 2.6 * Math.cos(a.a - 0.6), y: a.y + 2.6 * Math.sin(a.a - 0.6) }]), a0 = A[0], c0 = A[1];
      return done({ cells: A, red, eaten, nuclei, part(x, y) { const a = A.find(q => Math.hypot(q.x - x, q.y - y) < q.R + 2.5); if (a) { if (a.cyst) return 'cyst'; if (nuclei(a).some(q => Math.hypot(q.x - x, q.y - y) < 3)) return 'nucleus'; return eaten(a).some(q => Math.hypot(q.x - x, q.y - y) < 3.4) ? 'eatenred' : 'amoebabody'; } const q = nearest(red, x, y, 6); return q ? (q.kind === 'red' ? 'redcell' : 'foodrest') : null; } }, { amoebabody: [a0.x + 5 * Math.cos(a0.a + 0.6), a0.y + 5 * Math.sin(a0.a + 0.6)], eatenred: [eaten(a0)[0].x, eaten(a0)[0].y], nucleus: [nuclei(a0)[0].x, nuclei(a0)[0].y], cyst: [c0.x, c0.y] });
    },
    malaria(seed) {
      const cells = [], P = 9.4; range(75).forEach(j => range(75).forEach(i => { const x = (i - 37 + (j & 1) / 2) * P + 3.4 * (H(seed, i, j, 88) - 0.5), y = (j - 37) * P * 0.88 + 3 * (H(seed, i, j, 89) - 0.5); if (Math.hypot(x, y) > 320 || H(seed, i, j, 90) < 0.2 || Math.hypot(x - 34, y + 22) < 11) return; const u = H(seed, i, j, 91); cells.push({ id: cells.length, x, y, r: 5, R: 3.6 + 0.3 * H(seed, i, j, 92), rings: u < 0.12 ? 1 : u < 0.14 ? 2 : 0, a: TAU * H(seed, i, j, 93) }); }));
      const ring = c => range(c.rings).map(k => ({ x: c.x + 1.5 * Math.cos(c.a + 2.6 * k), y: c.y + 1.5 * Math.sin(c.a + 2.6 * k) })), white = { x: 34, y: -22, r: 8 }, i0 = nearest(cells.filter(c => c.rings), 0, 0, 1e9), h0 = nearest(cells.filter(c => !c.rings), 0, 0, 1e9), r0 = ring(i0)[0];
      return done({ cells, ring, white, part(x, y) { if (Math.hypot(x - white.x, y - white.y) < 7) return 'whitecell'; const c = nearest(cells, x, y, 4); if (!c) return null; return c.rings ? 'malariaring' : 'redcell'; } }, { malariaring: [r0.x, r0.y], redcell: [h0.x, h0.y], whitecell: [white.x, white.y] });
    },
    ascaris(seed) {
      const cells = [[0, 0], [-250, 120], [230, -160], [160, 250], [-190, -240], [380, 90], [-430, -60], [30, -380], [-60, 380]].map(([x, y], id) => ({ id, x: x + 40 * (H(seed, id, 1, 94) - 0.5), y: y + 40 * (H(seed, id, 2, 94) - 0.5), a: 29 + 3 * H(seed, id, 3, 94), b: 22.5 + 2 * H(seed, id, 4, 94), t: 3 * H(seed, id, 5, 94), r: 45 })), bits = range(170).map(k => ({ x: 1200 * (H(seed, k, 6, 94) - 0.5), y: 1100 * (H(seed, k, 7, 94) - 0.5), q: 3 + 9 * H(seed, k, 8, 94), k, r: 20 })).filter(b => !cells.some(c => Math.hypot(c.x - b.x, c.y - b.y) < 52)), c0 = cells[0];
      return done({ cells, bits, part(x, y) { for (const c of cells) { const X = x - c.x, Y = y - c.y, u = X * Math.cos(c.t) + Y * Math.sin(c.t), v = -X * Math.sin(c.t) + Y * Math.cos(c.t), d = Math.hypot(u / c.a, v / c.b); if (d < 0.66) return 'eggyolk'; if (d < 1.1) return 'bumpyshell'; } return bits.some(b => Math.hypot(b.x - x, b.y - y) < b.q + 3) ? 'foodrest' : null; } }, { bumpyshell: [c0.x + c0.a * 0.95 * Math.cos(c0.t), c0.y + c0.a * 0.95 * Math.sin(c0.t)], eggyolk: [c0.x, c0.y] });
    },
    ringworm(seed) {
      const cells = tissue(seed, 38, 520, 420, patch(seed, 520, 420), 0.5), threads = [];
      const grow = (x, y, t, n, id, main) => { const pts = [[x, y]]; for (let k = 0; k < n; k++) { t += 0.42 * (H(seed, id, k, 95) - 0.5); x += 13 * Math.cos(t); y += 13 * Math.sin(t); pts.push([x, y]); if (main && k % 9 === 4) grow(x, y, t + (H(seed, id, k, 96) < 0.5 ? 0.8 : -0.8), 9 + Math.floor(9 * H(seed, id, k, 97)), id * 31 + k, false); } threads.push({ pts, id, beads: !main && id % 3 === 0 }); };
      [[-330, -120, 0.25], [-250, 210, -0.35], [60, -300, 1.1], [-40, 40, -0.1]].forEach(([x, y, t], id) => grow(x, y, t, 44, id + 1, true));
      const th = threads.filter(t => !t.beads), T = th.reduce((a, b) => (b.pts.length > a.pts.length ? b : a)), p0 = nearest(T.pts.map(p => ({ x: p[0], y: p[1] })), 0, 0, 1e9), bd = threads.find(t => t.beads), forks = threads.filter(t => t.pts.length < 40).map(t => ({ x: t.pts[0][0], y: t.pts[0][1] }));
      const f0 = first(forks), b0 = bd ? bd.pts[Math.floor(bd.pts.length / 2)] : f0;
      return done({ cells, threads, part(x, y) { for (const t of threads) if (t.pts.some((p, k) => k && Math.hypot((p[0] + t.pts[k - 1][0]) / 2 - x, (p[1] + t.pts[k - 1][1]) / 2 - y) < 7.5)) return t.beads ? 'fungusspores' : 'fungusthread'; return cellAt(cells, x, y) ? 'skinscale' : null; } }, { fungusthread: [p0.x, p0.y], fungusspores: b0, skinscale: first(cells.filter(c => !threads.some(t => t.pts.some(p => near(p, [c.x, c.y], 24))))) });
    }
  });
  const GROUPS = { tissue: ['par', 'col', 'scl'], muscle: ['str', 'smo', 'car'], section: ['droot', 'mroot', 'dstem', 'mstem'], leaf: ['dleaf', 'mleaf'], multiply: ['hydra', 'paramecium', 'spirogyra', 'mould'], meiosis: ['meiosis'], newlife: ['testis', 'ovary', 'blast', 'stigma'], germs: ['entamoeba', 'malaria', 'ascaris', 'ringworm'] };
  S.GROUPS = GROUPS; S.ALL = Object.values(GROUPS).flat();
  if (typeof module !== 'undefined' && module.exports) module.exports = S;
})(typeof window !== 'undefined' ? window : globalThis);
