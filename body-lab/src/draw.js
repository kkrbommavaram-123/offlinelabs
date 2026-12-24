/* Pictures of the nine benches. Knows nothing about words: it is given what stands on the bench (b), how far the waiting has gone (b.q, 0 to 1) and whether it is going on (b.busy).
   b.secret: in Practical Mode nothing in the picture gives the answer away. b.name: the letter on the jar, the bottle or the leg.
   Sizes are in scene units: 390 x 464 on a phone and 650 x 440 on a wide screen. Only letters, numbers and units are written on the canvas. */
(function (root) {
  const K = root.BodyKernel || require('./kernel.js');
  const TAU = Math.PI * 2, NUM = '"OL Barlow", "Segoe UI", Roboto, sans-serif', INK = '#10282f', RED = '#c4126a';
  const TALL = { w: 390, h: 464, desk: 402, mid: 195 }, WIDE = { w: 650, h: 440, desk: 376, mid: 325 }, big = g => g.w > 500;

  // ---------- brush helpers ----------
  function lin(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; }
  function box(c, x, y, w, h, r, fill) { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
  function disc(c, x, y, r, fill) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function ring(c, x, y, r, col, width) { c.strokeStyle = col; c.lineWidth = width; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); }
  function oval(c, x, y, a, b, fill, turn = 0) { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, a, b, turn, 0, TAU); c.fill(); }
  function line(c, pts, color, width) { c.strokeStyle = color; c.lineWidth = width; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.stroke(); }
  function limb(c, pts, color, width) { c.lineCap = 'round'; c.lineJoin = 'round'; line(c, pts, color, width); c.lineCap = 'butt'; c.lineJoin = 'miter'; }
  function poly(c, pts, fill) { c.fillStyle = fill; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.closePath(); c.fill(); }
  function text(c, s, x, y, size, color, align) { c.font = '600 ' + size + 'px ' + NUM; c.fillStyle = color; c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); }
  function dash(c, pts, color, width) { c.setLineDash([5, 5]); line(c, pts, color, width); c.setLineDash([]); }
  const part = (hex, s) => parseInt(hex.slice(1), 16) >> s & 255, hexOf = v => '#' + v.map(x => Math.round(x).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, q) => hexOf([16, 8, 0].map(s => part(a, s) + (part(b, s) - part(a, s)) * q));
  const step = (q, a, b) => { const x = Math.max(0, Math.min(1, (q - a) / (b - a))); return x * x * (3 - 2 * x); };
  // The same scatter every time, so that nothing flickers between frames.
  const SPOT = []; { let a = 11; const rnd = () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; for (let i = 0; i < 160; i++) SPOT.push({ u: rnd() * 2 - 1, v: rnd(), r: rnd(), p: rnd() * TAU }); }
  const SKIN = { a: ['#8f5b3b', '#a86f49', '#74452a'], b: ['#c58a60', '#d9a47b', '#a86e47'], c: ['#6d452e', '#855839', '#52311e'] };   // base, light, dark

  // ---------- room: painted once ----------
  function room(c, g) {
    const { w, h, desk: D } = g, dado = D - 118; c.clearRect(0, 0, w, h);
    c.fillStyle = lin(c, 0, 0, 0, dado, ['#e3f0f2', '#cfe3e6']); c.fillRect(0, 0, w, dado);
    c.fillStyle = lin(c, 0, dado, 0, D, ['#8fb9b4', '#74a39d']); c.fillRect(0, dado, w, D - dado); c.fillStyle = '#0f5c6b'; c.fillRect(0, dado - 7, w, 7); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(0, dado - 7, w, 1.5);
    poly(c, [[w * 0.56, 0], [w, 0], [w, D * 0.6], [w * 0.7, D]], 'rgba(255,255,244,.35)');
    const y = 60, S = i => w * [0.1, 0.27, 0.42, 0.66, 0.8, 0.92][i], under = (x, a) => oval(c, x + 2, y, a, 3, 'rgba(20,50,56,.25)');
    under(S(0), 20); disc(c, S(0), y - 16, 16, '#e0813a'); [[0, 0], [1, 0], [0, 1]].forEach(([a, b]) => { c.strokeStyle = '#7c3c12'; c.lineWidth = 1.6; c.beginPath(); c.ellipse(S(0), y - 16, a ? 16 : b ? 6 : 16, a ? 5 : b ? 16 : 0.1, a ? 0.3 : 0, 0, TAU); c.stroke(); });   // a ball
    [['#c4442e', 34, 10], ['#2f6f9c', 40, 8], ['#e2b13c', 31, 9]].reduce((b, [col, a, t]) => { box(c, S(1) - a / 2, y - b - t, a, t, 2, col); box(c, S(1) - a / 2 + 3, y - b - t + 2, a - 4, t - 4, 1, 'rgba(255,253,242,.75)'); return b + t; }, 0);
    under(S(2), 11); box(c, S(2) - 9, y - 34, 18, 34, 5, 'rgba(120,190,214,.9)'); box(c, S(2) - 5, y - 41, 10, 8, 2, '#0f5c6b'); box(c, S(2) - 6, y - 28, 3, 22, 1, 'rgba(255,255,255,.7)');
    box(c, S(3) - 22, y - 30, 44, 30, 4, '#f4f7f4'); box(c, S(3) - 8, y - 35, 16, 6, 3, '#c9d4d2'); box(c, S(3) - 3, y - 24, 6, 18, 1, '#2f8f5b'); box(c, S(3) - 9, y - 18, 18, 6, 1, '#2f8f5b');   // a first-aid box
    [['#d0305c', S(4)], ['#4f9a3f', S(5)]].forEach(([col, x]) => { under(x, 12); box(c, x - 10, y - 27, 20, 27, 4, 'rgba(240,248,250,.95)'); box(c, x - 8, y - 18, 16, 16, 3, col); box(c, x - 5, y - 36, 10, 10, 2, '#7a5a34'); });
    box(c, 0, y, w, 8, 0, lin(c, 0, y, 0, y + 8, ['#7d5a3a', '#573a20'])); c.fillStyle = 'rgba(20,50,56,.14)'; c.fillRect(0, y + 8, w, 7);
    c.fillStyle = lin(c, 0, D - 30, 0, D, ['rgba(10,40,46,0)', 'rgba(10,40,46,.25)']); c.fillRect(0, D - 30, w, 30);
    c.fillStyle = lin(c, 0, D, 0, h, ['#c08a4f', '#8c5d2c']); c.fillRect(0, D, w, h - D); c.fillStyle = '#e4b57c'; c.fillRect(0, D, w, 2.5); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(0, D + 2.5, w, 3);
  }
  const card = (c, x, y, w, h) => { box(c, x + 4, y + 5, w, h, 4, 'rgba(12,44,46,.24)'); box(c, x, y, w, h, 4, lin(c, 0, y, 0, y + h, ['#ffffff', '#f6f6ee'])); };
  function label(c, s, x, y, size = 16) { if (!s) return; c.font = '600 ' + size + 'px ' + NUM; const w = c.measureText(s).width + 16; box(c, x - w / 2 + 1, y - 10, w, 23, 4, 'rgba(60,30,6,.3)'); box(c, x - w / 2, y - 12, w, 23, 4, '#fffdf2'); text(c, s, x, y, size, INK); }
  function pill(c, x, y, s) {   // a small clock and the time that has passed
    c.font = '600 16px ' + NUM; const w = c.measureText(s).width + 42; box(c, x - w / 2, y - 15, w, 30, 15, '#083f4b'); disc(c, x - w / 2 + 16, y, 9, '#fffdf2'); line(c, [[x - w / 2 + 16, y - 6], [x - w / 2 + 16, y], [x - w / 2 + 20, y + 3]], RED, 2); text(c, s, x + 12, y + 0.5, 16, '#fff');
  }

  // ---------- instruments and glass ----------
  function rim(c, x, y, r) { ring(c, x, y, r, '#0f5c6b', 5); ring(c, x, y, r - 3, 'rgba(255,255,255,.7)', 1.4); }
  // A round picture that shows a small place larger
  function look(c, x, y, r, from, paint) { if (from) { dash(c, [[x, y], from], 'rgba(16,40,47,.45)', 2); disc(c, from[0], from[1], 4, RED); } disc(c, x + 3, y + 5, r + 5, 'rgba(12,44,46,.25)'); c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); c.fillStyle = '#fffdf6'; c.fillRect(x - r, y - r, 2 * r, 2 * r); paint(x, y, r); c.restore(); rim(c, x, y, r); }
  /* A lens on a scale.  at: the reading in small steps;  u: how wide one small step is;  ten: small steps between two long lines with a number;  name(v): that number;  flat: the scale runs from left to right */
  function lens(c, x, y, r, from, o) {
    look(c, x, y, r, from, () => {
      box(c, o.flat ? x - r : x - r * 0.35, y - (o.flat ? 14 : r), 2 * r, 2 * r, 0, '#ffe9a8');
      for (let v = Math.max(0, Math.floor(o.at - r / o.u) - 1); v <= o.at + r / o.u + 1; v++) {
        const d = (v - o.at) * o.u, l = v % o.ten === 0, half = v % 5 === 0;
        if (o.flat) { line(c, [[x + d, y - 14], [x + d, y + (l ? 5 : half ? 1 : -4)]], INK, l ? 2 : 1.4); if (l) text(c, o.name(v), x + d, y + 16, 18, INK); }
        else { const X = x - r * 0.35, Y = y + (o.down ? 1 : -1) * d; line(c, [[X, Y], [X + (l ? 24 : half ? 18 : 12), Y]], INK, l ? 2 : 1.4); if (l) text(c, o.name(v), X + 29, Y + 0.5, 18, INK, 'left'); }
      }
      line(c, o.flat ? [[x, y - r], [x, y - 8]] : [[x - r, y], [x - r * 0.35 + 8, y]], RED, 2.5);
    }); label(c, o.unit, x, y + r + 6);
  }
  function person(c, x, y, s, pose, t = 0) {   // a small figure that sits, stands, walks or runs; y: the ground
    const P = (a, b) => [x + a * s, y - b * s], L = (pts, col, w) => limb(c, pts.map(p => P(...p)), col, w * s), swing = Math.sin(t * (pose === 'run' ? 11 : 6)), [m, , d] = SKIN.a, top = '#d0305c', low = '#24506b';
    if (pose === 'sit') { box(c, x - 20 * s, y - 26 * s, 30 * s, 5 * s, 2, '#7a5a34'); L([[-17, 0], [-17, 24]], '#7a5a34', 4); L([[8, 0], [8, 24]], '#7a5a34', 4); L([[-8, 31], [13, 31], [14, 3]], low, 8); L([[-8, 34], [-8, 56]], top, 13); L([[-8, 54], [4, 42], [12, 36]], m, 5); disc(c, ...P(-7, 73), 9.5 * s, m); disc(c, ...P(-9, 77), 8 * s, '#2b1a12'); disc(c, ...P(-5, 71), 7.5 * s, m); return; }
    const k = pose === 'stand' ? 0 : pose === 'walk' ? 9 : 16, lean = pose === 'run' ? 7 : 0, a = k * (t ? swing : 0.8);
    L([[0, 36], [-a * 0.7, 18], [-a - (k ? 5 : 3), 2 + (k && a > 0 ? 4 : 0)]], mix(low, '#000000', 0.25), 7); L([[lean, 58], [lean - a * 0.8 - 2, 46], [lean - a * 0.6 + (k ? 6 : 0), 36]], d, 5); L([[0, 36], [a * 0.9 + (k ? 3 : 0), 20], [a + (k ? 1 : 3), 2 + (k && a < 0 ? 4 : 0)]], low, 7); L([[0, 38], [lean, 58]], top, 13); L([[lean, 58], [lean + a * 0.8 + 2, 46], [lean + a * 0.6 + (k ? 8 : 0), 38]], m, 5);
    disc(c, ...P(lean + 2, 76), 9.5 * s, m); disc(c, ...P(lean, 80), 8 * s, '#2b1a12'); disc(c, ...P(lean + 4, 74), 7.5 * s, m);
  }
  function arrow(c, x, y, a, len, col) { c.save(); c.translate(x, y); c.rotate(a); line(c, [[0, 0], [len - 8, 0]], col, 4); poly(c, [[len, 0], [len - 12, -8], [len - 12, 8]], col); c.restore(); }

  // ---------- counting the pulse ----------
  function pulseBench(c, g, b, time) {
    const D = g.desk, W = big(g), x = W ? 250 : 168, y = D - 46, n = K.shown(b, b.busy ? b.q : 0), all = K.beats(b), f = b.busy ? (b.q * all) % 1 : 0, throb = b.busy ? Math.max(0, 1 - f * 4) : 0, [m, li, d] = SKIN.b, [m2, li2, d2] = SKIN.a;
    card(c, W ? 40 : 14, D - 302, W ? 570 : 362, 298);
    // who is it? Sitting before the run, or standing some minutes after it
    const px = W ? 120 : 72, rest = b.when === 'rest'; box(c, px - 46, D - 146, 92, 6, 3, '#c9d4d2'); person(c, px, D - 146, 1.25, rest ? 'sit' : b.when === 0 ? 'run' : 'stand', 0); if (!rest) label(c, b.when + ' min', px, D - 272);
    // the arm on a cushion, palm up, and two fingers of a friend on the wrist below the thumb
    box(c, -8, y + 14, x + 168, 26, 12, '#5b86a0'); limb(c, [[-20, y], [x + 8, y + 2]], d, 46); limb(c, [[-20, y - 2], [x + 8, y]], m, 42); limb(c, [[-20, y - 11], [x, y - 10]], li, 9);
    [[-14, 62], [-4, 74], [6, 70], [15, 56]].forEach(([dy, len]) => { limb(c, [[x + 64, y + dy], [x + 74 + len, y + dy * 1.5]], d, 14); limb(c, [[x + 64, y + dy - 1], [x + 74 + len, y + dy * 1.5 - 1]], m, 12); }); oval(c, x + 52, y + 1, 40, 25, m); limb(c, [[x + 30, y - 14], [x + 58, y - 34], [x + 76, y - 38]], d, 15); limb(c, [[x + 30, y - 14], [x + 58, y - 35], [x + 76, y - 39]], m, 12.5); line(c, [[x + 30, y - 2], [x + 52, y + 12]], d, 1.4); line(c, [[x + 13, y - 17], [x + 14, y + 17]], d, 1.4);
    const s = [x - 6, y - 13]; if (throb) ring(c, s[0], s[1], 14 + 12 * (1 - throb), 'rgba(196,18,106,' + (throb * 0.8).toFixed(2) + ')', 3);
    limb(c, [[x + 60, y - 150], [x + 36, y - 96]], '#2f8f7c', 40); limb(c, [[x + 40, y - 92], [x + 32, y - 74]], d2, 34); [[8, 0], [-9, -2]].forEach(([dx, dy]) => { const e = [s[0] + dx, s[1] - 6 + dy - throb * 2.5]; limb(c, [[x + 28 + dx * 0.8, y - 76], [x + 8 + dx, y - 46], e], d2, 15); limb(c, [[x + 28 + dx * 0.8, y - 77], [x + 8 + dx, y - 47], e], m2, 12); limb(c, [[e[0] - 1, e[1] - 1], [e[0] - 1, e[1] + 1]], li2, 7); });
    // the stopwatch and the counter
    const X = W ? 500 : 306, Y = W ? D - 196 : 174, R = 50, a = -Math.PI / 2, on = b.n ? 1 : b.busy ? b.q : 0; box(c, X - 7, Y - R - 16, 14, 14, 3, '#7d9198'); disc(c, X + 3, Y + 5, R + 4, 'rgba(12,44,46,.25)'); disc(c, X, Y, R + 4, '#7d9198'); disc(c, X, Y, R, '#fffdf6');
    c.fillStyle = 'rgba(196,18,106,.2)'; c.beginPath(); c.moveTo(X, Y); c.arc(X, Y, R - 3, a, a + on * TAU / 4); c.closePath(); c.fill(); for (let i = 0; i < 12; i++) { const t = a + i / 12 * TAU, q = i % 3 ? 7 : 12; line(c, [[X + Math.cos(t) * (R - 2), Y + Math.sin(t) * (R - 2)], [X + Math.cos(t) * (R - 2 - q), Y + Math.sin(t) * (R - 2 - q)]], INK, i % 3 ? 1.3 : 2.4); if (i % 3 === 0) text(c, String(i * 5 || 60), X + Math.cos(t) * (R - 21), Y + Math.sin(t) * (R - 21), 13, INK); }
    line(c, [[X, Y], [X + Math.cos(a + on * TAU / 4) * (R - 30), Y + Math.sin(a + on * TAU / 4) * (R - 30)]], RED, 3); disc(c, X, Y, 4, RED); label(c, 's', X, Y + R + 8);
    const cx = W ? 376 : 196, cy = W ? D - 212 : 158; box(c, cx - 38 + 3, cy - 28 + 4, 76, 62, 12, 'rgba(12,44,46,.25)'); box(c, cx - 38, cy - 28, 76, 62, 12, lin(c, 0, cy - 28, 0, cy + 34, ['#40545b', '#22343a'])); box(c, cx - 9, cy - 38, 18, 12, 4, throb > 0.3 ? RED : '#c3d0d5'); box(c, cx - 28, cy - 17, 56, 38, 5, '#fffdf2'); text(c, String(n), cx, cy + 3, 32, INK);
  }

  // ---------- breathing through two flasks ----------
  const FOG = { clear: 0, cloudy: 0.55, milky: 1 };
  function flask(c, x, base, fog, letter, chosen) {
    const top = base - 128, liquid = mix('#cfe6ec', '#fbfbf6', fog), glass = 'rgba(92,128,138,.85)', body = [[x - 13, top], [x - 13, top + 42], [x - 48, base - 6], [x + 48, base - 6], [x + 13, top + 42], [x + 13, top]];
    oval(c, x + 4, base - 2, 54, 7, 'rgba(0,0,0,.25)'); poly(c, body, 'rgba(236,246,249,.6)'); const lv = base - 58, k = (lv - top - 42) / (base - 6 - top - 42); poly(c, [[x - 13 - 35 * k, lv], [x + 13 + 35 * k, lv], [x + 47, base - 7], [x - 47, base - 7]], liquid);
    c.globalAlpha = 1 - 0.97 * fog; c.lineCap = 'round'; line(c, [[x - 11, base - 40], [x + 11, base - 18]], INK, 4.5); line(c, [[x + 11, base - 40], [x - 11, base - 18]], INK, 4.5); c.lineCap = 'butt'; c.globalAlpha = 1;   // a cross on the paper behind the flask
    c.lineJoin = 'round'; c.strokeStyle = glass; c.lineWidth = 3; c.beginPath(); body.forEach((p, i) => { i ? c.lineTo(...p) : c.moveTo(...p); }); c.stroke(); c.lineJoin = 'miter'; box(c, x - 16, top - 4, 32, 16, 3, '#8b5a33'); label(c, letter, x, base + 22); if (chosen) { c.strokeStyle = RED; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 30, base + 36); c.lineTo(x + 30, base + 36); c.stroke(); }
  }
  function airBench(c, g, b, time) {
    const D = g.desk, W = big(g), mx = W ? 236 : 146, gap = W ? 104 : 76, base = D - 6, X = { P: mx - gap, Q: mx + gap }, q = b.n ? 1 : b.busy ? b.q : 0, hy = D - 246, breath = b.busy ? (q * b.breaths) % 1 : 0, into = b.busy && breath < 0.5, out = b.busy && breath >= 0.5, done = b.breaths * q;
    const fogOf = u => (u !== b.out ? 0 : FOG[K.milk({ ...b, flask: u, n: 1 })] * (b.n ? 1 : step(done, b.m * 0.15, b.breaths))); card(c, W ? 40 : 10, D - 304, W ? 392 : 272, 302);
    const pipe = (pts, w = 6) => { limb(c, pts, '#7fa3ad', w); limb(c, pts, 'rgba(238,248,250,.95)', w - 3); };
    ['P', 'Q'].forEach(u => {   // where air bubbles: a long tube ends in the limewater, a short one above it
      const x = X[u], s = u === 'P' ? 1 : -1, isOut = u === b.out, t = base - 128, deep = base - 20, high = base - 88; flask(c, x, base, fogOf(u), u, u === b.flask);
      pipe([[mx, hy + 62], [mx, t - 26], [x + 6 * s, t - 26], [x + 6 * s, isOut ? deep : high]]); pipe([[x - 34 * s, t - 14], [x - 6 * s, t - 14], [x - 6 * s, isOut ? high : deep]]);
      if (isOut ? out : into) for (let i = 0; i < 7; i++) { const p = (time * 1.5 + i / 7) % 1, z = SPOT[i * 3]; ring(c, x + (isOut ? 6 : -6) * s + z.u * 7 * p, deep - 4 - p * 34, 2.2 + 2 * z.r, 'rgba(60,110,124,.8)', 1.4); }
      if (isOut ? out : into) arrow(c, isOut ? x - 36 * s : x - 62 * s, t - 14, (isOut ? s > 0 : s < 0) ? Math.PI : 0, 24, RED);
    });
    // the head: it breathes through the mouth
    const [m, li, d] = SKIN.b; oval(c, mx, hy, 42, 48, d); oval(c, mx, hy - 1, 40, 46, m); c.save(); c.beginPath(); c.ellipse(mx, hy - 1, 41, 47, 0, 0, TAU); c.clip(); oval(c, mx, hy - 40, 48, 30, '#2b1a12'); c.restore(); [-1, 1].forEach(s => { oval(c, mx + s * 41, hy + 2, 6, 10, m); c.strokeStyle = '#2b1a12'; c.lineWidth = 2.4; c.beginPath(); c.arc(mx + s * 16, hy - 3, 6, 0.2, Math.PI - 0.2); c.stroke(); });
    oval(c, mx, hy + 11, 6, 8, d); oval(c, mx, hy + 9, 5, 7.5, li); oval(c, mx, hy + 31, 10, 7, '#7b2f2c'); pipe([[mx, hy + 31], [mx, hy + 66]], 9); if (out) [-1, 1].forEach(s => oval(c, mx + s * 22, hy + 24, 9, 7, li));
    const fog = fogOf(b.flask), Lx = W ? 536 : 332, Ly = W ? D - 200 : 178, r = W ? 72 : 50; look(c, Lx, Ly, r, [X[b.flask] + 14, base - 34], (x, y) => { box(c, x - r, y - r, 2 * r, 2 * r, 0, mix('#cfe6ec', '#fbfbf6', fog)); c.globalAlpha = 1 - 0.97 * fog; const k = r * 0.5; c.lineCap = 'round'; line(c, [[x - k, y - k], [x + k, y + k]], INK, r * 0.18); line(c, [[x + k, y - k], [x - k, y + k]], INK, r * 0.18); c.lineCap = 'butt'; c.globalAlpha = 1; for (let i = 0; i < 60 * fog; i++) { const s = SPOT[i * 2]; disc(c, x + s.u * r, y - r + s.v * 2 * r, 1.6 + s.r * 2.4, 'rgba(255,255,255,.75)'); } }); label(c, b.flask, Lx, Ly + r + 6);
  }

  // ---------- a trace of the breath on paper ----------
  function breathBench(c, g, b, time) {
    const D = g.desk, W = big(g), x0 = W ? 92 : 54, x1 = W ? 592 : 366, y1 = D - (W ? 122 : 132), y0 = D - 292, top = 3, X = s => x0 + s / K.TRACE * (x1 - x0), Y = l => y1 - l / top * (y1 - y0), q = b.n ? 1 : b.busy ? b.q : 0, n = b.c[b.when], dep = b.d[b.when];
    card(c, x0 - 42, y0 - 14, x1 - x0 + 54, y1 - y0 + 44); box(c, x0, y0, x1 - x0, y1 - y0, 0, '#fff9f3');
    for (let v = 0; v <= 30; v++) line(c, [[X(v), y0], [X(v), y1]], v % 5 ? 'rgba(214,120,110,.18)' : 'rgba(214,120,110,.5)', 1); for (let v = 0; v <= 30; v++) line(c, [[x0, Y(v / 10)], [x1, Y(v / 10)]], v % 5 ? 'rgba(214,120,110,.18)' : 'rgba(214,120,110,.5)', 1);
    for (let v = 0; v <= 30; v += 10) text(c, String(v), X(v), y1 + 13, 13, INK); text(c, 's', x1 - 34, y1 + 13, 13, INK); for (let v = 0; v <= 3; v++) text(c, String(v), x0 - 9, Y(v), 13, INK, 'right'); text(c, 'L', x0 - 24, Y(2.5), 13, INK);
    const f = s => dep * (0.5 - 0.5 * Math.cos(s / K.TRACE * n * TAU)), end = K.TRACE * q, pts = []; for (let s = 0; s <= end + 1e-6; s += 0.1) pts.push([X(s), Y(f(s))]); if (pts.length > 1) { c.lineJoin = 'round'; line(c, pts, '#1b3f8f', 2.2); c.lineJoin = 'miter'; }
    // the person, the hose and the box whose lid goes up and down
    const now = q ? f(end) : 0, px = W ? 150 : 62, bx = W ? 330 : 176; person(c, px, D - 4, W ? 1.12 : 1.05, 'sit'); if (b.when !== 'rest') { person(c, px + 58, D - 4, 0.62, b.when, 0.13); }
    const hy = D - 4 - 71 * (W ? 1.12 : 1.05), lid = D - 44 - now * 14; limb(c, [[px + 4, hy], [px + 34, hy - 8], [bx - 46, D - 78], [bx - 28, D - 34]], '#5f7177', 7); limb(c, [[px + 4, hy], [px + 34, hy - 8], [bx - 46, D - 78], [bx - 28, D - 34]], '#c3d0d5', 3.5);
    box(c, bx - 30, lid, 62, 26, 4, '#e8a03c'); box(c, bx - 36, D - 46, 74, 44, 5, lin(c, 0, D - 46, 0, D - 2, ['#c3d0d5', '#7d9198'])); line(c, [[bx + 22, lid], [bx + 22, lid - 12]], INK, 2); disc(c, X(end), Y(now), 4.5, RED); if (q) dash(c, [[X(end), Y(now)], [X(end), y1 + 24]], 'rgba(196,18,106,.35)', 1.5);
    const Lx = W ? 520 : 312, Ly = D - (W ? 62 : 64), r = 48;
    if (b.what === 'depth' && b.n) { const s = K.TRACE / n / 2; dash(c, [[x0, Y(dep)], [X(s), Y(dep)]], RED, 2); lens(c, Lx, Ly, r, [x0, Y(dep)], { at: dep * 10, u: 11, ten: 5, name: v => String(v / 10), unit: 'L' }); }
    if (b.what === 'count' && b.n) { line(c, [[x0, y0 + 4], [x0, y0 - 6], [x1, y0 - 6], [x1, y0 + 4]], RED, 2.4); label(c, '30 s', (x0 + x1) / 2, y0 - 4); }
  }

  // ---------- a model of the chest ----------
  function balloon(c, x, y, s, ghost) { const a = 12 + 17 * s, h = 20 + 27 * s; if (ghost) { c.setLineDash([4, 4]); c.strokeStyle = 'rgba(16,40,47,.6)'; c.lineWidth = 1.6; c.beginPath(); c.ellipse(x, y + 26, 18, 30, 0, 0, TAU); c.stroke(); c.setLineDash([]); } poly(c, [[x - 4, y - 8], [x + 4, y - 8], [x + 6, y + 4], [x - 6, y + 4]], '#a81f3d'); oval(c, x, y + h - 3, a, h, lin(c, x - a, 0, x + a, 0, ['#c22a4c', '#ef6d84', '#b5213f'])); oval(c, x - a * 0.35, y + h * 0.6, a * 0.2, h * 0.3, 'rgba(255,255,255,.55)', 0.2); }
  function uTube(c, x, y, s, diff, wide) {   // a bent tube with coloured water; its left arm leads into the jar. diff: how far the pressure in the jar is below that outside
    const W = 15 * s * (wide || 1), a = [[x, y], [x, y + 86 * s], [x + 40 * s, y + 86 * s], [x + 40 * s, y]], lv = y + 48 * s; limb(c, a, '#7fa3ad', W + 3); limb(c, a, '#eef8fa', W - 1); c.save(); c.beginPath(); c.rect(x - W, lv - diff * s, 20 * s + W, 200 * s); c.rect(x + 20 * s, lv + diff * s, 20 * s + W, 200 * s); c.clip(); limb(c, a, '#2f6f9c', W - 2); c.restore();
    [[x, lv - diff * s], [x + 40 * s, lv + diff * s]].forEach(p => line(c, [[p[0] - W * 0.45, p[1]], [p[0] + W * 0.45, p[1]]], '#163f5e', 2));
  }
  function jarBench(c, g, b) {
    const D = g.desk, W = big(g), x = W ? 210 : 122, q = K.ease(b.n ? 1 : b.busy ? b.q : 0), up = b.push === 'up', low = D - 84, top = D - 268, dy = (up ? -30 : 40) * q, fill = 0.35 + (b.type === 'tight' ? (up ? -0.35 : 0.65) * q : 0), diff = { tight: 7, hole: 0, blocked: 27 }[b.type] * q * (up ? -1 : 1), see = !b.secret;
    card(c, x - 112, D - 304, W ? 420 : 258, 302); c.beginPath(); c.moveTo(x - 80, low); c.lineTo(x - 80, top + 74); c.bezierCurveTo(x - 80, top + 20, x - 40, top + 14, x - 18, top + 10); c.lineTo(x + 18, top + 10); c.bezierCurveTo(x + 40, top + 14, x + 80, top + 20, x + 80, top + 74); c.lineTo(x + 80, low); c.closePath(); c.fillStyle = 'rgba(214,234,240,.6)'; c.fill(); c.strokeStyle = 'rgba(92,128,138,.9)'; c.lineWidth = 4; c.stroke();
    // the glass tube with two arms, and the balloons
    const pipe = pts => { limb(c, pts, '#7fa3ad', 10); limb(c, pts, '#f2fafc', 6); }; pipe([[x, top - 26], [x, top + 58]]); pipe([[x, top + 56], [x - 33, top + 78]]); pipe([[x, top + 56], [x + 33, top + 78]]); box(c, x - 20, top + 2, 40, 16, 4, '#8b5a33'); if (b.type === 'blocked' && see) { box(c, x - 6, top - 32, 12, 16, 3, '#c4442e'); } [-1, 1].forEach(s => balloon(c, x + s * 33, top + 86, fill, false));
    if (b.type === 'hole' && see) { disc(c, x - 79, top + 116, 7, '#fffdf6'); ring(c, x - 79, top + 116, 7, RED, 2.5); if (b.busy) arrow(c, up ? x - 86 : x - 118, top + 116, up ? Math.PI : 0, 26, RED); } if (b.type === 'tight' && b.busy) arrow(c, x + 16, up ? top + 10 : top - 34, up ? -Math.PI / 2 : Math.PI / 2, 30, RED);
    // the rubber sheet with its handle
    c.beginPath(); c.moveTo(x - 82, low); c.quadraticCurveTo(x, low + dy * 1.7, x + 82, low); c.strokeStyle = '#d98a2b'; c.lineWidth = 7; c.stroke(); box(c, x - 88, low - 9, 176, 10, 4, '#40545b'); const h = low + dy * 0.86; line(c, [[x, h], [x, h + 22]], '#5f7177', 4); ring(c, x, h + 28, 8, '#5f7177', 4); if (b.busy) arrow(c, x + 24, h + (up ? 34 : 4), up ? -Math.PI / 2 : Math.PI / 2, 30, RED);
    const tx = W ? 366 : 226, ty = W ? D - 150 : D - 118, s = W ? 1.25 : 1; limb(c, [[x + 80, low - 44], [x + 96, low - 44], [x + 96, ty - 14], [tx, ty - 14], [tx, ty]], '#c98a6a', 6); uTube(c, tx, ty, s, diff);
    label(c, b.name, x, D + 24); const Lx = W ? 540 : 324, Ly = W ? D - 200 : 170, r = W ? 72 : 58;
    if (b.part === 'balloons') look(c, Lx, Ly, r, [x + 44, top + 116], (X, Y) => { box(c, X - r, Y - r, 2 * r, 2 * r, 0, '#e4f0f3'); c.save(); c.translate(X, Y); c.scale(1.3, 1.3); balloon(c, 0, -30, fill, true); c.restore(); });
    else look(c, Lx, Ly, r, [tx + 20 * s, ty + 48 * s], (X, Y) => { box(c, X - r, Y - r, 2 * r, 2 * r, 0, '#f4f7f4'); dash(c, [[X - r, Y], [X + r, Y]], 'rgba(16,40,47,.6)', 1.6); uTube(c, X - 26, Y - 62, 1.3, diff); });
  }

  // ---------- four tests on model urine ----------
  const COLOR = { blue: '#2d7fc4', green: '#5fa05a', orange: '#e08a2c', brick: '#b8452a', clear: '#f0dc8a', clears: '#f0dc8a', cloud: '#f4ecd0', floats: '#f0dc8a', sinks: '#f0dc8a', yellow: '#f0b429', pink: '#e2418f' };
  const FIRST = { sugar: '#2d7fc4', protein: '#f0dc8a', bile: '#f0dc8a', urea: '#f0b429' };
  function sample(c, x, base, w, h, b, q) {   // a test tube with what happens in it, q of the way through the test
    const seen = K.sight({ ...b, n: 1 }), y = base - h * 0.62, r = w / 2, body = () => { c.beginPath(); c.moveTo(x - r, base - h); c.lineTo(x - r, base - r); c.arc(x, base - r, r, Math.PI, 0, true); c.lineTo(x + r, base - h); };
    body(); c.closePath(); c.fillStyle = 'rgba(236,246,249,.7)'; c.fill(); c.save(); body(); c.closePath(); c.clip(); const col = b.test === 'protein' || b.test === 'bile' ? (b.what === 'water' && !b.secret ? '#e3f0f3' : FIRST[b.test]) : mix(FIRST[b.test], COLOR[seen], step(q, b.test === 'sugar' ? 0.35 : 0.2, 0.95)); c.fillStyle = col; c.fillRect(x - r, y, w, h);
    if (b.test === 'sugar' && seen !== 'blue') for (let i = 0; i < 50 * step(q, 0.4, 1); i++) { const s = SPOT[i]; disc(c, x + s.u * r, base - s.v * h * 0.55, w * 0.045, 'rgba(110,40,20,.35)'); }
    if (b.test === 'protein') { const f = seen === 'clear' ? 0 : step(q, 0.2, 0.55) * (seen === 'clears' ? 1 - step(q, 0.72, 0.95) : 1); c.fillStyle = 'rgba(255,255,250,' + (0.9 * f).toFixed(2) + ')'; c.fillRect(x - r, y, w, h * 0.27); for (let i = 0; i < 46 * f; i++) { const s = SPOT[i + 40]; disc(c, x + s.u * r, y + s.v * h * 0.33, w * 0.07, 'rgba(255,255,255,.85)'); } }
    if (b.test === 'bile') for (let i = 0; i < 70; i++) { const s = SPOT[i + 30], fall = step(q, 0.05 + 0.15 * s.r, 0.25 + 0.15 * s.r), sink = seen === 'sinks' ? step(q, 0.4 + 0.3 * s.r, 0.75 + 0.25 * s.r) : 0, Y = (base - h * 1.1) + (y - 1 - base + h * 1.1) * fall + (base - w * 0.12 - s.v * w * 0.3 - y) * sink; if (q) disc(c, x + s.u * r * (sink > 0.6 ? 0.66 : 0.9), Y - (sink ? 0 : s.v * w * 0.1), w * 0.05, '#e9c81c'); }
    c.restore(); c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(x - r * 0.62, base - h + 6, w * 0.1, h * 0.7); body(); c.strokeStyle = 'rgba(92,128,138,.9)'; c.lineWidth = Math.max(2, w * 0.06); c.stroke();
  }
  function urineBench(c, g, b, time) {
    const D = g.desk, W = big(g), x = W ? 270 : 158, q = b.n ? 1 : b.busy ? b.q : 0, hot = b.test === 'sugar' || b.test === 'protein', base = D - (hot ? 96 : 26), bx = W ? 130 : 56, s = [time ? 1 : 1]; card(c, W ? 40 : 10, D - 304, W ? 340 : 232, 302);
    // the bottle with the sample, and what is added
    oval(c, bx + 3, D - 4, 30, 6, 'rgba(0,0,0,.25)'); box(c, bx - 28, D - 78, 56, 74, 8, 'rgba(236,246,249,.85)'); box(c, bx - 25, D - 54, 50, 47, 6, b.secret || b.what !== 'water' ? '#f0dc8a' : '#e3f0f3'); box(c, bx - 14, D - 94, 28, 18, 3, '#40545b'); label(c, b.name, bx, D - 30);
    const add = { sugar: ['#2d7fc4', 'drop'], protein: ['#fffdf6', 'drop'], bile: ['#e9c81c', 'spoon'], urea: ['#f0b429', 'drop'] }[b.test], drip = b.test === 'protein' ? step(q, 0.6, 0.72) : step(q, 0, 0.16); disc(c, bx, D - 180, 24, '#fffdf2'); ring(c, bx, D - 180, 24, '#c9d4d2', 2); box(c, bx - 9, D - 194, 18, 26, 3, 'rgba(214,232,236,.95)'); box(c, bx - 7, D - 184, 14, 14, 2, add[0]); box(c, bx - 5, D - 201, 10, 8, 2, '#7a5a34');
    if (b.busy && drip > 0 && drip < 1) { if (add[1] === 'drop') { box(c, x - 4, base - 218, 8, 40, 4, 'rgba(214,232,236,.95)'); oval(c, x, base - 224, 8, 11, '#c4442e'); oval(c, x, base - 172 + drip * 60, 4, 6, add[0]); } else { limb(c, [[x + 10, base - 158], [x + 60, base - 186]], '#7d9198', 5); oval(c, x + 6, base - 156, 13, 6, '#7d9198', -0.4); } }
    if (hot) { box(c, x - 26, D - 20, 52, 18, 5, '#40545b'); box(c, x - 7, D - 44, 14, 28, 3, '#7d9198'); const lit = b.busy && q < (b.test === 'protein' ? 0.55 : 0.95), f = 1 + Math.sin(time * 17) * 0.08; if (lit) { poly(c, [[x - 9, D - 44], [x - 11, D - 58], [x, D - 44 - 46 * f], [x + 11, D - 58], [x + 9, D - 44]], '#5aa9e6'); poly(c, [[x - 4, D - 45], [x, D - 44 - 26 * f], [x + 4, D - 45]], '#dff1ff'); } }
    else { box(c, x - 44, D - 70, 88, 10, 3, '#a9753f'); box(c, x - 44, D - 14, 88, 12, 3, '#8b5a33'); box(c, x - 40, D - 64, 7, 54, 2, '#8b5a33'); box(c, x + 33, D - 64, 7, 54, 2, '#8b5a33'); }
    c.save(); if (hot) { c.translate(x, base - 60); c.rotate(0.14); c.translate(-x, -(base - 60)); limb(c, [[x + 12, base - 108], [x + 66, base - 122]], '#8b5a33', 8); box(c, x - 17, base - 114, 34, 12, 3, '#a9753f'); } sample(c, x, base, 30, 128, b, q); c.restore();
    const Lx = W ? 510 : 316, Ly = W ? D - 176 : 208, r = W ? 88 : 62; look(c, Lx, Ly, r, [x + 14, base - 62], (X, Y) => { box(c, X - r, Y - r, 2 * r, 2 * r, 0, '#eaf1ef'); sample(c, X, Y + r * 0.86, r * 0.86, r * 2.1, b, q); });
  }

  // ---------- a falling ruler ----------
  function rulerBench(c, g, b, time) {
    const D = g.desk, W = big(g), x = W ? 220 : 128, k = 6, y = D - 128, d = b.busy ? K.drop(b) * Math.pow(step(b.q, 0, 1) < 1 ? Math.max(0, (b.q - 0.55) / 0.45) : 1, 2) : b.n ? K.drop(b) : 0, caught = b.n || (b.busy && b.q > 0.985), let0 = b.n || (b.busy && b.q > 0.55), [m, li, dk] = SKIN.b, [m2, , d2] = SKIN.c; card(c, x - (W ? 150 : 116), D - 308, W ? 300 : 232, 306);
    // the friend's hand at the top
    const Y = y - 30 * k, open = let0 ? 9 : 0; limb(c, [[x + 100, Y - 26], [x + 52, Y - 2]], '#e2b13c', 30); limb(c, [[x + 54, Y - 4], [x + 32, Y + 4]], d2, 24); limb(c, [[x + 30, Y + 8], [x + 12 + open, Y + 14]], m2, 11);
    // the ruler: 0 stands between the fingers before it falls
    const z = y + d * k; box(c, x - 13 + 3, z - 30 * k - 4 + 3, 26, 30 * k + 10, 3, 'rgba(12,44,46,.25)'); box(c, x - 13, z - 30 * k - 4, 26, 30 * k + 10, 3, lin(c, x - 13, 0, x + 13, 0, ['#ffe9a8', '#e9c765'])); for (let v = 0; v <= 30; v++) { const l = v % 5 === 0; line(c, [[x - 13, z - v * k], [x - 13 + (l ? 11 : 6), z - v * k]], '#4a3205', l ? 1.6 : 0.9); if (l) text(c, String(v), x + 5, z - v * k, 12, '#4a3205'); }
    limb(c, [[x + 30, Y - 4], [x + 8 + open, Y + 2]], m2, 11); limb(c, [[x + 28, Y - 14], [x + 12 + open, Y - 8]], m2, 11);
    // the hand that catches
    const w = caught ? 0 : 12; limb(c, [[x - 130, y + 52], [x - 76, y + 26]], '#2f6f9c', 36); limb(c, [[x - 78, y + 28], [x - 48, y + 14]], m, 32); limb(c, [[x - 46, y + 4], [x - 26, y - 14], [x - 16 - w, y - 2]], dk, 14); limb(c, [[x - 46, y + 4], [x - 26, y - 14], [x - 16 - w, y - 2]], m, 12); limb(c, [[x - 44, y + 22], [x - 8, y + 30], [x + 26 + w * 0.6, y + 20], [x + 19 + w, y]], dk, 14); limb(c, [[x - 44, y + 22], [x - 8, y + 30], [x + 26 + w * 0.6, y + 20], [x + 19 + w, y]], m, 12);
    dash(c, [[x - 34, y], [x + 40, y]], RED, 1.8);
    if (b.how === 'busy') { const n = 100 - Math.floor(b.busy ? b.q * 4 : 0), bx = x - (W ? 100 : 74), by = D - 262; box(c, bx - 36, by - 24, 72, 46, 16, '#fffdf2'); c.strokeStyle = '#0f5c6b'; c.lineWidth = 2; c.beginPath(); c.roundRect(bx - 36, by - 24, 72, 46, 16); c.stroke(); poly(c, [[bx - 14, by + 21], [bx + 2, by + 21], [bx - 16, by + 38]], '#fffdf2'); line(c, [[bx - 14, by + 22], [bx - 16, by + 38], [bx + 2, by + 22]], '#0f5c6b', 2); text(c, [n, n - 1].join(' '), bx, by, 19, INK); }
    if (!b.busy || b.n) lens(c, W ? 480 : 316, W ? D - 180 : 214, W ? 76 : 60, [x + 13, y], { at: d * 10, u: W ? 9 : 8, ten: 10, name: v => String(v / 10), unit: 'cm' });
  }

  // ---------- the blind spot ----------
  function eyeBench(c, g, b) {
    const D = g.desk, W = big(g), s = b.eye === 'left' ? -1 : 1, far = K.shown(b, b.busy ? b.q : 0), gone = b.n ? 1 : b.busy ? step(b.q, 0.94, 1) : 0;
    // the front of the card, as the eye sees it
    const X = W ? 325 : 195, y = W ? D - 254 : D - 262, u = W ? 24 : 21, cw = W ? 390 : 330; card(c, X - cw / 2, y - 42, cw, 84); const cross = X - s * b.gap * u / 2, dot = X + s * b.gap * u / 2; line(c, [[cross - 13, y], [cross + 13, y]], INK, 5); line(c, [[cross, y - 13], [cross, y + 13]], INK, 5); c.globalAlpha = 1 - gone; disc(c, dot, y, 13, INK); c.globalAlpha = 1; if (gone) { c.setLineDash([3, 5]); ring(c, dot, y, 15, 'rgba(196,18,106,' + gone.toFixed(2) + ')', 1.6); c.setLineDash([]); }
    // from above: the eye, the card on its rail, and the way of the light
    const x0 = W ? 96 : 66, k = W ? 7.6 : 4.9, m = D - (W ? 116 : 128), cx = x0 + far * k, off = b.gap * k * s, R = 27, ex = x0 - R; card(c, W ? 40 : 10, m - 66, W ? 570 : 370, D - m + 62);
    const back = Math.atan2(off, far * k), bs = 15.6 * Math.PI / 180 * s, hit = a => [ex + 5 - Math.cos(a) * (R + 2), m - Math.sin(a) * (R + 2)]; limb(c, [[ex - R * 0.93, m - s * 9], [ex - R - 22, m - s * 17]], '#e8c26a', 11); disc(c, ex, m, R + 2, '#8fa7ad'); disc(c, ex, m, R, '#fffdf8'); c.strokeStyle = '#d0705c'; c.lineWidth = 3; c.beginPath(); c.arc(ex, m, R - 2, Math.PI * 0.62, Math.PI * 1.38); c.stroke(); oval(c, ex + R - 6, m, 5, 13, '#7fb2c9'); oval(c, ex + R + 1, m, 5, 13, 'rgba(190,225,236,.8)');
    const n = [ex - Math.cos(bs) * (R - 2), m - Math.sin(bs) * (R + 1)]; disc(c, n[0], n[1], 5, '#e8c26a'); ring(c, n[0], n[1], 5, '#8a6a1c', 1.5);   // where the nerve leaves
    dash(c, [[cx, m], [x0 - 4, m], [ex - R + 3, m]], 'rgba(16,40,47,.55)', 1.6); line(c, [[cx, m + off], [x0 - 4, m], hit(back)], 'rgba(196,18,106,.8)', 1.8); box(c, cx - 1, Math.min(m, m + off) - 16, 6, Math.abs(off) + 32, 2, '#e9ece4'); line(c, [[cx + 5, Math.min(m, m + off) - 16], [cx + 5, Math.max(m, m + off) + 16]], '#7d9198', 1.6); line(c, [[cx - 5, m - 5], [cx + 1, m + 5]], INK, 2); line(c, [[cx + 1, m - 5], [cx - 5, m + 5]], INK, 2); disc(c, cx - 2, m + off, 5, INK);
    const ty = D - 34; box(c, x0 - 8, ty, 60 * k + 16, 22, 3, lin(c, 0, ty, 0, ty + 22, ['#ffe9a8', '#e9c765'])); for (let v = 0; v <= 60; v++) { const l = v % 10 === 0; line(c, [[x0 + v * k, ty], [x0 + v * k, ty + (l ? 9 : v % 5 ? 4 : 7)]], '#4a3205', l ? 1.5 : 0.8); if (l) text(c, String(v), x0 + v * k, ty + 15, 11, '#4a3205'); } dash(c, [[cx, Math.max(m, m + off) + 16], [cx, ty]], RED, 1.8);
    const r = W ? 50 : 42, Lx = W ? 556 : 336, Ly = W ? m - 24 : m - 34; if (b.n) lens(c, Lx, Ly, r, [cx, ty], { at: far * 2, u: 8.5, ten: 10, name: v => String(v / 2), flat: true, unit: 'cm' });
  }

  // ---------- one point or two? ----------
  function skinBench(c, g, b) {
    const D = g.desk, W = big(g), y = D - 52, q = b.n ? 1 : b.busy ? b.q : 0, [m, li, d] = SKIN.a, h = W ? 400 : 236, k = 1.15, at = { finger: [h + 120, y - 10], palm: [h + 24, y - 8], arm: [W ? 190 : 96, y - 8] }[b.place]; card(c, W ? 40 : 10, D - 304, W ? 570 : 370, 302);
    box(c, -8, y + 16, h + 140, 28, 12, '#5b86a0'); limb(c, [[-24, y], [h - 26, y + 2]], d, 54); limb(c, [[-24, y - 2], [h - 26, y]], m, 50); [[-20, 70, -8], [-6, 88, -4], [8, 84, 2], [20, 62, 8]].forEach(([dy, len, e]) => { limb(c, [[h + 36, y + dy], [h + 40 + len, y + dy + e - 6]], d, 17); limb(c, [[h + 36, y + dy - 1], [h + 40 + len, y + dy + e - 7]], m, 15); }); oval(c, h + 18, y + 1, 48, 31, m); limb(c, [[h - 8, y - 18], [h + 22, y - 44], [h + 44, y - 50]], d, 18); limb(c, [[h - 8, y - 18], [h + 22, y - 45], [h + 44, y - 51]], m, 15.5); line(c, [[h - 4, y - 4], [h + 26, y + 14]], d, 1.4); line(c, [[h + 6, y - 18], [h + 46, y - 6]], d, 1.4); line(c, [[h - 34, y - 21], [h - 32, y + 21]], d, 1.4);
    // the compass with two blunt points, held above the skin
    const e = b.gap * k / 2, down = q ? step(q, 0, 0.35) : 0, Y = at[1] - 16 + 12 * down - 2, tip = [at[0], Y - 112]; [-1, 1].forEach(s => { limb(c, [tip, [at[0] + s * e, Y]], '#5f7177', 6); limb(c, [[tip[0] + s * 1, tip[1] + 2], [at[0] + s * e, Y]], '#c3d0d5', 2.5); disc(c, at[0] + s * e, Y + 1, 4.5, '#c4442e'); }); disc(c, tip[0], tip[1], 8, '#40545b'); limb(c, [tip, [tip[0], tip[1] - 14]], '#40545b', 6); label(c, b.gap + ' mm', tip[0], tip[1] - 30);
    if (down === 1) [-1, 1].forEach(s => ring(c, at[0] + s * e, Y + 2, 8, 'rgba(196,18,106,.6)', 2));
    // the other hand answers: one finger or two
    const Lx = b.place === 'arm' ? (W ? 530 : 300) : W ? 140 : 78, Ly = W ? D - 214 : 176, r = W ? 68 : 58, said = step(q, 0.55, 0.85), two = K.feel(b) === 'two'; look(c, Lx, Ly, r, null, (X, y0) => {
      box(c, X - r, y0 - r, 2 * r, 2 * r, 0, '#e4f0f3'); const z = r / 58, F = (dx, len, w = 15) => { limb(c, [[X + dx * z, y0 + 20 * z], [X + dx * 1.25 * z, y0 + (20 - len) * z]], d, (w + 2) * z); limb(c, [[X + dx * z, y0 + 20 * z], [X + dx * 1.25 * z, y0 + (20 - len) * z]], m, w * z); }; box(c, X - 27 * z, y0 + 12 * z, 54 * z, 70 * z, 16 * z, m); F(-14, 8 + 44 * said); F(1, 8 + (two ? 50 : 0) * said); F(14, 8); F(25, 6, 12); limb(c, [[X - 30 * z, y0 + 34 * z], [X - 4 * z, y0 + 32 * z], [X + 10 * z, y0 + 30 * z]], d, 16 * z); limb(c, [[X - 30 * z, y0 + 34 * z], [X - 4 * z, y0 + 32 * z], [X + 10 * z, y0 + 30 * z]], li, 13 * z);
    });
  }

  // ---------- a tap on the leg ----------
  function kneeBench(c, g, b, time) {
    const D = g.desk, W = big(g), s = W ? 1 : 0.94, hx = W ? 200 : 84, hy = D - 186, kx = hx + 158 * s, q = b.n ? 1 : b.busy ? b.q : 0, hit = step(q, 0.12, 0.3) - step(q, 0.3, 0.42), kicks = K.kick(b) === 'kicks', a = kicks ? (b.busy ? 0.95 * step(q, 0.5, 0.68) * (1 - 0.72 * step(q, 0.7, 1)) : b.n ? 0.72 : 0) : 0, [m, li, d] = SKIN.b, tense = b.leg === 'tense'; card(c, W ? 60 : 10, D - 306, W ? 530 : 370, 304);
    // the table, the body and the thigh
    box(c, hx - 60, hy + 26, 176 * s, 14, 4, '#a9753f'); box(c, hx - 44, hy + 40, 14, D - hy - 42, 2, '#8b5a33'); box(c, hx + 82 * s, hy + 40, 14, D - hy - 42, 2, '#8b5a33'); c.save(); c.beginPath(); c.rect(0, D - 306, g.w, 304); c.clip(); limb(c, [[hx - 10, hy - 190], [hx, hy]], '#2f8f7c', 66); limb(c, [[hx + 8, hy - 170], [hx + 14, hy - 82], [hx + 58, hy - 40]], '#277a69', 25); limb(c, [[hx + 58, hy - 40], [hx + 74, hy - 30]], m, 17); c.restore();
    const L = 112 * s, dir = [Math.sin(a), Math.cos(a)], at = (t, out) => [kx + dir[0] * t + dir[1] * out, hy + 6 + dir[1] * t - dir[0] * out]; limb(c, [[kx, hy + 6], at(L, 0)], d, 40 * s); limb(c, [[kx, hy + 6], at(L, 0)], m, 36 * s); limb(c, [at(L + 4, 2), at(L + 9, 34)], '#40545b', 24 * s);
    limb(c, [[hx, hy], [kx, hy]], d, 52 * s); limb(c, [[hx, hy], [kx, hy]], m, 48 * s); limb(c, [[hx - 4, hy], [hx + 44, hy]], '#24506b', 54 * s); oval(c, kx + 6, hy - 6, 20 * s, 22 * s, li);
    const tight = tense ? 1 : kicks ? step(q, 0.45, 0.6) * (b.busy ? 1 - 0.4 * step(q, 0.8, 1) : 0.6) : 0; oval(c, hx + 98 * s, hy - 12, 44 * s, (8 + 4 * tight) * s, tense ? '#c4574a' : mix('#d98a72', '#c43a32', tight)); limb(c, [[hx + 138 * s, hy - 13], [kx + 14, hy - 16], at(20, 17)], '#f2e6cf', 6); if (tense) [[-24, 0], [0, 0], [24, 0]].forEach(([dx]) => line(c, [[hx + (98 + dx) * s, hy - 40], [hx + (98 + dx) * s, hy - 50]], RED, 3));
    // the spine, and the message on its way (not in Practical Mode)
    if (!b.secret) { const cord = [[hx - 22, hy - 116], [hx - 24, hy - 60], [hx - 18, hy - 8]]; limb(c, cord, '#e8c26a', 9); for (let i = 0; i < 7; i++) box(c, hx - 32, hy - 112 + i * 15, 18, 9, 3, 'rgba(255,253,242,.85)'); const A = [hx + 104 * s, hy - 8], S = [hx - 18, hy - 34], way = p => { const i = p < 0.5, u = i ? p * 2 : p * 2 - 1, [P, Q, C] = i ? [A, S, [hx + 34, hy + 34]] : [S, A, [hx + 44, hy - 58]], v = 1 - u; return [v * v * P[0] + 2 * u * v * C[0] + u * u * Q[0], v * v * P[1] + 2 * u * v * C[1] + u * u * Q[1]]; }, half = o => Array.from({ length: 21 }, (_, i) => way(o + i / 40.01)); line(c, half(0), '#ffd95e', 3); line(c, half(0.5), '#ff9ac4', 3); if (b.busy && kicks && q > 0.28 && q < 0.52) disc(c, ...way((q - 0.28) / 0.24), 7, RED); }
    // four marked places, and the hammer
    const PL = { thigh: [hx + 104 * s, hy - 24, 0, -1], cap: [kx + 24, hy - 14, 0.7, -0.7], below: [...at(20, 19), 1, 0], shin: [...at(72, 18), 1, 0] }, tags = b.tags || {}; const p = PL[b.spot], far = 1 - Math.max(hit, 0), hd = [p[0] + p[2] * (12 + 58 * far), p[1] + p[3] * (12 + 58 * far)], up = p[3] < -0.9;
    limb(c, up ? [hd, [hd[0] + 74, hd[1] - 26]] : [hd, [hd[0] + 52, hd[1] - 58]], '#5f7177', 6); c.save(); c.translate(hd[0], hd[1]); c.rotate(Math.atan2(p[3], p[2])); box(c, -11, -15, 24, 30, 6, '#c4442e'); box(c, -11, -15, 7, 30, 3, '#8e2a1a'); c.restore(); if (hit > 0.9) ring(c, p[0], p[1], 14, RED, 3);
    Object.keys(tags).forEach(w => { const o = PL[w], e = { thigh: [16, -36], cap: [6, -34], below: [-52, 16], shin: [-50, 6] }[w], t = [o[0] + e[0], o[1] + e[1]]; line(c, [[o[0], o[1]], t], 'rgba(16,40,47,.55)', 1.6); disc(c, o[0], o[1], 4, w === b.spot ? RED : INK); label(c, tags[w], t[0], t[1]); });
  }

  const BENCH = { pulse: pulseBench, air: airBench, breath: breathBench, jar: jarBench, urine: urineBench, ruler: rulerBench, eye: eyeBench, skin: skinBench, knee: kneeBench };
  const bench = (c, g, b, time) => BENCH[b.kind](c, g, b, time);

  const api = { TALL, WIDE, room, bench, pill };
  root.BodyDraw = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
