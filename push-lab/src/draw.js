/* Pushes and pulls, pictures: the playroom, the five benches, their instruments and the small pictures on the buttons.
   Knows nothing about controls. Sizes are in scene units: 390 x 500 on a phone and 650 x 480 on a wide screen. */
(function (root) {
  const K = root.PushKernel, TAU = Math.PI * 2;
  const NUM = '"OL Barlow", "Segoe UI", Roboto, sans-serif', SANS = '-apple-system, "Segoe UI", Roboto, "Noto Sans", sans-serif';
  /* top: where the table begins;  cm, m: scene units for one centimetre or metre;  lens: x, y and size of the magnifier */
  const TALL = { w: 390, h: 500, top: 424, name: 'tall',
    stick: { x: 128, lens: [296, 150, 70] },
    cards: { x: 195 },
    boat: { x: 24, w: 342, cm: 16.5, level: 270, card: [195, 80] },
    chute: { x: 176, m: 97, watch: [312, 92] },
    band: { x: 42, cm: 1.08, near: [34, 296, 17], lens: [300, 96, 62] } };
  const WIDE = { w: 650, h: 480, top: 408, name: 'wide',
    stick: { x: 230, lens: [490, 160, 86] },
    cards: { x: 325 },
    boat: { x: 70, w: 510, cm: 24, level: 262, card: [325, 74] },
    chute: { x: 280, m: 92, watch: [520, 110] },
    band: { x: 52, cm: 1.86, near: [44, 286, 21], lens: [520, 142, 84] } };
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


  // ---------- the playroom: painted once ----------
  function room(c, g) {
    const { w, h, top: D } = g;
    c.fillStyle = lin(c, 0, 0, 0, D, ['#ffd3e2', '#ffe6ea', '#fff3e2']); c.fillRect(0, 0, w, D);
    c.globalAlpha = 0.5; for (let y = 34, i = 0; y < D - 60; y += 54, i++) for (let x = i % 2 ? 20 : 50; x < w; x += 60) { line(c, [[x - 5, y], [x + 5, y]], '#ffb3cc', 2.4); line(c, [[x, y - 5], [x, y + 5]], '#ffb3cc', 2.4); } c.globalAlpha = 1;
    const W = D - 44; c.fillStyle = lin(c, 0, W, 0, D, ['#fff8ea', '#f3dfbd']); c.fillRect(0, W, w, 44); c.fillStyle = '#ffffff'; c.fillRect(0, W, w, 5); c.fillStyle = 'rgba(122,65,31,.16)'; c.fillRect(0, W + 5, w, 2);
    for (let x = 0; x < w; x += 32) { c.fillStyle = 'rgba(122,65,31,.10)'; c.fillRect(x, W + 7, 1.6, 37); }
    c.fillStyle = 'rgba(3,22,28,.25)'; c.fillRect(0, D - 5, w, 5);
    c.fillStyle = lin(c, 0, D, 0, h, WOOD); c.fillRect(0, D, w, h - D); c.fillStyle = '#d79a63'; c.fillRect(0, D, w, 3.5);
    c.strokeStyle = 'rgba(30,10,0,.22)'; c.lineWidth = 1;
    for (let q = D + 11; q < h; q += 9) { c.beginPath(); c.moveTo(0, q); for (let p = 0; p <= w; p += 65) c.quadraticCurveTo(p + 32, q + Math.sin(p * 0.02 + q) * 3, p + 65, q + Math.sin(p * 0.013 + q * 2) * 2); c.stroke(); }
  }

  // ---------- things ----------
  /* Shows a scale near `value`, large enough to read: upright, or from left to right for a tape on the floor. One small line is worth `by`. */
  function lens(c, [x, y, r], value, { low, high, unit, name, by = 1, flat, digits = 0 }) {
    const v0 = value / by, u = r / 7.4, from = Math.max(Math.round(low / by), Math.ceil(v0 - r / u)), to = Math.min(Math.round(high / by), v0 + r / u), wall = -r * 0.1;
    disc(c, x + 4, y + 6, r + 4, 'rgba(90,20,50,.25)');
    c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); c.fillStyle = '#fffdf3'; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.translate(x, y); c.fillStyle = '#ffedb8';
    if (flat) c.fillRect(-r, -r, 2 * r, r + wall); else c.fillRect(-r, -r, r + wall, 2 * r);
    for (let v = from; v <= to; v++) {
      const q = (v0 - v) * u, big = v % 5 === 0, l = r * (big ? 0.32 : 0.17), s = (v * by).toFixed(digits);
      line(c, flat ? [[-q, wall], [-q, wall + l]] : [[wall, q], [wall + l, q]], INK, big ? 2.4 : 1.3);
      if (big && Math.abs(q) < r * (digits ? 0.62 : 0.8)) flat ? text(c, s, -q, wall + r * 0.5, r * 0.27, INK) : text(c, s, wall + r * (s.length > 2 ? 0.64 : 0.56), q, r * 0.27, INK);
    }
    if (flat) { line(c, [[0, -r], [0, wall + r * 0.34]], PINK, 2.4); poly(c, [[-7, wall - 12], [7, wall - 12], [0, wall]], PINK); text(c, unit, 0, r * 0.72, r * 0.24, '#46606a'); }
    else { line(c, [[-r, 0], [wall + r * 0.34, 0]], PINK, 2.4); poly(c, [[wall - 12, -7], [wall - 12, 7], [wall, 0]], PINK); text(c, unit, -r * 0.5, -r * 0.45, r * 0.26, '#46606a'); }
    c.restore();
    c.lineWidth = 7; c.strokeStyle = GOLD; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); c.lineWidth = 1.6; c.strokeStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.arc(x, y, r + 1.6, Math.PI * 1.05, Math.PI * 1.45); c.stroke();
    label(c, name, x, y + r + 1, GOLD, 2 * r + 40);
  }
  // A number in a window, as on a counter or a clock
  function window_(c, x, y, w, s, unit, name) {
    box(c, x - w / 2 + 3, y - 25, w, 56, 14, 'rgba(90,20,50,.25)'); box(c, x - w / 2, y - 30, w, 56, 14, lin(c, 0, y - 30, 0, y + 26, STEEL)); box(c, x - w / 2 + 6, y - 24, w - 12, 44, 9, '#0b2a33');
    text(c, s, x - (unit ? 10 : 0), y - 1, 36, '#7ee0a5'); if (unit) text(c, unit, x + w / 2 - 20, y + 6, 18, '#7ee0a5'); label(c, name, x, y + 30, GOLD, 220);
  }
  // A magnet in the shape of a U, with its two ends at (0, 0) and pointing down
  function magnet(c, k, strong) {
    c.save(); c.scale(k, k); c.lineCap = 'butt'; const w = strong ? 15 : 10;
    c.strokeStyle = PINK; c.lineWidth = w; c.beginPath(); c.moveTo(-21, -14); c.lineTo(-21, -34); c.arc(0, -34, 21, Math.PI, 0); c.lineTo(21, -14); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 3; c.beginPath(); c.arc(0, -34, 21 + w / 4, Math.PI * 1.1, Math.PI * 1.6); c.stroke();
    [-21, 21].forEach(x => box(c, x - w / 2, -16, w, 16, 1, lin(c, x - w / 2, 0, x + w / 2, 0, STEEL))); c.restore();
  }
  // The things that a magnet may pull, lying with the middle of the top at (0, 0). About 76 wide.
  function thing(c, id) {
    if (id === 'nail') { poly(c, [[-34, 4], [26, 4], [38, 8], [26, 12], [-34, 12]], lin(c, 0, 2, 0, 13, ['#b9c6cb', '#7b8d94', '#4a5a61'])); box(c, -39, -1, 6, 18, 2, '#5c7078'); }
    if (id === 'tin') { box(c, -26, 0, 52, 40, 4, lin(c, -26, 0, 26, 0, STEEL)); box(c, -26, 9, 52, 22, 0, TEAL); disc(c, 0, 20, 8, GOLD); [4, 35].forEach(y => line(c, [[-26, y], [26, y]], 'rgba(16,40,47,.35)', 1.4)); }
    if (id === 'foil') { poly(c, [[-38, 6], [-24, 0], [-8, 4], [8, 0], [24, 5], [38, 1], [34, 14], [14, 11], [-6, 15], [-22, 11], [-36, 15]], '#dfe8ea'); poly(c, [[-24, 0], [-8, 4], [-6, 15], [-22, 11]], '#b7c6ca'); poly(c, [[8, 0], [24, 5], [14, 11]], '#fff'); }
    if (id === 'wire') { c.strokeStyle = '#c8682c'; c.lineWidth = 3; [0, 1, 2, 3, 4].forEach(i => { c.beginPath(); c.ellipse(-18 + i * 9, 11, 9, 11, 0, 0, TAU); c.stroke(); }); line(c, [[27, 11], [40, 16]], '#c8682c', 3); }
    if (id === 'wood') { box(c, -37, 0, 74, 16, 3, lin(c, 0, 0, 0, 16, PLANK)); [[-28, 5, 18], [-4, 10, 26], [14, 5, 16]].forEach(([x, y, l]) => line(c, [[x, y], [x + l, y]], 'rgba(122,65,31,.45)', 1.2)); }
    if (id === 'plastic') { box(c, -38, 2, 76, 13, 3, '#4bb3e6'); for (let i = 0; i <= 12; i++) line(c, [[-34 + i * 5.7, 2], [-34 + i * 5.7, i % 5 ? 6 : 9]], '#083f4b', 1.1); }
  }

  // ---------- 1. what a magnet pulls ----------
  const TALLNESS = { nail: 12, tin: 40, foil: 15, wire: 22, wood: 16, plastic: 15 };   // how high each thing stands on its board
  const BIG = 1.3;
  function stick(c, g, b, v, say) {
    const L = g.stick, D = g.top, x = L.x, F = K.force(b, b.extra), p = v.run == null ? 0 : v.run, H = TALLNESS[b.thing] * BIG, top = D - 20 - H;
    // down to the thing, pull, let go
    const low = v.run == null ? 0 : p < 0.3 ? p / 0.3 : p < 0.8 ? 1 : 1 - (p - 0.8) / 0.2, now = v.run == null ? 0 : p < 0.3 ? 0 : p < 0.8 ? F * (p - 0.3) / 0.5 : 0, max = b.on ? F : p < 0.3 ? 0 : Math.max(now, p >= 0.8 ? F : 0);
    const rest = 46, y = rest + (top - (b.sheet === 'paper' ? 6 : 1) - rest - 152) * low - now * 5 * low;   // the top of the force meter
    box(c, x - 78, D - 18, 156, 20, 5, lin(c, 0, D - 18, 0, D, PLANK)); at(c, x, top, 0, () => { c.scale(BIG, BIG); thing(c, b.thing); }); [-1, 1].forEach(s => { box(c, x + s * 62 - 6, D - 34, 12, 18, 2, lin(c, x + s * 62 - 6, 0, x + s * 62 + 6, 0, STEEL)); line(c, [[x + s * 62, D - 31], [x + s * (b.thing === 'tin' ? 33 : 38), D - 26]], '#5c7078', 5); });
    if (b.sheet === 'paper') { poly(c, [[x - 64, top - 1], [x + 58, top - 1], [x + 68, top - 6], [x - 54, top - 6]], '#ffffff'); line(c, [[x - 64, top - 0.5], [x + 58, top - 0.5]], 'rgba(16,40,47,.45)', 1.2); }
    // the force meter with its magnet
    line(c, [[x, 0], [x, y]], '#46606a', 3); box(c, x - 15 + 3, y + 4, 30, 78, 8, 'rgba(90,20,50,.2)'); box(c, x - 15, y, 30, 78, 8, '#fffdf3'); c.strokeStyle = TEAL; c.lineWidth = 2.4; c.beginPath(); c.roundRect(x - 15, y, 30, 78, 8); c.stroke();
    for (let q = 0; q <= 5; q++) line(c, [[x - 11, y + 10 + q * 12], [x - 3, y + 10 + q * 12]], INK, 1.4);
    line(c, [[x + 2, y + 10 + max * 12], [x + 12, y + 10 + max * 12]], GOLD, 4); line(c, [[x - 13, y + 10 + now * 12], [x + 4, y + 10 + now * 12]], PINK, 3);
    line(c, [[x, y + 78], [x, y + 88 + now * 5]], '#46606a', 3); at(c, x, y + 152 + now * 5, 0, () => magnet(c, 1, b.magnet === 'strong'));
    lens(c, L.lens, b.on ? F : now, { low: 0, high: 5, unit: 'N', name: say('nPull'), by: 0.1, digits: 1 });
  }

  // ---------- 2. through cardboard ----------
  function clip(c, k, color) {   // a paper clip that hangs from (0, 0), 34 long
    c.save(); c.scale(k, k); c.strokeStyle = color; c.lineWidth = 2.6; c.beginPath(); c.moveTo(-5, 8); c.lineTo(-5, 27); c.arc(0, 27, 5, Math.PI, 0, true); c.lineTo(5, 7); c.arc(0, 7, 5, 0, Math.PI, true); c.moveTo(-5, 7); c.moveTo(0, 26); c.lineTo(0, 9); c.stroke(); c.restore();
  }
  const HUES = ['#c4126a', '#0d5c6b', '#e09a00', '#2f8ea0', '#8c5fc0'];
  const PLACE = [2, 1, 3, 0, 4];   // clips hang in five chains, and the middle ones get longer first
  function block(c, strong) {   // a flat magnet: the middle of its lower face is at (0, 0)
    const h = strong ? 46 : 28; box(c, -68, -h, 136, h - 6, 7, lin(c, 0, -h, 0, -6, ['#e0408a', PINK, '#8a0c49'])); box(c, -68, -9, 136, 9, 2, lin(c, -68, 0, 68, 0, STEEL));
    c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 4; c.beginPath(); c.moveTo(-7, -13); c.lineTo(-7, -h + 14); c.arc(0, -h + 14, 7, Math.PI, 0); c.lineTo(7, -13); c.stroke();
  }
  function cards(c, g, b, v, say) {
    const L = g.cards, D = g.top, x = L.x, n = K.clips(b, b.extra), p = v.run == null ? (b.on ? 1 : 0) : v.run, big = b.clip === 'big', k = big ? 1.3 : 0.95, wide = big ? 31 : 27, high = big ? 38 : 29;
    const low = p < 0.5 ? p / 0.5 : 1 - (p - 0.5) / 0.5, rest = 104, foot = D - 58 - b.cards * 6, y = rest + (foot - rest) * low * low * (3 - 2 * low);   // y: the ends of the magnet
    // the tray with many clips
    const d = dice(big ? 7 : 3); box(c, x - 118 + 4, D - 36, 236, 42, 8, 'rgba(90,20,50,.2)'); box(c, x - 118, D - 40, 236, 40, 8, '#0f5b6a');
    c.save(); c.beginPath(); c.rect(x - 112, D - 52, 224, 48); c.clip(); for (let i = 0; i < (big ? 34 : 60); i++) at(c, x - 104 + d() * 208, D - 34 + d() * 18, d() * 6, () => clip(c, k * 0.72, HUES[i % 5])); c.restore(); box(c, x - 118, D - 16, 236, 18, 6, '#17717f');
    // arm, magnet and cards
    line(c, [[x, 0], [x, y - 30]], '#46606a', 7); at(c, x, y, 0, () => block(c, b.magnet === 'strong')); box(c, x - 20, y - (b.magnet === 'strong' ? 58 : 40), 40, 13, 5, lin(c, 0, y - 58, 0, y - 28, PLANK));
    for (let i = 0; i < b.cards; i++) { box(c, x - 74, y + i * 6, 148, 5, 1, i % 2 ? '#d9a066' : '#c68a4c'); }
    const under = y + b.cards * 6;
    c.save(); c.beginPath(); c.rect(0, 0, g.w, D - 16); c.clip();   // chains that are still in the tray stay behind its front
    if (p > 0.5 || b.on) for (let i = 0; i < n; i++) { const wideRow = Math.min(5, n), q = n < 5 ? i : PLACE[i % 5]; at(c, x + (q - (wideRow - 1) / 2) * wide, under + Math.floor(i / 5) * high, 0, () => clip(c, k, HUES[q])); }
    c.restore();
    if (b.cards) text(c, b.cards + ' mm', x + 108, under - b.cards * 3, 17, INK);
  }

  // ---------- 3. a foil boat ----------
  function boat(c, g, b, v, say) {
    const L = g.boat, D = g.top, u = L.cm, n = K.carries(b), W = L.level, foot = D - 12, slant = [0.38, 0.2];
    const steps = n + 1, p = v.run == null ? (b.on ? 1 : 0) : v.run, filling = Math.min(1, p / 0.8), load = p ? Math.min(steps, Math.ceil(filling * steps)) : 0, sink = p > 0.8 ? (p - 0.8) / 0.2 : 0;
    const B = b.base * u, H = b.side * u, back = B * slant[0], up = B * slant[1], x0 = L.x + L.w / 2 - (B + back) / 2, deep = Math.min(b.side, K.deep(b, Math.min(load, n))) * u, y = W + deep + (foot - 6 - W - deep) * sink * sink, turn = sink ? 0.05 : 0;   // y: the bottom of the boat, at its front
    const salty = b.water === 'salty', sea = salty ? '#3fa7a0' : '#5db4e6';
    // the tank and the water behind the boat
    box(c, L.x - 6 + 5, W - 44, L.w + 12, foot - W + 58, 10, 'rgba(90,20,50,.18)'); box(c, L.x - 6, W - 50, L.w + 12, foot - W + 62, 10, 'rgba(255,255,255,.55)'); c.fillStyle = sea; c.globalAlpha = 0.55; c.fillRect(L.x, W - up * 0.6, L.w, foot - W + up * 0.6); c.globalAlpha = 1;
    c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(L.x, W - up * 0.6, L.w, up * 0.6);
    at(c, x0, y, turn, () => {
      const P = (X, Y, Z) => [X * u + Z * u * slant[0], -Y * u - Z * u * slant[1]], s = b.base, h = b.side;
      poly(c, [P(0, 0, 0), P(s, 0, 0), P(s, 0, s), P(0, 0, s)], '#93a7ae'); poly(c, [P(0, 0, s), P(s, 0, s), P(s, h, s), P(0, h, s)], '#b9c8cd'); poly(c, [P(0, 0, 0), P(0, 0, s), P(0, h, s), P(0, h, 0)], '#a3b5bb');
      const m = Math.floor(s / 1.45), gap = s / m, shown = sink ? steps : load;   // the little weights stand in rows, the first ones at the back
      for (let i = 0; i < shown; i++) { const z = s - (Math.floor(i / m) + 0.5) * gap, [X, Y] = P((i % m + 0.5) * gap, 0, z), r = 0.5 * u; box(c, X - r, Y - 1.05 * u, 2 * r, 1.05 * u, 2, lin(c, X - r, 0, X + r, 0, ['#b87800', '#ffe08a', '#d99200'])); oval(c, X, Y - 1.05 * u, r, r * 0.45, '#fff0b8'); }
      c.globalAlpha = 0.7; poly(c, [P(s, 0, 0), P(s, 0, s), P(s, h, s), P(s, h, 0)], '#c3d0d5'); poly(c, [P(0, 0, 0), P(s, 0, 0), P(s, h, 0), P(0, h, 0)], '#dbe5e8'); c.globalAlpha = 1;
      [[P(0, h, 0), P(s, h, 0), P(s, h, s), P(0, h, s), P(0, h, 0)], [P(0, 0, 0), P(s, 0, 0), P(s, h, 0)], [P(0, 0, 0), P(0, h, 0)]].forEach(l => line(c, l, '#4a626a', 2.4));
    });
    // the water in front of the boat, and the glass
    c.fillStyle = sea; c.globalAlpha = 0.42; c.fillRect(L.x, W, L.w, foot - W); c.globalAlpha = 1; line(c, [[L.x, W], [L.x + L.w, W]], '#ffffff', 2.4);
    if (sink && sink < 1) for (let i = 0; i < 9; i++) disc(c, x0 + B * (0.1 + i * 0.1), y - H - 20 * ((i * 0.37 + sink * 2) % 1) * 3, 2 + i % 3, 'rgba(255,255,255,.8)');
    c.strokeStyle = 'rgba(13,92,107,.55)'; c.lineWidth = 3; c.beginPath(); c.roundRect(L.x - 5, W - 50, L.w + 10, foot - W + 56, 9); c.stroke(); line(c, [[L.x + 8, W - 38], [L.x + 8, foot - 12]], 'rgba(255,255,255,.7)', 4);
    if (salty) { const d = dice(4); for (let i = 0; i < 40; i++) disc(c, L.x + 8 + d() * (L.w - 16), foot - 3 - d() * 5, 1.6, '#fff'); }
    const [cx, cy] = L.card; window_(c, cx, cy, 128, String(Math.min(load, n)), '', say('nCarry'));
    if (!sink) { const X = x0 + B / 2, Y = Math.min(y - H - up - 14, W - 60); line(c, [[x0, Y + 6], [x0, Y - 4]], INK, 1.6); line(c, [[x0 + B, Y + 6], [x0 + B, Y - 4]], INK, 1.6); line(c, [[x0, Y + 1], [x0 + B, Y + 1]], INK, 1.6); box(c, X - 26, Y - 11, 52, 22, 7, '#fff3e2'); text(c, b.base + ' cm', X, Y + 1, 17, INK); }
  }

  // ---------- 4. a parachute ----------
  function mouse(c, heavy) {   // the toy under the parachute, hanging from (0, 0)
    const fur = heavy ? '#7b6cc4' : '#ff8a3d'; disc(c, -7, 6, 5, fur); disc(c, 7, 6, 5, fur); disc(c, -7, 6, 2.6, '#ffd3e2'); disc(c, 7, 6, 2.6, '#ffd3e2'); disc(c, 0, 13, 8.5, fur); oval(c, 0, 28, heavy ? 12 : 8, 10, fur); oval(c, 0, 29, heavy ? 7 : 4.6, 6.6, '#ffe2c4');
    disc(c, -3, 11.6, 1.3, INK); disc(c, 3, 11.6, 1.3, INK); disc(c, 0, 15.4, 1.6, PINK); if (heavy) text(c, '3×', 0, 29.4, 10, INK);
  }
  function canopy(c, half, open) {   // held by the toy at (0, 0);  half: half its width;  open 1 or lying 0
    const y = -half * 1.5 - 8, bow = half * 0.75; [-1, -0.4, 0.4, 1].forEach(s => line(c, [[0, 0], [s * half, y]], 'rgba(16,40,47,.6)', 1.1));
    for (let i = 0; i < 4; i++) { const a = -half + i * half / 2, q = a + half / 2, Y = X => y - bow * Math.sqrt(Math.max(0, 1 - (X / half) ** 2)); c.fillStyle = i % 2 ? GOLD : PINK; c.beginPath(); c.moveTo(a, y); for (let j = 0; j <= 8; j++) { const X = a + (q - a) * j / 8; c.lineTo(X, Y(X)); } c.lineTo(q, y); c.quadraticCurveTo((a + q) / 2, y - 5 * open, a, y); c.fill(); }
  }
  const PER = 1.7;   // the parachute is drawn 1.7 times as large as the ladder beside it, so that a small one can be seen
  function chute(c, g, b, v, say) {
    const L = g.chute, D = g.top, long = K.fall(b), t = v.run == null ? (b.on ? long : 0) : v.run * long, down = v.run == null ? (b.on ? b.high : 0) : K.fallen(b, t), x = L.x, half = b.size / 200 * L.m * PER, landed = b.on;
    // a ladder with marks for each half metre
    const X = x - 112; [-12, 12].forEach(s => box(c, X + s - 3, D - 3.25 * L.m, 6, 3.25 * L.m, 2, lin(c, X + s - 3, 0, X + s + 3, 0, PLANK))); for (let q = 0.25; q < 3.2; q += 0.25) line(c, [[X - 10, D - q * L.m], [X + 10, D - q * L.m]], '#b06f2c', 4);
    for (let q = 0; q <= 3; q++) { line(c, [[X + 18, D - q * L.m], [X + 32, D - q * L.m]], INK, 2.4); text(c, q + ' m', X + 38, D - q * L.m + (q ? 0 : -10), 17, INK, 'left'); }
    // the clamp that lets the toy go
    const Y0 = D - b.high * L.m; line(c, [[X + 12, Y0 - 52], [x, Y0 - 52]], '#7a411f', 6); disc(c, x, Y0 - 52, 6, TEAL);
    if (!landed) at(c, x, Y0 + down * L.m - 38, v.run == null ? 0 : Math.sin(t * 5) * 0.05, () => { canopy(c, half, 1); mouse(c, b.toy === 'heavy'); });
    else { c.save(); c.translate(x + 26, D - 2); c.scale(1, 0.32); canopy(c, half, 0); c.restore(); at(c, x, D - 38, 0, () => mouse(c, b.toy === 'heavy')); }
    if (v.run == null && !landed) { const y = Y0 - 46 - half * 1.5; line(c, [[x - half, y + 7], [x + half, y + 7]], INK, 1.6); [-1, 1].forEach(s => line(c, [[x + s * half, y + 2], [x + s * half, y + 12]], INK, 1.6)); text(c, b.size + ' cm', x + half + 8, y + 6, 17, INK, 'left'); }
    const [wx, wy] = L.watch; window_(c, wx, wy, 116, t.toFixed(1), 's', say('nClock'));
  }

  // ---------- 5. a car and a rubber band ----------
  function car(c, full, turn) {   // its front is at (0, 0) and it stands on y = 0
    box(c, -46, -20, 46, 13, 5, PINK); poly(c, [[-38, -20], [-32, -31], [-16, -31], [-9, -20]], '#8a0c49'); poly(c, [[-33, -21], [-29, -28.5], [-18, -28.5], [-13, -21]], '#cfe9f5'); if (full) { box(c, -40, -43, 30, 13, 2, lin(c, 0, -43, 0, -30, PLANK)); line(c, [[-25, -43], [-25, -30]], '#7a411f', 1.4); }
    [-36, -11].forEach(x => { disc(c, x, -7, 7, INK); disc(c, x, -7, 3.4, '#cfdadd'); line(c, [[x - 5 * Math.cos(turn), -7 - 5 * Math.sin(turn)], [x + 5 * Math.cos(turn), -7 + 5 * Math.sin(turn)]], '#7b8d94', 1.4); });
  }
  function band(c, g, b, v, say) {
    const L = g.band, D = g.top, way = K.roll(b, b.extra), p = v.run, go = p == null ? (b.on ? 1 : 0) : p, far = way * (1 - (1 - go) ** 2), carpet = b.floor === 'carpet';   // rubbing slows it down evenly, so the way grows like this
    // above: seen from close by. The band goes round the back of the car, from one post to the other
    const [nx, ny, u] = L.near, zero = nx + 9 * u, ready = p == null && !b.on, tail = zero - (ready ? b.back * u : 0), k = u / 17 * 2.1, R = [zero + 9, ny - 44], N = [zero - 5, ny - 22];
    box(c, nx - 14, ny - 118, 16.4 * u + 28, 158, 14, 'rgba(255,255,255,.7)'); box(c, nx - 4, ny, 16.4 * u + 8, 9, 3, lin(c, 0, ny, 0, ny + 9, PLANK));
    for (let q = 0; q <= 8; q++) { const X = zero - q * u; line(c, [[X, ny + 9], [X, ny + (q % 2 ? 14 : 18)]], INK, 1.4); if (q % 2 === 0) text(c, String(q), X, ny + 28, 15, INK); } text(c, 'cm', zero + 1.6 * u, ny + 28, 14, INK);
    box(c, R[0] - 3, ny - 58, 6, 58, 2, '#a05c2f'); const thick = ready ? 5 - b.back * 0.3 : 5;
    if (ready) { line(c, [R, [tail + 3, ny - 15 * k]], '#b87800', thick); at(c, tail + 46 * k, ny, 0, () => { c.scale(k, k); car(c, b.car === 'full', 0); }); line(c, [[tail + 3, ny - 15 * k], [tail - 1, ny - 13 * k], N], '#e09a00', thick); poly(c, [[tail, ny - 104], [tail - 5, ny - 112], [tail + 5, ny - 112]], PINK); line(c, [[tail, ny - 102], [tail, ny + 9]], 'rgba(196,18,106,.45)', 1.6); }
    else line(c, [R, N], '#e09a00', thick);
    box(c, N[0] - 4, ny - 36, 8, 42, 2, '#7a411f');
    // below: the whole way along the floor
    const y = D - 6; c.fillStyle = carpet ? '#b8447c' : '#e9d2a6'; c.fillRect(0, y, g.w, 14); if (carpet) for (let q = 2; q < g.w; q += 5) line(c, [[q, y], [q + 2, y - 4]], '#8a0c49', 1.6); else for (let q = 0; q < g.w; q += 64) line(c, [[q, y], [q, y + 14]], 'rgba(122,65,31,.4)', 1.2);
    box(c, L.x - 6, y + 20, 300 * L.cm + 12, 22, 3, GOLD); for (let q = 0; q <= 300; q += 10) { const X = L.x + q * L.cm; line(c, [[X, y + 20], [X, y + (q % 50 ? 26 : 31)]], INK, q % 50 ? 1 : 1.8); if (q % 100 === 0) text(c, String(q), X + (q === 300 ? -10 : 0), y + 37, 13, INK); }
    line(c, [[L.x, y + 18], [L.x, y - 40]], INK, 1.6); poly(c, [[L.x, y - 40], [L.x + 16, y - 34], [L.x, y - 28]], TEAL);
    const X = L.x + far * L.cm; at(c, X, y, 0, () => { c.scale(0.8, 0.8); car(c, b.car === 'full', far * 0.12); }); line(c, [[X, y], [X, y + 20]], PINK, 2);
    lens(c, L.lens, far, { low: 0, high: 300, unit: 'cm', name: say('nTape'), by: 2, flat: true });
  }

  // ---------- small pictures on the buttons ----------
  const SMALL = {
    stick(c) { at(c, 29, 36, 0, () => magnet(c, 0.62, true)); at(c, 29, 44, 0, () => { c.scale(0.62, 0.62); thing(c, 'nail'); }); [[14, 40], [44, 40]].forEach(([x, y]) => line(c, [[x, y], [x + (x < 29 ? -5 : 5), y + 6]], GOLD, 2)); },
    cards(c) { at(c, 29, 30, 0, () => { c.scale(0.36, 0.42); block(c, true); }); box(c, 3, 31, 52, 4, 1, '#c68a4c'); [0, 1, 2].forEach(i => at(c, 18 + i * 11, 36, 0, () => clip(c, 0.72, HUES[i]))); },
    boat(c) { c.fillStyle = '#5db4e6'; c.fillRect(3, 38, 52, 22); poly(c, [[10, 28], [48, 28], [42, 46], [16, 46]], '#e3ecee'); [18, 26, 34].forEach(x => { box(c, x, 19, 6, 11, 1.5, '#d99200'); }); c.fillStyle = 'rgba(47,142,160,.45)'; c.fillRect(3, 38, 52, 22); },
    chute(c) { at(c, 29, 43, 0, () => { canopy(c, 16, 1); c.scale(0.55, 0.55); mouse(c, false); }); },
    band(c) { box(c, 50, 26, 3, 30, 1, '#a05c2f'); line(c, [[51, 34], [5, 44]], '#b87800', 2.6); at(c, 43, 57, 0, () => { c.scale(0.84, 0.84); car(c, false, 0); }); line(c, [[5, 44], [4, 47], [47, 45]], '#e09a00', 2.6); box(c, 45, 36, 4, 22, 1, '#7a411f'); line(c, [[3, 58], [55, 58]], '#7a411f', 3); }
  };
  function thumb(c, w, h, kind, id) {
    if (kind === 'act') { c.save(); c.scale(w / 58, h / 66); SMALL[id](c); c.restore(); return; }
    at(c, w / 2, h / 2 - TALLNESS[id] / 2 * 0.86, 0, () => { c.scale(0.86, 0.86); thing(c, id); });
  }

  const DRAW = { stick, cards, boat, chute, band };
  const bench = (c, g, id, b, v, say) => DRAW[id](c, g, b, v, say);
  root.PushDraw = { TALL, WIDE, INK, room, bench, thumb, line, text, box, disc };
})(window);
