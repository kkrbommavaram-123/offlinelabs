/* Seeds, plants and soil, pictures: the garden, the five benches, their instruments and the small pictures on the buttons.
   Knows nothing about controls. Sizes are in scene units: 390 x 500 on a phone and 650 x 480 on a wide screen. */
(function (root) {
  const K = root.GardenKernel, TAU = Math.PI * 2;
  const NUM = '"OL Barlow", "Segoe UI", Roboto, sans-serif', SANS = '-apple-system, "Segoe UI", Roboto, "Noto Sans", sans-serif';
  // top: where the table begins;  lens: x, y and size of the magnifier;  the other names are used by one bench each
  const TALL = { w: 390, h: 500, top: 424, name: 'tall',
    sprout: { x: 214, y: 268, w: 230, card: [318, 58], therm: 44 },
    grow: { x: 136, y: 356, cm: 8, lens: [300, 132, 66] },
    drink: { x: 122, y: 412, ml: 4.2, lens: [300, 150, 66] },
    soil: { x: 118, y: 412, lens: [292, 142, 68] },
    rot: { x: 130, y: 400, lens: [302, 118, 64], card: [96, 74] } };
  const WIDE = { w: 650, h: 480, top: 408, name: 'wide',
    sprout: { x: 330, y: 252, w: 300, card: [556, 80], therm: 90 },
    grow: { x: 250, y: 344, cm: 8.4, lens: [500, 140, 78] },
    drink: { x: 230, y: 396, ml: 4.2, lens: [500, 150, 78] },
    soil: { x: 220, y: 396, lens: [480, 150, 80] },
    rot: { x: 240, y: 384, lens: [500, 130, 78], card: [130, 80] } };
  const GOLD = '#ffc94a', INK = '#10282f', DEEP = '#083f4b', PINK = '#c4126a';
  const STEEL = ['#5c7078', '#f2f7f7', '#9db0b6', '#465960'], WOOD = ['#a05c2f', '#7a411f', '#542a12'], POT = ['#e08a55', '#c4622f', '#8a3d18'];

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


  // ---------- the garden in the morning: painted once ----------
  function room(c, g) {
    const { w, h, top: D } = g;
    c.fillStyle = lin(c, 0, 0, 0, D, ['#bfe6f5', '#e4f6f0', '#fff3cf']); c.fillRect(0, 0, w, D);
    [[0.16, 46, 1], [0.62, 30, 0.8], [0.9, 78, 0.7]].forEach(([x, y, k]) => [[-26, 6, 14], [-8, -2, 19], [14, 3, 16], [30, 8, 11]].forEach(([a, b, r]) => disc(c, w * x + a * k, y + b * k, r * k, 'rgba(255,255,255,.75)')));
    const hedge = (y, r, fill) => { c.fillStyle = fill; c.fillRect(0, y, w, D - y); for (let x = 0; x <= w + r; x += r * 1.3) disc(c, x, y, r, fill); };
    hedge(D * 0.72, 22, '#a9d2a1'); hedge(D * 0.8, 17, '#7fbd86');
    const d = dice(5); for (let i = 0; i < w / 70; i++) { const x = 30 + i * 74 + d() * 18, y = D * 0.72 - 14 - d() * 26; if (x > w * 0.13 && x < w * 0.86) continue; line(c, [[x, D], [x, y]], '#4d8f4f', 4); oval(c, x - 9, y + 46, 10, 5, '#5fab63'); oval(c, x + 9, y + 60, 10, 5, '#5fab63'); for (let q = 0; q < 12; q++) at(c, x, y, q * TAU / 12, () => oval(c, 0, -15, 4.4, 8, q % 2 ? '#ffc94a' : '#f2a61b')); disc(c, x, y, 9, '#7a411f'); disc(c, x, y, 5, '#542a12'); }
    for (let x = 6; x < w; x += 26) { poly(c, [[x, D], [x, D - 52], [x + 8, D - 62], [x + 16, D - 52], [x + 16, D]], '#fffdf3'); c.fillStyle = 'rgba(13,92,107,.12)'; c.fillRect(x + 12, D - 52, 4, 52); }
    c.fillStyle = '#f2ead6'; c.fillRect(0, D - 42, w, 8); c.fillRect(0, D - 18, w, 8);
    c.fillStyle = 'rgba(3,22,28,.25)'; c.fillRect(0, D - 5, w, 5); c.fillStyle = lin(c, 0, D, 0, h, WOOD); c.fillRect(0, D, w, h - D); c.fillStyle = '#d79a63'; c.fillRect(0, D, w, 3.5);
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
  function card(c, [x, y], name, value) {   // a small slate with one number
    box(c, x - 58 + 3, y - 34 + 5, 116, 68, 12, 'rgba(60,26,8,.28)'); box(c, x - 58, y - 34, 116, 68, 12, '#a4652f'); box(c, x - 53, y - 29, 106, 58, 8, DEEP);
    c.font = '600 14px ' + SANS; c.fillStyle = '#d9efe9'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(name, x, y - 14, 98); text(c, value, x, y + 10, 28, GOLD);
  }
  const board = (c, x, y, w, h) => { box(c, x + 4, y + 6, w, h, 14, 'rgba(3,22,28,.18)'); box(c, x, y, w, h, 14, '#4f98a3'); box(c, x + 5, y + 5, w - 10, h - 10, 10, '#6fb3bb'); };   // glass is seen better before it
  // How much light there is: the picture gets darker, and in the sun it gets a glow
  const DIM = { dark: 0.72, cupboard: 0.72, shade: 0.34, shady: 0.34, window: 0.06, sunny: 0, sun: 0 };
  function gloom(c, g, light) {
    if (DIM[light]) { c.fillStyle = `rgba(4,20,32,${DIM[light]})`; c.fillRect(0, 0, g.w, g.h); }
    if (light === 'sun' || light === 'sunny') { glow(c, g.w * 0.5, 30, 120, ['rgba(255,240,170,.9)', 'rgba(255,225,120,.35)', 'rgba(255,225,120,0)']); disc(c, g.w * 0.5, 30, 20, GOLD); }
    if (light === 'window') { const x = g.w * 0.5 - 44; c.lineWidth = 6; c.strokeStyle = '#fffdf3'; c.strokeRect(x, 16, 88, 78); line(c, [[x + 44, 16], [x + 44, 94]], '#fffdf3', 4); line(c, [[x, 55], [x + 88, 55]], '#fffdf3', 4); }
  }
  const leaf = (c, x, y, turn, r, fill) => at(c, x, y, turn, () => { c.fillStyle = fill; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(r * 0.5, -r * 0.55, r, 0); c.quadraticCurveTo(r * 0.5, r * 0.55, 0, 0); c.fill(); line(c, [[0, 0], [r * 0.8, 0]], 'rgba(255,255,255,.4)', 1); });
  const grains = (c, x, y, w, h, kind, seed) => {   // soil in a box
    const S = { stones: ['#a9a49a', 11, ['#d0ccc2', '#8d877c', '#b9b3a6']], sand: ['#e8c787', 5, ['#f6e0ac', '#cfa65d', '#fff1c9']], loam: ['#6b4526', 6, ['#8a5c34', '#4a2d16', '#a5743f']], clay: ['#a5613f', 3, ['#b8734f', '#8f4f31', '#a96544']] }[kind], d = dice(seed);
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = S[0]; c.fillRect(x, y, w, h); const n = Math.round(w * h / (S[1] * S[1] * 1.6)); for (let i = 0; i < n; i++) oval(c, x + d() * w, y + d() * h, S[1] * (0.35 + d() * 0.35), S[1] * (0.3 + d() * 0.25), S[2][i % 3]); c.restore();
  };

  // The two halves of a bean on its stem. They feed the young plant and shrink.
  const halves = (c, x, y, k) => [-1, 1].forEach(s => at(c, x + s * 11 * k, y - 2 * k, s * -0.5, () => { oval(c, 0, 0, 12 * k, 7 * k, '#b9b56a'); oval(c, 0, -1.6 * k, 9.5 * k, 4.2 * k, '#e9e4ac'); }));

  // ---------- 1. a bean in the soil ----------
  function sprout(c, g, b, v, say) {
    const L = g.sprout, D = g.top, { x, y, w } = L, n = K.comesUp(b), p = Math.min(1, b.day / n), out = b.day >= n, dry = b.water === 'dry', X = x - w / 2, H = D - y, seed = y + 46;
    gloom(c, g, b.light);
    // a box with a glass front, so that the root can be seen
    box(c, X - 10, y - 14, w + 20, H + 14, 8, lin(c, 0, y, 0, D, POT)); grains(c, X, y, w, H - 10, 'loam', 4); if (dry) { c.fillStyle = 'rgba(240,215,170,.35)'; c.fillRect(X, y, w, H - 10); } c.fillStyle = 'rgba(200,240,250,.14)'; c.fillRect(X, y, w, H - 10); line(c, [[X + 12, y + 10], [X + 12, D - 24]], 'rgba(255,255,255,.35)', 3);
    // Root down, stem up. The stem is bent like a hook: it breaks the soil on the day that is counted and pulls the bean out after it.
    // Two days later it stands straight, and the two halves of the bean open below the first leaves.
    const late = b.day - n, deep = Math.max(0, p - 0.25) * 90 + (out ? Math.min(20, late * 3) : 0), up = !out ? Math.max(0, p - 0.4) * 70 : late < 2 ? 68 + late * 16 : Math.min(150, 94 + (late - 2) * 9), green = b.light === 'cupboard' ? '#d9dc7a' : '#5fae5a', T = seed - up, hook = late < 2 || !out;
    if (deep > 1) { c.strokeStyle = '#fff3d8'; c.lineWidth = 4; c.beginPath(); c.moveTo(x, seed); c.quadraticCurveTo(x - 6, seed + deep * 0.5, x + 3, Math.min(D - 14, seed + deep)); c.stroke(); if (deep > 30) [-1, 1].forEach(s => { c.lineWidth = 2; c.beginPath(); c.moveTo(x, seed + deep * 0.35); c.quadraticCurveTo(x + s * 14, seed + deep * 0.45, x + s * 24, seed + deep * 0.7); c.stroke(); }); }
    const bx = hook ? Math.min(16, up * 0.8) : 0, by = Math.min(seed, T + 22);
    if (up > 1) ['#e9efb0', green].forEach((fill, above) => {   // pale in the soil, green in the light
      c.save(); c.beginPath(); c.rect(X, above ? 0 : y, w, above ? y : H); c.clip(); c.strokeStyle = fill; c.lineWidth = 6; c.beginPath(); c.moveTo(x, seed);
      if (hook) { c.lineTo(x, T + bx / 2); c.arc(x + bx / 2, T + bx / 2, bx / 2, Math.PI, TAU); c.lineTo(x + bx, by); } else c.lineTo(x, T + 6);
      c.stroke(); c.restore();
    });
    if (hook) at(c, x + bx, by, 0.5, () => { const k = dry ? 1 : 1 + 0.35 * Math.min(1, p * 3); oval(c, 0, 0, 13 * k, 9 * k, '#8a1f3d'); oval(c, -3 * k, -3 * k, 5 * k, 2.4 * k, 'rgba(255,255,255,.4)'); });
    else { const r = Math.min(40, 14 + (late - 2) * 4); halves(c, x, seed - Math.min(up - 10, 84), Math.max(0.6, 1.15 - late * 0.05)); leaf(c, x, T + 8, -0.5, r, green); leaf(c, x, T + 8, Math.PI + 0.5, r, green); }
    // the thermometer and the calendar
    const tx = L.therm, t0 = D - 30, u = 4.6; box(c, tx - 13, t0 - 36 * u - 12, 26, 36 * u + 40, 12, '#fffdf3'); line(c, [[tx, t0], [tx, t0 - 35 * u]], '#d5e2e5', 6); line(c, [[tx, t0], [tx, t0 - b.warm * u]], PINK, 6); disc(c, tx, t0 + 4, 10, PINK); for (let q = 0; q <= 35; q += 5) line(c, [[tx + 5, t0 - q * u], [tx + (q % 10 ? 9 : 12), t0 - q * u]], INK, 1.2); label(c, b.warm + ' °C', tx, t0 - 36 * u - 22, GOLD, 80);
    card(c, L.card, say('nDay'), String(b.day));
  }

  // ---------- 2. a young bean in more or less light ----------
  const GREEN = { dark: '#dfe07e', shade: '#a5cf6e', window: '#58ab5c', sun: '#2f8a45' };
  function plant(c, cm, H, light) {   // its foot is at (0, 0) and its tip exactly `H` cm high
    const T = -H * cm, thin = { dark: 3, shade: 4, window: 5.5, sun: 7 }[light], size = { dark: 15, shade: 25, window: 34, sun: 38 }[light] * Math.min(1, 0.3 + H * 0.09), fill = GREEN[light], bend = light === 'dark' ? 10 : 3;
    c.strokeStyle = fill; c.lineWidth = thin; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(bend, T / 2, 0, T); c.stroke();
    halves(c, bend * 0.4, T * 0.24, Math.min(0.75, 0.3 + H * 0.05)); if (H > 5) for (let i = 0; i < 3; i++) { const y = T * (0.42 + 0.24 * i), q = bend * 0.5; [-1, 1].forEach(s => leaf(c, q, y, s > 0 ? -0.35 : Math.PI + 0.35, size * (1 - i * 0.12), fill)); }
    const e = H > 5 ? 0.5 : 1; leaf(c, 0, T + 7 * e, -0.6, size * e, fill); leaf(c, 0, T + 7 * e, Math.PI + 0.6, size * e, fill);
  }
  function grow(c, g, b, v, say) {
    const L = g.grow, D = g.top, now = b.on ? K.SMALL + (K.height(b, b.extra) - K.SMALL) * v.run : K.SMALL, { x, y } = L;
    gloom(c, g, b.light);
    const rx = x - 74, up = 30; box(c, rx - 3, y - up * L.cm, 24, up * L.cm, 3, '#ffedb8'); for (let q = 0; q <= up; q++) { line(c, [[rx + 21, y - q * L.cm], [rx + (q % 5 ? 14 : 9), y - q * L.cm]], INK, q % 5 ? 0.8 : 1.6); if (q % 10 === 0) text(c, String(q), rx + 3, y - q * L.cm + (q === up ? 6 : q ? 0 : -6), 11, INK); }
    c.setLineDash([5, 4]); line(c, [[rx + 21, y - now * L.cm], [x + 6, y - now * L.cm]], PINK, 1.8); c.setLineDash([]);
    poly(c, [[x - 48, y - 4], [x + 48, y - 4], [x + 36, D + 2], [x - 36, D + 2]], lin(c, x - 40, 0, x + 40, 0, POT)); box(c, x - 53, y - 10, 106, 15, 5, POT[0]); oval(c, x, y - 2, 46, 5, '#4a2d16');
    at(c, x, y, 0, () => plant(c, L.cm, now, b.on ? b.light : 'window')); if (b.water === 'little') [-16, 6, 24].forEach(q => line(c, [[x + q - 6, y - 2], [x + q, y - 4], [x + q + 5, y - 1]], '#a5743f', 1.6));
    lens(c, L.lens, now, { low: 0, high: 30, unit: 'cm', name: say('nHeight') });
  }

  // ---------- 3. a twig in a measuring glass ----------
  function drink(c, g, b, v, say) {
    const L = g.drink, D = g.top, gone = b.on ? K.drunk(b, b.extra) * v.run : 0, { x, y } = L, W = 34, full = 40, lev = q => y - 8 - q * L.ml, top = lev(50);
    gloom(c, g, b.place);
    if (b.wind === 'windy') [[40, 0.1], [92, 0.4], [150, 0.2]].forEach(([Y, q], i) => { c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 3; c.beginPath(); const X = g.w * q; c.moveTo(X, Y); c.bezierCurveTo(X + 60, Y - 14, X + 90, Y + 14, X + 150, Y); c.stroke(); });
    board(c, x - 78, top - 14, 156, D - top + 10);
    // the twig: its leaves stand in pairs
    const tip = top - 46 - b.leaves * 9; line(c, [[x - 4, y - 30], [x + 2, tip]], '#6d4a2b', 5); for (let i = 0; i < b.leaves; i++) { const s = i % 2 ? 1 : -1, Y = top - 22 - Math.floor(i / 2) * 28; leaf(c, x, Y, s > 0 ? -0.4 : Math.PI + 0.4, 50, i % 4 < 2 ? '#3f9a4d' : '#57b05f'); }
    c.fillStyle = 'rgba(150,222,250,.75)'; c.fillRect(x - W + 3, lev(full - gone), 2 * W - 6, y - 8 - lev(full - gone)); c.fillStyle = 'rgba(255,201,74,.9)'; c.fillRect(x - W + 3, lev(full - gone) - 3, 2 * W - 6, 4);
    c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.95)'; c.beginPath(); c.moveTo(x - W, top - 8); c.lineTo(x - W, y - 6); c.lineTo(x + W, y - 6); c.lineTo(x + W, top - 8); c.stroke(); box(c, x - W - 12, y - 7, 2 * W + 24, 9, 4, '#d9eef2');
    for (let q = 0; q <= 50; q++) line(c, [[x + W - 2, lev(q)], [x + W - (q % 10 ? q % 5 ? 7 : 11 : 17), lev(q)]], INK, q % 5 ? 0.7 : 1.4);
    c.setLineDash([5, 4]); line(c, [[x - W - 22, lev(full)], [x + W + 8, lev(full)]], PINK, 2); c.setLineDash([]); poly(c, [[x - W - 32, lev(full) - 7], [x - W - 32, lev(full) + 7], [x - W - 20, lev(full)]], PINK);
    lens(c, L.lens, gone, { low: 0, high: 25, unit: 'mL', name: say('nGone') });
  }

  // ---------- 4. water runs through soil ----------
  function soil(c, g, b, v, say) {
    const L = g.soil, D = g.top, { x, y } = L, W = 46, tube = 74, foot = 268, h = b.deep * 7, all = b.pour, end = K.through(b, b.extra), ran = b.on ? end * v.run : 0, on = b.on ? all * (1 - v.run) : 0, jar = q => y - 8 - q * 0.36;
    board(c, x - 72, tube - 12, 172, D - tube + 8);
    // the tube on its stand
    box(c, x - W - 40, tube - 20, 8, D - tube + 18, 3, lin(c, x - W - 40, 0, x - W - 32, 0, STEEL)); box(c, x - W - 36, foot - 40, 40, 7, 3, STEEL[3]); box(c, x - W - 60, D - 7, 60, 10, 4, INK);
    grains(c, x - W + 3, foot - h, 2 * W - 6, h, b.soil, 8); if (b.on) { c.fillStyle = `rgba(20,70,110,${0.22 * Math.min(1, v.run * 2)})`; c.fillRect(x - W + 3, foot - h, 2 * W - 6, h); }
    if (on > 1) { c.fillStyle = 'rgba(90,180,225,.75)'; c.fillRect(x - W + 3, foot - h - on * 0.2, 2 * W - 6, on * 0.2); }
    c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.95)'; c.beginPath(); c.moveTo(x - W, tube); c.lineTo(x - W, foot); c.lineTo(x - 8, foot + 16); c.lineTo(x - 8, foot + 24); c.moveTo(x + W, tube); c.lineTo(x + W, foot); c.lineTo(x + 8, foot + 16); c.lineTo(x + 8, foot + 24); c.stroke(); box(c, x - W + 2, foot - 2, 2 * W - 4, 5, 2, '#fffdf3');
    if (b.on && v.run < 1) line(c, [[x, foot + 22], [x, jar(ran)]], 'rgba(90,180,225,.8)', 3);
    line(c, [[x + W + 10, foot - h], [x + W + 10, foot]], INK, 1.6); [foot - h, foot].forEach(Y => line(c, [[x + W + 5, Y], [x + W + 15, Y]], INK, 1.6)); label(c, b.deep + ' cm', x + W + 38, foot - h / 2, '#ffedb8', 60);
    // the jar below
    c.fillStyle = b.soil === 'clay' || b.soil === 'loam' ? 'rgba(196,186,140,.85)' : 'rgba(150,222,250,.85)'; c.fillRect(x - 40, jar(ran), 80, y - 8 - jar(ran)); c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.95)'; c.beginPath(); c.moveTo(x - 43, jar(300) - 8); c.lineTo(x - 43, y - 6); c.lineTo(x + 43, y - 6); c.lineTo(x + 43, jar(300) - 8); c.stroke();
    for (let q = 0; q <= 300; q += 10) line(c, [[x + 41, jar(q)], [x + 41 - (q % 100 ? q % 50 ? 6 : 11 : 16), jar(q)]], INK, q % 50 ? 0.7 : 1.4);
    lens(c, L.lens, ran, { low: 0, high: 300, unit: 'mL', name: say('nThrough'), by: 10 });
  }

  // ---------- 5. what rots in the soil ----------
  // One thing on the scale. `part` is what is left of it (1 to 0): it gets smaller and browner.
  function stuff(c, id, part) {
    const k = Math.sqrt(part), brown = 1 - part; c.save(); c.scale(k, k);
    if (id === 'peel') { const f = brown > 0.3 ? '#6d4a1f' : '#ffd23e', e = brown > 0.3 ? '#4a2d16' : '#e0a800'; [-1, 0, 1].forEach(s => { c.fillStyle = s ? f : e; c.beginPath(); c.moveTo(s * 4 - 7, -48); c.bezierCurveTo(s * 30 - 12, -44, s * 58 - 12, -20, s * 56, 0); c.bezierCurveTo(s * 34, -8, s * 14, -26, s * 4 + 7, -46); c.fill(); }); box(c, -6, -60, 12, 15, 4, '#7a5a1a'); }
    if (id === 'leaf') { const f = brown > 0.3 ? ['#6b4526', '#7d5530', '#55361c'] : ['#e07a2f', '#d9a63a', '#b8472a']; [[-26, -8, 0.4], [14, -6, -0.3], [-8, -20, 1.1], [24, -22, 2.4], [-24, -26, 2.8], [2, -36, -1.2]].forEach(([x, y, a], i) => leaf(c, x, y, a, 40, f[i % 3])); }
    if (id === 'paper') { const f = brown > 0.2 ? '#b8a27a' : '#f4f1e6'; poly(c, [[-50, 0], [50, 0], [44, -26], [-42, -30]], f); poly(c, [[-42, -30], [44, -26], [40, -40], [-36, -46]], brown > 0.2 ? '#a08a62' : '#dfdaca'); for (let q = 0; q < 4; q++) line(c, [[-38 + q, -6 - q * 5.4], [36, -5 - q * 5]], 'rgba(16,40,47,.55)', 2); }
    if (id === 'bag') { c.fillStyle = 'rgba(120,190,235,.85)'; c.beginPath(); c.moveTo(-40, 0); c.bezierCurveTo(-50, -30, -34, -44, -24, -48); c.lineTo(24, -48); c.bezierCurveTo(34, -44, 50, -30, 40, 0); c.fill(); c.strokeStyle = 'rgba(80,150,200,.95)'; c.lineWidth = 4; [-1, 1].forEach(s => { c.beginPath(); c.arc(s * 13, -48, 9, Math.PI, TAU); c.stroke(); }); line(c, [[-20, -38], [-24, -8]], 'rgba(255,255,255,.7)', 3); line(c, [[10, -40], [16, -12]], 'rgba(255,255,255,.5)', 2); }
    c.restore();
  }
  function rot(c, g, b, v, say) {
    const L = g.rot, D = g.top, { x, y } = L, end = b.on ? K.left(b, b.extra) : 100, now = 100 - (100 - end) * v.run;
    if (b.air === 'cold') { const d = dice(3); for (let i = 0; i < 46; i++) disc(c, d() * g.w, d() * D, 1.8, 'rgba(255,255,255,.95)'); }
    // a crate of soil behind the scale, with worms while the thing lies in it
    const X = x - 104, Y = y - 24; grains(c, X, Y - 16, 208, D - Y + 16, 'loam', 9); if (b.water === 'dry') { c.fillStyle = 'rgba(240,215,170,.4)'; c.fillRect(X, Y - 16, 208, D - Y + 16); }
    if (b.on && b.water === 'damp') [[-92, 10, 0], [66, 2, 1], [70, 30, 2]].forEach(([a, e, i]) => { c.strokeStyle = '#e58a9a'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + a, Y + e); c.bezierCurveTo(x + a + 8, Y + e - 9, x + a + 14, Y + e + 9, x + a + 24, Y + e); c.stroke(); c.lineCap = 'butt'; });
    [X - 6, X + 206].forEach(q => box(c, q, Y - 26, 8, D - Y + 26, 2, WOOD[0])); box(c, X - 6, D - 16, 220, 16, 3, WOOD[0]);
    // the scale
    box(c, x - 60, y - 34, 120, D - y + 36, 10, lin(c, 0, y - 34, 0, D, ['#2f8ea0', '#0d5c6b'])); disc(c, x, y - 8, 21, '#083f4b'); disc(c, x, y - 8, 18, '#fffdf3'); at(c, x, y - 8, now / 100 * 5 - 2.5, () => poly(c, [[-2, 4], [2, 4], [0, -15]], PINK)); disc(c, x, y - 8, 3, INK); line(c, [[x, y - 34], [x, y - 44]], '#465960', 10); oval(c, x, y - 44, 78, 8, '#9db0b6'); oval(c, x, y - 47, 78, 8, '#f2f7f7');
    at(c, x, y - 48, 0, () => stuff(c, b.stuff, now / 100));
    card(c, L.card, say('nWeek'), String(b.on ? Math.round(8 * v.run) : 0));
    lens(c, L.lens, now, { low: 0, high: 100, unit: 'g', name: say('nScale') });
  }

  // ---------- small pictures on the buttons ----------
  const SMALL = {
    sprout(c) { box(c, 6, 32, 46, 28, 4, '#6b4526'); line(c, [[29, 46], [27, 58]], '#fff3d8', 3); line(c, [[29, 48], [29, 10]], '#5fae5a', 4); halves(c, 29, 25, 0.8); leaf(c, 29, 11, -0.5, 17, '#5fae5a'); leaf(c, 29, 11, Math.PI + 0.5, 17, '#5fae5a'); },
    grow(c) { [[14, 'dark', 1.75], [42, 'sun', 1]].forEach(([x, l, k]) => { box(c, x - 9, 48, 18, 13, 3, POT[1]); at(c, x, 48, 0, () => { c.scale(0.55, 0.55); plant(c, 1, 42 * k, l); }); }); },
    drink(c) { box(c, 19, 34, 20, 27, 3, 'rgba(120,200,230,.9)'); line(c, [[29, 56], [30, 8]], '#6d4a2b', 3); [[14, 0], [22, 1], [28, 0], [16, 1]].forEach(([y, s], i) => leaf(c, 30, 10 + i * 6, s ? -0.4 : Math.PI + 0.4, 18, i % 2 ? '#57b05f' : '#3f9a4d')); },
    soil(c) { grains(c, 15, 18, 28, 20, 'loam', 8); c.fillStyle = 'rgba(90,180,225,.9)'; c.fillRect(15, 7, 28, 11); poly(c, [[15, 38], [43, 38], [31, 46], [27, 46]], '#d9eef2'); [48, 55].forEach((y, i) => disc(c, 29, y, 3.4, '#5ab4e1')); },
    rot(c) { grains(c, 5, 34, 48, 26, 'loam', 9); at(c, 29, 46, 0, () => { c.scale(0.55, 0.55); stuff(c, 'peel', 1); }); }
  };
  function thumb(c, w, h, kind, id) {
    if (kind === 'act') { c.save(); c.scale(w / 58, h / 66); SMALL[id](c); c.restore(); return; }
    if (kind === 'soil') { c.save(); c.beginPath(); c.roundRect(4, 3, w - 8, h - 6, 8); c.clip(); grains(c, 0, 0, w, h, id, 6); c.restore(); return; }
    if (kind === 'stuff') { at(c, w / 2, h - 4, 0, () => { const k = (h - 6) / (id === 'peel' ? 62 : 58); c.scale(k, k); stuff(c, id, 1); }); return; }
    // how much light: the darker the sky, the darker the place
    const sky = { dark: '#0b2230', cupboard: '#0b2230', shade: '#6f93a0', window: '#bfe6f5', sun: '#ffe08a' }[id]; box(c, 3, 2, w - 6, h - 4, 8, sky); if (id === 'dark' || id === 'cupboard') { disc(c, w / 2 + 4, h / 2, 11, '#d9e2c8'); disc(c, w / 2 + 9, h / 2 - 3, 10, sky); } else { for (let i = 0; i < 8; i++) at(c, w / 2, h / 2, i * TAU / 8, () => box(c, 13, -1.5, id === 'sun' ? 9 : 5, 3, 1.5, id === 'shade' ? '#e6d9a4' : '#f2a61b')); disc(c, w / 2, h / 2, 10, id === 'shade' ? '#e6d9a4' : '#f2a61b'); }
    if (id === 'window') { c.lineWidth = 3; c.strokeStyle = '#fffdf3'; c.strokeRect(w / 2 - 24, 5, 48, h - 10); line(c, [[w / 2, 5], [w / 2, h - 5]], '#fffdf3', 2); }
  }

  const DRAW = { sprout, grow, drink, soil, rot };
  const bench = (c, g, id, b, v, say) => DRAW[id](c, g, b, v, say);
  root.GardenDraw = { TALL, WIDE, INK, room, bench, thumb, line, text, box, disc };
})(window);
