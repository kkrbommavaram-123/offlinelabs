/* Pictures of the seven benches. Knows nothing about words: it is given what stands on the bench (b), how far the waiting has gone (b.q, 0 to 1) and whether it is going on (b.busy).
   b.secret: in Practical Mode a bandage or a letter hides what the student has to find out.
   Sizes are in scene units: 390 x 464 on a phone and 650 x 440 on a wide screen. Only formulas, letters and numbers are written on the canvas. */
(function (root) {
  const K = root.OsmosisKernel || require('./kernel.js');
  const TAU = Math.PI * 2, NUM = '"OL Barlow", "Segoe UI", Roboto, sans-serif';
  const TALL = { w: 390, h: 464, desk: 402, mid: 195, a: 112, b: 288, lens: [304, 170] }, WIDE = { w: 650, h: 440, desk: 376, mid: 325, a: 226, b: 440, lens: [484, 160] };
  const PINK = '#d4207a', WATER = 'rgba(150,205,224,.5)', DYE = '#d3203f';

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
    const { w, h, desk: D } = g, dado = D - 118, wide = w > 500; c.clearRect(0, 0, w, h);
    c.fillStyle = lin(c, 0, 0, 0, dado, ['#eef4e6', '#dcead6']); c.fillRect(0, 0, w, dado);
    c.fillStyle = lin(c, 0, dado, 0, D, ['#e3a45c', '#d08c43']); c.fillRect(0, dado, w, D - dado); c.fillStyle = '#0f5c6b'; c.fillRect(0, dado - 7, w, 7); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(0, dado - 7, w, 1.5);
    c.save(); c.globalAlpha = 0.5; poly(c, [[w * 0.56, 0], [w, 0], [w, D * 0.6], [w * 0.7, D]], 'rgba(255,250,224,.8)'); c.restore();
    const y = 60, S = i => w * (wide ? [0.07, 0.16, 0.27, 0.66, 0.76, 0.86] : [0.09, 0.24, 0.41, 0.66, 0.79, 0.91])[i];
    const pot = (x, k) => { oval(c, x + 2, y, 17, 3, 'rgba(70,34,8,.25)'); poly(c, [[x - 12, y - 18], [x + 12, y - 18], [x + 9, y], [x - 9, y]], lin(c, x - 12, 0, x + 12, 0, ['#8c3a1b', '#d9743f', '#a4491f'])); box(c, x - 14, y - 22, 28, 6, 2, '#b4552a'); for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.36; c.save(); c.translate(x, y - 21); c.rotate(a); oval(c, 13 * k, 0, 12 * k, 4.2 * k, i % 2 ? '#3f8a3a' : '#5fa84a'); c.restore(); } };
    const potato = (x, dy, r) => { oval(c, x, y - 7 - dy, 11, 8, lin(c, 0, y - 16 - dy, 0, y - dy, ['#d9b274', '#a87a3e'])); disc(c, x - 3 + r, y - 9 - dy, 1.1, '#7a5528'); disc(c, x + 4 - r, y - 5 - dy, 1.1, '#7a5528'); };
    pot(S(0), 1); potato(S(1) - 12, 0, 0); potato(S(1) + 11, 0, 2); potato(S(1), 12, 1); pot(S(3), 0.9);
    [['#7cc0d6', S(2)], [DYE, S(4)], ['#c98f2e', S(5)]].forEach(([col, x]) => { oval(c, x + 2, y, 13, 3, 'rgba(70,34,8,.25)'); box(c, x - 11, y - 28, 22, 28, 4, 'rgba(232,243,245,.95)'); box(c, x - 9, y - 19, 18, 17, 3, col); box(c, x - 5, y - 38, 10, 11, 2, 'rgba(214,232,236,.95)'); box(c, x - 6, y - 43, 12, 7, 2, '#7a5a34'); });
    box(c, 0, y, w, 8, 0, lin(c, 0, y, 0, y + 8, ['#7d5a3a', '#573a20'])); c.fillStyle = 'rgba(40,40,20,.14)'; c.fillRect(0, y + 8, w, 7);
    c.fillStyle = lin(c, 0, D - 30, 0, D, ['rgba(70,40,10,0)', 'rgba(70,40,10,.25)']); c.fillRect(0, D - 30, w, 30);
    c.fillStyle = lin(c, 0, D, 0, h, ['#31545c', '#1d383f']); c.fillRect(0, D, w, h - D); c.fillStyle = '#7fa3a9'; c.fillRect(0, D, w, 2.5); c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(0, D + 2.5, w, 3);
  }
  const card = (c, x, y, w, h, dark) => { box(c, x + 4, y + 5, w, h, 4, 'rgba(12,44,46,.24)'); box(c, x, y, w, h, 4, lin(c, 0, y, 0, y + h, dark ? ['#1d3a44', '#142a32'] : ['#ffffff', '#f6f6ee'])); };   // dark: behind what is white
  function label(c, s, x, y, max) { if (!s) return; let z = 16; c.font = '600 ' + z + 'px ' + NUM; while (c.measureText(s).width > (max || 130) - 14 && z > 10) c.font = '600 ' + --z + 'px ' + NUM; const w = c.measureText(s).width + 16; box(c, x - w / 2 + 1, y - 10, w, 23, 4, 'rgba(60,30,6,.3)'); box(c, x - w / 2, y - 12, w, 23, 4, '#fffdf2'); text(c, s, x, y, z, '#10282f'); }
  function pill(c, x, y, s) {   // a small clock and the time that has passed
    c.font = '600 16px ' + NUM; const w = c.measureText(s).width + 42; box(c, x - w / 2, y - 15, w, 30, 15, '#083f4b'); disc(c, x - w / 2 + 16, y, 9, '#fffdf2'); line(c, [[x - w / 2 + 16, y - 6], [x - w / 2 + 16, y], [x - w / 2 + 20, y + 3]], '#c4126a', 2); text(c, s, x + 12, y + 0.5, 16, '#fff');
  }
  const molar = v => (v ? v.toFixed(1) + ' mol/L' : 'H₂O');

  // ---------- instruments and glass ----------
  // A digital balance. Returns the height of its pan.
  function balance(c, x, desk, w, mass) {
    const y = desk - 2, h = 46; oval(c, x + 4, y + 2, w * 0.56, 5, 'rgba(0,0,0,.28)'); box(c, x - w / 2, y - h, w, h, 9, lin(c, 0, y - h, 0, y, ['#f4f7f7', '#c3d0d2'])); box(c, x - w * 0.36, y - h - 14, w * 0.72, 9, 4, lin(c, 0, y - h - 14, 0, y - h - 5, ['#ffffff', '#a9b9bd'])); box(c, x - 12, y - h - 6, 24, 8, 2, '#8fa1a6');
    const W = Math.min(w - 26, 150); box(c, x - W / 2, y - h + 9, W, 29, 5, '#0f3b30'); text(c, mass == null ? '– – –' : mass.toFixed(2) + ' g', x, y - h + 24.5, 22, mass == null ? 'rgba(141,252,192,.4)' : '#8dfcc0'); return y - h - 14;
  }
  // A lens on a scale in mm. at: the reading in the middle;  u: how many units one mm is wide;  flat: the scale runs from left to right;  paint: what lies beside the scale
  function lens(c, x, y, r, o, from) {
    c.strokeStyle = 'rgba(16,40,47,.45)'; c.lineWidth = 2; c.setLineDash([5, 5]); c.beginPath(); c.moveTo(x, y); c.lineTo(from[0], from[1]); c.stroke(); c.setLineDash([]); disc(c, from[0], from[1], 4, '#c4126a');
    disc(c, x + 3, y + 5, r + 5, 'rgba(12,44,46,.25)'); c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); c.fillStyle = '#fffdf6'; c.fillRect(x - r, y - r, 2 * r, 2 * r); if (o.paint) o.paint(x, y, r, o.u);
    for (let v = Math.max(0, Math.floor(o.at - r / o.u) - 1); v <= o.at + r / o.u + 1; v++) {
      const d = (v - o.at) * o.u, big = v % 5 === 0;
      if (o.flat) { line(c, [[x + d, y + 6], [x + d, y + (big ? 27 : 20)]], '#10282f', big ? 2 : 1.4); if (big || o.u > 20) text(c, String(v), x + d, y + 38, big ? 18 : 14, '#10282f'); }
      else { const X = x - r * 0.3; line(c, [[X, y - d], [X + (big ? 24 : 14), y - d]], '#10282f', big ? 2 : 1.4); if (big && Math.abs(d) < r - 16) text(c, String(v), X + 28, y - d + 0.5, 18, '#10282f', 'left'); }
    }
    c.restore(); rim(c, x, y, r); label(c, 'mm', x, y + r + 6, 60);
  }
  function rim(c, x, y, r) { c.strokeStyle = '#0f5c6b'; c.lineWidth = 5; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1.4; c.beginPath(); c.arc(x, y, r - 3, 0, TAU); c.stroke(); }
  // A round picture that shows a small place larger
  function look(c, x, y, r, from, paint) { c.strokeStyle = 'rgba(16,40,47,.45)'; c.lineWidth = 2; c.setLineDash([5, 5]); c.beginPath(); c.moveTo(x, y); c.lineTo(from[0], from[1]); c.stroke(); c.setLineDash([]); disc(c, x + 3, y + 5, r + 5, 'rgba(12,44,46,.25)'); c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); c.fillStyle = '#eef4e6'; c.fillRect(x - r, y - r, 2 * r, 2 * r); paint(); c.restore(); rim(c, x, y, r); }
  function beaker(c, x, base, w, h, level, fill, inside) {   // level: height of the liquid
    oval(c, x + 4, base + 1, w * 0.55, 6, 'rgba(0,0,0,.28)'); const wall = () => { c.beginPath(); c.moveTo(x - w / 2, base - h); c.lineTo(x - w / 2, base - 10); c.quadraticCurveTo(x - w / 2, base, x - w / 2 + 10, base); c.lineTo(x + w / 2 - 10, base); c.quadraticCurveTo(x + w / 2, base, x + w / 2, base - 10); c.lineTo(x + w / 2, base - h); };
    c.save(); wall(); c.closePath(); c.clip(); c.fillStyle = 'rgba(240,248,250,.45)'; c.fillRect(x - w / 2, base - h, w, h); if (inside) inside(); c.fillStyle = fill; c.fillRect(x - w / 2, base - level, w, level); c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(x - w / 2, base - level, w, 2); c.restore();
    c.strokeStyle = '#6f939d'; c.lineWidth = 3; wall(); c.stroke(); box(c, x - w / 2 + 7, base - h + 12, 4, h - 34, 2, 'rgba(255,255,255,.6)');
  }

  // ---------- agar cubes ----------
  const kept = { key: '', pts: [] };   // the outline is worked out once for each picture
  function core(b, seconds) { const key = [b.side, b.temp, b.acid, b.gel, Math.round(seconds)].join(); if (kept.key !== key) { kept.key = key; kept.pts = K.front(b, seconds); } return kept.pts; }
  function cubeFace(c, x, y, k, b, seconds) {   // the cut face, x and y its middle, k units for one mm
    const L = b.side * k / 2; box(c, x - L + 3, y - L + 4, 2 * L, 2 * L, 2, 'rgba(12,44,46,.2)'); box(c, x - L, y - L, 2 * L, 2 * L, 2, '#f7f1ec'); c.strokeStyle = 'rgba(150,120,120,.65)'; c.lineWidth = 1.3; c.strokeRect(x - L, y - L, 2 * L, 2 * L);
    const p = core(b, seconds); if (p.length) { c.save(); c.beginPath(); c.rect(x - L, y - L, 2 * L, 2 * L); c.clip(); c.shadowColor = PINK; c.shadowBlur = 3; poly(c, p.map(q => [x + q[0] * k, y + q[1] * k]), PINK); c.restore(); }
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1; for (let i = 0; i < 5; i++) { const s = SPOT[i * 7 + 2]; c.beginPath(); c.moveTo(x + s.u * L * 0.8, y - L + 4 + s.v * 6); c.lineTo(x + s.u * L * 0.8 + 6, y - L + 4 + s.v * 6); c.stroke(); }
  }
  function cubeBench(c, g, b) {
    const D = g.desk, x = g.w > 500 ? g.a - 26 : 122;
    if (!b.n) {   // all three cubes in one beaker
      const X = g.mid, base = D - 4, t = K.SOAK * (b.busy ? b.q : 0), S = [[5, -88], [10, -38], [20, 46]]; card(c, X - 146, D - 212, 292, 210);
      beaker(c, X, base, 236, 150, b.busy ? 118 : 118, 'rgba(196,226,214,.42)', () => { if (!b.busy) return; S.forEach(([side, dx]) => cubeFace(c, X + dx, base - 6 - side * 1.8, 3.6, { ...b, side }, t)); });
      if (!b.busy) S.forEach(([side, dx]) => cubeFace(c, X + dx, base - 166 - side * 1.8, 3.6, { ...b, side }, 0));
      label(c, 'HCl  ' + b.acid + ' mol/L', X, D + 24, 170); return;
    }
    // the chosen cube, cut through the middle, on a ruler that starts at the edge of the pink part
    const k = 8.6, base = D - 74, y = base - b.side * k / 2, p = K.pink(b, K.SOAK), x0 = x - p * k / 2, x1 = x0 + p * k; card(c, x - 106, D - 268, 212, 266); cubeFace(c, x, y, k, b, K.SOAK);
    const R = Math.min(23, Math.floor((x + 102 - x0) / k)); box(c, x0 - 7, base + 5, R * k + 14, 40, 3, lin(c, 0, base + 5, 0, base + 45, ['#ffe9a8', '#e9c765'])); for (let v = 0; v <= R; v++) line(c, [[x0 + v * k, base + 6], [x0 + v * k, base + (v % 5 ? 15 : 22)]], '#4a3205', v % 5 ? 1 : 1.6); for (let v = 0; v <= R; v += 5) text(c, String(v), x0 + v * k, base + 33, 14, '#4a3205');
    if (p) [x0, x1].forEach(X => { c.setLineDash([4, 4]); line(c, [[X, y], [X, base + 5]], 'rgba(16,40,47,.6)', 1.3); c.setLineDash([]); });
    lens(c, g.lens[0], g.lens[1], 66, { at: p, u: 24, flat: true, paint: (X, Y, r) => { box(c, X - r, Y - r, 2 * r, r + 4, 0, '#f7f1ec'); if (p) box(c, X - Math.min(r, p * 24), Y - r, Math.min(r, p * 24), r + 4, 0, PINK); box(c, X - r, Y + 4, 2 * r, r, 0, '#ffe9a8'); } }, [x1, base + 8]);
    label(c, b.side + ' mm', x, D - 262, 90);
  }
  function watch(c, x, y, r, minutes) {   // a stopwatch
    disc(c, x + 3, y + 5, r + 3, 'rgba(12,44,46,.25)'); box(c, x - 6, y - r - 15, 12, 13, 2, '#8fa1a6'); box(c, x - 10, y - r - 20, 20, 8, 3, '#5f7177'); disc(c, x, y, r + 3, '#5f7177'); disc(c, x, y, r - 2, '#fffdf6');
    for (let i = 0; i < 12; i++) { const a = i * TAU / 12; line(c, [[x + Math.sin(a) * (r - 6), y - Math.cos(a) * (r - 6)], [x + Math.sin(a) * (r - 12), y - Math.cos(a) * (r - 12)]], '#10282f', i % 3 ? 1.2 : 2.4); }
    const a = (minutes % 1) * TAU; line(c, [[x, y - 8], [x + Math.sin(a) * (r - 14), y - Math.cos(a) * (r - 14)]].map((p, i) => (i ? p : [x, y])), '#c4126a', 2.2); disc(c, x, y, 3.5, '#c4126a'); box(c, x - 41, y + 9, 82, 27, 4, '#0f3b30'); text(c, minutes.toFixed(1) + ' min', x, y + 23.5, 18, '#8dfcc0');
  }
  function raceBench(c, g, b) {
    const D = g.desk, x = g.a - 4, base = D - 4, on = b.n || b.busy, t = b.n ? 1 : b.q, all = K.clear(b), k = 7; card(c, x - 100, D - 268, 200, 266);
    beaker(c, x, base, 160, 152, 122, 'rgba(196,226,214,.42)', () => { if (on) cubeFace(c, x - 12, base - 6 - b.side * k / 2, k, b, all * 60 * t); }); if (!on) cubeFace(c, x - 12, base - 164 - b.side * k / 2 + 4, k, b, 0);
    box(c, x + 45, base - 196, 9, 178, 4, 'rgba(238,247,249,.95)'); c.strokeStyle = 'rgba(92,128,138,.8)'; c.lineWidth = 1.2; c.strokeRect(x + 45, base - 196, 9, 178); const h = 30 + b.temp * 2.6; box(c, x + 48, base - 20 - h, 3, h, 1, '#d1232a'); disc(c, x + 49.5, base - 18, 7, '#d1232a');
    label(c, b.temp + ' °C', x + 49, base - 212, 70); label(c, 'HCl  ' + b.acid + ' mol/L', x, D + 24, 170); label(c, b.side + ' mm', x - 58, base - 246, 74); watch(c, g.b + (g.w > 500 ? 30 : 6), D - 92, 58, all * t);
  }

  // ---------- dialysis tubing ----------
  function tube(c, x, y, h, fat, liquid, tag) {   // a bag of tubing, tied at both ends. y: its lower end;  fat: 0 limp, 0.5 as it was, 1 tight
    const w = 15 + 13 * fat, dent = (0.5 - Math.min(0.5, fat)) * 14; c.save(); c.lineJoin = 'round'; const shape = () => { c.beginPath(); c.moveTo(x - 5, y - h); c.bezierCurveTo(x - w * 1.25, y - h + 10, x - w + dent, y - h * 0.5, x - w * 1.15, y - 14); c.quadraticCurveTo(x - w * 0.8, y, x - 4, y); c.lineTo(x + 4, y); c.quadraticCurveTo(x + w * 0.8, y, x + w * 1.15, y - 14); c.bezierCurveTo(x + w - dent, y - h * 0.5, x + w * 1.25, y - h + 10, x + 5, y - h); c.closePath(); };
    shape(); c.fillStyle = liquid; c.fill(); c.strokeStyle = 'rgba(120,140,140,.9)'; c.lineWidth = 1.8; c.stroke(); if (dent > 2) for (let i = 0; i < 3; i++) line(c, [[x - w * 0.5 + i * 7, y - h * 0.7], [x - w * 0.3 + i * 6, y - h * 0.35]], 'rgba(120,140,140,.6)', 1.2);
    line(c, [[x - w * 0.55, y - h * 0.72], [x - w * 0.62, y - 20]], 'rgba(255,255,255,.75)', 3); [[y - h, -1], [y, 1]].forEach(([Y, s]) => { line(c, [[x - 7, Y - 3 * s], [x + 7, Y - 3 * s]], '#c4126a', 3); poly(c, [[x - 4, Y - 2 * s], [x + 4, Y - 2 * s], [x + 7, Y + 7 * s], [x - 7, Y + 7 * s]], 'rgba(214,226,224,.95)'); }); c.restore();
    if (tag) label(c, tag, x, y - h * 0.45, 2 * w + 40);
  }
  function bagBench(c, g, b) {
    const D = g.desk, X = g.b + 4, x = g.a - 2, go = b.busy ? step(b.q, 0, 0.12) : 0, wet = b.busy && b.q > 0.1 && b.q < 0.92, gain = (b.n ? 1 : b.busy ? b.q : 0) * (b.in - b.out), fat = 0.5 + 0.5 * gain, tag = b.name || (b.in ? b.in.toFixed(1) : 'H₂O');
    card(c, X - 74, D - 218, 148, 216); const pan = balance(c, x, D, 176, wet || go ? null : K.shown(b)); if (!wet) tube(c, x, pan - 2, 84, fat, 'rgba(236,232,206,.92)', tag);
    beaker(c, X, D - 4, 116, 152, 122, WATER, () => { if (wet) { line(c, [[X, D - 170], [X, D - 118]], '#c4126a', 1.6); tube(c, X, D - 24, 88, fat, 'rgba(236,232,206,.92)', ''); const s = Math.sign(b.in - b.out); if (s) for (let i = 0; i < 12; i++) { const p = SPOT[i * 5 + 3], u = (b.q * 9 + p.v) % 1, side = i % 2 ? 1 : -1, d = s > 0 ? 50 - 28 * u : 22 + 28 * u, y = D - 40 - p.r * 62; disc(c, X + side * d, y, 2.6, 'rgba(34,120,170,' + (0.85 * Math.sin(Math.PI * u)).toFixed(2) + ')'); } } });
    label(c, molar(b.out), X, D + 24, 120);
  }
  const BENEDICT = [[0, '#2f7fd0'], [0.5, '#2f7fd0'], [0.66, '#5aa04a'], [0.8, '#d99a2b'], [1, '#b5401f']];
  const ramp = (list, q) => { for (let i = 1; i < list.length; i++) if (q <= list[i][0]) return mix(list[i - 1][1], list[i][1], (q - list[i - 1][0]) / (list[i][0] - list[i - 1][0])); return list[list.length - 1][1]; };
  function poresBench(c, g, b, time) {
    const D = g.desk, x = g.a + 2, X = g.b + 4, q = b.n ? 1 : b.busy ? b.q : 0, [starch, sugar] = K.FILLS[b.fill], iodine = b.test === 'iodine', drop = step(q, 0.05, 0.25); card(c, x - 86, D - 236, 172, 234);
    const amber = iodine ? 0.62 * drop : 0; beaker(c, x, D - 4, 136, 172, 140, iodine && drop ? rgba('#d9a441', 0.18 + amber * 0.45) : WATER, () => { line(c, [[x, D - 190], [x, D - 130]], '#c4126a', 1.6); const dark = iodine && starch ? step(q, 0.3, 0.95) : 0; tube(c, x, D - 26, 104, 0.6, mix(iodine && !starch ? mix('#ece8ce', '#d9b25e', 0.7 * drop) : '#ece8ce', '#1c1f45', dark), ''); }); if (iodine && starch && q > 0.3) { c.save(); c.globalAlpha = 0.85 * step(q, 0.3, 0.95); tube(c, x, D - 26, 104, 0.6, '#1c1f45', ''); c.restore(); }
    label(c, b.name || '', x, D + 24, 80); card(c, X - 62, D - 236, 124, 234);
    if (iodine) {   // a dropper bottle of iodine solution
      box(c, X - 26, D - 74, 52, 70, 8, 'rgba(120,70,20,.9)'); box(c, X - 20, D - 62, 40, 34, 3, '#fffdf2'); text(c, 'I₂', X, D - 45, 20, '#10282f'); box(c, X - 10, D - 92, 20, 20, 3, '#5a3a18'); box(c, X - 8, D - 118, 16, 28, 7, '#c4126a');
    } else {   // some of the water outside the bag, with Benedict's solution, in hot water
      beaker(c, X, D - 4, 96, 92, 66, 'rgba(150,205,224,.4)', () => {}); box(c, X - 13, D - 158, 26, 142, 13, 'rgba(236,246,248,.9)'); c.save(); c.beginPath(); c.roundRect(X - 11, D - 156, 22, 138, 11); c.clip(); c.fillStyle = sugar ? ramp(BENEDICT, q) : '#2f7fd0'; c.fillRect(X - 11, D - 78, 22, 62); if (sugar && q > 0.8) for (let i = 0; i < 30; i++) { const s = SPOT[i * 3]; disc(c, X + s.u * 9, D - 20 - s.v * 14, 2, '#8f2c12'); } c.restore();
      c.strokeStyle = 'rgba(92,128,138,.9)'; c.lineWidth = 1.8; c.beginPath(); c.roundRect(X - 13, D - 158, 26, 142, 13); c.stroke(); box(c, X - 16, D - 162, 32, 6, 3, '#e4eef0'); if (b.busy && q > 0.4) for (let i = 0; i < 8; i++) { const s = SPOT[i * 3 + 9], p = (time * 0.4 + s.v) % 1; disc(c, X + s.u * 30, D - 98 - p * 60, 6 + p * 12, 'rgba(255,255,255,' + (0.5 * (1 - p)).toFixed(2) + ')'); } label(c, 'Cu²⁺', X, D + 24, 80);
    }
  }

  // ---------- potato ----------
  function stripBench(c, g, b) {
    const D = g.desk, x = g.a - 2, X = g.b + 8, wet = b.busy, q = b.n ? 1 : b.busy ? b.q : 0, ch = K.change(b) * q, len = 92 * (1 + ch / 140), limp = Math.max(0, -ch) / 15, col = '#f3e3a6';
    const strip = (ax, ay, sag) => { c.lineCap = 'round'; c.strokeStyle = 'rgba(120,90,30,.45)'; c.lineWidth = 17; c.beginPath(); c.moveTo(ax - len / 2, ay); c.quadraticCurveTo(ax, ay + sag, ax + len / 2, ay); c.stroke(); c.strokeStyle = col; c.lineWidth = 14.5; c.stroke(); c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 3; c.beginPath(); c.moveTo(ax - len / 2 + 4, ay - 4); c.quadraticCurveTo(ax, ay - 4 + sag, ax + len / 2 - 4, ay - 4); c.stroke(); c.lineCap = 'butt'; };
    card(c, X - 62, D - 246, 124, 244); const pan = balance(c, x, D, 180, b.n ? K.shown(b) : null); if (b.n) { const sag = 22 * limp; strip(x, pan - 9 - sag * 0.5, sag); }
    // the tube with its tag
    const top = D - 214, R = 25; oval(c, X + 3, D - 2, 30, 5, 'rgba(0,0,0,.28)'); box(c, X - 36, D - 34, 72, 32, 4, lin(c, 0, D - 34, 0, D, ['#b98549', '#8a5c2a'])); box(c, X - R, top, 2 * R, 206, 24, 'rgba(240,248,250,.8)'); c.save(); c.beginPath(); c.roundRect(X - R + 2, top + 2, 2 * R - 4, 202, 23); c.clip(); if (!b.n) { c.save(); c.translate(X, D - 78 - (wet ? 0 : 104)); c.rotate(Math.PI / 2 - 0.05); if (wet) strip(0, 0, 10 * limp); c.restore(); } c.fillStyle = b.c ? rgba('#8fc4d8', 0.38 + 0.2 * b.c) : 'rgba(150,205,224,.38)'; c.fillRect(X - R, top + 56, 2 * R, 160); c.restore();
    c.strokeStyle = 'rgba(92,128,138,.9)'; c.lineWidth = 2; c.beginPath(); c.roundRect(X - R, top, 2 * R, 206, [4, 4, 24, 24]); c.stroke(); box(c, X - R - 4, top - 4, 2 * R + 8, 7, 3, '#e4eef0'); box(c, X - 36, D - 40, 72, 8, 3, '#c9975a'); if (!b.n && !wet) strip(x, D - 108, 0);
    label(c, molar(b.c), X, D + 24, 120); line(c, [[X - R, top + 14], [X - R - 16, top + 26]], '#c4126a', 1.6); label(c, b.start.toFixed(2) + ' g', X - R - 34, top + 38, 84);
  }
  function cupBench(c, g, b) {
    const D = g.desk, x = g.a + 6, k = 4.6, lvl = K.shown(b, b.busy ? b.q : 0), floor = D - 46, Y = v => floor - v * k, inside = b.secret ? 'rgba(226,214,150,.8)' : b.type === 'water' ? 'rgba(150,205,224,.8)' : 'rgba(226,214,150,.8)', out = b.secret ? 'rgba(170,205,205,.55)' : b.type === 'water' ? 'rgba(226,214,150,.6)' : WATER; card(c, x - 108, D - 232, 216, 230);
    // dish, then the potato, cut open to show the hole
    c.save(); c.beginPath(); c.roundRect(x - 98, D - 58, 196, 54, [2, 2, 12, 12]); c.clip(); c.fillStyle = out; c.fillRect(x - 98, D - 44, 196, 42); c.restore();
    const flesh = b.type === 'boiled' && !b.secret ? '#efd98a' : '#f6ebbd'; c.beginPath(); c.moveTo(x - 70, D - 152); c.bezierCurveTo(x - 92, D - 100, x - 78, D - 30, x - 52, D - 12); c.lineTo(x + 52, D - 12); c.bezierCurveTo(x + 78, D - 30, x + 92, D - 100, x + 70, D - 152); c.closePath(); c.fillStyle = lin(c, x - 80, 0, x + 80, 0, [shade(flesh, -0.1), flesh, shade(flesh, -0.06)]); c.fill(); c.strokeStyle = '#9a6f35'; c.lineWidth = 3.5; c.stroke();
    for (let i = 0; i < 26; i++) { const s = SPOT[i * 4 + 1], X = x + (s.u > 0 ? 34 + s.u * 30 : -34 + s.u * 30); disc(c, X, D - 24 - s.v * 112, 1.2, 'rgba(150,120,50,.4)'); }
    c.fillStyle = '#fffbe8'; c.fillRect(x - 27, D - 153, 54, 153 - 46); c.fillStyle = inside; c.fillRect(x - 27, Y(lvl), 54, floor - Y(lvl)); c.strokeStyle = 'rgba(150,120,50,.8)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 27, D - 153); c.lineTo(x - 27, floor); c.lineTo(x + 27, floor); c.lineTo(x + 27, D - 153); c.stroke(); line(c, [[x - 27, Y(lvl)], [x + 27, Y(lvl)]], '#2b7fa6', 2);
    // the pin at the first level, and a strip of scale
    box(c, x + 8, D - 172, 17, 126, 2, '#fffdf6'); for (let v = 0; v <= 26; v++) line(c, [[x + 8, Y(v)], [x + (v % 5 ? 13 : 18), Y(v)]], '#10282f', v % 5 ? 0.9 : 1.6); line(c, [[x - 66, Y(b.pin)], [x - 20, Y(b.pin)]], '#8a99a0', 2.4); disc(c, x - 66, Y(b.pin), 5, '#c4126a');
    c.strokeStyle = '#6f939d'; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 100, D - 60); c.lineTo(x - 100, D - 14); c.quadraticCurveTo(x - 100, D - 3, x - 89, D - 3); c.lineTo(x + 89, D - 3); c.quadraticCurveTo(x + 100, D - 3, x + 100, D - 14); c.lineTo(x + 100, D - 60); c.stroke();
    lens(c, g.lens[0] + 8, g.lens[1] - 4, 62, { at: lvl, u: 14, paint: (X, Y1, r) => { box(c, X - r, Y1, 2 * r, r, 0, inside); line(c, [[X - r, Y1], [X + r, Y1]], '#2b7fa6', 2.4); } }, [x + 25, Y(lvl)]); if (b.name) label(c, b.name, x, D + 24, 60);
  }

  // ---------- a twig in red dye ----------
  function leafShape(c, len, col, vein) { c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(len * 0.3, -len * 0.34, len * 0.8, -len * 0.24, len, 0); c.bezierCurveTo(len * 0.8, len * 0.24, len * 0.3, len * 0.34, 0, 0); c.fillStyle = col; c.fill(); c.save(); c.clip(); line(c, [[0, 0], [len * 0.94, 0]], vein, 1.8); for (let i = 1; i < 5; i++) { const X = len * 0.19 * i; line(c, [[X, 0], [X + len * 0.14, -len * 0.15]], vein, 1); line(c, [[X, 0], [X + len * 0.14, len * 0.15]], vein, 1); } c.restore(); }
  function stemBench(c, g, b) {
    const D = g.desk, x = g.a - 2, q = b.n ? 1 : b.busy ? b.q : 0, late = { section: 0, leaves: 1, bark: 2 }[b.look], cutWood = b.twig === 'wood', flow = !cutWood, wilt = cutWood ? (late ? q : 0.25 * q) : 0, dead = cutWood && late === 2 ? q : 0, bulge = b.twig === 'ring' && late === 2 ? q : 0, top = D - 262, band = D - 158, red = flow && late < 2 ? q : 0;
    card(c, x - 104, D - 300, 208, 298); if (late < 2) beaker(c, x, D - 4, 84, 92, 66, rgba(DYE, 0.62), () => {});
    // leaves behind the stem, then the stem
    const green = mix(mix('#4f9a3f', '#8a8a3c', wilt * 0.7), '#8a6a3a', dead), vein = mix(mix('#bfe0a0', '#8a8a5c', wilt), DYE, late || q === 1 ? red * 0.75 : red * 0.3); [[-1, top + 66, 62], [1, top + 44, 66], [-1, top + 20, 58], [1, top + 6, 50]].forEach(([s, y, len], i) => { c.save(); c.translate(x + s * 5, y); c.rotate(s > 0 ? -0.5 + wilt * 1.55 + i * 0.06 : Math.PI + 0.5 - wilt * 1.55 - i * 0.05); leafShape(c, len * (1 - 0.15 * dead), i % 2 ? green : shade(green, 0.08), vein); c.restore(); });
    const barkCol = mix('#7a8a3f', '#7a5a34', 0.35 + 0.4 * dead); box(c, x - 7, top + 4, 14, D - 26 - top, 5, lin(c, x - 7, 0, x + 7, 0, [shade(barkCol, -0.25), shade(barkCol, 0.2), shade(barkCol, -0.2)])); if (bulge) oval(c, x, band - 16, 7 + 8 * bulge, 9 + 3 * bulge, lin(c, x - 14, 0, x + 14, 0, [shade(barkCol, -0.2), shade(barkCol, 0.25), shade(barkCol, -0.15)]));
    if (late === 2) { oval(c, x + 4, D - 2, 46, 6, 'rgba(0,0,0,.28)'); oval(c, x, D - 74, 43, 9, '#4a3018'); poly(c, [[x - 42, D - 70], [x + 42, D - 70], [x + 32, D - 3], [x - 32, D - 3]], lin(c, x - 42, 0, x + 42, 0, ['#8c3a1b', '#d9743f', '#a4491f'])); box(c, x - 47, D - 80, 94, 15, 3, lin(c, x - 47, 0, x + 47, 0, ['#9c4522', '#e58a55', '#ad5026'])); }
    if (b.secret) { box(c, x - 13, band - 11, 26, 34, 4, lin(c, x - 13, 0, x + 13, 0, ['#d8d2c2', '#ffffff', '#cfc8b6'])); for (let i = 0; i < 4; i++) line(c, [[x - 13, band - 4 + i * 8], [x + 13, band - 8 + i * 8]], 'rgba(130,120,96,.55)', 1.2); }
    else if (b.twig === 'ring') { box(c, x - 7.5, band - 8, 15, 26, 0, '#f6ebd2'); box(c, x - 4.5, band - 8, 9, 26, 1, lin(c, x - 5, 0, x + 5, 0, ['#dcc79a', '#fdf4dc', '#d2bb8a'])); } else if (cutWood) { box(c, x - 4, band - 8, 8, 26, 2, '#2b2417'); line(c, [[x - 6, band - 8], [x - 6, band + 18]], barkCol, 2.6); line(c, [[x + 6, band - 8], [x + 6, band + 18]], barkCol, 2.6); }
    const L = [g.lens[0] + 2, g.lens[1] + 10], R = 74, from = b.look === 'section' ? [x, band - 34] : b.look === 'leaves' ? [x + 44, top + 24] : [x, band + 4];
    look(c, L[0], L[1], R, from, () => {
      const [X, Y] = L;
      if (b.look === 'section') {   // across the stem, above the cut
        disc(c, X, Y, 60, '#6f7f38'); disc(c, X, Y, 54, '#b9cf86'); disc(c, X, Y, 46, '#dfe9b4'); disc(c, X, Y, 42, mix('#efdcae', DYE, 0.85 * red)); disc(c, X, Y, 15, '#fbf6e6'); for (let i = 0; i < 46; i++) { const a = i * TAU / 46; line(c, [[X + Math.cos(a) * 17, Y + Math.sin(a) * 17], [X + Math.cos(a) * 41, Y + Math.sin(a) * 41]], red > 0.4 ? 'rgba(120,10,30,.35)' : 'rgba(160,120,60,.35)', 1); } for (let i = 0; i < 90; i++) { const s = SPOT[i], a = s.p, r = 19 + s.r * 20; disc(c, X + Math.cos(a) * r, Y + Math.sin(a) * r, 1.7, red > 0.4 ? '#7c0c22' : '#b08c4c'); }
      } else if (b.look === 'leaves') { c.save(); c.translate(X - 52, Y + 4 - wilt * 30); c.rotate(wilt * 0.75); leafShape(c, 112, green, vein); c.restore(); if (wilt > 0.6) line(c, [[X - 30, Y + 18], [X - 2, Y + 34]], 'rgba(90,80,30,.6)', 2); }
      else {   // the bark at the cut, from the side
        const w = 21, col = barkCol, edge = [shade(col, -0.25), shade(col, 0.22), shade(col, -0.2)]; box(c, X - w, Y - 80, 2 * w, 160, 0, lin(c, X - w, 0, X + w, 0, edge)); if (bulge) oval(c, X, Y - 38, w + 17 * bulge, 19, lin(c, X - 38, 0, X + 38, 0, edge)); for (let i = 0; i < 14; i++) { const s = SPOT[i * 6 + 5]; line(c, [[X + s.u * 17, Y - 70 + s.v * 140], [X + s.u * 17 + 3, Y - 64 + s.v * 140]], dead > 0.5 ? 'rgba(50,30,10,.6)' : 'rgba(60,60,20,.4)', 1.4); }
        if (b.secret) { box(c, X - w - 9, Y - 20, 2 * w + 18, 52, 5, lin(c, X - 32, 0, X + 32, 0, ['#d8d2c2', '#ffffff', '#cfc8b6'])); for (let i = 0; i < 5; i++) line(c, [[X - w - 9, Y - 10 + i * 10], [X + w + 9, Y - 15 + i * 10]], 'rgba(130,120,96,.55)', 1.4); }
        else if (b.twig === 'ring') box(c, X - w + 6, Y - 18, 2 * w - 12, 46, 0, lin(c, X - 16, 0, X + 16, 0, ['#dcc79a', '#fdf4dc', '#d2bb8a'])); else if (cutWood) box(c, X - w + 6, Y - 18, 2 * w - 12, 46, 3, '#2b2417');
      }
    });
    if (b.name) label(c, b.name, x, D + 24, 60);
  }

  const BENCH = { cube: cubeBench, race: raceBench, bag: bagBench, pores: poresBench, strip: stripBench, cup: cupBench, stem: stemBench };
  const api = { TALL, WIDE, room, pill, bench: (c, g, b, time) => BENCH[b.kind](c, g, b, time) };
  root.OsmosisDraw = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
