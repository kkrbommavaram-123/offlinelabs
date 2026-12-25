/* Pictures for heat transfer and latent heat: the wall with its garland, ten benches and the scale close up.
   Knows nothing about controls. Sizes are in scene units: 390 x 500 on a phone and 650 x 460 on a wide screen.
   A bench is drawn in a strip 390 wide. The round view is above it on the right, or beside it on a wide screen. */
(function (root) {
  const K = root.TransferKernel || require('./kernel.js'), TAU = Math.PI * 2, RAD = Math.PI / 180;
  const NUM = '"OL Barlow", "Segoe UI", Roboto, sans-serif';
  const TALL = { w: 390, h: 500, desk: 424, left: 0, view: [292, 124, 80] };
  const WIDE = { w: 650, h: 460, desk: 384, left: 14, view: [530, 190, 100] };
  const PINK = '#c4126a', INK = '#10282f', TEAL = '#0d5c6b', STEEL = ['#5c7078', '#eef5f6', '#41535a'], GLASS = '#6f929d', LIQUID = 'rgba(120,186,204,.6)';

  // ---------- brush helpers ----------
  function lin(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; }
  function box(c, x, y, w, h, r, fill) { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
  function disc(c, x, y, r, fill) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function oval(c, x, y, a, b, fill) { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, TAU); c.fill(); }
  function line(c, pts, color, width) { c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.stroke(); }
  function area(c, pts, fill) { c.fillStyle = fill; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.closePath(); c.fill(); }
  function text(c, s, x, y, size, color, align) { c.font = '600 ' + size + 'px ' + NUM; c.fillStyle = color; c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); }
  const metal = (c, x, y, w, h, r = 3) => box(c, x, y, w, h, r, lin(c, x, 0, x + w, 0, STEEL)), shade = (c, x, y, w) => oval(c, x, y, w, 8, 'rgba(60,25,5,.28)');
  const minus = s => String(s).replace('-', '−'), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const SPOT = []; { let a = 23; const rnd = () => (a = a * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 90; i++) SPOT.push({ u: rnd() * 2 - 1, v: rnd(), r: rnd() }); }

  // ---------- room: painted once ----------
  function room(c, g) {
    const { w, h, desk: D } = g; c.clearRect(0, 0, w, h); c.fillStyle = lin(c, 0, 0, 0, D, ['#fdeedb', '#fbe3c6', '#f3cfa6']); c.fillRect(0, 0, w, D);
    for (let y = 62; y < D; y += 46) for (let x = (Math.round((y - 62) / 46) % 2) * 28 + 14; x < w; x += 56) for (let i = 0; i < 4; i++) { const a = i * TAU / 4; oval(c, x + Math.cos(a) * 4, y + Math.sin(a) * 4, 2.6, 2.6, 'rgba(196,18,106,.09)'); }
    // a garland of leaves and marigolds
    line(c, [[0, 7], [w, 7]], '#4f6d2c', 2); for (let x = 9; x < w; x += 18) { const q = Math.round((x - 9) / 18); if (q % 3 === 1) { disc(c, x, 13, 8, '#f28a1b'); disc(c, x, 13, 5.4, '#ffc94a'); disc(c, x, 13, 2.2, '#f28a1b'); } else area(c, [[x - 5, 7], [x + 5, 7], [x + 3.4, 20], [x, 29], [x - 3.4, 20]], q % 2 ? '#5f8a34' : '#7aa544'); }
    c.fillStyle = lin(c, 0, D - 34, 0, D, ['rgba(120,60,10,0)', 'rgba(120,60,10,.2)']); c.fillRect(0, D - 34, w, 34);
    c.fillStyle = lin(c, 0, D, 0, h, ['#1f7684', '#12596a', '#0a3b48']); c.fillRect(0, D, w, h - D); c.fillStyle = '#5fb0ba'; c.fillRect(0, D, w, 2.5); for (let x = 12; x < w; x += 24) disc(c, x, h - 9, 2, 'rgba(255,255,255,.2)');
  }

  // ---------- things used on several benches ----------
  // A thermometer with its bulb at (x, y)
  function thermo(c, x, y, len, t) {
    line(c, [[x, y - len], [x, y]], '#ffffff', 8); line(c, [[x, y - len], [x, y]], 'rgba(150,185,195,.4)', 8); for (let i = 0; i <= 10; i++) line(c, [[x + 1.5, y - 10 - i * (len - 20) / 10], [x + 3.6, y - 10 - i * (len - 20) / 10]], INK, 0.8);
    line(c, [[x, y - 10 - (len - 20) * clamp(t / 100, 0, 1)], [x, y]], PINK, 2.8); disc(c, x, y, 5.4, PINK);
  }
  function clock(c, x, y, s) { box(c, x, y, 86, 34, 8, '#083f4b'); box(c, x + 5, y + 5, 76, 24, 5, '#d9f2c4'); const q = Math.floor(s + 1e-6); text(c, Math.floor(q / 60) + ':' + String(q % 60).padStart(2, '0'), x + 43, y + 17.5, 19, '#16302a'); }
  function plate(c, x, y, w, words) { box(c, x - w / 2, y, w, 26, 7, '#083f4b'); box(c, x - w / 2 + 5, y + 4, w - 10, 18, 4, '#d9f2c4'); text(c, words, x, y + 13.5, 15, '#16302a'); }   // a balance and what it shows
  function flame(c, x, y, k = 1, time = 0) { const f = 1 + 0.06 * Math.sin(time * 9); [['#f28a1b', 11, 34], ['#ffd46b', 6.5, 22], ['#7fb8e8', 3.6, 11]].forEach(([q, w, h]) => { c.fillStyle = q; c.beginPath(); c.moveTo(x - w * k, y - 6 * k); c.quadraticCurveTo(x - w * k, y - h * 0.5 * k, x, y - h * k * f); c.quadraticCurveTo(x + w * k, y - h * 0.5 * k, x + w * k, y - 6 * k); c.quadraticCurveTo(x, y + 3 * k, x - w * k, y - 6 * k); c.fill(); }); }
  function burner(c, x, F, y, time, on = true) { shade(c, x, F + 3, 34); metal(c, x - 7, y, 14, F - y - 6); box(c, x - 24, F - 9, 48, 11, 4, '#33474f'); if (on) flame(c, x, y, 1, time); }
  function bubbles(c, x, y, w, h, time, n = 12) { for (let i = 0; i < n; i++) { const q = SPOT[i + 8], p = (time * (0.6 + q.r * 0.5) + q.v) % 1; disc(c, x + q.u * w, y - p * h, 1.6 + q.r * 3, 'rgba(255,255,255,.8)'); } }
  function puffs(c, x, y, time, much = 1) { for (let i = 0; i < 7; i++) { const q = SPOT[i], p = (time * 0.4 + q.v) % 1; disc(c, x + q.u * 8, y - p * 40, 4 + p * 10, 'rgba(255,255,255,' + (0.5 * much * (1 - p)).toFixed(3) + ')'); } }
  // A foam cup, cut open; level: height of the liquid
  function cup(c, x, F, level, fill, inside) {
    shade(c, x + 3, F + 2, 58); area(c, [[x - 56, F - 118], [x + 56, F - 118], [x + 44, F], [x - 44, F]], '#ffffff'); area(c, [[x - 48, F - 118], [x + 48, F - 118], [x + 37, F - 8], [x - 37, F - 8]], '#e6eeec');
    const at = h => 37 + 11 * h / 110; area(c, [[x - at(level), F - 8 - level], [x + at(level), F - 8 - level], [x + 37, F - 8], [x - 37, F - 8]], fill); line(c, [[x - at(level), F - 8 - level], [x + at(level), F - 8 - level]], 'rgba(255,255,255,.85)', 1.6); if (inside) inside();
    for (let i = 0; i < 16; i++) { const q = SPOT[i + 30], y = F - 14 - q.v * 96, s = q.u < 0 ? -1 : 1; disc(c, x + s * (at(F - 8 - y) + 4), y, 1.7, 'rgba(120,150,146,.4)'); }
  }
  // A meter with a needle; its scale goes from 0 to top
  function dial(c, x, y, r, v, top, unit) {
    disc(c, x + 2, y + 4, r + 6, 'rgba(60,25,5,.25)'); disc(c, x, y, r + 6, lin(c, 0, y - r, 0, y + r, ['#1b7384', '#083f4b'])); disc(c, x, y, r, '#fffdf5'); const at = (q, R) => { const a = (-120 + 240 * q / top) * RAD; return [x + Math.sin(a) * R, y - Math.cos(a) * R]; };
    for (let i = 0; i <= 10; i++) line(c, [at(i * top / 10, r - 3), at(i * top / 10, r - (i % 5 ? 7 : 10))], INK, i % 5 ? 0.9 : 1.6); line(c, [[x, y], at(clamp(v, 0, top), r - 7)], PINK, 2.4); disc(c, x, y, 3.6, INK); text(c, unit, x, y + r * 0.58, 14, INK);
  }

  // ---------- the benches: each returns the place that the round view shows, or null ----------
  // F: the height of the desk where things stand. s: the bench. look: what the eye sees a little later than the laws say
  const BLOCK = { aluminium: ['#a9b6ba', '#f4f7f8', '#8d999e'], iron: ['#5a6468', '#9aa3a6', '#444c50'], copper: ['#a4522a', '#f0a878', '#8a4018'] };
  const POUR = { water: LIQUID, glycerol: 'rgba(214,226,214,.8)', oil: 'rgba(240,196,70,.75)' };
  const BENCH = {
    heater(c, g, F, s, look, time) {
      const x = 92, t = K.heated(s), solid = K.SOLID.includes(s.sample) && !s.c, on = s.phase === 'running', hot = on ? '#ff5a2a' : '#8a5a3a', coil = []; for (let i = 0; i <= 60; i++) coil.push([x - 16 + Math.sin(i / 60 * TAU * 6) * 11, F - 20 - i * 0.7]);
      line(c, [[x - 16, F - 62], [x - 16, F - 148], [x + 100, F - 148], [x + 100, F - 120]], '#33474f', 3); line(c, [[x - 24, F - 62], [x - 24, F - 160], [x + 212, F - 160], [x + 212, F - 120]], PINK, 3);
      if (solid) { shade(c, x + 3, F + 2, 58); box(c, x - 48, F - 110, 96, 110, 6, lin(c, x - 48, 0, x + 48, 0, BLOCK[s.sample])); oval(c, x, F - 110, 48, 9, BLOCK[s.sample][1]); box(c, x - 28, F - 110, 20, 96, 4, 'rgba(20,30,34,.55)'); line(c, coil, hot, 3); oval(c, x + 22, F - 110, 7, 3, '#33474f'); thermo(c, x + 22, F - 50, 160, t); box(c, x + 15, F - 104, 14, 58, 2, BLOCK[s.sample][0]); }
      else { cup(c, x, F, 62 + s.mass * 0.04, s.c ? 'rgba(170,140,215,.6)' : POUR[s.sample], () => { line(c, coil, hot, 3); }); box(c, x - 60, F - 126, 120, 10, 4, '#d8e2df'); thermo(c, x + 20, F - 22, 170, t); }
      box(c, x + 66, F - 124, 214, 124, 10, '#7a4320'); box(c, x + 72, F - 118, 202, 112, 7, '#b9703a'); dial(c, x + 122, F - 66, 38, s.phase === 'ready' ? 0 : s.I, 5, 'A'); dial(c, x + 222, F - 66, 38, s.phase === 'ready' ? 0 : K.volts(s), 20, 'V'); return [x + 20, F - 150];
    },
    ice(c, g, F, s, look, time) {
      const x = 104, left = s.add - K.melted(s), started = s.phase !== 'ready'; cup(c, x, F, 72 + (started ? K.melted(s) * 0.3 : 0), LIQUID); thermo(c, x + 26, F - 22, 200, K.iced(s));
      const cube = (X, Y, a, k) => { c.save(); c.translate(X, Y); c.rotate(a); box(c, -11 * k, -11 * k, 22 * k, 22 * k, 4, 'rgba(255,255,255,.92)'); box(c, -8 * k, -8 * k, 16 * k, 16 * k, 3, 'rgba(178,220,234,.75)'); c.restore(); }, n = Math.round(s.add / 10) || 1;
      for (let i = 0; i < n; i++) { const q = SPOT[i + 3], part = clamp(left / s.add, 0, 1); if (!started) cube(268 + (i % 3 - 1) * 26 + (i > 2 ? 13 : 0), F - 43 - (i > 2 ? 23 : 0), q.u * 0.3, 1); else if (part > 0.02) cube(x - 26 + (i % 3) * 17, F - 78 - (i > 2 ? 14 : 0) + Math.sin(time * 2 + i) * 2, q.u, Math.cbrt(part)); }
      shade(c, 270, F + 2, 62); area(c, [[212, F - 34], [326, F - 34], [308, F - 27], [230, F - 27]], '#e8eef0'); plate(c, 270, F - 26, 100, started ? '0 g' : s.add + ' g'); return [x + 26, F - 130];
    },
    steam(c, g, F, s, look, time) {
      const x = 74, X = 266, on = s.phase === 'running', top = F - 190; burner(c, x, F, F - 46, time); [[-34, 0], [34, 0]].forEach(([q]) => line(c, [[x + q, F - 78], [x + q * 1.2, F]], '#41535a', 4)); line(c, [[x - 42, F - 79], [x + 42, F - 79]], '#41535a', 4);
      disc(c, x, F - 116, 37, 'rgba(255,255,255,.5)'); c.save(); c.beginPath(); c.arc(x, F - 116, 35, 0, TAU); c.clip(); c.fillStyle = LIQUID; c.fillRect(x - 40, F - 118, 80, 50); bubbles(c, x, F - 84, 26, 32, time); c.restore(); c.strokeStyle = GLASS; c.lineWidth = 2.4; c.beginPath(); c.arc(x, F - 116, 36, 0, TAU); c.stroke(); box(c, x - 11, F - 176, 22, 28, 2, 'rgba(255,255,255,.6)'); box(c, x - 13, F - 180, 26, 10, 3, '#a4683a');
      cup(c, X, F - 26, 66 + K.blown(s) * 1.5, LIQUID, () => { if (on) bubbles(c, X - 22, F - 50, 8, 40, time, 7); }); plate(c, X, F - 26, 112, '+' + K.blown(s).toFixed(1) + ' g');
      const pipe = [[x, F - 176], [x, top - 8], [X - 22, top - 8], [X - 22, on || s.phase === 'stopped' ? F - 52 : F - 160]]; line(c, pipe, '#ffffff', 8); line(c, pipe, 'rgba(140,175,186,.55)', 8); line(c, pipe, 'rgba(255,255,255,.9)', 3); const mid = (x + X) / 2 - 10; box(c, mid - 13, top - 20, 26, 44, 8, 'rgba(255,255,255,.7)'); c.strokeStyle = GLASS; c.lineWidth = 1.8; c.strokeRect(mid - 13, top - 20, 26, 44); box(c, mid - 11, top + 14, 22, 8, 2, LIQUID);
      if (!on) puffs(c, X - 22, F - 164, time, 0.8); thermo(c, X + 24, F - 48, 158, K.steamed(s)); return [X + 24, F - 160];
    },
    dew(c, g, F, s, look, time) {
      const x = 104, w = 54, y = F - 24, top = y - 128; shade(c, x, F + 3, 74); [[-40], [40]].forEach(([q]) => metal(c, x + q - 5, y - 2, 10, 26)); box(c, x - 66, y - 4, 132, 8, 3, '#7a4320');
      box(c, x - w, top, 2 * w, 126, 6, lin(c, x - w, 0, x + w, 0, ['#7b8d94', '#f7fbfc', '#aebdc3', '#e9f1f3', '#74868d'])); oval(c, x, top, w, 9, '#5c7078'); oval(c, x, top + 1, w - 4, 7, '#9fd0dc');
      if (look.mist > 0.01) { c.globalAlpha = look.mist; box(c, x - w, top + 14, 2 * w, 112, 6, '#d9e6ea'); for (let i = 0; i < 90; i++) { const q = SPOT[i], u = q.u, v = (q.v + q.r) % 1; disc(c, x + u * (w - 5), top + 20 + v * 100, 1.3 + q.r * 1.7, i % 2 ? '#ffffff' : 'rgba(90,130,142,.75)'); } c.globalAlpha = 1; } else line(c, [[x - w + 14, top + 20], [x - w + 14, y - 14]], 'rgba(255,255,255,.95)', 5);
      if (s.way === 'cool') for (let i = 0; i < 4; i++) box(c, x - 34 + i * 15, top - 7 + Math.sin(time * 2 + i) * 1.5, 13, 11, 3, 'rgba(232,247,251,.95)'); thermo(c, x + 28, top + 60, 140, s.T); box(c, x + 18, top + 14, 20, 60, 2, look.mist > 0.5 ? '#dce8ec' : lin(c, x - w, 0, x + w, 0, ['#7b8d94', '#f7fbfc', '#aebdc3', '#e9f1f3', '#74868d']));
      shade(c, 278, F + 3, 58); area(c, [[222, F - 44], [334, F - 44], [312, F], [244, F]], '#0d5c6b'); for (let i = 0; i < 9; i++) box(c, 232 + (i % 5) * 18 + (i > 4 ? 9 : 0), F - 58 - (i > 4 ? 13 : 0), 17, 15, 4, i % 2 ? '#eaf7fb' : '#c9e6ee'); return [x + 28, top - 40];
    },
    rods(c, g, F, s, look, time) {
      const x = 74, px = 9.2, list = s.only ? ['X'] : s.kX ? ['copper', 'aluminium', 'brass', 'iron', 'X'] : ['copper', 'aluminium', 'brass', 'iron', 'glass'], COLOR = { copper: ['#f0a878', '#b85a2c'], aluminium: ['#eef3f4', '#9fb0b5'], brass: ['#ffe08a', '#c4942c'], iron: ['#9aa3a6', '#525c60'], glass: ['#e2f6f3', '#93c6c0'], X: ['#b9a2e0', '#6b56a0'] }, top = F - 196;
      shade(c, 40, F + 2, 44); box(c, 6, top - 14, x - 6, F - top + 12, 7, '#7a4320'); box(c, 11, top - 8, x - 16, F - top - 2, 5, 'rgba(255,253,245,.9)'); c.fillStyle = LIQUID; c.fillRect(12, top + 2, x - 18, F - top - 14); bubbles(c, 40, F - 16, 22, 160, time, 18); puffs(c, 40, top - 12, time, 0.8);
      let to; list.forEach((r, i) => { const y = top + (s.only ? 78 : 18 + i * 30), w = K.wax(s, r), a = x - 8, b = x + 30 * px, m = Math.min(b, x + w * px); if (s.rod === r) box(c, x + 2, y - 13, 30 * px + 6, 25, 6, 'rgba(196,18,106,.16)'); box(c, a - 8, y - 6, b - a + 8, 11, 4, lin(c, 0, y - 6, 0, y + 5, COLOR[r])); if (m < b) box(c, m, y - 8.5, b - m, 16, 5, '#fff6dc'); if (s.time > 0 && w > 0.3) for (let q = 0; q < 2; q++) oval(c, m - 2 - q * 7, y + 9 + q * 2, 2.2, 3.4, '#f3e3b4'); if (r === 'X') text(c, 'X', b - 12, y, 13, '#6b56a0'); if (s.rod === r) to = [m, y + 6]; });
      const Y = F - 22, X = q => x + (q - s.start) * px; box(c, X(0) - 6, Y, 32 * px, 22, 2, '#ffdf96'); for (let q = 0; q <= 31; q++) { line(c, [[X(q), Y], [X(q), Y + (q % 5 ? 5 : 9)]], '#5e3416', 1); if (q % 5 === 0) text(c, String(q), X(q), Y + 15, 10, '#5e3416'); } line(c, [[to[0], to[1] + 6], [to[0], Y]], PINK, 1.3); return [to[0], Y];
    },
    face(c, g, F, s, look, time) {
      const x = 40, w = 72, y = F - 150, COAT = { black: '#1b1f21', white: '#fffdf8', dull: '#96a2a6', shiny: null, X: '#8a74c0' }, name = s.face; shade(c, 88, F + 2, 60); [x + 8, x + 78].forEach(q => metal(c, q, y + 92, 8, 58)); box(c, x - 8, y + 88, 124, 7, 3, '#7a4320');
      box(c, x, y, w, 88, 4, lin(c, x, y, x + w, y + 88, ['#dbe5e8', '#aebdc3'])); area(c, [[x, y], [x + 26, y - 20], [x + w + 30, y - 20], [x + w, y]], '#c9d6da'); const side = [[x + w, y], [x + w + 30, y - 20], [x + w + 30, y + 66], [x + w, y + 88]]; area(c, side, COAT[name] || lin(c, x + w, y, x + w + 30, y + 60, ['#ffffff', '#8fa3aa', '#f4fafb', '#a9bac0'])); line(c, [...side, side[0]], '#5c7078', 1.2); thermo(c, x + 44, y + 40, 128, s.hot); box(c, x + 37, y, 14, 46, 1, '#c4d0d4'); puffs(c, x + 22, y - 18, time, clamp((s.hot - 40) / 50, 0.1, 1));
      const n = K.emits(s) * (s.hot - s.room) / 70, X = x + w + 34, Y = y + 30; for (let i = 0; i < 3; i++) { const p = (time * 0.7 + i / 3) % 1; c.strokeStyle = 'rgba(226,80,30,' + (clamp(n, 0.05, 1) * (1 - p)).toFixed(3) + ')'; c.lineWidth = 3; c.beginPath(); for (let q = 0; q <= 10; q++) { const v = -26 + q * 5.2, u = X + p * 48 + Math.sin(q * 1.3) * 3; q ? c.lineTo(u, Y + v) : c.moveTo(u, Y + v); } c.stroke(); }
      area(c, [[X + 54, Y - 26], [X + 80, Y - 11], [X + 80, Y + 11], [X + 54, Y + 26]], lin(c, 0, Y - 26, 0, Y + 26, STEEL)); box(c, X + 78, Y - 13, 34, 26, 5, '#33474f'); metal(c, X + 90, Y + 12, 9, F - Y - 14); box(c, X + 72, F - 6, 46, 8, 3, '#33474f'); line(c, [[X + 112, Y], [X + 138, Y + 8], [X + 142, F - 88]], '#33474f', 3); dial(c, X + 158, F - 46, 38, K.signal(s), 10, 'mV'); return [X + 158, F - 84];
    },
    cans(c, g, F, s, look, time) {
      const LOOK = { black: ['#2b3033', '#0f1315', '#2b3033'], white: ['#e9ebe6', '#ffffff', '#dfe2dc'], shiny: ['#7b8d94', '#f7fbfc', '#a5b5bb', '#ffffff', '#74868d'] }, X = 195, y = F - 150; line(c, [[X, 34], [X, y - 20]], '#33474f', 3); area(c, [[X - 16, y - 22], [X + 16, y - 22], [X + 34, y + 6], [X - 34, y + 6]], '#0d5c6b'); const on = s.phase === 'running' || s.time > 0; disc(c, X, y + 8, 13, on ? '#fff3b0' : '#e8e4d4');
      const at = [[80, 'black'], [310, s.can]]; if (on) at.forEach(([x], i) => { const q = i ? 1 : -1; for (let k = 0; k < 4; k++) { const Y = F - 92 + k * 22; line(c, [[X + q * 16, y + 12 + k * 4], [x - q * 44, Y]], 'rgba(255,190,60,.6)', 3); } });
      at.forEach(([x, can]) => { shade(c, x, F + 2, 46); box(c, x - 38, F - 104, 76, 104, 5, lin(c, x - 38, 0, x + 38, 0, LOOK[can])); oval(c, x, F - 104, 38, 6, can === 'black' ? '#3d4548' : '#cfdadd'); thermo(c, x, F - 58, 124, K.sunned(s, can)); box(c, x - 8, F - 100, 16, 50, 1, lin(c, x - 38, 0, x + 38, 0, LOOK[can])); }); return [310, F - 150];
    },
    loop(c, g, F, s, look, time) {
      const a = 96, b = 292, u = F - 186, v = F - 66, W = b - a, H = v - u, all = 2 * (W + H), path = [[a, u], [b, u], [b, v], [a, v], [a, u]], on = s.phase !== 'ready'; metal(c, 190, u - 12, 9, F - u + 10); box(c, 150, F - 6, 90, 9, 3, '#33474f'); metal(c, 150, u - 12, 90, 8);
      line(c, path, '#ffffff', 24); line(c, path, GLASS, 25); line(c, path, '#eaf6f8', 21); line(c, path, LIQUID, 21); if (s.at === 'top' && on) line(c, [[a + 60, u], [b - 60, u]], 'rgba(226,104,60,' + (0.5 * clamp(s.time / 60, 0, 1)).toFixed(2) + ')', 21); box(c, 182, u - 44, 24, 34, 4, 'rgba(255,255,255,.75)'); c.strokeStyle = GLASS; c.lineWidth = 2.4; c.strokeRect(182, u - 44, 24, 34);
      // the dye starts below the filling tube and is drawn out along the ring; where nothing flows it only spreads a little
      const mid = W / 2, turn = K.turns(s), where = d => { d = ((d % all) + all) % all; return d < W ? [a + d, u] : d < W + H ? [b, u + d - W] : d < 2 * W + H ? [b - (d - W - H), v] : [a, v - (d - 2 * W - H)]; }, from = mid + turn * all, tail = Math.min(260, 26 + Math.abs(turn) * 330), back = turn < 0 ? 1 : -1;
      for (let i = 0; i <= 46; i++) { const q = i / 46, p = where(turn ? from + back * q * tail : mid + (q - 0.5) * (26 + s.time * 0.12)); disc(c, p[0], p[1], 9, 'rgba(120,20,130,' + (turn ? 0.32 * (1 - q) + 0.03 : 0.12).toFixed(3) + ')'); }
      const x = { left: a, right: b, top: (a + b) / 2 }[s.at], k = 0.7 + s.watts / 80; if (s.at === 'top') { box(c, x - 24, u + 13, 48, 9, 3, on ? '#ff5a2a' : '#8a5a3a'); line(c, [[x - 20, u + 22], [x - 34, F]], '#33474f', 3); } else { shade(c, x, F + 3, 30); metal(c, x - 6, F - 22, 12, 18); box(c, x - 20, F - 8, 40, 10, 4, '#33474f'); if (on) flame(c, x, F - 20, k, time); } return null;
    },
    strip(c, g, F, s, look, time) {
      const px = 1.75, x = 46, y = F - 176, q = K.curve(s) / px, [A, B] = K.PAIRS[s.pair], COLOR = { brass: '#e0b03c', iron: '#6a7478', aluminium: '#d3dde0', invar: '#8a74c0' }, at = (l, d) => { const w = q * l, X = Math.abs(w) < 1e-6 ? l : Math.sin(w) / q, Y = Math.abs(w) < 1e-6 ? 0 : (1 - Math.cos(w)) / q; return [x + X - d * Math.sin(w), y + Y + d * Math.cos(w)]; }, layer = (d, color) => { const p = []; for (let i = 0; i <= 30; i++) p.push(at(i / 30 * K.LONG * px, d)); line(c, p, color, 7); };
      shade(c, 44, F + 3, 40); metal(c, 20, y - 30, 10, F - y + 28); box(c, 4, F - 8, 78, 11, 4, '#33474f'); layer(-3.5, COLOR[A]); layer(3.5, COLOR[B]); box(c, 14, y - 16, 36, 32, 5, '#c4126a');
      const t = K.stripTemp(s), X = x + K.LONG * px * 0.45; if (s.temp > 20) burner(c, X, F, F - 34, time, s.phase !== 'ready'); else if (s.temp < 20) for (let i = 0; i < 6; i++) box(c, X - 48 + i * 17, F - 20 - (i % 2) * 6, 18, 17, 4, i % 2 ? '#eaf7fb' : '#c9e6ee');
      const end = at(K.LONG * px, 0), sx = x + K.LONG * px + 14; box(c, sx, y - 24, 26, 100, 3, '#ffdf96'); for (let m = -10; m <= 40; m += 5) line(c, [[sx, y + m * px], [sx + (m % 10 ? 6 : 11), y + m * px]], '#5e3416', 1.1); [0, 20, 40].forEach(m => text(c, String(m), sx + 18, y + m * px, 10, '#5e3416')); line(c, [[end[0], end[1]], [sx, end[1]]], PINK, 1.6);
      if (s.bell) { const Y = y + 15 * px + 7, ring = K.bend(s) >= 15 - 1e-9; line(c, [[end[0] - 8, Y], [end[0] - 8, F]], '#33474f', 4); disc(c, end[0] - 8, Y, 4, '#f28a1b'); disc(c, 332, F - 22, 20, ring ? '#ffc94a' : '#b07a1c'); disc(c, 332, F - 22, 5, INK); if (ring) [26, 33].forEach(r => { c.strokeStyle = '#f28a1b'; c.lineWidth = 2.4; c.beginPath(); c.arc(332, F - 22, r, -0.6, 0.6); c.moveTo(332 - r * Math.cos(0.6), F - 22 - r * Math.sin(0.6)); c.arc(332, F - 22, r, Math.PI + 0.6, Math.PI - 0.6, true); c.stroke(); }); }
      text(c, Math.round(t) + ' °C', X, y - 26, 17, INK); return [sx, end[1]];
    },
    level(c, g, F, s, look, time) {
      const x = 104, px = 1.3, Y = v => F - 122 - v * px, h = K.level(s), DYE = s.liquid === 'water' ? '#c4126a' : '#e08a1e'; shade(c, x, F + 3, 92); box(c, x - 84, F - 104, 168, 104, 8, 'rgba(255,255,255,.45)'); box(c, x - 81, F - 88, 162, 85, 6, s.time > 0 ? 'rgba(242,150,110,.5)' : LIQUID); if (s.time > 0) puffs(c, x - 62, F - 92, time, 0.7); c.strokeStyle = GLASS; c.lineWidth = 2.4; c.strokeRect(x - 84, F - 104, 168, 104);
      const y = F - 52; disc(c, x, y, 42, 'rgba(255,255,255,.6)'); disc(c, x, y, 38.5, DYE); box(c, x - 9, F - 108, 18, 22, 2, DYE); box(c, x - 12, F - 120, 24, 14, 3, '#a4683a'); c.strokeStyle = GLASS; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 41, 0, TAU); c.stroke();
      line(c, [[x, F - 118], [x, Y(156)]], '#ffffff', 10); line(c, [[x, F - 118], [x, Y(156)]], 'rgba(140,175,186,.45)', 10); line(c, [[x, F - 118], [x, Y(h)]], DYE, 5); box(c, x + 9, Y(154), 27, 152 * px, 2, '#ffdf96'); for (let q = 0; q <= 150; q += 10) { line(c, [[x + 9, Y(q)], [x + (q % 50 ? 15 : 20), Y(q)]], '#5e3416', 1); if (q % 50 === 0) text(c, String(q), x + 27, Y(q), 10, '#5e3416'); } return [x + 5, Y(h)];
    }
  };
  function draw(c, g, s, look, time) {
    c.save(); c.translate(g.left, 0); const to = BENCH[s.kind](c, g, g.desk + 34, s, look, time); if (!['dew', 'face', 'strip'].includes(s.kind)) clock(c, 10, g === TALL ? 38 : 40, s.time); c.restore();
    if (to) view(c, g, s, [to[0] + g.left, to[1]]);
  }

  // ---------- the round view ----------
  // A scale from left to right, or upwards, close to the value v. px: for one unit; part: lines to one unit, mid: longer line; top: where it ends
  function scale(c, x, y, r, v, px, part, mid, top, low = 0) { for (let q = Math.ceil((v - r / px) * part - 1e-9); q <= (v + r / px) * part; q++) { if (q < low * part || q > top * part) continue; const X = x + (q / part - v) * px, big = q % part === 0; line(c, [[X, y], [X, y + (big ? 28 : q % mid ? 13 : 21)]], INK, big ? 2.2 : 1.2); if (big && Math.abs(X - x) < r * 0.8) text(c, String(q / part), X, y + 42, 20, INK); } }
  // up: −1 when the numbers grow downwards. each: a number at every so many units
  function stand(c, x, y, r, v, px, part, mid, top, low, each = 1, up = 1) { for (let q = Math.ceil((v - r / px) * part - 1e-9); q <= (v + r / px) * part; q++) { if (q < low * part || q > top * part) continue; const Y = y - up * (q / part - v) * px, big = q % (part * each) === 0; line(c, [[x, Y], [x + (big ? 26 : q % mid ? 12 : 19), Y]], INK, big ? 2.2 : 1.2); if (big && Math.abs(Y - y) < r * 0.74) text(c, minus(q / part), x + 44, Y, 19, INK); } }
  const heat = s => ({ heater: K.heated, ice: K.iced, steam: K.steamed, cans: K.sunned }[s.kind] || (q => q.T))(s);
  function view(c, g, s, to) {
    const [x, y, r] = g.view; c.setLineDash([5, 5]); line(c, [[x, y], to], PINK, 1.6); c.setLineDash([]); disc(c, x + 3, y + 5, r + 7, 'rgba(120,60,10,.24)'); disc(c, x, y, r + 7, lin(c, 0, y - r, 0, y + r, ['#1b7384', '#083f4b'])); c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); c.fillStyle = '#eef6f3'; c.fillRect(x - r, y - r, 2 * r, 2 * r);
    const unit = (u, X = x - r * 0.6, Y = y) => text(c, u, X, Y, 15, '#46606a'), pointer = () => { line(c, [[x, y - r], [x, y + 4]], PINK, 3); area(c, [[x - 7, y - 24], [x + 7, y - 24], [x, y - 11]], PINK); }, flat = fill => { c.fillStyle = fill; c.fillRect(x - r, y - 12, 2 * r, 2 * r); };
    if (s.kind === 'rods') { flat('#ffdf96'); scale(c, x, y - 12, r, s.start + K.wax(s), r / 1.35, 10, 5, 31); pointer(); unit('cm', x, y + r * 0.76); }
    else if (s.kind === 'face') { flat('#fffdf5'); scale(c, x, y - 12, r, K.signal(s), r / 0.68, 10, 5, 10); pointer(); unit('mV', x, y + r * 0.76); }
    else if (s.kind === 'strip') { const v = K.bend(s); c.fillStyle = '#ffdf96'; c.fillRect(x - 8, y - r, 2 * r, 2 * r); stand(c, x - 8, y, r, v, r / 6, 1, 5, 60, -20, 5, -1); line(c, [[x - r, y], [x + 6, y]], PINK, 3); unit('mm', x - r * 0.55, y - 22); }
    else if (s.kind === 'level') { box(c, x - 34, y - r, 24, 2 * r, 0, '#ffffff'); c.fillStyle = s.liquid === 'water' ? PINK : '#e08a1e'; c.fillRect(x - 30, y, 16, r); c.fillStyle = '#ffdf96'; c.fillRect(x - 8, y - r, 2 * r, 2 * r); stand(c, x - 8, y, r, K.level(s), r / 7, 1, 5, 150, 0, 5); unit('mm', x - r * 0.7, y - 14); }
    else { const t = heat(s); box(c, x - 26, y - r, 30, 2 * r, 0, '#dfe9ea'); box(c, x - 23, y - r, 5, 2 * r, 0, 'rgba(255,255,255,.8)'); c.fillStyle = PINK; c.fillRect(x - 15, y, 9, r); stand(c, x + 5, y, r, t, r / 1.7, 5, 9, 110, -5); unit('°C'); }
    c.restore(); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.6; c.beginPath(); c.arc(x, y, r - 1, Math.PI * 1.05, Math.PI * 1.55); c.stroke();
  }

  /* ---------- pictures for setting up ---------- */
  const svg = (w, h, inside) => `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${inside}</svg>`;
  function flat(v, px, unit, fill) {   // a scale with ten lines to a number and a pink pointer, the value in the middle
    let s = `<rect x="0" y="62" width="320" height="92" fill="${fill}"/>`; for (let q = Math.max(0, Math.ceil((v - 160 / px) * 10)); q <= (v + 160 / px) * 10; q++) { const x = 160 + (q / 10 - v) * px, big = q % 10 === 0; s += `<path d="M${x.toFixed(1)} 62v${big ? 36 : q % 5 ? 17 : 26}"/>`; if (big && x > 14 && x < 306) s += `<text x="${x.toFixed(1)}" y="122" style="font-size:20px">${q / 10}</text>`; } return svg(320, 160, s + `<path d="M160 6v54M152 48l8 13 8-13" style="stroke:#c4126a;stroke-width:4"/><text class="unit" x="290" y="30">${unit}</text>`);
  }
  const rule = v => flat(v, 84, 'cm', '#ffdf96'), amps = v => flat(v, 100, 'A', '#fffdf5'), volt = v => flat(v, 130, 'mV', '#fffdf5');
  function thermometer(t) {   // upright, five lines to a degree
    const px = 52, y = v => 110 - (v - t) * px; let s = `<rect x="86" y="0" width="28" height="220" fill="#ffffff"/><path d="M100 220V110" style="stroke:#c4126a;stroke-width:9"/>`; for (let q = Math.ceil((t - 2.1) * 5); q <= (t + 2.1) * 5; q++) { const big = q % 5 === 0; s += `<path d="M116 ${y(q / 5).toFixed(1)}h${big ? 24 : 13}"/>`; if (big) s += `<text x="160" y="${(y(q / 5) + 6).toFixed(1)}" style="font-size:19px">${q / 5}</text>`; } return svg(240, 220, s + '<text class="unit" x="212" y="22">°C</text>');
  }

  // For the graph of the can: the printed curve of full air, the marks of the readings, and the temperature of the room
  function vapour(c, X, Y, a, temps, room) {
    const p = []; for (let t = a.x0; t <= a.x; t += 0.5) if (K.svp(t) <= a.y) p.push([X(t), Y(K.svp(t))]); line(c, p, TEAL, 2.6); c.setLineDash([5, 4]); line(c, [[X(room), Y(0)], [X(room), Y(K.svp(room))], [X(0), Y(K.svp(room))]], '#b36b00', 1.6); c.setLineDash([]); temps.forEach(t => line(c, [[X(t), Y(0)], [X(t), Y(0) - 12]], TEAL, 2.4));
  }

  const api = { TALL, WIDE, PINK, INK, TEAL, BENCH, room, draw, vapour, rule, amps, volt, thermometer, line, disc, text, minus };
  root.TransferDraw = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
