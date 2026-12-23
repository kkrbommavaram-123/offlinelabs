/* Kitchen lab pictures: the kitchen, the five benches, their instruments and the small pictures on the buttons.
   Knows nothing about controls. Sizes are in scene units: 390 x 500 on a phone and 650 x 480 on a wide screen. */
(function (root) {
  const K = root.KitchenKernel, E = root.KitchenPracticals, TAU = Math.PI * 2;
  const NUM = '"OL Barlow", "Segoe UI", Roboto, sans-serif', SANS = '-apple-system, "Segoe UI", Roboto, "Noto Sans", sans-serif';
  const TALL = { w: 390, h: 500, top: 424, name: 'tall',
    filter: { funnel: [92, 250], tube: [199, 402], cm: 5.4, eye: [318, 128, 58], lens: [318, 306, 58] },
    sort: { bowl: [96, 196], plank: 206, funnel: [96, 268], dish: [282, 330], dial: [286, 142, 66], heap: [186, 196] },
    wire: { lamp: [104, 150], dial: [272, 150, 92], cells: [104, 352], gap: [280, 352] },
    colour: { bowl: [195, 142], strips: [[74, 214], [195, 214], [316, 214]], size: [62, 168] },
    heat: { pot: [128, 372], lens: [306, 150, 66], clock: [306, 330], deg: 2.05 } };
  const WIDE = { w: 650, h: 480, top: 408, name: 'wide',
    filter: { funnel: [140, 224], tube: [322, 386], cm: 5.4, eye: [452, 142, 84], lens: [552, 312, 76] },
    sort: { bowl: [92, 398], plank: 0, funnel: [288, 224], dish: [410, 314], dial: [556, 262, 78], heap: [184, 398] },
    wire: { lamp: [150, 172], dial: [468, 168, 124], cells: [150, 352], gap: [440, 352] },
    colour: { bowl: [128, 352], strips: [[290, 116], [416, 116], [542, 116]], size: [82, 232] },
    heat: { pot: [196, 356], lens: [430, 164, 92], clock: [556, 336], deg: 2.05 } };
  const CLEAR = '#5fc6de', WARM = '#ff5fa2', GOLD = '#ffc94a', INK = '#10282f', DEEP = '#083f4b';
  const STEEL = ['#5c7078', '#f2f7f7', '#9db0b6', '#465960'], WOOD = ['#a05c2f', '#7a411f', '#542a12'];

  // ---------- brush helpers ----------
  function lin(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; }
  function box(c, x, y, w, h, r, fill) { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
  function disc(c, x, y, r, fill) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function oval(c, x, y, rx, ry, fill) { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); }
  function line(c, pts, color, width) { c.strokeStyle = color; c.lineWidth = width; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.stroke(); }
  function poly(c, pts, fill) { c.fillStyle = fill; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.closePath(); c.fill(); }
  function text(c, s, x, y, size, color, align, font) { c.font = '600 ' + size + 'px ' + (font || NUM); c.fillStyle = color; c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); }
  function label(c, s, x, y, color = GOLD, most = 150) { c.font = '600 13px ' + SANS; const w = Math.min(most, c.measureText(s).width + 18); box(c, x - w / 2, y - 11, w, 22, 11, color); c.fillStyle = DEEP; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y + 1, w - 10); }
  const shade = (c, x, y, rx) => oval(c, x + 5, y + 1, rx, 6, 'rgba(50,20,0,.28)');
  const mix = (a, b, f) => a.map((v, i) => Math.round(v + (b[i] - v) * f)), rgb = (a, o = 1) => `rgba(${a.join(',')},${o})`;
  const dice = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // ---------- the kitchen: painted once ----------
  function room(c, g) {
    const { w, h, top: D } = g, dado = Math.round(D * 0.6);
    c.fillStyle = lin(c, 0, 0, w, dado, ['#fff0c0', '#ffe19a', '#ffd06a']); c.fillRect(0, 0, w, dado);
    // morning light through the window
    c.save(); c.beginPath(); c.rect(0, 0, w, D); c.clip(); c.globalAlpha = 0.34;
    [[0.1, 0.24], [0.3, 0.44]].forEach(([a, b]) => poly(c, [[w * a, 0], [w * b, 0], [w * (b + 0.34), D], [w * (a + 0.34), D]], '#fffbe8')); c.restore();
    // glazed tiles, some with a painted lotus
    const s = 37; c.fillStyle = '#0c5563'; c.fillRect(0, dado, w, D - dado);
    for (let r = 0, y = dado + 7; y < D; y += s, r++) for (let i = 0, x = -((r % 2) * s) / 2; x < w; x += s, i++) {
      box(c, x + 1, y + 1, s - 2, s - 2, 2.5, lin(c, x, y, x + s, y + s, ['#1a8092', '#136a7a', '#0f5b6a']));
      c.fillStyle = 'rgba(255,255,255,.10)'; c.fillRect(x + 4, y + 4, s - 12, 2);
      if ((i + r * 2) % 4 === 1) { const X = x + s / 2, Y = y + s / 2; for (let k = 0; k < 8; k++) { c.save(); c.translate(X, Y); c.rotate(k * TAU / 8); oval(c, 0, -7, 2.4, 6, 'rgba(255,214,112,.5)'); c.restore(); } disc(c, X, Y, 2.6, 'rgba(255,95,162,.7)'); }
    }
    c.fillStyle = lin(c, 0, dado, 0, dado + 8, ['#ffe9b0', '#c98a2e']); c.fillRect(0, dado, w, 7);
    // a shelf of steel tins
    const S = 50; c.fillStyle = 'rgba(120,60,0,.16)'; c.fillRect(0, S + 8, w, 9);
    for (let i = 0, x = 12; x < w - 20; i++) { const q = [30, 24, 34, 20, 28][i % 5], H = [34, 28, 38, 22, 31][i % 5]; tin(c, x, S - H, q, H, i); x += q + [9, 14, 8, 22, 11][i % 5]; }
    c.fillStyle = lin(c, 0, S, 0, S + 9, ['#c98a55', '#8a4c24']); c.fillRect(0, S, w, 9);
    // the counter
    c.fillStyle = 'rgba(3,22,28,.30)'; c.fillRect(0, D - 5, w, 5);
    c.fillStyle = lin(c, 0, D, 0, h, WOOD); c.fillRect(0, D, w, h - D); c.fillStyle = '#d79a63'; c.fillRect(0, D, w, 3.5);
    c.strokeStyle = 'rgba(30,10,0,.22)'; c.lineWidth = 1;
    for (let q = D + 11; q < h; q += 9) { c.beginPath(); c.moveTo(0, q); for (let p = 0; p <= w; p += 65) c.quadraticCurveTo(p + 32, q + Math.sin(p * 0.02 + q) * 3, p + 65, q + Math.sin(p * 0.013 + q * 2) * 2); c.stroke(); }
  }
  function tin(c, x, y, w, h, i) {
    box(c, x, y + 5, w, h - 5, 3, lin(c, x, 0, x + w, 0, STEEL)); box(c, x - 1.5, y, w + 3, 8, 3, lin(c, x, 0, x + w, 0, STEEL)); disc(c, x + w / 2, y - 2, 2.4, '#7d9198');
    if (i % 2) box(c, x + 4, y + h * 0.45, w - 8, h * 0.32, 2, ['#c4126a', '#0d5c6b', '#ffc94a'][i % 3]);
  }

  // ---------- glass, flame, lenses and dials ----------
  // A glass with its foot at y. `full` is the height of the water.
  function glass(c, x, y, w, h, full, color, back, line) {   // back: no outline; line: only the outline
    const l = x - w / 2;
    if (!line) { c.fillStyle = 'rgba(225,246,248,.30)'; c.beginPath(); c.roundRect(l, y - h, w, h, [2, 2, 9, 9]); c.fill(); }
    if (full > 0.5) { c.fillStyle = color; c.beginPath(); c.roundRect(l + 2.5, y - 2.5 - full, w - 5, full, [0, 0, 7, 7]); c.fill(); oval(c, x, y - 2.5 - full, w / 2 - 2.5, 3.4, color); oval(c, x, y - 2.5 - full, w / 2 - 2.5, 3.4, 'rgba(255,255,255,.28)'); }
    if (back) return;
    c.strokeStyle = 'rgba(45,90,100,.85)'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(l - 3, y - h); c.quadraticCurveTo(l, y - h, l, y - h + 5); c.lineTo(l, y - 9); c.quadraticCurveTo(l, y, l + 9, y); c.lineTo(l + w - 9, y); c.quadraticCurveTo(l + w, y, l + w, y - 9); c.lineTo(l + w, y - h + 4); c.quadraticCurveTo(l + w, y - h, l + w + 4, y - h); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(l + 6, y - h + 8, 3.4, h - 22);
  }
  function flame(c, x, y, size, time) {
    if (size <= 0) return;
    for (let i = -2; i <= 2; i++) { const X = x + i * 11, H = (17 + 21 * size) * (1 - Math.abs(i) * 0.13) + Math.sin(time * 11 + i * 2) * 2, W = 6; [['rgba(70,150,255,.85)', 1], ['rgba(170,225,255,.95)', 0.55]].forEach(([col, q]) => { c.fillStyle = col; c.beginPath(); c.moveTo(X - W * q, y); c.quadraticCurveTo(X - W * q * 1.3, y - H * q * 0.55, X, y - H * q); c.quadraticCurveTo(X + W * q * 1.3, y - H * q * 0.55, X + W * q, y); c.fill(); }); }
  }
  function stove(c, x, D, size, time, up) {   // the pan rests on bars `up` above the counter
    shade(c, x, D + 8, 66); box(c, x - 58, D - 16, 116, 24, 7, lin(c, 0, D - 16, 0, D + 8, ['#46606a', '#1c2f36'])); box(c, x - 34, D - 24, 68, 10, 4, lin(c, 0, D - 24, 0, D - 14, ['#c99a3a', '#7a5208'])); disc(c, x + 44, D - 3, 6.5, '#c4126a'); c.fillStyle = '#fff'; c.save(); c.translate(x + 44, D - 3); c.rotate(size * 2.4); c.fillRect(-1, -6, 2, 6); c.restore();
    flame(c, x, D - 23, size, time);
    [-1, 1].forEach(e => line(c, [[x + e * 52, D - 14], [x + e * 52, D - up]], '#2a3d44', 5)); line(c, [[x - 58, D - up + 2], [x + 58, D - up + 2]], '#2a3d44', 5);
  }
  // A magnifier on an upright scale, for the water tube and the thermometer
  function lens(c, [x, y, r], value, { u, low, high, major, unit, fill, name, color }) {
    const Y = v => y - (v - value) * u, wall = x - r * 0.12;
    disc(c, x + 4, y + 6, r + 4, 'rgba(60,26,8,.32)');
    c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); c.fillStyle = '#fffdf3'; c.fillRect(x - r, y - r, 2 * r, 2 * r);
    c.fillStyle = '#e4eff0'; c.fillRect(x - r, y - r, r * 0.88, 2 * r); c.fillStyle = fill; c.fillRect(x - r, y, r * 0.88 - 3, r); c.fillStyle = '#8fb0b6'; c.fillRect(wall - 3, y - r, 3, 2 * r);
    for (let v = Math.max(low, Math.ceil(value - r / u)); v <= Math.min(high, value + r / u); v++) { const big = v % major === 0, mid = v % 5 === 0; line(c, [[wall, Y(v)], [wall + r * (big ? 0.3 : mid ? 0.25 : 0.16), Y(v)]], INK, big ? 2.4 : 1.3); if (big && Math.abs(v - value) * u < r * 0.8) text(c, String(v), wall + r * 0.54, Y(v), r * 0.27, INK); }
    line(c, [[x - r, y], [wall + r * 0.3, y]], '#c4126a', 2); c.restore();
    c.lineWidth = 7; c.strokeStyle = color; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); c.lineWidth = 1.6; c.strokeStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.arc(x, y, r + 1.6, Math.PI * 1.05, Math.PI * 1.45); c.stroke();
    label(c, name, x, y + r + 1, color, 2 * r + 14); text(c, unit, x - r * 0.5, y - r * 0.42, r * 0.24, '#46606a');
  }

  // ---------- 1. muddy water ----------
  const waterRGB = ntu => { const f = 1 - Math.exp(-ntu / 120); return f < 0.3 ? mix([190, 228, 236], [222, 200, 150], f / 0.3) : mix([222, 200, 150], [139, 94, 48], (f - 0.3) / 0.7); };
  function filterStuff(c, x, y, id, w) {   // what sits in the funnel; (x, y) is the middle of its mouth and w its width
    const H = w * 0.62;
    if (id === 'none') return;
    c.save(); c.beginPath(); c.moveTo(x - w / 2, y); c.lineTo(x + w / 2, y); c.lineTo(x + 5, y + H); c.lineTo(x - 5, y + H); c.closePath(); c.clip();
    if (id === 'paper') { c.fillStyle = lin(c, x - w / 2, 0, x + w / 2, 0, ['#e9e4d6', '#ffffff', '#d9d3c0']); c.fillRect(x - w, y - 4, 2 * w, H); line(c, [[x, y], [x, y + H]], 'rgba(120,110,80,.4)', 1.4); }
    if (id === 'cloth') { c.fillStyle = '#d8447f'; c.fillRect(x - w, y, 2 * w, H); for (let q = -w; q < w; q += 9) { c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(x + q, y, 3, H); c.fillStyle = 'rgba(255,220,120,.55)'; c.fillRect(x - w, y + q + w, 2 * w, 3); } }
    if (id === 'cotton') { const d = dice(7); for (let i = 0; i < 60; i++) disc(c, x + (d() - 0.5) * w, y + 6 + d() * H, w * 0.08 + d() * w * 0.07, i % 3 ? '#ffffff' : '#d3dde1'); }
    if (id === 'sand') { c.fillStyle = '#e3b566'; c.fillRect(x - w, y + 3, 2 * w, H * 0.5); const d = dice(11); for (let i = 0; i < 90; i++) disc(c, x + (d() - 0.5) * w, y + 4 + d() * H * 0.45, 0.9, i % 2 ? '#a87526' : '#fff0c4'); for (let i = 0; i < 26; i++) disc(c, x + (d() - 0.5) * w * 0.55, y + H * 0.56 + d() * H * 0.4, w * 0.055, ['#8da0a6', '#6e8087', '#b3c1c5'][i % 3]); }
    c.restore();
  }
  function funnel(c, x, y, id, w) {
    const H = w * 0.62; filterStuff(c, x, y + 3, id, w - 6);
    c.fillStyle = 'rgba(225,246,248,.28)'; c.beginPath(); c.moveTo(x - w / 2, y); c.lineTo(x + w / 2, y); c.lineTo(x + 6, y + H); c.lineTo(x + 5, y + H + 26); c.lineTo(x - 5, y + H + 22); c.lineTo(x - 6, y + H); c.closePath(); c.fill(); c.strokeStyle = 'rgba(45,90,100,.85)'; c.lineWidth = 2.2; c.stroke(); oval(c, x, y, w / 2, 4.5, 'rgba(255,255,255,.35)');
  }
  function clamp(c, x, y, w, D) { const X = x - w / 2 - 14; box(c, X - 3, y - 40, 6, D - y + 40, 3, lin(c, X - 3, 0, X + 3, 0, STEEL)); box(c, X - 20, D - 4, 64, 10, 4, '#26343a'); box(c, X, y + 8, w * 0.36, 6, 3, lin(c, 0, y + 8, 0, y + 14, STEEL)); box(c, X - 7, y + 3, 14, 16, 4, '#c4126a'); }
  const JAR = { w: 66, h: 84, in: 61, deep: 81.5 };   // the glass, and the room for water inside it
  function jar(c, x, y, b, { raw, flow, up, back, end }) {   // the jar of muddy water over a funnel whose mouth is at (x, y)
    const soft = q => q * q * (3 - 2 * q), start = 22 + 22 * b.cups, h = start * (1 - 0.92 * flow), spill = K.spillAngle(h, JAR.in, JAR.deep);
    const angle = spill * soft(up) * (1 - soft(back)), sin = Math.sin(angle), cos = Math.cos(angle), turn = ([X, Y]) => [X * cos + Y * sin, Y * cos - X * sin];
    // while it pours, the lip stays over the funnel and is high enough for the jar to clear the rim
    const lip = turn([-JAR.in / 2, -JAR.deep - 2.5]), held = soft(up) * (1 - soft(back)), over = [x - 19 - lip[0], y - 12 - JAR.h * cos - lip[1]], ox = (x - 4) * (1 - held) + over[0] * held, oy = (y - 26) * (1 - held) + over[1] * held;
    const water = K.lying(h, JAR.in, JAR.deep, angle).map(([X, Y]) => [X - 2.5 * sin, Y - 2.5 * cos]), inside = [[-1, 0], [1, 0], [1, -1], [-1, -1]].map(([i, j]) => turn([i * JAR.in / 2, j * JAR.deep - 2.5]));
    c.save(); c.translate(ox, oy);
    c.save(); c.rotate(-angle); c.fillStyle = 'rgba(225,246,248,.30)'; c.beginPath(); c.roundRect(-JAR.w / 2, -JAR.h, JAR.w, JAR.h, [2, 2, 9, 9]); c.fill(); c.beginPath(); c.roundRect(-JAR.in / 2, -JAR.h, JAR.in, JAR.deep, [0, 0, 7, 7]); c.restore();
    c.save(); c.clip(); poly(c, water, rgb(raw));
    const top = Math.min(...water.map(q => q[1])), edge = water.filter(q => q[1] < top + 0.01).map(q => q[0]), l = Math.min(...edge), r = Math.max(...edge);
    c.beginPath(); water.forEach(q => c.lineTo(q[0], q[1])); c.closePath(); c.clip();
    const d = dice(5), lie = angle / (Math.PI / 2); for (let i = 0; i < 12 * b.mud; i++) { const u = d(), v = d() * (1 - u); disc(c, ...turn([-28 + u * (55 - 49 * lie), -4.5 - v * (6 + 54 * lie)]), 1.5, '#5d3a18'); }
    c.restore();
    c.save(); poly(c, inside, 'rgba(0,0,0,0)'); c.clip(); oval(c, (l + r) / 2, top, (r - l) / 2, Math.min(3.4, (r - l) / 8), rgb(mix(raw, [255, 255, 255], 0.28))); c.restore();
    c.rotate(-angle); glass(c, 0, 0, JAR.w, JAR.h, 0, '', false, true); c.restore();
    if (flow > 0 && flow < 1) {   // over the lip, then down into the funnel
      const X = ox + lip[0], Y = oy + lip[1], out = turn([-5.5, 0]), low = Y + (end - Y) * Math.min(1, flow * 14);
      c.strokeStyle = rgb(raw); c.lineWidth = 5 * Math.min(1, (1 - flow) * 8 + 0.3); c.lineJoin = 'round'; c.beginPath(); c.moveTo(X + 2, Y + 1); c.quadraticCurveTo(X + out[0] - 3, Y + out[1] - 2, X + out[0] - 4, Math.min(low, Y + out[1] + 12)); c.lineTo(X + out[0] - 4, low); c.stroke();
    }
  }
  function filter(c, g, b, v, say) {
    const L = g.filter, D = g.top, [x, y] = L.funnel, raw = waterRGB(K.cloudiness({ filter: 'none', mud: b.mud, cups: b.cups }, b.soil)), ntu = E.ntu(b), clean = waterRGB(ntu), p = v.p == null ? (b.ran ? 1 : 0) : v.p;
    // The jar is tipped until the water reaches its lip, tipped further as it empties, then put back. The water in the funnel and below it follows.
    const part = (from, to) => Math.max(0, Math.min(1, (p - from) / (to - from))), flow = part(0.22, 0.74), through = part(0.3, 1), full = Math.min(1, flow * 5) * (1 - part(0.6, 0.98));
    const pool = y + 9 + 42 * (1 - full), half = 48 - (pool - y) * 0.7, got = (24 + 20 * b.cups) * through * (b.level > 0 ? Math.max(0.25, 1 - b.level / 90) : 1);
    clamp(c, x, y, 104, D); shade(c, x, D + 4, 50); glass(c, x, D + 4, 92, 96, got, rgb(clean, 0.93));
    if (through > 0 && p < 1) box(c, x - 2, y + 78, 4, D - got - y - 76, 2, rgb(clean));
    if (full > 0) poly(c, [[x - half, pool], [x + half, pool], [x + 4, y + 62], [x - 4, y + 62]], rgb(raw, 0.9));
    if (p >= 1 && b.filter !== 'none') { oval(c, x, y + 26, 22, 4.5, 'rgba(110,68,28,.85)'); }
    funnel(c, x, y, b.filter, 104);
    jar(c, x, y, b, { raw, flow, up: part(0, 0.22), back: part(0.74, 1), end: b.filter === 'none' ? Math.min(pool + 2, y + 36) : y + 14 });
    // the cloudiness tube
    const [tx, foot] = L.tube, H = 60 * L.cm, W = 34, lv = b.level * L.cm;
    shade(c, tx, D + 4, 38); box(c, tx - 30, foot + 2, 60, D - foot + 4, 5, lin(c, tx - 30, 0, tx + 30, 0, ['#0d5c6b', '#2f8ea0', '#083f4b'])); box(c, tx + W / 2 + 3, foot - H - 8, 27, H + 10, 3, lin(c, tx + 20, 0, tx + 48, 0, ['#fff9e4', '#ffeebc']));
    c.fillStyle = 'rgba(225,246,248,.45)'; c.fillRect(tx - W / 2, foot - H - 8, W, H + 8); c.fillStyle = '#fff'; c.fillRect(tx - W / 2, foot - 4, W, 5); c.fillStyle = INK; c.fillRect(tx - 9, foot - 4, 18, 5);
    if (lv > 0) { c.fillStyle = rgb(clean, 0.93); c.fillRect(tx - W / 2, foot - lv, W, lv); oval(c, tx, foot - lv, W / 2, 3.4, rgb(mix(clean, [255, 255, 255], 0.3))); }
    line(c, [[tx - W / 2, foot - H - 8], [tx - W / 2, foot], [tx + W / 2, foot], [tx + W / 2, foot - H - 8]], 'rgba(45,90,100,.9)', 2.2); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(tx - W / 2 + 5, foot - H, 3, H - 8);
    for (let k = 0; k <= 60; k++) { const q = foot - k * L.cm, big = k % 10 === 0; line(c, [[tx + W / 2 + 3, q], [tx + W / 2 + (big ? 13 : k % 5 ? 7 : 10), q]], INK, big ? 1.5 : 0.7); if (big) text(c, String(k), tx + W / 2 + 21, q, 11.5, INK); }
    lens(c, L.lens, b.level, { u: L.lens[2] / 7.4, low: 0, high: 60, major: 5, unit: 'cm', fill: rgb(clean), name: say('nScale'), color: CLEAR });
    // looking down the tube
    const [ex, ey, r] = L.eye, left2 = K.crossLeft(ntu, b.level), veil = b.level > 0 ? mix(clean, [205, 178, 130], ntu > 20 ? 0.35 : 0.1) : [255, 255, 255], see = q => rgb(mix(veil, q, left2));
    line(c, [[tx - 6, foot - H - 10], [ex - r * 0.7, ey - r * 0.7]], 'rgba(13,92,107,.35)', 1.5); line(c, [[tx + 12, foot - H - 10], [ex - r * 0.9, ey + r * 0.4]], 'rgba(13,92,107,.35)', 1.5);
    disc(c, ex + 4, ey + 6, r + 4, 'rgba(60,26,8,.32)'); disc(c, ex, ey, r, see([255, 255, 255])); c.save(); c.beginPath(); c.arc(ex, ey, r, 0, TAU); c.clip();
    c.save(); c.translate(ex, ey); c.rotate(Math.PI / 4); c.fillStyle = see([16, 40, 47]); c.beginPath(); c.roundRect(-r * 0.58, -r * 0.13, r * 1.16, r * 0.26, 3); c.rect(-r * 0.13, -r * 0.58, r * 0.26, r * 0.45); c.rect(-r * 0.13, r * 0.13, r * 0.26, r * 0.45); c.fill(); c.restore();
    const ring = c.createRadialGradient(ex, ey, r * 0.6, ex, ey, r); ring.addColorStop(0, 'rgba(8,63,75,0)'); ring.addColorStop(1, 'rgba(8,63,75,.34)'); c.fillStyle = ring; c.fillRect(ex - r, ey - r, 2 * r, 2 * r); c.restore();
    c.lineWidth = 7; c.strokeStyle = GOLD; c.beginPath(); c.arc(ex, ey, r, 0, TAU); c.stroke(); label(c, say('nTop'), ex, ey + r + 1, GOLD, 2 * r + 14);
  }

  // ---------- 2. iron, sand and salt ----------
  const GRAIN = { iron: ['#3b4950', '#222d33', '#5a6a72'], sand: ['#d9a24c', '#b57a28', '#efc987'], salt: ['#ffffff', '#e2eef1', '#cfe0e5'] };
  function heap(c, x, y, w, parts, seed) {   // grains, as many as the mass; y is the plate
    const list = []; const d = dice(seed);
    ['iron', 'sand', 'salt'].forEach(p => { for (let i = 0; i < Math.round((parts[p] || 0) * 10); i++) list.push([p, i]); });
    const all = list.length, H = Math.min(w * 0.42, Math.sqrt(all) * 2.1), spread = Math.min(w * 0.48, 8 + Math.sqrt(all) * 2.9);
    list.map(([p, i]) => { const u = (d() + d() + d()) / 1.5 - 1, v = d(); return [x + u * spread, y - v * H * (1 - u * u) - 1.5, GRAIN[p][i % 3], p === 'iron' ? 1.9 : 1.6, d()]; }).sort((a, b) => a[4] - b[4]).forEach(q => disc(c, q[0], q[1], q[3], q[2]));
  }
  function bowl(c, x, y, w, h, inside) {   // y is the foot
    c.fillStyle = 'rgba(8,63,75,.18)'; c.beginPath(); c.moveTo(x - w / 2, y - h); c.bezierCurveTo(x - w / 2, y - 4, x - w / 4, y, x, y); c.bezierCurveTo(x + w / 4, y, x + w / 2, y - 4, x + w / 2, y - h); c.closePath(); c.save(); c.fill(); c.clip(); inside(); c.restore();
    c.strokeStyle = 'rgba(45,90,100,.9)'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(x - w / 2 - 4, y - h); c.lineTo(x - w / 2, y - h); c.bezierCurveTo(x - w / 2, y - 4, x - w / 4, y, x, y); c.bezierCurveTo(x + w / 4, y, x + w / 2, y - 4, x + w / 2, y - h); c.lineTo(x + w / 2 + 4, y - h); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 3; c.beginPath(); c.moveTo(x - w / 2 + 9, y - h + 7); c.quadraticCurveTo(x - w / 2 + 11, y - h * 0.4, x - w / 3.2, y - 9); c.stroke();
  }
  function magnet(c, x, y, s) {
    c.save(); c.translate(x, y); c.scale(s, s); c.lineWidth = 13; c.strokeStyle = '#d3174f'; c.beginPath(); c.arc(0, 0, 17, Math.PI, 0); c.stroke(); [-1, 1].forEach(e => { c.fillStyle = '#d3174f'; c.fillRect(e * 17 - 6.5, -1, 13, 14); c.fillStyle = lin(c, e * 17 - 6, 0, e * 17 + 6, 0, STEEL); c.fillRect(e * 17 - 6.5, 13, 13, 11); }); c.restore();
  }
  function dial(c, [x, y, r], mass, foot, inPan) {   // a kitchen scale, 0 to 30 g
    shade(c, x, foot + 3, r); box(c, x - r * 0.92, y + r * 0.72, r * 1.84, foot - y - r * 0.72 + 4, 9, lin(c, 0, y + r * 0.7, 0, foot, ['#c4126a', '#8a0c49'])); box(c, x - 5, y - r - 16, 10, 20, 2, lin(c, x - 5, 0, x + 5, 0, STEEL));
    c.save(); c.translate(x, y - r - 14); inPan(); c.fillStyle = lin(c, -r * 0.8, 0, r * 0.8, 0, STEEL); c.beginPath(); c.moveTo(-r * 0.86, -7); c.quadraticCurveTo(0, 12, r * 0.86, -7); c.quadraticCurveTo(0, 2, -r * 0.86, -7); c.fill(); c.restore();
    disc(c, x + 3, y + 5, r + 5, 'rgba(60,26,8,.3)'); disc(c, x, y, r + 4, '#c4126a'); disc(c, x, y, r, '#fffdf3');
    const a = m => -Math.PI / 2 + (Math.min(32, m) / 32 - 0.5) * TAU * 0.86;
    for (let m = 0; m <= 30; m++) { const q = a(m), big = m % 5 === 0; line(c, [[x + r * 0.95 * Math.cos(q), y + r * 0.95 * Math.sin(q)], [x + r * (big ? 0.77 : 0.85) * Math.cos(q), y + r * (big ? 0.77 : 0.85) * Math.sin(q)]], INK, big ? 2.2 : 1.1); if (big) text(c, String(m), x + r * 0.61 * Math.cos(q), y + r * 0.61 * Math.sin(q), r * 0.21, INK); }
    text(c, 'g', x, y + r * 0.55, r * 0.24, '#46606a'); const q = a(mass); line(c, [[x - 9 * Math.cos(q), y - 9 * Math.sin(q)], [x + r * 0.84 * Math.cos(q), y + r * 0.84 * Math.sin(q)]], '#c4126a', 2.6); disc(c, x, y, 5.5, INK);
  }
  function sort(c, g, b, v, say) {
    const L = g.sort, D = g.top, s = b.s, p = s.pile, [bx, by] = L.bowl, [fx, fy] = L.funnel, [dx, dy] = L.dish, [hx, hy] = L.heap, act = v.act, q = v.p == null ? 1 : v.p, wob = act && q < 1 ? Math.sin(q * Math.PI) : 0;
    if (L.plank) { c.fillStyle = 'rgba(60,20,0,.22)'; c.fillRect(0, L.plank + 9, 226, 8); box(c, -6, L.plank, 226, 10, 3, lin(c, 0, L.plank, 0, L.plank + 10, ['#d79a63', '#8a4c24'])); }
    const pour = act === 'filter' && q < 1;
    // the bowl with the mixture
    shade(c, bx, by + 2, 48); bowl(c, bx, by, 118, 66, () => {
      if (!p) { if (!pour) heap(c, bx, by - 3, 60, { sand: 0.4 }, 3); return; }
      if (p.water > 0) { const H = 16 + p.water * 0.3; c.fillStyle = lin(c, 0, by - H, 0, by, ['rgba(170,224,234,.85)', 'rgba(120,190,205,.9)']); c.fillRect(bx - 60, by - H, 120, H); oval(c, bx, by - H, 56, 3.5, 'rgba(255,255,255,.4)'); }
      heap(c, bx, by - 3, 92, { iron: p.iron, sand: p.sand, salt: p.salt - p.dissolved }, 9);
    });
    if (act === 'stir' && q < 1) { const X = bx + Math.sin(q * 25) * 22; line(c, [[X, by - 14], [X + 22, by - 96]], '#c98a55', 6); }
    // the filter over its dish, and the dish on the flame
    clamp(c, fx, fy, 92, D); funnel(c, fx, fy, 'paper', 92);
    if (s.cake) { heap(c, fx, fy + 28, 52, s.cake, 21); if (s.cake.water > 0.05) { c.fillStyle = 'rgba(95,170,190,.28)'; c.beginPath(); c.moveTo(fx - 36, fy + 10); c.lineTo(fx + 36, fy + 10); c.lineTo(fx, fy + 54); c.fill(); } }
    if (pour) box(c, fx - 1.5, fy + 72, 3, D - fy - 90, 1, 'rgba(120,200,215,.9)');
    shade(c, fx, D + 4, 40); glass(c, fx, D + 4, 76, 58, pour ? 26 * q : 0, 'rgba(120,200,215,.8)');
    const hot = act === 'heat' && q < 1; stove(c, dx, D, hot ? 0.8 : 0, v.time, D - dy);
    bowl(c, dx, dy, 112, 40, () => { const t = s.dish; if (!t || pour) return; const H = t.water > 0 ? 7 + t.water * 0.2 : 0; if (H) { c.fillStyle = 'rgba(130,205,220,.85)'; c.fillRect(dx - 60, dy - H, 120, H); } heap(c, dx, dy - 3, 88, { salt: Math.max(0, t.salt - t.water * K.SOLUBLE) }, 33); });
    if (hot && ((s.dish && !pour) || p)) steam(c, dx, dy - 40, v.time, 0.8);
    if (hot && p) steam(c, bx, by - 66, v.time, 0.6);
    // the iron, on a sheet of paper
    poly(c, [[hx - 36, hy + 3], [hx + 30, hy + 3], [hx + 38, hy - 5], [hx - 26, hy - 5]], '#fffdf3'); if (b.pan !== 'iron') heap(c, hx, hy - 1, 58, { iron: s.magnet }, 13);
    const over = p ? [bx, by - 78] : [fx, fy - 12], M = act === 'magnet' && q < 1 ? [over[0] + (hx - over[0]) * Math.max(0, q * 2 - 1), over[1] + Math.sin(q * 20) * 3] : [hx, hy - 58]; if (act === 'magnet' && q < 1) heap(c, M[0], M[1] + 34, 34, { iron: Math.min(5, s.magnet) }, 17); magnet(c, M[0], M[1], 0.92);
    const w = K.weigh(s, b.pan || 'none'), on = b.pan === 'iron' ? { iron: s.magnet } : b.pan === 'sand' && s.cake ? s.cake : b.pan === 'salt' && s.dish ? { salt: s.dish.salt } : {};
    dial(c, L.dial, b.pan ? (act === 'weigh' ? w.mass * Math.min(1, q * 1.3) : w.mass) : 0, L.plank ? L.dial[1] + L.dial[2] + 26 : D, () => heap(c, 0, 1, L.dial[2] * 1.3, on, 41));
    if (b.pan) label(c, say('part.' + b.pan), L.dial[0], L.dial[1] + L.dial[2] + (L.plank ? 12 : 26), GOLD, 120);
  }
  function steam(c, x, y, time, a) { for (let i = 0; i < 7; i++) { const q = (time * 0.42 + i / 7) % 1; disc(c, x + Math.sin(time * 1.4 + i * 2) * 9 + (i - 3) * 6, y - q * 74, 6 + q * 13, `rgba(255,255,255,${(a * 0.42 * Math.sin(q * Math.PI)).toFixed(3)})`); } }

  // ---------- 3. does electricity go through? ----------
  function wireLine(c, pts, col) { c.lineCap = 'round'; c.lineJoin = 'round'; [['rgba(40,14,0,.3)', 7, 3], [col, 5, 0], ['rgba(255,255,255,.35)', 1.4, -1.2]].forEach(([k, w, o]) => { c.strokeStyle = k; c.lineWidth = w; c.beginPath(); pts.forEach((p, i) => (i ? c.bezierCurveTo(p[0], p[1] + o, p[2], p[3] + o, p[4], p[5] + o) : c.moveTo(p[0], p[1] + o))); c.stroke(); }); c.lineCap = 'butt'; }
  function bulb(c, x, y, glow, s = 1, halo = true) {
    c.save(); c.translate(x, y); c.scale(s, s);
    if (glow > 0 && halo) { const R = 40 + 90 * glow, q = c.createRadialGradient(0, -12, 4, 0, -12, R); q.addColorStop(0, `rgba(255,248,190,${Math.min(1, 0.35 + glow * 0.65)})`); q.addColorStop(0.35, `rgba(255,214,90,${0.55 * Math.min(1, glow + 0.1)})`); q.addColorStop(1, 'rgba(255,214,90,0)'); c.fillStyle = q; c.fillRect(-R, -12 - R, 2 * R, 2 * R); }
    c.fillStyle = glow > 0 ? rgb(mix([255, 236, 170], [255, 252, 224], Math.min(1, glow)), 0.95) : 'rgba(226,240,243,.72)'; c.beginPath(); c.arc(0, -14, 24, Math.PI * 0.74, Math.PI * 0.26); c.quadraticCurveTo(10, 14, 10, 20); c.lineTo(-10, 20); c.quadraticCurveTo(-10, 14, -17, 3); c.fill(); c.strokeStyle = 'rgba(45,90,100,.8)'; c.lineWidth = 2; c.stroke();
    line(c, [[-5, 19], [-8, -8], [-4, -14], [0, -8], [4, -14], [8, -8], [5, 19]], glow > 0 ? '#d9480f' : '#46606a', 1.8); c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.ellipse(-10, -22, 4, 8, 0.5, 0, TAU); c.fill();
    box(c, -11, 19, 22, 17, 3, lin(c, -11, 0, 11, 0, ['#7a5208', '#ffe9a6', '#b98521'])); [23, 28, 33].forEach(q => line(c, [[-11, q], [11, q]], 'rgba(80,50,0,.5)', 1.2)); box(c, -30, 35, 60, 13, 4, lin(c, 0, 35, 0, 48, ['#33474f', '#17262c'])); c.restore();
  }
  function cellPack(c, x, y, n) {
    const W = 48, all = n * W; shade(c, x, y + 24, all / 2 + 10); box(c, x - all / 2 - 10, y + 5, all + 20, 20, 5, '#17262c');
    for (let i = 0; i < n; i++) { const l = x - all / 2 + i * W; box(c, l + 1, y - 13, W - 6, 26, 4, lin(c, 0, y - 13, 0, y + 13, ['#ffd772', '#f2a61b', '#a8650a'])); box(c, l + 1, y - 13, 13, 26, 4, lin(c, 0, y - 13, 0, y + 13, ['#3f7d8b', '#0d5c6b', '#062c35'])); box(c, l + W - 5, y - 5, 5, 10, 1.5, '#dfe9ea'); text(c, '+', l + W - 13, y + 0.5, 16, INK); text(c, '−', l + 8, y, 15, '#fff'); }
  }
  // The thing between the clips, about 116 wide and centred on (x, y)
  function thing(c, x, y, id) {
    const S = lin(c, 0, y - 9, 0, y + 9, STEEL);
    if (id === 'nail') { poly(c, [[x - 50, y - 3.5], [x + 44, y - 3.5], [x + 56, y], [x + 44, y + 3.5], [x - 50, y + 3.5]], S); box(c, x - 56, y - 10, 7, 20, 2, S); }
    if (id === 'spoon') { box(c, x - 57, y - 4, 84, 8, 4, S); oval(c, x + 38, y, 22, 14, S); oval(c, x + 39, y + 1, 15, 8.5, 'rgba(70,89,96,.4)'); }
    if (id === 'coin') { [-28, 0, 28].forEach(q => { disc(c, x + q + 1, y + 2, 20, 'rgba(0,0,0,.25)'); disc(c, x + q, y, 20, lin(c, x + q - 18, y - 18, x + q + 18, y + 18, ['#ffe9a6', '#d3a02c', '#8d6010'])); c.strokeStyle = 'rgba(100,60,0,.6)'; c.lineWidth = 1.5; c.beginPath(); c.arc(x + q, y, 15.5, 0, TAU); c.stroke(); disc(c, x + q, y, 5, 'rgba(122,82,8,.55)'); }); }
    if (id === 'foil') { poly(c, [[x - 56, y - 14], [x - 20, y - 17], [x + 18, y - 13], [x + 56, y - 16], [x + 55, y + 14], [x + 12, y + 17], [x - 26, y + 13], [x - 55, y + 16]], lin(c, x - 56, y - 16, x + 56, y + 16, ['#f7fbfb', '#aebec3', '#f2f7f7', '#8b9ea5', '#e8f0f1'])); [[-34, -12, -20, 12], [-4, 14, 10, -12], [28, -13, 38, 13]].forEach(q => line(c, [[x + q[0], y + q[1]], [x + q[2], y + q[3]]], 'rgba(70,89,96,.35)', 1.2)); }
    if (id === 'pencil') { box(c, x - 44, y - 8, 84, 16, 2, lin(c, 0, y - 8, 0, y + 8, ['#ffd772', '#f2a61b', '#b9750d'])); poly(c, [[x + 40, y - 8], [x + 52, y - 2.6], [x + 52, y + 2.6], [x + 40, y + 8]], '#ecc692'); poly(c, [[x - 44, y - 8], [x - 53, y - 2.6], [x - 53, y + 2.6], [x - 44, y + 8]], '#ecc692'); box(c, x + 50, y - 2.4, 9, 4.8, 2, '#2b3338'); box(c, x - 59, y - 2.4, 9, 4.8, 2, '#2b3338'); }
    if (id === 'ruler') { box(c, x - 57, y - 12, 114, 24, 3, lin(c, 0, y - 12, 0, y + 12, ['#ff9cc7', '#f0579a', '#c93c7e'])); for (let i = 0; i < 22; i++) line(c, [[x - 52 + i * 5, y - 12], [x - 52 + i * 5, y - (i % 5 ? 6 : 1)]], 'rgba(80,0,40,.75)', 1); }
    if (id === 'stick') { c.save(); c.translate(x, y); c.rotate(-0.04); box(c, -57, -6, 114, 12, 6, lin(c, 0, -6, 0, 6, ['#d79a63', '#a4652f', '#6b3718'])); line(c, [[-14, -4], [4, -18]], '#8a4c24', 4); [-34, 18, 36].forEach(q => oval(c, q, 0, 5, 1.8, 'rgba(70,30,5,.5)')); c.restore(); }
    if (id === 'rubber') { c.strokeStyle = '#8d2f24'; c.lineWidth = 7; c.beginPath(); c.ellipse(x, y, 53, 12, 0, 0, TAU); c.stroke(); c.strokeStyle = '#e0705f'; c.lineWidth = 3; c.stroke(); }
    if (id === 'glass') { box(c, x - 57, y - 7, 114, 14, 7, 'rgba(190,232,238,.85)'); c.strokeStyle = 'rgba(45,110,125,.8)'; c.lineWidth = 1.6; c.stroke(); box(c, x - 50, y - 4.5, 100, 3, 1.5, 'rgba(255,255,255,.95)'); }
    if (id === 'paper') { poly(c, [[x - 56, y - 14], [x + 56, y - 14], [x + 56, y + 14], [x - 56, y + 14]], '#fffdf3'); [-7, 0, 7].forEach(q => line(c, [[x - 50, y + q], [x + 50, y + q]], 'rgba(60,130,200,.55)', 1)); line(c, [[x - 40, y - 14], [x - 40, y + 14]], 'rgba(220,60,90,.7)', 1); }
    if (id === 'water' || id === 'saltwater') { glass(c, x, y + 26, 84, 48, 30, 'rgba(120,200,215,.8)'); [-1, 1].forEach(e => line(c, [[x + e * 57, y], [x + e * 26, y - 28], [x + e * 26, y + 14]], '#7d9198', 3.5)); if (id === 'saltwater') heap(c, x, y + 22, 44, { salt: 2 }, 5); }
  }
  function meter(c, [x, y, R], mA, foot) {
    const cy = y + R * 0.42, a = v => Math.PI * (1.5 + (v / 400 - 0.5) * 0.7), at = (v, r) => [x + r * Math.cos(a(v)), cy + r * Math.sin(a(v))];
    box(c, x - R * 1.08 + 4, y - R * 0.8 + 6, R * 2.16, R * 1.5, 14, 'rgba(60,26,8,.3)'); box(c, x - R * 1.08, y - R * 0.8, R * 2.16, R * 1.5, 14, lin(c, 0, y - R * 0.8, 0, y + R * 0.7, ['#177789', '#0d5c6b', '#083f4b'])); box(c, x - R * 0.98, y - R * 0.71, R * 1.96, R * 0.98, 8, '#fffdf3');
    for (let v = 0; v <= 400; v += 10) { const big = v % 100 === 0; line(c, [at(v, R), at(v, R * (big ? 0.86 : v % 50 ? 0.94 : 0.9))], INK, big ? 2 : v % 50 ? 0.9 : 1.4); if (big) text(c, String(v), ...at(v, R * 0.75), R * 0.135, INK); }
    text(c, 'mA', x, y + R * 0.06, R * 0.14, '#46606a'); c.save(); c.beginPath(); c.rect(x - R, y - R * 0.71, 2 * R, R * 0.98); c.clip(); line(c, [[x, cy], at(mA, R * 0.97)], '#c4126a', 2); c.restore(); disc(c, x, y + R * 0.44, R * 0.09, '#dfe9ea'); [-1, 1].forEach(e => disc(c, x + e * R * 0.62, y + R * 0.47, 7, e < 0 ? '#26343a' : '#d3174f'));
  }
  function wire(c, g, b, v) {
    const L = g.wire, [lx, ly] = L.lamp, [mx, my, R] = L.dial, [cx, cy] = L.cells, [gx, gy] = L.gap, now = K.circuit(b), q = v.p == null ? 1 : v.p, two = b.lamps === 2, end = b.cells * 24;
    const red = '#d3174f', dark = '#26343a', lead = two ? 38 : 0;
    wireLine(c, [[cx + end + 8, cy], [cx + end + 30, cy - 10, gx - 98, gy + 12, gx - 66, gy]], red);
    wireLine(c, [[gx + 66, gy], [gx + 118, gy - 10, mx + R * 0.62 + 34, my + R * 0.47 + 70, mx + R * 0.62, my + R * 0.47]], red);
    wireLine(c, [[mx - R * 0.62, my + R * 0.47], [mx - R * 0.62 - 6, my + R * 0.47 + 46, lx + lead + 60, ly + 74, lx + lead + 24, ly + 42]], dark);
    if (two) wireLine(c, [[lx + lead - 26, ly + 42], [lx + 6, ly + 52, lx - 6, ly + 52, lx - lead + 26, ly + 42]], dark);
    wireLine(c, [[lx - lead - 24, ly + 42], [lx - lead - 76, ly + 60, cx - end - 60, cy + 8, cx - end - 6, cy]], dark);
    (two ? [-lead, lead] : [0]).forEach(o => bulb(c, lx + o, ly, now.glow * q, two ? 0.92 : 1.15)); cellPack(c, cx, cy, b.cells); meter(c, L.dial, now.mA * q);
    shade(c, gx, g.top + 2, 74); box(c, gx - 82, gy + 34, 164, g.top - gy - 28, 6, lin(c, 0, gy + 34, 0, g.top, ['#c98a55', '#7a411f']));
    [-1, 1].forEach(e => { line(c, [[gx + e * 66, gy + 36], [gx + e * 66, gy]], '#7d9198', 5); });
    if (b.thing) thing(c, gx, gy, b.thing); else { c.setLineDash([6, 6]); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 2.4; c.beginPath(); c.roundRect(gx - 50, gy - 19, 100, 38, 9); c.stroke(); c.setLineDash([]); text(c, '?', gx, gy + 1, 25, '#fff'); }
    [-1, 1].forEach(e => { const X = gx + e * 60; poly(c, [[X + e * 14, gy - 9], [X - e * 9, gy - 3], [X - e * 9, gy + 3], [X + e * 14, gy + 9]], e < 0 ? red : '#a8113e'); disc(c, X + e * 6, gy, 2.6, '#ffe9a6'); });
  }

  // ---------- 4. acids and bases ----------
  const LIQUID = { lemon: '#f3e27a', vinegar: '#e8d3a0', curd: '#fffdf4', water: '#bfe6ee', sugar: '#cdeaf0', salt: '#c6e8ef', soda: '#dfeef0', soap: '#a9d4f0', tamarind: '#9a5a2a', lime: '#f0f4f2', mystery: '#8c5fc0' };
  function liquid(c, x, y, id, w) {   // a small steel bowl; y is its foot
    const h = w * 0.42; c.fillStyle = lin(c, x - w / 2, 0, x + w / 2, 0, STEEL); c.beginPath(); c.moveTo(x - w / 2, y - h); c.bezierCurveTo(x - w * 0.46, y - 3, x - w * 0.24, y, x, y); c.bezierCurveTo(x + w * 0.24, y, x + w * 0.46, y - 3, x + w / 2, y - h); c.fill(); oval(c, x, y - h, w / 2, w * 0.1, '#e9f1f2'); oval(c, x, y - h + 1, w * 0.45, w * 0.08, LIQUID[id]);
    if (id === 'lemon') { disc(c, x + w * 0.3, y - h - w * 0.07, w * 0.17, '#f6d32d'); disc(c, x + w * 0.3, y - h - w * 0.07, w * 0.13, '#fff7c2'); for (let k = 0; k < 8; k++) line(c, [[x + w * 0.3, y - h - w * 0.07], [x + w * 0.3 + w * 0.12 * Math.cos(k * TAU / 8), y - h - w * 0.07 + w * 0.12 * Math.sin(k * TAU / 8)]], '#eec91f', 1); }
    if (id === 'soap') [[-0.2, 0.08, 0.09], [0, 0.12, 0.11], [0.2, 0.07, 0.08], [0.08, 0.2, 0.06]].forEach(q => { disc(c, x + w * q[0], y - h - w * q[1], w * q[2], 'rgba(235,248,255,.85)'); c.strokeStyle = 'rgba(120,170,220,.9)'; c.lineWidth = 1; c.stroke(); });
    if (id === 'curd') oval(c, x, y - h - w * 0.02, w * 0.3, w * 0.05, '#ffffff');
    if (id === 'mystery') text(c, '?', x, y - h * 0.5, w * 0.3, '#5b2d94');
  }
  function colour(c, g, b, v, say) {
    const L = g.colour, D = g.top, [x, y] = L.bowl, [w, h] = L.size, f = E.papers(b), old = b.used || [0, 0, 0], q = v.p == null ? 1 : v.p, wet = b.dipped || b.used;
    if (g === TALL) { c.fillStyle = 'rgba(60,20,0,.2)'; c.fillRect(x - 92, y + 9, 190, 8); box(c, x - 95, y, 190, 10, 3, lin(c, 0, y, 0, y + 10, ['#d79a63', '#8a4c24'])); } else shade(c, x, y + (D - y) + 4, 78);
    if (g === WIDE) box(c, x - 70, y, 140, D - y + 6, 6, lin(c, 0, y, 0, D, ['#c98a55', '#7a411f']));
    liquid(c, x, y, b.liquid, 112);
    // a white tile behind the papers, so that colours can be compared
    const l = L.strips[0][0] - w / 2 - 16, rr = L.strips[2][0] + w / 2 + 16, t = L.strips[0][1] - 14; box(c, l + 5, t + 7, rr - l, h + 62, 12, 'rgba(60,26,8,.28)'); box(c, l, t, rr - l, h + 62, 12, '#fffefa'); c.strokeStyle = '#d5e2e1'; c.lineWidth = 2; c.stroke();
    E.PAPERS.forEach((paper, i) => {
      const [sx, sy] = L.strips[i], dry = rgb(K.paperRGB(paper, 0)), now = K.paperRGB(paper, b.dipped ? old[i] + (f[i] - old[i]) * q : old[i]), from = 0.36;
      c.save(); c.beginPath(); c.roundRect(sx - w / 2, sy, w, h, 5); c.clip(); c.fillStyle = dry; c.fillRect(sx - w / 2, sy, w, h);
      if (wet) { const R = [0, 0.72, 0.88, 1][b.drops], H = h * (1 - from) * (b.used ? 1 : R * q); c.fillStyle = rgb(now); c.beginPath(); c.ellipse(sx, sy + h - H * 0.42, w * 0.62, H * 0.62, 0, 0, TAU); c.fill(); }
      c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(sx - w / 2, sy, 6, h); const d = dice(i + 3); for (let k = 0; k < 50; k++) disc(c, sx + (d() - 0.5) * w, sy + d() * h, 0.8, 'rgba(255,255,255,.22)'); c.restore();
      if (b.dipped && q < 1) { const Y = sy - 40 + q * (h * 0.75 + 40); c.fillStyle = LIQUID[b.liquid]; c.beginPath(); c.moveTo(sx, Y - 10); c.quadraticCurveTo(sx + 9, Y + 4, sx, Y + 8); c.quadraticCurveTo(sx - 9, Y + 4, sx, Y - 10); c.fill(); }
      c.font = '600 13px ' + SANS; c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; const words = say('paper.' + paper).split(' '), cut = Math.ceil(words.length / 2); (words.length > 1 ? [words.slice(0, cut).join(' '), words.slice(cut).join(' ')] : words).forEach((s, k, a) => c.fillText(s, sx, sy + h + 16 + k * 16 + (a.length < 2 ? 8 : 0), w + 30));
      if (v.names) label(c, say('col.' + paper + '.' + E.turned(b)[i]), sx, sy + 18, '#fff', w + 26);
    });
  }

  // ---------- 5. ice, water, steam ----------
  function heat(c, g, b, v, say) {
    const L = g.heat, D = g.top, [x, foot] = L.pot, s = b.pot, on = v.on, W = 124, H = 124, full = (s.ice * 1.09 + s.water) / 330 * H, boil = K.stage(s, E.boils(b)) === 'boiling';
    stove(c, x, D, on ? { low: 0.3, medium: 0.65, high: 1.05 }[b.flame] : 0, v.time, D - foot);
    const top = foot - 2.5 - full, wet = s.water > 1 || s.T >= 0;
    glass(c, x, foot, W, H, 0, CLEAR, true); c.save(); c.beginPath(); c.roundRect(x - W / 2 + 2, foot - H, W - 4, H - 2, [0, 0, 8, 8]); c.clip();
    if (s.water > 0.5) { const share = s.water / (s.ice + s.water), lv = full * Math.min(1, share * 1.25 + 0.05); c.fillStyle = lin(c, 0, foot - lv, 0, foot, ['rgba(150,216,230,.9)', 'rgba(95,180,205,.92)']); c.fillRect(x - W / 2, foot - 2 - lv, W, lv); oval(c, x, foot - 2 - lv, W / 2, 3.6, 'rgba(255,255,255,.5)'); }
    const n = 9, k = Math.cbrt(Math.max(0, s.ice) / b.ice) * Math.sqrt(b.ice / 200), d = dice(4);
    if (s.ice > 0.5) for (let i = 0; i < n; i++) { const a = 33 * k, col = i % 3, r = Math.floor(i / 3), X = x + (col - 1) * 38 + (d() - 0.5) * 7, base = foot - 4 - r * a * 0.95, up = wet ? Math.min(base, foot - full * Math.min(1, s.water / (s.ice + s.water) * 1.25) + a * 0.5 - r * a * 0.5 + (on ? Math.sin(v.time * 2 + i) * 1.4 : 0)) : base; c.save(); c.translate(X, up - a / 2); c.rotate((d() - 0.5) * 0.5); box(c, -a / 2, -a / 2, a, a, 5 * k, lin(c, -a / 2, -a / 2, a / 2, a / 2, ['rgba(255,255,255,.95)', 'rgba(190,228,242,.85)', 'rgba(150,205,228,.9)'])); c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 1.4; c.stroke(); line(c, [[-a * 0.25, -a * 0.1], [a * 0.05, a * 0.22]], 'rgba(255,255,255,.8)', 1.6); c.restore(); }
    if (on && s.ice <= 0 && s.water > 1) { const many = boil ? 26 : s.T > 60 ? 9 : 0; for (let i = 0; i < many; i++) { const q = (v.time * (boil ? 1.3 : 0.5) + i * 0.618) % 1, R = boil ? 2 + 5 * q : 1.6; c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 1.3; c.beginPath(); c.arc(x + ((i * 37) % 100 - 50) * 1.1 + Math.sin(v.time * 5 + i) * 2, foot - 5 - q * (full - 5), R, 0, TAU); c.stroke(); } }
    c.restore(); glass(c, x, foot, W, H, 0, CLEAR);
    if (boil && on) steam(c, x, foot - H + 4, v.time, 1);
    // the thermometer, clamped with its bulb in the pot
    const tx = x + 14, zero = foot - 52, Y = t => zero - t * L.deg - 20 * L.deg + 12; box(c, tx - 8, Y(112), 16, foot - 14 - Y(112), 8, 'rgba(250,254,254,.93)'); c.strokeStyle = 'rgba(45,90,100,.85)'; c.lineWidth = 1.6; c.stroke(); disc(c, tx, foot - 18, 7, '#d3174f'); c.fillStyle = '#d3174f'; c.fillRect(tx - 2, Y(s.T), 4, foot - 18 - Y(s.T));
    for (let t = -10; t <= 110; t += 5) line(c, [[tx + 3, Y(t)], [tx + (t % 10 ? 5.5 : 8), Y(t)]], INK, 0.9); [0, 50, 100].forEach(t => { box(c, tx + 10, Y(t) - 8, t > 99 ? 24 : t ? 18 : 12, 16, 5, '#fffdf3'); text(c, String(t), tx + 10 + (t > 99 ? 12 : t ? 9 : 6), Y(t) + 0.5, 12, INK); });
    const [zx, zy, r] = L.lens; line(c, [[tx + 10, Y(s.T) - 9], [zx - r * 0.75, zy - r * 0.68]], 'rgba(13,92,107,.4)', 1.5); line(c, [[tx + 10, Y(s.T) + 9], [zx - r * 0.75, zy + r * 0.68]], 'rgba(13,92,107,.4)', 1.5);
    lens(c, L.lens, s.T, { u: r / 7.4, low: -20, high: 110, major: 5, unit: '°C', fill: '#d3174f', name: say('nThermo'), color: WARM });
    // the kitchen clock
    const [qx, qy] = L.clock, m = s.t / 60, a = m / 60 * TAU - Math.PI / 2, ss = m * TAU - Math.PI / 2; disc(c, qx + 4, qy + 6, 47, 'rgba(6,34,42,.4)'); disc(c, qx, qy, 47, GOLD); disc(c, qx, qy, 40, '#fffdf3'); for (let i = 0; i < 12; i++) { const q = i * TAU / 12; line(c, [[qx + 37 * Math.cos(q), qy + 37 * Math.sin(q)], [qx + (i % 3 ? 33 : 29) * Math.cos(q), qy + (i % 3 ? 33 : 29) * Math.sin(q)]], INK, i % 3 ? 1.2 : 2.4); }
    line(c, [[qx, qy], [qx + 24 * Math.cos(a), qy + 24 * Math.sin(a)]], INK, 4); line(c, [[qx, qy], [qx + 34 * Math.cos(ss), qy + 34 * Math.sin(ss)]], '#c4126a', 2); disc(c, qx, qy, 4, INK); label(c, (Math.round(m * 10) / 10).toFixed(m % 1 > 0.05 && m % 1 < 0.95 ? 1 : 0) + ' min', qx, qy + 47, GOLD, 90);
  }

  // ---------- small pictures for the buttons ----------
  const ICON = {
    filter(c) { funnel(c, 32, 12, 'paper', 46); [0, 1].forEach(i => { c.fillStyle = '#5fc6de'; c.beginPath(); c.arc(32, 72 - i * 2, 0, 0, TAU); c.fill(); }); disc(c, 32, 71, 4, '#2f9bb8'); },
    sort(c) { magnet(c, 32, 30, 1.05); heap(c, 32, 74, 60, { iron: 2, sand: 5, salt: 3 }, 5); },
    wire(c) { disc(c, 32, 30, 28, 'rgba(255,201,74,.45)'); bulb(c, 32, 40, 0.75, 0.84, false); },
    colour(c) { [[12, 'red', 1], [27, 'blue', 1], [42, 'turmeric', 1]].forEach(([x, p]) => { box(c, x, 8, 12, 62, 2, rgb(K.paperRGB(p, 0))); box(c, x, 40, 12, 30, 2, rgb(K.paperRGB(p, 1))); }); },
    heat(c) { glass(c, 32, 54, 46, 42, 24, 'rgba(110,195,215,.9)'); [-10, 8].forEach((q, i) => box(c, 32 + q - 7, 20 + i * 5, 14, 14, 3, '#fff')); c.save(); c.translate(32, 78); c.scale(0.8, 0.62); flame(c, 0, 0, 0.6, 0); c.restore(); }
  };
  function thumb(c, w, h, kind, id) {   // clears and draws one small picture into a w x h canvas
    c.clearRect(0, 0, w, h); c.save();
    if (kind === 'act') { const s = h / 84; c.translate((w - 64 * s) / 2, 0); c.scale(s, s); ICON[id](c); }
    if (kind === 'thing') { const s = w / 132; c.translate(w / 2, h / 2); c.scale(s, s); thing(c, 0, /water/.test(id) ? -4 : 0, id); }
    if (kind === 'liquid') liquid(c, w / 2, h - 3, id, w * 0.78);
    if (kind === 'filter') { const s = h / 60; c.translate(w / 2, 4); c.scale(s, s); funnel(c, 0, 0, id, 56); }
    c.restore();
  }

  const BENCH = { filter, sort, wire, colour, heat };
  const bench = (c, g, id, b, v, say) => BENCH[id](c, g, b, v, say);
  root.KitchenDraw = { TALL, WIDE, room, bench, thumb, text, line, disc, box, lin, INK };
})(typeof window !== 'undefined' ? window : globalThis);
