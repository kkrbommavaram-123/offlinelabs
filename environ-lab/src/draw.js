/* Pictures of the benches. Knows nothing about words: it is given what stands on the bench (b), how far the waiting has gone (b.q, 0 to 1) and whether it is going on (b.busy).
   b.secret: in Practical Mode the picture shows only the instrument and the letter of the place or of the soil (b.name).
   Sizes are in scene units: 390 x 464 on a phone and 650 x 440 on a wide screen. Only letters, numbers and units are written on the canvas. */
(function (root) {
  const K = root.EnvironKernel || require('./kernel.js');
  const TAU = Math.PI * 2, NUM = '"OL Barlow", "Segoe UI", Roboto, sans-serif', INK = '#10282f', RED = '#c4126a', SEA = '#0f5c6b';
  const TALL = { w: 390, h: 464, desk: 392 }, WIDE = { w: 650, h: 440, desk: 366 }, big = g => g.w > 500;

  // ---------- brush helpers ----------
  function lin(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; }
  function box(c, x, y, w, h, r, fill) { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
  function edge(c, x, y, w, h, r, col, wd) { c.strokeStyle = col; c.lineWidth = wd; c.beginPath(); c.roundRect(x, y, w, h, r); c.stroke(); }
  function disc(c, x, y, r, fill) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function ring(c, x, y, r, col, width) { c.strokeStyle = col; c.lineWidth = width; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); }
  function oval(c, x, y, a, b, fill, turn = 0) { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, a, b, turn, 0, TAU); c.fill(); }
  function line(c, pts, color, width) { c.strokeStyle = color; c.lineWidth = width; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.stroke(); }
  function limb(c, pts, color, width) { c.lineCap = 'round'; c.lineJoin = 'round'; line(c, pts, color, width); c.lineCap = 'butt'; c.lineJoin = 'miter'; }
  function poly(c, pts, fill) { c.fillStyle = fill; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.closePath(); c.fill(); }
  function text(c, s, x, y, size, color, align) { c.font = '600 ' + size + 'px ' + NUM; c.fillStyle = color; c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); }
  // The same scatter every time, so that nothing flickers between frames.
  const SPOT = []; { let a = 11; const rnd = () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; for (let i = 0; i < 400; i++) SPOT.push({ u: rnd() * 2 - 1, v: rnd() * 2 - 1, r: rnd(), p: rnd() * TAU }); }
  const paper = (c, x, y, w, h, r = 6) => { box(c, x + 3, y + 5, w, h, r, 'rgba(20,40,20,.28)'); box(c, x, y, w, h, r, lin(c, 0, y, 0, y + h, ['#ffffff', '#f4f5ec'])); };
  function tag(c, s, x, y) { if (!s) return; paper(c, x - 19, y - 19, 38, 38); text(c, s, x, y + 1, 25, RED); }

  // ---------- a meadow and a table: painted once ----------
  function room(c, g) {
    const { w, h, desk: D } = g; c.clearRect(0, 0, w, h); c.fillStyle = lin(c, 0, 0, 0, D * 0.7, ['#a9d8ef', '#e6f4f3']); c.fillRect(0, 0, w, h);
    [[0.18, 40, 1], [0.7, 62, 0.8]].forEach(([u, y, k]) => { [[-26, 4, 15], [0, -4, 21], [26, 3, 16]].forEach(([dx, dy, r]) => disc(c, w * u + dx * k, y + dy * k, r * k, 'rgba(255,255,255,.85)')); });
    const hill = (y, a, col, p) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += 10) c.lineTo(x, y + a * Math.sin(x / w * 5 + p)); c.lineTo(w, h); c.fill(); };
    hill(D * 0.6, 16, '#a7cf9d', 0.4); hill(D * 0.7, 12, '#83b975', 2.2); hill(D * 0.82, 7, '#5f9e55', 4);
    for (let i = 0; i < 90; i++) { const s = SPOT[i], x = (s.u + 1) / 2 * w, y = D * 0.86 + s.r * D * 0.14; line(c, [[x, y], [x + 3 * s.v, y - 6 - 6 * s.r]], i % 3 ? '#4a8743' : '#79b06a', 1.3); }
    c.fillStyle = lin(c, 0, D, 0, h, ['#c08a4f', '#8c5d2c']); c.fillRect(0, D, w, h - D); c.fillStyle = '#e4b57c'; c.fillRect(0, D, w, 2.5); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(0, D + 2.5, w, 3);
  }

  function rim(c, x, y, r) { ring(c, x, y, r, SEA, 5); ring(c, x, y, r - 3, 'rgba(255,255,255,.7)', 1.4); }
  /* A lens on a scale.  at: the reading in small steps;  u: how wide one small step is;  ten: small steps between two long lines with a number;  name(v): that number;  flat: the scale runs from left to right;  most: the end of the scale */
  function lens(c, x, y, r, from, o) {
    c.setLineDash([5, 5]); line(c, [[x, y], from], 'rgba(16,40,47,.55)', 2); c.setLineDash([]); disc(c, from[0], from[1], 4, RED); disc(c, x + 3, y + 5, r + 5, 'rgba(12,44,46,.25)'); c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); c.fillStyle = '#fffdf2'; c.fillRect(x - r, y - r, 2 * r, 2 * r); if (o.fill) { c.fillStyle = o.fill; if (o.tube) c.fillRect(x - r * 0.62, y, r * 0.24, r); else c.fillRect(x - r, y, 2 * r, r); if (o.tube) edge(c, x - r * 0.62, y - r * 1.2, r * 0.24, r * 2.4, 2, '#8aa3a8', 1.4); }
    for (let v = Math.max(0, Math.floor(o.at - r / o.u) - 1); v <= Math.min(o.most, o.at + r / o.u + 1); v++) { const d = (v - o.at) * o.u, l = v % o.ten === 0, half = v % 5 === 0, s = -r * 0.2; if (o.flat) { line(c, [[x + d, y - 14], [x + d, y + (l ? 6 : half ? 1 : -4)]], INK, l ? 2 : 1.4); if (l) text(c, o.name(v), x + d, y + 19, 18, INK); } else { line(c, [[x + s, y - d], [x + s + (l ? 20 : half ? 15 : 10), y - d]], INK, l ? 2 : 1.4); if (l) text(c, o.name(v), x + s + 25, y - d + 0.5, 18, INK, 'left'); } }
    if (o.flat) line(c, [[x, y - r], [x, y + 8]], RED, 2.4); c.restore(); rim(c, x, y, r);
  }

  // ---------- air: two thermometers ----------
  const HOT = 50;   // the end of the scale in °C
  function hygro(c, g, b) {
    const W = big(g), X = W ? 210 : 116, y0 = 58, y1 = W ? 300 : 316, T = v => y1 - v / HOT * (y1 - y0), D = g.desk; box(c, X - 74, 26, 148, D - 26, 12, 'rgba(60,30,6,.25)'); box(c, X - 78, 20, 156, D - 20, 12, lin(c, X - 78, 0, X + 78, 0, ['#b98a55', '#a06f3b'])); edge(c, X - 78, 20, 156, D - 20, 12, '#6d4720', 2); box(c, X - 70, 34, 140, y1 - 24, 6, '#fffaf0');
    [[-34, b.dry], [34, b.wet]].forEach(([dx, v], i) => {
      const x = X + dx - 8; for (let q = 0; q <= HOT; q += 2) { const l = q % 10 === 0; line(c, [[x + 9, T(q)], [x + (l ? 20 : 15), T(q)]], INK, l ? 1.6 : 1); if (l) text(c, String(q), x + 30, T(q), 13, INK); }
      box(c, x - 6, y0 - 12, 12, y1 - y0 + 22, 6, '#e8f3f5'); edge(c, x - 6, y0 - 12, 12, y1 - y0 + 22, 6, '#7f9aa0', 1.2); c.fillStyle = '#d0263c'; c.fillRect(x - 2.4, T(v), 4.8, y1 + 8 - T(v)); disc(c, x, y1 + 16, 10, '#d0263c');
      if (i) { box(c, x - 12, y1 + 2, 24, 28, 7, 'rgba(238,246,250,.93)'); for (let k = 0; k < 5; k++) line(c, [[x - 10 + k * 5, y1 + 4], [x - 10 + k * 5, y1 + 29]], 'rgba(110,150,170,.45)', 1); limb(c, [[x, y1 + 28], [x + 2, y1 + 40]], '#dfeaf0', 6); box(c, x - 18, y1 + 34, 36, 17, 4, 'rgba(110,175,215,.85)'); edge(c, x - 18, y1 + 32, 36, 19, 4, '#7f9aa0', 1.4); }
    });
    if (b.secret) { const wet = b.what === 'wet', v = wet ? b.wet : b.dry, x = X + (wet ? 34 : -34) - 8; lens(c, W ? 420 : 304, W ? 150 : 132, 60, [x, T(v)], { at: v, u: 12, ten: 5, most: HOT, name: String, fill: '#d0263c', tube: true }); text(c, '°C', W ? 420 : 304, W ? 232 : 214, 20, INK); }
    else { const x = W ? 440 : 292; [[b.dry, 84, '#fff0ee'], [b.wet, W ? 190 : 190, '#e8f4fa']].forEach(([v, y, col]) => { paper(c, x - 62, y - 32, 124, 64, 10); box(c, x - 58, y - 28, 116, 56, 8, col); text(c, v.toFixed(1) + ' °C', x, y + 1, 27, INK); line(c, [[x - 62, y], [X + (v === b.dry && y < 100 ? -34 : 34) + 12, T(v)]], 'rgba(16,40,47,.4)', 1.6); }); }
  }
  function cups(c, x, y, r, turn) { line(c, [[x, y], [x, y + r * 2.2]], '#5b6b70', 6); [0, 1, 2].forEach(i => { const a = turn + i * TAU / 3, X = x + r * Math.cos(a), Y = y + r * 0.36 * Math.sin(a); line(c, [[x, y], [X, Y]], '#8b979a', 4); c.fillStyle = Math.sin(a) > 0 ? '#e0813a' : '#b9612a'; c.beginPath(); c.arc(X, Y, r * 0.27, a + 0.2, a + Math.PI + 0.2); c.fill(); oval(c, X, Y, r * 0.27, r * 0.11, '#f3b27c', a + 0.2); }); disc(c, x, y, 8, '#3d4a4e'); }
  function counter(c, x, y, n) { box(c, x - 74, y - 34, 148, 76, 10, '#21363c'); box(c, x - 62, y - 24, 124, 40, 5, '#cfe6c4'); text(c, String(n), x, y - 3, 31, '#16301c'); text(c, '30 s', x, y + 29, 16, '#fff'); }
  function wind(c, g, b) {
    const W = big(g), x = W ? 210 : 195, y = W ? 120 : 118; cups(c, x, y, W ? 82 : 76, 0.5 + b.turns); box(c, x - 46, g.desk - 14, 92, 14, 4, '#3d4a4e'); line(c, [[x, y + 100], [x, g.desk - 8]], '#5b6b70', 8); counter(c, W ? 440 : 195, W ? g.desk - 42 : 300, b.turns);
  }
  function light(c, g, b) {
    const W = big(g), x = W ? 210 : 195, y = 150, f = K.range(b.light), v = b.light / f, X = q => x - 130 + 260 * q / 100; box(c, x - 156, 46, 312, 218, 20, 'rgba(20,40,40,.3)'); box(c, x - 160, 40, 320, 216, 20, '#29424a'); box(c, x - 146, 98, 292, 92, 8, '#fffdf2');
    c.fillStyle = '#f7f1da'; c.beginPath(); c.arc(x, 62, 26, Math.PI, 0); c.fill(); ring(c, x, 62, 26, '#d7cfae', 2); box(c, x - 34, 60, 68, 12, 3, '#1c3036');
    for (let q = 0; q <= 100; q += 2) { const l = q % 10 === 0; line(c, [[X(q), 112], [X(q), l ? 128 : 120]], INK, l ? 1.8 : 1); if (q % 20 === 0) text(c, String(q), X(q), 141, 15, INK); } line(c, [[X(v), 106], [X(v), 178]], RED, 3); disc(c, X(v), 180, 5, RED);
    lens(c, W ? 500 : 195, W ? 130 : 334, 54, [X(v), 180], { flat: true, at: v, u: 11, ten: 5, most: 100, name: String }); box(c, x - 84, 204, 168, 36, 8, '#ffd34d'); text(c, '× ' + f + ' lux', x, 223, 22, INK);
  }
  // Explore Mode: a weather vane from above. The arrow points to where the wind comes from.
  function vane(c, g, b) {
    const W = big(g), x = W ? 210 : 195, y = W ? 190 : 190, r = W ? 138 : 146, i = K.FROM.indexOf(b.from), a = -Math.PI / 2 + i * Math.PI / 2, dx = Math.cos(a), dy = Math.sin(a), force = { calm: 0, breeze: 1, strong: 2 }[b.force]; disc(c, x + 4, y + 6, r + 8, 'rgba(20,40,20,.3)'); disc(c, x, y, r + 8, '#fffdf2'); ring(c, x, y, r + 6, '#6d4720', 5); disc(c, x, y, r - 22, '#d9ecd2');
    for (let k = 0; k < 16; k++) { const t = k * TAU / 16; line(c, [[x + (r - 20) * Math.cos(t), y + (r - 20) * Math.sin(t)], [x + (r - (k % 4 ? 12 : 4)) * Math.cos(t), y + (r - (k % 4 ? 12 : 4)) * Math.sin(t)]], INK, k % 4 ? 1.5 : 3); } text(c, 'N', x, y - r + 32, 26, RED);
    if (force) for (let k = 0; k < 6 * force; k++) { const s = SPOT[k], u = s.u * (r - 44), v = ((s.v + 1) / 2 + b.q) % 1 * 1.6 - 0.8, X = x - dy * u - dx * v * (r - 40), Y = y + dx * u - dy * v * (r - 40); if (Math.hypot(X - x, Y - y) < r - 34) { line(c, [[X + dx * 26 * force, Y + dy * 26 * force], [X, Y]], 'rgba(60,110,140,.4)', 2); oval(c, X, Y, 9, 4.5, k % 2 ? '#c4802a' : '#7a9a2e', a + 0.5 * s.u); } }
    const L = r - 50, P = (l, m) => [x + dx * l - dy * m, y + dy * l + dx * m]; line(c, [P(-L * 0.7, 0), P(L * 0.66, 0)], '#29424a', 8); poly(c, [P(L, 0), P(L * 0.6, 20), P(L * 0.6, -20)], '#29424a'); poly(c, [P(-L * 0.62, 0), P(-L * 0.95, 24), P(-L * 0.62, 24), P(-L * 0.4, 0), P(-L * 0.62, -24), P(-L * 0.95, -24)], '#29424a'); disc(c, x, y, 10, '#e0813a'); if (W) { cups(c, 480, 130, 66, 0.5 + b.q * 8 * force); line(c, [[480, 260], [480, g.desk]], '#5b6b70', 8); }
  }

  // ---------- soil ----------
  const EARTH = { sand: ['#d9b877', '#c39d58', '#ecd29b'], loam: ['#6e4a2c', '#573820', '#8a6240'], clay: ['#a9693f', '#8c5230', '#c08358'], secret: ['#8a6544', '#6f4e32', '#a47e59'] };
  function grains(c, x, y, w, h, col, n, size, k = 0) { for (let i = 0; i < n; i++) { const s = SPOT[(i + k) % 400], t = SPOT[(i * 7 + 13 + k) % 400]; disc(c, x + w * (s.u + 1) / 2, y + h * (t.v + 1) / 2, size * (0.6 + 0.7 * s.r), col[1 + (i & 1)]); } }
  const tones = b => EARTH[b.secret ? 'secret' : b.type], size = b => (b.secret ? 1.6 : { sand: 2.6, loam: 1.9, clay: 0.9 }[b.type]);
  function funnel(c, g, b) {   // water runs through the soil into a measuring cylinder
    const W = big(g), x = W ? 210 : 150, D = g.desk, col = tones(b), q = b.busy ? b.q : b.n ? 1 : 0, top = 44, neck = 176, cy0 = 208, cy1 = D - 12, V = v => cy1 - 12 - v / 55 * (cy1 - 12 - cy0), out = b.drain * q, left = Math.max(0, 1 - q * 1.5);
    line(c, [[x - 118, D - 4], [x - 118, 24]], '#5b6b70', 7); box(c, x - 150, D - 10, 80, 10, 3, '#3d4a4e'); line(c, [[x - 118, 96], [x - 62, 96]], '#5b6b70', 5);
    c.save(); c.beginPath(); c.moveTo(x - 78, top); c.lineTo(x + 78, top); c.lineTo(x + 9, neck); c.lineTo(x + 9, neck + 40); c.lineTo(x - 9, neck + 40); c.lineTo(x - 9, neck); c.closePath(); c.clip(); c.fillStyle = 'rgba(235,246,250,.75)'; c.fillRect(x - 90, 30, 180, 200); if (left > 0) { c.fillStyle = 'rgba(80,160,215,.6)'; c.fillRect(x - 90, 98 - 44 * left, 180, 44 * left + 4); } c.fillStyle = col[0]; c.fillRect(x - 90, 98, 180, neck - 104); grains(c, x - 80, 98, 160, neck - 104, col, 260, size(b)); if (q > 0) { c.fillStyle = 'rgba(30,60,80,.22)'; c.fillRect(x - 90, 98, 180, (neck - 104) * Math.min(1, q * 2)); } box(c, x - 12, neck - 8, 24, 14, 4, '#fff'); c.restore();
    c.strokeStyle = '#7f9aa0'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(x - 78, top); c.lineTo(x - 9, neck); c.lineTo(x - 9, neck + 40); c.moveTo(x + 78, top); c.lineTo(x + 9, neck); c.lineTo(x + 9, neck + 40); c.stroke(); oval(c, x, top, 78, 5, 'rgba(127,154,160,.35)');
    if (b.busy && q > 0.12) line(c, [[x, neck + 40], [x, V(out)]], 'rgba(80,160,215,.8)', 2.5); c.fillStyle = 'rgba(240,249,252,.55)'; c.fillRect(x - 34, cy0, 68, cy1 - cy0); c.fillStyle = 'rgba(80,160,215,.7)'; c.fillRect(x - 33, V(out), 66, cy1 - V(out)); for (let v = 0; v <= 50; v += 2) { const l = v % 10 === 0; line(c, [[x + 34, V(v)], [x + (l ? 14 : 23), V(v)]], INK, l ? 1.8 : 1); if (l) text(c, String(v), x + 1, V(v), 14, INK); } edge(c, x - 34, cy0, 68, cy1 - cy0, 4, '#7f9aa0', 2.4); box(c, x - 50, cy1 - 2, 100, 9, 3, '#8fb0b8');
    if (b.secret) { lens(c, W ? 430 : 312, W ? 220 : 250, 56, [x + 34, V(b.drain)], { at: b.drain, u: 11, ten: 5, most: 50, name: String, fill: 'rgba(80,160,215,.55)' }); text(c, 'mL', W ? 430 : 312, W ? 298 : 328, 20, INK); } else if (b.n) { const X = W ? 440 : 304; paper(c, X - 56, 250, 112, 54, 10); text(c, b.drain + ' mL', X, 278, 27, INK); line(c, [[X - 56, 277], [x + 36, V(b.drain)]], 'rgba(16,40,47,.4)', 1.6); }
  }
  function roll(c, g, b) {   // a wet roll of soil, bent into a ring
    const W = big(g), x = W ? 325 : 195, y = W ? 200 : 214, col = tones(b), way = K.ROLL[b.type]; box(c, x - 158, y - 128, 316, 262, 16, 'rgba(20,40,20,.3)'); box(c, x - 162, y - 134, 324, 262, 16, '#e9dcc0'); edge(c, x - 162, y - 134, 324, 262, 16, '#b99b63', 3);
    const arc = (a, z, w) => { c.lineCap = 'round'; [[col[1], w], [col[0], w - 5]].forEach(([k, l]) => { c.strokeStyle = k; c.lineWidth = l; c.beginPath(); c.arc(x, y, 74, a, z); c.stroke(); }); c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = w * 0.18; c.beginPath(); c.arc(x, y - 3, 78, a, z); c.stroke(); c.lineCap = 'butt'; };
    if (way === 'ring') { arc(-1.45, TAU - 1.7, 25); return; }
    if (way === 'cracks') { [[0.5, 1.3], [1.75, 2.5], [2.95, 3.6], [4.05, 4.7]].forEach(([a, z]) => arc(a, z, 30)); [1.52, 2.72, 3.82].forEach(a => { for (let i = 0; i < 9; i++) { const s = SPOT[i + Math.round(a * 20)]; disc(c, x + (74 + 16 * s.u) * Math.cos(a + 0.05 * s.v), y + (74 + 16 * s.u) * Math.sin(a + 0.05 * s.v), 2 + 2.5 * s.r, col[1]); } }); return; }
    for (let i = 0; i < 150; i++) { const s = SPOT[i], t = SPOT[i + 160], a = Math.PI * (0.1 + 1.1 * (s.u + 1) / 2), r = 74 + 34 * t.v * t.r; disc(c, x + r * Math.cos(a) + 12 * t.u, y + r * 0.8 * Math.sin(a) + 10, 2 + (i % 9 ? 3 : 10) * s.r, col[i % 3]); }
  }
  function scale(c, x, y, k, col, s, wet) { box(c, x - 74, y, 148, 50, 9, '#e8edec'); box(c, x - 74, y + 44, 148, 12, 4, '#b8c4c4'); box(c, x - 50, y + 10, 100, 30, 5, '#cfe6c4'); text(c, s, x, y + 26, 24, '#16301c'); line(c, [[x, y], [x, y - 8]], '#8b979a', 8); oval(c, x, y - 12, 58, 8, '#c9d4d2'); c.fillStyle = col[0]; c.beginPath(); c.ellipse(x, y - 16, 44, 30 * k, 0, Math.PI, 0); c.fill(); c.save(); c.beginPath(); c.ellipse(x, y - 16, 44, 30 * k, 0, Math.PI, 0); c.clip(); grains(c, x - 44, y - 50, 88, 36, col, 90, 1.8); if (wet) { c.fillStyle = 'rgba(20,30,40,.32)'; c.fillRect(x - 50, y - 60, 100, 60); } c.restore(); }
  function oven(c, g, b) {   // fresh soil, an oven, and the same soil after drying
    const W = big(g), col = tones(b), D = g.desk, [a, z] = W ? [[170, D - 58], [480, D - 58]] : [[104, 150], [104 + 180, D - 58]]; if (!W) box(c, 10, 206, 190, 12, 4, '#a06f3b'); scale(c, a[0], a[1], 1, col, K.FRESH.toFixed(1) + ' g', true); scale(c, z[0], z[1], 0.86, col, b.n ? b.mass.toFixed(1) + ' g' : '…', false);
    const [x, y] = W ? [325, 190] : [104, D - 64]; if (W) { box(c, x - 76, y + 64, 152, 10, 3, '#a06f3b'); [-68, 58].forEach(d => { c.fillStyle = '#7c5328'; c.fillRect(x + d, y + 74, 10, D - y - 74); }); } box(c, x - 66, y - 58, 132, 122, 12, '#5b6b70'); box(c, x - 54, y - 34, 108, 72, 8, '#2a1c14'); const glow = c.createRadialGradient(x, y + 24, 4, x, y + 10, 60); glow.addColorStop(0, '#ff9a3c'); glow.addColorStop(1, 'rgba(255,90,20,0)'); box(c, x - 54, y - 34, 108, 72, 8, glow); oval(c, x, y + 24, 30, 6, '#c9d4d2'); c.fillStyle = col[0]; c.beginPath(); c.ellipse(x, y + 21, 24, 16, 0, Math.PI, 0); c.fill(); text(c, '105 °C', x, y + 51, 17, '#ffd34d'); box(c, x - 30, y - 50, 60, 6, 3, '#c9d4d2');
  }
  const TINT = { 4: '#d9432f', 5: '#e8862e', 6: '#e9c22c', 7: '#5fa84a', 8: '#2f8f86', 9: '#3a5fae' };   // universal indicator
  function ph(c, g, b) {
    const W = big(g), x = W ? 200 : 98, D = g.desk, X = W ? 330 : 196; box(c, x - 60, D - 62, 120, 18, 5, '#a06f3b'); box(c, x - 60, D - 12, 120, 12, 4, '#7c5328'); [-54, 46].forEach(d => { c.fillStyle = '#8c5d2c'; c.fillRect(x + d, D - 62, 8, 62); });
    c.save(); c.beginPath(); c.roundRect(x - 26, 70, 52, D - 84, [4, 4, 26, 26]); c.clip(); c.fillStyle = 'rgba(240,249,252,.75)'; c.fillRect(x - 26, 70, 52, D); c.fillStyle = TINT[b.ph]; c.globalAlpha = 0.85; c.fillRect(x - 26, 130, 52, D - 232); c.globalAlpha = 1; c.fillStyle = '#f5f3ee'; c.fillRect(x - 26, D - 104, 52, 26); c.fillStyle = tones(b)[0]; c.fillRect(x - 26, D - 78, 52, 80); grains(c, x - 26, D - 78, 52, 70, tones(b), 60, 1.8); c.restore(); c.strokeStyle = '#7f9aa0'; c.lineWidth = 2.4; c.beginPath(); c.roundRect(x - 26, 70, 52, D - 84, [4, 4, 26, 26]); c.stroke(); box(c, x - 31, 64, 62, 9, 4, '#a9c2c8');
    paper(c, X, 56, W ? 200 : 170, D - 84); Object.keys(TINT).forEach((k, i) => { const h = (D - 104) / 6, y = 66 + h * i; box(c, X + 12, y + 3, W ? 128 : 100, h - 7, 6, TINT[k]); text(c, k, X + (W ? 170 : 140), y + h / 2, 26, INK); });
  }
  const LAYERS = { sand: [88, 6, 6], loam: [42, 38, 20], clay: [18, 22, 60] };   // sand, silt, clay in %
  function jar(c, g, b) {   // soil shaken with water: the largest grains sink first
    const W = big(g), x = W ? 325 : 195, D = g.desk, y1 = D - 14, y0 = 66, H = y1 - y0, q = b.busy ? b.q : b.n ? 1 : 0, mud = 1 - q, soil = H * 0.52; box(c, x - 92, 50, 184, 18, 6, '#8b979a'); c.save(); c.beginPath(); c.roundRect(x - 84, y0, 168, H, 16); c.clip(); c.fillStyle = 'rgba(200,228,238,.9)'; c.fillRect(x - 84, y0, 168, H); c.fillStyle = 'rgba(150,120,84,' + (0.16 + 0.7 * mud).toFixed(2) + ')'; c.fillRect(x - 84, y0 + 26, 168, H);
    let y = y1; LAYERS[b.type].forEach((p, i) => { const h = soil * p / 100 * Math.min(1, Math.max(0, q * 3 - i)); c.fillStyle = ['#d9b877', '#a5825a', '#8c5230'][i]; c.fillRect(x - 84, y - h, 168, h + 1); if (h > 3) grains(c, x - 84, y - h + 2, 168, h - 3, [0, ['#c39d58', '#94724d', '#7d4829'][i], ['#ecd29b', '#b8956b', '#9c6038'][i]], [150, 170, 60][i] * p / 60, [2.8, 1.5, 0.7][i], i * 90); y -= h; });
    if (b.type !== 'sand') for (let i = 0; i < 22; i++) { const s = SPOT[i]; oval(c, x + 78 * s.u, y0 + 28 + 5 * s.v, 7 * s.r + 3, 2.4, '#3f2a18', s.v); } c.restore(); edge(c, x - 84, y0, 168, H, 16, '#7f9aa0', 3); line(c, [[x - 66, y0 + 20], [x - 66, y1 - 26]], 'rgba(255,255,255,.6)', 5);
  }

  // ---------- water: a white and black disc on a rope ----------
  function water(c, g, b) {
    const { w, h } = g, top = 78, deep = K.SEE[b.place], full = 500, Y = v => top + v / full * (h - top - 12), q = b.busy ? b.q : b.n ? 1 : 0, at = 8 + (deep - 8) * q, [a, z] = { lake: ['#7fd0e8', '#0f5c86'], pond: ['#8fb573', '#2f4a22'], river: ['#b99463', '#5a3c1d'] }[b.place]; c.fillStyle = lin(c, 0, top, 0, top + (h - top) * Math.min(1, deep / full * 1.25), [a, z]); c.fillRect(0, top, w, h - top); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(0, top, w, 3);
    const x = big(g) ? 260 : 170; poly(c, [[x - 104, 50], [x + 40, 50], [x + 22, 88], [x - 86, 88]], '#8c5d2c'); box(c, x - 110, 46, 158, 8, 4, '#6d4720'); line(c, [[x, 20], [x, 50]], '#5b6b70', 4); line(c, [[x + 78, 30], [x, 30]], '#5b6b70', 4); line(c, [[x + 72, 30], [x + 72, Y(at)]], '#f4f0dc', 2.4);
    const seen = Math.max(0, 1 - Math.pow(at / deep, 2.2)); c.globalAlpha = b.n ? 0.12 : 0.12 + 0.88 * seen; [0, 1, 2, 3].forEach(i => { c.fillStyle = i % 2 ? '#fff' : '#14201f'; c.beginPath(); c.moveTo(x + 72, Y(at)); c.ellipse(x + 72, Y(at), 42, 13, 0, i * TAU / 4, (i + 1) * TAU / 4); c.fill(); }); c.globalAlpha = 1;
    const rx = w - 58; box(c, rx - 4, top, 54, h - top, 0, 'rgba(255,253,242,.9)'); for (let v = 0; v <= full; v += 25) { const l = v % 100 === 0; line(c, [[rx - 4, Y(v)], [rx + (l ? 12 : 5), Y(v)]], INK, l ? 1.8 : 1); if (l) text(c, String(v), rx + 32, Y(v) + (v ? 0 : 9), 16, INK); } text(c, 'cm', rx + 24, top - 14, 16, INK); line(c, [[x + 72, Y(at)], [rx - 4, Y(at)]], RED, 2); if (b.n) { paper(c, x - 74, Y(at) > h - 80 ? Y(at) - 70 : Y(at) + 24, 118, 46, 10); text(c, deep + ' cm', x - 15, (Y(at) > h - 80 ? Y(at) - 70 : Y(at) + 24) + 24, 25, INK); }
  }

  function bench(c, g, b) {
    if (b.kind === 'air') (b.secret && b.what === 'wind' ? wind : b.secret && b.what === 'light' ? light : hygro)(c, g, b); else if (b.kind === 'wind') vane(c, g, b); else if (b.kind === 'water') water(c, g, b); else ({ water: funnel, roll, oven, ph, jar })[b.what](c, g, b);
    if (b.name) tag(c, b.name, 28, 28);
  }

  const api = { TALL, WIDE, room, bench };
  root.EnvironDraw = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
