/* Pictures for mirrors, blocks and lenses: the wall with its mirror-work, nine benches, the scale close up and what the eye sees.
   Knows nothing about controls. Sizes are in scene units: 390 x 500 on a phone and 650 x 460 on a wide screen.
   The plane mirror and the half-round block are seen from above and use the whole picture. The other benches are drawn in a strip 390 wide.
   There are two round views: the scale (view) and the sharp or blurred image (eye). */
(function (root) {
  const K = root.MirrorKernel || require('./kernel.js'), TAU = Math.PI * 2, RAD = K.RAD;
  const NUM = '"OL Barlow", "Segoe UI", Roboto, sans-serif';
  const TALL = { w: 390, h: 500, desk: 424, left: 0, view: [300, 114, 72], eye: [92, 114, 66], plane: [92, 338, 15], half: [188, 346, 112], strip: [20, 200, 350] };
  const WIDE = { w: 650, h: 460, desk: 384, left: 14, view: [530, 124, 84], eye: [530, 336, 78], plane: [126, 246, 21], half: [226, 246, 168], strip: [26, 66, 366] };
  const PINK = '#c4126a', INK = '#10282f', TEAL = '#0d5c6b', RAY = '#e08a1e', STEEL = ['#5c7078', '#eef5f6', '#41535a'], GLASS = 'rgba(120,200,215,.45)', LIQUID = 'rgba(70,150,215,.5)';

  // ---------- brush helpers ----------
  function lin(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; }
  function box(c, x, y, w, h, r, fill) { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
  function disc(c, x, y, r, fill) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function ring(c, x, y, r, color, width) { c.strokeStyle = color; c.lineWidth = width; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); }
  function oval(c, x, y, a, b, fill) { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, TAU); c.fill(); }
  function line(c, pts, color, width) { c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.stroke(); }
  function dash(c, pts, color, width) { c.setLineDash([6, 5]); line(c, pts, color, width); c.setLineDash([]); }
  function area(c, pts, fill) { c.fillStyle = fill; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.closePath(); c.fill(); }
  function text(c, s, x, y, size, color, align) { c.font = '600 ' + size + 'px ' + NUM; c.fillStyle = color; c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); }
  // A ray of light with an arrow in the middle. part: how bright, 0 to 1
  function ray(c, a, b, color = RAY, part = 1, width = 3) {
    if (part < 0.02) return; c.globalAlpha = Math.max(0.12, part); line(c, [a, b], color, width); const q = Math.atan2(b[1] - a[1], b[0] - a[0]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 34) area(c, [[m[0] + Math.cos(q) * 8, m[1] + Math.sin(q) * 8], [m[0] + Math.cos(q + 2.5) * 9, m[1] + Math.sin(q + 2.5) * 9], [m[0] + Math.cos(q - 2.5) * 9, m[1] + Math.sin(q - 2.5) * 9]], color); c.globalAlpha = 1;
  }
  const metal = (c, x, y, w, h, r = 3) => box(c, x, y, w, h, r, lin(c, x, 0, x + w, 0, STEEL)), shade = (c, x, y, w) => oval(c, x, y, w, 8, 'rgba(20,20,50,.28)');
  const beside = a => K.clamp(11 / Math.sin(Math.max(0.05, a / 2)), 34, 74);   // how far from the corner the name of an angle has room
  const minus = s => String(s).replace('-', '−');
  function plate(c, x, y, w, words) { box(c, x - w / 2, y, w, 26, 7, '#083f4b'); box(c, x - w / 2 + 5, y + 4, w - 10, 18, 4, '#d9f2c4'); text(c, words, x, y + 13.5, 15, '#16302a'); }
  // The colour of light with one wavelength
  function hue(nm) { const q = [[440, 60, 60, 255], [490, 0, 190, 255], [510, 0, 235, 90], [560, 150, 240, 0], [580, 255, 225, 0], [610, 255, 130, 0], [645, 255, 30, 20], [700, 200, 0, 0]], i = Math.max(0, Math.min(q.length - 2, q.findIndex(p => p[0] > nm) - 1)), f = K.clamp((nm - q[i][0]) / (q[i + 1][0] - q[i][0]), 0, 1); return [1, 2, 3].map(n => Math.round(q[i][n] + f * (q[i + 1][n] - q[i][n]))).join(); }

  // ---------- room: painted once ----------
  function room(c, g) {
    const { w, h, desk: D } = g; c.clearRect(0, 0, w, h); c.fillStyle = lin(c, 0, 0, 0, D, ['#e9ecfb', '#dde2f7', '#c3cbec']); c.fillRect(0, 0, w, D);
    for (let y = 58; y < D; y += 48) for (let x = (Math.round((y - 58) / 48) % 2) * 29 + 15; x < w; x += 58) { ring(c, x, y, 4.5, 'rgba(91,75,160,.12)', 2); disc(c, x, y, 2, 'rgba(255,255,255,.7)'); }
    // a cloth border with small round mirrors
    c.fillStyle = '#6b2a78'; c.fillRect(0, 0, w, 17); for (let x = 0; x < w; x += 26) { area(c, [[x, 17], [x + 26, 17], [x + 13, 33]], x / 26 % 2 ? '#e08a1e' : '#c4126a'); disc(c, x + 13, 22, 4.4, '#fff3c4'); disc(c, x + 13, 22, 3, '#dff1f5'); disc(c, x + 13, 8.5, 5.4, '#ffc94a'); disc(c, x + 13, 8.5, 3.8, '#dff1f5'); disc(c, x + 12, 7.5, 1.4, '#fff'); }
    c.fillStyle = lin(c, 0, D - 34, 0, D, ['rgba(40,30,90,0)', 'rgba(40,30,90,.2)']); c.fillRect(0, D - 34, w, 34);
    c.fillStyle = lin(c, 0, D, 0, h, ['#1f7684', '#12596a', '#0a3b48']); c.fillRect(0, D, w, h - D); c.fillStyle = '#5fb0ba'; c.fillRect(0, D, w, 2.5);
  }

  // ---------- things used on several benches ----------
  function paper(c, g) { c.fillStyle = lin(c, 0, 0, g.w, g.h, ['#12596a', '#1f7684', '#0f4f5e']); c.fillRect(0, 0, g.w, g.h); box(c, 10, 14, g.w - 16, g.h - 22, 3, 'rgba(0,0,0,.25)'); box(c, 8, 11, g.w - 16, g.h - 22, 3, '#fffefa'); }
  // Half a protractor. zero: the direction of its zero line on the picture, in radians; way: which way the angles grow; not: a place where no number may stand
  function protractor(c, x, y, r, zero, way, not = [-99, 0]) {
    for (let i = 0; i <= 90; i++) { const a = zero + way * i * RAD, n = i % 10 ? (i % 5 ? 5 : 8) : 12; line(c, [[x + Math.cos(a) * r, y + Math.sin(a) * r], [x + Math.cos(a) * (r - n), y + Math.sin(a) * (r - n)]], 'rgba(16,40,47,.75)', i % 10 ? 0.6 : 1.2); const p = [x + Math.cos(a) * (r - 21), y + Math.sin(a) * (r - 21)]; if (i % 30 === 0 && i && (i < 90 || r > 100) && Math.hypot(p[0] - not[0], p[1] - not[1]) > 24) text(c, i, ...p, 12, '#46606a'); }
  }
  function lampBox(c, x, y, a) { c.save(); c.translate(x, y); c.rotate(a); box(c, -34, -13, 34, 26, 5, '#33474f'); box(c, -30, -9, 22, 18, 3, '#4d646d'); box(c, -3, -4, 5, 8, 1, '#ffd46b'); c.restore(); }
  // A lens on edge. sign: 1 converging, −1 diverging; up: true when it lies flat
  function lens(c, x, y, h, sign, fat = 7, fill = GLASS) {
    const path = () => { c.beginPath(); if (sign > 0) { c.moveTo(x, y - h); c.quadraticCurveTo(x + fat * 2, y, x, y + h); c.quadraticCurveTo(x - fat * 2, y, x, y - h); } else { c.moveTo(x - fat, y - h); c.lineTo(x + fat, y - h); c.quadraticCurveTo(x - fat * 0.6, y, x + fat, y + h); c.lineTo(x - fat, y + h); c.quadraticCurveTo(x + fat * 0.6, y, x - fat, y - h); } c.closePath(); };
    path(); c.fillStyle = fill; c.fill(); c.strokeStyle = '#2b7f92'; c.lineWidth = 1.6; c.stroke();
  }
  const pin = (c, x, y, h, color) => area(c, [[x, y], [x + 2.6, y + h], [x - 2.6, y + h]], color);   // its tip is at x, y
  // The rail of the optical bench with its scale. at(cm): the place on the picture
  function rail(c, x0, px, top, y) { box(c, x0 - 8, y, top * px + 16, 15, 3, lin(c, 0, y, 0, y + 15, ['#eef5f6', '#a9b8bc', '#6c7f85'])); box(c, x0 - 4, y + 3, top * px + 8, 8, 1, '#fff6d8'); for (let i = 0; i <= top; i += px < 4 ? 5 : 1) line(c, [[x0 + i * px, y + 3], [x0 + i * px, y + (i % 10 ? 6 : 10)]], INK, i % 10 ? 0.6 : 1.1); for (let i = 0; i <= top; i += 20) text(c, i, x0 + i * px, y + 23, 12, '#dff1f5'); }
  function stand(c, x, y0, y1, mark) { metal(c, x - 2, y0, 4, y1 - y0, 1); box(c, x - 9, y1 - 6, 18, 9, 2, '#33474f'); if (mark) line(c, [[x, y1 + 1], [x, y1 + 11]], PINK, 2); }
  // A ruler that stands upright; px for 1 cm
  function upright(c, x, y0, px, top) { box(c, x, y0 - top * px - 4, 17, top * px + 8, 2, '#ffdf96'); for (let i = 0; i <= top; i++) { line(c, [[x, y0 - i * px], [x + (i % 10 ? i % 5 ? 4 : 7 : 10), y0 - i * px]], INK, i % 10 ? 0.6 : 1.1); } }
  function clamp(c, x, y, to) { metal(c, Math.min(x, to), y - 2.5, Math.abs(to - x), 5, 1); }
  function sheet(c, x, y0, y1) { box(c, x - 1, y0, 5, y1 - y0, 1, '#fff'); line(c, [[x - 1, y0], [x - 1, y1]], '#9ab', 1); }
  function tree(c, x, y, r) { box(c, x - r * 0.12, y, r * 0.24, r * 0.95, 1, '#6e4320'); [[0, -0.55, 0.42], [-0.36, -0.2, 0.36], [0.36, -0.2, 0.36], [0, -0.1, 0.4]].forEach(([a, b, q]) => disc(c, x + a * r, y + b * r, q * r, '#1f7a3d')); }

  // ---------- the benches: each returns the place that the scale view shows ----------
  // F: the height of the desk where things stand. free: free work, where the rays and the images may be seen
  const BENCH = {
    plane(c, g, F, s, free) {
      const [X, Y, px] = g.plane, hit = [X + s.x * px, Y], pin0 = [X, Y + s.d * px], a = K.meets(s) * RAD, R = Math.min(96, g.h - 22 - Y - 8), far = Math.min((g.w - 26 - hit[0]) / Math.sin(a), (g.h - 24 - Y) / Math.cos(a)), out = q => [hit[0] + Math.sin(a) * q, Y + Math.cos(a) * q]; paper(c, g);
      if (s.first) return firstRay(c, g, hit, pin0, a);
      protractor(c, hit[0], Y, R, Math.PI / 2, s.eye === 'in' ? 1 : -1, [pin0[0] - 8, pin0[1]]); dash(c, [[hit[0], Y - 34], [hit[0], Y + R + 8]], '#6b56a0', 1.4);
      if (free) { const im = [X, Y - s.d * px]; dash(c, [hit, im], 'rgba(224,138,30,.8)', 1.8); dash(c, [pin0, im], 'rgba(13,92,107,.45)', 1.4); c.globalAlpha = 0.5; disc(c, ...im, 6, PINK); c.globalAlpha = 1; }
      mirror(c, g, Y);
      ray(c, pin0, hit); ray(c, hit, out(far)); disc(c, ...pin0, 6, PINK); disc(c, pin0[0] - 1.5, pin0[1] - 1.5, 2, '#fff'); text(c, 'O', pin0[0] - 15, pin0[1], 16, PINK); const m = beside(a); text(c, 'i', hit[0] - Math.sin(a / 2) * m, Y + Math.cos(a / 2) * m, 17, '#6b56a0'); text(c, 'r', hit[0] + Math.sin(a / 2) * m, Y + Math.cos(a / 2) * m, 17, '#6b56a0');
      line(c, [[X, Y + 6], [hit[0], Y + 6]], TEAL, 1.4); return s.eye === 'in' ? [hit[0] - Math.sin(a) * R, Y + Math.cos(a) * R] : out(R);
    },
    half(c, g, F, s) {
      const [X, Y, R] = g.half, a = s.i * RAD, r = K.leaves(s), B = R * 0.72, lamp = Math.min(R * 1.2, X - 46), up = [X - Math.cos(a) * lamp, Y - Math.sin(a) * lamp]; paper(c, g); protractor(c, X, Y, R, -s.zero * RAD, 1); protractor(c, X, Y, R, Math.PI, 1);   // the protractor for the ray outside lies crooked, the ray does not
      c.fillStyle = GLASS; c.beginPath(); c.arc(X, Y, B, Math.PI / 2, Math.PI * 1.5); c.closePath(); c.fill(); c.strokeStyle = '#2b7f92'; c.lineWidth = 2; c.stroke(); dash(c, [[X - R - 6, Y], [X + R + 6, Y]], '#6b56a0', 1.4);
      const m = K.mirrored(s.i, s.n), end = q => [X + Math.cos(q) * R * 1.2, Y + Math.sin(q) * R * 1.2]; ray(c, up, [X, Y]); if (s.i > 0) ray(c, [X, Y], [X - Math.cos(a) * R * 1.08, Y + Math.sin(a) * R * 1.08], RAY, m); if (r != null) ray(c, [X, Y], end(r * RAD), RAY, 1 - m);
      lampBox(c, ...up, a); const n = beside(a); if (s.i > 5) text(c, 'i', X - Math.cos(a / 2) * n, Y - Math.sin(a / 2) * n - 1, 17, '#6b56a0'); if (r > 5) { const q = beside(r * RAD); text(c, 'r', X + Math.cos(r * RAD / 2) * q, Y + Math.sin(r * RAD / 2) * q, 17, '#6b56a0'); } return r == null ? null : [X + Math.cos(r * RAD) * R, Y + Math.sin(r * RAD) * R];
    },
    depth(c, g, F, s) {
      const x = 170, px = 10, y0 = F - 22, h = K.deep(s) * px, low = Math.min(y0 - (s.at[s.eye] - s.base) * px - 60, y0 - h - 8);   // always above the glass
      shade(c, x, F + 3, 120); box(c, x - 112, F - 16, 214, 18, 4, '#33474f'); metal(c, x + 72, F - 236, 13, 222); upright(c, x + 90, F - 22, 14, 14); box(c, x - 74, y0 - 1, 148, 6, 1, '#fffefa');
      for (let i = 0; i < s.k; i++) { const Y = y0 - 1 - (i + 1) * h / s.k; c.fillStyle = GLASS; c.fillRect(x - 52, Y, 104, h / s.k); c.strokeStyle = '#2b7f92'; c.lineWidth = 1.2; c.strokeRect(x - 52, Y, 104, h / s.k); } line(c, [[x - 5, y0], [x + 5, y0]], PINK, 3); if (s.k) for (let i = -4; i <= 4; i++) disc(c, x + i * 7 + 2, y0 - h - 2, 1.4, '#b8860b');
      const Y = F - 22 - s.at[s.eye] * 14; clamp(c, x + 12, low - 34, x + 78); box(c, x + 66, low - 46, 26, 24, 4, '#0d5c6b'); metal(c, x - 11, low - 62, 22, 50, 3); metal(c, x - 7, low - 14, 14, 14, 2); box(c, x - 14, low - 74, 28, 14, 4, INK); dash(c, [[x, low], [x, y0 - (s.eye === 'dust' ? h : 0)]], 'rgba(196,18,106,.5)', 1.2); line(c, [[x + 88, Y], [x + 109, Y]], PINK, 2); return [x + 109, Y];
    },
    convex(c, g, F, s, free) {
      const x0 = 14, px = 3, X = q => x0 + q * px, y = F - 118, Y = F - 34, O = K.LENS - s.u, C = K.LENS + K.behind(s), v = s.eye === 'mirror', at = s.at[s.eye], P = v ? at : at - s.gap;   // P: the true place of the tip or of the mirror
      rail(c, x0, px, 120, Y); if (s.rod) return rodded(c, X, y, Y, at, s);
      if (free) [-26, 26].forEach(q => { const L = [X(K.LENS), y + q], hit = v ? Math.min(P, C) : C, m = [X(hit), y + q * (C - hit) / (C - K.LENS)]; ray(c, [X(O), y], L, RAY, 0.8, 1.8); ray(c, L, m, RAY, 0.8, 1.8); if (v) dash(c, [m, [X(C), y]], 'rgba(224,138,30,.6)', 1.2); });
      dash(c, [[X(0), y], [X(120), y]], 'rgba(16,40,47,.3)', 1); stand(c, X(O), y + 26, Y); pin(c, X(O), y, 28, INK); text(c, 'O', X(O), y - 14, 15, INK); stand(c, X(K.LENS), y + 34, Y); lens(c, X(K.LENS), y, 36, 1); text(c, 'L', X(K.LENS), y - 46, 15, TEAL);
      if (v) { curved(c, X(at), y, Y); text(c, 'P', X(at) + 14, y - 42, 15, PINK); }
      else { held(c, X(P), X(at), y, Y); text(c, 'C', X(P) - 13, y - 8, 15, PINK); } return [X(at), Y + 8];
    },
    concave(c, g, F, s, free) {
      const x0 = 14, px = 3, X = q => x0 + q * px, y = F - 118, Y = F - 34, L = s.spot - s.u, v = K.pushed(s), S = s.at.one, H = 26; rail(c, x0, px, 120, Y);
      if (free) [-H, H].forEach(q => { const a = [X(35), y + q], b = [X(L), y + q * s.u / (s.spot - 35)]; ray(c, [X(6), y], a, RAY, 0.8, 1.8); ray(c, a, b, RAY, 0.8, 1.8); dash(c, [b, [X(s.spot), y]], 'rgba(224,138,30,.6)', 1.2); const far = v > 0 ? Math.min(120, L + v) : 120; ray(c, b, [X(far), y + (b[1] - y) * (1 - (far - L) / v)], RAY, 0.8, 1.8); });
      dash(c, [[X(0), y], [X(120), y]], 'rgba(16,40,47,.3)', 1); stand(c, X(6), y + 20, Y); box(c, X(6) - 12, y - 22, 20, 44, 4, '#33474f'); disc(c, X(6) + 5, y, 6, '#ffd46b'); stand(c, X(35), y + 34, Y); lens(c, X(35), y, 36, 1); if (!s.alone) { stand(c, X(L), y + 26, Y); lens(c, X(L), y, 28, -1, 6); } dash(c, [[X(s.spot), y - 34], [X(s.spot), y + 34]], '#6b56a0', 1.4); text(c, 'I', X(s.spot), y - 44, 15, '#6b56a0');
      stand(c, X(S), y + 32, Y, true); sheet(c, X(S), y - 36, y + 36); return [X(S), Y + 8];
    },
    liquid(c, g, F, s, free) { return pinned(c, F, s, free, (x, y0, px) => { const wet = s.eye === 'wet', m = 8 - s.half * px * 0.4; box(c, x - 58, y0, 116, 8, 2, lin(c, 0, y0, 0, y0 + 8, ['#eef5f6', '#8fa3aa'])); if (wet) { c.fillStyle = LIQUID; c.fillRect(x - 44, y0 - 9, 88, 9); } c.save(); c.translate(x, y0 - 9); c.rotate(Math.PI / 2); lens(c, 0, 0, 46, 1, 8, '#a9dbe6'); c.restore(); return m; }, K.target(s)); },
    pool(c, g, F, s, free) { return pinned(c, F, s, free, (x, y0, px) => { const half = 44, sag = q => (q * q) / 150; area(c, [[x - 60, y0 + 10], [x + 60, y0 + 10], [x + 50, y0 - 14], [x - 50, y0 - 14]], '#7a4320'); const rim = Array.from({ length: 23 }, (_, i) => { const q = -half + i * half / 11; return [x + q, y0 - sag(q)]; }); if (s.eye === 'wet') { const l = 5 + s.d * 3, w = Math.sqrt(l * 150); area(c, [...rim, [x + half, y0 - 14], [x - half, y0 - 14]], '#fffdf5'); c.save(); c.beginPath(); rim.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.closePath(); c.clip(); c.fillStyle = LIQUID; c.fillRect(x - w, y0 - l, 2 * w, l); c.restore(); } else area(c, rim, '#fffdf5'); line(c, rim, '#8fa3aa', 5); line(c, rim, '#eef5f6', 2); }, K.target(s)); },
    pair(c, g, F, s, free) {
      const x0 = 24, px = 5.8, X = q => x0 + q * px, y = F - 118, Y = F - 34, L = s.zero || 0, S = s.at.one, f = K.join(s.f, s.g); rail(c, x0, px, 60, Y); if (free) [-26, 26].forEach(q => { const far = Math.min(60, L + Math.abs(f) * (f > 0 ? 1.25 : 9)); ray(c, [0, y + q], [X(L), y + q], RAY, 0.8, 1.8); ray(c, [X(L), y + q], [X(far), y + q * (1 - (far - L) / f)], RAY, 0.8, 1.8); });
      dash(c, [[0, y], [X(60), y]], 'rgba(16,40,47,.3)', 1); stand(c, X(L), y + 32, Y, true); [[-5, s.f, 'X'], [6, s.g, '']].forEach(([q, k]) => lens(c, X(L) + q, y, 34, Math.sign(k), 3 + 45 / Math.abs(k), GLASS)); stand(c, X(S), y + 32, Y, true); sheet(c, X(S), y - 38, y + 38); return [X(s.first ? L : S), Y + 8];
    },
    slit(c, g, F, s, free) {
      const y = F - 92, Y = F - 26, col = hue(s.nm), [bx, by, bw] = g.strip, half = Math.min(46, K.spreads(s) * 1.7);
      shade(c, 190, F + 3, 150); box(c, 24, Y, 336, 12, 3, '#33474f'); box(c, 30, y - 12, 74, 24, 5, '#2c3e46'); box(c, 100, y - 5, 8, 10, 2, 'rgb(' + col + ')'); stand(c, 66, y + 12, Y); line(c, [[108, y], [150, y]], 'rgb(' + col + ')', 3); stand(c, 152, y + 24, Y); [[-1], [1]].forEach(([q]) => box(c, 148, q < 0 ? y - 34 : y + 1.5, 8, 32, 1, '#dfe7e8'));
      c.fillStyle = lin(c, 156, 0, 340, 0, ['rgba(' + col + ',.75)', 'rgba(' + col + ',.25)']); c.beginPath(); c.moveTo(156, y - 1); c.lineTo(340, y - half); c.lineTo(340, y + half); c.lineTo(156, y + 1); c.fill(); stand(c, 343, y + 48, Y); sheet(c, 340, y - 52, y + 50); text(c, free ? 'D = ' + s.D.toFixed(2) + ' m' : 'D', 262, y - 60, 14, INK);
      // the screen from the front, with its ruler in mm
      const pm = bw / 100, h = 50; box(c, bx - 9, by - 8, bw + 18, h + 46, 9, '#083f4b'); c.fillStyle = '#05080c'; c.fillRect(bx, by, bw, h); const light = c.createLinearGradient(bx, 0, bx + bw, 0); for (let i = 0; i <= 200; i++) light.addColorStop(i / 200, 'rgba(' + col + ',' + Math.min(1, Math.sqrt(1.6 * K.bright(s.a, s.nm, s.D, i / 2 - s.mid))).toFixed(3) + ')'); c.fillStyle = light; c.fillRect(bx, by + 5, bw, h - 10);
      c.fillStyle = '#ffdf96'; c.fillRect(bx, by + h, bw, 28); for (let i = 0; i <= 100; i += 2) line(c, [[bx + i * pm, by + h], [bx + i * pm, by + h + (i % 10 ? 5 : 10)]], INK, i % 10 ? 0.6 : 1.1); for (let i = 20; i < 100; i += 20) text(c, i, bx + i * pm, by + h + 19, 13, INK); if (s.first) { line(c, [[152, y - 48], [342, y - 48]], TEAL, 1.6); return [204, y - 48]; } const v = K.target(s); line(c, [[bx + v * pm, by - 3], [bx + v * pm, by + h + 6]], '#fff', 1.6); return [bx + v * pm, by - 4];
    }
  };
  // The first ray, before the mirror sends it on: the angle to the mirror is marked, and i has its place between the ray and the normal
  function firstRay(c, g, hit, pin0, a) {
    const [x, Y] = hit, R = 58, m = beside(a), mid = Math.PI / 2 + a + (Math.PI / 2 - a) / 2; dash(c, [[x, Y - 34], [x, Y + 104]], '#6b56a0', 1.4); mirror(c, g, Y); ray(c, pin0, hit); disc(c, ...pin0, 6, PINK); disc(c, pin0[0] - 1.5, pin0[1] - 1.5, 2, '#fff'); text(c, 'O', pin0[0] - 15, pin0[1], 16, PINK);
    c.strokeStyle = PINK; c.lineWidth = 2; c.beginPath(); c.arc(x, Y, R, Math.PI / 2 + a, Math.PI); c.stroke(); text(c, 'i', x - Math.sin(a / 2) * m, Y + Math.cos(a / 2) * m, 17, '#6b56a0'); return [x + Math.cos(mid) * R, Y + Math.sin(mid) * R];
  }
  const mirror = (c, g, Y) => { box(c, 18, Y - 9, g.w - 36, 9, 1, lin(c, 0, Y - 9, 0, Y, ['#6c7f85', '#c9d6da'])); for (let i = 22; i < g.w - 24; i += 9) line(c, [[i, Y - 9], [i + 6, Y - 15]], '#8fa3aa', 1.2); line(c, [[18, Y], [g.w - 18, Y]], '#2b7f92', 1.6); };
  // A rod between the convex mirror and the tip of the pin. The pointers stand a little further apart than the rod is long.
  function rodded(c, X, y, Y, at, s) {
    const far = at + s.rod + s.gap; curved(c, X(at), y, Y); held(c, X(far - s.gap), X(far), y, Y); line(c, [[X(at) + 2, y], [X(far - s.gap) - 1, y]], '#b8860b', 4); text(c, '20.0 cm', (X(at) + X(far)) / 2, y - 14, 14, INK); return [(X(at) + X(far)) / 2, Y + 8];
  }
  // A pin whose tip, at x, stands a little to the side of its holder and pointer, at x1
  function held(c, x, x1, y, Y) { stand(c, x1, y + 34, Y, true); metal(c, x - 2, y + 27, x1 - x + 4, 8, 2); pin(c, x, y, 28, PINK); }
  // The convex mirror on its stand, with its shining side to the left
  const curved = (c, x, y, Y) => { stand(c, x, y + 28, Y, true); [['#8fa3aa', 6, 2], ['#eef5f6', 2, -1]].forEach(([color, w, q]) => { c.strokeStyle = color; c.lineWidth = w; c.beginPath(); c.arc(x + 60 + q, y, 60, Math.PI - 0.5, Math.PI + 0.5); c.stroke(); }); };
  // A pin that is held above a mirror. base(x, y0, px) draws what lies below it
  function pinned(c, F, s, free, base, right) {
    const x = 150, px = 4.5, y0 = F - 22, y = y0 - s.at[s.eye] * px, T = y0 - Math.min(48, right) * px; shade(c, x + 20, F + 3, 120); box(c, x - 80, F - 14, 230, 16, 4, '#33474f'); metal(c, x + 118, y0 - 226, 9, 226); upright(c, x + 134, y0, px, 48); base(x, y0, px);
    if (free) [-26, 26].forEach(q => { ray(c, [x, T], [x + q, y0 - 14], RAY, 0.8, 1.8); }); clamp(c, x + 30, y, x + 122); box(c, x + 112, y - 8, 20, 16, 3, TEAL); area(c, [[x, y], [x + 32, y - 2.6], [x + 32, y + 2.6]], PINK); line(c, [[x + 130, y], [x + 151, y]], PINK, 2); return s.first ? [x, y0 - 9] : [x + 151, y];
  }
  const TOP = ['plane', 'half'];   // seen from above
  // look.side: from −1 to 1, how far the head moves to the side
  function draw(c, g, s, look) {
    const top = TOP.includes(s.kind); c.save(); if (!top) c.translate(g.left, 0); const to = BENCH[s.kind](c, g, g.desk + 34, s, look.free), left = top ? 0 : g.left; c.restore();
    if (to) view(c, g, s, [to[0] + left, to[1]]); if (K.FOCUS[s.kind] && (!s.first || s.alone || s.kind === 'depth')) eye(c, g, s, look.side); if (s.kind === 'slit') plate(c, g === TALL ? 92 : 530, g === TALL ? 98 : 330, 118, 'a = ' + s.a + ' mm');
  }

  // ---------- the round view of the scale ----------
  // How a scale is ruled: num: from one number to the next; parts: small steps between them; top: where it ends
  const RULED = { angle: { num: 10, parts: 10, top: 90, unit: '°' }, rule: { num: 1, parts: 10, top: 150, unit: 'cm' }, fine: { num: 0.1, parts: 10, top: 14, unit: 'cm' }, tape: { num: 0.1, parts: 10, top: 5, unit: 'm' }, mm: { num: 10, parts: 10, top: 100, unit: 'mm' } };
  const ticks = (R, v, wide, f) => { const q = R.num / R.parts; for (let i = Math.max(0, Math.ceil((v - wide) / q - 1e-6)); i * q <= Math.min(R.top, v + wide) + 1e-9; i++) f(i * q, i % R.parts === 0, i % 5 === 0, String(Number((i * q).toFixed(2)))); };
  function frame(c, x, y, r) { disc(c, x + 3, y + 5, r + 7, 'rgba(40,30,90,.24)'); disc(c, x, y, r + 7, lin(c, 0, y - r, 0, y + r, ['#1b7384', '#083f4b'])); c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); c.fillStyle = '#eef6f3'; c.fillRect(x - r, y - r, 2 * r, 2 * r); }
  function shine(c, x, y, r) { c.restore(); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.6; c.beginPath(); c.arc(x, y, r - 1, Math.PI * 1.05, Math.PI * 1.55); c.stroke(); }
  function view(c, g, s, to) {
    const [x, y, r] = g.view, v = s.first ? s.first.v : K.reads(s), R = RULED[s.first ? s.first.rule : TOP.includes(s.kind) ? 'angle' : s.kind === 'depth' ? 'fine' : s.kind === 'slit' ? 'mm' : 'rule'], px = r * 1.12 / R.num; dash(c, [[x, y], to], PINK, 1.6); frame(c, x, y, r);
    c.fillStyle = '#fff2cf'; c.fillRect(x - r, y - 12, 2 * r, 2 * r); ticks(R, v, r / px, (q, big, mid, words) => { const X = x + (q - v) * px; line(c, [[X, y - 12], [X, y + (big ? 16 : mid ? 7 : 1)]], INK, big ? 2.2 : 1.2); if (big && Math.abs(X - x) < r * 0.8) text(c, words, X, y + 30, 20, INK); });
    line(c, [[x, y - r], [x, y + 4]], PINK, 3); area(c, [[x - 7, y - 24], [x + 7, y - 24], [x, y - 11]], PINK); text(c, R.unit, x, y + r * 0.72, 15, '#46606a'); shine(c, x, y, r);
  }

  // ---------- the round view of what the eye sees ----------
  const blur = s => { const q = Math.abs(K.off(s)) / K.FOCUS[s.kind][3]; return q <= 1.0001 ? 0 : Math.min(24, 1.5 + 3 * Math.log2(q)); };   // in scene units
  function fuzzy(c, b, f) { if (!b) { f(0, 0); return; } c.globalAlpha = 0.09; for (let i = 0; i < 30; i++) { const a = i * TAU / 10 + (i / 10 | 0) * 0.2, q = b * [1, 0.68, 0.34][i / 10 | 0]; f(Math.cos(a) * q, Math.sin(a) * q); } c.globalAlpha = 1; }
  function eye(c, g, s, side) {
    const [x, y, r] = g.eye, b = blur(s); frame(c, x, y, r);
    if (s.kind === 'depth') fuzzy(c, b, (p, q) => { if (s.eye === 'cross') { line(c, [[x - 24 + p, y - 18 + q], [x + 24 + p, y + 18 + q]], INK, 5); line(c, [[x + 24 + p, y - 18 + q], [x - 24 + p, y + 18 + q]], INK, 5); } else [[-34, -12], [-12, 20], [4, -22], [20, 8], [38, -10], [-30, 26], [32, 32], [-4, 0]].forEach(([m, n], i) => disc(c, x + m + p, y + n + q, 3 + i % 3, '#a9780c')); });
    else if (s.kind === 'concave') { c.fillStyle = '#16232a'; c.fillRect(x - r, y - r, 2 * r, 2 * r); fuzzy(c, b, (p, q) => { box(c, x - 6 + p, y - 32 + q, 12, 64, 1, '#ffd46b'); box(c, x - 30 + p, y - 6 + q, 60, 12, 1, '#ffd46b'); }); }
    else if (s.kind === 'pair') { c.fillStyle = '#dff1fb'; c.fillRect(x - r, y - r, 2 * r, 2 * r); fuzzy(c, b, (p, q) => { c.save(); c.translate(x + p, y + q); c.rotate(Math.PI); c.fillStyle = '#9ac46a'; c.fillRect(-r * 2, 26, r * 4, 80); tree(c, 0, 0, 38); c.restore(); }); }
    else { const d = K.clamp(b * 1.7, 0, r * 0.8) * Math.sign(K.off(s)) * side, tip = s.kind === 'convex' ? 'up' : 'side'; area(c, [[x, y + 1], [x + 5, y + r], [x - 5, y + r]], tip === 'up' && s.eye === 'mirror' ? INK : PINK); c.globalAlpha = Math.max(0.35, 0.9 - b / 40); area(c, [[x + d, y - 1], [x + d + 5, y - r], [x + d - 5, y - r]], '#5a7fb8'); c.globalAlpha = 1; }
    shine(c, x, y, r);
  }

  // ---------- pictures for setting up: a scale with a pink pointer, the value in the middle ----------
  function schematic(kind, v) {
    const R = RULED[kind], px = 100 / R.num; let s = `<rect x="0" y="62" width="320" height="92" fill="${kind === 'angle' ? '#fffdf5' : '#ffdf96'}"/>`; ticks(R, v, 160 / px, (q, big, mid, words) => { const x = 160 + (q - v) * px; s += `<path d="M${x.toFixed(1)} 62v${big ? 36 : mid ? 26 : 17}"/>`; if (big && x > 14 && x < 306) s += `<text x="${x.toFixed(1)}" y="122" style="font-size:20px">${words}</text>`; });
    return `<svg viewBox="0 0 320 160" aria-hidden="true">${s}<path d="M160 6v54M152 48l8 13 8-13" style="stroke:#c4126a;stroke-width:4"/><text class="unit" x="290" y="30">${R.unit}</text></svg>`;
  }

  const api = { TALL, WIDE, PINK, INK, TEAL, BENCH, RULED, room, draw, blur, schematic, line, disc, text, minus };
  root.MirrorDraw = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
