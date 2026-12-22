/* Balance, pulleys and ramps, pictures: the yard, the five benches, their instruments and the small pictures on the buttons.
   Knows nothing about controls. Sizes are in scene units: 390 x 500 on a phone and 650 x 480 on a wide screen. */
(function (root) {
  const K = root.BalanceKernel, E = root.BalancePracticals, TAU = Math.PI * 2, RAD = K.RAD;
  const NUM = '"OL Barlow", "Segoe UI", Roboto, sans-serif', SANS = '-apple-system, "Segoe UI", Roboto, "Noto Sans", sans-serif';
  /* top: where the table begins;  cm: scene units for one centimetre;  lens: x, y and size of the magnifier */
  const TALL = { w: 390, h: 500, top: 424, name: 'tall',
    seesaw: { pivot: [195, 158], mark: 27 },
    pulley: { beam: 72, pull: 196, gap: 34, cm: 2.6, lens: [308, 176, 60], card: [308, 316], ruler: 26 },
    slope: { right: 272, cm: 2.1, lens: [96, 154, 62], card: [284, 154] },
    tilt: { hinge: [44, 398], board: 290, arc: 128, lens: [306, 142, 60] },
    slide: { left: 12, cm: 1.74, lens: [195, 150, 72] } };
  const WIDE = { w: 650, h: 480, top: 408, name: 'wide',
    seesaw: { pivot: [325, 150], mark: 46 },
    pulley: { beam: 60, pull: 330, gap: 40, cm: 2.6, lens: [530, 172, 78], card: [530, 330], ruler: 110 },
    slope: { right: 506, cm: 4, lens: [130, 152, 78], card: [360, 130] },
    tilt: { hinge: [70, 382], board: 360, arc: 168, lens: [542, 156, 82] },
    slide: { left: 18, cm: 2.9, lens: [420, 154, 84] } };
  const GOLD = '#ffc94a', INK = '#10282f', DEEP = '#083f4b', PINK = '#c4126a', TEAL = '#0d5c6b';
  const STEEL = ['#5c7078', '#f2f7f7', '#9db0b6', '#465960'], WOOD = ['#a05c2f', '#7a411f', '#542a12'], PLANK = ['#f3c47c', '#dc9a4e', '#b06f2c'];

  // ---------- brush helpers ----------
  function lin(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; }
  function box(c, x, y, w, h, r, fill) { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
  function disc(c, x, y, r, fill) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function oval(c, x, y, rx, ry, fill) { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); }
  function line(c, pts, color, width) { c.strokeStyle = color; c.lineWidth = width; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.stroke(); }
  function poly(c, pts, fill) { c.fillStyle = fill; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.closePath(); c.fill(); }
  function text(c, s, x, y, size, color, align, font) { c.font = '600 ' + size + 'px ' + (font || NUM); c.fillStyle = color; c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); }
  function label(c, s, x, y, color = GOLD, most = 150) { c.font = '600 13px ' + SANS; const w = Math.min(most, c.measureText(s).width + 18); box(c, x - w / 2, y - 11, w, 22, 11, color); c.fillStyle = DEEP; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y + 1, w - 10); }
  function at(c, x, y, turn, draw) { c.save(); c.translate(x, y); c.rotate(turn); draw(); c.restore(); }
  const shade = (c, x, y, rx) => oval(c, x + 5, y + 1, rx, 6, 'rgba(50,20,0,.28)');
  const dice = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // ---------- the yard in the morning: painted once ----------
  function room(c, g) {
    const { w, h, top: D } = g;
    c.fillStyle = lin(c, 0, 0, 0, D, ['#ffe9a8', '#fff3cf', '#ffe2a4']); c.fillRect(0, 0, w, D);
    const sx = w * 0.5, sun = c.createRadialGradient(sx, D * 0.62, 10, sx, D * 0.62, w * 0.6); sun.addColorStop(0, 'rgba(255,255,240,.95)'); sun.addColorStop(0.2, 'rgba(255,246,205,.7)'); sun.addColorStop(1, 'rgba(255,230,160,0)'); c.fillStyle = sun; c.fillRect(0, 0, w, D);
    const ridge = (y, high, long, shift, fill) => { c.fillStyle = fill; c.beginPath(); c.moveTo(0, D); for (let x = 0; x <= w + 6; x += 6) c.lineTo(x, y - high * Math.sin(x / long + shift) - high * 0.4 * Math.sin(x / long * 2.3 + shift * 2)); c.lineTo(w, D); c.fill(); };
    ridge(D * 0.7, 20, 92, 0.6, '#cfe3c9'); ridge(D * 0.77, 16, 70, 2.4, '#a9d2c1'); ridge(D * 0.84, 12, 104, 4.2, '#7fbdb0');
    const d = dice(9);
    for (let i = 0; i < w / 46; i++) { const x = i * 46 + d() * 24, y = D * 0.86 + d() * 6, r = 11 + d() * 9; box(c, x - 2, y - 6, 4, 26, 1, '#6d4a2b'); [[0, -r, 1], [-r * 0.6, -r * 0.5, 0.75], [r * 0.6, -r * 0.5, 0.75]].forEach(([a, b, q]) => disc(c, x + a, y + b, r * q, ['#4d9d8e', '#3f8f83', '#5fab98'][i % 3])); }
    // a painted wall behind the table
    const W = D - 34; c.fillStyle = lin(c, 0, W, 0, D, ['#1a8092', '#0f5b6a']); c.fillRect(0, W, w, 34); c.fillStyle = '#ffe9b0'; c.fillRect(0, W - 4, w, 5);
    for (let x = 14, i = 0; x < w; x += 28, i++) { poly(c, [[x, W + 7], [x + 9, W + 17], [x, W + 27], [x - 9, W + 17]], i % 2 ? 'rgba(255,201,74,.75)' : 'rgba(255,95,162,.6)'); disc(c, x + 14, W + 17, 2.2, 'rgba(255,255,255,.5)'); }
    // flags
    const hang = x => 10 + 20 * Math.sin((x % (w / 2)) / (w / 2) * Math.PI), n = Math.round(w / 26); c.strokeStyle = 'rgba(90,50,10,.55)'; c.lineWidth = 1.4; c.beginPath(); for (let x = 0; x <= w; x += 5) x ? c.lineTo(x, hang(x)) : c.moveTo(x, hang(x)); c.stroke();
    for (let i = 0; i < n; i++) { const x = (i + 0.5) * w / n; poly(c, [[x - 9, hang(x - 9)], [x + 9, hang(x + 9)], [x, hang(x) + 19]], [PINK, GOLD, '#177789', '#ff8a3d'][i % 4]); }
    // the table
    c.fillStyle = 'rgba(3,22,28,.30)'; c.fillRect(0, D - 5, w, 5);
    c.fillStyle = lin(c, 0, D, 0, h, WOOD); c.fillRect(0, D, w, h - D); c.fillStyle = '#d79a63'; c.fillRect(0, D, w, 3.5);
    c.strokeStyle = 'rgba(30,10,0,.22)'; c.lineWidth = 1;
    for (let q = D + 11; q < h; q += 9) { c.beginPath(); c.moveTo(0, q); for (let p = 0; p <= w; p += 65) c.quadraticCurveTo(p + 32, q + Math.sin(p * 0.02 + q) * 3, p + 65, q + Math.sin(p * 0.013 + q * 2) * 2); c.stroke(); }
  }

  // ---------- magnifiers, cards and things ----------
  // Shows the scale near `value`, large enough to read. Runs up and down, or from left to right for a tape on the ground.
  function lens(c, [x, y, r], value, { low, high, unit, name, flat, color = GOLD }) {
    const u = r / 7.4, from = Math.max(low, Math.ceil(value - r / u)), to = Math.min(high, value + r / u), wall = -r * 0.1;
    disc(c, x + 4, y + 6, r + 4, 'rgba(60,26,8,.30)');
    c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); c.fillStyle = '#fffdf3'; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.translate(x, y);
    c.fillStyle = '#ffedb8'; if (flat) c.fillRect(-r, -r, 2 * r, r + wall); else c.fillRect(-r, -r, r + wall, 2 * r);
    for (let v = from; v <= to; v++) {
      const q = (v - value) * u * (flat ? 1 : -1), big = v % 5 === 0, L = r * (big ? 0.32 : 0.17), p = (a, b) => (flat ? [b, a] : [a, b]);
      line(c, [p(wall, q), p(wall + L, q)], INK, big ? 2.4 : 1.3);
      if (big && Math.abs(q) < r * 0.8) text(c, String(v), ...p(wall + r * 0.56, q), r * 0.27, INK);
    }
    if (flat) { line(c, [[0, -r], [0, wall + r * 0.34]], PINK, 2.4); poly(c, [[-7, wall - 12], [7, wall - 12], [0, wall]], PINK); } else { line(c, [[-r, 0], [wall + r * 0.34, 0]], PINK, 2.4); poly(c, [[wall - 12, -7], [wall - 12, 7], [wall, 0]], PINK); }
    text(c, unit, -r * 0.5, -r * 0.45, r * 0.26, '#46606a'); c.restore();
    c.lineWidth = 7; c.strokeStyle = color; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); c.lineWidth = 1.6; c.strokeStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.arc(x, y, r + 1.6, Math.PI * 1.05, Math.PI * 1.45); c.stroke();
    label(c, name, x, y + r + 1, color, 2 * r + 24);
  }
  function card(c, [x, y], name, value) {   // a small slate with one number
    box(c, x - 58 + 3, y - 30 + 5, 116, 60, 12, 'rgba(60,26,8,.28)'); box(c, x - 58, y - 30, 116, 60, 12, '#a4652f'); box(c, x - 53, y - 25, 106, 50, 8, DEEP);
    c.font = '600 13px ' + SANS; c.fillStyle = '#d9efe9'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(name, x, y - 12, 98); text(c, value, x, y + 9, 23, GOLD);
  }
  function hand(c, side = 1) {   // a fist round something that runs along the y axis, with its middle at (0, 0)
    box(c, side * 9 - (side < 0 ? 40 : 0), -9, 40, 19, 8, lin(c, 0, -9, 0, 10, ['#c98556', '#9c5d34'])); box(c, side > 0 ? 32 : -56, -11, 24, 23, 5, PINK);
    for (let i = 0; i < 4; i++) box(c, -11, -14 + i * 7.2, 24, 8, 4, lin(c, -11, 0, 13, 0, ['#d9986a', '#b06f42']));
  }
  /* A spring balance: its hook is at (0, 0) and its body hangs down. The pointer moves down when it is pulled. */
  function spring(c, pull, most = 25, L = 62) {
    line(c, [[0, 0], [0, 10]], '#5c7078', 3); c.strokeStyle = '#5c7078'; c.lineWidth = 2.4; c.beginPath(); c.arc(0, -2, 4, 0.4, 5.6); c.stroke();
    box(c, -12, 8, 24, L + 12, 6, lin(c, -12, 0, 12, 0, ['#ff7fb4', PINK, '#8a0c49'])); box(c, -8, 13, 16, L, 3, '#fffdf3');
    const Y = v => 17 + v / most * (L - 8); for (let v = 0; v <= most; v += 5) line(c, [[-7, Y(v)], [-1, Y(v)]], INK, 1.1); if (L > 50) for (let v = 1; v < most; v++) line(c, [[-7, Y(v)], [-4, Y(v)]], INK, 0.6);
    line(c, [[-8, Y(pull)], [8, Y(pull)]], PINK, 2.6); line(c, [[0, L + 20], [0, L + 34]], '#5c7078', 3);
  }
  function crate(c, w, h, s) {   // a wooden box, its foot at (0, 0)
    box(c, -w / 2, -h, w, h, 4, lin(c, 0, -h, 0, 0, PLANK)); c.strokeStyle = '#7a411f'; c.lineWidth = 2; c.strokeRect(-w / 2 + 4, -h + 4, w - 8, h - 8); line(c, [[-w / 2 + 5, -5], [w / 2 - 5, -h + 5]], 'rgba(122,65,31,.35)', 5);
    if (s) { box(c, -21, -h / 2 - 10, 42, 20, 6, '#fffdf3'); text(c, s, 0, -h / 2 + 0.5, 14.5, INK); }
  }
  function brick(c, w, h, n, base) {   // a wooden block carrying n - 1 more, its foot at (0, 0)
    for (let i = 0; i < n; i++) { box(c, -w / 2, -(i + 1) * h, w, h - 1, 3, lin(c, 0, -(i + 1) * h, 0, -i * h, i ? ['#ff8a3d', '#d3540f'] : ['#ff7fb4', PINK])); box(c, -w / 2 + 3, -(i + 1) * h + 2.5, w - 6, 2, 1, 'rgba(255,255,255,.45)'); }
    if (base === 'rubber') box(c, -w / 2 - 1, -4, w + 2, 4.5, 2, '#26343a');
  }

  // ---------- 1. the seesaw ----------
  function parcel(c, id) {   // hangs from (0, 0)
    if (id === 'gift') { box(c, -20, 0, 40, 36, 4, lin(c, -20, 0, 20, 36, ['#8c5fc0', '#5b2d94'])); c.fillStyle = GOLD; c.fillRect(-4, 0, 8, 36); c.fillRect(-20, 14, 40, 7); [-1, 1].forEach(s => at(c, 0, 1, s * 0.75, () => oval(c, 0, -8, 4.5, 8, '#ffdf7e'))); text(c, '?', 0, 18, 22, '#fff'); }
    if (id === 'melon') { oval(c, 0, 20, 24, 19, '#2f9a55'); c.save(); c.beginPath(); c.ellipse(0, 20, 24, 19, 0, 0, TAU); c.clip(); [-18, -9, 0, 9, 18].forEach(x => { c.strokeStyle = '#17653a'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(x * 0.3, 0); c.quadraticCurveTo(x * 1.4, 20, x * 0.3, 40); c.stroke(); }); oval(c, -8, 11, 7, 4, 'rgba(255,255,255,.35)'); c.restore(); }
    if (id === 'bag') { c.fillStyle = lin(c, -20, 0, 20, 0, ['#e6c48d', '#c99a55']); c.beginPath(); c.moveTo(-6, 4); c.bezierCurveTo(-30, 16, -24, 40, -14, 40); c.lineTo(14, 40); c.bezierCurveTo(24, 40, 30, 16, 6, 4); c.fill(); box(c, -10, 2, 20, 5, 2, PINK); c.strokeStyle = 'rgba(122,65,31,.4)'; c.lineWidth = 1.5; [-9, 0, 9].forEach(x => { c.beginPath(); c.moveTo(x * 0.5, 9); c.quadraticCurveTo(x * 1.5, 22, x, 37); c.stroke(); }); }
  }
  function seesaw(c, g, b, v, say) {
    const { pivot: [x, y], mark: m } = g.seesaw, D = g.top, a = v.tilt, half = m * 6 + 14, on = p => [x + p * m * Math.cos(a) - 7 * Math.sin(a) * -1, y + p * m * Math.sin(a) + 7];
    // the stand
    shade(c, x, D + 6, 78); poly(c, [[x - 9, y], [x + 9, y], [x + 17, D + 2], [x - 17, D + 2]], lin(c, x - 14, 0, x + 14, 0, ['#177789', '#0d5c6b', '#083f4b'])); box(c, x - 74, D - 6, 148, 14, 6, lin(c, 0, D - 6, 0, D + 8, ['#177789', '#083f4b']));
    // the level mark: the pointer is straight up when both sides turn the beam equally
    c.lineWidth = 7; c.strokeStyle = 'rgba(255,253,243,.95)'; c.beginPath(); c.arc(x, y, 74, -Math.PI / 2 - 0.36, -Math.PI / 2 + 0.36); c.stroke(); c.strokeStyle = '#0b8f5a'; c.beginPath(); c.arc(x, y, 74, -Math.PI / 2 - 0.05, -Math.PI / 2 + 0.05); c.stroke();
    // what hangs from the beam, always straight down
    const hang = (p, draw) => { const [X, Y] = on(p); line(c, [[X, Y], [X, Y + 26]], '#5c4a3a', 2.2); at(c, X, Y + 26, 0, draw); };
    hang(-b.loadAt, () => parcel(c, b.parcel));
    if (b.blocks) hang(b.place, () => { for (let i = 0; i < b.blocks; i++) { const five = Math.floor(i / 5) % 2; box(c, -17, i * 12, 34, 11, 3, lin(c, -17, 0, 17, 0, five ? ['#ffe08a', '#f2a61b', '#b9750d'] : ['#ff9cc7', PINK, '#8a0c49'])); box(c, -14, i * 12 + 2, 28, 1.8, 1, 'rgba(255,255,255,.55)'); } });
    // the beam
    at(c, x, y, a, () => {
      line(c, [[0, 0], [0, -70]], INK, 3.4); poly(c, [[-5, -62], [5, -62], [0, -76]], PINK);
      box(c, -half, -8, 2 * half, 17, 7, lin(c, 0, -8, 0, 9, PLANK)); box(c, -half + 4, -6, 2 * half - 8, 2.4, 1, 'rgba(255,255,255,.5)');
      for (let p = -6; p <= 6; p++) if (p) { const mine = p === b.place || p === -b.loadAt; disc(c, p * m, 0, 8.6, mine ? (p > 0 ? PINK : '#5b2d94') : '#fffdf3'); text(c, String(Math.abs(p)), p * m, 0.8, 12.5, mine ? '#fff' : INK); }
    });
    disc(c, x, y, 9, lin(c, x - 9, y - 9, x + 9, y + 9, STEEL)); disc(c, x, y, 3, INK);
  }

  // ---------- 2. pulleys ----------
  function wheel(c, x, y, r, turn, dry) {
    disc(c, x, y, r, lin(c, x - r, y - r, x + r, y + r, dry ? ['#c98a55', '#8a4c24'] : ['#2f8ea0', '#0d5c6b'])); disc(c, x, y, r - 4, '#fff3cf'); for (let i = 0; i < 4; i++) { const q = turn + i * TAU / 8; line(c, [[x - (r - 4) * Math.cos(q), y - (r - 4) * Math.sin(q)], [x + (r - 4) * Math.cos(q), y + (r - 4) * Math.sin(q)]], dry ? '#8a4c24' : '#0d5c6b', 2); } disc(c, x, y, 3.6, INK);
  }
  function pulley(c, g, b, v, say) {
    const L = g.pulley, D = g.top, n = b.ropes, d = L.gap, r = d / 2, X = i => L.pull - (n - i) * d, up = b.rope / n * L.cm, topY = L.beam + 34, foot = D - 14 - up, dry = b.wheels === 'dry';
    const boxH = 46, lowY = foot - boxH - 42, now = b.rope > 0 ? K.pulley(b).pull : 0, end = L.beam + 82 + b.rope * L.cm, bx = n === 1 ? X(0) : (X(0) + X(n - 1)) / 2;
    // the frame, the ruler and the shelf height
    const l = L.ruler - 10, rr = L.pull + 34; [l, rr].forEach(q => { box(c, q - 5, L.beam - 8, 10, D - L.beam + 10, 3, lin(c, q - 5, 0, q + 5, 0, ['#177789', '#0d5c6b', '#083f4b'])); box(c, q - 15, D - 4, 30, 10, 4, DEEP); });
    box(c, l - 14, L.beam - 14, rr - l + 28, 17, 6, lin(c, 0, L.beam - 14, 0, L.beam + 3, PLANK));
    const goal = D - 14 - E.LIFT * L.cm; box(c, l + 5, D - 14 - 30 * L.cm, 17, 30 * L.cm, 2, '#fff3cf'); for (let q = 0; q <= 30; q += 2) line(c, [[l + 5, D - 14 - q * L.cm], [l + (q % 10 ? 10 : 14), D - 14 - q * L.cm]], INK, q % 10 ? 0.8 : 1.5);
    const done = b.rope >= E.LIFT * n; c.setLineDash([7, 5]); line(c, [[l + 24, goal], [rr - 40, goal]], done ? '#0b8f5a' : PINK, 2.2); c.setLineDash([]);
    box(c, bx - 40, D - 14, 80, 16, 4, lin(c, 0, D - 14, 0, D, ['#c98a55', '#7a411f']));
    const rope = (x, y0, y1) => { line(c, [[x, y0], [x, y1]], '#7a5a2c', 4.2); line(c, [[x, y0], [x, y1]], '#f6e2b4', 2.4); };
    // wheels hang on the beam or sit in the lower block, one after the other from the hand to the end of the rope
    const wheels = []; for (let i = n - 1, high = true; i >= 0; i--, high = !high) wheels.push([(X(i) + X(i + 1)) / 2, high]);
    const tie = n % 2 ? (n === 1 ? foot - boxH - 8 : lowY - 4) : L.beam + 2;
    for (let i = 0; i < n; i++) rope(X(i), i === 0 && n % 2 === 0 ? tie : topY, i === 0 && n % 2 ? tie : lowY);
    rope(X(n), topY, end);
    if (n > 1) { box(c, X(0) - 6, lowY - 5, X(n - 1) - X(0) + 12, 10, 4, lin(c, 0, lowY - 5, 0, lowY + 5, STEEL)); line(c, [[bx, lowY], [bx, foot - boxH]], '#465960', 4); }
    wheels.forEach(([x, high], i) => { if (high) line(c, [[x, L.beam], [x, topY]], '#465960', 5); wheel(c, x, high ? topY : lowY, r, (high ? 1 : -1) * b.rope * L.cm * (n - i) / n / r, dry); });
    c.lineWidth = 3; c.strokeStyle = '#f6e2b4'; wheels.forEach(([x, high]) => { c.beginPath(); c.arc(x, high ? topY : lowY, r, high ? Math.PI : 0, high ? 0 : Math.PI); c.stroke(); });
    if (!dry) { const [x] = wheels[0]; c.fillStyle = 'rgba(255,255,255,.7)'; oval(c, x - 5, topY - 6, 3, 1.6, 'rgba(255,255,255,.8)'); }
    shade(c, bx, D - 13, up > 4 ? 26 : 34); at(c, bx, foot, 0, () => crate(c, 64, boxH, b.load + ' N')); c.strokeStyle = '#465960'; c.lineWidth = 3; c.beginPath(); c.arc(bx, foot - boxH - 4, 5, Math.PI * 0.9, Math.PI * 2.2); c.stroke();
    at(c, L.pull, end + 4, 0, () => { spring(c, now); at(c, 0, 96, 0, () => hand(c)); });
    lens(c, L.lens, now, { low: 0, high: 25, unit: 'N', name: say('nPull') });
    card(c, L.card, say('nRope'), Math.round(b.rope) + ' cm');
  }

  // ---------- 3. a cart on a ramp ----------
  function cart(c, load) {   // stands on (0, 0)
    [-15, 15].forEach(x => { disc(c, x, -7, 7, INK); disc(c, x, -7, 3, GOLD); }); box(c, -27, -19, 54, 9, 4, lin(c, 0, -19, 0, -10, ['#177789', '#083f4b'])); at(c, 0, -19, 0, () => crate(c, 44, 26, load && load + ' N'));
  }
  function slope(c, g, b, v, say) {
    const L = g.slope, D = g.top, u = L.cm, s = K.slope(b), a = s.angle * RAD, x1 = L.right, x0 = x1 - s.run * u, y0 = D + 2, y1 = y0 - b.height * u, now = b.way > 0 ? s.pull : 0;
    shade(c, (x0 + x1) / 2, D + 6, s.run * u / 2);
    poly(c, [[x0, y0], [x1, y1], [x1, y0]], lin(c, 0, y1, 0, y0, ['rgba(23,119,137,.95)', 'rgba(8,63,75,.95)'])); for (let q = x0 + 26; q < x1 - 6; q += 26) line(c, [[q, y0], [q, y0 - (q - x0) * Math.tan(a)]], 'rgba(255,255,255,.14)', 2);
    at(c, x0, y0, -a, () => { const len = b.length * u; box(c, -3, -4, len + 5, 9, 3, lin(c, 0, -4, 0, 5, PLANK)); for (let q = 10; q < b.length; q += 10) line(c, [[q * u, -4], [q * u, q % 20 ? -1 : 2]], INK, 1.2); });
    // how high it goes
    const hx = x1 + 12; line(c, [[hx, y0], [hx, y1]], PINK, 2); [[y0, -1], [y1, 1]].forEach(([y, s2]) => poly(c, [[hx - 4, y + s2 * 7], [hx + 4, y + s2 * 7], [hx, y]], PINK)); label(c, b.height + ' cm', hx + 20, (y0 + y1) / 2, '#fff', 60);
    const half = 30 / u, way = half + b.way / b.length * (b.length - 2 * half);   // the whole cart stays on the ramp
    at(c, x0 + way * u * Math.cos(a), y0 - way * u * Math.sin(a) - 3, -a, () => { cart(c, b.load); line(c, [[27, -15], [40, -15]], '#7a5a2c', 3); at(c, 42, -15, -Math.PI / 2, () => at(c, 0, 0, 0, () => { spring(c, now, 25, 40); at(c, 0, 72, 0, () => hand(c, -1)); })); });
    lens(c, L.lens, now, { low: 0, high: 25, unit: 'N', name: say('nPull') });
    card(c, L.card, say('nWay'), Math.round(b.way) + ' cm');
  }

  // ---------- 4. a board that is tilted ----------
  function skin(c, id, w, h) {   // the top of the board, from (0, 0) to the right and down
    c.save(); c.beginPath(); c.rect(0, 0, w, h); c.clip();
    if (id === 'ice') { c.fillStyle = lin(c, 0, 0, w, h, ['#e8fbff', '#a9e2f2', '#d8f6fd', '#8fd3e8']); c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,.9)'; for (let x = 8; x < w; x += 37) c.fillRect(x, 1.5, 16, 1.6); }
    if (id === 'tray') { c.fillStyle = lin(c, 0, 0, 0, h, ['#ffb27a', '#ff8a3d', '#d3540f']); c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(0, 1.5, w, 1.8); }
    if (id === 'wood') { c.fillStyle = lin(c, 0, 0, 0, h, PLANK); c.fillRect(0, 0, w, h); for (let x = 6; x < w; x += 29) line(c, [[x, h * 0.4], [x + 19, h * 0.55]], 'rgba(90,45,10,.5)', 1.2); }
    if (id === 'cloth') { c.fillStyle = '#d8447f'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 9) { c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(x, 0, 3, h); } c.fillStyle = 'rgba(255,220,120,.6)'; c.fillRect(0, h * 0.45, w, 2.4); }
    if (id === 'sand') { c.fillStyle = '#a8733a'; c.fillRect(0, 0, w, h); const d = dice(11); for (let i = 0; i < w * h / 11; i++) disc(c, d() * w, d() * h, 0.9, i % 3 ? '#e3b566' : '#5d3a18'); }
    c.restore();
  }
  function tilt(c, g, b, v, say) {
    const L = g.tilt, D = g.top, [x, y] = L.hinge, len = L.board, a = b.angle * RAD, R = L.arc, ex = x + len * Math.cos(a), ey = y - len * Math.sin(a);
    // the jack that lifts the far end
    const px = x + len * 0.93 * Math.cos(a), py = y - len * 0.93 * Math.sin(a) + 8; box(c, px - 24, D - 5, 48, 11, 4, DEEP); if (D - 5 > py) { box(c, px - 7, Math.max(py, D - 60), 14, Math.min(55, D - 5 - py), 3, TEAL); box(c, px - 3.5, py, 7, D - 5 - py, 2, lin(c, px - 4, 0, px + 4, 0, STEEL)); }
    box(c, x - 26, y + 6, len * 1.0 + 40 > g.w - x ? g.w - x + 12 : len + 40, D - y - 2, 3, lin(c, 0, y + 6, 0, D, ['#c98a55', '#7a411f']));
    // the protractor, with its middle at the hinge
    c.fillStyle = 'rgba(255,253,243,.93)'; c.beginPath(); c.moveTo(x, y); c.arc(x, y, R + 22, 0, -Math.PI / 2, true); c.closePath(); c.fill(); c.strokeStyle = TEAL; c.lineWidth = 2; c.stroke();
    for (let q = 0; q <= 90; q++) { const s = -q * RAD, big = q % 10 === 0, mid = q % 5 === 0, i = R + (big ? 6 : mid ? 11 : 15); line(c, [[x + i * Math.cos(s), y + i * Math.sin(s)], [x + (R + 21) * Math.cos(s), y + (R + 21) * Math.sin(s)]], INK, big ? 1.7 : 0.7); if (big && q < 90 && q) text(c, String(q), x + (R - 5) * Math.cos(s), y + (R - 5) * Math.sin(s), 12.5, INK); }
    c.fillStyle = 'rgba(255,201,74,.38)'; c.beginPath(); c.moveTo(x, y); c.arc(x, y, 48, 0, -a, true); c.closePath(); c.fill();
    // the board and the block
    at(c, x, y, -a, () => {
      box(c, -4, 0, len + 8, 9, 3, lin(c, 0, 0, 0, 9, ['#465960', '#26343a'])); at(c, 0, -7, 0, () => skin(c, b.surface, len, 8)); box(c, 6, -17, 6, 12, 2, PINK); line(c, [[R - 10, 3], [R + 26, 3]], PINK, 2.6);
      const far = len * 0.8, near = 12 + 24, went = v.slideT == null ? 0 : K.slid(b.angle, K.grip(b, b.extra), v.slideT) * len / 0.6;
      at(c, Math.max(near, far - went), -7, 0, () => brick(c, 44, 21, b.weight, b.base));
    });
    disc(c, x, y, 7, lin(c, x - 7, y - 7, x + 7, y + 7, STEEL)); disc(c, x, y, 2.4, INK);
    lens(c, L.lens, b.angle, { low: 0, high: 90, unit: '°', name: say('nAngle') });
  }

  // ---------- 5. how far does it slide? ----------
  function slide(c, g, b, v, say) {
    const L = g.slide, D = g.top, u = L.cm, a = K.SLANT, high = 44, x0 = L.left, foot = x0 + high * u / Math.tan(a), y0 = D - 4, top = y0 - high * u, far = Math.min(g.w, foot + 175 * u);
    const place = b.gone ? K.track(b, b.extra, v.slideT == null ? 99 : v.slideT).x : -b.height / Math.tan(a), read = Math.max(0, place);
    // the floor and its tape
    const F = { tiles: ['#f4f8f7', '#bcd3d2'], mat: ['#8c5fc0', '#5b2d94'], grass: ['#62b365', '#2f7f45'] }[b.floor]; c.fillStyle = lin(c, 0, y0, 0, y0 + 13, F); c.fillRect(foot - 2, y0, far - foot + 2, 13);
    if (b.floor === 'tiles') for (let q = foot; q < far; q += 10 * u) line(c, [[q, y0], [q, y0 + 13]], '#7fa3a6', 1.2);
    if (b.floor === 'mat') for (let q = foot; q < far; q += 7) line(c, [[q, y0 + 2], [q + 4, y0 + 10]], 'rgba(255,214,112,.7)', 1.6);
    if (b.floor === 'grass') { const d = dice(3); for (let q = foot; q < far; q += 3) line(c, [[q, y0 + 3], [q + d() * 4 - 2, y0 - 2 - d() * 4]], d() > 0.5 ? '#2f7f45' : '#62b365', 1.4); }
    const ty = y0 + 22; box(c, foot - 5, ty, far - foot + 8, 23, 3, lin(c, 0, ty, 0, ty + 23, ['#ffe08a', '#f5bd3a'])); for (let q = 0; q <= 170; q += 5) { const X = foot + q * u, big = q % 50 === 0, ten = q % 10 === 0; if (X > far) break; line(c, [[X, ty], [X, ty + (big ? 9 : ten ? 7 : 4)]], INK, big ? 1.8 : 0.9); if (big) text(c, String(q), X, ty + 16, 12, INK); }
    // the smooth ramp, with a line for each height
    shade(c, (x0 + foot) / 2, D + 4, (foot - x0) / 2); poly(c, [[x0, y0 + 13], [x0, top], [foot, y0], [foot, y0 + 13]], lin(c, 0, top, 0, y0, ['#177789', '#083f4b'])); line(c, [[x0, top], [foot, y0]], '#f2f7f7', 4); line(c, [[x0, top + 3], [foot, y0 + 3]], '#9db0b6', 2);
    [10, 20, 30, 40].forEach(q => { const X = foot - q * u / Math.tan(a), Y = y0 - q * u, now = q === b.height; line(c, [[x0, Y], [X, Y]], now ? GOLD : 'rgba(255,255,255,.35)', now ? 2 : 1); if (X - x0 > 16) text(c, String(q), x0 + 10, Y + 8, 12, now ? GOLD : 'rgba(255,255,255,.75)'); });
    // the block; the pink line below it marks its middle
    const X = foot + place * u, Y = place < 0 ? y0 + place * u * Math.tan(a) : y0, s = Math.min(1, u / 2.2); at(c, X, Y - 1, place < 0 ? a : 0, () => brick(c, 30 * s, 16 * s, b.weight, 'wood'));
    if (place > 0) { line(c, [[X, y0], [X, ty + 9]], PINK, 2); line(c, [[X, Y - 18 * s * b.weight], [L.lens[0], L.lens[1] + L.lens[2] + 12]], 'rgba(13,92,107,.35)', 1.5); }
    lens(c, L.lens, read, { low: 0, high: 170, unit: 'cm', name: say('nTape'), flat: true });
  }

  // ---------- small pictures for the buttons ----------
  const ICON = {
    seesaw(c) { poly(c, [[32, 36], [44, 76], [20, 76]], TEAL); at(c, 32, 36, 0.2, () => box(c, -30, -4, 60, 8, 4, lin(c, 0, -4, 0, 4, PLANK))); at(c, 10, 6, 0, () => { c.scale(0.55, 0.55); parcel(c, 'gift'); }); [0, 1, 2].forEach(i => box(c, 46, 32 - i * 8, 16, 7, 2, i % 2 ? GOLD : PINK)); },
    pulley(c) { box(c, 4, 2, 56, 7, 3, PLANK[1]); line(c, [[18, 26], [18, 52]], '#b98a3c', 3); line(c, [[46, 26], [46, 66]], '#b98a3c', 3); line(c, [[32, 6], [32, 26]], '#465960', 4); wheel(c, 32, 26, 15, 0.3); at(c, 18, 78, 0, () => crate(c, 30, 26)); disc(c, 46, 66, 5, PINK); },
    slope(c) { poly(c, [[0, 76], [62, 40], [62, 76]], TEAL); line(c, [[0, 75], [62, 39]], PLANK[1], 5); at(c, 30, 54, -0.526, () => { c.scale(0.72, 0.72); cart(c, ''); }); },
    tilt(c) { at(c, 4, 74, -0.5, () => { box(c, 0, -5, 62, 8, 3, '#a8733a'); at(c, 40, -5, 0, () => brick(c, 24, 16, 1)); }); box(c, 0, 74, 62, 5, 2, DEEP); c.strokeStyle = PINK; c.lineWidth = 3; c.beginPath(); c.arc(4, 74, 28, -0.5, 0); c.stroke(); },
    slide(c) { poly(c, [[0, 26], [32, 66], [0, 66]], TEAL); box(c, 0, 66, 64, 9, 2, GOLD); [38, 46, 54].forEach(x => line(c, [[x, 66], [x, 71]], INK, 1.5)); at(c, 49, 66, 0, () => brick(c, 22, 14, 1)); [54, 59].forEach((y, i) => line(c, [[26 + i * 3, y], [35, y]], PINK, 2)); }
  };
  function thumb(c, w, h, kind, id) {   // clears and draws one small picture into a w x h canvas
    c.clearRect(0, 0, w, h); c.save();
    if (kind === 'act') { const s = h / 84; c.translate((w - 64 * s) / 2, 0); c.scale(s, s); ICON[id](c); }
    if (kind === 'parcel') { c.translate(w / 2, 4); c.scale(h / 46, h / 46); parcel(c, id); }
    if (kind === 'surface') { c.translate(w * 0.1, h * 0.3); skin(c, id, w * 0.8, h * 0.45); }
    c.restore();
  }

  const BENCH = { seesaw, pulley, slope, tilt, slide };
  const bench = (c, g, id, b, v, say) => BENCH[id](c, g, b, v, say);
  // The mark of the child's side that was tapped on the seesaw, or null
  const markAt = (g, x, y) => { const { pivot, mark } = g.seesaw, p = Math.round((x - pivot[0]) / mark); return p >= 1 && p <= 6 && Math.abs(y - pivot[1]) < 40 + p * mark * 0.24 ? p : null; };
  root.BalanceDraw = { TALL, WIDE, room, bench, thumb, markAt, text, line, disc, box, INK };
})(typeof window !== 'undefined' ? window : globalThis);
