/* Pictures for strings and waves: the wall with its border, nine benches, the stopwatch, the dial of the vibrator and the scale close up.
   Knows nothing about controls. Sizes are in scene units: 390 x 500 on a phone and 650 x 460 on a wide screen. Every bench is a strip 390 wide.
   There is one round view: the scale, the stopwatch or the dial. */
(function (root) {
  const K = root.WavesKernel || require('./kernel.js'), E = root.WavesPracticals || require('./practicals.js'), TAU = Math.PI * 2, RAD = K.RAD;
  const NUM = '"OL Barlow", "Segoe UI", Roboto, sans-serif';
  const TALL = { w: 390, h: 500, desk: 420, left: 0, view: [304, 112, 70], plate: [100, 82] };
  const WIDE = { w: 650, h: 460, desk: 380, left: 8, view: [528, 134, 86], plate: [528, 270] };
  const PINK = '#c4126a', INK = '#10282f', TEAL = '#0d5c6b', PLUM = '#6b2a78', STEEL = ['#5c7078', '#eef5f6', '#41535a'], WOOD = ['#f0c987', '#dba85a', '#b9823a'];

  // ---------- brush helpers ----------
  function lin(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; }
  function box(c, x, y, w, h, r, fill) { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
  function disc(c, x, y, r, fill) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function arc(c, x, y, r, a, b, color, width) { c.strokeStyle = color; c.lineWidth = width; c.beginPath(); c.arc(x, y, r, a, b); c.stroke(); }
  function oval(c, x, y, a, b, fill) { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, TAU); c.fill(); }
  function line(c, pts, color, width) { c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.stroke(); }
  function dash(c, pts, color, width) { c.setLineDash([5, 5]); line(c, pts, color, width); c.setLineDash([]); }
  function area(c, pts, fill) { c.fillStyle = fill; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.closePath(); c.fill(); }
  function text(c, s, x, y, size, color, align) { c.font = '600 ' + size + 'px ' + NUM; c.fillStyle = color; c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); }
  const metal = (c, x, y, w, h, r = 3) => box(c, x, y, w, h, r, lin(c, x, 0, x + w, 0, STEEL)), shade = (c, x, y, w) => oval(c, x, y, w, 7, 'rgba(60,20,10,.25)');
  function plate(c, x, y, words) { c.font = '600 16px ' + NUM; const w = c.measureText(words).width + 26; box(c, x - w / 2, y - 14, w, 28, 8, '#083f4b'); box(c, x - w / 2 + 4, y - 10, w - 8, 20, 4, '#d9f2c4'); text(c, words, x, y + 0.5, 16, '#16302a'); }
  // Slotted weights on a hanger. n: how many plates
  function weights(c, x, y, n, w = 26) { line(c, [[x, y - 16], [x, y]], INK, 2); for (let i = 0; i < n; i++) box(c, x - w / 2, y + i * 7, w, 6, 2, lin(c, x - w / 2, 0, x + w / 2, 0, ['#8a5a12', '#ffd46b', '#8a5a12'])); box(c, x - w / 2 - 2, y + n * 7, w + 4, 5, 2, '#5c3a0a'); }

  // ---------- room: painted once ----------
  function room(c, g) {
    const { w, h, desk: D } = g; c.clearRect(0, 0, w, h); c.fillStyle = lin(c, 0, 0, 0, D, ['#e4f4ef', '#cfeae4', '#a9d6d0']); c.fillRect(0, 0, w, D);
    // a painted border of waves along the top, and faint ripples on the wall
    c.fillStyle = '#0d5c6b'; c.fillRect(0, 0, w, 30); const wavy = (y, a, l, color, width) => { const p = []; for (let x = -4; x <= w + 4; x += 4) p.push([x, y + a * Math.sin(x * TAU / l)]); line(c, p, color, width); };
    wavy(10, 5, 52, '#ffc94a', 3.4); wavy(18, 5, 52, '#fff3dd', 2.4); wavy(25, 3, 52, '#e3527f', 3); c.fillStyle = '#c4126a'; c.fillRect(0, 30, w, 3);
    for (let y = 70; y < D - 20; y += 34) wavy(y, 4, 78, 'rgba(13,92,107,.09)', 2.4);
    c.fillStyle = lin(c, 0, D - 30, 0, D, ['rgba(10,60,60,0)', 'rgba(10,60,60,.2)']); c.fillRect(0, D - 30, w, 30);
    c.fillStyle = lin(c, 0, D, 0, h, ['#a65a2c', '#8a4520', '#5e2c12']); c.fillRect(0, D, w, h - D); c.fillStyle = '#d98b52'; c.fillRect(0, D, w, 2.5);
  }

  // ---------- the ripples: the height of the water at each point, worked out from waves that are added up ----------
  /* The tank is 342 x 236 scene units. Each cell of the picture is 2 units wide. re and im: the wave there, so that the height at the phase q is re cos q + im sin q. */
  const TW = 342, TH = 236, CELL = 2, NX = TW / CELL, NY = TH / CELL, O = { bounce: [171, 196], shallow: [171, 100], gap: [171, 40] }, SCALE = { bounce: 11.4, shallow: 11.4, gap: 8.4 };   // SCALE: units for 1 cm
  const RULE = 6.4, BAR = 14;   // ripple: units for 1 cm on the screen; the place of the first crest
  let known = '', re = null, im = null, sheet = null;
  function waves(s) {
    const key = [s.kind, s.f, s.h, s.h2, s.i, s.a, s.mag, s.src].join(); if (key === known) return; known = key; re = new Float32Array(NX * NY); im = new Float32Array(NX * NY);
    const n = 24, k1 = TAU / K.wave(s.h, s.f), beam = (x, y, i, k, wide) => { const across = x * Math.cos(i) + y * Math.sin(i), on = Math.exp(-((across / wide) ** 4)); return [on, k * (x * Math.sin(i) - y * Math.cos(i))]; };   // a beam that comes down at the angle i from the upright
    const FIELD = {
      ripple: (x, y) => { if (x < BAR) return []; const d = (s.src === 'point' ? Math.hypot(x - BAR, y - TH / 2) : x - BAR) / RULE / s.mag; return [[s.src === 'point' ? Math.min(1, 1.6 / Math.sqrt(d + 0.6)) : 1, k1 * d]]; },
      bounce: (x, y) => { const X = (x - O.bounce[0]) / SCALE.bounce, Y = (O.bounce[1] - y) / SCALE.bounce, i = s.i * RAD; return Y < 0 ? [] : [beam(X, Y, i, k1, 3.4), beam(-X, Y, i, k1, 3.4)].map((b, n) => (n ? [b[0], k1 * (X * Math.sin(i) + Y * Math.cos(i))] : b)); },
      shallow: (x, y) => { const X = (x - O.shallow[0]) / SCALE.shallow, Y = (O.shallow[1] - y) / SCALE.shallow, i = s.i * RAD, r = K.bend(s) * RAD, w = 4.4; return [Y >= 0 ? beam(X, Y, i, k1, w) : beam(X, Y, r, TAU / K.wave(s.h2, s.f), w * Math.cos(r) / Math.cos(i))]; },
      gap: (x, y) => {
        const X = (x - O.gap[0]) / SCALE.gap, Y = (y - O.gap[1]) / SCALE.gap; if (Y < 0) return [[0.8, k1 * Y]]; const out = [];
        for (let j = 0; j < n; j++) { const r = Math.hypot(X - s.a * ((j + 0.5) / n - 0.5), Y); out.push([1.5 * s.a / n / Math.sqrt(r * K.wave(s.h, s.f) + 0.2), k1 * r]); } return out;
      }
    }[s.kind];
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) FIELD((i + 0.5) * CELL, (j + 0.5) * CELL).forEach(([a, q]) => { re[j * NX + i] += a * Math.cos(q); im[j * NX + i] += a * Math.sin(q); });
  }
  const SLOW = 3;   // waves in the film each second. The film ends after a whole number of them, so the first crest then lies at the dipper
  function water(c, x0, y0, s) {
    box(c, x0 - 9, y0 - 9, TW + 18, TH + 18, 8, lin(c, 0, y0, 0, y0 + TH, WOOD)); box(c, x0, y0, TW, TH, 2, '#4aa3b8');
    if (s.phase !== 'rest') {
      waves(s); const q = TAU * SLOW * (s.phase === 'done' ? 0 : s.t - K.FILM), C = Math.cos(q), S = Math.sin(q); if (!sheet) { sheet = document.createElement('canvas'); sheet.width = NX; sheet.height = NY; }
      const g = sheet.getContext('2d'), p = g.createImageData(NX, NY), far = s.phase === 'done' ? 1e9 : s.t * 520;   // the waves run out from the dipper at first
      for (let i = 0; i < NX * NY; i++) { const v = (s.kind === 'ripple' ? (i % NX) * CELL : s.kind === 'gap' ? (i / NX | 0) * CELL : Math.hypot((i % NX) * CELL, (i / NX | 0) * CELL)) > far ? 0 : K.clamp((re[i] * C + im[i] * S) * 0.5 + 0.5, 0, 1) - 0.5, d = s.kind === 'shallow' && (i / NX | 0) * CELL > O.shallow[1] ? 26 : 0; p.data.set([74 + d + v * 300, 163 + d / 2 + v * 170, 184 + d / 3 + v * 130, 255], i * 4); }
      g.putImageData(p, 0, 0); c.drawImage(sheet, x0, y0, TW, TH);
    } else if (s.kind === 'shallow') { c.fillStyle = 'rgba(190,230,225,.35)'; c.fillRect(x0, y0 + O.shallow[1], TW, TH - O.shallow[1]); }
  }
  /* A protractor round the point p. up: 1 above it, −1 below. zero: what it reads on the upright line. Numbers grow to the right. */
  function protractor(c, p, R, up, zero) {
    const at = (v, r) => { const a = (v - zero) * RAD; return [p[0] + r * Math.sin(a), p[1] - up * r * Math.cos(a)]; }; c.lineCap = 'butt'; arc(c, ...p, R - 9, up > 0 ? Math.PI : 0, up > 0 ? TAU : zero ? Math.PI : Math.PI / 2, 'rgba(255,255,255,.72)', 18);   // zero 0: only the right half is used
    for (let v = zero ? Math.max(zero - 88, 0) : 0; v <= zero + 88; v++) { const w = Math.round(v); if (w % 5) continue; line(c, [at(w, R), at(w, R - (w % 10 ? 4 : 7))], INK, w % 10 ? 0.7 : 1.2); if (w % 20 === 0) text(c, w, ...at(w, R - 12.5), 9.5, INK); } return at;
  }

  // ---------- the benches: B is where things stand. Each returns the place that the scale view shows, or null ----------
  function person(c, x, y, shirt, claps) { shade(c, x, y + 1, 13); line(c, [[x - 4, y], [x - 2, y - 18], [x + 4, y]], INK, 4); box(c, x - 7, y - 40, 14, 24, 5, shirt); disc(c, x, y - 48, 7, '#8a5a3c'); area(c, [[x - 7, y - 50], [x, y - 57], [x + 7, y - 50]], INK); const g = claps ? 1 : 6; line(c, [[x + 4, y - 36], [x + 14, y - 34 - g]], '#8a5a3c', 3.4); line(c, [[x + 4, y - 32], [x + 14, y - 32 + g]], '#8a5a3c', 3.4); }
  // A scale of 100 cm with a long box under the wire. Returns the place of a mark
  function sonometer(c, B) { const x0 = 26, px = 3.25, X = v => x0 + v * px, y = B - 62; shade(c, 180, B + 4, 172); box(c, 10, y, 350, 52, 5, lin(c, 0, y, 0, y + 52, WOOD)); [[70, 9], [180, 13], [290, 9]].forEach(q => disc(c, q[0], y + 36, q[1] * 0.8, '#5e2c12')); [22, 330].forEach(x => box(c, x, B - 10, 16, 12, 2, '#5c3a0a')); box(c, X(0) - 6, y + 2, 100 * px + 12, 20, 2, '#ffdf96'); for (let q = 0; q <= 100; q++) line(c, [[X(q), y + 3], [X(q), y + (q % 10 ? q % 5 ? 6 : 8 : 10)]], INK, q % 10 ? 0.5 : 1.1); for (let q = 0; q <= 100; q += 10) text(c, q, X(q), y + 16, 11, INK); return { X, y }; }
  // The wire from x0 to x1 at the height y, with n loops of the size a at the moment q
  function swings(c, x0, x1, y, n, a, q, color, wide) { const at = m => { const p = []; for (let i = 0; i <= 60; i++) p.push([x0 + (x1 - x0) * i / 60, y + m * a * Math.sin(Math.PI * n * i / 60)]); return p; }; if (a > 0.6) { area(c, [...at(1), ...at(-1).reverse()], color + '30'); [1, -1].forEach(m => line(c, at(m), color + '66', 1)); } line(c, at(Math.cos(q)), color, wide); }
  const bridge = (c, x, y, color) => area(c, [[x, y - 26], [x + 9, y + 2], [x - 9, y + 2]], color);
  const BENCH = {
    pulse(c, B, s) {
      const x0 = 46, x1 = x0 + 300 * s.L / 400, y = B - 74, u = K.place(s, s.t), on = s.phase !== 'rest', X = f => x0 + (x1 - x0) * f, push = s.way === 'push', wide = 0.05, turns = 74, pts = []; box(c, 14, B - 150, 362, 154, 8, '#d9b98c'); for (let i = 1; i < 5; i++) line(c, [[14, B - 150 + i * 31], [376, B - 150 + i * 31]], 'rgba(94,44,18,.2)', 1.2);
      const bump = f => (on ? Math.exp(-(((f - u.at) / wide) ** 2)) : 0), swell = f => (on ? 0.02 * Math.tanh((f - u.at) / wide) * Math.exp(-(((f - u.at) / 0.16) ** 2)) : 0);   // push: the coils crowd together where the pulse is
      for (let i = 0; i <= turns * 8; i++) { const w = i / turns / 8, q = w * turns * TAU, f = push ? w - swell(w) : w; pts.push([X(f) + 2.4 * Math.sin(q), y - (push ? 0 : 34 * u.side * bump(f)) + 9 * Math.cos(q)]); }
      line(c, pts, '#41535a', 1.5); if (on) line(c, [[X(u.at), B - 8], [X(u.at), B - 16]], PINK, 3);
      box(c, x1 + 2, y - 26, 12, 52, 3, '#8a4520'); if (s.end === 'loose') { line(c, [[x1 + 8, y - 60], [x1 + 8, y + 60]], '#5c7078', 5); arc(c, x1 + 8, push ? y : y - 34 * u.side * bump(1), 7, 0, TAU, '#ffd46b', 3); }
      box(c, 16, y - 15, 22, 30, 7, '#8a5a3c'); [-9, -3, 3, 9].forEach(q => box(c, 30, y + q - 3, 15, 5, 2.5, '#a8704c')); return null;
    },
    wire(c, B, s) {
      const { X, y } = sonometer(c, B), on = s.phase === 'go', a = on ? K.strength(s) : 0, n = Math.max(1, Math.round(K.loops(s))), W = y - 26, A = X(s.A), P = X(s.P), q = s.t * 34, mid = (A + P) / 2;
      line(c, [[12, y - 6], [A, W], [P, W], [366, y - 16]], INK, 1.2); box(c, 8, y - 12, 9, 12, 2, '#5c7078'); arc(c, 366, y - 6, 10, 0, TAU, '#5c7078', 5); line(c, [[376, y - 6], [376, y + 10]], INK, 1.2); weights(c, 376, y + 24, Math.round((s.M - (s.m0 || 0)) * 2 - 0.2), 20);
      bridge(c, A, y, TEAL); bridge(c, P, y, PLUM); swings(c, A, P, W, n, 15 * a, q, '#10282f', 1.8);
      const jump = n % 2 ? a : 0, up = jump >= E.STRONG ? 24 + 12 * Math.abs(Math.sin(s.t * 9)) : 5 * jump * Math.abs(Math.sin(q)); area(c, [[mid - 5, W + 6 - up], [mid, W - 7 - up], [mid + 5, W + 6 - up], [mid, W - 2 - up]], PINK);   // the paper rider
      const fx = A, fy = y - 28, wob = on ? Math.sin(s.t * 60) * 1.4 : 0; line(c, [[fx, fy], [fx, fy - 22]], '#41535a', 4); line(c, [[fx - 7 - wob, fy - 74], [fx - 7, fy - 30], [fx, fy - 22], [fx + 7, fy - 30], [fx + 7 + wob, fy - 74]], '#41535a', 4.4); return [P, y + 4];
    },
    mains(c, B, s) {
      const { X, y } = sonometer(c, B), on = s.phase === 'go', a = on ? K.strength(s) : 0, n = Math.max(1, Math.round(K.loops(s))), W = y - 26, A = X(0), P = X(s.P), mid = (A + P) / 2, iron = s.by === 'iron';
      line(c, [[12, y - 6], [A, W], [P, W], [366, y - 16]], iron ? '#5c7078' : '#b0761a', 1.6); box(c, 8, y - 12, 9, 12, 2, '#5c7078'); arc(c, 366, y - 6, 10, 0, TAU, '#5c7078', 5); line(c, [[376, y - 6], [376, y + 10]], INK, 1.2); weights(c, 376, y + 24, Math.round(s.M * 5), 20);
      // the transformer with its two wires
      box(c, 14, y - 156, 58, 42, 5, '#33474f'); text(c, '~', 43, y - 142, 26, on ? '#ffd46b' : '#8fa3aa'); disc(c, 43, y - 122, 3.4, on ? '#ff3d5a' : '#5a1430'); if (iron) { line(c, [[72, y - 144], [mid + 9, y - 87]], '#c4126a', 2); line(c, [[36, y - 114], [mid - 9, y - 57]], '#0d5c6b', 2); } else { line(c, [[A, y - 114], [A, W]], '#c4126a', 2); line(c, [[72, y - 136], [P + 14, y - 78], [P, W]], '#0d5c6b', 2); }
      if (!iron) { box(c, mid - 5, W - 46, 24, 58, 2, '#1f6fb0'); text(c, 'S', mid + 13, W + 5, 12, '#fff'); }   // a pole behind the wire and one in front of it: so the force on the wire points up and down
      bridge(c, A, y, TEAL); bridge(c, P, y, PLUM); swings(c, A, P, W, n, 15 * a, s.t * 34, iron ? '#41535a' : '#9a6310', 1.8);
      if (iron) { metal(c, mid - 6, y - 96, 12, 50); for (let i = 0; i < 7; i++) line(c, [[mid - 9, y - 88 + i * 5], [mid + 9, y - 86 + i * 5]], '#b0561a', 3); } else { box(c, mid - 17, W - 38, 24, 58, 2, 'rgba(196,18,106,.5)'); area(c, [[mid - 17, W - 38], [mid - 5, W - 46], [mid + 19, W - 46], [mid + 7, W - 38]], '#8fa3aa'); text(c, 'N', mid - 5, W - 26, 12, '#fff'); } return [P, y + 4];
    },
    loops(c, B, s) {
      const x0 = 58, x1 = x0 + 280 * s.L / 150, y = B - 120, on = s.phase === 'go', x = K.loops(s), R = on ? K.strength(s) : 0, a = 3 + 25 * R, q = s.t * 30, n = 90; shade(c, 180, B + 4, 172); box(c, 20, y + 18, 46, B - y - 18, 4, '#33474f'); box(c, 26, y + 26, 34, 18, 3, '#16232a'); text(c, '~', 43, y + 34, 22, on ? '#7dffb0' : '#5c7078'); metal(c, 34, y - 4 + (on ? 2 * Math.cos(q) : 0), 9, 26); box(c, 34, y - 4 + (on ? 2 * Math.cos(q) : 0), x0 - 32, 6, 2, '#5c7078');
      box(c, x1 + 6, y + 8, 14, B - y - 8, 2, '#8a4520'); arc(c, x1 + 10, y + 10, 10, 0, TAU, '#5c7078', 5); line(c, [[x1 + 20, y + 10], [x1 + 20, y + 36]], INK, 1.2); weights(c, x1 + 20, y + 50, Math.round(s.M * 20), 24);
      // Measured from the pulley, where the string is held still
      const at = m => Array.from({ length: n + 1 }, (_, i) => [x0 + (x1 - x0) * i / n, y + m * a * Math.sin(Math.PI * x * (1 - i / n))]); if (on) { area(c, [...at(1), ...at(-1).reverse()], 'rgba(196,18,106,.16)'); [1, -1].forEach(m => line(c, at(m), 'rgba(196,18,106,.4)', 1)); } line(c, on ? at(Math.cos(q)) : [[x0, y], [x1, y]], PINK, 2.2);
      line(c, [[x0, B - 22], [x1, B - 22]], PLUM, 1.6); [x0, x1].forEach(q => line(c, [[q, B - 28], [q, B - 16]], PLUM, 1.6)); text(c, 'L = ' + s.L + ' cm', (x0 + x1) / 2, B - 34, 15, PLUM); return null;
    },
    ripple(c, B, s) {
      const x0 = 24, y0 = B - 240; water(c, x0, y0, s); if (s.src === 'point') disc(c, x0 + BAR, y0 + TH / 2, 5, INK); else box(c, x0 + BAR - 7, y0 + 4, 6, TH - 34, 2, '#5c3a0a');
      const X = v => x0 + BAR + v * RULE, y = y0 + TH - 24; box(c, X(0) - 6, y, 50 * RULE + 12, 22, 2, '#ffdf96'); for (let q = 0; q <= 50; q++) line(c, [[X(q), y + 1], [X(q), y + (q % 10 ? q % 5 ? 5 : 7 : 9)]], INK, q % 10 ? 0.6 : 1.2); for (let q = 0; q <= 50; q += 10) text(c, q, X(q), y + 15, 11, INK); if (s.phase !== 'done') return null;
      const P = E.reads(s); for (let i = 0; i <= 5; i++) text(c, i, X(P * i / 5), y0 + 12, 14, i % 5 ? '#083f4b' : PINK); if (P > 50.4) return null; [0, P].forEach(v => dash(c, [[X(v), y0 + 22], [X(v), y]], PINK, 2)); return [X(P), y + 6];
    },
    bounce(c, B, s) {
      const x0 = 24, y0 = B - 240, p = [x0 + O.bounce[0], y0 + O.bounce[1]], a = s.i * RAD, R = 128; water(c, x0, y0, s); box(c, x0 + 40, p[1], TW - 80, 9, 2, '#8a4520'); const at = protractor(c, p, R, 1, s.zero); dash(c, [p, [p[0], p[1] - 176]], INK, 1.4);
      const from = [p[0] - 150 * Math.sin(a), p[1] - 150 * Math.cos(a)]; line(c, [from, p], INK, 2); arrow(c, from, p, 0.45, INK); if (s.phase !== 'done') return null; const to = at(s.zero + s.i, R + 14); line(c, [p, to], PINK, 2.6); arrow(c, p, to, 0.6, PINK); return at(s.zero + s.i, R);
    },
    shallow(c, B, s) {
      const x0 = 24, y0 = B - 240, p = [x0 + O.shallow[0], y0 + O.shallow[1]], a = s.i * RAD, R = 112; water(c, x0, y0, s); line(c, [[x0, p[1]], [x0 + TW, p[1]]], '#083f4b', 1.6); const at = protractor(c, p, R, -1, 0); dash(c, [[p[0], p[1] - 84], [p[0], p[1] + 126]], INK, 1.4);
      const d = Math.min(150, 88 / Math.cos(a)), from = [p[0] - d * Math.sin(a), p[1] - d * Math.cos(a)]; line(c, [from, p], INK, 2); arrow(c, from, p, 0.5, INK); if (s.phase !== 'done') return null; const r = K.bend(s), to = at(r, R + 14); line(c, [p, to], PINK, 2.6); arrow(c, p, to, 0.6, PINK); return at(r, R);
    },
    gap(c, B, s) {
      const x0 = 24, y0 = B - 240, p = [x0 + O.gap[0], y0 + O.gap[1]], w = s.a * SCALE.gap / 2, R = 180, v = K.quiet(s); water(c, x0, y0, s); box(c, x0, p[1] - 4, O.gap[0] - w, 8, 1, '#8a4520'); box(c, p[0] + w, p[1] - 4, TW - O.gap[0] - w, 8, 1, '#8a4520');
      c.save(); c.beginPath(); c.rect(x0, y0, TW, TH); c.clip(); const at = protractor(c, p, 150, -1, s.zero); dash(c, [p, [p[0], p[1] + R]], INK, 1.4); let to = null; if (s.phase === 'done' && v != null) { [-1, 1].forEach(m => (m > 0 ? line : dash)(c, [p, at(s.zero + m * v, R)], PINK, m > 0 ? 2.6 : 1.6)); to = at(s.zero + v, 150); } c.restore(); return to;
    },
    echo(c, B, s) {
      const d = K.away(s), wall = 350, x = wall - 14 - Math.min(d, 172) * 1.72, T = K.echo(s), u = s.phase === 'rest' ? null : s.t / T, f = u == null ? 0 : u % 1, X = f < 0.5 ? x + 14 + (wall - x - 14) * 2 * f : wall - (wall - x - 14) * (2 * f - 1), y = B - 34; box(c, 0, B - 6, 390, 10, 0, '#7fae5a'); box(c, wall, B - 156, 30, 152, 2, '#c98a62'); for (let i = 0; i < 12; i++) line(c, [[wall, B - 144 + i * 12], [380, B - 144 + i * 12]], '#f3dcc8', 1); for (let i = 0; i < 12; i++) line(c, [[wall + (i % 2 ? 10 : 20), B - 156 + i * 12], [wall + (i % 2 ? 10 : 20), B - 144 + i * 12]], '#f3dcc8', 1);
      person(c, x, B - 4, PINK, u != null && (f < 0.12 || f > 0.96)); if (u != null) { const out = f < 0.5; [0, 7, 14].forEach((q, i) => { const w = X - (out ? q : -q); if (w > x + 8 && w < wall) arc(c, w - (out ? 22 : -22), y, 24, out ? -0.7 : Math.PI - 0.7, out ? 0.7 : Math.PI + 0.7, `rgba(107,42,120,${0.9 - i * 0.28})`, 2.6); }); if (f < 0.12) [-0.6, 0, 0.6].forEach(q => line(c, [[x + 20 + 4 * Math.cos(q), B - 44 + 10 * Math.sin(q)], [x + 20 + 13 * Math.cos(q), B - 44 + 20 * Math.sin(q)]], '#e08a1e', 2.4)); }
      line(c, [[x, B - 78], [wall, B - 78]], PLUM, 1.6); [x, wall].forEach(q => line(c, [[q, B - 84], [q, B - 72]], PLUM, 1.6)); text(c, 'd', (x + wall) / 2, B - 90, 17, PLUM); return null;
    }
  };
  function arrow(c, a, b, f, color) { const q = Math.atan2(b[1] - a[1], b[0] - a[0]), x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f, p = (l, m) => [x + l * Math.cos(q) - m * Math.sin(q), y + l * Math.sin(q) + m * Math.cos(q)]; area(c, [p(9, 0), p(-5, 6), p(-5, -6)], color); }
  // What is written on the small plate
  const kg = s => Number((s.M - (s.m0 || 0)).toFixed(2)), PLATE = { pulse: s => 'L = ' + s.L + ' cm', wire: s => s.f + ' Hz, ' + (s.m0 ? 'M = ' : '') + kg(s) + ' kg', mains: s => kg(s) + ' kg', loops: s => Math.round(s.M * 1000) + ' g', ripple: s => 'f = ' + s.f + ' Hz', bounce: s => 'i = ' + s.i + '°', shallow: s => 'i = ' + s.i + '°', gap: s => 'a = ' + s.a + ' cm', echo: s => (s.metres ? 'd = ' + K.away(s).toFixed(0) + ' m' : 'N = ' + s.steps) };
  const SCALES = { wire: 'rule', mains: 'rule', ripple: 'rule', bounce: 'deg', shallow: 'deg', gap: 'deg' };
  function draw(c, g, s) {
    c.save(); c.translate(g.left, 0); const to = BENCH[s.kind](c, g.desk + 26, s); c.restore(); plate(c, ...g.plate, PLATE[s.kind](s));
    if (E.timed(s.kind)) watch(c, g, E.watchOf(s), s.watch.on); else if (s.kind === 'loops') dial(c, g, s); else if (to) view(c, g, E.reads(s), RULED[SCALES[s.kind]], [to[0] + g.left, to[1]]);
  }

  // ---------- the stopwatch and the dial of the vibrator ----------
  function watch(c, g, t, on) {
    const [x, y, r] = g.view; box(c, x - 9, y - r - 17, 18, 16, 3, '#8a5a12'); disc(c, x + 3, y + 5, r + 4, 'rgba(10,50,50,.25)'); disc(c, x, y, r + 4, lin(c, 0, y - r, 0, y + r, ['#ffd46b', '#b9823a'])); disc(c, x, y, r - 3, '#fffdf5');
    for (let i = 0; i < 60; i++) { const a = i * 6 * RAD, n = i % 5 ? 4 : 9; line(c, [[x + Math.sin(a) * (r - 6), y - Math.cos(a) * (r - 6)], [x + Math.sin(a) * (r - 6 - n), y - Math.cos(a) * (r - 6 - n)]], INK, i % 5 ? 0.8 : 1.8); } [15, 30, 45, 60].forEach(n => { const a = n * 6 * RAD; text(c, n, x + Math.sin(a) * (r - 25), y - Math.cos(a) * (r - 25), 13, '#46606a'); });
    const a = t * 6 * RAD; box(c, x - 37, y + 4, 74, 28, 5, '#c9dcae'); text(c, t.toFixed(2), x, y + 19, 24, '#1c2a12'); line(c, [[x - Math.sin(a) * 9, y + Math.cos(a) * 9], [x + Math.sin(a) * (r - 14), y - Math.cos(a) * (r - 14)]], on ? PINK : TEAL, 2.4); disc(c, x, y, 4, INK);
  }
  function dial(c, g, s) { const [x, y, r] = g.view, w = r * 2.1; box(c, x - w / 2 + 3, y - 38, w, 82, 12, 'rgba(10,50,50,.25)'); box(c, x - w / 2, y - 42, w, 82, 12, '#33474f'); box(c, x - w / 2 + 9, y - 33, w - 18, 48, 6, '#16232a'); text(c, s.f.toFixed(1), x, y - 8, 36, '#7dffb0'); text(c, 'Hz', x, y + 28, 16, '#dfe7e8'); }

  // ---------- the round view of the scale ----------
  // How a scale is ruled: num: from one number to the next; parts: small steps between them; top: where it ends
  const RULED = { rule: { num: 1, parts: 10, top: 160, unit: 'cm' }, fine: { num: 0.1, parts: 10, top: 5, unit: 'g' }, tape: { num: 10, parts: 10, top: 900, unit: 'cm' }, gram: { num: 10, parts: 10, top: 500, unit: 'g' }, deg: { num: 10, parts: 10, top: 180, unit: '°' } };
  const ticks = (R, v, wide, f) => { const q = R.num / R.parts; for (let i = Math.max(0, Math.ceil((v - wide) / q - 1e-6)); i * q <= Math.min(R.top, v + wide) + 1e-9; i++) f(i * q, i % R.parts === 0, i % 5 === 0, String(Number((i * q).toFixed(2)))); };
  function view(c, g, v, R, to) {
    const [x, y, r] = g.view, px = r * 1.12 / R.num; dash(c, [[x, y], to], PINK, 1.6); disc(c, x + 3, y + 5, r + 7, 'rgba(10,50,50,.24)'); disc(c, x, y, r + 7, lin(c, 0, y - r, 0, y + r, ['#1b7384', '#083f4b'])); c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); c.fillStyle = '#eef6f3'; c.fillRect(x - r, y - r, 2 * r, 2 * r);
    c.fillStyle = '#fff2cf'; c.fillRect(x - r, y - 12, 2 * r, 2 * r); ticks(R, v, r / px, (q, big, mid, words) => { const X = x + (q - v) * px; line(c, [[X, y - 12], [X, y + (big ? 16 : mid ? 7 : 1)]], INK, big ? 2.2 : 1.2); if (big && Math.abs(X - x) < r * 0.8) text(c, words, X, y + 30, 20, INK); });
    line(c, [[x, y - r], [x, y + 4]], PINK, 3); area(c, [[x - 7, y - 24], [x + 7, y - 24], [x, y - 11]], PINK); text(c, R.unit, x, y + r * 0.72, 15, '#46606a'); c.restore(); arc(c, x, y, r - 1, Math.PI * 1.05, Math.PI * 1.55, 'rgba(255,255,255,.55)', 1.6);
  }

  // ---------- the picture for setting up: a scale with a pink pointer and the value in the middle ----------
  function schematic(kind, v) {
    const R = RULED[kind], px = 100 / R.num; let s = '<rect x="0" y="62" width="320" height="92" fill="#ffdf96"/>'; ticks(R, v, 160 / px, (q, big, mid, words) => { const x = 160 + (q - v) * px; s += `<path d="M${x.toFixed(1)} 62v${big ? 36 : mid ? 26 : 17}"/>`; if (big && x > 14 && x < 306) s += `<text x="${x.toFixed(1)}" y="122" style="font-size:20px">${words}</text>`; });
    return `<svg viewBox="0 0 320 160" aria-hidden="true">${s}<path d="M160 6v54M152 48l8 13 8-13" style="stroke:#c4126a;stroke-width:4"/><text class="unit" x="290" y="30">${R.unit}</text></svg>`;
  }

  const api = { TALL, WIDE, PINK, INK, TEAL, BENCH, RULED, room, draw, schematic, line, disc, text };
  root.WavesDraw = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
