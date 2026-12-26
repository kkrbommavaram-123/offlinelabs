/* Pictures of the six benches. Knows nothing about controls or words: it is given what stands on the bench and how far the work has gone (s.q, 0 to 1).
   Sizes are in scene units: 390 x 464 on a phone and 650 x 440 on a wide screen. Only formulas, letters and numbers are written on the canvas. */
(function (root) {
  const K = root.SynthesisKernel || require('./kernel.js');
  const TAU = Math.PI * 2, NUM = '"OL Barlow", "Segoe UI", Roboto, sans-serif', R = 32;
  const TALL = { w: 390, h: 464, desk: 402, rim: 128, base: 374, left: 104, right: 272, mid: 195 };
  const WIDE = { w: 650, h: 440, desk: 376, rim: 104, base: 348, left: 224, right: 430, mid: 325 };
  const CLEAR = ['#cfe6ec', 0.42];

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
  const fluid = (a, b, q) => [mix(a[0], b[0], q), a[1] + (b[1] - a[1]) * q];
  const step = (q, a, b) => { const x = Math.max(0, Math.min(1, (q - a) / (b - a))); return x * x * (3 - 2 * x); };
  // The same scatter every time, so that nothing flickers between frames.
  const SPOT = []; { let a = 7; const rnd = () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; for (let i = 0; i < 260; i++) SPOT.push({ u: rnd() * 2 - 1, v: rnd(), r: rnd(), p: rnd() * TAU }); }

  // ---------- room: painted once ----------
  function jar(c, x, y, w, h, fill) {
    oval(c, x + 2, y, w * 0.56, 3, 'rgba(70,34,8,.25)'); c.save(); c.beginPath(); c.roundRect(x - w / 2, y - h, w, h, 5); c.clip(); c.fillStyle = 'rgba(226,241,244,.9)'; c.fillRect(x - w / 2, y - h, w, h); fill(); c.restore();
    c.strokeStyle = 'rgba(92,128,138,.8)'; c.lineWidth = 1.4; c.beginPath(); c.roundRect(x - w / 2, y - h, w, h, 5); c.stroke(); box(c, x - w / 2 - 1.5, y - h - 5, w + 3, 8, 3, '#8c2f1b'); box(c, x - w / 2 + 4, y - h + 8, 3, h - 16, 1.5, 'rgba(255,255,255,.8)');
  }
  function room(c, g) {
    const { w, h, desk: D } = g, dado = D - 118, wide = w > 500; c.clearRect(0, 0, w, h);
    c.fillStyle = lin(c, 0, 0, 0, dado, ['#fdf3dc', '#f8e8c4']); c.fillRect(0, 0, w, dado);
    c.fillStyle = lin(c, 0, dado, 0, D, ['#7cc0b8', '#63aca6']); c.fillRect(0, dado, w, D - dado); c.fillStyle = '#d2603a'; c.fillRect(0, dado - 7, w, 7); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(0, dado - 7, w, 1.5);
    c.save(); c.globalAlpha = 0.45; poly(c, [[w * 0.56, 0], [w, 0], [w, D * 0.6], [w * 0.7, D]], 'rgba(255,246,206,.75)'); c.restore();
    // a shelf with bottles
    const y = 64, S = i => w * (wide ? [0.09, 0.19, 0.29, 0.72, 0.82, 0.92] : [0.09, 0.22, 0.35, 0.66, 0.79, 0.92])[i];
    [['#f2d24a', 32, 40, 0.6], ['#5a2f16', 28, 34, 0.7], ['#f4f6f4', 30, 38, 0.8], ['#4b3a55', 30, 38, 0.5], ['#e9c35c', 26, 32, 0.75], ['#cfe6ec', 32, 40, 0.55]].forEach(([col, W, H, full], i) => jar(c, S(i), y, W, H, () => { c.fillStyle = col; c.fillRect(S(i) - W / 2, y - H * full, W, H); box(c, S(i) - W / 2 + 4, y - H * 0.5, W - 8, 11, 1.5, '#fffdf2'); }));
    box(c, 0, y, w, 8, 0, lin(c, 0, y, 0, y + 8, ['#b5713a', '#7d4517'])); c.fillStyle = 'rgba(92,48,10,.16)'; c.fillRect(0, y + 8, w, 7);
    c.fillStyle = lin(c, 0, D - 30, 0, D, ['rgba(20,60,60,0)', 'rgba(20,60,60,.25)']); c.fillRect(0, D - 30, w, 30);
    c.fillStyle = lin(c, 0, D, 0, h, ['#a8632f', '#74401a']); c.fillRect(0, D, w, h - D); c.fillStyle = '#d09057'; c.fillRect(0, D, w, 2.5); c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(0, D + 2.5, w, 3);
    for (let i = 0; i < 9; i++) { const s = SPOT[i + 40]; line(c, [[s.v * w, D + 14 + i * 10], [s.v * w + 60 + s.r * 120, D + 15 + i * 10]], 'rgba(70,34,8,.18)', 1.2); }
  }
  const card = (c, x, y, w, h, dark) => { box(c, x + 4, y + 5, w, h, 4, 'rgba(12,44,46,.24)'); box(c, x, y, w, h, 4, lin(c, 0, y, 0, y + h, dark ? ['#1d3a44', '#142a32'] : ['#ffffff', '#f6f6ee'])); };   // dark: behind what is white

  // ---------- glass ----------
  function shape(c, x, rim, base, r) { c.beginPath(); c.moveTo(x - r, rim); c.lineTo(x - r, base - r); c.arc(x, base - r, r, Math.PI, 0, true); c.lineTo(x + r, rim); }
  function glass(c, x, rim, base, r) {
    const k = r / 34; c.lineCap = 'round'; c.lineWidth = 3 * k; c.strokeStyle = lin(c, x - r, 0, x + r, 0, [[0, '#dcecf0'], [0.45, '#b0cad2'], [0.55, '#86a8b3'], [1, '#688d99']]); shape(c, x, rim, base + 1.5 * k, r + 1.5 * k); c.stroke();
    box(c, x - r * 0.72, rim + 9 * k, r * 0.15, base - rim - r - 14 * k, 3 * k, 'rgba(255,255,255,.55)');
    c.strokeStyle = '#eef8fa'; c.lineWidth = 3 * k; c.beginPath(); c.ellipse(x, rim, r + 4 * k, 5 * k, 0, 0, TAU); c.stroke(); c.strokeStyle = 'rgba(60,96,108,.6)'; c.lineWidth = k; c.beginPath(); c.ellipse(x, rim, r + 5.6 * k, 6 * k, 0, 0, TAU); c.stroke();
  }
  // Liquid from `top` down. L: [colour, how much of what is behind it is hidden]
  function pour(c, x, top, base, r, L, floor) {
    c.save(); shape(c, x, top - 3, base, r); c.closePath(); c.clip(); c.fillStyle = rgba(L[0], L[1]); c.fillRect(x - r, top, 2 * r, (floor || base) - top);
    c.fillStyle = lin(c, x - r, 0, x + r, 0, [[0, 'rgba(4,26,34,.3)'], [0.2, 'rgba(4,26,34,.05)'], [0.5, 'rgba(255,255,255,.08)'], [0.82, 'rgba(4,26,34,.05)'], [1, 'rgba(4,26,34,.24)']]); c.fillRect(x - r, top, 2 * r, (floor || base) - top); c.restore();
    c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x - r, top - 2.5); c.quadraticCurveTo(x, top + 3, x + r, top - 2.5); c.stroke();
  }
  function label(c, s, x, y, max) { if (!s) return; let z = 16; c.font = '600 ' + z + 'px ' + NUM; while (c.measureText(s).width > (max || 130) - 14 && z > 10) c.font = '600 ' + --z + 'px ' + NUM; const w = c.measureText(s).width + 16; box(c, x - w / 2 + 1, y - 10, w, 23, 4, 'rgba(60,30,6,.3)'); box(c, x - w / 2, y - 12, w, 23, 4, '#fffdf2'); text(c, s, x, y, z, '#10282f'); }
  function steam(c, x, y, a, time, col) { for (let i = 0; i < 16; i++) { const s = SPOT[i * 3 + 9], p = (time * 0.3 + s.v) % 1; disc(c, x + s.u * 34 + Math.sin(time + s.p) * 6, y - p * 92, 8 + p * 17, rgba(col || '#ffffff', 0.62 * a * (1 - p))); } }
  function beaker(c, x, y, w, h, fill) { c.save(); c.beginPath(); c.roundRect(x - w / 2, y - h, w, h, [2, 2, 12, 12]); c.fillStyle = 'rgba(222,240,244,.6)'; c.fill(); c.clip(); fill(y - h, y); c.restore(); c.strokeStyle = '#7f9fa9'; c.lineWidth = 3; c.beginPath(); c.moveTo(x - w / 2 - 6, y - h - 5); c.lineTo(x - w / 2, y - h + 3); c.lineTo(x - w / 2, y - 12); c.quadraticCurveTo(x - w / 2, y, x - w / 2 + 12, y); c.lineTo(x + w / 2 - 12, y); c.quadraticCurveTo(x + w / 2, y, x + w / 2, y - 12); c.lineTo(x + w / 2, y - h + 3); c.lineTo(x + w / 2 + 6, y - h - 5); c.stroke(); box(c, x - w / 2 + 7, y - h + 12, 5, h - 34, 2.5, 'rgba(255,255,255,.6)'); }

  // ---------- parts that several benches share ----------
  const grains = (c, x, y, a, b, n, col, r, from) => { for (let i = 0; i < n; i++) { const d = SPOT[(i * 3 + (from || 0)) % 260]; disc(c, x + d.u * a, y - d.v * b, r + d.r * r, i % 3 ? col : shade(col, i % 2 ? 0.22 : -0.16)); } };

  // ---------- parts of this lab ----------
  const WATER = ['#a9d6e2', 0.6];
  // Flat, shiny crystals. Every one keeps its place. up: how high the heap is;  n: how many;  size: in scene units
  function gems(c, x, y, a, up, n, size, col, from) {
    for (let i = 0; i < n; i++) {
      const d = SPOT[(i * 7 + (from || 0)) % 260], e = SPOT[(i * 3 + 11) % 260], r = size * (0.7 + 0.5 * e.r), X = x + d.u * Math.max(0, a - r), Y = y - r * 0.6 - d.v * up * (1 - d.u * d.u * 0.8), t = d.p;
      const p = [0, 1.9, 3.1, 5].map((k, j) => [X + Math.cos(t + k) * r * (j % 2 ? 1 : 0.78), Y + Math.sin(t + k) * r * 0.72]); poly(c, p, shade(col, i % 3 ? 0.06 : -0.14)); poly(c, [p[0], p[1], [X, Y]], shade(col, 0.42)); if (size > 3) line(c, [...p, p[0]], rgba(shade(col, -0.35), 0.5), 0.8);
    }
  }
  function balance(c, x, D, shown, on) {   // with a dish of what is weighed
    box(c, x - 68, D - 52, 136, 50, 9, lin(c, 0, D - 52, 0, D, ['#f4f7f7', '#b9c7cb'])); box(c, x - 56, D - 42, 86, 28, 4, '#12343c'); text(c, shown, x - 13, D - 27, 19, '#8ff0c8'); text(c, 'g', x + 47, D - 27, 17, '#10282f'); box(c, x - 7, D - 60, 14, 10, 2, '#7f9298'); box(c, x - 60, D - 66, 120, 7, 3, lin(c, x - 60, 0, x + 60, 0, ['#8fa0a5', '#f2f6f6', '#8fa0a5'])); if (on) on(D - 66);
  }
  const heap = (c, x, y, m, max, n, size, col) => gems(c, x, y, 20 + 30 * Math.sqrt(Math.min(1, m / max)), 6 + 22 * Math.min(1, m / max), Math.round(n * Math.min(1, 0.15 + m / max)), size, col);
  const drops = (c, x, a, b, time, col, k) => { for (let i = 0; i < 2; i++) oval(c, x, a + ((time * 90 + i * (b - a) / 2) % (b - a)), 2.6 * (k || 1), 4.2 * (k || 1), col); };
  function tube(c, x, top, base, L, level, r) { if (L) pour(c, x, level, base, r || 20, L); glass(c, x, top, base, r || 20); }

  const GOLD = '#f4cf2e', PALE = '#f3e27a', BROWN = '#8a4312', TEA = '#c9a468', ORGANIC = ['#efe3a4', 0.6];
  function weigh(c, x, D, s, max, n, size, col) { const on = s.phase !== 'ready', m = K.value(s); balance(c, x, D, on && s.q > 0.5 ? m.toFixed(2) : '- -', y => { if (on && s.q > 0.1 && m > 0.01) heap(c, x, y - 1 - 60 * (1 - step(s.q, 0.1, 0.45)), m, max, n, size, col); }); }
  const cubes = (c, x, y, a, h, n, from) => { for (let i = 0; i < n; i++) { const d = SPOT[i * 6 + (from || 5)]; box(c, x + d.u * a - 8, y - h + d.v * (h - 16), 16, 14, 3, i % 2 ? 'rgba(255,255,255,.88)' : 'rgba(222,242,250,.92)'); } };
  const bath = (c, x, D, w, h) => beaker(c, x, D - 6, w, h, () => { c.fillStyle = 'rgba(190,226,238,.7)'; c.fillRect(x - w / 2, D - h + 10, w, h); });
  function dropper(c, x, y, s) { box(c, x - 6, y, 12, 46, 4, 'rgba(210,232,238,.95)'); poly(c, [[x - 5, y + 46], [x + 5, y + 46], [x, y + 62]], '#cfe3e8'); box(c, x - 7, y - 16, 14, 18, 6, '#b8442e'); if (s) label(c, s, x + 52, y + 14, 86); }
  function pourer(c, x, y, tip, L, left) {   // a test tube that is tipped over the beaker.  left: how much is still in it, 0 to 1
    c.save(); c.translate(x, y); c.rotate(-0.25 - 0.85 * tip); if (left > 0.02) { c.fillStyle = rgba(L[0], L[1]); c.beginPath(); c.moveTo(-13, 82 - 56 * left); c.lineTo(-13, 68); c.arc(0, 68, 13, Math.PI, 0, true); c.lineTo(13, 82 - 56 * left); c.closePath(); c.save(); c.clip(); c.fillRect(-13, 82 - 56 * left, 26, 60); c.restore(); } c.strokeStyle = '#8fb3bd'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(-14, -8); c.lineTo(-14, 68); c.arc(0, 68, 14, Math.PI, 0, true); c.lineTo(14, -8); c.stroke(); c.restore();
  }

  // ---------- dibenzalacetone ----------
  function dbaBench(c, g, s, time) {
    const D = g.desk, x = g.mid, on = s.phase !== 'ready', q = s.q; card(c, x - 118, g.rim - 22, 236, D - g.rim + 16);
    if (s.step === 'weigh') { weigh(c, x, D, s, 8, 70, 8, GOLD); label(c, 'CH₃COCH₃  ' + s.m.toFixed(1) + ' g', x, g.rim + 6, 200); return; }
    // the alkali with ethanol stands in cold water; the mixture is poured in, in two halves
    const y = D - 16, half = q < 0.4 ? 0.5 * step(q, 0.05, 0.2) : 0.5 + 0.5 * step(q, 0.4, 0.55), tip = on ? (q < 0.3 ? step(q, 0.02, 0.1) * (1 - step(q, 0.22, 0.3)) : step(q, 0.36, 0.44) * (1 - step(q, 0.58, 0.66))) : 0, up = on ? half : 0, top = y - 72 - 18 * up, k = on ? step(q, 0.15, 0.75) : 0, rest = on ? step(q, 0.7, 1) : 0;
    bath(c, x, D, 198, 84);
    beaker(c, x, y, 122, 136, () => {
      const L = fluid(WATER, s.ratio === 'two' ? ['#f3dc62', 0.62] : ['#efc64a', 0.7], k); c.fillStyle = rgba(L[0], L[1]); c.fillRect(x - 61, top, 122, y - top); if (!on) return;
      if (s.ratio === 'two') { c.fillStyle = rgba(GOLD, 0.6 * k * (1 - 0.7 * rest)); c.fillRect(x - 61, top, 122, y - top); gems(c, x, y, 57, 24 + 50 * (1 - rest), 170 * k, 5, GOLD); }
      if (s.ratio === 'ketone') { for (let i = 0; i < 26 * k * (1 - rest); i++) { const d = SPOT[i * 5 + 2]; oval(c, x + d.u * 52, y - 8 - d.v * 66, 4 + 4 * d.r, 3 + 3 * d.r, '#d9971b'); } c.fillStyle = rgba('#d9971b', 0.95 * rest); c.fillRect(x - 61, y - 20 * rest, 122, 22); c.fillStyle = rgba('#ffe7a0', 0.8 * rest); c.fillRect(x - 61, y - 20 * rest, 122, 2.5); }
      if (s.ratio === 'aldehyde') { c.fillStyle = shade(GOLD, -0.16); c.beginPath(); for (let i = 0; i <= 24; i++) { const A = i / 24 * TAU, r = (30 + 7 * SPOT[(i % 24) * 3].r) * k; const X = x + Math.cos(A) * r * 1.35, Y = y - 24 * k + Math.sin(A) * r * 0.72; if (i) c.lineTo(X, Y); else c.moveTo(X, Y); } c.closePath(); c.fill(); for (let i = 0; i < 9 * k; i++) { const d = SPOT[i * 7 + 1]; oval(c, x + d.u * 32, y - 14 - d.v * 24, 7, 3.5, rgba('#fff3b8', 0.75)); } }
    });
    if (on && q > 0.05 && q < 0.7) { const a = Math.sin(time * 6) * 12; line(c, [[x - 22 + a, y - 176], [x + a * 0.6, y - 12]], 'rgba(190,220,230,.95)', 5); }
    pourer(c, x + 82, g.rim + 34, tip, [ORGANIC[0], 0.75], 1 - up); if (tip > 0.6) drops(c, x + 44, g.rim + 52, top, time, '#e6cf6c', 1.3);
    const N = { ketone: '1 : 4', two: '2 : 1', aldehyde: '4 : 1' }[s.ratio]; label(c, 'C₆H₅CHO : CH₃COCH₃', x - 20, g.rim - 8, 182); label(c, N, x - 62, g.rim + 24, 80); label(c, 'NaOH', x, D + 26, 90);
  }

  // ---------- which compounds can condense? ----------
  const SIGN = { propanone: 'CH₃COCH₃', acetophenone: 'C₆H₅COCH₃', benzophenone: 'C₆H₅COC₆H₅', dimethyl: '(CH₃)₃CCHO' };
  function pairBench(c, g, s, time) {
    const x = g.mid, on = s.phase !== 'ready', q = s.q, yes = K.truths(s).has('solid.yellow'), D = g.desk; card(c, x - 118, g.rim - 22, 236, D - g.rim + 16); rack(c, x, D, g);
    const level = g.base - 96 - 22 * (on ? step(q, 0.05, 0.35) : 0), k = on && yes ? step(q, 0.35, 0.85) : 0, low = on ? step(q, 0.75, 1) : 0, L = fluid(ORGANIC, ['#f1d95a', 0.65], k); tube(c, x, g.rim + 36, g.base, L, level, 27);
    if (k > 0) { c.save(); shape(c, x, level, g.base, 27); c.closePath(); c.clip(); c.fillStyle = rgba(GOLD, 0.8 * k * (1 - 0.8 * low)); c.fillRect(x - 27, level, 54, 200); gems(c, x, g.base - 2, 26, 46 + 60 * (1 - low), 130 * k, 5, GOLD); c.restore(); glass(c, x, g.rim + 36, g.base, 27); }
    dropper(c, x, g.rim - 42, 'NaOH'); if (on && q < 0.4) drops(c, x, g.rim + 26, level, time, '#a9d6e2', 1.2); label(c, SIGN[s.sub], x, D + 26, 130); label(c, 'C₆H₅CHO', x - 72, g.rim + 6, 86);
  }
  function rack(c, x, D, g) { box(c, x - 70, D - 14, 140, 12, 3, '#9a5a28'); box(c, x - 70, g.base - 78, 140, 11, 3, lin(c, 0, g.base - 78, 0, g.base - 67, ['#c98a4b', '#9a5a28'])); [-66, 58].forEach(a => box(c, x + a, g.base - 78, 8, D - g.base + 68, 2, '#84481c')); }

  // ---------- melting points ----------
  // A block of metal with a heater, a thermometer and the powder in a thin tube, both also from near
  function meltBench(c, g, s, time) {
    const D = g.desk, wide = g.w > 500, on = s.phase !== 'ready', q = s.q, x = wide ? 200 : 104, read = K.value(s), now = on ? Math.round((25 + (read - 25) * Math.sqrt(p01(q))) * 10) / 10 : 25, X = wide ? 420 : 246, Z = wide ? 560 : 338, T = g.rim - 22, B = D - 16, cy = (T + B) / 2, hot = on && q < 1;
    card(c, x - 80, g.rim - 30, 160, D - g.rim + 24); box(c, x - 66, D - 30, 132, 26, 6, lin(c, 0, D - 30, 0, D, ['#3d5058', '#22323a'])); disc(c, x + 44, D - 17, 5, hot ? '#ff5a36' : '#6d8088'); box(c, x - 54, D - 40, 108, 11, 3, hot ? '#e0572e' : '#9a8078');
    box(c, x - 58, D - 112, 116, 73, 7, lin(c, x - 58, 0, x + 58, 0, ['#8d9da3', '#e9eff0', '#b4c0c4', '#7d8d93'])); disc(c, x + 24, D - 76, 14, '#22323a'); disc(c, x + 24, D - 76, 11, '#ffe9a6'); box(c, x + 21.5, D - 87, 5, 22, 2, 'rgba(255,255,255,.9)');
    box(c, x - 26, g.rim - 22, 8, D - g.rim - 60, 4, 'rgba(240,248,250,.95)'); const H = Math.min(1, now / 250) * (D - g.rim - 130); box(c, x - 23.4, D - 112 - H, 2.8, H + 26, 1, '#d62828');
    card(c, X - 52, T, 104, B - T); c.save(); c.beginPath(); c.rect(X - 52, T, 104, B - T); c.clip(); box(c, X + 8, T - 9, 24, B - T + 20, 0, 'rgba(226,241,244,.95)'); const v = 11, z = m => cy - (m - now) * v; box(c, X + 16, cy, 8, B, 0, '#d62828');
    for (let m = Math.floor(now - 15); m <= now + 15; m++) { const w = m % 10 ? (m % 5 ? 9 : 14) : 20; line(c, [[X + 8, z(m)], [X + 8 - w, z(m)]], '#10282f', m % 10 ? 1 : 1.8); if (m % 5 === 0) text(c, String(m), X - 32, z(m), 17, '#10282f'); } if (s.phase === 'done') line(c, [[X - 50, cy], [X + 40, cy]], 'rgba(196,18,106,.8)', 1.4); c.restore(); text(c, '°C', X + 41, T + 14, 13, '#10282f');
    const W = 62, k = s.phase === 'done' ? 1 : on ? step(q, 0.93, 1) : 0, b = B - 26, h = 92; card(c, Z - W / 2, T, W, B - T, true); c.save(); shape(c, Z, T + 40, b, 17); c.closePath(); c.clip(); c.fillStyle = 'rgba(226,241,244,.25)'; c.fillRect(Z - 17, T, 34, B - T); if (k < 1) grains(c, Z, b - 4 - 20 * k, 15, h * (1 - k), 200, s.kind === 'nitro' ? PALE : GOLD, 2.1); if (k > 0) { c.fillStyle = s.kind === 'nitro' ? 'rgba(236,222,150,.8)' : 'rgba(240,206,70,.8)'; c.fillRect(Z - 17, b - h * 0.6 * k, 34, h); c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(Z - 17, b - h * 0.6 * k, 34, 2); } c.restore(); glass(c, Z, T + 40, b, 17);
  }
  const p01 = q => Math.max(0, Math.min(1, (q - 0.05) / 0.9));

  // ---------- acetanilide ----------
  function amideBench(c, g, s, time) {
    const D = g.desk, x = g.mid, on = s.phase !== 'ready', q = s.q; card(c, x - 118, g.rim - 22, 236, D - g.rim + 16, true);
    if (s.step === 'weigh') { weigh(c, x, D, s, 9, 70, 7, '#f3f7f8'); label(c, 'C₆H₅NH₂  ' + K.firstOf(s).toFixed(1) + ' g', x, g.rim + 6, 200); label(c, '(CH₃CO)₂O  ' + s.second.toFixed(1) + ' g', x, g.rim + 34, 200); return; }
    if (s.step === 'colour') {   // recrystallised from hot water: the crystals grow while it cools
      const y = D - 6, pure = s.zinc === 'with', k = on ? step(q, 0.2, 0.95) : 0, col = pure ? '#f6fafa' : TEA;
      beaker(c, x, y, 132, 140, () => { const L = !on ? WATER : fluid(WATER, pure ? WATER : ['#c79a58', 0.6], step(q, 0, 0.25)); c.fillStyle = rgba(L[0], L[1]); c.fillRect(x - 66, y - 94, 132, 94); for (let i = 0; i < 90 * k; i++) { const d = SPOT[(i * 5 + 4) % 260], A = (d.p % 1.2) - 0.6, X = x + d.u * 50, Y = y - 6 - d.v * 48, r = 13 * (0.6 + d.r * 0.6); poly(c, [[X - Math.cos(A) * r, Y - Math.sin(A) * r], [X - Math.sin(A) * 3, Y + Math.cos(A) * 3], [X + Math.cos(A) * r, Y + Math.sin(A) * r], [X + Math.sin(A) * 3, Y - Math.cos(A) * 3]], shade(col, i % 3 ? 0.05 : -0.12)); } });
      if (on && q < 0.5) steam(c, x, y - 138, 0.6 * (1 - 2 * q), time); label(c, 'C₆H₅NHCOCH₃', x - (pure ? 22 : 0), g.rim + 6, 150); if (pure) label(c, 'Zn', x + 86, g.rim + 6, 44); return;
    }
    // the warm mixture is poured into ice water
    const y = D - 6, tip = on ? step(q, 0.05, 0.4) : 0, k = on && s.agent === 'anhydride' ? step(q, 0.25, 0.7) : 0, low = on ? step(q, 0.65, 1) : 0, top = y - 84 - 14 * tip;
    beaker(c, x, y, 146, 138, () => { c.fillStyle = rgba(WATER[0], WATER[1]); c.fillRect(x - 73, top, 146, y - top); if (k) { c.fillStyle = rgba('#f7f9f7', 0.9 * k * (1 - 0.8 * low)); c.fillRect(x - 73, top, 146, y - top); c.fillStyle = rgba('#f7f9f7', k * low); c.fillRect(x - 73, y - 26 * low, 146, 28); grains(c, x, y - 3, 66, 30 + 56 * (1 - low), 220 * k, '#ffffff', 2.2); } else if (on) grains(c, x, y - 3, 60, 6, 24 * step(q, 0.5, 0.95), '#ffffff', 2.2); cubes(c, x, top + 22, 60, 30, 9, 9); });
    pourer(c, x + 86, g.rim + 26, tip, ['#e6d6a8', 0.8], 1 - (on ? step(q, 0.12, 0.4) : 0)); if (on && q > 0.1 && q < 0.42) drops(c, x + 46, g.rim + 44, top, time, '#e6d6a8', 1.3);
    label(c, 'C₆H₅NH₂ + ' + (s.agent === 'acid' ? 'CH₃COOH' : '(CH₃CO)₂O'), x - 14, g.rim - 8, 200); label(c, 'H₂O', x, y - 40, 60);
  }

  // ---------- iodoform ----------
  const FORM = { ethanol: 'CH₃CH₂OH', methanol: 'CH₃OH', propan2: 'CH₃CH(OH)CH₃', propan1: 'CH₃CH₂CH₂OH', propanone: 'CH₃COCH₃', pentan2: 'CH₃COCH₂CH₂CH₃', pentan3: 'CH₃CH₂COCH₂CH₃', ethanal: 'CH₃CHO' };
  function iodoformBench(c, g, s, time) {
    const D = g.desk, x = g.mid, on = s.phase !== 'ready', q = s.q; card(c, x - 118, g.rim - 22, 236, D - g.rim + 16); if (s.step === 'weigh') { weigh(c, x, D, s, 5, 60, 7, PALE); label(c, 'I₂  ' + s.m.toFixed(1) + ' g', x, g.rim + 6, 200); return; }
    const seen = [...K.truths(s)][0], solid = seen === 'solid.pale', stays = seen === 'brown.stays', fade = on ? step(q, 0.1, 0.55) * (stays ? 0.22 : 1) : 0, k = on && solid ? step(q, 0.4, 0.8) : 0, low = on ? step(q, 0.75, 1) : 0, L = fluid([BROWN, 0.88], ['#dfe9d8', 0.5], fade);
    const paint = (X, top, base, a) => { if (k > 0) { c.fillStyle = rgba(PALE, 0.95 * k * (1 - 0.8 * low)); c.fillRect(X - a, top, 2 * a, base - top); c.fillStyle = rgba(PALE, k * low); c.fillRect(X - a, base - 20 * low, 2 * a, 24); grains(c, X, base - 2, a - 4, 24 + (base - top - 30) * (1 - low), 170 * k, PALE, 1.8); } };
    if (s.step === 'alkali') { const y = D - 6, top = y - 92; beaker(c, x, y, 128, 140, () => { c.fillStyle = rgba(L[0], L[1]); c.fillRect(x - 64, top, 128, y - top); paint(x, top, y, 64); if (on && stays) grains(c, x, y - 2, 56, 7, 40 * step(q, 0.4, 0.9), PALE, 1.6); }); dropper(c, x, g.rim - 42, 'NaOH'); if (on && q < (stays ? 0.18 : 0.6)) drops(c, x, g.rim + 26, top, time, '#a9d6e2', 1.3); label(c, 'I₂ + CH₃COCH₃', x - 40, g.rim + 34, 130); return; }
    beaker(c, x, D - 6, 150, 104, () => { c.fillStyle = 'rgba(190,226,238,.7)'; c.fillRect(x - 75, D - 94, 150, 94); }); if (on) steam(c, x + 50, D - 104, 0.35, time); const level = g.base - 112; tube(c, x, g.rim + 36, g.base, L, level, 27); if (k > 0) { c.save(); shape(c, x, level, g.base, 27); c.closePath(); c.clip(); paint(x, level, g.base, 27); c.restore(); glass(c, x, g.rim + 36, g.base, 27); }
    dropper(c, x, g.rim - 42, 'NaOH'); if (on && q < 0.5) drops(c, x, g.rim + 26, level, time, '#a9d6e2', 1.2); label(c, 'I₂', x - 62, g.rim + 6, 50); label(c, s.tag || FORM[s.sub], x, D + 26, 150);
  }

  // ---------- p-nitroacetanilide ----------
  function nitroBench(c, g, s, time) {   // the cold mixture with the acids is poured onto ice
    const D = g.desk, x = g.mid, on = s.phase !== 'ready', q = s.q, y = D - 6; card(c, x - 118, g.rim - 22, 236, D - g.rim + 16);
    if (s.step === 'weigh') { weigh(c, x, D, s, 6, 70, 7, PALE); label(c, 'C₆H₅NHCOCH₃  ' + s.m.toFixed(1) + ' g', x, g.rim + 6, 200); return; }
    const good = s.start === 'anilide', tip = on ? step(q, 0.05, 0.4) : 0, k = on ? step(q, 0.25, 0.75) : 0, low = on ? step(q, 0.65, 1) : 0, top = y - 84 - 14 * tip;
    beaker(c, x, y, 146, 138, () => {
      const L = fluid(WATER, good ? ['#e3ecd2', 0.62] : ['#8a5a2c', 0.72], k); c.fillStyle = rgba(L[0], L[1]); c.fillRect(x - 73, top, 146, y - top);
      if (good && k) { c.fillStyle = rgba(PALE, 0.85 * k * (1 - 0.85 * low)); c.fillRect(x - 73, top, 146, y - top); c.fillStyle = rgba(PALE, k * low); c.fillRect(x - 73, y - 22 * low, 146, 26); grains(c, x, y - 3, 66, 28 + 56 * (1 - low), 220 * k, PALE, 2); }
      if (!good) for (let i = 0; i < 12 * k; i++) { const d = SPOT[i * 7 + 3]; oval(c, x + d.u * 48, y - 7 - d.v * (10 + 50 * (1 - low)), 13 + 9 * d.r, 7 + 4 * d.r, i % 3 ? '#3a2012' : '#54301a'); }
      cubes(c, x, top + 22, 60, 30, 9, 9);
    });
    pourer(c, x + 86, g.rim + 30, tip, ['#ead9a0', 0.8], 1 - (on ? step(q, 0.12, 0.4) : 0)); if (on && q > 0.1 && q < 0.42) drops(c, x + 46, g.rim + 48, top, time, '#ead9a0', 1.3);
    label(c, good ? 'C₆H₅NHCOCH₃' : 'C₆H₅NH₂', x - 42, g.rim - 8, 140); label(c, 'HNO₃ + H₂SO₄', x - 42, g.rim + 20, 140); label(c, 'H₂O', x, D + 26, 60);
  }

  // ---------- aniline yellow ----------
  function yellowBench(c, g, s, time) {   // cold aniline is poured into the cold diazonium solution, which stands in ice
    const D = g.desk, x = g.mid, on = s.phase !== 'ready', q = s.q; card(c, x - 118, g.rim - 22, 236, D - g.rim + 16);
    if (s.step === 'weigh') { weigh(c, x, D, s, 6, 70, 7, GOLD); label(c, 'C₆H₅NH₂  ' + s.m.toFixed(1) + ' g', x, g.rim + 6, 200); return; }
    const y = D - 16, good = s.medium === 'ethanoate', tip = on ? step(q, 0.05, 0.4) : 0, k = on && good ? step(q, 0.25, 0.75) : 0, low = on ? step(q, 0.65, 1) : 0, top = y - 72 - 18 * tip;
    beaker(c, x, D - 6, 206, 92, () => { c.fillStyle = 'rgba(190,226,238,.7)'; c.fillRect(x - 103, D - 84, 206, 84); cubes(c, x - 82, D - 34, 10, 46, 4, 9); cubes(c, x + 82, D - 34, 10, 46, 4, 31); });
    beaker(c, x, y, 122, 136, () => { c.fillStyle = 'rgba(232,238,214,.6)'; c.fillRect(x - 61, top, 122, y - top); if (k) { c.fillStyle = rgba(GOLD, 0.75 * k * (1 - 0.7 * low)); c.fillRect(x - 61, top, 122, y - top); grains(c, x, y - 3, 55, 26 + 44 * (1 - low), 220 * k, GOLD, 2.1); } });
    pourer(c, x + 82, g.rim + 34, tip, ['#efe6c8', 0.75], 1 - (on ? step(q, 0.12, 0.4) : 0)); if (on && q > 0.1 && q < 0.42) drops(c, x + 44, g.rim + 52, top, time, '#e6dcb4', 1.3);
    label(c, 'C₆H₅NH₂', x - 58, g.rim - 8, 110); label(c, good ? 'CH₃COONa' : 'HCl', x - 58, g.rim + 20, 110); label(c, 'C₆H₅N₂Cl', x, D + 26, 110);
  }

  const SCENES = { dba: dbaBench, pair: pairBench, amide: amideBench, iodoform: iodoformBench, nitro: nitroBench, yellow: yellowBench };
  const api = { TALL, WIDE, FORM, room, bench: (c, g, s, time) => (s.step === 'melt' ? meltBench : SCENES[s.kind])(c, g, s, time) };
  root.SynthesisDraw = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
