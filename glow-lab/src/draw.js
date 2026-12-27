/* Light, shadows and sound, pictures: the evening room, the five benches, their instruments and the small pictures on the buttons.
   Knows nothing about controls. Sizes are in scene units: 390 x 500 on a phone and 650 x 480 on a wide screen. */
(function (root) {
  const K = root.GlowKernel, TAU = Math.PI * 2, RAD = Math.PI / 180;
  const NUM = '"OL Barlow", "Segoe UI", Roboto, sans-serif', SANS = '-apple-system, "Segoe UI", Roboto, "Noto Sans", sans-serif';
  /* top: where the table begins;  cm, km: scene units for one centimetre or kilometre;  lens: x, y and size of the magnifier */
  const TALL = { w: 390, h: 500, top: 424, name: 'tall',
    cast: { x: 44, y: 378, cm: 4, lens: [92, 110, 62] },
    sheet: { x: 46, y: 322, cm: 8.6, lens: [286, 118, 68] },
    mirrors: { at: [195, 226], r: 168 },
    string: { x: 44, y: 356, cm: 5, lens: [106, 124, 66], wave: [196, 92, 176, 84] },
    thunder: { x: 60, y: 388, km: 76, watch: [96, 84] } };
  const WIDE = { w: 650, h: 480, top: 408, name: 'wide',
    cast: { x: 46, y: 364, cm: 7, lens: [150, 116, 78] },
    sheet: { x: 110, y: 312, cm: 12, lens: [520, 128, 82] },
    mirrors: { at: [325, 208], r: 180 },
    string: { x: 70, y: 340, cm: 8.4, lens: [160, 130, 80], wave: [300, 88, 300, 100] },
    thunder: { x: 76, y: 372, km: 132, watch: [130, 92] } };
  const GOLD = '#ffc94a', INK = '#10282f', DEEP = '#083f4b', PINK = '#c4126a', TEAL = '#0d5c6b';
  const STEEL = ['#5c7078', '#f2f7f7', '#9db0b6', '#465960'], WOOD = ['#a05c2f', '#7a411f', '#542a12'], PLANK = ['#f3c47c', '#dc9a4e', '#b06f2c'];

  // ---------- brush helpers ----------
  function lin(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; }
  function box(c, x, y, w, h, r, fill) { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
  function disc(c, x, y, r, fill) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function oval(c, x, y, rx, ry, fill) { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); }
  function line(c, pts, color, width) { c.strokeStyle = color; c.lineWidth = width; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.stroke(); }
  function poly(c, pts, fill) { c.fillStyle = fill; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.closePath(); c.fill(); }
  function text(c, s, x, y, size, color, align, font) { c.font = '600 ' + size + 'px ' + (font || NUM); c.fillStyle = color; c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); }
  function label(c, s, x, y, color = GOLD, most = 150) { c.font = '600 13px ' + SANS; const w = Math.min(most, c.measureText(s).width + 18); box(c, x - w / 2, y - 11, w, 22, 11, color); c.fillStyle = DEEP; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y + 1, w - 10); }
  function at(c, x, y, turn, draw) { c.save(); c.translate(x, y); c.rotate(turn); draw(); c.restore(); }
  const shade = (c, x, y, rx) => oval(c, x + 5, y + 1, rx, 6, 'rgba(50,20,0,.28)');
  const dice = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  const glow = (c, x, y, r, stops) => { const g = c.createRadialGradient(x, y, 0, x, y, r); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); };

  // ---------- the room in the evening: painted once ----------
  function room(c, g) {
    const { w, h, top: D } = g;
    c.fillStyle = lin(c, 0, 0, 0, D, ['#0a3d4c', '#0f5b6a', '#17717f']); c.fillRect(0, 0, w, D);
    const d = dice(11); c.globalAlpha = 0.16;   // stars and moons on the wallpaper
    for (let y = 26, i = 0; y < D - 40; y += 46, i++) for (let x = i % 2 ? 12 : 36; x < w; x += 48) { if (d() < 0.5) disc(c, x, y, 2.4, GOLD); else { disc(c, x, y, 5, '#fff3cf'); disc(c, x + 2.6, y - 1.6, 4.4, '#0f5b6a'); } }
    c.globalAlpha = 1;
    const W = D - 30; c.fillStyle = lin(c, 0, W, 0, D, ['#fff3cf', '#ecd29a']); c.fillRect(0, W, w, 30); c.fillStyle = 'rgba(122,65,31,.35)'; c.fillRect(0, W, w, 2);
    for (let x = 14, i = 0; x < w; x += 28, i++) poly(c, [[x, W + 6], [x + 9, W + 16], [x, W + 26], [x - 9, W + 16]], i % 2 ? 'rgba(196,18,106,.55)' : 'rgba(13,92,107,.5)');
    c.fillStyle = 'rgba(3,22,28,.34)'; c.fillRect(0, D - 5, w, 5);
    c.fillStyle = lin(c, 0, D, 0, h, WOOD); c.fillRect(0, D, w, h - D); c.fillStyle = '#d79a63'; c.fillRect(0, D, w, 3.5);
    c.strokeStyle = 'rgba(30,10,0,.22)'; c.lineWidth = 1;
    for (let q = D + 11; q < h; q += 9) { c.beginPath(); c.moveTo(0, q); for (let p = 0; p <= w; p += 65) c.quadraticCurveTo(p + 32, q + Math.sin(p * 0.02 + q) * 3, p + 65, q + Math.sin(p * 0.013 + q * 2) * 2); c.stroke(); }
  }

  // ---------- things ----------
  /* Shows an upright scale near `value`, large enough to read. One small line is worth `by`. */
  function lens(c, [x, y, r], value, { low, high, unit, name, by = 1 }) {
    const v0 = value / by, u = r / 7.4, from = Math.max(low / by, Math.ceil(v0 - r / u)), to = Math.min(high / by, v0 + r / u), wall = -r * 0.1;
    disc(c, x + 4, y + 6, r + 4, 'rgba(0,14,20,.34)');
    c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); c.fillStyle = '#fffdf3'; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.translate(x, y); c.fillStyle = '#ffedb8'; c.fillRect(-r, -r, r + wall, 2 * r);
    for (let v = from; v <= to; v++) {
      const q = (v0 - v) * u, big = v % 5 === 0;
      line(c, [[wall, q], [wall + r * (big ? 0.32 : 0.17), q]], INK, big ? 2.4 : 1.3);
      if (big && Math.abs(q) < r * 0.8) text(c, String(v * by), wall + r * (by > 1 ? 0.64 : 0.56), q, r * 0.27, INK);
    }
    line(c, [[-r, 0], [wall + r * 0.34, 0]], PINK, 2.4); poly(c, [[wall - 12, -7], [wall - 12, 7], [wall, 0]], PINK);
    if (unit) text(c, unit, -r * 0.5, -r * 0.45, r * 0.26, '#46606a'); c.restore();
    c.lineWidth = 7; c.strokeStyle = GOLD; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); c.lineWidth = 1.6; c.strokeStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.arc(x, y, r + 1.6, Math.PI * 1.05, Math.PI * 1.45); c.stroke();
    label(c, name, x, y + r + 1, GOLD, 2 * r + 40);
  }
  /* A cardboard toy with its foot at (0, 0) and exactly `h` high. `flat`: one colour for all, as in a shadow. */
  function toy(c, id, h, flat) {
    const u = h / 10; c.save(); c.scale(u, u);
    if (id === 'bird') {
      const body = flat || PINK; line(c, [[-0.8, -3], [-0.8, 0]], flat || '#e09a00', 0.6); line(c, [[1.2, -3], [1.2, 0]], flat || '#e09a00', 0.6);
      poly(c, [[-3, -6], [-8, -8], [-7, -4.6], [-3, -4]], flat || '#8a0c49'); oval(c, 0, -5, 4.4, 2.8, body); disc(c, 3.2, -7.8, 2.2, body); poly(c, [[5, -8.6], [7.6, -7.4], [5, -6.8]], flat || GOLD);
      if (!flat) { oval(c, -0.8, -5.2, 2.6, 1.5, '#ff9cc7'); disc(c, 3.9, -8.3, 0.5, '#fff'); disc(c, 4, -8.3, 0.28, INK); }
    } else {
      const fur = flat || '#ff8a3d'; c.strokeStyle = fur; c.lineWidth = 1.1; c.lineCap = 'round'; c.beginPath(); c.moveTo(2, -0.8); c.bezierCurveTo(6.4, -0.4, 5.6, -3.4, 5, -5.4); c.stroke(); c.lineCap = 'butt';
      c.fillStyle = fur; c.beginPath(); c.moveTo(-3, 0); c.bezierCurveTo(-3.4, -5, -1.6, -6.4, 0, -6.4); c.bezierCurveTo(1.6, -6.4, 3.4, -5, 3, 0); c.fill();
      disc(c, 0, -6.9, 2.3, fur); poly(c, [[-2.2, -7.2], [-2.1, -10], [-0.4, -8.8]], fur); poly(c, [[2.2, -7.2], [2.1, -10], [0.4, -8.8]], fur);
      if (!flat) { oval(c, 0, -2.4, 1.4, 2.2, '#ffe2c4'); disc(c, -0.9, -7.2, 0.4, INK); disc(c, 0.9, -7.2, 0.4, INK); poly(c, [[-0.4, -6.4], [0.4, -6.4], [0, -5.9]], PINK); line(c, [[-2.2, -9.2], [-1.4, -8.6]], '#ffe2c4', 0.4); }
    }
    c.restore();
  }
  function torch(c, on) {   // its lamp is at (0, 0) and shines to the right
    box(c, -40, -8, 30, 16, 5, lin(c, 0, -8, 0, 8, ['#ff7fb4', PINK, '#8a0c49'])); poly(c, [[-12, -8], [-1, -13], [-1, 13], [-12, 8]], lin(c, 0, -13, 0, 13, STEEL)); box(c, -30, -11, 9, 4, 2, on ? '#7ee0a5' : '#46606a');
    oval(c, 0, 0, 3.4, 11, on ? '#fff7d0' : '#8fa3a8'); if (on) glow(c, 2, 0, 24, ['rgba(255,247,208,.95)', 'rgba(255,220,120,.4)', 'rgba(255,220,120,0)']);
  }
  const post = (c, x, y, D) => { box(c, x - 3.5, y, 7, D - y, 2, lin(c, x - 4, 0, x + 4, 0, STEEL)); box(c, x - 18, D - 5, 36, 8, 4, INK); };
  /* The benches with a lamp are seen a little from the side: `on(X, Y, Z)` turns cm along the beam, up and to the back into scene units,
     and `face(X, draw)` draws in cm on an upright board that stands across the beam. */
  const SIDE = [0.36, 0.22];
  const space = L => ({ on: (X, Y, Z = 0) => [L.x + (X + Z * SIDE[0]) * L.cm, L.y - (Y + Z * SIDE[1]) * L.cm] });
  function face(c, L, X, draw) { c.save(); c.translate(L.x + X * L.cm, L.y); c.transform(SIDE[0] * L.cm, -SIDE[1] * L.cm, 0, L.cm, 0, 0); draw(); c.restore(); }

  // The outline round some points: the shape of a beam between two boards
  function hull(pts) {
    const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const half = q => { const h = []; q.forEach(x => { while (h.length > 1 && turn(h[h.length - 2], h[h.length - 1], x) <= 0) h.pop(); h.push(x); }); h.pop(); return h; };
    return half(p).concat(half(p.reverse()));
  }

  // ---------- 1. a shadow on the wall ----------
  function cast(c, g, b, v, say) {
    const L = g.cast, D = g.top, { on } = space(L), tall = K.TOY[b.toy], H = K.shadow(b), M = b.wall / b.gap, half = 30.5, up = 50, low = 8;
    // the white wall, with a ruler on its near edge
    face(c, L, b.wall, () => { c.fillStyle = b.on ? '#fff7dc' : '#9fb7ba'; c.fillRect(-half, -up, 2 * half, up + low); });
    if (b.on) {
      const a = on(0, 0), t = on(b.gap, tall), e = on(b.wall, H);
      poly(c, hull([a, on(b.wall, up, -half), on(b.wall, up, half), on(b.wall, -low, -half), on(b.wall, -low, half)]), 'rgba(255,232,150,.17)'); poly(c, [a, t, e, on(b.wall, 0)], 'rgba(3,30,40,.13)');
      face(c, L, b.wall, () => { c.save(); c.beginPath(); c.rect(-half, -up, 2 * half, up + low); c.clip(); c.fillStyle = '#2a4b54'; c.fillRect(-0.5 * M, 0, M, low); toy(c, b.toy, H, '#2a4b54'); c.restore(); });
      c.setLineDash([6, 5]); line(c, [a, e], 'rgba(255,201,74,.9)', 1.6); c.setLineDash([]);
    }
    const [rx, r0] = on(b.wall, 0, -half); box(c, rx - 11, r0 - up * L.cm, 13, up * L.cm, 2, '#ffedb8');
    for (let q = 0; q <= up; q++) line(c, [[rx + 1, r0 - q * L.cm], [rx - (q % 10 ? q % 5 ? 2 : 5 : 9), r0 - q * L.cm]], INK, q % 10 ? 0.7 : 1.4);
    // lamp and toy on their stands
    post(c, L.x - 22, L.y + 6, D); at(c, L.x, L.y, 0, () => torch(c, b.on));
    const [tx, ty] = on(b.gap, 0); post(c, tx, ty, D); face(c, L, b.gap, () => toy(c, b.toy, tall));
    text(c, tall + ' cm', tx, D + 20, 15, GOLD); line(c, [[L.x, D + 34], [tx, D + 34]], '#ffe9b0', 1.4); [L.x, tx].forEach(x => line(c, [[x, D + 30], [x, D + 38]], '#ffe9b0', 1.4)); text(c, b.gap + ' cm', (L.x + tx) / 2, D + 48, 15, '#ffe9b0');
    const [wx] = on(b.wall, 0); line(c, [[L.x, D + 62], [wx, D + 62]], '#ffe9b0', 1.4); [L.x, wx].forEach(x => line(c, [[x, D + 58], [x, D + 66]], '#ffe9b0', 1.4)); text(c, b.wall + ' cm', (tx + wx) / 2, D + 48, 15, '#ffe9b0');
    lens(c, L.lens, b.on ? H : 0, { low: 0, high: 50, unit: 'cm', name: say('nRuler') });
  }

  // ---------- 2. light through a sheet ----------
  const INKS = { plastic: ['rgba(214,242,247,.20)', 'rgba(255,255,255,.75)'], tracing: ['rgba(240,246,246,.62)', '#ffffff'], cloth: ['rgba(255,140,190,.80)', '#ff9cc7'], paper: ['rgba(255,253,243,.95)', '#ffffff'], card: ['#b07a45', '#d9a066'] };
  function sheet(c, g, b, v, say) {
    const L = g.sheet, D = g.top, { on } = space(L), X = b.lamp - 7, now = b.on ? K.meter(b, b.extra) : 0, part = K.CLEAR[b.sheet] ** b.layers, S = 10;
    const [px, py] = on(b.lamp, 0); post(c, px + 6, py + 40, D);
    face(c, L, b.lamp, () => { c.fillStyle = '#26343a'; c.fillRect(-S / 2 - 1, -S / 2 - 1, S + 2, S + 2); c.fillStyle = '#5a7278'; c.fillRect(-S / 2, -S / 2, S, S); c.globalAlpha = Math.min(1, now / 100); c.fillStyle = '#fff4b8'; c.fillRect(-S / 2, -S / 2, S, S); c.globalAlpha = 1; });
    if (b.on) {
      const a = on(0, 0), four = (x, q) => [on(x, q, q), on(x, q, -q), on(x, -q, q), on(x, -q, -q)], q = S / 2 * X / b.lamp;
      c.globalAlpha = part; poly(c, hull(four(X, q).concat(four(b.lamp, S / 2))), 'rgba(255,232,140,.45)'); c.globalAlpha = 1; poly(c, hull([a].concat(four(X, q))), 'rgba(255,232,140,.45)');
    }
    // the sheets in their frame
    for (let i = b.layers - 1; i >= 0; i--) {
      const [fill, edge] = INKS[b.sheet]; face(c, L, X - i * 0.9, () => {
        c.fillStyle = fill; c.fillRect(-6, -6, 12, 12); c.strokeStyle = edge; c.lineWidth = 0.22; c.strokeRect(-6, -6, 12, 12);
        if (b.sheet === 'cloth') { c.strokeStyle = 'rgba(138,12,73,.35)'; c.lineWidth = 0.14; for (let q = -4.8; q <= 5; q += 1.2) { c.beginPath(); c.moveTo(q, -6); c.lineTo(q, 6); c.moveTo(-6, q); c.lineTo(6, q); c.stroke(); } }
        if (b.sheet === 'paper') { c.strokeStyle = 'rgba(13,92,107,.35)'; c.lineWidth = 0.14; for (let q = -4.4; q <= 5; q += 1.6) { c.beginPath(); c.moveTo(-5.2, q); c.lineTo(5.2, q); c.stroke(); } }
        if (b.sheet === 'plastic') { c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 0.4; c.beginPath(); c.moveTo(-4.4, -1.6); c.lineTo(-0.8, -5.2); c.moveTo(-4.4, 1); c.lineTo(1.8, -5.2); c.stroke(); }
      });
    }
    const [fx, fy] = on(X, -6); post(c, fx, fy, D);
    post(c, L.x - 22, L.y + 6, D); at(c, L.x, L.y, 0, () => torch(c, b.on));
    line(c, [[L.x, D + 24], [px, D + 24]], '#ffe9b0', 1.4); [L.x, px].forEach(x => line(c, [[x, D + 19], [x, D + 29]], '#ffe9b0', 1.4)); text(c, b.lamp + ' cm', (L.x + px) / 2, D + 42, 15, '#ffe9b0');
    const [lx, ly, lr] = L.lens; line(c, [[px + 6, py - 50], [lx, ly + lr]], '#26343a', 3);
    lens(c, L.lens, now, { low: 0, high: 100, unit: '', name: say('nLight') });
  }

  // ---------- 3. two mirrors, seen from above ----------
  function mirrors(c, g, b, v, say) {
    const { at: [x, y], r } = g.mirrors, a = b.angle * RAD, n = K.seen(b.angle), far = r * (b.place === 'near' ? 0.58 : 0.8), down = Math.PI / 2, off = Math.min(0.1 * a, 0.14);
    disc(c, x + 4, y + 8, r + 16, 'rgba(0,14,20,.34)'); disc(c, x, y, r + 14, lin(c, x, y - r, x, y + r, PLANK)); disc(c, x, y, r + 4, '#fffdf3');
    for (let i = 0; i < n; i++) {   // what is seen behind the mirrors is a little darker than the real piece in front
      const m = down + i * a; c.fillStyle = i ? (i % 2 ? '#bfdfe2' : '#d3eaeb') : '#ffedb8'; c.beginPath(); c.moveTo(x, y); c.arc(x, y, r + 4, m - a / 2, m + a / 2); c.fill();
    }
    for (let i = 0; i < n; i++) at(c, x, y, i * a, () => { if (i % 2) c.scale(-1, 1); c.rotate(off); c.translate(0, far + 14); c.globalAlpha = i ? 0.82 : 1; toy(c, b.toy, 28); c.globalAlpha = 1; });
    [-1, 1].forEach(s => { const m = down + s * a / 2, X = x + (r + 12) * Math.cos(m), Y = y + (r + 12) * Math.sin(m); line(c, [[x, y], [X, Y]], INK, 8); line(c, [[x, y], [X, Y]], '#eaf6f7', 4.4); line(c, [[x, y], [X, Y]], '#8fb6bd', 1.2); });
    disc(c, x, y, 7, INK); disc(c, x, y, 3, GOLD);
    c.lineWidth = 3; c.strokeStyle = PINK; c.beginPath(); c.arc(x, y, 30, down - a / 2, down + a / 2); c.stroke();
    const Y = y + r + 34; box(c, x - 40, Y - 15, 80, 30, 9, DEEP); text(c, b.angle + '°', x, Y + 1, 21, GOLD);
    label(c, say('nReal'), x, Y + 27, '#ffedb8', 180);
  }

  // ---------- 4. a string on a box ----------
  function string(c, g, b, v, say) {
    const L = g.string, D = g.top, f = b.on ? K.shakes(b, b.extra) : 0, x0 = L.x, x1 = L.x + b.long * L.cm, end = L.x + 60 * L.cm, y = L.y, thick = b.thick === 'thick' ? 4.4 : 2;
    box(c, x0 - 28 + 4, y + 12 + 6, end - x0 + 56, D - y - 12, 10, 'rgba(0,14,20,.3)'); box(c, x0 - 28, y + 12, end - x0 + 56, D - y - 10, 10, lin(c, 0, y + 12, 0, D, PLANK)); oval(c, (x0 + end) / 2, y + 34, 38, 12, '#542a12');
    for (let q = 0; q <= 60; q += 10) { const X = x0 + q * L.cm; line(c, [[X, y + 14], [X, y + 21]], INK, 1.3); text(c, String(q), X, y + 53, 14, INK); }
    text(c, 'cm', end + 16, y + 34, 13, INK);
    disc(c, x0 - 16, y - 2, 9, lin(c, x0 - 25, y - 11, x0 - 7, y + 7, STEEL)); line(c, [[x0 - 16, y - 2], [x0 - 16 + 14 * Math.cos(b.pull === 'tight' ? -2.4 : -0.7), y - 2 + 14 * Math.sin(b.pull === 'tight' ? -2.4 : -0.7)]], INK, 4);
    const wood = X => poly(c, [[X - 7, y + 14], [X + 7, y + 14], [X + 2, y - 2], [X - 2, y - 2]], lin(c, X - 7, 0, X + 7, 0, ['#8c5fc0', '#5b2d94']));
    wood(x0); wood(x1); if (b.long < 60) line(c, [[x1, y - 2], [end + 14, y + 6]], 'rgba(255,243,207,.75)', thick * 0.8); disc(c, end + 14, y + 5, 5, INK);
    // the shaking string: too fast to see, so it looks like a blurred band
    const swing = 13 * (v.ring || 0); c.fillStyle = 'rgba(255,243,207,.32)'; if (swing > 0.4) { c.beginPath(); c.moveTo(x0, y - 2); c.quadraticCurveTo((x0 + x1) / 2, y - 2 - 2 * swing, x1, y - 2); c.quadraticCurveTo((x0 + x1) / 2, y - 2 + 2 * swing, x0, y - 2); c.fill(); }
    [-1, 1].forEach(s => { c.strokeStyle = '#fff3cf'; c.lineWidth = thick; c.beginPath(); c.moveTo(x0, y - 2); c.quadraticCurveTo((x0 + x1) / 2, y - 2 + s * 2 * swing, x1, y - 2); c.stroke(); });
    // the wave that a microphone picks up in one fiftieth of a second
    const [wx, wy, ww, wh] = L.wave; box(c, wx - 6, wy - 6, ww + 12, wh + 12, 12, '#26343a'); box(c, wx, wy, ww, wh, 7, '#0b2a33'); for (let q = 1; q < 6; q++) line(c, [[wx + ww * q / 6, wy], [wx + ww * q / 6, wy + wh]], 'rgba(126,224,165,.14)', 1);
    c.strokeStyle = '#7ee0a5'; c.lineWidth = 2; c.beginPath(); for (let q = 0; q <= ww; q++) { const Y = wy + wh / 2 - (f ? Math.sin(q / ww * 0.02 * f * TAU) * wh * 0.34 : 0); q ? c.lineTo(wx + q, Y) : c.moveTo(wx, Y); } c.stroke();
    label(c, say('nWave'), wx + ww / 2, wy + wh + 8, '#7ee0a5', ww + 10);
    lens(c, L.lens, f, { low: 0, high: 750, unit: '', name: say('nShakes'), by: 10 });
  }

  // ---------- 5. thunder: out in the open, so it paints over the room ----------
  function thunder(c, g, b, v, say) {
    const { w, h } = g, L = g.thunder, G = L.y, x = L.x + b.far * L.km, t = v.storm, lit = t != null && t < 0.4 ? 1 - t / 0.4 : 0, size = b.flash === 'big' ? 1 : 0.62, top = G - 200;
    c.fillStyle = lin(c, 0, 0, 0, G, b.air === 'warm' ? ['#1d2b52', '#3c4a78', '#8a6f8f'] : ['#16303f', '#35596b', '#9fb9c4']); c.fillRect(0, 0, w, G);
    if (lit) { c.fillStyle = `rgba(255,250,215,${0.4 * lit})`; c.fillRect(0, 0, w, G); }
    const ridge = (y, high, long, shift, fill) => { c.fillStyle = fill; c.beginPath(); c.moveTo(0, G); for (let q = 0; q <= w + 6; q += 6) c.lineTo(q, y - high * Math.sin(q / long + shift)); c.lineTo(w, G); c.fill(); };
    ridge(G - 40, 14, 90, 0.6, b.air === 'warm' ? '#33486a' : '#58798a'); ridge(G - 20, 9, 62, 2.4, b.air === 'warm' ? '#28604f' : '#7d9ba6');
    c.fillStyle = lin(c, 0, G, 0, h, b.air === 'warm' ? ['#3f8f5d', '#1f5c3c'] : ['#f1f8fa', '#b7ced6']); c.fillRect(0, G, w, h - G);
    // the sound runs out from the strike in every direction
    if (t != null) { const r = Math.min(t / K.delay(b), 1) * b.far * L.km; c.save(); c.beginPath(); c.rect(0, 0, w, G); c.clip(); for (let i = 0; i < 4; i++) if (r > i * 9) { c.strokeStyle = `rgba(255,201,74,${0.9 - i * 0.22})`; c.lineWidth = 3; c.beginPath(); c.arc(x, G, r - i * 9, Math.PI, TAU); c.stroke(); } c.restore(); }
    // cloud and lightning
    if (t != null && t < 1.2) { const q = size, bolt = [[0, 36], [-14, 78], [2, 82], [-12, 128], [6, 132], [0, 200]].map(p => [x + p[0] * q, top + p[1]]); line(c, bolt, 'rgba(255,250,200,.5)', 13 * q); line(c, bolt, '#fffbe0', 5.5 * q); }
    const tone = lit ? '#c9cfe0' : '#6d7894'; [[-34, 26, 22], [-12, 12, 28], [18, 16, 26], [40, 28, 20], [4, 32, 26]].forEach(([a, e, r]) => disc(c, x + a * size, top + e * size + 8, r * size, tone)); [[-20, 6, 18], [12, 6, 20]].forEach(([a, e, r]) => disc(c, x + a * size, top + e * size + 6, r * size, 'rgba(255,255,255,.16)'));
    // the house without its front wall: the child sits far from the window, as one should in a storm
    const X = L.x - 14; box(c, X - 32, G - 50, 62, 54, 3, lin(c, 0, G - 50, 0, G, ['#fff0c4', '#f1cd84'])); box(c, X - 32, G - 1, 62, 5, 1, '#7a411f'); poly(c, [[X - 40, G - 48], [X - 1, G - 82], [X + 38, G - 48]], PINK);
    box(c, X + 9, G - 41, 15, 17, 2, '#35596b'); line(c, [[X + 16.5, G - 41], [X + 16.5, G - 24]], '#7a411f', 1.6); line(c, [[X + 9, G - 32.5], [X + 24, G - 32.5]], '#7a411f', 1.6);
    box(c, X - 26, G - 13, 17, 3, 1, '#7a411f'); line(c, [[X - 24, G - 11], [X - 24, G - 1]], '#7a411f', 2); box(c, X - 25, G - 25, 12, 13, 4, TEAL); line(c, [[X - 17, G - 12], [X - 10, G - 12], [X - 10, G - 2]], '#3a4b8c', 4.5);
    disc(c, X - 18, G - 32, 7, '#b06f42'); c.fillStyle = INK; c.beginPath(); c.arc(X - 18, G - 34, 7.4, Math.PI, TAU); c.fill();
    // the way in kilometres
    line(c, [[L.x, G + 16], [L.x + 4 * L.km, G + 16]], INK, 2.4); for (let q = 0; q <= 4; q++) { const Q = L.x + q * L.km; line(c, [[Q, G + 10], [Q, G + 22]], INK, 2.4); text(c, String(q), Q, G + 36, 17, INK); } text(c, 'km', L.x + 4 * L.km, G + 57, 17, INK);
    if (b.air === 'cold') { const d = dice(5); for (let i = 0; i < 40; i++) disc(c, d() * w, d() * G, 1.6, 'rgba(255,255,255,.8)'); }
    // the stopwatch
    const [wx, wy] = L.watch, s = b.on ? K.delay(b) : t || 0, R = 46; box(c, wx - 7, wy - R - 16, 14, 14, 3, '#465960'); disc(c, wx + 3, wy + 5, R + 6, 'rgba(0,14,20,.34)'); disc(c, wx, wy, R + 6, lin(c, wx - R, wy - R, wx + R, wy + R, STEEL)); disc(c, wx, wy, R, '#0b2a33');
    text(c, s.toFixed(1), wx - 7, wy + 1, 36, '#7ee0a5'); text(c, 's', wx + 32, wy + 8, 18, '#7ee0a5'); label(c, say('nWatch'), wx, wy + R + 12, GOLD, 190);
  }

  // ---------- small pictures on the buttons ----------
  const SMALL = {
    cast(c) { c.fillStyle = '#fff7dc'; c.fillRect(30, 5, 25, 56); at(c, 41, 58, 0, () => toy(c, 'bird', 40, '#2a4b54')); at(c, 14, 58, 0, () => toy(c, 'bird', 17)); },
    sheet(c) { poly(c, [[6, 33], [30, 14], [30, 52]], 'rgba(255,232,140,.9)'); poly(c, [[30, 14], [54, 6], [54, 60], [30, 52]], 'rgba(255,232,140,.35)'); box(c, 27, 8, 6, 50, 2, '#ff9cc7'); disc(c, 7, 33, 6, GOLD); },
    mirrors(c) { [0, 1, 2, 3, 4, 5].forEach(i => at(c, 29, 33, i * TAU / 6, () => { if (i % 2) c.scale(-1, 1); c.translate(0, 27); c.globalAlpha = i ? 0.7 : 1; toy(c, 'bird', 13); })); [-1, 1].forEach(s => line(c, [[29, 33], [29 + s * 15, 60]], '#eaf6f7', 3)); },
    string(c) { box(c, 5, 38, 48, 20, 4, PLANK[1]); oval(c, 29, 48, 10, 4, '#542a12'); [-1, 1].forEach(s => { c.strokeStyle = '#fff3cf'; c.lineWidth = 2; c.beginPath(); c.moveTo(7, 32); c.quadraticCurveTo(29, 32 + s * 18, 51, 32); c.stroke(); }); disc(c, 7, 32, 3, GOLD); disc(c, 51, 32, 3, GOLD); },
    thunder(c) { [[17, 20, 10], [30, 14, 12], [42, 21, 9], [29, 23, 11]].forEach(([x, y, r]) => disc(c, x, y, r, '#c9cfe0')); poly(c, [[31, 28], [20, 46], [28, 46], [23, 62], [39, 41], [31, 41], [37, 28]], GOLD); }
  };
  function thumb(c, w, h, kind, id) {
    if (kind === 'act') { c.save(); c.scale(w / 58, h / 66); SMALL[id](c); c.restore(); return; }
    if (kind === 'toy') { at(c, w / 2, h - 3, 0, () => toy(c, id, h - 6)); return; }
    // a sheet held in front of a sun: the clearer it is, the better the sun can be seen
    box(c, 0, 0, w, h, 6, TEAL); for (let i = 0; i < 8; i++) at(c, w / 2, h / 2, i * TAU / 8, () => box(c, 15, -1.6, 8, 3.2, 1.6, GOLD)); disc(c, w / 2, h / 2, 12, GOLD);
    const see = K.CLEAR[id]; c.globalAlpha = 1 - see * 0.94; box(c, 10, 4, w - 20, h - 8, 4, { plastic: '#e4f6f8', tracing: '#f4f8f8', cloth: '#ff9cc7', paper: '#fffdf3', card: '#b07a45' }[id]); c.globalAlpha = 1; c.strokeStyle = INKS[id][1]; c.lineWidth = 1.6; c.strokeRect(10, 4, w - 20, h - 8);
    if (id === 'cloth') { c.strokeStyle = 'rgba(138,12,73,.3)'; c.lineWidth = 1; for (let q = 16; q < w - 10; q += 6) line(c, [[q, 4], [q, h - 4]], 'rgba(138,12,73,.3)', 1); for (let q = 9; q < h - 4; q += 6) line(c, [[10, q], [w - 10, q]], 'rgba(138,12,73,.3)', 1); }
    if (id === 'paper') for (let q = 12; q < h - 6; q += 7) line(c, [[15, q], [w - 15, q]], 'rgba(13,92,107,.45)', 1);
    if (id === 'card') for (let q = 15; q < w - 10; q += 7) line(c, [[q, 4], [q, h - 4]], 'rgba(84,42,18,.35)', 1.4);
  }

  const DRAW = { cast, sheet, mirrors, string, thunder };
  const bench = (c, g, id, b, v, say) => DRAW[id](c, g, b, v, say);
  root.GlowDraw = { TALL, WIDE, INK, room, bench, thumb, line, text, box, disc };
})(window);
