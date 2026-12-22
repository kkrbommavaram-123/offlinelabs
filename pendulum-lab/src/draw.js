/* Pendulum pictures: the room and the world outside it, the stand, the bob and the two magnifiers. Knows nothing about controls.
   Sizes are in scene units. The scene is 390 x 524 on a phone and 650 x 470 on a wide screen.
   The bob is drawn larger than life on the stand, with its top in the right place. In the magnifier it has its true size. */
(function (root) {
  const K = root.PendulumKernel, RAD = K.RAD, TAU = Math.PI * 2;
  const NUM = '"OL Barlow", "Segoe UI", Roboto, sans-serif', SANS = '-apple-system, "Segoe UI", Roboto, "Noto Sans", sans-serif';
  const TALL = { w: 390, h: 524, px: 2.75, pivot: [195, 38], desk: 424, glass: [[60, 74], [330, 74]], r: 50, cm: 40, deg: 9 };
  const WIDE = { w: 650, h: 470, px: 2.75, pivot: [325, 38], desk: 396, glass: [[98, 104], [552, 104]], r: 78, cm: 60, deg: 13 };
  const A_COL = '#ffc94a', B_COL = '#ff5fa2';   // the length and the swing: their controls and magnifiers share a colour
  const METAL = {   // light, middle and dark of each bob
    wood: ['#f0c48a', '#b9793a', '#6b3d14'], aluminium: ['#ffffff', '#c3ced3', '#76858c'], steel: ['#f4f9fb', '#8b9ca5', '#35464e'],
    brass: ['#fff3bf', '#dba92f', '#7a5208'], lead: ['#c5cbd6', '#6a7180', '#2e333f']
  };
  const COLOR = { earth: '#0d5c6b', moon: '#59636b', mars: '#b8431b', venus: '#a87300', jupiter: '#8a4b8f', titan: '#4b7a1e' };   // points on the graph

  // ---------- brush helpers ----------
  function lin(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; }
  function box(c, x, y, w, h, r, fill) { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
  function disc(c, x, y, r, fill) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function line(c, pts, color, width) { c.strokeStyle = color; c.lineWidth = width; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.stroke(); }
  function poly(c, pts, fill) { c.fillStyle = fill; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.closePath(); c.fill(); }
  function text(c, s, x, y, size, color, align, font) { c.font = '600 ' + size + 'px ' + (font || NUM); c.fillStyle = color; c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); }
  function glow(c, x, y, r, rgb, a) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)'); disc(c, x, y, r, g); }
  const dice = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

  // ---------- the world outside ----------
  function stars(c, w, h, n, seed) { const r = dice(seed); for (let k = 0; k < n; k++) disc(c, r() * w, r() * h, 0.4 + r() * 0.9, 'rgba(255,255,255,' + (0.25 + r() * 0.6) + ')'); }
  function ridge(c, w, base, foot, high, seed, fill, rough) {   // a line of hills
    const r = dice(seed), a = [r() * 6, r() * 6, r() * 6], pts = [[0, foot]];
    for (let x = 0; x < w + 4; x += 4) pts.push([x, base - high * (0.5 + 0.3 * Math.sin(x * 0.012 + a[0]) + 0.2 * Math.sin(x * 0.031 + a[1]) + rough * Math.sin(x * 0.11 + a[2]) * Math.sin(x * 0.047))]);
    pts.push([w + 4, foot]); poly(c, pts, fill);
  }
  function craters(c, w, y, h, n, seed, dark, light) {
    const r = dice(seed);
    for (let k = 0; k < n; k++) { const q = r(), x = r() * w, v = y + q * h, a = 5 + q * 22; c.fillStyle = light; c.beginPath(); c.ellipse(x, v + 1.6, a, a * 0.24, 0, 0, TAU); c.fill(); c.fillStyle = dark; c.beginPath(); c.ellipse(x, v, a, a * 0.22, 0, 0, TAU); c.fill(); }
  }
  const SKY = {
    earth(c, w, h) {
      c.fillStyle = lin(c, 0, 0, 0, h, ['#06222d', '#0b4555', '#1f7480', '#e59a56']); c.fillRect(0, 0, w, h);
      stars(c, w, h * 0.5, 70, 11);
      const mx = w * 0.75, my = h * 0.48; glow(c, mx, my, 54, '255,240,200', 0.35); disc(c, mx, my, 15, '#fff3cf'); disc(c, mx - 6, my - 3, 13, '#0f5160');
      ridge(c, w, h - 40, h, 62, 5, '#1a5a62', 0.05); ridge(c, w, h - 16, h, 46, 9, '#0f3f47', 0.05);
      // a school with lit windows, and palms
      const sx = w * 0.17, sy = h - 22;
      box(c, sx - 38, sy - 24, 76, 40, 1, '#082c34'); poly(c, [[sx - 44, sy - 23], [sx, sy - 42], [sx + 44, sy - 23]], '#06232a');
      [-28, -11, 6, 23].forEach(q => { box(c, sx + q - 3, sy - 15, 9, 11, 1, '#ffc94a'); }); glow(c, sx, sy - 8, 46, '255,201,74', 0.22);
      [[w * 0.87, 62], [w * 0.93, 46]].forEach(([x, t]) => { c.strokeStyle = '#06232a'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, h); c.quadraticCurveTo(x + 6, h - t / 2, x + 2, h - t); c.stroke(); for (let k = 0; k < 7; k++) { const a = -Math.PI * (k / 6); c.lineWidth = 2.4; c.beginPath(); c.moveTo(x + 2, h - t); c.quadraticCurveTo(x + 2 + 13 * Math.cos(a), h - t - 9 + 6 * Math.sin(a), x + 2 + 23 * Math.cos(a), h - t + 7 + 9 * Math.sin(a)); c.stroke(); } });
      ridge(c, w, h - 2, h, 16, 3, '#06232a', 0.1);
    },
    moon(c, w, h) {
      c.fillStyle = '#04070b'; c.fillRect(0, 0, w, h); stars(c, w, h * 0.8, 150, 21);
      const x = w * 0.76, y = h * 0.5, r = 25; glow(c, x, y, 52, '90,170,255', 0.35); disc(c, x, y, r, '#2f7fc4');
      c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); c.fillStyle = '#4f9a57'; [[-9, -7, 10, 7], [6, 6, 8, 10], [13, -12, 7, 4]].forEach(e => { c.beginPath(); c.ellipse(x + e[0], y + e[1], e[2], e[3], 0.5, 0, TAU); c.fill(); });
      c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 2.6; [-14, 1, 14].forEach(q => { c.beginPath(); c.moveTo(x - 26, y + q); c.quadraticCurveTo(x, y + q - 7, x + 26, y + q + 3); c.stroke(); }); c.fillStyle = lin(c, x - r, 0, x + r, 0, ['rgba(0,0,10,.82)', 'rgba(0,0,10,.15)', 'rgba(0,0,10,0)']); c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore();
      ridge(c, w, h - 46, h, 58, 31, '#4b5157', 0.04); ridge(c, w, h - 30, h, 26, 8, lin(c, 0, h - 60, 0, h, ['#a4a9ab', '#6b7073']), 0.03); craters(c, w, h - 34, 30, 13, 17, '#54595d', '#c5c9ca');
    },
    mars(c, w, h) {
      c.fillStyle = lin(c, 0, 0, 0, h, ['#3a1c17', '#7a3a24', '#c77b4b', '#e6b07a']); c.fillRect(0, 0, w, h);
      glow(c, w * 0.76, h * 0.55, 60, '190,220,255', 0.45); disc(c, w * 0.76, h * 0.55, 6, '#f2f8ff'); stars(c, w, h * 0.2, 22, 5);
      ridge(c, w, h - 52, h, 74, 12, '#a3522d', 0.02); ridge(c, w, h - 28, h, 44, 44, '#853c1e', 0.06); ridge(c, w, h - 8, h, 22, 23, '#5f2812', 0.08);
      const r = dice(9); for (let k = 0; k < 26; k++) { const x = r() * w, y = h - 4 - r() * 20, a = 2 + r() * 5; c.fillStyle = '#4a1d0d'; c.beginPath(); c.ellipse(x, y, a, a * 0.55, 0, 0, TAU); c.fill(); }
    },
    venus(c, w, h) {
      c.fillStyle = lin(c, 0, 0, 0, h, ['#4c2f08', '#86560f', '#c48a22', '#efc35c']); c.fillRect(0, 0, w, h);
      const r = dice(41); for (let k = 0; k < 16; k++) { c.fillStyle = 'rgba(255,226,150,' + (0.04 + r() * 0.07) + ')'; c.beginPath(); c.ellipse(r() * w, r() * h * 0.7, 70 + r() * 130, 7 + r() * 14, -0.06, 0, TAU); c.fill(); }
      poly(c, [[w * 0.62, h], [w * 0.76, h - 92], [w * 0.8, h - 92], [w * 0.98, h]], '#6e3c0c'); glow(c, w * 0.78, h - 94, 42, '255,120,30', 0.7); c.strokeStyle = '#ff8a2a'; c.lineWidth = 3; c.beginPath(); c.moveTo(w * 0.78, h - 91); c.bezierCurveTo(w * 0.76, h - 62, w * 0.81, h - 52, w * 0.785, h - 10); c.stroke();
      ridge(c, w, h - 16, h, 34, 14, '#55300c', 0.1); ridge(c, w, h, h, 20, 29, '#351c06', 0.12);
    },
    jupiter(c, w, h) {   // among the cloud tops: there is no ground
      const bands = ['#3b1f1a', '#6b3a28', '#b98458', '#e9cfa4', '#a5623d', '#f1ddb9', '#cf9a68', '#7d4430', '#e6c597', '#5a2f24'], r = dice(77);
      c.fillStyle = lin(c, 0, 0, 0, h, ['#1d1220', '#45242a', '#7a4433']); c.fillRect(0, 0, w, h); stars(c, w, h * 0.3, 40, 3);
      [[0.8, 0.44, 7], [0.13, 0.5, 4]].forEach(m => disc(c, w * m[0], h * m[1], m[2], '#f4e6c8'));
      bands.forEach((b, k) => { const y = h * 0.56 + k * h * 0.046, a = r() * 6; const pts = [[0, h]]; for (let x = 0; x <= w; x += 5) pts.push([x, y + 5 * Math.sin(x * 0.018 + a) + 2.2 * Math.sin(x * 0.07 + a * 2)]); pts.push([w, h]); poly(c, pts, b); });
      const x = w * 0.79, y = h * 0.84; [[36, 15, '#8c3a22'], [27, 10, '#b9512e'], [15, 5, '#d9774b']].forEach(e => { c.fillStyle = e[2]; c.beginPath(); c.ellipse(x, y, e[0], e[1], -0.05, 0, TAU); c.fill(); });
    },
    titan(c, w, h) {   // Saturn through orange haze, over a lake of methane
      c.fillStyle = lin(c, 0, 0, 0, h, ['#2b1a06', '#6b430e', '#b87a1c', '#dca047']); c.fillRect(0, 0, w, h);
      const x = w * 0.75, y = h * 0.52; c.globalAlpha = 0.62; c.save(); c.translate(x, y); c.rotate(-0.35); c.strokeStyle = '#f3dca6'; c.lineWidth = 6; c.beginPath(); c.ellipse(0, 0, 56, 13, 0, Math.PI, TAU); c.stroke();
      disc(c, 0, 0, 27, lin(c, 0, -27, 0, 27, ['#f6e2b0', '#d9a855', '#f0d090', '#b57f35'])); c.beginPath(); c.ellipse(0, 0, 56, 13, 0, 0, Math.PI); c.stroke(); c.restore(); c.globalAlpha = 1;
      ridge(c, w, h - 44, h, 40, 61, '#6a430f', 0.05);
      c.fillStyle = lin(c, 0, h - 44, 0, h, ['#8d611f', '#33200a']); c.fillRect(0, h - 44, w, 44);
      const r = dice(8); for (let k = 0; k < 26; k++) { const q = r(), a = 8 + q * 26; c.fillStyle = 'rgba(255,214,130,.28)'; c.fillRect(r() * w, h - 40 + q * 36, a, 1.2); }
      ridge(c, w, h + 2, h, 18, 50, '#1f1204', 0.12);
    }
  };
  function shutters(c, w, h) {   // the world is a secret until the answer is in
    c.fillStyle = lin(c, 0, 0, 0, h, ['#17414c', '#0f323c']); c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 17) { box(c, 0, y, w, 16, 0, lin(c, 0, y, 0, y + 16, ['#2c5f6b', '#1c4854', '#10323b'])); }
    text(c, '?', w * 0.78, h * 0.68, h * 0.3, 'rgba(255,201,74,.32)');
    [0.02, 0.98].forEach(q => box(c, w * q - 5, 0, 10, h, 0, lin(c, w * q - 5, 0, w * q + 5, 0, ['#0b2830', '#3a7480', '#0b2830'])));
  }

  // ---------- room, stand and scale: painted once ----------
  function room(c, g, s, hidden) {
    const [x, y] = g.pivot, D = g.desk;
    c.clearRect(0, 0, g.w, g.h);
    c.save(); c.beginPath(); c.rect(0, 0, g.w, D); c.clip();
    hidden ? shutters(c, g.w, D) : SKY[s.world](c, g.w, D);
    c.fillStyle = lin(c, 0, 0, 0, D, ['rgba(4,20,28,.5)', 'rgba(4,20,28,.12)', 'rgba(4,20,28,0)']); c.fillRect(0, 0, g.w, D);
    // ribs of the glass dome
    if (!hidden) { c.strokeStyle = 'rgba(225,245,250,.17)'; c.lineWidth = 2.4; [0.62, 0.3].forEach(q => { c.beginPath(); c.ellipse(g.w / 2, D, g.w * q, D * 1.02, 0, Math.PI, TAU); c.stroke(); }); c.beginPath(); c.ellipse(g.w / 2, D * 0.62, g.w * 0.62, 24, 0, 0, Math.PI); c.stroke(); }
    c.restore();
    // desk
    c.fillStyle = lin(c, 0, D, 0, g.h, ['#a05c2f', '#7a411f', '#542a12']); c.fillRect(0, D, g.w, g.h - D);
    c.strokeStyle = 'rgba(30,10,0,.22)'; c.lineWidth = 1;
    for (let q = D + 9; q < g.h; q += 8) { c.beginPath(); c.moveTo(0, q); for (let p = 0; p <= g.w; p += 65) c.quadraticCurveTo(p + 32, q + Math.sin(p * 0.02 + q) * 3, p + 65, q + Math.sin(p * 0.013 + q * 2) * 2); c.stroke(); }
    c.fillStyle = '#c98a55'; c.fillRect(0, D, g.w, 3); c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(0, D + 3, g.w, 3);
    // cross bar and the clamp that grips the thread
    box(c, -4, y - 27, g.w + 8, 11, 0, lin(c, 0, y - 27, 0, y - 16, ['#f2f6f6', '#a9b8bc', '#55686f']));
    box(c, x - 19, y - 32, 38, 21, 4, lin(c, 0, y - 32, 0, y - 11, ['#ffe9a6', '#d3a02c', '#80590c']));
    box(c, x - 11, y - 12, 10.4, 12, 1.5, '#b88450'); box(c, x + 0.6, y - 12, 10.4, 12, 1.5, '#b88450'); disc(c, x + 14, y - 21.5, 4, '#8a6114'); line(c, [[x + 11.5, y - 24], [x + 16.5, y - 19]], '#fff0bd', 1);
    // protractor
    if (!s.ruler) {
      const R = 74; c.fillStyle = 'rgba(8,44,54,.5)'; c.beginPath(); c.moveTo(x, y); c.arc(x, y, R + 4, 30 * RAD, 150 * RAD); c.closePath(); c.fill();
      for (let a = -60; a <= 60; a += 2) { const l = a % 10 ? 4 : 9, sn = Math.sin(a * RAD), cs = Math.cos(a * RAD); line(c, [[x + R * sn, y + R * cs], [x + (R - l) * sn, y + (R - l) * cs]], 'rgba(230,248,250,.85)', a % 10 ? 0.6 : 1.2); if (a % 20 === 0 && Math.abs(a) > 20) text(c, String(Math.abs(a)), x + (R - 17) * sn, y + (R - 17) * cs, 9.5, '#e6f8fa'); }
    }
    // metre scale, zero at the support
    const sx = x + 9, len = 126 * g.px;
    box(c, sx + 3, y + 3, 21, len, 2, 'rgba(0,0,0,.35)'); box(c, sx, y - 3, 21, len, 2, lin(c, sx, 0, sx + 21, 0, ['#fff9e4', '#fff0c4', '#ecd596']));
    for (let k = 0; k <= 122; k++) { const v = y + k * g.px, big = k % 10 === 0; if (big || k % 2 === 0) line(c, [[sx, v], [sx + (big ? 7 : 3.4), v]], '#10282f', big ? 1.1 : 0.45); if (big) text(c, String(k), sx + 19.5, v + (k ? 0 : 1.5), 7.6, '#10282f', 'right'); }
    // the mark at the resting place, for timing
    box(c, x - 13, D - 4, 26, 5, 2, '#0c1a20'); poly(c, [[x, D - 22], [x - 5, D - 4], [x + 5, D - 4]], B_COL);
  }
  const place = (g, s, th = s.th) => { const l = s.top * g.px + radius(s); return { x: g.pivot[0] + Math.sin(th) * l, y: g.pivot[1] + Math.cos(th) * l }; };   // centre of the bob as drawn
  const radius = s => 7 + s.d * 1.9;

  function ball(c, x, y, r, kind) {
    const m = METAL[kind], g = c.createRadialGradient(x - r * 0.38, y - r * 0.42, r * 0.06, x, y, r);
    g.addColorStop(0, m[0]); g.addColorStop(0.45, m[1]); g.addColorStop(1, m[2]); disc(c, x, y, r, g);
    if (kind === 'wood') { c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); c.strokeStyle = 'rgba(90,45,10,.45)'; c.lineWidth = Math.max(0.8, r * 0.05); [0.3, 0.6, 0.95].forEach(q => { c.beginPath(); c.ellipse(x + r * 0.35, y, r * q, r * q * 1.5, 0.3, 0, TAU); c.stroke(); }); c.restore(); }
  }
  // Everything that moves. `trail` holds the last few angles, `grip` shows that the bob can be taken.
  function pendulum(c, g, s, { trail = [], grip = false }) {
    const [x, y] = g.pivot, r = radius(s), p = place(g, s);
    if (s.ruler) ruler(c, g, s);
    c.setLineDash([3, 5]); line(c, [[x, y], [x, y + s.top * g.px]], 'rgba(255,95,162,.55)', 1); c.setLineDash([]);
    trail.forEach((th, k) => { const q = place(g, s, th); disc(c, q.x, q.y, r * (0.45 + 0.5 * k / trail.length), 'rgba(255,236,190,' + (0.13 * k / trail.length).toFixed(3) + ')'); });
    if (s.phase === 'held') { c.strokeStyle = 'rgba(255,95,162,.9)'; c.lineWidth = 1.6; c.beginPath(); const a = Math.PI / 2 - s.th; c.arc(x, y, 34, Math.min(a, Math.PI / 2), Math.max(a, Math.PI / 2)); c.stroke(); }
    line(c, [[x, y], [p.x, p.y]], 'rgba(0,0,0,.35)', 2.6); line(c, [[x, y], [p.x, p.y]], '#fffaf0', 1.3);
    if (grip) { c.strokeStyle = B_COL; c.lineWidth = 2; c.beginPath(); c.arc(p.x, p.y, r + 6, 0, TAU); c.stroke(); [-1, 1].forEach(k => poly(c, [[p.x + k * (r + 17), p.y], [p.x + k * (r + 10), p.y - 5], [p.x + k * (r + 10), p.y + 5]], B_COL)); }
    disc(c, p.x + 2, p.y + 3, r, 'rgba(0,0,0,.3)'); ball(c, p.x, p.y, r, s.bob);
  }
  const rulerY = (g, s) => g.pivot[1] + s.top * g.px + 2 * radius(s) + 9;
  function ruler(c, g, s) {   // the sideways scale under the bob, in cm from its zero
    const x = g.pivot[0] + s.shift * g.px, y = rulerY(g, s), w = 15 * g.px;
    box(c, x - w - 6 + 3, y + 4, 2 * w + 12, 17, 2, 'rgba(0,0,0,.4)'); box(c, x - w - 6, y, 2 * w + 12, 17, 2, '#fff6d8');
    for (let k = -15; k <= 15; k++) { const v = x + k * g.px; line(c, [[v, y], [v, y + (k % 5 ? 4 : 7)]], '#10282f', k % 5 ? 0.6 : 1.1); if (k % 10 === 0) text(c, String(Math.abs(k)), v, y + 12.5, 8, '#10282f'); }
  }

  // ---------- magnifiers ----------
  function lens(c, x, y, r, color, name, inside) {
    disc(c, x + 3, y + 5, r + 4, 'rgba(0,0,0,.4)');
    c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = '#dbe6e6'; c.fill(); c.clip(); inside(); c.restore();
    c.lineWidth = 6; c.strokeStyle = color; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke();
    c.lineWidth = 1.5; c.strokeStyle = 'rgba(255,255,255,.65)'; c.beginPath(); c.arc(x, y, r + 1.5, Math.PI * 1.05, Math.PI * 1.45); c.stroke();
    c.font = '600 12px ' + SANS; const w = Math.min(2 * r, c.measureText(name).width + 16);
    box(c, x - w / 2, y + r - 9, w, 19, 9.5, color); c.fillStyle = '#083f4b'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(name, x, y + r + 1, w - 8);
  }
  // The top of the bob against the metre scale. The magnifier stays where the bob hangs, so a swinging bob passes through it.
  function lengthLens(c, g, s, name) {
    const [x, y] = g.glass[0], r = g.r, u = g.cm;
    lens(c, x, y, r, A_COL, name, () => {
      const tx = x - r * 0.5, bx = tx + s.top * Math.sin(s.th) * u, by = y - s.top * (1 - Math.cos(s.th)) * u, R = s.d / 2 * u;
      line(c, [[bx - Math.sin(s.th) * 3 * r, by - Math.cos(s.th) * 3 * r], [bx, by]], '#7b5a2a', 2.6);
      ball(c, bx + Math.sin(s.th) * R, by + Math.cos(s.th) * R, R, s.bob);
      const e = x - r * 0.06; c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(e - 3, y - r, 4, 2 * r); c.fillStyle = '#fff6d8'; c.fillRect(e, y - r, 2 * r, 2 * r);
      for (let k = Math.ceil((s.top - r / u) * 10 - 1e-6); k <= (s.top + r / u) * 10; k++) {
        if (k < 0) continue;
        const v = y + (k / 10 - s.top) * u, big = k % 10 === 0;
        line(c, [[e, v], [e + r * (big ? 0.36 : k % 5 ? 0.17 : 0.27), v]], '#10282f', big ? 1.8 : 1);
        if (big) text(c, String(k / 10), e + r * 0.62, v, r * 0.28, '#10282f');
      }
      line(c, [[x - r, y], [e + r * 0.36, y]], '#c4126a', 1.4);
    });
  }
  // The angle of the thread on the protractor, or the place of the bob on the sideways scale. It follows the bob.
  function swingLens(c, g, s, name) {
    const [x, y] = g.glass[1], r = g.r, cm = s.ruler, u = cm ? g.cm : g.deg, per = cm ? 10 : 1, tens = cm ? 10 : 5;
    const value = cm ? (s.top + s.d / 2) * Math.sin(s.th) - s.shift : s.th / RAD, edge = y - r * 0.1;
    lens(c, x, y, r, B_COL, name, () => {
      c.fillStyle = '#fff6d8'; c.fillRect(x - r, edge, 2 * r, 2 * r);
      if (cm) ball(c, x, edge - s.d / 2 * u - 3, s.d / 2 * u, s.bob); else line(c, [[x, y - r], [x, edge]], '#7b5a2a', 2.6);
      for (let k = Math.ceil((value - r / u) * per); k <= (value + r / u) * per; k++) {
        if (Math.abs(k) > (cm ? 150 : 60)) continue;
        const q = x + (k / per - value) * u, big = k % tens === 0, half = cm ? k % 5 === 0 : false;
        line(c, [[q, edge], [q, edge + r * (big ? 0.27 : half ? 0.2 : 0.12)]], '#10282f', big ? 1.8 : 1);
        if (big) text(c, String(Math.abs(k / per)), q, edge + r * 0.44, r * 0.29, '#10282f');
      }
      text(c, cm ? 'cm' : '°', x + r * 0.5, edge + r * 0.68, r * 0.2, '#46606a');
      line(c, [[x, edge - (cm ? 3 : r * 0.35)], [x, edge + r * 0.27]], '#c4126a', 1.6);
    });
  }

  // ---------- vernier callipers, as an SVG for the page ----------
  function callipers(d, kind) {
    const u = 172, w = 344, from = d - 0.62, X = v => (v - from) * u, m = METAL[kind], out = [], t = (a, x1, y1, x2, y2) => out.push(`<path d="M${x1.toFixed(1)} ${y1}L${x2.toFixed(1)} ${y2}" ${a || ''}/>`);
    // whole tool, small: the ball between the jaws
    const s = 23, j = 40 + d * s;
    out.push(`<defs><radialGradient id="bobFill" cx=".35" cy=".3"><stop offset="0" stop-color="${m[0]}"/><stop offset=".5" stop-color="${m[1]}"/><stop offset="1" stop-color="${m[2]}"/></radialGradient></defs>`);
    out.push(`<path class="steel" d="M22 12H330V30H40V84L22 70Z"/><path class="slide" d="M${j} 9H${j + 96}V37H${j + 18}V70L${j} 84Z"/><circle cx="${40 + d * s / 2}" cy="${31 + d * s / 2}" r="${d * s / 2}" fill="url(#bobFill)"/>`);
    // close-up of the two scales
    out.push(`<rect class="paper" x="0" y="104" width="${w}" height="54"/><rect class="slide" x="${X(d) - 26}" y="158" width="${w}" height="54"/><text class="unit" x="4" y="178">cm</text>`);
    for (let k = Math.ceil(from * 10); X(k / 10) < w; k++) { const x = X(k / 10), big = k % 10 === 0; t(big ? 'class="bold"' : '', x, 158, x, big ? 132 : k % 5 ? 146 : 139); if (big || k % 5 === 0) out.push(`<text x="${x.toFixed(1)}" y="126">${(k / 10).toFixed(1)}</text>`); }
    for (let k = 0; k <= 10; k++) { const x = X(d + k * 0.09); t(k % 5 ? '' : 'class="bold"', x, 158, x, k % 5 ? 172 : 180); out.push(`<text class="small" x="${x.toFixed(1)}" y="196">${k}</text>`); }
    return `<svg viewBox="0 0 ${w} 212" aria-hidden="true">${out.join('')}</svg>`;
  }

  const api = { TALL, WIDE, A_COL, B_COL, COLOR, room, pendulum, place, radius, lengthLens, swingLens, callipers, text, line, disc };
  root.PendulumDraw = api;
})(typeof window !== 'undefined' ? window : globalThis);
