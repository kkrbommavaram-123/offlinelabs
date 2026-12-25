/* Pictures for the electronics lab: the workshop wall, the board with the circuit, the digital meters, a close look at the part, the oscilloscope and the drawings for setting up.
   Knows nothing about controls. Sizes are in scene units: 390 x 530 on a phone and 650 x 330 on a wide screen. Every circuit is drawn on a board of 360 x 228. */
(function (root) {
  const K = root.ElectronicsKernel || require('./kernel.js'), TAU = Math.PI * 2;
  const NUM = '"OL Barlow", "Segoe UI", Roboto, sans-serif';
  const TALL = { w: 390, h: 530, board: [15, 290], zone: [14, 44, 362, 236] }, WIDE = { w: 650, h: 330, board: [14, 64], zone: [388, 60, 248, 236] };
  const PINK = '#c4126a', INK = '#10282f', TEAL = '#0d5c6b', RED = '#c8321e', BLUE = '#2158c4', GOLD = '#d99a00', PAPER = '#fffaf0', ELECTRON = '#4db8ff';

  // ---------- brush helpers ----------
  function lin(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; }
  function box(c, x, y, w, h, r, fill, edge, width = 1.6) { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); if (edge) { c.strokeStyle = edge; c.lineWidth = width; c.stroke(); } }
  function disc(c, x, y, r, fill, edge, width = 2.4) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); if (edge) { c.strokeStyle = edge; c.lineWidth = width; c.stroke(); } }
  function line(c, pts, color, width, cap = 'round') { c.strokeStyle = color; c.lineWidth = width; c.lineCap = cap; c.lineJoin = 'round'; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.stroke(); }
  function area(c, pts, fill, edge) { c.fillStyle = fill; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.closePath(); c.fill(); if (edge) { c.strokeStyle = edge; c.lineWidth = 2.4; c.lineJoin = 'round'; c.stroke(); } }
  function text(c, s, x, y, size, color, align) { c.font = '600 ' + size + 'px ' + NUM; c.fillStyle = color; c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); }
  // A letter with a small one behind it, such as I_B
  function sub(c, s, x, y, size, color) { const [a, b] = s.split('_'); c.font = '600 ' + size + 'px ' + NUM; const w = c.measureText(a).width; text(c, a, x, y, size, color, 'left'); if (b) text(c, b, x + w + 1, y + size * 0.28, size * 0.72, color, 'left'); }

  // ---------- room: painted once ----------
  function room(c, g) {
    const { w, h } = g; c.clearRect(0, 0, w, h); c.fillStyle = lin(c, 0, 0, 0, h, ['#1d4a42', '#276055', '#1f5148']); c.fillRect(0, 0, w, h);
    // a pegboard wall, and along the top a border of zigzags and dots
    c.fillStyle = 'rgba(5,30,26,.28)'; for (let y = 52; y < h; y += 22) for (let x = 11; x < w; x += 22) { c.beginPath(); c.arc(x, y, 2, 0, TAU); c.fill(); }
    c.fillStyle = '#0f332d'; c.fillRect(0, 0, w, 32); for (let x = 0, i = 0; x < w; x += 26, i++) { line(c, [[x, 24], [x + 13, 8], [x + 26, 24]], '#ffc94a', 3); disc(c, x + 13, 21, 3.4, ['#ff7f5c', '#7fd8c4', '#ffb3cf'][i % 3]); } c.fillStyle = '#ffc94a'; c.fillRect(0, 32, w, 3);
    const [x, y] = g.board; box(c, x + 3, y + 5, 360, 228, 14, 'rgba(0,20,16,.4)'); box(c, x, y, 360, 228, 14, lin(c, 0, y, 0, y + 228, ['#fffdf6', '#f6ecd6']), '#b98a4a', 3); [[12, 12], [348, 12], [12, 216], [348, 216]].forEach(([a, b]) => { disc(c, x + a, y + b, 4.4, '#c9b48c'); line(c, [[x + a - 2.6, y + b - 2.6], [x + a + 2.6, y + b + 2.6]], '#7d6a45', 1.4); });
  }

  // ---------- symbols on the board ----------
  const wire = (c, pts, color = INK) => line(c, pts, color, 3), node = (c, x, y) => disc(c, x, y, 4.2, INK);
  function resistor(c, x, y, up, name) { c.save(); c.translate(x, y); if (up) c.rotate(Math.PI / 2); box(c, -26, -9, 52, 18, 3, '#e9d3a6', INK, 2.4); c.restore(); if (name) { if (up) sub(c, name, x + 14, y, 15, INK); else text(c, name, x, y - 20, 15, INK); } }
  function meter(c, x, y, s, edge = TEAL) { disc(c, x, y, 17, '#fff', edge, 3); text(c, s, x, y + 1, s.length > 1 ? 14 : 17, edge); }
  // A source of direct voltage: a box with its plus at the top
  function source(c, x, y, s) { box(c, x - 24, y - 24, 48, 48, 7, '#31404a', INK, 2.4); text(c, '+', x, y - 13, 17, '#ff9d86'); text(c, '−', x, y + 14, 17, '#9cc4ff'); if (s) text(c, s, x + 36, y, 17, INK); }
  function generator(c, x, y) { disc(c, x, y, 21, '#fff', INK, 2.8); c.strokeStyle = RED; c.lineWidth = 3; c.beginPath(); for (let q = -12; q <= 12; q++) c[q > -12 ? 'lineTo' : 'moveTo'](x + q, y - 7 * Math.sin(q / 12 * Math.PI)); c.stroke(); }
  // A diode that lets the current through in the direction a: 0 to the right, 1 down, 2 to the left, 3 up. bent: the corners of a Zener diode
  function diode(c, x, y, a, bent, fill = '#ffdf96', ink = INK) { c.save(); c.translate(x, y); c.rotate(a * Math.PI / 2); area(c, [[-12, -13], [-12, 13], [12, 0]], fill, ink); line(c, bent ? [[18, -18], [12, -13], [12, 13], [6, 18]] : [[12, -14], [12, 14]], ink, 3.4); c.restore(); }
  const plates = (c, x, y, mark) => { line(c, [[x - 17, y - 5], [x + 17, y - 5]], INK, 4, 'butt'); line(c, [[x - 17, y + 5], [x + 17, y + 5]], INK, 4, 'butt'); if (mark) text(c, '+', x - 23, y - 14, 15, RED); };
  function led(c, x, y, on) { if (on) { const g = c.createRadialGradient(x, y, 4, x, y, 46); g.addColorStop(0, 'rgba(255,90,60,.75)'); g.addColorStop(1, 'rgba(255,90,60,0)'); c.fillStyle = g; c.fillRect(x - 46, y - 46, 92, 92); } diode(c, x, y, 1, false, on ? '#ff5a3c' : '#e7cfc6'); [0, 9].forEach(q => { const u = x + 18 + q, v = y - 8 + q; line(c, [[u, v], [u + 10, v - 10]], INK, 1.8); area(c, [[u + 13, v - 13], [u + 5, v - 10], [u + 10, v - 5]], INK); }); }
  // The gates in their American shapes, about 46 wide, with the middle at (x, y). Returns where the inputs and the output are
  function gate(c, x, y, kind) {
    const turns = /^n/.test(kind), f = '#d9efe9'; c.save(); c.translate(x, y); c.strokeStyle = INK; c.lineWidth = 2.8; c.lineJoin = 'round'; c.fillStyle = f; c.beginPath();
    if (kind === 'not') { c.moveTo(-18, -15); c.lineTo(-18, 15); c.lineTo(11, 0); c.closePath(); }
    else if (/and/.test(kind)) { c.moveTo(-22, -20); c.lineTo(0, -20); c.arc(0, 0, 20, -Math.PI / 2, Math.PI / 2); c.lineTo(-22, 20); c.closePath(); }
    else { c.moveTo(-22, -20); c.quadraticCurveTo(8, -20, 21, 0); c.quadraticCurveTo(8, 20, -22, 20); c.quadraticCurveTo(-12, 0, -22, -20); }
    c.fill(); c.stroke(); if (kind === 'xor') { c.beginPath(); c.moveTo(-28, -20); c.quadraticCurveTo(-18, 0, -28, 20); c.stroke(); }
    if (turns) disc(c, kind === 'not' ? 16 : 25, 0, 4.4, f, INK, 2.4); c.restore();
  }

  // ---------- the six circuits on the board ----------
  const BOARD = {
    zener(c, s) {
      wire(c, [[44, 90], [44, 46], [316, 46], [316, 190], [44, 190], [44, 140]]); wire(c, [[234, 46], [234, 190]]); node(c, 234, 46); node(c, 234, 190);
      source(c, 44, 116, 'E'); resistor(c, 104, 46, false, s.R + ' Ω'); meter(c, 172, 46, 'mA'); diode(c, 234, 118, s.way === 'forward' ? 1 : 3, true); meter(c, 316, 118, 'V', RED);
    },
    trans(c) {
      wire(c, [[36, 130], [36, 104], [172, 104]]); wire(c, [[36, 178], [36, 204], [324, 204], [324, 148]]); wire(c, [[324, 96], [324, 36], [212, 36], [212, 76]]); wire(c, [[212, 132], [212, 204]]); wire(c, [[148, 104], [148, 204]]); [[148, 104], [148, 204], [212, 204]].forEach(p => node(c, ...p));
      source(c, 36, 152); resistor(c, 70, 104); text(c, 'R', 70, 84, 15, INK); meter(c, 116, 104, 'µA'); meter(c, 148, 158, 'V', RED); meter(c, 268, 36, 'mA'); source(c, 324, 122);
      disc(c, 202, 104, 31, '#fdeedd', INK, 2.8); wire(c, [[172, 104], [190, 104]]); line(c, [[190, 86], [190, 122]], INK, 5, 'butt'); line(c, [[191, 97], [212, 81], [212, 72]], INK, 3); line(c, [[191, 111], [212, 127], [212, 136]], INK, 3); area(c, [[210, 125.5], [199, 122.6], [204.6, 115.2]], INK);
      sub(c, 'C', 220, 64, 15, INK); sub(c, 'B', 158, 88, 15, INK); sub(c, 'E', 220, 146, 15, INK); sub(c, 'V_BE', 98, 162, 14, RED); sub(c, 'I_C', 260, 66, 14, TEAL); sub(c, 'I_B', 108, 134, 14, TEAL); sub(c, 'V_CE', 288, 172, 14, INK);
    },
    rect(c, s) {
      const x = s.cap ? 304 : 270, full = s.way === 'full'; if (!full) wire(c, [[44, 97], [44, 44], [x, 44], [x, 190], [44, 190], [44, 139]]);
      if (s.way === 'half') diode(c, 128, 44, 0);
      if (full) {   // the diamond: the supply comes to its left and right corners, plus leaves at the top and minus at the bottom
        const X = 148, Y = 117, r = 52, small = (q, u, a) => { c.save(); c.translate(q, u); c.scale(0.72, 0.72); diode(c, 0, 0, a); c.restore(); };
        wire(c, [[44, 97], [44, 70], [74, 70], [74, Y], [X - r, Y]]); wire(c, [[44, 139], [44, 208], [218, 208], [218, Y], [X + r, Y]]); wire(c, [[X, Y - r], [X, 44], [x, 44], [x, 190], [224, 190]]); wire(c, [[X, Y + r], [X, 190], [212, 190]]);
        wire(c, [[X - r, Y], [X, Y - r], [X + r, Y], [X, Y + r], [X - r, Y]]); small(X - 26, Y - 26, -0.5); small(X + 26, Y - 26, -1.5); small(X - 26, Y + 26, -1.5); small(X + 26, Y + 26, -0.5); [[X - r, Y], [X + r, Y], [X, Y - r], [X, Y + r]].forEach(p => node(c, ...p));
        c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.arc(218, 190, 6, Math.PI, 0); c.stroke();   // two wires that cross without touching
      }
      generator(c, 44, 118);
      if (s.cap) { wire(c, [[250, 44], [250, 111]]); wire(c, [[250, 123], [250, 190]]); node(c, 250, 44); node(c, 250, 190); plates(c, 250, 117, true); }
      resistor(c, x, 117, true); text(c, 'R', x - 18, 117, 15, INK); [[44, '#c8321e'], [190, '#10282f']].forEach(([y, q]) => { line(c, [[x, y], [x + 26, y - 12]], q, 4); disc(c, x, y, 6.5, q); }); text(c, 'CRO', x + 16, 18, 13, '#46606a');
    },
    logic(c, s) {
      const net = K.NET[s.gate], ya = 74, yb = 154, m = 114, one = s.gate === 'not', out = K.logic(s), hot = v => (v ? RED : '#53707a');
      const toggle = (y, v, n) => { box(c, 40, y - 22, 34, 44, 7, '#31404a'); box(c, 44, v ? y - 18 : y, 26, 18, 5, v ? '#ff8a6b' : '#b9c7cc'); text(c, v ? '1' : '0', 57, v ? y - 8.5 : y + 9.5, 15, INK); text(c, n, 25, y, 20, INK); };
      const bend = net ? 206 : 160; wire(c, [[74, ya], [bend, ya]], hot(s.A)); if (!one) wire(c, [[74, yb], [bend, yb]], hot(s.B)); wire(c, [[one ? 196 : net ? 262 : 214, m], [300, m]], hot(out)); toggle(ya, s.A, 'A'); if (!one) toggle(yb, s.B, 'B');
      if (s.shut) { box(c, 128, 58, 92, 112, 8, '#22282e', INK); for (let i = 0; i < 4; i++) [118, 220].forEach(x => box(c, x, 66 + i * 26, 10, 9, 1, '#c3cdd2')); disc(c, 174, 66, 5, '#3c454c'); text(c, s.name, 174, 116, 46, '#ffc94a'); wire(c, [[74, ya], [118, ya]], hot(s.A)); wire(c, [[74, yb], [118, yb]], hot(s.B)); wire(c, [[230, m], [300, m]], hot(out)); }
      else if (net) { [[ya, 1 - s.A], [yb, 1 - s.B]].forEach(([y, v], i) => { wire(c, [[156, y], [206, y], [206, m + (i ? 10 : -10)], [222, m + (i ? 10 : -10)]], hot(v)); gate(c, 138, y, 'not'); }); gate(c, 242, m, net.last); if (s.name) { box(c, 96, 14, 30, 30, 7, PINK); text(c, s.name, 111, 30, 20, '#fff'); } }
      else { if (one) wire(c, [[160, ya], [160, m], [166, m]], hot(s.A)); else { wire(c, [[160, ya], [160, m - 10], [180, m - 10]], hot(s.A)); wire(c, [[160, yb], [160, m + 10], [180, m + 10]], hot(s.B)); } gate(c, one ? 184 : 194, m, s.gate); }
      text(c, 'Y', 284, m - 16, 18, INK); wire(c, [[300, m], [318, m], [318, 200]], INK); led(c, 318, 140, !!out); resistor(c, 318, 182, true); line(c, [[304, 212], [332, 212]], INK, 3); line(c, [[309, 217], [327, 217]], INK, 2); line(c, [[318, 208], [318, 212]], INK, 3);
    },
    rc(c, s) {
      const up = s.phase === 'done' ? 0 : (s.way === 'charge') === (s.phase === 'go') ? 1 : -1; wire(c, [[42, 94], [42, 46], [112, 46]]); wire(c, [[42, 142], [42, 194], [322, 194], [322, 76]]); wire(c, [[112, 106], [112, 194]]); wire(c, [[156, 76], [322, 76]]); wire(c, [[256, 76], [256, 129]]); wire(c, [[256, 141], [256, 194]]); [[112, 194], [256, 76], [256, 194]].forEach(p => node(c, ...p));
      source(c, 42, 118); resistor(c, 204, 76, false, 'R'); plates(c, 256, 135, true); text(c, 'C', 286, 135, 16, INK); meter(c, 322, 135, 'V', RED); disc(c, 112, 46, 5, '#fff', INK); disc(c, 112, 106, 5, '#fff', INK); line(c, [[156, 76], [116, 76 - 27 * up]], PINK, 5); disc(c, 156, 76, 5.4, INK);
    },
    ac(c) { wire(c, [[56, 97], [56, 46], [300, 46], [300, 112]]); wire(c, [[300, 124], [300, 190], [56, 190], [56, 139]]); wire(c, [[126, 46], [126, 190]]); node(c, 126, 46); node(c, 126, 190); generator(c, 56, 118); meter(c, 126, 118, 'V', RED); meter(c, 214, 46, 'mA'); plates(c, 300, 118); text(c, 'C', 330, 118, 16, INK); }
  };

  // ---------- the digital meters and the close look at the part ----------
  function lcd(c, x, y, w, h, name, value) { box(c, x, y, w, h, 7, '#0b211d', '#ffc94a', 1.4); box(c, x + 4, y + 4, w - 8, h - 8, 4, '#d9f2c4'); sub(c, name, x + 11, y + h / 2 + 1, 17, '#3d5f33'); text(c, value, x + w - 11, y + h / 2 + 1, 21, '#132e27', 'right'); }
  // What the meters show: [name, text]
  function screens(s) {
    const E = root.ElectronicsPracticals, r = E ? E.shows(s) : [];
    return { zener: () => [['E', s.E.toFixed(1) + ' V'], ['V', r[0].toFixed(2) + ' V'], ['I', r[1].toFixed(1) + ' mA']], trans: () => [['I_B', s.ib.toFixed(s.ib % 1 ? 1 : 0) + ' µA'], ['V_BE', r[0].toFixed(3) + ' V'], ['V_CE', s.vce.toFixed(1) + ' V'], ['I_C', r[1].toFixed(2) + ' mA']], logic: () => [], rc: () => [['t', s.t.toFixed(1) + ' s'], ['V', r[0].toFixed(2) + ' V']], ac: () => [['V', '~ ' + s.V.toFixed(1) + ' V'], ['I', '~ ' + r[0].toFixed(2) + ' mA']] }[s.kind]();
  }
  const LOOK = {
    zener(c, w, h, s) {   // a small glass tube with a band at the end where a current that flows forwards comes out
      const x = w / 2, y = h * 0.42, f = s.way === 'forward'; line(c, [[12, y], [w - 12, y]], '#c3cdd2', 5, 'butt'); box(c, x - 38, y - 17, 76, 34, 14, lin(c, 0, y - 17, 0, y + 17, ['#ffd9a8', '#ef8f3c', '#b85a16']), '#7a3a0c'); box(c, f ? x + 16 : x - 28, y - 17, 12, 34, 0, '#1d1d1f'); c.save(); c.translate(x, h * 0.8); c.scale(0.95, 0.95); line(c, [[-46, 0], [46, 0]], '#eaf6f2', 3); diode(c, 0, 0, f ? 0 : 2, true, '#ffdf96', '#eaf6f2'); c.restore(); text(c, '+', 16, y - 18, 20, '#ffb09c'); text(c, '−', w - 16, y - 18, 20, '#a9ceff');
    },
    trans(c, w, h, s) {   // the inside: a thin p layer between two n layers. Electrons run from E to C, and few of them leave through B
      const x = w * 0.35, W = w * 0.48, y = h * 0.1, H = h * 0.8, E = root.ElectronicsPracticals, I = E ? E.shows(s)[1] : 0; [[0, 0.4, '#8fc7e8', 'n'], [0.4, 0.14, '#ffb48f', 'p'], [0.54, 0.46, '#8fc7e8', 'n']].forEach(([a, b, q, n]) => { box(c, x, y + a * H, W, b * H, 0, q, '#0f332d', 1.6); text(c, n, x + W + 12, y + (a + b / 2) * H, 17, '#eaf6f2'); });
      const n = I > 0.02 ? Math.min(7, 1 + Math.round(I / 2)) : 0; for (let i = 0; i < n; i++) { const q = x + W * (i + 0.5) / n; line(c, [[q, y + H * 0.92], [q, y + H * 0.1]], ELECTRON, 2); area(c, [[q, y + H * 0.05], [q - 4.4, y + H * 0.13], [q + 4.4, y + H * 0.13]], ELECTRON); [0.24, 0.72].forEach(v => { const Y = y + H * (v + 0.05 * (i % 3)); disc(c, q, Y, 4.6, '#1d6fae'); line(c, [[q - 2.4, Y], [q + 2.4, Y]], '#fff', 1.4, 'butt'); }); }
      if (s.ib > 0) { line(c, [[x - 6, y + H * 0.47], [x - 26, y + H * 0.47]], ELECTRON, 2); area(c, [[x - 32, y + H * 0.47], [x - 24, y + H * 0.47 - 4], [x - 24, y + H * 0.47 + 4]], ELECTRON); } text(c, 'C', x - 16, y + H * 0.2, 18, '#ffc94a'); text(c, 'B', x - 42, y + H * 0.47, 18, '#ffc94a'); text(c, 'E', x - 16, y + H * 0.78, 18, '#ffc94a');
    },
    rc(c, w, h, s) {   // two plates with their charge
      const v = K.volts(s, s.t) / s.V0, n = Math.round(v * 8), x0 = w * 0.16, W = w * 0.68; box(c, x0, h * 0.26, W, 12, 2, '#c3cdd2'); box(c, x0, h * 0.68, W, 12, 2, '#c3cdd2'); line(c, [[w / 2, 6], [w / 2, h * 0.26]], '#c3cdd2', 4, 'butt'); line(c, [[w / 2, h * 0.68 + 12], [w / 2, h - 6]], '#c3cdd2', 4, 'butt');
      for (let i = 0; i < n; i++) { const x = x0 + W * (i + 0.5) / 8; text(c, '+', x, h * 0.26 + 23, 19, '#ffb09c'); text(c, '−', x, h * 0.68 - 9, 19, '#a9ceff'); }
    },
    ac(c, w, h, s) { const x = w / 2, k = Math.min(1, 0.55 + s.C / 22), W = 84 * k, H = 58 * k, y = h * 0.42; line(c, [[x - W * 0.3, y + H / 2], [x - W * 0.3, h - 12]], '#c3cdd2', 4, 'butt'); line(c, [[x + W * 0.3, y + H / 2], [x + W * 0.3, h - 12]], '#c3cdd2', 4, 'butt'); box(c, x - W / 2, y - H / 2, W, H, 7, lin(c, 0, y - H / 2, 0, y + H / 2, ['#ffd765', '#e0a21a', '#b87a08']), '#7a5204'); text(c, s.C + ' µF', x, y, 19 * k + 2, '#3a2700'); },
    logic(c, w, h, s) {   // the lamp from near
      const on = K.logic(s), x = w / 2, y = h * 0.4; if (on) { const g = c.createRadialGradient(x, y, 8, x, y, 96); g.addColorStop(0, 'rgba(255,120,80,.95)'); g.addColorStop(1, 'rgba(255,120,80,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }
      [[-9, 26], [9, 16]].forEach(([q, l]) => line(c, [[x + q, y + 34], [x + q, h - l]], '#c3cdd2', 4, 'butt')); c.fillStyle = on ? lin(c, x - 24, 0, x + 24, 0, ['#ff7a5c', '#ffd2c2', '#ff4a28']) : lin(c, x - 24, 0, x + 24, 0, ['#8c4a3e', '#b98074', '#7c3a2e']); c.beginPath(); c.arc(x, y - 6, 24, Math.PI, 0); c.lineTo(x + 24, y + 28); c.lineTo(x - 24, y + 28); c.closePath(); c.fill(); box(c, x - 29, y + 26, 58, 9, 2, on ? '#ff4a28' : '#7c3a2e');
    }
  };
  // The oscilloscope: 10 squares wide and 8 high. The wave begins to rise at the left edge
  function scope(c, z, s, quiet) {
    const [zx, zy, zw, zh] = z, q = Math.min((zw - 14) / 10, (zh - 34) / 8), W = 10 * q, H = 8 * q, x = zx + (zw - W) / 2, y = zy + 6, m = y + H / 2; box(c, x - 8, zy - 2, W + 16, H + 40, 10, '#d8dee0', '#0b211d', 2); box(c, x, y, W, H, 4, '#062420');
    c.save(); c.beginPath(); c.rect(x, y, W, H); c.clip(); c.lineWidth = 1; for (let i = 0; i <= 10; i++) line(c, [[x + i * q, y], [x + i * q, y + H]], i === 5 ? 'rgba(140,230,200,.5)' : 'rgba(140,230,200,.24)', 1, 'butt'); for (let i = 0; i <= 8; i++) line(c, [[x, y + i * q], [x + W, y + i * q]], i === 4 ? 'rgba(140,230,200,.65)' : 'rgba(140,230,200,.24)', i === 4 ? 1.6 : 1, 'butt');
    for (let i = 1; i < 50; i++) line(c, [[x + i * q / 5, m - 2.6], [x + i * q / 5, m + 2.6]], 'rgba(140,230,200,.5)', 1, 'butt'); for (let i = 1; i < 40; i++) line(c, [[x + 5 * q - 2.6, y + i * q / 5], [x + 5 * q + 2.6, y + i * q / 5]], 'rgba(140,230,200,.5)', 1, 'butt');
    const w = quiet ? [0] : K.wave(s), T = K.period(s), pts = []; for (let i = 0; i <= 500; i++) { const t = i / 500 * 10 * s.tdiv; pts.push([x + W * i / 500, m - w[Math.floor((t / T % 1) * w.length) % w.length] / s.vdiv * q]); } line(c, pts, 'rgba(90,255,190,.3)', 6); line(c, pts, '#7dffcf', 2.2); c.restore();
    text(c, s.vdiv + ' V / □', x + W * 0.25, y + H + 17, 17, INK); text(c, s.tdiv + ' ms / □', x + W * 0.75, y + H + 17, 17, INK);
  }

  // quiet: before the measuring begins, the meters show nothing yet: two of them would give the set-up away
  function draw(c, g, s, quiet) {
    c.save(); c.translate(g.board[0], g.board[1]); BOARD[s.kind](c, s); c.restore(); if (s.kind === 'rect') { scope(c, g.zone, s, quiet); return; }
    const [x, y, w, h] = g.zone, list = screens(s), n = list.length, tall = g === TALL, lw = tall ? 178 : w, lh = tall ? Math.min(58, (h - 6 * (n - 1)) / Math.max(1, n)) : 34; list.forEach(([a, b], i) => lcd(c, x, y + i * (lh + 6), lw, lh, a, quiet ? '– –' : b));
    const at = tall ? [n ? x + lw + 10 : x + 60, y, n ? w - lw - 10 : w - 120, h] : [x, y + n * (lh + 6), w, h - n * (lh + 6)]; box(c, ...at, 12, 'rgba(8,38,33,.82)', '#7fd8c4', 1.6); c.save(); c.translate(at[0], at[1]); c.beginPath(); c.rect(0, 0, at[2], at[3]); c.clip(); LOOK[s.kind](c, at[2], at[3], s); c.restore();
  }

  // ---------- the drawings for setting up ----------
  const svg = (w, h, inner) => `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${inner}</svg>`, say = (s, x, y, size = 18, more = '') => `<text x="${x}" y="${y}" style="font-size:${size}px${more}">${s}</text>`;
  // A loop: a source, a resistor and a part that keeps some of the voltage
  const loop = (volts, ohms, part, amps) => svg(320, 170, `<path class="bold" d="M50 62V34H270V136H50V110"/><rect x="26" y="62" width="48" height="48" rx="7" style="fill:#31404a"/>${say('+', 50, 80, 20, ';fill:#ff9d86')}${say('−', 50, 104, 20, ';fill:#9cc4ff')}${say(volts, 98, 92, 20, ';text-anchor:middle')}<rect x="130" y="24" width="60" height="20" rx="3" style="fill:#e9d3a6;stroke:#10282f;stroke-width:2"/>${say(ohms, 160, 66, 19, ';fill:#c4126a')}${part}${say(amps, 160, 162, 18)}`);
  const PART = {
    zener: '<path style="fill:#ffdf96;stroke:#10282f;stroke-width:2.4" d="M257 97H283L270 73Z"/><path class="bold" d="M252 78L257 72H283L288 66"/>', base: '<path style="fill:#ffdf96;stroke:#10282f;stroke-width:2.4" d="M257 73H283L270 97Z"/><path class="bold" d="M256 98H284"/>', led: '<path style="fill:#ff9d86;stroke:#10282f;stroke-width:2.4" d="M257 73H283L270 97Z"/><path class="bold" d="M256 98H284M291 80l10-10M297 88l10-10"/>'
  };
  // A pointer meter with a scale from 0 to most: 50 small steps
  function dial(v, most, unit) {
    const at = (q, r) => { const a = (-58 + q * 116) * Math.PI / 180; return [(160 + r * Math.sin(a)).toFixed(1), (178 - r * Math.cos(a)).toFixed(1)]; }; let s = '';
    for (let i = 0; i <= 50; i++) { const big = i % 10 === 0; s += `<path ${i % 5 ? '' : 'class="bold" '}d="M${at(i / 50, 142)}L${at(i / 50, big ? 122 : i % 5 ? 133 : 128)}"/>`; if (big) { const [x, y] = at(i / 50, 155); s += say(i / 50 * most, x, Number(y) + (i % 50 ? 5 : -2), 18); } }
    return svg(320, 204, `<rect x="6" y="4" width="308" height="196" rx="14" style="fill:#fffdf5;stroke:#276055;stroke-width:4"/>${s}<path d="M160 178L${at(v / most, 136)}" style="stroke:#c4126a;stroke-width:2.6"/><circle cx="160" cy="178" r="8" fill="#10282f"/><text class="unit" x="272" y="184">${unit}</text>`);
  }
  const BANDS = ['#1a1a1a', '#7a4a21', '#c8321e', '#f07c12', '#f6d21c', '#2c9a48', '#2158c4', '#8a3fc0', '#8c9499', '#ffffff'];
  const DRAWING = {
    zener: h => loop('18 V', 'R = ?', PART.zener + say('≥ 5 V', 222, 92, 18), 'I ≤ ' + h.most + ' mA'), output: h => loop('5 V', h.RB + ' kΩ', PART.base + say('0.7 V', 232, 92, 18), 'I_B = ?'.replace('I_B', 'I<tspan dy="4" style="font-size:13px">B</tspan><tspan dy="-4">').replace(' = ?', ' = ?</tspan>')), morgan: h => loop('5 V', 'R = ?', PART.led + say('2 V', 238, 92, 18), 'I = ' + h.most + ' mA'),
    gain: h => dial(h.show, 100, 'µA'), accap: h => dial(h.V, 10, 'V ~'),
    input: h => {   // six tests with the diode range of a multimeter: only from the base to another pin does it show 0.7 V
      const pairs = [[1, 2], [2, 1], [1, 3], [3, 1], [2, 3], [3, 2]]; let s = '<path d="M34 30a26 26 0 0 1 52 0V62H34Z" style="fill:#22282e;stroke:none"/>'; [44, 60, 76].forEach((x, i) => { s += `<path d="M${x} 62V120" style="stroke:#8b97a0;stroke-width:5"/>${say(i + 1, x, 144, 20)}`; });
      pairs.forEach(([a, b], i) => { const x = i % 2 ? 222 : 122, y = 12 + (i >> 1) * 48; s += `<rect x="${x}" y="${y}" width="92" height="40" rx="7" style="fill:#d9f2c4;stroke:#276055;stroke-width:2"/><circle cx="${x + 14}" cy="${y + 20}" r="9.5" style="fill:#c8321e"/><circle cx="${x + 36}" cy="${y + 20}" r="9.5" style="fill:#10282f"/>${say(a, x + 14, y + 26, 16, ';fill:#fff')}${say(b, x + 36, y + 26, 16, ';fill:#fff')}${say(a === h.pin ? (b > a ? '0.68' : '0.66') : 'OL', x + 68, y + 27, 18)}`; }); return svg(320, 156, s);
    },
    rect: h => {   // whole squares from one hill to the next
      let d = '', s = ''; for (let i = 0; i <= 10; i++) s += `<path d="M${10 + i * 30} 8V188" style="stroke:#7fb5a8"/>`; for (let i = 0; i <= 6; i++) s += `<path d="M10 ${8 + i * 30}H310" style="stroke:${i === 3 ? '#0d5c6b' : '#7fb5a8'}"/>`;
      for (let x = 0; x <= 300; x += 3) d += `${x ? 'L' : 'M'}${10 + x} ${(98 - 62 * Math.sin(x / 30 / h.cells * TAU)).toFixed(1)}`; return svg(320, 222, `${s}<path d="${d}" style="stroke:#c4126a;stroke-width:3.4"/><path d="M10 194V204M40 194V204M10 199H40" class="bold"/>${say(h.div + ' ms', 72, 210, 19)}`);
    },
    gates: h => {   // pin 1 is at the lower left when the notch is on the left; 14 is above it
      let s = ''; for (let n = 1; n <= 14; n++) { const low = n <= 7, x = low ? 46 + (n - 1) * 38 : 46 + (14 - n) * 38; s += `<rect x="${x - 7}" y="${low ? 116 : 40}" width="14" height="22" style="fill:#c3cdd2;stroke:#46606a"/>`; if (n === h.pin) s += `<path d="${low ? `M${x} 176V146M${x - 8} 155L${x} 144L${x + 8} 155` : `M${x} 4V32M${x - 8} 24L${x} 35L${x + 8} 24`}" style="stroke:#c4126a;stroke-width:4"/>`; if (n === 1) s += h.pin === 1 ? '' : say(1, x, 158, 19); }
      return svg(320, 180, `${s}<rect x="20" y="58" width="280" height="62" rx="5" style="fill:#22282e"/><path d="M20 78a11 11 0 0 1 0 22Z" style="fill:#8b97a0;stroke:none"/>`);
    },
    charge: h => {   // the colours of the digits 0 to 9, and the resistor
      const [a, b, z] = h.R === 100 ? [1, 0, 4] : [Math.floor(h.R / 10), h.R % 10, 3]; let s = '<path d="M20 52H300" style="stroke:#8b97a0;stroke-width:6"/><rect x="70" y="24" width="180" height="56" rx="16" style="fill:#e9d3a6;stroke:#8a6a34;stroke-width:2"/>'; [[a, 96], [b, 126], [z, 156]].forEach(([q, x]) => { s += `<rect x="${x}" y="24" width="15" height="56" style="fill:${BANDS[q]}"/>`; }); s += '<rect x="216" y="24" width="13" height="56" style="fill:#c79a2e"/>';
      BANDS.forEach((q, i) => { s += `<rect x="${13 + i * 30}" y="104" width="24" height="24" rx="4" style="fill:${q};stroke:#10282f;stroke-width:1.4"/>${say(i, 25 + i * 30, 148, 19)}`; }); return svg(320, 156, s);
    }
  };
  const drawing = (id, h) => DRAWING[id](h);

  const api = { TALL, WIDE, PINK, INK, TEAL, BANDS, BOARD, LOOK, room, draw, drawing, line, disc, text };
  root.ElectronicsDraw = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
