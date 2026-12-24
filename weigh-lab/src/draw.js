/* Pictures of the seven benches. Knows nothing about words: it is given what stands on the bench (b), how far the step has gone (b.q, 0 to 1) and whether it is going on (b.busy).
   Sizes are in scene units: 390 x 464 on a phone and 650 x 440 on a wide screen. Only formulas, letters and numbers are written on the canvas. */
(function (root) {
  const K = root.WeighKernel || require('./kernel.js');
  const TAU = Math.PI * 2, NUM = '"OL Barlow", "Segoe UI", Roboto, sans-serif';
  const TALL = { w: 390, h: 464, desk: 402, mid: 195, a: 118, b: 286, lens: [306, 176] }, WIDE = { w: 650, h: 440, desk: 376, mid: 325, a: 232, b: 452, lens: [484, 170] };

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
  function jar(c, x, y, w, h, fill) {
    oval(c, x + 2, y, w * 0.56, 3, 'rgba(70,34,8,.25)'); c.save(); c.beginPath(); c.roundRect(x - w / 2, y - h, w, h, 5); c.clip(); c.fillStyle = 'rgba(226,241,244,.9)'; c.fillRect(x - w / 2, y - h, w, h); fill(); c.restore();
    c.strokeStyle = 'rgba(92,128,138,.8)'; c.lineWidth = 1.4; c.beginPath(); c.roundRect(x - w / 2, y - h, w, h, 5); c.stroke(); box(c, x - w / 2 - 1.5, y - h - 5, w + 3, 8, 3, '#8c2f1b'); box(c, x - w / 2 + 4, y - h + 8, 3, h - 16, 1.5, 'rgba(255,255,255,.8)');
  }
  function room(c, g) {
    const { w, h, desk: D } = g, dado = D - 118, wide = w > 500; c.clearRect(0, 0, w, h);
    c.fillStyle = lin(c, 0, 0, 0, dado, ['#e9f2ee', '#d8e8e2']); c.fillRect(0, 0, w, dado);
    c.fillStyle = lin(c, 0, dado, 0, D, ['#e3a45c', '#d08c43']); c.fillRect(0, dado, w, D - dado); c.fillStyle = '#0f5c6b'; c.fillRect(0, dado - 7, w, 7); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(0, dado - 7, w, 1.5);
    c.save(); c.globalAlpha = 0.5; poly(c, [[w * 0.56, 0], [w, 0], [w, D * 0.6], [w * 0.7, D]], 'rgba(255,250,224,.8)'); c.restore();
    const y = 60, S = i => w * (wide ? [0.07, 0.15, 0.24, 0.34, 0.66, 0.76] : [0.08, 0.2, 0.33, 0.47, 0.72, 0.88])[i], pow = (x, col) => () => { for (let i = 0; i < 26; i++) { const s = SPOT[(i * 5 + Math.round(x)) % 260]; oval(c, x + s.u * 13, y - 3 - s.v * 17, 4.5, 3.4, i % 3 ? col : shade(col, 0.35)); } };
    jar(c, S(0), y, 30, 36, pow(S(0), '#2f86d8')); jar(c, S(1), y, 28, 32, pow(S(1), '#f1f3f0')); [[S(2), 15, 22], [S(2) + 17, 11, 15], [S(3), 17, 27]].forEach(([x, r, q]) => { box(c, x - r / 2, y - q, r, q, 2, lin(c, x - r / 2, 0, x + r / 2, 0, ['#a87d1c', '#ffe08a', '#c79a2e', '#8d6614'])); box(c, x - 2.5, y - q - 5, 5, 6, 2, '#c79a2e'); });   // weights
    jar(c, S(4), y, 28, 34, pow(S(4), '#93a4ae')); jar(c, S(5), y, 30, 36, () => { c.strokeStyle = '#b9c2c6'; c.lineWidth = 4; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(S(5), y - 14, 3 + i * 3, 0, TAU * 0.86); c.stroke(); } });
    box(c, 0, y, w, 8, 0, lin(c, 0, y, 0, y + 8, ['#7d5a3a', '#573a20'])); c.fillStyle = 'rgba(40,40,20,.14)'; c.fillRect(0, y + 8, w, 7);
    c.fillStyle = lin(c, 0, D - 30, 0, D, ['rgba(70,40,10,0)', 'rgba(70,40,10,.25)']); c.fillRect(0, D - 30, w, 30);
    c.fillStyle = lin(c, 0, D, 0, h, ['#31545c', '#1d383f']); c.fillRect(0, D, w, h - D); c.fillStyle = '#7fa3a9'; c.fillRect(0, D, w, 2.5); c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(0, D + 2.5, w, 3);
  }
  const card = (c, x, y, w, h, dark) => { box(c, x + 4, y + 5, w, h, 4, 'rgba(12,44,46,.24)'); box(c, x, y, w, h, 4, lin(c, 0, y, 0, y + h, dark ? ['#1d3a44', '#142a32'] : ['#ffffff', '#f6f6ee'])); };   // dark: behind what is white


  function label(c, s, x, y, max) { if (!s) return; let z = 16; c.font = '600 ' + z + 'px ' + NUM; while (c.measureText(s).width > (max || 130) - 14 && z > 10) c.font = '600 ' + --z + 'px ' + NUM; const w = c.measureText(s).width + 16; box(c, x - w / 2 + 1, y - 10, w, 23, 4, 'rgba(60,30,6,.3)'); box(c, x - w / 2, y - 12, w, 23, 4, '#fffdf2'); text(c, s, x, y, z, '#10282f'); }
  function pill(c, x, y, s) {   // a small clock and the time that has passed
    c.font = '600 16px ' + NUM; const w = c.measureText(s).width + 42; box(c, x - w / 2, y - 15, w, 30, 15, '#083f4b'); disc(c, x - w / 2 + 16, y, 9, '#fffdf2'); line(c, [[x - w / 2 + 16, y - 6], [x - w / 2 + 16, y], [x - w / 2 + 20, y + 3]], '#c4126a', 2); text(c, s, x + 12, y + 0.5, 16, '#fff');
  }
  function lamp(c, x, base, time, tall, fill) {   // spirit burner; fill: how full it is
    const y = base; oval(c, x + 4, y + 1, 36, 5, 'rgba(0,0,0,.28)');
    c.fillStyle = 'rgba(214,236,242,.94)'; c.beginPath(); c.moveTo(x - 30, y - 3); c.quadraticCurveTo(x - 32, y - 24, x - 11, y - 28); c.lineTo(x + 11, y - 28); c.quadraticCurveTo(x + 32, y - 24, x + 30, y - 3); c.quadraticCurveTo(x, y + 3, x - 30, y - 3); c.fill();
    const f = 8 + 9 * (fill == null ? 1 : fill); c.fillStyle = 'rgba(120,80,190,.55)'; c.beginPath(); c.moveTo(x - 28, y - 4); c.quadraticCurveTo(x - 29, y - f + 1, x - 24, y - f); c.lineTo(x + 24, y - f); c.quadraticCurveTo(x + 29, y - f + 1, x + 28, y - 4); c.quadraticCurveTo(x, y + 1, x - 28, y - 4); c.fill(); c.strokeStyle = 'rgba(92,128,138,.6)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x - 30, y - 3); c.quadraticCurveTo(x - 32, y - 24, x - 11, y - 28); c.lineTo(x + 11, y - 28); c.quadraticCurveTo(x + 32, y - 24, x + 30, y - 3); c.stroke();
    box(c, x - 11, y - 35, 22, 8, 2, lin(c, x - 11, 0, x + 11, 0, ['#7a5208', '#ffe9a6', '#d3a02c', '#6d4a08'])); box(c, x - 4, y - 40, 8, 6, 1, '#efe7d4'); if (tall) fire(c, x, y - 40, 10, tall, time);
  }
  function fire(c, x, y, w, h, time, cols) {
    const [a, b, d] = cols || ['rgba(255,150,30,.85)', 'rgba(255,220,100,.95)', 'rgba(80,140,255,.85)'], f = 1 + Math.sin(time * 17) * 0.05 + Math.sin(time * 29) * 0.04, sway = Math.sin(time * 7) * w * 0.15;
    [[1, 1, a], [0.68, 0.7, b], [0.42, 0.34, d]].forEach(([k, m, col]) => { const W = w * k; c.fillStyle = col; c.beginPath(); c.moveTo(x - W, y); c.quadraticCurveTo(x - W * 1.25, y - h * m * 0.45, x + sway, y - h * m * f); c.quadraticCurveTo(x + W * 1.25, y - h * m * 0.45, x + W, y); c.quadraticCurveTo(x, y + 4, x - W, y); c.fill(); });
  }
  function steam(c, x, y, a, time, col) { for (let i = 0; i < 16; i++) { const s = SPOT[i * 3 + 9], p = (time * 0.3 + s.v) % 1; disc(c, x + s.u * 34 + Math.sin(time + s.p) * 6, y - p * 92, 8 + p * 17, rgba(col || '#ffffff', 0.62 * a * (1 - p))); } }

  // ---------- instruments ----------
  // A digital balance. Returns the height of its pan.
  function balance(c, x, desk, w, mass) {
    const y = desk - 2, h = 46; oval(c, x + 4, y + 2, w * 0.56, 5, 'rgba(0,0,0,.28)'); box(c, x - w / 2, y - h, w, h, 9, lin(c, 0, y - h, 0, y, ['#f4f7f7', '#c3d0d2'])); box(c, x - w * 0.36, y - h - 14, w * 0.72, 9, 4, lin(c, 0, y - h - 14, 0, y - h - 5, ['#ffffff', '#a9b9bd'])); box(c, x - 12, y - h - 6, 24, 8, 2, '#8fa1a6');
    const W = Math.min(w - 26, 150); box(c, x - W / 2, y - h + 9, W, 29, 5, '#0f3b30'); text(c, mass == null ? '– – –' : mass.toFixed(2) + ' g', x, y - h + 24.5, 22, mass == null ? 'rgba(141,252,192,.4)' : '#8dfcc0'); return y - h - 14;
  }
  /* A lens on a scale. o: at (the value in the middle), down (numbers grow downwards), unit, top (a red marker), side: 'red' for a thermometer, 'water' for a level.
     One mark is one degree or one cm³. */
  function lens(c, x, y, r, o, from) {
    c.strokeStyle = 'rgba(16,40,47,.45)'; c.lineWidth = 2; c.setLineDash([5, 5]); c.beginPath(); c.moveTo(x, y); c.lineTo(from[0], from[1]); c.stroke(); c.setLineDash([]); disc(c, from[0], from[1], 4, '#c4126a');
    disc(c, x + 3, y + 5, r + 5, 'rgba(12,44,46,.25)'); c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); c.fillStyle = '#fffdf6'; c.fillRect(x - r, y - r, 2 * r, 2 * r); const u = 12, s = o.down ? 1 : -1, X = x - r * 0.42;
    if (o.side === 'water') { c.fillStyle = 'rgba(96,172,206,.55)'; c.fillRect(x - r, y, r * 0.62, r); c.strokeStyle = '#2b7fa6'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - r, y - 3); c.quadraticCurveTo(x - r * 0.7, y + 3, X - 2, y - 3); c.stroke(); }
    else { box(c, x - r * 0.84, y - r - 9, 22, 2 * r + 18, 0, '#e6eef0'); box(c, x - r * 0.84 + 6, y, 10, r + 9, 0, '#d1232a'); }
    for (let v = Math.floor(o.at - r / u) - 1; v <= o.at + r / u + 1; v++) { if (v < 0) continue; const Y = y + s * (v - o.at) * u, big = v % 5 === 0; line(c, [[X, Y], [X + (big ? 24 : 14), Y]], '#10282f', big ? 2 : 1.3); if (big && Math.abs(Y - y) < r - 20) text(c, String(v), X + 28, Y + 0.5, 18, '#10282f', 'left'); }
    if (o.top != null) { const Y = y + s * (o.top - o.at) * u; poly(c, [[X - 2, Y], [X - 13, Y - 6], [X - 13, Y + 6]], '#c4126a'); }
    c.restore(); c.strokeStyle = '#0f5c6b'; c.lineWidth = 5; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1.4; c.beginPath(); c.arc(x, y, r - 3, 0, TAU); c.stroke(); label(c, o.unit, x, y + r + 6, 60);
  }
  function thermometer(c, x, top, bulb, q) { box(c, x - 4, top, 8, bulb - top, 4, 'rgba(238,247,249,.95)'); c.strokeStyle = 'rgba(92,128,138,.8)'; c.lineWidth = 1.2; c.beginPath(); c.roundRect(x - 4, top, 8, bulb - top, 4); c.stroke(); const y = bulb - (bulb - top - 12) * q; box(c, x - 1.4, y, 2.8, bulb - y, 1, '#d1232a'); disc(c, x, bulb, 6.5, '#d1232a'); return y; }
  function pieces(c, x, y, w, h, col, n, k) { for (let i = 0; i < n; i++) { const p = SPOT[(i * 3 + 1) % 260]; box(c, x + p.u * w * (1 - p.v * 0.5) - k / 2, y - p.v * h - k / 2, k * (0.7 + p.r * 0.7), k * 0.9, 1.4, i % 3 ? col : shade(col, i % 2 ? 0.3 : -0.12)); } }
  function bubbles(c, x, y, w, h, force, time) { for (let i = 0; i < 34 * force; i++) { const s = SPOT[i * 4 + 1], q = (time * (0.7 + s.r * 0.8) + s.v) % 1; c.strokeStyle = 'rgba(110,150,160,.55)'; c.fillStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 0.8; c.beginPath(); c.arc(x + s.u * w * (1 - q * 0.25), y - q * h, 1.4 + s.r * 2.6 + q, 0, TAU); c.fill(); c.stroke(); } }

  // ---------- flask: two things that react in a plastic bottle on a balance ----------
  function flaskBench(c, g, b, time) {
    const x = g.mid, q = b.n ? 1 : b.q, pan = balance(c, x, g.desk, 196, K.shown(b, b.busy ? step(b.q, 0.3, 0.95) : 0).mass), base = pan - 1, H = 164, top = base - H, soda = b.mix === 'soda', tip = b.n ? 1 : step(b.q, 0, 0.25), W = 46;
    const wall = () => { c.beginPath(); c.moveTo(x - 15, top); c.lineTo(x - 15, top + 16); c.bezierCurveTo(x - 17, top + 40, x - W, top + 44, x - W, top + 72); c.lineTo(x - W, base - 12); c.quadraticCurveTo(x - W, base, x - W + 12, base); c.lineTo(x + W - 12, base); c.quadraticCurveTo(x + W, base, x + W, base - 12); c.lineTo(x + W, top + 72); c.bezierCurveTo(x + W, top + 44, x + 17, top + 40, x + 15, top + 16); c.lineTo(x + 15, top); };
    wall(); c.fillStyle = 'rgba(206,232,240,.5)'; c.fill(); c.save(); wall(); c.closePath(); c.clip(); c.fillStyle = 'rgba(178,214,224,.8)'; c.fillRect(x - 70, base - 52, 140, 52);
    const cloud = soda ? 0 : step(q, 0.2, 0.5), set = soda ? 0 : step(q, 0.7, 1); if (cloud) { c.fillStyle = rgba('#fdfefd', 0.95 * cloud * (1 - 0.7 * set)); c.fillRect(x - 70, base - 52, 140, 52); c.fillStyle = rgba('#ffffff', set); c.fillRect(x - 70, base - 17, 140, 17); }
    if (soda && q > 0.2 && (b.busy || b.n)) bubbles(c, x, base - 2, 40, 50, b.busy ? 1 - 0.6 * step(b.q, 0.7, 1) : 0.12, time);
    // a small tube with the second substance hangs on a thread until the bottle is tipped
    c.save(); c.translate(x + 16 * tip, base - 88 + 56 * tip); c.rotate(1.25 * tip); if (!tip) line(c, [[0, -18], [0, top - base + 90]], '#7d5a3a', 1.4); c.fillStyle = 'rgba(232,244,247,.9)'; c.beginPath(); c.roundRect(-8, -18, 16, 42, [2, 2, 8, 8]); c.fill(); if (!tip || q < 0.4) box(c, -6, 2, 12, 20, [1, 1, 6, 6], soda ? '#ffffff' : 'rgba(150,200,214,.95)'); c.strokeStyle = '#7f9fa9'; c.lineWidth = 1.6; c.beginPath(); c.roundRect(-8, -18, 16, 42, [2, 2, 8, 8]); c.stroke(); c.restore(); c.restore();
    wall(); c.strokeStyle = '#6f9aa6'; c.lineWidth = 2.6; c.stroke(); [0, 1, 2].forEach(i => line(c, [[x - W + 1, top + 80 + i * 9], [x + W - 1, top + 80 + i * 9]], 'rgba(80,130,146,.28)', 1.4)); line(c, [[x - W + 9, top + 76], [x - W + 9, base - 18]], 'rgba(255,255,255,.7)', 4); box(c, x - 18, top + 12, 36, 5, 2, '#9fc3cd');
    if (b.neck === 'closed') { box(c, x - 18, top - 10, 36, 21, 4, lin(c, x - 18, 0, x + 18, 0, ['#8c0d4a', '#e0327f', '#a80f58'])); for (let i = -14; i <= 14; i += 4) line(c, [[x + i, top - 7], [x + i, top + 9]], 'rgba(255,255,255,.28)', 1.2); } else if (soda && b.busy && b.q > 0.25) steam(c, x, top - 2, 0.45, time, '#ffffff');
    label(c, soda ? 'Na₂CO₃ + HCl' : 'Na₂SO₄ + BaCl₂', x, g.desk + 24, 150);
  }

  // ---------- jar: iron wool in air over water ----------
  function jarBench(c, g, b) {
    const x = g.a - 8, D = g.desk, y1 = D - 26, y0 = y1 - 232, r = 32, vol = K.shown(b, b.q).vol, Y = v => y0 + 14 + v * (y1 - y0 - 22) / 100, level = Y(vol), day = b.n + b.q, a = b.wool === 'damp' ? Math.min(1, day / 4) : 0;
    card(c, x - 78, y0 - 20, 156, D - y0 + 18); const T = 74; c.fillStyle = 'rgba(120,184,208,.55)'; c.beginPath(); c.roundRect(x - T, D - 100, 2 * T, 96, [2, 2, 10, 10]); c.fill();
    c.save(); c.beginPath(); c.roundRect(x - r, y0, 2 * r, y1 - y0, [16, 16, 0, 0]); c.clip(); c.fillStyle = 'rgba(240,248,250,.7)'; c.fillRect(x - r, y0, 2 * r, y1 - y0); c.fillStyle = 'rgba(104,176,206,.75)'; c.fillRect(x - r, level, 2 * r, y1 - level);
    for (let i = 0; i < 90; i++) { const p = SPOT[(i * 7) % 260], X = x + p.u * 25, V = y0 + 5 + p.v * 34; c.strokeStyle = SPOT[i].r < a * 0.95 ? ['#a4491a', '#c4672a', '#7c3210'][i % 3] : ['#5d6469', '#858d92'][i % 2]; c.lineWidth = 1.7; c.beginPath(); c.arc(X, V, 5 + p.r * 5, p.p, p.p + 2.6); c.stroke(); } c.restore();
    c.strokeStyle = '#7f9fa9'; c.lineWidth = 3; c.beginPath(); c.moveTo(x - r, y1); c.lineTo(x - r, y0 + 16); c.quadraticCurveTo(x - r, y0, x - r + 16, y0); c.lineTo(x + r - 16, y0); c.quadraticCurveTo(x + r, y0, x + r, y0 + 16); c.lineTo(x + r, y1); c.stroke(); line(c, [[x - r, level], [x + r, level]], '#2b7fa6', 2);
    for (let v = 10; v <= 100; v += 5) { const yy = Y(v), ten = v % 10 === 0; line(c, [[x + r - (ten ? 16 : 9), yy], [x + r - 1, yy]], '#10282f', ten ? 1.6 : 1); if (ten && v % 20 === 0) text(c, String(v), x + r - 27, yy, 13, '#10282f'); }
    c.strokeStyle = '#6f939d'; c.lineWidth = 3; c.beginPath(); c.moveTo(x - T, D - 104); c.lineTo(x - T, D - 14); c.quadraticCurveTo(x - T, D - 3, x - T + 11, D - 3); c.lineTo(x + T - 11, D - 3); c.quadraticCurveTo(x + T, D - 3, x + T, D - 14); c.lineTo(x + T, D - 104); c.stroke(); line(c, [[x - T + 2, D - 100], [x - r - 2, D - 100]], 'rgba(255,255,255,.9)', 1.6); line(c, [[x + r + 2, D - 100], [x + T - 2, D - 100]], 'rgba(255,255,255,.9)', 1.6);
    lens(c, g.lens[0] - 6, g.lens[1] + 14, 66, { at: vol, down: true, side: 'water', unit: 'cm³' }, [x + r - 4, level]);
    const X = g.lens[0] - 6, V = D - 66; box(c, X - 27, V - 16, 56, 48, 5, 'rgba(60,30,6,.25)'); box(c, X - 28, V - 18, 56, 48, 5, '#fffdf6'); box(c, X - 28, V - 18, 56, 12, 3, '#c4126a'); text(c, String(Math.floor(day + 1e-9)), X, V + 12, 26, '#10282f');   // the day
  }

  // ---------- crucible: on the balance, or over the flame while it is heated ----------
  function crucible(c, x, y, o) {   // y: its foot. o: colour, heap (0 to 1), metal, lid: 'on', 'up', 'off'
    const W = 38, H = 44; if (o.lid === 'off') { oval(c, x + 74, y - 4, 26, 6, '#c9d2d3'); oval(c, x + 74, y - 7, 26, 6, '#f7f9f8'); }
    c.fillStyle = lin(c, x - W, 0, x + W, 0, ['#c3ced0', '#ffffff', '#e4eaea', '#aebbbe']); c.beginPath(); c.moveTo(x - W, y - H); c.quadraticCurveTo(x - W + 4, y - 6, x - 17, y); c.lineTo(x + 17, y); c.quadraticCurveTo(x + W - 4, y - 6, x + W, y - H); c.closePath(); c.fill(); c.strokeStyle = 'rgba(92,110,116,.5)'; c.lineWidth = 1.2; c.stroke();
    oval(c, x, y - H, W, 9, '#dfe6e6'); oval(c, x, y - H, W - 4, 7, '#b9c5c7');
    if (o.heap) { if (o.metal) { c.strokeStyle = o.color; c.lineWidth = 3.4; for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(x - 12 + i * 8, y - H - 3, 7, 9, 0.2, 0, TAU * 0.92); c.stroke(); } } else { oval(c, x, y - H, W - 6, 6, o.color); pieces(c, x, y - H + 1, 27, 13 * o.heap, o.color, 60, 6); } }
    if (o.lid === 'on' || o.lid === 'up') { c.save(); c.translate(x, y - H - (o.lid === 'up' ? 13 : 5) - (o.heap ? 6 : 0)); if (o.lid === 'up') c.rotate(-0.24); oval(c, 0, 3, 42, 8, '#a9b7ba'); oval(c, 0, 0, 42, 8, '#f9fbfa'); box(c, -6, -9, 12, 8, 3, '#e6ecec'); c.restore(); }
  }
  function potBench(c, g, b, time) {
    const x = g.mid, D = g.desk, mg = b.kind === 'ribbon', heat = b.busy && b.n > 0, done = b.n < 2 ? 0 : b.n, q = heat ? b.q : 0, strong = b.flame === 'strong', dry = mg ? Math.min(1, (Math.max(0, b.n - 1) + q) / (b.lid === 'shut' ? 12 : 2)) : Math.min(1, (Math.max(0, b.n - 1) + q) / (strong ? 1 : 2.6));
    const burnt = !mg && strong && b.salt === 'vitriol' ? Math.min(1, Math.max(0, b.n - 1 + q - 0.55) / 0.8) : 0, start = mg ? '#aeb6ba' : { vitriol: '#2f86d8', epsom: '#eef3f3', barium: '#f4f5f1' }[b.salt], end = mg ? '#fbfcfb' : mix('#f4f5f1', '#241f1f', burnt), color = mix(start, end, dry), filled = b.n > 0 || (b.busy && b.q > 0.5);
    const lid = !mg ? null : b.lid === 'off' ? 'off' : b.lid === 'shut' ? 'on' : heat && Math.sin(b.q * 22) > 0.2 ? 'up' : 'on', pot = { color, heap: filled ? 1 - 0.15 * dry : 0, metal: mg && dry < 0.55, lid: filled ? (mg ? lid : null) : null };
    if (!heat) {
      card(c, x - 122, D - 218, 244, 216, mg ? done > 0 : b.salt !== 'vitriol' || done > 0); const pan = balance(c, x, D, 190, b.busy ? null : K.shown(b).mass); crucible(c, x, pan, pot); label(c, mg ? (!filled ? '' : !done ? 'Mg' : b.secret ? '' : K.oxidised(b) < 1 ? 'Mg + MgO' : 'MgO') : burnt ? (b.n < 6 ? 'CuSO₄ + CuO' : 'CuO') : filled ? K.SALTS[b.salt].formula + (b.secret ? '·xH₂O' : dry < 1 ? '·' + K.SALTS[b.salt].x + 'H₂O' : '') : '', x, pan - 88, 150);   // secret: in a practical the label must not give the answer away
      if (b.busy) pieces(c, x + 4 * Math.sin(time * 9), pan - 60 - 40 * (1 - b.q), 9, 26, start, 9, 6); return;
    }
    const y = D - 122; card(c, x - 122, D - 262, 244, 260, true); [[-66, -84], [66, 84]].forEach(([a, k]) => line(c, [[x + a, y + 4], [x + k, D - 2]], '#8fa1a6', 6)); line(c, [[x - 72, y + 4], [x + 72, y + 4]], '#b4c3c7', 7); lamp(c, x, D - 2, time, 0, 1); fire(c, x, D - 42, strong || mg ? 15 : 9, strong || mg ? 76 : 46, time, strong || mg ? ['rgba(80,140,255,.7)', 'rgba(150,200,255,.85)', 'rgba(230,245,255,.95)'] : null);
    if (mg && b.lid !== 'shut' && dry < 1) { const G = c.createRadialGradient(x, y - 46, 3, x, y - 46, 90); G.addColorStop(0, 'rgba(255,255,255,.95)'); G.addColorStop(1, 'rgba(255,255,255,0)'); if (Math.sin(b.q * 22) > 0.2 || b.lid === 'off') { c.fillStyle = G; c.fillRect(x - 90, y - 136, 180, 150); } }
    crucible(c, x, y, pot); if (!mg && dry < 1) steam(c, x, y - 54, 0.9 * (1 - dry * 0.6), time); if (burnt) steam(c, x, y - 54, 0.9, time, '#d8d3a8'); if (mg && b.lid === 'off') steam(c, x, y - 60, 1, time);
  }

  // ---------- cup: a metal powder in copper(II) sulfate solution ----------
  const POWDER = { Zn: '#93a4ae', Fe: '#5b6166', Mg: '#b4bcc0' };
  function cupBench(c, g, b, time) {
    const x = g.a, D = g.desk, base = D - 4, top = base - 128, q = b.n ? 1 : b.q, on = b.n || b.busy, t = K.shown(b, b.q), deep = 0.35 + 0.6 * Math.min(1, b.c / 0.5), fade = on ? step(q, 0.05, 0.4) : 0; card(c, x - 92, top - 92, 184, base - top + 96);
    const cup = () => { c.beginPath(); c.moveTo(x - 58, top); c.lineTo(x - 44, base - 6); c.quadraticCurveTo(x - 43, base, x - 36, base); c.lineTo(x + 36, base); c.quadraticCurveTo(x + 43, base, x + 44, base - 6); c.lineTo(x + 58, top); c.closePath(); };
    cup(); c.fillStyle = lin(c, x - 58, 0, x + 58, 0, ['#d5dad8', '#ffffff', '#f2f4f2', '#c9d0ce']); c.fill(); const lv = base - (b.vol >= 50 ? 74 : 48); c.save(); c.beginPath(); c.moveTo(x - 46, top + 14); c.lineTo(x - 35, base - 9); c.lineTo(x + 35, base - 9); c.lineTo(x + 46, top + 14); c.closePath(); c.clip(); c.fillStyle = '#eef4f4'; c.fillRect(x - 60, top, 120, base - top); c.fillStyle = rgba(mix('#2f97de', '#d3e4e0', fade), deep * (1 - fade) + 0.55 * fade); c.fillRect(x - 60, lv, 120, base - lv);
    if (on) { const col = mix(POWDER[b.metal], '#a5441a', step(q, 0.03, 0.4)); for (let i = 0; i < 70; i++) { const p = SPOT[(i * 3) % 260], swirl = b.busy ? 1 - step(b.q, 0.35, 0.7) : 0, h = (base - lv - 14) * p.v * swirl; disc(c, x + p.u * (24 + 8 * swirl) + swirl * 6 * Math.sin(time * 6 + p.p), base - 13 - p.r * 9 - h, 2.1, i % 3 ? col : shade(col, 0.25)); } } c.restore();
    c.strokeStyle = 'rgba(120,136,134,.7)'; c.lineWidth = 1.4; cup(); c.stroke(); box(c, x - 64, top - 7, 128, 11, 4, lin(c, 0, top - 7, 0, top + 4, ['#ffffff', '#cdd5d3']));   // the lid
    if (b.busy && b.q < 0.35) line(c, [[x + 26 + 5 * Math.sin(time * 9), top - 44], [x + 20 - 6 * Math.sin(time * 9), base - 24]], '#9fc0ca', 5);
    const ty = thermometer(c, x - 12, top - 78, base - 26, Math.min(0.95, (t.temp - 5) / 60)); lens(c, g.lens[0], g.lens[1] + 6, 68, { at: t.temp, unit: '°C', top: on ? t.top : null }, [x - 12, ty]);
    if (!on) { const X = g.b + 18; c.fillStyle = 'rgba(214,236,242,.9)'; c.beginPath(); c.ellipse(X, D - 5, 42, 8, 0, 0, TAU); c.fill(); pieces(c, X, D - 6, 24, 15, POWDER[b.metal], 60, 4); label(c, b.metal, X, D + 24, 60); } label(c, 'CuSO₄  ' + b.vol + ' cm³', x, D + 24, 130);
  }

  // ---------- burner: a fuel that heats water ----------
  function burnerBench(c, g, b, time) {
    const D = g.desk, x = g.b - 4, X = g.a - 22, t = K.shown(b, b.q), on = b.busy, canY = D - 118; card(c, x - 88, D - 268, 176, 266);
    line(c, [[x + 74, D - 2], [x + 74, D - 262]], '#7f9198', 7); line(c, [[x + 74, canY - 70], [x + 38, canY - 70]], '#7f9198', 6); if (b.shield === 'yes') { box(c, x - 78, D - 104, 6, 102, 2, '#a9b7ba'); box(c, x + 60, D - 104, 6, 102, 2, '#a9b7ba'); }
    // the back of the can, the water, the thermometer in it, and then the front of the can
    oval(c, x, canY - 84, 42, 9, '#a85a2c'); oval(c, x, canY - 82, 38, 7, '#8fc4d8'); const ty = thermometer(c, x - 14, canY - 162, canY - 50, Math.min(0.95, 0.36 + t.temp / 130));
    c.fillStyle = lin(c, x - 42, 0, x + 42, 0, ['#8f4a22', '#f0ac7c', '#c8743f', '#7d3d1a']); c.beginPath(); c.moveTo(x - 42, canY - 84); c.lineTo(x - 38, canY - 82); c.ellipse(x, canY - 82, 38, 7, 0, Math.PI, 0, true); c.lineTo(x + 42, canY - 84); c.lineTo(x + 42, canY - 8); c.quadraticCurveTo(x + 42, canY, x + 34, canY); c.lineTo(x - 34, canY); c.quadraticCurveTo(x - 42, canY, x - 42, canY - 8); c.closePath(); c.fill();
    c.strokeStyle = '#a85a2c'; c.lineWidth = 3; c.beginPath(); c.ellipse(x, canY - 82, 40, 8, 0, Math.PI, 0, true); c.stroke(); label(c, b.water + ' g  H₂O', x, canY - 34, 82); if (t.temp > 45) steam(c, x, canY - 90, 0.35, time);
    if (on) { lamp(c, x, D - 2, time, 40, 1 - 0.5 * b.q); label(c, K.FUELS[b.fuel].formula, x, D + 24, 90); balance(c, X, D, 134, null); } else { const pan = balance(c, X, D, 134, t.mass); lamp(c, X, pan, time, 0, b.n ? 0.5 : 1); label(c, K.FUELS[b.fuel].formula, X, D + 24, 90); }
    lens(c, g.w > 500 ? X - 0 : X + 4, g.w > 500 ? 176 : 190, 62, { at: t.temp, unit: '°C' }, [x - 14, ty]);
  }

  // ---------- drop: two tests for water ----------
  function dropBench(c, g, b) {
    const x = g.mid, D = g.desk, Y = D - 34, wet = b.n ? 1 : step(b.q, 0.45, 0.95), [dry, hit] = { sulfate: ['#f6f8f6', '#2f86d8'], cobalt: ['#3a66c4', '#ef9bb4'] }[b.test], on = K.WET[b.liquid] ? wet : 0; card(c, x - 128, D - 246, 256, 244, true);
    oval(c, x + 4, Y + 24, 104, 10, 'rgba(0,0,0,.3)'); oval(c, x, Y + 8, 104, 22, '#dfe7e8'); oval(c, x, Y + 4, 100, 19, '#ffffff'); oval(c, x, Y + 6, 82, 14, '#eef3f3');
    if (b.test === 'sulfate') { for (let i = 0; i < 150; i++) { const p = SPOT[(i * 3 + 1) % 260], X = x + p.u * 52 * (1 - p.v * 0.6), near = 1 - Math.min(1, Math.abs(X - x) / (52 * Math.max(0.01, on))); box(c, X - 3, Y + 4 - p.v * 34, 6, 5, 1.5, shade(mix(dry, hit, on ? Math.min(1, near * 2.2) : 0), i % 3 ? 0 : -0.1)); } }
    else { poly(c, [[x - 62, Y + 2], [x + 48, Y - 10], [x + 60, Y + 6], [x - 50, Y + 18]], dry); if (wet) { c.save(); c.beginPath(); c.moveTo(x - 62, Y + 2); c.lineTo(x + 48, Y - 10); c.lineTo(x + 60, Y + 6); c.lineTo(x - 50, Y + 18); c.closePath(); c.clip(); oval(c, x, Y + 4, 42 * wet, 20 * wet, on ? mix(dry, hit, on) : shade(dry, -0.22)); c.restore(); } }
    const fall = b.busy ? step(b.q, 0.1, 0.45) : 0, tip = D - 176, col = { water: '#a9d6e6', oil: '#e8c14a', lemon: '#efe48a' }[b.liquid]; box(c, x - 6, tip - 58, 12, 44, 4, 'rgba(226,241,244,.9)'); box(c, x - 4, tip - 40, 8, 26, 3, col); poly(c, [[x - 6, tip - 16], [x + 6, tip - 16], [x + 2, tip], [x - 2, tip]], 'rgba(200,226,233,.95)'); box(c, x - 9, tip - 78, 18, 24, 8, '#c4126a'); if (b.busy && fall < 1) { c.fillStyle = col; c.beginPath(); c.arc(x, tip + 8 + fall * (Y - tip - 40), 6, 0, TAU); c.fill(); }
    label(c, b.test === 'sulfate' ? 'CuSO₄' : 'CoCl₂', x, D + 24, 110);
  }

  const BENCH = { flask: flaskBench, jar: jarBench, crystal: potBench, ribbon: potBench, cup: cupBench, burner: burnerBench, drop: dropBench };
  const api = { TALL, WIDE, room, pill, bench: (c, g, b, time) => BENCH[b.kind](c, g, b, time) };
  root.WeighDraw = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
