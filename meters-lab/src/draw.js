/* Pictures for meters and wires: the wall with its garland, the meters, eleven benches and the circuit diagrams.
   Knows nothing about controls. Sizes are in scene units: 390 x 500 on a phone and 650 x 470 on a wide screen. */
(function (root) {
  const K = root.MeterKernel || require('./kernel.js'), TAU = Math.PI * 2;
  const NUM = '"OL Barlow", "Segoe UI", Roboto, sans-serif';
  // meter: width of one meter, slots: where one or two of them stand; row, board, strip: heights of the things on the desk
  const TALL = { w: 390, h: 500, desk: 244, meter: 184, slots: [8, 198], one: 103, x0: 14, x1: 376, row: 300, board: 360, strip: 438 };
  const WIDE = { w: 650, h: 470, desk: 240, meter: 200, slots: [115, 335], one: 225, x0: 40, x1: 610, row: 292, board: 348, strip: 418 };
  const PINK = '#c4126a', INK = '#10282f', TEAL = '#0d5c6b', RED = '#d3202f', BLACK = '#14232a', COPPER = '#c9743c';

  // ---------- brush helpers ----------
  function lin(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; }
  function box(c, x, y, w, h, r, fill) { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
  function disc(c, x, y, r, fill) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function oval(c, x, y, a, b, fill) { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, TAU); c.fill(); }
  function line(c, pts, color, width) { c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.stroke(); }
  function text(c, s, x, y, size, color, align) { c.font = '600 ' + size + 'px ' + NUM; c.fillStyle = color; c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); }
  function glow(c, x, y, r, rgb, a) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); }
  const shadow = (c, x, y, a) => oval(c, x, y, a, 6, 'rgba(0,0,0,.28)');
  // A lead that hangs a little between two points
  // The leads go behind the things they join, so the benches only name them; scene() paints them.
  let leads = [];
  const lead = (c, a, b, color, sag = 16) => { leads.push([a, b, color, sag]); };
  function hang(c, [a, b, color, sag]) { const m = (a[0] + b[0]) / 2, y = Math.max(a[1], b[1]) + sag; [[BLACK, 4.6], [color, 3]].forEach(([q, w]) => { c.strokeStyle = q; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(a[0], a[1]); c.bezierCurveTo(a[0] + (m - a[0]) * 0.4, y, b[0] + (m - b[0]) * 0.4, y, b[0], b[1]); c.stroke(); }); }

  // ---------- room: painted once ----------
  function room(c, g) {
    const { w, h, desk: D } = g; c.clearRect(0, 0, w, h); c.fillStyle = lin(c, 0, 0, 0, D, ['#fff3cf', '#ffe5a6', '#f8cf78']); c.fillRect(0, 0, w, D);
    for (let y = 52; y < D; y += 46) for (let x = (Math.round((y - 52) / 46) % 2) * 28 + 14; x < w; x += 56) for (let q = 0; q < 6; q++) { const a = q * TAU / 6; disc(c, x + Math.cos(a) * 3.4, y + Math.sin(a) * 3.4, 1.6, 'rgba(13,92,107,.12)'); }
    // a garland of pink and white flowers
    c.fillStyle = '#083f4b'; c.fillRect(0, 0, w, 7); const s = 65; for (let x0 = 0; x0 < w; x0 += s) for (let i = 0; i <= 10; i++) { const q = i / 10, x = x0 + q * s, y = 9 + 60 * q * (1 - q); disc(c, x, y, 5.2, i % 2 ? '#e0408a' : '#fff6ee'); disc(c, x, y, 2.2, i % 2 ? '#8f0c4c' : '#f59a1b'); } for (let x = 0; x <= w; x += s) { disc(c, x, 11, 6.5, '#0d5c6b'); disc(c, x, 11, 3, '#ffd46b'); }
    c.fillStyle = lin(c, 0, D - 36, 0, D, ['rgba(110,60,0,0)', 'rgba(110,60,0,.18)']); c.fillRect(0, D - 36, w, 36); c.fillStyle = lin(c, 0, D, 0, h, ['#14606f', '#0b4754', '#07323c']); c.fillRect(0, D, w, h - D); c.fillStyle = '#58a5b0'; c.fillRect(0, D, w, 2.5);
    c.strokeStyle = 'rgba(180,230,235,.07)'; c.lineWidth = 1; for (let q = D + 14; q < h; q += 14) { c.beginPath(); c.moveTo(0, q); c.lineTo(w, q); c.stroke(); }
  }

  // ---------- meters ----------
  const show = (v, step) => { const n = Number(v.toFixed(3)); return String(step < 1 ? n : Math.round(n * 100) / 100).replace('-', '−'); };
  /* A scale close up, with the value v in the middle. m: min, max, div and num, as for the dials in kernel.js */
  function strip(c, x, y, w, h, v, m) {
    const px = 13.6, mid = x + w / 2; box(c, x - 4, y - 4, w + 8, h + 8, 9, '#083f4b'); c.save(); c.beginPath(); c.roundRect(x, y, w, h, 6); c.clip(); c.fillStyle = m.wood ? '#ffe09a' : '#fffdf5'; c.fillRect(x, y, w, h);
    const every = Math.round(m.num / m.div);
    for (let q = Math.ceil(v / m.div - w / 2 / px); q <= v / m.div + w / 2 / px; q++) { const value = q * m.div; if (value < m.min - 1e-9 || value > m.max + 1e-9) continue; const X = mid + (value - v) / m.div * px, big = q % every === 0; line(c, [[X, y], [X, y + (big ? 17 : q % 5 ? 9 : 13)]], INK, big ? 2 : 1.1); if (big) text(c, show(value, m.num), X, y + h - 10, 15, INK); }
    line(c, [[mid, y - 2], [mid, y + h + 2]], PINK, 2); c.restore();
  }
  function dialMeter(c, x, y, w, m) {
    const H = 162, cx = x + w / 2, cy = y + 104, R = 80, share = Math.min(1.04, Math.max(-0.04, (m.value - m.min) / (m.max - m.min))), a = q => (-0.9 + 1.8 * q) - Math.PI / 2, at = (q, r) => [cx + Math.cos(a(q)) * r, cy + Math.sin(a(q)) * r];
    oval(c, cx, y + H + 3, w / 2, 7, 'rgba(0,0,0,.25)'); box(c, x, y, w, H, 13, lin(c, 0, y, 0, y + H, ['#1d7485', '#0d5c6b', '#083f4b'])); box(c, x + 8, y + 8, w - 16, 102, 8, lin(c, 0, y, 0, y + 110, ['#fffdf5', '#f3ecd6']));
    const n = Math.round((m.max - m.min) / m.div), every = Math.round(m.num / m.div), first = Math.round(m.min / m.div);
    for (let i = 0; i <= n; i++) { const big = (i + first) % every === 0, half = (i + first) % 5 === 0; line(c, [at(i / n, R), at(i / n, R - (big ? 11 : half ? 8 : 5))], INK, big ? 1.6 : 0.8); if (big) { const [X, Y] = at(i / n, R + 8); text(c, show(m.min + i * m.div, m.num), X, Y, 11, INK); } }
    text(c, m.unit, cx, cy - 28, 22, TEAL); line(c, [[cx, cy], at(share, R - 4)], PINK, 2.2); disc(c, cx, cy + 2, 8, '#083f4b');
    strip(c, x + 11, y + 118, w - 22, 36, Math.min(m.max + m.div, Math.max(m.min - m.div, m.value)), m);
  }
  function multimeter(c, x, y, w, m, mode) {
    const H = 162, cx = x + w / 2; oval(c, cx, y + H + 3, w / 2, 7, 'rgba(0,0,0,.25)'); box(c, x + 14, y, w - 28, H, 14, lin(c, 0, y, 0, y + H, ['#ffd45a', '#f5b41c', '#c98508'])); box(c, x + 24, y + 10, w - 48, 58, 6, '#26343a'); box(c, x + 28, y + 14, w - 56, 50, 4, '#c9dcae');
    text(c, m.text, x + w - 66, y + 40, m.text.length > 4 ? 31 : 36, '#1c2a12', 'right'); text(c, m.unit, x + w - 34, y + 46, 18, '#1c2a12', 'right');
    disc(c, cx, y + 114, 33, '#26343a'); disc(c, cx, y + 114, 24, '#3d4f57'); const V = mode === 'diode'; [['Ω', -0.75, !V], ['V', 0.75, false]].forEach(([s, q]) => text(c, s, cx + Math.sin(q) * 45, y + 114 - Math.cos(q) * 40, 15, INK)); symbolDiode(c, cx, y + 77, INK);
    const q = V ? 0 : -0.75; line(c, [[cx, y + 114], [cx + Math.sin(q) * 21, y + 114 - Math.cos(q) * 21]], '#fff', 3.6); disc(c, x + 34, y + H - 16, 6, BLACK); disc(c, x + w - 34, y + H - 16, 6, RED);
  }
  function symbolDiode(c, x, y, color) { c.fillStyle = color; c.beginPath(); c.moveTo(x - 4, y - 4); c.lineTo(x + 3, y); c.lineTo(x - 4, y + 4); c.fill(); line(c, [[x + 3.5, y - 4], [x + 3.5, y + 4]], color, 1.4); line(c, [[x - 8, y], [x + 8, y]], color, 1.2); }
  // Where the two sockets of a meter are: [-, +]
  const place = (g, list, i) => (list.length > 1 ? g.slots[i] : g.one), TOP = 70;
  const sockets = (g, list, i) => { const x = place(g, list, i); return [[x + (list[i].text ? 34 : 16), TOP + 158], [x + g.meter - (list[i].text ? 34 : 16), TOP + 158]]; };
  function meters(c, g, list, mode) { list.forEach((m, i) => (m.text != null ? multimeter : dialMeter)(c, place(g, list, i), TOP, g.meter, m, mode)); list.forEach((m, i) => { if (m.text == null) sockets(g, list, i).forEach(([x, y], q) => disc(c, x, y, 4.6, q ? RED : BLACK)); }); }

  // ---------- things on the desk: each is drawn round its middle (x, y) and gives back its two ends ----------
  function battery(c, x, y, label, on = true) { shadow(c, x, y + 21, 40); box(c, x - 37, y - 16, 68, 34, 5, lin(c, 0, y - 16, 0, y + 18, on ? ['#ffb84d', '#f08a12', '#a4550a'] : ['#c9d3d6', '#93a4aa', '#5f7077'])); box(c, x - 37, y - 16, 20, 34, 5, lin(c, 0, y - 16, 0, y + 18, ['#4a5b62', '#22313a', '#10191d'])); box(c, x + 31, y - 6, 6, 13, 2, '#dfe9ec'); text(c, label, x + 7, y + 1, 16, on ? '#3a1c02' : '#22313a'); return [[x - 37, y], [x + 36, y]]; }
  function resBox(c, x, y, label, w = 84) { shadow(c, x, y + 27, w / 2 + 4); box(c, x - w / 2, y - 24, w, 48, 6, lin(c, 0, y - 24, 0, y + 24, ['#8a4f28', '#6b3a1b', '#4a2610'])); box(c, x - w / 2 + 6, y - 6, w - 12, 23, 4, '#fff3cf'); text(c, label, x, y + 6, 16, INK); for (let i = 0; i < 5; i++) disc(c, x - w / 2 + 14 + i * (w - 28) / 4, y - 15, 4, '#e8c66a'); return [[x - w / 2 + 3, y - 15], [x + w / 2 - 3, y - 15]]; }
  function rheostat(c, x, y, share, label) { shadow(c, x, y + 20, 48); box(c, x - 44, y - 9, 88, 20, 9, lin(c, 0, y - 9, 0, y + 11, ['#f0f3ee', '#b9c4bd', '#7e8c86'])); for (let i = 0; i < 26; i++) line(c, [[x - 38 + i * 3, y - 8], [x - 38 + i * 3, y + 10]], '#8a5a2e', 1.2); line(c, [[x - 44, y - 18], [x + 44, y - 18]], '#dfe9ec', 3); box(c, x - 40 + 72 * share, y - 25, 11, 18, 3, PINK); text(c, label, x, y + 25, 14, '#e9f7fa'); return [[x - 44, y + 1], [x + 44, y - 18]]; }
  function plugKey(c, x, y, on) { box(c, x - 19, y - 9, 38, 18, 5, '#3d2413'); box(c, x - 16, y - 6, 13, 12, 2, '#e8c66a'); box(c, x + 3, y - 6, 13, 12, 2, '#e8c66a'); if (on) { disc(c, x, y - 2, 6.5, PINK); box(c, x - 3, y - 15, 6, 13, 2, PINK); } return [[x - 17, y], [x + 17, y]]; }
  const X = (g, at) => g.x0 + 20 + (g.x1 - g.x0 - 40) * at / 100;
  const RULE = { min: 0, max: 100, div: 0.1, num: 1, wood: true };
  // The wire of 100 cm on its board, with a scale and the contact. Below it the scale close up.
  function wireBoard(c, g, at, thick = 2.4) {
    const y = g.board; box(c, g.x0 + 4, y - 2, g.x1 - g.x0, 48, 5, 'rgba(0,0,0,.25)'); box(c, g.x0, y - 8, g.x1 - g.x0, 48, 5, lin(c, 0, y - 8, 0, y + 40, ['#ffe3a4', '#f6cb74', '#d99f45'])); [0, 100].forEach(v => { box(c, X(g, v) - 9, y - 4, 18, 16, 3, COPPER); disc(c, X(g, v), y + 4, 4, '#ffe0b8'); });
    line(c, [[X(g, 0), y + 4], [X(g, 100), y + 4]], '#5c4a3a', thick + 1.4); line(c, [[X(g, 0), y + 4], [X(g, 100), y + 4]], '#f4f6f4', thick);
    for (let v = 0; v <= 100; v++) { const big = v % 10 === 0; line(c, [[X(g, v), y + 15], [X(g, v), y + (big ? 24 : v % 5 ? 19 : 21)]], '#5e3416', big ? 1.4 : 0.7); if (big) text(c, String(v), X(g, v), y + 32, 12, '#5e3416'); }
    const x = X(g, at); line(c, [[x, y + 3], [x + 3, y - 12]], '#dfe9ec', 3); box(c, x - 5, y - 38, 18, 28, 5, lin(c, x - 5, 0, x + 13, 0, ['#e0408a', PINK, '#7d0a43'])); const [w, s] = [Math.min(230, g.w - 60), g.strip]; line(c, [[x, y + 14], [g.w / 2, s - 5]], 'rgba(255,220,240,.55)', 1.2); strip(c, g.w / 2 - w / 2, s, w, 38, at, RULE); text(c, 'cm', g.w / 2 + w / 2 + 20, s + 19, 15, '#e9f7fa');
    return { start: [X(g, 0), y + 4], end: [X(g, 100), y + 4], tip: [x + 4, y - 37] };
  }

  // ---------- the benches ----------
  const mid = (g, share) => g.x0 + (g.x1 - g.x0) * share;
  const BENCH = {
    length(c, g, s, list) {
      const y = g.row, W = wireBoard(c, g, s.at, { thick: 5, medium: 3.4, thin: 2 }[s.ohm ? 'medium' : s.wire]), b = battery(c, mid(g, 0.13), y, '3 V'), k = plugKey(c, mid(g, 0.4), y, true), r = rheostat(c, mid(g, 0.68), y - 2, s.ohm ? 0.4 : s.rheo / 10, ''), A = sockets(g, list, 0), V = sockets(g, list, 1);
      lead(c, b[1], k[0], RED); lead(c, k[1], r[0], RED); lead(c, r[1], A[1], RED, 6); lead(c, A[0], W.start, BLACK, 0); lead(c, b[0], W.end, BLACK, 10); lead(c, V[1], W.start, '#f5b41c', 0); lead(c, V[0], W.tip, '#4aa3df', 0);
    },
    cell(c, g, s, list) {
      const y = g.board + 6, two = s.cell === 'series' || s.cell === 'parallel', name = s.emf ? 'E' : '1.5 V', x = mid(g, 0.24), A = sockets(g, list, 0), V = sockets(g, list, 1), b = two && !s.emf ? (s.cell === 'series' ? [battery(c, x - 34, y - 26, name)[0], battery(c, x + 40, y + 18, name)[1]] : (battery(c, x, y + 26, name), battery(c, x, y - 22, name))) : battery(c, x, y, name), r = resBox(c, mid(g, 0.76), y, s.load ? s.load + ' Ω' : '∞', 104);
      if (two && !s.emf) { if (s.cell === 'series') line(c, [[x + 2, y - 26], [x + 2, y - 4], [x + 3, y + 18]], '#dfe9ec', 3); else [-37, 36].forEach(q => line(c, [[x + q, y - 22], [x + q, y + 26]], '#dfe9ec', 3)); }
      lead(c, b[1], A[1], RED, 12); lead(c, A[0], r[0], BLACK, 20); lead(c, b[0], r[1], BLACK, 66); lead(c, V[1], b[1], '#f5b41c', 0); lead(c, V[0], b[0], '#4aa3df', 0);
    },
    potent(c, g, s, list) {
      const y = g.row, W = wireBoard(c, g, s.at), b = battery(c, mid(g, 0.12), y, '4 V'), r = rheostat(c, mid(g, 0.4), y - 2, s.rheo / 10, s.rheo + ' Ω'), one = s.which === 'one', p = battery(c, mid(g, 0.67), y, 'E₁', one), q = battery(c, mid(g, 0.89), y, 'E₂', !one), G = sockets(g, list, 0), on = one ? p : q;
      lead(c, b[1], r[0], RED); lead(c, r[1], W.start, RED, 0); lead(c, b[0], W.end, BLACK, 26); lead(c, on[1], W.start, '#f5b41c', 24); lead(c, on[0], G[0], '#4aa3df', 0); lead(c, G[1], W.tip, '#4aa3df', 0);
    },
    bridge(c, g, s, list) {
      const y = g.row - 6, W = wireBoard(c, g, s.at), G = sockets(g, list, 0), m = mid(g, 0.5), bar = pts => { line(c, pts, '#7c3f1a', 9); line(c, pts, '#e79a62', 5); };
      bar([[W.start[0], W.start[1]], [W.start[0], y], [mid(g, 0.13), y]]); bar([[mid(g, 0.4), y], [mid(g, 0.6), y]]); bar([[mid(g, 0.87), y], [W.end[0], y], [W.end[0], W.end[1]]]);
      const coil = (x, Y, t) => { box(c, x - 19, Y - 11, 38, 22, 10, lin(c, 0, Y - 11, 0, Y + 11, ['#7fd0c0', '#2c9a86', '#15604f'])); text(c, t, x, Y + 1, 14, '#fff'); }, x = mid(g, 0.265), J = s.join, half = mid(g, 0.4) - x;
      line(c, [[x - half, y], [x + half, y]], '#dfe9ec', 2.4); if (J === 'one' || J === 'two') coil(x, y, J === 'one' ? 'R₁' : 'R₂'); if (J === 'series') { coil(x - 21, y, 'R₁'); coil(x + 21, y, 'R₂'); } if (J === 'parallel') { line(c, [[x - half + 6, y], [x - half + 6, y - 28], [x + half - 6, y - 28], [x + half - 6, y]], '#dfe9ec', 2.4); coil(x, y - 28, 'R₁'); coil(x, y, 'R₂'); }
      resBox(c, mid(g, 0.735), y, s.box + ' Ω', 2 * half + 4); lead(c, G[0], [m, y], '#4aa3df', 0); lead(c, G[1], W.tip, '#4aa3df', 0); const b = battery(c, g.x0 + 30, g.row - 34, '1.5 V'); lead(c, b[0], W.start, BLACK, 0); lead(c, b[1], W.end, RED, 0);
    },
    galv(c, g, s, list) {
      const y = g.board + 8, b = battery(c, mid(g, 0.13), y, '2 V'), r = resBox(c, mid(g, 0.44), y, s.high + ' kΩ', 92), z = resBox(c, mid(g, 0.8), y + 40, (s.S || 0) + ' Ω', 96), k = plugKey(c, mid(g, 0.8), y - 30, s.shunt), G = sockets(g, list, 0);
      lead(c, b[1], r[0], RED); lead(c, r[1], G[1], RED, 0); lead(c, G[0], b[0], BLACK, 0); lead(c, G[1], k[0], '#f5b41c', 6); lead(c, k[1], z[1], '#f5b41c', 0); lead(c, z[0], G[0], '#4aa3df', 0); text(c, 'S', mid(g, 0.8) - 60, y + 36, 18, '#ffe9a6');
    },
    convert(c, g, s, list) {
      const y = g.board + 14, amps = s.way === 'amps', x = mid(g, 0.24), A = sockets(g, list, 0), V = sockets(g, list, 1), r = resBox(c, mid(g, 0.74), y, amps ? K.shuntFor(s, s.top / 1000).toFixed(2) + ' Ω' : Math.round(s.add) + ' Ω', 112);
      shadow(c, x, y + 41, 66); box(c, x - 62, y - 38, 124, 76, 9, lin(c, 0, y - 38, 0, y + 38, ['#eef5f6', '#b5c8ce', '#7f979f'])); disc(c, x, y - 4, 23, '#26343a'); const q = -2.2 + 4.4 * s.push; line(c, [[x, y - 4], [x + Math.sin(q) * 19, y - 4 - Math.cos(q) * 19]], '#fff', 3.4); const p = [[x - 48, y + 25], [x + 48, y + 25]];
      if (amps) { lead(c, p[1], V[1], RED, 8); lead(c, V[0], A[1], RED, 8); lead(c, A[0], p[0], BLACK, 4); lead(c, r[0], A[0], '#f5b41c', 10); lead(c, r[1], A[1], '#f5b41c', 24); } else { lead(c, p[1], r[0], RED, 30); lead(c, r[1], A[1], RED, 4); lead(c, A[0], p[0], BLACK, 4); lead(c, V[1], p[1], '#f5b41c', 0); lead(c, V[0], p[0], '#4aa3df', 0); }
    },
    thermo(c, g, s, list) {
      const x = g.w / 2, foot = g.h - 40, w = 66, top = foot - 128, hot = Math.min(1, s.bath / 100), M = sockets(g, list, 0), N = s.mask ? M : list[1] && sockets(g, list, 1);
      shadow(c, x, foot + 30, 90); box(c, x - 78, foot + 2, 156, 26, 6, lin(c, 0, foot, 0, foot + 28, ['#eef5f6', '#8fa6ae'])); box(c, x - 26, foot + 6, 52, 18, 4, '#26343a'); text(c, s.mask || s.bath + ' °C', x, foot + 15.5, 15, '#ffcf4a'); box(c, x - 60, foot - 2, 120, 5, 2, hot > 0.3 ? `rgb(${90 + 165 * hot},70,40)` : '#41535a');
      c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(x - w, top, 2 * w, foot - top - 3); c.fillStyle = `rgba(${120 + 60 * hot},${190 - 20 * hot},${215 - 40 * hot},.62)`; c.fillRect(x - w, top + 22, 2 * w, foot - top - 25); c.fillStyle = 'rgba(255,255,255,.8)'; c.fillRect(x - w, top + 22, 2 * w, 2);
      if (s.touch) { lead(c, M[0], [x - 16, top - 18], BLACK, 0); lead(c, M[1], [x - 12, top - 18], RED, 0); }
      else {
        if (!s.mask) { const coil = [[x - 46, foot - 50], [x - 18, foot - 50]]; for (let i = 0; i < 7; i++) { c.strokeStyle = COPPER; c.lineWidth = 2.6; c.beginPath(); c.ellipse(x - 44 + i * 4, foot - 46, 4, 15, 0, 0, TAU); c.stroke(); } lead(c, M[0], coil[0], BLACK, 0); lead(c, M[1], coil[1], RED, 0); }
        if (N) { const q = x + 34, y = foot - 48; lead(c, N[0], [q - 6, y - 12], BLACK, 0); lead(c, N[1], [q + 6, y - 12], RED, 0); disc(c, q, y, 13, '#1f3f33'); disc(c, q - 4, y - 4, 4, 'rgba(255,255,255,.35)'); }
      }
      c.strokeStyle = '#a9c4cb'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(x - w - 6, top - 5); c.lineTo(x - w, top + 3); c.lineTo(x - w, foot); c.lineTo(x + w, foot); c.lineTo(x + w, top); c.stroke();
    },
    light(c, g, s, list) {
      const y = g.board - 4, a = g.x0 + 44, px = (g.x1 - a - 30) / 60, x = a + s.d * px, power = { dim: 0.45, medium: 0.7, bright: 1 }[s.lamp], M = sockets(g, list, 0);
      box(c, g.x0, y + 26, g.x1 - g.x0, 26, 4, lin(c, 0, y + 26, 0, y + 52, ['#ffe3a4', '#d99f45'])); for (let v = 0; v <= 60; v++) { const big = v % 10 === 0; line(c, [[a + v * px, y + 26], [a + v * px, y + (big ? 35 : 31)]], '#5e3416', big ? 1.4 : 0.7); if (big) text(c, String(v), a + v * px, y + 43, 12, '#5e3416'); }
      box(c, a - 12, y + 2, 24, 24, 4, '#33474f'); disc(c, a, y - 16, 19, `rgba(255,${230 + 20 * power},${170 + 60 * power},.95)`); line(c, [[a - 6, y - 2], [a - 5, y - 15], [a, y - 21], [a + 5, y - 15], [a + 6, y - 2]], '#e08a00', 2);
      line(c, [[x, y + 26], [x, y - 2]], '#8fa6ae', 5); disc(c, x + 3, y - 16, 16, '#5b2a2a'); disc(c, x, y - 16, 15, '#e8a08c'); const zig = []; for (let i = 0; i < 9; i++) zig.push([x + (i % 2 ? 8 : -8), y - 26 + i * 2.5]); line(c, zig, '#7a1f1f', 1.8);
      lead(c, M[0], [x - 3, y + 2], BLACK, 0); lead(c, M[1], [x + 4, y + 2], RED, 0); const w = Math.min(230, g.w - 60), S = g.strip; line(c, [[x, y + 36], [g.w / 2, S - 5]], 'rgba(255,220,240,.55)', 1.2); strip(c, g.w / 2 - w / 2, S, w, 38, s.d, { ...RULE, max: 70 }); text(c, 'cm', g.w / 2 + w / 2 + 20, S + 19, 15, '#e9f7fa');
    },
    parts(c, g, s, list) {
      const x = g.w / 2, y = g.board + 24, M = sockets(g, list, 0), hidden = !!(s.tube || s.mask), p = K.probe(s), a = [x - 62, y], b = [x + 62, y], red = s.swap ? b : a, black = s.swap ? a : b;
      if (s.tube) ['A', 'B', 'C', 'D'].forEach((t, i) => { const X = mid(g, 0.14 + i * 0.24), Y = g.desk + 32, on = t === s.tube; box(c, X - 26, Y - 14, 52, 28, 6, on ? PINK : '#26343a'); text(c, t, X, Y + 1, 18, '#fff'); });
      if (s.touch) { lead(c, M[1], [x - 3, y - 10], RED, 0); lead(c, M[0], [x + 3, y - 10], BLACK, 0); return; }
      shadow(c, x, y + 40, 84); box(c, x - 78, y - 32, 156, 68, 9, lin(c, 0, y - 32, 0, y + 36, ['#fff3cf', '#e9cf8e'])); line(c, [a, b], '#8fa6ae', 4); if (p.glow) glow(c, x, y, 74, '255,40,40', 0.8 * p.glow);
      if (hidden) { box(c, x - 40, y - 23, 80, 46, 7, lin(c, 0, y - 23, 0, y + 23, ['#3d4f57', '#1a272d'])); text(c, s.tube || s.mask, x - 14, y + 1, 26, '#ffcf4a'); disc(c, x + 20, y, 9, p.glow ? '#ff3b3b' : '#0a1215'); } else {
        if (s.part === 'resistor') { box(c, x - 27, y - 10, 54, 20, 8, '#e3cfa0'); (BANDS[s.value || 1000] || '').split(' ').forEach((q, i) => box(c, x - 18 + i * 12 - (i === 3 ? -3 : 0), y - 10, 5, 20, 0, q)); } if (s.part === 'capacitor') { box(c, x - 24, y - 17, 48, 34, 6, lin(c, 0, y - 17, 0, y + 17, ['#4d7fd0', '#1f3f8f', '#132a63'])); text(c, '220 µF', x, y + 1, 12, '#fff'); }
        if (s.part === 'diode') { box(c, x - 21, y - 9, 42, 18, 3, '#1a272d'); box(c, x + 9 * s.turn, y - 9, 6, 18, 0, '#dfe9ec'); } if (s.part === 'led') { disc(c, x, y, 15, p.glow ? '#ff2a2a' : '#a53434'); disc(c, x - 5, y - 5, 4, 'rgba(255,255,255,.6)'); line(c, [[x + 13 * s.turn, y - 9], [x + 13 * s.turn, y + 9]], '#5b1717', 2.5); }
      }
      [[M[1], red, RED], [M[0], black, BLACK]].forEach(([m, q, col]) => lead(c, m, [q[0], q[1] - 44], col, 0)); [[red, RED], [black, BLACK]].forEach(([q, col]) => { line(c, [[q[0], q[1]], [q[0], q[1] - 20]], '#dfe9ec', 3); box(c, q[0] - 5, q[1] - 46, 10, 28, 4, col); });
    },
    house(c, g, s) {
      const h = K.house(s), top = 86, y = 196, xs = [0.32, 0.57, 0.82].map(q => mid(g, q)), L = g.x0 + 26, hot = '#8a3b12', cold = '#2a63b8', rail = 100, back = 212, row = s.wiring === 'series', kx = mid(g, 0.5), ky = g.board + 26; box(c, g.x0, 56, g.x1 - g.x0, 178, 10, 'rgba(255,255,255,.6)');
      box(c, L - 20, top - 6, 44, 56, 6, '#26343a'); box(c, L - 8, top + 4, 20, 36, 4, s.blown ? '#5b2a2a' : '#fffdf5'); if (s.blown) { line(c, [[L + 2, top + 8], [L + 2, top + 16]], '#ffcf4a', 2); line(c, [[L + 2, top + 28], [L + 2, top + 36]], '#ffcf4a', 2); } else line(c, [[L + 2, top + 8], [L + 2, top + 36]], '#c9743c', 2); text(c, '5 A', L + 2, top + 62, 14, INK); text(c, '230 V', L + 4, back - 2, 14, INK);
      const lever = (x, Y, on) => { box(c, x - 11, Y - 15, 22, 30, 4, '#fffdf5'); c.strokeStyle = '#8fa6ae'; c.lineWidth = 1; c.strokeRect(x - 11, Y - 15, 22, 30); box(c, x - 6, on ? Y - 11 : Y + 1, 12, 10, 2, on ? '#0b6b45' : '#8fa6ae'); };
      const bulb = (x, Y, q) => { if (q > 0.001) glow(c, x, Y, 60, '255,214,90', Math.min(0.95, 0.12 + q)); box(c, x - 8, Y - 24, 16, 12, 2, '#41535a'); disc(c, x, Y, 15, q > 0.001 ? `rgb(255,${200 + 50 * q},${90 + 130 * q})` : '#eaf1f2'); line(c, [[x - 5, Y - 9], [x - 4, Y + 3], [x + 4, Y + 3], [x + 5, Y - 9]], q > 0.001 ? '#fff' : '#8a5a14', 1.6); };
      if (row) { line(c, [[L + 24, rail], [xs[0], rail], ...xs.slice(0, 2).flatMap((x, i) => [[x, rail], [x + 24, rail], [x + 24, y + 6], [xs[i + 1] - 24, y + 6], [xs[i + 1] - 24, rail], [xs[i + 1], rail]]), [xs[2] + 24, rail]], hot, 2.6); line(c, [[xs[2] + 24, rail], [xs[2] + 24, back + 8], [L + 20, back + 8]], cold, 2.6); } else { line(c, [[L + 24, rail], [xs[2], rail]], hot, 2.6); xs.forEach(x => { line(c, [[x, rail], [x, y - 34]], hot, 2.6); line(c, [[x + 8, y - 18], [x + 20, y - 18], [x + 20, back + 8]], cold, 2.6); }); line(c, [[L + 20, back + 8], [xs[2] + 20, back + 8]], cold, 2.6); }
      xs.forEach((x, i) => { lever(x, rail + 26, s.lamps[i]); line(c, [[x, rail + 41], [x, y - 24]], hot, 2.6); bulb(x, y - 6, h.glow[i]); });
      // the kettle, plugged in or not
      shadow(c, kx, ky + 44, 62); c.fillStyle = lin(c, kx - 46, 0, kx + 46, 0, ['#8fa6ae', '#f4f9fa', '#9fb5bc']); c.beginPath(); c.moveTo(kx - 34, ky - 34); c.lineTo(kx + 34, ky - 34); c.lineTo(kx + 46, ky + 40); c.lineTo(kx - 46, ky + 40); c.fill(); c.beginPath(); c.moveTo(kx - 38, ky - 14); c.lineTo(kx - 66, ky - 30); c.lineTo(kx - 60, ky - 34); c.lineTo(kx - 36, ky - 26); c.fill(); box(c, kx - 14, ky - 44, 28, 11, 4, '#26343a'); c.strokeStyle = '#26343a'; c.lineWidth = 8; c.beginPath(); c.moveTo(kx + 36, ky - 24); c.quadraticCurveTo(kx + 78, ky - 10, kx + 45, ky + 24); c.stroke(); text(c, '2000 W', kx, ky + 8, 16, INK);
      disc(c, kx + 26, ky + 28, 4.5, s.kettle && !s.blown ? '#ff3b3b' : '#5b6d74'); const px = mid(g, 0.9), py = g.row - 14; box(c, px - 20, py - 20, 40, 40, 6, '#fffdf5'); [[0, -8], [-8, 7], [8, 7]].forEach(([p, q]) => disc(c, px + p, py + q, 3, '#26343a')); if (s.kettle) { box(c, px - 13, py - 13, 26, 26, 6, '#26343a'); lead(c, [px, py + 12], [kx + 46, ky + 36], '#5b6d74', 26); } else lead(c, [px - 34, py + 70], [kx + 46, ky + 36], '#5b6d74', 18);
    },
    fix(c, g, s) { const w = Math.min(330, g.w - 50), x = g.w / 2 - w / 2, y = g.desk + 22, H = g.h - y - 16; box(c, x - 8, y - 8, w + 16, H + 16, 10, '#c98a3c'); box(c, x, y, w, H, 5, '#fffdf5'); c.save(); const k = Math.min(w / 260, H / 170); c.translate(g.w / 2 - 130 * k, y + (H - 170 * k) / 2); c.scale(k, k); paint(c, diagram('fix', s)); c.restore(); }
  };
  // The colour rings of the resistors that the lab uses
  const RING = ['#1a1a1a', '#7a4a1e', '#c8202f', '#f0801a', '#f2cf1d', '#2c8a3c', '#2f55c0', '#7a3fa8', '#8f8f8f', '#fafafa'], BANDS = {};
  [220, 330, 470, 680, 1000, 1500, 2200, 3300, 4700, 6800].forEach(v => { const t = String(v); BANDS[v] = [RING[t[0]], RING[t[1]], RING[t.length - 2], '#c9a227'].join(' '); });

  /* ---------- circuit diagrams ----------
     l: lines, each a list of points; o: circles [x, y, r]; f: filled dots; t: words [text, x, y]. The box is 260 x 170. */
  function diagram(kind, s = {}) {
    const l = [], o = [], f = [], t = [];
    const put = (x, y, up, lists) => lists.forEach(q => { const pts = q.map(([a, b]) => (up ? [x - b, y + a] : [x + a, y + b])); if (q.bold) pts.bold = true; l.push(pts); });
    const bold = pts => Object.assign(pts, { bold: true });
    const cell = (x, y, up, flip) => put(x, y, up, [[[-24, 0], [-5, 0]], [[flip ? 5 : -5, -13], [flip ? 5 : -5, 13]], bold([[flip ? -5 : 5, -7], [flip ? -5 : 5, 7]]), [[5, 0], [24, 0]]]);
    const res = (x, y, name, up, w = 17) => { put(x, y, up, [[[-w, -6], [w, -6], [w, 6], [-w, 6], [-w, -6]], [[-24, 0], [-w, 0]], [[w, 0], [24, 0]]]); if (name) t.push(up ? [name, x + 18, y] : [name, x, y - 15]); };
    const vary = (x, y, name) => { res(x, y, name); put(x, y, false, [[[-13, 13], [13, -13]], [[5, -12], [13, -13], [12, -5]]]); };
    const key = (x, y) => { put(x, y, false, [[[-24, 0], [-9, 0]], [[-9, 0], [10, -9]], [[10, 0], [24, 0]]]); f.push([x - 9, y], [x + 10, y]); };
    const meter = (x, y, name, up) => { o.push([x, y, 13]); t.push([name, x, y]); put(x, y, up, [[[-24, 0], [-13, 0]], [[13, 0], [24, 0]]]); };
    const run = (...pts) => l.push(pts), dot = (x, y) => f.push([x, y]), tip = (x, y) => l.push([[x - 4, y - 9], [x, y], [x + 4, y - 9]]), up = (x, y) => l.push([[x - 4, y + 9], [x, y], [x + 4, y + 9]]);
    const wire = y => { l.push(bold([[40, y], [220, y]])); t.push(['0', 32, y + 12], ['100', 234, y + 12]); };
    if (kind === 'length') { cell(70, 24, false, true); key(118, 24); vary(166, 24, ''); meter(220, 54, 'A', true); wire(98); run([46, 24], [40, 24], [40, 98]); run([190, 24], [220, 24], [220, 30]); run([220, 78], [220, 98]); meter(94, 146, 'V'); run([40, 98], [40, 146], [70, 146]); run([118, 146], [150, 146], [150, 98]); up(150, 98); dot(40, 98); }
    if (kind === 'cell') { cell(130, 78); meter(130, 28, 'V'); res(94, 138, 'R'); meter(170, 138, 'A'); run([106, 28], [40, 28], [40, 138], [70, 138]); run([154, 28], [220, 28], [220, 138], [194, 138]); run([40, 78], [106, 78]); run([154, 78], [220, 78]); run([118, 138], [146, 138]); dot(40, 78); dot(220, 78); }
    if (kind === 'potent') { cell(90, 24, false, true); vary(170, 24, ''); run([66, 24], [40, 24], [40, 80]); run([114, 24], [146, 24]); run([194, 24], [220, 24], [220, 80]); wire(80); cell(84, 136, false, true); t.push(['E₁, E₂', 84, 158]); meter(146, 136, 'G'); run([40, 80], [40, 136], [60, 136]); run([108, 136], [122, 136]); run([170, 136], [180, 136], [180, 80]); up(180, 80); dot(40, 80); }
    if (kind === 'bridge') { res(86, 26, 'X'); res(174, 26, 'R'); run([62, 26], [40, 26], [40, 104]); run([198, 26], [220, 26], [220, 104]); run([110, 26], [150, 26]); meter(130, 58, 'G', true); run([130, 26], [130, 34]); run([130, 82], [130, 104]); tip(130, 104); wire(104); cell(130, 146); run([40, 104], [40, 146], [106, 146]); run([154, 146], [220, 146], [220, 104]); dot(130, 26); dot(40, 104); dot(220, 104); }
    if (kind === 'galv') { cell(78, 28, false, true); res(178, 28, 'R'); run([54, 28], [30, 28], [30, 86], [106, 86]); run([102, 28], [154, 28]); run([202, 28], [230, 28], [230, 86], [154, 86]); meter(130, 86, 'G'); res(100, 140, 'S'); key(164, 140); run([54, 86], [54, 140], [76, 140]); run([124, 140], [140, 140]); run([188, 140], [206, 140], [206, 86]); dot(54, 86); dot(206, 86); }
    if (kind === 'convert') { res(90, 32, 'R'); meter(170, 32, 'G'); run([66, 32], [30, 32], [30, 140]); run([114, 32], [146, 32]); run([194, 32], [230, 32], [230, 140]); meter(130, 88, 'V'); run([30, 88], [106, 88]); run([154, 88], [230, 88]); cell(130, 140); run([30, 140], [106, 140]); run([154, 140], [230, 140]); dot(30, 88); dot(230, 88); }
    if (kind === 'thermo' || kind === 'light' || kind === 'parts') { kind === 'parts' ? (put(130, 40, false, [[[-22, -16], [22, -16], [22, 16], [-22, 16], [-22, -16]], [[-40, 0], [-22, 0]], [[22, 0], [40, 0]]]), t.push(['?', 130, 40])) : res(130, 40, '', false, 17); if (kind === 'thermo') { put(130, 40, false, [[[-14, 13], [12, -13], [20, -13]]]); t.push(['t', 158, 22]); } if (kind === 'light') [0, 12].forEach(q => put(116 + q, 14, false, [[[-10, -8], [4, 12]], [[-3, 9], [4, 12], [4, 4]]])); const e = kind === 'parts' ? 40 : 24; run([130 - e, 40], [60, 40], [60, 120], [106, 120]); run([130 + e, 40], [200, 40], [200, 120], [154, 120]); meter(130, 120, 'Ω'); }
    if (kind === 'fix') { cell(130, 30, false, !s.turned); t.push([s.turned ? '−' : '+', 150, 14], [s.turned ? '+' : '−', 110, 14]); run([154, 30], [220, 30], [220, 42]); run([106, 30], [40, 30], [40, 100], [76, 100]); s.volt === 'row' ? meter(220, 66, 'V', true) : run([220, 42], [220, 90]); run([220, 90], [220, 100], [206, 100]); s.amp === 'row' ? meter(182, 100, 'A') : run([206, 100], [158, 100]); run([158, 100], [124, 100]); res(100, 100, '10 Ω'); let y = 144; [['volt', 'V'], ['amp', 'A']].forEach(([k, n]) => { if (s[k] === 'side') { const L = y === 144 ? 58 : 48, R = y === 144 ? 142 : 152; meter(100, y, n); run([L, 100], [L, y], [76, y]); run([124, y], [R, y], [R, 100]); dot(L, 100); dot(R, 100); y = s.amp === 'side' ? 62 : 144; } }); }
    return { l, o, f, t };
  }
  function paint(c, d) { d.l.forEach(p => line(c, p, INK, p.bold ? 4 : 1.8)); d.o.forEach(([x, y, r]) => { disc(c, x, y, r, '#fff'); c.strokeStyle = INK; c.lineWidth = 1.8; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); }); d.f.forEach(([x, y]) => disc(c, x, y, 2.8, INK)); d.t.forEach(([s, x, y]) => text(c, s, x, y + 1, 15, INK)); }
  function drawing(kind, s) { const d = diagram(kind, s); return `<svg viewBox="0 0 260 170" aria-hidden="true">${d.l.map(p => `<path${p.bold ? ' class="bold"' : ''} d="M${p.map(q => q.join(' ')).join('L')}"/>`).join('')}${d.o.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}${d.f.map(([x, y]) => `<circle class="dot" cx="${x}" cy="${y}" r="2.8"/>`).join('')}${d.t.map(([s, x, y]) => `<text x="${x}" y="${y + 5}">${s}</text>`).join('')}</svg>`; }

  // A bench is run twice: first on a brush that paints nothing, to learn where the leads go, and then over the leads.
  const NOTHING = new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true });
  function scene(c, g, s, list) {
    leads = []; BENCH[s.kind](NOTHING, g, s, list);
    if (s.kind === 'light') { c.save(); c.beginPath(); c.rect(0, g.desk + 2, g.w, g.h); c.clip(); c.fillStyle = 'rgba(4,16,30,.62)'; c.fillRect(0, g.desk, g.w, g.h); glow(c, g.x0 + 44, g.board - 24, 250, '255,226,140', { dim: 0.34, medium: 0.52, bright: 0.75 }[s.lamp]); c.restore(); }
    meters(c, g, list, s.kind === 'parts' ? s.test : 'ohm'); leads.forEach(q => hang(c, q)); BENCH[s.kind](c, g, s, list);
  }

  const api = { TALL, WIDE, X, room, scene, drawing, line, disc, text };
  root.MeterDraw = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
