/* Pictures for density and error bars: the wall with its border, three benches, and the windows with the scales that are read now.
   Knows nothing about controls. Sizes are in scene units: 390 x 500 on a phone and 650 x 460 on a wide screen. Every bench is a strip 390 wide. */
(function (root) {
  const K = root.DensityKernel || require('./kernel.js'), E = root.DensityPracticals || require('./practicals.js'), TAU = Math.PI * 2;
  const NUM = '"OL Barlow", "Segoe UI", Roboto, sans-serif';
  const TALL = { w: 390, h: 500, desk: 420, left: 0, view: [212, 50, 164, 200] }, WIDE = { w: 650, h: 460, desk: 380, left: 20, view: [410, 56, 210, 220] };   // view: the window
  const PINK = '#c4126a', INK = '#10282f', TEAL = '#0d5c6b', RULER = '#ffdf96', STEEL = ['#8fa3aa', '#f3f8f8', '#dbe6e8', '#8fa3aa'];
  const LIQUID = { alcohol: '#d6ecf5', oil: '#f2c02e', water: '#6cc3e8', brine: '#3f9fc4', glycerine: '#e8dcc0', secret: '#b06fd0' };
  // the front, the top and the side of a block
  const BLOCK = { wood: ['#d99a4e', '#f0c987', '#a8703a'], plastic: ['#e2476f', '#ff8fae', '#a8204a'], glass: ['#9fd8d3', '#d6f3ef', '#62aaa5'], aluminium: ['#c2ced2', '#eef4f5', '#8a9ba1'], iron: ['#66757c', '#94a4aa', '#3f4c52'], secret: ['#8b3fa8', '#c08ad6', '#5d2473'] };
  const BALL = { old: ['#e9efa0', '#a5ad45'], tennis: ['#f2ff7a', '#b4c81e'], rubber: ['#ff8a70', '#c2321c'], secret: ['#d9a5ee', '#7d349a'] };

  // ---------- brush helpers ----------
  function lin(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; }
  function box(c, x, y, w, h, r, fill) { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
  function disc(c, x, y, r, fill) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function line(c, pts, color, width, cap = 'round') { c.strokeStyle = color; c.lineWidth = width; c.lineCap = cap; c.lineJoin = 'round'; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.stroke(); }
  function dash(c, pts, color, width) { c.setLineDash([5, 5]); line(c, pts, color, width); c.setLineDash([]); }
  function area(c, pts, fill) { c.fillStyle = fill; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.closePath(); c.fill(); }
  function text(c, s, x, y, size, color, align) { c.font = '600 ' + size + 'px ' + NUM; c.fillStyle = color; c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); }
  const shade = (c, x, y, w) => { c.fillStyle = 'rgba(20,40,30,.25)'; c.beginPath(); c.ellipse(x, y, w, 7, 0, 0, TAU); c.fill(); };

  // ---------- room: painted once ----------
  function room(c, g) {
    const { w, h, desk: D } = g; c.clearRect(0, 0, w, h); c.fillStyle = lin(c, 0, 0, 0, D, ['#eaf6ec', '#d5ecd9', '#b7dabd']); c.fillRect(0, 0, w, D);
    // on the wall small crosses with a bar, like points on a graph, and along the top a border of folded paper boats
    for (let y = 66, i = 0; y < D; y += 44, i++) for (let x = i % 2 ? 26 : 52; x < w; x += 52) { line(c, [[x, y - 8], [x, y + 8]], 'rgba(20,100,70,.13)', 2); line(c, [[x - 4, y - 8], [x + 4, y - 8]], 'rgba(20,100,70,.13)', 2); line(c, [[x - 4, y + 8], [x + 4, y + 8]], 'rgba(20,100,70,.13)', 2); disc(c, x, y, 2.6, 'rgba(20,100,70,.16)'); }
    c.fillStyle = '#083f4b'; c.fillRect(0, 0, w, 32); c.fillStyle = '#1b8aa0'; c.fillRect(0, 22, w, 10);
    for (let x = 20, i = 0; x < w + 20; x += 42, i++) { const q = ['#ffc94a', '#ff7f9f', '#fff2cf'][i % 3]; area(c, [[x - 15, 17], [x + 15, 17], [x + 9, 26], [x - 9, 26]], q); area(c, [[x - 7, 17], [x, 5], [x + 7, 17]], q); line(c, [[x, 5], [x, 26]], 'rgba(8,63,75,.35)', 1); }
    c.fillStyle = PINK; c.fillRect(0, 32, w, 3); c.fillStyle = lin(c, 0, D - 30, 0, D, ['rgba(10,60,40,0)', 'rgba(10,60,40,.18)']); c.fillRect(0, D - 30, w, 30);
    c.fillStyle = lin(c, 0, D, 0, h, ['#a4522a', '#82391a', '#5c2410']); c.fillRect(0, D, w, h - D); c.fillStyle = '#e0a070'; c.fillRect(0, D, w, 2.5);
  }

  // ---------- the benches: B is where things stand ----------
  // The balance. Returns the height of its pan
  function balance(c, B, x, m) {
    shade(c, x, B + 2, 84); area(c, [[x - 66, B - 38], [x + 66, B - 38], [x + 78, B], [x - 78, B]], lin(c, 0, B - 38, 0, B, ['#33474f', '#1c2c33'])); box(c, x - 12, B - 46, 24, 9, 2, '#8fa3aa'); box(c, x - 62, B - 54, 124, 9, 4, lin(c, x - 62, 0, x + 62, 0, STEEL));
    box(c, x - 47, B - 33, 94, 27, 4, '#0c1a1f'); box(c, x - 44, B - 30, 88, 21, 3, '#d9f2c4'); text(c, m == null ? '– – –' : m.toFixed(1) + ' g', x, B - 19, 18, '#16302a'); return B - 54;
  }
  const BENCH = {
    liquid(c, B, s, quiet) {
      const x = 98, foot = balance(c, B, x, quiet ? null : K.mass(s)), Y = foot - 12, px = 2.35, at = V => Y - V * px, r = 24, col = LIQUID[s.mat]; box(c, x - 40, foot - 9, 80, 9, 3, '#7fb9c4');
      box(c, x - r, at(100) - 26, 2 * r, 100 * px + 26, 3, 'rgba(255,255,255,.45)'); if (s.V > 0) { c.save(); c.beginPath(); c.moveTo(x - r + 2, at(s.V) - 3); c.quadraticCurveTo(x, at(s.V) + 3, x + r - 2, at(s.V) - 3); c.lineTo(x + r - 2, Y); c.lineTo(x - r + 2, Y); c.closePath(); c.globalAlpha = 0.85; c.fillStyle = col; c.fill(); c.restore(); }
      c.strokeStyle = '#3d7f8c'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - r - 6, at(100) - 30); c.lineTo(x - r, at(100) - 24); c.lineTo(x - r, Y); c.lineTo(x + r, Y); c.lineTo(x + r, at(100) - 26); c.stroke();
      for (let v = 5; v <= 100; v += 5) { line(c, [[x + r - (v % 10 ? 8 : 14), at(v)], [x + r, at(v)]], INK, v % 10 ? 0.8 : 1.3, 'butt'); if (v % 20 === 0) text(c, v, x + r - 24, at(v), 11, INK); }
      return [x + r, at(s.V)];
    },
    solid(c, B, s, quiet) {
      const x = 98, foot = balance(c, B, x, quiet ? null : K.mass(s)), px = 15, w = s.l * px, h = s.h * px, d = s.b * px * 0.42, X = x - (w + d) / 2, Y = foot, [front, top, side] = BLOCK[s.mat];
      area(c, [[X, Y - h], [X + d, Y - h - d], [X + d + w, Y - h - d], [X + w, Y - h]], top); area(c, [[X + w, Y - h], [X + w + d, Y - h - d], [X + w + d, Y - d], [X + w, Y]], side); box(c, X, Y - h, w, h, 0, front); c.strokeStyle = 'rgba(16,40,47,.4)'; c.lineWidth = 1; c.strokeRect(X, Y - h, w, h);
      if (!quiet) { const arrow = (a, b, name, at) => { line(c, [a, b], PINK, 2); [a, b].forEach(q => disc(c, q[0], q[1], 2.6, PINK)); text(c, name, at[0], at[1], 16, PINK); }; arrow([X, Y - h - d - 9], [X + w, Y - h - d - 9], 'l', [X + w / 2, Y - h - d - 20]); arrow([X + w + 9, Y + 1], [X + w + d + 9, Y - d + 1], 'b', [X + w + d / 2 + 20, Y - d / 2 + 6]); arrow([X - 9, Y - h], [X - 9, Y], 'h', [X - 20, Y - h / 2]); }
      return null;
    },
    ball(c, B, s) {
      const px = 2.2, Y = B - 6, at = v => Y - v * px, x = 118, r = 9, q = where(s); shade(c, 118, B, 92); box(c, 20, B - 6, 190, 8, 2, '#5c7078');
      box(c, 28, at(150) - 4, 34, 150 * px + 4, 2, RULER); c.strokeStyle = 'rgba(94,44,18,.4)'; c.lineWidth = 1; c.strokeRect(28, at(150) - 4, 34, 150 * px + 4); for (let v = 0; v <= 150; v += 2) { const l = v % 10 ? 5 : 11; line(c, [[62 - l, at(v)], [62, at(v)]], INK, v % 10 ? 0.6 : 1.2, 'butt'); if (v % 20 === 0) text(c, v, 38, at(v) - (v ? 0 : 5), 11, INK); }
      dash(c, [[62, at(s.H)], [x + 26, at(s.H)]], INK, 1.2); text(c, 'H', x + 36, at(s.H), 15, INK); s.tops.slice(0, s.n).forEach((v, i) => { line(c, [[142 + i * 13, at(v)], [151 + i * 13, at(v)]], PINK, 3, 'butt'); });
      const [light, dark] = BALL[s.mat], g = c.createRadialGradient(x - 3, at(q) - r - 4, 1, x, at(q) - r, r + 1); g.addColorStop(0, light); g.addColorStop(1, dark); disc(c, x, at(q) - r, r, g);
      return null;
    }
  };
  // Where the lower side of the ball is now, in cm: it falls, bounces up to its top and is caught there
  function where(s) { if (s.phase !== 'go') return s.phase === 'done' ? 0 : s.H; const u = s.t / E.FALL - s.n, top = s.tops[s.n]; return u < 0.45 ? s.H * (1 - (u / 0.45) ** 2) : u < 0.8 ? top * (1 - ((0.8 - u) / 0.35) ** 2) : top; }

  // quiet: before the measuring begins, only the things themselves are shown, so that no scale can be mixed up with the one of the set-up
  function draw(c, g, s, quiet) {
    c.save(); c.translate(g.left, 0); const at = BENCH[s.kind](c, g.desk + 26, s, quiet); c.restore(); if (quiet) return; const [x, y, w, h] = g.view, V = { x, y, w, h };
    if (s.kind === 'solid') { const H = (h - 24) / 3; ['l', 'b', 'h'].forEach((k, i) => { const q = { x, y: y + i * (H + 12), w, h: H }; pane(c, q, () => across(c, q, s[k], k, BLOCK[s.mat][0])); }); return; }
    if (at) dash(c, [[x, y + h / 2], [at[0] + g.left, at[1]]], PINK, 1.6); pane(c, V, s.kind === 'liquid' ? () => curve(c, V, s.V, LIQUID[s.mat]) : () => board(c, V, s));
  }

  // ---------- the windows. V: where one stands ----------
  function pane(c, V, f) { box(c, V.x - 1, V.y + 3, V.w + 4, V.h + 4, 12, 'rgba(10,40,30,.25)'); box(c, V.x - 4, V.y - 4, V.w + 8, V.h + 8, 12, lin(c, 0, V.y, 0, V.y + V.h, ['#1b7384', '#083f4b'])); c.save(); c.beginPath(); c.roundRect(V.x, V.y, V.w, V.h, 8); c.clip(); f(); c.restore(); }
  // The surface of the liquid in the measuring cylinder, close up: a line for each mL
  function curve(c, V, v, color) {
    const px = V.h / 15, y = V.y + V.h * 0.52, at = q => y - (q - v) * px, l = V.x + 14, r = V.x + V.w - 14, m = (l + r) / 2; c.fillStyle = '#eef6f3'; c.fillRect(V.x, V.y, V.w, V.h); c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(l, V.y, r - l, V.h);
    if (v > 0) { c.fillStyle = color; c.globalAlpha = 0.8; c.beginPath(); c.moveTo(l, y - K.CURVE * px); c.bezierCurveTo(l + 14, y, m - 30, y, m, y); c.bezierCurveTo(m + 30, y, r - 14, y, r, y - K.CURVE * px); c.lineTo(r, V.y + V.h); c.lineTo(l, V.y + V.h); c.closePath(); c.fill(); c.globalAlpha = 1; line(c, Array.from({ length: 25 }, (_, i) => { const u = i / 12 - 1; return [m + u * (r - l) / 2, y - K.CURVE * px * u ** 4]; }), 'rgba(16,40,47,.55)', 1.4, 'butt'); }
    else box(c, l, at(0), r - l, V.h, 0, '#bcd8dc');
    [l, r].forEach(x => line(c, [[x, V.y], [x, V.y + V.h]], '#3d7f8c', 4, 'butt'));
    for (let q = Math.max(0, Math.ceil(v - 8)); q <= Math.min(100, v + 9); q++) { const Y = at(q); line(c, [[r - (q % 10 ? q % 5 ? 24 : 36 : 50), Y], [r, Y]], INK, q % 10 ? 1.1 : 2, 'butt'); if (q % 10 === 0 && Y > V.y + 9 && Y < V.y + V.h - 9) text(c, q, r - 66, Y, 19, INK); } text(c, 'mL', l + 18, V.y + 14, 14, '#46606a');
  }
  // The far end of the block on a ruler that begins at its near end
  function across(c, V, v, name, color) {
    const px = V.w * 0.36, x = V.x + V.w * 0.52, at = q => x + (q - v) * px, y = V.y + V.h * 0.42; c.fillStyle = '#eef6f3'; c.fillRect(V.x, V.y, V.w, V.h); c.fillStyle = color; c.fillRect(V.x, V.y, x - V.x, V.h * 0.42); c.fillStyle = '#fff2cf'; c.fillRect(V.x, y, V.w, V.h); line(c, [[V.x, y], [V.x + V.w, y]], 'rgba(94,44,18,.5)', 1, 'butt');
    for (let i = Math.max(0, Math.ceil((v - 1.6) * 10)); i <= (v + 1.6) * 10; i++) { const X = at(i / 10); line(c, [[X, y], [X, y + (i % 10 ? i % 5 ? 9 : 13 : 17)]], INK, i % 10 ? 1 : 2, 'butt'); if (i % 10 === 0 && X > V.x + 8 && X < V.x + V.w - 22) text(c, i / 10, X, V.y + V.h - 10, 16, INK); }
    line(c, [[x, V.y], [x, y + 4]], PINK, 2, 'butt'); text(c, name, V.x + V.w - 16, V.y + 13, 19, PINK); text(c, 'cm', V.x + V.w - 13, V.y + V.h - 9, 12, '#46606a');
  }
  // The board of the camera: the tops of the bounces so far
  function board(c, V, s) {
    c.fillStyle = '#10282f'; c.fillRect(V.x, V.y, V.w, V.h); const H = V.h / (K.DROPS + 1); text(c, 'H = ' + s.H + ' cm', V.x + V.w / 2, V.y + H * 0.55, 18, '#ffc94a');
    for (let i = 0; i < K.DROPS; i++) { const y = V.y + H * (i + 1.45); text(c, i + 1, V.x + V.w * 0.2, y, 15, '#8fb5bd'); text(c, i < s.n ? s.tops[i] + ' cm' : '–', V.x + V.w * 0.72, y, 21, '#d9f2c4', 'right'); }
  }

  // ---------- the picture for setting up ----------
  function schematic(kind, v, h) {
    let s = '';
    if (kind === 'curve') {   // the liquid in the cylinder; the lab reads it at the lowest point of its surface
      const px = 13, at = q => 100 - (q - v) * px; for (let q = Math.ceil(v - 8); q <= v + 8; q++) { const Y = at(q).toFixed(1); s += `<path ${q % 10 ? '' : 'class="bold" '}d="M230 ${Y}h-${q % 10 ? q % 5 ? 26 : 40 : 54}"/>`; if (q % 10 === 0 && at(q) > 12 && at(q) < 190) s += `<text x="158" y="${(at(q) + 7).toFixed(1)}" style="font-size:21px">${q}</text>`; }
      const up = 100 - K.CURVE * px; return `<svg viewBox="0 0 320 200" aria-hidden="true"><path d="M90 ${up}C104 100 130 100 160 100S216 100 230 ${up}V200H90z" style="fill:#8fd0ea;stroke:#2d6f86;stroke-width:1.6"/>${s}<path d="M90 0V200M230 0V200" style="stroke:#3d7f8c;stroke-width:5"/><text class="unit" x="270" y="106">mL</text></svg>`;
    }
    if (kind === 'ruler') {   // a block that does not lie at the zero of the ruler
      const px = 44, x0 = 14, at = q => x0 + q * px, a = h.at; for (let i = 0; i <= 69; i++) { const X = at(i / 10).toFixed(1); s += `<path ${i % 10 ? '' : 'class="bold" '}d="M${X} 90v${i % 10 ? i % 5 ? 13 : 20 : 28}"/>`; if (i % 10 === 0) s += `<text x="${X}" y="138" style="font-size:18px">${i / 10}</text>`; }
      return `<svg viewBox="0 0 332 160" aria-hidden="true"><rect x="0" y="90" width="332" height="62" fill="#ffdf96"/><rect x="${at(a).toFixed(1)}" y="34" width="${(v * px).toFixed(1)}" height="56" fill="#8b3fa8"/><path d="M${at(a).toFixed(1)} 34V96M${at(a + v).toFixed(1)} 34V96" style="stroke:#c4126a;stroke-width:2"/>${s}<text class="unit" x="312" y="82">cm</text></svg>`;
    }
    const list = h.first, px = 14, at = q => 100 - (q - 38) * px * 1.35; for (let q = 33; q <= 43; q++) s += `<path ${q % 5 ? '' : 'class="bold" '}d="M62 ${at(q)}h-${q % 5 ? 14 : 24}"/>` + (q % 5 ? '' : `<text x="22" y="${at(q) + 7}" style="font-size:18px">${q}</text>`);
    return `<svg viewBox="0 0 320 226" aria-hidden="true"><rect x="0" y="0" width="62" height="200" fill="#ffdf96"/>${s}${list.map((q, i) => `<circle cx="${98 + i * 46}" cy="${at(q)}" r="6" fill="#c4126a"/><path d="M${84 + i * 46} ${at(q)}h28" style="stroke:#c4126a;stroke-width:2.4"/><text x="${98 + i * 46}" y="220" style="font-size:19px">${q}</text>`).join('')}<text class="unit" x="30" y="220">cm</text></svg>`;
  }

  const api = { TALL, WIDE, PINK, INK, TEAL, BENCH, room, draw, schematic, where, line, disc, text };
  root.DensityDraw = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
