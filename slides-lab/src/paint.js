/* The colours and shapes of the 25 prepared slides, added to the pictures of microscope-lab (window.ScopeDraw.PAINT).
   Every painter returns layers { z, paint(c, u, see, e) }: u is µm for one picture point, see(cell) says if a cell can be in the picture.
   Plant sections: safranin makes woody walls red, fast green makes soft walls green. Animal sections: pink with purple nuclei. */
(function (root) {
  const D = root.ScopeDraw, S = root.ScopeSlides, H = S.hash, { line, disc, ring, PAINT, TINT, tools: { wide, lin, oval, soft, trace, poly } } = D, TAU = Math.PI * 2;
  const range = n => Array.from({ length: n }, (_, i) => i);
  const one = paint => () => [{ z: 0, paint }], flat = paint => s => [{ z: 0, paint: (c, u, see, e) => paint(c, u, see, e, s) }];
  const stroke = (c, color, w) => { c.strokeStyle = color; c.lineWidth = w; c.stroke(); };
  const fillStroke = (c, fill, color, w) => { c.fillStyle = fill; c.fill(); if (color) stroke(c, color, w); };
  // Soft plant cells: a thin green wall around a pale inside
  function cells(c, u, list, see, o) {
    c.lineJoin = 'round';
    list.filter(see).forEach(q => { trace(c, q.poly); fillStroke(c, `rgba(${o.fill},${(o.a || 0.16) + 0.12 * q.tone})`, `rgba(${o.wall},${o.w || 0.62})`, wide(o.t || 2, u)); });
    if (o.nucleus && u < 2.2) list.filter(see).forEach(q => { oval(c, q.nx, q.ny, o.nucleus * 1.1, o.nucleus * 0.9, q.id, 'rgba(120,40,90,.55)'); });
  }
  // Woody tubes and thick-walled cells: a red wall with a hole
  const pipes = (c, u, list, wall, hole) => list.forEach(q => { disc(c, q.x, q.y, q.r, wall || 'rgba(196,30,60,.8)'); disc(c, q.x, q.y, Math.max(0.3 * q.r, q.r - Math.max(1.8, q.r * 0.2)), hole || 'rgba(255,255,255,.93)'); });
  const sieve = (c, u, list) => list.forEach((q, k) => { disc(c, q.x, q.y, q.r, 'rgba(60,150,120,.42)'); ring(c, q.x, q.y, q.r * 0.92, 'rgba(24,104,84,.8)', wide(1, u)); if (k % 3 === 0 && u < 2) disc(c, q.x + q.r * 0.7, q.y, q.r * 0.34, 'rgba(24,96,80,.7)'); });
  const GREEN = { fill: '176,218,176', wall: '46,124,84' }, PALE = { fill: '206,232,206', wall: '60,134,96' };
  const tail = (c, x, y, t, l, b) => { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l * 0.5 * Math.cos(t + b), y + l * 0.5 * Math.sin(t + b), x + l * Math.cos(t), y + l * Math.sin(t)); };
  const hairs = (c, u, s) => s.hairs.forEach(h => { const x = s.R * 0.995 * Math.cos(h.t), y = s.R * 0.995 * Math.sin(h.t); tail(c, x, y, h.t, h.l, h.b); c.lineCap = 'round'; stroke(c, 'rgba(70,140,104,.75)', wide(13, u)); tail(c, x, y, h.t, h.l, h.b); stroke(c, 'rgba(232,246,234,.9)', wide(9, u) * 0.75); c.lineCap = 'butt'; });
  const grains = (c, s, n, q, color, r) => range(n).forEach(k => { const t = H(s.seed, q.id, k, 31) * TAU, d = r * Math.sqrt(H(s.seed, q.id, k, 32)); disc(c, q.x + d * Math.cos(t), q.y + d * Math.sin(t), 0.9 + 0.7 * H(s.seed, q.id, k, 33), color); });

  Object.assign(PAINT, {
    par: flat((c, u, see, e, s) => {
      cells(c, u, s.cells, see, { ...PALE, t: 2.2, nucleus: 7 });
      s.gaps.forEach(g => { c.save(); c.translate(g.x, g.y); c.beginPath(); c.moveTo(0, -g.r); c.quadraticCurveTo(0, 0, g.r * 0.87, g.r * 0.5); c.quadraticCurveTo(0, 0, -g.r * 0.87, g.r * 0.5); c.quadraticCurveTo(0, 0, 0, -g.r); fillStroke(c, 'rgba(255,255,255,1)', 'rgba(60,134,96,.7)', wide(1.4, u)); c.restore(); });
    }),
    col: flat((c, u, see, e, s) => {
      cells(c, u, s.cells, see, { fill: '196,228,196', wall: '30,132,92', t: 2, nucleus: 4.6 });
      s.cells.filter(see).forEach(q => q.poly.forEach((p, k) => { const a = q.poly[(k + 5) % 6], b = q.poly[(k + 1) % 6], m = (v, f) => [p[0] + (v[0] - p[0]) * f, p[1] + (v[1] - p[1]) * f], A = m(a, 0.46), B = m(b, 0.46); c.beginPath(); c.moveTo(...p); c.lineTo(...A); c.quadraticCurveTo(p[0] + (q.x - p[0]) * 0.34, p[1] + (q.y - p[1]) * 0.34, ...B); c.closePath(); c.fillStyle = 'rgba(38,150,106,.78)'; c.fill(); }));
    }),
    scl: flat((c, u, see, e, s) => {
      s.cells.filter(see).forEach(q => { trace(c, q.poly); fillStroke(c, `rgba(222,${44 + 30 * q.tone},84,.74)`, 'rgba(140,8,40,.75)', wide(1, u)); if (u < 1.6) { ring(c, q.x, q.y, q.hole + 3, 'rgba(150,10,46,.3)', wide(0.7, u)); range(3).forEach(k => { const t = q.tone * 6 + k * 2.1; line(c, [[q.x + q.hole * Math.cos(t), q.y + q.hole * Math.sin(t)], [q.x + 10.5 * Math.cos(t), q.y + 10.5 * Math.sin(t)]], 'rgba(255,240,240,.55)', wide(0.7, u)); }); } });
      s.cells.filter(see).forEach(q => { c.globalCompositeOperation = 'destination-out'; oval(c, q.x, q.y, q.hole * 1.15, q.hole * 0.9, q.tone * 3, '#000'); c.globalCompositeOperation = 'destination-over'; oval(c, q.x, q.y, q.hole * 1.2, q.hole, q.tone * 3, '#fff'); c.globalCompositeOperation = 'source-over'; });
    }),

    str: flat((c, u, see, e, s) => {
      s.cells.forEach(q => {
        c.fillStyle = `rgba(232,120,150,${0.42 + 0.12 * H(s.seed, q.id, 1, 34)})`; c.fillRect(-s.len, q.y - q.w, 2 * s.len, 2 * q.w);
        if (u < 1.05) { c.beginPath(); const X = s.local0 || 0; for (let x = -s.len; x < s.len; x += 2.6) { if (!see({ x, y: q.y, r: 30 })) continue; c.moveTo(x, q.y - q.w); c.quadraticCurveTo(x + 1.6, q.y, x, q.y + q.w); } stroke(c, 'rgba(176,34,84,.62)', 1.25); }
        else { c.fillStyle = 'rgba(200,60,104,.16)'; for (let k = -4; k <= 4; k += 2) c.fillRect(-s.len, q.y + k * 5 - 1, 2 * s.len, 2); }
        line(c, [[-s.len, q.y - q.w], [s.len, q.y - q.w]], 'rgba(150,30,80,.7)', wide(1, u)); line(c, [[-s.len, q.y + q.w], [s.len, q.y + q.w]], 'rgba(150,30,80,.7)', wide(1, u));
        q.nuclei.filter(n => see({ ...n, r: 10 })).forEach(n => oval(c, n.x, n.y, 8, 3, n.a, 'rgba(70,28,120,.85)'));
      });
    }),
    smo: flat((c, u, see, e, s) => {
      s.cells.filter(see).forEach(q => { c.save(); c.translate(q.x, q.y); c.rotate(q.a); c.beginPath(); c.moveTo(-q.l, 0); c.quadraticCurveTo(0, -2 * q.w, q.l, 0); c.quadraticCurveTo(0, 2 * q.w, -q.l, 0); c.closePath(); fillStroke(c, 'rgba(238,140,164,.6)', 'rgba(170,50,96,.6)', wide(0.7, u)); oval(c, 0, 0, 9, 2.5, 0, 'rgba(76,30,124,.85)'); c.restore(); });
    }),
    car: flat((c, u, see, e, s) => {
      // One outline for all, so that places where a branch meets a fibre do not get darker
      c.beginPath(); s.cells.filter(see).forEach(q => c.rect(q.x - q.l - 0.5, q.y - q.w, 2 * q.l + 1, 2 * q.w)); s.links.filter(see).forEach(l => { c.moveTo(l.x - 14, l.y); c.lineTo(l.x + 15, l.y); c.bezierCurveTo(l.x + 22, l.y + 14, l.x1 + 6, l.y1 - 15, l.x1 + 15, l.y1); c.lineTo(l.x1 - 14, l.y1); c.bezierCurveTo(l.x1 - 14, l.y1 - 12, l.x, l.y + 15, l.x - 14, l.y); c.closePath(); }); fillStroke(c, 'rgba(232,120,140,.64)');
      s.cells.filter(see).forEach(q => {
        if (u < 0.75) { c.beginPath(); for (let x = q.x - q.l + 2; x < q.x + q.l; x += 2.6) { c.moveTo(x, q.y - q.w); c.lineTo(x, q.y + q.w); } stroke(c, 'rgba(190,50,90,.3)', 1); }
        c.beginPath(); c.moveTo(q.x + q.l, q.y - q.w); [[2, -0.5], [-2, 0], [2, 0.5], [0, 1]].forEach(([d, f]) => c.lineTo(q.x + q.l + d, q.y + q.w * f)); stroke(c, 'rgba(130,16,66,.9)', wide(1.7, u));
        disc(c, q.x, q.y, 6.6, 'rgba(250,206,214,.7)'); oval(c, q.x, q.y, 6.6, 4, 0, 'rgba(74,30,122,.85)');
      });
    }),

    droot: flat((c, u, see, e, s) => { hairs(c, u, s); disc(c, 0, 0, s.R, 'rgba(236,246,236,.8)'); cells(c, u, s.cells, see, GREEN); cells(c, u, s.stele, see, { fill: '170,214,190', wall: '40,120,90', t: 1.2 }); cells(c, u, s.peri, see, { fill: '186,226,190', wall: '40,120,90', t: 1.2, a: 0.26 }); cells(c, u, s.skin, see, { fill: '150,204,168', wall: '40,120,84', a: 0.3 }); cells(c, u, s.endo, see, { fill: '196,220,170', wall: '60,120,70', a: 0.36, t: 2.4 }); if (u < 3) s.endo.forEach(q => { const p = q.poly; line(c, [[p[0][0] * 1.03, p[0][1] * 1.03], [p[1][0] * 0.97, p[1][1] * 0.97]], 'rgba(200,30,60,.9)', wide(3, u)); }); sieve(c, u, s.phloem); pipes(c, u, s.xylem); }),
    mroot: flat((c, u, see, e, s) => { hairs(c, u, s); disc(c, 0, 0, s.R, 'rgba(236,246,236,.8)'); cells(c, u, s.cells, see, GREEN); cells(c, u, s.stele, see, { fill: '170,214,190', wall: '40,120,90', t: 1.2 }); cells(c, u, s.peri, see, { fill: '186,226,190', wall: '40,120,90', t: 1.2, a: 0.26 }); cells(c, u, s.pith, see, PALE); cells(c, u, s.skin, see, { fill: '150,204,168', wall: '40,120,84', a: 0.3 }); cells(c, u, s.endo, see, { fill: '196,220,170', wall: '60,120,70', a: 0.36, t: 2.4 }); if (u < 3) s.endo.forEach(q => { const p = q.poly; line(c, [[p[0][0], p[0][1]], [p[1][0], p[1][1]]], 'rgba(200,30,60,.85)', wide(3, u)); line(c, [p[0], p[4]], 'rgba(200,30,60,.75)', wide(3, u)); }); sieve(c, u, s.phloem); pipes(c, u, s.xylem); }),
    dstem: flat((c, u, see, e, s) => {
      s.hairs.forEach(h => range(h.n).forEach(k => { const a = s.R + h.l * k / h.n, b = s.R + h.l * (k + 1) / h.n, w = 15 - 9 * k / h.n; c.save(); c.rotate(h.t); c.beginPath(); c.moveTo(a, -w); c.lineTo(b, -w + 9 / h.n); c.lineTo(b, w - 9 / h.n); c.lineTo(a, w); c.closePath(); fillStroke(c, 'rgba(214,236,214,.7)', 'rgba(60,134,96,.85)', wide(2.4, u)); c.restore(); }));
      disc(c, 0, 0, s.R, 'rgba(240,248,240,.8)'); cells(c, u, s.cells, see, PALE); cells(c, u, s.cortex, see, GREEN); cells(c, u, s.sheath, see, { fill: '206,214,150', wall: '96,128,60', a: 0.4 });
      cells(c, u, s.hypo, see, { fill: '150,212,176', wall: '24,130,88', a: 0.3, t: 5.5, w: 0.8 }); cells(c, u, s.skin, see, { fill: '176,214,186', wall: '40,120,84', a: 0.35 }); ring(c, 0, 0, s.R + 3, 'rgba(214,60,84,.8)', wide(6, u));
      s.bundles.filter(see).forEach(b => {
        c.save(); c.rotate(b.t); poly(c, [[836, -34], [836, 34], [1050, 58], [1050, -58]], 'rgba(214,232,220,.75)'); c.fillStyle = 'rgba(150,206,190,.6)'; c.beginPath(); c.roundRect(1048, -64, 22, 128, 8); c.fill(); if (u < 4) range(3).forEach(k => line(c, [[1052 + k * 7, -62], [1052 + k * 7, 62]], 'rgba(40,120,110,.6)', wide(1, u))); if (u < 3) range(13).forEach(k => line(c, [[1050, -60 + k * 10], [1069, -60 + k * 10]], 'rgba(40,120,110,.5)', wide(0.9, u))); c.restore();
        pipes(c, u, b.xylem); sieve(c, u, b.phloem); b.fibres.forEach(q => { disc(c, q.x, q.y, q.r, 'rgba(206,40,70,.72)'); if (u < 4) disc(c, q.x, q.y, q.r * 0.3, 'rgba(255,244,244,.95)'); });
      });
    }),
    mstem: flat((c, u, see, e, s) => {
      disc(c, 0, 0, s.R, 'rgba(240,248,240,.8)'); cells(c, u, s.cells, see, PALE);
      s.hypo.filter(see).forEach(q => { trace(c, q.poly); fillStroke(c, 'rgba(210,50,80,.66)', 'rgba(150,16,46,.7)', wide(1.4, u)); if (u < 4) disc(c, q.x, q.y, 6, 'rgba(255,240,240,.9)'); }); cells(c, u, s.skin, see, { fill: '216,170,170', wall: '150,50,70', a: 0.4 }); ring(c, 0, 0, s.R + 4, 'rgba(204,40,70,.85)', wide(8, u));
      s.bundles.filter(see).forEach(b => {
        c.save(); c.translate(b.x, b.y); c.rotate(b.t); c.scale(b.k, b.k);
        range(3).forEach(r => range(28 + r * 4).forEach(k => { const t = (k + r / 2) / (28 + r * 4) * TAU, a = 70 + r * 8, w = 54 + r * 8, x = a * Math.cos(t), y = w * Math.sin(t) * (1 + 0.24 * Math.exp(-Math.pow(x / 42, 2))); if (r === 0 || Math.abs(x) > 34 || H(s.seed, k, r, 35) < 0.4) { disc(c, x, y, 5.6, 'rgba(206,40,70,.72)'); if (u < 3.4) disc(c, x, y, 1.8, 'rgba(255,244,244,.95)'); } }));
        oval(c, 0, 0, 66, 60, 0, 'rgba(226,240,230,.75)'); range(26).forEach(k => { const q = Math.sqrt((k + 0.5) / 26), t = k * 2.4; disc(c, 38 + 21 * q * Math.cos(t), 24 * q * Math.sin(t), 4.4, 'rgba(60,150,120,.42)'); ring(c, 38 + 21 * q * Math.cos(t), 24 * q * Math.sin(t), 4, 'rgba(24,104,84,.8)', wide(0.9, u)); });
        oval(c, -44, 0, 17, 15, 0, '#fff'); ring(c, -44, 0, 15, 'rgba(60,134,96,.75)', wide(2, u)); pipes(c, u, [{ x: 0, y: 34, r: 19 }, { x: 0, y: -34, r: 19 }, { x: -14, y: 0, r: 11 }, { x: -29, y: 1, r: 7 }]); range(7).forEach(k => pipes(c, u, [{ x: 8, y: (k - 3) * 6, r: 3.6 }])); c.restore();
      });
    }),

    dleaf: flat((c, u, see, e, s) => {
      const up = s.up; s.veins.forEach(v => { disc(c, v.x, 0, v.r, 'rgba(206,226,200,.7)'); });
      s.loose.filter(see).forEach(q => { oval(c, q.x, q.y, q.a, q.b, q.t, 'rgba(150,206,140,.55)'); c.lineWidth = wide(1.3, u); c.strokeStyle = 'rgba(50,120,60,.75)'; c.stroke(); if (u < 2.4) range(7).forEach(k => { const t = k / 7 * TAU; disc(c, q.x + q.a * 0.72 * Math.cos(t) * Math.cos(q.t) - q.b * 0.72 * Math.sin(t) * Math.sin(q.t), q.y + q.a * 0.72 * Math.cos(t) * Math.sin(q.t) + q.b * 0.72 * Math.sin(t) * Math.cos(q.t), 2.1, 'rgba(24,110,34,.8)'); }); });
      s.cells.filter(see).forEach(q => { c.beginPath(); c.roundRect(q.x - q.w / 2, q.y - q.h / 2, q.w, q.h, 6); fillStroke(c, 'rgba(132,198,120,.62)', 'rgba(40,116,52,.8)', wide(1.2, u)); if (u < 2.4) range(12).forEach(k => disc(c, q.x + (k & 1 ? 3.6 : -3.6), q.y - q.h * 0.4 + k * q.h * 0.073, 2.1, 'rgba(20,104,30,.85)')); });
      s.pad.filter(see).forEach(q => { oval(c, q.x, q.y, 10.6, 10, 0, 'rgba(214,234,214,.8)'); c.lineWidth = wide(1.4, u); c.strokeStyle = 'rgba(60,134,96,.75)'; c.stroke(); });
      skinAnd(c, u, see, s); veinIn(c, u, s, up, 4.6);
    }),
    mleaf: flat((c, u, see, e, s) => {
      s.cells.filter(see).forEach(q => { oval(c, q.x, q.y, q.a, q.b, q.t, 'rgba(150,206,140,.55)'); c.lineWidth = wide(1.2, u); c.strokeStyle = 'rgba(50,120,60,.75)'; c.stroke(); if (u < 2.4) range(6).forEach(k => disc(c, q.x + 7.4 * Math.cos(k / 6 * TAU), q.y + 6.4 * Math.sin(k / 6 * TAU), 1.9, 'rgba(24,110,34,.75)')); });
      s.fans.filter(see).forEach(f => { [[0, 6, 15, 22], [-23, 0, 13, 17], [23, 0, 13, 17], [-41, -5, 9, 12], [41, -5, 9, 12]].forEach(([x, y, a, b]) => { oval(c, f.x + x, f.y - s.up * y, a, b, 0, 'rgba(226,240,232,.85)'); c.lineWidth = wide(1.6, u); c.strokeStyle = 'rgba(60,134,96,.85)'; c.stroke(); }); });
      skinAnd(c, u, see, s);
      s.veins.filter(see).forEach(v => { const n = v.big ? 14 : 10; range(n).forEach(k => { const t = k / n * TAU, d = v.r * 0.8, w = v.r * 0.24; oval(c, v.x + d * Math.cos(t), d * Math.sin(t), w * 1.05, w, t, 'rgba(96,168,84,.75)'); c.lineWidth = wide(1.2, u); c.strokeStyle = 'rgba(30,96,40,.85)'; c.stroke(); if (u < 2.4) range(4).forEach(i => disc(c, v.x + (d + 2) * Math.cos(t) + 3 * Math.cos(i * 1.6), (d + 2) * Math.sin(t) + 3 * Math.sin(i * 1.6), 2, 'rgba(12,84,24,.9)')); }); });
      veinIn(c, u, s, s.up, 3.2, 0.55);
    }),

    hydra: flat((c, u, see, e, s) => {
      const outline = (b, k) => { const L = [], R = []; b.forEach(p => { L.push([p.x - p.w * k * Math.sin(p.t), p.y + p.w * k * Math.cos(p.t)]); R.unshift([p.x + p.w * k * Math.sin(p.t), p.y - p.w * k * Math.cos(p.t)]); }); return L.concat(R); };
      const arms = l => l.forEach(q => { c.lineCap = 'round'; const go = () => { c.beginPath(); c.moveTo(q.x, q.y); range(9).forEach(k => { const d = q.l * (k + 1) / 9, t = q.t + q.b * (k + 1) / 9; c.lineTo(q.x + d * Math.cos(t), q.y + d * Math.sin(t)); }); }; go(); stroke(c, 'rgba(196,110,150,.66)', wide(q.w * 1.5, u)); go(); stroke(c, 'rgba(250,226,236,.8)', wide(q.w * 0.45, u)); range(16).forEach(k => { const f = (k + 1) / 17, d = q.l * f, t = q.t + q.b * f; disc(c, q.x + d * Math.cos(t) - (k & 1 ? 1 : -1) * q.w * 0.62 * Math.sin(t), q.y + d * Math.sin(t) + (k & 1 ? 1 : -1) * q.w * 0.62 * Math.cos(t), q.w * 0.2, 'rgba(130,30,90,.6)'); }); c.lineCap = 'butt'; });
      const body = b => { soft(c, outline(b, 1)); fillStroke(c, 'rgba(206,120,160,.72)', 'rgba(140,40,96,.8)', wide(5, u)); soft(c, outline(b, 0.62)); fillStroke(c, 'rgba(236,170,196,.9)', 'rgba(150,60,104,.65)', wide(5, u)); soft(c, outline(b, 0.4)); fillStroke(c, 'rgba(255,248,250,1)', 'rgba(150,60,104,.5)', wide(3, u)); b.forEach((p, i) => { if (i % 1 === 0) [0.82, -0.82].forEach(g => disc(c, p.x - g * p.w * Math.sin(p.t), p.y + g * p.w * Math.cos(p.t), p.w * 0.07, 'rgba(96,20,80,.7)')); }); };
      arms(s.arms); arms(s.budArms); body(s.bud); body(s.body); const m = s.body[20]; oval(c, m.x, m.y, 26, 60, m.t, 'rgba(110,24,84,.75)');
    }),
    paramecium: flat((c, u, see, e, s) => {
      s.cells.filter(see).forEach(q => {
        const edge = f => { const p = [], n = 40; for (let k = 0; k <= n; k++) { const v = -q.l + 2 * q.l * k / n; p.push(s.on(q, v, q.half(v) * f)); } for (let k = n; k >= 0; k--) { const v = -q.l + 2 * q.l * k / n; p.push(s.on(q, v, -q.half(v) * f)); } return p; };
        if (u < 3) { c.beginPath(); range(76).forEach(k => { const v = -q.l + 2 * q.l * (k + 0.5) / 76, h = q.half(v); [1, -1].forEach(g => { c.moveTo(...s.on(q, v, g * h)); c.lineTo(...s.on(q, v - 3, g * (h + 7))); }); }); stroke(c, 'rgba(96,60,110,.6)', wide(0.7, u)); }
        trace(c, edge(1)); fillStroke(c, 'rgba(216,150,190,.6)', 'rgba(130,50,110,.85)', wide(1.8, u)); if (u < 3) grains(c, { seed: s.seed }, 0, q);
        if (u < 3) range(70).forEach(k => { const v = q.l * 0.92 * (2 * H(s.seed, q.id, k, 36) - 1), w = q.half(v) * 0.84 * (2 * H(s.seed, q.id, k, 37) - 1); disc(c, ...s.on(q, v, w), 1.2, 'rgba(130,60,110,.4)'); });
        (q.split ? [-0.5, 0.5] : [0]).forEach(m => { const p = s.on(q, m * q.l, -3); oval(c, p[0], p[1], q.split ? 20 : 25, 9.5, q.a, 'rgba(100,14,90,.78)'); const n = s.on(q, m * q.l + 5, 9); disc(c, n[0], n[1], 3, 'rgba(70,6,74,.85)'); });
        [-0.72, 0.72].forEach(m => { const p = s.on(q, m * q.l, 0); disc(c, p[0], p[1], 7, 'rgba(255,248,253,.9)'); ring(c, p[0], p[1], 7, 'rgba(120,50,110,.7)', wide(1.1, u)); if (u < 2) range(6).forEach(k => { const t = k / 6 * TAU; line(c, [[p[0] + 7 * Math.cos(t), p[1] + 7 * Math.sin(t)], [p[0] + 11 * Math.cos(t), p[1] + 11 * Math.sin(t)]], 'rgba(120,50,110,.6)', wide(1, u)); }); });
      });
    }),
    spirogyra: flat((c, u, see, e, s) => {
      const W = s.W, C = s.C, wall = 'rgba(40,110,60,.9)';
      const spiral = (x, y, h) => { c.beginPath(); for (let k = 0; k <= 60; k++) { const f = k / 60; c[k ? 'lineTo' : 'moveTo'](x + (W - 6) * Math.sin(f * TAU * 2.5), y - h / 2 + 6 + (h - 12) * f); } c.lineJoin = 'round'; stroke(c, 'rgba(40,150,50,.72)', wide(6.5, u)); if (u < 2.6) range(6).forEach(k => disc(c, x + (W - 6) * Math.sin((k + 0.5) / 6 * TAU * 2.5), y - h / 2 + 6 + (h - 12) * (k + 0.5) / 6, 2.6, 'rgba(20,90,30,.9)')); };
      s.more.forEach(m => { c.save(); c.translate(m.x, 0); c.transform(1, 0, m.a, 1, 0, 0); c.fillStyle = 'rgba(226,242,222,.6)'; c.fillRect(-W, -1200, 2 * W, 2400); line(c, [[-W, -1200], [-W, 1200]], wall, wide(2, u)); line(c, [[W, -1200], [W, 1200]], wall, wide(2, u)); range(18).forEach(k => { const y = (k - 9) * C; line(c, [[-W, y], [W, y]], wall, wide(2, u)); if (see({ x: m.x, y, r: 260 })) spiral(0, y + C / 2, C); }); c.restore(); });
      s.cells.filter(see).forEach(q => {
        [-1, 1].forEach(g => { const x = g * s.X; c.fillStyle = 'rgba(226,242,222,.6)'; c.fillRect(x - W, q.y - C / 2, 2 * W, C); });
        if (q.state) { c.fillStyle = 'rgba(226,242,222,.6)'; c.fillRect(-s.X + W, q.y - 13, 2 * (s.X - W), 26); }
        if (q.state === 0) { spiral(-s.X, q.y, C); spiral(s.X, q.y, C); }
        if (q.state === 1) { spiral(s.X, q.y, C); oval(c, -s.X + 8, q.y, 17, 30, 0.2, 'rgba(50,140,54,.78)'); oval(c, -s.X + 30, q.y, 16, 9, 0, 'rgba(50,140,54,.78)'); }
        if (q.state === 2) { oval(c, s.X, q.y, 20, 34, 0, 'rgba(96,92,20,.88)'); c.lineWidth = wide(3, u); c.strokeStyle = 'rgba(56,44,6,.95)'; c.stroke(); if (u < 2.6) grains(c, s, 26, { id: q.id, x: s.X, y: q.y }, 'rgba(40,50,10,.6)', 15); }
        [-1, 1].forEach(g => { const x = g * s.X, open = q.state ? 13 : 0; line(c, [[x - g * -W, q.y - C / 2], [x + g * W, q.y + C / 2]], wall, wide(2.2, u)); line(c, [[x - g * W, q.y - C / 2], [x - g * W, q.y - open]], wall, wide(2.2, u)); line(c, [[x - g * W, q.y + open], [x - g * W, q.y + C / 2]], wall, wide(2.2, u)); line(c, [[x - W, q.y + C / 2], [x + W, q.y + C / 2]], wall, wide(2.4, u)); });
        if (q.state) [-13, 13].forEach(d => line(c, [[-s.X + W, q.y + d], [s.X - W, q.y + d]], wall, wide(2.2, u)));
      });
    }),
    mould: flat((c, u, see, e, s) => {
      const thread = (x, y, x1, y1, w, b) => { const go = () => { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo((x + x1) / 2 + b, (y + y1) / 2, x1, y1); }; go(); stroke(c, 'rgba(120,110,150,.75)', wide(w, u)); go(); stroke(c, 'rgba(240,238,248,.85)', wide(w * 0.5, u)); };
      c.lineCap = 'round'; const go = () => { c.beginPath(); c.moveTo(-1300, 650); s.cells.forEach((n, i) => { const p = i ? s.cells[i - 1] : { x: -1300, y: 650 }; c.quadraticCurveTo((p.x + n.x) / 2, 600, n.x, n.y); }); c.quadraticCurveTo(1100, 610, 1300, 660); }; go(); stroke(c, 'rgba(120,110,150,.75)', wide(26, u)); go(); stroke(c, 'rgba(240,238,248,.85)', wide(15, u));
      s.cells.forEach(n => { n.roots.forEach((r, k) => { const x = n.x + r.l * Math.cos(r.t), y = n.y + r.l * Math.sin(r.t); thread(n.x, n.y, x, y, 15, 10); [0.4, -0.4].forEach(d => thread(n.x + 0.6 * r.l * Math.cos(r.t), n.y + 0.6 * r.l * Math.sin(r.t), x + 60 * Math.cos(r.t + d * 2.4), y + 60 * Math.sin(r.t + d * 2.4) - 30, 7, 0)); });
        n.stalks.forEach(q => { const [x, y] = s.head(n, q); thread(n.x, n.y, x, y, 21, 0); const dark = q.ripe ? '36,30,44' : '150,140,170'; if (q.open) { disc(c, x, y, q.R * 0.62, 'rgba(150,140,170,.7)'); ring(c, x, y, q.R * 0.62, 'rgba(90,80,110,.8)', wide(3, u)); } else { disc(c, x, y, q.R, `rgba(${dark},.72)`); ring(c, x, y, q.R, `rgba(${dark},.95)`, wide(4, u)); if (u < 4) range(110).forEach(k => { const t = H(s.seed, k, q.l | 0, 38) * TAU, d = (q.R - 5) * Math.sqrt(H(s.seed, k, q.l | 0, 39)); ring(c, x + d * Math.cos(t), y + d * Math.sin(t), 4.6, 'rgba(255,255,255,.28)', wide(1, u)); }); } }); });
      s.spores.concat(range(16).map(k => { const h = s.head(s.cells[2], s.cells[2].stalks[2]), t = k * 2.4, d = 13 * Math.sqrt(k); return { x: h[0] + d * Math.cos(t), y: h[1] + d * Math.sin(t) }; })).forEach(p => { oval(c, p.x, p.y, 6, 5, 0.4, 'rgba(50,42,60,.85)'); }); c.lineCap = 'butt';
    }),

    meiosis: flat((c, u, see, e, s) => {
      const n = s.n, DARK = 'rgba(120,8,74,.92)', WALL = 'rgba(150,60,110,.75)';
      s.cells.filter(see).forEach(q => {
        c.save(); c.translate(q.x, q.y); const R = q.R, h = k => H(s.seed, q.id, k, 40);
        disc(c, 0, 0, R, 'rgba(246,196,218,.5)'); ring(c, 0, 0, R, WALL, wide(q.tag != null ? 2 : 1.5, u)); c.rotate(q.a); c.lineCap = 'round';
        const rod = (x, y, a, l, w) => line(c, [[x - l * Math.cos(a), y - l * Math.sin(a)], [x + l * Math.cos(a), y + l * Math.sin(a)]], DARK, wide(w, u));
        if (u > 2.6) { if (q.st < 3) disc(c, 0, 0, q.st ? 7 : 12, 'rgba(120,8,74,.6)'); else range(q.st === 3 ? 2 : 4).forEach(k => { const t = k / (q.st === 3 ? 2 : 4) * TAU; disc(c, 12 * Math.cos(t), 12 * Math.sin(t), 5, 'rgba(120,8,74,.6)'); }); c.restore(); return; }
        if (q.st === 0) {   // long threads, two and two, side by side
          ring(c, 0, 0, 15.5, 'rgba(150,60,110,.35)', wide(0.8, u));
          range(n).forEach(k => { const t = k / n * TAU + h(1), r = 14, b = t + 1.5 + 1.1 * h(k + 5), m = 7 * (h(k + 20) - 0.5) * 2; [0, 1.7].forEach(d => { c.beginPath(); c.moveTo(r * Math.cos(t) + d, r * Math.sin(t)); c.quadraticCurveTo(m + d, m * 0.6 + d, r * Math.cos(b) + d, r * Math.sin(b)); stroke(c, DARK, wide(1, u)); }); });
        } else if (q.st === 1) {   // every pair is one short double body in the middle of the cell
          c.lineWidth = wide(0.5, u); range(7).forEach(k => { c.beginPath(); c.moveTo(-19, 0); c.quadraticCurveTo(0, (k - 3) * 11, 19, 0); stroke(c, 'rgba(150,60,110,.32)', wide(0.6, u)); });
          range(n).forEach(k => { const y = (k - (n - 1) / 2) * (37 / n); [-1, 1].forEach(g => rod(g * 2.65, y, 0.35 * g, 1.75, 1.8)); });
        } else if (q.st === 2) {   // one whole chromosome of each pair goes to each side
          [-1, 1].forEach(g => range(n).forEach(k => { const y = (k - (n - 1) / 2) * (31 / n); rod(g * (10.5 - Math.abs(y) * 0.12), y, 0.5 * g * Math.sign(y || 1), 1.9, 1.8); }));
        } else if (q.st === 3) { line(c, [[0, -R + 2], [0, R - 2]], WALL, wide(1.3, u)); [-1, 1].forEach(g => { disc(c, g * 12, 0, 6.4, 'rgba(170,40,110,.45)'); range(9).forEach(k => rod(g * 12 + 8 * (h(k + 10) - 0.5), 8 * (h(k + 30) - 0.5), 6 * h(k), 1.5, 1)); }); }
        else { [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b], k) => { disc(c, a * 9.6, b * 9.6, 9, 'rgba(246,206,224,.8)'); ring(c, a * 9.6, b * 9.6, 9, WALL, wide(1.2, u)); disc(c, a * 9.6, b * 9.6, 4.2, 'rgba(120,8,74,.75)'); }); }
        c.restore();
      });
    }),

    testis: flat((c, u, see, e, s) => {
      c.beginPath(); c.ellipse(0, 0, 1740, 1420, 0, 0, TAU); fillStroke(c, 'rgba(250,216,226,.5)', 'rgba(170,70,120,.7)', wide(16, u));
      s.cells.filter(see).forEach(q => {
        const h = (k, m) => H(s.seed, q.id, k, m), R = q.R; if (u < 5) [[1, 0.58], [-1, 0.58], [0, -1.16]].forEach((p, i) => range(4).forEach(k => disc(c, q.x + p[0] * 118 + 9 * (h(k, 6 + i) - 0.5) * 3, q.y + p[1] * 118 + 9 * (h(k, 9 + i) - 0.5) * 3, 4.6, 'rgba(150,60,130,.65)')));
        disc(c, q.x, q.y, R, 'rgba(238,166,196,.6)'); ring(c, q.x, q.y, R, 'rgba(160,50,110,.8)', wide(2.2, u)); disc(c, q.x, q.y, R * 0.4, 'rgba(255,244,248,.95)');
        if (u > 5) { ring(c, q.x, q.y, R * 0.86, 'rgba(90,30,120,.5)', 12); ring(c, q.x, q.y, R * 0.62, 'rgba(110,40,130,.34)', 16); return; }
        const layer = (d, n, r, col) => range(n).forEach(k => { const t = (k + 0.4 * h(k, 12)) / n * TAU, w = R * d * (0.98 + 0.05 * h(k, 13)); disc(c, q.x + w * Math.cos(t), q.y + w * Math.sin(t), r, col); });
        layer(0.9, 44, 4.4, 'rgba(66,20,104,.82)'); layer(0.74, 30, 5.6, 'rgba(110,36,130,.66)'); layer(0.6, 28, 4.6, 'rgba(130,50,140,.55)'); layer(0.48, 34, 2.6, 'rgba(80,24,110,.7)');
        c.lineCap = 'round'; range(46).forEach(k => { const t = (k + h(k, 14)) / 46 * TAU, a = R * 0.4, x = q.x + a * Math.cos(t), y = q.y + a * Math.sin(t); line(c, [[x, y], [q.x + R * (0.13 + 0.1 * h(k, 15)) * Math.cos(t + 0.35), q.y + R * (0.13 + 0.1 * h(k, 15)) * Math.sin(t + 0.35)]], 'rgba(120,50,130,.5)', wide(0.8, u)); line(c, [[x, y], [q.x + a * 1.1 * Math.cos(t), q.y + a * 1.1 * Math.sin(t)]], 'rgba(50,10,90,.9)', wide(1.8, u)); });
      });
    }),
    ovary: flat((c, u, see, e, s) => {
      c.beginPath(); c.ellipse(0, 0, s.A, s.B, 0, 0, TAU); fillStroke(c, 'rgba(246,190,208,.6)', 'rgba(150,60,116,.85)', wide(16, u)); if (u < 9) range(520).forEach(k => { const t = H(s.seed, k, 1, 16) * TAU, d = 0.94 * Math.sqrt(H(s.seed, k, 2, 16)), x = s.A * d * Math.cos(t), y = s.B * d * Math.sin(t); if (see({ x, y, r: 20 })) oval(c, x, y, 13, 3.6, 3 * H(s.seed, k, 3, 16), 'rgba(140,60,130,.34)'); });
      const b = s.body; disc(c, b.x, b.y, b.R, 'rgba(250,214,160,.95)'); ring(c, b.x, b.y, b.R, 'rgba(176,96,70,.7)', wide(5, u)); range(120).forEach(k => { const t = k * 2.4, d = b.R * 0.94 * Math.sqrt((k + 0.5) / 120); disc(c, b.x + d * Math.cos(t), b.y + d * Math.sin(t), 6, 'rgba(176,90,96,.5)'); });
      s.young.filter(see).forEach(q => { disc(c, q.x, q.y, 27, 'rgba(190,110,160,.45)'); disc(c, q.x, q.y, 19, 'rgba(255,226,232,.95)'); disc(c, q.x + 3, q.y, 6.5, 'rgba(110,30,110,.75)'); });
      s.cells.filter(see).forEach(q => {
        disc(c, q.x, q.y, q.R, 'rgba(196,110,170,.62)'); ring(c, q.x, q.y, q.R, 'rgba(150,60,130,.8)', wide(7, u)); if (u < 5) range(Math.round(q.R * 1.5)).forEach(k => { const t = H(s.seed, q.id, k, 17) * TAU, d = q.R * (q.st > 2 ? 0.82 + 0.15 * H(s.seed, q.id, k, 18) : 0.45 + 0.52 * H(s.seed, q.id, k, 18)); disc(c, q.x + d * Math.cos(t), q.y + d * Math.sin(t), 4.6, 'rgba(90,26,110,.6)'); });
        if (q.st > 2) { disc(c, q.x, q.y, q.R * 0.79, 'rgba(255,240,246,.97)'); disc(c, q.ex, q.ey, q.er + 34, 'rgba(196,110,170,.8)'); if (u < 5) range(40).forEach(k => { const t = k * 2.4, d = q.er + 8 + 22 * H(s.seed, q.id, k, 19); disc(c, q.ex + d * Math.cos(t), q.ey + d * Math.sin(t), 4.6, 'rgba(90,26,110,.6)'); }); }
        disc(c, q.ex, q.ey, q.er + 5, 'rgba(255,170,200,.95)'); disc(c, q.ex, q.ey, q.er, 'rgba(255,232,214,1)'); disc(c, q.ex + q.er * 0.2, q.ey - q.er * 0.1, q.er * 0.36, 'rgba(180,90,170,.6)'); disc(c, q.ex + q.er * 0.26, q.ey - q.er * 0.1, q.er * 0.11, 'rgba(70,10,90,.9)');
      });
    }),
    blast: flat((c, u, see, e, s) => {
      const R = s.R; disc(c, 0, 0, R + 14, 'rgba(226,214,240,.6)'); ring(c, 0, 0, R + 14, 'rgba(120,80,160,.7)', wide(2, u)); disc(c, 0, 0, R + 5, 'rgba(255,255,255,.9)'); disc(c, 0, 0, R, 'rgba(236,240,252,.85)');
      s.skin.forEach(q => { c.save(); c.rotate(q.t); oval(c, R - 3, 0, 6.5, 9, 0, 'rgba(226,130,176,.8)'); c.lineWidth = wide(1, u); c.strokeStyle = 'rgba(140,40,110,.8)'; c.stroke(); oval(c, R - 3, 0, 3, 4.4, 0, 'rgba(80,24,120,.85)'); c.restore(); });
      s.inner.forEach(q => { disc(c, q.x, q.y, 8.6, 'rgba(214,110,170,.8)'); ring(c, q.x, q.y, 8.6, 'rgba(130,36,110,.85)', wide(1, u)); disc(c, q.x + 1, q.y, 4.1, 'rgba(74,20,116,.88)'); });
    }),
    stigma: flat((c, u, see, e, s) => {
      c.beginPath(); c.moveTo(-s.outline(-429), -429); for (let y = -429; y <= s.bottom; y += 20) c.lineTo(-s.outline(y), y); for (let y = s.bottom; y >= -429; y -= 20) c.lineTo(s.outline(y), y); c.closePath(); fillStroke(c, 'rgba(216,236,196,.7)', 'rgba(80,130,70,.8)', wide(5, u));
      if (u < 7) { c.save(); c.clip(); range(300).forEach(k => { const x = 1240 * (H(s.seed, k, 1, 20) - 0.5), y = -420 + 1320 * H(s.seed, k, 2, 20); if (see({ x, y, r: 60 })) { c.beginPath(); c.roundRect(x - 11, y - 34, 22, 68, 8); stroke(c, 'rgba(90,140,80,.32)', wide(2, u)); } }); c.restore(); }
      s.bumps.forEach(b => { const x1 = b.x + b.l * Math.cos(b.t), y1 = b.y + b.l * Math.sin(b.t); c.lineCap = 'round'; line(c, [[b.x, b.y], [x1, y1]], 'rgba(80,130,70,.8)', wide(36, u)); line(c, [[b.x, b.y + 8], [x1, y1]], 'rgba(226,242,206,.95)', wide(29, u)); });
      s.cells.forEach(g => {
        if (g.grows) { const go = () => { c.beginPath(); for (let k = 0; k <= 50; k++) c[k ? 'lineTo' : 'moveTo'](...s.path(g, k / 50 * g.len)); }; c.lineJoin = 'round'; go(); stroke(c, 'rgba(150,70,20,.85)', wide(13, u)); go(); stroke(c, 'rgba(250,206,120,.9)', wide(8, u)); if (u < 3) [0.03, 0.06].forEach(d => { const p = s.path(g, Math.max(0, g.len - d)); disc(c, p[0], p[1], 3.2, 'rgba(120,20,60,.9)'); }); }
        disc(c, g.x, g.y, g.R, 'rgba(240,176,50,.95)'); ring(c, g.x, g.y, g.R - 1, 'rgba(130,70,6,.95)', wide(3, u)); if (u < 4) range(16).forEach(k => { const t = k / 16 * TAU; disc(c, g.x + g.R * Math.cos(t), g.y + g.R * Math.sin(t), 2.4, 'rgba(130,70,6,.9)'); });
      });
    }),

    entamoeba: flat((c, u, see, e, s) => {
      s.red.filter(see).forEach(q => { if (q.kind === 'red') { disc(c, q.x, q.y, 3.8, 'rgba(226,90,80,.7)'); disc(c, q.x, q.y, 1.5, 'rgba(255,180,170,.6)'); } else { const n = 5; poly(c, range(n).map(k => { const t = q.a + k / n * TAU, r = 1.5 + 4 * H(s.seed, q.k, k, 21); return [q.x + r * Math.cos(t), q.y + r * Math.sin(t)]; }), 'rgba(160,130,70,.35)'); } });
      s.cells.filter(see).forEach(a => {
        if (a.cyst) { disc(c, a.x, a.y, a.R, 'rgba(196,214,160,.7)'); ring(c, a.x, a.y, a.R, 'rgba(70,96,50,.95)', wide(0.9, u)); s.nuclei(a).forEach(n => { ring(c, n.x, n.y, 1.7, 'rgba(60,40,90,.9)', wide(0.4, u)); disc(c, n.x, n.y, 0.5, 'rgba(40,10,80,.95)'); }); return; }
        const p = range(18).map(k => { const t = a.a + k / 18 * TAU, r = a.R * (0.94 + 0.34 * Math.exp(-Math.pow((((k + 9) % 18) - 9) / 2, 2)) + 0.1 * (H(s.seed, a.id, k, 22) - 0.5)); return [a.x + r * Math.cos(t), a.y + r * Math.sin(t)]; });
        soft(c, p); fillStroke(c, 'rgba(176,206,196,.72)', 'rgba(50,100,96,.9)', wide(0.8, u)); range(60).forEach(k => { const t = H(s.seed, a.id, k, 23) * TAU, r = a.R * 0.84 * Math.sqrt(H(s.seed, a.id, k, 24)); disc(c, a.x + r * Math.cos(t), a.y + r * Math.sin(t), 0.35, 'rgba(50,100,96,.45)'); });
        s.eaten(a).forEach(q => { disc(c, q.x, q.y, 2.9, 'rgba(214,60,56,.85)'); ring(c, q.x, q.y, 3.3, 'rgba(240,250,246,.8)', wide(0.5, u)); }); s.nuclei(a).forEach(n => { disc(c, n.x, n.y, 2.6, 'rgba(236,240,250,.85)'); ring(c, n.x, n.y, 2.6, 'rgba(56,30,96,.95)', wide(0.6, u)); disc(c, n.x, n.y, 0.75, 'rgba(40,10,80,.98)'); });
      });
    }),
    malaria: flat((c, u, see, e, s) => {
      s.cells.filter(see).forEach(q => { disc(c, q.x, q.y, q.R, 'rgba(224,140,140,.62)'); if (u < 1) { disc(c, q.x, q.y, q.R * 0.42, 'rgba(255,226,224,.5)'); ring(c, q.x, q.y, q.R, 'rgba(190,90,100,.6)', wide(0.3, u)); } s.ring(q).forEach(r => { ring(c, r.x, r.y, 0.85, 'rgba(60,60,170,.92)', wide(0.34, u)); disc(c, r.x + 0.75, r.y - 0.4, 0.4, 'rgba(190,10,60,.98)'); }); });
      const w = s.white; disc(c, w.x, w.y, 6.5, 'rgba(226,200,226,.8)'); [[-2.2, -1.6, 2.6], [1.8, -2, 2.4], [0.6, 2.2, 2.7]].forEach(([x, y, r]) => disc(c, w.x + x, w.y + y, r, 'rgba(90,36,140,.85)'));
    }),
    ascaris: flat((c, u, see, e, s) => {
      s.bits.filter(see).forEach(q => { poly(c, range(6).map(k => { const t = k / 6 * TAU, r = q.q * (0.6 + 0.6 * H(s.seed, q.k, k, 25)); return [q.x + r * Math.cos(t), q.y + r * Math.sin(t)]; }), q.k % 4 ? 'rgba(176,150,90,.34)' : 'rgba(110,150,90,.4)'); });
      s.cells.filter(see).forEach(q => { c.save(); c.translate(q.x, q.y); c.rotate(q.t); const n = 30, p = []; range(n * 2).forEach(k => { const t = k / (2 * n) * TAU, f = k & 1 ? 1.06 : 0.94; p.push([q.a * f * Math.cos(t), q.b * f * Math.sin(t)]); }); soft(c, p); fillStroke(c, 'rgba(190,126,40,.85)', 'rgba(110,62,10,.95)', wide(1.6, u)); oval(c, 0, 0, q.a * 0.8, q.b * 0.78, 0, 'rgba(250,232,180,.95)'); c.lineWidth = wide(1.4, u); c.strokeStyle = 'rgba(130,80,20,.85)'; c.stroke(); disc(c, 0, 0, q.b * 0.62, 'rgba(196,146,70,.75)'); range(46).forEach(k => { const t = k * 2.4, r = q.b * 0.58 * Math.sqrt((k + 0.5) / 46); disc(c, r * Math.cos(t), r * Math.sin(t), 1.3, 'rgba(120,74,20,.6)'); }); c.restore(); });
    }),
    ringworm: flat((c, u, see, e, s) => {
      cells(c, u, s.cells, see, { fill: '226,206,176', wall: '170,140,100', a: 0.3, t: 1.2, w: 0.6 }); c.lineJoin = 'round';
      s.threads.forEach(t => {
        if (t.beads) { t.pts.forEach((p, k) => { if (!k || !see({ x: p[0], y: p[1], r: 12 })) return; const q = t.pts[k - 1]; [0.25, 0.75].forEach(f => { const x = q[0] + (p[0] - q[0]) * f, y = q[1] + (p[1] - q[1]) * f; oval(c, x, y, 3.2, 2.6, 0, 'rgba(40,70,150,.75)'); c.lineWidth = wide(0.6, u); c.strokeStyle = 'rgba(16,30,96,.9)'; c.stroke(); }); }); return; }
        const go = () => { c.beginPath(); t.pts.forEach((p, k) => c[k ? 'lineTo' : 'moveTo'](...p)); }; go(); stroke(c, 'rgba(20,40,120,.85)', wide(4.4, u)); go(); stroke(c, 'rgba(130,160,226,.95)', wide(3, u));
        if (u < 1.6) t.pts.forEach((p, k) => { if (!k || k % 2) return; const q = t.pts[k - 1], d = Math.hypot(p[0] - q[0], p[1] - q[1]), nx = -(p[1] - q[1]) / d * 2, ny = (p[0] - q[0]) / d * 2; line(c, [[p[0] - nx, p[1] - ny], [p[0] + nx, p[1] + ny]], 'rgba(16,30,96,.95)', wide(0.8, u)); });
      });
    })
  });
  // The two skins of a leaf, with their pores
  function skinAnd(c, u, see, s) {
    s.skin.filter(see).forEach(q => { c.beginPath(); c.roundRect(q.x - q.w / 2, q.y - 9, q.w, 18, 4); fillStroke(c, 'rgba(226,238,224,.75)', 'rgba(60,124,80,.85)', wide(1.4, u)); });
    s.stomata.filter(see).forEach(q => { [-1, 1].forEach(g => { oval(c, q.x + g * 8, q.y, 6, 8, g * 0.3, 'rgba(110,180,96,.75)'); c.lineWidth = wide(1.4, u); c.strokeStyle = 'rgba(36,104,46,.9)'; c.stroke(); if (u < 2.4) range(3).forEach(k => disc(c, q.x + g * 8, q.y - 4 + k * 4, 1.6, 'rgba(20,104,30,.9)')); }); });
    [1, -1].forEach(g => { let from = -s.L; s.stomata.filter(q => Math.sign(q.y) === g).sort((a, b) => a.x - b.x).concat({ x: s.L + 4 }).forEach(q => { line(c, [[from, g * s.T], [q.x - 4, g * s.T]], 'rgba(214,60,84,.85)', wide(g === s.up ? 5 : 3, u)); from = q.x + 4; }); });
  }
  // Inside a vein: water pipes to the upper side, food pipes to the lower side
  function veinIn(c, u, s, up, size, k) {
    s.veins.forEach(v => { const r = v.r * (k || 0.92), n = Math.max(3, Math.round(r / size / 1.6)); if (!k) ring(c, v.x, 0, r, 'rgba(80,140,80,.6)', wide(2, u));
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * (1.7 * r / n), y = (j + 0.6) * (0.9 * r / n); if (Math.hypot(x, y) < r * 0.88) pipes(c, u, [{ x: v.x + x, y: up * y, r: Math.min(size, 0.8 * r / n) * (0.8 + 0.4 * H(s.seed, i, j, 26)) }]); if (Math.hypot(x, y + 2) < r * (k ? 0.86 : 0.62)) sieve(c, u, [{ x: v.x + x, y: -up * y, r: Math.min(size * 0.8, 0.62 * r / n) }]); }
    });
  }

  // ---------- around the eyepiece ----------
  // What each specimen looks like without a microscope: a small stained spot under the cover glass
  const SPOT = { par: '#6fae5c', col: '#5f9e63', scl: '#c8536a', str: '#d8668e', smo: '#d87f9c', car: '#cf5f80', droot: '#d08aa0', mroot: '#c98fa8', dstem: '#b98da2', mstem: '#a9a678', dleaf: '#7fae6a', mleaf: '#74a866', hydra: '#d88aa0', paramecium: '#c98bb8', spirogyra: '#5fa04c', mould: '#5b5a66', meiosis: '#c85f9c', testis: '#cf7aa6', ovary: '#d98fb0', blast: '#c79bd0', stigma: '#c9a35a', entamoeba: '#a58a6a', malaria: '#d98f96', ascaris: '#b98a4c', ringworm: '#8f9db4' };
  // Behind everything: a dark table. The rest of the light comes from the picture.
  function stand(c, g) {
    c.fillStyle = lin(c, 0, 0, 0, g.h, ['#0d4452', '#0a313c', '#072630']); c.fillRect(0, 0, g.w, g.h);
    const { x, y, r } = g.eye, a = c.createRadialGradient(x, y, r * 0.9, x, y, r * 1.6); a.addColorStop(0, 'rgba(255,240,200,.16)'); a.addColorStop(1, 'rgba(255,240,200,0)'); c.fillStyle = a; c.fillRect(0, 0, g.w, g.h);
  }
  const NICE = [5, 10, 20, 50, 100, 200, 500, 1000];
  // The glass slide, the lens in use and a line that shows how long something is.  o: { type, lens, zoom, um, name, dark }
  function info(c, g, o) {
    const wide = g.w > 500, px = 2 * g.eye.r / o.um, L = NICE.filter(n => n * px <= (wide ? 128 : 96)).pop() || 5, box = (x, y, w, h, r, f) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
    c.save(); if (wide) { c.translate(28, 34); } else { c.translate(12, 398); }
    const W = 136, H = 46; box(0, 0, W, H, 3, 'rgba(206,234,242,.86)'); box(0, 0, 38, H, 3, '#fffdf6'); box(52, 3, 70, H - 6, 2, 'rgba(255,255,255,.5)'); oval(c, 87, H / 2, 17, 11, 0.2, SPOT[o.type]);
    if (o.name) D.text(c, o.name, 19, H / 2 + 1, 26, '#c4126a'); else { c.strokeStyle = 'rgba(16,40,47,.35)'; c.lineWidth = 1.5; [14, 23, 32].forEach((y, i) => { c.beginPath(); c.moveTo(8, y); c.lineTo(i === 2 ? 22 : 30, y); c.stroke(); }); }
    c.restore(); if (o.dark) return;
    const mx = wide ? 28 : 164, my = wide ? 130 : 411; D.text(c, o.lens + '×', mx, my, wide ? 38 : 27, '#ffc94a', 'left');
    if (o.zoom > 1.04) { const y = wide ? my + 34 : my + 24; c.strokeStyle = '#b9d6da'; c.lineWidth = 2; c.beginPath(); c.arc(mx + 7, y - 1, 5, 0, TAU); c.moveTo(mx + 11, y + 3); c.lineTo(mx + 15, y + 7); c.stroke(); D.text(c, o.zoom.toFixed(1) + '×', mx + 21, y + 1, 15, '#b9d6da', 'left'); }   // the magnifier in front of the eyepiece
    const w = L * px, x0 = wide ? 28 : g.w - 16 - w, y0 = wide ? 214 : 430; c.strokeStyle = '#e6f2f3'; c.lineWidth = 3; c.beginPath(); c.moveTo(x0, y0 - 6); c.lineTo(x0, y0 + 6); c.moveTo(x0, y0); c.lineTo(x0 + w, y0); c.moveTo(x0 + w, y0 - 6); c.lineTo(x0 + w, y0 + 6); c.stroke();
    D.text(c, L >= 1000 ? L / 1000 + ' mm' : L + ' µm', x0 + w / 2, y0 - 16, 16, '#e6f2f3');
  }
  // The letter of a marked cell, standing on the picture
  function tag(c, g, x, y, u, on) { if (Math.hypot(x - g.eye.x, y - 13 - g.eye.y) > g.eye.r - 15) return; c.fillStyle = on ? '#c4126a' : '#083f4b'; c.beginPath(); c.arc(x, y - 13, 13, 0, TAU); c.fill(); D.text(c, u, x, y - 12, 17, '#fff'); }
  Object.assign(D, { stand, info, tag });
})(window);
