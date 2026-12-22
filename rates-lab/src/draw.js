/* Reaction rate pictures: the wall with its big clock, the three benches, the round view of what to watch and the thermometer.
   Knows nothing about controls. Sizes are in scene units: 390 x 500 on a phone and 650 x 460 on a wide screen. */
(function (root) {
  const K = root.RateKernel || require('./kernel.js'), TAU = Math.PI * 2;
  const NUM = '"OL Barlow", "Segoe UI", Roboto, sans-serif';
  const TALL = { w: 390, h: 500, desk: 414, clock: [80, 112, 58], view: [276, 144, 98], warm: [326, 322, 48], x: 112 };
  const WIDE = { w: 650, h: 460, desk: 372, clock: [96, 122, 66], view: [510, 156, 116], warm: [388, 288, 46], x: 214 };
  const PINK = '#c4126a', INK = '#10282f', DROPS = 12;

  // ---------- brush helpers ----------
  function lin(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => (Array.isArray(s) ? g.addColorStop(s[0], s[1]) : g.addColorStop(i / (stops.length - 1), s))); return g; }
  function box(c, x, y, w, h, r, fill) { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
  function disc(c, x, y, r, fill) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function oval(c, x, y, a, b, fill) { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, TAU); c.fill(); }
  function line(c, pts, color, width) { c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.stroke(); }
  function poly(c, pts, fill) { c.fillStyle = fill; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.closePath(); c.fill(); }
  function text(c, s, x, y, size, color, align) { c.font = '600 ' + size + 'px ' + NUM; c.fillStyle = color; c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); }
  function mix(a, b, q) { const n = parseInt(a.slice(1), 16), m = parseInt(b.slice(1), 16), f = s => Math.round((n >> s & 255) + ((m >> s & 255) - (n >> s & 255)) * q); return 'rgb(' + f(16) + ',' + f(8) + ',' + f(0) + ')'; }
  const SPOT = []; { let a = 11; const rnd = () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; for (let i = 0; i < 120; i++) SPOT.push({ u: rnd() * 2 - 1, v: rnd(), r: rnd(), p: rnd() * TAU }); }
  const GLASS = ['#e6f3f5', '#a9c4cb', '#7f9fa9'];

  // ---------- room: painted once ----------
  function room(c, g) {
    const { w, h, desk: D } = g;
    c.clearRect(0, 0, w, h);
    c.fillStyle = lin(c, 0, 0, 0, D, ['#f7dc9b', '#f1cd7e', '#e6bb64']); c.fillRect(0, 0, w, D);
    // a painted band of triangles, as on the walls of a railway hall
    const s = 26; for (let i = -1; i * s < w + s; i++) { const x = i * s; poly(c, [[x, 0], [x + s, 0], [x + s / 2, 22]], i % 2 ? '#0d5c6b' : '#c4126a'); poly(c, [[x + 7, 2], [x + s - 7, 2], [x + s / 2, 12]], '#ffe9b4'); }
    c.fillStyle = '#083f4b'; c.fillRect(0, 24, w, 3);
    for (let i = 0; i < 40; i++) { const q = SPOT[i]; oval(c, (q.u + 1) / 2 * w, 40 + q.v * (D - 50), 10 + q.r * 26, 3 + q.r * 4, 'rgba(255,245,210,.10)'); }
    c.fillStyle = lin(c, 0, D - 40, 0, D, ['rgba(80,40,0,0)', 'rgba(80,40,0,.22)']); c.fillRect(0, D - 40, w, 40);
    c.fillStyle = lin(c, 0, D, 0, h, ['#0f6070', '#0a4552', '#07323c']); c.fillRect(0, D, w, h - D); c.fillStyle = '#58a5b0'; c.fillRect(0, D, w, 2.5);
    c.strokeStyle = 'rgba(180,230,235,.07)'; c.lineWidth = 1; for (let q = D + 14; q < h; q += 14) { c.beginPath(); c.moveTo(0, q); c.lineTo(w, q); c.stroke(); }
  }

  // ---------- the clock ----------
  const clockText = s => { const t = Math.floor(s * 10 + 1e-6), m = Math.floor(t / 600), r = t - m * 600; return m + ':' + String(Math.floor(r / 10)).padStart(2, '0') + '.' + r % 10; };
  function clock(c, g, time, on) {
    const [x, y, r] = g.clock; oval(c, x + 4, y + 6, r + 7, r + 7, 'rgba(90,50,0,.25)');
    box(c, x - 7, y - r - 17, 14, 14, 3, lin(c, x - 7, 0, x + 7, 0, ['#8a5a14', '#ffe3a0', '#8a5a14'])); disc(c, x, y, r + 7, lin(c, 0, y - r, 0, y + r, ['#ffe9a6', '#d3a02c', '#8a5a14'])); disc(c, x, y, r, '#fffdf5');
    for (let i = 0; i < 60; i++) { const a = i * TAU / 60, big = i % 5 === 0; line(c, [[x + Math.sin(a) * (r - 3), y - Math.cos(a) * (r - 3)], [x + Math.sin(a) * (r - (big ? 11 : 7)), y - Math.cos(a) * (r - (big ? 11 : 7))]], INK, big ? 1.8 : 0.8); if (i % 10 === 0) text(c, String(i || 60), x + Math.sin(a) * (r - 19), y - Math.cos(a) * (r - 19), 12, INK); }
    const a = time / 60 * TAU; line(c, [[x - Math.sin(a) * 12, y + Math.cos(a) * 12], [x + Math.sin(a) * (r - 8), y - Math.cos(a) * (r - 8)]], PINK, 2.4); disc(c, x, y, 4.4, PINK);
    box(c, x - 46, y + r + 14, 92, 30, 8, '#083f4b'); box(c, x - 41, y + r + 18, 82, 22, 5, on ? '#d9f2c4' : '#cfdccb'); text(c, clockText(time), x, y + r + 29.5, 18, '#16302a');
  }

  // ---------- glass on the desk ----------
  function flaskPath(c, x, y, k) { c.beginPath(); c.moveTo(x - 15 * k, y - 132 * k); c.lineTo(x - 15 * k, y - 96 * k); c.lineTo(x - 54 * k, y - 10 * k); c.quadraticCurveTo(x - 58 * k, y, x - 46 * k, y); c.lineTo(x + 46 * k, y); c.quadraticCurveTo(x + 58 * k, y, x + 54 * k, y - 10 * k); c.lineTo(x + 15 * k, y - 96 * k); c.lineTo(x + 15 * k, y - 132 * k); }
  function flask(c, x, y, k, level, fill, over) {
    c.save(); flaskPath(c, x, y, k); c.closePath(); c.clip(); c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(x - 60 * k, y - 140 * k, 120 * k, 140 * k);
    c.fillStyle = fill; c.fillRect(x - 60 * k, y - level * k, 120 * k, level * k + 2); c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(x - 60 * k, y - level * k, 120 * k, 1.6); if (over) over(); c.restore();
    flaskPath(c, x, y, k); c.strokeStyle = GLASS[2]; c.lineWidth = 2.4; c.lineJoin = 'round'; c.stroke(); line(c, [[x - 19 * k, y - 133 * k], [x + 19 * k, y - 133 * k]], GLASS[0], 4); line(c, [[x - 36 * k, y - 34 * k], [x - 20 * k, y - 74 * k]], 'rgba(255,255,255,.75)', 3);
  }
  const milk = m => mix('#dcebec', '#f1e9bd', Math.min(1, m)), veil = seen => 1 - seen;
  function crossBench(c, g, s, time) {
    const x = g.x, y = g.desk + 38, seen = K.crossSeen(s, s.time);
    oval(c, x + 6, y + 8, 88, 15, 'rgba(0,0,0,.25)'); poly(c, [[x - 78, y - 12], [x + 74, y - 14], [x + 92, y + 16], [x - 94, y + 18]], '#fffdf5');
    [[-34, -7, 34, 11], [30, -7, -36, 11]].forEach(([a, b, d, e]) => line(c, [[x + a, y + b], [x + d, y + e]], INK, 5));
    flask(c, x, y + 2, 1.12, 42, s.phase === 'ready' ? 'rgba(207,232,238,.5)' : 'rgba(' + (seen > 0.99 ? '207,232,238' : milk(1 - seen).slice(4, -1)) + ',' + (0.45 + 0.5 * veil(seen)).toFixed(2) + ')');
    const a = x + (g === TALL ? 116 : 104), full = s.phase === 'ready';   // the small cylinder of acid, empty once it has been poured
    box(c, a - 17, y + 2, 34, 6, 3, '#b9d3da'); c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(a - 9, y - 72, 18, 74); if (full) { c.fillStyle = 'rgba(207,232,238,.85)'; c.fillRect(a - 9, y - 34, 18, 36); }
    c.strokeStyle = GLASS[2]; c.lineWidth = 1.8; c.strokeRect(a - 9, y - 74, 18, 76); for (let i = 1; i < 8; i++) line(c, [[a - 9, y - i * 9], [a - (i % 2 ? 4 : 1), y - i * 9]], GLASS[2], 0.9); text(c, 'HCl', a, y - 84, 13, INK);
  }
  function gasBench(c, g, s, time) {
    const x = g.x - 34, y = g.desk + 36, V = K.gas(s, s.time), live = s.phase === 'running' ? Math.min(1, K.gasRate(s, s.time) / 1.2) : 0, size = { large: 9, medium: 6, small: 3.6 }[s.size] || 6, n = { large: 9, medium: 18, small: 40 }[s.size] || 18;
    oval(c, x + 6, y + 6, 66, 9, 'rgba(0,0,0,.28)');
    const chips = () => { if (s.phase === 'ready') return; for (let i = 0; i < n; i++) { const q = SPOT[i], r = size * (0.8 + q.r * 0.5), a = x + q.u * 40, b = y - r * 0.8 - q.v * (n > 20 ? 10 : 7); poly(c, [[a - r, b + r * 0.6], [a - r * 0.6, b - r * 0.7], [a + r * 0.5, b - r * 0.8], [a + r, b], [a + r * 0.6, b + r * 0.8]], i % 3 ? '#f4f1ea' : '#d8d3c8'); }
      for (let i = 0; i < 60 * live; i++) { const q = SPOT[(i * 3) % 120], p = (time * (0.6 + q.r) + q.v) % 1; disc(c, x + q.u * 44, y - 6 - p * 34, 1 + q.r * 2, 'rgba(255,255,255,.85)'); } };
    flask(c, x, y, 0.92, 40, 'rgba(207,232,238,.6)', chips);
    if (s.phase === 'ready') { const a = x + 70; oval(c, a, y + 3, 24, 5, 'rgba(0,0,0,.2)'); oval(c, a, y - 1, 24, 7, '#e8eef0'); for (let i = 0; i < n; i++) { const q = SPOT[i], r = size * 0.7; poly(c, [[a + q.u * 15 - r, y - 3 - q.v * 7 + r * 0.6], [a + q.u * 15, y - 3 - q.v * 7 - r], [a + q.u * 15 + r, y - 3 - q.v * 7 + r * 0.5]], i % 3 ? '#f8f5ee' : '#d5d0c4'); } }
    const top = y - 124, sx = g === TALL ? 168 : g.x + 60, sy = top - 4, L = g === TALL ? 116 : 150;   // syringe: barrel L long for 100 mL
    box(c, x - 13, top - 4, 26, 14, 3, lin(c, x - 13, 0, x + 13, 0, ['#5e3416', '#c08a55', '#7d4a22'])); line(c, [[x, top - 2], [x, sy - 22], [x + 14, sy - 34], [sx - 30, sy - 34], [sx - 18, sy - 22], [sx - 18, sy], [sx - 4, sy]], '#8fb3bd', 7); line(c, [[x, top - 2], [x, sy - 22], [x + 14, sy - 34], [sx - 30, sy - 34], [sx - 18, sy - 22], [sx - 18, sy], [sx - 4, sy]], '#e9f7fa', 4);
    const px = sx + V / 100 * L; box(c, sx + L * 0.46, sy + 12, 7, g.desk - sy - 6, 2, lin(c, sx + L * 0.46, 0, sx + L * 0.46 + 7, 0, ['#5c7078', '#eef5f6', '#41535a'])); box(c, sx + L * 0.46 - 24, g.desk + 4, 56, 9, 3, '#33474f');
    box(c, px, sy - 4.5, L + 18, 9, 3, lin(c, 0, sy - 5, 0, sy + 5, ['#f0f6f7', '#9fb5bc'])); box(c, px + L + 12, sy - 13, 6, 26, 3, '#7f9fa9'); box(c, px, sy - 11, 9, 22, 2, '#1d3a44');
    c.fillStyle = 'rgba(226,242,245,.45)'; c.fillRect(sx, sy - 13, L + 8, 26); c.strokeStyle = GLASS[2]; c.lineWidth = 2; c.strokeRect(sx, sy - 13, L + 8, 26); for (let v = 0; v <= 100; v += 10) line(c, [[sx + v / 100 * L, sy - 13], [sx + v / 100 * L, sy - (v % 50 ? 7 : 3)]], INK, 0.9);
    return [px, sy];
  }
  const iodine = left => mix('#c67a1e', '#15183a', Math.pow(Math.max(0, Math.min(1, (left - K.ENZYME.left) / 0.15)), 0.7));
  function starchBench(c, g, s, time) {
    const x = g.x - 6, y = g.desk + 34, w = 66, top = y - 116, ready = s.phase === 'ready';
    oval(c, x + 6, y + 4, w + 8, 9, 'rgba(0,0,0,.28)'); c.fillStyle = 'rgba(150,206,220,.5)'; c.fillRect(x - w, top + 20, 2 * w, y - top - 20);
    const tube = (a, liquid) => { c.save(); c.beginPath(); c.moveTo(a - 12, y - 156); c.lineTo(a - 12, y - 24); c.arc(a, y - 24, 12, Math.PI, 0, true); c.lineTo(a + 12, y - 156); c.closePath(); c.clip(); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(a - 12, y - 160, 24, 160); if (liquid) { c.fillStyle = liquid[0]; c.fillRect(a - 12, y - liquid[1], 24, liquid[1]); } c.restore(); c.strokeStyle = GLASS[2]; c.lineWidth = 2; c.beginPath(); c.moveTo(a - 12, y - 158); c.lineTo(a - 12, y - 24); c.arc(a, y - 24, 12, Math.PI, 0, true); c.lineTo(a + 12, y - 158); c.stroke(); line(c, [[a - 15, y - 158], [a + 15, y - 158]], GLASS[0], 3.4); };
    tube(x - 30, ['rgba(244,248,246,.85)', ready ? 72 : 90]); tube(x + 8, ready ? ['rgba(250,236,190,.85)', 32] : null);
    line(c, [[x + 44, y - 168], [x + 44, y - 26]], '#f6f9f9', 6); line(c, [[x + 44, y - 30 - Math.min(120, s.t * 1.5)], [x + 44, y - 26]], PINK, 2.6); disc(c, x + 44, y - 23, 5, PINK);
    c.fillStyle = 'rgba(120,186,204,.28)'; c.fillRect(x - w, top + 20, 2 * w, y - top - 20); c.strokeStyle = GLASS[2]; c.lineWidth = 3; c.beginPath(); c.moveTo(x - w - 5, top); c.lineTo(x - w, top + 5); c.lineTo(x - w, y - 5); c.quadraticCurveTo(x - w, y, x - w + 6, y); c.lineTo(x + w - 6, y); c.quadraticCurveTo(x + w, y, x + w, y - 5); c.lineTo(x + w, top + 2); c.stroke(); line(c, [[x - w + 1, top + 20], [x + w - 1, top + 20]], 'rgba(255,255,255,.8)', 1.4);
    if (s.t >= 40) for (let i = 0; i < 6; i++) { const q = SPOT[i + 5], p = (time * 0.25 + q.v) % 1; disc(c, x + q.u * w * 0.8, top + 10 - p * 46, 5 + p * 9, 'rgba(255,255,255,' + (0.28 * (1 - p) * Math.min(1, (s.t - 30) / 30)).toFixed(2) + ')'); }
    const a = x + w + (g === TALL ? 78 : 92), n = Math.floor(s.time / 10 + 1e-6) + (ready ? 0 : 1);   // the tile, lying on the desk
    poly(c, [[a - 58, y - 18], [a + 46, y - 18], [a + 62, y + 18], [a - 62, y + 18]], '#fdfefe'); poly(c, [[a - 62, y + 18], [a + 62, y + 18], [a + 62, y + 24], [a - 62, y + 24]], '#c9d6d8');
    for (let i = 0; i < DROPS; i++) { const r = Math.floor(i / 4), q = i % 4, k = 1 + r * 0.09, X = a - 4 + (q - 1.5) * 26 * k, Y = y - 10 + r * 11; oval(c, X, Y, 9 * k, 4 * k, '#d9e3e5'); const d = drop(s, i, n); oval(c, X, Y, 7 * k, 3 * k, d == null ? '#c67a1e' : iodine(d.left)); }
  }
  // What lies in well i of the tile: the last 12 drops, or null for iodine that waits for its drop
  function drop(s, i, n) { const first = Math.max(0, n - DROPS), t = (first + i) * 10; return first + i < n ? { t, left: K.starch(s, t) } : null; }

  // ---------- the round view ----------
  function lens(c, x, y, r, to, inside) {
    if (to) { c.setLineDash([5, 5]); line(c, [[x, y], to], PINK, 1.6); c.setLineDash([]); }
    disc(c, x + 3, y + 5, r + 7, 'rgba(90,50,0,.25)'); disc(c, x, y, r + 7, lin(c, 0, y - r, 0, y + r, ['#1b7384', '#083f4b'])); c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); inside(); c.restore(); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.6; c.beginPath(); c.arc(x, y, r - 1, Math.PI * 1.05, Math.PI * 1.55); c.stroke();
  }
  function view(c, g, s, to) {
    const [x, y, r] = g.view;
    lens(c, x, y, r, to, () => {
      if (s.kind === 'cross') {   // straight down through the neck of the flask
        c.fillStyle = '#0a4552'; c.fillRect(x - r, y - r, 2 * r, 2 * r); const R = r * 0.93; disc(c, x, y, R, '#fffdf5'); const q = R * 0.5; line(c, [[x - q, y - q], [x + q, y + q]], INK, r * 0.13); line(c, [[x + q, y - q], [x - q, y + q]], INK, r * 0.13);
        const seen = K.crossSeen(s, s.time); if (s.phase !== 'ready') { c.globalAlpha = veil(seen); disc(c, x, y, R, milk(1)); c.globalAlpha = 1; }
        const e = c.createRadialGradient(x, y, R * 0.8, x, y, R); e.addColorStop(0, 'rgba(120,150,150,0)'); e.addColorStop(1, 'rgba(120,150,150,.4)'); disc(c, x, y, R, e);
      } else if (s.kind === 'gas') scaleView(c, x, y, r, K.gas(s, s.time));
      else {
        const n = Math.floor(s.time / 10 + 1e-6) + (s.phase === 'ready' ? 0 : 1), d = r * 0.4; c.fillStyle = '#f7fafa'; c.fillRect(x - r, y - r, 2 * r, 2 * r);
        for (let i = 0; i < DROPS; i++) { const X = x + (i % 4 - 1.5) * d, Y = y + (Math.floor(i / 4) - 1) * d * 1.14 - d * 0.1, q = drop(s, i, n); disc(c, X, Y, d * 0.4, '#d5e0e2'); disc(c, X, Y + 1, d * 0.34, q ? iodine(q.left) : '#c67a1e'); oval(c, X - d * 0.1, Y - d * 0.13, d * 0.09, d * 0.05, 'rgba(255,255,255,.7)'); if (q) text(c, String(q.t), X, Y + d * 0.55, r > 100 ? 13 : 12, INK); }
      }
    });
  }
  // The scale of the syringe close to the plunger: a small line is 1 mL
  function scaleView(c, x, y, r, V) {
    const px = r / 13, at = v => x + (v - V) * px; c.fillStyle = '#eaf4f5'; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.fillStyle = 'rgba(207,232,238,.7)'; c.fillRect(x - r, y - r * 0.34, r, r * 1.4); c.fillStyle = '#1d3a44'; c.fillRect(x, y - r * 0.34, r * 0.34, r * 1.4); c.fillStyle = '#9fb5bc'; c.fillRect(x + r * 0.34, y + r * 0.1, r, r * 0.5); line(c, [[x - r, y - r * 0.36], [x + r, y - r * 0.36]], GLASS[2], 3);
    for (let v = Math.max(0, Math.ceil(V - 14)); v <= Math.min(110, V + 14); v++) { const big = v % 10 === 0, half = v % 5 === 0; line(c, [[at(v), y - r * 0.38], [at(v), y - r * (big ? 0.64 : half ? 0.56 : 0.49)]], INK, big ? 2.2 : 1.2); if (big) text(c, String(v), at(v), y - r * 0.75, 17, INK); }
    line(c, [[x, y - r * 0.42], [x, y + r * 0.95]], PINK, 1.8);
  }
  function thermo(c, g, t) {   // the thermometer in the liquid, close to the end of its red column: a small line is 1 °C
    const [x, y, r] = g.warm;
    lens(c, x, y, r, null, () => { const px = r / 7, at = v => y - (v - t) * px; c.fillStyle = '#fbfaf3'; c.fillRect(x - r, y - r, 2 * r, 2 * r); box(c, x - 7, y - r, 14, 2 * r, 0, '#e2ebec'); c.fillStyle = PINK; c.fillRect(x - 3, y, 6, r); for (let v = Math.ceil(t - 8); v <= t + 8; v++) { const big = v % 10 === 0, half = v % 5 === 0; line(c, [[x + 9, at(v)], [x + (big ? 24 : half ? 20 : 16), at(v)]], INK, big ? 2 : 1.1); if (half) text(c, String(v), x - 24, at(v), 14, INK); } });
  }

  /* ---------- pictures for setting up ---------- */
  const svg = (w, h, inside) => `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${inside}</svg>`;
  function thermometer(t) {   // upright, from 5 degrees below to 5 above, two lines to a degree
    const lo = Math.floor(t) - 4, y = v => 228 - (v - lo) * 24; let s = `<rect x="86" y="0" width="28" height="250" rx="0" fill="#eef4f5"/><path d="M100 250V${y(t)}" style="stroke:#c4126a;stroke-width:8"/>`;
    for (let v = lo * 2; v <= (lo + 9) * 2; v++) { const q = v / 2, big = Number.isInteger(q); s += `<path d="M116 ${y(q)}h${big ? 22 : 12}"/>`; if (big) s += `<text x="158" y="${y(q) + 6}">${q}</text>`; } return svg(240, 250, s + '<text class="unit" x="210" y="22">°C</text>');
  }
  function syringe(v) {
    const x = q => 26 + q * 3.1; let s = `<path d="M16 60h340M16 116h340M16 60v56" class="bold"/><rect x="16" y="62" width="${x(v) - 16}" height="52" fill="#cfe8ee"/><rect x="${x(v)}" y="62" width="14" height="52" fill="#1d3a44"/><rect x="${x(v) + 14}" y="80" width="${Math.max(0, 372 - x(v))}" height="16" fill="#9fb5bc"/>`;
    for (let q = 0; q <= 100; q += 2) s += `<path d="M${x(q)} 60v-${q % 10 ? 8 : 16}"/>` + (q % 20 ? '' : `<text x="${x(q)}" y="36">${q}</text>`); return svg(390, 130, s + '<text class="unit" x="366" y="36">mL</text>');
  }
  function mixing(v) {   // two measuring cylinders, thiosulfate filled and water still empty
    const cyl = (x, q, name, col) => { let s = `<rect x="${x - 26}" y="${190 - q * 3}" width="52" height="${q * 3}" fill="${col}"/><path class="bold" d="M${x - 27} 30v160h54v-160"/><path class="bold" d="M${x - 40} 196h80"/>`; for (let i = 0; i <= 50; i += 5) s += `<path d="M${x - 27} ${190 - i * 3}h${i % 10 ? 9 : 16}"/>` + (i % 10 ? '' : `<text x="${x - 44}" y="${195 - i * 3}">${i}</text>`); return s + `<text x="${x}" y="222">${name}</text>`; };
    return svg(360, 232, cyl(110, v, 'Na₂S₂O₃', '#bfe0ea') + cyl(268, 0, 'H₂O', '#bfe0ea') + `<text x="268" y="116" style="font-size:44px;fill:#c4126a">?</text>`);
  }

  const api = { TALL, WIDE, PINK, INK, DROPS, room, clock, clockText, crossBench, gasBench, starchBench, view, thermo, thermometer, syringe, mixing, line, disc, text };
  root.RateDraw = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
