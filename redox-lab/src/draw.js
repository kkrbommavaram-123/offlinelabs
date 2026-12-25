/* Pictures for the permanganate lab: room, burette, flask, magnifier and balance. No chemistry, no text of its own.
   The bench is drawn in a scene 640 units tall that is scaled to the canvas. The light comes from the upper left. */
(function (root) {
  const K = root.RedoxKernel, TAU = Math.PI * 2;
  const NUM = '"OL Barlow", "Segoe UI", Roboto, sans-serif', PINK = '#c4126a', INK = '#10282f';
  const FL = { neck: 17, base: 62, top: 388, shoulder: 424, bottom: 524 };              // conical flask
  const BU = { w: 20, top: 24, y0: 42, y50: 318, end: 330, valve: 345, tip: 381 };      // burette
  const DESK = 556, PARALLAX = 0.2;   // mL that the reading shifts when the eye is as high or low as it goes

  function layout(W, H) {
    const k = H / 640, w = W / k, cx = Math.max(118, Math.min(250, w * 0.285)), r = Math.max(30, Math.min(150, (w - cx - 62) / 2));
    return { k, w, cx, r, lx: Math.min(w - r - 18, cx + 90 + r), ly: 18 + r };
  }
  function lin(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; }
  function box(c, x, y, w, h, r, fill) { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
  function trace(c, pts) { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); }
  function line(c, pts, color, width) { c.strokeStyle = color; c.lineWidth = width; trace(c, pts); c.stroke(); }
  function quad(c, pts, fill) { c.fillStyle = fill; trace(c, pts); c.closePath(); c.fill(); }
  function disc(c, x, y, r, fill) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function text(c, s, x, y, size, color, align = 'center', font = NUM) { c.font = '600 ' + size + 'px ' + font; c.fillStyle = color; c.textAlign = align; c.textBaseline = 'middle'; c.fillText(s, x, y); }

  // Everything that stands still. It is painted once, on a canvas of its own.
  function room(c, sc) {
    const { w, cx } = sc;
    c.fillStyle = lin(c, 0, 0, w, 400, ['#fff3cb', '#ffe193']); c.fillRect(0, 0, w, 400);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {   // light from a window
      const x = cx + 20 + i * 128 + j * 52, y = 24 + j * 158 + i * 20;
      quad(c, [[x, y], [x + 116, y + 18], [x + 166, y + 168], [x + 50, y + 150]], 'rgba(255,255,255,.42)');
    }
    c.fillStyle = lin(c, 0, 400, w, 560, ['#157383', '#0b5260']); c.fillRect(0, 398, w, 160);
    c.fillStyle = '#083f4b'; c.fillRect(0, 392, w, 7); c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(0, 390, w, 2);
    c.fillStyle = lin(c, 0, 536, 0, 578, ['#b26a38', '#c98149']); c.fillRect(0, 536, w, 42);
    c.fillStyle = lin(c, 0, 578, 0, 640, ['#8a4b25', '#6d3818']); c.fillRect(0, 578, w, 62);
    c.fillStyle = 'rgba(255,226,180,.5)'; c.fillRect(0, 577, w, 1.6);
    c.strokeStyle = 'rgba(70,30,8,.2)'; c.lineWidth = 1.2;
    for (let i = 0; i < 6; i++) {
      const y = 588 + i * 9;
      c.beginPath(); c.moveTo(0, y);
      for (let x = 0; x <= w; x += 60) c.quadraticCurveTo(x + 30, y + Math.sin(x * 0.02 + i * 2) * 4, x + 60, y + Math.sin(x * 0.013 + i) * 2);
      c.stroke();
    }
    // stand
    const rx = cx - 78, cy = 124;
    quad(c, [[rx - 34, 562], [rx + 116, 562], [rx + 150, 572], [rx - 10, 572]], 'rgba(60,26,8,.3)');
    box(c, rx - 40, 542, 150, 22, 5, lin(c, 0, 542, 0, 564, ['#3f5f69', '#1d3640']));
    c.fillStyle = 'rgba(8,63,75,.13)'; c.fillRect(rx + 16, 10, 7, 380);
    c.fillStyle = lin(c, rx - 4, 0, rx + 5, 0, ['#7d8f94', '#f3f7f7', '#7a8b90', '#4e6066']); c.fillRect(rx - 4, 6, 9, 538);
    // white card, so that the palest pink can be seen
    quad(c, [[cx - 80, 402], [cx + 106, 402], [cx + 106, 548], [cx - 80, 548]], 'rgba(4,40,48,.4)');
    c.fillStyle = lin(c, cx - 92, 390, cx + 92, 548, ['#ffffff', '#eef3f1']); c.fillRect(cx - 92, 394, 184, 152);
    // hot plate with a stirrer
    quad(c, [[cx - 78, 560], [cx + 84, 560], [cx + 122, 572], [cx - 46, 572]], 'rgba(60,26,8,.34)');
    box(c, cx - 80, 530, 160, 32, [4, 4, 8, 8], lin(c, 0, 530, 0, 562, ['#38535c', '#17303a']));
    box(c, cx - 74, 523, 148, 9, 4, '#fff'); c.fillStyle = '#c9d6d5'; c.fillRect(cx - 72, 530, 144, 2);
    disc(c, cx + 58, 547, 8, '#dfe9e8'); line(c, [[cx + 58, 547], [cx + 62, 541]], '#17303a', 2);
    // clamp
    box(c, rx + 4, cy - 4, cx - rx - 12, 8, 2, lin(c, 0, cy - 4, 0, cy + 4, ['#c5d0d2', '#64767c']));
    box(c, rx - 12, cy - 13, 25, 26, 4, lin(c, rx - 12, 0, rx + 13, 0, ['#4d6a74', '#1d3640']));
    disc(c, rx, cy, 5.5, '#c99a2e'); line(c, [[rx - 4, cy], [rx + 4, cy]], '#6b4d0c', 1.6);
    c.fillStyle = 'rgba(8,63,75,.1)'; c.fillRect(cx + 12, BU.top + 14, 14, BU.y50 - 14);
    c.fillStyle = 'rgba(255,255,255,.62)'; c.fillRect(cx - BU.w / 2, BU.top, BU.w, BU.end - BU.top);
    if (w > 620) bottle(c, cx + 176, 566);
  }
  // Permanganate is kept in brown glass, because light breaks it down.
  function bottle(c, x, y) {
    quad(c, [[x - 30, y - 5], [x + 36, y - 5], [x + 74, y + 5], [x - 4, y + 5]], 'rgba(60,26,8,.32)');
    c.beginPath(); c.moveTo(x - 13, y - 128); c.lineTo(x - 13, y - 112); c.bezierCurveTo(x - 13, y - 98, x - 36, y - 98, x - 36, y - 78);
    c.lineTo(x - 36, y - 8); c.quadraticCurveTo(x - 36, y, x - 28, y); c.lineTo(x + 28, y); c.quadraticCurveTo(x + 36, y, x + 36, y - 8);
    c.lineTo(x + 36, y - 78); c.bezierCurveTo(x + 36, y - 98, x + 13, y - 98, x + 13, y - 112); c.lineTo(x + 13, y - 128); c.closePath();
    c.fillStyle = lin(c, x - 36, 0, x + 36, 0, ['#5b2408', '#a5511b', '#7a3510', '#3d1604']); c.fill();
    c.save(); c.clip(); c.fillStyle = 'rgba(38,3,44,.55)'; c.fillRect(x - 40, y - 74, 80, 80); c.restore();
    box(c, x - 16, y - 146, 32, 21, 4, lin(c, x - 16, 0, x + 16, 0, ['#2a2d33', '#5a6068', '#1b1d22']));
    box(c, x - 31, y - 66, 62, 42, 3, '#fffaf0'); c.fillStyle = PINK; c.fillRect(x - 31, y - 66, 62, 6);
    text(c, 'KMnO\u2084', x, y - 41, 17, INK);
    c.lineCap = 'round'; line(c, [[x - 28, y - 82], [x - 28, y - 14]], 'rgba(255,255,255,.35)', 4); c.lineCap = 'butt';
  }

  function flaskPath(c, cx, i) {   // outline, inset by i units
    const n = FL.neck - i, b = FL.base - i, y = FL.bottom - i;
    c.beginPath();
    c.moveTo(cx - n, FL.top); c.lineTo(cx - n, FL.shoulder - 6);
    c.quadraticCurveTo(cx - n, FL.shoulder, cx - n - 3, FL.shoulder + 7);
    c.lineTo(cx - b + 3, y - 14); c.quadraticCurveTo(cx - b - 3, y, cx - b + 13, y);
    c.lineTo(cx + b - 13, y); c.quadraticCurveTo(cx + b + 3, y, cx + b - 3, y - 14);
    c.lineTo(cx + n + 3, FL.shoulder + 7);
    c.quadraticCurveTo(cx + n, FL.shoulder, cx + n, FL.shoulder - 6); c.lineTo(cx + n, FL.top);
  }
  const half = h => FL.base + (FL.neck - FL.base) * Math.min(1, h / (FL.bottom - FL.shoulder));
  function height(ml) {   // of the liquid, from the shape of the cone
    let need = (ml + 8) / 118 * 172900, h = 0;
    while (need > 0 && h < 98) { need -= half(h) * half(h); h++; }
    return h;
  }
  const surfaceOf = f => FL.bottom - 2 - height(f.vol);

  // Drops, swirls, bubbles and steam: only for the eye, never saved.
  const effects = () => ({ drops: [], plumes: [], rings: [], bubbles: [], steam: [], stir: 0, valve: 0, drawn: '' });
  function drip(fx, mL) { fx.drops.push({ y: 0, vy: 1.5, r: 2.6 * Math.min(1.5, Math.max(0.6, mL * 12)) }); }

  /* s: the stand { f, start, added, eye, heat };  o: { open 0..1, probe 'heat' | 'wire' | '', fizz: gas made per second (0..1) } */
  function bench(c, sc, s, fx, o, dt) {
    const { cx } = sc, f = s.f, R = s.start + s.added;
    fx.valve += (o.open * Math.PI / 2 - fx.valve) * Math.min(1, dt * 14);
    const now = [R.toFixed(4), s.eye, fx.valve.toFixed(2)].join(), all = now !== fx.drawn;
    fx.drawn = now;
    c.save();
    if (!all) { c.beginPath(); c.rect(cx - 84, FL.top - 66, 218, DESK + 18 - FL.top + 66); c.clip(); }   // the burette and the magnifier did not change
    c.clearRect(0, 0, sc.w, 640);
    const h = height(f.vol), top = FL.bottom - 2 - h, wide = half(h) - 2, rgb = K.colour(f, 3), cloud = Math.min(1, f.mn4 / f.vol * 900);
    const col = (m, a) => `rgba(${rgb.map(v => Math.round(v * m)).join()},${a})`;
    if (s.heat) { c.fillStyle = 'rgba(255,92,20,.8)'; c.beginPath(); c.roundRect(cx - 74, 523, 148, 7, 4); c.fill(); }
    disc(c, cx - 60, 547, 3.6, s.heat ? '#ff7a2e' : '#7be0a8');
    c.fillStyle = col(1, 0.42); c.beginPath(); c.ellipse(cx + 96, 567, 34, 5, 0, 0, TAU); c.fill();

    c.save();
    flaskPath(c, cx, 2); c.clip();
    c.fillStyle = 'rgba(214,236,238,.35)'; c.fillRect(cx - 64, FL.top, 128, 140);
    const a = 0.88 + 0.1 * cloud;
    c.fillStyle = lin(c, cx - wide, 0, cx + wide, 0, [col(0.86, 0.95), col(0.97, a), col(0.95, a), col(0.78, 0.95)]); c.fillRect(cx - 64, top, 128, h + 4);
    if (fx.plumes.length > 6) fx.plumes.splice(0, fx.plumes.length - 6);
    fx.plumes = fx.plumes.filter(p => (p.life -= dt) > 0);
    fx.plumes.forEach(p => {
      p.angle += dt * 7.5;
      const q = p.life / p.most, x = cx + Math.cos(p.angle) * 12 * (1 - q * 0.5), y = top + 10 + (1 - q) * h * 0.5, r = p.r * 1.2 + (1 - q) * 26, g = c.createRadialGradient(x, y, 1, x, y, r);
      g.addColorStop(0, `rgba(150,20,140,${(q * 0.85).toFixed(3)})`); g.addColorStop(1, 'rgba(150,20,140,0)'); disc(c, x, y, r, g);
    });
    if (Math.random() < o.fizz * dt * 60 && fx.bubbles.length < 40) fx.bubbles.push({ x: cx + (Math.random() - 0.5) * wide * 1.5, y: FL.bottom - 12, r: 1 + Math.random() * 1.8 });
    fx.bubbles = fx.bubbles.filter(b => (b.y -= dt * (30 + b.r * 16)) > top);
    c.strokeStyle = 'rgba(38,78,88,.5)'; c.lineWidth = 0.9;
    fx.bubbles.forEach(b => { c.beginPath(); c.arc(b.x + Math.sin(b.y * 0.2) * 1.5, b.y, b.r, 0, TAU); c.fillStyle = 'rgba(255,255,255,.75)'; c.fill(); c.stroke(); });
    c.fillStyle = col(1, 1); c.beginPath(); c.ellipse(cx, top, wide, wide * 0.11, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(20,70,80,.35)'; c.lineWidth = 1; c.stroke();
    fx.rings = fx.rings.filter(r => (r.a -= dt * 1.4) > 0);
    fx.rings.forEach(r => { r.r += dt * 55; c.strokeStyle = `rgba(20,70,80,${(r.a * 0.6).toFixed(2)})`; c.lineWidth = 1.2; c.beginPath(); c.ellipse(cx, top, r.r, r.r * 0.12, 0, 0, TAU); c.stroke(); });
    fx.stir += dt * 12;
    const bar = Math.max(4, Math.abs(Math.cos(fx.stir)) * 17);
    box(c, cx - bar, FL.bottom - 11, bar * 2, 7, 3.5, '#fff'); c.strokeStyle = 'rgba(20,70,80,.45)'; c.lineWidth = 1; c.stroke();
    c.restore();
    if (o.probe) probe(c, cx, o.probe, f.T);

    flaskPath(c, cx, 0); c.strokeStyle = 'rgba(38,78,88,.85)'; c.lineWidth = 2.2; c.stroke();
    line(c, [[cx - 48, FL.bottom - 2], [cx + 48, FL.bottom - 2]], 'rgba(38,78,88,.35)', 4);
    c.strokeStyle = 'rgba(38,78,88,.85)'; c.lineWidth = 2; c.beginPath(); c.ellipse(cx, FL.top, FL.neck + 3, 3.6, 0, 0, TAU); c.stroke();
    c.lineCap = 'round';
    line(c, [[cx - 19, FL.shoulder + 16], [cx - 46, FL.bottom - 24]], 'rgba(255,255,255,.85)', 4);
    line(c, [[cx - 11, FL.top + 8], [cx - 11, FL.shoulder - 4]], 'rgba(255,255,255,.85)', 3);
    line(c, [[cx + 38, FL.bottom - 40], [cx + 48, FL.bottom - 18]], 'rgba(255,255,255,.5)', 2.4);
    c.lineCap = 'butt';

    if (f.T > 45 && Math.random() < (f.T - 40) / 50 * dt * 14) fx.steam.push({ x: cx - 8 + Math.random() * 16, y: FL.top - 4, a: 0.5 });
    fx.steam = fx.steam.filter(p => (p.a -= dt * 0.42) > 0);
    fx.steam.forEach(p => { p.y -= dt * 34; const r = 5 + (0.5 - p.a) * 22, x = p.x + Math.sin(p.y * 0.07) * 7, g = c.createRadialGradient(x, p.y, 0, x, p.y, r); g.addColorStop(0, `rgba(255,255,255,${p.a})`); g.addColorStop(1, 'rgba(255,255,255,0)'); disc(c, x, p.y, r, g); });

    burette(c, cx, R, fx.valve);
    fx.drops = fx.drops.filter(d => {
      d.vy += 700 * dt; d.y += d.vy * dt;
      if (d.y >= top - BU.tip) { const most = 0.7 + Math.random() * 0.4; fx.plumes.push({ life: most, most, angle: Math.random() * TAU, r: 6 + Math.random() * 5 }); fx.rings.push({ r: 2, a: 0.7 }); return false; }
      const y = BU.tip + d.y, r = d.r * 1.25;
      c.fillStyle = '#5a0f62'; c.beginPath(); c.moveTo(cx, y - r * 1.9); c.quadraticCurveTo(cx + r * 1.2, y, cx, y + r); c.quadraticCurveTo(cx - r * 1.2, y, cx, y - r * 1.9); c.fill();
      return true;
    });
    if (all) magnifier(c, sc, R, s.eye);
    c.restore();
  }
  function probe(c, cx, kind, T) {   // a thermometer, or a platinum wire
    const x = cx + 13, a = FL.top - 58, b = FL.bottom - 22;
    if (kind === 'heat') {
      line(c, [[x, a], [x, b]], 'rgba(40,70,78,.6)', 7); line(c, [[x, a + 1], [x, b]], 'rgba(255,255,255,.95)', 5);
      line(c, [[x, b - 14 - (T / 100) * (b - a - 26)], [x, b]], '#d3222f', 2.4); disc(c, x, b + 2, 5, '#d3222f'); disc(c, x - 1.5, b, 1.4, 'rgba(255,255,255,.8)');
      for (let i = 0; i <= 10; i++) { const y = b - 14 - i / 10 * (b - a - 26); if (y < FL.top - 4) line(c, [[x + 0.5, y], [x + 3, y]], '#46606a', 0.8); }
    } else {
      line(c, [[x, a + 30], [x, b - 16]], 'rgba(40,70,78,.6)', 7); line(c, [[x, a + 31], [x, b - 16]], 'rgba(235,245,245,.9)', 4.6);
      line(c, [[x, a + 40], [x, b - 6]], '#8d99a0', 1.6); box(c, x - 7, b - 8, 14, 11, 1, lin(c, x - 7, 0, x + 7, 0, ['#f4f7f8', '#a9b5bb'])); box(c, x - 5, a + 12, 10, 22, 3, INK);
    }
  }

  function burette(c, cx, R, valve) {
    const b = BU.w / 2, yOf = m => BU.y0 + (m / 50) * (BU.y50 - BU.y0), y = yOf(R);
    c.fillStyle = lin(c, cx - b, 0, cx + b, 0, ['#2b0632', '#7a1a80', '#4c0d55', '#22042a']);
    c.beginPath(); c.moveTo(cx - b, y); c.quadraticCurveTo(cx, y + 5, cx + b, y);
    [[b, BU.end], [3, BU.end + 10], [3, BU.tip - 10], [1.6, BU.tip], [-1.6, BU.tip], [-3, BU.tip - 10], [-3, BU.end + 10], [-b, BU.end]].forEach(p => c.lineTo(cx + p[0], p[1])); c.fill();
    for (let m = 0; m <= 50; m++) line(c, [[cx - b, yOf(m)], [cx - b + (m % 10 ? (m % 5 ? 5 : 9) : 13), yOf(m)]], m < R ? INK : '#f6d9f0', m % 5 ? 0.6 : 1.1);
    for (let m = 0; m <= 50; m += 10) text(c, String(m), cx - b - 5, yOf(m), 13, INK, 'right');
    [-1, 1].forEach(k => line(c, [[cx + k * b, BU.top], [cx + k * b, BU.end], [cx + k * 3, BU.end + 10], [cx + k * 3, BU.tip - 10], [cx + k * 1.8, BU.tip]], 'rgba(38,78,88,.85)', 1.8));
    c.beginPath(); c.ellipse(cx, BU.top, b + 2, 2.6, 0, 0, TAU); c.lineWidth = 1.8; c.stroke();
    line(c, [[cx + b - 4, BU.top + 8], [cx + b - 4, BU.end - 6]], 'rgba(255,255,255,.55)', 2.4);
    box(c, cx - 17, 115, 9, 18, 3, '#1d3640'); box(c, cx + 8, 115, 9, 18, 3, '#1d3640'); c.fillStyle = 'rgba(29,54,64,.85)'; c.fillRect(cx - 14, 120, 28, 3.5);
    // stopcock: across the tube is closed, along the tube is open
    box(c, cx - 13, BU.valve - 7, 26, 14, 4, lin(c, 0, BU.valve - 7, 0, BU.valve + 7, ['#ffffff', '#c3d3d3'])); c.strokeStyle = 'rgba(38,78,88,.7)'; c.lineWidth = 1.2; c.stroke();
    c.save(); c.translate(cx, BU.valve); c.rotate(valve); box(c, -23, -5, 46, 10, 5, PINK); box(c, -20, -3.6, 40, 2.6, 1.3, 'rgba(255,255,255,.45)'); disc(c, 0, 0, 4.4, '#7d0a43'); c.restore();
  }

  /* The liquid is too dark to see the bottom of the meniscus, so its upper edge is read.
     An eye above the edge (eye > 0) makes it look higher on the scale, so the reading comes out low.
     The ring marks go round the tube: at the right height the front and the back of a ring lie on one line. */
  function magnifier(c, sc, R, eye) {
    const { cx, r, lx, ly } = sc, px = r * 0.95, yOf = m => ly + (m - R) * px, at = BU.y0 + (R / 50) * (BU.y50 - BU.y0);
    c.strokeStyle = 'rgba(8,63,75,.4)'; c.lineWidth = 1.4; c.beginPath(); c.roundRect(cx - 14, at - 8, 28, 16, 5); c.stroke();
    line(c, [[cx + 14, at - 7], [lx - r * 0.72, ly - r * 0.7]], 'rgba(8,63,75,.4)', 1.4); line(c, [[cx + 14, at + 7], [lx - r * 0.72, ly + r * 0.7]], 'rgba(8,63,75,.4)', 1.4);
    disc(c, lx + 7, ly + 9, r + 3, 'rgba(8,63,75,.18)'); disc(c, lx, ly, r, '#fffdf6');
    c.save(); c.beginPath(); c.arc(lx, ly, r, 0, TAU); c.clip();
    const left = lx - r * 0.56, right = lx + r * 0.36, mid = (left + right) / 2, edge = ly - eye * PARALLAX * px, dip = r * 0.17;
    const under = () => { c.beginPath(); c.moveTo(left, edge); c.quadraticCurveTo(mid, edge + 2 * dip, right, edge); };
    under(); c.closePath(); c.fillStyle = 'rgba(150,30,140,.55)'; c.fill();   // the thin rim of liquid that climbs the glass
    under(); c.lineTo(right, ly + r); c.lineTo(left, ly + r); c.closePath(); c.fillStyle = lin(c, left, 0, right, 0, ['#26042d', '#6d1674', '#55105e', '#1f0326']); c.fill();
    c.fillStyle = 'rgba(70,120,130,.32)'; c.fillRect(left - 9, ly - r, 9, 2 * r); c.fillRect(right, ly - r, 9, 2 * r);
    line(c, [[left - 9, ly - r], [left - 9, ly + r]], '#5d7f87', 1.4); line(c, [[right + 9, ly - r], [right + 9, ly + r]], '#5d7f87', 1.4);
    line(c, [[right - 12, ly - r], [right - 12, ly + r]], 'rgba(255,255,255,.4)', 6);
    for (let k = Math.max(0, Math.floor((R - 1.4) * 10)); k <= Math.min(500, Math.ceil((R + 1.4) * 10)); k++) {
      const y = yOf(k / 10), whole = k % 10 === 0, ring = k % 5 === 0, back = y - eye * 2 * PARALLAX * px;
      if (ring && back < edge) line(c, [[left, back], [right, back]], 'rgba(16,40,47,.3)', 1.6);
      line(c, [[left, y], [ring ? right : left + (right - left) * 0.36, y]], y < edge ? INK : '#f9dcf3', whole ? 2.4 : 1.4);
      if (whole) text(c, String(k / 10), right + 15, y, 23, INK, 'left');
    }
    line(c, [[left, edge], [right, edge]], '#e23a9d', 3);
    const ex = lx - r - 4, ey = ly - eye * r * 0.7;
    c.setLineDash([7, 5]); line(c, [[ex + 14, ey], [left, edge]], Math.abs(eye) < 0.03 ? PINK : 'rgba(196,18,106,.5)', 1.8); c.setLineDash([]);
    c.restore();
    c.lineWidth = 9; c.strokeStyle = lin(c, lx - r, ly - r, lx + r, ly + r, ['#2b6d7b', '#083f4b']); c.beginPath(); c.arc(lx, ly, r, 0, TAU); c.stroke();
    c.lineWidth = 2; c.strokeStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(lx, ly, r + 1, Math.PI * 1.05, Math.PI * 1.45); c.stroke();
    c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 2.6;
    c.beginPath(); c.moveTo(ex - 19, ey); c.quadraticCurveTo(ex, ey - 19, ex + 19, ey); c.quadraticCurveTo(ex, ey + 19, ex - 19, ey); c.fill(); c.stroke();
    disc(c, ex + 4, ey, 6.6, PINK); disc(c, ex + 5.5, ey, 3, INK);
  }

  // The balance of the Configure step, as SVG: a heap on a watch glass and the reading.
  function balance(g, most, color) {
    const q = Math.sqrt(Math.min(1.2, g / most)), w = 46 * q, h = 30 * q;
    return `<svg viewBox="0 0 320 150" aria-hidden="true"><path d="M52 140h216l-14-46H66z" fill="#e9e3d1"/><path d="M52 140h216v6H52z" fill="#b9b19a"/>
<rect x="104" y="102" width="112" height="30" rx="5" fill="#c9dcae"/><text x="206" y="124" text-anchor="end">${g.toFixed(3)} g</text>
<path d="M92 86h136v8H92z" fill="#8fa3a8"/><path d="M150 76h20v10h-20z" fill="#64767c"/><path d="M88 70q72 16 144 0l-4 6q-68 14-136 0z" fill="#bfe0e6" stroke="#5d7f87"/>
${g > 0 ? `<path d="M${160 - w} 77q${w * 0.55} ${-h * 0.5} ${w * 0.8} ${-h}q${w * 0.2} -4 ${w * 0.45} 0q${w * 0.3} ${h * 0.6} ${w * 0.75} ${h}q${-w} 5 ${-2 * w} 0z" fill="${color}" stroke="rgba(16,40,47,.35)"/>` : ''}</svg>`;
  }

  root.RedoxDraw = { PARALLAX, BU, FL, DESK, NUM, layout, room, bench, effects, drip, surfaceOf, balance, text, line, disc };
})(window);
