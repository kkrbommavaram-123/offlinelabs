/* Pictures for magnets and electromagnetism: the wall with its garland, eight benches and the scale close up.
   Knows nothing about controls. Sizes are in scene units: 390 x 500 on a phone and 650 x 460 on a wide screen.
   The paper, the card with the cable and the long coil are seen from above and use the whole picture. The other benches are drawn in a strip
   390 wide, and the round view is above it on the right, or beside it on a wide screen. */
(function (root) {
  const K = root.MagnetKernel || require('./kernel.js'), TAU = Math.PI * 2, RAD = K.RAD;
  const NUM = '"OL Barlow", "Segoe UI", Roboto, sans-serif';
  const TALL = { w: 390, h: 500, desk: 424, left: 0, view: [292, 124, 80], paper: [195, 264, 18], dots: [195, 330, 30], card: [140, 340, 8.4], coil: [195, 262, 1] };
  const WIDE = { w: 650, h: 460, desk: 384, left: 14, view: [530, 190, 100], paper: [325, 232, 20], dots: [325, 340, 36], card: [214, 232, 12], coil: [325, 238, 1.2] };
  const PINK = '#c4126a', INK = '#10282f', TEAL = '#0d5c6b', NORTH = '#c62f2f', SOUTH = '#2f62b5', STEEL = ['#5c7078', '#eef5f6', '#41535a'], COPPER = ['#8a4018', '#f0a878', '#a4522a'];

  // ---------- brush helpers ----------
  function lin(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; }
  function box(c, x, y, w, h, r, fill) { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
  function disc(c, x, y, r, fill) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function ring(c, x, y, r, color, width) { c.strokeStyle = color; c.lineWidth = width; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); }
  function oval(c, x, y, a, b, fill) { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, TAU); c.fill(); }
  function line(c, pts, color, width) { c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.stroke(); }
  function area(c, pts, fill) { c.fillStyle = fill; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.closePath(); c.fill(); }
  function text(c, s, x, y, size, color, align) { c.font = '600 ' + size + 'px ' + NUM; c.fillStyle = color; c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); }
  function arrow(c, x, y, a, len, color, width = 3) { c.save(); c.translate(x, y); c.rotate(a); line(c, [[-len / 2, 0], [len / 2, 0]], color, width); line(c, [[len / 2 - 6, -5], [len / 2, 0], [len / 2 - 6, 5]], color, width); c.restore(); }
  const metal = (c, x, y, w, h, r = 3) => box(c, x, y, w, h, r, lin(c, x, 0, x + w, 0, STEEL)), shade = (c, x, y, w) => oval(c, x, y, w, 8, 'rgba(60,25,5,.28)');
  const minus = s => String(s).replace('-', '−'), clamp = K.clamp;

  // ---------- room: painted once ----------
  function room(c, g) {
    const { w, h, desk: D } = g; c.clearRect(0, 0, w, h); c.fillStyle = lin(c, 0, 0, 0, D, ['#fdeedb', '#fbe3c6', '#f3cfa6']); c.fillRect(0, 0, w, D);
    for (let y = 62; y < D; y += 46) for (let x = (Math.round((y - 62) / 46) % 2) * 28 + 14; x < w; x += 56) for (let i = 0; i < 4; i++) { const a = i * TAU / 4; oval(c, x + Math.cos(a) * 4, y + Math.sin(a) * 4, 2.6, 2.6, 'rgba(196,18,106,.09)'); }
    // a garland of leaves and marigolds
    line(c, [[0, 7], [w, 7]], '#4f6d2c', 2); for (let x = 9; x < w; x += 18) { const q = Math.round((x - 9) / 18); if (q % 3 === 1) { disc(c, x, 13, 8, '#f28a1b'); disc(c, x, 13, 5.4, '#ffc94a'); disc(c, x, 13, 2.2, '#f28a1b'); } else area(c, [[x - 5, 7], [x + 5, 7], [x + 3.4, 20], [x, 29], [x - 3.4, 20]], q % 2 ? '#5f8a34' : '#7aa544'); }
    c.fillStyle = lin(c, 0, D - 34, 0, D, ['rgba(120,60,10,0)', 'rgba(120,60,10,.2)']); c.fillRect(0, D - 34, w, 34);
    c.fillStyle = lin(c, 0, D, 0, h, ['#1f7684', '#12596a', '#0a3b48']); c.fillRect(0, D, w, h - D); c.fillStyle = '#5fb0ba'; c.fillRect(0, D, w, 2.5); for (let x = 12; x < w; x += 24) disc(c, x, h - 9, 2, 'rgba(255,255,255,.2)');
  }

  // ---------- things used on several benches ----------
  // The top of the desk, for the benches that are seen from above
  function table(c, g) { c.fillStyle = lin(c, 0, 0, g.w, g.h, ['#12596a', '#1f7684', '#0f4f5e']); c.fillRect(0, 0, g.w, g.h); }
  // A compass with its needle at the angle a, in degrees against the clock from the right. The red half is the north end.
  function compass(c, x, y, r, a, clear) {
    disc(c, x + 1.5, y + 2.5, r, 'rgba(20,20,20,.25)'); disc(c, x, y, r, clear ? 'rgba(255,253,245,.6)' : '#fffdf5'); ring(c, x, y, r - 1, '#b07a1e', 2.2); for (let i = 0; i < 12; i++) line(c, [[x + Math.cos(i * TAU / 12) * (r - 3), y + Math.sin(i * TAU / 12) * (r - 3)], [x + Math.cos(i * TAU / 12) * (r - 5), y + Math.sin(i * TAU / 12) * (r - 5)]], INK, 0.8);
    c.save(); c.translate(x, y); c.rotate(-a * RAD); const n = r - 3.5, w = Math.max(2.4, r * 0.2); area(c, [[0, -w], [n, 0], [0, w]], NORTH); area(c, [[0, -w], [-n, 0], [0, w]], '#34474e'); c.restore(); disc(c, x, y, 1.7, '#ffd46b');
  }
  // A bar magnet. left: +1 when its left end is north. names: what stands on the two ends
  function bar(c, x, y, w, h, left, names) {
    const plain = !!names, [a, b] = names || (left > 0 ? ['N', 'S'] : ['S', 'N']), col = s => (plain ? '#77858b' : s === 'N' ? NORTH : SOUTH); box(c, x + 2, y + 4, w, h, 3, 'rgba(20,20,20,.25)'); box(c, x, y, w / 2 + 1, h, 3, col(a)); box(c, x + w / 2, y, w / 2, h, 3, plain ? '#8b989d' : col(b)); box(c, x, y, w, h * 0.3, 3, 'rgba(255,255,255,.22)');
    const q = Math.min(17, h * 0.72); text(c, a, x + q * 0.8, y + h / 2 + 1, q, '#fff'); text(c, b, x + w - q * 0.8, y + h / 2 + 1, q, '#fff');
  }
  function plate(c, x, y, w, words) { box(c, x - w / 2, y, w, 26, 7, '#083f4b'); box(c, x - w / 2 + 5, y + 4, w - 10, 18, 4, '#d9f2c4'); text(c, words, x, y + 13.5, 15, '#16302a'); }
  // A meter with a needle; its scale goes from low to top. mark: a second pointer that stays at the greatest swing
  function dial(c, x, y, r, v, low, top, unit, mark) {
    disc(c, x + 2, y + 4, r + 6, 'rgba(60,25,5,.25)'); disc(c, x, y, r + 6, lin(c, 0, y - r, 0, y + r, ['#1b7384', '#083f4b'])); disc(c, x, y, r, '#fffdf5'); const at = (q, R) => { const a = (-120 + 240 * (clamp(q, low, top) - low) / (top - low)) * RAD; return [x + Math.sin(a) * R, y - Math.cos(a) * R]; };
    for (let i = 0; i <= 10; i++) line(c, [at(low + i * (top - low) / 10, r - 3), at(low + i * (top - low) / 10, r - (i % 5 ? 7 : 11))], INK, i % 5 ? 0.9 : 1.6); if (mark != null) line(c, [at(mark, r * 0.35), at(mark, r - 5)], '#e08a1e', 2.4); line(c, [[x, y], at(v, r - 7)], PINK, 2.4); disc(c, x, y, 3.6, INK); text(c, unit, x, y + r * 0.58, 14, INK);
  }
  function supply(c, x, y, words, on) { shade(c, x + 52, y + 68, 56); box(c, x, y, 104, 66, 8, '#33474f'); box(c, x + 5, y + 5, 94, 56, 5, '#4d646d'); plate(c, x + 52, y + 9, 84, words); disc(c, x + 22, y + 49, 6, PINK); disc(c, x + 82, y + 49, 6, INK); disc(c, x + 52, y + 49, 4, on ? '#ffd46b' : '#253238'); }
  // Turns of copper wire round something that lies from left to right. way: which way the current runs at the front
  function winding(c, x, y, w, h, n, front) { for (let i = 0; i < n; i++) { const X = x + (i + 0.5) * w / n, q = w / n; if (front) line(c, [[X - q * 0.22, y + h], [X + q * 0.22, y]], '#7a3512', q * 0.62), line(c, [[X - q * 0.22, y + h], [X + q * 0.22, y]], '#e08a52', q * 0.36); else line(c, [[X + q * 0.22, y], [X + q * 0.78, y + h]], '#8a4a24', q * 0.5); } }

  // ---------- the benches: each returns the place that the round view shows, or null ----------
  // F: the height of the desk where things stand. s: the bench. look: what the eye sees a little later than the laws say
  const BENCH = {
    paper(c, g, F, s) {
      const [X, Y, px] = s.dots ? g.dots : g.paper, at = (x, y) => [X + x * px, Y - y * px]; table(c, g); box(c, 8, 34, g.w - 12, g.h - 42, 3, 'rgba(0,0,0,.25)'); box(c, 6, 32, g.w - 12, g.h - 42, 3, '#fffefa'); c.save(); c.beginPath(); c.rect(6, 32, g.w - 12, g.h - 42); c.clip();
      for (let i = -20; i <= 20; i++) { line(c, [at(i, -14), at(i, 14)], i % 5 ? 'rgba(13,92,107,.1)' : 'rgba(13,92,107,.24)', 1); line(c, [at(-20, i), at(20, i)], i % 5 ? 'rgba(13,92,107,.1)' : 'rgba(13,92,107,.24)', 1); }
      const half = [(g.w / 2 - 8) / px, (g.h / 2 - 20) / px]; s.lines.forEach(([x, y]) => { const p = K.trace(s, x, y, ...half); if (p.length < 4) return; line(c, p.map(q => at(...q)), TEAL, 2); [0.3, 0.7].forEach(f => { const i = Math.floor(p.length * f), q = p[i], n = p[Math.min(p.length - 1, i + 1)]; arrow(c, ...at(...q), Math.atan2(q[1] - n[1], n[0] - q[0]), 1, TEAL, 2); }); });
      K.bars(s).forEach(b => { const [x, y] = at(b.x - b.half, K.THICK); bar(c, x, y, 2 * b.half * px, 2 * K.THICK * px, b.left, s.plain ? ['A', 'B'] : null); });
      if (s.dots) { s.dots.slice(1).forEach((d, i) => line(c, [at(...s.dots[i]), at(...d)], 'rgba(196,18,106,.35)', 1.4)); if (!s.still) { const m = K.middle(s); compass(c, ...at(...m), K.NEEDLE / 2 * px + 4, s.turn + K.off(s), true); } s.dots.forEach((d, i) => { disc(c, ...at(...d), i ? 3 : 4, PINK); }); if (s.dots.length === 1) ring(c, ...at(...s.dots[0]), 8, PINK, 1.6); }
      else compass(c, ...at(s.x, s.y), 21, K.points(s, s.x, s.y)); c.restore(); return null;
    },
    wire(c, g, F, s) {
      const [X, Y, px] = g.card, R = 13.6 * px; table(c, g); box(c, X - R - 6, Y - R - 2, 2 * R + 16, 2 * R + 16, 6, 'rgba(0,0,0,.25)'); box(c, X - R - 8, Y - R - 6, 2 * R + 16, 2 * R + 16, 6, '#fffefa');
      [4, 8, 12].forEach(r => ring(c, X, Y, r * px, 'rgba(13,92,107,.2)', 1)); line(c, [[X, Y - R], [X, Y + R]], 'rgba(13,92,107,.25)', 1);
      const on = s.I > 0, up = s.way !== 'down'; disc(c, X, Y, 17, lin(c, X - 17, Y - 17, X + 17, Y + 17, ['#f0a878', '#a4522a'])); if (on) { if (up) { disc(c, X, Y, 5, INK); } else { line(c, [[X - 7, Y - 7], [X + 7, Y + 7]], INK, 4); line(c, [[X + 7, Y - 7], [X - 7, Y + 7]], INK, 4); } }
      for (let i = 0; i < (s.alone ? 1 : 8); i++) { const a = i * TAU / 8, x = Math.sin(a) * s.far, y = Math.cos(a) * s.far, big = s.far < 6 ? 12 : 17; compass(c, X + x * px, Y - y * px, s.alone ? 20 : big, 90 - K.needle(s, x, y)); }
      const nx = g === TALL ? 42 : X + R - 22, ny = g === TALL ? 84 : Y - R + 34; box(c, nx - 17, ny - 34, 34, 60, 8, '#083f4b'); arrow(c, nx, ny + 6, -Math.PI / 2, 26, '#ffd46b', 3); text(c, 'N', nx, ny - 20, 17, '#fff'); plate(c, g === TALL ? 128 : 530, g === TALL ? 62 : 330, 92, 'I = ' + s.I + ' A');
      return [X, Y - s.far * px - (s.alone ? 20 : 12)];
    },
    coil(c, g, F, s) {
      const [X, Y, z] = g.coil, w = 100 * z, h = 30 * z, on = s.I > 0, up = s.way !== 'down', L = K.COIL.long / 2 / w; table(c, g); box(c, 8, 34, g.w - 12, g.h - 42, 3, 'rgba(0,0,0,.25)'); box(c, 6, 32, g.w - 12, g.h - 42, 3, '#fffefa'); c.save(); c.beginPath(); c.rect(6, 32, g.w - 12, g.h - 42); c.clip();
      if (on) [1, -1].forEach(q => [[80, 14], [118, 40]].forEach(([v, d]) => { const p = [], S = Math.sin(v * RAD) * d * z; let a = w + Math.cos(v * RAD) * d * z, b = -q * S; for (let k = 0; k < 900; k++) { const t = K.coilField({ way: 'up' }, a * L, -b * L); p.push([X + a, Y + b]); a -= Math.cos(t * RAD) * 2; b += Math.sin(t * RAD) * 2; if (a < 0 && Math.abs(b) < S) break; if (Math.abs(a) > g.w || Math.abs(b) > g.h) break; } line(c, p, TEAL, 2); const n = Math.floor(p.length * 0.78), e = p[n], f = p[n + 1]; if (f) arrow(c, e[0], e[1], Math.atan2(f[1] - e[1], f[0] - e[0]) + (up ? Math.PI : 0), 1, TEAL, 2); }));
      winding(c, X - w, Y - h, 2 * w, 2 * h, s.N / 25 + 4, false); if (on) [-0.45, 0, 0.45].forEach(q => { line(c, [[X - w, Y + q * h], [X + w, Y + q * h]], TEAL, 2); }); winding(c, X - w, Y - h, 2 * w, 2 * h, s.N / 25 + 4, true);
      if (on) { [-0.62, 0, 0.62].forEach(q => arrow(c, X + q * w, Y + h + 12, up ? -Math.PI / 2 : Math.PI / 2, 18, '#e08a1e', 3)); [[-1, up ? 'N' : 'S'], [1, up ? 'S' : 'N']].forEach(([q, n]) => { disc(c, X + q * (w + 15), Y, 12, n === 'N' ? NORTH : SOUTH); text(c, n, X + q * (w + 15), Y + 1, 16, '#fff'); }); }
      [[0, -88], [0, 88], [-104, -62], [104, -62], [-104, 62], [104, 62], [-150, 0], [150, 0]].forEach(([x, y]) => { const a = x * z, b = y * z; compass(c, X + a, Y + b, 16, on ? K.coilField(s, a * L, -b * L) : 90); }); c.restore(); plate(c, g.w / 2, 40, 150, 'I = ' + s.I + ' A, N = ' + s.N); return null;
    },
    pull(c, g, F, s) {
      const x = 118, y = F - 268, on = s.phase !== 'ready', F1 = K.pulled(s), off = on && K.loose(s), drop = off ? 16 : 0; metal(c, 26, y - 14, 11, F - y + 10); box(c, 4, F - 6, 92, 10, 3, '#33474f'); metal(c, 26, y - 12, x + 2, 11);
      box(c, x - 11, y - 4, 22, 104, 2, s.core === 'none' ? '#e8dcc4' : lin(c, x - 11, 0, x + 11, 0, STEEL)); const n = s.N / 40; for (let i = 0; i < n; i++) { const Y = y + 8 + i * 76 / n; line(c, [[x - 25, Y + 3], [x + 25, Y]], '#7a3512', 60 / n); line(c, [[x - 25, Y + 3], [x + 25, Y]], '#e08a52', 34 / n); }
      line(c, [[x + 25, y + 10], [x + 168, y + 10], [x + 168, F - 24]], PINK, 3); line(c, [[x + 25, y + 82], [x + 50, y + 90], [x + 118, F + 6], [x + 228, F + 6], [x + 228, F - 24]], INK, 3); supply(c, 264, F - 72, s.I + ' A', true); text(c, 'N = ' + s.N, x + 34, y + 46, 15, INK, 'left');
      box(c, x - 30, y + 100, 60, 3, 1, '#f3e3b4'); box(c, x - 34, y + 103 + drop, 68, 11, 2, lin(c, 0, y + 103 + drop, 0, y + 114 + drop, STEEL)); ring(c, x, y + 121 + drop, 6, '#41535a', 3); line(c, [[x, y + 127 + drop], [x, y + 138]], '#41535a', 2);
      dial(c, x, y + 180, 36, off ? 0 : F1, 0, 10, 'N', on ? F1 : null); line(c, [[x, y + 222], [x, F - 16]], '#41535a', 2); box(c, x - 26, F - 22, 52, 24, 5, '#7a4320'); disc(c, x, F - 14, 8, '#b9703a'); return [x + 30, y + 160];
    },
    force(c, g, F, s) {
      const x = 130, up = s.way !== 'down', y = F - 112, w = 22 + s.L * 6; shade(c, x, F + 2, 92); area(c, [[x - 78, F - 34], [x + 78, F - 34], [x + 92, F], [x - 92, F]], '#dfe7e8'); box(c, x - 70, F - 42, 140, 9, 3, '#8fa3aa'); plate(c, x, F - 31, 112, minus(K.push(s).toFixed(2)) + ' g');
      box(c, x - w, F - 54, 2 * w, 12, 2, '#41535a'); const M = s.B <= 40 ? 1 : s.B <= 80 ? 2 : 3; box(c, x - w, y - 4, 2 * w, 62, 3, NORTH); text(c, 'N', x - w + 14, y + 44, 17, '#fff'); for (let i = 1; i < M; i++) line(c, [[x - w + 2 * w * i / M, y - 2], [x - w + 2 * w * i / M, y + 56]], 'rgba(255,255,255,.35)', 1.4);
      [[14], [252]].forEach(([q]) => { metal(c, q - 4, y - 24, 9, F - y + 22); box(c, q - 16, F - 5, 34, 8, 3, '#33474f'); }); line(c, [[14, y + 10], [252, y + 10]], '#7a3512', 8); line(c, [[14, y + 10], [252, y + 10]], '#f0a878', 4); const lift = K.push(s) >= 0; if (s.I) { arrow(c, 42, y - 8, up ? 0 : Math.PI, 32, '#e08a1e', 3); arrow(c, x, y - 34, lift ? -Math.PI / 2 : Math.PI / 2, 34, TEAL, 5); text(c, 'F', x + 16, y - 36, 17, TEAL); text(c, 'I', 42, y - 24, 17, '#b36b00'); }
      box(c, x - w - 7, y - 10, 2 * w + 14, 12, 3, 'rgba(47,98,181,.95)'); text(c, 'S', x + w - 6, y - 4, 12, '#fff'); line(c, [[252, y + 10], [286, y + 30], [286, F - 24]], PINK, 3); line(c, [[14, y + 10], [6, F - 90], [6, F + 10], [346, F + 10], [346, F - 24]], INK, 3); supply(c, 264, F - 72, s.I + ' A', s.I > 0); return [x + 50, F - 18];
    },
    push(c, g, F, s) {
      const X = 178, y = F - 96, px = 7.2, at = q => X + q * px, m = K.place(s), n = s.N / 40 + 3; if (s.phase === 'paused' || s.phase === 'stopped' || s.phase === 'running' || s.phase === 'ready') { box(c, 6, y + 14, 366, 7, 3, '#b9703a'); [[20], [350]].forEach(([q]) => box(c, q, y + 20, 8, F - y - 18, 2, '#7a4320')); }
      const w = 13; [-1, 1].forEach(q => metal(c, X + q * 24 - 4, y + 20, 8, F - y - 18)); for (let i = 0; i < n; i++) { const q = X - w + (i + 0.5) * 2 * w / n; c.strokeStyle = '#8a4a24'; c.lineWidth = 2; c.beginPath(); c.ellipse(q, y, 7, 27, 0, Math.PI * 0.5, Math.PI * 1.5); c.stroke(); }
      bar(c, at(m) - 5 * px, y - 8, 10 * px, 17, s.lead === 'N' ? -1 : 1); if (s.phase === 'running') arrow(c, at(m), y - 19, 0, 26, '#e08a1e', 3);
      for (let i = 0; i < n; i++) { const q = X - w + (i + 0.5) * 2 * w / n; c.strokeStyle = i % 2 ? '#f0a878' : '#c96f3c'; c.lineWidth = Math.max(1.6, 26 / n); c.beginPath(); c.ellipse(q, y, 7, 27, 0, -Math.PI * 0.5, Math.PI * 0.5); c.stroke(); }
      // the voltage in time, as a pen would draw it
      const bx = 14, by = 46, bw = 174, bh = 92, end = 2 * K.FAR / (100 * s.v), top = 0.7; box(c, bx - 6, by - 6, bw + 12, bh + 12, 8, '#083f4b'); box(c, bx, by, bw, bh, 4, '#eef6f3'); line(c, [[bx, by + bh / 2], [bx + bw, by + bh / 2]], 'rgba(13,92,107,.4)', 1.2); text(c, 'V', bx + 11, by + 13, 14, '#46606a'); text(c, 't', bx + bw - 9, by + bh / 2 + 11, 14, '#46606a'); const p = []; for (let i = 0; i <= 120; i++) { const t = i / 120 * end; if (t > s.time) break; p.push([bx + bw * i / 120, by + bh / 2 - K.emfAt(s, K.place({ ...s, time: t })) / top * bh / 2]); } if (p.length > 1) line(c, p, PINK, 2.4);
      const d = 92, e = F - 190; line(c, [[X - 10, y - 26], [X - 10, y - 40], [d + 40, e + 20]], PINK, 3); line(c, [[X + 12, y - 26], [X + 12, y - 48], [d + 42, e]], INK, 3); dial(c, d, e, 38, s.zero + K.emf(s), -0.8, 0.8, 'V', s.time > 0 ? s.zero + K.peak(s) : null); return [d + 40, e - 20];
    },
    choke(c, g, F, s) {
      const x = 206, y = F - 40, slide = { in: 0, half: 58, out: 128 }[s.inside], ac = s.supply === 'ac'; supply(c, 8, F - 72, s.V + ' V', true); box(c, 20, F - 96, 80, 24, 6, ac ? '#e08a1e' : TEAL); text(c, ac ? '∿ ' + s.f + ' Hz' : '⎓', 60, F - 84, 16, '#fff'); shade(c, x + 40, F + 2, 92);
      box(c, x - 34, F - 10, 148, 11, 3, '#7a4320'); box(c, x - 30 + slide, y - 11, 140, 22, 3, lin(c, 0, y - 11, 0, y + 11, STEEL)); box(c, x - 28, y - 27, 8, 50, 2, '#33474f'); box(c, x + 100, y - 27, 8, 50, 2, '#33474f'); winding(c, x - 20, y - 24, 120, 46, 16, true); if (slide < 128) box(c, x - 30 + slide, y - 11, 10, 22, 2, '#dfe9ea');
      const e = F - 190; line(c, [[30, F - 24], [2, F - 40], [2, e], [22, e + 10]], PINK, 3); line(c, [[100, e + 14], [150, e + 30], [150, y - 40], [x - 18, y - 24]], PINK, 3); line(c, [[90, F - 24], [140, F + 8], [x + 108, F + 8], [x + 100, y + 22]], INK, 3); dial(c, 62, e, 40, K.current(s), 0, 1.5, 'A'); return [102, e - 14];
    },
    scope(c, g, F, s, look) {
      const x = 128, y = F - 214, q = K.below(s), a = look.leaf * RAD, Y = y + 78; shade(c, x, F + 2, 62); disc(c, x, Y + 74, 66, 'rgba(255,255,255,.45)'); ring(c, x, Y + 74, 66, '#6f929d', 3); box(c, x - 22, Y - 14, 44, 30, 3, 'rgba(255,255,255,.7)'); box(c, x - 24, Y - 16, 48, 16, 4, '#a4683a'); box(c, x - 40, F - 12, 80, 14, 4, '#7a4320');
      for (let i = 0; i <= 8; i++) { const v = i * 10 * RAD, r = 56, m = i % 2 ? 4 : 8; line(c, [[x + 3 + Math.sin(v) * r, Y + 44 + Math.cos(v) * r], [x + 3 + Math.sin(v) * (r + m), Y + 44 + Math.cos(v) * (r + m)]], INK, 1.2); if (i % 2 === 0) text(c, String(i * 10), x + 3 + Math.sin(v) * (r + 17), Y + 44 + Math.cos(v) * (r + 17), 11, INK); }
      metal(c, x - 3, y, 6, 174, 2); oval(c, x, y, 38, 8, '#c4962c'); oval(c, x, y - 2, 36, 6, '#ffe08a'); line(c, [[x + 3, Y + 44], [x + 3 + Math.sin(a) * 52, Y + 44 + Math.cos(a) * 52]], '#8a6410', 5); line(c, [[x + 3, Y + 44], [x + 3 + Math.sin(a) * 52, Y + 44 + Math.cos(a) * 52]], '#ffd046', 3);
      const near = look.near, b = K.body(s), steps = (v, X, Z) => { for (let i = 0; i < 3; i++) text(c, v > 0 ? '+' : '−', X + i * 20, Z - i * 12.5, 18, v > 0 ? NORTH : SOUTH); }, bx = x + 200 - 150 * near, by = y - 74 + 40 * near, sign = (v, X, Z, n) => { for (let i = 0; i < n; i++) text(c, v > 0 ? '+' : '−', X[0] + i * X[1], Z, 17, v > 0 ? NORTH : SOUTH); };
      if (s.ball) { line(c, [[bx + 8, by - 8], [bx + 96, by - 62]], '#e2f6f3', 9); line(c, [[bx + 8, by - 8], [bx + 96, by - 62]], '#93c6c0', 5); disc(c, bx, by, 24, lin(c, bx - 24, by - 24, bx + 24, by + 24, ['#ffffff', '#b9a2e0', '#6b56a0'])); text(c, s.name || '', bx, by + 1, 20, '#2c1c56'); }
      else { const col = { polythene: ['#f2f2ee', '#b9bdb4'], glass: ['#e2f6f3', '#93c6c0'], acetate: ['#ffd9ea', '#d68aae'], copper: ['#f0a878', '#b85a2c'] }[s.rod]; line(c, [[bx - 14, by + 10], [bx + 120, by - 74]], col[1], 15); line(c, [[bx - 14, by + 8], [bx + 120, by - 76]], col[0], 8); if (s.rubbed && b) steps(b, bx - 10, by - 9); if (look.rub > 0) box(c, bx + 26 + Math.sin(look.rub * 22) * 20, by - 44, 44, 30, 12, '#c4126a'); }
      if (look.hand > 0) { c.globalAlpha = Math.min(1, look.hand * 2); box(c, x - 104, y - 16, 74, 15, 7, '#c98d62'); box(c, x - 140, y - 24, 48, 34, 10, '#c98d62'); c.globalAlpha = 1; }
      if (!s.ball) { if (s.near && b) { sign(-b, [x - 18, 18], y - 12, 3); sign(b, [x - 14, 0], Y + 66, 1); } else if (s.Q) sign(s.Q, [x - 18, 18], y - 12, 3); if (Math.abs(q) > 0.05) { sign(q, [x - 14, 0], Y + 92, 1); } } return null;
    }
  };
  const TOP = ['paper', 'wire', 'coil'];   // seen from above
  function draw(c, g, s, look) {
    const top = TOP.includes(s.kind); c.save(); if (!top) c.translate(g.left, 0); const to = BENCH[s.kind](c, g, g.desk + 34, s, look), left = top ? 0 : g.left; c.restore(); if (to) view(c, g, s, [to[0] + left, to[1]]);
  }

  // ---------- the round view ----------
  // How a scale is ruled: num: from one number to the next; parts: small steps between them; top: where it ends
  const RULED = { angle: { num: 10, parts: 10, top: 90, unit: '°' }, newton: { num: 1, parts: 10, top: 10, unit: 'N' }, volt: { num: 0.1, parts: 10, top: 0.8, unit: 'V' }, amp: { num: 0.1, parts: 10, top: 1.5, unit: 'A' }, rule: { num: 1, parts: 10, top: 30, unit: 'cm' }, hertz: { num: 5, parts: 5, top: 80, unit: 'Hz' } };
  const ticks = (R, v, wide, f) => { const q = R.num / R.parts; for (let i = Math.max(R.low ? -1e3 : 0, Math.ceil((v - wide) / q - 1e-6)); i * q <= Math.min(R.top, v + wide) + 1e-9; i++) f(i * q, i % R.parts === 0, R.parts === 10 && i % 5 === 0, String(Number((i * q).toFixed(2)))); };
  function view(c, g, s, to) {
    const [x, y, r] = g.view; c.setLineDash([5, 5]); line(c, [[x, y], to], PINK, 1.6); c.setLineDash([]); disc(c, x + 3, y + 5, r + 7, 'rgba(120,60,10,.24)'); disc(c, x, y, r + 7, lin(c, 0, y - r, 0, y + r, ['#1b7384', '#083f4b'])); c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); c.fillStyle = '#eef6f3'; c.fillRect(x - r, y - r, 2 * r, 2 * r);
    if (s.kind === 'force') { box(c, x - r * 0.86, y - 24, r * 1.72, 48, 8, '#d9f2c4'); text(c, minus(K.push(s).toFixed(2)) + ' g', x, y + 2, 31, '#16302a'); }
    else {
      const v = { wire: () => K.swing(s), pull: () => K.pulled(s), push: () => s.zero + K.peak(s), choke: () => K.current(s) }[s.kind](), R = Object.assign({}, RULED[{ wire: 'angle', pull: 'newton', push: 'volt', choke: 'amp' }[s.kind]], s.kind === 'push' ? { low: true } : null), px = r * 1.12 / R.num;
      c.fillStyle = '#fffdf5'; c.fillRect(x - r, y - 12, 2 * r, 2 * r); ticks(R, v, r / px, (q, big, mid, words) => { const X = x + (q - v) * px; line(c, [[X, y - 12], [X, y + (big ? 16 : mid ? 7 : 1)]], INK, big ? 2.2 : 1.2); if (big && Math.abs(X - x) < r * 0.8) text(c, minus(words), X, y + 30, 20, INK); });
      line(c, [[x, y - r], [x, y + 4]], PINK, 3); area(c, [[x - 7, y - 24], [x + 7, y - 24], [x, y - 11]], PINK); text(c, R.unit, x, y + r * 0.72, 15, '#46606a');
    }
    c.restore(); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.6; c.beginPath(); c.arc(x, y, r - 1, Math.PI * 1.05, Math.PI * 1.55); c.stroke();
  }

  // ---------- pictures for setting up: a scale with a pink pointer, the value in the middle ----------
  function schematic(kind, v) {
    const R = RULED[kind], px = 100 / R.num; let s = `<rect x="0" y="62" width="320" height="92" fill="${kind === 'rule' ? '#ffdf96' : '#fffdf5'}"/>`; ticks(R, v, 160 / px, (q, big, mid, words) => { const x = 160 + (q - v) * px; s += `<path d="M${x.toFixed(1)} 62v${big ? 36 : mid ? 26 : 17}"/>`; if (big && x > 14 && x < 306) s += `<text x="${x.toFixed(1)}" y="122" style="font-size:20px">${words}</text>`; });
    return `<svg viewBox="0 0 320 160" aria-hidden="true">${s}<path d="M160 6v54M152 48l8 13 8-13" style="stroke:#c4126a;stroke-width:4"/><text class="unit" x="290" y="30">${R.unit}</text></svg>`;
  }
  // For the graph of the field line: the magnet, and a smooth line through the dots
  function map(c, X, Y, dots) {
    const h = Y(0) - Y(K.THICK); box(c, X(-5), Y(K.THICK), X(5) - X(-5), h, 3, '#8b989d'); text(c, 'A', X(-4.5), Y(0) - h / 2, 13, '#fff'); text(c, 'B', X(4.5), Y(0) - h / 2, 13, '#fff'); const p = dots.map(([x, y]) => [X(x), Y(y)]);
    if (p.length > 2) { c.strokeStyle = TEAL; c.lineWidth = 2; c.beginPath(); c.moveTo(...p[0]); for (let i = 0; i < p.length - 1; i++) { const a = p[i - 1] || p[i], b = p[i], d = p[i + 1], e = p[i + 2] || d; c.bezierCurveTo(b[0] + (d[0] - a[0]) / 6, b[1] + (d[1] - a[1]) / 6, d[0] - (e[0] - b[0]) / 6, d[1] - (e[1] - b[1]) / 6, ...d); } c.stroke(); }
    p.forEach(q => disc(c, ...q, 4, TEAL));
  }

  const api = { TALL, WIDE, PINK, INK, TEAL, BENCH, room, draw, map, schematic, line, disc, text, minus };
  root.MagnetDraw = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
