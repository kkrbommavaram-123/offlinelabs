/* Heat pictures: the tiled wall with its clock, the four benches, the thermometer close up and the particles in the tube.
   Knows nothing about controls. Sizes are in scene units: 390 x 500 on a phone and 650 x 460 on a wide screen. */
(function (root) {
  const K = root.HeatKernel || require('./kernel.js'), TAU = Math.PI * 2;
  const NUM = '"OL Barlow", "Segoe UI", Roboto, sans-serif';
  const TALL = { w: 390, h: 500, desk: 414, clock: [80, 112, 58], view: [276, 144, 98], near: [326, 322, 48], x: 130 };
  const WIDE = { w: 650, h: 460, desk: 372, clock: [96, 122, 66], view: [510, 156, 116], near: [548, 334, 50], x: 262 };
  const PINK = '#c4126a', INK = '#10282f', GLASS = ['#f2fbfc', '#a9c4cb', '#6f929d'];

  // ---------- brush helpers ----------
  function lin(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => (Array.isArray(s) ? g.addColorStop(s[0], s[1]) : g.addColorStop(i / (stops.length - 1), s))); return g; }
  function box(c, x, y, w, h, r, fill) { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
  function disc(c, x, y, r, fill) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function oval(c, x, y, a, b, fill) { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, TAU); c.fill(); }
  function line(c, pts, color, width) { c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.stroke(); }
  function poly(c, pts, fill) { c.fillStyle = fill; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.closePath(); c.fill(); }
  function text(c, s, x, y, size, color, align) { c.font = '600 ' + size + 'px ' + NUM; c.fillStyle = color; c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); }
  const SPOT = []; { let a = 23; const rnd = () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; for (let i = 0; i < 90; i++) SPOT.push({ u: rnd() * 2 - 1, v: rnd(), r: rnd(), p: rnd() * TAU }); }

  // ---------- room: painted once ----------
  function room(c, g) {
    const { w, h, desk: D } = g, s = 44;
    c.clearRect(0, 0, w, h); c.fillStyle = lin(c, 0, 0, 0, D, ['#cfe9e2', '#b5dbd3', '#97c8c0']); c.fillRect(0, 0, w, D);
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.6; for (let y = 30; y < D; y += s) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); for (let x = (Math.round((y - 30) / s) % 2) * s / 2; x < w; x += s) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + s); c.stroke(); } }
    // a row of painted tiles
    c.fillStyle = '#0d5c6b'; c.fillRect(0, 0, w, 30); for (let i = 0; i * 30 < w; i++) { const x = i * 30 + 15; [0, 1, 2, 3].forEach(q => { const a = q * TAU / 4; oval(c, x + Math.cos(a) * 6.5, 15 + Math.sin(a) * 6.5, 4.6, 4.6, i % 2 ? '#ffd46b' : '#f7a8c4'); }); disc(c, x, 15, 3.4, i % 2 ? PINK : '#b36b00'); }
    c.fillStyle = '#083f4b'; c.fillRect(0, 30, w, 3); c.fillStyle = lin(c, 0, D - 36, 0, D, ['rgba(8,63,75,0)', 'rgba(8,63,75,.25)']); c.fillRect(0, D - 36, w, 36);
    c.fillStyle = lin(c, 0, D, 0, h, ['#b06a35', '#8a4c22', '#5e3014']); c.fillRect(0, D, w, h - D); c.fillStyle = '#e0a468'; c.fillRect(0, D, w, 2.5);
    c.strokeStyle = 'rgba(60,25,5,.25)'; c.lineWidth = 1; for (let q = D + 16; q < h; q += 17) { c.beginPath(); c.moveTo(0, q); c.bezierCurveTo(w * 0.3, q - 4, w * 0.6, q + 5, w, q); c.stroke(); }
  }

  // ---------- the clock: seconds go round, or minutes in the slow experiments ----------
  function clockText(s, minutes) { if (minutes) return (Math.floor(s / 6 + 1e-6) / 10).toFixed(1) + ' min'; const t = Math.floor(s * 10 + 1e-6), m = Math.floor(t / 600), r = t - m * 600; return m + ':' + String(Math.floor(r / 10)).padStart(2, '0') + '.' + r % 10; }
  function clock(c, g, time, on, minutes) {
    const [x, y, r] = g.clock; oval(c, x + 4, y + 6, r + 7, r + 7, 'rgba(8,63,75,.25)');
    disc(c, x, y, r + 7, lin(c, 0, y - r, 0, y + r, ['#e2578f', '#c4126a', '#7d0a43'])); disc(c, x, y, r, '#fffdf5');
    for (let i = 0; i < 60; i++) { const a = i * TAU / 60, big = i % 5 === 0; line(c, [[x + Math.sin(a) * (r - 3), y - Math.cos(a) * (r - 3)], [x + Math.sin(a) * (r - (big ? 11 : 7)), y - Math.cos(a) * (r - (big ? 11 : 7))]], INK, big ? 1.8 : 0.8); if (i % 10 === 0) text(c, String(i || 60), x + Math.sin(a) * (r - 19), y - Math.cos(a) * (r - 19), 12, INK); }
    text(c, minutes ? 'min' : 's', x, y + r * 0.34, 12, '#46606a'); const a = time / (minutes ? 3600 : 60) * TAU; line(c, [[x - Math.sin(a) * 12, y + Math.cos(a) * 12], [x + Math.sin(a) * (r - 8), y - Math.cos(a) * (r - 8)]], PINK, 2.4); disc(c, x, y, 4.4, PINK);
    box(c, x - 46, y + r + 14, 92, 30, 8, '#083f4b'); box(c, x - 41, y + r + 18, 82, 22, 5, on ? '#d9f2c4' : '#cfdccb'); text(c, clockText(time, minutes), x, y + r + 29.5, 18, '#16302a');
  }

  // ---------- things on the desk ----------
  // A thermometer standing with its bulb at (x, y); the red column grows with t
  function thermo(c, x, y, len, t) { line(c, [[x, y - len], [x, y]], '#ffffff', 7); line(c, [[x, y - len], [x, y]], 'rgba(160,190,196,.35)', 7); line(c, [[x, y - 4 - (len - 14) * Math.max(0, Math.min(1, (t + 5) / 110))], [x, y]], PINK, 2.6); for (let i = 1; i < 10; i++) line(c, [[x + 1.5, y - 8 - i * (len - 18) / 10], [x + 3.5, y - 8 - i * (len - 18) / 10]], INK, 0.8); disc(c, x, y, 5, PINK); }
  function steam(c, x, y, w, much, time) { if (much <= 0) return; for (let i = 0; i < 9; i++) { const q = SPOT[i], p = (time * 0.22 + q.v) % 1; disc(c, x + q.u * w + Math.sin(time * 1.3 + q.p) * 5, y - p * 64, 6 + p * 13, 'rgba(255,255,255,' + (0.36 * much * (1 - p) * Math.min(1, p * 6)).toFixed(3) + ')'); } }
  function beaker(c, x, y, w, h, level, fill, inside) {
    c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(x - w, y - h, 2 * w, h); if (level) { c.fillStyle = fill; c.beginPath(); c.roundRect(x - w + 2, y - level, 2 * w - 4, level - 2, [0, 0, 8, 8]); c.fill(); c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(x - w + 2, y - level, 2 * w - 4, 1.6); } if (inside) inside();
    c.strokeStyle = GLASS[2]; c.lineWidth = 2.6; c.beginPath(); c.moveTo(x - w - 6, y - h - 3); c.lineTo(x - w, y - h + 4); c.lineTo(x - w, y - 8); c.quadraticCurveTo(x - w, y, x - w + 8, y); c.lineTo(x + w - 8, y); c.quadraticCurveTo(x + w, y, x + w, y - 8); c.lineTo(x + w, y - h); c.stroke(); line(c, [[x - w + 9, y - h + 18], [x - w + 9, y - 22]], 'rgba(255,255,255,.8)', 3);
    for (let i = 1; i <= 3; i++) line(c, [[x + w - 16, y - i * h * 0.24], [x + w - 4, y - i * h * 0.24]], GLASS[2], 1.2);
  }
  const mat = (c, x, y, w) => { oval(c, x, y + 4, w + 4, 11, 'rgba(40,15,0,.35)'); oval(c, x, y, w, 10, '#b51262'); oval(c, x, y, w * 0.86, 8, '#ffd46b'); oval(c, x, y, w * 0.76, 7, '#c4126a'); };
  function cupBench(c, g, s, time) {
    const x = g.x, y = g.desk + 40, t = K.temp(s, s.time), level = 30 + s.water * 0.25; mat(c, x, y, 78);
    beaker(c, x, y, 56, 118, level, 'rgba(120,186,204,.55)', () => thermo(c, x + 18, y - 14, 150, t));
    if (s.lid) { box(c, x - 62, y - 128, 124, 12, 4, lin(c, 0, y - 128, 0, y - 116, ['#d9a066', '#a56a35', '#7d4a22'])); box(c, x - 14, y - 136, 20, 9, 4, '#7d4a22'); line(c, [[x + 18, y - 164], [x + 18, y - 128]], '#ffffff', 7); line(c, [[x + 18, y - 14 - 4 - 136 * Math.max(0, Math.min(1, (t + 5) / 110))], [x + 18, y - 128]], t > 88 ? PINK : 'rgba(0,0,0,0)', 2.6); }
    else steam(c, x, y - 118, 44, Math.min(1, (t - 30) / 45), time); return [x + 18, y - 150];
  }
  function tubeBench(c, g, s, time) {
    const x = g.x - 10, y = g.desk + 14, q = K.tube(s, s.time), w = 21, top = y - 196, foot = y - 14, fill = 92;
    oval(c, x + 40, g.desk + 38, 70, 9, 'rgba(40,15,0,.35)'); box(c, x + 2, g.desk + 26, 92, 12, 4, '#33474f'); box(c, x + 68, y - 214, 8, 240, 3, lin(c, x + 68, 0, x + 76, 0, ['#5c7078', '#eef5f6', '#41535a'])); box(c, x + 18, y - 138, 58, 9, 4, '#41535a'); box(c, x + 62, y - 144, 20, 21, 4, '#c4126a');
    const path = () => { c.beginPath(); c.moveTo(x - w, top); c.lineTo(x - w, foot - w); c.arc(x, foot - w, w, Math.PI, 0, true); c.lineTo(x + w, top); };
    c.save(); path(); c.closePath(); c.clip(); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x - w, top, 2 * w, 240); c.fillStyle = q.liquid > 0 ? 'rgba(248,232,170,.85)' : '#fbfaf4'; c.fillRect(x - w, foot - fill, 2 * w, fill);
    if (q.liquid > 0 && q.liquid < 1) {   // the solid grows inwards from the glass and up from the foot
      const k = 1 - q.liquid, d = w * k, h = (fill - 6) * (0.25 + 0.75 * q.liquid); c.fillStyle = '#fbfaf4'; c.fillRect(x - w, foot - fill, 2 * w, fill); c.fillStyle = '#f8e8aa'; c.beginPath(); c.roundRect(x - (w - d), foot - fill, 2 * (w - d), h, [0, 0, w - d, w - d]); c.fill();
    }
    if (q.liquid === 0) for (let i = 0; i < 16; i++) { const a = SPOT[i + 20]; line(c, [[x + a.u * 17, foot - 6 - a.v * 78], [x + a.u * 17 + 6 * Math.cos(a.p), foot - 6 - a.v * 78 + 6 * Math.sin(a.p)]], 'rgba(170,176,160,.5)', 1); }
    c.fillStyle = 'rgba(255,255,255,.8)'; c.fillRect(x - w, foot - fill, 2 * w, 1.6); c.restore(); thermo(c, x, foot - 22, 190, q.t); path(); c.strokeStyle = GLASS[2]; c.lineWidth = 2.4; c.stroke(); line(c, [[x - w - 4, top], [x + w + 4, top]], GLASS[0], 4); line(c, [[x - w + 5, top + 14], [x - w + 5, foot - 40]], 'rgba(255,255,255,.75)', 2.6);
    return [x, foot - 60];
  }
  const METAL = { aluminium: ['#f4f7f8', '#bcc6ca', '#8d999e'], iron: ['#9aa3a6', '#6a7478', '#444c50'], copper: ['#f0a878', '#c66a34', '#8a4018'], lead: ['#8b93a0', '#5f6673', '#3d434d'] };
  function block(c, x, y, m) { const k = 13 + 9 * Math.cbrt(m.mass / 250) * 1.4, [a, b, d] = METAL[m.metal]; line(c, [[x, y - 2 * k], [x, y - 2 * k - 8]], d, 3); box(c, x - k * 0.8, y - 2 * k, 1.6 * k, 2 * k, 3, lin(c, x - k, 0, x + k, 0, [b, a, b, d])); return y - 2 * k - 8; }
  function mixBench(c, g, s, time) {
    const hx = g.x - (g === TALL ? 66 : 96), x = g.x + (g === TALL ? 70 : 76), y = g.desk + 38, t = K.temp(s, s.time), before = s.phase === 'ready';
    // the boiling water, on its hot plate
    box(c, hx - 50, y - 14, 100, 16, 5, '#2b3a40'); box(c, hx - 42, y - 19, 84, 6, 2, '#e2683c'); beaker(c, hx, y - 19, 40, 92, 66, 'rgba(120,186,204,.55)', () => { for (let i = 0; i < 12; i++) { const q = SPOT[i + 8], p = (time * (0.7 + q.r * 0.5) + q.v) % 1; disc(c, hx + q.u * 30, y - 24 - p * 58, 1.5 + q.r * 3, 'rgba(255,255,255,.75)'); } if (before) { const h = block(c, hx, y - 28, s); line(c, [[hx, h], [hx, y - 150]], '#5e3416', 1.6); } }); steam(c, hx, y - 112, 26, 0.9, time);
    // the copper cup in its wooden jacket, cut open
    oval(c, x + 4, y + 4, 66, 9, 'rgba(40,15,0,.35)'); box(c, x - 60, y - 104, 120, 104, 7, lin(c, x - 60, 0, x + 60, 0, ['#8a4c22', '#d9a066', '#8a4c22'])); box(c, x - 48, y - 104, 96, 94, 4, '#f7e7c8'); for (let i = 0; i < 26; i++) { const q = SPOT[i + 30]; disc(c, x + (q.u < 0 ? -45 : 45) + q.r * 3 * Math.sign(q.u), y - 18 - q.v * 80, 2, '#e2c48f'); }
    box(c, x - 40, y - 100, 80, 84, 7, lin(c, x - 40, 0, x + 40, 0, ['#8a4018', '#f0a878', '#8a4018'])); box(c, x - 36, y - 100, 72, 80, 5, '#fdf6ec'); const L = 40 + s.water * 0.12; c.fillStyle = 'rgba(120,186,204,.65)'; c.beginPath(); c.roundRect(x - 36, y - 20 - L, 72, L, [0, 0, 5, 5]); c.fill(); c.fillStyle = 'rgba(255,255,255,.8)'; c.fillRect(x - 36, y - 20 - L, 72, 1.6);
    if (!before) { const h = block(c, x - 12, y - 22, s); line(c, [[x - 12, h], [x - 12, y - 122]], '#5e3416', 1.6); } thermo(c, x + 20, y - 30, 124, t); box(c, x - 64, y - 114, 128, 11, 4, lin(c, 0, y - 114, 0, y - 103, ['#d9a066', '#a56a35', '#7d4a22'])); line(c, [[x + 20, y - 154], [x + 20, y - 114]], '#ffffff', 7); const h = y - 34 - 110 * Math.max(0, Math.min(1, (t + 5) / 110)); if (h < y - 114) line(c, [[x + 20, h], [x + 20, y - 114]], PINK, 2.6);
    return [x + 20, y - 146];
  }
  function reactBench(c, g, s, time) {
    const x = g.x + (g === TALL ? 30 : 20), y = g.desk + 38, t = K.temp(s, s.time), before = s.phase === 'ready', d = t - s.room, acid = s.change === 'acid';
    if (Math.abs(d) > 0.3) { const e = c.createRadialGradient(x, y - 60, 20, x, y - 60, 120), a = Math.min(0.55, Math.abs(d) / 24); e.addColorStop(0, d > 0 ? `rgba(226,104,60,${a})` : `rgba(60,130,226,${a})`); e.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = e; c.fillRect(x - 120, y - 180, 240, 200); }
    oval(c, x + 3, y + 3, 48, 8, 'rgba(40,15,0,.35)'); poly(c, [[x - 52, y - 112], [x + 52, y - 112], [x + 38, y], [x - 38, y]], lin(c, x - 52, 0, x + 52, 0, ['#dfe5e3', '#ffffff', '#e8edeb', '#c5cecb'])); for (let i = 0; i < 40; i++) { const q = SPOT[i]; disc(c, x + q.u * 38, y - 8 - q.v * 98, 1.6 + q.r * 1.6, 'rgba(150,170,166,.16)'); } const L = before && acid ? 34 : 58; line(c, [[x - 38 - L * 0.12, y - L], [x + 38 + L * 0.12, y - L]], 'rgba(90,150,166,.55)', 1.6);
    thermo(c, x + 14, y - 14, 156, t); poly(c, [[x - 41, y - 40], [x + 41, y - 40], [x + 38, y - 4], [x - 38, y - 4]], 'rgba(250,252,251,.72)'); box(c, x - 58, y - 121, 116, 10, 4, '#f4f7f6'); box(c, x - 58, y - 113, 116, 3, 1, '#c5cecb'); line(c, [[x + 14, y - 170], [x + 14, y - 121]], '#ffffff', 7); const h = y - 18 - 142 * Math.max(0, Math.min(1, (t + 5) / 110)); if (h < y - 121) line(c, [[x + 14, h], [x + 14, y - 121]], PINK, 2.6);
    if (acid) [[-1, 'HCl', '#f6d9e4'], [1, 'NaOH', '#d6e6f6']].forEach(([q, name, col], i) => { const a = g === TALL ? x - 122 + i * 42 : x - 150 + i * 52, full = before; box(c, a - 17, y - 2, 34, 6, 3, '#b9d3da'); c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(a - 10, y - 84, 20, 84); if (full) { c.fillStyle = col; c.fillRect(a - 10, y - 48, 20, 48); } c.strokeStyle = GLASS[2]; c.lineWidth = 1.8; c.strokeRect(a - 10, y - 86, 20, 86); for (let j = 1; j < 9; j++) line(c, [[a - 10, y - j * 9], [a - (j % 5 ? 5 : 1), y - j * 9]], GLASS[2], 0.9); text(c, name, a, y - 97, 13, INK); });
    else { const a = x - (g === TALL ? 98 : 124), cu = COPPER[s.change]; oval(c, a, y + 2, 34, 8, 'rgba(40,15,0,.3)'); oval(c, a, y - 2, 34, 9, '#e8eef0'); if (before) for (let i = 0; i < 34; i++) { const q = SPOT[i]; box(c, a + q.u * 20 - 3, y - 6 - q.v * 13 * (1 - Math.abs(q.u)), 5, 4, 1, i % 3 ? (cu ? cu[0] : '#ffffff') : cu ? cu[1] : '#cfdde0'); } text(c, cu ? cu[2] : s.change === 'nitrate' ? 'KNO₃' : 'CaCl₂', a, y - 34, 14, INK); }
    return [x + 14, y - 160];
  }

  // Copper sulphate. The blue crystals hold water, the white powder does not. In water both turn blue.
  const COPPER = { blue: ['#2f7fd6', '#8cc2f5', 'CuSO₄·5H₂O'], white: ['#ffffff', '#d3dbdd', 'CuSO₄'] };
  // A beaker in a larger one, with cotton wool between them and a cardboard lid
  function beakerBench(c, g, s, time) {
    const x = g.x + (g === TALL ? 46 : 30), y = g.desk + 40, t = K.temp(s, s.time), before = s.phase === 'ready', part = before ? 0 : 1 - Math.exp(-s.time / K.SALT.warm), deep = Math.min(0.85, 0.3 + s.n * 7);
    oval(c, x + 4, y + 3, 82, 10, 'rgba(40,15,0,.35)'); c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(x - 78, y - 142, 156, 142); box(c, x - 74, y - 128, 148, 126, 8, '#f6f4ee');
    for (let i = 0; i < 90; i++) { const q = SPOT[i], side = i % 3; disc(c, side ? x + (side === 1 ? -1 : 1) * (60 + q.r * 9) : x + q.u * 66, side ? y - 12 - q.v * 108 : y - 8 - q.r * 6, 5 + q.r * 4, i % 2 ? '#ffffff' : '#e6e3da'); }
    c.fillStyle = '#eaf4f6'; c.fillRect(x - 48, y - 126, 96, 110); c.fillStyle = 'rgba(120,186,204,.5)'; c.fillRect(x - 47, y - 92, 94, 75); c.fillStyle = `rgba(38,120,214,${(deep * part).toFixed(3)})`; c.fillRect(x - 47, y - 92, 94, 75); c.fillStyle = 'rgba(255,255,255,.8)'; c.fillRect(x - 47, y - 92, 94, 1.6);
    if (!before && part < 0.97) for (let i = 0; i < 46 * (1 - part); i++) { const q = SPOT[i + 12], [a, b] = COPPER[s.change]; box(c, x + q.u * 40 - 2, y - 20 - q.v * 12 - 46 * q.r * (1 + Math.sin(time * 3 + q.p)) * 0.5, 4, 4, 1, i % 2 ? a : b); }   // what has not dissolved yet
    c.strokeStyle = GLASS[2]; c.lineWidth = 2.2; c.strokeRect(x - 48, y - 126, 96, 110); c.lineWidth = 2.8; c.strokeRect(x - 79, y - 142, 158, 142);
    const stir = running(s) ? Math.sin(time * 5) * 9 : 0; line(c, [[x - 20 + stir, y - 26], [x - 24, y - 190]], '#9fc0ca', 6); line(c, [[x - 20 + stir, y - 26], [x - 24, y - 190]], '#eef9fb', 3.4);
    thermo(c, x + 20, y - 34, 150, t); box(c, x - 88, y - 153, 176, 11, 3, lin(c, 0, y - 153, 0, y - 142, ['#d9b382', '#b98a50', '#8f6433'])); line(c, [[x + 20, y - 184], [x + 20, y - 153]], '#ffffff', 7); line(c, [[x - 24, y - 190], [x - 23, y - 153]], '#9fc0ca', 6);
    const a = x - (g === TALL ? 126 : 150), [dark, light, name] = COPPER[s.change]; oval(c, a, y + 2, 36, 8, 'rgba(40,15,0,.3)'); oval(c, a, y - 2, 36, 9, '#e8eef0'); if (before) for (let i = 0; i < 16 + s.g * 2; i++) { const q = SPOT[i]; box(c, a + q.u * 22 - 3, y - 6 - q.v * (6 + s.g * 0.6) * (1 - Math.abs(q.u)), 5, 4, 1, i % 3 ? dark : light); }
    text(c, name, a, y - 60, 14, INK); text(c, s.g + ' g', a, y - 44, 14, INK); return [x + 20, y - 176];
  }
  const running = s => s.phase === 'running';

  // ---------- the round views ----------
  function lens(c, x, y, r, to, inside) {
    if (to) { c.setLineDash([5, 5]); line(c, [[x, y], to], PINK, 1.6); c.setLineDash([]); }
    disc(c, x + 3, y + 5, r + 7, 'rgba(8,63,75,.25)'); disc(c, x, y, r + 7, lin(c, 0, y - r, 0, y + r, ['#d9a02c', '#8a5a14'])); c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); inside(); c.restore(); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.6; c.beginPath(); c.arc(x, y, r - 1, Math.PI * 1.05, Math.PI * 1.55); c.stroke();
  }
  // The thermometer close to the end of its red column: a small line is half a degree. fine: a tenth of a degree
  function view(c, g, t, to, fine) {
    const [x, y, r] = g.view; lens(c, x, y, r, to, () => {
      const px = r / (fine ? 0.88 : 4.4), at = v => y - (v - t) * px; c.fillStyle = '#fbfaf3'; c.fillRect(x - r, y - r, 2 * r, 2 * r); box(c, x - 22, y - r, 28, 2 * r, 0, '#e2ebec'); box(c, x - 19, y - r, 5, 2 * r, 0, 'rgba(255,255,255,.8)'); c.fillStyle = PINK; c.fillRect(x - 12, y, 8, r); oval(c, x - 8, y, 4, 2, '#e2578f');
      const cut = fine ? 10 : 2, half = fine ? 5 : 2;
      for (let q = Math.ceil((t - 5) * cut); q <= (t + 5) * cut; q++) { const v = q / cut, big = q % half === 0; line(c, [[x + 8, at(v)], [x + (big ? 30 : 20), at(v)]], INK, big ? 2 : 1.2); if (big) text(c, String(v), x + 50, at(v), 17, INK); } text(c, '°C', x - 46, y + r * 0.02, 16, '#46606a');
    });
  }
  // What the particles do in the tube: in rows in the solid, free in the liquid
  function particles(c, g, q, time, to) {
    const [x, y, r] = g.near; lens(c, x, y, r, to, () => { c.fillStyle = '#fff7dc'; c.fillRect(x - r, y - r, 2 * r, 2 * r); const edge = x - r + 2 * r * (1 - q.liquid), d = 13; c.fillStyle = '#f3f3ec'; c.fillRect(x - r, y - r, edge - x + r, 2 * r);
      for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const n = i * 8 + j, a = SPOT[n], X = x - r + 5 + i * d + (j % 2) * d / 2, Y = y - r + 5 + j * d * 0.9, free = X > edge, k = free ? 6 : 1.1; disc(c, X + Math.sin(time * (free ? 1.6 : 7) + a.p) * k, Y + Math.cos(time * (free ? 1.3 : 8) + a.p * 2) * k, 4.8, free ? '#e08a1e' : '#0d5c6b'); } });
  }

  /* ---------- pictures for setting up ---------- */
  const svg = (w, h, inside) => `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${inside}</svg>`;
  function thermometer(t) {   // upright, two lines to a degree
    const lo = Math.floor(t) - 4, y = v => 228 - (v - lo) * 24; let s = `<rect x="86" y="0" width="28" height="250" fill="#eef4f5"/><path d="M100 250V${y(t)}" style="stroke:#c4126a;stroke-width:8"/>`;
    for (let v = lo * 2; v <= (lo + 9) * 2; v++) { const q = v / 2, big = Number.isInteger(q); s += `<path d="M116 ${y(q)}h${big ? 22 : 12}"/>`; if (big) s += `<text x="158" y="${y(q) + 6}">${q}</text>`; } return svg(240, 250, s + '<text class="unit" x="210" y="22">°C</text>');
  }
  function balances(empty, full) {   // the cup alone, and the cup with water, each on a balance
    const one = (x, v, water) => `<path d="M${x - 34} 34v58q0 8 8 8h52q8 0 8-8V34" style="fill:#f0a878" class="bold"/>` + (water ? `<rect x="${x - 29}" y="56" width="58" height="39" rx="4" fill="#bfe0ea"/>` : `<rect x="${x - 29}" y="36" width="58" height="59" rx="4" fill="#fdf6ec"/>`) + `<rect x="${x - 58}" y="102" width="116" height="8" rx="3" fill="#8fa6ad"/><rect x="${x - 66}" y="112" width="132" height="44" rx="8" fill="#083f4b"/><rect x="${x - 54}" y="120" width="108" height="28" rx="5" fill="#d9f2c4"/><text x="${x}" y="141" style="font-size:20px">${v.toFixed(1)} g</text>`; return svg(360, 166, one(94, empty) + one(266, full, true));
  }
  function mixing(cold, hot, mixed) {   // cold water in the beaker, hot water, and the two together
    const one = (x, v, fill, g) => `<rect x="${x - 34}" y="${94 - fill}" width="68" height="${fill}" fill="${v > 50 ? '#f6c9b5' : v > 30 ? '#dcdbe4' : '#bfe0ea'}"/><path class="bold" d="M${x - 35} 22v72h70V22"/><text x="${x}" y="116">${g} g</text><text x="${x}" y="138" style="font-size:20px">${v.toFixed(1)} °C</text>`;
    return svg(360, 146, one(58, cold, 30, 100) + '<text x="118" y="66" style="font-size:24px">+</text>' + one(178, hot, 30, 100) + '<path class="bold" d="M224 60h28m-8-7 8 7-8 7"/>' + one(302, mixed, 60, 200));
  }
  function measured(c) {   // 25 mL of acid in a measuring cylinder
    let s = '<rect x="98" y="75" width="60" height="125" fill="#f6d9e4"/><path class="bold" d="M97 20v180h62V20M82 206h92"/>'; for (let i = 0; i <= 35; i += 1) s += `<path d="M97 ${200 - i * 5}h${i % 5 ? 10 : 20}"/>` + (i % 10 ? '' : `<text x="78" y="${206 - i * 5}">${i}</text>`); return svg(330, 216, s + `<text class="unit" x="60" y="20">mL</text><rect x="190" y="84" width="124" height="54" rx="8" style="fill:#fff" class="bold"/><path d="M190 84h124v54h-124z"/><text x="252" y="106">HCl</text><text x="252" y="128">${c} mol/L</text>`);
  }

  const api = { TALL, WIDE, PINK, INK, room, clock, clockText, cupBench, tubeBench, mixBench, reactBench, beakerBench, view, particles, thermometer, balances, measured, mixing, line, disc, text };
  root.HeatDraw = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
