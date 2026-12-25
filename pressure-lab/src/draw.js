/* Pictures for liquid pressure and flow: the wall with its border, six benches and a scale close up.
   Knows nothing about controls. Sizes are in scene units: 390 x 500 on a phone and 650 x 460 on a wide screen. Every bench is a strip 390 wide.
   There is one round view: the scale that is read now (s.look). */
(function (root) {
  const K = root.PressureKernel || require('./kernel.js'), E = root.PressurePracticals || require('./practicals.js'), TAU = Math.PI * 2;
  const NUM = '"OL Barlow", "Segoe UI", Roboto, sans-serif';
  const TALL = { w: 390, h: 500, desk: 420, left: 0, view: [304, 112, 70], plate: [100, 82] };
  const WIDE = { w: 650, h: 460, desk: 380, left: 8, view: [528, 134, 86], plate: [528, 270] };
  const PINK = '#c4126a', INK = '#10282f', TEAL = '#0d5c6b', PLUM = '#6b2a78', WOOD = ['#f0c987', '#dba85a', '#b9823a'], RULER = '#ffdf96', GLASS = 'rgba(255,255,255,.62)', RIM = 'rgba(70,110,125,.75)';
  const COLOR = { water: '#4aa9d8', salt: '#7fbfc9', alcohol: '#d9a6e2', oil: '#eebc2a', paraffin: '#7fcdb0', glycerine: '#e8b98a', secret: '#9a55b8' };

  // ---------- brush helpers ----------
  function lin(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; }
  function box(c, x, y, w, h, r, fill) { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
  function disc(c, x, y, r, fill) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function arc(c, x, y, r, a, b, color, width) { c.strokeStyle = color; c.lineWidth = width; c.beginPath(); c.arc(x, y, r, a, b); c.stroke(); }
  function oval(c, x, y, a, b, fill) { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, TAU); c.fill(); }
  function line(c, pts, color, width, cap = 'round') { c.strokeStyle = color; c.lineWidth = width; c.lineCap = cap; c.lineJoin = 'round'; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.stroke(); }
  function dash(c, pts, color, width) { c.setLineDash([5, 5]); line(c, pts, color, width); c.setLineDash([]); }
  function curve(c, p, color, width) { c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round'; c.beginPath(); c.moveTo(p[0], p[1]); c.bezierCurveTo(...p.slice(2)); c.stroke(); }
  function area(c, pts, fill) { c.fillStyle = fill; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.closePath(); c.fill(); }
  function text(c, s, x, y, size, color, align) { c.font = '600 ' + size + 'px ' + NUM; c.fillStyle = color; c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); }
  function arrow(c, a, b, color) { const q = Math.atan2(b[1] - a[1], b[0] - a[0]), p = (l, m) => [b[0] + l * Math.cos(q) - m * Math.sin(q), b[1] + l * Math.sin(q) + m * Math.cos(q)]; line(c, [a, p(-7, 0)], color, 3); area(c, [p(0, 0), p(-11, 6), p(-11, -6)], color); }
  const shade = (c, x, y, w) => oval(c, x, y, w, 7, 'rgba(60,20,10,.25)');
  function plate(c, x, y, words) { c.font = '600 16px ' + NUM; const w = c.measureText(words).width + 26; box(c, x - w / 2, y - 14, w, 28, 8, '#083f4b'); box(c, x - w / 2 + 4, y - 10, w - 8, 20, 4, '#d9f2c4'); text(c, words, x, y + 0.5, 16, '#16302a'); }
  // A sign beside a level, on a white patch so that it can be read on any ground
  function sign(c, s, x, y, on) { c.font = '600 14px ' + NUM; const w = c.measureText(s).width + 9; box(c, x - w / 2, y - 9, w, 18, 5, on ? PINK : 'rgba(255,255,255,.88)'); text(c, s, x, y + 0.5, 14, on ? '#fff' : INK); }
  // An upright ruler. at: the height of a mark; low and high: its ends; big: from one number to the next
  function ruler(c, x, w, at, low, high, big, left = true) {
    const y0 = Math.min(at(low), at(high)) - 5, y1 = Math.max(at(low), at(high)) + 5; box(c, x, y0, w, y1 - y0, 2, RULER); c.strokeStyle = 'rgba(94,44,18,.4)'; c.lineWidth = 1; c.strokeRect(x, y0, w, y1 - y0);
    for (let v = low; v <= high; v += big / 10) { const u = Math.round(v / big * 10), l = u % 10 ? u % 5 ? 4 : 7 : 10, X = left ? x : x + w; line(c, [[X, at(v)], [X + (left ? l : -l), at(v)]], INK, u % 10 ? 0.6 : 1.3, 'butt'); if (u % 10 === 0) text(c, v, x + w / 2 + (left ? 5 : -5), at(v), 11, INK); }
  }

  // ---------- room: painted once ----------
  function room(c, g) {
    const { w, h, desk: D } = g; c.clearRect(0, 0, w, h); c.fillStyle = lin(c, 0, 0, 0, D, ['#fdf1dc', '#f9e4c4', '#efcfa2']); c.fillRect(0, 0, w, D);
    // tiles, and along the top a painted border of drops
    for (let y = 33, i = 0; y < D; y += 44, i++) { line(c, [[0, y], [w, y]], 'rgba(160,96,40,.13)', 1.4, 'butt'); for (let x = i % 2 ? 0 : 33; x < w; x += 66) line(c, [[x, y], [x, y + 44]], 'rgba(160,96,40,.13)', 1.4, 'butt'); }
    c.fillStyle = '#0b4f7a'; c.fillRect(0, 0, w, 30); for (let x = 14, i = 0; x < w + 14; x += 26, i++) { const f = ['#ffc94a', '#7fd6ef', '#ff7f9f'][i % 3], y = i % 2 ? 17 : 19; c.fillStyle = f; c.beginPath(); c.moveTo(x, y - 14); c.bezierCurveTo(x + 3, y - 7, x + 7, y - 4, x + 7, y + 1); c.arc(x, y + 1, 7, 0, Math.PI); c.bezierCurveTo(x - 7, y - 4, x - 3, y - 7, x, y - 14); c.fill(); arc(c, x, y + 1, 4, Math.PI * 0.55, Math.PI, 'rgba(255,255,255,.8)', 1.4); }
    c.fillStyle = '#c4126a'; c.fillRect(0, 30, w, 3); c.fillStyle = lin(c, 0, D - 30, 0, D, ['rgba(90,50,10,0)', 'rgba(90,50,10,.2)']); c.fillRect(0, D - 30, w, 30);
    c.fillStyle = lin(c, 0, D, 0, h, ['#2f7f86', '#1f626b', '#12424b']); c.fillRect(0, D, w, h - D); c.fillStyle = '#7fc4c4'; c.fillRect(0, D, w, 2.5);
  }

  // ---------- the benches: B is where things stand. Each returns the places of the scales that can be seen close up ----------
  const wall = (c, pts, w) => { line(c, pts, RIM, w + 5, 'butt'); line(c, pts, '#eef8fa', w, 'butt'); };   // a glass tube
  const BENCH = {
    depth(c, B, s) {
      const px = 5.4, y0 = B - 226, Y = v => y0 + v * px, w = s.jar === 'thin' ? 58 : 108, x = 98, l = x - w / 2, top = y0 - 8, P = Y(s.P), q = K.arms(s); shade(c, x, B - 2, w * 0.62); ruler(c, 8, 28, Y, 0, 40, 10, false);
      box(c, l - 3, top, w + 6, B - 4 - top, 6, GLASS); box(c, l, Y(s.z), w, B - 7 - Y(s.z), 4, COLOR[s.liquid] + 'cc'); line(c, [[l, Y(s.z)], [l + w, Y(s.z)]], 'rgba(255,255,255,.9)', 1.6); line(c, [[l - 2, top], [l - 2, B - 5], [l + w + 2, B - 5], [l + w + 2, top]], RIM, 3);
      // the funnel with its rubber skin, whose middle is always at the mark P
      const up = B - 262, tube = { down: [[x, up], [x, P - 13]], side: [[x - 12, up], [x - 12, P], [x - 8, P]], up: [[x - 13, up], [x - 13, P + 24], [x, P + 24], [x, P + 13]] }[s.face]; line(c, tube, RIM, 7); line(c, tube, '#eef8fa', 4);
      c.save(); c.translate(x, P); c.rotate({ down: 0, side: -Math.PI / 2, up: Math.PI }[s.face]); const bend = 3.4 * Math.min(1, K.under(s) * s.rho / 40000); c.fillStyle = '#eef8fa'; c.strokeStyle = RIM; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-14, 0); c.quadraticCurveTo(-13, -12, 0, -14); c.quadraticCurveTo(13, -12, 14, 0); c.quadraticCurveTo(0, -2 * bend, -14, 0); c.fill(); c.stroke(); c.strokeStyle = PINK; c.lineWidth = 3; c.beginPath(); c.moveTo(-14, 0); c.quadraticCurveTo(0, -2 * bend, 14, 0); c.stroke(); c.restore();
      dash(c, [[36, P], [x - 16, P]], PINK, 1.4);
      // the U-tube: 50 cm in 225 units
      const M = v => B - 26 - v * 4.4, L = 262, R = 336; curve(c, [tube[0][0], up, x + 6, up - 22, L, M(50) - 38, L, M(50) - 6], '#b5542c', 6); wall(c, [[L, M(50) - 6], [L, B - 14], [R, B - 14], [R, M(50) - 6]], 14); line(c, [[L, M(q.a)], [L, B - 14], [R, B - 14], [R, M(q.b)]], COLOR.water, 14, 'butt'); ruler(c, 278, 42, M, 0, 50, 10); sign(c, 'a', L - 18, M(q.a), s.look === 0); sign(c, 'b', R + 18, M(q.b), s.look === 1);
      return [[L + 8, M(q.a)], [R - 8, M(q.b)]];
    },
    utube(c, B, s) {
      const Y = v => B - 34 - v * 5.2, L = 92, R = 214, q = K.columns(s), W = 20; shade(c, 153, B - 2, 96); box(c, 60, B - 12, 186, 12, 4, lin(c, 0, B - 12, 0, B, WOOD)); wall(c, [[L, Y(40) - 6], [L, B - 24], [R, B - 24], [R, Y(40) - 6]], W); line(c, [[L, Y(q.A)], [L, B - 24], [R, B - 24], [R, Y(q.W)]], COLOR.water, W, 'butt');
      if (q.L - q.A > 0.01) box(c, L - W / 2, Y(q.L), W, Y(q.A) - Y(q.L), 0, COLOR[s.liquid]); ruler(c, 112, 82, Y, 0, 40, 10); for (let v = 0; v <= 40; v++) line(c, [[194, Y(v)], [194 - (v % 10 ? v % 5 ? 4 : 7 : 10), Y(v)]], INK, v % 10 ? 0.6 : 1.3, 'butt');
      if (s.phase === 'go' && s.to > s.from && s.t < E.MOVE) { line(c, [[L, Y(40) - 24], [L, Y(q.L)]], COLOR[s.liquid], 4); c.save(); c.translate(L - 26, Y(40) - 34); c.rotate(0.9); box(c, -15, -18, 30, 36, 4, GLASS); box(c, -13, -8, 26, 24, 3, COLOR[s.liquid]); c.restore(); }
      if (s.V > 0) { sign(c, 'A', L - 22, Y(q.A), s.look === 0); sign(c, 'L', L - 22, Y(q.L), s.look === 2); } sign(c, 'W', R + 24, Y(q.W), s.look === 1); dash(c, [[L + 12, Y(q.A)], [R - 12, Y(q.A)]], PINK, 1.4);
      return [[L + 12, Y(q.A)], [R - 12, Y(q.W)], [L + 12, Y(q.L)]];
    },
    hare(c, B, s) {
      const Y = v => B - 30 - v * 2.9, L = 62, R = 178, q = K.climb(s), W = 9, tops = [q.one, q.two], rim = Math.max(9, s.z + 4), first = s.one === 1000 ? 'water' : 'salt', cols = [COLOR[first], COLOR[s.liquid]]; shade(c, 120, B - 2, 110);
      [L, R].forEach((x, i) => { box(c, x - 40, Y(rim), 80, B - 4 - Y(rim), 5, GLASS); box(c, x - 37, Y(s.z), 74, B - 7 - Y(s.z), 4, cols[i] + 'cc'); wall(c, [[x, Y(80) - 14], [x, B - 14]], W); line(c, [[x, Y(s.z + tops[i])], [x, B - 14]], cols[i], W, 'butt'); line(c, [[x - 39, Y(rim)], [x - 39, B - 5], [x + 39, B - 5], [x + 39, Y(rim)]], RIM, 2.6); });
      ruler(c, 80, 80, Y, 0, 80, 10); for (let v = 0; v <= 80; v++) line(c, [[160, Y(v)], [160 - (v % 10 ? v % 5 ? 4 : 7 : 10), Y(v)]], INK, v % 10 ? 0.5 : 1.3, 'butt');
      // the joint at the top, the bottle and the syringe
      wall(c, [[L - 7, Y(80) - 14], [R + 7, Y(80) - 14]], W); const bx = 292, by = B - 92; curve(c, [R + 6, Y(80) - 14, R + 64, Y(80) - 12, bx - 14, by - 80, bx - 14, by - 26], '#b5542c', 5); box(c, bx - 34, by, 68, 86, 12, GLASS); c.strokeStyle = RIM; c.lineWidth = 2.6; c.beginPath(); c.roundRect(bx - 34, by, 68, 86, 12); c.stroke(); box(c, bx - 21, by - 18, 42, 20, 4, '#8a4520'); text(c, '500 mL', bx, by + 44, 15, '#46606a');
      const sx = 330, y = by - 84, pull = 34 * s.V / 60; curve(c, [bx + 12, by - 16, bx + 12, by - 30, sx - 5, by - 18, sx - 5, y + 50], '#b5542c', 4); box(c, sx - 17, y, 24, 48, 3, GLASS); c.strokeStyle = RIM; c.lineWidth = 2.2; c.strokeRect(sx - 17, y, 24, 48); line(c, [[sx - 5, y + 42 - pull], [sx - 5, y - 8 - pull]], '#5c7078', 5); box(c, sx - 16, y + 38 - pull, 22, 7, 1, INK); box(c, sx - 18, y - 12 - pull, 26, 6, 3, '#5c7078');
      if (s.V > 0) { sign(c, 'T₁', L - 22, Y(s.z + tops[0]), s.look === 0); sign(c, 'T₂', R + 24, Y(s.z + tops[1]), s.look === 1); } return [[L + 6, Y(s.z + tops[0])], [R - 6, Y(s.z + tops[1])]];
    },
    holes(c, B, s) {
      const px = 4.5, l = 26, r = 112, foot = B - 26 - s.up * px, top = foot - s.H * px, on = s.phase !== 'rest', Y = foot - (s.H - s.d) * px, far = K.lands(s), now = on ? far * Math.min(1, s.t / 0.7) : 0; shade(c, 70, B - 20, 60); if (s.up) box(c, l - 8, foot + 2, r - l + 16, s.up * px - 2, 4, lin(c, l, 0, r, 0, WOOD));
      box(c, l, top - 12, r - l, foot - top + 12, 5, lin(c, l, 0, r, 0, ['#9fb6bd', '#eef5f6', '#8aa3ab'])); box(c, l + 8, top, r - l - 16, foot - top - 5, 3, COLOR.water); line(c, [[l + 8, top], [r - 8, top]], '#fff', 1.6);
      line(c, [[l + 14, top - 60], [l + 14, top - 44], [l + 30, top - 44], [l + 30, top - 36]], '#5c7078', 8); if (on) line(c, [[l + 30, top - 30], [l + 30, top + 2]], '#7fcdf0', 4); line(c, [[l, top + 3], [l - 10, top + 6]], '#5c7078', 6);   // the tap above and the overflow keep the level
      [5, 10, 15, 20, 25].forEach(d => { const y = foot - (s.H - d) * px; if (on && d === s.d) box(c, r - 8, y - 2.5, 10, 5, 1, '#2f8fc0'); else box(c, r - 5, y - 4, 13, 8, 2, d === s.d ? PINK : '#8a4520'); });
      if (on) { const p = []; for (let i = 0; i <= 40; i++) { const x = now * i / 40; p.push([r + 2 + x * px, Y + K.drop(s, x) * px]); } line(c, p, '#4aa9d8', 5); line(c, p, 'rgba(255,255,255,.7)', 1.6); if (now === far) [-1, 1].forEach(m => line(c, [[r + 2 + far * px, B - 26], [r + 2 + far * px + m * 9, B - 35]], '#4aa9d8', 2)); }
      const X = v => r + 2 + v * px; box(c, r, B - 24, 55 * px + 6, 22, 2, RULER); for (let v = 0; v <= 55; v++) line(c, [[X(v), B - 24], [X(v), B - 24 + (v % 10 ? v % 5 ? 4 : 6 : 9)]], INK, v % 10 ? 0.6 : 1.3, 'butt'); for (let v = 0; v <= 50; v += 10) text(c, v, X(v), B - 9, 12, INK); text(c, 'cm', X(55) - 6, B - 9, 11, '#46606a');
      line(c, [[l + 22, top], [l + 22, Y]], PLUM, 2); [top, Y].forEach(y => line(c, [[l + 17, y], [l + 27, y]], PLUM, 2)); sign(c, 'd', l + 40, (top + Y) / 2); return [];
    },
    pipe(c, B, s) {
      const px = 3.4, axis = B - 98, Y = v => axis - v * px, q = K.levels(s), wide = 15, thin = wide * s.thin / s.wide, on = s.phase !== 'rest', T = [118, 196, 274], H = [q.H1, q.H2, q.H1]; shade(c, 40, B - 2, 36); box(c, 14, axis + 22, 48, B - axis - 24, 3, lin(c, 0, axis, 0, B, WOOD));
      box(c, 8, Y(46), 60, axis + 24 - Y(46), 5, GLASS); box(c, 11, Y(s.H0), 54, axis + 21 - Y(s.H0), 3, COLOR.water + 'dd'); line(c, [[9, Y(46)], [9, axis + 23], [67, axis + 23], [67, Y(46)]], RIM, 3);
      T.forEach((x, i) => { wall(c, [[x, Y(46)], [x, axis - 4]], 9); line(c, [[x, Y(H[i])], [x, axis]], COLOR.water, 9, 'butt'); });
      const shape = (e, m) => [[64, axis - e], [154, axis - e], [176, axis - m], [216, axis - m], [238, axis - e], [318, axis - e]], outline = (e, m) => shape(e, m).concat(shape(-e, -m).reverse()); area(c, outline(wide + 3, thin + 3), RIM); area(c, outline(wide, thin), COLOR.water);
      // the streaks move as fast as the water does, slowed down
      if (on) for (let i = 0; i < 11; i++) { const u = ((i / 11 + s.t * 0.1 * s.Q / 60) % 1); let v = u, x = 66; const V = [[90, 1], [22, 0.6], [40, (s.thin / s.wide) ** 2], [22, 0.6], [80, 1]], all = V.reduce((a, b) => a + b[0] * b[1], 0); v *= all; for (const [w, k] of V) { if (v > w * k) { v -= w * k; x += w; } else { x += v / k; break; } } const narrow = x > 176 && x < 216, len = narrow ? Math.min(16, 5 * (s.wide / s.thin) ** 2) : 5; line(c, [[x, axis + (i % 3 - 1) * thin * 0.45], [Math.min(316, x + len), axis + (i % 3 - 1) * thin * 0.45]], 'rgba(255,255,255,.85)', 2); }
      T.slice(0, 2).forEach(x => ruler(c, x + 8, 26, Y, 0, 45, 10)); sign(c, 'H₁', T[0] - 20, Y(q.H1), s.look === 1); sign(c, 'H₂', T[1] - 20, Y(q.H2), s.look === 2);
      // the tap and the measuring cylinder: 1000 mL in 60 units
      line(c, [[318, axis], [346, axis], [346, axis + 16]], '#5c7078', 13, 'butt'); box(c, 326, axis - 24, 6, 18, 2, '#5c7078'); box(c, 316, axis - 29, 26, 7, 3, PINK); if (on && s.t < E.MOVE + E.CATCH) line(c, [[346, axis + 17], [346, B - 6 - s.got * 0.062]], '#7fcdf0', 1 + s.Q / 25);
      const cy = B - 5; box(c, 330, cy - 70, 32, 70, 3, GLASS); box(c, 332, cy - 2 - s.got * 0.062, 28, s.got * 0.062, 1, COLOR.water); line(c, [[330, cy - 70], [330, cy], [362, cy], [362, cy - 70]], RIM, 2.4); for (let v = 100; v <= 1000; v += 100) line(c, [[362, cy - 2 - v * 0.062], [v % 500 ? 356 : 351, cy - 2 - v * 0.062]], INK, 1, 'butt'); sign(c, 'V', 377, cy - 2 - s.got * 0.062, s.look === 0);
      if (on) { const t = K.clamp(s.t - E.MOVE, 0, E.CATCH); box(c, 252, B - 46, 62, 30, 7, '#16232a'); text(c, t.toFixed(1) + ' s', 283, B - 30, 18, '#7dffb0'); } return [[352, cy - 2 - s.got * 0.062], [T[0] + 8, Y(q.H1)], [T[1] + 8, Y(q.H2)]];
    },
    balls(c, B, s) {
      const x = 190, top = B - 292, y = B - 122, px = 11, half = (K.GAP / 2 + 2) * px, m = K.swing(s) * px, v = s.v, r = 2 * px; box(c, x - 120, top - 10, 240, 10, 3, lin(c, 0, top - 10, 0, top, WOOD)); [x - 112, x + 102].forEach(q => box(c, q, top, 10, B - top - 2, 2, lin(c, q, 0, q + 10, 0, WOOD))); shade(c, x, B - 2, 130);
      if (v > 0.05) for (let i = -2; i <= 2; i++) for (let j = 0; j < 5; j++) { const u = (j / 5 + s.t * 0.4 + i * 0.13) % 1, Y0 = B - 66 - u * 200, w = 7 + Math.min(1, Math.abs(Y0 - y) / 50) * 6; line(c, [[x + i * w * 0.6, Y0], [x + i * w * 0.6, Y0 - 12]], `rgba(13,92,107,${0.7 * (1 - u)})`, 2.4); }
      box(c, x - 15, B - 58, 30, 14, 3, '#33474f'); box(c, x - 24, B - 46, 48, 44, 9, PLUM); disc(c, x, B - 24, 7, v > 0.05 ? '#7dffb0' : '#3a1442');
      [-1, 1].forEach(q => { const X = x + q * (half - m); line(c, [[x + q * half, top], [X, y - r + 2]], INK, 1.4); disc(c, X, y, r, s.m > 5 ? '#e08a1e' : '#fff'); arc(c, X, y, r, 0, TAU, 'rgba(60,40,20,.5)', 1.6); disc(c, X - 7, y - 8, 5, 'rgba(255,255,255,.8)'); if (v > 0.05) { const l = 12 + 26 * Math.min(1, K.blow(v) / 12); arrow(c, [X + q * (r + 5 + l), y], [X + q * (r + 4), y], PINK); } }); return [];
    }
  };
  // What is written on the small plate
  const PLATE = { depth: s => 'P = ' + s.to + ' cm', utube: s => 'V = ' + s.to + ' mL', hare: s => 'S = ' + s.to + ' mL', holes: s => 'd = ' + s.d + ' cm', pipe: s => (s.n ? 'n = ' + s.n : 'Q = ' + s.to + ' mL/s'), balls: s => 'v = ' + s.to + ' m/s' };
  /* What the round view shows. v: the reading; below and above: the colours under and over the level; flat: two liquids meet there, without a curved top */
  const EYE = {
    depth: (s, i, v) => ({ v, below: COLOR.water }), utube: (s, i, v) => (i === 1 || !s.V ? { v, below: COLOR.water } : i ? { v, below: COLOR[s.liquid] } : { v, below: COLOR.water, above: COLOR[s.liquid], flat: true }),
    hare: (s, i, v) => ({ v, below: i ? COLOR[s.liquid] : COLOR.water }), pipe: (s, i, v) => ({ v, below: COLOR.water, R: i ? 'up' : 'mL' })
  };
  const NAMES = { depth: ['a', 'b'], utube: ['A', 'W', 'L'], hare: ['T₁', 'T₂'], pipe: ['V', 'H₁', 'H₂'] };
  function draw(c, g, s) {
    c.save(); c.translate(g.left + (g === WIDE && (s.kind === 'holes' || s.kind === 'balls') ? 56 : 0), 0); const at = BENCH[s.kind](c, g.desk + 26, s); c.restore(); plate(c, ...g.plate, PLATE[s.kind](s)); if (!at.length) return;
    const i = Math.min(s.look, at.length - 1), e = EYE[s.kind](s, i, E.reads(s)[i]); view(c, g, e, RULED[e.R || 'up'], [at[i][0] + g.left, at[i][1]], NAMES[s.kind][i]);
  }

  // ---------- the round view of an upright scale: the glass on the left, the ruler on the right ----------
  // How a scale is ruled: num: from one number to the next; parts: small steps between them; top: where it ends
  const RULED = { up: { num: 1, parts: 10, top: 100, unit: 'cm' }, down: { num: 1, parts: 10, top: 40, unit: 'cm' }, mL: { num: 100, parts: 10, top: 1000, unit: 'mL' }, width: { num: 1, parts: 10, top: 20, unit: 'mm' } };
  const ticks = (R, v, wide, f) => { const q = R.num / R.parts; for (let i = Math.max(0, Math.ceil((v - wide) / q - 1e-6)); i * q <= Math.min(R.top, v + wide) + 1e-9; i++) f(i * q, i % R.parts === 0, i % 5 === 0, String(Number((i * q).toFixed(2)))); };
  function view(c, g, e, R, to, name) {
    const [x, y, r] = g.view, px = r * 1.12 / R.num; dash(c, [[x, y], to], PINK, 1.6); disc(c, x + 3, y + 5, r + 7, 'rgba(10,50,50,.24)'); disc(c, x, y, r + 7, lin(c, 0, y - r, 0, y + r, ['#1b7384', '#083f4b'])); c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); c.fillStyle = '#eef6f3'; c.fillRect(x - r, y - r, 2 * r, 2 * r);
    const l = x - r * 0.72, w = r * 0.62, m = l + w; if (e.above) { c.fillStyle = e.above; c.fillRect(l, y - r, w, r); }
    c.fillStyle = e.below; c.beginPath(); c.moveTo(l, y + r); if (e.flat) { c.lineTo(l, y); c.lineTo(m, y); } else { c.lineTo(l, y - 8); c.quadraticCurveTo(l + 3, y, l + w * 0.3, y); c.lineTo(m - w * 0.3, y); c.quadraticCurveTo(m - 3, y, m, y - 8); } c.lineTo(m, y + r); c.fill(); [l, m].forEach(q => line(c, [[q, y - r], [q, y + r]], RIM, 3, 'butt'));
    c.fillStyle = '#fff2cf'; c.fillRect(m + 3, y - r, 2 * r, 2 * r); ticks(R, e.v, r / px, (q, big, mid, words) => { const Y = y - (q - e.v) * px; line(c, [[m + 3, Y], [m + (big ? 26 : mid ? 18 : 12), Y]], INK, big ? 2.2 : 1.2, 'butt'); if (big && Math.abs(Y - y) < r * 0.86) text(c, words, m + 30, Y, 19, INK, 'left'); });
    line(c, [[l + 3, y], [m + 11, y]], PINK, 2.2); c.restore(); arc(c, x, y, r - 1, Math.PI * 1.05, Math.PI * 1.55, 'rgba(255,255,255,.55)', 1.6); sign(c, name, x - r * 0.72 - 6, y - r * 0.8, true); sign(c, R.unit, x - r * 0.72 - 6, y + r * 0.8);   // on the side of the glass, so that it hides no number
  }

  // ---------- the picture for setting up: a scale with a pink pointer at the value in the middle ----------
  function schematic(kind, v) {
    const R = RULED[kind], pointer = (x, y, a) => `<path d="M-54 0h50M-16 -8l13 8-13 8" transform="translate(${x} ${y}) rotate(${a})" style="stroke:#c4126a;stroke-width:4"/>`;
    if (kind === 'width') {   // the inside of the pipe lies between the two jaws of the callipers: the scale begins at the left wall
      let s = '<rect x="0" y="62" width="320" height="92" fill="#ffdf96"/>'; ticks(R, v, 1.6, (q, big, mid, words) => { const x = 160 + (q - v) * 100; s += `<path d="M${x.toFixed(1)} 62v${big ? 36 : mid ? 26 : 17}"/>`; if (big && x > 14 && x < 306) s += `<text x="${x.toFixed(1)}" y="122" style="font-size:20px">${words}</text>`; });
      return `<svg viewBox="0 0 320 160" aria-hidden="true"><rect x="0" y="14" width="160" height="40" fill="${COLOR.water}"/><rect x="160" y="8" width="12" height="52" fill="#8aa3ab"/>${s}${pointer(160, 60, 90)}<text class="unit" x="290" y="40">${R.unit}</text></svg>`;
    }
    const px = 90, dir = kind === 'down' ? 1 : -1; let s = ''; ticks(R, v, 1.2, (q, big, mid, words) => { const y = 100 + dir * (q - v) * px; s += `<path d="M150 ${y.toFixed(1)}h${big ? 36 : mid ? 26 : 17}"/>`; if (big && y > 10 && y < 190) s += `<text x="206" y="${(y + 7).toFixed(1)}" style="font-size:20px">${words}</text>`; });
    return `<svg viewBox="0 0 320 200" aria-hidden="true"><rect x="0" y="100" width="146" height="100" fill="${COLOR[kind === 'down' ? 'secret' : 'water']}"/><path d="M0 100h146" style="stroke:#fff;stroke-width:2"/><rect x="150" y="0" width="100" height="200" fill="#ffdf96"/>${s}${pointer(146, 100, 0)}<text class="unit" x="286" y="106">${R.unit}</text></svg>`;
  }

  const api = { TALL, WIDE, PINK, INK, TEAL, BENCH, RULED, NAMES, room, draw, schematic, line, disc, text };
  root.PressureDraw = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
