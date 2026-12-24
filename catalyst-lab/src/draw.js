/* Pictures of the seven benches. Knows nothing about words: it is given what stands on the bench (b), how far the waiting has gone (b.q, 0 to 1) and whether it is going on (b.busy).
   b.secret: in Practical Mode the picture shows a letter and never what the student has to find out.
   Sizes are in scene units: 390 x 464 on a phone and 650 x 440 on a wide screen. Only formulas, letters and numbers are written on the canvas. */
(function (root) {
  const K = root.CatalystKernel || require('./kernel.js');
  const TAU = Math.PI * 2, NUM = '"OL Barlow", "Segoe UI", Roboto, sans-serif';
  const TALL = { w: 390, h: 464, desk: 402, mid: 195, a: 112, b: 288, lens: [302, 150] }, WIDE = { w: 650, h: 440, desk: 376, mid: 325, a: 226, b: 440, lens: [540, 150] };
  const INK = '#10282f', BLUEBLACK = '#1b1f48', PINK = '#c4126a', LINE = 'rgba(92,128,138,.9)';

  // ---------- brush helpers ----------
  function lin(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => (Array.isArray(s) ? g.addColorStop(s[0], s[1]) : g.addColorStop(i / (stops.length - 1), s))); return g; }
  function box(c, x, y, w, h, r, fill) { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
  function disc(c, x, y, r, fill) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function oval(c, x, y, a, b, fill) { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, TAU); c.fill(); }
  function line(c, pts, color, width) { c.strokeStyle = color; c.lineWidth = width; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.stroke(); }
  function poly(c, pts, fill) { c.fillStyle = fill; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.closePath(); c.fill(); }
  function text(c, s, x, y, size, color, align) { c.font = '600 ' + size + 'px ' + NUM; c.fillStyle = color; c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); }
  const part = (hex, s) => parseInt(hex.slice(1), 16) >> s & 255, hexOf = v => '#' + v.map(x => Math.round(x).toString(16).padStart(2, '0')).join('');
  const rgba = (hex, a) => 'rgba(' + [16, 8, 0].map(s => part(hex, s)).join() + ',' + Math.max(0, a).toFixed(3) + ')';
  const mix = (a, b, q) => hexOf([16, 8, 0].map(s => part(a, s) + (part(b, s) - part(a, s)) * q)), shade = (hex, k) => (k < 0 ? mix(hex, '#000000', -k) : mix(hex, '#ffffff', k));
  const step = (q, a, b) => { const x = Math.max(0, Math.min(1, (q - a) / (b - a))); return x * x * (3 - 2 * x); };
  // The same scatter every time, so that nothing flickers between frames.
  const SPOT = []; { let a = 7; const rnd = () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; for (let i = 0; i < 260; i++) SPOT.push({ u: rnd() * 2 - 1, v: rnd(), r: rnd(), p: rnd() * TAU }); }

  // ---------- room: painted once ----------
  function room(c, g) {
    const { w, h, desk: D } = g, wide = w > 500; c.clearRect(0, 0, w, h);
    c.fillStyle = lin(c, 0, 0, 0, D, ['#f7e9d2', '#f2d9b4', '#e8c493']); c.fillRect(0, 0, w, D);
    const T = 52, y0 = D - 3 * T; for (let r = 0; r < 3; r++) for (let i = 0; i * T < w; i++) box(c, i * T + 1.5, y0 + r * T + 1.5, T - 3, T - 3, 3, lin(c, 0, y0 + r * T, 0, y0 + r * T + T, (i + r) % 4 ? ['#2f8f92', '#1f7479'] : ['#e8f0e4', '#cfdfd2']));   // glazed tiles
    c.fillStyle = PINK; c.fillRect(0, y0 - 9, w, 8);
    const y = 54, bottle = (x, col, k) => { oval(c, x + 2, y, 14 * k, 3, 'rgba(70,34,8,.25)'); box(c, x - 11 * k, y - 28 * k, 22 * k, 28 * k, 4, 'rgba(236,244,246,.95)'); box(c, x - 9 * k, y - 18 * k, 18 * k, 16 * k, 3, col); box(c, x - 5 * k, y - 38 * k, 10 * k, 11 * k, 2, 'rgba(214,232,236,.95)'); box(c, x - 6 * k, y - 43 * k, 12 * k, 7 * k, 2, '#7a3a20'); };
    [['#6b2a10', 1], ['#c98f2e', 0.85], ['#1f7479', 1], ['#e9eef0', 0.9], ['#a5305c', 1], ['#3d5a9a', 0.85]].forEach(([col, k], i) => bottle(w * (wide ? [0.06, 0.13, 0.21, 0.74, 0.83, 0.92] : [0.08, 0.19, 0.31, 0.7, 0.82, 0.93])[i], col, k));
    box(c, 0, y, w, 8, 0, lin(c, 0, y, 0, y + 8, ['#9a6a3e', '#6a4322'])); c.fillStyle = 'rgba(60,30,10,.16)'; c.fillRect(0, y + 8, w, 7);
    c.fillStyle = lin(c, 0, D - 30, 0, D, ['rgba(20,40,40,0)', 'rgba(20,40,40,.3)']); c.fillRect(0, D - 30, w, 30);
    c.fillStyle = lin(c, 0, D, 0, h, ['#5b3a26', '#3a2416']); c.fillRect(0, D, w, h - D); c.fillStyle = '#c08a5c'; c.fillRect(0, D, w, 2.5); c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(0, D + 2.5, w, 3);
  }
  const card = (c, x, y, w, h, dark) => { box(c, x + 4, y + 5, w, h, 4, 'rgba(12,44,46,.24)'); box(c, x, y, w, h, 4, lin(c, 0, y, 0, y + h, dark ? ['#1d3a44', '#142a32'] : ['#ffffff', '#f6f6ee'])); };   // dark: behind what is white
  function label(c, s, x, y, max) { if (!s) return; let z = 16; c.font = '600 ' + z + 'px ' + NUM; while (c.measureText(s).width > (max || 130) - 14 && z > 10) c.font = '600 ' + --z + 'px ' + NUM; const w = c.measureText(s).width + 16; box(c, x - w / 2 + 1, y - 10, w, 23, 4, 'rgba(60,30,6,.3)'); box(c, x - w / 2, y - 12, w, 23, 4, '#fffdf2'); text(c, s, x, y, z, '#10282f'); }
  function pill(c, x, y, s) {   // a small clock and the time that has passed
    c.font = '600 16px ' + NUM; const w = c.measureText(s).width + 42; box(c, x - w / 2, y - 15, w, 30, 15, '#083f4b'); disc(c, x - w / 2 + 16, y, 9, '#fffdf2'); line(c, [[x - w / 2 + 16, y - 6], [x - w / 2 + 16, y], [x - w / 2 + 20, y + 3]], '#c4126a', 2); text(c, s, x + 12, y + 0.5, 16, '#fff');
  }


  // ---------- instruments and glass ----------
  /* A lens on a scale.  at: the reading in the middle;  u: how many units one mark is wide;  down: the numbers grow downwards, as on a cylinder that stands on its head;
     big: every how many marks a number stands;  paint: what lies beside the scale */
  function lens(c, x, y, r, o, from) {
    c.strokeStyle = 'rgba(16,40,47,.55)'; c.lineWidth = 2; c.setLineDash([5, 5]); c.beginPath(); c.moveTo(x, y); c.lineTo(from[0], from[1]); c.stroke(); c.setLineDash([]); disc(c, from[0], from[1], 4, PINK);
    disc(c, x + 3, y + 5, r + 5, 'rgba(12,44,46,.25)'); c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); c.fillStyle = '#fffdf6'; c.fillRect(x - r, y - r, 2 * r, 2 * r); if (o.paint) o.paint(x, y, r);
    for (let v = Math.max(0, Math.floor(o.at - r / o.u) - 1); v <= o.at + r / o.u + 1; v++) {
      const d = (v - o.at) * o.u * (o.down ? 1 : -1), big = v % o.big === 0, X = x - r * 0.1; line(c, [[X, y + d], [X + (big ? 22 : v % 5 ? 12 : 17), y + d]], INK, big ? 2 : 1.3); if (big && Math.abs(d) < r - 14) text(c, String(v), X + 27, y + d + 0.5, 17, INK, 'left');
    }
    c.restore(); rim(c, x, y, r); label(c, o.unit, x, y + r + 6, 60);
  }
  function rim(c, x, y, r) { c.strokeStyle = '#0f5c6b'; c.lineWidth = 5; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1.4; c.beginPath(); c.arc(x, y, r - 3, 0, TAU); c.stroke(); }
  // A round picture that shows a small place larger
  function look(c, x, y, r, from, paint) { c.strokeStyle = 'rgba(16,40,47,.45)'; c.lineWidth = 2; c.setLineDash([5, 5]); c.beginPath(); c.moveTo(x, y); c.lineTo(from[0], from[1]); c.stroke(); c.setLineDash([]); disc(c, x + 3, y + 5, r + 5, 'rgba(12,44,46,.25)'); c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); c.fillStyle = '#eef4e6'; c.fillRect(x - r, y - r, 2 * r, 2 * r); paint(); c.restore(); rim(c, x, y, r); }
  function beaker(c, x, base, w, h, level, fill, inside) {   // level: height of the liquid
    oval(c, x + 4, base + 1, w * 0.55, 6, 'rgba(0,0,0,.28)'); const wall = () => { c.beginPath(); c.moveTo(x - w / 2, base - h); c.lineTo(x - w / 2, base - 10); c.quadraticCurveTo(x - w / 2, base, x - w / 2 + 10, base); c.lineTo(x + w / 2 - 10, base); c.quadraticCurveTo(x + w / 2, base, x + w / 2, base - 10); c.lineTo(x + w / 2, base - h); };
    c.save(); wall(); c.closePath(); c.clip(); c.fillStyle = 'rgba(240,248,250,.45)'; c.fillRect(x - w / 2, base - h, w, h); if (inside) inside(); c.fillStyle = fill; c.fillRect(x - w / 2, base - level, w, level); c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(x - w / 2, base - level, w, 2); c.restore();
    c.strokeStyle = '#6f939d'; c.lineWidth = 3; wall(); c.stroke(); box(c, x - w / 2 + 7, base - h + 12, 4, h - 34, 2, 'rgba(255,255,255,.6)');
  }
  function thermometer(c, x, top, base, t, tag) { const h = base - top; box(c, x - 4.5, top, 9, h, 4, 'rgba(238,247,249,.95)'); c.strokeStyle = 'rgba(92,128,138,.8)'; c.lineWidth = 1.2; c.strokeRect(x - 4.5, top, 9, h); const m = 24 + Math.min(1, t / 70) * (h - 44); box(c, x - 1.5, base - m, 3, m - 4, 1, '#d1232a'); disc(c, x, base - 6, 6.5, '#d1232a'); if (tag) label(c, tag, x, top - 13, 80); }
  function flask(c, x, base, w, h, level, fill, inside, open) {   // a conical flask, with a stopper unless it is open
    const n = 14, wall = () => { c.beginPath(); c.moveTo(x - n, base - h); c.lineTo(x - n, base - h * 0.7); c.lineTo(x - w / 2, base - 10); c.quadraticCurveTo(x - w / 2, base, x - w / 2 + 12, base); c.lineTo(x + w / 2 - 12, base); c.quadraticCurveTo(x + w / 2, base, x + w / 2, base - 10); c.lineTo(x + n, base - h * 0.7); c.lineTo(x + n, base - h); };
    oval(c, x + 4, base + 1, w * 0.52, 6, 'rgba(0,0,0,.28)'); c.save(); wall(); c.closePath(); c.clip(); c.fillStyle = 'rgba(244,250,251,.62)'; c.fillRect(x - w / 2, base - h, w, h); c.fillStyle = fill; c.fillRect(x - w / 2, base - level, w, level); c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(x - w / 2, base - level, w, 1.6); if (inside) inside(); c.restore();
    c.strokeStyle = '#6f939d'; c.lineWidth = 3; wall(); c.stroke(); line(c, [[x - w * 0.3, base - 26], [x - w * 0.16, base - h * 0.52]], 'rgba(255,255,255,.7)', 4); if (!open) poly(c, [[x - n - 3, base - h - 9], [x + n + 3, base - h - 9], [x + n - 1, base - h + 10], [x - n + 1, base - h + 10]], '#8a5a34');
  }
  function bubbles(c, x, w, base, h, n, time, size = 2.4) { for (let i = 0; i < n; i++) { const s = SPOT[(i * 7 + 3) % 260], p = (time * (0.5 + s.r * 0.6) + s.v) % 1; disc(c, x + s.u * w / 2, base - p * h, 1 + s.r * size, 'rgba(255,255,255,.92)'); } }
  function sleeve(c, x, y, w, h) { box(c, x - w / 2, y, w, h, 4, lin(c, x - w / 2, 0, x + w / 2, 0, ['#c9b184', '#efdcb2', '#bfa574'])); for (let i = 1; i < 4; i++) line(c, [[x - w / 2, y + h * i / 4], [x + w / 2, y + h * i / 4]], 'rgba(120,90,40,.25)', 1); }
  function balance(c, x, D, w, shows) {   // a balance with its display. Returns the height of the pan
    oval(c, x + 4, D, w * 0.54, 7, 'rgba(0,0,0,.3)'); poly(c, [[x - w / 2 + 8, D - 50], [x + w / 2 - 8, D - 50], [x + w / 2, D - 2], [x - w / 2, D - 2]], lin(c, 0, D - 50, 0, D, ['#eef3f4', '#b9c8cc'])); box(c, x - w / 2 + 6, D - 62, w - 12, 9, 4, lin(c, x - w / 2, 0, x + w / 2, 0, ['#8fa3a9', '#f4f8f9', '#90a4aa'])); box(c, x - 6, D - 55, 12, 8, 1, '#7d9198');
    box(c, x - 62, D - 42, 124, 34, 5, '#16302a'); text(c, shows, x, D - 24, 26, '#bff7c2'); return D - 62;
  }

  // ---------- the iodine clocks ----------
  const clockText = s => { const t = Math.floor(s * 10 + 1e-6); return String(Math.floor(t / 10)) + '.' + t % 10; };
  function stopwatch(c, x, y, r, time, on) {   // seconds, with tenths in the window
    disc(c, x + 4, y + 6, r + 6, 'rgba(60,30,6,.28)'); box(c, x - 7, y - r - 18, 14, 16, 3, lin(c, x - 7, 0, x + 7, 0, ['#8f9da3', '#ffffff', '#7f9098'])); disc(c, x, y, r + 6, lin(c, 0, y - r, 0, y + r, ['#f4f8f9', '#93a6ad'])); disc(c, x, y, r, '#fffdf5');
    for (let i = 0; i < 60; i++) { const a = i * TAU / 60, big = i % 5 === 0; line(c, [[x + Math.sin(a) * (r - 3), y - Math.cos(a) * (r - 3)], [x + Math.sin(a) * (r - (big ? 10 : 6)), y - Math.cos(a) * (r - (big ? 10 : 6))]], INK, big ? 1.8 : 0.8); if (i % 10 === 0) text(c, String(i || 60), x + Math.sin(a) * (r - 18), y - Math.cos(a) * (r - 18), 12, INK); }
    const a = time / 60 * TAU; line(c, [[x - Math.sin(a) * 10, y + Math.cos(a) * 10], [x + Math.sin(a) * (r - 8), y - Math.cos(a) * (r - 8)]], PINK, 2.4); disc(c, x, y, 4.4, PINK);
    box(c, x - 52, y + r + 13, 104, 34, 8, '#083f4b'); box(c, x - 47, y + r + 17, 94, 26, 5, on ? '#d9f2c4' : '#dfe8dc'); text(c, clockText(time) + ' s', x, y + r + 30.5, 20, '#16302a');
  }
  function clockBench(c, g, b) {
    const D = g.desk, x = g.a + 4, live = b.busy || b.n, d = K.due(b), turned = live ? step(b.time, d, d + 0.35) : 0, wide = g.w > 500, water = 'rgba(214,232,238,.75)';
    card(c, x - 88, D - 214, 176, 170); poly(c, [[x - 92, D + 2], [x + 92, D + 2], [x + 104, D + 26], [x - 104, D + 26]], '#fffdf5'); poly(c, [[x - 104, D + 26], [x + 104, D + 26], [x + 104, D + 32], [x - 104, D + 32]], '#c9d6d8');   // white card behind, white tile below
    beaker(c, x, D + 14, 132, 158, live ? 104 : 62, turned > 0 ? rgba(mix('#d6e8ee', BLUEBLACK, turned), 0.75 + 0.22 * turned) : water, null);
    if (live && b.time < 1.2) for (let i = 0; i < 6; i++) { c.strokeStyle = 'rgba(255,255,255,' + (0.7 * (1 - b.time / 1.2)).toFixed(2) + ')'; c.lineWidth = 2; c.beginPath(); c.ellipse(x, D - 36 + i * 7, 46 - i * 4, 8, 0, b.time * 9 + i, b.time * 9 + i + 3.4); c.stroke(); }
    label(c, b.v === 'X' || b.name ? b.name || 'X' : (b.kind === 'blue' ? 'KI ' : 'KIO₃ ') + b.v + ' mL', x, D - 158, 150); if (b.name === 'X') label(c, '25 mL', x, D - 132, 90);
    // the second liquid, poured in at the start
    const X = wide ? x + 128 : g.b - 62, y = D + 8, full = !live; box(c, X - 20, y, 40, 6, 3, '#b9d3da'); box(c, X - 11, y - 92, 22, 94, 3, 'rgba(244,250,251,.7)'); if (full) box(c, X - 9.5, y - 58, 19, 58, 2, water); c.strokeStyle = '#6f939d'; c.lineWidth = 2; c.strokeRect(X - 11, y - 92, 22, 94); for (let i = 1; i < 9; i++) line(c, [[X - 11, y - i * 10], [X - (i % 2 ? 6 : 2), y - i * 10]], '#6f939d', 1); label(c, b.kind === 'blue' ? 'H₂O₂' : 'Na₂SO₃', X, y - 108, 80);
    const [sx, sy] = wide ? [530, 176] : [304, 150]; stopwatch(c, sx, sy, wide ? 72 : 60, live ? b.time : 0, b.busy);
    if (b.t != null) { const X2 = wide ? 440 : 352; thermometer(c, X2, wide ? D - 150 : D - 118, D + 4, b.t, b.t + ' °C'); }
  }

  // ---------- gas under water ----------
  function gasBench(c, g, b, time) {
    const D = g.desk, wide = g.w > 500, x = wide ? 128 : 70, X = wide ? 330 : 212, q = b.n ? 1 : b.busy ? b.q : 0, weigh = b.kind === 'gas' && b.see === 'mass', disks = b.kind === 'discs', most = disks ? 40 : 100, H = 196, v = weigh ? 0 : K.shown(b, q), sec = K.oxygen ? (b.see === 'hour' ? 3600 : 60) : 60;
    const live = !b.busy ? 0 : disks ? Math.min(1, K.discs(b) / 25) : b.k > 0 ? Math.min(1, b.k * Math.exp(-b.k * sec * q) * (b.see === 'hour' ? 60 : 30) + 0.12) : 0, some = q > 0, grain = { poor: '#9c4a2c', inert: '#c3ced1' }[b.look] || '#2b2a2c';   // look: which powder it is, when it is no secret
    card(c, x - 62, D - 206, 124, 204);
    flask(c, x, D - 4, 112, 142, 44, 'rgba(206,228,236,.75)', () => {
      if (disks) { if (b.name !== 'X') for (let i = 0; i < b.n0; i++) { const s = SPOT[i * 5 + 4], px = x - 44 + (i % 6) * 17.5, py = D - 10 - Math.floor(i / 6) * 9; oval(c, px, py, 9, 4, b.boiled ? '#d8c79a' : '#e6cf86'); oval(c, px, py - 1.6, 9, 3.6, b.boiled ? '#e8dcb8' : '#f6e9b4'); } }
      else if (some && !b.empty) for (let i = 0; i < 70; i++) { const s = SPOT[i]; disc(c, x + s.u * 46, D - 8 - s.v * 5, 1.8, grain); }
      bubbles(c, x, 88, D - 10, 36, Math.round(46 * live), time);
    });
    if (disks && b.name === 'X') sleeve(c, x, D - 62, 118, 58);
    if (!disks && !some && !b.empty) { oval(c, x + 44, D + 14, 24, 7, '#f7f3e4'); for (let i = 0; i < 40; i++) { const s = SPOT[i + 9]; disc(c, x + 44 + s.u * 14, D + 12 - s.v * 6 * (1 - Math.abs(s.u)), 1.8, grain); } }   // the powder waits on a watch glass
    label(c, b.name || (disks ? String(b.n0) : ''), x, D + 26, 60); label(c, 'H₂O₂', x, D - 78, 60);
    if (weigh) { const ready = q >= 1, top = balance(c, X + (wide ? 20 : 30), D, 156, ready ? K.shown(b, 1).toFixed(2) + ' g' : '0.00 g'), px = X + (wide ? 20 : 30); oval(c, px, top - 3, 40, 7, '#e8f1f3'); oval(c, px, top - 5, 36, 5, '#ffffff'); if (ready && !b.empty) for (let i = 0; i < 60; i++) { const s = SPOT[i]; disc(c, px + s.u * 22, top - 6 - s.v * 8 * (1 - Math.abs(s.u)), 2, grain); }
      if (b.busy) { const fy = top - 150; poly(c, [[px - 34, fy], [px + 34, fy], [px + 4, fy + 46], [px + 4, fy + 78], [px - 4, fy + 78], [px - 4, fy + 46]], 'rgba(240,248,250,.9)'); poly(c, [[px - 28, fy + 2], [px + 28, fy + 2], [px, fy + 42]], '#fffdf2'); if (!b.empty) for (let i = 0; i < 40; i++) { const s = SPOT[i + 20]; disc(c, px + s.u * 10, fy + 26 + s.v * 8, 1.8, grain); } const p = (time * 1.6) % 1; disc(c, px, fy + 80 + p * 50, 2.6, '#8fc4d8'); } return; }
    // trough, cylinder on its head, and the tube between them
    const base = D - 4, tw = wide ? 190 : 150, wl = 58, cw = 40, cy = base - 26 - H, k = H / most, lvl = cy + 8 + v * k * 0.94; const pipe = [[x, D - 148], [x, D - 184], [X - 56, D - 184], [X - 56, D - 18], [X, D - 18], [X, D - 32]];
    oval(c, X + 4, D, tw * 0.52, 7, 'rgba(0,0,0,.28)'); box(c, X - tw / 2, base - 74, tw, 74, 5, 'rgba(236,246,248,.55)'); box(c, X - tw / 2 + 2, base - wl, tw - 4, wl - 2, 4, 'rgba(120,186,206,.55)');
    c.lineJoin = 'round'; line(c, pipe, 'rgba(110,140,148,.95)', 8); line(c, pipe, '#eef6f8', 5); c.lineJoin = 'miter';
    box(c, X - cw / 2, cy, cw, H + 8, [8, 8, 0, 0], 'rgba(244,250,251,.92)'); box(c, X - cw / 2 + 2, lvl, cw - 4, cy + H + 8 - lvl, 0, 'rgba(96,170,196,.75)'); box(c, X - cw / 2 + 2, lvl - 1, cw - 4, 2, 0, '#2f7f98'); c.strokeStyle = LINE; c.lineWidth = 2; c.beginPath(); c.moveTo(X - cw / 2, cy + H + 8); c.lineTo(X - cw / 2, cy + 8); c.quadraticCurveTo(X - cw / 2, cy, X - cw / 2 + 8, cy); c.lineTo(X + cw / 2 - 8, cy); c.quadraticCurveTo(X + cw / 2, cy, X + cw / 2, cy + 8); c.lineTo(X + cw / 2, cy + H + 8); c.stroke();
    for (let i = 0; i <= most; i += disks ? 2 : 5) { const Y = cy + 8 + i * k * 0.94, big = i % (disks ? 10 : 20) === 0; line(c, [[X + cw / 2 - (big ? 15 : 9), Y], [X + cw / 2 - 1, Y]], INK, big ? 1.5 : 0.8); if (big) text(c, String(i), X + cw / 2 + 5, Y, 13, INK, 'left'); }
    if (live > 0) for (let i = 0; i < 3 + 7 * live; i++) { const s = SPOT[i * 4], p = (time * 0.9 + s.v) % 1, Y = D - 34 - p * (D - 34 - lvl); disc(c, X + s.u * 9, Y, 2 + s.r * 1.6, 'rgba(255,255,255,.95)'); }
    const L = g.lens; lens(c, wide ? L[0] : L[0] + 22, wide ? L[1] : L[1] - 8, wide ? 72 : 56, { at: v, u: disks ? 16 : 9, big: disks ? 5 : 10, down: true, unit: 'cm³', paint: (lx, ly, r) => { box(c, lx - r, ly - r, 2 * r, r, 0, '#f4fafb'); box(c, lx - r, ly, 2 * r, r, 0, 'rgba(96,170,196,.55)'); line(c, [[lx - r, ly], [lx + r, ly]], '#2f7f98', 2); } }, [X + cw / 2 - 4, lvl]);
  }

  // ---------- marble chips on a balance ----------
  function scaleBench(c, g, b, time) {
    const D = g.desk, x = g.mid, q = b.n ? 1 : b.busy ? b.q : 0, at = b.n ? b.t : b.from + (b.t - b.from) * q, m = K.shown(b, q), rate = b.busy ? Math.exp(-b.k * at) : b.n && at < 9 ? 0 : 0; card(c, x - 118, D - 262, 236, 260);
    const pan = balance(c, x, D, 190, m.toFixed(2) + ' g'), r = b.size === 'small' ? 4.4 : 7.5, n = b.size === 'small' ? 46 : 18, dry = at === 0 && !b.busy;
    flask(c, x, pan, 134, 158, 46, 'rgba(206,228,236,.75)', () => { for (let i = 0; i < n; i++) { const s = SPOT[i * 3 + 1], a = x + s.u * 52, y = pan - r * 0.8 - s.v * (n > 20 ? 13 : 9); poly(c, [[a - r, y + r * 0.6], [a - r * 0.6, y - r * 0.7], [a + r * 0.5, y - r * 0.8], [a + r, y], [a + r * 0.6, y + r * 0.8]], i % 3 ? '#fbf8f0' : '#d5cfc2'); } if (!dry) bubbles(c, x, 108, pan - 8, 40, Math.round(60 * rate), time, 2.6); }, true);
    for (let i = 0; i < 16; i++) { const s = SPOT[i * 7]; disc(c, x + s.u * 12, pan - 160 + s.v * 14, 6, i % 2 ? '#ffffff' : '#e9ecea'); }   // cotton wool: the gas gets out, the spray does not
    if (b.busy) for (let i = 0; i < 6; i++) { const s = SPOT[i * 9 + 2], p = (time * 0.35 + s.v) % 1; line(c, [[x + s.u * 14, pan - 176 - p * 34], [x + s.u * 20, pan - 190 - p * 34]], 'rgba(13,92,107,' + (0.5 * (1 - p) * rate).toFixed(2) + ')', 2); } label(c, 'CO₂', x + 52, pan - 190, 60);
  }

  // ---------- foam ----------
  const MEAT = { liver: ['#7c2a22', '#6a4a40'], muscle: ['#c2453c', '#a08474'], potato: ['#ead998', '#dccfa4'], leaf: ['#3f8a3a', '#7d8a4c'] };
  function foamBench(c, g, b, time) {
    const D = g.desk, wide = g.w > 500, x = g.a - 8, q = b.n ? 1 : b.busy ? b.q : 0, H = 270, base = D - 14, k = 2.1, bottom = base - 62, light = b.see === 'splint', v = light ? K.foam(b) * q : K.shown(b, q), top = bottom - v * k, col = MEAT[b.tissue][b.boiled && !b.secret ? 1 : 0]; card(c, x - 84, D - 316, 214, 314);
    box(c, x - 44, D - 22, 88, 20, 4, lin(c, 0, D - 22, 0, D, ['#b98549', '#8a5c2a'])); c.save(); c.beginPath(); c.roundRect(x - 26, base - H, 52, H, [3, 3, 26, 26]); c.clip(); c.fillStyle = 'rgba(244,250,251,.85)'; c.fillRect(x - 26, base - H, 52, H); c.fillStyle = 'rgba(206,228,236,.9)'; c.fillRect(x - 26, bottom, 52, 80);
    for (let i = 0; i < 34; i++) { const s = SPOT[i * 2]; oval(c, x + s.u * 20 * (1 - 0.5 * (1 - s.v)), base - 6 - s.v * 22, 6, 4, i % 4 ? col : shade(col, 0.14)); } if (v > 0) { c.fillStyle = '#f6f8f4'; c.fillRect(x - 26, top, 52, bottom - top); for (let i = 0; i < 130; i++) { const s = SPOT[i], Y = bottom - SPOT[(i * 3 + 7) % 260].v * v * k; c.strokeStyle = 'rgba(120,150,150,.55)'; c.lineWidth = 1; c.beginPath(); c.arc(x + s.u * 24, Y, 2.5 + 3.5 * s.r, 0, TAU); c.stroke(); } if (b.busy) bubbles(c, x, 40, base - 20, 44, 24, time); }
    c.restore(); c.strokeStyle = LINE; c.lineWidth = 2.4; c.beginPath(); c.roundRect(x - 26, base - H, 52, H, [3, 3, 26, 26]); c.stroke(); line(c, [[x - 30, base - H], [x + 30, base - H]], '#e6f3f5', 5);
    label(c, b.g + ' g', x - 58, base - 12, 60);
    if (light) {   // a glowing splint at the mouth of the tube
      const sx = x + 6, sy = base - H - 4, flame = b.n && K.splint(b) === 'flares', L = [g.lens[0], g.lens[1] + 12]; line(c, [[sx, sy], [sx + 90, sy - 34]], '#c99a5a', 5); if (flame) { oval(c, sx - 2, sy - 12, 8, 17, '#f7a928'); oval(c, sx - 2, sy - 8, 4.5, 10, '#fff3b0'); } else { disc(c, sx, sy, 5, '#e2512a'); disc(c, sx, sy, 2.6, '#ffb45a'); }
      look(c, L[0], L[1] + 40, 60, [sx, sy], () => { const [X, Y] = [L[0], L[1] + 40]; box(c, X - 62, Y - 62, 124, 124, 0, '#23383f'); line(c, [[X - 4, Y + 14], [X + 70, Y - 14]], '#c99a5a', 13); if (flame) { oval(c, X - 8, Y - 12, 20, 40, '#f7a928'); oval(c, X - 8, Y - 2, 11, 24, '#fff3b0'); } else { disc(c, X - 4, Y + 13, 10, '#c43c1c'); disc(c, X - 4, Y + 13, 5.5, '#ffae52'); } }); return;
    }
    const rx = x + 40; box(c, rx, bottom - 100 * k - 6, 44, 100 * k + 12, 3, lin(c, rx, 0, rx + 44, 0, ['#ffe9a8', '#e9c765'])); for (let i = 0; i <= 100; i += 2) { const Y = bottom - i * k, big = i % 10 === 0; line(c, [[rx, Y], [rx + (big ? 14 : 7), Y]], '#4a3205', big ? 1.6 : 0.8); if (i % 20 === 0) text(c, String(i), rx + 18, Y, 14, '#4a3205', 'left'); }
    lens(c, g.lens[0] + 4, g.lens[1] + 10, wide ? 74 : 64, { at: v, u: 7, big: 10, unit: 'mm', paint: (lx, ly, r) => { box(c, lx - r, ly - r, 2 * r, 2 * r, 0, '#ffe9a8'); box(c, lx - r, ly - r, r * 0.9, 2 * r, 0, '#eef6f8'); box(c, lx - r, ly, r * 0.86, v > 0 ? Math.min(r, v * 7) : 0, 0, '#fdfefb'); if (v < r / 7) box(c, lx - r, ly + v * 7, r * 0.86, r, 0, '#cee4ec'); for (let i = 0; i < 40; i++) { const s = SPOT[i], Y = ly + 5 + s.v * r; if (Y < ly + v * 7 - 4) { c.strokeStyle = 'rgba(120,150,150,.6)'; c.lineWidth = 1.2; c.beginPath(); c.arc(lx - r * 0.56 + s.u * r * 0.38, Y, 4 + 4 * s.r, 0, TAU); c.stroke(); } } line(c, [[lx - r * 0.12, ly - r], [lx - r * 0.12, ly + r]], LINE, 2.5); line(c, [[lx - r, ly], [lx - r * 0.12, ly]], PINK, 1.6); } }, [rx, top]);
  }

  // ---------- washing ----------
  const stain = v => mix('#fdf9ec', '#c47a10', Math.pow(Math.max(0, v) / 10, 0.9));
  function washBench(c, g, b, time) {
    const D = g.desk, wide = g.w > 500, x = g.a - 4, q = b.n ? 1 : b.busy ? b.q : 0, v = K.shown(b, q); card(c, x - 98, D - 206, 206, 204);
    const cloth = (X, Y, s, col) => { c.save(); c.translate(X, Y); c.scale(s, s); box(c, -34, -32, 68, 64, 3, '#fdf9ec'); for (let i = -28; i <= 28; i += 7) { line(c, [[i, -32], [i, 32]], 'rgba(120,120,90,.13)', 1); line(c, [[-34, i], [34, i]], 'rgba(120,120,90,.13)', 1); } c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, 23, 19, 0.3, 0, TAU); c.fill(); c.restore(); };
    beaker(c, x - 8, D - 4, 146, 144, 112, 'rgba(150,205,224,.34)', () => { cloth(x - 8 + (b.busy ? Math.sin(time * 3) * 5 : 0), D - 60, 1.05, stain(v)); }); if (b.busy || b.n) for (let i = 0; i < 26; i++) { const s = SPOT[i * 3]; c.strokeStyle = 'rgba(255,255,255,.95)'; c.fillStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.2; c.beginPath(); c.arc(x - 8 + s.u * 64, D - 117 - s.v * 12, 4 + 4 * s.r, 0, TAU); c.fill(); c.stroke(); }
    thermometer(c, x + 82, D - 172, D - 14, Math.min(68, b.t * 0.8), ''); label(c, b.t + ' °C', x + 78, D - 188, 72);
    const X = wide ? 398 : g.b + 40, bw = 62; oval(c, X + 4, D, 38, 6, 'rgba(0,0,0,.28)'); box(c, X - bw / 2, D - 94, bw, 92, 3, lin(c, X - bw / 2, 0, X + bw / 2, 0, ['#f6f8f4', '#dfe6e2'])); box(c, X - bw / 2, D - 94, bw, 18, 3, '#1f7479'); text(c, b.name || '', X, D - 46, 36, PINK);
    // the card: shades 0 to 10, with the washed cloth beside it
    const n = 11, w = wide ? 44 : 32, x0 = wide ? 76 : 19, y = 82, W = wide ? (650 - 2 * x0) : 390 - 2 * x0, s = W / n; card(c, x0 - 8, y - 8, W + 16, 58); for (let i = 0; i < n; i++) { box(c, x0 + i * s + 1, y, s - 2, 28, 2, stain(i)); c.strokeStyle = 'rgba(90,80,50,.35)'; c.lineWidth = 1; c.strokeRect(x0 + i * s + 1, y, s - 2, 28); text(c, String(i), x0 + i * s + s / 2, y + 39, 15, INK); }
    const L = wide ? [548, 244] : [g.b + 30, 222]; look(c, L[0], L[1], wide ? 64 : 58, [x + 6, D - 62], () => { box(c, L[0] - 70, L[1] - 70, 140, 140, 0, stain(v)); for (let i = -70; i < 70; i += 9) { line(c, [[L[0] + i, L[1] - 70], [L[0] + i, L[1] + 70]], 'rgba(90,80,50,.10)', 1); line(c, [[L[0] - 70, L[1] + i], [L[0] + 70, L[1] + i]], 'rgba(90,80,50,.10)', 1); } });
  }

  const BENCH = { blue: clockBench, flash: clockBench, gas: gasBench, scale: scaleBench, foam: foamBench, discs: gasBench, wash: washBench };
  const api = { TALL, WIDE, room, pill, bench: (c, g, b, time) => BENCH[b.kind](c, g, b, time) };
  root.CatalystDraw = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
