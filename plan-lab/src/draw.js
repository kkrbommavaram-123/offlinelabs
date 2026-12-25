/* Pictures of the six benches. Knows no words: it is given what the helper did (b.x, from PlanKernel.carry), which run is looked at (b.sel),
   and how far the work has gone (b.q from 0 to 1 while b.busy, b.n is 1 once it is over).
   Before the start only plain apparatus stands there, so the picture never tells what is missing in a plan.
   Sizes are in scene units: 390 x 464 on a phone and 650 x 440 on a wide screen. Only numbers, units, letters and signs are written on the canvas. */
(function (root) {
  const K = root.PlanKernel || require('./kernel.js');
  const TAU = Math.PI * 2, NUM = '"OL Barlow", "Segoe UI", Roboto, sans-serif';
  const TALL = { w: 390, h: 464, desk: 402 }, WIDE = { w: 650, h: 440, desk: 376 };
  const INK = '#10282f', PINK = '#c4126a', RED = '#c8382c', PAPER = '#fffdf2', GLASS = '#6f939d', WATER = 'rgba(120,190,222,.6)', LIT = '#9df0b4';

  // ---------- brush helpers ----------
  function lin(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; }
  function box(c, x, y, w, h, r, fill) { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
  function edge(c, x, y, w, h, r, col, width) { c.strokeStyle = col; c.lineWidth = width; c.beginPath(); c.roundRect(x, y, w, h, r); c.stroke(); }
  function disc(c, x, y, r, fill) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function oval(c, x, y, a, b, fill, turn) { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, a, b, turn || 0, 0, TAU); c.fill(); }
  function line(c, pts, color, width) { c.strokeStyle = color; c.lineWidth = width; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.stroke(); }
  function poly(c, pts, fill) { c.fillStyle = fill; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.closePath(); c.fill(); }
  function text(c, s, x, y, size, color, align) { c.font = '600 ' + size + 'px ' + NUM; c.fillStyle = color; c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); }
  const part = (hex, s) => parseInt(hex.slice(1), 16) >> s & 255, mix = (a, b, q) => '#' + [16, 8, 0].map(s => Math.round(part(a, s) + (part(b, s) - part(a, s)) * q).toString(16).padStart(2, '0')).join('');
  // The same scatter every time, so that nothing flickers between frames.
  const SPOT = []; { let a = 7; const rnd = () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; for (let i = 0; i < 260; i++) SPOT.push({ u: rnd() * 2 - 1, v: rnd(), r: rnd() }); }
  const lumps = (c, x, y, w, h, n, cols, r) => { for (let i = 0; i < n; i++) { const s = SPOT[i % 260]; disc(c, x + s.u * w / 2, y - s.v * h, r * (0.8 + 0.5 * s.r), cols[i % cols.length]); } };
  const shadow = (c, x, y, r) => oval(c, x + 3, y + 1, r, 5, 'rgba(0,0,0,.28)');
  function pill(c, s, x, y, on, size) { const z = size || 16; c.font = '600 ' + z + 'px ' + NUM; const w = c.measureText(s).width + 16; box(c, x - w / 2 + 1, y - z * 0.75 + 2, w, z * 1.5, 5, 'rgba(60,30,6,.3)'); box(c, x - w / 2, y - z * 0.75, w, z * 1.5, 5, on ? PINK : PAPER); text(c, s, x, y + 0.5, z, on ? '#fff' : INK); }

  // ---------- room: painted once ----------
  function room(c, g) {
    const { w, h, desk: D } = g, wide = w > 500; c.clearRect(0, 0, w, h);
    c.fillStyle = lin(c, 0, 0, 0, D, ['#f3ead0', '#eadbb4', '#dcc48f']); c.fillRect(0, 0, w, D);
    const T = 52, y0 = D - 3 * T; for (let r = 0; r < 3; r++) for (let i = 0; i * T < w; i++) box(c, i * T + 1.5, y0 + r * T + 1.5, T - 3, T - 3, 3, lin(c, 0, y0 + r * T, 0, y0 + r * T + T, (i * 2 + r) % 5 ? ['#e6efe6', '#cddfd4'] : ['#2f8f92', '#1f7479']));   // glazed tiles
    c.fillStyle = PINK; c.fillRect(0, y0 - 9, w, 8);
    const y = 46, book = (x, col, k) => { box(c, x, y - 34 * k, 11, 34 * k, 1, col); box(c, x + 2, y - 28 * k, 7, 3, 0, 'rgba(255,255,255,.6)'); }, jar = (x, col) => { box(c, x - 11, y - 28, 22, 28, 4, 'rgba(236,244,246,.95)'); box(c, x - 9, y - 18, 18, 16, 3, col); box(c, x - 7, y - 34, 14, 7, 2, '#7a3a20'); };
    ['#0f5c6b', '#c4126a', '#e5a72e', '#3d5a9a', '#1f7479', '#a5305c'].forEach((col, i) => { book(w * 0.05 + i * 13, col, [1, 0.86, 0.95, 0.8, 1, 0.9][i]); if (wide) book(w * 0.4 + i * 13, col, [0.9, 1, 0.8, 0.95, 0.86, 1][i]); });
    [['#c98f2e', 0.68], ['#2f6fc4', 0.8], ['#e9eef0', 0.92]].forEach(([col, k]) => jar(w * k, col));
    box(c, 0, y, w, 7, 0, lin(c, 0, y, 0, y + 7, ['#9a6a3e', '#6a4322'])); c.fillStyle = 'rgba(60,30,10,.16)'; c.fillRect(0, y + 7, w, 6);
    c.fillStyle = lin(c, 0, D - 30, 0, D, ['rgba(20,40,40,0)', 'rgba(20,40,40,.28)']); c.fillRect(0, D - 30, w, 30);
    c.fillStyle = lin(c, 0, D, 0, h, ['#5b3a26', '#3a2416']); c.fillRect(0, D, w, h - D); c.fillStyle = '#c08a5c'; c.fillRect(0, D, w, 2.5); c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(0, D + 2.5, w, 3);
  }

  // ---------- the lens and the instruments ----------
  function lens(c, x, y, r, from, paint) {   // a round picture that shows a small place larger
    if (from) { c.setLineDash([5, 5]); line(c, [[x, y], from], 'rgba(16,40,47,.5)', 2); c.setLineDash([]); } disc(c, x + 3, y + 5, r + 5, 'rgba(12,44,46,.25)');
    c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); c.fillStyle = '#eef4e6'; c.fillRect(x - r, y - r, 2 * r, 2 * r); paint(); c.restore();
    c.strokeStyle = '#0f5c6b'; c.lineWidth = 5; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1.4; c.beginPath(); c.arc(x, y, r - 3, 0, TAU); c.stroke();
  }
  const nothing = (c, x, y) => text(c, '?', x, y + 2, 64, '#8fa9ad');   // the plan measures nothing that can be read
  function screen(c, x, y, w, h, show, size) { box(c, x - w / 2, y - h / 2, w, h, 4, '#0d2226'); text(c, show, x, y + 1, size, LIT); }
  // Upright scale: v is at the height Y. u: units of the picture for 1 on the scale; a number stands at every `big`
  function ticks(c, X, Y, R, v, u, big, dark) { for (let k = Math.ceil(v - R / u); k <= v + R / u; k++) { if (k < 0) continue; const y = Y - (k - v) * u, five = k % 5 === 0; line(c, [[X, y], [X + (five ? 20 : 11), y]], dark, five ? 2 : 1.1); if (k % big === 0 && Math.abs(y - Y) < R - 9) text(c, String(k), X + 25, y + 0.5, 17, dark, 'left'); } }
  function thermo(c, x, top, base, share) { box(c, x - 4, top, 8, base - top, 4, 'rgba(250,253,253,.95)'); edge(c, x - 4, top, 8, base - top, 4, GLASS, 1.2); box(c, x - 1.4, base - 7 - (base - top - 14) * share, 2.8, (base - top - 14) * share + 3, 1, RED); disc(c, x, base - 3, 4.6, RED); }
  const wind = (c, x, y, w, k, time, d) => { for (let i = 0; i < k; i++) { const at = (time * 40 + i * 23) % 26 - 13, Y = y + i * 11; c.strokeStyle = 'rgba(15,92,107,.75)'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(x + at, Y); c.bezierCurveTo(x + at + w * 0.3 * d, Y - 8, x + at + w * 0.6 * d, Y + 8, x + at + w * d, Y); c.stroke(); poly(c, [[x + at + w * d, Y - 4.5], [x + at + (w + 8) * d, Y], [x + at + w * d, Y + 4.5]], 'rgba(15,92,107,.75)'); } };
  const steam = (c, x, y, k, time) => { for (let i = 0; i < 3; i++) { const p = (time * 0.35 + i / 3) % 1; c.strokeStyle = `rgba(255,255,255,${(0.75 * k * (1 - p)).toFixed(3)})`; c.lineWidth = 3; c.beginPath(); const X = x + (i - 1) * 13, Y = y - p * 34; c.moveTo(X, Y); c.bezierCurveTo(X - 7, Y - 8, X + 7, Y - 15, X, Y - 23); c.stroke(); } };
  // An open glass. paint(): what is in it
  function beaker(c, x, base, w, h, paint) {
    shadow(c, x, base, w * 0.56); c.save(); c.beginPath(); c.roundRect(x - w / 2, base - h, w, h, [2, 2, 9, 9]); c.clip(); c.fillStyle = 'rgba(240,248,250,.55)'; c.fillRect(x - w / 2, base - h, w, h); paint(); c.restore();
    c.strokeStyle = GLASS; c.lineWidth = 2.6; c.beginPath(); c.moveTo(x - w / 2 - 5, base - h); c.lineTo(x - w / 2, base - h + 5); c.lineTo(x - w / 2, base - 9); c.quadraticCurveTo(x - w / 2, base, x - w / 2 + 9, base); c.lineTo(x + w / 2 - 9, base); c.quadraticCurveTo(x + w / 2, base, x + w / 2, base - 9); c.lineTo(x + w / 2, base - h); c.stroke(); box(c, x - w / 2 + 6, base - h + 9, 4, h - 24, 2, 'rgba(255,255,255,.6)');
  }
  const pour = (c, x, base, w, level, col) => { c.fillStyle = col; c.fillRect(x - w / 2, base - level, w, level); c.fillStyle = 'rgba(255,255,255,.65)'; c.fillRect(x - w / 2, base - level, w, 1.6); };
  // The runs side by side: the middle of each, and the one that is looked at
  const columns = (g, n) => Array.from({ length: n }, (_, i) => { const w = Math.min(g.w, 118 * n + 20); return (g.w - w) / 2 + w * (i + 0.5) / n; });
  const over = b => b.n || b.busy, picked = b => Math.max(0, b.x.runs.findIndex(r => r.key === b.sel));

  // ---------- hot water ----------
  function cool(c, g, b, time) {
    const D = g.desk, wide = g.w > 500, plain = { start: 80, volume: 100, lid: 1, breeze: 1 }, runs = over(b) ? b.x.runs : [plain], at = columns(g, runs.length), s = over(b) ? picked(b) : 0, q = b.n ? 1 : b.q || 0, water = b.plan.levels === 'water';
    if (!over(b)) {   // what lies ready
      box(c, 40, D - 74, 62, 74, [20, 20, 6, 6], lin(c, 40, 0, 102, 0, ['#8f9da3', '#dfe6e9', '#7d8b91'])); line(c, [[102, D - 46], [122, D - 66]], '#8f9da3', 9); edge(c, 26, D - 64, 22, 40, 10, '#39484d', 6); steam(c, 124, D - 70, 0.6, time);
      box(c, g.w - 92, D - 118, 26, 114, 3, 'rgba(240,248,250,.8)'); edge(c, g.w - 92, D - 118, 26, 114, 3, GLASS, 2); box(c, g.w - 100, D - 6, 42, 6, 2, '#7fa3ad'); for (let i = 1; i < 10; i++) line(c, [[g.w - 92, D - 8 - i * 11], [g.w - (i % 5 ? 83 : 77), D - 8 - i * 11]], INK, 1);
    }
    runs.forEach((r, i) => {
      const x = at[i], w = 66, h = 92, level = r.volume / 250 * h, now = r.start - (b.plan.how === 'five' ? 25 : 10) * q, heat = Math.max(0, (now - 20) / 70);
      if (r.breeze > 1) wind(c, x - 42, D - h - 30, 30, Math.round((r.breeze - 1) / 0.6) + 1, time, 1);
      beaker(c, x, D, w, h, () => pour(c, x, D, w, level, WATER)); if (r.lid === 1) steam(c, x, D - level - 6, heat, time);
      thermo(c, x + 12, D - h - 34, D - 6, 0.12 + 0.76 * now / 100); if (r.lid < 1) box(c, x - w / 2 - 5, D - h - 6, w + 10, 7, 3, '#8a5a34');
      if (over(b)) pill(c, water ? r.volume + ' cm³' : r.start + ' °C', x, D + 24, i === s, runs.length > 3 && !wide ? 15 : 17);
    });
    const [X, Y, R] = wide ? [325, 118, 84] : [195, 122, 80], r = runs[s]; if (!over(b)) return;
    lens(c, X, Y, R, [at[s] + 12, D - 126], () => {
      if (b.x.stuck) { nothing(c, X, Y); return; }
      if (r.inst[0] === 'thermo') { box(c, X - 26, Y - R, 34, 2 * R, 0, '#fbfefe'); box(c, X - 14, b.n ? Y : Y - R, 10, 2 * R, 0, RED); line(c, [[X - 26, Y - R], [X - 26, Y + R]], GLASS, 2); if (b.n) ticks(c, X + 8, Y, R, r.read[0], 8, 5, INK); return; }
      disc(c, X, Y + 6, 58, '#f1c33f'); box(c, X - 7, Y - 66, 14, 16, 3, '#6d7b80'); disc(c, X, Y + 6, 48, '#fdfbf2'); for (let i = 0; i < 12; i++) { const a = i * TAU / 12; line(c, [[X + 41 * Math.sin(a), Y + 6 - 41 * Math.cos(a)], [X + 46 * Math.sin(a), Y + 6 - 46 * Math.cos(a)]], INK, 2); }
      screen(c, X, Y + 8, 78, 34, b.n ? r.read[0] + ' s' : '– – –', 25);
    });
    if (!b.x.stuck) pill(c, b.plan.how === 'five' ? '0:00 → 5:00' : r.start + ' °C → ' + (r.start - 10) + ' °C', X, Y + R + 18, false, 15);
  }

  // ---------- a lamp in a circuit ----------
  function lamp(c, g, b, time) {
    const D = g.desk, wide = g.w > 500, p = b.plan, on = b.n, r = b.x.runs[picked(b)] || {}, [v, i] = on ? r.read : [0, 0], cells = p.vary === 'cells', slide = p.vary === 'slider' || !over(b), ox = wide ? 130 : 0, X = x => x + ox, right = !over(b) || p.circuit === 'right', row = over(b) && p.circuit === 'row';
    const wire = (a, z, col, sag) => { const lay = (color, width) => { c.strokeStyle = color; c.lineWidth = width; c.beginPath(); c.moveTo(a[0], a[1]); c.bezierCurveTo(a[0], a[1] + sag, z[0], z[1] + sag, z[0], z[1]); c.stroke(); }; lay('rgba(30,20,10,.25)', 6); lay(col, 4); };
    const S1 = cells && over(b) ? [X(95), D - 7 - (r.x - 1) * 13] : [X(34), D - 58], S2 = cells && over(b) ? [X(23), D - 7] : [X(80), D - 58], P1 = [X(54), 196], P2 = [X(136), 196], Q1 = [X(256), 196], Q2 = [X(338), 196], R1 = [X(134), D - 34], R2 = [X(236), D - 34], L1 = [X(292), D - 12], L2 = [X(346), D - 12], bulb = [X(319), D - 72];
    // the supply: one box, or the cells that are in use
    if (cells && over(b)) { const n = r.x; for (let k = 0; k < 5; k++) { const y = D - 13 - k * 13; if (k < n) { box(c, X(22), y, 70, 12, 3, lin(c, 0, y, 0, y + 12, ['#e5a72e', '#a86f10'])); box(c, X(92), y + 3, 4, 6, 1, '#c3d3d8'); text(c, '1.2 V', X(57), y + 6.5, 10, INK); } } }
    else { shadow(c, X(57), D, 46); box(c, X(14), D - 58, 86, 58, 6, lin(c, 0, D - 58, 0, D, ['#4d6a74', '#2b3f47'])); text(c, '6 V', X(57), D - 26, 21, '#fff'); text(c, '+', X(34), D - 47, 15, '#ffb0a6'); text(c, '−', X(80), D - 47, 15, '#cfe0e4'); }
    if (slide) { const at = on ? Math.min(1, Math.max(0, 1 - v / 6.4)) : 0.95; box(c, X(130), D - 34, 110, 22, 4, '#e9e2cf'); for (let k = 0; k < 24; k++) line(c, [[X(136) + k * 4.2, D - 33], [X(138) + k * 4.2, D - 13]], '#a86f3c', 2.2); box(c, X(134), D - 46, 102, 5, 2, '#8f9da3'); box(c, X(134) + at * 88, D - 52, 14, 22, 3, '#26363b'); box(c, X(138), D - 12, 8, 12, 1, '#5b6b70'); box(c, X(224), D - 12, 8, 12, 1, '#5b6b70'); }
    // the lamp. Other lamps have caps of other colours
    const k = r.other && on ? [0.8, 1.15, 0.9, 1.05, 1][r.x - 1] : 1, power = on && i > 0 ? Math.min(1, v * i / (6 * (b.h.amps || 0.45))) : 0, [bx, by] = bulb;
    if (power) for (let j = 5; j; j--) disc(c, bx, by, 27 + j * 13 * Math.sqrt(power), `rgba(255,214,92,${(0.17 * Math.sqrt(power)).toFixed(3)})`); shadow(c, bx, D, 40); box(c, bx - 40, D - 16, 80, 16, 4, '#7a4f30'); box(c, bx - 13, by + 24 * k, 26, D - 16 - by - 24 * k, 2, r.other && on ? ['#c4126a', '#1f7479', '#e5a72e', '#3d5a9a', '#8f9da3'][r.x - 1] : '#b9a06a');
    disc(c, bx, by, 26 * k, power ? mix('#f3e3b0', '#fff3b0', power) : 'rgba(240,248,250,.85)'); c.strokeStyle = GLASS; c.lineWidth = 2; c.beginPath(); c.arc(bx, by, 26 * k, 0, TAU); c.stroke(); line(c, [[bx - 6, by + 22 * k], [bx - 9, by], [bx - 4, by - 7], [bx, by], [bx + 4, by - 7], [bx + 9, by], [bx + 6, by + 22 * k]], power ? mix('#b3321e', '#fff6c8', Math.min(1, power * 1.4)) : '#5b6b70', power ? 3 : 1.8);
    // the wires: one loop, and the two leads of the meter across the lamp
    const red = '#c8382c', dark = '#26363b', blue = '#2f6fc4'; wire(S1, P1, red, -40); const next = row ? Q2 : P2; if (row) wire(P2, Q1, red, 30);
    if (slide) { wire(next, R1, red, 46); wire(R2, L1, red, 22); } else wire(next, L1, red, 60); wire(L2, S2, dark, cells && over(b) ? 34 : 44); if (!row) { wire(Q1, L1, blue, 34); wire(Q2, L2, blue, 34); }
    const meter = (x, sign, show) => { box(c, X(x) + 3, 95, 152, 100, 12, 'rgba(12,44,46,.25)'); box(c, X(x), 90, 152, 100, 12, sign === 'A' ? '#f1c33f' : '#8cc6d4'); screen(c, X(x) + 76, 122, 132, 44, show, 31); disc(c, X(x) + 76, 168, 16, '#fffdf2'); c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.arc(X(x) + 76, 168, 16, 0, TAU); c.stroke(); text(c, sign, X(x) + 76, 169, 19, INK); [35, 117].forEach(d => { disc(c, X(x) + d, 190, 6, '#26363b'); }); };
    const A = b.busy ? '– – –' : i.toFixed(3) + ' A', V = b.busy ? '– – –' : v.toFixed(2) + ' V'; meter(19, right || row ? 'A' : 'V', right || row ? A : V); meter(221, right || row ? 'V' : 'A', right || row ? V : A);
    if (over(b)) pill(c, r.x + '', X(195), 74, true, 17);
  }

  // ---------- a shoot in the wind ----------
  function leaf(c, x, y, a, size) { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = '#3f8f3c'; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(size * 0.45, -size * 0.36, size, 0); c.quadraticCurveTo(size * 0.45, size * 0.36, 0, 0); c.fill(); line(c, [[0, 0], [size * 0.9, 0]], '#2a6a2c', 1.4); c.restore(); }
  function strip(c, x, y, w, v, time0, going) {   // a piece of the scale, larger. v: where the bubble is
    const u = 9, mid = Math.round(v / 5) * 5, X = k => x + 62 + (w - 62) / 2 + (k - mid) * u; box(c, x + 2, y + 4, w, 50, 9, 'rgba(12,44,46,.25)'); box(c, x, y, w, 50, 9, PAPER); text(c, time0, x + 31, y + 25, 18, PINK);
    c.save(); c.beginPath(); c.rect(x + 62, y, w - 66, 50); c.clip(); box(c, x + 62, y + 5, w, 13, 0, '#bfe0ee'); if (!going) { box(c, X(v) - 4, y + 6, 8, 11, 4, '#fff'); edge(c, X(v) - 4, y + 6, 8, 11, 4, '#3b6f86', 1.6); poly(c, [[X(v), y + 19], [X(v) - 4, y + 25], [X(v) + 4, y + 25]], PINK);
      for (let k = Math.max(0, mid - 20); k <= mid + 20; k++) { const five = k % 5 === 0; line(c, [[X(k), y + 18], [X(k), y + (five ? 32 : 26)]], INK, five ? 2 : 1.1); if (five && X(k) < x + w - 14 && X(k) > x + 70) text(c, String(k), X(k), y + 40, 14, INK); } } c.restore(); edge(c, x, y, w, 50, 9, '#0f5c6b', 3);
  }
  function shoot(c, g, b, time) {
    const D = g.desk, wide = g.w > 500, on = over(b), r = on ? b.x.runs[picked(b)] : { x: 0, light: 1, warm: 0, leaves: 5 }, days = on && b.plan.levels === 'days', u = r.x, x = wide ? 200 : 104, base = D - 58, tx = x + 20, tw = wide ? 330 : 236, lean = 0.12 * Math.sqrt(u), q = b.n ? 1 : b.busy ? b.q : 0;
    // Drawn from right to left: the shoot stands at the right end of the tube, and the bubble moves towards it with the water
    c.save(); c.translate(g.w, 0); c.scale(-1, 1);
    // light and warmth
    const lx = wide ? 60 : 34, ly = 204; if (days) { disc(c, lx, ly, 16 + 8 * r.light, `rgba(255,201,74,${(0.35 * r.light).toFixed(3)})`); disc(c, lx, ly, 15, '#ffc94a'); if (r.light < 1) { oval(c, lx + 6, ly + 6, 22, 11, '#c3d0d4'); oval(c, lx - 6, ly + 2, 14, 11, '#d5dfe2'); } }
    else { poly(c, [[lx - 6, ly - 18], [lx + 14, ly - 6], [lx + 4, ly + 14], [lx - 18, ly + 2]], '#39484d'); for (let k = 4; k; k--) disc(c, lx + 10, ly + 9, 6 + k * 7 * r.light, `rgba(255,220,110,${(0.2 * r.light).toFixed(3)})`); disc(c, lx + 8, ly + 6, 8, '#fff0b0'); }
    thermo(c, wide ? 100 : 20, D - 124, D - 50, 0.3 + 0.5 * r.warm);
    // the potometer
    line(c, [[x, base + 22], [tx + tw, base + 22]], GLASS, 11); line(c, [[x, base + 22], [tx + tw, base + 22]], '#d8eef6', 7); line(c, [[x, base - 16], [x, base + 26]], GLASS, 17); line(c, [[x, base - 14], [x, base + 24]], '#d8eef6', 12); box(c, x - 10, base - 22, 20, 11, 3, '#7a3a20'); box(c, x - 34, D - 7, 68, 7, 2, '#4d5c61'); line(c, [[x, base + 26], [x, D - 6]], '#6d7b80', 6);
    box(c, tx + 6, base + 30, tw - 8, 15, 2, PAPER); for (let k = 0; k <= 30; k++) line(c, [[tx + 10 + k * (tw - 16) / 30, base + 30], [tx + 10 + k * (tw - 16) / 30, base + (k % 5 ? 35 : 39)]], INK, k % 5 ? 0.9 : 1.5);
    const mm = v => tx + 10 + (150 - v) / 150 * (tw - 16), from = on ? r.read[0] : 6, to = on ? r.read[1] : 6; box(c, mm(from + (to - from) * q) - 4, base + 18, 8, 8, 4, '#fff'); edge(c, mm(from + (to - from) * q) - 4, base + 18, 8, 8, 4, '#3b6f86', 1.5); box(c, tx + tw - 8, base + 16, 26, 28, 4, 'rgba(236,246,248,.9)');
    // the shoot leans away from the wind
    c.save(); c.translate(x, base - 14); c.rotate(-lean - (u && b.busy ? 0.03 * Math.sin(time * 14) : 0)); line(c, [[0, 0], [0, -112]], '#4a7a34', 5); [[-24, 1, 48], [-46, -1, 50], [-68, 1, 46], [-90, -1, 42], [-110, 1, 38], [-58, -1, 34]].slice(0, r.leaves).forEach(([y, d, size]) => leaf(c, 0, y, d > 0 ? -0.35 : Math.PI + 0.35, size)); c.restore();
    // the fan
    const far = b.plan.levels === 'far', k = !u ? 0 : far ? { 0.5: 0.58, 1: 0.78, 2: 1 }[u] : 1, fx = wide ? (far ? { 0.5: 590, 1: 500, 2: 410 }[u] : 410) : far ? { 0.5: 356, 1: 318, 2: 270 }[u] : 270;
    if (days) { if (u) wind(c, x + 170, D - 190, 70, 3, time, -1); } else if (on && (u || !far)) {
      const z = k || 1, X = fx || (wide ? 410 : 270), Y = base - 78 * z; line(c, [[X, Y], [X, base + 10]], '#5b6b70', 5 * z); disc(c, X, Y, 34 * z, 'rgba(236,246,248,.75)'); for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + (u && b.busy ? time * (6 + 6 * u) : 0.4); oval(c, X + 15 * z * Math.cos(a), Y + 15 * z * Math.sin(a), 15 * z, 7 * z, '#1f7479', a); } c.strokeStyle = '#39484d'; c.lineWidth = 3; c.beginPath(); c.arc(X, Y, 34 * z, 0, TAU); c.stroke(); disc(c, X, Y, 5 * z, INK);
      if (u) wind(c, X - 40 * z, Y - 12, wide ? 60 : 44, Math.round(1 + u), time, -1);
    }
    c.restore();
    if (on && !days) pill(c, u + ' m/s', g.w - (wide ? 540 : 326), D + 26, true, 17); if (!on) return;
    const W = wide ? 330 : 350, sx = wide ? g.w - 610 : 20; if (b.plan.how === 'leaves') { lens(c, sx + W / 2, 122, 56, null, () => nothing(c, sx + W / 2, 122)); return; }
    if (b.plan.how === 'last') { box(c, sx, 64, W, 50, 9, PAPER); text(c, '0:00', sx + 31, 89, 18, PINK); text(c, '?', sx + W / 2 + 30, 90, 30, '#8fa9ad'); edge(c, sx, 64, W, 50, 9, '#0f5c6b', 3); } else strip(c, sx, 64, W, r.read[0], '0:00', b.busy); strip(c, sx, 122, W, r.read[1], '5:00', b.busy);
  }

  // ---------- dough ----------
  function rising(c, x, base, w, h, yeast) { c.fillStyle = lin(c, x - w / 2, 0, x + w / 2, 0, ['#e6cf9c', '#f6e6c0', '#dcc288']); c.beginPath(); c.moveTo(x - w / 2, base); c.lineTo(x - w / 2, base - h + 6); c.quadraticCurveTo(x, base - h - 6, x + w / 2, base - h + 6); c.lineTo(x + w / 2, base); c.fill(); for (let i = 0; i < Math.round(12 * yeast); i++) { const s = SPOT[i * 2]; disc(c, x + s.u * w * 0.42, base - 5 - s.v * Math.max(4, h - 14), 1.7, '#9a7a3e'); } }
  function dough(c, g, b, time) {
    const D = g.desk, wide = g.w > 500, on = over(b), runs = on ? b.x.runs : [{ start: 0, read: [0, 0], x: 0, yeast: 1, warm: 0.5 }], at = columns(g, runs.length), s = on ? picked(b) : 0, q = b.n ? 1 : b.busy ? b.q : 0, w = 54;
    if (!on) { box(c, 26, D - 60, 62, 60, 8, '#f4ecd8'); box(c, 26, D - 40, 62, 22, 0, '#c98f2e'); lumps(c, 57, D - 24, 30, 10, 8, ['#fffdf2'], 3); oval(c, g.w - 74, D - 26, 44, 9, '#fbf6e6'); c.fillStyle = '#8cc6d4'; c.beginPath(); c.moveTo(g.w - 118, D - 26); c.quadraticCurveTo(g.w - 108, D, g.w - 88, D); c.lineTo(g.w - 60, D); c.quadraticCurveTo(g.w - 40, D, g.w - 30, D - 26); c.fill(); }
    runs.forEach((r, i) => {
      const x = at[i], h = r.read[0] + (r.read[1] - r.read[0]) * q, base = D - 7; shadow(c, x, D, 36); box(c, x - 36, D - 7, 72, 7, 2, '#7fa3ad'); box(c, x - w / 2, base - 168, w, 168, 2, 'rgba(240,248,250,.72)'); if (h) rising(c, x, base, w - 4, h, r.yeast); if (h && b.plan.mix === 'top' && r.x) lumps(c, x, base - h + 3, 30, 5, 4 + 3 * Math.round(r.x), ['#fff', '#e3ebee'], 1.8);
      for (let k = 0; k <= 16; k++) line(c, [[x - w / 2, base - k * 10], [x - w / 2 + (k % 5 ? 7 : 13), base - k * 10]], 'rgba(16,40,47,.75)', k % 5 ? 1 : 1.6); edge(c, x - w / 2, base - 168, w, 168, 2, GLASS, 2.4); if (r.warm !== 0.5 && on) thermo(c, x + 38, D - 74, D - 8, 0.2 + 0.7 * r.warm);
      if (on) pill(c, b.tag || (b.x.vague ? String(i + 1) : r.x + ' g'), x, D + 24, i === s, 17);
    });
    if (!on) return; const r = runs[s], H = 62, Y = 122; (wide ? [190, 460] : [102, 288]).forEach((X, i) => {
      if (b.x.stuck) { if (!i) lens(c, g.w / 2, Y, 60, null, () => nothing(c, g.w / 2, Y)); return; }
      const v = r.read[i], W = 82; box(c, X - W + 3, Y - H + 4, 2 * W, 2 * H, 10, 'rgba(12,44,46,.25)'); c.save(); c.beginPath(); c.roundRect(X - W, Y - H, 2 * W, 2 * H, 10); c.clip(); c.fillStyle = '#eef4e6'; c.fillRect(X - W, Y - H, 2 * W, 2 * H);
      if (b.n || (!i && !b.busy)) { c.fillStyle = '#ecd7a6'; c.beginPath(); c.moveTo(X - W, Y + 10); c.quadraticCurveTo(X - W * 0.35, Y - 10, X + 18, Y + 10); c.lineTo(X + 18, Y + H); c.lineTo(X - W, Y + H); c.fill(); c.setLineDash([4, 3]); line(c, [[X - W * 0.35, Y], [X + 18, Y]], PINK, 1.6); c.setLineDash([]); ticks(c, X + 18, Y, H, v, 6, 10, INK); line(c, [[X + 18, Y - H], [X + 18, Y + H]], GLASS, 2.5); } else text(c, '…', X, Y, 40, '#8fa9ad'); c.restore(); edge(c, X - W, Y - H, 2 * W, 2 * H, 10, '#0f5c6b', 4); pill(c, i ? '40 min' : '0 min', X, Y + H + 6, false, 15);
    });
  }

  // ---------- step by step: a solid in water, and blue crystals ----------
  const BLUE = k => (k ? `rgba(40,120,214,${(0.35 + 0.5 * k).toFixed(3)})` : WATER);
  function balance(c, x, base, show, paint) { shadow(c, x, base, 58); paint(base - 45); box(c, x - 50, base - 45, 100, 6, 3, '#aebbc0'); box(c, x - 8, base - 40, 16, 8, 1, '#7f8f95'); box(c, x - 56, base - 33, 112, 33, 6, lin(c, 0, base - 33, 0, base, ['#5d7480', '#31474f'])); screen(c, x, base - 16.5, 76, 20, show, 15); }
  function heap(c, x, base, w, h, cols, r) { oval(c, x, base, w / 2, Math.max(2, h * 0.45), cols[1]); lumps(c, x, base, w * 0.9, h, Math.round(12 + w * h / 40), cols, r || 2.2); }
  function crystals(c, x, y, w, n, size, col) { for (let i = 0; i < n; i++) { const s = SPOT[i * 3 % 260], X = x + s.u * w / 2, Y = y - s.v * w * 0.16, z = size * (0.7 + 0.7 * s.r); poly(c, [[X - z, Y], [X - z * 0.4, Y - z * 0.7], [X + z * 0.8, Y - z * 0.5], [X + z, Y + z * 0.3], [X + z * 0.1, Y + z * 0.7]], col[0]); poly(c, [[X - z, Y], [X - z * 0.4, Y - z * 0.7], [X + z * 0.1, Y - z * 0.05], [X + z * 0.1, Y + z * 0.7]], col[1]); } }
  const WHITE = ['#ffffff', '#dfe5e6'], BLACK = ['#2b2624', '#4a403a'], SKY = ['#5aa2ee', '#1f5fc0'];
  function drained(c, x, D, filled, col, cols, amount) {   // funnel with paper over a flask
    box(c, x - 40, D - 150, 5, 150, 2, '#6d7b80'); box(c, x - 40, D - 124, 42, 5, 2, '#8f9da3'); box(c, x - 50, D - 6, 44, 6, 2, '#4d5c61');
    poly(c, [[x - 30, D - 144], [x + 30, D - 144], [x + 4, D - 104], [x - 4, D - 104]], 'rgba(240,248,250,.9)'); poly(c, [[x - 24, D - 144], [x + 24, D - 144], [x, D - 107]], '#fffef8'); if (amount) heap(c, x, D - 122, 20, 9, cols, 2); line(c, [[x - 30, D - 144], [x - 4, D - 104], [x - 4, D - 82], [x + 4, D - 82], [x + 4, D - 104], [x + 30, D - 144]], GLASS, 2);
    beaker(c, x + 2, D, 54, 62, () => { if (filled) pour(c, x + 2, D, 54, filled, col); });
  }
  function steps(c, g, b, time) {
    const D = g.desk, wide = g.w > 500, make = b.id === 'make', trail = b.x.trail, live = over(b), i = b.n ? trail.length - 1 : Math.min(trail.length - 1, Math.floor((b.q || 0) * trail.length)), s = live && i >= 0 ? trail[i] : null, X = wide ? [110, 300, 520] : [70, 192, 318], H = 92;
    const kg = make ? 0 : 1, bathed = s && !s.filtered && (make ? s.hot && !s.dish : s.bath), base = bathed && !make ? D - 26 : make && bathed ? D - 46 : D;
    // the first glass, or the measuring cylinder that is used as one
    if (bathed && !make) { box(c, X[0] - 56, D - 14, 112, 14, 4, '#4d6a74'); disc(c, X[0] + 42, D - 7, 3.5, '#ff7a5c'); box(c, X[0] - 52, D - 74, 104, 60, [2, 2, 8, 8], 'rgba(170,214,232,.85)'); edge(c, X[0] - 52, D - 82, 104, 68, [2, 2, 8, 8], GLASS, 2.4); }
    if (make && base < D) { line(c, [[X[0] - 30, D - 44], [X[0] - 38, D]], '#4d5c61', 5); line(c, [[X[0] + 30, D - 44], [X[0] + 38, D]], '#4d5c61', 5); box(c, X[0] - 40, D - 46, 80, 5, 2, '#39484d'); box(c, X[0] - 6, D - 18, 12, 18, 2, '#8f9da3'); oval(c, X[0], D - 27, 6, 12 + Math.sin(time * 15), 'rgba(74,140,226,.85)'); }
    const tube = make && s && s.vessel === 'tube', w = tube ? 30 : 70, h = tube ? 128 : H, full = s && !s.filtered && !(make ? s.dish : s.dried) && (make ? s.acid : s.water > 0), level = full ? (make ? (tube ? 84 : 40) : Math.min(80, s.water / 250 * 92 + 4)) : 0, share = s && make ? s.blue / K.ACID : 0;
    const rest = !s || s.filtered || (make && s.dish) ? 0 : make ? Math.max(0, s.powder / K.MOL.oxide - s.blue) * K.MOL.oxide : s.dried ? 0 : s.added - s.melted, col = make ? BLUE(share) : WATER;
    if (tube) box(c, X[0] - 28, base - 4, 56, 4, 2, '#7fa3ad'); beaker(c, X[0], tube ? base - 4 : base, w, h, () => { if (level) pour(c, X[0], base, w, level, col); if (rest > 0.01) heap(c, X[0], base - 4, w * 0.9, make ? 4 + rest * 1.6 : 4 + Math.min(34, rest * 0.33), make ? BLACK : WHITE); }); if (tube) for (let k = 1; k < 10; k++) line(c, [[X[0] - 15, base - k * 12], [X[0] - (k % 5 ? 8 : 3), base - k * 12]], INK, 1);
    if (full) { const hot = make ? s.hot : s.t > 30; line(c, [[X[0] + 4, base - 10], [X[0] + 26, base - h - 22]], 'rgba(190,214,222,.95)', 4); if (hot) steam(c, X[0], base - level - 6, make ? 0.6 : s.t / 100, time); if (!make) { thermo(c, X[0] - 20, base - h - 26, base - 6, s.t / 100 * 0.9); if (s.t > 99 && b.busy) lumps(c, X[0], base - 6, 50, level - 8, 14, ['rgba(255,255,255,.9)'], 2.6); } }
    if (!make && live && s && !s.filtered) pill(c, s.t + ' °C', X[0], D + 24, false, 16);
    // the filter
    const dry = make ? s && s.dish : s && s.dried; if (s && s.filtered) drained(c, X[1], D, dry || (make && s.lost) ? 0 : make ? 24 : 30, col, make ? BLACK : WHITE, make ? s.left > 1e-6 : s.filtered.left > 0 && s.weighed.left == null); else if (!live || !s) drained(c, X[1], D, 0, WATER, WHITE, 0);
    if (s && s.filtered && s.late && !dry) heap(c, X[1] + 2, D - 5, 34, make ? 6 : 14, make ? BLACK : WHITE, 2.4);   // added after the filtering
    // the balance, or the dish with crystals
    const run = b.n ? b.x.runs[picked(b)] : null, weighs = run && !run.look, show = weighs ? run.read[0].toFixed(1) + ' g' : make && s && s.dish ? '' : '0.0 g', what = run && run.key;   // switched off until the crystals are weighed
    const crop = (x, y, k) => { if (!s.dish) return; if (s.dish === 'white') heap(c, x, y, 44 * k, 7 * k, WHITE, 2 * k); else { if (!s.dried) oval(c, x, y, 26 * k, 4 * k, 'rgba(60,130,220,.55)'); crystals(c, x, y - 1, 40 * k, 16, 5 * k, SKY); if (s.dish === 'specks') lumps(c, x, y + 2, 42 * k, 8 * k, 16, BLACK, 1.5 * k); } };
    balance(c, X[2], D, show, y => { if (make && s && s.dish) { if (s.dried) box(c, X[2] - 34, y - 4, 68, 4, 1, '#fffef8'); else { c.fillStyle = '#e6eef0'; c.beginPath(); c.moveTo(X[2] - 36, y - 16); c.quadraticCurveTo(X[2], y + 14, X[2] + 36, y - 16); c.fill(); } crop(X[2], y - (s.dried ? 7 : 9), 1); } if (kg && weighs && run.read[0]) { oval(c, X[2], y - 3, 34, 4, '#e6eef0'); heap(c, X[2], y - 5, 12 + Math.min(44, run.read[0] * 0.4), 4 + Math.min(18, run.read[0] * 0.14), WHITE); } });
    const [LX, LY, R] = wide ? [325, 118, 84] : [195, 126, 80]; if (!b.n) return;
    lens(c, LX, LY, R, what === 'beaker' ? [X[0], D - 40] : [X[2], D - 40], () => {
      if (!run) { nothing(c, LX, LY); return; }
      if (what === 'beaker') { box(c, LX - 60, LY - R, 120, R + 44, 0, 'rgba(240,248,250,.95)'); box(c, LX - 60, LY - 34, 120, 78, [0, 0, 14, 14], BLUE(b.x.state.blue / K.ACID)); if (run.read[0] === 'black') heap(c, LX, LY + 38, 100, 14, BLACK, 4); c.strokeStyle = GLASS; c.lineWidth = 4; c.beginPath(); c.moveTo(LX - 60, LY - R); c.lineTo(LX - 60, LY + 30); c.quadraticCurveTo(LX - 60, LY + 44, LX - 46, LY + 44); c.lineTo(LX + 46, LY + 44); c.quadraticCurveTo(LX + 60, LY + 44, LX + 60, LY + 30); c.lineTo(LX + 60, LY - R); c.stroke(); line(c, [[LX + 8, LY + 34], [LX + 40, LY - R]], 'rgba(190,214,222,.95)', 7); return; }
      if (what === 'crystals') { disc(c, LX, LY, 74, '#f4f8f8'); disc(c, LX, LY + 2, 66, '#dfe9ea'); if (s.dish === 'white') heap(c, LX, LY + 24, 108, 44, WHITE, 5); else { if (!s.dried) disc(c, LX, LY + 2, 60, 'rgba(60,130,220,.35)'); crystals(c, LX, LY + 10, 96, 26, 13, SKY); crystals(c, LX, LY + 34, 90, 20, 12, SKY); if (s.dish === 'specks') lumps(c, LX, LY + 44, 104, 72, 60, BLACK, 3.2); } return; }
      box(c, LX - 70, LY + 2, 140, 60, 8, '#3b4c52'); screen(c, LX, LY + 30, 120, 42, show, 29); box(c, LX - 52, LY - 6, 104, 8, 3, '#aebbc0'); if (make) { crop(LX, LY - 14, 1.6); } else heap(c, LX, LY - 9, 26 + Math.min(70, run.read[0] * 0.7), 6 + Math.min(34, run.read[0] * 0.26), WHITE, 3);
    });
  }

  /* b: { id, h (hidden values), plan, x (what the helper did, from K.carry), sel, n, q, busy, tag (a letter that hides how much salt is in the dough) } */
  function bench(c, g, b, time) { c.lineCap = 'round'; c.lineJoin = 'round'; ({ cool, lamp, wind: shoot, dough, solub: steps, make: steps })[b.id](c, g, b, time); }

  const api = { TALL, WIDE, room, bench };
  root.PlanDraw = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
