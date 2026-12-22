/* Measuring, graphs and chance, pictures: the room, the six benches, their instruments and the small pictures on the buttons.
   Knows nothing about controls. Sizes are in scene units: 390 x 500 on a phone and 650 x 480 on a wide screen. */
(function (root) {
  const K = root.MeasureKernel, E = root.MeasurePracticals, TAU = Math.PI * 2, RAD = K.RAD;
  const NUM = '"OL Barlow", "Segoe UI", Roboto, sans-serif', SANS = '-apple-system, "Segoe UI", Roboto, "Noto Sans", sans-serif';
  /* top: where the table begins;  cm: scene units for one centimetre;  lens: x, y and size of a magnifier */
  const TALL = { w: 390, h: 500, top: 424, name: 'tall',
    ruler: { x: 21, y: 330, cm: 23.2, lens: [[98, 128, 64], [292, 128, 64]] },
    angle: { at: [195, 366], r: 156, lens: [324, 118, 50], unit: 1 },
    mix: { jug: 296, lens: [92, 124, 62], cups: 30, step: 46, stem: 62 },
    tile: { at: [195, 92], u: 34, high: 24 },
    spring: { x: 100, ruler: 172, y: 58, cm: 11.6, lens: [312, 150, 62], pile: 306 },
    chance: { box: [46, 204, 320, 176], lens: [[72, 100, 50], [318, 100, 50]], toy: [195, 104] } };
  const WIDE = { w: 650, h: 480, top: 408, name: 'wide',
    ruler: { x: 31, y: 306, cm: 39.2, lens: [[180, 130, 70], [470, 130, 70]] },
    angle: { at: [228, 364], r: 190, lens: [548, 170, 76], unit: 1.28 },
    mix: { jug: 330, lens: [548, 176, 80], cups: 46, step: 58, stem: 50 },
    tile: { at: [325, 74], u: 37, high: 27 },
    spring: { x: 200, ruler: 288, y: 46, cm: 11.6, lens: [500, 160, 84], pile: 500 },
    chance: { box: [56, 66, 326, 300], lens: [[464, 118, 52], [586, 118, 52]], toy: [525, 290] } };
  const GOLD = '#ffc94a', INK = '#10282f', DEEP = '#083f4b', PINK = '#c4126a', TEAL = '#0d5c6b', CREAM = '#fffdf3';
  const STEEL = ['#5c7078', '#f2f7f7', '#9db0b6', '#465960'], WOOD = ['#a05c2f', '#7a411f', '#542a12'], PLANK = ['#f3c47c', '#dc9a4e', '#b06f2c'];
  const LINES = ['#0d5c6b', '#c4126a', '#e09a00', '#2f8ea0', '#8c5fc0', '#0b6b45', '#d3540f', '#46606a', '#5b2d94', '#177789'];

  // ---------- brush helpers ----------
  function lin(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; }
  function box(c, x, y, w, h, r, fill) { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
  function disc(c, x, y, r, fill) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function oval(c, x, y, rx, ry, fill) { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); }
  function trace(c, pts) { c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); }
  function line(c, pts, color, width) { c.strokeStyle = color; c.lineWidth = width; trace(c, pts); c.stroke(); }
  function poly(c, pts, fill) { c.fillStyle = fill; trace(c, pts); c.closePath(); c.fill(); }
  function text(c, s, x, y, size, color, align, font) { c.font = '600 ' + size + 'px ' + (font || NUM); c.fillStyle = color; c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); }
  function label(c, s, x, y, color = GOLD, most = 150) { c.font = '600 13px ' + SANS; const w = Math.min(most, c.measureText(s).width + 18); box(c, x - w / 2, y - 11, w, 22, 11, color); c.fillStyle = DEEP; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y + 1, w - 10); }
  function at(c, x, y, turn, draw) { c.save(); c.translate(x, y); c.rotate(turn); draw(); c.restore(); }
  function dashed(c, pts, color, width) { c.setLineDash([6, 5]); line(c, pts, color, width); c.setLineDash([]); }
  const shade = (c, x, y, rx) => oval(c, x + 5, y + 1, rx, 6, 'rgba(50,20,0,.28)');

  // ---------- the room: painted once ----------
  function room(c, g) {
    const { w, h, top: D } = g;
    c.fillStyle = lin(c, 0, 0, 0, D, ['#bfe6e0', '#dcf3ea', '#f6f2d4']); c.fillRect(0, 0, w, D);
    // squared paper on the wall, and the light of a window
    c.strokeStyle = 'rgba(13,92,107,.09)'; c.lineWidth = 1; c.beginPath(); for (let x = 15; x < w; x += 24) { c.moveTo(x, 0); c.lineTo(x, D); } for (let y = 12; y < D; y += 24) { c.moveTo(0, y); c.lineTo(w, y); } c.stroke();
    const sun = c.createRadialGradient(w * 0.8, 10, 10, w * 0.8, 10, w * 0.9); sun.addColorStop(0, 'rgba(255,248,205,.95)'); sun.addColorStop(1, 'rgba(255,248,205,0)'); c.fillStyle = sun; c.fillRect(0, 0, w, D);
    poly(c, [[w * 0.62, 0], [w * 0.8, 0], [w * 0.42, D], [w * 0.16, D]], 'rgba(255,255,255,.22)'); poly(c, [[w * 0.86, 0], [w, 0], [w, D * 0.1], [w * 0.72, D], [w * 0.5, D]], 'rgba(255,255,255,.2)');
    // the painted foot of the wall
    const W = D - 34; c.fillStyle = lin(c, 0, W, 0, D, ['#1a8092', '#0f5b6a']); c.fillRect(0, W, w, 34); c.fillStyle = '#ffe9b0'; c.fillRect(0, W - 4, w, 5);
    for (let x = 14, i = 0; x < w; x += 28, i++) { [() => box(c, x - 7, W + 10, 14, 14, 2, 'rgba(255,201,74,.75)'), () => poly(c, [[x - 8, W + 24], [x + 8, W + 24], [x, W + 9]], 'rgba(255,95,162,.65)'), () => disc(c, x, W + 17, 7, 'rgba(255,255,255,.5)')][i % 3](); }
    // flags
    const hang = x => 8 + 16 * Math.sin((x % (w / 2)) / (w / 2) * Math.PI), n = Math.round(w / 26); c.strokeStyle = 'rgba(8,63,75,.5)'; c.lineWidth = 1.4; c.beginPath(); for (let x = 0; x <= w; x += 5) x ? c.lineTo(x, hang(x)) : c.moveTo(x, hang(x)); c.stroke();
    for (let i = 0; i < n; i++) { const x = (i + 0.5) * w / n; poly(c, [[x - 9, hang(x - 9)], [x + 9, hang(x + 9)], [x, hang(x) + 19]], [PINK, GOLD, '#177789', '#ff8a3d'][i % 4]); }
    // the table
    c.fillStyle = 'rgba(3,22,28,.30)'; c.fillRect(0, D - 5, w, 5);
    c.fillStyle = lin(c, 0, D, 0, h, WOOD); c.fillRect(0, D, w, h - D); c.fillStyle = '#d79a63'; c.fillRect(0, D, w, 3.5);
    c.strokeStyle = 'rgba(30,10,0,.22)'; c.lineWidth = 1;
    for (let q = D + 11; q < h; q += 9) { c.beginPath(); c.moveTo(0, q); for (let p = 0; p <= w; p += 65) c.quadraticCurveTo(p + 32, q + Math.sin(p * 0.02 + q) * 3, p + 65, q + Math.sin(p * 0.013 + q * 2) * 2); c.stroke(); }
  }
  function paper(c, x, y, w, h, pins = true) {   // a sheet pinned to the wall
    box(c, x + 4, y + 6, w, h, 10, 'rgba(8,63,75,.22)'); box(c, x, y, w, h, 10, CREAM); if (pins) [[x + 12, PINK], [x + w - 12, '#177789']].forEach(([q, f]) => { disc(c, q, y + 11, 5, f); disc(c, q - 1.5, y + 9.5, 1.6, 'rgba(255,255,255,.8)'); });
  }

  // ---------- magnifiers ----------
  /* Shows the scale near `value`, large enough to read. `per`: units from one small line to the next; `mid`, `big`: lines
     between longer ones; `say`: the number at a long line; `more`: a second row of numbers; `down`: numbers grow downwards. */
  function lens(c, [x, y, r], value, { low, high, unit, name, flat, down, per = 1, mid = 5, big = 10, say = v => String(v), more, color = GOLD, span = 7.4 }) {
    const u = r / span, now = value / per, from = Math.max(low / per, Math.ceil(now - span)), to = Math.min(high / per, now + span), wall = -r * 0.1;
    disc(c, x + 4, y + 6, r + 4, 'rgba(8,63,75,.28)');
    c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); c.fillStyle = CREAM; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.translate(x, y);
    c.fillStyle = '#ffedb8'; if (flat) c.fillRect(-r, -r, 2 * r, r + wall); else c.fillRect(-r, -r, r + wall, 2 * r);
    for (let v = Math.round(from); v <= to + 1e-9; v++) {
      const q = (v - now) * u * (flat || down ? 1 : -1), long = v % big === 0, L = r * (long ? 0.34 : v % mid === 0 ? 0.26 : 0.16), p = (a, b) => (flat ? [b, a] : [a, b]);
      line(c, [p(wall, q), p(wall + L, q)], INK, long ? 2.6 : v % mid === 0 ? 2 : 1.2);
      if (long && Math.abs(q) < r * 0.8) { text(c, say(v * per), ...p(wall + r * (flat ? 0.58 : 0.57), q), r * (more ? 0.25 : 0.29), more ? PINK : INK); if (more) text(c, String(more(v * per)), -r * 0.52, q, r * 0.25, '#177789'); }
    }
    if (flat) { line(c, [[0, -r], [0, wall + r * 0.36]], PINK, 2.2); poly(c, [[-7, wall - 12], [7, wall - 12], [0, wall]], PINK); } else { line(c, [[more ? -r * 0.28 : -r, 0], [wall + r * 0.36, 0]], PINK, 2.2); poly(c, [[wall - 11, -7], [wall - 11, 7], [wall, 0]], PINK); }
    text(c, unit, -r * 0.5, -r * 0.5, r * 0.25, '#46606a'); c.restore();
    c.lineWidth = 7; c.strokeStyle = color; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); c.lineWidth = 1.6; c.strokeStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.arc(x, y, r + 1.6, Math.PI * 1.05, Math.PI * 1.45); c.stroke();
    label(c, name, x, y + r + 1, color, 2 * r + 20);
  }

  // ---------- 1. the ruler ----------
  function thing(c, id, L, u) {   // a thing that starts at (0, 0) and is L long, with its lower edge near y = 0
    const q = L * u, s = u / 23;
    if (id === 'pencil') { const h = 17 * s, tip = 26 * s; box(c, 0, -h, 13 * s, h, 3 * s, '#ff7fb4'); c.fillStyle = lin(c, 0, 0, 10, 0, STEEL); c.fillRect(11 * s, -h, 11 * s, h); c.fillStyle = lin(c, 0, -h, 0, 0, ['#ffe08a', '#f5bd3a', '#c98a12']); c.fillRect(21 * s, -h, q - 21 * s - tip, h); c.fillStyle = 'rgba(120,70,0,.25)'; c.fillRect(21 * s, -h * 0.36, q - 21 * s - tip, 1.5 * s); poly(c, [[q - tip, -h], [q, -h / 2], [q - tip, 0]], '#f6dcb0'); poly(c, [[q - tip * 0.34, -h * 0.67], [q, -h / 2], [q - tip * 0.34, -h * 0.33]], INK); }
    if (id === 'key') { const f = lin(c, 0, -32 * s, 0, 0, ['#ffe08a', '#e0a11c', '#9c6a08']); c.lineWidth = 8 * s; c.strokeStyle = f; c.beginPath(); c.arc(16 * s, -16 * s, 12 * s, 0, TAU); c.stroke(); box(c, 28 * s, -20 * s, q - 28 * s, 8 * s, 3 * s, f); box(c, q - 13 * s, -14 * s, 7 * s, 13 * s, 2, f); box(c, q - 26 * s, -14 * s, 7 * s, 10 * s, 2, f); }
    if (id === 'leaf') { const h = 23 * s; c.fillStyle = lin(c, 0, -2 * h, 0, 0, ['#8fd67c', '#3f9d57', '#1f6d3d']); c.beginPath(); c.moveTo(q * 0.16, -h); c.bezierCurveTo(q * 0.3, -2.3 * h, q * 0.75, -2.1 * h, q, -h); c.bezierCurveTo(q * 0.75, 0.1 * h, q * 0.3, 0.3 * h, q * 0.16, -h); c.fill(); line(c, [[0, -h], [q * 0.94, -h]], '#d9f2c4', 2.4 * s); for (let i = 0.3; i < 0.85; i += 0.13) { line(c, [[q * i, -h], [q * (i + 0.09), -1.6 * h]], 'rgba(217,242,196,.7)', 1.3 * s); line(c, [[q * i, -h], [q * (i + 0.09), -0.4 * h]], 'rgba(217,242,196,.7)', 1.3 * s); } }
  }
  function ruler(c, g, b, v, say) {
    const { x, y, cm: u, lens: L } = g.ruler, X = q => x + q * u, end = E.end(Object.assign({}, b, { start: v.start })), slant = b.lie === 'slant' ? -K.SLANT * RAD : 0, h = 46;
    // the wooden rest and the ruler
    box(c, x - 14, y - 2, 15 * u + 28, h + 14, 6, lin(c, 0, y, 0, y + h + 12, PLANK));
    box(c, x - 9, y + 4, 15 * u + 18, h, 4, 'rgba(90,45,10,.3)'); box(c, x - 9, y, 15 * u + 18, h, 4, lin(c, 0, y, 0, y + h, ['#fff7cf', '#ffe08a'])); c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(x - 6, y + h - 6, 15 * u + 12, 2);
    for (let m = 0; m <= 150; m++) line(c, [[X(m / 10), y], [X(m / 10), y + (m % 10 === 0 ? 15 : m % 5 === 0 ? 10 : 6)]], INK, m % 10 === 0 ? 1.5 : 0.6);
    for (let q = 0; q <= 15; q++) text(c, String(q), X(q), y + 25, 15, INK);
    // the thing, with lines from its ends down to the ruler
    const pivot = { pencil: -8.5, key: -16, leaf: -23 }[b.thing] * u / 23, low = slant ? y - 8 : y - 2;
    at(c, X(v.start), low, 0, () => { c.translate(0, slant ? pivot : 0); c.rotate(slant); c.translate(0, slant ? -pivot : 0); thing(c, b.thing, E.long(b), u); });
    const tip = low + pivot + (slant ? Math.sin(slant) * E.long(b) * u : 0);
    [[v.start, low + pivot, L[0], 'start'], [end, tip, L[1], 'end']].forEach(([q, from, l, n]) => {
      line(c, [[l[0], l[1] + l[2] + 8], [X(q), from - 4]], 'rgba(13,92,107,.4)', 1.5);
      dashed(c, [[X(q), from], [X(q), y + 15]], PINK, 2);
      lens(c, l, q, { low: 0, high: 15, unit: 'cm', name: say('n.' + n), flat: true, per: 0.1, span: 10, say: w => String(Math.round(w)) });
    });
  }

  // ---------- 2. the protractor ----------
  function angle(c, g, b, v, say) {
    const { at: [x, y], r: R, unit } = g.angle, n = E.SIDES[b.shape], side = (b.size === 'big' ? 68 : 48) * unit, a = v.arm * RAD, small = g.name === 'tall';
    paper(c, 14, 44, g.w - 28, y - 44 + 48);
    at(c, x, y, v.turn * -RAD, () => {
      // the shape, with the corner that is measured in the middle of the protractor
      const pts = K.outline(n, side).map(([p, q]) => [p, -q]); poly(c, pts, 'rgba(255,201,74,.75)'); c.lineJoin = 'round'; line(c, [...pts, pts[0]], '#b3541e', 3.4);
      // the protractor: two rows of numbers, one from each side
      c.fillStyle = 'rgba(143,214,226,.30)'; c.beginPath(); c.arc(0, 0, R, Math.PI, 0); c.lineTo(R, 14); c.lineTo(-R, 14); c.closePath(); c.fill(); c.strokeStyle = TEAL; c.lineWidth = 2; c.stroke();
      line(c, [[-R, 0], [R, 0]], 'rgba(13,92,107,.65)', 1.2);
      for (let q = 0; q <= 180; q++) {
        const ten = q % 10 === 0, s = -q * RAD, p = d => [d * Math.cos(s), d * Math.sin(s)]; line(c, [p(R - 1), p(R - (ten ? 14 : q % 5 === 0 ? 10 : 6))], INK, ten ? 1.5 : 0.6);
        if (ten && (!small || q % 20 === 0)) [[180 - q, 23, '#177789'], [q, 40, PINK]].forEach(([w, d, f]) => at(c, ...p(R - d), Math.PI / 2 + s, () => text(c, String(w), 0, 0, small ? 13 : 14, f)));
      }
      // how wide the corner is, as far as the arm has come
      c.fillStyle = 'rgba(196,18,106,.20)'; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 34, 0, -a, true); c.closePath(); c.fill();
      at(c, 0, 0, -a, () => { line(c, [[0, 0], [R + 6, 0]], PINK, 2.6); disc(c, R + 8, 0, 8, PINK); disc(c, R + 6, -2, 2.6, 'rgba(255,255,255,.7)'); });
      disc(c, 0, 0, 5, INK); disc(c, 0, 0, 2, GOLD);
    });
    lens(c, g.angle.lens, v.arm, { low: 0, high: 180, unit: '°', name: say('n.angle'), more: q => 180 - q, span: 7.8 });
  }

  // ---------- 3. mixed water ----------
  const warm = t => { const f = Math.max(0, Math.min(1, (t - 20) / 60)), mixed = (p, q) => Math.round(p + (q - p) * f); return `rgb(${mixed(70, 240)},${mixed(160, 100)},${mixed(220, 130)})`; };
  function cup(c, t, full) {   // stands on (0, 0)
    if (full) { c.save(); c.beginPath(); c.moveTo(-14, -29); c.lineTo(14, -29); c.lineTo(11, -1); c.lineTo(-11, -1); c.closePath(); c.clip(); c.fillStyle = warm(t); c.fillRect(-16, -26, 32, 26); c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(-16, -26, 32, 2.5); c.restore(); }
    c.fillStyle = 'rgba(255,255,255,.28)'; trace(c, [[-15, -34], [15, -34], [11.5, 0], [-11.5, 0]]); c.closePath(); c.fill(); c.strokeStyle = 'rgba(8,63,75,.75)'; c.lineWidth = 1.8; c.stroke(); line(c, [[-9, -28], [-7.5, -6]], 'rgba(255,255,255,.85)', 2);
    if (full && t > 30) { c.strokeStyle = 'rgba(120,140,150,.5)'; c.lineWidth = 2; [-5, 5].forEach(x => { c.beginPath(); c.moveTo(x, -39); c.quadraticCurveTo(x - 5, -45, x, -50); c.quadraticCurveTo(x + 5, -55, x, -60); c.stroke(); }); }
  }
  function mix(c, g, b, v, say) {
    const L = g.mix, D = g.top, x = L.jug, w = 116, H = 162, y = D + 3, one = 19, level = v.level * one;
    // cups of hot water on a shelf
    const right = L.cups + 3.5 * L.step + 6, top = D - 72; box(c, 10, top, right - 6, 9, 4, lin(c, 0, top, 0, top + 9, PLANK)); [26, right - 16].forEach(q => poly(c, [[q - 4, top + 9], [q + 4, top + 9], [q, top + 24]], '#7a411f'));
    for (let i = 0; i < b.hot; i++) at(c, L.cups + i * L.step, top, 0, () => cup(c, b.temp, !b.poured));
    label(c, b.temp + ' °C', L.cups + 1.5 * L.step, top + 5, '#ffb08a', 90);
    // the jug with one line for each cup
    shade(c, x, y + 2, w / 2 + 6);
    c.save(); c.beginPath(); c.roundRect(x - w / 2, y - H, w, H, [4, 4, 16, 16]); c.clip(); c.fillStyle = lin(c, x - w / 2, 0, x + w / 2, 0, [warm(v.temp), warm(v.temp + 6), warm(v.temp - 4)]); c.fillRect(x - w / 2, y - level, w, level); c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(x - w / 2, y - level, w, 3); c.restore();
    c.fillStyle = 'rgba(255,255,255,.2)'; c.beginPath(); c.roundRect(x - w / 2, y - H, w, H, [4, 4, 16, 16]); c.fill(); c.strokeStyle = 'rgba(8,63,75,.8)'; c.lineWidth = 2.6; c.stroke();
    c.lineWidth = 9; c.strokeStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.arc(x + w / 2, y - H * 0.5, 26, -Math.PI / 2, Math.PI / 2); c.stroke(); c.lineWidth = 1.6; c.strokeStyle = 'rgba(8,63,75,.7)'; [21.5, 30.5].forEach(q => { c.beginPath(); c.arc(x + w / 2, y - H * 0.5, q, -Math.PI / 2, Math.PI / 2); c.stroke(); });
    for (let i = 1; i <= 7; i++) { line(c, [[x + w / 2 - 24, y - i * one], [x + w / 2 - 6, y - i * one]], INK, 1.6); text(c, String(i), x + w / 2 - 32, y - i * one, 12, INK); }
    // the thermometer: every small line is 2 degrees
    const tx = x - 24, zero = y - 34, up = (zero - L.stem - 12) / 100, Y = q => zero - q * up; box(c, tx - 15, L.stem - 6, 40, zero - L.stem + 20, 8, 'rgba(255,253,243,.92)'); c.strokeStyle = 'rgba(8,63,75,.45)'; c.lineWidth = 1.4; c.stroke();
    box(c, tx - 9, L.stem, 8, zero - L.stem + 12, 4, '#e3eef0'); disc(c, tx - 5, y - 17, 10, '#e3eef0'); disc(c, tx - 5, y - 17, 7.5, PINK); c.fillStyle = PINK; c.fillRect(tx - 7, Y(v.temp), 4, y - 17 - Y(v.temp));
    for (let q = 0; q <= 100; q += 2) line(c, [[tx - 1, Y(q)], [tx + (q % 10 ? 4 : 8), Y(q)]], INK, q % 10 ? 0.7 : 1.4); for (let q = 0; q <= 100; q += 20) text(c, String(q), tx + 17, Y(q), 11, INK);
    lens(c, L.lens, v.temp, { low: 0, high: 100, unit: '°C', name: say('n.warm'), per: 2, mid: 5, big: 5 });
  }

  // ---------- 4. tiles and cubes ----------
  function tile(c, g, b, v, say) {
    const { at: [ox, oy], u, high } = g.tile, W = b.wide, L = K.longSide(W, b.string), cx = 0.866 * u, cy = 0.5 * u, thick = b.layers > 1 ? high : 7, tallest = b.layers * thick;
    // rows run down to the right (long side), the wide side runs down to the left; the floor stands in the middle of the picture
    const sx = ox - (L - W) * cx / 2, sy = oy + tallest * 0.5 + (10 - W - L) * cy * 0.5 + 24, P = (l, w, z = 0) => [sx + (l - w) * cx, sy + (l + w) * cy - z];
    paper(c, 14, 44, g.w - 28, g.top - 60);
    // a tray, the squares to cover and the string round them
    const T = 0.45; poly(c, [P(-T, -T), P(L + T, -T), P(L + T, W + T), P(-T, W + T)].map(([p, q]) => [p, q + 9]), '#7a411f'); poly(c, [P(-T, -T), P(L + T, -T), P(L + T, W + T), P(-T, W + T)], '#e9b877');
    poly(c, [P(0, 0), P(L, 0), P(L, W), P(0, W)], '#fff3cf'); for (let l = 0; l <= L; l++) line(c, [P(l, 0), P(l, W)], 'rgba(122,65,31,.35)', 1); for (let w = 0; w <= W; w++) line(c, [P(0, w), P(L, w)], 'rgba(122,65,31,.35)', 1);
    const e = 0.1; c.lineJoin = 'round'; const rope = [P(-e, -e), P(L + e, -e), P(L + e, W + e), P(-e, W + e), P(-e, -e), P(L + e, -e)]; line(c, rope, '#7a0c43', 6); line(c, rope, '#ff5fa2', 3.4);
    for (let n = 0; n < b.laid; n++) {
      const z = Math.floor(n / (W * L)), w = Math.floor(n % (W * L) / L), l = n % L, h = z * thick, q = 0.05, tone = (w + z) % 2 ? ['#ffd670', '#d9941a', '#b87408'] : ['#4fb3c4', '#177789', '#0d5c6b'];
      poly(c, [P(l + q, w + 1 - q, h), P(l + 1 - q, w + 1 - q, h), P(l + 1 - q, w + 1 - q, h + thick - 1), P(l + q, w + 1 - q, h + thick - 1)], tone[1]);
      poly(c, [P(l + 1 - q, w + q, h), P(l + 1 - q, w + 1 - q, h), P(l + 1 - q, w + 1 - q, h + thick - 1), P(l + 1 - q, w + q, h + thick - 1)], tone[2]);
      const lid = [P(l + q, w + q, h + thick - 1), P(l + 1 - q, w + q, h + thick - 1), P(l + 1 - q, w + 1 - q, h + thick - 1), P(l + q, w + 1 - q, h + thick - 1)]; poly(c, lid, tone[0]); line(c, [lid[3], lid[0], lid[1]], 'rgba(255,255,255,.55)', 1.2);
    }
    const [p, q] = P(L / 2, W + T), [r, s] = P(L + T, W / 2); label(c, L + ' cm', p - 14, q + 18, '#ffe9a8', 70); label(c, W + ' cm', r + 14, s + 18, '#ffe9a8', 70);
    label(c, say('n.string') + ': \u2066' + b.string + ' cm\u2069', ox, g.top - 34, '#ff9cc7', 230);
  }

  // ---------- 5. the spring ----------
  function spring(c, g, b, v, say) {
    const { x, ruler: R, y, cm: u, lens: L, pile } = g.spring, D = g.top, Y = q => y + q * u, end = Y(v.length), r = b.size === 'big' ? 8 : 6.2;
    // the stand
    const post = x - 62; shade(c, post + 34, D + 5, 62); box(c, post - 24, D - 8, 128, 15, 6, lin(c, 0, D - 8, 0, D + 7, ['#177789', '#083f4b'])); box(c, post - 5, y - 22, 10, D - y + 16, 4, lin(c, post - 5, 0, post + 5, 0, ['#177789', '#0d5c6b', '#083f4b'])); box(c, post - 12, y - 20, R - post + 24, 13, 5, lin(c, 0, y - 20, 0, y - 7, PLANK));
    // the ruler hangs with its 0 at the top of the spring
    box(c, R, y - 8, 36, 25 * u + 16, 4, lin(c, R, 0, R + 36, 0, ['#fff7cf', '#ffe08a'])); for (let q = 0; q <= 50; q++) line(c, [[R, Y(q / 2)], [R + (q % 10 === 0 ? 15 : q % 2 ? 5 : 9), Y(q / 2)]], INK, q % 2 ? 0.6 : 1.2); for (let q = 0; q <= 25; q += 5) text(c, String(q), R + 26, Y(q), 14, INK);
    // the spring: more marbles pull its turns apart
    line(c, [[x, y - 8], [x, y]], '#465960', 3); const turns = b.spring === 'stiff' ? 11 : 15, wide = b.spring === 'stiff' ? 13 : 11, pts = []; for (let i = 0; i <= turns * 16; i++) { const f = i / (turns * 16); pts.push([x + wide * Math.sin(f * turns * TAU), y + 4 + f * (end - y - 8)]); } c.lineJoin = 'round'; line(c, pts, '#33474f', b.spring === 'stiff' ? 5 : 3.4); line(c, pts, b.spring === 'stiff' ? '#c9d6da' : '#9db0b6', b.spring === 'stiff' ? 2.6 : 1.6);
    // the pointer, and the cup with its marbles
    line(c, [[x, end - 5], [x, end]], '#465960', 3); poly(c, [[x - 4, end - 2.5], [R - 6, end - 2], [R + 2, end], [R - 6, end + 2], [x - 4, end + 2.5]], PINK);
    line(c, [[x - 20, end + 22], [x, end], [x + 20, end + 22]], '#465960', 1.8);
    const cupY = end + 22, h = 38;
    c.save(); c.beginPath(); c.rect(x - 26, cupY - 6, 52, h + 5); c.clip();
    for (let i = 0; i < b.marbles; i++) { const q = r * Math.cbrt(b.bag[i]), row = Math.floor(i / 3), col = i % 3 - 1; marble(c, x + col * (r * 1.95) + (row % 2 ? 2 : -1), cupY + h - 3 - q - row * r * 1.75, q, i); }
    c.restore();
    c.fillStyle = 'rgba(255,255,255,.35)'; trace(c, [[x - 24, cupY], [x + 24, cupY], [x + 21, cupY + h], [x - 21, cupY + h]]); c.closePath(); c.fill(); c.strokeStyle = DEEP; c.lineWidth = 2; c.stroke();
    // the marbles that are left
    shade(c, pile, D + 7, 58); const left = 8 - b.marbles; for (let i = 0; i < left; i++) { const q = r * 1.25 * Math.cbrt(b.bag[7 - i]); marble(c, pile - 45 + i * 13, D - 6 - q, q, 7 - i); } box(c, pile - 58, D - 9, 116, 15, 6, lin(c, 0, D - 9, 0, D + 6, ['#c98a55', '#7a411f']));
    lens(c, L, v.length, { low: 0, high: 25, unit: 'cm', name: say('n.length'), per: 0.1, span: 10, down: true, say: w => String(Math.round(w)) });
  }
  function marble(c, x, y, r, i) { const f = [PINK, '#177789', '#e09a00', '#8c5fc0', '#0b8f5a'][i % 5]; disc(c, x, y, r, f); disc(c, x + r * 0.15, y + r * 0.2, r * 0.7, 'rgba(255,255,255,.18)'); disc(c, x - r * 0.35, y - r * 0.4, r * 0.24, 'rgba(255,255,255,.9)'); }

  // ---------- 6. chance ----------
  const PIPS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
  function star(c, r, f) { const p = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * TAU / 10, q = i % 2 ? r * 0.45 : r; p.push([q * Math.cos(a), q * Math.sin(a)]); } poly(c, p, f); }
  function toy(c, what, r, side, turn) {   // side: what it shows now; turn: from 0 to 1, how far it has flown
    const fly = Math.sin(turn * Math.PI);
    if (what === 'coin') { c.save(); c.translate(0, -fly * r * 0.4); c.scale(1, Math.max(0.12, Math.abs(Math.cos(turn * TAU * 1.5)))); disc(c, 0, 3, r, '#9c6a08'); disc(c, 0, 0, r, lin(c, -r, -r, r, r, ['#ffe9a0', '#f2b52c', '#c98a12'])); c.lineWidth = 2; c.strokeStyle = '#a87408'; c.beginPath(); c.arc(0, 0, r * 0.84, 0, TAU); c.stroke(); if (side) star(c, r * 0.6, PINK); else text(c, '1', 0, r * 0.06, r * 1.15, TEAL); c.restore(); }
    if (what === 'die') { c.save(); c.translate(0, -fly * r * 0.4); c.rotate(turn * TAU); const q = r * 0.86; box(c, -q + 2, -q + 4, 2 * q, 2 * q, q * 0.3, 'rgba(8,63,75,.35)'); box(c, -q, -q, 2 * q, 2 * q, q * 0.3, lin(c, -q, -q, q, q, ['#ffffff', '#dfeae9'])); PIPS[side].forEach(([x, y]) => disc(c, x * q * 0.52, y * q * 0.52, q * 0.17, side === 6 ? PINK : TEAL)); c.restore(); }
    if (what === 'spinner') { disc(c, 0, 3, r, 'rgba(8,63,75,.35)'); [PINK, '#9fd3da', GOLD, '#177789'].forEach((f, i) => { c.fillStyle = f; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r, i * TAU / 4, (i + 1) * TAU / 4); c.closePath(); c.fill(); }); c.lineWidth = 3; c.strokeStyle = CREAM; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); const a = (side + 0.5) * TAU / 4 + turn * TAU * 2; at(c, 0, 0, a, () => { poly(c, [[-r * 0.3, -3], [r * 0.6, -3], [r * 0.6, -8], [r * 0.88, 0], [r * 0.6, 8], [r * 0.6, 3], [-r * 0.3, 3]], INK); }); disc(c, 0, 0, 5, CREAM); }
  }
  function chance(c, g, b, v, say) {
    const [x, y, w, h] = g.chance.box, Y = q => y + h - q / 100 * h, [tx, ty] = g.chance.toy, thrown = b.seed != null, flying = thrown && v.play < 1;
    const got = thrown ? K.run(b) : null, last = got ? got.steps.length - 1 : 0, now = got ? Math.max(0, Math.round(v.play * last)) : 0;
    paper(c, x - 40, y - 18, w + 62, h + 48, false);
    for (let q = 0; q <= 100; q += 10) { line(c, [[x, Y(q)], [x + w, Y(q)]], q % 50 ? 'rgba(13,92,107,.16)' : 'rgba(13,92,107,.4)', 1); if (q % 20 === 0 || q === 50 && h > 200) text(c, String(q), x - 6, Y(q), 13, INK, 'right'); }
    text(c, '%', x + 12, y - 9, 13, '#46606a'); line(c, [[x, y], [x, y + h], [x + w, y + h]], INK, 1.8);
    [0, 0.5, 1].forEach(q => text(c, String(b.throws * q), x + q * (w - 10), y + h + 13, 13, INK)); c.font = '600 12px ' + SANS; c.fillStyle = '#46606a'; c.textAlign = 'center'; c.fillText(say('n.throws'), x + w * 0.27, y + h + 13, w * 0.36);
    // the share that fits the chance of one throw
    const fair = K.CHANCE[b.what] * 100; dashed(c, [[x, Y(fair)], [x + w, Y(fair)]], PINK, 1.8);
    if (got) {
      c.save(); c.beginPath(); c.rect(x - 2, y - 4, w + 14, h + 8); c.clip(); c.lineJoin = 'round';
      got.paths.forEach((p, kid) => { const pts = []; for (let i = 0; i <= now; i++) pts.push([x + got.steps[i] / b.throws * (w - 10), Y(p[i] / got.steps[i] * 100)]); c.globalAlpha = 0.85; line(c, pts, LINES[kid % 10], 1.6); c.globalAlpha = 1; const [q, r] = pts[pts.length - 1]; disc(c, q, r, 4, LINES[kid % 10]); });
      c.restore();
      const s = K.spread(got, now), X = x + got.steps[now] / b.throws * (w - 10) + 9; line(c, [[X, Y(s.high)], [X, Y(s.low)]], INK, 2); [s.high, s.low].forEach(q => line(c, [[X - 4, Y(q)], [X + 4, Y(q)]], INK, 2));
      [[s.high, 'high'], [s.low, 'low']].forEach(([q, n], i) => lens(c, g.chance.lens[i], q, { low: 0, high: 100, unit: '%', name: say('n.' + n), mid: 5, big: 5 }));
    } else g.chance.lens.forEach(([p, q, r], i) => { disc(c, p, q, r, 'rgba(255,253,243,.75)'); c.lineWidth = 7; c.strokeStyle = GOLD; c.beginPath(); c.arc(p, q, r, 0, TAU); c.stroke(); text(c, '?', p, q, r, '#46606a'); label(c, say(i ? 'n.low' : 'n.high'), p, q + r + 1, GOLD, 2 * r + 20); });
    // what the first child has just thrown
    let hit = true; if (got) { const p = got.paths[0]; hit = now ? p[now] > p[now - 1] : p[0] > 0; if (b.throws > 200) hit = Math.floor(v.play * 60) % 3 === 0; }
    const other = got ? Math.floor(v.play * 37) : 1, side = b.what === 'coin' ? hit : b.what === 'die' ? (hit ? 6 : 1 + other % 5) : (hit ? 0 : 1 + other % 3);
    const R = g.name === 'tall' ? 38 : 58; oval(c, tx + 3, ty + R + 9, R * 0.8, 5, 'rgba(8,63,75,.22)'); at(c, tx, ty, 0, () => toy(c, b.what, R, side, flying ? v.play * 7 % 1 : 0));
  }

  // ---------- small pictures for the buttons ----------
  const shapeAt = (c, n, x, y, r, f) => { const p = []; for (let i = 0; i < n; i++) { const a = Math.PI / 2 + Math.PI / n + i * TAU / n; p.push([x + r * Math.cos(a), y + r * Math.sin(a)]); } poly(c, p, f); c.lineJoin = 'round'; line(c, [...p, p[0]], '#b3541e', 2.4); };
  const ICON = {
    ruler(c) { at(c, 4, 40, 0, () => thing(c, 'pencil', 2.5, 23)); box(c, 0, 46, 64, 24, 4, '#ffe08a'); for (let i = 0; i <= 12; i++) line(c, [[4 + i * 4.7, 46], [4 + i * 4.7, i % 4 ? 53 : 58]], INK, i % 4 ? 1.2 : 2); },
    angle(c) { c.fillStyle = 'rgba(143,214,226,.8)'; c.beginPath(); c.arc(32, 62, 30, Math.PI, 0); c.closePath(); c.fill(); c.strokeStyle = TEAL; c.lineWidth = 2.6; c.stroke(); for (let q = 20; q < 180; q += 20) line(c, [[32 + 29 * Math.cos(q * RAD), 62 - 29 * Math.sin(q * RAD)], [32 + 23 * Math.cos(q * RAD), 62 - 23 * Math.sin(q * RAD)]], INK, 1.5); line(c, [[32, 62], [50, 20]], PINK, 4); disc(c, 32, 62, 4, INK); },
    mix(c) { box(c, 8, 30, 44, 46, [3, 3, 10, 10], '#bfe6f0'); c.fillStyle = '#f0a070'; c.beginPath(); c.roundRect(8, 48, 44, 28, [0, 0, 10, 10]); c.fill(); c.strokeStyle = DEEP; c.lineWidth = 2.4; c.beginPath(); c.roundRect(8, 30, 44, 46, [3, 3, 10, 10]); c.stroke(); box(c, 26, 6, 9, 58, 4.5, CREAM); c.strokeStyle = DEEP; c.lineWidth = 1.4; c.stroke(); disc(c, 30.5, 62, 7, PINK); c.fillStyle = PINK; c.fillRect(28.5, 28, 4, 34); },
    tile(c) { [0, 1, 2].forEach(r => [0, 1, 2].forEach(q => { box(c, 5 + q * 18, 18 + r * 18, 16, 16, 3, (q + r) % 2 ? GOLD : '#177789'); })); c.strokeStyle = PINK; c.lineWidth = 3.2; c.strokeRect(1.6, 14.6, 58, 58); },
    spring(c) { line(c, [[6, 8], [6, 74], [62, 74]], INK, 2.6); line(c, [[8, 64], [60, 16]], PINK, 3); [[14, 56], [26, 51], [37, 34], [50, 27]].forEach(([x, y]) => disc(c, x, y, 5, TEAL)); },
    chance(c) { at(c, 22, 28, 0, () => toy(c, 'coin', 20, true, 0)); at(c, 42, 58, 0.2, () => toy(c, 'die', 20, 6, 0)); }
  };
  function thumb(c, w, h, kind, id) {   // clears and draws one small picture into a w x h canvas
    c.clearRect(0, 0, w, h); c.save();
    if (kind === 'act') { const s = h / 84; c.translate((w - 64 * s) / 2, 0); c.scale(s, s); ICON[id](c); }
    if (kind === 'shape') shapeAt(c, E.SIDES[id], w / 2, h / 2 + (id === 'three' ? 4 : 0), h * (id === 'three' ? 0.5 : 0.42), GOLD);
    if (kind === 'thing') { const s = (w - 14) / E.LONG[id]; c.translate(7, h * (id === 'pencil' ? 0.6 : 0.86)); thing(c, id, E.LONG[id], Math.min(s, 11)); }
    if (kind === 'what') { c.translate(w / 2, h / 2); toy(c, id, h * 0.42, id === 'die' ? 6 : id === 'coin' ? true : 0, 0); }
    c.restore();
  }

  const BENCH = { ruler, angle, mix, tile, spring, chance };
  const bench = (c, g, id, b, v, say) => BENCH[id](c, g, b, v, say);
  // The numbers of a picture that glide to their new place
  const VIEW = {
    ruler: b => ({ start: b.start }), angle: b => ({ arm: b.arm, turn: b.stand === 'turned' ? 14 : 0 }), tile: () => ({}), chance: () => ({}),
    mix: b => ({ temp: E.ACTIVITIES.mix.read(b), level: b.cold + (b.poured ? b.hot : 0) }), spring: b => ({ length: E.ACTIVITIES.spring.read(b) })
  };
  root.MeasureDraw = { TALL, WIDE, room, bench, thumb, view: (id, b) => VIEW[id](b), text, line, dashed, disc, box, INK, PINK };
})(typeof window !== 'undefined' ? window : globalThis);
