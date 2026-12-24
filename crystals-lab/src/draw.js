/* Pictures of the eight benches. Knows nothing about controls or words: it is given what stands on the bench and how far the work has gone (s.q, 0 to 1).
   Sizes are in scene units: 390 x 464 on a phone and 650 x 440 on a wide screen. Only formulas, letters and numbers are written on the canvas. */
(function (root) {
  const K = root.CrystalsKernel || require('./kernel.js');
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
    [['#1f6fd0', 32, 40, 0.6], ['#23262a', 28, 34, 0.7], ['#f4f6f4', 30, 38, 0.8], ['#8fd06a', 30, 38, 0.62], ['#e9c35c', 26, 32, 0.75], ['#cfe6ec', 32, 40, 0.55]].forEach(([col, W, H, full], i) => jar(c, S(i), y, W, H, () => { c.fillStyle = col; c.fillRect(S(i) - W / 2, y - H * full, W, H); box(c, S(i) - W / 2 + 4, y - H * 0.5, W - 8, 11, 1.5, '#fffdf2'); }));
    box(c, 0, y, w, 8, 0, lin(c, 0, y, 0, y + 8, ['#b5713a', '#7d4517'])); c.fillStyle = 'rgba(92,48,10,.16)'; c.fillRect(0, y + 8, w, 7);
    c.fillStyle = lin(c, 0, D - 30, 0, D, ['rgba(20,60,60,0)', 'rgba(20,60,60,.25)']); c.fillRect(0, D - 30, w, 30);
    c.fillStyle = lin(c, 0, D, 0, h, ['#a8632f', '#74401a']); c.fillRect(0, D, w, h - D); c.fillStyle = '#d09057'; c.fillRect(0, D, w, 2.5); c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(0, D + 2.5, w, 3);
    for (let i = 0; i < 9; i++) { const s = SPOT[i + 40]; line(c, [[s.v * w, D + 14 + i * 10], [s.v * w + 60 + s.r * 120, D + 15 + i * 10]], 'rgba(70,34,8,.18)', 1.2); }
  }
  const card = (c, x, y, w, h, dark) => { box(c, x + 4, y + 5, w, h, 4, 'rgba(12,44,46,.24)'); box(c, x, y, w, h, 4, lin(c, 0, y, 0, y + h, dark ? ['#1d3a44', '#142a32'] : ['#ffffff', '#f6f6ee'])); };   // dark: behind what is white

  // ---------- glass ----------
  function shape(c, x, rim, base, r) { c.beginPath(); c.moveTo(x - r, rim); c.lineTo(x - r, base - r); c.arc(x, base - r, r, Math.PI, 0, true); c.lineTo(x + r, rim); }
  const chord = (r, up) => (up >= r ? r : Math.sqrt(Math.max(0, r * r - (r - up) * (r - up))));   // half width at a height above the bottom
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
  function pill(c, x, y, s) {   // a drop of water and how often the solid was washed
    c.font = '600 16px ' + NUM; const w = c.measureText(s).width + 42; box(c, x - w / 2, y - 15, w, 30, 15, '#083f4b'); disc(c, x - w / 2 + 16, y, 9, '#fffdf2'); c.fillStyle = '#2b8fb5'; c.beginPath(); c.moveTo(x - w / 2 + 16, y - 7); c.quadraticCurveTo(x - w / 2 + 25, y + 6, x - w / 2 + 16, y + 6); c.quadraticCurveTo(x - w / 2 + 7, y + 6, x - w / 2 + 16, y - 7); c.fill(); text(c, s, x + 12, y + 0.5, 16, '#fff');
  }
  function lamp(c, x, desk, time, tall) {   // spirit lamp
    const y = desk + 5; oval(c, x + 4, y + 1, 36, 5, 'rgba(0,0,0,.28)');
    c.fillStyle = 'rgba(206,232,238,.92)'; c.beginPath(); c.moveTo(x - 30, y - 3); c.quadraticCurveTo(x - 32, y - 24, x - 11, y - 28); c.lineTo(x + 11, y - 28); c.quadraticCurveTo(x + 32, y - 24, x + 30, y - 3); c.quadraticCurveTo(x, y + 3, x - 30, y - 3); c.fill();
    c.fillStyle = 'rgba(120,80,190,.6)'; c.beginPath(); c.moveTo(x - 28, y - 4); c.quadraticCurveTo(x - 29, y - 14, x - 22, y - 16); c.lineTo(x + 22, y - 16); c.quadraticCurveTo(x + 29, y - 14, x + 28, y - 4); c.quadraticCurveTo(x, y + 1, x - 28, y - 4); c.fill();
    box(c, x - 11, y - 35, 22, 8, 2, lin(c, x - 11, 0, x + 11, 0, ['#7a5208', '#ffe9a6', '#d3a02c', '#6d4a08'])); box(c, x - 4, y - 40, 8, 6, 1, '#efe7d4'); if (tall) fire(c, x, y - 40, 10, tall, time);
  }
  function fire(c, x, y, w, h, time, cols) {
    const [a, b, d] = cols || ['rgba(255,150,30,.85)', 'rgba(255,220,100,.95)', 'rgba(80,140,255,.85)'], f = 1 + Math.sin(time * 17) * 0.05 + Math.sin(time * 29) * 0.04, sway = Math.sin(time * 7) * w * 0.15;
    [[1, 1, a], [0.68, 0.7, b], [0.42, 0.34, d]].forEach(([k, m, col]) => { const W = w * k; c.fillStyle = col; c.beginPath(); c.moveTo(x - W, y); c.quadraticCurveTo(x - W * 1.25, y - h * m * 0.45, x + sway, y - h * m * f); c.quadraticCurveTo(x + W * 1.25, y - h * m * 0.45, x + W, y); c.quadraticCurveTo(x, y + 4, x - W, y); c.fill(); });
  }
  function steam(c, x, y, a, time, col) { for (let i = 0; i < 16; i++) { const s = SPOT[i * 3 + 9], p = (time * 0.3 + s.v) % 1; disc(c, x + s.u * 34 + Math.sin(time + s.p) * 6, y - p * 92, 8 + p * 17, rgba(col || '#ffffff', 0.62 * a * (1 - p))); } }
  function beaker(c, x, y, w, h, fill) { c.save(); c.beginPath(); c.roundRect(x - w / 2, y - h, w, h, [2, 2, 12, 12]); c.fillStyle = 'rgba(222,240,244,.6)'; c.fill(); c.clip(); fill(y - h, y); c.restore(); c.strokeStyle = '#7f9fa9'; c.lineWidth = 3; c.beginPath(); c.moveTo(x - w / 2 - 6, y - h - 5); c.lineTo(x - w / 2, y - h + 3); c.lineTo(x - w / 2, y - 12); c.quadraticCurveTo(x - w / 2, y, x - w / 2 + 12, y); c.lineTo(x + w / 2 - 12, y); c.quadraticCurveTo(x + w / 2, y, x + w / 2, y - 12); c.lineTo(x + w / 2, y - h + 3); c.lineTo(x + w / 2 + 6, y - h - 5); c.stroke(); box(c, x - w / 2 + 7, y - h + 12, 5, h - 34, 2.5, 'rgba(255,255,255,.6)'); }

  // ---------- parts that several benches share ----------
  const grains = (c, x, y, a, b, n, col, r, from) => { for (let i = 0; i < n; i++) { const d = SPOT[(i * 3 + (from || 0)) % 260]; disc(c, x + d.u * a, y - d.v * b, r + d.r * r, i % 3 ? col : shade(col, i % 2 ? 0.22 : -0.16)); } };
  // A funnel with filter paper over a glass. wet: the colour of what drips through, or null;  rest: the colour of the solid that stays;  p: how far it has gone
  function filterSet(c, x, D, L, wet, rest, p, time, heap) {
    const y = D - 172; line(c, [[x + 78, D], [x + 78, y - 26]], '#5b7480', 6); box(c, x + 44, D - 6, 52, 7, 2, '#5b7480'); line(c, [[x + 78, y + 34], [x + 26, y + 34]], '#5b7480', 5);
    beaker(c, x, D - 6, 82, 84, (top, base) => { if (wet) { c.fillStyle = rgba(wet[0], wet[1]); c.fillRect(x - 41, base - 56 * p, 82, 56 * p); } }); if (wet && p > 0 && p < 1) for (let i = 0; i < 3; i++) oval(c, x, y + 92 + ((time * 60 + i * 22) % 60), 2.2, 4, rgba(wet[0], 0.95));
    poly(c, [[x - 52, y], [x + 52, y], [x + 6, y + 60], [x + 6, y + 88], [x - 6, y + 88], [x - 6, y + 60]], 'rgba(222,240,244,.75)'); poly(c, [[x - 46, y - 4], [x + 46, y - 4], [x, y + 54]], '#fffdf6'); c.save(); c.beginPath(); c.moveTo(x - 43, y - 1); c.lineTo(x + 43, y - 1); c.lineTo(x, y + 52); c.closePath(); c.clip();
    if (L && p < 1) { const t = y + 4 + 46 * p; c.fillStyle = rgba(L[0], Math.min(1, L[1] + 0.2)); c.fillRect(x - 46, t, 92, 60); } if (rest) { const h = heap || 30 * p; if (rest === '#ffffff') rest = '#ccd6d4'; if (h > 1) { c.fillStyle = rest; c.fillRect(x - 46, y + 52 - h - 6, 92, 60); grains(c, x, y + 50, 34, h, 60, rest, 1.6); } } c.restore();
    line(c, [[x - 52, y], [x - 6, y + 60], [x - 6, y + 88]], '#7f9fa9', 2.5); line(c, [[x + 52, y], [x + 6, y + 60], [x + 6, y + 88]], '#7f9fa9', 2.5);
  }

  // ---------- parts of this lab ----------
  const WATER = ['#a9d6e2', 0.6], heat = (c, x, D, time, on) => { const y = D - 104; lamp(c, x, D, time, on ? 44 : 0); [[-52, -62], [52, 62]].forEach(([a, b]) => line(c, [[x + a, y + 3], [x + b, D]], '#5b7480', 5)); box(c, x - 64, y, 128, 5, 2, '#5b7480'); return y; };
  // Flat, shiny crystals. Every one keeps its place. up: how high the heap is;  n: how many;  size: in scene units
  function gems(c, x, y, a, up, n, size, col, from) {
    for (let i = 0; i < n; i++) {
      const d = SPOT[(i * 7 + (from || 0)) % 260], e = SPOT[(i * 3 + 11) % 260], r = size * (0.7 + 0.5 * e.r), X = x + d.u * Math.max(0, a - r), Y = y - r * 0.6 - d.v * up * (1 - d.u * d.u * 0.8), t = d.p;
      const p = [0, 1.9, 3.1, 5].map((k, j) => [X + Math.cos(t + k) * r * (j % 2 ? 1 : 0.78), Y + Math.sin(t + k) * r * 0.72]); poly(c, p, shade(col, i % 3 ? 0.06 : -0.14)); poly(c, [p[0], p[1], [X, Y]], shade(col, 0.42)); if (size > 3) line(c, [...p, p[0]], rgba(shade(col, -0.35), 0.5), 0.8);
    }
  }
  function dish(c, x, y, inside) {   // an evaporating dish: y is its foot
    oval(c, x + 3, y, 44, 5, 'rgba(0,0,0,.22)'); c.fillStyle = lin(c, x - 74, 0, x + 74, 0, ['#c9d4d6', '#ffffff', '#aebdc1']); c.beginPath(); c.moveTo(x - 74, y - 38); c.quadraticCurveTo(x - 56, y, x - 22, y); c.lineTo(x + 22, y); c.quadraticCurveTo(x + 56, y, x + 74, y - 38); c.closePath(); c.fill();
    oval(c, x, y - 38, 74, 17, '#eef3f3'); c.save(); c.beginPath(); c.ellipse(x, y - 37, 67, 14, 0, 0, TAU); c.clip(); oval(c, x, y - 37, 67, 14, '#d3dee0'); inside(x, y - 26); c.restore();
  }
  function balance(c, x, D, shown, on) {   // with a dish of what is weighed
    box(c, x - 68, D - 52, 136, 50, 9, lin(c, 0, D - 52, 0, D, ['#f4f7f7', '#b9c7cb'])); box(c, x - 56, D - 42, 86, 28, 4, '#12343c'); text(c, shown, x - 13, D - 27, 19, '#8ff0c8'); text(c, 'g', x + 47, D - 27, 17, '#10282f'); box(c, x - 7, D - 60, 14, 10, 2, '#7f9298'); box(c, x - 60, D - 66, 120, 7, 3, lin(c, x - 60, 0, x + 60, 0, ['#8fa0a5', '#f2f6f6', '#8fa0a5'])); if (on) on(D - 66);
  }
  const heap = (c, x, y, m, max, n, size, col) => gems(c, x, y, 20 + 30 * Math.sqrt(Math.min(1, m / max)), 6 + 22 * Math.min(1, m / max), Math.round(n * Math.min(1, 0.15 + m / max)), size, col);
  function flask(c, x, y, fill) {   // a conical flask: y is its foot
    const path = () => { c.beginPath(); c.moveTo(x - 13, y - 112); c.lineTo(x - 13, y - 82); c.lineTo(x - 50, y - 10); c.quadraticCurveTo(x - 54, y, x - 42, y); c.lineTo(x + 42, y); c.quadraticCurveTo(x + 54, y, x + 50, y - 10); c.lineTo(x + 13, y - 82); c.lineTo(x + 13, y - 112); };
    oval(c, x + 3, y, 52, 6, 'rgba(0,0,0,.24)'); c.save(); path(); c.closePath(); c.fillStyle = 'rgba(222,240,244,.6)'; c.fill(); c.clip(); fill(); c.restore(); path(); c.strokeStyle = '#7f9fa9'; c.lineWidth = 3; c.stroke(); box(c, x - 18, y - 116, 36, 6, 3, '#9fbcc6');
  }
  function burette(c, x, top, base, used) {   // used: 0 to 1, how much has run out
    line(c, [[x + 44, base + 118], [x + 44, top - 10]], '#5b7480', 6); line(c, [[x + 44, top + 46], [x, top + 46]], '#5b7480', 5); box(c, x - 8, top, 16, base - top, 3, 'rgba(226,241,244,.95)'); const y = top + 14 + (base - top - 22) * used; c.fillStyle = 'rgba(140,196,214,.75)'; c.fillRect(x - 7, y, 14, base - y);
    for (let i = 0; i < 20; i++) line(c, [[x - 8, top + 14 + i * (base - top - 22) / 20], [x - (i % 5 ? 2 : -3), top + 14 + i * (base - top - 22) / 20]], '#3f5b66', i % 5 ? 0.7 : 1.2); c.strokeStyle = '#7f9fa9'; c.lineWidth = 2; c.beginPath(); c.roundRect(x - 8, top, 16, base - top, 3); c.stroke(); box(c, x - 13, base, 26, 9, 3, '#c4126a'); box(c, x - 2.5, base + 9, 5, 16, 1, '#9fbcc6');
  }
  const drops = (c, x, a, b, time, col, k) => { for (let i = 0; i < 2; i++) oval(c, x, a + ((time * 90 + i * (b - a) / 2) % (b - a)), 2.6 * (k || 1), 4.2 * (k || 1), col); };
  function tube(c, x, top, base, L, level, r) { if (L) pour(c, x, level, base, r || 20, L); glass(c, x, top, base, r || 20); }

  // ---------- which method? ----------
  // What is put together: [the solid or the solution in the flask, the acid or the second solution]
  const PAIR = {
    copperSulfate: { excess: ['CuO', 'H₂SO₄'], titrate: ['Cu(OH)₂', 'H₂SO₄'], mix: ['CuCl₂', 'K₂SO₄'], liquid: '#2f86dc', solid: '#26282c', base: '#62b6e0' },
    magnesiumSulfate: { excess: ['MgCO₃', 'H₂SO₄'], titrate: ['Mg(OH)₂', 'H₂SO₄'], mix: ['MgCl₂', 'K₂SO₄'], solid: '#f3f5f2', base: '#f3f5f2' },
    sodiumChloride: { excess: ['Na₂CO₃', 'HCl'], titrate: ['NaOH', 'HCl'], mix: ['NaNO₃', 'KCl'], solid: '#f3f5f2' },
    potassiumNitrate: { excess: ['K₂CO₃', 'HNO₃'], titrate: ['KOH', 'HNO₃'], mix: ['KCl', 'NaNO₃'], solid: '#f3f5f2' },
    silverChloride: { excess: ['Ag', 'HCl'], titrate: ['Ag₂O', 'HCl'], mix: ['AgNO₃', 'NaCl'], solid: '#aab4b8', base: '#4a3a30' },
    leadSulfate: { excess: ['PbCO₃', 'H₂SO₄'], titrate: ['Pb(OH)₂', 'H₂SO₄'], mix: ['Pb(NO₃)₂', 'Na₂SO₄'], solid: '#f3f5f2', base: '#f3f5f2' }
  };
  function wayBench(c, g, s, time) {
    const D = g.desk, x = g.mid, on = s.phase !== 'ready', q = s.q, p = step(q, 0.1, 0.9), P = PAIR[s.target], [a, b] = P[s.method], seen = [...K.truths(s)][0], sol = P.liquid ? [P.liquid, 0.7] : WATER; card(c, x - 116, g.rim - 18, 232, D - g.rim + 12, true);
    if (s.method === 'excess') {
      const y = heat(c, x, D, time, q < 1 && on), fizz = /CO₃/.test(a) && on && q < (seen === 'stops' ? 0.45 : 0.85);
      beaker(c, x, y, 116, 118, () => { const L = fluid(WATER, sol, on && seen === 'left' ? p : 0); c.fillStyle = rgba(L[0], L[1]); c.fillRect(x - 58, y - 78, 116, 78); if (on) { const n = seen === 'dissolves' ? 130 * (1 - p) : seen === 'left' ? 130 - 70 * p : 130; if (seen === 'none') { for (let i = 0; i < 7; i++) box(c, x - 46 + i * 13, y - 10 - (i % 2) * 5, 16, 5, 1, i % 2 ? '#c9d2d5' : '#93a1a6'); } else grains(c, x, y - 2, 50, 14 + 46 * (1 - step(q, 0.1, 0.4)), n, P.solid, seen === 'stops' ? 2.6 : 1.8); } if (fizz) grains(c, x, y - 8 - ((time * 30) % 12), 48, 66, 40, '#ffffff', 1.4, 90); });
      if (!on || q < 0.35) { const Y = y - 150; c.save(); c.translate(x + 34, Y); c.rotate(-0.5); box(c, 8, -3, 60, 6, 3, '#9fb0b5'); oval(c, 0, 0, 15, 7, '#c6d2d5'); oval(c, 0, -3, 11, 4.5, P.solid); c.restore(); } if (on && q < 0.35) drops(c, x + 26, y - 140, y - 84, time, P.solid);
      label(c, b, x, y - 32, 90); label(c, a, x - 62, g.rim + 4, 90); return;
    }
    if (s.method === 'titrate') {
      const y = D - 6, no = seen === 'flask', done = step(q, 0.85, 0.9); burette(c, x, g.rim - 34, y - 142, on && !no ? 0.1 + 0.5 * p : 0.1); if (on && !no && q < 0.85) drops(c, x, y - 116, y - 44, time, '#8cc4d6');
      flask(c, x, y, () => { const L = no ? ['#cfe6ec', 0.75] : fluid(['#f0cf3a', 0.7], ['#f0892a', 0.75], done); c.fillStyle = rgba(L[0], L[1]); if (on || !no) c.fillRect(x - 60, y - 46, 120, 46); else { c.fillStyle = rgba('#cfe6ec', 0.75); c.fillRect(x - 60, y - 46, 120, 46); } if (no) grains(c, x, y - 2, 46, on ? 14 + 16 * (1 - p) : 14, 120, P.base, 2.1); });
      label(c, a, x - 78, D - 62, 74); label(c, b, x - 66, g.rim + 4, 90); return;
    }
    const y = D - 6, tip = on ? step(q, 0.05, 0.4) : 0, k = step(q, 0.3, 0.95), white = seen === 'falls', top = y - 60 - 30 * tip;
    beaker(c, x, y, 118, 134, () => { const L = P.liquid ? [P.liquid, 0.55] : WATER; c.fillStyle = rgba(L[0], L[1]); c.fillRect(x - 59, top, 118, y - top); if (white && on) { c.fillStyle = rgba('#f7f9f7', 0.9 * step(q, 0.12, 0.35) * (1 - 0.75 * k)); c.fillRect(x - 59, top, 118, y - top); c.fillStyle = rgba('#f7f9f7', k); c.fillRect(x - 59, y - 18 * k, 118, 20); grains(c, x, y - 2, 54, 20 + 60 * (1 - k), 160 * step(q, 0.12, 0.35), '#ffffff', 1.9); } });
    c.save(); c.translate(x + 74, g.rim + 26); c.rotate(-0.25 - 0.75 * tip); c.translate(0, 0); c.fillStyle = 'rgba(169,214,226,.7)'; c.beginPath(); c.roundRect(-13, 26 + 44 * tip, 26, 54 - 44 * tip, [2, 2, 13, 13]); c.fill(); c.strokeStyle = '#8fb3bd'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(-14, -8); c.lineTo(-14, 68); c.arc(0, 68, 14, Math.PI, 0, true); c.lineTo(14, -8); c.stroke(); c.restore(); if (on && q > 0.08 && q < 0.4) drops(c, x + 40, g.rim + 40, top, time, '#a9d6e2', 1.3);
    label(c, a, x, y - 28, 100); label(c, b, x + 62, g.rim - 2, 96);
  }

  // ---------- copper(II) sulfate ----------
  const BLUE = '#1f6fe0', BLACK = '#26282c';
  function excessBench(c, g, s, time) {
    const D = g.desk, on = s.phase !== 'ready', q = s.q, p = step(q, 0.1, 0.9), x = g.mid;
    if (s.step === 'stir') {
      const X = g.left - 4, y = heat(c, X, D, time, on && q < 1), left = K.truths(s).has('powder.left'), share = Math.min(1, s.powder / 4); card(c, g.right - 66, g.rim - 14, 132, D - g.rim + 8);
      beaker(c, X, y, 122, 126, () => { const L = fluid(WATER, [BLUE, 0.45 + 0.4 * share], on ? p : 0); c.fillStyle = rgba(L[0], L[1]); c.fillRect(X - 61, y - 86, 122, 86); if (on) { const n = left ? 200 - 110 * p : 200 * (1 - step(q, 0.1, 0.8)); grains(c, X, y - 2, 54, left ? 10 + 60 * (1 - p) : 70 * (1 - p) + 6, n, BLACK, 1.7); if (left) { c.fillStyle = rgba(BLACK, 0.85 * p); c.fillRect(X - 61, y - 5, 122, 6); } } });
      if (on && q < 1) { const a = Math.sin(time * 5) * 9; line(c, [[X + 30 + a, y - 170], [X + a * 0.5, y - 10]], 'rgba(190,220,230,.95)', 5); } if (s.phase !== 'done') label(c, 'H₂SO₄', X, y - 46, 100); label(c, s.c.toFixed(2) + ' mol/L', X, g.rim + 6, 130);
      balance(c, g.right, D, s.powder.toFixed(1), y0 => { if (!on || q < 0.1) grains(c, g.right, y0, 40, 20 * share + 8, 60 + 120 * share, BLACK, 1.8); }); label(c, 'CuO', g.right, g.rim + 6, 90); return;
    }
    if (s.step === 'heat') {
      const dry = s.how === 'dry', hot = on && (dry ? q < 0.95 : q < 0.4), y = heat(c, x, D, time, hot); card(c, x - 110, g.rim - 14, 220, y - g.rim - 60, true);
      dish(c, x, y, (X, Y) => { const wet = on ? (dry ? 1 - step(q, 0.1, 0.75) : 1 - 0.45 * step(q, 0.05, 0.4)) : 1; if (wet > 0) oval(c, X, Y - 8 - 4 * wet, 66 * Math.sqrt(wet), 14 * Math.sqrt(wet), rgba(mix('#2f86dc', '#1558c0', 1 - wet), 0.9)); if (on && !dry) gems(c, X, Y, 54, 13, 34 * step(q, 0.45, 1), 9, BLUE); if (on && dry) grains(c, X, Y + 2, 56, 15, 260 * step(q, 0.4, 0.9), mix('#5a9be6', '#f4f7f8', step(q, 0.6, 0.95)), 1.9); });
      if (hot) steam(c, x, y - 58, 0.7, time); return;
    }
    card(c, x - 100, g.rim - 14, 200, D - g.rim + 8); weigh(c, x, D, s, 8, 60, 8, BLUE);
  }
  function weigh(c, x, D, s, max, n, size, col) { const on = s.phase !== 'ready', m = K.value(s); balance(c, x, D, on && s.q > 0.5 ? m.toFixed(2) : '- -', y => { if (on && s.q > 0.1 && m > 0.01) heap(c, x, y - 1 - 60 * (1 - step(s.q, 0.1, 0.45)), m, max, n, size, col); }); }

  // ---------- common salt ----------
  function neutralBench(c, g, s, time) {
    const D = g.desk, wide = g.w > 500, on = s.phase !== 'ready', q = s.q, p = step(q, 0.05, 0.95);
    if (s.see === 'salt') {
      const x = g.mid, tint = s.run === 'indicator', y = heat(c, x, D, time, on && q < 0.45); card(c, x - 110, g.rim - 14, 220, y - g.rim - 60, true);
      dish(c, x, y, (X, Y) => { const wet = on ? 1 - 0.85 * step(q, 0.1, 0.9) : 1, L = tint ? '#f0a25a' : '#bfdfe8'; oval(c, X, Y - 8 - 4 * wet, 66 * Math.sqrt(wet), 14 * Math.sqrt(wet), rgba(L, 0.75)); if (on) for (let i = 0; i < 60 * step(q, 0.4, 1); i++) { const d = SPOT[i * 4 % 260], r = 4 + 3.5 * d.r, X1 = X + d.u * 52, Y1 = Y - 3 - d.v * 13 * (1 - d.u * d.u), col = tint ? '#f6b27a' : '#ffffff'; box(c, X1 - r / 2, Y1 - r / 2, r, r, 1, shade(col, i % 3 ? 0 : -0.1)); c.strokeStyle = 'rgba(80,110,120,.45)'; c.lineWidth = 0.7; c.strokeRect(X1 - r / 2, Y1 - r / 2, r, r); } });
      if (on && q < 0.45) steam(c, x, y - 58, 0.7, time); return;
    }
    // the burette, the flask, and a closer look at the scale
    const x = wide ? 210 : 104, y = D - 6, after = s.see === 'after', run = on && after ? p : 0, now = s.s0 + (after ? s.V * run : 0), X = wide ? 470 : 294, W = 150, T = g.rim - 24, B = D - 14, v = 74, cy = (T + B) / 2, done = after && on ? step(q, 0.93, 0.97) : 0;
    card(c, x - 74, g.rim - 30, 140, D - g.rim + 24); burette(c, x, g.rim - 34, y - 142, on ? now / 50 : 0.04); if (on && after && q < 0.95) drops(c, x, y - 116, y - 44, time, '#8cc4d6'); flask(c, x, y, () => { const L = fluid(['#f0cf3a', 0.7], ['#f0892a', 0.8], done), h = 34 + 16 * run; c.fillStyle = rgba(L[0], L[1]); c.fillRect(x - 60, y - h, 120, h); }); label(c, 'HCl', x - 46, g.rim + 6, 60); label(c, 'NaOH', x, y - 18, 70);
    card(c, X - W / 2, T, W, B - T); c.save(); c.beginPath(); c.rect(X - W / 2, T, W, B - T); c.clip(); const L = X - 26, R1 = X + 40; box(c, L, T - 10, R1 - L, B - T + 20, 0, 'rgba(226,241,244,.9)');
    if (on) {
      const z = m => cy + (m - now) * v; c.fillStyle = 'rgba(140,196,214,.62)'; c.beginPath(); c.moveTo(L, cy - 9); c.quadraticCurveTo((L + R1) / 2, cy + 9, R1, cy - 9); c.lineTo(R1, B + 10); c.lineTo(L, B + 10); c.closePath(); c.fill(); c.strokeStyle = '#2f7d92'; c.lineWidth = 2; c.beginPath(); c.moveTo(L, cy - 9); c.quadraticCurveTo((L + R1) / 2, cy + 9, R1, cy - 9); c.stroke();
      for (let i = Math.max(0, Math.floor((now - 2.2) * 10)); i <= (now + 2.2) * 10; i++) { const Y = z(i / 10), w = i % 10 ? (i % 5 ? 14 : 22) : 34; line(c, [[L, Y], [L + w, Y]], '#22424c', i % 10 ? 1.1 : 2); if (i % 10 === 0) text(c, String(i / 10), L - 18, Y, 19, '#10282f'); } if (s.phase === 'done') line(c, [[L, cy], [R1 + 16, cy]], 'rgba(196,18,106,.75)', 1.4);
    } line(c, [[L, T], [L, B]], '#7f9fa9', 3); line(c, [[R1, T], [R1, B]], '#7f9fa9', 3); c.restore();
  }

  // ---------- an insoluble salt ----------
  const WITH = { sulfate: 'Na₂SO₄', carbonate: 'Na₂CO₃', nitrate: 'NaNO₃', chloride: 'NaCl' };
  function precipBench(c, g, s, time) {
    const D = g.desk, on = s.phase !== 'ready', q = s.q, seen = [...K.truths(s)][0], y = D - 6;
    if (s.do === 'wash') {
      const x = g.left - 2, X = g.right + 2, p = step(q, 0.05, 0.5), k = step(q, 0.6, 0.95); card(c, x - 74, g.rim - 14, 160, D - g.rim + 8); card(c, X - 44, g.rim - 14, 96, D - g.rim + 8, true); filterSet(c, x - 4, D, WATER, WATER, '#ffffff', on ? p : 0, time, 26); label(c, 'BaSO₄', x - 4, D - 196, 90); pill(c, x + 4, D + 38, s.n + ' ×');
      const L = ['#7cc3de', 0.4]; tube(c, X, g.rim + 60, g.base, on && q > 0.5 ? L : null, g.rim + 120, 24); if (on && seen !== 'none' && k > 0) { c.save(); shape(c, X, g.rim + 120, g.base, 24); c.closePath(); c.clip(); c.fillStyle = rgba('#ffffff', (seen === 'solid.white' ? 0.88 : 0.5) * k); c.fillRect(X - 24, g.rim + 120, 48, 200); grains(c, X, g.base - 2, 22, 90, (seen === 'solid.white' ? 60 : 24) * k, '#ffffff', seen === 'solid.white' ? 2 : 1); c.restore(); }
      box(c, X - 5, g.rim - 6, 10, 38, 3, 'rgba(210,232,238,.95)'); poly(c, [[X - 4, g.rim + 32], [X + 4, g.rim + 32], [X, g.rim + 44]], '#cfe3e8'); if (on && q > 0.55 && q < 0.8) drops(c, X, g.rim + 48, g.rim + 118, time, '#dff1f5'); label(c, 'AgNO₃', X, D + 25, 90); return;
    }
    const x = g.mid, white = s.with === 'sulfate' || s.with === 'carbonate', acid = s.do === 'acid', k = step(q, 0.15, 0.5), gone = on && acid && seen === 'acid.fizz' ? step(q, 0.2, 0.9) : 0, start = acid ? (on ? 1 : 0) : on ? k : 0; card(c, x - 112, g.rim - 14, 224, D - g.rim + 8, true);
    beaker(c, x, y, 122, 150, () => { c.fillStyle = rgba(WATER[0], WATER[1]); c.fillRect(x - 61, y - 96, 122, 96); if (!white || !on) return; const a = start * (1 - gone), low = acid ? 1 : step(q, 0.5, 1); c.fillStyle = rgba('#f7f9f7', a * (1 - 0.8 * low) * 0.95); c.fillRect(x - 61, y - 96, 122, 96); c.fillStyle = rgba('#f7f9f7', a); c.fillRect(x - 61, y - 24 * low * (1 - gone), 122, 26); grains(c, x, y - 3, 54, 26 + 62 * (1 - low), 180 * a, '#ffffff', 2); if (gone && q < 0.92) grains(c, x, y - 14 - ((time * 36) % 14), 54, 74, 60, '#ffffff', 1.8, 80); });
    box(c, x + 24, g.rim - 8, 12, 46, 4, 'rgba(210,232,238,.95)'); poly(c, [[x + 25, g.rim + 38], [x + 35, g.rim + 38], [x + 30, g.rim + 54]], '#cfe3e8'); if (on && q < 0.45) drops(c, x + 30, g.rim + 58, y - 98, time, '#a9d6e2', 1.2); label(c, acid ? 'HCl' : WITH[s.with], x + 74, g.rim + 6, 72); label(c, acid ? 'BaCl₂ + ' + WITH[s.with] : 'BaCl₂', x, y - 60, 122);
  }

  // ---------- crystals from an impure sample ----------
  const LOOK = { benzoic: { pure: '#ffffff', wet: '#d9c39a', size: 6 }, alum: { pure: '#ffffff', wet: '#d9c39a', size: 9 }, vitriol: { pure: BLUE, wet: '#2b9aa8', size: 9 } }, DIRT = '#5b3d20';
  function cleanBench(c, g, s, time) {
    const D = g.desk, on = s.phase !== 'ready', q = s.q, p = step(q, 0.05, 0.9), x = g.mid, C = LOOK[s.sample], all = K.enough(s), wet = [C.wet, 0.62], ml = s.volume + ' mL'; card(c, x - 112, g.rim - 14, 224, D - g.rim + 8, true);
    if (s.step === 'hot') {
      const y = heat(c, x, D, time, on && q < 1), v = K.IMPURE[s.sample].volumes, h = 34 + 54 * v.indexOf(s.volume) / (v.length - 1);
      beaker(c, x, y, 124, 124, () => { const L = on ? fluid(WATER, wet, p) : WATER; c.fillStyle = rgba(L[0], L[1]); c.fillRect(x - 62, y - h, 124, h); const n = on ? (all ? 60 * (1 - step(q, 0.1, 0.8)) : 60 - 26 * p) : 60; gems(c, x, y, 56, 16, n, C.size * 0.8, mix(C.pure, C.wet, 0.25)); grains(c, x, y - 1, 54, on ? 6 + 30 * (1 - p) : 14, 46, DIRT, 1.6); }); label(c, ml, x + 74, g.rim + 6, 74); if (on) steam(c, x, y - 124, 0.5 * p, time); return;
    }
    if (s.step === 'paper') {
      filterSet(c, x - 14, D, on ? wet : null, wet, null, on ? p : 0, time); if (on && q > 0.3) { const Y = D - 172, k = step(q, 0.3, 0.8); c.save(); c.beginPath(); c.moveTo(x - 57, Y - 1); c.lineTo(x + 29, Y - 1); c.lineTo(x - 14, Y + 52); c.closePath(); c.clip(); if (!all) gems(c, x - 14, Y + 44, 24, 26, 26 * k, 7, C.pure === '#ffffff' ? '#dfe8ea' : C.pure); grains(c, x - 14, Y + 50, 26, 26, 90 * k, DIRT, 1.6); c.restore(); }
      label(c, ml, x + 62, g.rim + 6, 84); return;
    }
    if (s.step === 'crystals') {
      const y = D - 26, ice = s.cool === 'ice', m = K.back(s) / K.IMPURE[s.sample].total; if (ice) { beaker(c, x, D - 6, 196, 92, () => { c.fillStyle = 'rgba(190,226,238,.7)'; c.fillRect(x - 98, D - 76, 196, 76); for (let i = 0; i < 26; i++) { const d = SPOT[i * 6 + 5]; box(c, x + d.u * 88 - 8, D - 78 + d.v * 60, 16, 14, 3, i % 2 ? 'rgba(255,255,255,.85)' : 'rgba(222,242,250,.9)'); } }); }
      beaker(c, x, y, 118, 130, () => { c.fillStyle = rgba(wet[0], wet[1]); c.fillRect(x - 59, y - 84, 118, 84); if (on) gems(c, x, y, 54, 8 + 60 * m, 110 * Math.min(1, m * 1.5) * step(q, 0.3, 1), C.size, C.pure); }); label(c, ice ? '0 °C' : '20 °C', x, g.rim + 6, 90); return;
    }
    weigh(c, x, D, s, K.IMPURE[s.sample].total * 0.8, 70, C.size, C.pure === '#ffffff' ? '#f3f7f8' : C.pure);
  }

  // ---------- melting points ----------
  function meltBench(c, g, s, time) {
    const D = g.desk, wide = g.w > 500, on = s.phase !== 'ready', q = s.q, x = wide ? 200 : 104, y = D - 104, read = K.melt(s), fast = s.rate === 'fast', now = on ? Math.round((25 + (read - 25) * Math.sqrt(p01(q))) * 10) / 10 : 25, X = wide ? 420 : 246, Z = wide ? 560 : 338, T = g.rim - 22, B = D - 16, cy = (T + B) / 2;
    card(c, x - 80, g.rim - 30, 160, D - g.rim + 24, true); heat(c, x, D, time, on && q < 1); beaker(c, x, y, 108, 108, () => { c.fillStyle = 'rgba(246,226,150,.55)'; c.fillRect(x - 54, y - 82, 108, 82); });
    const up = on && q < 1 ? Math.sin(time * 5) * 12 : 0; line(c, [[x - 36, y - 128 + up], [x - 36, y - 18 + up], [x - 14, y - 18 + up]], 'rgba(225,240,245,.95)', 3.5);   // the stirrer moves up and down
    box(c, x - 4, g.rim - 22, 8, y - g.rim - 6, 4, 'rgba(240,248,250,.95)'); box(c, x - 1.4, y - 34 - 100 * Math.min(1, now / 180), 2.8, 100 * Math.min(1, now / 180), 1, '#d62828'); disc(c, x, y - 28, 6, '#d62828'); box(c, x + 7, y - 78, 5, 54, 2, 'rgba(255,255,255,.75)'); box(c, x + 8, y - 34, 3, 9, 1, '#ffffff'); line(c, [[x - 5, y - 66], [x + 13, y - 66]], '#c4126a', 2.4); label(c, s.tag || '', x - 56, g.rim - 6, 40);
    // the thermometer from near
    card(c, X - 52, T, 104, B - T); c.save(); c.beginPath(); c.rect(X - 52, T, 104, B - T); c.clip(); box(c, X + 8, T - 9, 24, B - T + 20, 0, 'rgba(226,241,244,.95)'); const v = 11, z = m => cy - (m - now) * v; box(c, X + 16, cy, 8, B, 0, '#d62828');
    for (let m = Math.floor(now - 15); m <= now + 15; m++) { const w = m % 10 ? (m % 5 ? 9 : 14) : 20; line(c, [[X + 8, z(m)], [X + 8 - w, z(m)]], '#10282f', m % 10 ? 1 : 1.8); if (m % 5 === 0) text(c, String(m), X - 32, z(m), 17, '#10282f'); } if (s.phase === 'done') line(c, [[X - 50, cy], [X + 40, cy]], 'rgba(196,18,106,.8)', 1.4); c.restore(); text(c, '°C', X + 41, T + 14, 13, '#10282f');
    // the powder in the thin tube from near
    const W = 62, k = s.phase === 'done' ? (s.read === 'start' ? 0.12 : 1) : 0, b = B - 26, H = 92; card(c, Z - W / 2, T, W, B - T, true); c.save(); shape(c, Z, T + 40, b, 17); c.closePath(); c.clip(); c.fillStyle = 'rgba(226,241,244,.25)'; c.fillRect(Z - 17, T, 34, B - T); if (k < 1) grains(c, Z, b - 4 - 30 * k, 15, H * (1 - k), 200, '#f4f7f7', 2.1); if (k > 0) { c.fillStyle = 'rgba(214,236,244,.75)'; c.fillRect(Z - 17, b - (k < 1 ? 20 : H * 0.7), 34, H); if (k === 1) c.fillStyle = 'rgba(255,255,255,.6)', c.fillRect(Z - 17, b - H * 0.7, 34, 2); } c.restore(); glass(c, Z, T + 40, b, 17);
  }
  const p01 = q => Math.max(0, Math.min(1, (q - 0.05) / 0.9));

  // ---------- double salts ----------
  const GREEN = '#a9d9b4';
  function doubleBench(c, g, s, time) {
    const D = g.desk, x = g.mid, on = s.phase !== 'ready', q = s.q, p = step(q, 0.1, 0.9), mohr = s.salt === 'mohr', N = K.DOUBLE[s.salt].signs, col = mohr ? GREEN : '#f3f7f8'; card(c, x - 112, g.rim - 14, 224, D - g.rim + 8, true);
    if (s.step === 'weigh') { weigh(c, x, D, s, mohr ? 11 : 15, 60, 9, col); label(c, N[0] + '  ' + K.firstOf(s).toFixed(1) + ' g', x, g.rim + 6, 210); label(c, N[1] + '  ' + s.second.toFixed(1) + ' g', x, g.rim + 34, 210); return; }
    if (s.step === 'colour') {
      const y = heat(c, x, D, time, on && q < 1), start = mohr ? ['#bfe6c6', 0.6] : WATER, bad = s.acid === 'without', end = bad ? (mohr ? ['#b8722c', 0.8] : ['#f1f5f3', 0.85]) : start, L = on ? fluid(start, end, p) : start;
      beaker(c, x, y, 122, 122, () => { c.fillStyle = rgba(L[0], L[1]); c.fillRect(x - 61, y - 84, 122, 84); if (on && bad) grains(c, x, y - 4, 54, 74, 60 * p, mohr ? '#8a4a16' : '#ffffff', 1.5); }); if (!bad) label(c, 'H₂SO₄', x + 66, g.rim + 6, 80); label(c, N[0].split('·')[0] + ' + ' + N[1].split('·')[0], x, y - 44, 122); return;
    }
    const y = D - 14, slow = s.speed === 'slow'; if (!slow) beaker(c, x, D - 6, 196, 80, () => { c.fillStyle = 'rgba(190,226,238,.7)'; c.fillRect(x - 98, D - 66, 196, 66); for (let i = 0; i < 24; i++) { const d = SPOT[i * 6 + 5]; box(c, x + d.u * 88 - 8, D - 68 + d.v * 50, 16, 14, 3, 'rgba(255,255,255,.85)'); } });
    beaker(c, x, y, 128, 128, () => { const L = mohr ? ['#bfe6c6', 0.55] : WATER; c.fillStyle = rgba(L[0], L[1]); c.fillRect(x - 64, y - 82, 128, 82); if (on) { const k = step(q, 0.2, 1); if (slow) gems(c, x, y, 58, 18, 11, 21 * k, col, 3); else gems(c, x, y, 60, 26, 240 * k, 3, col); } }); if (on && !slow && q < 1) line(c, [[x + 36 + Math.sin(time * 9) * 12, y - 172], [x + Math.sin(time * 9) * 12, y - 10]], 'rgba(190,220,230,.95)', 5);
  }

  // ---------- potassium iron(III) oxalate ----------
  const LEAF = '#3fae49', RUST = '#8f431a';
  function oxalateBench(c, g, s, time) {
    const D = g.desk, x = g.mid, on = s.phase !== 'ready', q = s.q, p = step(q, 0.1, 0.9), y = D - 6;
    if (s.step === 'grow') {
      const dark = s.place === 'dark', Y = D - 10; card(c, x - 130, g.rim - 20, 260, D - g.rim + 14, dark); if (!dark) { const r = 27; for (let i = 0; i < 12; i++) { const A = i / 12 * TAU + time * 0.15; line(c, [[x + 70 + Math.cos(A) * (r + 6), g.rim + 26 + Math.sin(A) * (r + 6)], [x + 70 + Math.cos(A) * (r + 17), g.rim + 26 + Math.sin(A) * (r + 17)]], '#f0a81e', 4); } disc(c, x + 70, g.rim + 26, r, '#ffcf3a'); poly(c, [[x + 50, g.rim + 50], [x + 88, g.rim + 56], [x + 62, Y - 46], [x - 58, Y - 46]], 'rgba(255,220,90,.28)'); } else { c.fillStyle = 'rgba(4,18,24,.55)'; c.fillRect(x - 130, g.rim - 20, 260, D - g.rim + 14); }
      dish(c, x, Y, (X, Z) => { const k = on ? step(q, 0.1, 0.6) : 0, t = on && !dark ? step(q, 0.45, 1) : 0; oval(c, X, Z - 11, 66, 14, rgba(mix(LEAF, '#e6d45a', t), 0.8 - 0.35 * k)); gems(c, X, Z, 54, 13, 40 * k * (1 - t), 8, LEAF); if (t) grains(c, X, Z + 2, 58, 15, 260 * t, '#ecd02e', 2); }); return;
    }
    card(c, x - 112, g.rim - 14, 224, D - g.rim + 8, true); if (s.step === 'weigh') { weigh(c, x, D, s, 12, 60, 8, LEAF); label(c, 'FeCl₃  ' + s.m.toFixed(1) + ' g', x, g.rim + 6, 200); return; }
    const mixing = s.step === 'mix', green = !mixing && s.liquid === 'oxalate', from = mixing ? ['#e0a51e', 0.6] : WATER, to = mixing ? WATER : green ? [LEAF, 0.7] : WATER, L = on ? fluid(from, to, p) : from, solid = mixing ? (on ? step(q, 0.05, 0.3) : 0) : green && on ? 1 - step(q, 0.1, 0.85) : 1;
    beaker(c, x, y, 124, 150, () => { c.fillStyle = rgba(L[0], L[1]); c.fillRect(x - 62, y - 98, 124, 98); const low = on ? step(q, 0.4, 1) : mixing ? 0 : 1, cloud = mixing ? 1 - low : on && q < 0.9 ? 0.7 : 0; if (solid > 0) { c.fillStyle = rgba(RUST, solid * (0.25 + 0.4 * cloud) * (mixing ? 1 : cloud)); c.fillRect(x - 62, y - 98, 124, 98); grains(c, x, y - 3, 55, 26 + 66 * cloud, 230 * solid, RUST, 2.3); } });
    box(c, x + 24, g.rim - 8, 12, 46, 4, 'rgba(210,232,238,.95)'); poly(c, [[x + 25, g.rim + 38], [x + 35, g.rim + 38], [x + 30, g.rim + 54]], '#cfe3e8'); if (on && q < 0.45) drops(c, x + 30, g.rim + 58, y - 100, time, '#a9d6e2', 1.2); label(c, mixing ? 'KOH' : green ? 'K₂C₂O₄' : 'H₂O', x + 74, g.rim + 6, 74); if (green) label(c, 'H₂C₂O₄', x - 26, g.rim + 6, 90); label(c, mixing ? 'FeCl₃' : 'Fe(OH)₃', x, y - 64, 110);
  }

  const SCENES = { way: wayBench, excess: excessBench, neutral: neutralBench, precip: precipBench, clean: cleanBench, melt: meltBench, double: doubleBench, oxalate: oxalateBench };
  const api = { TALL, WIDE, PAIR, WITH, room, pill, bench: (c, g, s, time) => SCENES[s.kind](c, g, s, time) };
  root.CrystalsDraw = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
