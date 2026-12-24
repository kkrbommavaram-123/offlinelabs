/* Pictures for callipers and screw gauge: the wall with its border, the instruments, and the scales close up in the window above them.
   Knows nothing about controls. Sizes are in scene units: 390 x 500 on a phone and 650 x 460 on a wide screen. Every bench is a strip 390 wide. */
(function (root) {
  const K = root.CallipersKernel || require('./kernel.js'), E = root.CallipersPracticals || require('./practicals.js'), TAU = Math.PI * 2;
  const NUM = '"OL Barlow", "Segoe UI", Roboto, sans-serif', VIEW = { x: 8, y: 42, w: 374, h: 132 };
  const TALL = { w: 390, h: 500, desk: 438, left: 0 }, WIDE = { w: 650, h: 460, desk: 418, left: 130 };
  const PINK = '#c4126a', INK = '#10282f', TEAL = '#0d5c6b', PLUM = '#6b2a78', OIL = '#e0a21e', STEEL = ['#5c7078', '#eef5f6', '#93a5ab', '#41535a'], WOOD = ['#f0c987', '#dba85a', '#b9823a'], PAPER = '#fffdf5';

  // ---------- brush helpers ----------
  function lin(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; }
  function box(c, x, y, w, h, r, fill) { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
  function disc(c, x, y, r, fill) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function oval(c, x, y, a, b, fill) { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, TAU); c.fill(); }
  function line(c, pts, color, width) { c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.stroke(); }
  const dash = (c, pts, color, width) => { c.setLineDash([5, 5]); line(c, pts, color, width); c.setLineDash([]); };
  function area(c, pts, fill, edge) { c.fillStyle = fill; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.closePath(); c.fill(); if (edge) { c.strokeStyle = edge; c.lineWidth = 1; c.stroke(); } }
  function text(c, s, x, y, size, color, align) { c.font = '600 ' + size + 'px ' + NUM; c.fillStyle = color; c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); }
  const tick = (c, x0, y0, x1, y1, w = 1.3) => { c.strokeStyle = INK; c.lineWidth = w; c.lineCap = 'butt'; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); };
  const shade = (c, x, y, w) => oval(c, x, y, w, 7, 'rgba(60,20,10,.25)'), metal = (c, x, y, w, h, r = 3) => box(c, x, y, w, h, r, lin(c, 0, y, 0, y + h, STEEL));

  // ---------- room: painted once ----------
  function room(c, g) {
    const { w, h, desk: D } = g; c.clearRect(0, 0, w, h); c.fillStyle = lin(c, 0, 0, 0, D, ['#efe6f4', '#dfd3ea', '#c5b3d6']); c.fillRect(0, 0, w, D);
    // the border along the top is a long ruler
    box(c, 0, 0, w, 27, 0, '#ffc94a'); for (let i = 0; i * 6.5 < w; i++) line(c, [[i * 6.5 + 3, 0], [i * 6.5 + 3, i % 10 ? i % 5 ? 7 : 11 : 16]], '#5a3410', i % 10 ? 1 : 2); c.fillStyle = PINK; c.fillRect(0, 27, w, 3);
    for (let y = 60; y < D - 30; y += 44) for (let x = (y / 44 | 0) % 2 ? 22 : 0; x < w; x += 44) area(c, [[x, y - 7], [x + 7, y], [x, y + 7], [x - 7, y]], 'rgba(107,42,120,.08)');
    if (g.left) {   // a set square and a shelf beside the bench on a wide screen
      c.lineWidth = 13; c.strokeStyle = '#0d5c6b'; c.lineJoin = 'miter'; c.beginPath(); c.moveTo(28, 92); c.lineTo(28, 214); c.lineTo(98, 214); c.closePath(); c.stroke();
      const x = 540; box(c, x, 210, 92, 9, 2, '#8a4520'); [['#0d5c6b', 54], ['#c4126a', 64], ['#e0a21e', 48], ['#6b2a78', 60]].forEach(([q, t], i) => { box(c, x + 6 + i * 15, 210 - t, 13, t, 2, q); box(c, x + 8 + i * 15, 218 - t, 9, 4, 0, 'rgba(255,255,255,.6)'); }); oval(c, x + 78, 196, 11, 13, '#8fc7d6');
    }
    c.fillStyle = lin(c, 0, D - 26, 0, D, ['rgba(60,30,80,0)', 'rgba(60,30,80,.18)']); c.fillRect(0, D - 26, w, 26);
    c.fillStyle = lin(c, 0, D, 0, h, ['#a65a2c', '#8a4520', '#5e2c12']); c.fillRect(0, D, w, h - D); c.fillStyle = '#d98b52'; c.fillRect(0, D, w, 2.5);
  }

  // ---------- the window with the scales close up. V: where it stands ----------
  const CLEAR = 5;   // the newest line stands this far from the edge of the thimble or the disc, so that it can be seen as soon as it is passed
  const VIEWS = {
    vernier(c, V, s) {
      const px = 268, v = E.shown(s), from = v - 0.34, X = q => V.x + (q - from) * px, y = V.y + 66; c.fillStyle = '#fff2cf'; c.fillRect(V.x, V.y, V.w, 66); c.fillStyle = '#dfe9ec'; c.fillRect(V.x, y, V.w, V.h);
      for (let i = Math.max(0, Math.ceil(from * 10)); i <= 150 && X(i / 10) < V.x + V.w; i++) { const x = X(i / 10); tick(c, x, y, x, y - (i % 10 ? i % 5 ? 20 : 28 : 36), i % 10 ? 1.4 : 2.2); if (i % 10 === 0 && x > V.x + 36) text(c, i / 10, Math.min(x, V.x + V.w - 9), y - 48, 22, INK); }
      for (let n = 0; n <= 10; n++) { const x = X(v + n * 0.09); tick(c, x, y, x, y + (n % 5 ? 20 : 28), 1.4); if (n % 5 === 0) text(c, n, x, y + 41, 18, n ? TEAL : PINK); }
      area(c, [[X(v) - 7, V.y + V.h], [X(v) + 7, V.y + V.h], [X(v), V.y + V.h - 11]], PINK); text(c, 'cm', V.x + 16, V.y + 18, 14, '#46606a'); text(c, '0.01 cm', V.x + 34, V.y + V.h - 25, 14, '#46606a');
    },
    screw(c, V, s) {
      const px = 34, v = E.shown(s), edge = V.x + 212, y = V.y + V.h / 2, m = s.pitch, N = m * 100, now = E.reads(s)[1], far = 12.4; c.fillStyle = lin(c, 0, V.y + 12, 0, V.y + V.h - 12, ['#b9c7cb', '#f7fbfb', '#dfe9ec', '#93a5ab']); c.fillRect(V.x, V.y + 12, 230, V.h - 24);
      tick(c, V.x, y, edge, y, 2); for (let i = 0; i * m <= v + 1e-9; i++) { const x = edge - CLEAR + (i * m - v) * px, whole = i * m % 1 === 0; if (x < V.x + 4) continue; tick(c, x, y, x, y + (whole ? -16 : 14), 1.7); if (whole && i * m % 5 === 0) text(c, i * m, K.clamp(x, V.x + 9, edge - 9), y - 28, 19, INK); }
      c.fillStyle = lin(c, 0, V.y, 0, V.y + V.h, ['#8fa3aa', '#f3f8f8', '#dbe6e8', '#8fa3aa']); c.beginPath(); c.moveTo(edge, V.y + 9); c.lineTo(edge + 66, V.y); c.lineTo(V.x + V.w, V.y); c.lineTo(V.x + V.w, V.y + V.h); c.lineTo(edge + 66, V.y + V.h); c.lineTo(edge, V.y + V.h - 9); c.closePath(); c.fill(); tick(c, edge, V.y + 9, edge, V.y + V.h - 9, 1.6);
      for (let n = now - 5; n <= now + 5; n++) { const q = (n % N + N) % N, Y = y - (n - now) * far; tick(c, edge, Y, edge + (q % 5 ? 20 : 32), Y, 1.5); if (q % 5 === 0 && Y > V.y + 6 && Y < V.y + V.h - 6) text(c, q, edge + 48, Y, 18, INK); }
      box(c, edge + 72, V.y - 2, 3, V.h + 4, 0, '#5c7078'); text(c, 'mm', V.x + 18, V.y + V.h - 24, 14, '#46606a'); text(c, '0.01 mm', edge + 118, y + 40, 14, '#46606a');
    },
    sphere(c, V, s) {   // the disc hides the line that it has not passed yet
      const v = E.shown(s), now = E.reads(s)[1], px = 24, y = V.y + 62, x = V.x + 150, far = 13; c.fillStyle = '#eef6f3'; c.fillRect(V.x, V.y, V.w, V.h); c.fillStyle = '#fff2cf'; c.fillRect(x - 56, V.y, 56, V.h);
      for (let i = 0; i <= 15; i++) { const Y = y + (v - i) * px + (i <= v + 1e-9 ? CLEAR : 0); if (Y < V.y - 9 || Y > V.y + V.h + 9 || (Y < y && Y > y - 38)) continue; tick(c, x, Y, x - 22, Y, 1.6); text(c, i, x - 38, Y > y && Y < y + 10 ? y + 10 : Y, 17, INK); }
      c.fillStyle = lin(c, 0, y - 38, 0, y, ['#f7fbfb', '#dbe6e8', '#a9b9be']); c.fillRect(V.x, y - 38, V.w, 38); tick(c, V.x, y, V.x + V.w, y, 2); tick(c, V.x, y - 38, V.x + V.w, y - 38, 1);
      for (let n = now - 12; n <= now + 18; n++) { const q = (n % 100 + 100) % 100, X = x + (n - now) * far; if (X < V.x || X > V.x + V.w) continue; tick(c, X, y, X, y - (q % 5 ? 10 : 16), 1.5); if (q % 5 === 0) text(c, q, X, y - 26, 16, INK); }
      line(c, [[x, y - 50], [x, y - 40]], PINK, 3); line(c, [[x, y + 1], [x, V.y + V.h]], PINK, 1.6); text(c, 'mm', x - 76, V.y + V.h - 14, 14, '#46606a'); text(c, '0.01 mm', x + 60, y + 18, 14, '#46606a');
    },
    film(c, V, s) {
      if (s.show === 'patch') {
        const px = 160, x = V.x + V.w / 2, X = q => x + (q - s.P) * px, y = V.y + 62; c.fillStyle = '#9fd3de'; c.fillRect(V.x, V.y, V.w, 62); const wet = s.phase === 'done'; powder(c, wet ? x : V.x, V.y, V.x + V.w, V.y + 62, 9); if (!wet) { c.fillStyle = '#eef6f3'; c.fillRect(V.x, y, V.w, V.h); return; }
        c.fillStyle = '#ffdf96'; c.fillRect(V.x, y, V.w, V.h); for (let i = Math.max(0, Math.ceil((s.P - 1.3) * 10)); X(i / 10) < V.x + V.w; i++) { const u = X(i / 10); tick(c, u, y, u, y + (i % 10 ? i % 5 ? 14 : 20 : 27), i % 10 ? 1.3 : 2.1); if (i % 10 === 0) text(c, i / 10, K.clamp(u, V.x + 14, V.x + V.w - 14), y + 42, 21, INK); }
        dash(c, [[x, V.y], [x, y + 8]], PINK, 2.4); text(c, 'cm', V.x + V.w - 20, V.y + V.h - 12, 14, '#46606a'); return;
      }
      const px = 420, X = q => V.x + 12 + q * px, y = V.y + 84, a = X(s.z), b = X(s.z + s.d); c.fillStyle = '#eef6f3'; c.fillRect(V.x, V.y, V.w, V.h); c.save(); c.beginPath(); c.rect(V.x, V.y, V.w, 84); c.clip(); const r = (b - a) / 2, g = c.createRadialGradient(a + r * 0.7, V.y + 10, 4, a + r, V.y + 26, r); g.addColorStop(0, '#fff3b8'); g.addColorStop(1, OIL); disc(c, a + r, V.y + 26, r, g); line(c, [[a + r, V.y - 4], [a + r, V.y + 12]], '#41535a', 4); c.restore();
      for (let i = 0; X(i / 100) < V.x + V.w; i++) { const u = X(i / 100); tick(c, u, y, u, y + (i % 10 ? i % 5 ? 9 : 15 : 21), i % 10 ? 1 : 1.9); if (i % 10 === 0) text(c, (i / 100).toFixed(1), K.clamp(u, V.x + 13, V.x + V.w - 14), y + 32, 16, INK); }
      [a, b].forEach(u => dash(c, [[u, V.y + 26], [u, y + 10]], PINK, 1.6)); text(c, 'mm', V.x + V.w - 22, V.y + 14, 14, '#46606a');
    }
  };
  function powder(c, x0, y0, x1, y1, gap) { c.fillStyle = 'rgba(120,84,20,.6)'; let q = 7; for (let y = y0 + 3; y < y1; y += gap) for (let x = x0 + 3; x < x1; x += gap) { q = q * 16807 % 2147483647; c.fillRect(x + q % 5, y + q % 7 * 0.8, 1.8, 1.8); } }
  function window_(c, s) {
    const V = VIEW; box(c, V.x - 1, V.y + 3, V.w + 4, V.h + 4, 12, 'rgba(40,20,60,.25)'); box(c, V.x - 4, V.y - 4, V.w + 8, V.h + 8, 12, lin(c, 0, V.y, 0, V.y + V.h, ['#1b7384', '#083f4b']));
    c.save(); c.beginPath(); c.roundRect(V.x, V.y, V.w, V.h, 8); c.clip(); VIEWS[s.kind](c, V, s); c.restore();
  }

  // ---------- the callipers. x, y: the fixed jaw at the top edge of the beam; px: units for 1 cm; down, up: how long the jaws are; back: turned over, so no numbers ----------
  function callipers(c, x, y, px, open, down, up, back) {
    const X = x + open * px, end = x + 15 * px + 8, steel = lin(c, 0, y, 0, y + 24, STEEL); metal(c, end - 4, y + 9, 4 + open * px, 5, 1);
    area(c, [[x, y], [x, y - up], [x + 9, y - up + 10], [x + 13, y]], '#c3d0d3', '#5c7078'); area(c, [[X, y], [X, y - up], [X - 9, y - up + 10], [X - 13, y]], '#a9b9be', '#5c7078');
    box(c, x - 24, y, end - x + 24, 24, 2, steel); for (let i = 0; i <= 150; i++) if (px > 14 || i % 5 === 0) tick(c, x + i * px / 10, y + 24, x + i * px / 10, y + (i % 10 ? i % 5 ? 19 : 17 : 13), i % 10 ? 0.4 : 0.9); if (px > 14 && !back) for (let i = 0; i <= 15; i++) if (i * px > open * px + 58 || i * px < open * px - 2) text(c, i, x + i * px, y + 8, 9, INK);
    area(c, [[x, y + 20], [x, y + 24 + down], [x - 7, y + 24 + down], [x - 24, y + 34], [x - 24, y + 1]], lin(c, x - 24, 0, x, 0, ['#93a5ab', '#e4edef', '#a9b9be']), '#5c7078');
    area(c, [[X, y + 20], [X, y + 24 + down], [X + 7, y + 24 + down], [X + 24, y + 36], [X + 54, y + 36], [X + 54, y - 3], [X, y - 3]], lin(c, X, 0, X + 54, 0, ['#b9c7cb', '#f3f8f8', '#93a5ab']), '#41535a');
    box(c, X + 3, y + 10, 46, 14, 2, '#fff2cf'); for (let i = 0; i <= 10; i++) tick(c, X + i * px * 0.09, y + 24, X + i * px * 0.09, y + (i % 5 ? 28 : 31), 0.7); disc(c, X + 27, y + 2, 5, '#5c7078');
  }
  function beaker(c, x, B, D, H, wall, px) {   // x: the left inner side
    const w = D * px, h = H * px, t = wall * px, y = B - h - 4; box(c, x, y + 2, w, h, [0, 0, 5, 5], 'rgba(255,255,255,.35)'); c.fillStyle = 'rgba(28,120,150,.85)'; c.beginPath(); c.roundRect(x - t, y, t, h + 4, 1); c.roundRect(x + w, y, t, h + 4, 1); c.rect(x - t, B - 4, w + 2 * t, 4); c.fill();
    line(c, [[x + w * 0.16, y + 14], [x + w * 0.16, y + h * 0.7]], 'rgba(255,255,255,.85)', 3); for (let i = 1; i < 5; i++) line(c, [[x + w * 0.7, y + h * i / 5], [x + w * 0.88, y + h * i / 5]], 'rgba(13,92,107,.4)', 1.2);
  }
  // Where the sheet lies on the paper: units for 1 cm and the upper left corner
  const GRID = { x: 24, y: 58, px: 38 };
  const BENCH = {
    vernier(c, B, s) {
      if (s.item === 'cup') {
        const { D, H, wall } = s.cup || E.CUP;
        if (s.tool === 'rod') { const px = 8.5, rim = B - H * px - 4, x = 170; shade(c, x + D * px / 2, B + 3, 60); beaker(c, x, B, D, H, wall, px); c.save(); c.translate(x + 16, rim - 15 * px - 8); c.rotate(Math.PI / 2); callipers(c, 0, 0, px, s.open, 42, 18); c.restore(); return; }
        const px = 15, inn = s.tool === 'in', x = inn ? 80 : 84, rim = B - H * px - 4; shade(c, x + D * px / 2, B + 3, 80); beaker(c, x, B, D, H, wall, px); c.save(); if (inn) { c.translate(0, 2 * rim - 8); c.scale(1, -1); callipers(c, x, rim - 4, px, s.open, 48, 24, true); } else callipers(c, x - wall * px, rim - 32, px, s.open, 52, 18); c.restore(); return;
      }
      const px = 21, x = 48, y = B - 196, w = s.size * px, down = 74, bar = s.item === 'bar', t = bar ? s.wide * px : w, base = y + 24 + Math.max(down - 8, t + 8); shade(c, 160, B + 3, 130);
      if (!E.free(s)) {
        box(c, x + 10, base, Math.max(40, w - 20), B - base, 2, lin(c, 0, base, 0, B, WOOD)); const cx = x + w / 2, cy = base - t / 2;
        if (bar) { box(c, x, base - t, w, t, 2, lin(c, 0, base - t, 0, base, ['#b0761a', '#ffe9a8', '#e0a21e', '#8a5a12'])); } else { disc(c, cx, cy, w / 2, s.item === 'ball' ? '#1f8a9e' : lin(c, cx - w / 2, cy - w / 2, cx + w / 2, cy + w / 2, ['#ffe9a8', '#e0a21e', '#b0761a'])); c.strokeStyle = 'rgba(80,40,0,.45)'; c.lineWidth = 1.4; c.beginPath(); c.arc(cx, cy, w / 2 - 0.7, 0, TAU); c.stroke(); if (s.item === 'ball') oval(c, cx - w * 0.14, cy - w * 0.18, w * 0.1, w * 0.07, 'rgba(255,255,255,.8)'); if (s.item === 'coin') { c.beginPath(); c.arc(cx, cy, w / 2 - 5, 0, TAU); c.stroke(); text(c, '5', cx, cy + 1, 26, '#8a5a12'); } }
      }
      callipers(c, x, y, px, s.open, down, 26);
    },
    screw(c, B, s) {
      const k = 7, x = 92, y = B - 138, F = x + s.open * k, w = Math.max(1.3, s.size * k), T = 194 + s.open * k; shade(c, 180, B + 3, 130); box(c, x + 24, B - 68, 36, 68, 3, lin(c, 0, B - 68, 0, B, WOOD)); box(c, x + 4, B - 12, 76, 12, 3, WOOD[2]);
      if (!E.free(s)) {   // the thing stands against the anvil
        const q = { wire: ['#b0561a', 78], hair: ['#2a1a10', 74], sheet: ['#4c7f9c', 62], paper: ['#fffdf5', 62], plate: ['#8a5a12', 56] }[s.item];
        if (s.item === 'plate') { area(c, Array.from({ length: 48 }, (_, i) => { const a = i * TAU / 48, e = 40 + 7 * Math.sin(2 * a + 1) + 4 * Math.cos(3 * a); return [x + w / 2 + e * 0.5 * Math.cos(a), y - 26 + e * Math.sin(a)]; }), 'rgba(224,162,30,.45)', '#7a3c08'); } box(c, x, y - q[1], w, q[1] + 24, 0.5, q[0]);
      }
      c.strokeStyle = '#33474f'; c.lineWidth = 19; c.lineCap = 'butt'; c.beginPath(); c.arc(x + 42, y + 4, 60, Math.PI, 0, true); c.stroke(); c.strokeStyle = '#5c7f8a'; c.lineWidth = 3; c.beginPath(); c.arc(x + 42, y + 4, 64, Math.PI * 0.92, Math.PI * 0.08, true); c.stroke(); box(c, x - 28, y - 14, 20, 28, 4, '#33474f'); box(c, x + 92, y - 16, 20, 32, 4, '#33474f');
      metal(c, x - 14, y - 7, 14, 14, 1); metal(c, F, y - 7, 194 - F, 14, 1); metal(c, x + 104, y - 13, T - x - 90, 26, 1); tick(c, x + 106, y, T, y, 1.2); for (let i = 0; i <= s.open + 0.01; i++) tick(c, 194 + i * k, y, 194 + i * k, y - 6, 0.8);
      area(c, [[T, y - 15], [T + 14, y - 21], [T + 82, y - 21], [T + 82, y + 21], [T + 14, y + 21], [T, y + 15]], lin(c, 0, y - 21, 0, y + 21, STEEL), '#41535a'); for (let i = 0; i < 16; i++) tick(c, T + 24 + i * 3.6, y - 20, T + 24 + i * 3.6, y + 20, 0.5); for (let i = -3; i <= 3; i++) tick(c, T, y + i * 4.6, T + 7, y + i * 5, 0.8); metal(c, T + 82, y - 11, 22, 22, 3);
      if (s.phase === 'done' && !E.free(s)) [-1, 0, 1].forEach(q => line(c, [[T + 110, y + q * 9], [T + 118, y + q * 13]], PINK, 2.4));
    },
    sphere(c, B, s) {
      const k = 8, x = 180, a = 74, y = B - 42, top = y - s.size * k, tip = y - s.open * k, wide = 118, bend = q => y - s.size * k * (1 - (q / a) ** 2); shade(c, x, B + 3, 140); const pts = []; for (let q = -wide; q <= wide; q += 4) pts.push([x + q, s.size ? bend(q) : y]);
      if (s.size) area(c, [...pts.map(p => [p[0], Math.min(p[1], B - 3)]), [x + wide, B - 2], [x - wide, B - 2]], 'rgba(120,190,210,.72)', '#3d7f92'); else box(c, x - 134, y, 268, 20, 3, 'rgba(120,190,210,.72)'); if (!s.size) box(c, x - 120, y + 20, 240, B - y - 20, 2, lin(c, 0, y, 0, B, WOOD));
      const leg = (q, u) => area(c, [[q - 5, y - 78], [q + 5, y - 78], [q + 1, u], [q - 1, u]], '#5c7078', '#41535a'); leg(x + 26, y - s.size * k * 0.88); leg(x - a, y); leg(x + a, y); box(c, x - a - 12, y - 88, 2 * a + 24, 14, 4, '#33474f'); box(c, x - 11, y - 94, 22, 26, 3, '#33474f');
      box(c, x + a - 4, y - 192, 13, 106, 2, '#ffdf96'); for (let i = 0; i <= 13; i++) tick(c, x + a - 4, y - 92 - i * k, x + a + (i % 5 ? 1 : 4), y - 92 - i * k, 0.9);
      const D = tip - 112; metal(c, x - 3.5, D, 7, 108, 1); area(c, [[x - 3.5, tip - 6], [x + 3.5, tip - 6], [x, tip]], '#41535a'); metal(c, x - a + 4, D - 5, 2 * a - 10, 9, 3); for (let i = 0; i < 26; i++) tick(c, x - a + 9 + i * 5.3, D - 4, x - a + 9 + i * 5.3, D + 1, 0.7); metal(c, x - 9, D - 24, 18, 20, 4); if (s.phase === 'done') [-1, 1].forEach(q => line(c, [[x + q * 9, top - 5], [x + q * 17, top - 9]], PINK, 2.4));
    },
    side(c, B, s) {
      const x0 = 34, px = 58, x1 = x0 + s.l * px, y = 262, A = [[138, 176], [252, 176], [195, 78]], a = A[s.n], b = A[(s.n + 1) % 3]; box(c, 12, 46, 366, B - 60, 4, PAPER); c.strokeStyle = 'rgba(94,44,18,.25)'; c.lineWidth = 1; c.strokeRect(12.5, 46.5, 365, B - 61);
      line(c, [...A, A[0]], 'rgba(16,40,47,.35)', 1.4); line(c, [a, b], PINK, 3); A.forEach((p, i) => { disc(c, p[0], p[1], 4, INK); text(c, 'ABC'[i], p[0] + [-16, 16, 0][i], p[1] + [6, 6, -15][i], 18, INK); });
      dash(c, [[x0, y], [x1, y]], PINK, 1.6); [x0, x1].forEach((u, i) => { disc(c, u, y, 4.4, INK); disc(c, u - 1, y - 1, 1.4, '#fff'); text(c, 'ABC'[(s.n + i) % 3], u, y - 18, 18, INK); dash(c, [[u, y + 6], [u, y + 20]], PINK, 1.6); });
      box(c, x0 - 14, y + 20, 5.9 * px + 14, 62, 3, lin(c, 0, y + 20, 0, y + 82, ['#ffe9b0', '#ffdf96', '#e8bd68'])); for (let i = 0; i <= 58; i++) { const u = x0 + i * px / 10; tick(c, u, y + 20, u, y + (i % 10 ? i % 5 ? 32 : 37 : 43), i % 10 ? 1 : 1.8); if (i % 10 === 0) text(c, i / 10, u, y + 56, 19, INK); } text(c, 'cm', x0 + 5.5 * px, y + 72, 14, '#46606a');
    },
    squares(c, B, s) {
      const { x, y, px } = GRID, w = K.W * px, h = K.H * px, u = px * s.cell, nx = Math.round(K.W / s.cell); box(c, x - 12, y - 12, w + 24, h + 24, 4, 'rgba(40,20,60,.2)'); box(c, x - 14, y - 14, w + 24, h + 24, 4, PAPER);
      const pts = Array.from({ length: 120 }, (_, i) => { const q = i * TAU / 120, r = K.edge(s.shape, q); return [x + (s.shape.x + r * Math.cos(q)) * px, y + (s.shape.y + r * Math.sin(q)) * px]; }); area(c, pts, 'rgba(224,162,30,.5)');
      c.strokeStyle = 'rgba(13,92,107,.62)'; c.lineWidth = 1; c.beginPath(); for (let i = 0; i <= nx; i++) { c.moveTo(x + i * u, y); c.lineTo(x + i * u, y + h); } for (let j = 0; j * s.cell <= K.H + 1e-9; j++) { c.moveTo(x, y + j * u); c.lineTo(x + w, y + j * u); } c.stroke();
      c.strokeStyle = '#7a3c08'; c.lineWidth = 2.2; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.closePath(); c.stroke(); s.marks.forEach(n => disc(c, x + (n % nx + 0.5) * u, y + ((n / nx | 0) + 0.5) * u, u * 0.17, PINK));
      line(c, [[x, y + h + 24], [x + u, y + h + 24]], PLUM, 2); [x, x + u].forEach(q => line(c, [[q, y + h + 19], [q, y + h + 29]], PLUM, 2)); text(c, s.cell + ' cm', x + u + 10, y + h + 25, 16, PLUM, 'left');
    },
    film(c, B, s) {
      const x0 = 34, px = 11.5, y = B - 92, R = s.P * px / 2, u = s.phase === 'rest' ? 0 : s.phase === 'done' ? 1 : K.clamp((s.t - 0.4) / 1, 0, 1), f = 1 - (1 - u) ** 3, cx = x0 + R, fall = s.phase === 'go' ? Math.min(1, s.t / 0.4) : 0;
      shade(c, 195, B + 3, 180); box(c, 6, y - 90, 378, 186, 12, lin(c, 0, y - 90, 0, y + 96, ['#33474f', '#5c7078'])); box(c, 14, y - 82, 362, 168, 8, '#9fd3de'); c.save(); c.beginPath(); c.roundRect(14, y - 82, 362, 168, 8); c.clip(); powder(c, 14, y - 82, 376, y + 86, 7);
      if (f > 0) { const pts = Array.from({ length: 90 }, (_, i) => { const q = i * TAU / 90, r = 1 + 0.05 * Math.sin(3 * q + s.turn * 2 || 3 * q) * Math.sin(q) ** 2; return [cx + R * f * Math.cos(q), y + R * f * 0.5 * r * Math.sin(q)]; }); area(c, pts, '#aee0ea'); c.strokeStyle = 'rgba(120,84,20,.7)'; c.lineWidth = 2; c.stroke(); c.globalAlpha = 0.25; oval(c, cx - R * 0.2 * f, y - R * 0.16 * f, R * 0.5 * f, R * 0.14 * f, '#fff'); c.globalAlpha = 1; }
      c.restore(); if (s.phase === 'done') { box(c, x0 - 6, y - 7, 30 * px + 10, 22, 2, 'rgba(255,223,150,.94)'); for (let i = 0; i <= 30; i++) tick(c, x0 + i * px, y - 7, x0 + i * px, y + (i % 5 ? -2 : 1), i % 5 ? 0.7 : 1.2); for (let i = 0; i <= 30; i += 5) text(c, i, x0 + i * px, y + 8, 11, INK); [x0, x0 + s.P * px].forEach(q => line(c, [[q, y - 16], [q, y - 7]], PINK, 2.4)); }
      const ly = y - 112; line(c, [[384, ly - 6], [cx + 6, ly - 6], [cx, ly]], '#41535a', 1.6); if (s.phase === 'rest' || (s.phase === 'go' && fall < 1)) disc(c, cx, ly + 5 + fall * 104, 3 + s.d * 3, OIL);
    }
  };
  function draw(c, g, s) { c.save(); c.translate(g.left, 0); BENCH[s.kind](c, g.desk, s); if (VIEWS[s.kind]) window_(c, s); c.restore(); }
  // The square at a place of the picture, or -1
  function squareAt(g, s, x, y) { const i = Math.floor((x - g.left - GRID.x) / GRID.px / s.cell), j = Math.floor((y - GRID.y) / GRID.px / s.cell), nx = Math.round(K.W / s.cell); return i < 0 || i >= nx || j < 0 || j * s.cell >= K.H - 1e-9 ? -1 : j * nx + i; }

  const api = { TALL, WIDE, PINK, INK, TEAL, room, draw, squareAt, line, disc, text };
  root.CallipersDraw = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
