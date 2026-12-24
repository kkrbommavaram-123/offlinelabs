/* Pictures of the seven benches. Knows nothing about words: it is given what stands on the bench (b), how far the waiting has gone (b.q, 0 to 1) and whether it is going on (b.busy).
   b.secret: in Practical Mode a letter stands on the dish, and a lid hides whether it turns.
   Sizes are in scene units: 390 x 464 on a phone and 650 x 440 on a wide screen. Only letters and numbers are written on the canvas. */
(function (root) {
  const K = root.GrowthKernel || require('./kernel.js');
  const TAU = Math.PI * 2, NUM = '"OL Barlow", "Segoe UI", Roboto, sans-serif';
  const TALL = { w: 390, h: 464, desk: 402, mid: 195, a: 112, b: 288, lens: [304, 170] }, WIDE = { w: 650, h: 440, desk: 376, mid: 325, a: 226, b: 440, lens: [484, 160] };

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
      if (o.flat) { line(c, [[x + d, y + 6], [x + d, y + (big ? 27 : 20)]], '#10282f', big ? 2 : 1.4); if (big) text(c, v + (o.deg ? '°' : ''), x + d, y + 38, 18, '#10282f'); }
      else { const X = x - r * 0.3; line(c, [[X, y - d], [X + (big ? 24 : 14), y - d]], '#10282f', big ? 2 : 1.4); if (big && Math.abs(d) < r - 16) text(c, String(v), X + 28, y - d + 0.5, 18, '#10282f', 'left'); }
    }
    c.restore(); rim(c, x, y, r); if (!o.deg) label(c, o.unit || 'mm', x, y + r + 6, 60);
  }
  function rim(c, x, y, r) { c.strokeStyle = '#0f5c6b'; c.lineWidth = 5; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1.4; c.beginPath(); c.arc(x, y, r - 3, 0, TAU); c.stroke(); }
  // A round picture that shows a small place larger
  function look(c, x, y, r, from, paint) { c.strokeStyle = 'rgba(16,40,47,.45)'; c.lineWidth = 2; c.setLineDash([5, 5]); c.beginPath(); c.moveTo(x, y); c.lineTo(from[0], from[1]); c.stroke(); c.setLineDash([]); disc(c, x + 3, y + 5, r + 5, 'rgba(12,44,46,.25)'); c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); c.fillStyle = '#eef4e6'; c.fillRect(x - r, y - r, 2 * r, 2 * r); paint(); c.restore(); rim(c, x, y, r); }
  // ---------- parts that several benches use ----------
  function lamp(c, x, y, on, s = 1) {   // a desk lamp that shines to the right (s 1) or to the left (s -1); x and y: its bulb
    if (on) { c.save(); c.globalCompositeOperation = 'lighter'; poly(c, [[x + 6 * s, y - 16], [x + 150 * s, y - 74], [x + 150 * s, y + 74], [x + 6 * s, y + 16]], lin(c, x, 0, x + 150 * s, 0, ['rgba(255,236,150,.5)', 'rgba(255,236,150,0)'])); c.restore(); }
    line(c, [[x - 20 * s, y + 4], [x - 24 * s, y + 50]], '#5f7177', 5); box(c, x - 24 * s - 17, y + 48, 34, 8, 3, '#40545b'); poly(c, [[x - 24 * s, y - 9], [x + 8 * s, y - 20], [x + 8 * s, y + 20], [x - 24 * s, y + 9]], lin(c, 0, y - 20, 0, y + 20, ['#e8604a', '#b03826'])); oval(c, x + 8 * s, y, 5, 20, on ? '#fff3b8' : '#d9d4bd');
  }
  function thermometer(c, x, top, base, t, tag) { const h = base - top; box(c, x - 4.5, top, 9, h, 4, 'rgba(238,247,249,.95)'); c.strokeStyle = 'rgba(92,128,138,.8)'; c.lineWidth = 1.2; c.strokeRect(x - 4.5, top, 9, h); const m = 24 + Math.min(1, t / 70) * (h - 44); box(c, x - 1.5, base - m, 3, m - 4, 1, '#d1232a'); disc(c, x, base - 6, 6.5, '#d1232a'); if (tag) label(c, tag, x, top - 13, 80); }
  function ruler(c, x0, y, k, n, big, small = 1) { box(c, x0 - 11, y, n * k + 22, 36, 3, lin(c, 0, y, 0, y + 36, ['#ffe9a8', '#e9c765'])); for (let v = 0; v <= n + 1e-9; v += small) { const l = v % big === 0; line(c, [[x0 + v * k, y + 1], [x0 + v * k, y + (l ? 15 : 9)]], '#4a3205', l ? 1.6 : 0.9); if (l) text(c, String(v), x0 + v * k, y + 25, 14, '#4a3205'); } }
  function pot(c, x, base, w, h) { oval(c, x + 3, base, w * 0.52, 6, 'rgba(0,0,0,.28)'); oval(c, x, base - h - 2, w * 0.46, 7, '#4a3018'); poly(c, [[x - w * 0.46, base - h], [x + w * 0.46, base - h], [x + w * 0.35, base], [x - w * 0.35, base]], lin(c, x - w / 2, 0, x + w / 2, 0, ['#8c3a1b', '#d9743f', '#a4491f'])); box(c, x - w / 2, base - h - 6, w, 13, 3, lin(c, x - w / 2, 0, x + w / 2, 0, ['#9c4522', '#e58a55', '#ad5026'])); }
  function calendar(c, x, y, day) { card(c, x, y, 84, 74); box(c, x, y, 84, 18, 4, '#c4442e'); text(c, String(Math.round(day)), x + 42, y + 46, 34, '#10282f'); [-8, 8].forEach(s => disc(c, x + 42 + s * 3, y, 4, '#40545b')); }
  function leaf(c, x, y, a, len, col, vein = 'rgba(255,255,255,.45)') { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(len * 0.25, -len * 0.36, len * 0.75, -len * 0.3, len, 0); c.bezierCurveTo(len * 0.75, len * 0.3, len * 0.25, len * 0.36, 0, 0); c.fillStyle = col; c.fill(); line(c, [[len * 0.06, 0], [len * 0.9, 0]], vein, 1.2); c.restore(); }
  function arrow(c, x, y, a, len, col) { c.save(); c.translate(x, y); c.rotate(a); line(c, [[0, 0], [len - 8, 0]], col, 4); poly(c, [[len, 0], [len - 12, -8], [len - 12, 8]], col); c.restore(); }
  function turning(c, x, y, rx, ry) { c.strokeStyle = '#c4126a'; c.lineWidth = 3; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0.35, Math.PI - 0.1); c.stroke(); poly(c, [[x - rx - 6, y + 4], [x - rx + 9, y + 2], [x - rx - 1, y - 11]], '#c4126a'); }   // a round arrow under what turns
  /* A stem or root that leaves (x, y) in the direction a and turns by `turn` on its way.  from, to: where on its length the bend lies.  Returns the points, each with its direction. */
  function grown(x, y, a, len, turn, from, to) { const pts = [], n = 60, ds = len / n; for (let i = 0; i <= n; i++) { const d = a + turn * step(i * ds, from, to); pts.push([x, y, d]); x += Math.cos(d) * ds; y += Math.sin(d) * ds; } return pts; }
  function stroke(c, pts, col, width, cap = 'round') { c.lineCap = cap; c.lineJoin = 'round'; line(c, pts, col, width); c.lineCap = 'butt'; c.lineJoin = 'miter'; }
  const foil = (c, pts, width) => { stroke(c, pts, '#8d9aa1', width, 'butt'); stroke(c, pts, '#eef3f5', width * 0.55, 'butt'); pts.forEach((p, i) => { if (i % 3 === 1) { const n = p[2] + Math.PI / 2, h = width * 0.42; line(c, [[p[0] - Math.cos(n) * h, p[1] - Math.sin(n) * h], [p[0] + Math.cos(n) * h * 0.6, p[1] + Math.sin(n) * h * 0.6]], 'rgba(80,98,106,.5)', 1); } }); };

  // ---------- a seedling and light from one side ----------
  function bendBench(c, g, b, time) {
    const D = g.desk, x = g.a - 14, turns = b.light === 'turn', base = D - (turns ? 18 : 3), v = K.shown(b, b.busy ? b.q : 0), q = b.n ? 1 : b.busy ? b.q : 0, th = v * Math.PI / 180, y0 = base - 58, P0 = [x, y0 - 62]; card(c, x - 84, D - 300, 200, 298);
    // the protractor behind the seedling: 0 is straight up
    const R = 104, at = d => [P0[0] + Math.sin(d * Math.PI / 180) * R, P0[1] - Math.cos(d * Math.PI / 180) * R]; c.fillStyle = 'rgba(255,233,168,.6)'; c.beginPath(); c.moveTo(P0[0], P0[1]); c.arc(P0[0], P0[1], R, -Math.PI / 2, 0); c.closePath(); c.fill(); c.strokeStyle = '#a98a3a'; c.lineWidth = 1.4; c.stroke();
    for (let d = 0; d <= 90; d += 5) { const p = at(d), k = d % 30 ? (d % 10 ? 0.95 : 0.91) : 0.87; line(c, [p, [P0[0] + (p[0] - P0[0]) * k, P0[1] + (p[1] - P0[1]) * k]], '#4a3205', d % 10 ? 0.9 : 1.6); if (d % 30 === 0) text(c, String(d), P0[0] + (p[0] - P0[0]) * 0.75, P0[1] + (p[1] - P0[1]) * 0.75, 13, '#4a3205'); }
    box(c, g.b - 8, D - 84, 88, 84, 4, lin(c, 0, D - 84, 0, D, ['#b98549', '#8a5c2a'])); lamp(c, g.b + 22, D - 139, true, -1);
    if (turns) { box(c, x - 30, D - 9, 60, 9, 3, '#40545b'); oval(c, x, D - 14, 44, 7, '#7d9198'); oval(c, x, D - 17, 44, 7, '#c3d0d5'); }
    pot(c, x, base, 74, 52); if (turns) { const a = b.busy ? time * 2.4 : 0.6; if (Math.sin(a) > -0.2) disc(c, x + Math.cos(a) * 26, base - 26, 4.5, '#fffdf2'); turning(c, x, base - 14, 52, 13); }
    const len = b.seed === 'cut' ? 104 + 6 * q : 142 + 14 * q, pts = grown(x, y0, -Math.PI / 2, len, th, 44, 84), tip = pts[pts.length - 1];
    if (v > 0.5) { c.setLineDash([5, 4]); line(c, [P0, at(v)], '#c4126a', 2); c.setLineDash([]); }
    stroke(c, pts, '#8fa53a', 13); stroke(c, pts, '#cfdf72', 9); stroke(c, pts.slice(0, -2).map(p => [p[0] - 2, p[1]]), 'rgba(255,255,240,.6)', 2);
    if (b.seed === 'cut') { const n = tip[2] + Math.PI / 2; stroke(c, [[tip[0] - Math.cos(n) * 6.5, tip[1] - Math.sin(n) * 6.5], [tip[0] + Math.cos(n) * 6.5, tip[1] + Math.sin(n) * 6.5]], '#8a5a34', 5, 'butt'); }
    if (b.seed === 'cap') { foil(c, pts.slice(-13), 19); disc(c, tip[0], tip[1], 9, '#a9b6bc'); disc(c, tip[0] - 1, tip[1] - 1, 5, '#eef3f5'); } if (b.seed === 'collar') foil(c, pts.slice(1, 38), 20);
    lens(c, g.lens[0] + 8, g.lens[1] - 14, 60, { at: v, u: 8.5, flat: true, deg: true, paint: (X, Y, r) => { box(c, X - r, Y - r, 2 * r, 2 * r, 0, '#fff0c4'); line(c, [[X, Y - r], [X, Y + 7]], '#c4126a', 3); } }, at(v));
  }

  // ---------- a seedling on its side in the dark ----------
  const bean = (c, x, y, s = 1) => { oval(c, x, y, 21 * s, 14 * s, '#8a5a34'); oval(c, x - 2 * s, y - 2 * s, 18 * s, 11 * s, '#b98a52'); oval(c, x - 6 * s, y - 6 * s, 7 * s, 3 * s, 'rgba(255,240,210,.55)'); };
  function sprout(c, x, y, b, q) {   // root to the right, shoot to the left
    const turn = part => ({ down: 1, up: 1, level: 0 }[K.way({ type: b.type, part })] * Math.PI / 2 * step(q, 0.1, 0.95)), end = b.type === 'cut' && !b.secret;
    const r = grown(x + 14, y, 0, 34 + 34 * q, turn('root'), 10, 36), s = grown(x - 14, y, Math.PI, 30 + 22 * q, turn('shoot'), 8, 32), t = s[s.length - 1];
    stroke(c, r, '#c9bd90', 10); stroke(c, r, '#f6f0d6', 7); if (end) { const e = r[r.length - 1], n = e[2] + Math.PI / 2; stroke(c, [[e[0] - Math.cos(n) * 6, e[1] - Math.sin(n) * 6], [e[0] + Math.cos(n) * 6, e[1] + Math.sin(n) * 6]], '#8a5a34', 5, 'butt'); }
    stroke(c, s, '#b9c47a', 10); stroke(c, s, '#e6eeb0', 7); [-0.45, 0.45].forEach(a => leaf(c, t[0], t[1], t[2] + a, 17 + 4 * q, '#c5d27a')); bean(c, x, y);
  }
  function dishBench(c, g, b, time) {
    const D = g.desk, x = g.a - 4, y = D - 176, R = 92, q = b.n ? 1 : b.busy ? b.q : 0, turns = b.type === 'turn' && !b.secret; card(c, x - 104, D - 300, 208, 298, true);
    box(c, x - 52, D - 22, 104, 20, 4, lin(c, 0, D - 22, 0, D, ['#7d9198', '#40545b'])); poly(c, [[x - 9, D - 22], [x + 9, D - 22], [x + 6, y], [x - 6, y]], '#5f7177'); if (turns) box(c, x - 26, D - 58, 52, 36, 5, lin(c, x - 26, 0, x + 26, 0, ['#0f5c6b', '#2f8796', '#0b4551']));
    disc(c, x + 3, y + 5, R + 3, 'rgba(0,0,0,.35)'); disc(c, x, y, R, '#cfdde1'); disc(c, x, y, R - 6, '#f3f7f5'); for (let i = 0; i < 90; i++) { const s = SPOT[i * 2], a = s.p, r = Math.sqrt(s.v) * (R - 16); disc(c, x + Math.cos(a) * r, y + Math.sin(a) * r, 5 + 4 * s.r, 'rgba(205,220,226,.35)'); }
    c.save(); c.translate(x, y); if (turns && b.busy) c.rotate(time * 1.6); sprout(c, 0, 0, b, q); c.restore(); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, R - 8, 3.5, 4.4); c.stroke();
    if (turns) { c.strokeStyle = '#ff6aae'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, R + 6, -0.9, 0.2); c.stroke(); const e = [x + Math.cos(0.2) * (R + 6), y + Math.sin(0.2) * (R + 6)]; poly(c, [[e[0] - 8, e[1] - 2], [e[0] + 8, e[1] - 1], [e[0] - 1, e[1] + 12]], '#ff6aae'); }
    arrow(c, x - 88, D - 74, Math.PI / 2, 42, '#ffd95e'); text(c, 'g', x - 70, D - 54, 18, '#ffd95e');
    if (b.secret && b.busy) { const p = Math.min(1, Math.min(b.q, 1 - b.q) * 12); c.save(); c.beginPath(); c.rect(x - 104, D - 300, 208, 298 * p); c.clip(); box(c, x - 104, D - 300, 208, 298, 4, lin(c, 0, D - 300, 0, D, ['#2b2f33', '#101315'])); box(c, x - 30, D - 170, 60, 12, 6, '#5f7177'); c.restore(); }   // the lid of the dark box
    if (b.name) label(c, b.name, x, D + 24, 60);
    const k = 1.5, L = [g.lens[0] + 6, g.lens[1] + 12], s = b.part === 'root' ? 1 : -1, f = [x + s * 44, y + s * 16]; look(c, L[0], L[1], 66, f, () => { box(c, L[0] - 70, L[1] - 70, 140, 140, 0, '#eaf1ef'); c.translate(L[0], L[1]); c.scale(k, k); c.translate(x - f[0], y - f[1]); sprout(c, 0, 0, b, b.secret && b.busy ? 0 : q); });
  }

  // ---------- a root with ink lines ----------
  function rootBench(c, g, b) {
    const D = g.desk, x = g.a - 14, k = 5.4, q = b.n ? 1 : b.busy ? b.q : 0, now = K.gaps(b).map(v => 1 + (v - 1) * q), y0 = D - 216; card(c, x - 84, D - 302, 188, 300);
    // a jar with damp paper, and the bean on a pin
    oval(c, x + 4, D - 3, 62, 7, 'rgba(0,0,0,.28)'); box(c, x - 58, D - 282, 116, 278, 12, 'rgba(226,240,244,.75)'); box(c, x - 54, D - 34, 108, 28, 8, 'rgba(150,205,224,.7)'); c.strokeStyle = '#6f939d'; c.lineWidth = 3; c.beginPath(); c.roundRect(x - 58, D - 282, 116, 278, 12); c.stroke(); box(c, x - 50, D - 270, 5, 230, 2, 'rgba(255,255,255,.7)'); box(c, x - 48, D - 296, 96, 18, 4, lin(c, 0, D - 296, 0, D - 278, ['#c79a63', '#8f6330'])); line(c, [[x, D - 280], [x, D - 254]], '#5f7177', 2.5);
    const ends = [y0]; for (let i = 7; i >= 0; i--) ends.push(ends[ends.length - 1] + now[i] * k); const tip = ends[8]; stroke(c, [[x, D - 246], [x, tip - 5]], '#c9bd90', 15); stroke(c, [[x, D - 246], [x, tip - 5]], '#f6f0d6', 11); bean(c, x, D - 250, 1.15);
    for (let i = 0; i < 26; i++) { const s = SPOT[i * 5], Y = D - 232 + s.v * 14; line(c, [[x + (s.u > 0 ? 6 : -6), Y], [x + (s.u > 0 ? 6 : -6) + s.u * 9, Y + 2]], 'rgba(214,204,164,.9)', 1); } ends.slice(0, 8).forEach(y => line(c, [[x - 7, y], [x + 7, y]], '#1b1f48', 1.6));
    const top = ends[8 - b.gap], low = ends[9 - b.gap], m = (top + low) / 2; line(c, [[x + 14, top], [x + 20, top], [x + 20, low], [x + 14, low]], '#c4126a', 2.4); label(c, String(b.gap), x + 38, m, 40);
    const [X, Y] = [g.lens[0] + 8, g.lens[1] + 2], r = 70, u = 11.4, v = now[b.gap - 1], a = Y - Math.min(58, v * u / 2), z = a + v * u; look(c, X, Y, r, [x + 48, m], () => {
      box(c, X - r, Y - r, 2 * r, 2 * r, 0, '#e8f1ee'); const ends2 = b.gap === 1; box(c, X - 34, Y - r, 30, ends2 ? z - Y + r : 2 * r, ends2 ? [0, 0, 11, 11] : 0, lin(c, X - 34, 0, X - 4, 0, ['#d9cfa6', '#fbf7e4', '#dcd2aa'])); [a].concat(ends2 ? [] : [z]).forEach(p => box(c, X - 34, p - 1.5, 30, 3, 0, '#1b1f48'));
      box(c, X + 1, Y - r, r, 2 * r, 0, '#ffe9a8'); for (let i = 0; i <= 22; i++) { const p = a + i * u / 2, l = i % 2 ? 8 : i % 10 ? 14 : 20; line(c, [[X + 1, p], [X + 1 + l, p]], '#4a3205', i % 2 ? 1 : 1.7); if (i % 10 === 0) text(c, String(i / 2), X + 26, p + (i ? 0 : 6), 16, '#4a3205', 'left'); } line(c, [[X - 38, z], [X + 24, z]], '#c4126a', 1.6);
    }); label(c, 'mm', X, Y + r + 6, 60);
  }

  // ---------- a dish with two halves, seen from above ----------
  const SLOTS = []; [-88, -46, 0, 46, 88].forEach((y, r) => [24, 60, 96].forEach(x => { const X = x + (r % 2 ? 8 : 0); if (Math.hypot(X, y) < 112) SLOTS.push([X, y]); }));   // places in one half, for a dish with the radius 130
  function louse(c, s) { c.strokeStyle = '#3c3a38'; c.lineWidth = 1.2; for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(i * 3.2 * s, -9 * s); c.lineTo(i * 2.8 * s, 9 * s); c.stroke(); } line(c, [[11 * s, -2 * s], [17 * s, -6 * s]], '#3c3a38', 1.3); line(c, [[11 * s, 2 * s], [17 * s, 6 * s]], '#3c3a38', 1.3); oval(c, 0, 0, 13 * s, 7.4 * s, '#5b5752'); oval(c, 0, -1 * s, 11.5 * s, 5.4 * s, '#8b857c'); for (let i = -3; i <= 3; i++) { c.strokeStyle = 'rgba(50,46,42,.75)'; c.lineWidth = 1.2; c.beginPath(); c.ellipse(i * 3.2 * s - 2 * s, 0, 2 * s, 6.4 * s, 0, -Math.PI / 2, Math.PI / 2); c.stroke(); } }
  function grub(c, s, time) { const w = Math.sin(time * 5) * 0.6; c.beginPath(); c.moveTo(14 * s, w); c.bezierCurveTo(6 * s, -5 * s + w, -6 * s, -7 * s, -12 * s, -4.5 * s); c.quadraticCurveTo(-15 * s, 0, -12 * s, 4.5 * s); c.bezierCurveTo(-6 * s, 7 * s, 6 * s, 5 * s + w, 14 * s, w); c.fillStyle = '#f7ecc9'; c.fill(); c.strokeStyle = '#8a6a34'; c.lineWidth = 1.3; c.stroke(); for (let i = -2; i <= 2; i++) line(c, [[i * 4 * s - 2, -4.5 * s], [i * 4 * s - 2, 4.5 * s]], 'rgba(138,106,52,.5)', 1); disc(c, 12 * s, w, 1.6 * s, '#5a3a1a'); }
  function chamberBench(c, g, b, time) {
    const D = g.desk, x = g.mid, y = D - 158, R = 136, z = R / 130, left = b.run % 2 === 1, W = g.w > 500 ? 420 : 350, q = b.n ? 1 : b.busy ? b.q : 0; card(c, x - W / 2, D - 310, W, 306);
    const half = (side, what) => { c.save(); c.beginPath(); c.arc(x, y, R, side < 0 ? Math.PI / 2 : -Math.PI / 2, side < 0 ? Math.PI * 1.5 : Math.PI / 2); c.closePath(); c.clip(); box(c, x - R, y - R, 2 * R, 2 * R, 0, { damp: '#a9d0dc', dry: '#efdfae', dark: '#46525a', light: '#fff4c4', same: '#dfe8da' }[what]); for (let i = 0; i < 70; i++) { const s = SPOT[i * 3 + 7], X = x + s.u * R, Y = y - R + s.v * 2 * R; if (what === 'damp') { oval(c, X, Y, 3.4, 4.2, 'rgba(255,255,255,.55)'); disc(c, X - 1, Y - 1, 1, '#fff'); } if (what === 'dry') box(c, X, Y, 3.4, 3.4, 1, 'rgba(176,140,62,.5)'); } c.restore(); };
    disc(c, x + 4, y + 7, R + 6, 'rgba(12,44,46,.3)'); disc(c, x, y, R + 6, '#8fb0b8'); const pair = { lice: ['damp', 'dry'], maggot: ['dark', 'light'], same: ['same', 'same'] }[b.who]; half(left ? -1 : 1, pair[0]); half(left ? 1 : -1, pair[1]);
    c.save(); c.beginPath(); c.arc(x, y, R, 0, TAU); c.clip(); for (let i = -9; i <= 9; i++) { line(c, [[x + i * 15, y - R], [x + i * 15, y + R]], 'rgba(60,84,92,.12)', 1); line(c, [[x - R, y + i * 15], [x + R, y + i * 15]], 'rgba(60,84,92,.12)', 1); } c.restore(); line(c, [[x, y - R], [x, y + R]], '#5f7177', 3); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2.5; c.beginPath(); c.arc(x, y, R + 2, 3.6, 4.4); c.stroke();
    const mark = x + (left ? -1 : 1) * (R + 6), wide = g.w > 500; disc(c, mark, y, 11, '#fffdf2'); disc(c, mark, y, 8, '#c4126a');
    // the animals: first in the middle, then each on its place
    const n = K.count({ ...b, n: 1 }), seat = side => SLOTS.map((p, i) => [p, SPOT[(i * 7 + b.run * 31 + (side ? 113 : 0) + b.who.length * 17) % 260].r]).sort((p, r) => p[1] - r[1]).map(p => p[0]), A = seat(0), B = seat(1);
    for (let i = 0; i < K.ANIMALS; i++) {
      const here = i < n, p = here ? A[i] : B[i - n], s = (here === left ? -1 : 1), end = [x + s * p[0] * z, y + p[1] * z], a0 = i / K.ANIMALS * TAU, from = [x + Math.cos(a0) * 44, y + Math.sin(a0) * 44], e = step(q, 0, 0.92), w = b.busy ? Math.sin(Math.PI * q) * 26 : 0, spot = SPOT[i * 9 + b.run];
      c.save(); c.translate(from[0] + (end[0] - from[0]) * e + Math.sin(time * 1.7 + spot.p) * w, from[1] + (end[1] - from[1]) * e + Math.cos(time * 1.3 + spot.p * 2) * w); c.rotate(spot.p + (b.busy ? Math.sin(time * 1.1 + i) * 0.8 : 0)); if (b.who === 'maggot') grub(c, 1, b.busy ? time + i : 0); else louse(c, 1); c.restore();
    }
    if (wide && b.who === 'maggot') lamp(c, x + (left ? 1 : -1) * 250, D - 60, true, left ? -1 : 1);
  }

  // ---------- a leaf that folds ----------
  function mimosaBench(c, g, b, time) {
    const D = g.desk, wide = g.w > 500, k = wide ? 8.6 : 5.7, x0 = wide ? 86 : 38, y = D - 138, t = K.shown(b, b.busy ? b.q : 0), started = b.n || b.busy, front = started ? t * b.v : -9, card0 = wide ? [44, 566] : [12, 366]; card(c, card0[0], D - 312, card0[1], 308);
    const fold = d => (started ? step(front + 3 - d, 0, 3) : 0), end = x0 + 50 * k;
    const stick = () => { c.save(); c.translate(x0 - 1, y); c.rotate(b.from === 'above' ? -2.3 : 2.3); box(c, 2, -3, 62, 6, 3, lin(c, 0, -3, 0, 3, ['#c79a63', '#7a5327'])); c.restore(); };
    if (b.from === 'below') stick(); stroke(c, [[end + 26, y + 5], [end + 6, y], [x0, y]], '#6d7f33', 5); stroke(c, [[end + 26, y + 5], [end + 6, y], [x0, y]], '#a9bb58', 2);
    for (let i = 0; i <= 20; i++) { const d = i * 2.5, X = x0 + d * k, f = fold(d); [-1, 1].forEach(s => { c.save(); c.translate(X, y + s * 2); c.rotate(-s * (1.42 - f)); const l = (wide ? 52 : 44) * (1 - 0.35 * f) * (1 - 0.35 * Math.pow((i - 9) / 11, 2)), w = (wide ? 8.6 : 5.9) * (1 - 0.62 * f); oval(c, -l / 2, 0, l / 2, w, i % 2 ? '#4f9a3f' : '#5fa84a'); line(c, [[-l * 0.08, 0], [-l * 0.9, 0]], 'rgba(255,255,255,.35)', 1); c.restore(); }); }
    if (b.from === 'above') stick(); ruler(c, x0, D - 62, k, 50, 10, 1); arrow(c, x0 + b.mm * k, D - 65, -Math.PI / 2, 24, '#c4126a');
    // the clock in the film
    const X = card0[0] + 14, Y = D - 298; box(c, X, Y, 128, 44, 7, '#142a32'); disc(c, X + 18, Y + 22, 5, b.busy ? '#ff4d4d' : '#6b7f86'); text(c, t.toFixed(2) + ' s', X + 74, Y + 23, 25, '#eafff2');
    // the pair that is touched, seen from the tip
    const L = wide ? [g.lens[0] + 52, D - 246] : [g.lens[0] + 14, D - 252], f = started ? step(front, 0, 4) : 0; look(c, L[0], L[1], 48, [x0, y], () => {
      box(c, L[0] - 50, L[1] - 50, 100, 100, 0, '#e4efe4'); const O = [L[0], L[1] + 12], S = () => { const s = b.from === 'above' ? -1 : 1; box(c, O[0] - 3, s < 0 ? O[1] - 62 : O[1] + 7, 6, 55, 3, '#a47a45'); }; S(); [-1, 1].forEach(s => { c.save(); c.translate(O[0] + s * 3, O[1]); c.rotate(s > 0 ? -1.25 * f : Math.PI + 1.25 * f); oval(c, 17, 0, 17, 3.6, '#4f9a3f'); oval(c, 17, -1, 14, 1.4, '#8cc474'); c.restore(); }); disc(c, O[0], O[1], 5, '#6d7f33'); disc(c, O[0], O[1], 2.6, '#a9bb58');
    });
  }

  // ---------- side shoots ----------
  function peaBench(c, g, b) {
    const D = g.desk, x = g.a - 44, L = K.shown(b, b.busy ? b.q : 0), k = 2.2, y0 = D - 92, cut = b.plant !== 'whole', day = b.n ? b.day : b.busy ? b.day * b.q : 0, top = cut ? D - 232 : D - 262 - Math.min(18, day * 1.5), rx = x + 48; card(c, x - 62, D - 302, 186, 300); pot(c, x, D - 3, 78, 56);
    const green = '#7fae4a', dark = '#4b7a2c'; stroke(c, [[x, D - 60], [x + 2, D - 150], [x, top]], dark, 8); stroke(c, [[x, D - 60], [x + 2, D - 150], [x, top]], green, 5);
    const twig = (s, y, len) => { const X = x + s * 30, pts = [[x, y + 8], [x + s * 16, y + 7], [X, y], [X, y - Math.max(4, len)]]; stroke(c, pts, dark, 5); stroke(c, pts, green, 3); const n = Math.floor(len / 26); for (let i = 1; i <= n; i++) leaf(c, X, y - i * 26 + 8, s * (i % 2 ? -0.5 : 0.5) + (i % 2 === (s > 0 ? 1 : 0) ? Math.PI : 0), 17, i % 2 ? '#5fa84a' : '#4f9a3f'); leaf(c, X, y - len + 3, -Math.PI / 2 - 0.4, 13, '#86b957'); leaf(c, X, y - len + 3, -Math.PI / 2 + 0.4, 13, '#5fa84a'); };
    [[-1, D - 128, 44], [1, D - 174, 36], [-1, D - 208, 40]].forEach(([s, y, l]) => { leaf(c, x, y, s > 0 ? -0.35 : Math.PI + 0.35, l, '#4f9a3f'); }); twig(-1, D - 86, L * k * 0.66); twig(1, y0, L * k);
    if (cut) { oval(c, x, top - 1, 8, 5.5, '#8a5a34'); oval(c, x, top - 5, 10, 8, b.plant === 'paste' ? '#e98ab4' : '#f3e7ae'); oval(c, x - 3, top - 8, 3.4, 2, 'rgba(255,255,255,.8)'); } else { [-0.9, 0.9, 0].forEach(a => leaf(c, x, top + 3, -Math.PI / 2 + a, a ? 22 : 16, a ? '#5fa84a' : '#a5cc70')); }
    box(c, rx, y0 - 84 * k, 34, 84 * k + 8, 3, lin(c, rx, 0, rx + 34, 0, ['#ffe9a8', '#e9c765'])); for (let v = 0; v <= 80; v += 2) { const l = v % 10 === 0; line(c, [[rx + 1, y0 - v * k], [rx + (l ? 12 : 7), y0 - v * k]], '#4a3205', l ? 1.6 : 0.9); if (v % 20 === 0) text(c, String(v), rx + 23, y0 - v * k, 14, '#4a3205'); }
    lens(c, g.lens[0] + 8, g.lens[1] - 2, 64, { at: L, u: 12, paint: (X, Y, r) => { const X0 = X - r * 0.3; box(c, X0, Y - r, 2 * r, 2 * r, 0, '#ffe9a8'); box(c, X0 - 26, Y, 13, r, [6, 6, 0, 0], green); leaf(c, X0 - 20, Y + 24, Math.PI - 0.5, 26, '#5fa84a'); leaf(c, X0 - 20, Y + 30, -0.6, 17, '#4f9a3f'); line(c, [[X0 - 26, Y], [X0 + 14, Y]], '#c4126a', 1.6); } }, [x + 40, y0 - L * k]);
    calendar(c, g.b - 22, D - 104, day);
  }

  // ---------- a shoot that takes up water ----------
  function shootBench(c, g, b) {
    const D = g.desk, wide = g.w > 500, k = wide ? 4.5 : 3.05, x0 = wide ? 76 : 34, y = D - 62, v = K.shown(b, b.busy ? b.q : 0), end = x0 + 100 * k, xs = end + 8, f = x0 + v * k, lx = wide ? 176 : 92, ly = D - 218; card(c, xs - 74, D - 306, wide ? 160 : 112, 218); ruler(c, x0, D - 48, k, 100, 10, 2);
    const tube = (pts, w, col) => { c.lineJoin = 'round'; line(c, pts, col, w); c.lineJoin = 'miter'; }, way = [[x0 - 16, y], [xs, y], [xs, D - 112]]; tube(way, 14, 'rgba(92,128,138,.95)'); tube(way, 10.5, '#5aa8c8'); box(c, f - 13, y - 5, 13, 10, 4, '#ffffff'); box(c, xs - 11, D - 134, 22, 30, 4, lin(c, xs - 11, 0, xs + 11, 0, ['#8a4a2c', '#d08a5c', '#7a3f24']));
    stroke(c, [[xs, D - 128], [xs - 2, D - 200], [xs - 8, D - 284]], '#4b7a2c', 7); stroke(c, [[xs, D - 128], [xs - 2, D - 200], [xs - 8, D - 284]], '#7fae4a', 4); [[-1, 158, 46], [1, 172, 34], [-1, 196, 50], [1, 212, 38], [-1, 234, 48], [1, 250, 40], [-1, 270, 40]].forEach(([s, h, l], i) => leaf(c, xs - (h > 200 ? 4 : 1), D - h, s > 0 ? -0.5 : Math.PI + 0.5, l, i % 2 ? '#5fa84a' : '#4f9a3f'));
    if (b.busy) for (let i = 0; i < 12; i++) { const s = SPOT[i * 8 + 2], p = (b.q * 6 * Math.min(2, v / 30 + 0.4) + s.v) % 1; disc(c, xs - 8 + s.u * 46, D - 170 - s.r * 90 - p * 34, 2.6, 'rgba(120,180,205,' + (0.8 * (1 - p)).toFixed(2) + ')'); }   // vapour
    const tx = wide ? 336 : 204; card(c, tx - 30, D - 306, 60, 218); thermometer(c, tx, D - 262, D - 96, b.t * 1.5, ''); label(c, b.t + ' °C', tx, D - 284, 76);
    lens(c, lx, ly - 6, 64, { at: v, u: 13, flat: true, paint: (X, Y, r) => { box(c, X - r, Y - r, 2 * r, r + 5, 0, '#eef6f8'); box(c, X - r, Y - 30, 2 * r, 26, 0, '#5aa8c8'); box(c, X - 3 * r, Y - 28, 3 * r, 22, 10, '#ffffff'); [Y - 31, Y - 3].forEach(p => line(c, [[X - r, p], [X + r, p]], 'rgba(92,128,138,.9)', 2.4)); line(c, [[X, Y - 40], [X, Y + 6]], '#c4126a', 1.6); box(c, X - r, Y + 4, 2 * r, r, 0, '#ffe9a8'); } }, [f, y]);
  }

  const BENCH = { bend: bendBench, dish: dishBench, root: rootBench, chamber: chamberBench, mimosa: mimosaBench, pea: peaBench, shoot: shootBench };
  const api = { TALL, WIDE, room, pill, bench: (c, g, b, time) => BENCH[b.kind](c, g, b, time) };
  root.GrowthDraw = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
