/* Pictures for motion and oscillation: the wall with its border, eleven benches, the stopwatch, the timer of the light gate and the scale close up.
   Knows nothing about controls. Sizes are in scene units: 390 x 500 on a phone and 650 x 460 on a wide screen. Every bench is a strip 390 wide.
   There is one round view: the scale, the stopwatch or the timer. */
(function (root) {
  const K = root.MotionKernel || require('./kernel.js'), E = root.MotionPracticals || require('./practicals.js'), TAU = Math.PI * 2, RAD = K.RAD;
  const NUM = '"OL Barlow", "Segoe UI", Roboto, sans-serif';
  const TALL = { w: 390, h: 500, desk: 420, left: 0, view: [304, 112, 70], plate: [96, 82] };
  const WIDE = { w: 650, h: 460, desk: 380, left: 8, view: [528, 134, 86], plate: [528, 270] };
  const PINK = '#c4126a', INK = '#10282f', TEAL = '#0d5c6b', SUN = '#e08a1e', PLUM = '#6b2a78', STEEL = ['#5c7078', '#eef5f6', '#41535a'], WOOD = ['#f0c987', '#dba85a', '#b9823a'];

  // ---------- brush helpers ----------
  function lin(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; }
  function box(c, x, y, w, h, r, fill) { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
  function disc(c, x, y, r, fill) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function ring(c, x, y, r, color, width) { c.strokeStyle = color; c.lineWidth = width; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); }
  function oval(c, x, y, a, b, fill) { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, TAU); c.fill(); }
  function line(c, pts, color, width) { c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.stroke(); }
  function dash(c, pts, color, width) { c.setLineDash([5, 5]); line(c, pts, color, width); c.setLineDash([]); }
  function area(c, pts, fill) { c.fillStyle = fill; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.closePath(); c.fill(); }
  function text(c, s, x, y, size, color, align) { c.font = '600 ' + size + 'px ' + NUM; c.fillStyle = color; c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); }
  const metal = (c, x, y, w, h, r = 3) => box(c, x, y, w, h, r, lin(c, x, 0, x + w, 0, STEEL)), shade = (c, x, y, w) => oval(c, x, y, w, 7, 'rgba(60,20,10,.25)');
  function ball(c, x, y, r, color = '#4d6d7a') { const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r); g.addColorStop(0, '#fff'); g.addColorStop(0.35, color); g.addColorStop(1, INK); disc(c, x, y, r, g); }
  function plate(c, x, y, words) { c.font = '600 16px ' + NUM; const w = c.measureText(words).width + 26; box(c, x - w / 2, y - 14, w, 28, 8, '#083f4b'); box(c, x - w / 2 + 4, y - 10, w - 8, 20, 4, '#d9f2c4'); text(c, words, x, y + 0.5, 16, '#16302a'); }
  function flag(c, x, y, color = PINK) { line(c, [[x, y], [x, y - 34]], INK, 2); area(c, [[x, y - 34], [x + 17, y - 28], [x, y - 22]], color); }
  function turned(c, x, y, a, f) { c.save(); c.translate(x, y); c.rotate(a); f(); c.restore(); }
  // Slotted weights on a hanger. n: how many plates
  function weights(c, x, y, n, w = 26) { line(c, [[x, y - 16], [x, y]], INK, 2); for (let i = 0; i < n; i++) box(c, x - w / 2, y + i * 7, w, 6, 2, lin(c, x - w / 2, 0, x + w / 2, 0, ['#8a5a12', '#ffd46b', '#8a5a12'])); box(c, x - w / 2 - 2, y + n * 7, w + 4, 5, 2, '#5c3a0a'); }
  function gate(c, x, y0, y1, dark) { box(c, x - 5, y0, 10, y1 - y0, 3, '#33474f'); disc(c, x, y0 + 8, 4, dark ? '#5a1430' : '#ff3d5a'); }

  // ---------- room: painted once ----------
  function room(c, g) {
    const { w, h, desk: D } = g; c.clearRect(0, 0, w, h); c.fillStyle = lin(c, 0, 0, 0, D, ['#fff3dd', '#fde6c4', '#f6cf9f']); c.fillRect(0, 0, w, D);
    // a printed cloth along the top: zigzags and dots
    c.fillStyle = '#0d5c6b'; c.fillRect(0, 0, w, 26); for (let x = -13; x < w; x += 26) { area(c, [[x, 26], [x + 13, 5], [x + 26, 26]], '#ffc94a'); area(c, [[x + 6, 26], [x + 13, 15], [x + 20, 26]], '#c4126a'); disc(c, x + 26, 9, 3, '#fff3dd'); } c.fillStyle = '#6b2a78'; c.fillRect(0, 26, w, 4);
    for (let y = 64; y < D - 20; y += 52) for (let x = (Math.round((y - 64) / 52) % 2) * 30 + 16; x < w; x += 60) line(c, [[x - 6, y + 4], [x, y - 4], [x + 6, y + 4]], 'rgba(190,90,30,.13)', 2.4);
    c.fillStyle = lin(c, 0, D - 30, 0, D, ['rgba(120,50,10,0)', 'rgba(120,50,10,.2)']); c.fillRect(0, D - 30, w, 30);
    c.fillStyle = lin(c, 0, D, 0, h, ['#a65a2c', '#8a4520', '#5e2c12']); c.fillRect(0, D, w, h - D); c.fillStyle = '#d98b52'; c.fillRect(0, D, w, 2.5);
  }

  // ---------- the benches: B is where things stand. Each returns the place that the scale view shows, or null ----------
  const GHOST = 0.5;   // the film leaves a pale picture of the ball every half second
  const BENCH = {
    ramp(c, B, s) {
      const px = 1.58, x0 = 22, a = s.slope * RAD, top = B - 72 - K.BOARD * px * Math.sin(a), at = (q, up = 0) => [x0 + q * px * Math.cos(a) + up * Math.sin(a), top + q * px * Math.sin(a) - up * Math.cos(a)], end = at(K.BOARD); shade(c, 200, B + 4, 178);
      area(c, [at(2, -9), at(30, -9), [at(30)[0], B], [at(2)[0], B]], '#8a4a6a'); for (let y = B - 9; y > at(16, -9)[1]; y -= 11) line(c, [[at(2)[0], y], [at(30)[0], y]], '#f3d3e2', 1.4); box(c, end[0] - 16, end[1] + 6, 14, B - end[1] - 6, 2, '#33474f');
      turned(c, x0, top, a, () => { box(c, 0, 0, K.BOARD * px, 9, 2, lin(c, 0, 0, 0, 9, WOOD)); box(c, K.BOARD * px - 3, -16, 6, 20, 2, '#33474f'); for (let q = 0; q <= K.BOARD; q += 10) line(c, [[q * px, 1], [q * px, q % 50 ? 5 : 9]], INK, q % 50 ? 0.8 : 1.4); });
      for (let q = 50; q <= 200; q += 50) text(c, q, at(q)[0], at(q)[1] + 19, 13, INK);
      if (s.same) s = { ...s, look: 'ball' }; const x = t => s.z + K.accel(s) * t * t / 2, R = 8; for (let t = 0; t < s.t - 0.05; t += GHOST) { c.globalAlpha = 0.28; ball(c, ...at(x(t), R), R); c.globalAlpha = 1; line(c, [at(x(t), 26), at(x(t), 20)], PINK, 2); }
      flag(c, ...at(s.mark)); const q = Math.min(x(s.t), K.BOARD - 3), p = at(q, R); const body = s.look || s.body; if (body === 'slide') turned(c, ...p, a, () => box(c, -10, -6, 20, 14, 2, '#c4126a')); else { ball(c, ...p, R); const w = q * px / R; if (body === 'ring') { disc(c, ...p, R, '#8a5a12'); disc(c, ...p, R - 3, '#fde6c4'); } line(c, [[p[0] + Math.cos(w) * R * 0.35, p[1] + Math.sin(w) * R * 0.35], [p[0] + Math.cos(w) * R * 0.8, p[1] + Math.sin(w) * R * 0.8]], '#ffd46b', 2); }
      return null;
    },
    ticker(c, B, s) {
      const T = K.piece(s), all = K.gone(s, T * K.HOOK), k = Math.max(0, Math.min(1, s.t / (T * K.HOOK))), y = B - 176, X = 84 + 236 * K.gone(s, s.t) / all;   // the slope with the trolley
      area(c, [[14, y + 16], [376, y + 38], [376, y + 44], [14, y + 22]], '#dba85a'); const dy = q => (q - 14) * 22 / 362; box(c, 18, y - 14, 42, 28, 4, '#33474f'); disc(c, 39, y - 4, 5, s.phase === 'go' ? '#ff3d5a' : '#8fa3aa'); line(c, [[2, y + 8], [X - 22, y + 4 + dy(X)]], '#fff', 6); line(c, [[60, y + 9], [X - 22, y + 4 + dy(X)]], 'rgba(16,40,47,.6)', 1);
      turned(c, X, y + 6 + dy(X), Math.atan(22 / 362), () => { box(c, -24, -12, 48, 15, 4, TEAL); disc(c, -14, 5, 6, INK); disc(c, 14, 5, 6, INK); });
      // the pieces of tape, side by side
      const x0 = 34, step = 41, px = 6.4, n = s.phase === 'done' ? K.HOOK : 0; box(c, 16, B - 126, 350, 134, 4, '#fffdf5'); line(c, [[x0 - 8, B - 12], [x0 + step * 8 - 8, B - 12]], INK, 1.6); let to = null;
      for (let i = 1; i <= K.HOOK; i++) { const x = x0 + (i - 1) * step; text(c, i, x + 9, B - 2, 13, i === s.piece ? PINK : INK); if (i > n) continue; const h = K.strip(s, i) * px, on = i === s.piece; box(c, x, B - 12 - h, 18, h, 0, on ? '#ffe3a1' : '#e8eef0'); for (let q = 0; q <= s.gaps; q++) disc(c, x + 9, B - 12 - (K.gone(s, (i - 1) * T + q / s.hz) - K.gone(s, (i - 1) * T)) * px, 1.7, INK); if (on) { line(c, [[x + 21, B - 12], [x + 21, B - 12 - h]], PINK, 2); to = [x + 18, B - 12 - h]; } }
      return to;
    },
    trolley(c, B, s) {
      const px = 2.45, x0 = 52, y = B - 88, d = K.path(s, s.t).x * 100, X = x0 + d * px, fall = d * 0.42; box(c, 8, y, 338, 10, 2, lin(c, 0, y, 0, y + 10, WOOD)); [30, 318].forEach(x => box(c, x, y + 10, 12, B - y - 10, 2, '#7a4320')); for (let q = 0; q <= 110; q += 10) line(c, [[x0 + q * px, y + 1], [x0 + q * px, y + (q % 50 ? 5 : 9)]], INK, 1); [0, 50, 100].forEach(q => text(c, q, x0 + q * px, y + 19, 13, INK));
      const G = x0 + s.D * px, dark = Math.abs(d - s.D) < K.CARD / 2; gate(c, G, y - 58, y + 2, dark); ring(c, 356, y - 8, 9, '#5c7078', 4); line(c, [[X + 26, y - 17], [356, y - 17]], INK, 1.4); line(c, [[365, y - 8], [365, y + 6 + fall]], INK, 1.4); weights(c, 365, y + 20 + fall, Math.round(s.m / 20), 22);
      box(c, X - 30, y - 24, 58, 15, 4, PLUM); [-19, 17].forEach(q => disc(c, X + q, y - 6, 6, INK)); box(c, X - 6, y - 46, 12, 22, 1, '#fff'); line(c, [[X, y - 46], [X, y - 24]], PINK, 1.4); const rest = Math.max(0, 5 - Math.round(s.m / 20)); for (let i = 0; i < rest; i++) box(c, X - 28, y - 29 - i * 5, 18, 4, 1, '#d9a52c'); line(c, [[x0, y - 2], [x0, y + 8]], PINK, 2); return null;
    },
    coin(c, B, s) {
      const px = 15, x = 176, top = B - 128, on = K.slips(s), t = s.t, T = K.off(s), pull = Math.min(s.A * 50 * t * t, 13), far = on ? K.carried(s) : null, ride = !on || t < T; shade(c, x, B + 3, 80);
      const move = !on ? s.A * 50 * t * t : t < T ? s.mu * K.G * t * t / 2 : far, drop = ride ? 0 : Math.min(1, ((t - T) / 0.16) ** 2), inside = K.falls(s), way = ride ? move : inside ? far : far + (t - T) * 14, X = x + Math.min(way, 9) * px, Y = top - 7 + drop * (inside ? 118 : 131);
      const glass = () => { c.fillStyle = 'rgba(160,215,225,.32)'; c.beginPath(); c.moveTo(x - 56, top); c.lineTo(x - 46, B); c.lineTo(x + 46, B); c.lineTo(x + 56, top); c.fill(); line(c, [[x - 56, top], [x - 46, B], [x + 46, B], [x + 56, top]], '#5aa5b5', 2.6); };
      const coin = () => { box(c, X - 15, Y, 30, 6, 2, lin(c, X - 15, 0, X + 15, 0, ['#a9780c', '#ffd46b', '#a9780c'])); }; if (inside) coin(); glass();
      const q = x + pull * px; if (q < 420) { box(c, q - 75, top - 2, 150, 4, 1, PINK); line(c, [[q + 75, top], [q + 100, top]], INK, 1.6); area(c, [[q + 100, top - 6], [q + 112, top], [q + 100, top + 6]], INK); } if (!inside) coin(); return null;
    },
    shot(c, B, s) {
      const px = 1.42, x0 = 20, X = q => x0 + q * px, m = X(s.zero), a = s.ang * RAD, R = K.range(s), y = B - 26, F = K.flight(s), at = t => [m + s.v * 100 * Math.cos(a) * t * px, y - (s.v * 100 * Math.sin(a) * t - K.G * t * t / 2) * px]; box(c, x0 - 8, B - 22, 366, 20, 2, '#ffdf96'); for (let q = 0; q <= 250; q += 10) line(c, [[X(q), B - 22], [X(q), B - (q % 50 ? 17 : 12)]], INK, q % 50 ? 0.8 : 1.4); [50, 100, 150, 200, 250].forEach(q => text(c, q, X(q), B - 7, 12, INK));
      const n = Math.min(s.t, F); for (let t = 0; t < n; t += 0.025) disc(c, ...at(t), 1.8, 'rgba(196,18,106,.55)'); shade(c, m, B - 20, 14); turned(c, m, y, -a, () => { metal(c, -36, -7, 38, 14, 3); box(c, -40, -9, 10, 18, 3, TEAL); }); disc(c, m, y, 5, INK); line(c, [[m, y], [m, B - 14]], PINK, 2); if (s.phase !== 'rest') ball(c, ...at(n), 6); if (s.phase !== 'done') return null; line(c, [[X(s.zero + R), y + 6], [X(s.zero + R), B - 12]], PINK, 2.4); return [X(s.zero + R), B - 24];
    },
    double(c, B, s) {
      const px = 1.72, a = K.LEFT * RAD, b = s.right * RAD, M = [30 + 100 * px * Math.cos(a), B - 58], left = (q, up = 0) => [M[0] - q * px * Math.cos(a) + up * Math.sin(a), M[1] - q * px * Math.sin(a) - up * Math.cos(a)], right = (q, up = 0) => [M[0] + q * px * Math.cos(b) - up * Math.sin(b), M[1] - q * px * Math.sin(b) - up * Math.cos(b)], q = K.legs(s), R = 7; shade(c, 200, B + 4, 178);
      box(c, left(97)[0], left(97)[1] + 6, 14, B - left(97)[1] - 6, 2, '#8a4a6a'); box(c, right(100)[0] - 14, right(100)[1] + 6, 14, B - right(100)[1] - 6, 2, '#8a4a6a'); box(c, M[0] - 9, M[1] + 5, 18, B - M[1] - 5, 2, '#8a4a6a'); [left, right].forEach(f => { area(c, [f(0), f(100), f(100, -8), f(0, -8)], '#dba85a'); line(c, [f(0), f(100)], '#8a5a20', 1.4); });
      for (let i = 0; i <= 100; i += 5) line(c, [right(i, -1), right(i, i % 20 ? -4 : -8)], INK, i % 20 ? 0.8 : 1.4); [20, 40, 60, 80].forEach(i => text(c, i, ...right(i, -18), 12, INK)); const high = (p, words) => { dash(c, [p, [p[0], M[1]]], PLUM, 1.5); box(c, p[0] - 11, M[1] + 18, 22, 18, 4, 'rgba(255,247,230,.92)'); text(c, words, p[0], M[1] + 27, 15, PLUM); }; high(left(q.down), 'h₁');   // the names stand under the boards, clear of the numbers of the scale
      const d = t => K.path(s, t).x * 100, at = w => (w <= q.down ? left(q.down - w, R) : right(w - q.down, R)); for (let t = 0; t < s.t - 0.05; t += GHOST / 2) { c.globalAlpha = 0.25; ball(c, ...at(d(t)), R); c.globalAlpha = 1; } const w = d(s.t); ball(c, ...at(w), R); if (s.phase !== 'done') return null;
      const e = Math.min(100, w - q.down), p = right(e); high(p, 'h₂'); line(c, [right(e, -9), right(e, 18)], PINK, 2.4); return right(e, 18);
    },
    drop(c, B, s) {
      const px = 2.1, P = [190, B - 46 - 80 * px], a = K.wide(s) * Math.cos(TAU * s.t / K.period(s)), at = q => [P[0] - Math.sin(q) * s.L * px, P[1] + Math.cos(q) * s.L * px], p = at(a), low = at(0), R = s.d * px * 1.7; shade(c, 190, B + 3, 90); metal(c, 58, P[1] - 14, 9, B - P[1] + 14); box(c, 34, B - 6, 58, 10, 3, '#33474f'); metal(c, 58, P[1] - 8, 138, 7);
      const h0 = at(K.wide(s)); dash(c, [[h0[0] - 24, low[1]], [low[0] + 60, low[1]]], PLUM, 1.4); dash(c, [[h0[0] - 24, h0[1]], [low[0], h0[1]]], PLUM, 1.4); line(c, [[h0[0] - 20, low[1]], [h0[0] - 20, h0[1]]], PLUM, 1.6); text(c, 'h', h0[0] - 30, (low[1] + h0[1]) / 2, 16, PLUM);
      line(c, [[low[0] - 17, B + 2], [low[0] - 17, low[1] - 16]], '#33474f', 5); line(c, [[low[0] + 17, B + 2], [low[0] + 17, low[1] - 16]], '#33474f', 5); line(c, [[low[0] - 24, B + 2], [low[0] + 24, B + 2]], '#33474f', 6); line(c, [[low[0] - 15, low[1]], [low[0] + 15, low[1]]], '#ff3d5a', 1.8); line(c, [P, p], INK, 1.4); ball(c, ...p, R, '#b0761a'); return null;
    },
    spring(c, B, s) {
      const x = 196, top = B - 222, m = s.hang + s.load, rest = 62 + Math.min(80, m * 9.8 / s.k * 0.52), y = top + rest + K.path(s, s.t).x * 8 * (s.phase === 'rest' ? 0 : 1), n = 13; shade(c, 180, B + 3, 90); metal(c, 88, top - 14, 9, B - top + 14); box(c, 60, B - 6, 64, 10, 3, '#33474f'); metal(c, 88, top - 8, 122, 7);
      const pts = [[x, top], [x, top + 6]]; for (let i = 0; i < n * 2; i++) pts.push([x + (i % 2 ? 11 : -11), top + 8 + (i + 0.5) * (y - top - 16) / (n * 2)]); pts.push([x, y - 7], [x, y]); line(c, pts, '#41535a', 2.4); weights(c, x, y + 16, Math.round(s.load / 50), 36); line(c, [[x + 24, y + 12], [x + 46, y + 12]], PINK, 2.4); line(c, [[x, y + 12], [x + 24, y + 12]], INK, 1.2); dash(c, [[x + 30, top + rest + 12], [x + 78, top + rest + 12]], PLUM, 1.6); return null;
    },
    tube(c, B, s) {
      const x = 190, px = 8.4, W = 62, top = B - 178, L = B - 154, w = s.d * px * 0.62, deep = Math.min(17.2, K.sinks(s)), y = L + (deep + (s.phase === 'rest' ? 0 : K.path(s, s.t).x)) * px, col = { 0.79: 'rgba(200,190,235,.6)', 1.26: 'rgba(240,205,130,.6)' }[s.rho] || 'rgba(110,180,225,.55)'; shade(c, x, B + 3, 84); box(c, x - W, L, 2 * W, B - L, 8, col);
      c.fillStyle = 'rgba(235,248,252,.75)'; c.fillRect(x - w, y - 18 * px, 2 * w, 18 * px); for (let i = 0; i < s.shot; i++) ball(c, x - w + 4.6 + (i % 3) * (w - 4.6), y - 5 - (i / 3 | 0) * 7, 3.8, '#5c6b72');
      line(c, [[x - w - 3, y - 18 * px], [x - w, y - 18 * px], [x - w, y], [x + w, y], [x + w, y - 18 * px], [x + w + 3, y - 18 * px]], '#4b8fa0', 2); line(c, [[x - w, y - deep * px], [x + w, y - deep * px]], PINK, 2.4);
      line(c, [[x - W, top], [x - W, B - 4], [x - W + 4, B], [x + W - 4, B], [x + W, B - 4], [x + W, top]], '#5aa5b5', 3); line(c, [[x - W + 2, L], [x - w - 2, L]], '#2f7fa8', 1.4); line(c, [[x + w + 2, L], [x + W - 2, L]], '#2f7fa8', 1.4); return null;
    },
    whirl(c, B, s) {
      const x = 195, y = B - 150, rx = s.r * 2.5, ry = 30, w = TAU * s.t / K.period(s), at = q => [x + Math.cos(q) * rx, y + Math.sin(q) * ry], p = at(w), cut = s.cut == null ? null : at(s.cut); c.setLineDash([4, 6]); c.strokeStyle = 'rgba(107,42,120,.45)'; c.lineWidth = 1.6; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.stroke(); c.setLineDash([]); const back = Math.sin(w) < 0, bung = q => { box(c, q[0] - 11, q[1] - 8, 22, 16, 4, '#8a3324'); box(c, q[0] - 11, q[1] - 8, 22, 5, 3, '#c25a3c'); };
      if (cut) { const f = (w - s.cut), q = [cut[0] - Math.sin(s.cut) * rx * f, cut[1] + Math.cos(s.cut) * ry * f]; dash(c, [cut, [cut[0] - Math.sin(s.cut) * rx * 3, cut[1] + Math.cos(s.cut) * ry * 3]], PINK, 2); if (s.phase !== 'done') bung(q); } else { if (back) bung(p); line(c, [[x, y], p], INK, 1.6); }
      const low = cut ? 40 : 0; line(c, [[x, y], [x, y + 86 + low]], INK, 1.6); box(c, x - 6, y - 2, 12, 62, 4, 'rgba(120,200,215,.85)'); box(c, x - 13, y + 22, 26, 30, 9, '#a8653a'); [0, 1, 2, 3].forEach(i => line(c, [[x - 10, y + 27 + i * 7], [x + 10, y + 27 + i * 7]], '#7c4522', 1.2)); line(c, [[x - 6, y + 70 + low], [x + 6, y + 70 + low]], PINK, 3); weights(c, x, Math.min(B - 40, y + 92 + low), Math.round(s.load / 25), 34); if (!cut && !back) bung(p); return null;
    },
    rule(c, B, s) {
      const px = 5.6, R = s.r * px, w = s.w * px, x = 195, y = B - R - 2, q = (s.phase === 'rest' ? 0 : K.path(s, s.t).x) * RAD, C = [x + Math.sin(q) * R, y - Math.cos(q) * R]; shade(c, x, B + 3, 60); disc(c, x, y, R, '#7f939b'); disc(c, x, y, R * 0.8, '#5e2c12'); ring(c, x, y, R, '#41535a', 1.6); [-1, 1].forEach(m => oval(c, x + m * (R * 0.7 + 7), B - 3, 9, 6, '#3c8f5a'));
      turned(c, C[0], C[1], q, () => { const shift = -R * q; box(c, shift - K.STICK * px / 2, -w - 1, K.STICK * px, w + 1, 1, '#ffdf96'); for (let i = 0; i <= 50; i++) line(c, [[shift + (i - 25) * px, -w - 1], [shift + (i - 25) * px, -w + (i % 10 ? 0.6 : 2.6)]], INK, i % 10 ? 0.5 : 1.2); }); return null;
    }
  };
  // What is written on the small plate
  const PLATE = { ramp: s => s.mark + ' cm', ticker: s => s.hz + ' /s', trolley: s => 'm = ' + s.m + ' g', coin: s => 'a = ' + s.A + ' m/s²', shot: s => 'θ = ' + s.ang + '°', double: s => 'h₁ = ' + s.h + ' cm', drop: s => 'h = ' + s.h + ' cm', spring: s => s.load + ' g', tube: s => s.shot + ' g', whirl: s => s.load + ' g', rule: s => 'r = ' + s.r + ' cm' };
  // look.free: free work
  function draw(c, g, s) {
    c.save(); c.translate(g.left, 0); const to = BENCH[s.kind](c, g.desk + 26, s); c.restore(); plate(c, ...g.plate, PLATE[s.kind](s));
    if (E.timed(s.kind)) watch(c, g, E.watchOf(s), s.watch.on); else if (s.kind === 'trolley' || s.kind === 'drop') timer(c, g, s); else if (to) view(c, g, E.reads(s), RULED[s.kind === 'shot' ? 'tape' : 'rule'], [to[0] + g.left, to[1]]);
  }

  // ---------- the stopwatch and the timer ----------
  function watch(c, g, t, on) {
    const [x, y, r] = g.view; box(c, x - 9, y - r - 17, 18, 16, 3, '#8a5a12'); turned(c, x, y, 0.7, () => box(c, -5, -r - 13, 10, 12, 2, '#8a5a12')); disc(c, x + 3, y + 5, r + 4, 'rgba(60,20,10,.25)'); disc(c, x, y, r + 4, lin(c, 0, y - r, 0, y + r, ['#ffd46b', '#b9823a'])); disc(c, x, y, r - 3, '#fffdf5');
    for (let i = 0; i < 60; i++) { const a = i * 6 * RAD, n = i % 5 ? 4 : 9; line(c, [[x + Math.sin(a) * (r - 6), y - Math.cos(a) * (r - 6)], [x + Math.sin(a) * (r - 6 - n), y - Math.cos(a) * (r - 6 - n)]], INK, i % 5 ? 0.8 : 1.8); } [15, 30, 45, 60].forEach(n => { const a = n * 6 * RAD; text(c, n, x + Math.sin(a) * (r - 25), y - Math.cos(a) * (r - 25), 13, '#46606a'); });
    const a = t * 6 * RAD; box(c, x - 37, y + 4, 74, 28, 5, '#c9dcae'); text(c, t.toFixed(2), x, y + 19, 24, '#1c2a12'); line(c, [[x - Math.sin(a) * 9, y + Math.cos(a) * 9], [x + Math.sin(a) * (r - 14), y - Math.cos(a) * (r - 14)]], on ? PINK : TEAL, 2.4); disc(c, x, y, 4, INK);
  }
  function timer(c, g, s) { const [x, y, r] = g.view, w = r * 2.1, v = s.phase === 'done' || (s.phase === 'go' && s.t > (s.kind === 'drop' ? K.period(s) / 4 : Math.sqrt(2 * (s.D + 3) / Math.max(1, K.accel(s))))) ? E.reads(s) : null; box(c, x - w / 2 + 3, y - 38, w, 82, 12, 'rgba(60,20,10,.25)'); box(c, x - w / 2, y - 42, w, 82, 12, '#33474f'); box(c, x - w / 2 + 9, y - 33, w - 18, 48, 6, '#16232a'); text(c, v == null ? '– – –' : v.toFixed(1), x, y - 8, 36, '#7dffb0'); text(c, 'ms', x, y + 28, 16, '#dfe7e8'); }

  // ---------- the round view of the scale ----------
  // How a scale is ruled: num: from one number to the next; parts: small steps between them; top: where it ends
  const RULED = { rule: { num: 1, parts: 10, top: 110, unit: 'cm' }, fine: { num: 0.1, parts: 10, top: 5, unit: 'cm' }, tape: { num: 10, parts: 10, top: 300, unit: 'cm' }, gram: { num: 10, parts: 10, top: 100, unit: 'g' } };
  const ticks = (R, v, wide, f) => { const q = R.num / R.parts; for (let i = Math.max(0, Math.ceil((v - wide) / q - 1e-6)); i * q <= Math.min(R.top, v + wide) + 1e-9; i++) f(i * q, i % R.parts === 0, i % 5 === 0, String(Number((i * q).toFixed(2)))); };
  function view(c, g, v, R, to) {
    const [x, y, r] = g.view, px = r * 1.12 / R.num; dash(c, [[x, y], to], PINK, 1.6); disc(c, x + 3, y + 5, r + 7, 'rgba(60,20,10,.24)'); disc(c, x, y, r + 7, lin(c, 0, y - r, 0, y + r, ['#1b7384', '#083f4b'])); c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); c.fillStyle = '#eef6f3'; c.fillRect(x - r, y - r, 2 * r, 2 * r);
    c.fillStyle = '#fff2cf'; c.fillRect(x - r, y - 12, 2 * r, 2 * r); ticks(R, v, r / px, (q, big, mid, words) => { const X = x + (q - v) * px; line(c, [[X, y - 12], [X, y + (big ? 16 : mid ? 7 : 1)]], INK, big ? 2.2 : 1.2); if (big && Math.abs(X - x) < r * 0.8) text(c, words, X, y + 30, 20, INK); });
    line(c, [[x, y - r], [x, y + 4]], PINK, 3); area(c, [[x - 7, y - 24], [x + 7, y - 24], [x, y - 11]], PINK); text(c, R.unit, x, y + r * 0.72, 15, '#46606a'); c.restore(); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.6; c.beginPath(); c.arc(x, y, r - 1, Math.PI * 1.05, Math.PI * 1.55); c.stroke();
  }

  // ---------- pictures for setting up: a scale with a pink pointer and the value in the middle, or one piece of tape between two cuts ----------
  function schematic(kind, v) {
    if (kind === 'dots') { const n = v.gaps, at = i => 46 + 228 * (i / n * 0.8 + (i / n) ** 2 * 0.2); return `<svg viewBox="0 0 320 160" aria-hidden="true"><rect x="0" y="52" width="320" height="56" fill="#fff"/>${Array.from({ length: n + 1 }, (_, i) => `<circle cx="${at(i).toFixed(1)}" cy="80" r="5" fill="#10282f"/>`).join('')}<path d="M46 40v80M274 40v80" style="stroke:#c4126a;stroke-width:3;stroke-dasharray:6 5"/><text x="160" y="146" style="font-size:20px">${v.hz} /s</text></svg>`; }
    const R = RULED[kind], px = 100 / R.num; let s = '<rect x="0" y="62" width="320" height="92" fill="#ffdf96"/>'; ticks(R, v, 160 / px, (q, big, mid, words) => { const x = 160 + (q - v) * px; s += `<path d="M${x.toFixed(1)} 62v${big ? 36 : mid ? 26 : 17}"/>`; if (big && x > 14 && x < 306) s += `<text x="${x.toFixed(1)}" y="122" style="font-size:20px">${words}</text>`; });
    return `<svg viewBox="0 0 320 160" aria-hidden="true">${s}<path d="M160 6v54M152 48l8 13 8-13" style="stroke:#c4126a;stroke-width:4"/><text class="unit" x="290" y="30">${R.unit}</text></svg>`;
  }

  const api = { TALL, WIDE, PINK, INK, TEAL, BENCH, RULED, room, draw, schematic, line, disc, text };
  root.MotionDraw = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
