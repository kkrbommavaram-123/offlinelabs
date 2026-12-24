/* Pictures for springs, liquids and gases: the wall with its garland, seven benches, the stopwatch and the scale close up.
   Knows nothing about controls. Sizes are in scene units: 390 x 500 on a phone and 650 x 460 on a wide screen. */
(function (root) {
  const K = root.FluidKernel || require('./kernel.js'), TAU = Math.PI * 2;
  const NUM = '"OL Barlow", "Segoe UI", Roboto, sans-serif';
  const TALL = { w: 390, h: 500, desk: 420, clock: [322, 322, 48], view: [276, 144, 98], x: 92, cm: 7, top: 66 };
  const WIDE = { w: 650, h: 460, desk: 380, clock: [338, 150, 49], view: [520, 156, 112], x: 180, cm: 6.2, top: 58 };
  const PINK = '#c4126a', INK = '#10282f', TEAL = '#0d5c6b', GLASS = ['#f2fbfc', '#a9c4cb', '#6f929d'];
  const TINT = { water: 'rgba(120,186,204,.6)', salt: 'rgba(120,190,180,.65)', alcohol: 'rgba(190,206,214,.55)', oil: 'rgba(230,190,70,.6)', glycerine: 'rgba(210,216,190,.7)', castor: 'rgba(232,206,120,.6)', syrup: 'rgba(196,110,30,.65)', soap: 'rgba(170,200,230,.65)', ethanol: 'rgba(190,206,214,.55)', mercury: '#9aa4ab', unknown: 'rgba(140,196,170,.6)' };

  // ---------- brush helpers ----------
  function lin(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => (Array.isArray(s) ? g.addColorStop(s[0], s[1]) : g.addColorStop(i / (stops.length - 1), s))); return g; }
  function box(c, x, y, w, h, r, fill) { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
  function disc(c, x, y, r, fill) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function oval(c, x, y, a, b, fill) { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, TAU); c.fill(); }
  function line(c, pts, color, width) { c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.stroke(); }
  function text(c, s, x, y, size, color, align) { c.font = '600 ' + size + 'px ' + NUM; c.fillStyle = color; c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); }
  const SPOT = []; { let a = 37; const rnd = () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; for (let i = 0; i < 60; i++) SPOT.push({ u: rnd(), v: rnd(), a: rnd() * 2 - 1, b: rnd() * 2 - 1 }); }
  const rod = (c, x, y, w, h) => box(c, x, y, w, h, 3, lin(c, x, 0, x + w, 0, ['#5c7078', '#eef5f6', '#41535a']));

  // ---------- room: painted once ----------
  function room(c, g) {
    const { w, h, desk: D } = g; c.clearRect(0, 0, w, h); c.fillStyle = lin(c, 0, 0, 0, D, ['#fbe3e6', '#f5d0d6', '#e9b6bf']); c.fillRect(0, 0, w, D);
    for (let y = 50; y < D; y += 46) for (let x = (Math.round((y - 50) / 46) % 2) * 28 + 14; x < w; x += 56) { [0, 1, 2, 3, 4].forEach(q => { const a = q * TAU / 5; disc(c, x + Math.cos(a) * 3.2, y + Math.sin(a) * 3.2, 1.7, 'rgba(196,18,106,.10)'); }); }
    // a garland of marigolds
    c.fillStyle = '#083f4b'; c.fillRect(0, 0, w, 7); const s = 65; for (let x0 = 0; x0 < w; x0 += s) for (let i = 0; i <= 10; i++) { const q = i / 10, x = x0 + q * s, y = 9 + 60 * q * (1 - q); disc(c, x, y, 5.2, i % 2 ? '#f59a1b' : '#ffcf4a'); disc(c, x, y, 2.2, i % 2 ? '#c96a06' : '#f0a51e'); } for (let x = 0; x <= w; x += s) { disc(c, x, 11, 6.5, PINK); disc(c, x, 11, 3, '#ffd46b'); }
    c.fillStyle = lin(c, 0, D - 36, 0, D, ['rgba(90,20,50,0)', 'rgba(90,20,50,.18)']); c.fillRect(0, D - 36, w, 36); c.fillStyle = lin(c, 0, D, 0, h, ['#14606f', '#0b4754', '#07323c']); c.fillRect(0, D, w, h - D); c.fillStyle = '#58a5b0'; c.fillRect(0, D, w, 2.5);
    c.strokeStyle = 'rgba(180,230,235,.07)'; c.lineWidth = 1; for (let q = D + 14; q < h; q += 14) { c.beginPath(); c.moveTo(0, q); c.lineTo(w, q); c.stroke(); }
  }
  const watchText = s => (Math.floor(s * 100 + 1e-6) / 100).toFixed(2) + ' s';
  function watch(c, g, time, on) {
    const [x, y, r] = g.clock; oval(c, x + 4, y + 6, r + 7, r + 7, 'rgba(90,20,50,.2)'); box(c, x - 6, y - r - 16, 12, 12, 3, '#8a5a14'); disc(c, x, y, r + 7, lin(c, 0, y - r, 0, y + r, ['#ffe9a6', '#d3a02c', '#8a5a14'])); disc(c, x, y, r, '#fffdf5');
    for (let i = 0; i < 60; i++) { const a = i * TAU / 60, big = i % 5 === 0; line(c, [[x + Math.sin(a) * (r - 3), y - Math.cos(a) * (r - 3)], [x + Math.sin(a) * (r - (big ? 10 : 6)), y - Math.cos(a) * (r - (big ? 10 : 6))]], INK, big ? 1.6 : 0.7); if (i % 15 === 0) text(c, String(i || 60), x + Math.sin(a) * (r - 17), y - Math.cos(a) * (r - 17), 12, INK); }
    const a = time / 60 * TAU; line(c, [[x - Math.sin(a) * 9, y + Math.cos(a) * 9], [x + Math.sin(a) * (r - 7), y - Math.cos(a) * (r - 7)]], PINK, 2.2); disc(c, x, y, 3.8, PINK); box(c, x - 42, y + r + 12, 84, 26, 7, '#083f4b'); box(c, x - 38, y + r + 15, 76, 20, 5, on ? '#d9f2c4' : '#cfdccb'); text(c, watchText(time), x, y + r + 25.5, 17, '#16302a');
  }

  // ---------- the benches: each returns the place that the round view shows ----------
  function stand(c, g, x, reach) { const y = g.desk + 30; oval(c, x + 34, y + 10, 62, 8, 'rgba(0,0,0,.28)'); box(c, x - 20, y, 96, 11, 4, '#33474f'); rod(c, x - 4, 44, 8, y - 42); box(c, x - 8, 50, reach + 14, 8, 4, '#41535a'); box(c, x - 9, 45, 18, 18, 4, PINK); }
  function coil(c, x, y0, y1, n, wide) { const pts = [[x, y0], [x, y0 + 6]]; for (let i = 0; i <= n * 8; i++) { const q = i / (n * 8); pts.push([x + Math.sin(q * n * TAU) * wide, y0 + 6 + (y1 - y0 - 12) * q]); } pts.push([x, y1 - 6], [x, y1]); line(c, pts, '#41535a', 3.4); line(c, pts, '#dfe9ec', 1.6); }
  function ruler(c, x, g, to) { box(c, x, g.top - 6, 30, to * g.cm + 12, 3, lin(c, x, 0, x + 30, 0, ['#f4c768', '#ffdf96'])); for (let i = 0; i <= to; i++) { line(c, [[x, g.top + i * g.cm], [x + (i % 5 ? 6 : 11), g.top + i * g.cm]], '#5e3416', 1); if (i % 5 === 0) text(c, String(i), x + 21, g.top + i * g.cm, 11, '#5e3416'); } }
  function springBench(c, g, s) {
    const x = g.x, L = K.pointer(s), y = g.top + L * g.cm, way = s.way || 'one'; stand(c, g, x - 58, 64); ruler(c, x + 26, g, 42);
    if (way === 'parallel') { line(c, [[x - 14, 58], [x + 14, 58]], '#41535a', 4); coil(c, x - 13, 58, y - 6, 9, 7); coil(c, x + 13, 58, y - 6, 9, 7); line(c, [[x - 14, y - 6], [x + 14, y - 6]], '#41535a', 4); } else if (way === 'series') { const m = 58 + (y - 64) / 2; coil(c, x, 58, m, 7, 10); coil(c, x, m, y - 6, 7, 10); disc(c, x, m, 3, PINK); } else coil(c, x, 58, y - 6, 11, 10);
    line(c, [[x, y - 6], [x, y + 8]], '#41535a', 3); line(c, [[x - 4, y], [x + 25, y]], PINK, 2.6); line(c, [[x + 19, y - 4], [x + 26, y], [x + 19, y + 4]], PINK, 2.4);
    const n = Math.round(s.mass / 50); line(c, [[x, y + 8], [x, y + 18 + n * 6]], '#8a5a14', 2.4); box(c, x - 13, y + 16 + n * 6, 26, 4, 2, '#8a5a14'); for (let i = 0; i < n; i++) box(c, x - 13, y + 16 + (n - 1 - i) * 6, 26, 5.4, 1.5, lin(c, x - 13, 0, x + 13, 0, ['#8a5a14', '#ffe3a0', '#b07a1c'])); return [x + 28, y];
  }
  const METAL = { aluminium: ['#f4f7f8', '#aab6bb'], iron: ['#9aa3a6', '#565f63'], wood: ['#e2ad74', '#a4683a'], unknown: ['#b7a6d6', '#6b56a0'] };
  function floatBench(c, g, s) {
    const x = g.x, foot = g.desk + 32, H = 62, surface = foot - 124, share = s.rho ? Math.min(1, s.dip) : K.under(s), deep = Math.max(0, s.dip - 1) * (s.dip > 1 && share >= 1 ? 40 : 0), bottom = surface + share * H + deep - (s.dip === 0 ? 34 : 0), F = K.balance(s); stand(c, g, x - 74, 80);
    // the spring balance
    line(c, [[x, 58], [x, 68]], '#41535a', 3); box(c, x - 15, 68, 30, 96, 6, lin(c, x - 15, 0, x + 15, 0, ['#0d5c6b', '#2c8da0', '#0d5c6b'])); box(c, x - 9, 76, 18, 80, 3, '#fffdf5'); for (let i = 0; i <= 10; i++) line(c, [[x - 9, 80 + i * 7], [x - (i % 5 ? 4 : 0), 80 + i * 7]], INK, 1); line(c, [[x - 9, 80 + F * 7], [x + 9, 80 + F * 7]], PINK, 2.6); line(c, [[x, 164], [x, 172 + F]], '#41535a', 3);
    line(c, [[x, 172 + F], [x, bottom - H]], '#5e3416', 1.6);
    const w = 58; c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x - w, foot - 146, 2 * w, 146); const [a, b] = METAL[s.weight ? 'unknown' : s.block]; box(c, x - 22, bottom - H, 44, H, 4, lin(c, x - 22, 0, x + 22, 0, [b, a, b])); for (let i = 1; i < 4; i++) line(c, [[x - 22, bottom - H * i / 4], [x + 22, bottom - H * i / 4]], 'rgba(16,40,47,.45)', 1); disc(c, x, bottom - H, 2.4, '#41535a');
    c.fillStyle = TINT[s.rho ? 'unknown' : s.liquid]; c.beginPath(); c.roundRect(x - w + 2, surface, 2 * w - 4, foot - surface - 2, [0, 0, 8, 8]); c.fill(); c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(x - w + 2, surface, 2 * w - 4, 1.8);
    c.strokeStyle = GLASS[2]; c.lineWidth = 2.6; c.beginPath(); c.moveTo(x - w - 5, foot - 149); c.lineTo(x - w, foot - 142); c.lineTo(x - w, foot - 8); c.quadraticCurveTo(x - w, foot, x - w + 8, foot); c.lineTo(x + w - 8, foot); c.quadraticCurveTo(x + w, foot, x + w, foot - 8); c.lineTo(x + w, foot - 146); c.stroke(); return [x + 6, 80 + F * 7];
  }
  function ballBench(c, g, s) {
    const x = g.x, foot = g.desk + 30, px = 8.2, top = foot - 6 - (K.MARKS.foot + 0.6) * px, w = 34, d = s.phase === 'ready' ? -2.6 : K.ballAt(s, s.time), R = 2 + s.r * 1.6; oval(c, x + 4, foot + 3, w + 18, 8, 'rgba(0,0,0,.3)');
    c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x - w, top - 26, 2 * w, foot - top + 26); c.fillStyle = TINT[s.eta ? 'glycerine' : s.thick]; c.fillRect(x - w, top, 2 * w, foot - top - 3); c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(x - w, top, 2 * w, 1.8);
    [K.MARKS.top, K.MARKS.top + K.MARKS.gap].forEach(m => { line(c, [[x - w - 5, top + m * px], [x + w + 5, top + m * px]], PINK, 3); }); line(c, [[x + w + 14, top + K.MARKS.top * px], [x + w + 14, top + 28 * px]], INK, 1.4); [K.MARKS.top, 28].forEach(m => line(c, [[x + w + 9, top + m * px], [x + w + 19, top + m * px]], INK, 1.4)); c.save(); c.translate(x + w + 26, top + 18 * px); c.rotate(-Math.PI / 2); text(c, '20 cm', 0, 0, 14, INK); c.restore();
    const y = top + d * px; if (s.phase === 'ready') { line(c, [[x - 6, top - 60], [x - 1, y - R]], '#7f8f95', 2.4); line(c, [[x + 6, top - 60], [x + 1, y - R]], '#7f8f95', 2.4); } disc(c, x, y, R, s.ball === 'glass' ? 'rgba(210,240,246,.95)' : '#59666b'); disc(c, x - R * 0.3, y - R * 0.35, R * 0.3, 'rgba(255,255,255,.85)'); if (s.ball === 'glass') { c.strokeStyle = GLASS[2]; c.lineWidth = 1; c.beginPath(); c.arc(x, y, R, 0, TAU); c.stroke(); }
    c.strokeStyle = GLASS[2]; c.lineWidth = 2.6; c.beginPath(); c.moveTo(x - w - 4, top - 28); c.lineTo(x - w, top - 22); c.lineTo(x - w, foot); c.lineTo(x + w, foot); c.lineTo(x + w, top - 24); c.stroke(); box(c, x - w - 12, foot - 2, 2 * w + 24, 7, 3, '#b9d3da'); return [x + w, top + (s.watch > 0 || s.on ? 28 : K.MARKS.top) * px];
  }
  function tubeBench(c, g, s) {
    const x = g.x, foot = g.desk + 30, surface = foot - 40, px = 21, h = K.climb(s), y = surface - h * px, tint = TINT[s.T ? 'unknown' : s.wet], w = 3 + s.bore * 14; stand(c, g, x - 70, 74); box(c, x - 12, 48, 24, 14, 4, '#41535a');
    box(c, x + 22, surface - 9.6 * px, 26, 9.6 * px + 4, 3, lin(c, x + 22, 0, x + 48, 0, ['#ffdf96', '#f4c768'])); for (let i = 0; i <= 18; i++) line(c, [[x + 22, surface - i * px / 2], [x + 22 + (i % 2 ? 5 : 10), surface - i * px / 2]], '#5e3416', 1); for (let i = 0; i <= 9; i++) text(c, String(i), x + 40, surface - i * px, 11, '#5e3416');
    const bow = s.wet === 'mercury' && !s.T ? -1 : 1; c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(x - w - 3, 70, 2 * w + 6, surface - 70 + 24); c.fillStyle = tint; c.beginPath(); c.moveTo(x - w, y - bow * w * 0.7); c.quadraticCurveTo(x, y + bow * w * 0.9, x + w, y - bow * w * 0.7); c.lineTo(x + w, surface + 24); c.lineTo(x - w, surface + 24); c.fill(); [-1, 1].forEach(q => { line(c, [[x + q * (w + 1.5), 70], [x + q * (w + 1.5), surface + 24]], GLASS[2], 2.4); });
    c.fillStyle = tint; c.beginPath(); c.moveTo(x - 62, surface); c.lineTo(x + 62, surface); c.lineTo(x + 54, foot - 3); c.lineTo(x - 54, foot - 3); c.fill(); c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(x - 62, surface, 124, 1.8); c.strokeStyle = GLASS[2]; c.lineWidth = 2.6; c.beginPath(); c.moveTo(x - 68, surface - 14); c.lineTo(x - 55, foot); c.lineTo(x + 55, foot); c.lineTo(x + 68, surface - 14); c.stroke(); oval(c, x + 4, foot + 5, 66, 6, 'rgba(0,0,0,.25)'); return [x + 14, y];
  }
  function gasBench(c, g, s, time) {
    const x0 = g === TALL ? 40 : 70, y = g.desk - 62, px = g === TALL ? 3.5 : 5, H = 27, end = x0 + s.gasV * px, warm = (s.t - 20) / 60;
    oval(c, x0 + 110, g.desk + 32, 130, 9, 'rgba(0,0,0,.28)'); [x0 + 24, x0 + 48 * px].forEach(q => { rod(c, q, y + H, 8, g.desk + 26 - y - H); box(c, q - 16, g.desk + 24, 40, 8, 3, '#33474f'); });
    line(c, [[x0, y], [x0 - 18, y], [x0 - 18, y - 70], [x0 + 60, y - 110]], '#8fb3bd', 7); line(c, [[x0, y], [x0 - 18, y], [x0 - 18, y - 70], [x0 + 60, y - 110]], '#e9f7fa', 4);
    c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(x0, y - H, 60 * px + 6, 2 * H); c.fillStyle = warm > 0 ? `rgba(245,154,27,${0.12 + 0.3 * warm})` : `rgba(60,130,226,${0.12 - 0.4 * warm})`; c.fillRect(x0, y - H, end - x0, 2 * H);
    const f = Math.sqrt((273 + s.t) / 293), W = end - x0 - 8, bounce = (p, L) => { const q = ((p % (2 * L)) + 2 * L) % (2 * L); return q < L ? q : 2 * L - q; }; for (let i = 0; i < 34; i++) { const q = SPOT[i]; disc(c, x0 + 4 + bounce(q.u * W + q.a * 70 * f * time, W), y - H + 5 + bounce(q.v * (2 * H - 10) + q.b * 70 * f * time, 2 * H - 10), 3.1, PINK); }
    box(c, end, y - H + 1, 11, 2 * H - 2, 2, '#1d3a44'); box(c, end + 11, y - 6, 62 * px - s.gasV * px + 22, 12, 3, lin(c, 0, y - 6, 0, y + 6, ['#f0f6f7', '#9fb5bc'])); const k = x0 + 62 * px + 33; box(c, k, y - 22, 9, 44, 4, '#7f9fa9');
    c.strokeStyle = GLASS[2]; c.lineWidth = 2.6; c.strokeRect(x0, y - H, 60 * px + 6, 2 * H); for (let v = 0; v <= 60; v += 5) { line(c, [[x0 + v * px, y + H], [x0 + v * px, y + H - (v % 10 ? 7 : 12)]], INK, 1.2); if (v % 20 === 0) text(c, String(v), x0 + v * px, y + H + 11, 12, INK); } text(c, 'mL', x0 + 60 * px + 24, y + H + 11, 12, INK); return [x0 + 58, y - 108];
  }

  // A tube of air in a water bath. The ruler starts at the closed end, so it shows the length of the air at the drop of oil.
  function warmBench(c, g, s, time) {
    const x = g.x, foot = g.desk + 6, px = 12, zero = foot - 18, w = 62, water = zero - 20 * px, L = K.airLength(s), y = zero - L * px, hot = Math.min(1, Math.max(0, s.bath - 20) / 75);
    oval(c, x + 6, g.desk + 34, 92, 8, 'rgba(0,0,0,.28)'); box(c, x - 74, foot + 4, 148, 26, 6, lin(c, 0, foot, 0, foot + 30, ['#eef5f6', '#8fa6ae'])); box(c, x - 58, foot, 116, 6, 2, hot ? `rgb(${70 + 170 * hot},70,50)` : '#41535a'); disc(c, x + 56, foot + 18, 5.5, PINK);
    c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x - w, water - 26, 2 * w, foot - water + 26); c.fillStyle = TINT.water; c.fillRect(x - w, water, 2 * w, foot - water); c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(x - w, water, 2 * w, 1.8);
    if (s.bath < 15) for (let i = 0; i < 3; i++) { c.save(); c.translate(x - 46 + i * 34, water + 3); c.rotate(0.25 - i * 0.2); box(c, -8, -7, 16, 14, 3, 'rgba(240,251,255,.95)'); c.strokeStyle = '#9cc7d4'; c.lineWidth = 1; c.strokeRect(-8, -7, 16, 14); c.restore(); }
    // the thermometer: 10 °C are 20 units, its lowest line is at 0 °C
    const tx = x - 40, base = zero - 14, end = base - s.bath * 2; box(c, tx - 5, base - 212, 10, 218, 5, 'rgba(255,255,255,.9)'); disc(c, tx, base + 8, 8, 'rgba(255,255,255,.9)'); disc(c, tx, base + 8, 5.6, '#d0202e'); line(c, [[tx, base + 6], [tx, end]], '#d0202e', 3); for (let i = 0; i <= 10; i++) line(c, [[tx + 5, base - i * 20], [tx + (i % 5 ? 9 : 12), base - i * 20]], INK, 1); [0, 50, 100].forEach(v => text(c, String(v), tx + 21, base - v * 2, 11, INK));
    // the tube, the air in it, the drop of oil, and the ruler
    const X = x + 12, r = 6; box(c, X + 12, zero - 20 * px - 6, 27, 20 * px + 12, 3, lin(c, X + 12, 0, X + 39, 0, ['#ffdf96', '#f4c768'])); for (let i = 0; i <= 20; i++) { line(c, [[X + 12, zero - i * px], [X + (i % 5 ? 17 : 21), zero - i * px]], '#5e3416', 1); if (i % 5 === 0) text(c, String(i), X + 30, zero - i * px, 11, '#5e3416'); }
    c.fillStyle = 'rgba(255,255,255,.8)'; c.fillRect(X - r, zero - 24 * px, 2 * r, 24 * px); const H = y - zero + 5, f = Math.sqrt((273 + s.bath) / 293), bounce = (p, D) => { const q = ((p % (2 * D)) + 2 * D) % (2 * D); return q < D ? q : 2 * D - q; }; for (let i = 0; i < 26; i++) { const q = SPOT[i]; disc(c, X - r + 2.4 + bounce(q.u * 7 + q.a * 40 * f * time, 2 * r - 4.8), zero - 2.5 + H * bounce(q.v + q.b * 0.4 * f * time, 1), 1.7, PINK); }
    c.fillStyle = '#7a2412'; c.fillRect(X - r, y - 9, 2 * r, 9); c.strokeStyle = GLASS[2]; c.lineWidth = 2.2; c.beginPath(); c.moveTo(X - r - 1, zero - 24 * px); c.lineTo(X - r - 1, zero + 1); c.lineTo(X + r + 1, zero + 1); c.lineTo(X + r + 1, zero - 24 * px); c.stroke();
    c.lineWidth = 2.6; c.beginPath(); c.moveTo(x - w - 5, water - 30); c.lineTo(x - w, water - 23); c.lineTo(x - w, foot - 6); c.quadraticCurveTo(x - w, foot, x - w + 6, foot); c.lineTo(x + w - 6, foot); c.quadraticCurveTo(x + w, foot, x + w, foot - 6); c.lineTo(x + w, water - 26); c.stroke(); return [X + 8, y];
  }

  // The balance and the measuring cylinder. Block, tube and lines are to scale: 100 mL are 260 units high, in a tube of 5.3 cm² inside.
  const SHINE = { gold: ['#b8860b', '#ffe9a0', '#d9a520'], lead: ['#5d6770', '#a9b3bb', '#6c7780'], copper: ['#9a4a22', '#f3b08c', '#b8622f'], brass: ['#9c8226', '#efe0a0', '#b89b3c'], iron: ['#565f63', '#aeb7ba', '#6c767a'], aluminium: ['#aab6bb', '#f4f7f8', '#bcc7cb'], blue: ['#1f3f8f', '#7f9fe6', '#2c52ad'] };
  function bar(c, s, x, foot) { const h = K.volume(s) * 3.3, col = SHINE[s.paint === true ? 'gold' : s.paint || s.metal]; box(c, x - 14, foot - h, 28, h, 2.5, lin(c, x - 14, 0, x + 14, 0, col)); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x - 12, foot - h + 1.5, 24, 2.5); }
  function densityBench(c, g, s) {
    const x = g.x, foot = g.desk + 26, px = 2.6, w = 18.5, top = foot - 100 * px - 26, y = foot - K.level(s) * px, X = g === TALL ? 272 : 352, pan = g.desk - 26, inside = s.where === 'water';
    oval(c, x + 6, foot + 9, 48, 7, 'rgba(0,0,0,.3)'); c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(x - w, top, 2 * w, foot - top);
    c.fillStyle = TINT.water; c.beginPath(); c.moveTo(x - w, y - 4); c.quadraticCurveTo(x, y + 4, x + w, y - 4); c.lineTo(x + w, foot); c.lineTo(x - w, foot); c.fill();
    if (inside) { bar(c, s, x, foot - 1); c.fillStyle = 'rgba(120,186,204,.22)'; const h = K.volume(s) * 3.3; c.fillRect(x - 14, foot - 1 - h, 28, h); line(c, [[x, foot - 1 - h], [x, top - 8], [x + 26, top + 22]], '#5e3416', 1.4); }   // over the water, so that the metal keeps its colour
    c.strokeStyle = GLASS[2]; c.lineWidth = 2.4; c.beginPath(); c.moveTo(x - w - 6, top - 5); c.lineTo(x - w - 1, top + 3); c.lineTo(x - w - 1, foot); c.lineTo(x + w + 1, foot); c.lineTo(x + w + 1, top); c.stroke(); box(c, x - 34, foot, 68, 8, 3, '#b9d3da');
    for (let v = 0; v <= 100; v += 2) { const Y = foot - v * px; line(c, [[x + w, Y], [x + w - (v % 10 ? 5 : 10), Y]], INK, v % 10 ? 0.7 : 1.3); if (v % 10 === 0 && v) text(c, String(v), x - w - 15, Y, 12, INK); } text(c, 'mL', x - w - 17, top + 6, 12, INK);
    oval(c, X + 4, g.desk + 38, 78, 8, 'rgba(0,0,0,.3)'); box(c, X - 64, g.desk - 12, 128, 48, 9, lin(c, 0, g.desk - 12, 0, g.desk + 36, ['#eef5f6', '#8fa6ae'])); box(c, X - 6, pan, 12, 16, 2, '#5c7078'); box(c, X - 46, pan, 92, 6, 3, lin(c, X - 46, 0, X + 46, 0, ['#8fa6ae', '#ffffff', '#8fa6ae'])); box(c, X - 50, g.desk - 4, 100, 31, 5, '#cfdccb'); text(c, K.shown(s).toFixed(1) + ' g', X, g.desk + 12.5, 22, '#16302a');
    if (!inside) bar(c, s, X, pan); return [x + w, y];
  }

  // ---------- the round view ----------
  function lens(c, x, y, r, to, inside) { if (to) { c.setLineDash([5, 5]); line(c, [[x, y], to], PINK, 1.6); c.setLineDash([]); } disc(c, x + 3, y + 5, r + 7, 'rgba(90,20,50,.2)'); disc(c, x, y, r + 7, lin(c, 0, y - r, 0, y + r, ['#1b7384', '#083f4b'])); c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); inside(); c.restore(); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.6; c.beginPath(); c.arc(x, y, r - 1, Math.PI * 1.05, Math.PI * 1.55); c.stroke(); }
  // A scale from top to bottom (dir 1) or bottom to top (dir -1), close to the value v. part: lines to one number, mid: longer line
  function scale(c, x, y, r, v, px, part, mid, dir, from, times = 1) { for (let q = Math.ceil((v - r / px) * part - 1e-9); q <= (v + r / px) * part; q++) { if (q < 0) continue; const Y = y + dir * (q / part - v) * px, big = q % part === 0, half = q % mid === 0; line(c, [[from, Y], [from + (big ? 30 : half ? 23 : 15), Y]], INK, big ? 2.2 : 1.2); if (big) text(c, String(q / part * times), from + 46, Y, 19, INK); } }
  function view(c, g, s, to) {
    const [x, y, r] = g.view; lens(c, x, y, r, to, () => {
      c.fillStyle = '#fffaf0'; c.fillRect(x - r, y - r, 2 * r, 2 * r);
      if (s.kind === 'spring') { box(c, x - 6, y - r, r + 10, 2 * r, 0, '#ffdf96'); scale(c, x, y, r, K.pointer(s), r / 1.35, 10, 5, 1, x - 6); line(c, [[x - r, y], [x - 10, y]], PINK, 4); line(c, [[x - 20, y - 8], [x - 7, y], [x - 20, y + 8]], PINK, 4); text(c, 'cm', x - r * 0.55, y + r * 0.5, 16, '#46606a'); }
      if (s.kind === 'float') { box(c, x - 40, y - r, 2 * r, 2 * r, 0, '#fffdf5'); scale(c, x, y, r, K.balance(s), r / 0.95, 10, 5, 1, x - 30); line(c, [[x - r, y], [x + r, y]], PINK, 2.6); box(c, x - r, y - 7, 44, 14, 3, PINK); text(c, 'N', x - r * 0.62, y + r * 0.5, 18, '#46606a'); }
      if (s.kind === 'ball') { const m = s.watch > 0 || s.on ? K.MARKS.top + K.MARKS.gap : K.MARKS.top, px = r / 3, d = s.phase === 'ready' ? -9 : K.ballAt(s, s.time), Y = y + (d - m) * px, R = s.r * px / 10 * 1.6; c.fillStyle = '#eef1e6'; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.fillStyle = TINT[s.eta ? 'glycerine' : s.thick]; c.fillRect(x - r, y - r, 2 * r, 2 * r); line(c, [[x - r, y], [x + r, y]], PINK, 3.4); disc(c, x, Y, R, s.ball === 'glass' ? '#d2f0f6' : '#59666b'); disc(c, x - R * 0.3, Y - R * 0.35, R * 0.3, 'rgba(255,255,255,.85)'); }
      if (s.kind === 'tube') { const h = K.climb(s), px = r / 1.35, w = 10 + s.bore * 44, X = x - 38, bow = s.wet === 'mercury' && !s.T ? -1 : 1, tint = TINT[s.T ? 'unknown' : s.wet]; c.fillStyle = tint; c.beginPath(); c.moveTo(X - w, y - bow * w * 0.8); c.quadraticCurveTo(X, y + bow * w * 0.8, X + w, y - bow * w * 0.8); c.lineTo(X + w, y + r); c.lineTo(X - w, y + r); c.fill(); [-1, 1].forEach(q => line(c, [[X + q * (w + 2), y - r], [X + q * (w + 2), y + r]], GLASS[2], 4)); if (h >= 0) { scale(c, x, y, r, h, px, 10, 5, -1, x + 12); line(c, [[X, y], [x + 12, y]], PINK, 2); text(c, 'cm', x + r * 0.84, y, 15, '#46606a'); } else { box(c, x + 12, y - r, r, 2 * r, 0, '#fffaf0'); text(c, h.toFixed(1).replace('-', '−') + ' cm', x + r * 0.5, y, 18, PINK); line(c, [[X, y], [x + 14, y]], PINK, 2); } }
      if (s.kind === 'warm') { const px = r / 1.35, X = x - 38, w = 22; c.fillStyle = '#d5ebf1'; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.fillStyle = '#fff'; c.fillRect(X - w, y - r, 2 * w, 2 * r); c.fillStyle = '#7a2412'; c.fillRect(X - w, y - 0.75 * px, 2 * w, 0.75 * px); for (let i = 0; i < 7; i++) disc(c, X + SPOT[i].a * (w - 6), y + 10 + SPOT[i].v * (r - 14), 4, PINK); [-1, 1].forEach(q => line(c, [[X + q * (w + 2), y - r], [X + q * (w + 2), y + r]], GLASS[2], 4)); box(c, x + 6, y - r, r, 2 * r, 0, '#ffdf96'); scale(c, x, y, r, K.airLength(s), px, 10, 5, -1, x + 6); line(c, [[X - w, y], [x + 6, y]], PINK, 2); text(c, 'cm', x + r * 0.84, y, 15, '#46606a'); }
      if (s.kind === 'density') { const px = r * 1.05, X = x - 42, w = 38, v = K.level(s); c.fillStyle = '#eef6f8'; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.fillStyle = TINT.water; c.beginPath(); c.moveTo(X - w, y - 16); c.quadraticCurveTo(X, y + 16, X + w, y - 16); c.lineTo(X + w, y + r); c.lineTo(X - w, y + r); c.fill(); [-1, 1].forEach(q => line(c, [[X + q * (w + 2), y - r], [X + q * (w + 2), y + r]], GLASS[2], 4)); scale(c, x, y, r, v / 10, px, 10, 5, -1, x + 4, 10); line(c, [[X, y], [x + 4, y]], PINK, 2); text(c, 'mL', X, y + r * 0.6, 16, '#46606a'); }
      if (s.kind === 'gas') { const P = K.pressure(s), a = v => (-225 + v / 300 * 270) * Math.PI / 180; for (let v = 0; v <= 300; v += 5) { const q = a(v), big = v % 50 === 0, mid = v % 25 === 0; line(c, [[x + Math.cos(q) * (r - 5), y + Math.sin(q) * (r - 5)], [x + Math.cos(q) * (r - (big ? 20 : mid ? 16 : 11)), y + Math.sin(q) * (r - (big ? 20 : mid ? 16 : 11))]], INK, big ? 2.2 : 1.1); if (big) text(c, String(v), x + Math.cos(q) * (r - 34), y + Math.sin(q) * (r - 32), 15, INK); } const q = a(Math.min(308, P)); line(c, [[x - Math.cos(q) * 16, y - Math.sin(q) * 16], [x + Math.cos(q) * (r - 14), y + Math.sin(q) * (r - 14)]], PINK, 3); disc(c, x, y, 7, PINK); text(c, 'kPa', x, y + r * 0.45, 16, '#46606a'); }
    });
  }

  /* ---------- pictures for setting up ---------- */
  const svg = (w, h, inside) => `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${inside}</svg>`;
  function upright(v, part, mid, px, unit, dir, times = 1) {   // a scale with a pink pointer, the value in the middle
    let s = `<rect x="96" y="0" width="118" height="220" fill="#ffdf96"/>`; for (let q = Math.ceil((v - 110 / px) * part); q <= (v + 110 / px) * part; q++) { const y = 110 + dir * (q / part - v) * px, big = q % part === 0; s += `<path d="M96 ${y}h${big ? 38 : q % mid ? 18 : 28}"/>`; if (big && y > 10 && y < 214) s += `<text x="160" y="${y + 6}" style="font-size:19px">${q / part * times}</text>`; } return svg(260, 220, s + `<path d="M20 110h70M78 102l14 8-14 8" style="stroke:#c4126a;stroke-width:4"/><text class="unit" x="236" y="24">${unit}</text>`);
  }
  const ruled = v => upright(v, 10, 5, 80, 'cm', 1), newtons = v => upright(v, 10, 5, 110, 'N', 1);
  function meniscus(v, unit = 'cm', times = 1) { let s = upright(v / times, 10, 5, 80, unit, -1, times).replace(/^<svg[^>]*>|<\/svg>$/g, '').replace(/<path d="M20 110h70[^>]*>/, ''); return svg(260, 220, s + `<path d="M34 98Q57 122 80 98V220H34z" style="fill:${times > 1 ? '#a3cfdc' : '#8cc4aa'};stroke:none"/><path d="M32 0v220M82 0v220" style="stroke:#6f929d;stroke-width:4"/><path d="M57 110h38" style="stroke:#c4126a;stroke-width:2.5"/>`); }
  const cylinder = v => meniscus(v, 'mL', 10);
  // A thermometer with one line for each degree
  const thermo = v => upright(v / 10, 10, 5, 80, '°C', -1, 10).replace(/<path d="M20 110h70[^>]*>/, '') .replace('</svg>', '<path d="M30 0v220M82 0v220" style="stroke:#6f929d;stroke-width:4"/><path d="M56 220V110" style="stroke:#d0202e;stroke-width:14"/><path d="M63 110h32" style="stroke:#c4126a;stroke-width:2.5"/></svg>');
  function gauge(v) {   // a screw gauge: whole millimetres on the sleeve, hundredths on the drum
    const px = 34, n = Math.floor(v), f = Math.round((v - n) * 100), edge = 40 + v * px; let s = `<rect x="0" y="76" width="${edge}" height="62" fill="#dfe9ec"/><path class="bold" d="M0 107H${edge}"/>`; for (let i = 0; i <= n; i++) s += `<path d="M${40 + i * px} 107v-${i % 5 ? 14 : 20}"/><text x="${40 + i * px}" y="70">${i}</text>`;
    s += `<rect x="${edge}" y="14" width="84" height="186" rx="6" fill="#ffdf96"/><path class="bold" d="M${edge} 14v186"/>`; for (let q = f - 11; q <= f + 11; q++) { const k = ((q % 100) + 100) % 100, y = 107 - (q - f) * 8; s += `<path d="M${edge} ${y}h${k % 5 ? 12 : 22}"/>`; if (k % 5 === 0) s += `<text x="${edge + 42}" y="${y + 6}">${k}</text>`; } return svg(340, 214, s + `<path d="M${edge - 26} 107h26" style="stroke:#c4126a;stroke-width:3"/><text class="unit" x="24" y="34">mm</text>`);
  }
  function dial(v) { const a = q => (-225 + q / 300 * 270) * Math.PI / 180, P = (q, r) => (130 + Math.cos(a(q)) * r).toFixed(1) + ' ' + (112 + Math.sin(a(q)) * r).toFixed(1); let s = '<circle cx="130" cy="112" r="106" fill="#fffaf0" stroke="#083f4b" stroke-width="6"/>'; for (let q = 0; q <= 300; q += 5) { const big = q % 50 === 0; s += `<path d="M${P(q, 100)}L${P(q, big ? 82 : q % 25 ? 91 : 86)}"/>`; if (big) { const [x, y] = P(q, 66).split(' '); s += `<text x="${x}" y="${Number(y) + 6}">${q}</text>`; } } return svg(260, 224, s + `<path d="M130 112L${P(v, 92)}" style="stroke:#c4126a;stroke-width:4"/><circle cx="130" cy="112" r="7" fill="#c4126a"/><text class="unit" x="130" y="166">kPa</text>`); }

  const api = { TALL, WIDE, PINK, INK, TEAL, room, watch, watchText, springBench, floatBench, ballBench, tubeBench, gasBench, warmBench, densityBench, view, ruled, newtons, thermo, gauge, meniscus, cylinder, dial, line, disc, text };
  root.FluidDraw = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
