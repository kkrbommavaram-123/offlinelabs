/* Pictures for stretching and bending: the wall with its border, three benches, and the window with the scale that is read now.
   Knows nothing about controls. Sizes are in scene units: 390 x 500 on a phone and 650 x 460 on a wide screen. Every bench is a strip 390 wide.
   Up and down, a rule is drawn three times as large as along its length, and the stretch of a wire much larger still. */
(function (root) {
  const K = root.StretchKernel || require('./kernel.js'), E = root.StretchPracticals || require('./practicals.js'), TAU = Math.PI * 2;
  const NUM = '"OL Barlow", "Segoe UI", Roboto, sans-serif';
  // view: the window with the scale; tube: the spirit level close up; plate: what hangs there, on the bench of the wire and on the others
  const TALL = { w: 390, h: 500, desk: 420, left: 0, view: [204, 46, 176, 124], tube: [204, 222, 176, 58], plate: { wire: [292, 310], end: [100, 82], middle: [100, 82] } };
  const WIDE = { w: 650, h: 460, desk: 380, left: 8, view: [408, 54, 226, 160], tube: [408, 246, 226, 64], plate: { wire: [521, 346], end: [521, 250], middle: [521, 250] } };
  const PINK = '#c4126a', INK = '#10282f', TEAL = '#0d5c6b', WOOD = ['#f0c987', '#dba85a', '#b9823a'], RULER = '#ffdf96', STEEL = ['#8fa3aa', '#f3f8f8', '#dbe6e8', '#8fa3aa'], BRASS = ['#b0761a', '#ffe9a8', '#e0a21e', '#8a5a12'];
  const WIRE = { steel: '#5c6f78', copper: '#c4622a', brass: '#b98a12', aluminium: '#93a1a6', secret: '#6b2a78' }, BAR = { wood: ['#ffe2a6', '#e0ac58'], aluminium: ['#f3f8f8', '#a9b9be'], steel: ['#b9c7cb', '#5c7078'], secret: ['#b98ad0', '#6b2a78'] };

  // ---------- brush helpers ----------
  function lin(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; }
  function box(c, x, y, w, h, r, fill) { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
  function disc(c, x, y, r, fill) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function arc(c, x, y, r, a, b, color, width) { c.strokeStyle = color; c.lineWidth = width; c.beginPath(); c.arc(x, y, r, a, b); c.stroke(); }
  function line(c, pts, color, width, cap = 'round') { c.strokeStyle = color; c.lineWidth = width; c.lineCap = cap; c.lineJoin = 'round'; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.stroke(); }
  function dash(c, pts, color, width) { c.setLineDash([5, 5]); line(c, pts, color, width); c.setLineDash([]); }
  function area(c, pts, fill) { c.fillStyle = fill; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.closePath(); c.fill(); }
  function text(c, s, x, y, size, color, align) { c.font = '600 ' + size + 'px ' + NUM; c.fillStyle = color; c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); }
  const shade = (c, x, y, w) => { c.fillStyle = 'rgba(60,20,10,.25)'; c.beginPath(); c.ellipse(x, y, w, 7, 0, 0, TAU); c.fill(); };
  function plate(c, x, y, words) { c.font = '600 16px ' + NUM; const w = c.measureText(words).width + 26; box(c, x - w / 2, y - 14, w, 28, 8, '#083f4b'); box(c, x - w / 2 + 4, y - 10, w - 8, 20, 4, '#d9f2c4'); text(c, words, x, y + 0.5, 16, '#16302a'); }
  // An upright ruler. at: the height of a mark; low and high: its ends; big: from one number to the next
  function ruler(c, x, w, at, low, high, big, left = true) {
    const y0 = Math.min(at(low), at(high)) - 5, y1 = Math.max(at(low), at(high)) + 5; box(c, x, y0, w, y1 - y0, 2, RULER); c.strokeStyle = 'rgba(94,44,18,.4)'; c.lineWidth = 1; c.strokeRect(x, y0, w, y1 - y0);
    for (let v = low; v <= high; v += big / 10) { const u = Math.round(v / big * 10), l = u % 10 ? u % 5 ? 4 : 7 : 10, X = left ? x : x + w; line(c, [[X, at(v)], [X + (left ? l : -l), at(v)]], INK, u % 10 ? 0.6 : 1.3, 'butt'); if (u % 10 === 0) text(c, v, x + w / 2 + (left ? 5 : -5), at(v), 11, INK); }
  }

  // ---------- room: painted once ----------
  function room(c, g) {
    const { w, h, desk: D } = g; c.clearRect(0, 0, w, h); c.fillStyle = lin(c, 0, 0, 0, D, ['#fdeae5', '#f8dad2', '#ecc0b4']); c.fillRect(0, 0, w, D);
    // arches on the wall, and along the top the girder of a bridge
    for (let y = 70, i = 0; y < D; y += 40, i++) for (let x = i % 2 ? 0 : 30; x < w + 30; x += 60) arc(c, x, y, 20, Math.PI, TAU, 'rgba(150,60,40,.1)', 2);
    c.fillStyle = '#6b2a78'; c.fillRect(0, 0, w, 32); const n = Math.ceil(w / 34) + 1; for (let i = 0; i < n; i++) line(c, [[i * 34, 27], [i * 34 + 17, 6], [i * 34 + 34, 27]], '#ffc94a', 3); line(c, [[0, 6], [w, 6]], '#ffc94a', 3.4, 'butt'); line(c, [[0, 27], [w, 27]], '#ffc94a', 3.4, 'butt'); for (let i = 0; i <= n; i++) { disc(c, i * 34, 27, 3, '#fff2cf'); disc(c, i * 34 + 17, 6, 3, '#fff2cf'); }
    c.fillStyle = PINK; c.fillRect(0, 32, w, 3); c.fillStyle = lin(c, 0, D - 30, 0, D, ['rgba(90,30,10,0)', 'rgba(90,30,10,.18)']); c.fillRect(0, D - 30, w, 30);
    c.fillStyle = lin(c, 0, D, 0, h, ['#1f7f8c', '#14606c', '#0b404a']); c.fillRect(0, D, w, h - D); c.fillStyle = '#7fc9d0'; c.fillRect(0, D, w, 2.5);
  }

  // ---------- loads ----------
  // Slotted weights on a hanger. x, y: where the thread is tied; list: the heights of the weights from the bottom up; wide: how wide they are
  function hanger(c, x, y, list, wide, thread) {
    const all = list.reduce((a, b) => a + b, 0), foot = y + thread + 12 + all; line(c, [[x, y], [x, y + thread]], INK, 1.6); line(c, [[x, y + thread], [x, foot]], '#5c7078', 3); box(c, x - wide / 2 - 2, foot, wide + 4, 5, 2, '#41535a');
    let Y = foot; list.forEach(h => { Y -= h; box(c, x - wide / 2, Y + 0.6, wide, h - 1.2, 2, lin(c, x - wide / 2, 0, x + wide / 2, 0, BRASS)); }); box(c, x - 2, Y, 4, all, 0, 'rgba(60,30,0,.55)');
  }
  const grams = M => { const n = Math.round(M / 10) / 10, list = Array(Math.floor(n + 1e-9)).fill(8), rest = n - list.length; return rest > 0.05 ? list.concat(3 + 5 * rest) : list; };
  const kilos = M => { const n = M * 2, list = Array(Math.floor(n + 1e-9)).fill(8.5); return n - list.length > 0.1 ? list.concat(5) : list; };

  // ---------- the benches: B is where things stand. Each returns the place of the scale that is seen in the window ----------
  const BENCH = {
    wire(c, B, s) {
      const l = 54, r = 146, top = 62, F = B - 196, big = 6, down = K.stretch(s) * big, tip = F + 16 + down - (s.m - s.x0) * big, color = WIRE[s.metal]; shade(c, 100, B + 2, 90);
      box(c, 12, top - 12, 176, 13, 3, lin(c, 0, top - 12, 0, top, ['#93a5ab', '#5c7078', '#33474f'])); for (let i = 0; i < 11; i++) line(c, [[18 + i * 16, top - 12], [26 + i * 16, top - 20]], '#33474f', 2);
      // both wires hang from the same beam; the zigzag says that a long piece is left out
      [[l, F, '#5c6f78', 2], [r, F + down, color, 1.2 + s.d * 2.6]].forEach(([x, y, q, w]) => { box(c, x - 7, top, 14, 10, 2, '#33474f'); line(c, [[x, top + 8], [x, y]], q, w, 'butt'); const m = (top + F) / 2; box(c, x - 9, m - 5, 18, 10, 0, '#f6d5cc'); [-5, 5].forEach(d => line(c, [[x - 9, m + d + 3], [x - 3, m + d - 3], [x + 3, m + d + 3], [x + 9, m + d - 3]], '#8a4520', 1.6)); });
      const frame = (x, y) => { c.lineWidth = 5; c.strokeStyle = '#41535a'; c.lineJoin = 'round'; c.strokeRect(x - 23, y, 46, 84); };
      frame(l, F); frame(r, F + down); hanger(c, l, F + 86, [24], 36, 8); line(c, [[r - 21, F + down + 58], [r + 21, F + down + 58]], '#41535a', 5, 'butt');
      // the micrometer screw with its drum, inside the frame of the test wire
      box(c, r - 3, tip, 6, F + down + 60 - tip, 1, lin(c, r - 3, 0, r + 3, 0, STEEL)); box(c, r - 18, F + down + 61, 36, 13, 2, lin(c, r - 18, 0, r + 18, 0, STEEL)); for (let i = 0; i < 12; i++) { const q = -16 + (i * 2.9 + (s.m * 34) % 2.9); line(c, [[r + q, F + down + 61], [r + q, F + down + 66]], INK, 0.8, 'butt'); }
      // the spirit level: a hinge on the left, the tip of the screw on the right
      const a = Math.atan2(tip - F - 16, r - l); c.save(); c.translate(l, F + 16); c.rotate(a); box(c, -13, -13, r - l + 26, 13, 3, '#7a1f4c'); box(c, 18, -10, r - l - 36, 7, 3, '#d9ef7d'); box(c, (r - l) / 2 - 7 + 18 * lean(s), -9, 14, 5, 2.5, '#fbfff0'); c.restore(); disc(c, l, F + 16, 4, '#ffc94a');
      if (s.phase === 'rest') { if (s.to) { c.save(); c.translate(0, B - 4 - 12 - kilos(s.to).reduce((x, y) => x + y, 0)); hanger(c, 100, 0, kilos(s.to), 36, 0); c.restore(); } hanger(c, r, F + 86, [], 30, 8); } else hanger(c, r, F + down + 86, kilos(s.to), 36, 8);
      return [r + 20, F + down + 67];
    },
    end(c, B, s) {
      const px = 3.4, Y = B - 210, x0 = 78, X = x => x0 + x * px, tip = X(s.L); shade(c, 60, B + 2, 60); box(c, 0, Y + 7, x0, 14, 2, lin(c, 0, Y + 7, 0, Y + 21, WOOD)); [[4, 13], [x0 - 22, 13]].forEach(([x, w]) => box(c, x, Y + 21, w, B - Y - 22, 1, lin(c, x, 0, x + w, 0, WOOD)));
      const R = tip + 20; scale(c, R, B, Y, s); bar(c, s, X, Y, -22, s.L);
      // the clamp that holds the rule on the table
      c.strokeStyle = '#7a1f4c'; c.lineWidth = 7; c.lineJoin = 'miter'; c.beginPath(); c.moveTo(x0 - 8, Y - half(s) - 5); c.lineTo(x0 - 44, Y - half(s) - 5); c.lineTo(x0 - 44, Y + 40); c.lineTo(x0 - 18, Y + 40); c.stroke(); line(c, [[x0 - 18, Y + 24], [x0 - 18, Y + 56]], '#5c7078', 5); line(c, [[x0 - 27, Y + 56], [x0 - 9, Y + 56]], '#5c7078', 4);
      return load(c, B, s, tip, Y, R);
    },
    middle(c, B, s) {
      const px = 3.4, Y = B - 210, x0 = 25 + (100 - s.L) / 2 * px, X = x => x0 + x * px, mid = X(s.L / 2); shade(c, 195, B + 2, 170);
      const R = mid + 20; scale(c, R, B, Y, s); [0, s.L].forEach(x => { const u = X(x), y = Y + half(s); area(c, [[u, y], [u - 7, y + 15], [u + 7, y + 15]], '#7a1f4c'); box(c, u - 14, y + 15, 28, B - y - 16, 2, lin(c, u - 14, 0, u + 14, 0, WOOD)); });
      bar(c, s, X, Y, -(100 - s.L) / 2, (100 + s.L) / 2); return load(c, B, s, mid, Y, R);
    }
  };
  const lean = s => { const q = K.off(s); return Math.sign(q) * Math.min(1, Math.sqrt(Math.abs(q) / 0.5)); };   // where the bubble stands, from -1 to 1. It climbs to the higher side
  // The rules: 10 units for 1 cm up and down. half: half of the thickness as it is drawn
  const HIGH = 10, half = s => (s.lie === 'edge' ? 10 : 1.4 + s.d * 0.22), total = s => K.own(s) + K.sag(s);
  function bar(c, s, X, Y, from, to) {
    const h = half(s), at = x => [X(x), Y + K.shape(s, x) * total(s) * HIGH], pts = Array.from({ length: 41 }, (_, i) => at(from + (to - from) * i / 40)), [a, b] = BAR[s.mat];
    area(c, pts.map(p => [p[0], p[1] - h]).concat(pts.map(p => [p[0], p[1] + h]).reverse()), a); line(c, pts.map(p => [p[0], p[1] + h * 0.6]), b, h * 0.8, 'butt'); line(c, pts.map(p => [p[0], p[1] - h]), 'rgba(94,44,18,.6)', 1, 'butt'); line(c, pts.map(p => [p[0], p[1] + h]), 'rgba(94,44,18,.6)', 1, 'butt');
    for (let x = Math.ceil(from / 10) * 10; x <= to; x += 10) { const p = at(x); line(c, [[p[0], p[1] - h], [p[0], p[1]]], INK, 1, 'butt'); }
  }
  // The upright ruler behind the rule, whose zero stands z cm over the unloaded place
  function scale(c, x, B, Y, s) { const at = v => Y + (v - s.z) * HIGH; ruler(c, x, 30, at, 0, 16, 5); box(c, x - 4, at(16) + 5, 38, 6, 2, '#41535a'); line(c, [[x + 15, at(16) + 8], [x + 15, B - 4]], '#41535a', 5, 'butt'); box(c, x - 6, B - 6, 42, 7, 2, '#41535a'); }
  function load(c, B, s, x, Y, R) {   // the load, and the pin that points on the ruler
    const y = Y + total(s) * HIGH; if (s.phase === 'rest') { if (s.to) { const g = grams(s.to), h = g.reduce((a, b) => a + b, 0); hanger(c, s.kind === 'end' ? x - 46 : x - 34, B - 16 - h, g, 30, 0); } } else if (s.to || s.M) hanger(c, x, y + half(s), grams(s.to), 30, 16);
    line(c, [[x - 2, y], [R + 1, y]], PINK, 2.4); disc(c, x - 2, y, 3.4, PINK); return [R + 4, y];
  }
  const PLATE = s => 'm = ' + s.to + (s.kind === 'wire' ? ' kg' : ' g');
  function draw(c, g, s) {
    c.save(); c.translate(g.left, 0); const at = BENCH[s.kind](c, g.desk + 26, s); c.restore(); plate(c, ...g.plate[s.kind], PLATE(s)); const [x, y, w, h] = g.view, V = { x, y, w, h };
    dash(c, [[x + w / 2 - 20, y + h], [at[0] + g.left, at[1]]], PINK, 1.6); pane(c, V, s.kind === 'wire' ? () => screw(c, V, s.m) : () => upright(c, V, K.pointer(s))); if (s.kind === 'wire') { const [X, Y, W, H] = g.tube; level(c, { x: X, y: Y, w: W, h: H }, s); }
  }

  // ---------- the window with the scale close up. V: where it stands ----------
  function pane(c, V, f) { box(c, V.x - 1, V.y + 3, V.w + 4, V.h + 4, 12, 'rgba(60,20,10,.25)'); box(c, V.x - 4, V.y - 4, V.w + 8, V.h + 8, 12, lin(c, 0, V.y, 0, V.y + V.h, ['#1b7384', '#083f4b'])); c.save(); c.beginPath(); c.roundRect(V.x, V.y, V.w, V.h, 8); c.clip(); f(); c.restore(); }
  // A micrometer screw: 1 mm for one turn, 100 lines on the drum. v: where it stands in mm
  function screw(c, V, v) {
    const px = 32, edge = V.x + V.w * 0.52, y = V.y + V.h / 2, now = Math.round(v * 100), far = V.h / 10; c.fillStyle = '#eef6f3'; c.fillRect(V.x, V.y, V.w, V.h); c.fillStyle = lin(c, 0, V.y + 12, 0, V.y + V.h - 12, ['#b9c7cb', '#f7fbfb', '#dfe9ec', '#93a5ab']); c.fillRect(V.x, V.y + 12, V.w * 0.55, V.h - 24); line(c, [[V.x, y], [edge, y]], INK, 2, 'butt');
    for (let i = 0; i <= Math.floor(now / 100); i++) { const x = edge + (i - now / 100) * px - 0.8; if (x < V.x + 3) continue; line(c, [[x, y], [x, y - 15]], INK, 1.7, 'butt'); if (x > V.x + 8) text(c, i, Math.min(x, edge - 7), y - 26, 18, INK); }
    c.fillStyle = lin(c, 0, V.y, 0, V.y + V.h, STEEL); c.beginPath(); c.moveTo(edge, V.y + 9); c.lineTo(edge + 58, V.y); c.lineTo(V.x + V.w, V.y); c.lineTo(V.x + V.w, V.y + V.h); c.lineTo(edge + 58, V.y + V.h); c.lineTo(edge, V.y + V.h - 9); c.closePath(); c.fill(); line(c, [[edge, V.y + 9], [edge, V.y + V.h - 9]], INK, 1.6, 'butt');
    for (let n = now - 5; n <= now + 5; n++) { const q = (n % 100 + 100) % 100, Y = y - (n - now) * far; line(c, [[edge, Y], [edge + (q % 5 ? 18 : 28), Y]], n === now ? PINK : INK, 1.6, 'butt'); if (q % 5 === 0 && Y > V.y + 7 && Y < V.y + V.h - 7) text(c, q, edge + 44, Y, 18, INK); }
    text(c, 'mm', V.x + 18, V.y + V.h - 23, 14, '#46606a');
  }
  // The upright ruler, whose numbers grow downwards, and the tip of the pin
  function upright(c, V, v) {
    const px = V.h * 0.5, x = V.x + V.w * 0.42, y = V.y + V.h / 2; c.fillStyle = '#eef6f3'; c.fillRect(V.x, V.y, V.w, V.h); c.fillStyle = '#fff2cf'; c.fillRect(x, V.y, V.w, V.h); line(c, [[x, V.y], [x, V.y + V.h]], 'rgba(94,44,18,.5)', 1.2, 'butt');
    for (let i = Math.max(0, Math.ceil((v - 1.05) * 10)); i <= Math.min(160, (v + 1.05) * 10); i++) { const Y = y + (i / 10 - v) * px; line(c, [[x, Y], [x + (i % 10 ? i % 5 ? 14 : 21 : 30), Y]], INK, i % 10 ? 1.2 : 2.2, 'butt'); if (i % 10 === 0) text(c, i / 10, x + 36, Math.max(V.y + 10, Math.min(V.y + V.h - 10, Y)), 20, INK, 'left'); }
    area(c, [[V.x, y - 5], [x - 6, y - 2], [x + 3, y], [x - 6, y + 2], [V.x, y + 5]], PINK); text(c, 'cm', V.x + V.w - 18, V.y + V.h - 13, 14, '#46606a');
  }
  // The spirit level: the screw is right when the bubble stands between the two lines
  function level(c, V, s) {
    const m = V.x + V.w / 2, y = V.y + V.h / 2, q = m + lean(s) * (V.w / 2 - 32), good = K.level(s); box(c, V.x - 4, V.y - 4, V.w + 8, V.h + 8, 12, '#7a1f4c'); box(c, V.x + 6, V.y + 8, V.w - 12, V.h - 16, (V.h - 16) / 2, lin(c, 0, V.y, 0, V.y + V.h, ['#eef9a8', '#cfe85e', '#a8c93a']));
    box(c, q - 17, y - 11, 34, 20, 10, 'rgba(255,255,250,.95)'); c.strokeStyle = 'rgba(80,110,10,.7)'; c.lineWidth = 1.4; c.beginPath(); c.roundRect(q - 17, y - 11, 34, 20, 10); c.stroke(); [-1, 1].forEach(d => line(c, [[m + d * 27, V.y + 9], [m + d * 27, V.y + V.h - 9]], good ? PINK : INK, good ? 3.4 : 2.2, 'butt'));
  }

  // ---------- the picture for setting up: a scale with a pink pointer at the value ----------
  const RULED = { screw: { unit: 'mm' }, down: { unit: 'cm' }, across: { unit: 'cm' } };
  function schematic(kind, v) {
    const arrow = (x, y, a) => `<path d="M-54 0h50M-16 -8l13 8-13 8" transform="translate(${x} ${y}) rotate(${a})" style="stroke:#c4126a;stroke-width:4"/>`; let s = '';
    if (kind === 'screw') {   // a screw gauge: 1 mm for one turn, 100 lines on the drum
      const now = Math.round(v * 100), px = 34, edge = 176, y = 100; for (let i = 0; i <= Math.floor(now / 100); i++) { const x = edge + (i - now / 100) * px - 0.8; s += `<path class="bold" d="M${x.toFixed(1)} ${y}v-18"/><text x="${Math.min(x, edge - 8).toFixed(1)}" y="${y - 25}" style="font-size:19px">${i}</text>`; }
      for (let n = now - 6; n <= now + 6; n++) { const q = (n % 100 + 100) % 100, Y = y - (n - now) * 13; s += `<path d="M${edge} ${Y}h${q % 5 ? 20 : 32}"${n === now ? ' style="stroke:#c4126a;stroke-width:2.4"' : ''}/>`; if (q % 5 === 0) s += `<text x="${edge + 50}" y="${Y + 6}" style="font-size:18px">${q}</text>`; }
      return `<svg viewBox="0 0 320 200" aria-hidden="true"><rect x="0" y="34" width="190" height="132" fill="#dfe9ec"/><path class="bold" d="M0 ${y}h${edge}"/><path d="M${edge} 18l70 -14h74v192h-74l-70 -14z" style="fill:#f3f8f8"/>${s}<text class="unit" x="26" y="154">mm</text></svg>`;
    }
    if (kind === 'across') {   // the edge of the rule from above the left knife edge: its numbers grow to the right
      const a = 100 - v; for (let i = Math.ceil((a - 1.6) * 10); i <= (a + 1.6) * 10; i++) { const x = 160 + (i / 10 - a) * 100; s += `<path d="M${x.toFixed(1)} 126v-${i % 10 ? i % 5 ? 17 : 26 : 36}"/>`; if (i % 10 === 0 && x > 14 && x < 306) s += `<text x="${x.toFixed(1)}" y="80" style="font-size:20px">${i / 10}</text>`; }
      return `<svg viewBox="0 0 320 190" aria-hidden="true"><rect x="0" y="50" width="320" height="76" fill="#ffdf96"/>${s}<path d="M160 127l-22 44h44z" style="fill:#7a1f4c;stroke:none"/>${arrow(160, 46, 90)}<text class="unit" x="290" y="160">cm</text></svg>`;
    }
    for (let i = Math.max(0, Math.ceil((v - 1.2) * 10)); i <= (v + 1.2) * 10; i++) { const y = 100 + (i / 10 - v) * 90; s += `<path d="M150 ${y.toFixed(1)}h${i % 10 ? i % 5 ? 17 : 26 : 36}"/>`; if (i % 10 === 0 && y > 10 && y < 190) s += `<text x="206" y="${(y + 7).toFixed(1)}" style="font-size:20px">${i / 10}</text>`; }
    return `<svg viewBox="0 0 320 200" aria-hidden="true"><rect x="0" y="94" width="96" height="12" fill="#6b2a78"/><rect x="150" y="0" width="100" height="200" fill="#ffdf96"/>${s}${arrow(149, 100, 0)}<text class="unit" x="286" y="106">cm</text></svg>`;
  }

  const api = { TALL, WIDE, PINK, INK, TEAL, BENCH, RULED, room, draw, schematic, line, disc, text };
  root.StretchDraw = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
