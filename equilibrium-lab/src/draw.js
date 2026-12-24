/* Pictures of the five benches. Knows nothing about words: it is given what stands on the bench (b), how far the waiting has gone (b.q, 0 to 1) and whether it is going on (b.busy).
   b.secret: in Practical Mode the picture shows a letter and never what the student has to find out.
   Sizes are in scene units: 390 x 464 on a phone and 650 x 440 on a wide screen. Only formulas, letters and numbers are written on the canvas. */
(function (root) {
  const K = root.EquilibriumKernel || require('./kernel.js');
  const TAU = Math.PI * 2, NUM = '"OL Barlow", "Segoe UI", Roboto, sans-serif';
  const TALL = { w: 390, h: 464, desk: 402, mid: 195, lens: [306, 170] }, WIDE = { w: 650, h: 440, desk: 376, mid: 325, lens: [536, 160] };
  const INK = '#10282f', PINK = '#c4126a', LINE = 'rgba(92,128,138,.9)', FORMULA = { iron: 'Fe³⁺', thio: 'SCN⁻', alkali: 'OH⁻', water: 'H₂O', acid: 'HCl' };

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

  // ---------- instruments and glass ----------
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

  // A test tube.  level: height of the liquid;  inside: drawn before the glass
  function tube(c, x, base, w, h, level, fill, inside, glass = 'rgba(244,250,251,.8)') {
    c.save(); c.beginPath(); c.roundRect(x - w / 2, base - h, w, h, [3, 3, w / 2, w / 2]); c.clip(); c.fillStyle = glass; c.fillRect(x - w / 2, base - h, w, h); if (level > 0) { c.fillStyle = fill; c.fillRect(x - w / 2, base - level, w, level); c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(x - w / 2, base - level, w, 2); } if (inside) inside(); c.restore();
    c.strokeStyle = LINE; c.lineWidth = 2.4; c.beginPath(); c.roundRect(x - w / 2, base - h, w, h, [3, 3, w / 2, w / 2]); c.stroke(); line(c, [[x - w / 2 - 4, base - h], [x + w / 2 + 4, base - h]], '#e6f3f5', 5); box(c, x - w / 2 + 6, base - h + 14, 4, h - 40, 2, 'rgba(255,255,255,.6)');
  }
  function bottle(c, x, base, s, col) {   // a dropper bottle with its label
    oval(c, x + 3, base, 27, 5, 'rgba(0,0,0,.28)'); box(c, x - 24, base - 66, 48, 66, 8, lin(c, x - 24, 0, x + 24, 0, ['#8a5a2c', '#c08a4e', '#7a4a20'])); box(c, x - 9, base - 80, 18, 16, 3, '#6a4020'); box(c, x - 7, base - 104, 14, 26, 7, '#3b2a2a'); box(c, x - 20, base - 50, 40, 32, 3, '#fffdf2'); let z = 21; c.font = '600 ' + z + 'px ' + NUM; while (c.measureText(s).width > 36 && z > 10) c.font = '600 ' + --z + 'px ' + NUM; text(c, s, x, base - 33.5, z, col || INK);
  }
  function dropper(c, x, y, col, time, top) {   // it stands over a tube and lets drops fall down to `top`
    box(c, x - 8, y - 62, 16, 26, 8, '#3b2a2a'); box(c, x - 5, y - 38, 10, 28, 2, 'rgba(240,248,250,.95)'); box(c, x - 4, y - 30, 8, 20, 1, col); poly(c, [[x - 5, y - 10], [x + 5, y - 10], [x + 1.5, y + 4], [x - 1.5, y + 4]], 'rgba(240,248,250,.95)'); const p = (time * 2.2) % 1; disc(c, x, y + 8 + p * (top - y - 8), 3, col);
  }
  function heap(c, x, y, r, col, n = 60) { for (let i = 0; i < n; i++) { const s = SPOT[i]; disc(c, x + s.u * r, y - s.v * r * 0.5 * (1 - Math.abs(s.u)), 2.2, i % 5 ? col : shade(col, -0.12)); } }
  // A strip of colours with the numbers 0 to 10
  function strip(c, g, paint) { const wide = g.w > 500, n = 11, x0 = wide ? 76 : 19, y = 82, s = (g.w - 2 * x0) / n; card(c, x0 - 8, y - 8, g.w - 2 * x0 + 16, 58); for (let i = 0; i < n; i++) { box(c, x0 + i * s + 1, y, s - 2, 28, 2, paint(i)); c.strokeStyle = 'rgba(90,80,50,.35)'; c.lineWidth = 1; c.strokeRect(x0 + i * s + 1, y, s - 2, 28); text(c, String(i), x0 + i * s + s / 2, y + 39, 15, INK); } }

  // ---------- iron(III) and thiocyanate ----------
  const blood = (red, iron) => { const d = 1 - Math.exp(-13 * red); return red > 0 ? mix('#f08a3c', '#780006', Math.min(1, d)) : iron ? '#f6ecbf' : '#e6f0f2'; };
  function redBench(c, g, b, time) {
    const D = g.desk, wide = g.w > 500, q = b.n ? 1 : b.busy ? step(b.q, 0.25, 0.95) : 0, was = K.mixture({ tube: b.tube, add: 'water' }), is = K.mixture(b), iron = b.tube !== 'thio', at = wide ? [230, 330] : [118, 208], X = wide ? 456 : 318, base = D - 20, H = 186;
    card(c, at[0] - 62, D - 232, at[1] - at[0] + 124, 226);
    const col = blood(was.red, iron), end = is.solid ? (iron && b.tube === 'red' ? '#efe3c4' : '#eef0e4') : blood(is.red, iron || b.add === 'iron');
    box(c, at[0] - 48, D - 34, at[1] - at[0] + 96, 30, 5, lin(c, 0, D - 34, 0, D, ['#b98549', '#8a5c2a']));   // the rack
    tube(c, at[0], base, 46, H, 92 + 14 * q, col); tube(c, at[1], base, 46, H, 92 + 14 * q, mix(col, end, q), () => {
      if (!is.solid || q <= 0) return; for (let i = 0; i < 170; i++) { const s = SPOT[i], fall = Math.max(0, q * 1.5 - s.r * 0.5), Y = Math.min(base - 5 - s.v * 26, base - 100 + s.v * 60 + fall * 70); c.globalAlpha = Math.min(1, q * 2); oval(c, at[1] + s.u * 21, Y, 4.5, 3, i % 3 ? '#a4511c' : '#8a3f12'); } c.globalAlpha = 1;
    });
    const rung = D - 74; box(c, at[0] - 48, rung, at[1] - at[0] + 96, 9, 3, 'rgba(168,118,62,.55)');
    label(c, 'H₂O', at[0], D - 14, 70); label(c, b.name || FORMULA[b.add], at[1], D - 14, 70);
    label(c, { red: 'Fe³⁺ + SCN⁻', iron: 'Fe³⁺', thio: 'SCN⁻' }[b.tube], (at[0] + at[1]) / 2, D - 238, 150);   // what is in both tubes
    if (b.busy && b.q < 0.7) { dropper(c, at[0], D - 214, 'rgba(190,214,222,.95)', time, base - 100); dropper(c, at[1], D - 214, 'rgba(190,214,222,.95)', time, base - 100); }
    bottle(c, X, D + 10, b.name || FORMULA[b.add], b.name ? PINK : INK);
    const L = [wide ? 540 : 318, wide ? 176 : 190], R = wide ? 68 : 56; look(c, L[0], L[1], R, [at[1] + 18, base - 60], () => {   // both colours side by side
      box(c, L[0] - R, L[1] - R, R, 2 * R, 0, col); box(c, L[0], L[1] - R, R, 2 * R, 0, mix(col, end, q)); if (is.solid && q > 0.2) for (let i = 0; i < 60; i++) { const s = SPOT[i + 90]; c.globalAlpha = q; oval(c, L[0] + 5 + (s.u + 1) * R / 2, L[1] - R + s.v * 2 * R, 8, 5, i % 3 ? '#a4511c' : '#8a3f12'); } c.globalAlpha = 1; line(c, [[L[0], L[1] - R], [L[0], L[1] + R]], '#fff', 3);
    });
  }

  // ---------- pink and blue cobalt ----------
  const HUES = ['#f2a3b8', '#e79abf', '#d98fc6', '#c884cb', '#b479d0', '#9f70d3', '#8867d4', '#705fd2', '#5857ce', '#404fc8', '#2747c0'];
  const cobaltHue = v => { const i = Math.max(0, Math.min(9, Math.floor(v))); return mix(HUES[i], HUES[i + 1], Math.max(0, Math.min(1, v - i))); };
  function cobaltBench(c, g, b, time) {
    const D = g.desk, wide = g.w > 500, q = b.n ? 1 : b.busy ? step(b.q, 0.1, 0.95) : 0, x = wide ? 214 : 128, from = K.blue({ add: 'none', t: 20 }), v = from + (q ? (K.blue(b) - from) * q : 0), X = wide ? 384 : 330, hide = !!b.bath, t = hide ? 20 : b.t;
    strip(c, g, cobaltHue); card(c, x - 98, D - 236, 206, 230);
    poly(c, [[x - 76, D - 22], [x + 76, D - 22], [x + 84, D + 4], [x - 84, D + 4]], lin(c, 0, D - 22, 0, D, ['#dfe6e8', '#9fb0b5'])); oval(c, x, D - 21, 60, 6, !hide && t > 25 ? '#b8442a' : '#56666b');   // a hot plate
    if (!hide && t > 25) disc(c, x + 62, D - 9, 4, '#ff5a36'); else disc(c, x + 62, D - 9, 4, '#6d7f84');
    beaker(c, x, D - 24, 132, 126, 104, 'rgba(160,206,222,.26)', null); tube(c, x, D - 34, 50, 184, 92, cobaltHue(v)); if (!hide && t <= 10) for (let i = 0; i < (t ? 5 : 11); i++) { const s = SPOT[i * 4 + 2], a = x + (i % 2 ? 1 : -1) * (32 + s.r * 20), y = D - 122 + s.v * 26; c.save(); c.translate(a, y); c.rotate(s.p); box(c, -9, -9, 18, 18, 4, 'rgba(244,252,255,.85)'); c.strokeStyle = 'rgba(120,170,190,.8)'; c.lineWidth = 1.2; c.strokeRect(-8, -8, 16, 16); c.restore(); }
    if (!hide && t >= 60) for (let i = 0; i < 5; i++) { const s = SPOT[i * 9 + 2], p = (time * 0.3 + s.v) % 1, a = x + s.u * 56; c.strokeStyle = 'rgba(255,255,255,' + (0.6 * (1 - p)).toFixed(2) + ')'; c.lineWidth = 3; c.beginPath(); c.moveTo(a, D - 132 - p * 40); c.quadraticCurveTo(a + 8, D - 144 - p * 40, a, D - 156 - p * 40); c.stroke(); }
    if (hide) label(c, 'X', x + 82, D - 172, 60); else thermometer(c, x + 52, D - 178, D - 34, b.t * 0.8, ''), label(c, b.t + ' °C', x + 72, D - 192, 74);
    if (b.add !== 'none') { bottle(c, X, D + 10, b.name || FORMULA[b.add], b.name ? PINK : INK); if (b.busy && b.q < 0.55) dropper(c, x, D - 214, 'rgba(190,214,222,.95)', time, D - 126); }
    const L = wide ? [540, 236] : [312, 226], R = wide ? 70 : 60; look(c, L[0], L[1], R, [x + 18, D - 76], () => box(c, L[0] - R, L[1] - R, 2 * R, 2 * R, 0, cobaltHue(v)));
  }

  // ---------- a pH meter ----------
  const UNIVERSAL = [[0, '#c8102e'], [3, '#d8322a'], [4, '#e8702a'], [5, '#f0a02c'], [6, '#f0d43a'], [7, '#6fb544'], [8, '#2f9a72'], [9, '#2b7fa6'], [10, '#3a56a8'], [11, '#5a3a9a'], [14, '#4a2070']];
  const universal = p => { let i = 0; while (i < UNIVERSAL.length - 2 && UNIVERSAL[i + 1][0] < p) i++; const [a, u] = UNIVERSAL[i], [z, v] = UNIVERSAL[i + 1]; return mix(u, v, Math.max(0, Math.min(1, (p - a) / (z - a)))); };
  function phBench(c, g, b, time) {
    const D = g.desk, wide = g.w > 500, q = b.n ? 1 : b.busy ? step(b.q, 0.35, 0.95) : 0, x = wide ? 236 : 132, from = b.liquid === 'acid' ? 2.88 : 11.12, now = K.reading(b), p = q ? from + (now - from) * q : from, X = wide ? 470 : 306, col = rgba(universal(p), 0.78);   // the colour before the run is the same for every strength
    card(c, x - 98, D - 246, 196, 242); beaker(c, x, D - 4, 148, 138, 96, col, null);
    label(c, b.liquid === 'acid' ? 'CH₃COOH' : 'NH₃', x, D + 20, 120);
    line(c, [[x + 34, D - 246], [x + 34, D - 150]], '#3c4a4e', 4); box(c, x + 27, D - 164, 14, 122, 6, 'rgba(228,240,243,.9)'); box(c, x + 30, D - 60, 8, 14, 4, '#f2b84b'); box(c, x + 25, D - 176, 18, 22, 4, '#2a3a3f');   // the glass electrode
    const bx = wide ? 470 : 300, by = wide ? 116 : 96; c.strokeStyle = '#3c4a4e'; c.lineWidth = 4; c.beginPath(); c.moveTo(x + 34, D - 244); c.quadraticCurveTo(x + 40, by + 60, bx - 74, by + 40); c.stroke();
    box(c, bx - 74, by - 6, 156, 116, 12, 'rgba(12,44,46,.25)'); box(c, bx - 78, by - 12, 156, 116, 12, lin(c, 0, by, 0, by + 110, ['#1f7479', '#0f4f58'])); box(c, bx - 64, by + 4, 128, 56, 6, '#d9f2c4'); text(c, b.n ? now.toFixed(2) : b.busy && b.q > 0.4 ? p.toFixed(1) : '–.––', bx + 4, by + 33, 38, '#16302a'); text(c, 'pH', bx - 44, by + 82, 18, '#fff'); for (let i = 0; i < 3; i++) disc(c, bx - 6 + i * 26, by + 82, 8, i ? '#cfe3e0' : PINK);
    if (b.g) {   // the salt, first on a watch glass and then in the beaker
      const drop = b.n ? 1 : b.busy ? step(b.q, 0, 0.35) : 0; oval(c, X, D + 10, 52, 9, 'rgba(236,246,248,.95)'); c.strokeStyle = LINE; c.lineWidth = 1.5; c.beginPath(); c.ellipse(X, D + 10, 52, 9, 0, 0, TAU); c.stroke(); if (drop < 1) heap(c, X, D + 7, 14 + 7 * b.g, '#fdfdfb', Math.round(60 * (1 - drop)) + 1);
      label(c, (b.name ? b.name + '  ' : '') + b.g + ' g', X, D + 36, 110); if (b.busy && b.q < 0.5) for (let i = 0; i < 26; i++) { const s = SPOT[i + 40], f = (time * 1.4 + s.v) % 1; disc(c, x - 24 + s.u * 20, D - 170 + f * 130, 2, '#ffffff'); }
    }
    if (b.busy) { const a = Math.sin(time * 7) * 14; line(c, [[x - 30 + a, D - 14], [x - 40 + a / 2, D - 170]], 'rgba(220,238,242,.95)', 5); }
  }

  // ---------- titration of a sealed tube ----------
  function esterBench(c, g, b, time) {
    const D = g.desk, wide = g.w > 500, q = b.n ? 1 : b.busy ? step(b.q, 0.15, 0.97) : 0, V = q ? K.reading(b) * q : 0, x = wide ? 290 : 172, top = 26, H = 238, k = (H - 22) / 50, Y = v => top + 14 + v * k, end = b.n || (b.busy && b.q > 0.96);
    card(c, x - 74, D - 118, 148, 114);
    box(c, x - 74, D - 6, 112, 8, 3, '#5b6b70'); box(c, x - 66, 20, 7, D - 24, 3, lin(c, x - 66, 0, x - 59, 0, ['#7d8d93', '#eef4f5', '#75868c'])); box(c, x - 62, top + 74, 54, 7, 3, '#4d5c61');   // stand and clamp
    box(c, x - 10, top, 20, H, 3, 'rgba(244,250,251,.92)'); box(c, x - 8, Y(V), 16, top + H - Y(V), 0, 'rgba(150,200,216,.55)'); c.strokeStyle = LINE; c.lineWidth = 2; c.strokeRect(x - 10, top, 20, H); for (let i = 0; i <= 50; i += 2) { const big = i % 10 === 0; line(c, [[x + 10, Y(i)], [x + (big ? 1 : 5), Y(i)]], INK, big ? 1.4 : 0.8); if (big) text(c, String(i), x + 14, Y(i), 13, INK, 'left'); }
    box(c, x - 4, top + H, 8, 26, 2, 'rgba(236,246,248,.95)'); box(c, x - 13, top + H + 6, 26, 8, 4, '#2f7f98'); if (b.busy && !end) { const p = (time * 3) % 1; disc(c, x, top + H + 28 + p * 18, 2.6, '#8fc4d8'); }
    flask(c, x, D - 6, 96, 92, 34, end ? 'rgba(244,150,190,.55)' : 'rgba(222,238,243,.8)', null, true); label(c, 'NaOH', x - (wide ? 104 : 96), 40, 74);
    // the row of sealed tubes, and the day on a calendar page
    const X = wide ? 92 : 48, no = { blank: '0', one: '1', two: '2', three: '3' }[b.flask], gone = b.busy || b.n; box(c, X - 30, D - 26, 60, 24, 4, lin(c, 0, D - 26, 0, D, ['#b98549', '#8a5c2a'])); tube(c, X, D - 12, 34, 116, gone ? 0 : 60, 'rgba(232,240,226,.95)'); if (!gone) box(c, X - 20, D - 142, 40, 16, 4, '#7a3a20'); label(c, no, X, D + 18, 50);
    const cx = wide ? 96 : 50, cy = wide ? 176 : 196; box(c, cx - 31, cy - 32, 66, 70, 5, 'rgba(12,44,46,.24)'); box(c, cx - 34, cy - 36, 66, 70, 5, '#fffdf6'); box(c, cx - 34, cy - 36, 66, 17, 5, PINK); disc(c, cx - 16, cy - 37, 3.5, '#8f9da3'); disc(c, cx + 14, cy - 37, 3.5, '#8f9da3'); text(c, String(b.day), cx - 1, cy + 8, 36, INK);
    // the scale of the burette through a lens: a line for each 0.1 mL, and 0 is at the top
    const L = wide ? [500, 190] : [306, 168], R = wide ? 86 : 72, u = 10; c.strokeStyle = 'rgba(16,40,47,.55)'; c.lineWidth = 2; c.setLineDash([5, 5]); c.beginPath(); c.moveTo(L[0], L[1]); c.lineTo(x + 6, Y(V)); c.stroke(); c.setLineDash([]); disc(c, x, Y(V), 4, PINK); disc(c, L[0] + 3, L[1] + 5, R + 5, 'rgba(12,44,46,.25)');
    c.save(); c.beginPath(); c.arc(L[0], L[1], R, 0, TAU); c.clip(); c.fillStyle = '#fffdf6'; c.fillRect(L[0] - R, L[1] - R, 2 * R, 2 * R); c.fillStyle = 'rgba(150,200,216,.6)'; c.beginPath(); c.moveTo(L[0] - R, L[1] - 9); c.quadraticCurveTo(L[0] - R * 0.3, L[1] + 9, L[0] + R * 0.4, L[1] - 9); c.lineTo(L[0] + R * 0.4, L[1] + R); c.lineTo(L[0] - R, L[1] + R); c.closePath(); c.fill();
    const mid = Math.round(V * 100) / 10, X0 = L[0] + R * 0.4; line(c, [[X0, L[1] - R], [X0, L[1] + R]], LINE, 2.5); for (let i = Math.max(0, Math.floor(mid - R / u)); i <= mid + R / u && i <= 500; i++) { const y = L[1] + (i - mid) * u, big = i % 10 === 0; line(c, [[X0, y], [X0 - (big ? 34 : i % 5 ? 15 : 24), y]], INK, big ? 2 : 1.2); if (big) text(c, String(i / 10), X0 + 4, y + 0.5, 17, INK, 'left'); } c.restore(); rim(c, L[0], L[1], R); label(c, 'mL', L[0], L[1] + R + 6, 60);
  }

  // ---------- five changes and the way back ----------
  const TINT = { blue: '#2f74c8', white: '#f6f7f4', yellow: '#f2d02c', orange: '#ec7a1c', green: '#4f9a72', black: '#262426' };
  function changeBench(c, g, b, time) {
    const D = g.desk, x = g.mid - (g.w > 500 ? 60 : 52), liquid = b.thing === 'chromate', col = K.CHANGES[b.thing], on = b.busy || b.n, q = b.n ? 1 : b.busy ? b.q : 0, there = b.stage === 'there' ? step(q, 0.2, 0.95) : b.stage === 'back' && on ? 1 : 0, back = b.stage === 'back' ? step(q, 0.25, 0.95) : 0;
    const base = D - 104, H = 210, hue = i => TINT[col[i]] || TINT.white, now = back ? mix(hue(1), hue(2), back) : mix(hue(0), hue(1), there), ring = b.thing === 'ammonium', wet = b.stage === 'back' && !ring && !liquid ? 26 * step(q, 0.1, 0.5) : 0;
    box(c, x - 88, D - 327, 184, 326, 4, 'rgba(12,44,46,.24)'); box(c, x - 92, D - 332, 184, 326, 4, lin(c, 0, D - 332, 0, D, ['#86a9b3', '#6f95a0']));   // grey-blue, so that white and black solids both show
    box(c, x - 90, D - 6, 120, 8, 3, '#5b6b70'); box(c, x - 80, D - 330, 7, 326, 3, lin(c, x - 80, 0, x - 73, 0, ['#7d8d93', '#eef4f5', '#75868c'])); box(c, x - 76, D - 262, 52, 8, 3, '#4d5c61');
    tube(c, x, base, 58, H, liquid ? 84 + (there + back) * 14 : wet, liquid ? now : 'rgba(150,196,214,.6)', () => {
      if (liquid) return; const s0 = ring ? 1 - there : 1; if (s0 > 0.02) { c.globalAlpha = s0; const n = 130; for (let i = 0; i < n; i++) { const s = SPOT[i], X = x + s.u * 27, Y = base - 4 - s.v * 32; if (b.thing === 'copper') { c.save(); c.translate(X, Y); c.rotate(s.p); box(c, -4, -3, 8, 6, 1, i % 4 ? now : shade(now, 0.25)); c.restore(); } else disc(c, X, Y, 3.4, i % 5 ? now : shade(now, now === TINT.white ? -0.1 : 0.16)); } c.globalAlpha = 1; }
      if (ring) { const smoke = b.busy ? (b.stage === 'there' ? there : 1 - back) : b.stage === 'there' && b.n ? 0.55 : 0; for (let i = 0; i < 34 && smoke > 0; i++) { const s = SPOT[i * 3 + 1], p = (time * 0.25 + s.v) % 1; disc(c, x + s.u * 22, base - 30 - p * 130, 9 + 5 * s.r, 'rgba(255,255,255,' + (0.34 * smoke).toFixed(2) + ')'); } if (back > 0) for (let i = 0; i < 150; i++) { const s = SPOT[i], left = i % 2 ? -1 : 1; c.globalAlpha = back; disc(c, x + left * (27 - s.r * 11), base - 108 - s.v * 46, 3.4, i % 4 ? '#ffffff' : '#d9e0e0'); } c.globalAlpha = 1; }
    }, 'rgba(214,234,240,.35)');
    const hot = !liquid && b.stage === 'there' && b.busy; box(c, x - 26, D - 50, 52, 44, 8, lin(c, 0, D - 50, 0, D, ['rgba(200,226,234,.95)', 'rgba(120,170,196,.95)'])); box(c, x - 9, D - 60, 18, 12, 3, '#8f9da3'); if (liquid) { box(c, x - 34, D - 62, 68, 60, 4, lin(c, 0, D - 62, 0, D, ['#b98549', '#8a5c2a'])); }   // a spirit lamp, or a block when nothing is heated
    else if (hot) { const f = 1 + 0.08 * Math.sin(time * 17); oval(c, x, D - 78, 11, 22 * f, '#f39a22'); oval(c, x, D - 72, 6, 13 * f, '#fff0a8'); } else line(c, [[x, D - 60], [x, D - 68]], '#e9e4d4', 5);
    const adds = liquid ? (b.stage === 'there' ? 'H⁺' : b.stage === 'back' ? 'OH⁻' : '') : b.stage === 'back' && !ring ? 'H₂O' : '', B = g.w > 500 ? 420 : 324; if (adds) { bottle(c, B, D + 10, adds); if (b.busy && b.q < 0.7) dropper(c, x, D - 312, 'rgba(190,214,222,.95)', time, base - 60); }
    label(c, b.name, x + 58, D - 300, 60);
    const L = g.w > 500 ? [470, 170] : [312, 168], R = g.w > 500 ? 78 : 62, y0 = ring && back > 0.5 ? base - 130 : base - 24; look(c, L[0], L[1], R, [x + 16, y0], () => {
      box(c, L[0] - R, L[1] - R, 2 * R, 2 * R, 0, liquid ? now : wet ? '#8fb6c4' : '#86a9b3'); if (liquid) return; const seen = ring ? (back > 0.5 ? back : 1 - there) : 1, paint = ring ? TINT.white : now; c.globalAlpha = Math.max(0, seen); for (let i = 0; i < 90; i++) { const s = SPOT[i], X = L[0] + s.u * R, Y = L[1] + R - s.v * R * 1.35; if (b.thing === 'copper') { c.save(); c.translate(X, Y); c.rotate(s.p); box(c, -10, -7, 20, 14, 2, i % 3 ? paint : shade(paint, i % 2 ? 0.22 : -0.14)); c.restore(); } else disc(c, X, Y, 8, i % 3 ? paint : shade(paint, paint === TINT.white ? -0.12 : 0.18)); } c.globalAlpha = 1;
    });
  }

  const BENCH = { red: redBench, cobalt: cobaltBench, ph: phBench, ester: esterBench, change: changeBench };
  const api = { TALL, WIDE, room, bench: (c, g, b, time) => BENCH[b.kind](c, g, b, time) };
  root.EquilibriumDraw = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
