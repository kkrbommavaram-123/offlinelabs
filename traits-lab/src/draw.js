/* Pictures of the benches. Knows nothing about words: it is given what lies on the bench (b), how far the waiting has gone (b.q, 0 to 1) and whether it is going on (b.busy).
   b.secret: in Practical Mode nothing in the picture gives the answer away. b.known: the signs that the student has already noted for the family.
   Sizes are in scene units: 390 x 464 on a phone and 650 x 440 on a wide screen. Only letters, numbers and units are written on the canvas. */
(function (root) {
  const K = root.TraitsKernel || require('./kernel.js');
  const TAU = Math.PI * 2, NUM = '"OL Barlow", "Segoe UI", Roboto, sans-serif', INK = '#10282f', RED = '#c4126a', SEA = '#0f5c6b';
  const TALL = { w: 390, h: 464 }, WIDE = { w: 650, h: 440 }, big = g => g.w > 500;

  // ---------- brush helpers ----------
  function lin(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; }
  function box(c, x, y, w, h, r, fill) { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
  function edge(c, x, y, w, h, r, col, wd) { c.strokeStyle = col; c.lineWidth = wd; c.beginPath(); c.roundRect(x, y, w, h, r); c.stroke(); }
  function disc(c, x, y, r, fill) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function ring(c, x, y, r, col, width) { c.strokeStyle = col; c.lineWidth = width; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); }
  function oval(c, x, y, a, b, fill, turn = 0) { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, a, b, turn, 0, TAU); c.fill(); }
  function line(c, pts, color, width) { c.strokeStyle = color; c.lineWidth = width; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.stroke(); }
  function limb(c, pts, color, width) { c.lineCap = 'round'; c.lineJoin = 'round'; line(c, pts, color, width); c.lineCap = 'butt'; c.lineJoin = 'miter'; }
  function text(c, s, x, y, size, color, align) { c.font = '600 ' + size + 'px ' + NUM; c.fillStyle = color; c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); }
  function curve(c, pts, fill) { c.fillStyle = fill; c.beginPath(); pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; i ? c.quadraticCurveTo(p[0], p[1], m[0], m[1]) : c.moveTo(m[0], m[1]); }); const p = pts[0], q = pts[1]; c.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); c.fill(); }
  // The same scatter every time, so that nothing flickers between frames.
  const rnd = K.random(11), SPOT = Array.from({ length: 170 }, () => ({ u: rnd() * 2 - 1, v: rnd() * 2 - 1, r: rnd(), p: rnd() * TAU }));
  const paper = (c, x, y, w, h, r = 5) => { box(c, x + 3, y + 5, w, h, r, 'rgba(50,26,6,.3)'); box(c, x, y, w, h, r, lin(c, 0, y, 0, y + h, ['#ffffff', '#f7f5ea'])); };

  // ---------- the table, seen from above: painted once ----------
  function room(c, g, kind) {
    const { w, h } = g; c.clearRect(0, 0, w, h);
    if (kind === 'wall') { c.fillStyle = lin(c, 0, 0, 0, h, ['#eef5ee', '#d9e8dd']); c.fillRect(0, 0, w, h); return; }
    c.fillStyle = lin(c, 0, 0, w, h, ['#c99a62', '#b07f48']); c.fillRect(0, 0, w, h);
    for (let i = 0, y = 0; y < h; i++, y += 58) { c.fillStyle = i % 2 ? 'rgba(90,50,14,.08)' : 'rgba(255,230,180,.1)'; c.fillRect(0, y, w, 58); c.fillStyle = 'rgba(70,36,8,.35)'; c.fillRect(0, y, w, 1.5); for (let j = 0; j < 7; j++) { const s = SPOT[(i * 7 + j) % 160], Y = y + 6 + 46 * s.r; line(c, [[w * (s.u + 1) / 2 - 60, Y], [w * (s.u + 1) / 2 + 60, Y + 2 * s.v]], 'rgba(90,50,14,.16)', 1.3); } }
  }

  // ---------- seeds and flowers ----------
  const COAT = { yellow: ['#fbe27a', '#efc22f', '#b98612'], green: ['#8fc063', '#4d8a2f', '#28541a'] };
  function seed(c, x, y, r, col, wrinkled, i = 0) {
    const [light, base, dark] = COAT[col], s = SPOT[i % 160]; oval(c, x + r * 0.16, y + r * 0.3, r, r * 0.92, 'rgba(40,24,6,.28)');
    const fill = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r * 1.1); fill.addColorStop(0, light); fill.addColorStop(0.55, base); fill.addColorStop(1, dark);
    if (!wrinkled) { disc(c, x, y, r, fill); oval(c, x + r * 0.45 * Math.cos(s.p), y + r * 0.45 * Math.sin(s.p), r * 0.18, r * 0.09, dark, s.p); return; }
    const pts = Array.from({ length: 17 }, (_, k) => { const a = s.p + k * TAU / 17, d = r * (k % 2 ? 0.86 : 1.06) * (0.93 + 0.14 * SPOT[(i + k * 7) % 160].r); return [x + d * Math.cos(a), y + d * 0.95 * Math.sin(a)]; }); curve(c, pts, fill);
    c.save(); c.beginPath(); c.arc(x, y, r * 0.92, 0, TAU); c.clip(); c.lineCap = 'round';   // folds that run across the seed
    for (let k = -2; k < 3; k++) { const n = SPOT[(i * 3 + k + 9) % 160], q = s.p + n.v * 0.5, u = k * r * 0.4, ax = Math.cos(q), ay = Math.sin(q), P = (l, m) => [x - ay * u + ax * l * r + -ay * m * r, y + ax * u + ay * l * r + ax * m * r]; [[dark, 0], [light, 0.1]].forEach(([col, o]) => { c.strokeStyle = col; c.globalAlpha = o ? 0.7 : 0.8; c.lineWidth = Math.max(0.8, r * (o ? 0.07 : 0.11)); c.beginPath(); c.moveTo(...P(-0.62 + n.r * 0.3, o)); c.quadraticCurveTo(...P(-0.2, 0.28 * n.u + o), ...P(0.05, o)); c.quadraticCurveTo(...P(0.3, -0.26 * n.u + o), ...P(0.3 + 0.35 * n.r, 0.08 + o)); c.stroke(); }); } c.restore(); c.lineCap = 'butt';
  }
  const PETAL = { red: ['#e8384f', '#a80f2b'], pink: ['#f7a3bd', '#dc6a90'], white: ['#ffffff', '#c9cfd2'] };
  function flower(c, x, y, r, col) {   // a snapdragon from the front: two lobes above, three below, a yellow throat
    const [a, d] = PETAL[col]; [[-0.45, -0.5, 0.52], [0.45, -0.5, 0.52], [-0.6, 0.42, 0.46], [0.6, 0.42, 0.46], [0, 0.62, 0.5]].forEach(([u, v, s]) => { disc(c, x + u * r, y + v * r, s * r + 1, d); disc(c, x + u * r, y + v * r, s * r, a); });
    oval(c, x, y + 0.08 * r, r * 0.5, r * 0.34, d); oval(c, x, y + 0.12 * r, r * 0.4, r * 0.24, '#f4c430');
  }
  const thing = (c, trait, look, x, y, r, i) => (trait === 'flower' ? flower(c, x, y, r * 0.9, look) : seed(c, x, y, r, trait === 'colour' ? look : 'yellow', look === 'wrinkled', i));
  function cloth(c, x, y, w, h) { box(c, x + 4, y + 7, w, h, 14, 'rgba(50,26,6,.35)'); box(c, x, y, w, h, 14, '#dfe8ea'); edge(c, x + 1.5, y + 1.5, w - 3, h - 3, 13, '#2f6f86', 3); box(c, x + 9, y + 9, w - 18, h - 18, 9, lin(c, x, y, x + w, y + h, ['#ffffff', '#eaf0f0'])); }   // an enamel tray

  // ---------- one feature: two parents, the Punnett square and 40 children ----------
  function parent(c, x, y, b, pair, name) {
    paper(c, x, y, 74, 92); if (b.trait === 'flower') { limb(c, [[x + 37, y + 34], [x + 37, y + 62]], '#4d8a2f', 3); flower(c, x + 37, y + 30, 17, K.looks(b.trait, pair)); } else thing(c, b.trait, K.looks(b.trait, pair), x + 37, y + 34, 19, pair.charCodeAt(0));
    text(c, name || pair, x + 37, y + 76, 22, INK);
  }
  function punnett(c, x, y, s, b) {   // s: the side of one square
    paper(c, x - s * 0.62, y - s * 0.62, s * 2.74, s * 2.74); const four = K.square(b.trait, b.a, b.b); [0, 1].forEach(i => { text(c, b.b[i], x + s * (i + 0.5), y - s * 0.3, 18, RED); text(c, b.a[i], x - s * 0.3, y + s * (i + 0.5), 18, SEA); });
    four.forEach((p, i) => { const X = x + s * (i % 2), Y = y + s * Math.floor(i / 2); edge(c, X, Y, s, s, 0, INK, 1.4); thing(c, b.trait, K.looks(b.trait, p), X + s / 2, Y + s * 0.34, s * 0.23, i); text(c, p, X + s / 2, Y + s * 0.8, s > 50 ? 16 : 15, INK); });
  }
  function cross(c, g, b) {
    const W = big(g), x = W ? 24 : 12, back = b.secret && b.name; const names = !b.secret ? [] : back ? [b.name, 'yy'] : ['F1', 'F1'];
    parent(c, x, 14, b, b.a, names[0]); text(c, '×', x + 91, 58, 30, '#fff'); parent(c, x + 108, 14, b, b.b, names[1]);
    const [X, Y, w, h] = W ? [262, 40, 372, 352] : [12, 126, 366, 326], full = b.n ? 1 : b.busy ? b.q : 0; cloth(c, X, Y, w, h);
    if (b.secret) { if (!back) { const tx = W ? x + 91 : x + 260, ty = W ? 190 : 60; paper(c, tx - 38, ty - 34, 76, 68); text(c, 'F2', tx, ty - 11, 24, INK); text(c, b.no + ' / 4', tx, ty + 17, 18, SEA); } } else if (b.n) punnett(c, W ? 72 : 252, W ? 176 : 32, W ? 66 : 41, b);
    const cw = (w - 36) / 8, ch = (h - 36) / 5, l = K.tray(b);
    l.forEach((p, i) => { if (i >= full * 40) return; const s = SPOT[i], fall = b.busy ? Math.max(0, 1 - (full * 40 - i) / 3) : 0; thing(c, b.trait, K.looks(b.trait, p), X + 18 + cw * (i % 8 + 0.5) + s.u * 4, Y + 18 + ch * (Math.floor(i / 8) + 0.5) + s.v * (W ? 9 : 7) - fall * 40, 14.5, i); });
  }

  // ---------- two features at once: 160 seeds in four dishes ----------
  const kindOf = d => [d[1] === 'Y' ? 'yellow' : 'green', d[0] === 'r'];
  function pair(c, x, y, r, a, z, f) { paper(c, x, y, f ? 214 : 130, 46); [a, z].forEach((d, i) => seed(c, x + 28 + i * 66, y + 23, r, ...kindOf(d), i + 3)); text(c, '×', x + 61, y + 22, 22, INK); if (f) { text(c, '→', x + 124, y + 21, 22, INK); text(c, 'F1', x + 152, y + 24, 18, INK); seed(c, x + 186, y + 23, r, ...kindOf(f), 5); } }
  function dish(c, g, b) {
    const W = big(g), n = K.dishes(b), full = b.n ? 1 : b.busy ? b.q : 0;
    if (b.secret) {
      const [X, Y, w, h] = W ? [250, 20, 384, 400] : [12, 74, 366, 380], [p, q] = b.first === 'same' ? ['RY', 'ry'] : ['Ry', 'rY']; pair(c, W ? 18 : 12, W ? 40 : 14, 14, p, q, 'RY'); cloth(c, X, Y, w, h); if (W) K.DISHES.forEach((d, i) => { const y = 128 + i * 70; paper(c, 60, y, 130, 58); seed(c, 98, y + 29, 17, ...kindOf(d), i); if (d === b.dish) edge(c, 60, y, 130, 58, 5, RED, 3); });
      const cw = (w - 52) / 10, ch = Math.min(33, (h - 34) / Math.ceil(n[b.dish] / 10)); for (let i = 0; i < n[b.dish]; i++) seed(c, X + 18 + cw * (i % 10 + 0.5) + (i % 10 > 4 ? 16 : 0), Y + 17 + ch * (Math.floor(i / 10) + 0.5), 11.8, ...kindOf(b.dish), i); return;
    }
    const from = { f1: ['RY', 'RY'], back: ['RY', 'ry'], pure: ['RY', 'ry'] }[b.from], [x, y, w, h] = W ? [180, 14, 224, 204] : [6, 74, 186, 190]; paper(c, W ? 16 : 100, W ? 120 : 12, W ? 150 : 190, W ? 150 : 52);
    const names = { f1: ['RrYy', 'RrYy'], back: ['RrYy', 'rryy'], pure: ['RRYY', 'rryy'] }[b.from]; from.forEach((d, i) => { const X = W ? 91 : 142 + i * 106, Y0 = W ? 144 + i * 74 : 29; seed(c, W ? X - 40 : X - 24, W ? Y0 + 8 : Y0 + 9, 14, ...kindOf(d), i + 3); text(c, names[i], W ? X + 22 : X + 17, W ? Y0 + 8 : Y0 + 9, 18, INK); }); text(c, '×', W ? 91 : 196, W ? 190 : 38, 20, INK);
    K.DISHES.forEach((d, i) => {
      const X = x + (i % 2) * (w + 6), Y = y + Math.floor(i / 2) * (h + 6), cx = X + w / 2; box(c, X + 3, Y + 5, w, h, 22, 'rgba(50,26,6,.3)'); box(c, X, Y, w, h, 22, 'rgba(236,244,246,.94)'); edge(c, X + 2, Y + 2, w - 4, h - 4, 20, '#9db9c2', 2.5);
      const m = Math.round(n[d] * full), s = W ? 14.4 : 11.9; for (let j = 0; j < m; j++) seed(c, cx + ((j % 14) - 6.5) * s, Y + (W ? 18 : 16) + Math.floor(j / 14) * s, s * 0.44, ...kindOf(d), j);
      if (b.n) { box(c, cx - 26, Y + h - 30, 52, 24, 12, SEA); text(c, String(n[d]), cx, Y + h - 17.5, 18, '#fff'); }
    });
  }

  // ---------- a family tree ----------
  const AT = { I1: [150, 0], I2: [240, 0], II1: [32, 1], II2: [112, 1], II3: [195, 1], II4: [278, 1], II5: [358, 1], III1: [38, 2], III2: [106, 2], III3: [284, 2], III4: [352, 2] };
  function face(c, x, y, r, man, i, mouth) {   // a head from the front.  mouth: what the face does
    const SKIN = ['#8f5b3b', '#c58a60', '#6d452e', '#e2b48c', '#a9714a'], HAIR = ['#1d1410', '#2b1a12', '#120d0b', '#5a3820', '#24160f'], k = (i * 3 + 1) % 5;
    if (!man) oval(c, x, y + r * 0.2, r * 1.12, r * 1.25, HAIR[k]); disc(c, x, y, r, SKIN[k]); c.save(); c.beginPath(); c.arc(x, y, r + 0.6, 0, TAU); c.clip(); c.fillStyle = HAIR[k]; c.fillRect(x - r, y - r - 1, 2 * r, r * 0.55); if (!man) { oval(c, x - r * 0.5, y - r * 0.75, r * 0.7, r * 0.45, HAIR[k], -0.5); oval(c, x + r * 0.5, y - r * 0.75, r * 0.7, r * 0.45, HAIR[k], 0.5); } c.restore();
    [-1, 1].forEach(s => { disc(c, x + s * r * 0.36, y - r * 0.08, r * 0.1, '#14100e'); }); if (!mouth) { c.strokeStyle = '#4a1f18'; c.lineWidth = Math.max(1, r * 0.08); c.beginPath(); c.arc(x, y + r * 0.2, r * 0.38, 0.3, Math.PI - 0.3); c.stroke(); }
  }
  function symbol(c, x, y, s, sign, mark) {
    const round = sign.startsWith('circle'), full = sign.endsWith('F'); c.beginPath(); if (round) c.arc(x, y, s, 0, TAU); else c.rect(x - s * 0.92, y - s * 0.92, s * 1.84, s * 1.84); c.fillStyle = full ? SEA : '#fffdf6'; c.fill(); c.strokeStyle = INK; c.lineWidth = 2.4; c.stroke(); if (mark) text(c, mark, x, y, 16, INK);
  }
  function genes(c, g, x, y) {   // Aa, or two X with their small letter and a Y
    if (!g.x) { text(c, g.g, x, y, 17, RED); return; } const l = [...g.g]; c.font = '600 16px ' + NUM; l.forEach((v, i) => { const X = x + (i ? 9 : -9); if (v === 'Y') text(c, 'Y', X, y, 16, RED); else { text(c, 'X', X - 3, y, 16, RED); text(c, v, X + 6, y - 5, 12, RED); } });
  }
  function tree(c, x0, y0, w, h, b) {   // drawn into this frame, also for the printed sheet
    const X = p => x0 + AT[p][0] / 390 * w, row = h / 3, Y = p => y0 + row * (AT[p][1] + 0.42), s = 16, col = '#5a6f74';
    [['I1', 'I2', ['II2', 'II3', 'II4']], ['II1', 'II2', ['III1', 'III2']], ['II4', 'II5', ['III3', 'III4']]].forEach(([p, q, kids]) => { const m = (X(p) + X(q)) / 2, bar = Y(kids[0]) - s - row * 0.17; line(c, [[X(p), Y(p)], [X(q), Y(q)]], col, 2); line(c, [[m, Y(p)], [m, bar]], col, 2); line(c, [[X(kids[0]), bar], [X(kids[kids.length - 1]), bar]], col, 2); kids.forEach(k => line(c, [[X(k), bar], [X(k), Y(k)]], col, 2)); });
    K.PEOPLE.forEach(p => {
      const x = X(p), y = Y(p), note = b.known ? b.known[p] : K.sign(b.people[p]); if (b.who === p) { box(c, x - 25, y - 23, 50, 62, 8, 'rgba(196,18,106,.14)'); edge(c, x - 25, y - 23, 50, 62, 8, RED, 2.4); }
      if (note) symbol(c, x, y, s, note); else { c.fillStyle = '#fffdf6'; c.fillRect(x - s, y - s, 2 * s, 2 * s); c.setLineDash([4, 4]); edge(c, x - s * 0.92, y - s * 0.92, s * 1.84, s * 1.84, 6, '#7a8d92', 1.8); c.setLineDash([]); text(c, '?', x, y + 1, 19, '#7a8d92'); }
      text(c, K.name(p), x, y + s + 12, 15, INK); if (b.view === 'genes') genes(c, { g: b.people[p].g, x: b.way === 'xlinked' }, x, y + s + 29);
    });
  }
  function family(c, g, b) {
    const W = big(g); if (!b.secret) { paper(c, 8, 10, g.w - 16, g.h - 20); tree(c, W ? 60 : 10, 24, W ? 530 : 370, g.h - 48, b); return; }
    const p = b.people[b.who], [x, y, w, h] = W ? [14, 96, 170, 238] : [10, 8, 370, 108]; paper(c, x, y, w, h); const fx = W ? x + w / 2 : x + 74, fy = W ? y + 66 : y + 50, cx = W ? x + 48 : x + 190, cy = W ? y + 178 : y + 54;
    c.save(); c.beginPath(); c.rect(x, y, w, W ? 124 : h); c.clip(); oval(c, fx, fy + 70, 44, 36, ['#2f6f9c', '#b8472e', '#4f8f3a', '#7a4f9a', '#c58a1c'][K.PEOPLE.indexOf(b.who) % 5]); face(c, fx, fy, 30, p.man, K.PEOPLE.indexOf(b.who)); c.restore();
    text(c, K.name(b.who), W ? x + 26 : x + 26, y + 18, 18, INK); ring(c, cx, cy + (p.man ? 5 : -6), 13, INK, 4); if (p.man) { line(c, [[cx + 9, cy - 4], [cx + 21, cy - 16]], INK, 4); line(c, [[cx + 11, cy - 17], [cx + 22, cy - 17], [cx + 22, cy - 6]], INK, 4); } else { line(c, [[cx, cy + 7], [cx, cy + 28]], INK, 4); line(c, [[cx - 9, cy + 18], [cx + 9, cy + 18]], INK, 4); }
    const mx = W ? x + 122 : x + 298; disc(c, mx, cy, 27, p.has ? '#2f7d4a' : '#8b979a'); c.lineCap = 'round'; if (p.has) line(c, [[mx - 12, cy + 1], [mx - 3, cy + 11], [mx + 13, cy - 10]], '#fff', 6); else { line(c, [[mx - 10, cy - 10], [mx + 10, cy + 10]], '#fff', 6); line(c, [[mx + 10, cy - 10], [mx - 10, cy + 10]], '#fff', 6); } c.lineCap = 'butt';
    const [X, Y, w1, h1] = W ? [198, 14, 440, 410] : [6, 126, 378, 330]; paper(c, X, Y, w1, h1); tree(c, X + 6, Y + 8, w1 - 12, h1 - 12, b);
  }

  // ---------- a class of 25 ----------
  const SHIRT = ['#2f6f9c', '#b8472e', '#4f8f3a', '#7a4f9a', '#c58a1c', '#1f8a86'];
  function rim(c, x, y, r) { ring(c, x, y, r, SEA, 5); ring(c, x, y, r - 3, 'rgba(255,255,255,.7)', 1.4); }
  /* A lens on a scale.  at: the reading in small steps;  u: how wide one small step is;  ten: small steps between two long lines with a number;  name(v): that number;  flat: the scale runs from left to right */
  function lens(c, x, y, r, from, o) {
    c.setLineDash([5, 5]); line(c, [[x, y], from], 'rgba(16,40,47,.5)', 2); c.setLineDash([]); disc(c, from[0], from[1], 4, RED); disc(c, x + 3, y + 5, r + 5, 'rgba(12,44,46,.25)'); c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); c.fillStyle = '#ffe9a8'; c.fillRect(x - r, y - r, 2 * r, 2 * r); if (o.paint) o.paint(x, y, r);
    for (let v = Math.max(0, Math.floor(o.at - r / o.u) - 1); v <= o.at + r / o.u + 1; v++) { const d = (v - o.at) * o.u, l = v % o.ten === 0, half = v % 5 === 0; if (o.flat) { line(c, [[x + d, y - 14], [x + d, y + (l ? 6 : half ? 1 : -4)]], INK, l ? 2 : 1.4); if (l) text(c, o.name(v), x + d, y + 18, 18, INK); } else { line(c, [[x - r * 0.2, y - d], [x - r * 0.2 + (l ? 20 : half ? 15 : 10), y - d]], INK, l ? 2 : 1.4); if (l) text(c, o.name(v), x - r * 0.2 + 25, y - d + 0.5, 18, INK, 'left'); } }
    o.flat ? line(c, [[x, y - r], [x, y + 8]], RED, 2.4) : line(c, [[x - r, y], [x + r * 0.5, y]], RED, 2.4); c.restore(); rim(c, x, y, r);
  }
  function wall(c, g, b) {
    const W = big(g), u = 8, y0 = W ? 368 : 372, Y = v => y0 - (v - b.base) * u, x0 = 42, step = (g.w - x0 - 8) / K.CLASS, r = W ? 9.5 : 6.6, on = typeof b.see === 'number';
    for (let i = 0; i < 7; i++) { c.fillStyle = i % 2 ? 'rgba(15,92,107,.08)' : 'rgba(255,255,255,.55)'; c.fillRect(x0 - 4, Y(b.base + 5 * i + 5), g.w, 5 * u); } if (on) { const v = b.base + K.WIDE * b.see; c.fillStyle = '#ffd9ea'; c.fillRect(x0 - 4, Y(v + 5), g.w, 5 * u); }
    for (let i = 0; i <= 7; i++) { const v = b.base + 5 * i; line(c, [[x0 - 4, Y(v)], [g.w, Y(v)]], on && (i === b.see || i === b.see + 1) ? RED : '#7fa3a5', on && (i === b.see || i === b.see + 1) ? 2 : 1.2); text(c, String(v), x0 - 8, Y(v), 15, INK, 'right'); } text(c, 'cm', x0 - 8, Y(b.base + 35) - 17, 14, INK, 'right');
    let goal = null; b.list.forEach((v, i) => { const x = x0 + step * (i + 0.5), y = Y(v); c.globalAlpha = 0.62; box(c, x - step * 0.46, y + r * 2.35, step * 0.92, g.h, step * 0.44, SHIRT[(i * 5) % 6]); c.globalAlpha = 1; c.fillStyle = '#8a5a3c'; c.fillRect(x - r * 0.35, y + r * 1.7, r * 0.7, r); face(c, x, y + r + 0.8, r, i % 2 === 0, i, W ? 0 : 1); line(c, [[x - step * 0.42, y], [x + step * 0.42, y]], RED, 1.8); if (v === K.reading(b)) goal = [x, y, i]; });
    if (!on && goal) { const [x, y] = goal, lx = x < g.w / 2 ? g.w - 66 : 110, ly = 55; lens(c, lx, ly, 48, [x, y], { at: K.reading(b), u: 11, ten: 5, name: String }); }
    c.fillStyle = '#8c5d2c'; c.fillRect(0, g.h - 26, g.w, 26); c.fillStyle = '#c08a4f'; c.fillRect(0, g.h - 26, g.w, 4);
  }
  const SHADE = [['#a86f49', '#d9b08e'], ['#8f5b3b', '#c79877']];
  function hand(c, x, y, w, k) {   // a hand spread on the ruler, w wide from the tip of the thumb (x, y) to the tip of the little finger
    const [s, nail] = SHADE[k], at = (u, v) => [x + w * u, y + w * v], F = [[[0.36, 0.5], [0.2, 0.2], [0.065, 0.045], 0.13], [[0.38, 0.3], [0.32, 0], [0.27, -0.33], 0.115], [[0.5, 0.28], [0.5, -0.05], [0.5, -0.42], 0.12], [[0.61, 0.3], [0.67, 0], [0.72, -0.32], 0.115], [[0.68, 0.42], [0.83, 0.18], [0.955, 0.035], 0.1]];
    limb(c, [at(0.5, 0.6), at(0.5, 1.6)], s, w * 0.3); oval(c, ...at(0.51, 0.5), w * 0.235, w * 0.25, s); F.forEach(([a, m, z, t]) => { limb(c, [at(...a), at(...m), at(...z)], s, w * t); });
    F.forEach(([, m, z, t]) => { const a = Math.atan2(z[1] - m[1], z[0] - m[0]); oval(c, ...at(z[0] + 0.012 * Math.cos(a), z[1] + 0.012 * Math.sin(a)), w * t * 0.36, w * t * 0.28, nail, a); });
  }
  function span(c, g, b) {
    const W = big(g), v = K.reading(b), u = W ? 18 : 14.6, x0 = W ? 70 : 16, ry = W ? 288 : 262, end = x0 + v * u, a = W ? 70 : 28, z = g.w - (W ? 70 : 28), X = q => a + (q - 13) / 9 * (z - a);
    paper(c, W ? 40 : 8, 12, g.w - (W ? 80 : 16), 64); line(c, [[a, 44], [z, 44]], INK, 2); for (let q = 13; q <= 22; q++) { line(c, [[X(q), 44], [X(q), 51]], INK, 2); text(c, String(q), X(q), 62, 15, INK); } b.list.forEach(q => { const me = q === v; line(c, [[X(q), me ? 20 : 28], [X(q), 44]], me ? RED : SEA, me ? 4 : 2.4); });
    box(c, x0 - 8, ry + 5, 23 * u + 16, 42, 4, 'rgba(50,26,6,.3)'); box(c, x0 - 8, ry, 23 * u + 16, 42, 4, '#ffe9a8'); edge(c, x0 - 8, ry, 23 * u + 16, 42, 4, '#b98a2a', 1.5); for (let q = 0; q <= 230; q += 5) { const l = q % 10 === 0; line(c, [[x0 + q / 10 * u, ry + 42], [x0 + q / 10 * u, ry + (l ? 30 : 35)]], INK, l ? 1.6 : 1); if (q % 50 === 0) text(c, String(q / 10), x0 + q / 10 * u, ry + 19, 15, INK); }
    hand(c, x0, ry - 6, v * u, b.see === 'small' ? 1 : 0); [x0, end].forEach(q => line(c, [[q, ry - 34], [q, ry + 42]], RED, 2));
    lens(c, W ? 580 : 328, W ? 372 : 398, 56, [end, ry + 38], { flat: true, at: v * 10, u: 9, ten: 10, name: q => String(q / 10) });
  }
  function tongue(c, x, y, r, rolled) {
    oval(c, x, y + r * 0.42, r * 0.44, r * 0.2, '#4a1118'); if (!rolled) { c.fillStyle = '#e8748a'; c.beginPath(); c.moveTo(x - r * 0.36, y + r * 0.42); c.quadraticCurveTo(x - r * 0.42, y + r * 1.12, x, y + r * 1.14); c.quadraticCurveTo(x + r * 0.42, y + r * 1.12, x + r * 0.36, y + r * 0.42); c.fill(); line(c, [[x, y + r * 0.52], [x, y + r * 0.96]], '#c04e66', Math.max(1, r * 0.06)); return; }
    disc(c, x, y + r * 0.72, r * 0.36, '#e8748a'); disc(c, x, y + r * 0.68, r * 0.2, '#5a1420'); c.fillStyle = '#5a1420'; c.fillRect(x - r * 0.08, y + r * 0.34, r * 0.16, r * 0.3);   // the sides are turned up, so the tongue looks like a tube
  }
  function crowd(c, g, b) {
    const W = big(g), cw = (g.w - 18) / 5, ch = (g.h - 18) / 5, r = W ? 27 : 25; paper(c, 5, 5, g.w - 10, g.h - 10); b.cards.forEach((k, i) => { const x = 9 + cw * (i % 5 + 0.5), y = 9 + ch * (Math.floor(i / 5) + 0.5), t = b.feature === 'tongue'; face(c, t ? x : x - (W ? 26 : 18), y - (t ? 9 : 2), t ? r : 17, i % 2 === 0, i, t); if (t) tongue(c, x, y - 9, r, k === 'can'); else { const X = x + (W ? 26 : 18); box(c, X - 17, y - 14, 34, 30, 5, '#fff3cf'); edge(c, X - 17, y - 14, 34, 30, 5, '#b98a2a', 1.4); text(c, k, X, y + 1.5, 20, INK); } });
  }
  function bars(c, g, b) {   // Explore Mode: a chart of the class
    const W = big(g), x0 = W ? 60 : 38, x1 = g.w - 20, y1 = g.h - 62, y0 = 56, o = K.sample(b.feature, b.size, b.seed), keys = Object.keys(o), top = Math.max(...Object.values(o)), smooth = b.feature === 'height' || b.feature === 'hand', w = (x1 - x0) / keys.length, k = b.busy ? b.q : 1; paper(c, 8, 8, g.w - 16, g.h - 16);
    line(c, [[x0, y0 - 14], [x0, y1], [x1, y1]], INK, 2); keys.forEach((key, i) => { const h = (y1 - y0) * o[key] / top * k, x = x0 + w * i, pad = smooth ? 0 : w * 0.2; c.fillStyle = smooth ? '#4aa3a0' : ['#2f6f9c', '#b8472e', '#4f8f3a', '#7a4f9a'][i]; c.fillRect(x + pad, y1 - h, w - 2 * pad, h); if (smooth) { c.strokeStyle = '#fff'; c.lineWidth = 1.2; c.strokeRect(x, y1 - h, w, h); } text(c, String(o[key]), x + w / 2, y1 - h - 11, W ? 17 : 15, INK); if (b.feature === 'blood') text(c, key, x + w / 2, y1 + 18, 20, INK); if (b.feature === 'tongue') { face(c, x + w / 2, y1 + 22, 15, true, 3, 1); tongue(c, x + w / 2, y1 + 22, 15, key === 'can'); } });
    if (smooth) { const [from, step] = K.BAND[b.feature]; for (let i = 0; i <= keys.length; i += 2) text(c, String(from + step * i), x0 + w * i, y1 + 16, 15, INK); text(c, 'cm', x1 - 2, y1 + 36, 15, INK, 'right'); }
  }
  const board = b => (b.kind === 'class' && b.secret && b.feature === 'height' ? 'wall' : 'table');
  function bench(c, g, b) { ({ cross, dish, family, class: () => (b.secret ? { height: wall, hand: span, blood: crowd, tongue: crowd }[b.feature] : bars)(c, g, b) })[b.kind](c, g, b); }

  const api = { TALL, WIDE, room, bench, tree, board, seed };
  root.TraitsDraw = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
