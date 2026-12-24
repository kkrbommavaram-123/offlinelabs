/* Pictures of the three benches. Knows nothing about words: it is given what stands on the bench (b), how far the run has gone (b.q, 0 to 1) and whether it is going on (b.busy).
   b.name: in Practical Mode the picture shows this letter and never what the student has to find out.
   Sizes are in scene units: 390 x 464 on a phone and 650 x 440 on a wide screen. Only formulas, letters and numbers are written on the canvas. */
(function (root) {
  const K = root.ElectrodesKernel || require('./kernel.js');
  const TAU = Math.PI * 2, NUM = '"OL Barlow", "Segoe UI", Roboto, sans-serif';
  const TALL = { w: 390, h: 464, desk: 402 }, WIDE = { w: 650, h: 440, desk: 376 };
  const INK = '#10282f', PINK = '#c4126a', LINE = 'rgba(92,128,138,.9)', RED = '#c8382c', BLACK = '#26363b', PLATINUM = '#b9c3c8', FRESH = '#e08a62';
  const FORMULA = { acid: ['H₂SO₄', ''], brine: ['NaCl', '5 mol/L'], weak: ['NaCl', '0.01 mol/L'], copperSulfate: ['CuSO₄', ''], copperChloride: ['CuCl₂', ''], leadBromide: ['PbBr₂'], zincChloride: ['ZnCl₂'], leadIodide: ['PbI₂'], tin: ['Sn'], wax: [''] };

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
  // Grey-blue paper behind the glass, so that clear gas and glass stand out
  const paper = (c, x, y, w, h) => { box(c, x + 4, y + 5, w, h, 5, 'rgba(12,44,46,.24)'); box(c, x, y, w, h, 5, lin(c, 0, y, 0, y + h, ['#5d8794', '#46707e'])); };
  const flame = (c, x, y, time, on) => { box(c, x - 15, y - 7, 30, 7, 3, '#5b6b70'); box(c, x - 6, y - 40, 12, 34, 2, '#8f9da3'); if (!on) return; const f = 1 + 0.07 * Math.sin(time * 17); oval(c, x, y - 58, 9, 21 * f, 'rgba(74,140,226,.8)'); oval(c, x, y - 50, 5, 11 * f, '#cfe8ff'); };
  const curve = (c, a, b, sag, color) => { c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 5; const go = d => { c.beginPath(); c.moveTo(a[0], a[1] + d); c.bezierCurveTo(a[0], a[1] + sag + d, b[0], b[1] + sag + d, b[0], b[1] + d); c.stroke(); }; go(2); c.strokeStyle = color; c.lineWidth = 3.4; go(0); };
  // The power supply. Its red socket is the positive one. show: what stands in its window
  function supply(c, x, base, show) {
    oval(c, x + 3, base + 1, 58, 6, 'rgba(0,0,0,.28)'); box(c, x - 54, base - 64, 108, 64, 7, lin(c, 0, base - 64, 0, base, ['#3f7f8a', '#22545e'])); box(c, x - 42, base - 56, 84, 25, 4, '#0d2226'); text(c, show, x, base - 43, 17, '#9df0b4');
    disc(c, x - 26, base - 15, 9, '#122a30'); disc(c, x - 26, base - 15, 5.5, RED); disc(c, x + 26, base - 15, 9, '#122a30'); disc(c, x + 26, base - 15, 5.5, '#6d7b80'); text(c, '+', x - 8, base - 15, 17, '#fff'); text(c, '−', x + 8, base - 15, 17, '#fff');
  }
  function bulb(c, x, y, r, on) {   // a small lamp: y is its middle
    if (on) disc(c, x, y, r * 2.3, 'rgba(255,214,90,.32)'); disc(c, x, y, r, on ? '#ffe27a' : 'rgba(236,244,246,.92)'); c.strokeStyle = '#6f939d'; c.lineWidth = Math.max(1.4, r / 14); c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke();
    line(c, [[x - r * 0.3, y + r], [x - r * 0.34, y], [x - r * 0.16, y - r * 0.2], [x, y], [x + r * 0.16, y - r * 0.2], [x + r * 0.34, y], [x + r * 0.3, y + r]], on ? '#d9731c' : '#5b6b70', Math.max(1.3, r / 16)); box(c, x - r * 0.45, y + r * 0.9, r * 0.9, r * 0.8, 2, '#8f9da3');
  }
  const sign = (c, s, x, y) => { disc(c, x, y, 11, s === '+' ? RED : BLACK); text(c, s, x, y + 0.5, 19, '#fff'); };
  const bubbles = (c, x, w, top, bottom, time, n = 16, size = 1) => { for (let i = 0; i < n; i++) { const s = SPOT[i * 3], p = (time * 0.5 + s.v) % 1; c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 1.2; c.beginPath(); c.arc(x + s.u * w / 2, bottom - p * (bottom - top), (1.6 + 2.2 * s.r) * size, 0, TAU); c.stroke(); } };
  const cloud = (c, x, y, w, h, col, q, time) => { for (let i = 0; i < 26; i++) { const s = SPOT[i * 2 + 1], p = (time * 0.16 + s.v) % 1; c.globalAlpha = 0.34 * q * (1 - p * 0.7); disc(c, x + s.u * w / 2 * (0.5 + p), y - p * h, 9 + 13 * s.r, col); } c.globalAlpha = 1; };
  // The splint in a lens: glowing, burning, or gone out
  function splint(c, x, y, how, time) {
    line(c, [[x + 76, y - 62], [x + 8, y - 6]], '#c99a5c', 10); line(c, [[x + 20, y - 16], [x + 6, y - 5]], '#3a2a20', 10); const f = 1 + 0.08 * Math.sin(time * 15);
    if (how === 'glow') { disc(c, x + 4, y - 3, 8, '#ff7a2c'); disc(c, x + 4, y - 3, 4, '#ffd27a'); } if (how === 'burn') { oval(c, x + 2, y - 20, 13, 27 * f, '#f39a22'); oval(c, x + 2, y - 13, 7, 15 * f, '#fff0a8'); }
    if (how === 'smoke') for (let i = 0; i < 3; i++) { c.strokeStyle = 'rgba(90,100,104,.55)'; c.lineWidth = 3; c.beginPath(); c.moveTo(x + i * 7 - 4, y - 14); c.bezierCurveTo(x + i * 7 - 16, y - 32, x + i * 7 + 10, y - 44, x + i * 7 - 4, y - 62); c.stroke(); }
  }

  // ---------- solids in a crucible, with a lamp in the circuit ----------
  const SOLID = { leadBromide: '#f4f3ee', zincChloride: '#f7f8f6', leadIodide: '#f0c52c', tin: '#a9b3b8', wax: '#f6efda' }, MOLTEN = { leadBromide: '#cf9a45', zincChloride: '#cfdcdc', leadIodide: '#6a2415', tin: '#98a4aa', wax: '#efe3b8' }, VAPOUR = { brown: '#9a4a14', green: '#b5cc4a', violet: '#7a3aa8' };
  function meltBench(c, g, b, time) {
    const D = g.desk, wide = g.w > 500, hot = b.check !== 'cold', q = b.n ? 1 : b.busy ? step(b.q, 0.05, 0.95) : 0, x = wide ? 190 : 100, S = wide ? 540 : 324, B = wide ? 350 : 214, seen = K.reading(b);
    const flows = q > 0 && (K.SOLIDS[b.stuff].type === 'metal' || (hot && K.SOLIDS[b.stuff].type === 'salt' && q > 0.9)), top = D - 146, T = 20 + (K.SOLIDS[b.stuff].melts - 20) * (b.check === 'point' ? q : 0);
    curve(c, [x - 17, D - 236], [B - 9, D - 34], -30, RED); curve(c, [x + 17, D - 236], [S + 26, D - 5], -10, BLACK); curve(c, [B + 9, D - 34], [S - 26, D - 5], 26, RED);   // through the lamp to the red socket
    box(c, x - 50, D - 100, 100, 5, 2, '#39484d'); line(c, [[x - 42, D - 98], [x - 52, D]], '#4d5c61', 5); line(c, [[x + 42, D - 98], [x + 52, D]], '#4d5c61', 5); flame(c, x, D, time, hot && q > 0);
    [-17, 17].forEach(d => { box(c, x + d - 5, D - 238, 10, 104, 2, lin(c, x + d - 5, 0, x + d + 5, 0, ['#51595d', '#23282a'])); }); if (b.check === 'point') { box(c, x - 3.5, D - 292, 7, 158, 3.5, 'rgba(244,250,251,.95)'); const h = 24 + 118 * T / 450; box(c, x - 1.5, D - 138 - h, 3, h, 1, RED); }
    box(c, x - 40, D - 222, 80, 11, 3, '#a8763e'); poly(c, [[x - 44, top], [x + 44, top], [x + 27, D - 102], [x - 27, D - 102]], lin(c, x - 44, 0, x + 44, 0, ['#d9d6cc', '#fffef8', '#c9c5b8'])); box(c, x - 47, top - 5, 94, 8, 4, '#fffef8'); label(c, b.name || FORMULA[b.stuff][0], x, D - 122, 74);
    sign(c, '+', x - 34, D - 196); sign(c, '−', x + 34, D - 196); box(c, B - 26, D - 12, 52, 12, 3, '#6a4322'); bulb(c, B, D - 40, 15, flows); supply(c, S, D + 10, '12 V');
    const L = wide ? [520, 180] : [300, 180], R = wide ? 88 : 76, i = K.inst(b);
    if (i === 'lamp') look(c, L[0], L[1], R, [B + 8, D - 54], () => { box(c, L[0] - R, L[1] - R, 2 * R, 2 * R, 0, '#2c4a52'); bulb(c, L[0], L[1] - 12, R * 0.46, flows); if (flows) for (let a = 0; a < 12; a++) { const p = a * TAU / 12, r = R * 0.6; line(c, [[L[0] + Math.cos(p) * r, L[1] - 12 + Math.sin(p) * r], [L[0] + Math.cos(p) * (r + 13), L[1] - 12 + Math.sin(p) * (r + 13)]], '#ffd95a', 3); } });
    else if (i === 'temp') {   // the thermometer: a line for every 2 °C
      const u = 11, X0 = L[0] - 8; look(c, L[0], L[1], R, [x + 3, D - 200], () => {
        box(c, L[0] - R, L[1] - R, 2 * R, 2 * R, 0, '#fffdf6'); box(c, X0 - 26, L[1] - R, 14, 2 * R, 0, '#e8eef0'); box(c, X0 - 23, L[1], 8, R, 0, RED);
        for (let k = Math.max(0, Math.floor(T / 2 - R / u)); k <= T / 2 + R / u && k <= 230; k++) { const y = L[1] - (k - T / 2) * u, big = k % 5 === 0; line(c, [[X0 - 12, y], [X0 + (big ? 18 : 6), y]], INK, big ? 2 : 1.2); if (big) text(c, String(k * 2), X0 + 22, y + 0.5, 18, INK, 'left'); }
      }); label(c, '°C', L[0], L[1] + R + 8, 60);
    } else look(c, L[0], L[1], R, [x + (i === 'vapour' ? -17 : 17), D - 136], () => {   // the end of one rod in the melt
      const y = L[1] + 22, a = Math.min(1, q * 4); box(c, L[0] - R, L[1] - R, 2 * R, 2 * R, 0, '#f3f1e8'); if (a) { c.globalAlpha = a; box(c, L[0] - R, y, 2 * R, R, 0, mix(SOLID[b.stuff], MOLTEN[b.stuff], step(q, 0.3, 0.8))); c.globalAlpha = 1; }
      box(c, L[0] - 11, L[1] - R, 22, R + 58, 3, lin(c, L[0] - 11, 0, L[0] + 11, 0, ['#51595d', '#23282a'])); if (a) line(c, [[L[0] - R, y], [L[0] - 11, y]], 'rgba(255,255,255,.75)', 2), line(c, [[L[0] + 11, y], [L[0] + R, y]], 'rgba(255,255,255,.75)', 2);
      const p = step(q, 0.75, 1); if (!p) return; if (VAPOUR[seen]) { cloud(c, L[0], y - 4, 92, 84, VAPOUR[seen], p, time); bubbles(c, L[0], 46, y, y + 40, time, 14, 1.3); }
      if (seen === 'metal') [[-13, 50, 9], [9, 56, 11], [15, 36, 7], [-15, 32, 6], [0, 60, 10]].forEach(([d, h, r]) => { disc(c, L[0] + d, L[1] + h, r * p, '#7c898f'); disc(c, L[0] + d - r * 0.2, L[1] + h - r * 0.25, r * 0.72 * p, '#dfe7ea'); disc(c, L[0] + d - r * 0.35, L[1] + h - r * 0.4, r * 0.26 * p, '#ffffff'); });
    });
    if (i === 'vapour' || i === 'drop') sign(c, i === 'vapour' ? '+' : '−', L[0], L[1] - R - 4);
  }

  // ---------- solutions, with a tube over each platinum electrode ----------
  const PALE = 'rgba(206,222,120,.75)', PH = { red: '#cf2f2a', orange: '#ee8a2a', purple: '#5a2f8e' };
  function gasesBench(c, g, b, time) {
    const D = g.desk, wide = g.w > 500, q = b.n ? 1 : b.busy ? step(b.q, 0.05, 0.8) : 0, test = b.n ? 1 : b.busy ? step(b.q, 0.82, 1) : 0, x = wide ? 200 : 112, W = wide ? 210 : 178, S = wide ? 540 : 324, s = K.LIQUIDS[b.liquid], blue = s.minus === 'copper', liquid = blue ? 'rgba(52,140,214,.5)' : 'rgba(150,204,226,.42)', seen = K.reading(b), away = wide ? 44 : 38, cl = s.plus === 'chlorine';
    curve(c, [x - W / 2 - 6, D - 146], [S - 26, D - 5], -12, RED); curve(c, [x + W / 2 + 6, D - 146], [S + 26, D - 5], -26, BLACK); paper(c, x - W / 2 - 10, D - 262, W + 20, 258);
    beaker(c, x, D - 5, W, 142, 104, liquid);
    [[-1, 'plus'], [1, 'minus']].forEach(([d, side]) => {
      const X = x + d * away, high = q * (side === 'plus' ? (cl ? 38 : 31) : blue ? 0 : 62), roof = D - 238;
      line(c, [[x + d * (W / 2 + 6), D - 146], [x + d * (W / 2 - 6), D - 152], [x + d * (W / 2 - 9), D - 16], [X, D - 16], [X, D - 74]], d < 0 ? RED : BLACK, 3);
      box(c, X - 9, D - 84, 18, 34, 1, q > 0 && side === 'minus' && blue ? mix(PLATINUM, FRESH, q) : PLATINUM);
      c.save(); c.beginPath(); c.roundRect(X - 17, roof, 34, 182, [17, 17, 2, 2]); c.clip(); c.fillStyle = 'rgba(244,250,251,.42)'; c.fillRect(X - 17, roof, 34, 182); if (high && side === 'plus' && cl) { c.fillStyle = PALE; c.fillRect(X - 17, roof, 34, high); } c.fillStyle = liquid; c.fillRect(X - 17, roof + high, 34, 182 - high); if (high) { c.fillStyle = 'rgba(255,255,255,.8)'; c.fillRect(X - 17, roof + high, 34, 2); } if (q && (side === 'plus' || !blue)) bubbles(c, X, 18, roof + high, D - 80, time, 12); c.restore();
      c.strokeStyle = LINE; c.lineWidth = 2.4; c.beginPath(); c.roundRect(X - 17, roof, 34, 182, [17, 17, 2, 2]); c.stroke(); sign(c, side === 'plus' ? '+' : '−', X, roof - 14);
    });
    const [f, more] = FORMULA[b.liquid]; label(c, b.name || f, x, D + 14, 90); if (!b.name && more) label(c, more, x, D + 38, 110); supply(c, S, D + 10, '6 V');
    const L = wide ? [520, 180] : [304, 180], R = wide ? 88 : 74, i = b.check, plus = K.AT_PLUS.includes(i);
    look(c, L[0], L[1], R, [x + (plus ? -away : away), i === 'seeM' || i === 'paper' ? D - 66 : D - 222], () => {
      const [X, Y] = L; box(c, X - R, Y - R, 2 * R, 2 * R, 0, '#5d8794');
      if (i === 'seeP') { box(c, X - 34, Y - 58, 68, 2 * R, [34, 34, 0, 0], 'rgba(244,250,251,.5)'); const h = 74 * q; if (h) { c.save(); c.beginPath(); c.roundRect(X - 34, Y - 58, 68, 2 * R, [34, 34, 0, 0]); c.clip(); box(c, X - 34, Y - 58, 68, h, 0, cl ? 'rgba(206,222,120,.95)' : 'rgba(244,250,251,.75)'); c.restore(); } box(c, X - 34, Y - 58 + Math.max(34, h), 68, R + 40, 0, liquid); c.strokeStyle = '#e6f3f5'; c.lineWidth = 3; c.beginPath(); c.roundRect(X - 34, Y - 58, 68, 2 * R, [34, 34, 0, 0]); c.stroke(); if (q) bubbles(c, X, 40, Y - 54 + h, Y + R, time, 14, 1.4); }
      if (i === 'splint' || i === 'flame') {   // the tube is turned over, and the splint is held at its mouth
        box(c, X - 40, Y - 12, 52, R + 20, 2, i === 'splint' && cl && test ? 'rgba(206,222,120,.85)' : 'rgba(244,250,251,.6)'); c.strokeStyle = '#e6f3f5'; c.lineWidth = 3; c.strokeRect(X - 40, Y - 12, 52, R + 20);
        if (i === 'splint') splint(c, X - 14, Y + 14, !test ? 'glow' : seen === 'relights' ? 'burn' : 'smoke', time);
        else { splint(c, X - 14, Y - 14, test && seen === 'pop' ? 'gone' : 'burn', time); if (test && seen === 'pop') { for (let k = 0; k < 11; k++) { const p = k * TAU / 11, r = 20 + 8 * (k % 2); line(c, [[X - 12 + Math.cos(p) * 11, Y - 20 + Math.sin(p) * 11], [X - 12 + Math.cos(p) * r * 1.5, Y - 20 + Math.sin(p) * r * 1.5]], k % 2 ? '#ffd95a' : '#ff9a3c', 4); } disc(c, X - 12, Y - 20, 10, '#fff3b8'); } if (test && seen === 'nogas') box(c, X - 38, Y - 10, 48, R + 20, 0, liquid); }
      }
      if (i === 'litmus') { box(c, X - 18, Y - 60, 36, 112, 2, '#4f6fc4'); if (test) box(c, X - 18, Y - 8, 36, 60, 0, seen === 'white' ? mix('#4f6fc4', '#fbfaf6', test) : '#4f6fc4'); if (test && seen === 'white') box(c, X - 18, Y - 12, 36, 5, 0, '#d98a94'); }
      if (i === 'seeM') { box(c, X - R, Y - R, 2 * R, 2 * R, 0, blue && q ? '#6fb0de' : '#9cc6d6'); box(c, X - 30, Y - 52, 60, 100, 3, lin(c, X - 30, 0, X + 30, 0, ['#98a4aa', '#dfe6e9', '#8f9ba1'])); line(c, [[X, Y + 48], [X, Y + R]], '#98a4aa', 6); if (q && blue) { c.globalAlpha = q; box(c, X - 32, Y - 54, 64, 104, 4, lin(c, X - 30, 0, X + 30, 0, ['#c8683e', '#f0a27c', '#bd5d34'])); for (let k = 0; k < 60; k++) { const o = SPOT[k]; disc(c, X + o.u * 31, Y - 52 + o.v * 100, 2.4, k % 2 ? '#d97b50' : '#b55a32'); } c.globalAlpha = 1; } if (q && !blue) { bubbles(c, X, 82, Y - R, Y + 46, time, 40, 1.7); } }
      if (i === 'paper') { box(c, X - 15, Y - 62, 30, 78, 2, '#e8c24a'); if (test) box(c, X - 15, Y - 26, 30, 42, 0, mix('#e8c24a', PH[seen], test)); ['#cf2f2a', '#ee8a2a', '#e8c93a', '#5aa845', '#2f7f9a', '#5a2f8e'].forEach((col, k) => { box(c, X - 54 + k * 18, Y + 26, 17, 17, 2, col); }); [1, 4, 6, 7, 9, 13].forEach((n, k) => text(c, String(n), X - 45.5 + k * 18, Y + 52, 12, '#fff')); }
    }); sign(c, plus ? '+' : '−', L[0], L[1] - R - 4);
  }

  // ---------- copper sulfate, and what the electrodes are made of ----------
  const thin = a => 'rgba(' + [38 + 80 * (1 - a), 120 + 70 * (1 - a), 206 + 24 * (1 - a)].map(Math.round).join() + ',' + (0.22 + 0.5 * a).toFixed(3) + ')';
  const FACE = { carbon: ['#4a5357', '#23282a'], copper: ['#e39a72', '#b0572f'], raw: ['#a5735a', '#6f4430'] };
  function plate(c, x, y, w, h, kind, spots) { box(c, x - w / 2, y, w, h, 2, lin(c, x - w / 2, 0, x + w / 2, 0, FACE[kind])); if (kind === 'raw') for (let i = 0; i < spots; i++) { const s = SPOT[i]; disc(c, x + s.u * w * 0.45, y + 4 + s.v * (h - 8), 1 + 1.6 * s.r, '#3d2a22'); } }
  function copperBench(c, g, b, time) {
    const D = g.desk, wide = g.w > 500, q = b.n ? 1 : b.busy ? step(b.q, 0.05, 0.95) : 0, x = wide ? 200 : 112, W = wide ? 200 : 172, S = wide ? 540 : 324, away = wide ? 48 : 42, gone = q * K.lost(b) / 3, grown = q * K.settled(b) / 3, share = 1 - q * (1 - K.left(b)), minus = b.pair === 'carbon' ? 'carbon' : 'copper';
    curve(c, [x - away, D - 208], [S - 26, D - 5], -34, RED); curve(c, [x + away, D - 208], [S + 26, D - 5], -10, BLACK); paper(c, x - W / 2 - 10, D - 186, W + 20, 182);
    beaker(c, x, D - 5, W, 150, 112, thin(share)); const slim = b.pair === 'carbon' ? 30 : 30 * (1 - 0.7 * gone), under = D - 116;   // only the part in the liquid changes
    plate(c, x - away, D - 160, 30, under - D + 162, b.pair, 8); plate(c, x + away, D - 160, 30, 136, minus, 0); plate(c, x - away, under, slim, 92, b.pair, 30);
    if (q) { c.globalAlpha = Math.min(1, q * 2); const w = 30 + 14 * grown; box(c, x + away - w / 2, under, w, 93, 3, lin(c, x + away - w / 2, 0, x + away + w / 2, 0, ['#f2ab86', FRESH, '#c4683f'])); c.globalAlpha = 1; }
    if (b.pair === 'raw' && q) for (let i = 0; i < 60 * q; i++) { const s = SPOT[i + 80]; disc(c, x - away + s.u * 27, D - 9 - s.v * 9 * (1 - Math.abs(s.u)), 2.1, i % 3 ? '#4a372e' : '#2c211c'); }
    c.globalAlpha = 0.3; [x - away, x + away].forEach(X => box(c, X - 20, under, 40, 100, 0, thin(share))); c.globalAlpha = 1; if (b.pair === 'carbon' && q) bubbles(c, x - away, 38, D - 116, D - 30, time, 18);
    [[-1, '+'], [1, '−']].forEach(([d, s]) => { box(c, x + d * away - 8, D - 206, 16, 14, 3, d < 0 ? RED : BLACK); box(c, x + d * away - 5, D - 194, 10, 36, 2, d < 0 ? FACE[b.pair][1] : FACE[minus][1]); sign(c, s, x + d * (away + 26), D - 182); });
    label(c, 'CuSO₄', x, D + 14, 90); supply(c, S, D + 10, (q ? b.amps.toFixed(2) : '0.00') + ' A');
    const L = wide ? [520, 180] : [304, 180], R = wide ? 88 : 74, i = K.inst(b), at = b.check === 'gain' ? away : -away; look(c, L[0], L[1], R, [x + (i === 'blue' ? 0 : at), D - 90], () => {
      const [X, Y] = L;
      if (i === 'plate') {
        box(c, X - R, Y - R, 2 * R, 2 * R, 0, '#6fa9dc'); if (b.pair === 'carbon') { box(c, X - R, Y - R, 2 * R, R - 22, 0, '#eef6f8'); line(c, [[X - R, Y - 22], [X + R, Y - 22]], '#ffffff', 2); } const w = 58 * (1 - 0.45 * q * (b.pair === 'carbon' ? 0 : 1)); plate(c, b.pair === 'carbon' ? X - 14 : X, Y - R, w, R + 40, b.pair, 60); if (q && b.pair !== 'carbon') { c.setLineDash([4, 4]); line(c, [[X - 29, Y - R], [X - 29, Y + 40], [X + 29, Y + 40], [X + 29, Y - R]], 'rgba(255,255,255,.85)', 1.6); c.setLineDash([]); }   // the dashes show its first size
        if (b.pair === 'carbon' && q) { bubbles(c, X - 14, 100, Y - 20, Y + 40, time, 34, 1.7); if (b.n) splint(c, X + 40, Y - 30, 'burn', time); } if (b.pair === 'raw' && q) for (let k = 0; k < 110 * q; k++) { const s = SPOT[k]; disc(c, X + s.u * 56, k % 5 ? Y + 66 - s.v * 14 * (1 - Math.abs(s.u)) : Y + 6 + s.v * 54, 2.8, k % 3 ? '#4a372e' : '#2c211c'); }
      }
      if (i === 'blue') { box(c, X - R, Y - R, 2 * R, 2 * R, 0, '#fffdf6'); [[-1, 1], [1, share]].forEach(([d, a]) => { const t0 = X + d * 30; box(c, t0 - 21, Y - 46, 42, 82, [3, 3, 21, 21], thin(a)); c.strokeStyle = '#6f939d'; c.lineWidth = 2.5; c.beginPath(); c.roundRect(t0 - 21, Y - 56, 42, 92, [3, 3, 21, 21]); c.stroke(); }); text(c, '0 min', X - 26, Y + 49, 15, INK); text(c, (q ? '60' : '0') + ' min', X + 26, Y + 49, 15, INK); }
      if (i === 'mass') { box(c, X - R, Y - R, 2 * R, 2 * R, 0, '#e6eef0'); const k = at < 0 ? b.pair : minus; plate(c, X, Y - 62, 26, 46, k, 24); if (q === 1 && at > 0) box(c, X - 15, Y - 46, 30, 30, 2, FRESH); box(c, X - 46, Y - 16, 92, 7, 3, '#8f9da3'); box(c, X - 60, Y - 9, 120, 60, 7, '#3b4c52'); box(c, X - 50, Y + 1, 100, 36, 4, '#0d2226'); text(c, b.busy ? '– – –' : (b.n ? K.reading(b) : K.START).toFixed(2) + ' g', X, Y + 20, 24, '#9df0b4'); }
    }); if (i !== 'blue') sign(c, at < 0 ? '+' : '−', L[0], L[1] - R - 4);
  }

  const BENCH = { melt: meltBench, gases: gasesBench, copper: copperBench };
  const api = { TALL, WIDE, room, bench: (c, g, b, time) => BENCH[b.kind](c, g, b, time) };
  root.ElectrodesDraw = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
