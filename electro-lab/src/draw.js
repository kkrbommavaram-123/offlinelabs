/* Pictures of the electrolysis and separation lab: the tiled room with its clock, the five benches, the close-ups and the pictures for setting up.
   Knows nothing about controls. Sizes are in scene units: 390 x 500 on a phone and 650 x 460 on a wide screen. */
(function (root) {
  const K = root.ElectroKernel || require('./kernel.js'), TAU = Math.PI * 2;
  const NUM = '"OL Barlow", "Segoe UI", Roboto, sans-serif';
  const TALL = { w: 390, h: 500, desk: 416, clock: [74, 112, 54], view: [282, 136, 90], pair: [[318, 112, 60], [318, 254, 60]], x: 0 };
  const WIDE = { w: 650, h: 460, desk: 376, clock: [84, 110, 54], view: [530, 146, 98], pair: [[540, 118, 74], [540, 298, 74]], x: 60 };
  const PINK = '#c4126a', INK = '#10282f', GLASS = ['#f2fbfc', '#a9c4cb', '#6f929d'];
  // the colour of each metal, and of its ions in water
  const METAL = { zinc: ['#e6ebee', '#aab6bc', '#7a878e'], iron: ['#a3abaf', '#70797e', '#474e52'], nickel: ['#eadfc4', '#bfb08c', '#8b7d5c'], copper: ['#f3a772', '#c66a34', '#8a4018'], silver: ['#ffffff', '#cfd6da', '#97a1a7'] };
  const WET = { zinc: 'rgba(196,222,230,.6)', iron: 'rgba(170,206,170,.65)', nickel: 'rgba(96,190,136,.7)', copper: 'rgba(56,140,214,.75)', silver: 'rgba(206,222,232,.6)' };
  const SIGN = { zinc: 'Zn', iron: 'Fe', nickel: 'Ni', copper: 'Cu', silver: 'Ag' }, ION = { zinc: 'Zn²⁺', iron: 'Fe²⁺', nickel: 'Ni²⁺', copper: 'Cu²⁺', silver: 'Ag⁺' }, DOT = { zinc: '#8d9aa1', iron: '#6f8f6f', nickel: '#2f9a62', copper: '#2f7fd0', silver: '#93a3ad' };

  // ---------- brush helpers ----------
  function lin(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => (Array.isArray(s) ? g.addColorStop(s[0], s[1]) : g.addColorStop(i / (stops.length - 1), s))); return g; }
  function box(c, x, y, w, h, r, fill) { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
  function disc(c, x, y, r, fill) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function oval(c, x, y, a, b, fill) { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, TAU); c.fill(); }
  function line(c, pts, color, width) { c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.stroke(); }
  function curve(c, p, color, width) { c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round'; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 6) c.bezierCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3], p[i + 4], p[i + 5]); c.stroke(); }
  function text(c, s, x, y, size, color, align) { c.font = '600 ' + size + 'px ' + NUM; c.fillStyle = color; c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); }
  const SPOT = []; { let a = 71; const rnd = () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; for (let i = 0; i < 90; i++) SPOT.push({ u: rnd() * 2 - 1, v: rnd(), r: rnd(), p: rnd() * TAU }); }
  const shade = (c, x, y, a) => oval(c, x, y, a, 9, 'rgba(30,14,50,.32)');

  // ---------- room: painted once ----------
  function room(c, g) {
    const { w, h, desk: D } = g, s = 52;
    c.clearRect(0, 0, w, h); c.fillStyle = lin(c, 0, 0, 0, D, ['#efe6f8', '#e2d5f1', '#cdbbe4']); c.fillRect(0, 0, w, D);
    c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1.6; for (let y = 44; y < D + s; y += s / 2) for (let x = (Math.round((y - 44) / (s / 2)) % 2) * s / 2; x < w + s; x += s) { c.beginPath(); c.moveTo(x, y - s / 2); c.quadraticCurveTo(x + s / 8, y - s / 8, x + s / 2, y); c.quadraticCurveTo(x + s / 8, y + s / 8, x, y + s / 2); c.quadraticCurveTo(x - s / 8, y + s / 8, x - s / 2, y); c.quadraticCurveTo(x - s / 8, y - s / 8, x, y - s / 2); c.stroke(); }
    c.fillStyle = '#4b2a7b'; c.fillRect(0, 0, w, 26); for (let i = 0; i * 32 < w + 32; i++) { const x = i * 32 + 16; c.fillStyle = i % 2 ? '#ffd46b' : '#f7a8c4'; c.beginPath(); c.moveTo(x, 4); c.lineTo(x + 9, 13); c.lineTo(x, 22); c.lineTo(x - 9, 13); c.fill(); disc(c, x, 13, 3, i % 2 ? PINK : '#4b2a7b'); disc(c, x + 16, 13, 2, '#cdbbe4'); }
    c.fillStyle = '#2f1754'; c.fillRect(0, 26, w, 3); for (let i = 0; i * 32 < w + 32; i++) { c.fillStyle = '#4b2a7b'; c.beginPath(); c.arc(i * 32 + 16, 29, 16, 0, Math.PI); c.fill(); disc(c, i * 32 + 16, 40, 2.4, '#ffd46b'); }
    c.fillStyle = lin(c, 0, D - 34, 0, D, ['rgba(47,23,84,0)', 'rgba(47,23,84,.22)']); c.fillRect(0, D - 34, w, 34);
    c.fillStyle = lin(c, 0, D, 0, h, ['#44606e', '#314a57', '#1f333d']); c.fillRect(0, D, w, h - D); c.fillStyle = '#8fb0bd'; c.fillRect(0, D, w, 2.5); for (let q = D + 16; q < h; q += 17) line(c, [[0, q], [w, q]], 'rgba(255,255,255,.06)', 1);
  }

  // ---------- the clock and the displays ----------
  function clockText(s) { const t = Math.floor(s + 1e-6), m = Math.floor(t / 60); return m + ':' + String(t - m * 60).padStart(2, '0'); }
  function clock(c, g, s, on) {
    const [x, y, r] = g.clock; oval(c, x + 4, y + 6, r + 7, r + 7, 'rgba(47,23,84,.25)'); disc(c, x, y, r + 7, lin(c, 0, y - r, 0, y + r, ['#8b5fc7', '#5d3795', '#341a5e'])); disc(c, x, y, r, '#fffdf5');
    for (let i = 0; i < 60; i++) { const a = i * TAU / 60, big = i % 5 === 0; line(c, [[x + Math.sin(a) * (r - 3), y - Math.cos(a) * (r - 3)], [x + Math.sin(a) * (r - (big ? 11 : 7)), y - Math.cos(a) * (r - (big ? 11 : 7))]], INK, big ? 1.8 : 0.8); if (i % 10 === 0) text(c, String(i || 60), x + Math.sin(a) * (r - 19), y - Math.cos(a) * (r - 19), 12, INK); }
    text(c, 'min', x, y + r * 0.34, 12, '#46606a'); const a = s / 3600 * TAU; line(c, [[x - Math.sin(a) * 12, y + Math.cos(a) * 12], [x + Math.sin(a) * (r - 8), y - Math.cos(a) * (r - 8)]], PINK, 2.4); disc(c, x, y, 4.4, PINK);
    box(c, x - 46, y + r + 13, 92, 30, 8, '#2f1754'); box(c, x - 41, y + r + 17, 82, 22, 5, on ? '#d9f2c4' : '#cfdccb'); text(c, clockText(s), x, y + r + 28.5, 18, '#16302a');
  }
  // A box with a digital display
  function display(c, x, y, w, s, size) { box(c, x - w / 2 - 8, y - size * 0.95 - 4, w + 16, size * 1.9 + 8, 9, '#2f1754'); box(c, x - w / 2, y - size * 0.95 + 3, w, size * 1.9 - 6, 6, '#d9f2c4'); text(c, s, x, y + 1, size, '#16302a'); }
  // A power supply with a needle that shows the current
  function supply(c, x, y, amps, on) {
    shade(c, x, y + 2, 52); box(c, x - 50, y - 76, 100, 76, 9, lin(c, 0, y - 76, 0, y, ['#e05a3a', '#b93d20'])); box(c, x - 40, y - 68, 80, 40, 6, '#fffdf5'); const X = x, Y = y - 34; c.strokeStyle = INK; c.lineWidth = 1.2; c.beginPath(); c.arc(X, Y, 27, Math.PI * 1.13, Math.PI * 1.87); c.stroke();
    for (let i = 0; i <= 6; i++) { const a = Math.PI * (1.13 + 0.74 * i / 6), d = i % 2 ? 4 : 6; line(c, [[X + Math.cos(a) * 27, Y + Math.sin(a) * 27], [X + Math.cos(a) * (27 - d), Y + Math.sin(a) * (27 - d)]], INK, 1.2); } const a = Math.PI * (1.13 + 0.74 * Math.min(1, (on ? amps : 0) / 3)); line(c, [[X, Y], [X + Math.cos(a) * 24, Y + Math.sin(a) * 24]], PINK, 1.8); text(c, 'A', X + 30, Y - 1, 11, INK);
    disc(c, x - 26, y - 13, 6, INK); text(c, '−', x - 26, y - 13.5, 13, '#fff'); disc(c, x + 26, y - 13, 6, '#fff'); text(c, '+', x + 26, y - 13.5, 13, PINK); disc(c, x, y - 13, 5, on ? '#7be06a' : '#6e2a18');
  }
  function beaker(c, x, y, w, h, level, fill, inside) {
    c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x - w, y - h, 2 * w, h); if (inside) inside(); if (level) { c.fillStyle = fill; c.beginPath(); c.roundRect(x - w + 2, y - level, 2 * w - 4, level - 2, [0, 0, 8, 8]); c.fill(); c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(x - w + 2, y - level, 2 * w - 4, 1.6); }
    c.strokeStyle = GLASS[2]; c.lineWidth = 2.4; c.beginPath(); c.moveTo(x - w - 5, y - h - 3); c.lineTo(x - w, y - h + 4); c.lineTo(x - w, y - 8); c.quadraticCurveTo(x - w, y, x - w + 8, y); c.lineTo(x + w - 8, y); c.quadraticCurveTo(x + w, y, x + w, y - 8); c.lineTo(x + w, y - h); c.stroke(); line(c, [[x - w + 7, y - h + 16], [x - w + 7, y - 20]], 'rgba(255,255,255,.75)', 2.6);
  }
  const strip = (c, x, y, w, h, m) => { box(c, x - w / 2, y, w, h, 2, lin(c, x - w / 2, 0, x + w / 2, 0, [METAL[m][1], METAL[m][0], METAL[m][2]])); };
  // small dots that run along a wire: electrons on their way
  function electrons(c, pts, time, n, speed) { const d = []; let L = 0; pts.forEach((p, i) => { if (i) L += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]); d.push(L); }); for (let k = 0; k < n; k++) { let q = ((time * speed + k / n) % 1) * L, i = 1; while (q > d[i]) i++; const f = (q - d[i - 1]) / (d[i] - d[i - 1]), a = pts[i - 1], b = pts[i]; disc(c, a[0] + f * (b[0] - a[0]), a[1] + f * (b[1] - a[1]), 3.4, '#1f6fd0'); line(c, [[a[0] + f * (b[0] - a[0]) - 1.6, a[1] + f * (b[1] - a[1])], [a[0] + f * (b[0] - a[0]) + 1.6, a[1] + f * (b[1] - a[1])]], '#fff', 1.1); } }

  // ---------- the cell ----------
  function cellBench(c, g, s, time) {
    const m = g.x + (g === TALL ? 195 : 265), y = g.desk + 44, a = m - 86, b = m + 86, top = g === TALL ? 250 : 218, E = K.voltage(s), live = s.bridge && E > 0;
    [[a, s.left, s.cl], [b, s.right, s.cr]].forEach(([x, metal, k]) => { shade(c, x, y + 4, 66); beaker(c, x, y, 56, 118, 86, WET[metal], () => strip(c, x + (x < m ? -18 : 18), y - 150, 22, 134, metal)); text(c, SIGN[metal], x + (x < m ? -18 : 18), y - 134, 14, metal === 'iron' || metal === 'copper' ? '#fff' : INK); box(c, x - 34, y - 34, 68, 24, 6, 'rgba(255,255,255,.88)'); text(c, k + ' mol/L', x, y - 21.5, 14, INK); });
    if (s.bridge) { const p = [a + 32, y - 40, a + 32, y - 150, b - 32, y - 150, b - 32, y - 40]; curve(c, p, GLASS[2], 19); curve(c, p, '#fdf7e6', 14); curve(c, p, 'rgba(255,255,255,.9)', 4); }
    // wires up to the voltmeter
    const L = [[a - 18, y - 150], [a - 18, top], [m - 60, top]], R = [[m + 60, top], [b + 18, top], [b + 18, y - 150]]; line(c, L, INK, 3.4); line(c, R, '#c4126a', 3.4); [[a - 18, y - 150], [b + 18, y - 150]].forEach(([x, q]) => box(c, x - 6, q - 8, 12, 14, 3, '#33474f')); if (live) { electrons(c, L, time, 5, 0.16); electrons(c, R, time, 5, 0.16); }
    disc(c, m, top, 58, lin(c, 0, top - 58, 0, top + 58, ['#8b5fc7', '#341a5e'])); disc(c, m, top, 51, '#fffdf5'); text(c, 'V', m, top - 30, 20, '#5d3795'); display(c, m, top + 4, 78, E.toFixed(3), 22); disc(c, m - 24, top + 38, 5, INK); disc(c, m + 24, top + 38, 5, PINK);
    return null;
  }
  // What happens at the two metals: atoms leave the left one as ions, ions settle on the right one
  function viewCell(c, g, s, time) {
    const r = g === TALL ? 54 : 58, y = g === TALL ? 104 : 116, live = s.bridge && K.voltage(s) > 0;
    [[g === TALL ? 74 : 92, s.left, 1], [g === TALL ? 316 : 558, s.right, -1]].forEach(([x, metal, out]) => lens(c, x, y, r, null, () => { c.fillStyle = '#f4fafc'; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.fillStyle = WET[metal]; c.fillRect(x - r, y - r, 2 * r, 2 * r); const e = x + (out > 0 ? -10 : 10); for (let i = -1; i < 7; i++) for (let j = 0; j < 4; j++) disc(c, e + (out > 0 ? -1 : 1) * (j * 15 + 6), y - r + 4 + i * 17 + (j % 2) * 8, 8, METAL[metal][1]); for (let i = 0; i < 4; i++) { const q = live ? (time * 0.28 + i / 4) % 1 : 0.55 + i * 0.12, d = (out > 0 ? q : 1 - q) * 56 + 10, Y = y - 34 + i * 23; disc(c, e + out * d, Y, 7.5, DOT[metal]); text(c, K.IONS[metal] > 1 ? '2+' : '+', e + out * d, Y + 0.5, 9, '#fff'); } }));
  }

  // ---------- metal on a plate ----------
  const PALE = { copper: 'copper', silver: 'silver', nickel: 'nickel', zinc: 'zinc' };
  function plateBench(c, g, s, time) {
    const x = g.x + (g === TALL ? 98 : 140), y = g.desk + 44, on = s.phase === 'running', sx = g.x + (g === TALL ? 98 : 140), sy = y - 158, m = PALE[s.metal], thick = Math.min(9, 1.6 + K.plated(s, s.time) / K.eq(s.metal) * 160);
    supply(c, sx, sy, s.amps, on); const L = [[sx - 26, sy - 13], [sx - 26, sy + 14], [x - 28, sy + 14], [x - 28, y - 118]], R = [[x + 28, y - 118], [x + 28, sy + 14], [sx + 26, sy + 14], [sx + 26, sy - 13]]; line(c, L, INK, 3.2); line(c, R, PINK, 3.2);
    shade(c, x, y + 4, 74); beaker(c, x, y, 66, 100, 80, WET[m], () => { strip(c, x + 28, y - 122, 16, 106, m); strip(c, x - 28, y - 122, 10, 106, 'iron'); if (s.time > 0) box(c, x - 28 - 5 - thick / 2, y - 80, 10 + thick, 64, 3, lin(c, x - 40, 0, x - 16, 0, [METAL[m][1], METAL[m][0], METAL[m][2]])); });
    text(c, '−', x - 28, y - 104, 16, '#fff'); text(c, '+', x + 28, y - 104, 15, INK); if (on) { electrons(c, L, time, 4, 0.3); electrons(c, R, time, 4, 0.3); for (let i = 0; i < 7; i++) { const q = SPOT[i], p = (time * 0.2 + q.v) % 1; disc(c, x + 20 - p * 38, y - 22 - q.r * 48, 3.2, DOT[m]); } }
    // the balance with the dried plate
    const bx = g.x + (g === TALL ? 284 : 350), by = y - 4; shade(c, bx, by + 6, 80); box(c, bx - 72, by - 62, 144, 64, 10, lin(c, 0, by - 62, 0, by, ['#f4f1fa', '#cfc4e2'])); box(c, bx - 62, by - 76, 124, 9, 4, '#8fa6ad'); box(c, bx - 5, by - 70, 10, 10, 1, '#6f8790'); if (!on) { box(c, bx - 38, by - 86, 76, 10, 2, lin(c, 0, by - 86, 0, by - 76, METAL.iron)); if (s.time > 0) box(c, bx - 38, by - 86 - thick / 3, 50, 10 + thick / 3, 2, lin(c, 0, by - 90, 0, by - 76, METAL[m])); }
    display(c, bx, by - 30, 112, on ? '0.000 g' : (s.start + K.plated(s, s.time)).toFixed(3) + ' g', 21); return [x - 34, y - 44];
  }
  function viewPlate(c, g, s, time, to) {   // ions take electrons from the plate and settle as metal
    const [x, y, r] = g.view, m = s.metal, on = s.phase === 'running'; lens(c, x, y, r, to, () => { c.fillStyle = '#f4fafc'; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.fillStyle = WET[m]; c.fillRect(x - r, y - r, 2 * r, 2 * r); for (let i = -1; i < 11; i++) for (let j = 0; j < 3; j++) disc(c, x - r + 8 + j * 17, y - r + 6 + i * 19 + (j % 2) * 9, 9, METAL.iron[1]); if (s.time > 0) for (let i = -1; i < 11; i++) for (let j = 0; j < 2; j++) disc(c, x - r + 59 + j * 17, y - r + 6 + i * 19 + ((j + 1) % 2) * 9, 9, METAL[m][1]); const e = x - r + (s.time > 0 ? 86 : 52); for (let i = 0; i < 6; i++) { const q = on ? (time * 0.3 + SPOT[i].v) % 1 : 0.3, X = e + 14 + (1 - q) * (r * 1.3), Y = y - 66 + i * 27; disc(c, X, Y, 10.5, DOT[m]); text(c, K.IONS[m] > 1 ? '2+' : '+', X, Y + 0.5, 11, '#fff'); if (on && i % 2) for (let k = 0; k < K.IONS[m]; k++) { const a = X - 16 - k * 9 - (1 - q) * 4; disc(c, a, Y - 11, 3.6, '#1f6fd0'); line(c, [[a - 1.7, Y - 11], [a + 1.7, Y - 11]], '#fff', 1.1); } } });
  }

  // ---------- gas from water ----------
  const LIQ = 'rgba(150,206,222,.7)';   // acid, salt water, sugar water and pure water all look the same
  function waterBench(c, g, s, time) {
    const x = g.x + (g === TALL ? 168 : 200), y = g.desk + 40, top = y - 222, px = 2.75, on = s.phase === 'running', H = K.hydrogen(s, s.time), O = K.other(s, s.time), L = x - 44, R = x + 44, foot = y - 58, flow = K.LIQUIDS[s.liquid].flows > 0.5, fill = LIQ;
    shade(c, x, y + 4, 84); box(c, x - 74, y - 6, 148, 9, 4, '#33474f'); box(c, x - 4, y - 238, 8, 236, 3, lin(c, x - 4, 0, x + 4, 0, ['#5c7078', '#eef5f6', '#41535a']));
    // the two tubes, joined at the foot, and the open tube in the middle
    const pipe = (col, w) => { line(c, [[L, foot], [L, foot + 18], [R, foot + 18], [R, foot]], col, w); line(c, [[x, foot + 18], [x, top - 6]], col, w * 0.7); }; pipe(GLASS[2], 21); pipe('#eef8fa', 16.5); pipe(fill, 16.5); disc(c, x, top - 20, 19, GLASS[2]); disc(c, x, top - 20, 16.6, '#eef8fa'); c.save(); c.beginPath(); c.arc(x, top - 20, 16.6, 0, TAU); c.clip(); c.fillStyle = fill; c.fillRect(x - 18, top - 20 - Math.min(12, (H + O) * 0.14), 36, 40); c.restore();
    [[L, H], [R, O]].forEach(([q, v], n) => { box(c, q - 13, top, 26, foot - top + 8, 6, 'rgba(255,255,255,.75)'); const edge = top + 6 + v * px; box(c, q - 11, edge, 22, foot - edge + 6, 2, fill); for (let i = 0; i <= 50; i += 2) line(c, [[q + (n ? 11 : -11), top + 6 + i * px], [q + (n ? 1 : -1) * (i % 10 ? 7 : 3), top + 6 + i * px]], INK, i % 10 ? 0.7 : 1.2); c.strokeStyle = GLASS[2]; c.lineWidth = 2; c.beginPath(); c.roundRect(q - 13, top, 26, foot - top + 8, 6); c.stroke(); box(c, q - 4, foot - 24, 8, 34, 1, '#4a5257'); line(c, [[q, foot + 10], [q, foot + 34], [q + (n ? 22 : -22), foot + 34]], n ? PINK : INK, 2.6); text(c, n ? '+' : '−', q + (n ? 30 : -30), foot + 33, 18, n ? PINK : INK); if (on && flow) for (let i = 0; i < (n ? 7 : 12); i++) { const a = SPOT[i + n * 20], p = (time * 0.7 + a.v) % 1; disc(c, q + a.u * 7, foot - 6 - p * (foot - edge - 8), 1.4 + a.r * 1.2, 'rgba(255,255,255,.95)'); } });
    const [left, right] = gases(s); text(c, left, L, top - 12, 16, INK); text(c, right, R, top - 12, 16, INK); return [[L + 12, top + 6 + H * px], [R + 12, top + 6 + O * px]];
  }

  // ---------- distilling ----------
  const COL = { acetone: 'rgba(196,226,236,.75)', methanol: 'rgba(196,226,236,.75)', alcohol: 'rgba(196,226,236,.75)' };
  function distilBench(c, g, s, time) {
    const x = g.x + (g === TALL ? 66 : 104), y = g.desk + 30, on = s.phase === 'running', v = K.collected(s, s.time), T = K.vapour(s, s.time), top = y - 206, warm = s.time > 60;
    // heater and flask
    shade(c, x, y + 4, 52); box(c, x - 46, y - 16, 92, 18, 6, '#2b3a40'); box(c, x - 36, y - 21, 72, 6, 2, on ? '#ff7a3c' : '#6e3a28'); const R = 34; disc(c, x, y - 21 - R, R + 2, GLASS[2]); disc(c, x, y - 21 - R, R, '#f2fbfc'); c.save(); c.beginPath(); c.arc(x, y - 21 - R, R, 0, TAU); c.clip(); c.fillStyle = 'rgba(120,186,204,.65)'; const lev = 50 - v * 0.72; c.fillRect(x - R, y - 21 - lev, 2 * R, lev); if (on && warm) for (let i = 0; i < 10; i++) { const q = SPOT[i], p = (time * (0.7 + q.r * 0.5) + q.v) % 1; disc(c, x + q.u * 22, y - 25 - p * (lev - 6), 1.5 + q.r * 2.6, 'rgba(255,255,255,.85)'); } c.restore();
    // the column with glass beads, and the thermometer at its top
    box(c, x - 11, top + 14, 22, 126, 3, GLASS[2]); box(c, x - 9, top + 14, 18, 128, 2, '#f2fbfc'); for (let i = 0; i < 17; i++) for (let j = 0; j < 3; j++) disc(c, x - 6 + j * 6, top + 40 + i * 5.8 + (j % 2) * 2.6, 2.7, i % 2 ? '#bcd8e2' : '#dbeaf0'); box(c, x - 13, top + 4, 26, 13, 4, PINK); line(c, [[x, top - 26], [x, top + 26]], '#fff', 6); line(c, [[x, top + 24 - 46 * (T / 112)], [x, top + 26]], PINK, 2.4); disc(c, x, top + 26, 4.2, PINK);
    // the cooler, water running through its jacket
    const a = [x + 9, top + 28], b = g === TALL ? [x + 150, top + 104] : [x + 190, top + 108], w = Math.atan2(b[1] - a[1], b[0] - a[0]); line(c, [a, b], GLASS[2], 9); c.save(); c.translate(a[0], a[1]); c.rotate(w); const len = Math.hypot(b[0] - a[0], b[1] - a[1]); box(c, 26, -13, len - 48, 26, 9, 'rgba(120,190,224,.55)'); c.strokeStyle = GLASS[2]; c.lineWidth = 2; c.beginPath(); c.roundRect(26, -13, len - 48, 26, 9); c.stroke(); line(c, [[44, -13], [44, -24]], GLASS[2], 6); line(c, [[len - 40, 13], [len - 40, 24]], GLASS[2], 6); c.restore(); line(c, [a, b], '#f2fbfc', 5.4);
    if (v > 0 && on && v < K.LAST) { const p = (time * 1.6) % 1; disc(c, b[0] + 1, b[1] + 6 + p * p * 40, 2.6, '#8fc6dc'); }
    // the measuring cylinder
    const cx = b[0] + 2, cy = g.desk + 44, ch = cy - b[1] - 14, px = (ch - 16) / 50; shade(c, cx, cy + 3, 34); box(c, cx - 26, cy - 5, 52, 7, 3, '#b9d3da'); c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(cx - 14, cy - ch, 28, ch - 4); box(c, cx - 13, cy - 5 - v * px, 26, v * px, 2, COL[s.first]); if (v > 0) line(c, [[cx - 13, cy - 5 - v * px], [cx + 13, cy - 5 - v * px]], '#5b93a8', 1.4); c.strokeStyle = GLASS[2]; c.lineWidth = 2.2; c.strokeRect(cx - 14, cy - ch, 28, ch - 4); for (let i = 5; i <= 50; i += 5) line(c, [[cx + 14, cy - 5 - i * px], [cx + (i % 10 ? 8 : 4), cy - 5 - i * px]], INK, i % 10 ? 0.8 : 1.3);
    return [[x + 4, top + 24 - 46 * (T / 112)], [cx + 14, cy - 5 - v * px]];
  }

  // ---------- crystals ----------
  function flake(c, x, y, r, a, alpha) { c.save(); c.translate(x, y); c.rotate(a); c.globalAlpha = alpha; c.fillStyle = '#ffffff'; c.strokeStyle = '#8fb3c4'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(-r, -r * 0.26); c.lineTo(r * 0.75, -r * 0.26); c.lineTo(r, 0); c.lineTo(r * 0.75, r * 0.26); c.lineTo(-r, r * 0.26); c.closePath(); c.fill(); c.stroke(); c.restore(); }
  function crystalBench(c, g, s, time) {
    const x = g.x + (g === TALL ? 132 : 210), y = g.desk + 40, t = K.tubeT(s.time), w = 20, top = y - 196, foot = y - 18, fill = 74, made = K.crystals(s, s.time);
    shade(c, x, y + 4, 74); box(c, x + 68, y - 224, 8, 226, 3, lin(c, x + 68, 0, x + 76, 0, ['#5c7078', '#eef5f6', '#41535a'])); box(c, x + 40, y - 4, 70, 9, 4, '#33474f'); box(c, x + 16, y - 176, 56, 9, 4, '#41535a'); box(c, x + 62, y - 182, 20, 21, 4, PINK);
    beaker(c, x, y, 58, 102, 82, 'rgba(150,206,226,.42)', () => { for (let i = 0; i < 9; i++) { const q = SPOT[i + 40], X = x + (i % 2 ? 1 : -1) * (31 + q.r * 16), Y = y - 76 + i * 7; c.save(); c.translate(X, Y); c.rotate(q.u * 0.6); box(c, -8, -8, 16, 16, 4, 'rgba(255,255,255,.75)'); c.restore(); } });
    const path = () => { c.beginPath(); c.moveTo(x - w, top); c.lineTo(x - w, foot - w); c.arc(x, foot - w, w, Math.PI, 0, true); c.lineTo(x + w, top); }; c.save(); path(); c.closePath(); c.clip(); c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(x - w, top, 2 * w, 240); c.fillStyle = 'rgba(196,226,240,.85)'; c.fillRect(x - w, foot - fill, 2 * w, fill);
    if (made > 0) { const n = Math.min(46, Math.ceil(4 + made * 9)); for (let i = 0; i < n; i++) { const q = SPOT[i], h = i < 6 ? foot - 14 - q.v * 46 : foot - 3 - (i / 46) * 40 - q.r * 7; flake(c, x + q.u * 14, h, 5 + q.r * 3 + Math.min(3, made), q.p, 0.95); } } c.fillStyle = 'rgba(255,255,255,.8)'; c.fillRect(x - w, foot - fill, 2 * w, 1.6); c.restore();
    line(c, [[x, y - 238], [x, foot - 16]], '#fff', 6); line(c, [[x, foot - 18 - 176 * Math.max(0, t / 100)], [x, foot - 16]], PINK, 2.4); disc(c, x, foot - 15, 4.4, PINK); path(); c.strokeStyle = GLASS[2]; c.lineWidth = 2.4; c.stroke(); line(c, [[x - w - 4, top], [x + w + 4, top]], GLASS[0], 4); line(c, [[x - w + 5, top + 14], [x - w + 5, foot - 34]], 'rgba(255,255,255,.8)', 2.4);
    return [[x + 4, foot - 18 - 176 * Math.max(0, t / 100)], [x + 12, foot - 34]];
  }

  // ---------- the round views ----------
  function lens(c, x, y, r, to, inside) {
    if (to) { c.setLineDash([5, 5]); line(c, [[x, y], to], PINK, 1.6); c.setLineDash([]); }
    disc(c, x + 3, y + 5, r + 7, 'rgba(47,23,84,.25)'); disc(c, x, y, r + 7, lin(c, 0, y - r, 0, y + r, ['#8b5fc7', '#341a5e'])); c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); inside(); c.restore(); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.6; c.beginPath(); c.arc(x, y, r - 1, Math.PI * 1.05, Math.PI * 1.55); c.stroke();
  }
  // A scale close up. step: the value of a small line; big: every so many small lines there is a number; down: the numbers grow downwards
  function scale(c, x, y, r, v, step, big, down, n) { const px = r / (n || 7.5), size = r > 80 ? 17 : 15; for (let q = Math.ceil(v / step - 14); q <= v / step + 14; q++) { if (q < 0) continue; const d = (q - v / step) * px * (down ? 1 : -1), b = q % big === 0; if (Math.abs(d) > r) continue; line(c, [[x, y + d], [x + (b ? 20 : 11), y + d]], INK, b ? 2 : 1.2); if (b) text(c, String(Number((q * step).toFixed(3))), x + 25, y + d, size, INK, 'left'); } }
  function gauge(c, [x, y, r], v, to, unit) {   // the thermometer near the end of its red column: a small line is half a degree
    lens(c, x, y, r, to, () => { c.fillStyle = '#fbfaf3'; c.fillRect(x - r, y - r, 2 * r, 2 * r); box(c, x - 26, y - r, 24, 2 * r, 0, '#e2ebec'); c.fillStyle = PINK; c.fillRect(x - 18, y, 8, r); oval(c, x - 14, y, 4, 2, '#e2578f'); scale(c, x, y, r, v, 0.5, 2, false, 8); text(c, unit, x - r * 0.62, y - r * 0.2, 14, '#46606a'); });
  }
  function level(c, [x, y, r], v, to, fill, unit, down) {   // the edge of a liquid in a tube: a small line is 0.5 mL, or 1 mL in the cylinder
    lens(c, x, y, r, to, () => { c.fillStyle = '#fbfaf3'; c.fillRect(x - r, y - r, 2 * r, 2 * r); const L = x - 40, w = 40; c.fillStyle = fill; c.beginPath(); c.moveTo(L, y - 5); c.quadraticCurveTo(L + w / 2, y + 5, L + w, y - 5); c.lineTo(L + w, y + r); c.lineTo(L, y + r); c.fill(); line(c, [[L, y - r], [L, y + r]], GLASS[2], 3); line(c, [[L + w, y - r], [L + w, y + r]], GLASS[2], 3); scale(c, x + 4, y, r, v, down ? 0.5 : 1, down ? 2 : 5, down, down ? 7 : 8); line(c, [[x - 20, y], [x + 22, y]], PINK, 1.8); text(c, unit, x - 20, y - r * 0.5, 14, '#46606a'); });
  }
  const gases = s => (s.blank ? ['−', '+'] : ['H₂', K.LIQUIDS[s.liquid].gas === 'oxygen' ? 'O₂' : 'Cl₂']);   // blank: a puzzle does not say which gases they are
  function viewWater(c, g, s, to) { const f = 'rgba(150,206,222,.9)'; level(c, g.pair[0], K.hydrogen(s, s.time), to[0], f, gases(s)[0], true); level(c, g.pair[1], K.other(s, s.time), to[1], f, gases(s)[1], true); }
  function viewDistil(c, g, s, to) { gauge(c, g.pair[0], K.vapour(s, s.time), to[0], '°C'); level(c, g.pair[1], K.collected(s, s.time), to[1], 'rgba(176,214,228,.95)', 'mL', false); }
  function viewCrystal(c, g, s, time, to) {
    gauge(c, g.view, K.tubeT(s.time), to[0], '°C'); const [x, y, r] = g === TALL ? [318, 306, 56] : [530, 330, 66], made = K.crystals(s, s.time);
    lens(c, x, y, r, to[1], () => { c.fillStyle = '#cfe6f2'; c.fillRect(x - r, y - r, 2 * r, 2 * r); if (made > 0) { const n = Math.min(40, Math.ceil(5 + made * 9)); for (let i = 0; i < n; i++) { const q = SPOT[i], fall = i < 7 ? ((time * 0.12 + q.v) % 1) * 2 * r - r : r - 6 - (i / 40) * r * 1.1; flake(c, x + q.u * r * 0.85, y + fall, 13 + q.r * 8, q.p + (i < 7 ? time * 0.4 : 0), 0.95); } } });
  }

  /* ---------- pictures for setting up ---------- */
  const svg = (w, h, inside) => `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${inside}</svg>`;
  function ratio(left, a, b) {   // two beakers with their strengths
    const one = (x, fill, metal, v) => `<path d="M${x - 46} 44v78q0 10 10 10h72q10 0 10-10V44" class="bold"/><path d="M${x - 45} 66h90v56q0 9-9 9h-72q-9 0-9-9z" style="fill:${fill};stroke:none"/><rect x="${x - 9}" y="20" width="18" height="96" rx="2" fill="${METAL[metal][1]}"/><text x="${x}" y="14">${ION[metal]}</text><text x="${x}" y="156">${v} mol/L</text>`; return svg(330, 166, one(84, WET[left], left, a) + one(246, WET.copper, 'copper', b));
  }
  function ammeter(v) {   // 0 to 3 A, a small line is 0.1 A
    const X = 150, Y = 150, at = q => Math.PI * (1.1 + 0.8 * q / 3); let s = `<path class="bold" d="M${X + 120 * Math.cos(at(0))} ${Y + 120 * Math.sin(at(0))}A120 120 0 0 1 ${X + 120 * Math.cos(at(3))} ${Y + 120 * Math.sin(at(3))}"/>`;
    for (let i = 0; i <= 30; i++) { const a = at(i / 10), d = i % 10 ? (i % 5 ? 10 : 15) : 20; s += `<path d="M${(X + 120 * Math.cos(a)).toFixed(1)} ${(Y + 120 * Math.sin(a)).toFixed(1)}L${(X + (120 - d) * Math.cos(a)).toFixed(1)} ${(Y + (120 - d) * Math.sin(a)).toFixed(1)}" style="stroke-width:${i % 5 ? 1.2 : 2}"/>`; if (i % 5 === 0) s += `<text x="${(X + 86 * Math.cos(a)).toFixed(1)}" y="${(Y + 86 * Math.sin(a) + 6).toFixed(1)}">${i / 10}</text>`; }
    const a = at(v); return svg(300, 176, s + `<path d="M${X} ${Y}L${(X + 112 * Math.cos(a)).toFixed(1)} ${(Y + 112 * Math.sin(a)).toFixed(1)}" style="stroke:#c4126a;stroke-width:3"/><circle cx="${X}" cy="${Y}" r="7" fill="#c4126a"/><text class="unit" x="${X}" y="${Y - 26}">A</text>`);
  }
  function upside(v) {   // a tube that stands on its mouth: zero is at the closed top, a small line is 0.5 mL
    const lo = Math.floor(v) - 4, y = q => 14 + (q - lo) * 26; let s = `<rect x="78" y="0" width="56" height="250" fill="#ffffff"/><path d="M78 ${y(v) - 6}Q106 ${y(v) + 6} 134 ${y(v) - 6}V250H78z" style="fill:#a9d6de;stroke:none"/><path class="bold" d="M78 0V250M134 0V250"/><path d="M106 ${y(v)}H168" style="stroke:#c4126a;stroke-width:2.4"/>`;
    for (let i = lo * 2; i <= (lo + 9) * 2; i++) { const q = i / 2, b = i % 2 === 0; s += `<path d="M136 ${y(q)}h${b ? 24 : 13}"/>`; if (b) s += `<text x="186" y="${y(q) + 6}">${q}</text>`; } return svg(260, 250, s + '<text class="unit" x="232" y="26">mL</text>');
  }
  function thermometer(t) {   // upright, two lines to a degree
    const lo = Math.floor(t) - 4, y = v => 228 - (v - lo) * 24; let s = `<rect x="86" y="0" width="28" height="250" fill="#eef4f5"/><path d="M100 250V${y(t)}" style="stroke:#c4126a;stroke-width:8"/>`;
    for (let v = lo * 2; v <= (lo + 9) * 2; v++) { const q = v / 2, big = Number.isInteger(q); s += `<path d="M116 ${y(q)}h${big ? 22 : 12}"/>`; if (big) s += `<text x="158" y="${y(q) + 6}">${q}</text>`; } return svg(240, 250, s + '<text class="unit" x="210" y="22">°C</text>');
  }
  function heap(m) {   // some salt and 10 g of water
    let s = `<path d="M34 104q56 -${30 + m * 4} 112 0z" style="fill:#fff" class="bold"/><path class="bold" d="M22 106h136"/><text x="90" y="134">${m} g</text><path class="bold" d="M200 40v58q0 8 8 8h64q8 0 8-8V40"/><path d="M201 70h78v28q0 7-7 7h-64q-7 0-7-7z" style="fill:#bfe0ea;stroke:none"/><text x="240" y="134">10 g</text>`; for (let i = 0; i < 14; i++) { const q = SPOT[i]; s += `<rect x="${(88 + q.u * 34).toFixed(1)}" y="${(98 - q.v * (10 + m * 1.6)).toFixed(1)}" width="6" height="4" style="fill:#e4eef2;stroke:#8fb3c4;stroke-width:.8" transform="rotate(${(q.p * 57).toFixed(0)} ${(91 + q.u * 34).toFixed(1)} 90)"/>`; } return svg(310, 146, s);
  }

  const api = { TALL, WIDE, PINK, INK, METAL, room, clock, clockText, cellBench, viewCell, plateBench, viewPlate, waterBench, viewWater, distilBench, viewDistil, crystalBench, viewCrystal, ratio, ammeter, upside, thermometer, heap, line, disc, text };
  root.ElectroDraw = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
