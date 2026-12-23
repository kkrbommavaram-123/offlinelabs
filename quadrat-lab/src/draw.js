/* Quadrat pictures: the field from above with its two tapes, the square on the ground close up, the slips with the random numbers,
   the light meter and the pictures for setting up. Knows nothing about controls.
   Sizes are in scene units: 390 x 590 on a phone and 650 x 400 on a wide screen. */
(function (root) {
  const K = root.QuadratKernel || require('./kernel.js'), TAU = Math.PI * 2;
  const NUM = '"OL Barlow", "Segoe UI", Roboto, sans-serif';
  const TALL = { w: 390, h: 590, map: [40, 18, 200], near: [55, 278, 280], side: [318, 26], dial: [318, 172, 50] };
  const WIDE = { w: 650, h: 400, map: [40, 18, 230], near: [330, 58, 290], side: [84, 296], dial: [155, 362, 48] };
  const PINK = '#c4126a', INK = '#10282f';
  const COLOR = { A: '#ffffff', B: '#ffc928', C: '#7d6bff', D: '#1f8f3d' }, TINT = { A: '#7d8f96', B: '#b98300', C: '#5a3fd0', D: '#1f7d36' };

  // ---------- brush helpers ----------
  function lin(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; }
  function box(c, x, y, w, h, r, fill) { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
  function disc(c, x, y, r, fill) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function oval(c, x, y, a, b, fill, turn) { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, a, b, turn || 0, 0, TAU); c.fill(); }
  function line(c, pts, color, width) { c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.stroke(); }
  function text(c, s, x, y, size, color, align) { c.font = '600 ' + size + 'px ' + NUM; c.fillStyle = color; c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); }
  function blade(c, long, wide, turn, a, b) { c.save(); c.rotate(turn); c.fillStyle = lin(c, 0, 0, long, 0, [b, a]); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(long * 0.3, -wide * 1.3, long * 0.8, -wide, long, 0); c.bezierCurveTo(long * 0.8, wide, long * 0.3, wide * 1.3, 0, 0); c.fill(); c.restore(); }

  // ---------- one plant, seen from above; its middle is at 0, 0 and it is about 2 units wide ----------
  function plant(c, s) {
    const ring = (n, f, from = 0) => { for (let i = 0; i < n; i++) { c.save(); c.rotate(from + i * TAU / n); f(i); c.restore(); } };
    if (s !== 'D') ring(6, () => blade(c, 1.12, 0.17, 0.3, '#8fd05c', '#2f7a2f'));
    if (s === 'A') { ring(13, () => { oval(c, 0.5, 0, 0.34, 0.115, '#fff'); c.strokeStyle = 'rgba(90,120,140,.35)'; c.lineWidth = 0.03; c.stroke(); }); disc(c, 0, 0, 0.23, '#f3b61f'); disc(c, -0.05, -0.05, 0.13, '#ffd95a'); }
    if (s === 'B') { ring(16, () => oval(c, 0.5, 0, 0.26, 0.085, '#f5a800')); ring(14, () => oval(c, 0.36, 0, 0.25, 0.08, '#ffd02e'), 0.2); disc(c, 0, 0, 0.17, '#e08a00'); }
    if (s === 'C') { ring(5, () => { oval(c, 0.42, 0, 0.34, 0.27, '#6f5cf0'); oval(c, 0.5, 0, 0.18, 0.15, '#9a8bff'); }, 0.3); disc(c, 0, 0, 0.16, '#fff3a8'); disc(c, 0, 0, 0.07, '#d98a00'); }
    if (s === 'D') ring(3, () => { oval(c, 0.52, 0, 0.44, 0.36, '#1d7a35'); oval(c, 0.54, -0.02, 0.38, 0.3, '#46b04c'); line(c, [[0.42, -0.24], [0.68, 0], [0.42, 0.24]], 'rgba(235,255,225,.85)', 0.07); }, -Math.PI / 2);
  }
  // Plants are painted once for each size and then copied
  const stamps = {};
  function stamp(s, r) {
    const key = s + Math.round(r * 2);
    if (!stamps[key]) { const o = document.createElement('canvas'), q = Math.ceil(r * 2.6); o.width = o.height = q * 2; const c = o.getContext('2d'); c.translate(q, q); c.scale(r * 2, r * 2); oval(c, 0.06, 0.1, 1.0, 0.95, 'rgba(20,50,10,.2)'); plant(c, s); stamps[key] = o; }
    return stamps[key];
  }
  function put(c, s, x, y, r, turn) { const o = stamp(s, r); c.save(); c.translate(x, y); c.rotate(turn); c.drawImage(o, -o.width / 4, -o.height / 4, o.width / 2, o.height / 2); c.restore(); }

  // ---------- the background: meadow and map, painted again only when the field changes ----------
  function room(c, g, s) {
    const { w, h } = g, rnd = K.dice(5); c.clearRect(0, 0, w, h);
    c.fillStyle = lin(c, 0, 0, w * 0.4, h, ['#dff0cf', '#b9dd9f', '#8fc078']); c.fillRect(0, 0, w, h);
    for (let i = 0; i < 620; i++) { const x = rnd() * w, y = rnd() * h, a = rnd() * 9 + 4; c.strokeStyle = `rgba(${40 + rnd() * 50 | 0},${110 + rnd() * 50 | 0},40,.16)`; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + (rnd() - 0.5) * 6, y - a * 0.6, x + (rnd() - 0.5) * 10, y - a); c.stroke(); }
    map(c, g, s);
    ground(c, g);
  }
  function map(c, g, s) {
    const [x, y, a] = g.map, q = a / K.SIDE, rnd = K.dice(9), X = v => x + v * q, Y = v => y + a - v * q;
    box(c, x - 34, y - 12, a + 48, a + 48, 14, 'rgba(255,255,255,.93)');
    c.save(); c.beginPath(); c.rect(x, y, a, a); c.clip();
    c.fillStyle = lin(c, x, y, x + a, y + a, s.tall ? ['#7fae4e', '#5f9440'] : ['#a9d67f', '#8ec566']); c.fillRect(x, y, a, a);
    for (let i = 0; i < 70; i++) oval(c, x + rnd() * a, y + rnd() * a, 6 + rnd() * 17, 4 + rnd() * 9, i % 2 ? 'rgba(60,120,40,.09)' : 'rgba(255,255,180,.12)');
    if (s.kind === 'field') {
      if (s.tall) for (let i = 0; i < 900; i++) { const u = x + rnd() * a, v = y + rnd() * a; line(c, [[u, v], [u + rnd() * 3 - 1.5, v - 7]], i % 2 ? 'rgba(200,225,120,.6)' : 'rgba(40,90,30,.5)', 1); }
      else K.field(s).forEach(list => list.forEach(p => { c.fillStyle = COLOR[p.s]; c.fillRect(X(p.x) - 0.75, Y(p.y) - 0.75, 1.5, 1.5); }));
    } else {   // ground cover that thickens towards the light, and the crown of the tree over the start of the line
      for (let i = 0; i < 1500; i++) { const u = rnd() * K.SIDE, v = rnd() * K.SIDE; if (rnd() * 100 < K.cover(s, u)) disc(c, X(u), Y(v), 1.5, '#23813a'); }
      c.fillStyle = lin(c, x, 0, x + a * 0.62, 0, ['rgba(15,40,30,.62)', 'rgba(15,40,30,0)']); c.fillRect(x, y, a, a);
      for (let i = 0; i < 110; i++) { const t = rnd() * TAU, r = Math.sqrt(rnd()) * a * 0.33; oval(c, X(0) + Math.cos(t) * r, Y(10) + Math.sin(t) * r, 11, 8, `rgba(${30 + rnd() * 30 | 0},${88 + rnd() * 50 | 0},${36 + rnd() * 20 | 0},.62)`, t); }
      disc(c, X(0), Y(10), 7, '#7a4a22');
    }
    c.restore();
    if (s.kind === 'field') { box(c, x - 6, y - 4, 6, a + 8, 2, '#d9b98a'); }   // the path beside the field
    c.strokeStyle = 'rgba(16,40,47,.55)'; c.lineWidth = 1; c.strokeRect(x, y, a, a);
    // Two tapes: along the bottom and up the left side
    const tape = '#ffd95a'; box(c, x, y + a + 3, a, 5, 1, tape); if (s.kind === 'field') box(c, x - 12, y, 5, a, 1, tape);
    for (let i = 0; i <= K.SIDE; i++) { const big = i % 5 === 0; line(c, [[X(i), y + a + 3], [X(i), y + a + (big ? 9 : 6)]], INK, big ? 1.3 : 0.6); if (s.kind === 'field') line(c, [[x - 7, Y(i)], [x - (big ? 13 : 10), Y(i)]], INK, big ? 1.3 : 0.6); if (big) { text(c, String(i), X(i), y + a + 17, 12, INK); if (s.kind === 'field') text(c, String(i), x - 22, Y(i), 12, INK); } }
    text(c, s.kind === 'field' ? 'x (m)' : 'm', x + a / 2, y + a + 29, 12, '#46606a'); if (s.kind === 'field') text(c, 'y (m)', x - 16, Y(12.5), 11, '#46606a');
  }
  // Bare ground of the close-up; the plants are painted on top of it
  function ground(c, g) {
    const [x, y, a] = g.near, m = 26, rnd = K.dice(3);
    c.save(); c.beginPath(); c.roundRect(x - m, y - m, a + 2 * m, a + 2 * m, 16); c.clip();
    c.fillStyle = lin(c, x, y, x + a, y + a, ['#a5c66d', '#8bb558', '#9cbf66']); c.fillRect(x - m, y - m, a + 2 * m, a + 2 * m);
    for (let i = 0; i < 46; i++) oval(c, x - m + rnd() * (a + 2 * m), y - m + rnd() * (a + 2 * m), 8 + rnd() * 24, 6 + rnd() * 12, i % 3 ? 'rgba(80,130,50,.16)' : 'rgba(150,110,60,.2)', rnd() * 3);
    for (let i = 0; i < 700; i++) { const u = x - m + rnd() * (a + 2 * m), v = y - m + rnd() * (a + 2 * m), t = rnd() * TAU, l = 6 + rnd() * 11; c.strokeStyle = i % 3 ? `rgba(60,120,40,${0.18 + rnd() * 0.2})` : 'rgba(225,240,160,.35)'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(u, v); c.quadraticCurveTo(u + Math.cos(t) * l * 0.5 + 2, v + Math.sin(t) * l * 0.5, u + Math.cos(t) * l, v + Math.sin(t) * l); c.stroke(); }
    c.restore();
  }

  // ---------- what moves ----------
  function marks(c, g, s) {   // the squares on the map
    const [x, y, a] = g.map, q = a / K.SIDE, last = s.places.length - 1;
    const sq = (u, v, z, now) => { const d = z * q, X = x + u * q, Y = y + a - v * q - d; c.fillStyle = now ? 'rgba(196,18,106,.35)' : 'rgba(255,255,255,.6)'; c.fillRect(X, Y, d, d); c.strokeStyle = now ? PINK : INK; c.lineWidth = now ? 2.2 : 1; c.strokeRect(X, Y, d, d); };
    if (s.kind === 'line') { line(c, [[x, y + a / 2], [x + a, y + a / 2]], '#ffd95a', 3); s.seen.forEach(v => v !== s.x && sq(v, 9.5, 1)); if (s.x != null) sq(s.x, 9.5, 1, true); return; }
    s.places.forEach(([u, v], i) => i < last && sq(u, v, s.size));
    if (last >= 0) { const [u, v] = s.places[last], X = x + u * q, Y = y + a - v * q; c.setLineDash([3, 3]); line(c, [[X, y + a + 2], [X, Y]], PINK, 1.4); line(c, [[x - 6, Y], [X, Y]], PINK, 1.4); c.setLineDash([]); sq(u, v, s.size, true); }
  }
  function frame(c, g, parts) {
    const [x, y, a] = g.near, t = 9;
    if (parts) for (let i = 1; i < 5; i++) { const q = i * a / 5; line(c, [[x + q, y], [x + q, y + a]], 'rgba(20,30,30,.55)', 2.4); line(c, [[x, y + q], [x + a, y + q]], 'rgba(20,30,30,.55)', 2.4); line(c, [[x + q, y], [x + q, y + a]], '#fff', 1.1); line(c, [[x, y + q], [x + a, y + q]], '#fff', 1.1); }
    // The inner edge of the tube is the border of the square, so the tube is see-through: nothing under it is hidden.
    c.strokeStyle = 'rgba(255,255,255,.62)'; c.lineWidth = t; c.strokeRect(x - t / 2, y - t / 2, a + t, a + t);
    c.strokeStyle = PINK; c.lineWidth = 2; c.strokeRect(x, y, a, a);
    [[x, y], [x + a, y], [x, y + a], [x + a, y + a]].forEach(([u, v]) => { disc(c, u, v, 7.5, '#fff'); disc(c, u, v, 5, '#8fa4ab'); });
  }
  function near(c, g, s) {
    const [x, y, a] = g.near, m = 26, size = s.size, px = a / size, at = s.places[s.places.length - 1];
    c.save(); c.beginPath(); c.roundRect(x - m, y - m, a + 2 * m, a + 2 * m, 16); c.clip();
    if (s.kind === 'line' && s.x != null) {
      const k = K.covered(s, s.x), seed = s.seed * 31 + s.x, full = K.carpet(k, seed), q = a / 5, rnd = K.dice(seed + 9);
      c.fillStyle = 'rgba(122,84,48,.55)'; c.fillRect(x - m, y - m, a + 2 * m, a + 2 * m);
      for (let i = 0; i < 60; i++) oval(c, x - m + rnd() * (a + 2 * m), y - m + rnd() * (a + 2 * m), 7, 2.6, i % 2 ? 'rgba(196,140,70,.7)' : 'rgba(90,56,26,.6)', rnd() * 3);
      full.forEach((f, i) => leaves(c, x + (i % 5) * q, y + Math.floor(i / 5) * q, q, f, rnd));
      c.fillStyle = `rgba(10,30,30,${(0.42 * (1 - K.light(s.x) / K.SUN)).toFixed(3)})`; c.fillRect(x - m, y - m, a + 2 * m, a + 2 * m);
    } else if (s.kind === 'field' && at) {
      const r = Math.max(5.2, Math.min(15, 0.05 * px));
      K.inside(s, at[0], at[1], size, 0.12 * size).slice().sort((p, q) => p.r - q.r).forEach(p => put(c, p.s, x + (p.x - at[0]) * px, y + a - (p.y - at[1]) * px, r * (0.92 + 0.16 * p.r), p.r * TAU));
    }
    c.restore();
    if (s.kind === 'line' ? s.x != null : at) { frame(c, g, s.kind === 'line'); if (s.kind === 'field') text(c, size + ' m', x + a / 2, y + a + 18, 13, '#fff'); }
    else { c.setLineDash([10, 8]); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 3; c.strokeRect(x, y, a, a); c.setLineDash([]); }
  }
  // One small square of the ground: small leaves on about f of it, never past its own strings by much
  function leaves(c, x, y, q, f, rnd) {
    const n = 5, a = rnd() * 4, b = rnd() * 4, order = Array.from({ length: n * n }, (_, i) => ({ i, v: Math.hypot(i % n - a, Math.floor(i / n) - b) + rnd() * 1.4 })).sort((a, b) => a.v - b.v).slice(0, Math.round(f * n * n));
    order.forEach(({ i }) => { const u = x + (i % n + 0.5) * q / n, v = y + (Math.floor(i / n) + 0.5) * q / n; put(c, 'D', u, v, q / n * 0.6, rnd() * TAU); });
  }
  // Two slips of paper with the numbers that chance has drawn
  function slips(c, g, s) {
    const [x, y] = g.side, at = s.places[s.places.length - 1]; if (s.kind !== 'field') return;
    ['x', 'y'].forEach((n, i) => { const X = g === WIDE ? x + i * 100 : x, Y = g === WIDE ? y + 34 : y + 28 + i * 78; c.save(); c.translate(X, Y); c.rotate(i ? 0.05 : -0.05); box(c, -40, -26, 84, 58, 6, 'rgba(40,70,30,.25)'); box(c, -42, -30, 84, 58, 6, '#fffdf5'); c.strokeStyle = '#d8cfae'; c.lineWidth = 1; c.strokeRect(-37, -25, 74, 48); text(c, n, -22, 0, 18, '#46606a'); text(c, at ? String(at[i]) : '–', 12, 0, 27, PINK); c.restore(); });
  }
  // The light meter: 0 to 100 klx, a small line is 5 klx
  function dial(c, g, s) {
    const [x, y, r] = g.dial, v = s.x == null ? 0 : K.light(s.x), ang = q => Math.PI + (q / 100) * Math.PI; if (s.kind !== 'line') return;
    box(c, x - r - 12, y - r - 14, 2 * r + 24, r + 48, 12, 'rgba(20,50,20,.25)'); box(c, x - r - 14, y - r - 17, 2 * r + 28, r + 48, 12, '#17343c'); box(c, x - r - 8, y - r - 11, 2 * r + 16, r + 21, 7, '#fffdf5');
    for (let q = 0; q <= 100; q += 5) { const a = ang(q), big = q % 10 === 0, R = r - 1, l = big ? 9 : 6; line(c, [[x + Math.cos(a) * R, y + Math.sin(a) * R], [x + Math.cos(a) * (R - l), y + Math.sin(a) * (R - l)]], INK, big ? 1.6 : 1); if (q % 20 === 0) text(c, String(q), x + Math.cos(a) * (R - 18), y + Math.sin(a) * (R - 18) + (q % 100 ? 0 : -3), 11.5, INK); }
    const a = ang(v); line(c, [[x, y], [x + Math.cos(a) * (r - 4), y + Math.sin(a) * (r - 4)]], PINK, 1.8); disc(c, x, y, 4.5, PINK); text(c, 'klx', x, y + 20, 14, '#d9f2c4');
  }

  // ---------- pictures for setting up ----------
  const svg = (w, h, s) => `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${s}</svg>`, circle = (x, y, r, f, more = '') => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="${f}" ${more}/>`;
  function flower(x, y, s) {   // a plain drawing with a dark middle
    let out = ''; const n = { A: 9, B: 12, C: 5, D: 3 }[s], long = s === 'C' || s === 'D' ? 7 : 6.5, wide = { A: 2.6, B: 2.2, C: 5.2, D: 6 }[s];
    for (let i = 0; i < n; i++) out += `<ellipse cx="8" cy="0" rx="${long}" ry="${wide}" fill="${COLOR[s]}" stroke="${TINT[s]}" stroke-width=".8" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(i * 360 / n - 90).toFixed(0)})"/>`;
    return out + circle(x, y, 2.8, INK);
  }
  function edge(t, s) { const q = 210, o = 45; return svg(300, 300, `<rect x="0" y="0" width="300" height="300" rx="12" fill="#dcedc4"/><rect x="${o}" y="${o}" width="${q}" height="${q}" fill="rgba(255,255,255,.35)"/>` + t.list.map(([x, y]) => flower(o + x * q, o + y * q, s)).join('') + `<rect x="${o}" y="${o}" width="${q}" height="${q}" fill="none" stroke="${PINK}" stroke-width="2.4"/>`); }
  function boxes(list, s) { return svg(330, 140, list.map((v, i) => { const x = 8 + (i % 5) * 64, y = 8 + Math.floor(i / 5) * 64; return `<rect x="${x}" y="${y}" width="56" height="56" fill="#dcedc4" stroke="${INK}" stroke-width="1.5"/>` + (v ? flower(x + 18 + (i * 7) % 22, y + 19 + (i * 11) % 19, s) : ''); }).join('')); }
  function grid([k, seed]) { const q = 44, full = K.carpet(k, seed), rnd = K.dice(seed); return svg(240, 240, `<rect x="10" y="10" width="220" height="220" fill="#e4d3bb"/>` + full.map((f, i) => { let s = ''; const x = 10 + i % 5 * q, y = 10 + Math.floor(i / 5) * q; Array.from({ length: 16 }, (_, j) => ({ j, v: rnd() })).sort((a, b) => a.v - b.v).slice(0, Math.round(f * 16)).forEach(({ j }) => { s += circle(x + (j % 4 + 0.5) * 11, y + (Math.floor(j / 4) + 0.5) * 11, 5.6, '#46a04c'); }); return s; }).join('') + [0, 1, 2, 3, 4, 5].map(i => `<path class="bold" d="M${10 + i * q} 10V230M10 ${10 + i * q}H230"/>`).join('')); }

  const api = { TALL, WIDE, COLOR, TINT, PINK, INK, line, disc, text, room, marks, near, slips, dial, flower, svg, edge, boxes, grid };
  root.QuadratDraw = api;
})(window);
