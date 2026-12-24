/* Pictures of the four benches. Knows nothing about words: it is given what stands on the bench (b), how far the run has gone (b.q, 0 to 1) and whether it is going on (b.busy).
   b.name: in Practical Mode the picture shows this letter and never what the student has to find out.
   Sizes are in scene units: 390 x 464 on a phone and 650 x 440 on a wide screen. Only formulas, letters and numbers are written on the canvas. */
(function (root) {
  const K = root.HardwaterKernel || require('./kernel.js');
  const TAU = Math.PI * 2, NUM = '"OL Barlow", "Segoe UI", Roboto, sans-serif';
  const TALL = { w: 390, h: 464, desk: 402 }, WIDE = { w: 650, h: 440, desk: 376 };
  const INK = '#10282f', PINK = '#c4126a', LINE = 'rgba(92,128,138,.9)', WATER = 'rgba(150,204,226,.5)', MILK = 'rgba(236,240,238,.92)';
  const FORMULA = { sodiumChloride: 'NaCl', potassiumNitrate: 'KNO₃', sodiumSulfate: 'Na₂SO₄', calciumChloride: 'CaCl₂', calciumNitrate: 'Ca(NO₃)₂', magnesiumSulfate: 'MgSO₄' };

  // ---------- brush helpers ----------
  function lin(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => (Array.isArray(s) ? g.addColorStop(s[0], s[1]) : g.addColorStop(i / (stops.length - 1), s))); return g; }
  function box(c, x, y, w, h, r, fill) { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
  function disc(c, x, y, r, fill) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function oval(c, x, y, a, b, fill) { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, TAU); c.fill(); }
  function line(c, pts, color, width) { c.strokeStyle = color; c.lineWidth = width; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.stroke(); }
  function poly(c, pts, fill) { c.fillStyle = fill; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.closePath(); c.fill(); }
  function text(c, s, x, y, size, color, align) { c.font = '600 ' + size + 'px ' + NUM; c.fillStyle = color; c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); }
  const part = (hex, s) => parseInt(hex.slice(1), 16) >> s & 255, hexOf = v => '#' + v.map(x => Math.round(x).toString(16).padStart(2, '0')).join('');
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

  // Grey-blue paper behind the glass, because foam, scum and lime are white
  const paper = (c, x, y, w, h) => { box(c, x + 4, y + 5, w, h, 5, 'rgba(12,44,46,.24)'); box(c, x, y, w, h, 5, lin(c, 0, y, 0, y + h, ['#5d8794', '#46707e'])); };
  // Foam between two heights: bubbles that get smaller towards the bottom
  function froth(c, x, w, top, bottom, n = 150) {
    if (bottom - top < 1) return; c.fillStyle = 'rgba(252,254,255,.94)'; c.fillRect(x - w / 2, top, w, bottom - top);
    for (let i = 0; i < n; i++) { const s = SPOT[i], y = top + s.v * (bottom - top), r = 2 + 4 * s.r * (1 - 0.5 * s.v); if (y + r > bottom + 1 || y - r < top - 1) continue; c.strokeStyle = i % 3 ? 'rgba(120,160,176,.55)' : 'rgba(160,190,214,.75)'; c.lineWidth = 0.9; c.beginPath(); c.arc(x + s.u * (w / 2 - 2), y, r, 0, TAU); c.stroke(); }
  }
  // White bits of scum in the liquid, most of them near the top. much: 0 to 1
  function flakes(c, x, w, top, bottom, much, size = 3) { const n = Math.round(120 * much); for (let i = 0; i < n; i++) { const s = SPOT[i + 60], y = top + s.v * s.v * (bottom - top); c.globalAlpha = 0.92; c.save(); c.translate(x + s.u * w / 2, y); c.rotate(s.p); oval(c, 0, 0, size * (0.8 + s.r), size * 0.6, i % 4 ? '#f4f5ef' : '#d9ddd2'); c.restore(); } c.globalAlpha = 1; }
  const wash = (c, x, base, kind) => {   // soap solution in a brown bottle, detergent in a blue one with a pump
    if (kind === 'soap') { oval(c, x + 3, base, 27, 5, 'rgba(0,0,0,.28)'); box(c, x - 22, base - 58, 44, 58, 8, lin(c, x - 22, 0, x + 22, 0, ['#c99a3c', '#f0cf7a', '#b98a30'])); box(c, x - 8, base - 72, 16, 16, 3, '#a87a28'); box(c, x - 9, base - 80, 18, 10, 3, '#f7f3e6'); box(c, x - 14, base - 40, 28, 17, 5, '#fffaf0'); line(c, [[x - 8, base - 31.5], [x + 8, base - 31.5]], '#d8b56a', 2); }
    else { oval(c, x + 3, base, 27, 5, 'rgba(0,0,0,.28)'); box(c, x - 22, base - 58, 44, 58, 12, lin(c, x - 22, 0, x + 22, 0, ['#2c6fc0', '#6aa8ea', '#255ea6'])); box(c, x - 6, base - 74, 12, 18, 2, '#f4f6f8'); box(c, x - 6, base - 84, 26, 8, 4, '#f4f6f8'); [[-8, -32, 6], [5, -38, 4.5], [6, -24, 5]].forEach(([a, y, r]) => { c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 1.6; c.beginPath(); c.arc(x + a, base + y, r, 0, TAU); c.stroke(); }); }
  };

  // ---------- soap or detergent, shaken with water ----------
  function foamBench(c, g, b, time) {
    const D = g.desk, wide = g.w > 500, q = b.n ? 1 : b.busy ? step(b.q, 0.15, 0.9) : 0, x = (wide ? 200 : 106) + (b.busy ? Math.sin(time * 34) * 7 : 0), base = D - 14, cm = 37, w = 62, surface = base - 62, tall = q ? K.foam(b) * q : 0, bits = q ? K.scum(b) * q : 0, rule = wide ? 256 : 162;
    paper(c, (wide ? 200 : 106) - 60, D - 312, wide ? 172 : 168, 308);
    tube(c, x, base, w, 288, 62, WATER, () => {
      if (bits > 0) { c.fillStyle = 'rgba(238,241,234,' + (0.75 * bits).toFixed(2) + ')'; c.fillRect(x - w / 2, surface, w, 62); flakes(c, x, w - 8, surface + 2, base - 6, bits); } froth(c, x, w, surface - tall * cm, surface);
    }, 'rgba(236,246,248,.2)');
    // The ruler: its zero stands at the surface of the water
    box(c, rule, surface - 6.4 * cm, 38, 6.7 * cm, 3, lin(c, rule, 0, rule + 38, 0, ['#f6dd8e', '#ecc866'])); for (let i = 0; i <= 60; i++) { const y = surface - i * cm / 10, big = i % 10 === 0; line(c, [[rule, y], [rule + (big ? 16 : i % 5 ? 6 : 11), y]], INK, big ? 1.5 : 0.8); if (big) text(c, String(i / 10), rule + 27, y, 14, INK); }
    const X = wide ? 420 : 262; bottle(c, X, D + 12, b.name || 'H₂O', b.name ? PINK : INK); wash(c, X + (wide ? 84 : 74), D + 12, b.wash);
    // The top of the foam beside the ruler, enlarged: a line for each millimetre
    const L = wide ? [530, 190] : [302, 186], R = wide ? 86 : 74, u = 13, X0 = L[0] + 8, mid = tall * 10; if (b.busy) { line(c, [[x, surface - tall * cm], [L[0], L[1]]], 'rgba(16,40,47,.12)', 1); }
    look(c, L[0], L[1], R, [rule + 4, surface - tall * cm], () => {
      box(c, L[0] - R, L[1] - R, 2 * R, 2 * R, 0, '#517b89'); if (tall > 0.02) froth(c, L[0] - R / 2 + 4, R + 8, L[1], Math.min(L[1] + R, L[1] + mid * u), 190); if (mid * u < R) { box(c, L[0] - R, L[1] + mid * u, R + 8, R, 0, '#8fc0d2'); if (bits) { c.fillStyle = 'rgba(238,241,234,' + (0.6 * bits).toFixed(2) + ')'; c.fillRect(L[0] - R, L[1] + mid * u, R + 8, R); flakes(c, L[0] - R / 2 + 4, R, L[1] + mid * u + 3, L[1] + R, bits, 5); } }
      box(c, X0, L[1] - R, R, 2 * R, 0, '#f2d47c'); for (let i = Math.max(0, Math.floor(mid - R / u)); i <= mid + R / u && i <= 60; i++) { const y = L[1] - (i - mid) * u, big = i % 10 === 0; line(c, [[X0, y], [X0 + (big ? 30 : i % 5 ? 13 : 21), y]], INK, big ? 2 : 1.2); if (big) text(c, String(i / 10), X0 + 34, y, 18, INK, 'left'); }
    }); label(c, 'cm', L[0] + 10, L[1] + R + 8, 60);
  }

  // ---------- soap or washing soda in salt solutions ----------
  function saltsBench(c, g, b, time) {
    const D = g.desk, wide = g.w > 500, q = b.n ? 1 : b.busy ? step(b.q, 0.3, 0.95) : 0, at = wide ? [200, 320] : [84, 180], shake = b.busy && b.q > 0.4 ? Math.sin(time * 34) * 5 : 0, base = D - 22, H = 230, soap = b.test === 'soap', X = wide ? 460 : 262;
    paper(c, at[0] - 58, D - 280, at[1] - at[0] + 116, 274); box(c, at[0] - 48, D - 36, at[1] - at[0] + 96, 32, 5, lin(c, 0, D - 36, 0, D, ['#b98549', '#8a5c2a']));
    const fill = (x, seen, w, top, bottom, size) => {   // what is in the tube after the test
      if (!q) return; if (seen === 'cloud') { c.globalAlpha = q; c.fillStyle = MILK; c.fillRect(x - w / 2, top, w, bottom - top); c.globalAlpha = 1; } if (seen === 'scum') { c.fillStyle = 'rgba(238,241,234,' + (0.7 * q).toFixed(2) + ')'; c.fillRect(x - w / 2, top, w, bottom - top); flakes(c, x, w - 6, top + 2, bottom - 4, q, size); }
    };
    [['clear', at[0]], ['', at[1]]].forEach(([plain, x0]) => { const x = x0 + shake, seen = plain ? (soap ? 'foam' : 'clear') : K.look(b); tube(c, x, base, 50, H, 78, WATER, () => { fill(x, seen, 50, base - 78, base, 3); if (seen === 'foam') froth(c, x, 50, base - 78 - 104 * q, base - 78, 120); }, 'rgba(236,246,248,.2)'); });
    box(c, at[0] - 48, D - 82, at[1] - at[0] + 96, 9, 3, 'rgba(168,118,62,.55)');
    label(c, 'H₂O', at[0], D - 18, 80); label(c, b.name || FORMULA[b.salt], at[1], D - 18, 90); if (b.busy && b.q < 0.4) at.forEach(x => dropper(c, x, D - 264, soap ? 'rgba(240,207,122,.95)' : 'rgba(222,236,240,.95)', time, base - 80));
    if (soap) wash(c, X + (wide ? 90 : 78), D + 12, 'soap'); else bottle(c, X + (wide ? 90 : 78), D + 12, 'Na₂CO₃'); bottle(c, X, D + 12, b.name || FORMULA[b.salt], b.name ? PINK : INK);
    const L = wide ? [540, 180] : [306, 186], R = wide ? 78 : 66, seen = K.look(b); look(c, L[0], L[1], R, [at[1] + 20, base - 76], () => {   // the surface of the liquid, close up
      box(c, L[0] - R, L[1] - R, 2 * R, 2 * R, 0, '#517b89'); box(c, L[0] - R, L[1], 2 * R, R, 0, '#8fc0d2'); fill(L[0], seen, 2 * R, L[1], L[1] + R, 6); if (seen === 'foam' && q) froth(c, L[0], 2 * R, L[1] - R * q, L[1], 200); line(c, [[L[0] - R, L[1]], [L[0] + R, L[1]]], 'rgba(255,255,255,.7)', 2);
    });
  }

  // ---------- soap solution from a burette, until the lather lasts ----------
  function burette(c, g, b, x, hard, q, time, full = 1) {   // hard: hardness of the water that is in the flask;  full: 0 until the water is in it
    const D = g.desk, wide = g.w > 500, V = q ? K.reading(b) * q : 0, top = 26, H = 238, k = (H - 22) / 20, Y = v => top + 14 + v * k, end = b.n || (b.busy && b.q > 0.95), much = q ? Math.min(1, hard / 300) * q : 0;
    paper(c, x - 74, D - 120, 148, 116);
    box(c, x - 74, D - 6, 112, 8, 3, '#5b6b70'); box(c, x - 66, 20, 7, D - 24, 3, lin(c, x - 66, 0, x - 59, 0, ['#7d8d93', '#eef4f5', '#75868c'])); box(c, x - 62, top + 74, 54, 7, 3, '#4d5c61');   // stand and clamp
    box(c, x - 10, top, 20, H, 3, 'rgba(244,250,251,.92)'); box(c, x - 8, Y(V), 16, top + H - Y(V), 0, 'rgba(240,207,122,.75)'); c.strokeStyle = LINE; c.lineWidth = 2; c.strokeRect(x - 10, top, 20, H); for (let i = 0; i <= 20; i++) { const big = i % 5 === 0; line(c, [[x + 10, Y(i)], [x + (big ? 1 : 5), Y(i)]], INK, big ? 1.4 : 0.8); if (big) text(c, String(i), x + 14, Y(i), 13, INK, 'left'); }
    box(c, x - 4, top + H, 8, 26, 2, 'rgba(236,246,248,.95)'); box(c, x - 13, top + H + 6, 26, 8, 4, '#2f7f98'); if (q && !end) { const p = (time * 3) % 1; disc(c, x, top + H + 28 + p * 18, 2.6, '#f0cf7a'); }
    const s = q && !end ? Math.sin(time * 26) * 2 : 0; flask(c, x + s, D - 6, 96, 92, 34 * full, WATER, () => { if (much) { c.fillStyle = 'rgba(238,241,234,' + (0.75 * much).toFixed(2) + ')'; c.fillRect(x - 50, D - 40, 100, 34); flakes(c, x + s, 80, D - 38, D - 10, much, 2.6); } if (end) froth(c, x + s, 96, D - 60, D - 40, 200); }, true);
    // the scale of the burette through a lens: a line for each 0.1 mL, and 0 is at the top
    const L = wide ? [524, 190] : [306, 168], R = wide ? 86 : 72, u = 10; c.strokeStyle = 'rgba(16,40,47,.55)'; c.lineWidth = 2; c.setLineDash([5, 5]); c.beginPath(); c.moveTo(L[0], L[1]); c.lineTo(x + 6, Y(V)); c.stroke(); c.setLineDash([]); disc(c, x, Y(V), 4, PINK); disc(c, L[0] + 3, L[1] + 5, R + 5, 'rgba(12,44,46,.25)');
    c.save(); c.beginPath(); c.arc(L[0], L[1], R, 0, TAU); c.clip(); c.fillStyle = '#fffdf6'; c.fillRect(L[0] - R, L[1] - R, 2 * R, 2 * R); c.fillStyle = 'rgba(240,207,122,.75)'; c.beginPath(); c.moveTo(L[0] - R, L[1] - 9); c.quadraticCurveTo(L[0] - R * 0.3, L[1] + 9, L[0] + R * 0.4, L[1] - 9); c.lineTo(L[0] + R * 0.4, L[1] + R); c.lineTo(L[0] - R, L[1] + R); c.closePath(); c.fill();
    const mid = Math.round(V * 100) / 10, X0 = L[0] + R * 0.4; line(c, [[X0, L[1] - R], [X0, L[1] + R]], LINE, 2.5); for (let i = Math.max(0, Math.floor(mid - R / u)); i <= mid + R / u && i <= 200; i++) { const y = L[1] + (i - mid) * u, big = i % 10 === 0; line(c, [[X0, y], [X0 - (big ? 34 : i % 5 ? 15 : 24), y]], INK, big ? 2 : 1.2); if (big) text(c, String(i / 10), X0 + 4, y + 0.5, 17, INK, 'left'); } c.restore(); rim(c, L[0], L[1], R); label(c, 'mL', L[0], L[1] + R + 6, 60);
  }
  function soapBench(c, g, b, time) {
    const D = g.desk, wide = g.w > 500, q = b.n ? 1 : b.busy ? step(b.q, 0.08, 0.97) : 0; burette(c, g, b, wide ? 290 : 160, b.hard, q, time);
    bottle(c, wide ? 470 : 290, D + 12, b.name || String(b.hard), b.name ? PINK : INK); label(c, b.name || b.hard + ' mg/L', wide ? 470 : 290, D + 32, 100); wash(c, wide ? 560 : 354, D + 12, 'soap');
  }

  // ---------- six treatments ----------
  const flame = (c, x, y, time, on) => { box(c, x - 13, y - 16, 26, 16, 4, '#8f9da3'); box(c, x - 4, y - 22, 8, 7, 2, '#5b6b70'); if (!on) return; const f = 1 + 0.08 * Math.sin(time * 17); oval(c, x, y - 33, 7, 13 * f, '#f39a22'); oval(c, x, y - 29, 4, 7 * f, '#fff0a8'); };
  const jug = (c, x, base, w, h, level, inside) => beaker(c, x, base, w, h, level, WATER, inside);
  const steam = (c, x, y, time) => { for (let i = 0; i < 4; i++) { const s = SPOT[i * 9 + 2], p = (time * 0.4 + s.v) % 1; c.strokeStyle = 'rgba(255,255,255,' + (0.8 * (1 - p)).toFixed(2) + ')'; c.lineWidth = 3; c.beginPath(); c.moveTo(x + s.u * 20, y - p * 34); c.quadraticCurveTo(x + s.u * 20 + 7, y - 11 - p * 34, x + s.u * 20, y - 20 - p * 34); c.stroke(); } };
  const TREAT = {   // x: the middle, D: the desk, p: how far the treatment has gone, on: it is going on, lime: white solid, 0 to 1
    none(c, x, D) { jug(c, x, D - 4, 66, 84, 56); },
    filter(c, x, D, p) { jug(c, x, D - 4, 60, 66, 8 + 34 * p); line(c, [[x - 34, D - 150], [x - 4, D - 100], [x - 4, D - 76]], LINE, 3); line(c, [[x + 34, D - 150], [x + 4, D - 100], [x + 4, D - 76]], LINE, 3); poly(c, [[x - 31, D - 148], [x + 31, D - 148], [x, D - 101]], '#fbf8ee'); if (p < 1) poly(c, [[x - 24 + 20 * p, D - 138 + 30 * p], [x + 24 - 20 * p, D - 138 + 30 * p], [x, D - 103]], 'rgba(130,190,214,.75)'); },
    boil(c, x, D, p, on, lime, time) {
      line(c, [[x - 34, D - 2], [x - 28, D - 62]], '#4d5c61', 4); line(c, [[x + 34, D - 2], [x + 28, D - 62]], '#4d5c61', 4); box(c, x - 38, D - 65, 76, 5, 2, '#39484d'); flame(c, x, D - 2, time, on);
      jug(c, x, D - 66, 66, 82, 54, () => { if (on) for (let i = 0; i < 14; i++) { const s = SPOT[i * 5], z = (time * 1.6 + s.v) % 1; c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 1.2; c.beginPath(); c.arc(x + s.u * 26, D - 72 - z * 44, 2 + 2 * s.r, 0, TAU); c.stroke(); } }); const l = lime * p; if (l > 0) { box(c, x - 31, D - 69 - 8 * l, 62, 2 + 8 * l, 3, '#fbfaf4'); box(c, x - 31, D - 118, 1 + 3 * l, 50, 0, '#fbfaf4'); box(c, x + 30 - 3 * l, D - 118, 1 + 3 * l, 50, 0, '#fbfaf4'); } if (on) steam(c, x, D - 152, time);   // the crust
    },
    soda(c, x, D, p, on, lime, time) { jug(c, x, D - 4, 66, 84, 56, () => { const l = lime * p; if (l > 0) { c.fillStyle = 'rgba(248,248,242,' + (0.75 * l).toFixed(2) + ')'; c.fillRect(x - 33, D - 60, 66, 56); } }); if (lime * p > 0) box(c, x - 31, D - 7 - 9 * lime * p, 62, 2 + 9 * lime * p, 3, '#fbfaf4'); if (p < 0.4) { line(c, [[x + 6, D - 116], [x + 40, D - 138]], '#8f9da3', 4); oval(c, x, D - 113, 13, 5, '#8f9da3'); heap(c, x, D - 115, 11, '#ffffff', 26); } if (on) for (let i = 0; i < 12; i++) { const s = SPOT[i + 40], f = (time * 1.6 + s.v) % 1; disc(c, x + s.u * 10, D - 108 + f * 50, 1.8, '#fff'); } },
    resin(c, x, D, p, on, lime, time) { jug(c, x, D - 4, 58, 52, 6 + 28 * p); box(c, x - 15, D - 190, 30, 118, 4, 'rgba(236,246,248,.6)'); box(c, x - 13, D - 158, 26, 78, 0, '#c98a3a'); for (let i = 0; i < 70; i++) { const s = SPOT[i]; disc(c, x + s.u * 11, D - 156 + s.v * 74, 2.6, i % 3 ? '#e0a552' : '#a86c24'); } if (p < 1) box(c, x - 13, D - 186 + 26 * p, 26, 28 - 26 * p, 0, 'rgba(130,190,214,.75)'); c.strokeStyle = LINE; c.lineWidth = 2; c.strokeRect(x - 15, D - 190, 30, 118); box(c, x - 3, D - 72, 6, 12, 1, 'rgba(236,246,248,.95)'); if (on) disc(c, x, D - 58 + ((time * 2.6) % 1) * 24, 2.4, '#7fc0d8'); },
    distil(c, x, D, p, on, lime, time) {
      flame(c, x - 24, D - 2, time, on); line(c, [[x - 44, D - 2], [x - 42, D - 46]], '#4d5c61', 3); line(c, [[x - 4, D - 2], [x - 6, D - 46]], '#4d5c61', 3); c.save(); c.beginPath(); c.arc(x - 24, D - 68, 21, 0, TAU); c.clip(); c.fillStyle = 'rgba(244,250,251,.6)'; c.fillRect(x - 46, D - 90, 44, 44); c.fillStyle = 'rgba(130,190,214,.75)'; c.fillRect(x - 46, D - 72 + 14 * p, 44, 30); c.restore(); c.strokeStyle = LINE; c.lineWidth = 2.4; c.beginPath(); c.arc(x - 24, D - 68, 21, 0, TAU); c.stroke();
      line(c, [[x - 24, D - 88], [x - 24, D - 122], [x + 26, D - 104], [x + 26, D - 56]], LINE, 9); line(c, [[x - 24, D - 88], [x - 24, D - 122], [x + 26, D - 104], [x + 26, D - 56]], '#eef7f9', 5); box(c, x + 15, D - 98, 22, 34, 4, 'rgba(110,176,206,.8)'); jug(c, x + 25, D - 4, 38, 44, 4 + 24 * p); if (on) disc(c, x + 26, D - 52 + ((time * 2.2) % 1) * 22, 2.2, '#7fc0d8');
    }
  };
  function treatBench(c, g, b, time) {
    const D = g.desk, wide = g.w > 500, first = b.how === 'none' ? 0.05 : 0.45, p = b.n ? 1 : b.busy ? step(b.q, 0, first) : 0, q = b.n ? 1 : b.busy ? step(b.q, first + 0.02, 0.97) : 0, x = wide ? 104 : 47, lime = Math.min(1, K.solid(b) / 260);
    paper(c, x - 44, D - 206, 88, 202); TREAT[b.how](c, x, D, p, b.busy && b.q < first, p ? lime : 0, time); if (b.name) label(c, b.name, x, D + 20, 60);
    burette(c, g, b, wide ? 290 : 172, K.after(b.how, b), q, time, step(p, 0.85, 1)); wash(c, wide ? 560 : 330, D + 12, 'soap');
  }

  const BENCH = { foam: foamBench, salts: saltsBench, soap: soapBench, treat: treatBench };
  const api = { TALL, WIDE, room, bench: (c, g, b, time) => BENCH[b.kind](c, g, b, time) };
  root.HardwaterDraw = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
