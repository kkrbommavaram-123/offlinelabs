/* Pictures of the nine benches. Knows nothing about controls or words: it is given what stands on the bench and how far the reaction has gone (s.q, 0 to 1).
   Sizes are in scene units: 390 x 464 on a phone and 650 x 440 on a wide screen. Only formulas, letters and numbers are written on the canvas. */
(function (root) {
  const K = root.MetalKernel || require('./kernel.js');
  const TAU = Math.PI * 2, NUM = '"OL Barlow", "Segoe UI", Roboto, sans-serif', R = 32;
  const TALL = { w: 390, h: 464, desk: 402, rim: 128, base: 374, left: 108, right: 268, mid: 195, tube: 132, side: 292, nails: [44, 60.4], chart: [214, 118, 78] };
  const WIDE = { w: 650, h: 440, desk: 376, rim: 104, base: 348, left: 236, right: 420, mid: 325, tube: 238, side: 420, nails: [100, 90], chart: [372, 92, 92] };
  const LIQUID = { colourless: ['#cfe6ec', 0.42], paleGreen: ['#a9d8a0', 0.72], blue: ['#2f97de', 0.78], blueGreen: ['#2aa79a', 0.74], faintGreen: ['#e3eebb', 0.62], orange: ['#ec8a1f', 0.84], brown: ['#8a4312', 0.9], pale: ['#eef3cf', 0.62], purple: ['#8b34a8', 0.86] };
  const METAL = { K: '#b9b4ae', Na: '#c9c6be', Ca: '#a9a79d', Mg: '#aeb6ba', Al: '#cdd5d9', Zn: '#93a4ae', Fe: '#666c71', Cu: '#c06a35', Ag: '#e4e9eb' };
  const COAT = { dark: '#3c4246', redBrown: '#a5441a', silver: '#dfe6e8' }, POWDER = { grey: '#8d979c', darkGrey: '#53595d', redBrown: '#a9562b', white: '#dfe6e6', black: '#241f1f', green: '#4fae84' };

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
  const fluid = (a, b, q) => [mix(LIQUID[a][0], LIQUID[b][0], q), LIQUID[a][1] + (LIQUID[b][1] - LIQUID[a][1]) * q];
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
    // a shelf with jars of metal
    const y = 64, S = i => w * (wide ? [0.09, 0.19, 0.29, 0.72, 0.82, 0.92] : [0.09, 0.22, 0.35, 0.66, 0.79, 0.92])[i];
    const lumps = (x, col, n, big) => () => { for (let i = 0; i < n; i++) { const s = SPOT[(i * 5 + Math.round(x)) % 260]; oval(c, x + s.u * 13, y - 3 - s.v * 20, big * (0.7 + s.r * 0.5), big * 0.7, i % 3 ? col : shade(col, 0.35)); } };
    jar(c, S(0), y, 32, 40, lumps(S(0), '#93a4ae', 26, 5)); jar(c, S(1), y, 30, 36, () => { for (let i = 0; i < 9; i++) { c.strokeStyle = i % 2 ? '#c8703a' : '#e09a62'; c.lineWidth = 3; c.beginPath(); c.ellipse(S(1), y - 4 - i * 2.4, 11, 3.4, 0, 0, TAU); c.stroke(); } }); jar(c, S(2), y, 26, 32, () => { for (let i = 0; i < 9; i++) { const s = SPOT[i * 3]; line(c, [[S(2) + s.u * 9, y - 2], [S(2) + s.u * 9 + s.r * 6 - 3, y - 25]], i % 2 ? '#5d6469' : '#858d92', 2.4); } });
    jar(c, S(3), y, 28, 36, lumps(S(3), '#f2f5f4', 20, 5)); jar(c, S(4), y, 32, 40, () => { c.fillStyle = '#2f97de'; c.fillRect(S(4) - 16, y - 24, 32, 24); }); jar(c, S(5), y, 26, 32, () => { c.strokeStyle = '#b9c2c6'; c.lineWidth = 4; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(S(5), y - 13, 3 + i * 3, 0, TAU * 0.86); c.stroke(); } });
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
  function bubbles(c, x, base, r, H, force, time, from) {
    c.save(); shape(c, x, base - H - 16, base, r); c.closePath(); c.clip();
    for (let i = 0; i < 48 * force; i++) { const s = SPOT[i * 4 + 1], q = (time * (0.7 + s.r * 0.8) + s.v) % 1, y0 = from == null ? 0 : from * s.r, up = y0 + q * (H - y0); c.strokeStyle = 'rgba(110,150,160,.55)'; c.fillStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 0.8; c.beginPath(); c.arc(x + s.u * chord(r, up + 2) * (from == null ? 0.86 : 0.46 + 0.3 * q), base - up, 1.3 + s.r * 2.6 + q, 0, TAU); c.fill(); c.stroke(); }
    c.restore();
  }
  function rack(c, g, xs, half) {   // the wooden stand: what is behind the tubes, then what is in front of them
    const a = xs[0] - half, b = xs[xs.length - 1] + half, y = g.rim + 40, wood = (yy, h, k) => { box(c, a, yy, b - a, h, 3, lin(c, 0, yy, 0, yy + h, ['#e9b476', '#c4843f', '#a0642a'].map(x => shade(x, k)))); };
    return { back() { [a + 2, b - 12].forEach(x => box(c, x, y - 10, 10, g.desk - y + 12, 2, lin(c, x, 0, x + 10, 0, ['#8a5522', '#c98d4c', '#7a4718']))); wood(y - 7, 9, -0.25); }, front() { wood(y + 2, 17, 0); wood(g.desk - 16, 20, 0.02); } };
  }
  function label(c, s, x, y, max) { if (!s) return; let z = 16; c.font = '600 ' + z + 'px ' + NUM; while (c.measureText(s).width > (max || 130) - 14 && z > 10) c.font = '600 ' + --z + 'px ' + NUM; const w = c.measureText(s).width + 16; box(c, x - w / 2 + 1, y - 10, w, 23, 4, 'rgba(60,30,6,.3)'); box(c, x - w / 2, y - 12, w, 23, 4, '#fffdf2'); text(c, s, x, y, z, '#10282f'); }
  function pill(c, x, y, s) {   // a small clock and the time that has passed
    c.font = '600 16px ' + NUM; const w = c.measureText(s).width + 42; box(c, x - w / 2, y - 15, w, 30, 15, '#083f4b'); disc(c, x - w / 2 + 16, y, 9, '#fffdf2'); line(c, [[x - w / 2 + 16, y - 6], [x - w / 2 + 16, y], [x - w / 2 + 20, y + 3]], '#c4126a', 2); text(c, s, x + 12, y + 0.5, 16, '#fff');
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

  // ---------- strip: a metal in a liquid, beside the same liquid untouched ----------
  function stripBench(c, g, s, time) {
    const r = K.strip(s), q = s.q, top = g.rim + 78, stand = rack(c, g, [g.left, g.right], 62); card(c, g.left - 50, g.rim - 22, g.right - g.left + 100, g.desk - g.rim + 20); stand.back();
    pour(c, g.left, top, g.base, R, LIQUID[r.before]); glass(c, g.left, g.rim, g.base, R);
    const x = g.right, L = fluid(r.before, r.after, step(q, 0.1, 1)), dry = s.phase === 'ready';
    pour(c, x, top, g.base, R, L);
    c.save(); if (dry) { c.translate(g.mid - 132, g.desk + 30); c.rotate(-Math.PI / 2); } else { c.translate(x + 2, 0); c.rotate(0.03); }   // before the test it lies on the desk
    const y0 = dry ? 0 : g.rim - 40, y1 = dry ? 254 : g.base - 20, col = METAL[s.metal], dull = s.metal === 'Al' && s.rubbed === false;
    box(c, -9, y0, 18, y1 - y0, 2, lin(c, -9, 0, 9, 0, [shade(col, -0.18), shade(col, dull ? 0.05 : 0.42), col, shade(col, -0.25)])); if (dull) box(c, -9, y0, 18, y1 - y0, 2, 'rgba(245,245,240,.34)');
    if (r.coat && q > 0) {
      const a = COAT[r.coat], from = top + 4, H = y1 - from, much = step(q, 0, 0.9); c.fillStyle = rgba(a, 0.85 * much); c.fillRect(-10, from, 20, H);
      for (let i = 0; i < 120 * much; i++) { const p = SPOT[(i * 7 + 3) % 260], Y = from + p.v * H, X = p.u * (10 + 5 * much); if (r.coat === 'silver') { const k = 3 + p.r * 6 * much; line(c, [[X, Y], [X + (p.u < 0 ? -k : k), Y - k * 0.7]], i % 3 ? '#98a7ad' : '#f4f8f9', 1.4); } else disc(c, X, Y, 1.4 + p.r * 2.6 * much, i % 3 ? a : shade(a, i % 2 ? 0.28 : -0.25)); }
      for (let i = 0; i < 16 * step(q, 0.5, 1); i++) { const p = SPOT[i * 5]; disc(c, p.u * 20, g.base - 5 - p.v * 7, 1.4 + p.r * 2, a); }
    }
    c.restore();
    if (r.cloud) { c.save(); shape(c, x, top, g.base, R); c.closePath(); c.clip(); c.fillStyle = 'rgba(250,252,250,' + (0.55 * step(q, 0.2, 1)).toFixed(2) + ')'; c.fillRect(x - R, top, 2 * R, g.base - top); c.restore(); }
    if (r.fizz && s.phase !== 'ready') bubbles(c, x, g.base, R, g.base - top, r.fizz * (r.odd || r.coat ? 0.7 : 1) + 0.1, time, 90);
    glass(c, x, g.rim, g.base, R); stand.front(); label(c, s.tags[0], g.left, g.rim + 51); label(c, s.tags[1], x, g.rim + 51);
  }

  // ---------- solid: a powder or metal pieces and an acid, with something held at the mouth ----------
  function heap(c, x, base, r, col, size, metal) {
    if (size < 0.02) return; c.save(); shape(c, x, base - 60, base, r); c.closePath(); c.clip();
    for (let i = 0; i < 90; i++) { const s = SPOT[(i * 3) % 260], h = 26 * size * (1 - s.u * s.u * 0.5), X = x + s.u * chord(r, 8 + h * s.v) * 0.95, Y = base - 2 - s.v * h, k = (metal ? 3.4 : 2.2) * (0.6 + s.r * 0.7); if (metal) { c.save(); c.translate(X, Y); c.rotate(s.p); box(c, -k * 1.3, -k * 0.6, k * 2.6, k * 1.2, 1, i % 3 ? col : shade(col, 0.4)); c.restore(); } else disc(c, X, Y, k, i % 3 ? col : shade(col, i % 2 ? 0.25 : -0.14)); }
    c.restore();
  }
  function solidBench(c, g, s, time) {
    const r = s.pair || K.solid(s), q = s.q, x = g.tube, top = g.rim + 120, stand = rack(c, g, [x], 60), on = s.phase !== 'ready', live = on && q < 1 ? Math.sin(Math.PI * Math.min(1, q * 1.1)) * 0.75 + 0.25 : on ? 0.25 : 0;
    card(c, x - 54, g.rim - 22, s.tool === 'limewater' ? g.side - x + 88 : 108, g.desk - g.rim + 20); if (s.tool === 'limewater') card(c, g.side - 34, g.rim + 54, 68, 112, true); s.bath ? bath(c, g, x, time) : stand.back();
    const fill = step(q, 0, 0.12), level = g.base - (g.base - top) * fill, L = fluid('colourless', r.liquid, step(q, 0.15, 0.95));
    if (on) pour(c, x, level, g.base, R, L); heap(c, x, g.base, R, POWDER[r.colour], r.on ? 1 - 0.97 * step(q, 0.15, 1) : 1, r.sort === 'metal');
    if (r.force && on) bubbles(c, x, g.base, R, g.base - level, r.force * live, time);
    if (on && q < 0.12) line(c, [[x, g.rim - 30], [x, level]], 'rgba(207,230,236,.9)', 7);
    const p = step(q, 0.3, 0.75); if (s.tool === 'limewater') lime(c, g, x, r.sign === 'milky' ? p : 0, r.force && on ? live : 0, time); glass(c, x, g.rim, g.base, R); if (s.tool === 'litSplint') splint(c, x, g.rim, r.sign, p, time);
    s.bath ? bath(c, g, x, time, true) : stand.front(); label(c, s.tags[0], x, g.rim + 51); if (s.tool === 'limewater') label(c, 'Ca(OH)₂', g.side, g.rim + 178, 90);
  }
  function bath(c, g, x, time, front) {   // hot water around the tube, and a clamp that holds it
    const y = g.rim + 86, W = 56, b = g.desk;
    if (!front) { box(c, x - 74, g.rim - 30, 7, b - g.rim + 30, 2, '#7f9198'); box(c, x - 74, g.rim + 26, 50, 7, 3, '#8d9ea5'); box(c, x - W, y + 22, 2 * W, b - y - 24, 8, 'rgba(120,190,214,.5)'); steam(c, x, y + 24, 0.55, time); return; }
    box(c, x - R - 6, g.rim + 22, 2 * R + 12, 14, 4, '#6d7f86'); box(c, x - W, y + 22, 2 * W, b - y - 24, 8, 'rgba(120,190,214,.3)'); c.strokeStyle = 'rgba(92,128,138,.85)'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(x - W - 5, y - 2); c.lineTo(x - W, y + 5); c.lineTo(x - W, b - 9); c.quadraticCurveTo(x - W, b - 1, x - W + 9, b - 1); c.lineTo(x + W - 9, b - 1); c.quadraticCurveTo(x + W, b - 1, x + W, b - 9); c.lineTo(x + W, y + 5); c.lineTo(x + W + 5, y - 2); c.stroke();
    line(c, [[x - W + 2, y + 22], [x + W - 2, y + 22]], 'rgba(255,255,255,.85)', 1.6);
  }
  // An acid, an alkali or salt water: litmus paper on a tile, or a tube with zinc or sodium carbonate
  function pairBench(c, g, s, time) {
    if (K.paper(s)) phBench(c, g, Object.assign({}, s, { ind: s.test, sample: { hcl: 'hcl', naoh: 'naoh', nacl: 'water' }[s.bottle], plain: true }), time);
    else solidBench(c, g, Object.assign({}, s, { pair: K.pair(s), bath: s.test === 'zinc' }), time);
  }
  function lime(c, g, x, milky, gas, time) {   // a tube leads the gas into limewater
    const X = g.side, rim = g.rim, Y = rim + 158; c.lineCap = 'round'; c.lineJoin = 'round';
    [['#8fb3bd', 8], ['#eef9fb', 5]].forEach(([col, w]) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x, rim + 16); c.lineTo(x, rim - 16); c.quadraticCurveTo(x, rim - 28, x + 14, rim - 28); c.lineTo(X - 14, rim - 28); c.quadraticCurveTo(X, rim - 28, X, rim - 14); c.lineTo(X, Y - 16); c.stroke(); });
    box(c, x - R + 2, rim - 8, 2 * R - 4, 18, 4, lin(c, x - R, 0, x + R, 0, ['#5e3416', '#c08a55', '#7d4a22']));
    pour(c, X, Y - 56, Y, 21, [mix('#cfe6ec', '#fbfcfa', milky), 0.42 + 0.55 * milky]); if (gas) bubbles(c, X, Y, 12, 52, gas * 0.35, time, 6); glass(c, X, Y - 92, Y, 21);
  }
  function splint(c, x, rim, sign, q, time) {
    const y = rim - 4, out = sign === 'out' && q > 0.4, X = x + 12, pop = sign === 'pop' && q > 0.05 && q < 0.95;
    c.save(); c.translate(X, y + 4); c.rotate(0.95); box(c, -3, -112, 6, 110, 1, lin(c, -3, 0, 3, 0, ['#e6c48c', '#b98a4a'])); box(c, -3, -16, 6, 16, 1, '#2b1a12'); c.restore();
    if (!out) fire(c, X, y, 7, 26, time, ['rgba(255,150,30,.9)', '#ffe9a0', 'rgba(255,235,170,.9)']); else for (let i = 0; i < 6; i++) { const p = (time * 0.4 + i / 6) % 1; disc(c, X + Math.sin(i + time) * 4, y - p * 44, 3 + p * 7, 'rgba(110,120,124,' + (0.5 * (1 - p)).toFixed(2) + ')'); }
    if (pop) { const p = q; c.strokeStyle = 'rgba(255,140,20,' + (1 - p * 0.8).toFixed(2) + ')'; c.lineWidth = 4.5; c.lineCap = 'round'; for (let i = 0; i < 11; i++) { const a = i * TAU / 11; line(c, [[x + Math.cos(a) * (18 + 20 * p), rim + Math.sin(a) * (12 + 14 * p)], [x + Math.cos(a) * (28 + 36 * p), rim + Math.sin(a) * (20 + 26 * p)]], c.strokeStyle, 4.5); } }
  }

  // ---------- ph: a sample, the indicator and its chart ----------
  function phBench(c, g, s, time) {
    const x = s.plain ? g.mid : g === WIDE ? 190 : 78, I = K.INDICATORS[s.ind], col = K.indicator(s.ind, K.SAMPLES[s.sample]), q = s.q, stand = rack(c, g, [x], 48); card(c, x - 46, g.rim - 14, 92, g.desk - g.rim + 12); stand.back();
    const milk = s.sample === 'milk', own = milk ? ['#fdfcf6', 0.98] : LIQUID.colourless, wet = [mix(own[0], milk ? mix(col, '#ffffff', 0.45) : col, step(q, 0, 0.8)), own[1] + (0.86 - own[1]) * step(q, 0, 0.8)];
    pour(c, x, g.rim + 92, g.base, R, I.paper ? own : wet); glass(c, x, g.rim, g.base, R); stand.front(); label(c, s.tags[0], x, g.rim + 51, 96);
    const [cx, cy, cw] = g.chart, rows = 7, ch = 34; if (!s.plain) { box(c, cx - 8 + 3, cy - 8 + 5, cw * 2 + 16, rows * ch + 16, 8, 'rgba(12,44,46,.25)'); box(c, cx - 8, cy - 8, cw * 2 + 16, rows * ch + 16, 8, '#fffdf6');
    for (let n = 1; n <= 14; n++) { const X = cx + (n > 7 ? cw : 0), Y = cy + ((n - 1) % 7) * ch; box(c, X + 24, Y + 3, cw - 28, ch - 6, 5, K.indicator(s.ind, n)); c.strokeStyle = 'rgba(16,40,47,.18)'; c.lineWidth = 1; c.beginPath(); c.roundRect(X + 24, Y + 3, cw - 28, ch - 6, 5); c.stroke(); text(c, String(n), X + 12, Y + ch / 2 + 1, 17, '#10282f'); } }
    if (I.paper) {   // a strip on a white tile, and a drop from a clean glass rod
      const T = s.plain ? g.mid - 8 : g === WIDE ? 214 : 98, Y = g.desk - 4; poly(c, [[T - 88, Y + 54], [T - 72, Y + 2], [T + 92, Y + 2], [T + 108, Y + 54]], '#ffffff'); poly(c, [[T - 88, Y + 54], [T + 108, Y + 54], [T + 108, Y + 60], [T - 88, Y + 60]], '#c3cfd2');
      const dry = I === K.INDICATORS.universal ? '#e9c46a' : I.stops[s.ind === 'litmusRed' ? 0 : 1][1], X = T - 62, W = 144; box(c, X + 2, Y + 14, W, 32, 2, 'rgba(12,44,46,.2)'); box(c, X, Y + 12, W, 32, 2, dry); if (q > 0) { const a = 38 * step(q, 0, 0.7); c.save(); c.beginPath(); c.rect(X, Y + 12, W, 32); c.clip(); oval(c, T + 10, Y + 28, a, a * 0.75, mix(dry, col, step(q, 0.1, 0.9))); c.restore(); }
      if (q < 0.5) { const up = s.phase === 'running' ? 0 : 26; line(c, [[T + 10, Y + 24 - up], [T + 44, Y - 74 - up]], '#9fc0ca', 7); line(c, [[T + 10, Y + 24 - up], [T + 44, Y - 74 - up]], '#ecf8fa', 4); }
    }
  }

  // ---------- rust: six nails ----------
  function nail(c, x, y0, y1, r, kind, seed) {
    const col = kind === 'zinc' ? '#c3d0d6' : '#7d858a'; box(c, x - 8, y0 - 4, 16, 5, 1.5, shade(col, 0.1)); c.fillStyle = lin(c, x - 4, 0, x + 4, 0, [shade(col, -0.2), shade(col, 0.5), shade(col, -0.25)]); c.beginPath(); c.moveTo(x - 3.6, y0); c.lineTo(x + 3.6, y0); c.lineTo(x + 3.6, y1 - 12); c.lineTo(x, y1); c.lineTo(x - 3.6, y1 - 12); c.closePath(); c.fill();
    if (kind === 'grease') { c.fillStyle = 'rgba(247,214,96,.6)'; c.beginPath(); c.roundRect(x - 7, y0 - 3, 14, y1 - y0 + 4, 6); c.fill(); }
    for (let i = 0; i < 90 * r * r; i++) { const s = SPOT[(i * 11 + seed) % 260]; oval(c, x + s.u * (3 + 4 * r), y0 + 6 + s.v * (y1 - y0 - 10), 1.6 + s.r * 3 * (0.5 + r), 1.4 + s.p * 0.45, ['#a4491a', '#c4672a', '#7c3210'][i % 3]); }
  }
  function rustBench(c, g, s) {
    const [x0, dx] = g.nails, xs = K.NAILS.map((_, i) => x0 + dx * i), r = g === WIDE ? 24 : 21, rim = g.rim + 20, base = g.base, stand = rack(c, { rim: rim - 8, desk: g.desk }, xs, r + 13), day = s.q * K.WEEK * (s.long || 1); card(c, xs[0] - r - 10, rim - 26, xs[5] - xs[0] + 2 * r + 20, g.desk - rim + 24); stand.back();
    K.NAILS.forEach((id, i) => {
      const x = xs[i], top = id === 'boiled' ? rim + 62 : base - 92, a = K.rust(id, day), sea = ['#cfe6ec', 0.55];
      if (id !== 'dry') pour(c, x, top, base, r, [mix(sea[0], '#d9b48a', a * 0.5), sea[1]]);
      if (id === 'dry') { c.save(); shape(c, x, base - 60, base, r); c.closePath(); c.clip(); for (let k = 0; k < 34; k++) { const p = SPOT[k * 2 + 5]; box(c, x + p.u * r - 4, base - 6 - p.v * 20, 6 + p.r * 5, 6 + p.r * 3, 2, k % 3 ? '#f6f8f7' : '#d3dcdc'); } c.restore(); }
      nail(c, x + (id === 'dry' ? 0 : 1), rim + (id === 'boiled' ? 80 : 66), base - (id === 'dry' ? 26 : 8), a, id, (s.seed || 0) + i * 17);
      if (id === 'boiled') pour(c, x, top - 16, base, r, ['#efc53c', 0.72], top);
      for (let k = 0; k < 26 * a * a; k++) { const p = SPOT[(k * 5 + i) % 260]; disc(c, x + p.u * chord(r, 6) * 0.8, base - 2 - p.v * 6, 1.2 + p.r * 1.8, '#a4491a'); }
      glass(c, x, rim, base, r); if (id === 'dry' || id === 'boiled') box(c, x - r + 1, rim - 9, 2 * r - 2, 17, 4, lin(c, x - r, 0, x + r, 0, ['#5e3416', '#c08a55', '#7d4a22']));
    });
    stand.front(); xs.forEach((x, i) => { const on = s.nail === K.NAILS[i]; disc(c, x, rim + 43, 12, on ? '#c4126a' : '#fffdf2'); text(c, String(i + 1), x, rim + 44, 15, on ? '#fff' : '#10282f'); });
    const X = g.mid, Y = 96 - (g === WIDE ? 6 : 0); box(c, X - 25, Y - 16, 50, 42, 5, 'rgba(60,30,6,.25)'); box(c, X - 26, Y - 18, 50, 42, 5, '#fffdf6'); box(c, X - 26, Y - 18, 50, 11, 3, '#c4126a'); text(c, String(Math.round(day)), X - 1, Y + 9, 23, '#10282f');   // a calendar: the day
  }

  // ---------- type: four reactions ----------
  function typeBench(c, g, s, time) {
    const q = s.q, on = s.phase !== 'ready', x = g.mid, D = g.desk;
    if (s.r === 'nails' || s.r === 'barium') {
      const top = g.rim + 78, stand = rack(c, g, [g.left, g.right], 62), X = g.right; card(c, g.left - 50, g.rim - 22, g.right - g.left + 100, D - g.rim + 20, s.r === 'barium'); stand.back();
      if (s.r === 'nails') {
        pour(c, g.left, top, g.base, R, LIQUID.blue); pour(c, X, top, g.base, R, fluid('blue', 'paleGreen', 0.85 * step(q, 0.1, 1)));
        [-9, 6].forEach((d, i) => { const y0 = g.rim + 118 + i * 12, y1 = g.base - 8 - i * 4; if (!on) { c.save(); c.translate(g.mid - 60, D + 22 + i * 18); c.rotate(-Math.PI / 2); nail(c, 0, 0, 122, 0, '', 0); c.restore(); return; } nail(c, X + d, y0, y1, 0, '', 0); const a = step(q, 0, 0.9); if (a) { box(c, X + d - 5, y0 - 4, 10, y1 - y0, 4, rgba('#a5441a', 0.75 * a)); for (let k = 0; k < 60 * a; k++) { const p = SPOT[(k * 7 + i * 31) % 260]; disc(c, X + d + p.u * 6, y0 + p.v * (y1 - y0), 1.3 + p.r * 2.2, k % 2 ? '#a5441a' : '#c96a35'); } } });
      } else {
        const a = step(q, 0, 0.35), settle = step(q, 0.45, 1); pour(c, g.left, top + 60 * step(q, 0, 0.3), g.base, R, LIQUID.colourless); const lvl = top + 60 - 60 * step(q, 0, 0.3); pour(c, X, lvl, g.base, R, LIQUID.colourless);
        c.save(); shape(c, X, lvl, g.base, R); c.closePath(); c.clip(); c.fillStyle = rgba('#fbfcfb', 0.96 * a * (1 - 0.8 * settle)); c.fillRect(X - R, lvl, 2 * R, g.base - lvl); if (settle) { const h = 62 * settle; box(c, X - R, g.base - h, 2 * R, h, 0, lin(c, 0, g.base - h, 0, g.base, ['rgba(252,253,252,.9)', '#f2f5f4'])); line(c, [[X - R, g.base - h], [X + R, g.base - h]], 'rgba(130,160,168,.6)', 1); } c.restore();
      }
      glass(c, g.left, g.rim, g.base, R); glass(c, X, g.rim, g.base, R); stand.front(); label(c, s.tags[0], g.left, g.rim + 51); label(c, s.tags[1], X, g.rim + 51); return;
    }
    if (s.r === 'lime') {   // a dish with a lump of quicklime, and water from a jug
      const y = D - 6, a = step(q, 0.2, 0.9); card(c, x - 118, g.rim - 6, 236, D - g.rim + 2, true); oval(c, x + 4, y + 8, 92, 9, 'rgba(0,0,0,.25)');
      c.fillStyle = lin(c, x - 84, 0, x + 84, 0, ['#c9d4d6', '#ffffff', '#dfe7e8', '#b4c2c5']); c.beginPath(); c.moveTo(x - 86, y - 46); c.quadraticCurveTo(x - 66, y + 6, x, y + 6); c.quadraticCurveTo(x + 66, y + 6, x + 86, y - 46); c.closePath(); c.fill(); oval(c, x, y - 46, 86, 13, '#edf2f2');
      const w = 40 + 26 * a, h = 40 + 8 * a; for (let i = 0; i < 70; i++) { const p = SPOT[(i * 3 + 2) % 260], k = 11 - 7 * a; box(c, x + p.u * w - k / 2, y - 44 - p.v * h * (1 - p.u * p.u) - k / 2, k * (0.7 + p.r * 0.6), k, 2 + 2 * a, i % 4 ? '#f7f8f4' : '#d5dad5'); }
      if (on && q < 0.3) { c.save(); c.translate(x + 82, y - 146); c.rotate(-0.75); box(c, -20, -4, 40, 48, 5, 'rgba(190,220,228,.85)'); box(c, -16, 14, 32, 27, 4, 'rgba(150,205,220,.9)'); c.restore(); line(c, [[x + 50, y - 138], [x + 30, y - 96], [x + 24, y - 60]], 'rgba(140,200,218,.95)', 6); }
      if (on) steam(c, x, y - 70, step(q, 0.1, 0.4), time); label(c, s.tags[1], x, y + 34, 200); return;
    }
    // iron(II) sulfate in a hard-glass tube over a flame
    const a = step(q, 0.1, 0.4), b = step(q, 0.5, 0.95); hotTube(c, g, time, { flame: on, grains: mix(mix('#9fd6a0', '#f3f3ec', a), '#9c3d1c', b), drops: a, fume: on ? 0.7 * b : 0, fumeColour: '#e4e6d6', tag: s.tags[1] });
  }
  // A hard-glass tube that leans over a lamp. o: flame, grains (their colour), wax (0 solid, 1 melted), vapour, crystals (on the cool glass), drops, hops, fume, tag
  function hotTube(c, g, time, o) {
    const x = g.mid, D = g.desk, y = D - 142, base = 26, rim = -166; card(c, x - 122, g.rim - 14, 250, D - g.rim + 10, o.dark); lamp(c, x - 46, D, time, o.flame ? 46 : 0);
    c.save(); c.translate(x - 46, y + 6); c.rotate(1.12); c.save(); shape(c, 0, rim + 4, base, 23); c.closePath(); c.clip();
    if (o.vapour) { c.fillStyle = lin(c, 0, base, 0, rim, [rgba('#7a2f98', 0.72 * o.vapour), rgba('#9a4fb6', 0.5 * o.vapour), rgba('#a96cc2', 0.12 * o.vapour)]); c.fillRect(-23, rim, 46, base - rim); }
    if (o.wax != null) { c.save(); c.rotate(-1.12); c.fillStyle = rgba(mix('#f7f4e6', '#dfe9df', o.wax), 0.96 - 0.5 * o.wax); c.fillRect(-60, -4 + 6 * o.wax, 120, 60); c.restore(); if (o.wax < 1 && !o.set) for (let i = 0; i < 34; i++) { const p = SPOT[(i * 3 + 1) % 260], k = (9 + p.r * 5) * (1 - 0.9 * o.wax); box(c, p.u * 23 - k / 2, base - 4 - p.v * 34 - (p.u + 1) * 7, k, k, 3, rgba(i % 3 ? '#fbf9ef' : '#e4dfc8', 1 - o.wax)); } }
    if (o.grains) for (let i = 0; i < 90; i++) { const p = SPOT[(i * 3 + 1) % 260], hop = o.hops && i % 6 === 0 ? Math.abs(Math.sin(time * 9 + p.p)) * 16 * o.hops : 0; box(c, p.u * 23 - 3, base - 2 - p.v * 30 - 3 - (p.u + 1) * 7 - hop, 5 + p.r * 5, 5 + p.r * 4, 1.5, i % 3 ? o.grains : shade(o.grains, i % 2 ? 0.3 : -0.12)); }
    if (o.crystals) for (let i = 0; i < 46 * o.crystals; i++) { const p = SPOT[(i * 5 + 2) % 260], Y = rim + 34 + p.v * 62; c.save(); c.translate(p.u * 21, Y); c.rotate(p.p); box(c, -4, -1.6, 7 + p.r * 4, 3.2, 1, i % 3 ? '#3a3346' : '#6e6683'); c.restore(); }
    c.restore(); if (o.drops) for (let i = 0; i < 16 * o.drops; i++) { const p = SPOT[i * 4]; disc(c, p.u * 19, rim + 16 + p.v * 46, 1.4 + p.r * 2, 'rgba(120,180,200,.75)'); } glass(c, 0, rim, base, 23); if (o.plug) box(c, -19, rim + 3, 38, 17, 7, '#f4f1e6'); c.restore();
    const mx = x - 46 + Math.sin(1.12) * 170, my = y + 6 - Math.cos(1.12) * 170; line(c, [[mx - 44, my + 26], [mx + 60, my - 20], [g.w + 6, my - 30]], '#8a5522', 9); line(c, [[mx - 44, my + 26], [mx + 60, my - 20], [g.w + 6, my - 30]], '#d59a58', 4); if (o.fume) steam(c, mx + 6, my - 6, o.fume, time, o.fumeColour); label(c, o.tag, x + 44, D - 24, 120);
  }

  // ---------- heat: six solids, looked at hot, looked at cold, or weighed ----------
  const GRAIN = { znO: ['#fbfcfb', '#f2d94a', '#fbfcfb'], vitriol: ['#2f86d8', '#f1f3f0', '#f1f3f0'], manganate: ['#4a1f5e', '#1d1a1e', '#1d1a1e'], malachite: ['#4fae84', '#241f1f', '#241f1f'], iodine: ['#3a3346', '#3a3346', '#3a3346'], wax: ['#fbf9ef', '#fbf9ef', '#fbf9ef'] };
  function heatBench(c, g, s, time) {
    const q = s.q, on = s.phase !== 'ready', x = g.mid, D = g.desk, cold = s.check === 'cold', up = on ? step(q, 0.12, cold ? 0.45 : 0.85) : 0, down = cold ? step(q, 0.58, 0.95) : 0, [a, b, d] = GRAIN[s.stuff], less = K.STUFF[s.stuff].less > 0;
    if (s.check === 'scale') {   // the tube stands in a beaker on a balance: before and after
      const y = D - 4, m = K.weigh(s.stuff, on ? step(q, 0.2, 0.8) : 0), col = mix(a, less ? b : d, up); card(c, x - 128, g.rim - 14, 256, D - g.rim + 10, /wax|znO|vitriol/.test(s.stuff));
      box(c, x - 104, y - 52, 208, 50, 9, lin(c, 0, y - 52, 0, y, ['#eef3f3', '#c3d0d2'])); box(c, x - 74, y - 66, 148, 10, 4, lin(c, 0, y - 66, 0, y - 56, ['#ffffff', '#a9b9bd'])); box(c, x - 12, y - 58, 24, 8, 2, '#8fa1a6'); box(c, x - 78, y - 42, 156, 31, 5, '#0f3b30'); text(c, m.toFixed(2) + ' g', x, y - 26, 24, '#8dfcc0');
      const base = y - 72, top = base - 148; c.strokeStyle = 'rgba(92,128,138,.85)'; c.lineWidth = 2.4; c.beginPath(); c.roundRect(x - 36, base - 74, 72, 76, [2, 2, 9, 9]); c.stroke(); c.fillStyle = 'rgba(214,235,240,.35)'; c.fill();
      c.save(); shape(c, x, top, base - 4, 20); c.closePath(); c.clip(); for (let i = 0; i < 70; i++) { const p = SPOT[(i * 3 + 1) % 260]; box(c, x + p.u * 20 - 3, base - 8 - p.v * 26, 5 + p.r * 4, 5 + p.r * 3, 1.5, i % 3 ? col : shade(col, i % 2 ? 0.3 : -0.12)); } c.restore(); glass(c, x, top, base - 4, 20); label(c, s.tags[0], x, base - 98, 120);
      if (on) { label(c, '1:  ' + K.weigh(s.stuff, 0).toFixed(2) + ' g', x - 62, g.rim + 16, 118); if (q >= 0.8) label(c, '2:  ' + K.weigh(s.stuff, 1).toFixed(2) + ' g', x + 62, g.rim + 16, 118); } return;
    }
    const o = { dark: /wax|znO|vitriol/.test(s.stuff), flame: on && !(cold && q > 0.5), tag: s.tags[0], grains: mix(mix(a, b, up), d, down) };
    if (s.stuff === 'wax') Object.assign(o, { grains: null, wax: up * (1 - down), set: down > 0 }); if (s.stuff === 'iodine') Object.assign(o, { grains: up > 0.92 ? null : a, vapour: up * (1 - down), crystals: 0.25 * up + 0.75 * down, plug: true });
    if (s.stuff === 'vitriol') Object.assign(o, { drops: up, fume: 0.4 * up * (1 - down) }); if (s.stuff === 'manganate') o.hops = on && up > 0 && up < 1 ? 1 : 0; hotTube(c, g, time, o);
  }

  // ---------- halo: a halogen in water and a salt, with hexane on top if it was added ----------
  function haloBench(c, g, s) {
    const r = K.halo(s), q = s.q, x = g.right, stand = rack(c, g, [g.left, x], 62), top = g.rim + 78; card(c, g.left - 50, g.rim - 22, x - g.left + 100, g.desk - g.rim + 20); stand.back();
    pour(c, g.left, top + 66, g.base, R, LIQUID.colourless); glass(c, g.left, g.rim, g.base, R);
    const start = { Cl: 'faintGreen', Br: 'orange', I: 'brown' }[s.water], a = step(q, 0, 0.3), b = step(q, 0.45, 1), level = top + 66 - 22 * a, L = s.phase === 'ready' ? LIQUID.colourless : fluid(q < 0.3 ? 'colourless' : start, q < 0.3 ? start : r.water, q < 0.3 ? a : step(q, 0.3, 0.6));
    if (s.hexane && s.phase !== 'ready') { pour(c, x, level, g.base, R, [mix(L[0], '#cfe6ec', 0.9 * b), L[1] + (0.42 - L[1]) * 0.9 * b]); pour(c, x, level - 48, g.base, R, [mix('#e6eeee', LIQUID[r.top][0], b), 0.3 + (LIQUID[r.top][1] - 0.3) * b], level); } else pour(c, x, level, g.base, R, L);
    glass(c, x, g.rim, g.base, R); stand.front(); label(c, s.tags[0], g.left, g.rim + 51); label(c, s.tags[1], x, g.rim + 51);
  }

  // ---------- water: a metal in cold water or in steam ----------
  function waterBench(c, g, s, time) {
    const r = K.water(s), q = s.q, D = g.desk, x = g.mid, on = s.phase !== 'ready', col = METAL[s.metal]; card(c, x - 142, g.rim - 20, 284, D - g.rim + 16, s.by === 'steam');
    if (s.by !== 'steam') {   // a wide glass dish
      const y = D - 4, top = y - 84, W = 124; c.fillStyle = 'rgba(190,224,232,.62)'; c.beginPath(); c.moveTo(x - W, top); c.lineTo(x - W + 12, y - 8); c.quadraticCurveTo(x - W + 14, y, x - W + 26, y); c.lineTo(x + W - 26, y); c.quadraticCurveTo(x + W - 14, y, x + W - 12, y - 8); c.lineTo(x + W, top); c.closePath(); c.fill();
      const milk = r.id === 'stream' ? step(q, 0.1, 0.9) : 0; if (milk) { c.fillStyle = 'rgba(253,253,250,' + (0.75 * milk).toFixed(2) + ')'; c.fill(); }
      const floats = ['flame', 'ball'].includes(r.id), left = floats ? 1 - 0.95 * step(q, 0.3, 1) : r.id === 'stream' ? 1 - 0.6 * q : 1, X = x + (!on ? -58 : floats ? Math.sin(time * 1.5) * 84 * (1 - q * 0.4) : 0), Y = on ? (floats ? top - 2 : y - 12) : D + 32, k = 13 * Math.sqrt(left);   // before the test it lies on the desk
      if (on && r.force) for (let i = 0; i < 70 * r.force * (floats ? left : 1); i++) { const p = SPOT[i * 3 + 7], z = (time * (0.8 + p.r) + p.v) % 1; if (floats) disc(c, X + p.u * (16 + 26 * z), top - z * 26, 2 + p.r * 4 * (1 - z), 'rgba(255,255,255,' + (0.9 * (1 - z)).toFixed(2) + ')'); else { c.fillStyle = 'rgba(255,255,255,.9)'; c.strokeStyle = 'rgba(110,150,160,.6)'; c.lineWidth = 0.8; c.beginPath(); c.arc(X + p.u * 20, Y - 8 - z * (Y - top - 8), 1.4 + p.r * 2.6 * (r.force > 0.1 ? 1 : 0.5), 0, TAU); c.fill(); c.stroke(); } }
      if (r.id === 'flame' && on && left > 0.08) fire(c, X, Y - k * 0.5, 13 * Math.sqrt(left), 48 * left + 8, time, ['rgba(176,120,255,.8)', 'rgba(224,190,255,.92)', 'rgba(255,240,255,.9)']);
      if (floats) disc(c, X, Y, k, lin(c, X - k, Y - k, X + k, Y + k, [shade(col, 0.6), col, shade(col, -0.3)])); else { c.save(); c.translate(X, Y); c.rotate(-0.2); box(c, -k * 1.3, -k * 0.55, k * 2.6, k * 1.1, 2, lin(c, 0, -k, 0, k, [shade(col, 0.4), col, shade(col, -0.3)])); c.restore(); }
      line(c, [[x - W, top], [x + W, top]], 'rgba(255,255,255,.95)', 2); c.strokeStyle = '#7f9fa9'; c.lineWidth = 3; c.beginPath(); c.moveTo(x - W - 3, top - 26); c.lineTo(x - W + 11, y - 8); c.quadraticCurveTo(x - W + 14, y + 2, x - W + 26, y + 2); c.lineTo(x + W - 26, y + 2); c.quadraticCurveTo(x + W - 14, y + 2, x + W - 11, y - 8); c.lineTo(x + W + 3, top - 26); c.stroke(); c.lineWidth = 2; c.strokeStyle = '#c8dde3'; c.beginPath(); c.ellipse(x, top - 26, W + 3, 8, 0, 0, TAU); c.stroke();
      label(c, s.tags[0], x, D + 32, 120); return;
    }
    const y = D - 146, L = x - 128, Q = x + 92, a = on ? step(q, 0.05, 0.4) : 0;   // wet wool at the closed end, the metal in the middle, a jet at the other end
    line(c, [[L + 40, y - 30], [L + 40, D]], '#5b7480', 6); box(c, L + 6, D - 6, 74, 9, 3, '#4a616b'); box(c, L + 34, y - 26, 12, 52, 3, '#7f98a2');
    c.save(); c.beginPath(); c.roundRect(L, y - 22, Q - L, 44, [22, 4, 4, 22]); c.fillStyle = 'rgba(222,240,244,.6)'; c.fill(); c.clip();
    for (let i = 0; i < 70; i++) { const p = SPOT[i * 2 + 3]; line(c, [[L + 6 + p.v * 46, y + p.u * 20], [L + 14 + p.v * 46 + p.r * 10, y + p.u * 18 + 5]], i % 3 ? '#f7faf9' : '#bcd6dc', 2.4); }
    if (on) for (let i = 0; i < 26; i++) { const p = SPOT[i * 5 + 2], z = (time * 0.35 + p.v) % 1; disc(c, L + 56 + z * (Q - L - 60), y + p.u * 17, 6 + p.r * 6, 'rgba(255,255,255,' + (0.5 * (1 - z * 0.6)).toFixed(2) + ')'); }
    const hot = { bright: '#ffffff', glow: '#ff6a1e', yellow: '#ffd25a' }[r.id], end = { bright: '#ffffff', glow: '#3a3d40', yellow: '#fbfaf2' }[r.id], now = !on || !hot ? col : q < 1 ? mix(col, hot, a) : end;
    if (hot && on && q < 1) { const G = c.createRadialGradient(x - 2, y + 8, 2, x - 2, y + 8, r.id === 'bright' ? 74 : 40); G.addColorStop(0, rgba(hot, 0.95 * a)); G.addColorStop(1, rgba(hot, 0)); c.fillStyle = G; c.fillRect(L, y - 22, Q - L, 44); }
    for (let i = 0; i < 40; i++) { const p = SPOT[i * 3 + 11]; oval(c, x - 2 + p.u * 24, y + 18 - p.v * 11 * (1 - p.u * p.u), 4, 2.6, i % 3 ? now : shade(now, 0.3)); } c.restore();
    c.strokeStyle = '#7f9fa9'; c.lineWidth = 3; c.beginPath(); c.roundRect(L, y - 22, Q - L, 44, [22, 4, 4, 22]); c.stroke(); box(c, L + 26, y - 17, Q - L - 60, 4, 2, 'rgba(255,255,255,.75)'); box(c, Q - 8, y - 23, 17, 46, 4, lin(c, 0, y - 23, 0, y + 23, ['#7d4a22', '#c08a55', '#5e3416']));
    line(c, [[Q + 8, y], [Q + 28, y], [Q + 36, y - 22]], '#7f9fa9', 8); line(c, [[Q + 8, y], [Q + 28, y], [Q + 36, y - 22]], '#eef9fb', 4.5); if (r.force && on && a > 0.5) fire(c, Q + 37, y - 24, 7, 22 + 14 * r.force, time);
    lamp(c, x - 2, D, time, on ? 58 : 0); label(c, s.tags[0], x + 74, D - 30, 80);
  }

  const BENCH = { strip: stripBench, solid: solidBench, pair: pairBench, heat: heatBench, ph: phBench, rust: rustBench, type: typeBench, halo: haloBench, water: waterBench };
  const api = { TALL, WIDE, LIQUID, POWDER, room, pill, bench: (c, g, s, time) => BENCH[s.kind](c, g, s, time) };
  root.MetalDraw = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
