/* Pictures for the photoelectric effect: the darkened wall with its border, the electroscope, the photocell with its lamp, and the window.
   Knows nothing about controls. Sizes are in scene units: 390 x 500 on a phone and 650 x 460 on a wide screen. Every bench is a strip 390 wide. */
(function (root) {
  const K = root.PhotoKernel || require('./kernel.js'), TAU = Math.PI * 2;
  const NUM = '"OL Barlow", "Segoe UI", Roboto, sans-serif';
  const TALL = { w: 390, h: 500, desk: 420, left: 0, view: [212, 50, 164, 190] }, WIDE = { w: 650, h: 460, desk: 380, left: 20, view: [410, 56, 210, 220] };   // view: the window
  const PINK = '#c4126a', INK = '#10282f', TEAL = '#0d5c6b', PALE = '#e9e4ff', RULER = '#ffdf96', STEEL = ['#8fa3aa', '#f3f8f8', '#dbe6e8', '#8fa3aa'], ELECTRON = '#4db8ff';
  // the light and the dark side of a plate
  const PLATE = { magnesium: ['#e3e6e4', '#9aa3a1'], zinc: ['#b9c7d3', '#74879a'], copper: ['#f0a072', '#a8552c'], gold: ['#ffd95e', '#b78a12'], caesium: ['#e8d9a0', '#9c8a48'], potassium: ['#d5dbe0', '#87939c'], secret: ['#c08ad6', '#6d3488'] };
  const LIGHT = { white: '#fff6d6', 650: '#ff4b3e', 577: '#ffd23d', 546: '#55e07a', 436: '#4f7dff', 405: '#8f5bff' }, colour = nm => LIGHT[nm] || '#b99cff';   // ultraviolet cannot be seen; it is drawn as a pale violet, with dashes
  const unseen = nm => nm < 400;

  // ---------- brush helpers ----------
  function lin(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; }
  function box(c, x, y, w, h, r, fill) { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
  function disc(c, x, y, r, fill) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function line(c, pts, color, width, cap = 'round') { c.strokeStyle = color; c.lineWidth = width; c.lineCap = cap; c.lineJoin = 'round'; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.stroke(); }
  function dash(c, pts, color, width, gap = [5, 5]) { c.setLineDash(gap); line(c, pts, color, width, 'butt'); c.setLineDash([]); }
  function area(c, pts, fill) { c.fillStyle = fill; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.closePath(); c.fill(); }
  function text(c, s, x, y, size, color, align) { c.font = '600 ' + size + 'px ' + NUM; c.fillStyle = color; c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); }
  const shade = (c, x, y, w) => { c.fillStyle = 'rgba(8,4,24,.45)'; c.beginPath(); c.ellipse(x, y, w, 7, 0, 0, TAU); c.fill(); };
  const electron = (c, x, y, r = 5) => { disc(c, x, y, r, ELECTRON); line(c, [[x - r * 0.5, y], [x + r * 0.5, y]], '#06283d', 1.4, 'butt'); };

  // ---------- room: painted once ----------
  function room(c, g) {
    const { w, h, desk: D } = g; c.clearRect(0, 0, w, h); c.fillStyle = lin(c, 0, 0, 0, D, ['#2b2358', '#3a2f70', '#4b3d86']); c.fillRect(0, 0, w, D);
    // on the wall small waves, and along the top a border of suns
    for (let y = 62, i = 0; y < D; y += 40, i++) for (let x = i % 2 ? 8 : 40; x < w; x += 64) { c.strokeStyle = 'rgba(214,200,255,.12)'; c.lineWidth = 2; c.beginPath(); for (let q = 0; q <= 32; q += 2) { const Y = y + 4 * Math.sin(q / 32 * TAU * 2); q ? c.lineTo(x + q, Y) : c.moveTo(x, Y); } c.stroke(); }
    c.fillStyle = '#1a1440'; c.fillRect(0, 0, w, 32);
    for (let x = 20, i = 0; x < w + 20; x += 38, i++) { const q = ['#ffc94a', '#ff7f9f', '#b9a4ff'][i % 3]; for (let a = 0; a < 8; a++) { const u = a / 8 * TAU; line(c, [[x + 8.5 * Math.cos(u), 16 + 8.5 * Math.sin(u)], [x + 12.5 * Math.cos(u), 16 + 12.5 * Math.sin(u)]], q, 2.2); } disc(c, x, 16, 5.6, q); }
    c.fillStyle = '#ffc94a'; c.fillRect(0, 32, w, 3); c.fillStyle = lin(c, 0, D - 30, 0, D, ['rgba(10,5,40,0)', 'rgba(10,5,40,.35)']); c.fillRect(0, D - 30, w, 30);
    c.fillStyle = lin(c, 0, D, 0, h, ['#7a4a34', '#5c3322', '#3f2014']); c.fillRect(0, D, w, h - D); c.fillStyle = '#b98465'; c.fillRect(0, D, w, 2.5);
  }

  // ---------- the benches: B is where things stand ----------
  // A lamp house at (x, y) that shines in the direction (dx, dy), and its beam as far as (ex, ey), wide w at the end
  function lamp(c, x, y, ex, ey, w, nm, bright, on) {
    const a = Math.atan2(ey - y, ex - x), col = colour(nm); if (on) { c.save(); c.globalAlpha = 0.16 + 0.5 * bright / 100; const n = [-Math.sin(a), Math.cos(a)]; area(c, [[x + n[0] * 9, y + n[1] * 9], [ex + n[0] * w, ey + n[1] * w], [ex - n[0] * w, ey - n[1] * w], [x - n[0] * 9, y - n[1] * 9]], col + '66'); if (unseen(nm)) [-0.6, 0, 0.6].forEach(q => dash(c, [[x + n[0] * 9 * q, y + n[1] * 9 * q], [ex + n[0] * w * q, ey + n[1] * w * q]], col, 1.6)); c.restore(); }
    c.save(); c.translate(x, y); c.rotate(a); box(c, -50, -17, 50, 34, 6, lin(c, 0, -17, 0, 17, ['#5a6a72', '#2c3a41'])); box(c, -4, -12, 8, 24, 2, on ? col : '#8b97a0'); for (let q = -42; q < -12; q += 8) line(c, [[q, -10], [q, 10]], 'rgba(255,255,255,.16)', 2); c.restore();
  }
  const BENCH = {
    leaf(c, B, s, quiet) {
      const x = 128, foot = B, top = B - 176, on = s.phase === 'go', [light, dark] = PLATE[s.mat]; shade(c, x, B + 2, 80);
      if (!quiet) { line(c, [[34, top - 96], [34, top - 130]], '#8b97a0', 5); c.save(); c.beginPath(); c.rect(0, 0, 390, top - 5); c.clip(); if (on && s.pane && !K.through(s)) lamp(c, 62, top - 74, (62 + x) / 2 + 3, top - 41, 18, s.lamp, s.bright, on); else lamp(c, 62, top - 74, x - 6, top - 6, 26, s.lamp, s.bright, on); c.restore(); }
      if (s.pane) { c.save(); c.translate((62 + x) / 2 + 6, top - 38); c.rotate(0.85); box(c, -4, -42, 8, 84, 2, 'rgba(180,240,235,.75)'); c.strokeStyle = '#e6fffb'; c.lineWidth = 1.2; c.strokeRect(-4, -42, 8, 84); c.restore(); }
      // the case with its window, the plug that insulates, the rod with the leaf
      box(c, x - 62, B - 130, 124, 130, 10, lin(c, x - 62, 0, x + 62, 0, STEEL)); box(c, x - 50, B - 118, 100, 102, 6, '#f7f4ff'); box(c, x - 12, B - 140, 24, 16, 3, '#3a3a44'); line(c, [[x, top + 6], [x, B - 30]], '#c9a24a', 5, 'butt');
      const u = 0.95 * s.q ** 0.7, l = 48, X = x + 2, Y = B - 96; line(c, [[X, Y], [X + l * Math.sin(u), Y + l * Math.cos(u)]], '#e0a800', 3.2); disc(c, X, Y, 3.2, '#8a6200');
      // a scale behind the leaf
      for (let i = 0; i <= 5; i++) { const q = i * 0.19; line(c, [[X + 52 * Math.sin(q), Y + 52 * Math.cos(q)], [X + 56 * Math.sin(q), Y + 56 * Math.cos(q)]], '#7a7396', 1.3, 'butt'); }
      box(c, x - 40, top - 6, 80, 13, 4, lin(c, 0, top - 6, 0, top + 7, [light, dark])); if (s.name) { box(c, x + 48, top - 14, 26, 26, 6, PINK); text(c, s.name, x + 61, top, 18, '#fff'); }
      const n = quiet ? 0 : Math.round(4 * s.q); for (let i = 0; i < n; i++) text(c, s.charge < 0 ? '−' : '+', x + [-33, 33, -15, 15][i], top + 18, 18, s.charge < 0 ? '#8fd3ff' : '#ff9db5');
      return [x + 40, top - 4];
    },
    cell(c, B, s, quiet) {
      const x0 = 46, px = 4.5, y = B - 86, rule = s.kind === 'lamp', nm = rule ? 'white' : s.lam, X = x0 + (rule ? s.d : 34) * px, [light, dark] = PLATE[s.mat];
      shade(c, x0 + 6, B + 2, 44); shade(c, X + 16, B + 2, 40);
      if (rule) { box(c, x0 - 14, B + 2, 60 * px + 42, 20, 2, RULER); for (let q = 0; q <= 60; q++) { const a = x0 + q * px; line(c, [[a, B + 2], [a, B + (q % 10 ? q % 5 ? 6 : 8 : 11)]], INK, q % 10 ? 0.6 : 1.3, 'butt'); if (q % 10 === 0) text(c, q, a, B + 16, 11, INK); } text(c, 'cm', x0 + 60 * px + 17, B + 15, 10, INK); }
      if (!quiet) lamp(c, X, y, x0 + 4, y, 22, nm, rule ? 100 * Math.min(1, 700 / (s.d * s.d)) : s.bright, true);
      box(c, X + 18, y + 16, 12, 70, 2, '#6b7a83'); box(c, X - 4, B - 6, 56, 8, 3, '#46545c'); if (quiet) box(c, X, y - 17, 50, 34, 6, lin(c, 0, y - 17, 0, y + 17, ['#5a6a72', '#2c3a41']));
      if (!rule && !quiet) { box(c, X - 26, y - 26, 9, 52, 2, colour(nm)); c.strokeStyle = '#1a1440'; c.lineWidth = 2; c.strokeRect(X - 26, y - 26, 9, 52); line(c, [[X - 21, y + 26], [X - 21, B]], '#8b97a0', 3); }
      // the bulb: the curved plate at its left side catches the light, the thin wire in the middle catches the electrons
      box(c, x0 - 16, B - 36, 44, 36, 5, '#22282e'); c.fillStyle = 'rgba(214,240,255,.2)'; c.strokeStyle = 'rgba(230,248,255,.85)'; c.lineWidth = 2; c.beginPath(); c.ellipse(x0 + 6, y, 33, 48, 0, 0, TAU); c.fill(); c.stroke();
      c.strokeStyle = dark; c.lineWidth = 8; c.beginPath(); c.ellipse(x0 + 10, y, 27, 34, 0, Math.PI * 0.62, Math.PI * 1.38); c.stroke(); c.strokeStyle = light; c.lineWidth = 4; c.stroke(); line(c, [[x0 + 14, y - 30], [x0 + 14, B - 36]], '#dfe6ea', 2.4);
      box(c, x0 - 1, y - 56, 14, 10, 3, '#8b97a0'); return [x0 + 6, y - 56];
    }
  };
  BENCH.lamp = BENCH.cell;

  // quiet: before the measuring begins, only the things themselves are shown, so that nothing can be mixed up with the picture of the set-up
  function draw(c, g, s, quiet) {
    c.save(); c.translate(g.left, 0); const at = BENCH[s.kind](c, g.desk + 26, s, quiet); c.restore(); if (quiet) return; const [x, y, w, h] = g.view, V = { x, y, w, h };
    if (s.kind === 'leaf') dash(c, [[x, y + h / 2], [at[0] + g.left, at[1]]], '#ff9dc6', 1.6); else line(c, [[at[0] + g.left, at[1]], [at[0] + g.left, at[1] - 20], [x, y + h * 0.7]], '#ffc94a', 2.2);
    pane(c, V, s.kind === 'leaf' ? () => surface(c, V, s) : () => meters(c, V, s));
  }

  // ---------- the windows. V: where one stands ----------
  function pane(c, V, f) { box(c, V.x - 1, V.y + 3, V.w + 4, V.h + 4, 12, 'rgba(10,5,40,.4)'); box(c, V.x - 4, V.y - 4, V.w + 8, V.h + 8, 12, lin(c, 0, V.y, 0, V.y + V.h, ['#ffd777', '#c98a12'])); c.save(); c.beginPath(); c.roundRect(V.x, V.y, V.w, V.h, 8); c.clip(); f(); c.restore(); }
  function ripple(c, x0, y0, x1, y1, color, long) {   // one photon: a short wave with a point
    const L = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0); c.save(); c.translate(x0, y0); c.rotate(a); c.strokeStyle = color; c.lineWidth = 2.6; c.lineCap = 'round'; c.beginPath(); for (let q = 0; q <= L - 9; q += 1.5) { const y = 4.6 * Math.sin(q / long * TAU); q ? c.lineTo(q, y) : c.moveTo(q, y); } c.stroke(); area(c, [[L, 0], [L - 10, -5.5], [L - 10, 5.5]], color); c.restore();
  }
  // The surface of the plate, very much enlarged: light comes in, and electrons leave when the photons are strong enough
  function surface(c, V, s) {
    const on = s.phase === 'go', y = V.y + V.h * 0.74, [light, dark] = PLATE[s.mat], u = (s.t * 0.9) % 1, frees = K.frees(s), W = V.w; c.fillStyle = '#171040'; c.fillRect(V.x, V.y, W, V.h);
    c.fillStyle = lin(c, 0, y, 0, V.y + V.h, [light, dark]); c.fillRect(V.x, y, W, V.h); for (let i = 0; i < 9; i++) electron(c, V.x + 12 + i * W / 9, y + 15 + (i % 2) * 16, 4.5);
    if (s.lamp === 'white') { const cols = ['#ff4b3e', '#ffd23d', '#55e07a', '#4f7dff', '#8f5bff']; cols.forEach((q, i) => box(c, V.x + 14 + i * 14, V.y + 10, 14, 12, 0, q)); } else text(c, 'λ = ' + s.lamp + ' nm', V.x + W / 2, V.y + 17, 18, '#ffe9a8');
    if (s.pane && !on) box(c, V.x, V.y + 34 + (y - V.y - 34) * 0.5, W, 7, 0, 'rgba(180,240,235,.8)'); if (!on) return; const ends = [0.24, 0.5, 0.76];
    ends.forEach((q, i) => { const X = V.x + W * q, col = s.lamp === 'white' ? ['#ff4b3e', '#55e07a', '#8f5bff'][i] : colour(s.lamp), Y0 = V.y + 34, stopAt = K.through(s) ? y : Y0 + (y - Y0) * 0.5; ripple(c, X - 34, Y0, X - 34 + 34 * (stopAt - Y0) / (y - Y0), stopAt, col, s.lamp === 'white' ? [24, 19, 15][i] : 4 + s.lamp / 32); });
    if (s.pane) { const m = V.y + 34 + (y - V.y - 34) * 0.5; box(c, V.x, m, W, 7, 0, 'rgba(180,240,235,.8)'); }
    if (frees) ends.forEach((q, i) => { const X = V.x + W * q + 5, v = (u + i / 3) % 1, up = s.charge < 0 ? v * (y - V.y - 40) : 26 * 4 * v * (1 - v); electron(c, X + v * 22, y - 5 - up, 6); });
  }
  // The two meters, and between them what the electrons do in the bulb
  function meters(c, V, s) {
    const cell = s.kind === 'cell', I = K.meter(s), H = V.h; c.fillStyle = '#171040'; c.fillRect(V.x, V.y, V.w, V.h);
    const lcd = (y, name, value) => { box(c, V.x + 10, y, V.w - 20, 40, 6, '#0b0826'); box(c, V.x + 13, y + 3, V.w - 26, 34, 4, '#d9f2c4'); text(c, name, V.x + 31, y + 21, 18, '#4a6a3a'); text(c, value, V.x + V.w - 20, y + 21, 23, '#16302a', 'right'); };
    lcd(V.y + 8, 'I =', I.toFixed(2) + ' nA'); if (cell) lcd(V.y + H - 48, 'V =', s.V.toFixed(2) + ' V');
    const y0 = V.y + 58, y1 = cell ? V.y + H - 58 : V.y + H - 12, m = (y0 + y1) / 2, l = V.x + 24, r = V.x + V.w - 26, [light, dark] = PLATE[s.mat]; box(c, l - 8, y0, 12, y1 - y0, 3, lin(c, l - 8, 0, l + 4, 0, [dark, light])); line(c, [[r, y0], [r, y1]], '#dfe6ea', 3.4, 'butt');
    const free = cell ? K.stop(s) > 0 : true, share = cell ? (free ? Math.max(0, 1 - s.V / K.stop(s)) : 0) : 1, n = free ? 5 : 0, gap = (y1 - y0) / 6;
    for (let i = 0; i < n; i++) { const y = y0 + gap * (i + 1), far = i / 5 < share - 1e-9 && I > 0; line(c, far ? [[l + 12, y], [r - 14, y]] : [[l + 12, y - 3], [l + 34 + 30 * share + i * 3, y - 3], [l + 34 + 30 * share + i * 3, y + 3], [l + 14, y + 3]], 'rgba(77,184,255,.55)', 1.6); electron(c, far ? r - 20 - (i * 23) % 50 : l + 30 + 30 * share + i * 3, y, 5); if (far) area(c, [[r - 6, y], [r - 14, y - 4], [r - 14, y + 4]], ELECTRON); }
    if (cell && s.V > 0) { text(c, '−', r + 13, m, 20, '#8fd3ff'); text(c, '+', l - 16, m, 18, '#ff9db5'); }
  }

  // ---------- the picture for setting up ----------
  function schematic(kind, v, h) {
    if (kind === 'meter') {   // the pointer meter with the lamp switched off
      const at = (q, r) => { const a = (-60 + q * 60) * Math.PI / 180; return [(160 + r * Math.sin(a)).toFixed(1), (176 - r * Math.cos(a)).toFixed(1)]; }; let s = '';
      for (let i = 0; i <= 20; i++) { const q = i / 10; s += `<path ${i % 5 ? '' : 'class="bold" '}d="M${at(q, 140)}L${at(q, i % 5 ? 129 : 121)}"/>`; if (i % 5 === 0) { const [x, y] = at(q, 153); s += `<text x="${x}" y="${Number(y) + 6}" style="font-size:19px">${q}</text>`; } }
      return `<svg viewBox="0 0 320 200" aria-hidden="true"><rect x="8" y="4" width="304" height="192" rx="14" style="fill:#fffdf5;stroke:#3a2f70;stroke-width:4"/>${s}<path d="M160 176L${at(v, 134)}" style="stroke:#c4126a;stroke-width:3"/><circle cx="160" cy="176" r="8" fill="#10282f"/><text class="unit" x="160" y="140">nA</text></svg>`;
    }
    const nm = h.show, step = nm / 3.2, amp = 34, uv = nm < 400, col = uv ? '#7d4fd6' : nm < 450 ? '#5a32d6' : nm < 495 ? '#1f55d8' : nm < 560 ? '#1c9c46' : '#e08a00'; let d = '';
    for (let x = 0; x <= 292; x += 3) d += `${x ? 'L' : 'M'}${14 + x} ${(92 - amp * Math.cos(x / step * TAU)).toFixed(1)}`;
    return `<svg viewBox="0 0 320 170" aria-hidden="true"><path d="${d}" style="stroke:${col};stroke-width:4${uv ? ';stroke-dasharray:9 5' : ''}"/><path d="M14 50V26M${14 + step} 50V26M14 34H${14 + step}" style="stroke:#c4126a;stroke-width:2"/><text x="${14 + step / 2}" y="24" style="font-size:20px">λ</text><text x="160" y="160" style="font-size:22px">λ = ${nm} nm</text></svg>`;
  }

  const api = { TALL, WIDE, PINK, INK, TEAL, PALE, BENCH, room, draw, schematic, line, disc, text, colour };
  root.PhotoDraw = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
