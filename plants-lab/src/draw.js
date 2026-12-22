/* Plant pictures: the glasshouse with its clock, the five benches, the scales close up and the pictures for setting up.
   Knows nothing about controls. Sizes are in scene units: 390 x 500 on a phone and 650 x 460 on a wide screen. */
(function (root) {
  const K = root.PlantKernel || require('./kernel.js'), TAU = Math.PI * 2;
  const NUM = '"OL Barlow", "Segoe UI", Roboto, sans-serif';
  const TALL = { w: 390, h: 500, desk: 412, clock: [74, 116, 54], view: [278, 142, 98], pair: [[312, 116, 66], [312, 278, 66]], jar: 184, x: 0 };
  const WIDE = { w: 650, h: 460, desk: 372, clock: [84, 110, 54], view: [526, 152, 106], pair: [[510, 122, 78], [510, 306, 78]], jar: 300, x: 22 };
  const PINK = '#c4126a', INK = '#10282f', GLASS = ['#f2fbfc', '#a9c4cb', '#6f929d'], LEAF = ['#7cc04a', '#3f8f34', '#1f6428'];

  // ---------- brush helpers ----------
  function lin(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => (Array.isArray(s) ? g.addColorStop(s[0], s[1]) : g.addColorStop(i / (stops.length - 1), s))); return g; }
  function box(c, x, y, w, h, r, fill) { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
  function disc(c, x, y, r, fill) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function oval(c, x, y, a, b, fill, turn) { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, a, b, turn || 0, 0, TAU); c.fill(); }
  function line(c, pts, color, width) { c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.stroke(); }
  function curve(c, p, color, width) { c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round'; c.beginPath(); c.moveTo(p[0], p[1]); c.bezierCurveTo(p[2], p[3], p[4], p[5], p[6], p[7]); c.stroke(); }
  function text(c, s, x, y, size, color, align) { c.font = '600 ' + size + 'px ' + NUM; c.fillStyle = color; c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); }
  function blade(c, x, y, long, wide, turn, a, b) { c.save(); c.translate(x, y); c.rotate(turn); c.fillStyle = lin(c, 0, -wide, 0, wide, [a || LEAF[0], b || LEAF[1]]); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(long * 0.25, -wide * 1.3, long * 0.75, -wide * 1.1, long, 0); c.bezierCurveTo(long * 0.75, wide * 1.1, long * 0.25, wide * 1.3, 0, 0); c.fill(); c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 1; c.beginPath(); c.moveTo(2, 0); c.lineTo(long - 3, 0); c.stroke(); c.restore(); }
  const SPOT = []; { let a = 37; const rnd = () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; for (let i = 0; i < 90; i++) SPOT.push({ u: rnd() * 2 - 1, v: rnd(), r: rnd(), p: rnd() * TAU }); }

  // ---------- room: painted once ----------
  function room(c, g) {
    const { w, h, desk: D } = g;
    c.clearRect(0, 0, w, h); c.fillStyle = lin(c, 0, 0, 0, D, ['#dff1f7', '#f3f7e6', '#fbefd0']); c.fillRect(0, 0, w, D);
    for (let x = 26; x < w; x += 98) { oval(c, x + 30, D - 30, 74, 46, 'rgba(126,178,96,.22)'); oval(c, x + 76, D - 12, 60, 40, 'rgba(86,148,84,.2)'); }
    c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 6; for (let x = 0; x <= w + 98; x += 98) { c.beginPath(); c.moveTo(x, 34); c.lineTo(x, D); c.stroke(); } [150, 268].forEach(y => { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); });
    c.strokeStyle = 'rgba(120,150,130,.28)'; c.lineWidth = 1; for (let x = 0; x <= w + 98; x += 98) { c.beginPath(); c.moveTo(x + 3.5, 34); c.lineTo(x + 3.5, D); c.stroke(); } [150, 268].forEach(y => { c.beginPath(); c.moveTo(0, y + 3.5); c.lineTo(w, y + 3.5); c.stroke(); });
    c.fillStyle = '#1f5a33'; c.fillRect(0, 0, w, 14); line(c, [[0, 16], [w, 16]], '#8a4c22', 5);
    for (let i = 0; i * 26 < w + 26; i++) { const x = i * 26, a = SPOT[i]; blade(c, x, 16, 24 + a.v * 9, 7, 0.7 + a.u * 0.5); blade(c, x + 11, 16, 22 + a.r * 9, 6.5, 2.1 + a.u * 0.4, '#5fae3e', '#2f7a2f'); if (i % 3 === 1) { for (let q = 0; q < 5; q++) disc(c, x + 5 + Math.cos(q * TAU / 5) * 4.6, 26 + Math.sin(q * TAU / 5) * 4.6, 3.6, i % 2 ? '#ff9ac0' : '#ffd46b'); disc(c, x + 5, 26, 2.6, i % 2 ? '#ffd46b' : PINK); } }
    c.fillStyle = lin(c, 0, D, 0, h, ['#c98a4b', '#a5672f', '#6e3d18']); c.fillRect(0, D, w, h - D); c.fillStyle = '#efc28a'; c.fillRect(0, D, w, 2.5);
    c.strokeStyle = 'rgba(70,30,5,.22)'; c.lineWidth = 1; for (let q = D + 16; q < h; q += 17) { c.beginPath(); c.moveTo(0, q); c.bezierCurveTo(w * 0.3, q + 4, w * 0.6, q - 5, w, q); c.stroke(); }
  }

  // ---------- the clock ----------
  function clockText(s, unit) { const v = Math.floor(s / (unit === 'h' ? 360 : 6) + 1e-6) / 10; return v.toFixed(1) + ' ' + unit; }
  function clock(c, g, s, on, unit) {
    const [x, y, r] = g.clock, day = unit === 'h'; oval(c, x + 4, y + 6, r + 7, r + 7, 'rgba(31,70,40,.25)');
    disc(c, x, y, r + 7, lin(c, 0, y - r, 0, y + r, ['#4f9a4a', '#2c6f35', '#17431f'])); disc(c, x, y, r, '#fffdf5');
    for (let i = 0; i < 60; i++) { if (day && i % 5) continue; const a = i * TAU / 60, big = i % 5 === 0; line(c, [[x + Math.sin(a) * (r - 3), y - Math.cos(a) * (r - 3)], [x + Math.sin(a) * (r - (big ? 11 : 7)), y - Math.cos(a) * (r - (big ? 11 : 7))]], INK, big ? 1.8 : 0.8); if (i % (day ? 15 : 10) === 0) text(c, String(day ? (i / 5 || 12) : (i || 60)), x + Math.sin(a) * (r - 19), y - Math.cos(a) * (r - 19), 12, INK); }
    text(c, unit, x, y + r * 0.34, 12, '#46606a'); const a = s / (day ? 43200 : 3600) * TAU; line(c, [[x - Math.sin(a) * 12, y + Math.cos(a) * 12], [x + Math.sin(a) * (r - 8), y - Math.cos(a) * (r - 8)]], PINK, 2.4); disc(c, x, y, 4.4, PINK);
    box(c, x - 46, y + r + 13, 92, 30, 8, '#17431f'); box(c, x - 41, y + r + 17, 82, 22, 5, on ? '#d9f2c4' : '#cfdccb'); text(c, clockText(s, unit), x, y + r + 28.5, 18, '#16302a');
  }

  // ---------- glass ----------
  function tubeGlass(c, x, y, w, h, level, fill) {
    const path = () => { c.beginPath(); c.moveTo(x - w, y - h); c.lineTo(x - w, y - 8); c.quadraticCurveTo(x - w, y, x - w + 8, y); c.lineTo(x + w - 8, y); c.quadraticCurveTo(x + w, y, x + w, y - 8); c.lineTo(x + w, y - h); };
    c.fillStyle = 'rgba(255,255,255,.35)'; path(); c.fill(); if (level) { c.save(); path(); c.clip(); c.fillStyle = fill; c.fillRect(x - w, y - level, 2 * w, level); c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(x - w, y - level, 2 * w, 1.6); c.restore(); }
    return () => { path(); c.strokeStyle = GLASS[2]; c.lineWidth = 2.4; c.stroke(); line(c, [[x - w + 6, y - h + 12], [x - w + 6, y - 18]], 'rgba(255,255,255,.8)', 2.6); };
  }
  // A thin tube lying on its ruler: `at` mm from zero stands a bubble or a coloured drop
  function lying(c, x, y, px, mm, at, paint) {
    box(c, x - 8, y + 6, mm * px + 16, 21, 3, lin(c, 0, y + 6, 0, y + 27, ['#ffe29a', '#f7cd74'])); for (let i = 0; i <= mm; i += 5) line(c, [[x + i * px, y + 7], [x + i * px, y + (i % 50 ? i % 10 ? 10 : 12 : 15)]], '#6b4a10', i % 50 ? 0.7 : 1.3); for (let i = 0; i <= mm; i += 50) text(c, String(i), x + i * px, y + 21, 11, '#4a3208');
    box(c, x - 14, y - 5, mm * px + 28, 10, 4, 'rgba(255,255,255,.75)'); c.strokeStyle = GLASS[2]; c.lineWidth = 1.4; c.strokeRect(x - 14, y - 5, mm * px + 28, 10); paint(x + at * px, y); return [x + at * px, y - 4];
  }
  const shade = (c, x, y, a) => oval(c, x, y, a, 9, 'rgba(50,20,0,.3)');

  // ---------- the water plant and its lamp ----------
  const RAY = { white: '255,236,150', red: '255,90,70', blue: '70,120,255', green: '70,200,90' };
  function pond(c, x, y, time, much) {   // a water plant with rings of small leaves
    [[-8, 4], [7, -6], [1, 10]].forEach(([dx, bend], n) => { curve(c, [x + dx * 0.4, y, x + dx, y - 30, x + dx + bend, y - 60, x + dx, y - 88 + n * 9], '#4c9a3a', 2.4); for (let i = 1; i < 9; i++) { const q = i / 9, X = x + dx * (0.4 + 0.6 * q) + bend * q * (1 - q) * 2, Y = y - q * (88 - n * 9); [-1, 1].forEach(s => { blade(c, X, Y, 13, 2.7, s > 0 ? -0.45 : Math.PI + 0.45, '#8fd05c', '#3f8f34'); }); } });
    if (much > 0) for (let i = 0; i < Math.min(16, 2 + much); i++) { const q = SPOT[i], p = (time * 0.4 + q.v) % 1; disc(c, x + q.u * 12 * (1 - p * 0.7), y - 74 - p * 62, 1.3 + q.r * 1.5, 'rgba(255,255,255,.95)'); }
  }
  function lightBench(c, g, s, time) {
    const x = g.x + 326, y = g.desk + 34, px = 6, lx = x - 26 - s.d * px, ly = y - 78, col = RAY[s.colour], on = s.phase === 'running', a = Math.min(0.85, 0.2 + 0.09 * K.light(s));
    const rail = [x - 26 - 42 * px, y + 12]; box(c, rail[0], rail[1], 42 * px + 10, 15, 3, lin(c, 0, rail[1], 0, rail[1] + 15, ['#ffe29a', '#f7cd74'])); for (let i = 0; i <= 40; i++) line(c, [[x - 26 - i * px, rail[1] + 1], [x - 26 - i * px, rail[1] + (i % 5 ? 4 : 7)]], '#6b4a10', i % 5 ? 0.7 : 1.3); for (let i = 0; i <= 40; i += 10) text(c, String(i), x - 26 - i * px, rail[1] + 11, 10, '#4a3208');
    c.fillStyle = lin(c, lx, 0, x + 24, 0, [`rgba(${col},${a})`, `rgba(${col},${a * 0.45})`]); c.beginPath(); c.moveTo(lx + 8, ly - 12); c.lineTo(x + 22, y - 128); c.lineTo(x + 22, y - 8); c.lineTo(lx + 8, ly + 12); c.fill();
    // the lamp on its foot
    shade(c, lx - 6, y + 4, 26); box(c, lx - 24, y - 2, 34, 7, 3, '#33474f'); line(c, [[lx - 8, y - 2], [lx - 8, ly]], '#41535a', 5); c.fillStyle = lin(c, 0, ly - 22, 0, ly + 22, ['#e2578f', '#c4126a', '#7d0a43']); c.beginPath(); c.moveTo(lx - 24, ly - 9); c.lineTo(lx + 6, ly - 22); c.lineTo(lx + 6, ly + 22); c.lineTo(lx - 24, ly + 9); c.closePath(); c.fill(); oval(c, lx + 6, ly, 5, 20, `rgb(${col})`); if (s.colour !== 'white') box(c, lx + 14, ly - 24, 4, 48, 2, `rgba(${col},.8)`);
    // the plant, the funnel over it and the narrow tube that collects the gas
    shade(c, x, y + 4, 38); const rim = tubeGlass(c, x, y, 26, 134, 122, 'rgba(150,206,216,.55)'); pond(c, x, y - 6, time, on ? K.gasRate(s) : 0); rim();
    const top = y - 194, mm = K.shown(s, s.time); line(c, [[x - 20, y - 92], [x - 4, y - 122], [x - 4, top + 4]], GLASS[2], 1.8); line(c, [[x + 20, y - 92], [x + 4, y - 122], [x + 4, top + 4]], GLASS[2], 1.8); box(c, x - 3, top, 6, 76, 1, 'rgba(150,206,216,.8)'); box(c, x - 3, top, 6, Math.max(2, mm * 0.8), 1, '#fffdf5'); box(c, x - 6, top - 7, 12, 9, 3, '#c4126a');
    return [x + 2, top + mm * 0.8];
  }

  // ---------- the shoot ----------
  function shootBench(c, g, s, time) {
    const x = g.x + 318, y = g.desk + 40, x0 = g.x + 34, px = 1.24, dark = s.air === 'dark', wind = s.air === 'wind' ? Math.sin(time * 7) * 0.09 + 0.12 : Math.sin(time * 1.1) * 0.02;
    if (s.air === 'wind') { const fx = x - (g === TALL ? 128 : 150), fy = y - 96; shade(c, fx, y - 22, 24); box(c, fx - 16, y - 30, 32, 7, 3, '#33474f'); line(c, [[fx, y - 30], [fx, fy]], '#41535a', 5); disc(c, fx, fy, 27, 'rgba(255,255,255,.7)'); for (let i = 0; i < 3; i++) { const a = time * 14 + i * TAU / 3; c.save(); c.translate(fx, fy); c.rotate(a); oval(c, 12, 0, 12, 6, 'rgba(13,92,107,.75)'); c.restore(); } c.strokeStyle = '#0d5c6b'; c.lineWidth = 2.4; c.beginPath(); c.arc(fx, fy, 27, 0, TAU); c.stroke(); disc(c, fx, fy, 5, PINK); for (let i = 0; i < 4; i++) { const p = (time * 1.4 + i / 4) % 1, Y = fy - 24 + i * 15; line(c, [[fx + 34 + p * 40, Y], [fx + 50 + p * 40, Y]], `rgba(255,255,255,${(1 - p).toFixed(2)})`, 2.4); } }
    shade(c, x, y + 6, 36); const to = lying(c, x0, y, px, 200, K.shown(s, s.time), (X, Y) => { box(c, x0 - 13, Y - 4, 240 * px + 6, 8, 3, 'rgba(110,190,214,.75)'); box(c, X - 9, Y - 4, 9, 8, 4, '#fffdf5'); line(c, [[X, Y - 4], [X, Y + 4]], PINK, 1.6); });
    // the upright glass with the stem in it
    line(c, [[x0 + 200 * px + 12, y], [x, y], [x, y - 40]], GLASS[2], 13); line(c, [[x0 + 200 * px + 12, y], [x, y], [x, y - 38]], '#8ccbdc', 9); box(c, x - 13, y - 50, 26, 15, 4, '#c4126a');
    c.save(); c.translate(x, y - 48); c.rotate(wind); curve(c, [0, 8, -4, -30, 5, -70, 0, -112], '#4c8a2e', 4.6); [[-24, 1], [-40, -1], [-58, 1], [-74, -1], [-90, 1], [-100, -1]].forEach(([q, d], i) => { const t = d > 0 ? -0.35 - i * 0.05 : Math.PI + 0.35 + i * 0.05; blade(c, 0, q, 47 - i * 3, 12.5, t + Math.sin(time * 2 + i) * 0.03); if (s.grease !== 'none') blade(c, d * 5, q + (s.grease === 'upper' ? -2 : 2), 36 - i * 3, 5, t, 'rgba(255,255,235,.75)', 'rgba(255,250,210,.75)'); }); blade(c, 0, -110, 36, 9, -1.3); blade(c, 0, -110, 34, 9, -1.9); c.restore();
    if (s.air === 'humid') { c.fillStyle = 'rgba(210,235,245,.35)'; c.strokeStyle = 'rgba(120,160,176,.8)'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(x - 9, y - 52); c.bezierCurveTo(x - 72, y - 80, x - 66, y - 208, x, y - 206); c.bezierCurveTo(x + 66, y - 208, x + 72, y - 80, x + 9, y - 52); c.closePath(); c.fill(); c.stroke(); for (let i = 0; i < 22; i++) { const q = SPOT[i + 10]; disc(c, x + q.u * 48, y - 78 - q.v * 116, 1.3 + q.r, 'rgba(255,255,255,.9)'); } }
    if (dark) { c.fillStyle = 'rgba(12,22,48,.5)'; c.beginPath(); c.roundRect(x - 68, y - 216, 136, 172, 12); c.fill(); disc(c, x + 46, y - 194, 9, '#f6efc0'); disc(c, x + 50, y - 197, 8, 'rgba(24,34,60,.95)'); }
    return to;
  }

  // ---------- the seeds in their closed tube ----------
  function bean(c, x, y, r, turn, dead) { oval(c, x, y, r, r * 0.72, dead ? '#b7a98c' : '#7fae3c', turn); oval(c, x - r * 0.2, y - r * 0.22, r * 0.42, r * 0.2, 'rgba(255,255,255,.45)', turn); }
  function seedBench(c, g, s) {
    const x = g.x + 318, y = g.desk + 44, x0 = g.x + 36, mm = 150, px = 1.62, foot = y - 4, n = Math.round(s.mass * 2.2);
    // the water bath with its thermometer
    shade(c, x, y + 4, 56); const rim = tubeGlass(c, x, y, 50, 128, 108, 'rgba(120,186,204,.5)');
    const in1 = tubeGlass(c, x, foot - 6, 20, 150, 0); box(c, x - 18, foot - 24, 36, 16, 6, '#f7f4ea'); for (let i = 0; i < 16; i++) disc(c, x - 15 + (i % 8) * 4.3, foot - 20 + Math.floor(i / 8) * 7, 1.6, '#d8d2be'); line(c, [[x - 19, foot - 27], [x + 19, foot - 27]], '#7a8f98', 2);
    for (let i = 0; i < n; i++) { const X = x - 13 + (i % 4) * 8.8 + (Math.floor(i / 4) % 2) * 1.5, Y = foot - 34 - Math.floor(i / 4) * 8.4; if (s.seeds === 'beads') { disc(c, X, Y, 4.6, '#8fd0e6'); disc(c, X - 1.4, Y - 1.4, 1.4, '#fff'); } else { bean(c, X, Y, 5, SPOT[i].u, s.seeds !== 'sprouting'); if (s.seeds === 'sprouting') curve(c, [X + 3, Y, X + 7, Y - 2, X + 6, Y - 5, X + 9, Y - 6], '#fffbe8', 1.8); } }
    in1(); rim(); box(c, x - 23, foot - 166, 46, 14, 4, '#c4126a');
    line(c, [[x + 38, y - 158], [x + 38, y - 22]], '#ffffff', 6); line(c, [[x + 38, y - 22 - 118 * s.t / 45], [x + 38, y - 22]], PINK, 2.4); disc(c, x + 38, y - 20, 4.4, PINK); box(c, x - 134, y - 34, 72, 38, 8, '#17431f'); box(c, x - 129, y - 29, 62, 28, 5, '#d9f2c4'); text(c, s.t + ' °C', x - 98, y - 14, 18, '#16302a');
    // the side tube with its red drop, which is drawn towards the seeds
    const ty = foot - 184; line(c, [[x, foot - 160], [x, ty], [x0 + mm * px + 12, ty]], GLASS[2], 8); line(c, [[x, foot - 160], [x, ty], [x0 + mm * px + 12, ty]], '#fbfdfc', 5);
    return lying(c, x0, ty, px, mm, K.shown(s, s.time), (X, Y) => { box(c, X - 10, Y - 4, 10, 8, 3, '#e0351f'); line(c, [[X, Y - 4], [X, Y + 4]], '#7d0a43', 1.6); });
  }

  // ---------- seeds on wet paper ----------
  // One mung bean: grown 0 is dry, 1 has a root and a shoot
  function sprout(c, x, y, r, grown, turn, wet) {
    if (grown > 0) { c.save(); c.translate(x, y); c.rotate(turn); const q = Math.min(1, grown); curve(c, [r * 0.8, r * 0.1, r * (0.8 + 0.8 * q), r * 0.1, r * (0.9 + 1.0 * q), r * 1.3 * q, r * (0.9 + 1.3 * q), r * 1.9 * q], '#fffdf2', r * 0.42); curve(c, [r * 0.8, r * 0.1, r * (0.8 + 0.8 * q), r * 0.1, r * (0.9 + 1.0 * q), r * 1.3 * q, r * (0.9 + 1.3 * q), r * 1.9 * q], 'rgba(120,100,50,.4)', 1); c.restore(); }
    oval(c, x, y, r * (wet ? 1.12 : 1), r * (wet ? 0.82 : 0.72), '#5f8f2c', turn); oval(c, x, y, r * (wet ? 1.0 : 0.88), r * (wet ? 0.7 : 0.6), '#7fae3c', turn); oval(c, x - r * 0.25, y - r * 0.25, r * 0.42, r * 0.18, 'rgba(255,255,255,.5)', turn);
  }
  const grown = (s, i) => Math.max(0, Math.min(1, (s.time - K.outAt(s, i)) / (K.outAt(s, 10) * 0.7) * 0.65 + 0.35)) * (s.time > 0 && s.time >= K.outAt(s, i) - 1e-6 ? 1 : 0);
  const PLACE = []; { const order = [7, 13, 2, 16, 10, 4, 18, 0, 11, 6, 15, 3, 9, 19, 12, 1, 17, 8, 14, 5], ring = [[0.24, 4, 0.4], [0.56, 7, 0.1], [0.86, 9, 0.3]]; const spots = []; ring.forEach(([r, n, a]) => { for (let i = 0; i < n; i++) spots.push([Math.cos(a + i * TAU / n) * r, Math.sin(a + i * TAU / n) * r]); }); order.forEach(i => PLACE.push(spots[i])); }
  function sproutBench(c, g, s) {
    const r = g === TALL ? 112 : 112, x = g.x + (g === TALL ? 196 : 176), y = g.desk - (g === TALL ? 40 : 34), wet = s.missing !== 'water';
    oval(c, x + 4, y + 9, r + 12, r + 10, 'rgba(50,20,0,.28)'); disc(c, x, y, r + 9, lin(c, 0, y - r, 0, y + r, ['#eef7f8', '#b9d3da'])); disc(c, x, y, r + 3, wet ? '#4d6f7c' : '#a9b3a6'); if (s.missing === 'air') disc(c, x, y, r + 3, 'rgba(60,150,196,.45)');
    for (let i = 0; i < K.SEEDS; i++) { const [u, v] = PLACE[i]; sprout(c, x + u * r * 0.9, y + v * r * 0.9, 10.5, isFinite(K.halfTime(s)) ? grown(s, i) : 0, SPOT[i].p, wet && s.time > 0); }
    if (s.missing === 'air') for (let i = 0; i < 9; i++) { const q = SPOT[i + 40]; oval(c, x + q.u * r * 0.6, y + (q.v * 2 - 1) * r * 0.7, 12, 2.4, 'rgba(255,255,255,.4)'); }
    if (s.missing === 'light') { c.save(); c.beginPath(); c.arc(x, y, r + 9, 0, TAU); c.clip(); c.fillStyle = 'rgba(12,22,48,.34)'; c.fillRect(x - r - 10, y - r - 10, 2 * r + 20, 2 * r + 20); c.restore(); }
    c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, r + 5, Math.PI * 1.06, Math.PI * 1.45); c.stroke();
    const bx = x + (g === TALL ? 116 : 150), by = y + (g === TALL ? 76 : 40); box(c, bx - 38, by - 21, 76, 42, 9, '#17431f'); box(c, bx - 32, by - 15, 64, 30, 6, '#d9f2c4'); text(c, s.t + ' °C', bx, by + 1, 20, '#16302a');
  }

  // ---------- the paper strip in its jar ----------
  const PIGMENT = { carotene: '#f0920c', xanthophyll: '#ecd01e', chlorophyllA: '#1f7f6e', chlorophyllB: '#86ae1c', anthocyanin: '#b3123f' };
  const MM = 1.42;
  function leafBench(c, g, s) {
    const x = g.jar, y = g.desk + 48, base = y - 34, F = K.front(s.time), top = base - 150 * MM - 6, w = 23, list = K.STRIPS[s.strip];
    shade(c, x + 6, y + 5, 62); const rim = tubeGlass(c, x, y, 46, 268, 22, 'rgba(206,226,190,.75)'); box(c, x - 52, y - 276, 104, 12, 4, lin(c, 0, y - 276, 0, y - 264, ['#d9a066', '#a56a35', '#7d4a22'])); line(c, [[x - 8, y - 266], [x - 8, top + 4]], '#7a8f98', 2);
    box(c, x - 8 - w, top, 2 * w, base - top + 22, 1, '#fffef8'); box(c, x - 8 - w, base - F * MM, 2 * w, F * MM + 22, 0, 'rgba(150,176,140,.24)'); if (s.time > 0) line(c, [[x - 8 - w + 2, base - F * MM], [x - 8 + w - 2, base - F * MM]], '#6d8a5c', 1.4);
    line(c, [[x - 8 - w + 2, base], [x - 8 + w - 2, base]], '#59646a', 1); if (!s.time) { oval(c, x - 8, base, 12, 3.4, s.strip === 'autumn' ? '#d9a81c' : s.strip === 'red' ? '#7a2a30' : '#2c6a22'); }
    else list.slice().reverse().forEach(p => { const at = base - (p === s.spot ? K.spotAt(s, s.time) : K.RF[p] * F) * MM; oval(c, x - 8, at, 13, 2.6 + Math.min(2.2, F / 40), PIGMENT[p]); });
    const rx = x + 19; box(c, rx, top, 22, base - top + 8, 2, lin(c, rx, 0, rx + 22, 0, ['#ffe29a', '#f7cd74'])); for (let i = 0; i <= 150; i += 2) line(c, [[rx + 1, base - i * MM], [rx + (i % 10 ? 4 : 7), base - i * MM]], '#6b4a10', i % 10 ? 0.6 : 1.1); for (let i = 0; i <= 140; i += 20) text(c, String(i), rx + 14.5, base - i * MM, 10, '#4a3208');
    rim(); return [[x + 2, base - F * MM], [x + 2, base - K.spotAt(s, s.time) * MM]];
  }

  // ---------- the round views ----------
  function lens(c, x, y, r, to, inside) {
    if (to) { c.setLineDash([5, 5]); line(c, [[x, y], to], PINK, 1.6); c.setLineDash([]); }
    disc(c, x + 3, y + 5, r + 7, 'rgba(31,70,40,.25)'); disc(c, x, y, r + 7, lin(c, 0, y - r, 0, y + r, ['#4f9a4a', '#1f5a33'])); c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); inside(); c.restore(); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.6; c.beginPath(); c.arc(x, y, r - 1, Math.PI * 1.05, Math.PI * 1.55); c.stroke();
  }
  // A ruler close up, a small line for each mm. flat: it lies along the tube; otherwise it stands. v: the value in the middle
  function ruler(c, x, y, r, v, flat, up) {
    const px = r / 8.5; c.fillStyle = '#ffe29a'; if (flat) c.fillRect(x - r, y + 8, 2 * r, r); else c.fillRect(x + 4, y - r, r, 2 * r);
    for (let q = Math.ceil(v - 10); q <= v + 10; q++) { if (q < 0) continue; const d = (q - v) * px, big = q % 5 === 0, n = big ? 22 : 13; if (flat) line(c, [[x + d, y + 9], [x + d, y + 9 + n]], INK, big ? 2 : 1.2); else line(c, [[x + 5, y + (up ? -d : d)], [x + 5 + n, y + (up ? -d : d)]], INK, big ? 2 : 1.2); if (big) { if (flat) text(c, String(q), x + d, y + 44, 17, INK); else text(c, String(q), x + 44, y + (up ? -d : d), 17, INK); } }
  }
  function viewGas(c, g, v, to) {   // the lower edge of the gas in its narrow tube; the scale counts downwards from the closed end
    const [x, y, r] = g.view; lens(c, x, y, r, to, () => { c.fillStyle = '#fbfaf3'; c.fillRect(x - r, y - r, 2 * r, 2 * r); box(c, x - 34, y - r, 34, 2 * r, 0, '#a9d6de'); c.fillStyle = '#fffef9'; c.beginPath(); c.moveTo(x - 34, y - r); c.lineTo(x, y - r); c.lineTo(x, y - 5); c.quadraticCurveTo(x - 17, y + 5, x - 34, y - 5); c.fill(); line(c, [[x - 34, y - r], [x - 34, y + r]], GLASS[2], 3); line(c, [[x, y - r], [x, y + r]], GLASS[2], 3); ruler(c, x, y, r, v, false, false); line(c, [[x - 17, y], [x + 28, y]], PINK, 1.8); text(c, 'mm', x - r * 0.62, y + r * 0.1, 15, '#46606a'); });
  }
  function viewTube(c, g, v, red, to) {   // the front of the bubble or of the red drop above the lying ruler
    const [x, y, r] = g.view; lens(c, x, y, r, to, () => { c.fillStyle = '#fbfaf3'; c.fillRect(x - r, y - r, 2 * r, 2 * r); const h = 30, t = y - 8 - h; c.fillStyle = red ? '#ffffff' : '#a9d6de'; c.fillRect(x - r, t, 2 * r, h); c.fillStyle = red ? '#e0351f' : '#fffef9'; const w = red ? 44 : 56; c.beginPath(); if (red) { c.moveTo(x - w, t); c.quadraticCurveTo(x - w + 9, t + h / 2, x - w, t + h); c.lineTo(x, t + h); c.quadraticCurveTo(x - 8, t + h / 2, x, t); } else c.roundRect(x - w, t + 1, w, h - 2, 13); c.fill(); line(c, [[x - r, t], [x + r, t]], GLASS[2], 3); line(c, [[x - r, t + h], [x + r, t + h]], GLASS[2], 3); ruler(c, x, y - 10, r, v, true); line(c, [[x, t - 8], [x, y + 20]], PINK, 1.8); text(c, 'mm', x, y + r * 0.66, 15, '#46606a'); });
  }
  function viewSeed(c, g, s) {   // one seed close up as it grows
    const [x, y, r] = g.view, q = isFinite(K.halfTime(s)) ? grown(s, 4) : 0; lens(c, x, y, r, null, () => { c.fillStyle = s.missing === 'air' ? '#4590ab' : s.missing === 'water' ? '#a9b3a6' : '#4d6f7c'; c.fillRect(x - r, y - r, 2 * r, 2 * r); for (let i = 0; i < 34; i++) { const a = SPOT[i]; line(c, [[x + a.u * r, y - r + a.v * 2 * r], [x + a.u * r + Math.cos(a.p) * 16, y - r + a.v * 2 * r + Math.sin(a.p) * 16]], 'rgba(255,255,255,.13)', 1.2); } sprout(c, x - 14, y - 16, 36, q, 0.15, s.missing !== 'water' && s.time > 0); });
  }
  function viewStrip(c, g, s, to) {   // the front of the solvent above, the marked spot below
    const F = K.front(s.time), v = [F, K.spotAt(s, s.time)];
    g.pair.forEach(([x, y, r], n) => lens(c, x, y, r, s.time ? to[n] : null, () => { c.fillStyle = '#fffef8'; c.fillRect(x - r, y - r, 2 * r, 2 * r); if (!n) { c.fillStyle = 'rgba(150,176,140,.3)'; c.fillRect(x - r, y, r + 4, r); line(c, [[x - r, y], [x + 4, y]], '#6d8a5c', 2.4); } else { c.fillStyle = 'rgba(150,176,140,.3)'; c.fillRect(x - r, y - r, r + 4, 2 * r); if (s.time) oval(c, x - 40, y, 26, 14, PIGMENT[s.spot]); else oval(c, x - 40, y, 24, 7, '#2c6a22'); } c.fillStyle = '#ffe29a'; c.fillRect(x - 12, y - r, r, 2 * r); ruler(c, x - 16, y, r, v[n], false, true); line(c, [[x - 40, y], [x + 8, y]], PINK, 1.8); }));
  }

  /* ---------- pictures for setting up ---------- */
  const svg = (w, h, inside) => `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${inside}</svg>`;
  const leaves = (x, y) => [0, 1, 2, 3, 4].map(i => `<path d="M${x} ${y - i * 17}q14 -14 30 -8q-12 14 -30 8q-14 -14 -30 -8q12 14 30 8" style="fill:#5fae3e;stroke:#1f6428;stroke-width:1.4"/>`).join('');
  function lamp(d) { return svg(340, 170, `<path d="M74 66L262 30V138L74 96z" style="fill:#ffec96;stroke:none"/><path d="M34 70L66 58V104L34 92z" style="fill:#c4126a;stroke:none"/><path class="bold" d="M50 100V140M30 142h40"/><path d="M280 142V56" style="stroke:#3f8f34;stroke-width:4"/>${leaves(280, 126)}<path class="bold" d="M68 156H278M68 156l9 -5M68 156l9 5M278 156l-9 -5M278 156l-9 5"/><rect x="138" y="143" width="70" height="25" rx="6" style="fill:#fff;stroke:none"/><text x="173" y="162">${d} cm</text>`); }
  function grid(q) {   // the leaf on squared paper, one square is 1 cm
    const s = 38; let g = ''; for (let i = 0; i <= 9; i++) g += `<path d="M${10 + i * s} 10V${10 + 6 * s}"/>`; for (let j = 0; j <= 6; j++) g += `<path d="M10 ${10 + j * s}H${10 + 9 * s}"/>`;
    const at = k => [k, q.wide * Math.pow(1 - k * k, 0.8)], P = (k, sign) => { const [u, v] = at(k), a = q.turn, X = u * q.long, Y = v * sign; return (10 + (q.x + X * Math.cos(a) - Y * Math.sin(a)) * s).toFixed(1) + ' ' + (10 + (q.y + X * Math.sin(a) + Y * Math.cos(a)) * s).toFixed(1); };
    let d = 'M' + P(-1, 1); for (let i = -19; i <= 20; i++) d += 'L' + P(i / 20, 1); for (let i = 19; i >= -20; i--) d += 'L' + P(i / 20, -1);
    return svg(362, 262, `<path d="${d}z" style="fill:#8fd05c;stroke:#1f6428;stroke-width:2"/><path d="M${P(-1, 0)}L${P(1, 0)}" style="stroke:#1f6428;stroke-width:1.4"/><g style="stroke-width:1">${g}</g><path class="bold" d="M10 248h38M10 243v10M48 243v10"/><text x="80" y="254">1 cm</text>`);
  }
  function bore(r) { return svg(300, 170, `<circle cx="110" cy="85" r="74" style="fill:#dbeaee" class="bold"/><circle cx="110" cy="85" r="52" style="fill:#fff" class="bold"/><path d="M110 85H162" style="stroke:#c4126a;stroke-width:3"/><circle cx="110" cy="85" r="4" fill="#c4126a"/><path d="M136 80L206 48"/><text x="246" y="44">${r} mm</text>`); }
  function twenty(n) {   // 20 seeds, n of them with a root
    const seat = [3, 11, 17, 6, 14, 0, 9, 19, 5, 12, 2, 16, 8, 1, 18, 10, 4, 15, 7, 13]; let s = ''; for (let i = 0; i < 20; i++) { const x = 38 + (i % 5) * 66, y = 30 + Math.floor(i / 5) * 50; if (seat[i] < n) s += `<path d="M${x + 11} ${y + 2}q14 0 15 12t7 13" style="stroke:#fff;stroke-width:7;stroke-linecap:round"/><path d="M${x + 11} ${y - 2}q18 0 19 14t7 13M${x + 11} ${y + 5}q10 0 11 11t7 13"/>`; s += `<ellipse cx="${x}" cy="${y}" rx="14" ry="10" style="fill:#7fae3c;stroke:#466f1c;stroke-width:1.6"/>`; } return svg(350, 214, s);
  }
  function paper(mm) {   // the strip lying down: zero of the ruler at the pencil line, the front of the solvent at mm
    const x = v => 26 + v * 2.42; let s = `<rect x="4" y="16" width="352" height="56" style="fill:#fffef8" class="bold"/><rect x="4" y="16" width="${x(mm) - 4}" height="56" style="fill:#d5e2c8;stroke:none"/><path d="M${x(mm)} 16v56" style="stroke:#c4126a;stroke-width:2.4"/><path d="M${x(0)} 20v48"/>` + [['carotene', 0.95], ['xanthophyll', 0.71], ['chlorophyllA', 0.65], ['chlorophyllB', 0.45]].map(([p, f]) => `<ellipse cx="${x(mm * f)}" cy="44" rx="6" ry="16" style="fill:${PIGMENT[p]};stroke:none"/>`).join('') + '<rect x="4" y="80" width="352" height="46" style="fill:#ffe29a;stroke:none"/>';
    for (let v = 0; v <= 134; v++) s += `<path d="M${x(v)} 81v${v % 10 ? v % 5 ? 8 : 12 : 18}" style="stroke-width:${v % 5 ? 0.8 : 1.5}"/>` + (v % 20 ? '' : `<text x="${x(v)}" y="118" style="font-size:15px">${v}</text>`); return svg(360, 132, s);
  }

  const api = { TALL, WIDE, PINK, INK, PIGMENT, room, clock, clockText, lightBench, shootBench, seedBench, sproutBench, leafBench, viewGas, viewTube, viewSeed, viewStrip, lamp, grid, bore, twenty, paper, line, disc, text };
  root.PlantDraw = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
