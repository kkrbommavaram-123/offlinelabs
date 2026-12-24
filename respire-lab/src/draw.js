/* Pictures of the six benches. Knows nothing about words: it is given what stands on the bench (b), how far the waiting has gone (b.q, 0 to 1) and whether it is going on (b.busy).
   b.secret: in Practical Mode a sleeve or a letter hides what the student has to find out.
   Sizes are in scene units: 390 x 464 on a phone and 650 x 440 on a wide screen. Only formulas, letters and numbers are written on the canvas. */
(function (root) {
  const K = root.RespireKernel || require('./kernel.js');
  const TAU = Math.PI * 2, NUM = '"OL Barlow", "Segoe UI", Roboto, sans-serif';
  const TALL = { w: 390, h: 464, desk: 402, mid: 195, a: 112, b: 288, lens: [304, 170] }, WIDE = { w: 650, h: 440, desk: 376, mid: 325, a: 226, b: 440, lens: [484, 160] };
  const INK = '#1b1f48', TINT = { yellow: '#f0c028', orange: '#ec8a34', red: '#d8433c', magenta: '#b8347e', purple: '#7a3aa0' };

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
    c.fillStyle = lin(c, 0, 0, 0, dado, ['#f3f3e0', '#e4ebcf']); c.fillRect(0, 0, w, dado);
    c.fillStyle = lin(c, 0, dado, 0, D, ['#e3a45c', '#d08c43']); c.fillRect(0, dado, w, D - dado); c.fillStyle = '#0f5c6b'; c.fillRect(0, dado - 7, w, 7); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(0, dado - 7, w, 1.5);
    c.save(); c.globalAlpha = 0.5; poly(c, [[w * 0.56, 0], [w, 0], [w, D * 0.6], [w * 0.7, D]], 'rgba(255,250,224,.8)'); c.restore();
    const y = 60, S = i => w * (wide ? [0.07, 0.16, 0.27, 0.66, 0.76, 0.86] : [0.09, 0.24, 0.41, 0.66, 0.79, 0.91])[i];
    const pot = (x, k) => { oval(c, x + 2, y, 17, 3, 'rgba(70,34,8,.25)'); poly(c, [[x - 12, y - 18], [x + 12, y - 18], [x + 9, y], [x - 9, y]], lin(c, x - 12, 0, x + 12, 0, ['#8c3a1b', '#d9743f', '#a4491f'])); box(c, x - 14, y - 22, 28, 6, 2, '#b4552a'); for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.36; c.save(); c.translate(x, y - 21); c.rotate(a); oval(c, 13 * k, 0, 12 * k, 4.2 * k, i % 2 ? '#3f8a3a' : '#5fa84a'); c.restore(); } };
    const jar = x => { oval(c, x + 2, y, 15, 3, 'rgba(70,34,8,.25)'); box(c, x - 14, y - 34, 28, 34, 5, 'rgba(232,243,245,.95)'); for (let i = 0; i < 26; i++) { const s = SPOT[i * 3 + 40]; oval(c, x + s.u * 10, y - 4 - s.v * 18, 3, 2.4, i % 3 ? '#b98a45' : '#d6ad6a'); } box(c, x - 15, y - 40, 30, 8, 2, '#7a5a34'); };
    pot(S(0), 1); jar(S(1)); pot(S(3), 0.9);
    [['#c98f2e', S(2)], ['#4f9a3f', S(4)], ['#d0305c', S(5)]].forEach(([col, x]) => { oval(c, x + 2, y, 13, 3, 'rgba(70,34,8,.25)'); box(c, x - 11, y - 28, 22, 28, 4, 'rgba(232,243,245,.95)'); box(c, x - 9, y - 19, 18, 17, 3, col); box(c, x - 5, y - 38, 10, 11, 2, 'rgba(214,232,236,.95)'); box(c, x - 6, y - 43, 12, 7, 2, '#7a5a34'); });
    box(c, 0, y, w, 8, 0, lin(c, 0, y, 0, y + 8, ['#7d5a3a', '#573a20'])); c.fillStyle = 'rgba(40,40,20,.14)'; c.fillRect(0, y + 8, w, 7);
    c.fillStyle = lin(c, 0, D - 30, 0, D, ['rgba(70,40,10,0)', 'rgba(70,40,10,.25)']); c.fillRect(0, D - 30, w, 30);
    c.fillStyle = lin(c, 0, D, 0, h, ['#31545c', '#1d383f']); c.fillRect(0, D, w, h - D); c.fillStyle = '#7fa3a9'; c.fillRect(0, D, w, 2.5); c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(0, D + 2.5, w, 3);
  }
  const card = (c, x, y, w, h, dark) => { box(c, x + 4, y + 5, w, h, 4, 'rgba(12,44,46,.24)'); box(c, x, y, w, h, 4, lin(c, 0, y, 0, y + h, dark ? ['#1d3a44', '#142a32'] : ['#ffffff', '#f6f6ee'])); };   // dark: behind what is white
  function label(c, s, x, y, max) { if (!s) return; let z = 16; c.font = '600 ' + z + 'px ' + NUM; while (c.measureText(s).width > (max || 130) - 14 && z > 10) c.font = '600 ' + --z + 'px ' + NUM; const w = c.measureText(s).width + 16; box(c, x - w / 2 + 1, y - 10, w, 23, 4, 'rgba(60,30,6,.3)'); box(c, x - w / 2, y - 12, w, 23, 4, '#fffdf2'); text(c, s, x, y, z, '#10282f'); }
  function pill(c, x, y, s) {   // a small clock and the time that has passed
    c.font = '600 16px ' + NUM; const w = c.measureText(s).width + 42; box(c, x - w / 2, y - 15, w, 30, 15, '#083f4b'); disc(c, x - w / 2 + 16, y, 9, '#fffdf2'); line(c, [[x - w / 2 + 16, y - 6], [x - w / 2 + 16, y], [x - w / 2 + 20, y + 3]], '#c4126a', 2); text(c, s, x + 12, y + 0.5, 16, '#fff');
  }

  // ---------- instruments and glass ----------
  // A lens on a scale. unit: what it counts;  at: the reading in the middle;  u: how many units one mm is wide;  flat: the scale runs from left to right;  paint: what lies beside the scale
  function lens(c, x, y, r, o, from) {
    c.strokeStyle = 'rgba(16,40,47,.45)'; c.lineWidth = 2; c.setLineDash([5, 5]); c.beginPath(); c.moveTo(x, y); c.lineTo(from[0], from[1]); c.stroke(); c.setLineDash([]); disc(c, from[0], from[1], 4, '#c4126a');
    disc(c, x + 3, y + 5, r + 5, 'rgba(12,44,46,.25)'); c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); c.fillStyle = '#fffdf6'; c.fillRect(x - r, y - r, 2 * r, 2 * r); if (o.paint) o.paint(x, y, r, o.u);
    for (let v = Math.max(0, Math.floor(o.at - r / o.u) - 1); v <= o.at + r / o.u + 1; v++) {
      const d = (v - o.at) * o.u, big = v % 5 === 0;
      if (o.flat) { line(c, [[x + d, y + 6], [x + d, y + (big ? 27 : 20)]], '#10282f', big ? 2 : 1.4); if (big || o.u > 20) text(c, String(v), x + d, y + 38, big ? 18 : 14, '#10282f'); }
      else { const X = x - r * 0.3; line(c, [[X, y - d], [X + (big ? 24 : 14), y - d]], '#10282f', big ? 2 : 1.4); if (big && Math.abs(d) < r - 16) text(c, String(v), X + 28, y - d + 0.5, 18, '#10282f', 'left'); }
    }
    c.restore(); rim(c, x, y, r); label(c, o.unit || 'mm', x, y + r + 6, 60);
  }
  function rim(c, x, y, r) { c.strokeStyle = '#0f5c6b'; c.lineWidth = 5; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1.4; c.beginPath(); c.arc(x, y, r - 3, 0, TAU); c.stroke(); }
  // A round picture that shows a small place larger
  function look(c, x, y, r, from, paint) { c.strokeStyle = 'rgba(16,40,47,.45)'; c.lineWidth = 2; c.setLineDash([5, 5]); c.beginPath(); c.moveTo(x, y); c.lineTo(from[0], from[1]); c.stroke(); c.setLineDash([]); disc(c, x + 3, y + 5, r + 5, 'rgba(12,44,46,.25)'); c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); c.fillStyle = '#eef4e6'; c.fillRect(x - r, y - r, 2 * r, 2 * r); paint(); c.restore(); rim(c, x, y, r); }
  function beaker(c, x, base, w, h, level, fill, inside) {   // level: height of the liquid
    oval(c, x + 4, base + 1, w * 0.55, 6, 'rgba(0,0,0,.28)'); const wall = () => { c.beginPath(); c.moveTo(x - w / 2, base - h); c.lineTo(x - w / 2, base - 10); c.quadraticCurveTo(x - w / 2, base, x - w / 2 + 10, base); c.lineTo(x + w / 2 - 10, base); c.quadraticCurveTo(x + w / 2, base, x + w / 2, base - 10); c.lineTo(x + w / 2, base - h); };
    c.save(); wall(); c.closePath(); c.clip(); c.fillStyle = 'rgba(240,248,250,.45)'; c.fillRect(x - w / 2, base - h, w, h); if (inside) inside(); c.fillStyle = fill; c.fillRect(x - w / 2, base - level, w, level); c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(x - w / 2, base - level, w, 2); c.restore();
    c.strokeStyle = '#6f939d'; c.lineWidth = 3; wall(); c.stroke(); box(c, x - w / 2 + 7, base - h + 12, 4, h - 34, 2, 'rgba(255,255,255,.6)');
  }

  function leafShape(c, len, col, vein) { c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(len * 0.3, -len * 0.34, len * 0.8, -len * 0.24, len, 0); c.bezierCurveTo(len * 0.8, len * 0.24, len * 0.3, len * 0.34, 0, 0); c.fillStyle = col; c.fill(); c.save(); c.clip(); line(c, [[0, 0], [len * 0.94, 0]], vein, 1.8); for (let i = 1; i < 5; i++) { const X = len * 0.19 * i; line(c, [[X, 0], [X + len * 0.14, -len * 0.15]], vein, 1); line(c, [[X, 0], [X + len * 0.14, len * 0.15]], vein, 1); } c.restore(); }

  // ---------- parts that several benches use ----------
  function lamp(c, x, y, on, s = 1) {   // a desk lamp that shines to the right (s 1) or to the left (s -1); x and y: its bulb
    if (on) { c.save(); c.globalCompositeOperation = 'lighter'; poly(c, [[x + 6 * s, y - 16], [x + 150 * s, y - 74], [x + 150 * s, y + 74], [x + 6 * s, y + 16]], lin(c, x, 0, x + 150 * s, 0, ['rgba(255,236,150,.5)', 'rgba(255,236,150,0)'])); c.restore(); }
    line(c, [[x - 20 * s, y + 4], [x - 24 * s, y + 50]], '#5f7177', 5); box(c, x - 24 * s - 17, y + 48, 34, 8, 3, '#40545b'); poly(c, [[x - 24 * s, y - 9], [x + 8 * s, y - 20], [x + 8 * s, y + 20], [x - 24 * s, y + 9]], lin(c, 0, y - 20, 0, y + 20, ['#e8604a', '#b03826'])); oval(c, x + 8 * s, y, 5, 20, on ? '#fff3b8' : '#d9d4bd');
  }
  function thermometer(c, x, top, base, t, tag) { const h = base - top; box(c, x - 4.5, top, 9, h, 4, 'rgba(238,247,249,.95)'); c.strokeStyle = 'rgba(92,128,138,.8)'; c.lineWidth = 1.2; c.strokeRect(x - 4.5, top, 9, h); const m = 24 + Math.min(1, t / 70) * (h - 44); box(c, x - 1.5, base - m, 3, m - 4, 1, '#d1232a'); disc(c, x, base - 6, 6.5, '#d1232a'); if (tag) label(c, tag, x, top - 13, 80); }
  function flask(c, x, base, w, h, inside) {   // a conical flask with a stopper
    const n = 13, wall = () => { c.beginPath(); c.moveTo(x - n, base - h); c.lineTo(x - n, base - h * 0.68); c.lineTo(x - w / 2, base - 10); c.quadraticCurveTo(x - w / 2, base, x - w / 2 + 12, base); c.lineTo(x + w / 2 - 12, base); c.quadraticCurveTo(x + w / 2, base, x + w / 2, base - 10); c.lineTo(x + n, base - h * 0.68); c.lineTo(x + n, base - h); };
    oval(c, x + 4, base + 1, w * 0.52, 6, 'rgba(0,0,0,.25)'); c.save(); wall(); c.closePath(); c.clip(); c.fillStyle = 'rgba(240,248,250,.5)'; c.fillRect(x - w / 2, base - h, w, h); if (inside) inside(); c.restore(); c.strokeStyle = '#6f939d'; c.lineWidth = 3; wall(); c.stroke(); poly(c, [[x - n - 3, base - h - 9], [x + n + 3, base - h - 9], [x + n - 1, base - h + 10], [x - n + 1, base - h + 10]], '#8a5a34');
  }
  // Seeds in a heap: with roots when they live, plain when they are boiled, with grey fluff when mould has grown on them
  function heap(c, x, base, w, h, how, q = 1) {
    for (let i = 0; i < 46; i++) { const s = SPOT[i * 4 + 2], v = s.v, X = x + s.u * w / 2 * (1 - 0.35 * v), Y = base - 5 - v * h; if (how === 'live') { c.strokeStyle = '#f4efd8'; c.lineWidth = 2.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(X, Y); c.quadraticCurveTo(X + 6 * s.u + 3, Y + 3, X + 4 + 6 * s.u, Y + 5 + 6 * s.r * q); c.stroke(); c.lineCap = 'butt'; } oval(c, X, Y, 6, 4.6, how === 'live' ? (i % 3 ? '#c39a4e' : '#dcb673') : i % 3 ? '#a98a55' : '#bb9c68'); }
    if (how === 'mould') for (let i = 0; i < 60 * q; i++) { const s = SPOT[i * 3 + 60], X = x + s.u * w / 2 * (1 - 0.3 * s.v), Y = base - 6 - s.v * (h + 4); c.strokeStyle = 'rgba(236,240,240,.75)'; c.lineWidth = 1; c.beginPath(); c.arc(X, Y, 3 + 3 * s.r, 0, TAU); c.stroke(); }
  }
  function sleeve(c, x, y, w, h) { box(c, x - w / 2, y, w, h, 4, lin(c, x - w / 2, 0, x + w / 2, 0, ['#c9b184', '#efdcb2', '#bfa574'])); for (let i = 1; i < 4; i++) line(c, [[x - w / 2, y + h * i / 4], [x + w / 2, y + h * i / 4]], 'rgba(120,90,40,.25)', 1); }   // paper around a flask

  // ---------- starch in a leaf ----------
  // A leaf that is green in the middle and white at the edge. mid, edge, vein: colours
  function variegated(c, len, mid, edge, vein) { leafShape(c, len, edge, 'rgba(0,0,0,0)'); c.save(); c.translate(len * 0.09, 0); c.scale(1, 0.66); leafShape(c, len * 0.8, mid, vein); c.restore(); c.strokeStyle = 'rgba(90,90,50,.45)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(len * 0.3, -len * 0.34, len * 0.8, -len * 0.24, len, 0); c.bezierCurveTo(len * 0.8, len * 0.24, len * 0.3, len * 0.34, 0, 0); c.stroke(); }
  const GREENLEAF = '#4f9a3f', WHITELEAF = '#f4f0d6', BROWN = '#d8ab5a';
  function leafBench(c, g, b) {
    const D = g.desk, x = g.a - 6, q = b.n ? 1 : b.busy ? b.q : 0, on = b.light === 'on', bare = step(q, 0.45, 0.68), stain = step(q, 0.74, 1), sweet = on && b.air === 'air'; card(c, x - 100, D - 296, 200, 294, !on);
    const mid = mix(mix(GREENLEAF, '#efe7bd', bare), sweet ? INK : BROWN, stain), edge = mix(mix(WHITELEAF, '#f3ecca', bare), BROWN, stain), vein = mix('#bfe0a0', sweet ? '#3a3f70' : '#b98a3c', Math.max(bare * 0.6, stain));
    if (on) poly(c, [[x - 18, D - 284], [x + 18, D - 284], [x + 96, D - 60], [x - 96, D - 60]], lin(c, 0, D - 284, 0, D - 60, ['rgba(255,226,120,.75)', 'rgba(255,236,150,0)']));
    // the plant in its pot. One leaf is in a flask of its own.
    oval(c, x - 26, D - 2, 44, 6, 'rgba(0,0,0,.28)'); line(c, [[x - 28, D - 70], [x - 26, D - 150], [x - 30, D - 220]], '#5d7a35', 6); [[-1, 196, 46], [1, 214, 42], [-1, 150, 50], [1, 116, 46]].forEach(([s, dy, len]) => { c.save(); c.translate(x - 28, D - dy); c.rotate(s > 0 ? -0.5 : Math.PI + 0.5); variegated(c, len, on ? GREENLEAF : shade(GREENLEAF, -0.35), on ? WHITELEAF : '#b9b8a4', '#bfe0a0'); c.restore(); });
    oval(c, x - 26, D - 74, 38, 8, '#4a3018'); poly(c, [[x - 64, D - 70], [x + 12, D - 70], [x + 3, D - 3], [x - 55, D - 3]], lin(c, x - 64, 0, x + 12, 0, ['#8c3a1b', '#d9743f', '#a4491f'])); box(c, x - 69, D - 80, 86, 14, 3, lin(c, x - 69, 0, x + 17, 0, ['#9c4522', '#e58a55', '#ad5026']));
    const fx = x + 52, fy = D - 158; line(c, [[x - 28, D - 160], [fx - 26, fy + 2]], '#5d7a35', 4); if (q < 0.45) { c.save(); c.translate(fx - 28, fy + 2); c.rotate(-0.05); variegated(c, 58, on ? GREENLEAF : shade(GREENLEAF, -0.35), on ? WHITELEAF : '#b9b8a4', '#bfe0a0'); c.restore(); }
    c.strokeStyle = '#7fa6b0'; c.lineWidth = 2.6; c.beginPath(); c.arc(fx, fy, 38, 0, TAU); c.fillStyle = 'rgba(230,246,250,.2)'; c.fill(); c.stroke(); box(c, fx - 45, fy - 9, 12, 22, 3, '#f0ead6');
    if (b.air === 'none') { c.save(); c.beginPath(); c.arc(fx, fy, 36, 0, TAU); c.clip(); box(c, fx - 40, fy + 22, 80, 30, 0, 'rgba(232,236,240,.95)'); c.restore(); label(c, 'KOH', fx + 4, fy + 52, 60); } else label(c, 'CO₂', fx + 4, fy + 52, 60);
    poly(c, [[x - 12, D - 306], [x + 12, D - 306], [x + 24, D - 284], [x - 24, D - 284]], lin(c, x - 24, 0, x + 24, 0, ['#b03826', '#e8604a'])); oval(c, x, D - 284, 24, 4, on ? '#fff3b8' : '#8d8a7a');
    // the leaf on a white tile
    const X = g.b + 6; box(c, X - 74, D - 92, 152, 88, 5, 'rgba(12,44,46,.25)'); box(c, X - 78, D - 98, 152, 88, 5, lin(c, 0, D - 98, 0, D - 10, ['#ffffff', '#e9eef0'])); if (q >= 0.45) { c.save(); c.translate(X - 62, D - 54); variegated(c, 122, mid, edge, vein); c.restore(); }
    if (b.busy && q > 0.45 && q < 0.72) for (let i = 0; i < 9; i++) { const s = SPOT[i * 3 + 9], p = (q * 14 + s.v) % 1; disc(c, X - 2 + s.u * 52, D - 66 - p * 46, 5 + p * 9, 'rgba(255,255,255,' + (0.6 * (1 - p)).toFixed(2) + ')'); }   // steam: hot water and hot ethanol
    const L = [g.lens[0] + 4, g.lens[1] + 4], spot = b.part === 'green' ? [X - 6, D - 54] : [X + 14, D - 81]; look(c, L[0], L[1], 64, q >= 0.45 ? spot : [fx, fy], () => {
      const early = q < 0.45, m = early ? (on ? GREENLEAF : shade(GREENLEAF, -0.35)) : mid, w = early ? (on ? WHITELEAF : '#b9b8a4') : edge, v = early ? '#bfe0a0' : vein; box(c, L[0] - 70, L[1] - 70, 140, 140, 0, b.part === 'green' ? m : w);
      if (b.part === 'green') { line(c, [[L[0] - 70, L[1] + 22], [L[0] + 70, L[1] - 10]], v, 5); [-40, -8, 26].forEach(k => { line(c, [[L[0] + k, L[1] + 14 - (k + 40) * 0.2], [L[0] + k + 34, L[1] - 60]], v, 2.4); line(c, [[L[0] + k, L[1] + 14 - (k + 40) * 0.2], [L[0] + k + 34, L[1] + 66]], v, 2.4); }); }
      else { c.fillStyle = m; c.beginPath(); c.moveTo(L[0] - 70, L[1] + 34); c.quadraticCurveTo(L[0], L[1] + 26, L[0] + 70, L[1] + 50); c.lineTo(L[0] + 70, L[1] + 70); c.lineTo(L[0] - 70, L[1] + 70); c.fill(); }
      for (let i = 0; i < 60; i++) { const s = SPOT[i * 2 + 1]; disc(c, L[0] + s.u * 66, L[1] - 66 + s.v * 132, 1.1, 'rgba(255,255,255,.16)'); }
    });
  }

  // ---------- gas from a water plant ----------
  function weed(c, x, base, h, time) { for (let k = -1; k <= 1; k++) { c.strokeStyle = '#3f7d38'; c.lineWidth = 3; c.beginPath(); c.moveTo(x + k * 9, base); c.quadraticCurveTo(x + k * 16, base - h * 0.5, x + k * 8, base - h * (k ? 0.82 : 1)); c.stroke(); for (let i = 1; i < 9; i++) { const u = i / 9, X = x + k * 9 + k * 14 * u * (1 - u) * 2 - k * u, Y = base - h * (k ? 0.82 : 1) * u; [-1, 1].forEach(s => { c.save(); c.translate(X, Y); c.rotate(-Math.PI / 2 + s * 1.05 + Math.sin(time + i) * 0.04); oval(c, 7, 0, 7.5, 2.5, i % 2 ? '#5fa84a' : '#4b9440'); c.restore(); }); } } }
  function ruler(c, x0, y, k, n, big, small = 1) { box(c, x0 - 7, y, n * k + 14, 36, 3, lin(c, 0, y, 0, y + 36, ['#ffe9a8', '#e9c765'])); for (let v = 0; v <= n + 1e-9; v += small) { const l = v % big === 0; line(c, [[x0 + v * k, y + 1], [x0 + v * k, y + (l ? 15 : 9)]], '#4a3205', l ? 1.6 : 0.9); if (l) text(c, String(v), x0 + v * k, y + 25, 14, '#4a3205'); } }
  function warmBench(c, g, b, time) {
    const D = g.desk, x = g.a - 2, v = K.shown(b, b.busy ? b.q : 0), k = 2.75, x0 = g.w > 500 ? 60 : 24, y = D - 296, end = x0 + v * k; card(c, x - 100, D - 236, 212, 234);
    // the narrow tube lies on a ruler and is joined to the funnel over the plant
    ruler(c, x0, y + 9, k, 70, 10, 2); box(c, x0 - 4, y - 5, 70 * k + 12, 11, 5, 'rgba(236,246,248,.95)'); c.strokeStyle = 'rgba(92,128,138,.9)'; c.lineWidth = 1.5; c.strokeRect(x0 - 4, y - 5, 70 * k + 12, 11); box(c, end, y - 2.5, x0 + 70 * k + 8 - end, 6, 2, '#5aa8c8'); if (v > 0) box(c, x0, y - 2.5, v * k, 6, 2, '#ffffff');
    line(c, [[x + 24, y + 1], [x + 24, y + 60]], 'rgba(120,150,158,.0)', 1); beaker(c, x + 6, D - 4, 176, 172, 148, 'rgba(150,205,224,.38)', () => { weed(c, x - 14, D - 14, 78, b.busy ? time : 0); if (b.busy && v > 0) for (let i = 0; i < 10; i++) { const s = SPOT[i * 4 + 5], p = (time * (0.3 + v / 60) + s.v) % 1; disc(c, x - 14 + s.u * 8 * (1 - p), D - 70 - p * 74, 2.2, 'rgba(255,255,255,.95)'); } });
    c.strokeStyle = 'rgba(92,128,138,.9)'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(x - 62, D - 40); c.lineTo(x - 19, D - 118); c.lineTo(x - 19, y + 60); c.moveTo(x + 34, D - 40); c.lineTo(x - 9, D - 118); c.lineTo(x - 9, y + 60); c.stroke(); box(c, x - 21, y + 46, 14, 16, 2, '#b5763a');
    thermometer(c, x + 68, D - 210, D - 18, b.t, ''); label(c, b.t + ' °C', x + 68, D - 224, 76); lamp(c, g.b + 40, D - 104, true, -1);
    lens(c, g.lens[0] + 6, g.lens[1] - 6, 62, { at: v, u: 13, flat: true, paint: (X, Y, r, u) => { box(c, X - r, Y - r, 2 * r, r + 4, 0, '#eef6f8'); box(c, X - r, Y - 26, 2 * r, 22, 0, '#5aa8c8'); box(c, X - Math.min(r, v * u), Y - 26, Math.min(r, v * u), 22, 0, '#ffffff'); line(c, [[X - r, Y - 27], [X + r, Y - 27]], 'rgba(92,128,138,.9)', 2); line(c, [[X - r, Y - 3], [X + r, Y - 3]], 'rgba(92,128,138,.9)', 2); box(c, X - r, Y + 4, 2 * r, r, 0, '#ffe9a8'); } }, [end, y + 8]);
  }

  // ---------- the indicator ----------
  function snail(c, x, y, s) { oval(c, x, y, 11 * s, 3.4 * s, '#b58f5a'); disc(c, x - 1 * s, y - 7 * s, 7.5 * s, '#8a5a34'); c.strokeStyle = '#e2bf8a'; c.lineWidth = 1.6 * s; c.beginPath(); for (let i = 0; i < 26; i++) { const a = i * 0.45, r = 6.2 * s * (1 - i / 30); c.lineTo(x - s + Math.cos(a) * r, y - 7 * s + Math.sin(a) * r); } c.stroke(); line(c, [[x + 8 * s, y - 1 * s], [x + 12 * s, y - 7 * s]], '#b58f5a', 1.8 * s); }
  function tubeBench(c, g, b, time) {
    const D = g.desk, x0 = g.w > 500 ? 74 : 48, k = (g.w - x0 - 44) / 80, q = b.n ? 1 : b.busy ? b.q : 0, dark = !b.d, X = dark ? x0 + 74 * k : x0 + b.d * k, now = mix(TINT.red, TINT[K.colour({ ...b, n: 1 })], step(q, 0.05, 1)); lamp(c, x0 - 10, D - 62, !dark);
    ruler(c, x0, D + 14, k, 80, 10, 5); text(c, 'cm', x0 + 80 * k + 18, D + 30, 14, '#ffe9a8', 'left'); oval(c, X + 3, D - 2, 24, 5, 'rgba(0,0,0,.28)');
    const glass = (cx, base, s) => { const w = 22 * s, h = 96 * s; box(c, cx - w / 2, base - h, w, h, 11 * s, 'rgba(240,248,250,.85)'); c.save(); c.beginPath(); c.roundRect(cx - w / 2 + 1.5 * s, base - h + 2, w - 3 * s, h - 3.5 * s, 10 * s); c.clip(); c.fillStyle = now; c.fillRect(cx - w, base - h + 20 * s, 2 * w, h); if (b.what === 'plant') { c.save(); c.translate(cx, base - 6 * s); c.scale(0.36 * s, 0.72 * s); weed(c, 0, 0, 92, b.busy && !dark ? time : 0); c.restore(); } if (b.what === 'snail') snail(c, cx - 1, base - 8 * s, 0.62 * s); c.restore(); c.strokeStyle = 'rgba(92,128,138,.9)'; c.lineWidth = 1.6; c.beginPath(); c.roundRect(cx - w / 2, base - h, w, h, [3, 3, 11 * s, 11 * s]); c.stroke(); poly(c, [[cx - w / 2 - 1, base - h - 7 * s], [cx + w / 2 + 1, base - h - 7 * s], [cx + w / 2 - 2, base - h + 7 * s], [cx - w / 2 + 2, base - h + 7 * s]], '#5f7177'); };
    glass(X, D - 4, 1); if (dark) { box(c, X - 14, D - 108, 28, 106, 5, lin(c, X - 14, 0, X + 14, 0, ['#9aa6ac', '#eef3f5', '#8c999f'])); for (let i = 0; i < 9; i++) { const s = SPOT[i * 5]; line(c, [[X - 12 + s.r * 10, D - 100 + s.v * 92], [X + s.r * 12, D - 94 + s.v * 88]], 'rgba(90,110,118,.45)', 1); } }
    // the colour card, and the tube seen from close by
    const cw = 34, cx = g.w > 500 ? 60 : 22, cy = g.w > 500 ? 96 : 92; card(c, cx - 6, cy, cw * 5 + 12, 62); K.CARD.forEach((n, i) => { box(c, cx + i * cw + 2, cy + 7, cw - 4, 34, 3, TINT[n]); }); text(c, 'CO₂  +', cx + 26, cy + 51, 14, '#10282f'); text(c, 'CO₂  −', cx + 4 * cw + 8, cy + 51, 14, '#10282f');
    const L = [g.lens[0] + 2, g.lens[1] + 16]; look(c, L[0], L[1], 68, [X, D - 52], () => { c.save(); c.translate(L[0], L[1] + 80); glass(0, 0, 1.9); c.restore(); });
  }

  // ---------- seeds, potash and limewater ----------
  function flaskBench(c, g, b, time) {
    const D = g.desk, x = g.a - 14, X = g.b + 14, q = b.n ? 1 : b.busy ? b.q : 0, how = b.type === 'dead' ? 'dead' : 'live', lime = b.test === 'lime'; card(c, x - 86, D - 262, 172, 260);
    flask(c, x, D - 4, 134, 178, () => { heap(c, x, D - 6, 122, 38, how, 0.4 + 0.6 * q); });
    // the little tube on its thread: potash in it, or only water
    line(c, [[x, D - 182], [x, D - 118]], '#8a5a34', 1.4); box(c, x - 9, D - 118, 18, 44, 7, 'rgba(236,246,248,.92)'); box(c, x - 7, D - 100, 14, 24, 6, b.secret ? 'rgba(170,205,220,.9)' : b.type === 'bare' ? 'rgba(150,205,224,.8)' : '#d8dfe8'); c.strokeStyle = 'rgba(92,128,138,.9)'; c.lineWidth = 1.3; c.beginPath(); c.roundRect(x - 9, D - 118, 18, 44, 7); c.stroke();
    if (b.secret) { sleeve(c, x, D - 58, 150, 56); } else label(c, b.type === 'bare' ? 'H₂O' : 'KOH', x + 46, D - 128, 60); label(c, b.name || '', x, D + 24, 60);
    const y0 = D - 206, tube = pts => { c.lineJoin = 'round'; line(c, pts, 'rgba(110,140,148,.95)', 8); line(c, pts, '#eef6f8', 5); c.lineJoin = 'miter'; };
    if (!lime) {   // the tube dips into water. A red thread marks the first level.
      const up = b.type === 'live' ? 46 * step(q, 0, 1) : 0, lvl = D - 74 - up; card(c, X - 62, D - 262, 124, 260); tube([[x, D - 176], [x, y0], [X, y0], [X, D - 26]]); box(c, X - 2.5, lvl, 5, D - 26 - lvl, 1, '#c0406f'); beaker(c, X, D - 4, 92, 88, 64, 'rgba(208,72,122,.32)', () => {}); box(c, X - 7, D - 76, 14, 3.5, 1, '#c4126a');
      const L = [g.lens[0] - 2, g.lens[1] - 6]; look(c, L[0], L[1], 58, [X, D - 84], () => { box(c, L[0] - 13, L[1] - 70, 26, 140, 0, 'rgba(236,246,248,.95)'); const y = L[1] + 34 - up * 1.25; box(c, L[0] - 10, y, 20, 110, 0, '#c0406f'); line(c, [[L[0] - 13, L[1] - 70], [L[0] - 13, L[1] + 70]], 'rgba(92,128,138,.9)', 2.4); line(c, [[L[0] + 13, L[1] - 70], [L[0] + 13, L[1] + 70]], 'rgba(92,128,138,.9)', 2.4); box(c, L[0] - 20, L[1] + 32, 40, 5, 2, '#c4126a'); });
    } else {   // some of the gas goes through limewater
      const milk = b.type === 'bare' ? step(q, 0.25, 1) : 0; card(c, X - 62, D - 262, 124, 260); box(c, X - 40, D - 30, 80, 26, 4, lin(c, 0, D - 30, 0, D, ['#b98549', '#8a5c2a'])); box(c, X - 24, D - 176, 48, 168, 23, 'rgba(240,248,250,.85)'); c.save(); c.beginPath(); c.roundRect(X - 22, D - 174, 44, 164, 21); c.clip(); c.fillStyle = mix('#d5e9ee', '#fbfbf5', milk); c.fillRect(X - 24, D - 112, 48, 110); if (milk > 0.1) for (let i = 0; i < 80; i++) { const s = SPOT[i * 2]; disc(c, X + s.u * 21, D - 12 - s.v * 98, 1.5 + s.r, 'rgba(255,255,255,' + (0.9 * milk).toFixed(2) + ')'); } c.restore();
      tube([[x, D - 176], [x, y0], [X, y0], [X, D - 26]]); if (b.busy) for (let i = 0; i < 7; i++) { const s = SPOT[i * 6 + 3], p = (time * 0.7 + s.v) % 1; disc(c, X + 6 + s.u * 12, D - 26 - p * 82, 2 + 2 * p, 'rgba(255,255,255,.9)'); } c.strokeStyle = 'rgba(92,128,138,.9)'; c.lineWidth = 2; c.beginPath(); c.roundRect(X - 24, D - 176, 48, 168, [4, 4, 23, 23]); c.stroke(); label(c, 'Ca(OH)₂', X, D + 24, 100);
      const L = [g.lens[0] - 2, g.lens[1] - 6]; look(c, L[0], L[1], 58, [X, D - 60], () => { box(c, L[0] - 60, L[1] - 60, 120, 120, 0, mix('#cfe6ec', '#f6f6ee', milk)); if (milk < 0.5) { line(c, [[L[0] - 60, L[1] + 20], [L[0] + 60, L[1] - 34]], 'rgba(16,40,47,.5)', 3); line(c, [[L[0] - 60, L[1] + 46], [L[0] + 60, L[1] - 8]], 'rgba(16,40,47,.35)', 2); } for (let i = 0; i < 120 * milk; i++) { const s = SPOT[i]; disc(c, L[0] + s.u * 56, L[1] - 56 + SPOT[i + 60].v * 112, 2 + 2 * s.r, 'rgba(255,255,255,.95)'); } });
    }
  }

  // ---------- a vacuum flask ----------
  function thermosBench(c, g, b) {
    const D = g.desk, x = g.a - 4, t = K.shown(b, b.busy ? b.q : 0), day = b.n ? b.day : b.busy ? b.day * b.q : 0, how = b.type === 'alive' ? 'live' : b.type === 'mould' ? 'mould' : 'dead', q = Math.min(1, day / 2.6); card(c, x - 92, D - 296, 184, 294);
    thermometer(c, x, D - 290, D - 66, t * 1.1, ''); oval(c, x + 4, D - 2, 62, 7, 'rgba(0,0,0,.28)'); box(c, x - 54, D - 206, 108, 202, 16, lin(c, x - 54, 0, x + 54, 0, ['#7d9198', '#eef3f5', '#a9b9bf', '#6a7e85'])); box(c, x - 30, D - 226, 60, 26, 6, lin(c, x - 30, 0, x + 30, 0, ['#7d9198', '#eef3f5', '#6a7e85'])); box(c, x - 54, D - 26, 108, 22, 8, '#c4442e');
    oval(c, x, D - 228, 27, 11, '#ffffff'); for (let i = 0; i < 14; i++) { const s = SPOT[i * 7]; disc(c, x + s.u * 22, D - 231 + s.v * 8, 5, i % 2 ? '#ffffff' : '#eef1ee'); }   // cotton wool lets air in
    if (!b.secret) { box(c, x - 40, D - 168, 80, 130, 8, '#22343a'); c.save(); c.beginPath(); c.roundRect(x - 38, D - 166, 76, 126, 7); c.clip(); box(c, x - 40, D - 168, 80, 130, 0, '#f2efe2'); heap(c, x, D - 40, 78, 104, how, q); box(c, x - 4.5, D - 170, 9, 106, 4, 'rgba(238,247,249,.95)'); box(c, x - 1.5, D - 170, 3, 100, 1, '#d1232a'); disc(c, x, D - 70, 6.5, '#d1232a'); c.restore(); }
    if (b.secret) label(c, b.name, x, D + 24, 60);
    lens(c, g.lens[0], g.lens[1] + 4, 68, { at: t, u: 15, unit: '°C', paint: (X, Y, r) => { box(c, X - r * 0.3 - 26, Y - r, 14, 2 * r, 0, 'rgba(214,230,235,.9)'); box(c, X - r * 0.3 - 22, Y, 6, r, 0, '#d1232a'); } }, [x + 4, D - 252]);
    card(c, g.b - 26, D - 116, 84, 74); box(c, g.b - 26, D - 116, 84, 18, 4, '#c4442e'); text(c, String(Math.round(day)), g.b + 16, D - 70, 34, '#10282f'); [-8, 8].forEach(s => disc(c, g.b + 16 + s * 3, D - 116, 4, '#40545b'));
  }

  // ---------- yeast ----------
  function yeastBench(c, g, b, time) {
    const D = g.desk, x = g.a + 2, v = K.shown(b, b.busy ? b.q : 0), k = 3.5, x0 = g.w > 500 ? 60 : 26, y = D - 290, bub = v / 46; card(c, x - 100, D - 246, 212, 244);
    beaker(c, x + 4, D - 4, 184, 124, 98, 'rgba(150,205,224,.4)', null);
    flask(c, x - 14, D - 8, 108, 154, () => {
      box(c, x - 80, D - 46, 140, 40, 0, '#cfb57e'); const h = bub > 0.02 ? 6 + 34 * Math.min(1, bub) : 0; box(c, x - 80, D - 46 - h, 140, h, 0, '#eadcb8');
      if (h) for (let i = 0; i < 70; i++) { const s = SPOT[i * 3 + 1]; c.strokeStyle = 'rgba(160,130,70,.6)'; c.lineWidth = 1; c.beginPath(); c.arc(x - 14 + s.u * 50, D - 48 - s.v * h, 2 + 3 * s.r, 0, TAU); c.stroke(); }
      if (b.busy && h) for (let i = 0; i < 12; i++) { const s = SPOT[i * 5 + 2], p = (time * 0.6 + s.v) % 1; disc(c, x - 14 + s.u * 44, D - 10 - p * 34, 2, 'rgba(255,255,255,.9)'); }
    });
    label(c, 'H₂O' + (b.food === 'none' ? '' : ' + C₁₂H₂₂O₁₁'), x - 2, D + 24, 200); thermometer(c, x + 76, D - 200, D - 18, b.t, ''); label(c, b.t + ' °C', x + 76, D - 214, 70);
    // the gas syringe
    const X1 = x0 + 50 * k, p = x0 + v * k; line(c, [[x - 14, D - 160], [x - 14, D - 214], [x0 - 14, D - 214], [x0 - 14, y + 12], [x0 - 2, y + 12]], 'rgba(110,140,148,.95)', 6); line(c, [[x - 14, D - 160], [x - 14, D - 214], [x0 - 14, D - 214], [x0 - 14, y + 12], [x0 - 2, y + 12]], '#eef6f8', 3.4);
    box(c, x0 - 4, y, X1 - x0 + 10, 25, 4, 'rgba(236,246,248,.96)'); box(c, p, y + 3, 9, 19, 2, '#40545b'); box(c, p + 9, y + 9, Math.min(46, X1 - p + 20), 7, 2, '#a9b9bd'); box(c, p + 9 + Math.min(46, X1 - p + 20), y - 2, 6, 29, 2, '#5f7177'); c.strokeStyle = 'rgba(92,128,138,.95)'; c.lineWidth = 1.8; c.strokeRect(x0 - 4, y, X1 - x0 + 10, 25); for (let i = 0; i <= 50; i += 2) line(c, [[x0 + i * k, y + 25], [x0 + i * k, y + (i % 10 ? 19 : 14)]], '#10282f', i % 10 ? 0.9 : 1.6); for (let i = 0; i <= 50; i += 10) text(c, String(i), x0 + i * k, y + 36, 14, '#10282f');
    lens(c, g.lens[0] + 6, g.lens[1] + 14, 62, { at: v, u: 14, flat: true, unit: 'cm³', paint: (X, Y, r) => { box(c, X - r, Y - r, 2 * r, 2 * r, 0, '#eef6f8'); box(c, X, Y - r, 2 * r, r + 5, 0, '#40545b'); line(c, [[X - r, Y + 5.5], [X + r, Y + 5.5]], 'rgba(92,128,138,.95)', 2.5); } }, [p, y + 25]);
  }

  const BENCH = { leaf: leafBench, warm: warmBench, tube: tubeBench, flask: flaskBench, thermos: thermosBench, yeast: yeastBench };
  const api = { TALL, WIDE, room, pill, bench: (c, g, b, time) => BENCH[b.kind](c, g, b, time) };
  root.RespireDraw = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
