/* Pictures for forces and moments: the wall with its paper flags, six benches and the scale close up.
   Knows nothing about controls. Sizes are in scene units: 390 x 500 on a phone and 650 x 460 on a wide screen. */
(function (root) {
  const K = root.ForceKernel || require('./kernel.js'), TAU = Math.PI * 2, RAD = Math.PI / 180;
  const NUM = '"OL Barlow", "Segoe UI", Roboto, sans-serif';
  // view: the round close-up of each bench, [x, y, radius]
  const TALL = { w: 390, h: 500, desk: 420, view: { lever: [195, 126, 84], card: [298, 330, 80], knot: [86, 338, 76], block: [195, 160, 104], slope: [296, 120, 82], beam: [195, 124, 82] } };
  const WIDE = { w: 650, h: 460, desk: 380, view: { lever: [325, 122, 84], card: [480, 210, 112], knot: [112, 262, 92], block: [440, 156, 110], slope: [526, 146, 104], beam: [512, 176, 112] } };
  const PINK = '#c4126a', INK = '#10282f', TEAL = '#0d5c6b', WOOD = ['#ffdf96', '#f4c768'], BRASS = ['#8a5a14', '#ffe3a0', '#b07a1c'], STEEL = ['#5c7078', '#eef5f6', '#41535a'];

  // ---------- brush helpers ----------
  function lin(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; }
  function box(c, x, y, w, h, r, fill) { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
  function disc(c, x, y, r, fill) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function oval(c, x, y, a, b, fill) { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, TAU); c.fill(); }
  function line(c, pts, color, width) { c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.stroke(); }
  function area(c, pts, fill) { c.fillStyle = fill; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.closePath(); c.fill(); }
  function text(c, s, x, y, size, color, align) { c.font = '600 ' + size + 'px ' + NUM; c.fillStyle = color; c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); }
  const rod = (c, x, y, w, h) => box(c, x, y, w, h, 3, lin(c, x, 0, x + w, 0, STEEL));
  const turned = (c, x, y, a, f) => { c.save(); c.translate(x, y); c.rotate(a * RAD); f(); c.restore(); };
  const minus = s => String(s).replace('-', '−');

  // ---------- room: painted once ----------
  function room(c, g) {
    const { w, h, desk: D } = g; c.clearRect(0, 0, w, h); c.fillStyle = lin(c, 0, 0, 0, D, ['#e2f3ea', '#d2eadd', '#b4d8c6']); c.fillRect(0, 0, w, D);
    for (let y = 56; y < D; y += 44) for (let x = (Math.round((y - 56) / 44) % 2) * 26 + 13; x < w; x += 52) area(c, [[x, y - 6], [x + 6, y], [x, y + 6], [x - 6, y]], 'rgba(13,92,107,.07)');
    // paper flags on a string
    const s = 26, dip = x => 6 + 9 * Math.sin(Math.PI * (x % 130) / 130), FLAG = ['#c4126a', '#ffc94a', '#0d5c6b', '#f28a1b', '#ffffff'];
    for (let i = 0; i * s < w; i++) { const a = i * s + 2, b = a + s - 4; area(c, [[a, dip(a)], [b, dip(b)], [(a + b) / 2, dip((a + b) / 2) + 19]], FLAG[i % 5]); }
    const cord = []; for (let x = 0; x <= w; x += 5) cord.push([x, dip(x)]); line(c, cord, '#083f4b', 1.6);
    c.fillStyle = lin(c, 0, D - 36, 0, D, ['rgba(10,60,50,0)', 'rgba(10,60,50,.18)']); c.fillRect(0, D - 36, w, 36); c.fillStyle = lin(c, 0, D, 0, h, ['#b9703a', '#95552a', '#6d3b1b']); c.fillRect(0, D, w, h - D); c.fillStyle = '#e2a56c'; c.fillRect(0, D, w, 2.5);
    c.strokeStyle = 'rgba(60,25,5,.16)'; c.lineWidth = 1; for (let q = D + 13; q < h; q += 13) { c.beginPath(); c.moveTo(0, q); c.lineTo(w, q); c.stroke(); }
  }

  // ---------- things used on several benches ----------
  function weight(c, x, y, size, label, fill) {   // a mass on a hook; y is the hook
    line(c, [[x, y], [x, y + 8]], '#41535a', 2.4); box(c, x - size / 2, y + 7, size, size * 0.86, 5, lin(c, x - size / 2, 0, x + size / 2, 0, fill || BRASS)); if (label) text(c, label, x, y + 8 + size * 0.43, size < 34 ? 12 : 14, fill ? '#fff' : INK);
  }
  const UNKNOWN = ['#6b56a0', '#8a74c0', '#58458a'];
  // A spring balance that lies along the x axis, hook at x = 0, scale from 0 to 5 N. now, top: the two pointers
  function balance(c, now, top, len = 128) {
    const X = v => 20 + v / 5 * (len - 38); line(c, [[0, 0], [10, 0]], '#41535a', 3); box(c, 8, -15, len, 30, 6, lin(c, 0, -15, 0, 15, ['#0d5c6b', '#2c8da0', '#0d5c6b'])); box(c, 14, -9, len - 12, 18, 3, '#fffdf5');
    for (let i = 0; i <= 25; i++) line(c, [[X(i / 5), -9], [X(i / 5), i % 5 ? -4 : 0]], INK, 1);
    if (top) line(c, [[X(top), -9], [X(top), 9]], '#f28a1b', 3); line(c, [[X(now), -8], [X(now), 8]], PINK, 2.4); line(c, [[len + 8, 0], [len + 18, 0]], '#41535a', 3); return X;
  }

  // ---------- the benches: each returns the place that the round view shows ----------
  function leverBench(c, g, s, look) {
    const px = g === TALL ? 3.4 : 5.7, x0 = (g.w - 100 * px) / 2, y = g === TALL ? 262 : 256, foot = g.desk + 30, px0 = x0 + s.cog * px, a = look.tilt * 1, at = (m, d) => [px0 + (m - s.cog) * px * Math.cos(a * RAD) - d * Math.sin(a * RAD), y + (m - s.cog) * px * Math.sin(a * RAD) + d * Math.cos(a * RAD)];
    oval(c, px0 + 6, foot + 8, 62, 8, 'rgba(0,0,0,.28)'); box(c, px0 - 48, foot, 96, 11, 4, '#33474f'); rod(c, px0 - 5, y + 18, 10, foot - y - 16); area(c, [[px0, y + 7], [px0 + 13, y + 28], [px0 - 13, y + 28]], '#33474f');
    [[x0 - 4, 14], [x0 + 100 * px + 4, -14]].forEach(([x, d]) => line(c, [[x, y], [x + d * 0.6, y]], TEAL, 3));   // two marks on the wall, at the height of a level rule
    turned(c, px0, y, a, () => {
      box(c, -s.cog * px, -8, 100 * px, 16, 2, lin(c, 0, -8, 0, 8, WOOD)); for (let m = 0; m <= 100; m += g === TALL ? 2 : 1) line(c, [[(m - s.cog) * px, -8], [(m - s.cog) * px, m % 10 ? m % 5 ? -5 : -3 : -1]], '#5e3416', m % 10 ? 0.7 : 1.2);
      for (let m = 10; m < 100; m += 10) text(c, String(m), (m - s.cog) * px, 3.6, g === TALL ? 9.5 : 11, '#5e3416');
    });
    const [lx, ly] = at(s.cog - s.arm, 0), [rx, ry] = at(s.pos, 0), hang = 54;
    [[lx, ly], [rx, ry]].forEach(([x, Y]) => line(c, [[x, Y - 9], [x, Y + hang]], '#5e3416', 1.6)); weight(c, lx, ly + hang, 40, s.X ? '?' : s.load + ' g', s.X ? UNKNOWN : null); weight(c, rx, ry + hang, 34 + s.eff / 25, s.eff + ' g');
    disc(c, px0, y, 3.4, PINK); return [rx, ry - 9];
  }
  const CARD = ['#ffd46b', '#f7b733'];
  function cardBench(c, g, s, look) {
    const px = g === TALL ? 11.5 : 14, x = g === TALL ? 132 : 200, y = g === TALL ? 92 : 78, k = K.card(s), h = k.holes[s.hole - 1], m = K.centre(k.shape), a = Math.atan2(m.x - h[0], -(m.y - h[1])) / RAD, p = q => [(q[0] - h[0]) * px, (h[1] - q[1]) * px], turn = a + look.swing;
    box(c, x - 26, y - 20, 52, 34, 6, '#0d5c6b'); disc(c, x - 18, y - 12, 2, '#cfe6ea'); disc(c, x + 18, y - 12, 2, '#cfe6ea');
    const mark = K.plumb(s), low = Math.hypot(mark - h[0], h[1]) * px;
    turned(c, x + 4, y + 6, turn, () => area(c, k.shape.map(p), 'rgba(10,60,50,.18)'));
    turned(c, x, y, turn, () => {
      area(c, k.shape.map(p), lin(c, 0, -20, 0, 180, CARD)); const w = k.shape[1][0], [ex, ey] = p([0, 0]);
      box(c, ex, ey - 9, w * px, 9, 0, 'rgba(255,253,245,.85)'); for (let i = 0; i <= w; i++) line(c, [[ex + i * px, ey], [ex + i * px, ey - (i % 5 ? 4 : 8)]], '#5e3416', 1); k.holes.forEach((q, i) => { const [hx, hy] = p(q), to = Math.atan2(h[1] - m.y - hy / px, m.x - h[0] - hx / px) + 35 * RAD; disc(c, hx, hy, 3.6, i === s.hole - 1 ? '#0d5c6b' : '#e2f3ea'); text(c, String(i + 1), hx + Math.cos(to) * 13, hy + Math.sin(to) * 13, 12, '#5e3416'); });   // each number stands on the card, a little to one side of the plumb line of its hole
    });
    const end = g.desk - 26; line(c, [[x, y], [x, end]], PINK, 1.8); area(c, [[x - 8, end], [x + 8, end], [x, end + 22]], '#41535a'); disc(c, x, y, 5, '#41535a'); disc(c, x - 1.4, y - 1.6, 1.6, '#fff'); return [x, y + low];
  }
  function knotBench(c, g, s) {
    const D = 250, L = g === TALL ? 70 : 246, R = L + D, y = g === TALL ? 74 : 62, a = K.lean(s), t = v => Math.tan(v * RAD), H = D / (t(a.p) + t(a.q)), x = L + H * t(a.p), from = y - 12, Y = from + H, r = 46, up = v => (v - 90) * RAD;
    const wheel = (X, side) => { box(c, X - 4, y - 32, 8, 32, 2, '#41535a'); disc(c, X, y, 13, '#33474f'); disc(c, X, y, 9.5, '#cfe0e4'); disc(c, X, y, 3, '#33474f'); };
    box(c, L - 44, y - 38, D + 88, 9, 4, '#7a4320'); wheel(L); wheel(R);
    c.fillStyle = 'rgba(255,253,245,.92)'; c.beginPath(); c.moveTo(x, Y); c.arc(x, Y, r, up(-a.p), up(a.q)); c.fill(); for (let q = 0; q <= a.p + a.q; q += 10) { const w = up(q - a.p); line(c, [[x + Math.cos(w) * r, Y + Math.sin(w) * r], [x + Math.cos(w) * (r - 7), Y + Math.sin(w) * (r - 7)]], INK, 1); } text(c, 'θ', x + Math.cos(up((a.q - a.p) / 2)) * 26, Y + Math.sin(up((a.q - a.p) / 2)) * 26, 16, PINK);
    line(c, [[L - 13, y + 46], [L - 13, y], [L - 6, y - 11], [L + 3, y - 12.6]], '#5e3416', 2); line(c, [[R + 13, y + 46], [R + 13, y], [R + 6, y - 11], [R - 3, y - 12.6]], '#5e3416', 2);
    line(c, [[L, from], [x, Y]], '#5e3416', 2.2); line(c, [[R, from], [x, Y]], '#5e3416', 2.2); line(c, [[x, Y], [x, Y + 22]], '#5e3416', 2.2); disc(c, x, Y, 4.6, PINK);
    weight(c, L - 13, y + 44, 38, s.P + ' N'); weight(c, R + 13, y + 44, 38, s.Q + ' N'); weight(c, x, Y + 20, 40, s.pair == null ? s.S + ' N' : '?', s.pair == null ? null : UNKNOWN); text(c, 'P', L - 13, y + 100, 15, INK); text(c, 'Q', R + 13, y + 100, 15, INK);
    const w = up(a.q); return [x + Math.cos(w) * r, Y + Math.sin(w) * r];
  }
  const TOP = { wood: ['#d79a5c', '#a9692f'], glass: ['#dff4f8', '#8fbcc8'], sand: ['#c9a27a', '#8d6844'], rollers: ['#d79a5c', '#a9692f'], hidden: ['#cbbce6', '#8a74c0'] };
  function blockBench(c, g, s) {
    const y = g.desk + 8, x0 = 14, w = g.w - 28, roll = s.base === 'rollers' && !s.mu && !s.plain, lift = roll ? 9 : 0, x = (g === TALL ? 26 : 90) + K.slid(s) * 34, bw = 92, bh = 40, top = y - lift - bh, look = s.plain || s.mu ? 'hidden' : s.base;
    oval(c, g.w / 2, y + 34, g.w * 0.46, 9, 'rgba(0,0,0,.25)'); box(c, x0, y, w, 18, 3, lin(c, 0, y, 0, y + 18, TOP[look])); [x0 + 16, x0 + w - 34].forEach(q => box(c, q, y + 18, 18, 14, 2, '#6d3b1b'));
    if (look === 'sand') for (let i = 0; i < w / 5; i++) disc(c, x0 + 4 + i * 5, y + 3 + (i * 7) % 11, 0.9, 'rgba(60,30,10,.55)'); if (look === 'glass') line(c, [[x0 + 6, y + 3], [x0 + w - 6, y + 3]], 'rgba(255,255,255,.9)', 2);
    if (roll) for (let i = 0; i < 5; i++) { const q = x + 8 + i * 19; disc(c, q, y - 4.5, 4.5, '#5c7078'); disc(c, q - 1, y - 6, 1.4, '#fff'); }
    box(c, x, top, bw, bh, 4, lin(c, 0, top, 0, top + bh, ['#e2ad74', '#a4683a'])); text(c, s.mu ? 'W' : s.block + ' N', x + bw / 2, top + bh / 2 + 1, 16, '#3b1d08'); for (let i = 0; i < s.put; i++) { const q = top - 13 * (i + 1); box(c, x + 18, q, bw - 36, 12, 2, lin(c, x + 18, 0, x + bw - 18, 0, BRASS)); text(c, '1 N', x + bw / 2, q + 6.5, 10.5, INK); }
    const Y = y - lift - 20, X = x + bw; line(c, [[X, Y], [X + 26, Y]], '#5e3416', 2); disc(c, X, Y, 3, '#41535a'); let to; c.save(); c.translate(X + 26, Y); to = balance(c, K.pull(s), K.highest(s), g === TALL ? 150 : 190); c.restore();
    const end = X + 26 + (g === TALL ? 168 : 208); box(c, end, Y - 11, 22, 22, 8, '#c98a5b'); return [X + 26 + to(K.highest(s)), Y - 9];
  }
  function slopeBench(c, g, s) {
    const len = g === TALL ? 330 : 400, x = g === TALL ? 26 : 52, y = g.desk + 20, a = s.angle, cos = Math.cos(a * RAD), sin = Math.sin(a * RAD), X = x + len * cos, Y = y - len * sin; let to;
    oval(c, x + len / 2, y + 12, len * 0.52, 8, 'rgba(0,0,0,.25)'); box(c, x - 14, y + 2, len + 24, 9, 3, '#6d3b1b'); if (sin > 0.02) { rod(c, X - 26 * cos - 5, Y + 26 * sin, 10, y - Y - 26 * sin + 2); }
    c.fillStyle = 'rgba(255,253,245,.92)'; c.beginPath(); c.moveTo(x, y); c.arc(x, y, 62, -a * RAD, 0); c.fill(); for (let q = 0; q <= a; q += 5) line(c, [[x + 62 * Math.cos(q * RAD), y - 62 * Math.sin(q * RAD)], [x + 55 * Math.cos(q * RAD), y - 55 * Math.sin(q * RAD)]], INK, 1);
    turned(c, x, y, -a, () => {
      box(c, -8, -10, len + 8, 11, 3, lin(c, 0, -10, 0, 1, ['#e2ad74', '#a4683a'])); box(c, len - 12, -46, 10, 38, 3, '#41535a'); const R = 21, at = g === TALL ? 126 : 170, b = g === TALL ? 128 : 160;
      disc(c, at, -10 - R, R, lin(c, at - R, 0, at + R, 0, STEEL)); disc(c, at, -10 - R, 5, '#33474f'); line(c, [[at, -10 - R], [len - 12 - b - 18, -10 - R]], '#5e3416', 2);
      c.save(); c.translate(len - 12 - b - 18, -10 - R); to = balance(c, K.along(s), 0, b); c.restore(); to = [len - 12 - b - 18 + to(K.along(s)), -10 - R - 9];
    });
    const half = a / 2 * RAD, far = a ? Math.max(84, 11 / Math.sin(half)) : 0;   // on a gentle slope the number stands further out, where it has room below the board
    const X1 = x + (a ? far * Math.cos(half) + 10 : 60), Y1 = y - (a ? far * Math.sin(half) : 22); box(c, X1 - 18, Y1 - 9, 36, 17, 5, 'rgba(255,253,245,.92)'); text(c, a + '°', X1 + 1, Y1, 16, PINK); return [x + to[0] * cos + to[1] * sin, y - to[0] * sin + to[1] * cos];
  }
  const BALL = { wood: '#c98a4b', glass: '#7fc4d6', steel: '#7f8f95' };
  function beamBench(c, g, s, look) {
    const x = g === TALL ? 195 : 210, y = g === TALL ? 240 : 128, arm = g === TALL ? 112 : 124, foot = g.desk + 28, a = look.lean, hang = g === TALL ? 142 : 176, end = s2 => [x + s2 * arm * Math.cos(a * RAD), y + s2 * arm * Math.sin(a * RAD)], tip = g === TALL ? 122 : 160;
    oval(c, x + 4, foot + 9, 92, 9, 'rgba(0,0,0,.28)'); box(c, x - 78, foot - 4, 156, 13, 5, '#33474f'); rod(c, x - 5, y, 10, foot - y - 2); box(c, x - 34, y + tip - 5, 68, 17, 4, '#fffdf5'); for (let i = 0; i <= 20; i++) line(c, [[x - 30 + i * 3, y + tip - 4], [x - 30 + i * 3, y + tip + (i % 5 ? 0 : 4)]], INK, 0.9);
    [-1, 1].forEach(q => {
      const [X, Y] = end(q), P = Y + hang; line(c, [[X, Y], [X - 40, P]], '#7f8f95', 1.5); line(c, [[X, Y], [X + 40, P]], '#7f8f95', 1.5);
      if (q < 0) { const r = s.one || s.ball === 'steel' ? 7 : 7; for (let i = 0; i < s.n; i++) disc(c, X - 20 + (i % 3) * 14 + (i > 2 ? 7 : 0), P - 30 - (i > 2 ? 12 : 0), r, s.one ? '#8a74c0' : BALL[s.ball]); box(c, X - 28, P - 26, 56, 25, 3, lin(c, X - 28, 0, X + 28, 0, ['#0d5c6b', '#2c8da0', '#0d5c6b'])); }
      else { let col = [X - 30, X - 12, X + 6, X + 20], k = [0, 0, 0, 0]; K.WEIGHTS.forEach((w, i) => { if (!s.used[i]) return; const n = i < 3 ? 0 : i < 5 ? 1 : i < 8 ? 2 : 3, W = [17, 16, 12, 10][n], h = [15, 13, 10, 6][n] - (i === 3 || i === 0 ? 0 : 2); k[n] += h + 1; box(c, col[n], P - k[n], W, h, 2, lin(c, col[n], 0, col[n] + W, 0, n === 3 ? STEEL : BRASS)); }); }
      c.fillStyle = lin(c, X - 44, 0, X + 44, 0, BRASS); c.beginPath(); c.moveTo(X - 46, P); c.lineTo(X + 46, P); c.quadraticCurveTo(X, P + 20, X - 46, P); c.fill();
    });
    turned(c, x, y, a, () => { area(c, [[-arm - 4, -3], [0, -11], [arm + 4, -3], [arm + 4, 4], [0, 9], [-arm - 4, 4]], lin(c, 0, -11, 0, 9, ['#ffe3a0', '#b07a1c'])); [-arm, 0, arm].forEach(q => disc(c, q, 0, 4, '#41535a')); });
    const nx = x - 30 + look.needle * 3; line(c, [[x, y], [nx, y + tip - 2]], PINK, 2.4); return [nx, y + tip];
  }

  // ---------- the round view ----------
  function lens(c, x, y, r, to, inside) { if (to) { c.setLineDash([5, 5]); line(c, [[x, y], to], PINK, 1.6); c.setLineDash([]); } disc(c, x + 3, y + 5, r + 7, 'rgba(10,60,50,.22)'); disc(c, x, y, r + 7, lin(c, 0, y - r, 0, y + r, ['#1b7384', '#083f4b'])); c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); inside(); c.restore(); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.6; c.beginPath(); c.arc(x, y, r - 1, Math.PI * 1.05, Math.PI * 1.55); c.stroke(); }
  // A scale from left to right, close to the value v at x. part: lines to one number, mid: longer line, times: what one number counts
  function scale(c, x, y, r, v, px, part, mid, most, times = 1) { for (let q = Math.ceil((v - r / px) * part - 1e-9); q <= (v + r / px) * part; q++) { if (q < 0 || q > most * part) continue; const X = x + (q / part - v) * px, big = q % part === 0; line(c, [[X, y], [X, y + (big ? 28 : q % mid ? 13 : 21)]], INK, big ? 2.2 : 1.2); if (big) text(c, String(q / part * times), X, y + 42, 20, INK); } }
  const REACH = 330;   // radius of the protractor in the close-up
  function view(c, g, s, look, to) {
    const [x, y, r] = g.view[s.kind]; lens(c, x, y, r, to, () => {
      const paper = (fill, Y = y - 12) => { c.fillStyle = '#eef6f3'; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.fillStyle = fill; c.fillRect(x - r, Y, 2 * r, 2 * r); }, unit = u => text(c, u, x, y + r * 0.76, 15, '#46606a');
      if (s.kind === 'lever') { paper('#ffdf96'); scale(c, x, y - 12, r, s.pos, r / 1.35, 10, 5, 100); line(c, [[x, y - r], [x, y + 4]], PINK, 3); area(c, [[x - 7, y - 24], [x + 7, y - 24], [x, y - 11]], PINK); unit('cm'); }
      if (s.kind === 'card') { const k = K.card(s), v = K.plumb(s); paper('#ffd46b', y - r); c.fillStyle = '#fffdf5'; c.fillRect(x - r, y - 16, 2 * r, r + 16); scale(c, x, y - 16, r, v, r / 1.35, 10, 5, k.shape[1][0]); const h = k.holes[s.hole - 1], d = (h[0] - v) / h[1]; line(c, [[x + d * (r - 16), y - r], [x - d * 18, y + 2]], PINK, 3); unit('cm'); }
      if (s.kind === 'knot') { const v = K.between(s), Y = y + REACH - 10, at = (q, R) => { const w = (q - v) * RAD; return [x + Math.sin(w) * R, Y - Math.cos(w) * R]; }; c.fillStyle = '#eef6f3'; c.fillRect(x - r, y - r, 2 * r, 2 * r); disc(c, x, Y, REACH + 14, '#fffdf5'); for (let q = Math.ceil(v - 22); q <= v + 22; q++) { if (q < 0) continue; const big = q % 10 === 0; line(c, [at(q, REACH + 14), at(q, REACH + 14 - (big ? 28 : q % 5 ? 13 : 21))], INK, big ? 2.2 : 1.1); if (big) text(c, String(q), ...at(q, REACH - 28), 19, INK); } line(c, [[x, y - r], [x, y + 2]], PINK, 3); text(c, 'θ °', x, y + r * 0.72, 16, '#46606a'); }
      if (s.kind === 'block' || s.kind === 'slope') { const top = s.kind === 'block' ? K.highest(s) : K.along(s), px = r / 0.62; paper('#fffdf5'); scale(c, x, y - 12, r, top, px, 10, 5, 5); if (s.kind === 'block') { const X = x + (K.pull(s) - top) * px; area(c, [[x - 7, y - 26], [x + 7, y - 26], [x, y - 12]], '#f28a1b'); line(c, [[x, y - 12], [x, y + 22]], '#f28a1b', 2.6); line(c, [[X, y - r], [X, y - 13]], PINK, 3); } else { line(c, [[x, y - r], [x, y + 8]], PINK, 3); } unit('N'); }
      if (s.kind === 'beam') { const px = r / 3.4; paper('#fffdf5'); scale(c, x, y - 12, r, look.needle / 5, px * 5, 5, 5, 4, 5); const X = x + (s.rest - look.needle) * px; area(c, [[X, y + 42], [X + 8, y + 56], [X - 8, y + 56]], '#f28a1b'); line(c, [[x, y - r], [x, y + 2]], PINK, 3); }
    });
  }

  // ---------- drawings for the Plot step ----------
  // X, Y: from cm or N to the canvas. The card upright, with its holes, and a line from each hole to the mark that was read
  function cardPlan(c, X, Y, k, rows) {
    area(c, k.shape.map(p => [X(p[0]), Y(p[1])]), 'rgba(255,201,74,.38)'); line(c, [...k.shape, k.shape[0]].map(p => [X(p[0]), Y(p[1])]), '#8a5a14', 1.8);
    rows.forEach(o => { const h = k.holes[o.x - 1]; line(c, [[X(h[0]), Y(h[1])], [X(o.r[0]), Y(0)]], TEAL, 1.6); disc(c, X(o.r[0]), Y(0), 3.4, TEAL); }); k.holes.forEach((h, i) => { disc(c, X(h[0]), Y(h[1]), 3.6, '#fff'); c.strokeStyle = '#8a5a14'; c.lineWidth = 1.4; c.beginPath(); c.arc(X(h[0]), Y(h[1]), 3.6, 0, TAU); c.stroke(); text(c, String(i + 1), X(h[0]) + 10, Y(h[1]) - 7, 12, '#5e3416'); });
  }
  function arrow(c, x0, y0, x1, y1, color, width) { const a = Math.atan2(y1 - y0, x1 - x0); line(c, [[x0, y0], [x1, y1]], color, width); area(c, [[x1, y1], [x1 - 11 * Math.cos(a - 0.4), y1 - 11 * Math.sin(a - 0.4)], [x1 - 11 * Math.cos(a + 0.4), y1 - 11 * Math.sin(a + 0.4)]], color); }
  // Two sides of the parallelogram, faint guides beside the others are left to the student. ring: the far corner as the student set it
  function armsPlan(c, X, Y, { p, q }, ring) {
    c.setLineDash([5, 4]); [p, q].forEach(e => line(c, [[X(e.x), Y(e.y)], [X(ring.x), Y(ring.y)]], '#46606a', 1.4)); c.setLineDash([]);
    arrow(c, X(0), Y(0), X(p.x), Y(p.y), TEAL, 3); arrow(c, X(0), Y(0), X(q.x), Y(q.y), TEAL, 3); arrow(c, X(0), Y(0), X(ring.x), Y(ring.y), PINK, 2.6); text(c, 'P', X(p.x * 0.8), Y(0) - 10, 15, TEAL); text(c, 'Q', X(q.x / 2) - 13, Y(q.y / 2) - 8, 15, TEAL); disc(c, X(0), Y(0), 4, INK);
  }

  /* ---------- pictures for setting up ---------- */
  const svg = (w, h, inside) => `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${inside}</svg>`;
  function flat(v, part, mid, px, unit, fill, times = 1) {   // a scale with a pink pointer, the value in the middle
    let s = `<rect x="0" y="62" width="320" height="92" fill="${fill}"/>`; for (let q = Math.max(0, Math.ceil((v - 160 / px) * part)); q <= (v + 160 / px) * part; q++) { const x = 160 + (q / part - v) * px, big = q % part === 0; s += `<path d="M${x.toFixed(1)} 62v${big ? 36 : q % mid ? 17 : 26}"/>`; if (big && x > 14 && x < 306) s += `<text x="${x.toFixed(1)}" y="122" style="font-size:20px">${q / part * times}</text>`; } return svg(320, 160, s + `<path d="M160 6v54M152 48l8 13 8-13" style="stroke:#c4126a;stroke-width:4"/><text class="unit" x="296" y="30">${unit}</text>`);
  }
  const rule = v => flat(v, 10, 5, 84, 'cm', '#ffdf96'), newtons = v => flat(v, 10, 5, 100, 'N', '#fffdf5'), pointer = v => flat(v / 5, 5, 5, 130, '', '#fffdf5', 5);
  function protractor(v) {   // the whole half circle small, and the place of the pointer in it large
    const R = 420, at = (q, r) => { const w = (q - v) * RAD; return (160 + Math.sin(w) * r).toFixed(1) + ' ' + (62 + R - Math.cos(w) * r).toFixed(1); }; let s = `<circle cx="160" cy="${62 + R}" r="${R}" fill="#fffdf5"/>`; for (let q = Math.max(0, Math.ceil(v - 22)); q <= v + 22; q++) { const big = q % 10 === 0; s += `<path d="M${at(q, R)}L${at(q, R - (big ? 32 : q % 5 ? 15 : 23))}"/>`; if (big) { const [x, y] = at(q, R - 52).split(' '); s += `<text x="${x}" y="${Number(y) + 6}" style="font-size:20px">${q}</text>`; } } return svg(320, 160, s + '<path d="M160 6v54M152 48l8 13 8-13" style="stroke:#c4126a;stroke-width:4"/><text class="unit" x="296" y="30">°</text>');
  }

  const api = { TALL, WIDE, PINK, INK, TEAL, room, leverBench, cardBench, knotBench, blockBench, slopeBench, beamBench, view, cardPlan, armsPlan, rule, newtons, pointer, protractor, line, disc, text, minus };
  root.ForceDraw = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
