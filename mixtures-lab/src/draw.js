/* Pictures of the nine benches. Knows nothing about controls or words: it is given what stands on the bench and how far the work has gone (s.q, 0 to 1).
   Sizes are in scene units: 390 x 464 on a phone and 650 x 440 on a wide screen. Only formulas, letters and numbers are written on the canvas. */
(function (root) {
  const K = root.MixturesKernel || require('./kernel.js');
  const TAU = Math.PI * 2, NUM = '"OL Barlow", "Segoe UI", Roboto, sans-serif', R = 32;
  const TALL = { w: 390, h: 464, desk: 402, rim: 128, base: 374, left: 104, right: 272, mid: 195 };
  const WIDE = { w: 650, h: 440, desk: 376, rim: 104, base: 348, left: 224, right: 430, mid: 325 };
  const CLEAR = ['#cfe6ec', 0.42];

  // ---------- brush helpers ----------
  function lin(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => (Array.isArray(s) ? g.addColorStop(s[0], s[1]) : g.addColorStop(i / (stops.length - 1), s))); return g; }
  function box(c, x, y, w, h, r, fill) { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
  function disc(c, x, y, r, fill) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function oval(c, x, y, a, b, fill) { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, TAU); c.fill(); }
  function line(c, pts, color, width) { c.strokeStyle = color; c.lineWidth = width; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.stroke(); }
  function poly(c, pts, fill) { c.fillStyle = fill; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.closePath(); c.fill(); }
  function text(c, s, x, y, size, color, align) { c.font = '600 ' + size + 'px ' + NUM; c.fillStyle = color; c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); }
  const part = (hex, s) => parseInt(hex.slice(1), 16) >> s & 255, hexOf = v => '#' + v.map(x => Math.round(x).toString(16).padStart(2, '0')).join('');
  const rgba = (hex, a) => 'rgba(' + [16, 8, 0].map(s => part(hex, s)).join() + ',' + Math.max(0, a).toFixed(3) + ')';
  const mix = (a, b, q) => hexOf([16, 8, 0].map(s => part(a, s) + (part(b, s) - part(a, s)) * q)), shade = (hex, k) => (k < 0 ? mix(hex, '#000000', -k) : mix(hex, '#ffffff', k));
  const fluid = (a, b, q) => [mix(a[0], b[0], q), a[1] + (b[1] - a[1]) * q];
  const step = (q, a, b) => { const x = Math.max(0, Math.min(1, (q - a) / (b - a))); return x * x * (3 - 2 * x); };
  // The same scatter every time, so that nothing flickers between frames.
  const SPOT = []; { let a = 7; const rnd = () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; for (let i = 0; i < 260; i++) SPOT.push({ u: rnd() * 2 - 1, v: rnd(), r: rnd(), p: rnd() * TAU }); }

  // ---------- room: painted once ----------
  function jar(c, x, y, w, h, fill) {
    oval(c, x + 2, y, w * 0.56, 3, 'rgba(70,34,8,.25)'); c.save(); c.beginPath(); c.roundRect(x - w / 2, y - h, w, h, 5); c.clip(); c.fillStyle = 'rgba(226,241,244,.9)'; c.fillRect(x - w / 2, y - h, w, h); fill(); c.restore();
    c.strokeStyle = 'rgba(92,128,138,.8)'; c.lineWidth = 1.4; c.beginPath(); c.roundRect(x - w / 2, y - h, w, h, 5); c.stroke(); box(c, x - w / 2 - 1.5, y - h - 5, w + 3, 8, 3, '#8c2f1b'); box(c, x - w / 2 + 4, y - h + 8, 3, h - 16, 1.5, 'rgba(255,255,255,.8)');
  }
  function room(c, g) {
    const { w, h, desk: D } = g, dado = D - 118, wide = w > 500; c.clearRect(0, 0, w, h);
    c.fillStyle = lin(c, 0, 0, 0, dado, ['#fdf3dc', '#f8e8c4']); c.fillRect(0, 0, w, dado);
    c.fillStyle = lin(c, 0, dado, 0, D, ['#7cc0b8', '#63aca6']); c.fillRect(0, dado, w, D - dado); c.fillStyle = '#d2603a'; c.fillRect(0, dado - 7, w, 7); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(0, dado - 7, w, 1.5);
    c.save(); c.globalAlpha = 0.45; poly(c, [[w * 0.56, 0], [w, 0], [w, D * 0.6], [w * 0.7, D]], 'rgba(255,246,206,.75)'); c.restore();
    // a shelf with bottles
    const y = 64, S = i => w * (wide ? [0.09, 0.19, 0.29, 0.72, 0.82, 0.92] : [0.09, 0.22, 0.35, 0.66, 0.79, 0.92])[i];
    [['#ec8a1f', 32, 40, 0.6], ['#8a1d8f', 28, 34, 0.7], ['#f3e7a4', 30, 38, 0.8], ['#1f4fc4', 30, 38, 0.62], ['#e9c35c', 26, 32, 0.75], ['#cfe6ec', 32, 40, 0.55]].forEach(([col, W, H, full], i) => jar(c, S(i), y, W, H, () => { c.fillStyle = col; c.fillRect(S(i) - W / 2, y - H * full, W, H); box(c, S(i) - W / 2 + 4, y - H * 0.5, W - 8, 11, 1.5, '#fffdf2'); }));
    box(c, 0, y, w, 8, 0, lin(c, 0, y, 0, y + 8, ['#b5713a', '#7d4517'])); c.fillStyle = 'rgba(92,48,10,.16)'; c.fillRect(0, y + 8, w, 7);
    c.fillStyle = lin(c, 0, D - 30, 0, D, ['rgba(20,60,60,0)', 'rgba(20,60,60,.25)']); c.fillRect(0, D - 30, w, 30);
    c.fillStyle = lin(c, 0, D, 0, h, ['#a8632f', '#74401a']); c.fillRect(0, D, w, h - D); c.fillStyle = '#d09057'; c.fillRect(0, D, w, 2.5); c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(0, D + 2.5, w, 3);
    for (let i = 0; i < 9; i++) { const s = SPOT[i + 40]; line(c, [[s.v * w, D + 14 + i * 10], [s.v * w + 60 + s.r * 120, D + 15 + i * 10]], 'rgba(70,34,8,.18)', 1.2); }
  }
  const card = (c, x, y, w, h, dark) => { box(c, x + 4, y + 5, w, h, 4, 'rgba(12,44,46,.24)'); box(c, x, y, w, h, 4, lin(c, 0, y, 0, y + h, dark ? ['#1d3a44', '#142a32'] : ['#ffffff', '#f6f6ee'])); };   // dark: behind what is white

  // ---------- glass ----------
  function shape(c, x, rim, base, r) { c.beginPath(); c.moveTo(x - r, rim); c.lineTo(x - r, base - r); c.arc(x, base - r, r, Math.PI, 0, true); c.lineTo(x + r, rim); }
  const chord = (r, up) => (up >= r ? r : Math.sqrt(Math.max(0, r * r - (r - up) * (r - up))));   // half width at a height above the bottom
  function glass(c, x, rim, base, r) {
    const k = r / 34; c.lineCap = 'round'; c.lineWidth = 3 * k; c.strokeStyle = lin(c, x - r, 0, x + r, 0, [[0, '#dcecf0'], [0.45, '#b0cad2'], [0.55, '#86a8b3'], [1, '#688d99']]); shape(c, x, rim, base + 1.5 * k, r + 1.5 * k); c.stroke();
    box(c, x - r * 0.72, rim + 9 * k, r * 0.15, base - rim - r - 14 * k, 3 * k, 'rgba(255,255,255,.55)');
    c.strokeStyle = '#eef8fa'; c.lineWidth = 3 * k; c.beginPath(); c.ellipse(x, rim, r + 4 * k, 5 * k, 0, 0, TAU); c.stroke(); c.strokeStyle = 'rgba(60,96,108,.6)'; c.lineWidth = k; c.beginPath(); c.ellipse(x, rim, r + 5.6 * k, 6 * k, 0, 0, TAU); c.stroke();
  }
  // Liquid from `top` down. L: [colour, how much of what is behind it is hidden]
  function pour(c, x, top, base, r, L, floor) {
    c.save(); shape(c, x, top - 3, base, r); c.closePath(); c.clip(); c.fillStyle = rgba(L[0], L[1]); c.fillRect(x - r, top, 2 * r, (floor || base) - top);
    c.fillStyle = lin(c, x - r, 0, x + r, 0, [[0, 'rgba(4,26,34,.3)'], [0.2, 'rgba(4,26,34,.05)'], [0.5, 'rgba(255,255,255,.08)'], [0.82, 'rgba(4,26,34,.05)'], [1, 'rgba(4,26,34,.24)']]); c.fillRect(x - r, top, 2 * r, (floor || base) - top); c.restore();
    c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x - r, top - 2.5); c.quadraticCurveTo(x, top + 3, x + r, top - 2.5); c.stroke();
  }
  function rack(c, g, xs, half) {   // the wooden stand: what is behind the tubes, then what is in front of them
    const a = xs[0] - half, b = xs[xs.length - 1] + half, y = g.rim + 40, wood = (yy, h, k) => { box(c, a, yy, b - a, h, 3, lin(c, 0, yy, 0, yy + h, ['#e9b476', '#c4843f', '#a0642a'].map(x => shade(x, k)))); };
    return { back() { [a + 2, b - 12].forEach(x => box(c, x, y - 10, 10, g.desk - y + 12, 2, lin(c, x, 0, x + 10, 0, ['#8a5522', '#c98d4c', '#7a4718']))); wood(y - 7, 9, -0.25); }, front() { wood(y + 2, 17, 0); wood(g.desk - 16, 20, 0.02); } };
  }
  function label(c, s, x, y, max) { if (!s) return; let z = 16; c.font = '600 ' + z + 'px ' + NUM; while (c.measureText(s).width > (max || 130) - 14 && z > 10) c.font = '600 ' + --z + 'px ' + NUM; const w = c.measureText(s).width + 16; box(c, x - w / 2 + 1, y - 10, w, 23, 4, 'rgba(60,30,6,.3)'); box(c, x - w / 2, y - 12, w, 23, 4, '#fffdf2'); text(c, s, x, y, z, '#10282f'); }
  function pill(c, x, y, s) {   // a small clock and the time that has passed
    c.font = '600 16px ' + NUM; const w = c.measureText(s).width + 42; box(c, x - w / 2, y - 15, w, 30, 15, '#083f4b'); disc(c, x - w / 2 + 16, y, 9, '#fffdf2'); line(c, [[x - w / 2 + 16, y - 6], [x - w / 2 + 16, y], [x - w / 2 + 20, y + 3]], '#c4126a', 2); text(c, s, x + 12, y + 0.5, 16, '#fff');
  }
  function lamp(c, x, desk, time, tall) {   // spirit lamp
    const y = desk + 5; oval(c, x + 4, y + 1, 36, 5, 'rgba(0,0,0,.28)');
    c.fillStyle = 'rgba(206,232,238,.92)'; c.beginPath(); c.moveTo(x - 30, y - 3); c.quadraticCurveTo(x - 32, y - 24, x - 11, y - 28); c.lineTo(x + 11, y - 28); c.quadraticCurveTo(x + 32, y - 24, x + 30, y - 3); c.quadraticCurveTo(x, y + 3, x - 30, y - 3); c.fill();
    c.fillStyle = 'rgba(120,80,190,.6)'; c.beginPath(); c.moveTo(x - 28, y - 4); c.quadraticCurveTo(x - 29, y - 14, x - 22, y - 16); c.lineTo(x + 22, y - 16); c.quadraticCurveTo(x + 29, y - 14, x + 28, y - 4); c.quadraticCurveTo(x, y + 1, x - 28, y - 4); c.fill();
    box(c, x - 11, y - 35, 22, 8, 2, lin(c, x - 11, 0, x + 11, 0, ['#7a5208', '#ffe9a6', '#d3a02c', '#6d4a08'])); box(c, x - 4, y - 40, 8, 6, 1, '#efe7d4'); if (tall) fire(c, x, y - 40, 10, tall, time);
  }
  function fire(c, x, y, w, h, time, cols) {
    const [a, b, d] = cols || ['rgba(255,150,30,.85)', 'rgba(255,220,100,.95)', 'rgba(80,140,255,.85)'], f = 1 + Math.sin(time * 17) * 0.05 + Math.sin(time * 29) * 0.04, sway = Math.sin(time * 7) * w * 0.15;
    [[1, 1, a], [0.68, 0.7, b], [0.42, 0.34, d]].forEach(([k, m, col]) => { const W = w * k; c.fillStyle = col; c.beginPath(); c.moveTo(x - W, y); c.quadraticCurveTo(x - W * 1.25, y - h * m * 0.45, x + sway, y - h * m * f); c.quadraticCurveTo(x + W * 1.25, y - h * m * 0.45, x + W, y); c.quadraticCurveTo(x, y + 4, x - W, y); c.fill(); });
  }
  function steam(c, x, y, a, time, col) { for (let i = 0; i < 16; i++) { const s = SPOT[i * 3 + 9], p = (time * 0.3 + s.v) % 1; disc(c, x + s.u * 34 + Math.sin(time + s.p) * 6, y - p * 92, 8 + p * 17, rgba(col || '#ffffff', 0.62 * a * (1 - p))); } }
  function beaker(c, x, y, w, h, fill) { c.save(); c.beginPath(); c.roundRect(x - w / 2, y - h, w, h, [2, 2, 12, 12]); c.fillStyle = 'rgba(222,240,244,.6)'; c.fill(); c.clip(); fill(y - h, y); c.restore(); c.strokeStyle = '#7f9fa9'; c.lineWidth = 3; c.beginPath(); c.moveTo(x - w / 2 - 6, y - h - 5); c.lineTo(x - w / 2, y - h + 3); c.lineTo(x - w / 2, y - 12); c.quadraticCurveTo(x - w / 2, y, x - w / 2 + 12, y); c.lineTo(x + w / 2 - 12, y); c.quadraticCurveTo(x + w / 2, y, x + w / 2, y - 12); c.lineTo(x + w / 2, y - h + 3); c.lineTo(x + w / 2 + 6, y - h - 5); c.stroke(); box(c, x - w / 2 + 7, y - h + 12, 5, h - 34, 2.5, 'rgba(255,255,255,.6)'); }

  // ---------- parts that several benches share ----------
  const grains = (c, x, y, a, b, n, col, r, from) => { for (let i = 0; i < n; i++) { const d = SPOT[(i * 3 + (from || 0)) % 260]; disc(c, x + d.u * a, y - d.v * b, r + d.r * r, i % 3 ? col : shade(col, i % 2 ? 0.22 : -0.16)); } };
  function bottle(c, x, y, tag) {   // a brown bottle: nobody can see what is in it
    oval(c, x + 3, y, 36, 5, 'rgba(0,0,0,.28)'); box(c, x - 32, y - 84, 64, 84, [16, 16, 7, 7], lin(c, x - 32, 0, x + 32, 0, ['#5a2c0e', '#a05a24', '#7a3f16', '#421e08'])); box(c, x - 12, y - 104, 24, 24, 3, lin(c, x - 12, 0, x + 12, 0, ['#5a2c0e', '#a05a24', '#4a230b'])); box(c, x - 16, y - 116, 32, 15, 4, '#22343a'); box(c, x - 25, y - 80, 7, 56, 3, 'rgba(255,255,255,.22)');
    if (tag) { box(c, x - 25, y - 60, 50, 36, 3, '#fffdf2'); let z = 22; c.font = '600 ' + z + 'px ' + NUM; while (c.measureText(tag).width > 46 && z > 10) c.font = '600 ' + --z + 'px ' + NUM; text(c, tag, x, y - 41, z, '#10282f'); }
  }
  function torch(c, x, y, x2, inside, a, b) {   // a pocket lamp whose beam goes through a glass between a and b. inside: 0 to 1, how bright the beam is in the liquid
    line(c, [[x + 30, y], [a, y]], 'rgba(255,236,150,.16)', 9); line(c, [[b, y], [x2, y]], 'rgba(255,236,150,.16)', 9);
    if (inside) { c.fillStyle = lin(c, a, 0, b, 0, [rgba('#fff6c2', 0.95 * inside), rgba('#ffe98a', 0.6 * inside)]); c.beginPath(); c.moveTo(a, y - 6); c.lineTo(b, y - 9); c.lineTo(b, y + 9); c.lineTo(a, y + 6); c.closePath(); c.fill(); }
    disc(c, x2, y, 8, '#fff3b0'); disc(c, x2, y, 4, '#ffffff'); box(c, x - 30, y - 11, 50, 22, 4, lin(c, 0, y - 11, 0, y + 11, ['#5b7480', '#c6d6db', '#3f5560'])); poly(c, [[x + 20, y - 11], [x + 32, y - 16], [x + 32, y + 16], [x + 20, y + 11]], '#8fa7b0');
  }
  // A funnel with filter paper over a glass. wet: the colour of what drips through, or null;  rest: the colour of the solid that stays;  p: how far it has gone
  function filterSet(c, x, D, L, wet, rest, p, time, heap) {
    const y = D - 172; line(c, [[x + 78, D], [x + 78, y - 26]], '#5b7480', 6); box(c, x + 44, D - 6, 52, 7, 2, '#5b7480'); line(c, [[x + 78, y + 34], [x + 26, y + 34]], '#5b7480', 5);
    beaker(c, x, D - 6, 82, 84, (top, base) => { if (wet) { c.fillStyle = rgba(wet[0], wet[1]); c.fillRect(x - 41, base - 56 * p, 82, 56 * p); } }); if (wet && p > 0 && p < 1) for (let i = 0; i < 3; i++) oval(c, x, y + 92 + ((time * 60 + i * 22) % 60), 2.2, 4, rgba(wet[0], 0.95));
    poly(c, [[x - 52, y], [x + 52, y], [x + 6, y + 60], [x + 6, y + 88], [x - 6, y + 88], [x - 6, y + 60]], 'rgba(222,240,244,.75)'); poly(c, [[x - 46, y - 4], [x + 46, y - 4], [x, y + 54]], '#fffdf6'); c.save(); c.beginPath(); c.moveTo(x - 43, y - 1); c.lineTo(x + 43, y - 1); c.lineTo(x, y + 52); c.closePath(); c.clip();
    if (L && p < 1) { const t = y + 4 + 46 * p; c.fillStyle = rgba(L[0], Math.min(1, L[1] + 0.2)); c.fillRect(x - 46, t, 92, 60); } if (rest) { const h = heap || 30 * p; if (rest === '#ffffff') rest = '#ccd6d4'; if (h > 1) { c.fillStyle = rest; c.fillRect(x - 46, y + 52 - h - 6, 92, 60); grains(c, x, y + 50, 34, h, 60, rest, 1.6); } } c.restore();
    line(c, [[x - 52, y], [x - 6, y + 60], [x - 6, y + 88]], '#7f9fa9', 2.5); line(c, [[x + 52, y], [x + 6, y + 60], [x + 6, y + 88]], '#7f9fa9', 2.5);
  }

  // ---------- solution, colloid or suspension ----------
  const MADE = {   // [the liquid], the grains in it
    salt: [CLEAR], sugar: [CLEAR], alum: [CLEAR], starch: [['#e9efec', 0.55]], milk: [['#fcfbf3', 0.97]], eggWhite: [['#f1ecd2', 0.5]],
    soil: [['#a87a45', 0.88], '#7a4d22'], chalk: [['#f6f8f6', 0.94], '#ffffff'], sand: [CLEAR, '#c79a4b']
  };
  function tellBench(c, g, s, time) {
    const D = g.desk, on = s.phase !== 'ready', q = s.q, [L, dust] = on ? MADE[s.sample] : [null, null], T = s.test, p = step(q, 0.1, 0.9), x = g.right - 8, xb = g.left - 28, path = on && K.see(s.sample, 'beam')[0] === 'beam.path';
    card(c, x - 100, g.rim - 14, 196, D - g.rim + 8, T !== 'look');
    if (T === 'filter') filterSet(c, x - 14, D, L, on ? L && dust ? (s.sample === 'sand' ? CLEAR : ['#dfeaea', 0.5]) : L : null, dust, on ? p : 0, time);
    else {
      const y = D - 6, top = y - 122;
      if (T === 'look') { for (let i = 0; i < 9; i++) box(c, x - 84, g.rim + 6 + i * 25, 164, 9, 2, i % 2 ? '#c4126a' : '#10282f'); }   // a striped card behind the glass
      beaker(c, x, y, 112, 146, () => {
        if (!on) return; const sunk = dust && T === 'stand' ? p : 0, k = dust ? 1 - 0.88 * sunk : 1, fill = step(q, 0, 0.12), t = y - (y - top) * fill; c.fillStyle = rgba(L[0], L[1] * k + 0.08); c.fillRect(x - 56, t, 112, y - t); if (!dust || fill < 1) return;
        const quick = s.sample === 'sand' ? step(q, 0.12, 0.5) : sunk, h = (y - top) * (1 - quick) + 12 * quick; if (quick > 0.2) { c.fillStyle = rgba(dust === '#ffffff' ? '#e4e8e4' : dust, quick); c.fillRect(x - 56, y - 13 * quick, 112, 14); } grains(c, x, y - 2, 52, h, s.sample === 'sand' ? 110 : 70, dust, 1.3);
      });
      if (T === 'beam') torch(c, x - 74, y - 66, x + 88, path && on ? step(q, 0.2, 0.5) * (s.sample === 'sand' ? 0.45 : 1) : 0, x - 54, x + 54);
      if (T === 'stand' && on) pill(c, x, g.rim + 8, Math.round(20 * q) + ' min');
    }
    bottle(c, xb, D - 2, s.tag);
  }

  // ---------- a mixture and a method ----------
  // What a mixture looks like in a tube: dry or wet, and its colours
  const BLEND = { oilWater: { oil: true, of: CLEAR }, amSalt: { dry: '#fafbfa' }, iodineWater: { of: ['#a85a1c', 0.72] }, nuts: { dry: '#c08a4c' }, chalkWater: { of: ['#f6f8f6', 0.94], dust: '#ffffff' } }, OIL = ['#f0cf57', 0.92];
  function splitBench(c, g, s, time) {
    const D = g.desk, x = g.mid, on = s.phase !== 'ready', q = s.q, p = step(q, 0.1, 0.95), m = BLEND[s.mixture], good = K.split(s)[0] !== 'part.still'; card(c, x - 112, g.rim - 14, 224, D - g.rim + 8, s.mixture !== 'nuts' && s.mixture !== 'iodineWater');
    if (s.method === 'filter') { filterSet(c, x - 14, D, m.dry ? null : m.oil ? OIL : m.of, m.dry ? null : m.oil ? ['#e9e2b0', 0.7] : m.dust ? CLEAR : m.of, m.dry || m.dust, on ? p : 0, time, m.dry ? 30 : 0); return; }
    if (s.method === 'funnel') {
      const y = g.rim + 26, H = 120, C = y + H + 8; line(c, [[x + 92, D], [x + 92, y - 14]], '#5b7480', 6); box(c, x + 40, D - 6, 72, 7, 2, '#5b7480'); line(c, [[x + 92, y + 42], [x + 40, y + 42]], '#5b7480', 5);
      beaker(c, x, D - 6, 78, 70, (t, b) => { if (on && m.oil) { c.fillStyle = rgba('#a9d6e2', 0.75); c.fillRect(x - 39, b - 44 * p, 78, 44 * p); } else if (on && !m.dry) { c.fillStyle = rgba(m.of[0], m.of[1]); c.fillRect(x - 39, b - 40 * p, 78, 40 * p); } });
      const pear = () => { c.beginPath(); c.moveTo(x - 9, y - 12); c.bezierCurveTo(x - 60, y + 6, x - 56, y + 66, x - 6, y + H); c.lineTo(x + 6, y + H); c.bezierCurveTo(x + 56, y + 66, x + 60, y + 6, x + 9, y - 12); c.closePath(); };
      c.save(); pear(); c.fillStyle = 'rgba(222,240,244,.55)'; c.fill(); c.clip(); if (m.oil) { const cut = y + 56 + 56 * p, t = y + 12 + 34 * p; c.fillStyle = 'rgba(169,214,226,.8)'; c.fillRect(x - 70, cut, 140, H); c.fillStyle = rgba(OIL[0], OIL[1]); c.fillRect(x - 70, t, 140, cut - t); line(c, [[x - 70, cut], [x + 70, cut]], 'rgba(255,255,255,.9)', 2); }
      else if (m.dry) { grains(c, x, y + H, 44, 76, 230, m.dry, 2.2); } else { c.fillStyle = rgba(m.of[0], m.of[1]); c.fillRect(x - 70, y + 14 + 50 * (on ? p : 0), 140, H); } c.restore(); c.strokeStyle = '#7f9fa9'; c.lineWidth = 3; pear(); c.stroke();
      box(c, x - 6, C - 6, 12, 58, 2, 'rgba(210,232,238,.95)'); box(c, x - 14, C + 4, 28, 9, 3, '#c4126a'); box(c, x - 11, y - 26, 22, 15, 4, '#c98d4c'); if (on && !m.dry && q < 0.95) line(c, [[x, C + 50], [x, D - 14]], m.oil ? 'rgba(120,190,208,.9)' : rgba(m.of[0], 0.9), 3); return;
    }
    if (s.method === 'sublime') {
      const y = D - 104; lamp(c, x, D, time, on && q < 1 ? 44 : 0); [[-54, -64], [54, 64]].forEach(([a, b]) => line(c, [[x + a, y + 3], [x + b, D]], '#5b7480', 5)); box(c, x - 64, y, 128, 5, 2, '#5b7480');
      c.fillStyle = lin(c, x - 60, 0, x + 60, 0, ['#c9d4d6', '#ffffff', '#b4c2c5']); c.beginPath(); c.moveTo(x - 60, y - 24); c.quadraticCurveTo(x - 46, y, x, y); c.quadraticCurveTo(x + 46, y, x + 60, y - 24); c.closePath(); c.fill();
      if (m.dry) { const left = good ? 1 - 0.5 * p : 1, col = s.mixture === 'nuts' && on ? mix(m.dry, '#3a2412', p) : m.dry; oval(c, x, y - 23, 50, 7, shade(col, -0.1)); for (let i = 0; i < 130 * left; i++) { const d = SPOT[(i * 3) % 260]; disc(c, x + d.u * 48, y - 22 - d.v * 15 * left * (1 - d.u * d.u), 2.2 + d.r * 1.6, i % 3 ? col : shade(col, -0.14)); } } else oval(c, x, y - 23, 54, 7, m.oil ? '#e8cf6c' : rgba(m.of[0], 0.95));
      if (on && q < 1) steam(c, x, y - 34, good ? 0.7 : 0.45, time, s.mixture === 'iodineWater' ? '#a874c8' : s.mixture === 'nuts' ? '#8d8a86' : '#ffffff');
      const T = y - 128, cone = () => { c.beginPath(); c.moveTo(x - 58, y - 28); c.lineTo(x - 7, T); c.lineTo(x - 7, T - 40); c.lineTo(x + 7, T - 40); c.lineTo(x + 7, T); c.lineTo(x + 58, y - 28); }; cone(); c.fillStyle = 'rgba(214,236,242,.32)'; c.fill();
      if (good && on) { c.save(); cone(); c.closePath(); c.clip(); for (let i = 0; i < 240 * p; i++) { const d = SPOT[(i * 5 + 1) % 260], z = (d.v * 3.7 + i * 0.017) % 1, w = 12 + 34 * z, X = x + (i % 2 ? 1 : -1) * (w - d.r * 8); disc(c, X, T + 14 + z * 66, 1.8 + d.r * 2.2, i % 3 ? '#ffffff' : '#dfe8ea'); } c.restore(); }
      cone(); c.strokeStyle = '#9fc0ca'; c.lineWidth = 3; c.stroke(); disc(c, x, T - 42, 9, '#ffffff'); disc(c, x - 4, T - 46, 6, '#f1f4f4'); return;
    }
    // shaken with a solvent that floats on water
    const st = rack(c, g, [x], 62), top = g.rim + 70, cut = m.dry ? g.base - 34 : g.rim + 146, shake = on && q < 0.35 ? Math.sin(time * 40) * 4 : 0, sol = s.mixture === 'iodineWater' ? ['#8a2fae', 0.86] : m.oil || s.mixture === 'nuts' ? ['#f0d873', 0.8] : ['#eaf2ec', 0.5]; st.back(); c.save(); c.translate(0, shake);
    if (m.dry) grains(c, x, g.base - 3, 25, 34, 110, m.dry, 2.4); else pour(c, x, m.oil && !on ? top + 40 : on ? cut : cut - 20, g.base, R, m.of[0] === '#a85a1c' && on ? fluid(m.of, ['#e2cfb8', 0.45], p) : m.of);
    if (m.oil && !on) pour(c, x, top + 30, g.base, R, OIL, cut); if (on) pour(c, x, top, g.base, R, fluid(['#eaf2ec', 0.5], sol, p), m.dry ? 0 : cut); glass(c, x, g.rim, g.base, R); c.restore(); st.front(); label(c, on ? 'C₆H₁₄' : '', x, g.rim + 51, 110);
  }

  // ---------- paper chromatography ----------
  const INK = {
    erythrosine: '#f0508c', allura: '#d8282f', indigo: '#33459f', sunset: '#f58a1f', tartrazine: '#ecc90f', brilliant: '#1a9ae4',
    bare: { Fe: '#d9b95a', Co: '#8fbbe0', Ni: '#cfe6c2', Cu: '#a5d6cc' }, ammonia: { Fe: '#9c4a22', Co: '#e58fa8', Ni: '#8fbfe6', Cu: '#1f4fc4' }, dmg: { Fe: '#9c4a22', Co: '#b98450', Ni: '#e0306f', Cu: '#1f4fc4' }
  };
  const LANES = { dyes: ['tartrazine', 'allura', 'brilliant', 'erythrosine', 'sunset', 'indigo'], ions: ['Cu', 'Ni', 'Fe', 'Co'], amino: ['leucine', 'glycine', 'proline', 'lysine', 'alanine'] };
  const laneTag = (kind, k) => (kind === 'ions' ? { Cu: 'Cu²⁺', Ni: 'Ni²⁺', Fe: 'Fe³⁺', Co: 'Co²⁺' }[k] : String(LANES[kind].indexOf(k) + 1));
  const inkOf = (s, k) => (s.kind === 'dyes' ? [INK[k], 0.9] : s.kind === 'ions' ? [INK[s.spray][k], s.spray === 'bare' ? 0.5 : 0.92] : s.spray === 'bare' ? null : [k === 'proline' ? '#e3b71c' : '#7a3c9e', 0.85]);
  function paperBench(c, g, s, time) {
    const wide = g.w > 500, a = wide ? 176 : 66, b = wide ? 446 : 276, y0 = g.desk - 46, u = wide ? 2.34 : 2.42, on = s.phase !== 'ready', rf = K.PAPER[s.kind].rf, names = LANES[s.kind], n = names.length + 1, F = on ? s.front * Math.sqrt(Math.min(1, s.q / 0.92)) : 0, Y = mm => y0 - mm * u, X = i => a + (b - a) * (i + 0.5) / n;
    box(c, a - 14, Y(104), b - a + 28, g.desk - Y(104), 8, 'rgba(222,240,244,.5)'); c.fillStyle = 'rgba(120,190,208,.55)'; c.fillRect(a - 12, y0 + 12, b - a + 24, g.desk - y0 - 14);
    box(c, a, Y(101), b - a, y0 + 30 - Y(101), 1, '#fffef8'); if (on) { c.fillStyle = 'rgba(150,196,206,.3)'; c.fillRect(a, Y(F), b - a, y0 + 30 - Y(F)); line(c, [[a, Y(F)], [b, Y(F)]], '#5f98a6', 1.6); } else { c.fillStyle = 'rgba(150,196,206,.3)'; c.fillRect(a, y0 + 12, b - a, 18); }
    line(c, [[a, y0], [b, y0]], '#4b5558', 1.6);
    const blob = (x, mm, ink) => { if (!ink) return; const k = 1 + mm / 160; oval(c, x, Y(mm), 7.5 * Math.min(1.25, k), 6 * k, rgba(ink[0], ink[1] * 0.55)); oval(c, x, Y(mm), 5.4, 4.4 * k, rgba(ink[0], ink[1])); };
    [...names, 'X'].forEach((k, i) => {
      const x = X(i), t = k === 'X' ? 'X' : laneTag(s.kind, k); text(c, t, x, y0 + 21, s.kind === 'ions' ? 14 : 15, k === 'X' ? '#c4126a' : '#10282f');
      if (!on) { if (s.kind === 'dyes') disc(c, x, y0, 5, k === 'X' ? '#26262e' : INK[k]); else { c.strokeStyle = '#8b979b'; c.lineWidth = 1; c.beginPath(); c.arc(x, y0, 5, 0, TAU); c.stroke(); } return; }
      (k === 'X' ? s.X : [k]).forEach(z => blob(x, rf[z] * F, inkOf(s, z)));
    });
    // the ruler: 0 stands on the start line
    const r = a - 14; box(c, r - 34, Y(103), 32, y0 + 6 - Y(103), 2, '#f4d98c'); for (let mm = 0; mm <= 100; mm++) { const w = mm % 10 ? (mm % 5 ? 5 : 9) : 13; line(c, [[r - 2, Y(mm)], [r - 2 - w, Y(mm)]], '#3a2a08', mm % 10 ? 0.7 : 1.2); if (mm % 10 === 0) text(c, String(mm), r - 25, Y(mm), 11.5, '#3a2a08'); }
    c.strokeStyle = '#7f9fa9'; c.lineWidth = 3; c.beginPath(); c.roundRect(a - 14, Y(104), b - a + 28, g.desk - Y(104) - 1, 8); c.stroke(); box(c, a - 20, Y(104) - 7, b - a + 40, 9, 3, '#8fb3bd');
    // the line of what is measured, and a closer look at the ruler there
    const W = 84, cx = wide ? 548 : g.w - 48, cy = g.desk - 150, H = 176, mm = s.phase === 'done' && K.seenOn(s) ? K.travel(s) : null; card(c, cx - W / 2, cy - H / 2, W, H); c.save(); c.beginPath(); c.rect(cx - W / 2, cy - H / 2, W, H); c.clip();
    if (mm != null) { const v = 13, z = m => cy - (m - mm) * v; box(c, cx - W / 2, cy - H / 2, 50, H, 0, '#f4d98c'); for (let m = Math.max(0, Math.floor(mm - 8)); m <= Math.min(100, mm + 8); m++) { const w = m % 10 ? (m % 5 ? 9 : 15) : 21; line(c, [[cx - W / 2 + 50, z(m)], [cx - W / 2 + 50 - w, z(m)]], '#3a2a08', 1.6); if (m % 5 === 0) text(c, String(m), cx - W / 2 + 15, z(m), 16, '#3a2a08'); }
      if (s.read !== 'front') { const k = inkOf(s, K.spotOf(s)); if (k) oval(c, cx + 25, cy, 13, 19, rgba(k[0], k[1])); } else { c.fillStyle = 'rgba(150,196,206,.45)'; c.fillRect(cx - W / 2 + 50, cy, W - 50, H); } line(c, [[cx - W / 2, cy], [cx + W / 2, cy]], '#c4126a', 1.8); } c.restore();
    if (mm != null) { c.save(); c.setLineDash && c.setLineDash([5, 4]); line(c, [[r - 2, Y(mm)], [s.read === 'front' ? b : X(s.read === 'low' || s.read === 'high' ? n - 1 : names.indexOf(s.read)), Y(mm)]], '#c4126a', 1.6); c.restore(); }
  }

  // ---------- sols ----------
  const SOL = { ironSol: ['#a8321c', 0.86], ironCold: ['#ecc04a', 0.55], starchSol: ['#e9efec', 0.55], starchCold: ['#eef4f4', 0.5], aluminiumSol: ['#eef5f7', 0.6], gumSol: ['#f0e2ba', 0.45], gelatinSol: ['#f5eac2', 0.4] };
  function solBench(c, g, s, time) {
    const D = g.desk, on = s.phase !== 'ready', q = s.q, ready = s.what === 'ready', made = ready ? s.sol : s.water === 'boil' ? s.what + 'Sol' : s.what + 'Cold', first = ready ? 0 : 0.5, p = step(q, 0.05, 0.5), late = step(q, first + 0.1, 0.98), x = g.left - 8, X = g.right, L = SOL[made], start = ['#cfe6ec', 0.55];
    card(c, X - 78, g.rim - 14, 156, D - g.rim + 8, s.look === 'beam' || /starch|aluminium|gum|gelatin/.test(ready ? 'gum' : s.what));
    if (ready) bottle(c, x, D - 2, s.tag); else {
      const hot = s.water === 'boil', y = hot ? D - 104 : D - 6; card(c, x - 78, g.rim - 14, 156, D - g.rim + 8); if (hot) { lamp(c, x, D, time, q < 0.6 ? 44 : 0); [[-52, -60], [52, 60]].forEach(([a, b]) => line(c, [[x + a, y + 3], [x + b, D]], '#5b7480', 5)); box(c, x - 62, y, 124, 5, 2, '#5b7480'); }
      beaker(c, x, y, 108, 112, () => { const k = fluid(start, L, on ? p : 0); c.fillStyle = rgba(k[0], k[1]); c.fillRect(x - 54, y - 78, 108, 78); if (hot && q < 0.6) for (let i = 0; i < 26; i++) { const d = SPOT[i * 4 + 1], z = (time * (0.6 + d.r) + d.v) % 1; disc(c, x + d.u * 48, y - 4 - z * 70, 1.4 + d.r * 3, 'rgba(255,255,255,.75)'); } if (made === 'starchCold' && on) grains(c, x, y - 2, 50, 12 + 40 * (1 - p), 90 * p, '#ffffff', 1.8); });
      if (hot && q < 0.6) steam(c, x, y - 90, 0.7, time); const Z = y - 176; c.save(); box(c, x - 34, Z, 12, 42, 4, 'rgba(210,232,238,.95)'); box(c, x - 34, Z + 14, 12, 28, 3, s.what === 'iron' ? '#e0a51e' : '#f4f6f4'); poly(c, [[x - 32, Z + 42], [x - 24, Z + 42], [x - 28, Z + 56]], '#cfe3e8'); if (on && q < 0.45) oval(c, x - 28, Z + 60 + ((time * 70) % 30), 3, 4.4, s.what === 'iron' ? '#e0a51e' : '#ffffff'); c.restore(); label(c, s.what === 'iron' ? 'FeCl₃' : '', x + 26, Z + 20, 80);
    }
    const pull = on && late > 0, top = g.rim + 92, base = g.base, r = 34; if (pull) {
      const fl = s.look === 'drops' && K.sol(s)[0] === 'flakes', k = step(late, 0.25, 0.95), F = fl ? fluid(L, ['#dfe9e8', 0.4], k) : L; pour(c, X, top, base, r, F);
      if (fl) { const col = made === 'ironSol' ? '#8a3517' : '#ffffff'; c.save(); shape(c, X, top, base, r); c.closePath(); c.clip(); grains(c, X, base - 2, 30, (base - top - 8) * (1 - 0.72 * k), 170 * step(late, 0.1, 0.4), col, 2.4); c.restore(); }
      if (made === 'starchCold') { c.save(); shape(c, X, top, base, r); c.closePath(); c.clip(); grains(c, X, base - 2, 30, 80 * (1 - k) + 20, 110, '#ffffff', 2); c.restore(); }
      if (s.look === 'drops') { box(c, X - 5, g.rim - 8, 10, 34, 3, 'rgba(210,232,238,.95)'); poly(c, [[X - 4, g.rim + 26], [X + 4, g.rim + 26], [X, g.rim + 38]], '#cfe3e8'); if (late < 0.4) oval(c, X, g.rim + 44 + ((time * 80) % 40), 2.6, 4, '#bfe0ea'); }
    }
    glass(c, X, g.rim + 20, base, r); if (s.look === 'beam') torch(c, X - 56, top + 74, X + 68, pull && K.sol(s)[0] === 'beam.path' ? step(late, 0.2, 0.6) * (/iron/.test(made) ? 1 : 0.8) : 0, X - r, X + r); if (s.look === 'drops') label(c, 'Na₂SO₄', X, D - 14 + 34, 90);
  }

  // ---------- dialysis ----------
  function dialysisBench(c, g, s, time) {
    const D = g.desk, wide = g.w > 500, on = s.phase !== 'ready', q = s.q, x = wide ? 270 : 138, X = wide ? 480 : 322, w = wide ? 230 : 206, y = D - 6; card(c, x - w / 2 - 12, g.rim - 14, w + 24, D - g.rim + 8); card(c, X - 50, g.rim - 14, 100, D - g.rim + 8, true);
    line(c, [[x - w / 2 + 6, g.rim + 14], [x + w / 2 - 6, g.rim + 14]], '#9a6430', 7); line(c, [[x, g.rim + 14], [x, y - 156]], '#efe7d4', 3);
    beaker(c, x, y, w, 150, () => { c.fillStyle = 'rgba(160,212,226,.55)'; c.fillRect(x - w / 2, y - 122, w, 122); if (on && q < 0.7) for (let i = 0; i < 34; i++) { const d = SPOT[i * 5 + 2], z = (time * 0.35 + d.v) % 1; const A = d.p, rr = 38 + z * (w / 2 - 44); disc(c, x + Math.cos(A) * rr, y - 62 + Math.sin(A) * rr * 0.55, 2, 'rgba(255,255,255,' + (0.9 * (1 - z)).toFixed(2) + ')'); } });
    c.fillStyle = lin(c, x - 36, 0, x + 36, 0, ['#7e2412', '#c2442a', '#8c2a16']); c.beginPath(); c.moveTo(x - 5, y - 154); c.bezierCurveTo(x - 14, y - 130, x - 38, y - 110, x - 38, y - 62); c.bezierCurveTo(x - 38, y - 22, x + 38, y - 22, x + 38, y - 62); c.bezierCurveTo(x + 38, y - 110, x + 14, y - 130, x + 5, y - 154); c.closePath(); c.fill(); c.strokeStyle = 'rgba(255,248,226,.85)'; c.lineWidth = 3; c.stroke(); box(c, x - 8, y - 158, 16, 7, 3, '#efe7d4'); label(c, 'Fe(OH)₃', x, y - 64, 74);
    const late = on ? step(q, 0.72, 0.98) : 0, top = g.rim + 104; if (late) pour(c, X, top, g.base, 28, CLEAR); if (late && s.test === 'silver') { const k = K.dialysis(s)[0], a = k === 'solid.white' ? 1 : k === 'solid.faint' ? 0.3 : 0; if (a) { c.save(); shape(c, X, top, g.base, 28); c.closePath(); c.clip(); c.fillStyle = rgba('#ffffff', 0.85 * a * late); c.fillRect(X - 28, top, 56, g.base - top); if (a === 1) grains(c, X, g.base - 2, 26, 44, 90 * late, '#ffffff', 2.2); c.restore(); } }
    glass(c, X, g.rim + 34, g.base, 28); if (s.test === 'silver') label(c, 'AgNO₃', X, g.rim + 6, 90); if (on) pill(c, x, D + 38, Math.round(s.n * 30 * Math.min(1, q / 0.7)) + ' min');
  }

  // ---------- emulsions ----------
  function emulsionBench(c, g, s, time) {
    const D = g.desk, x = g.left, X = g.right + 4, on = s.phase !== 'ready', q = s.q, shake = on && q < 0.3, p = step(q, 0.32, 1), st = rack(c, g, [x], 62), top = g.rim + 70, cut = g.rim + 128, tint = { mustard: '#e2b53a', castor: '#f2e3a6', machine: '#dcb878' }[s.oil], milk = ['#f6eed2', 0.97]; card(c, x - 54, g.rim - 22, 108, D - g.rim + 20); st.back();
    c.save(); c.translate(0, shake ? Math.sin(time * 42) * 6 : 0);
    if (!on) { pour(c, x, cut, g.base, R, CLEAR); pour(c, x, top, g.base, R, [tint, 0.92], cut); }
    else { const a = top + (cut - top) * p, b = g.base - (g.base - cut) * p; pour(c, x, b, g.base, R, CLEAR); pour(c, x, a, g.base, R, milk, b); if (p > 0.02) pour(c, x, top, g.base, R, [tint, 0.92], a); if (p < 1) { c.save(); shape(c, x, a, g.base, R); c.lineTo(x + R, b); c.closePath(); c.clip(); for (let i = 0; i < 70 * (1 - p); i++) { const d = SPOT[i * 3 + 1]; disc(c, x + d.u * R * 0.92, a + d.v * (b - a), 1.6 + d.r * 3, rgba(tint, 0.75)); } c.restore(); } }
    glass(c, x, g.rim, g.base, R); box(c, x - 26, g.rim - 14, 52, 22, 5, '#c98d4c'); c.restore(); st.front(); label(c, s.tag, x, g.rim + 51, 110);
    // a stopwatch that stops when the layers are back
    const Y = D - 118; oval(c, X + 3, D - 26, 60, 7, 'rgba(0,0,0,.22)'); box(c, X - 10, Y - 92, 20, 18, 4, '#9fb0b5'); disc(c, X, Y, 78, '#12343c'); disc(c, X, Y, 71, '#f7f8f4'); for (let i = 0; i < 60; i++) { const A = i / 60 * TAU, k = i % 5 ? 65 : 59; line(c, [[X + Math.sin(A) * k, Y - Math.cos(A) * k], [X + Math.sin(A) * 69, Y - Math.cos(A) * 69]], '#12343c', i % 5 ? 1 : 2.4); }
    const now = on ? K.apart(s) * (q < 0.3 ? 0 : p) : 0, A = now / 60 * TAU; box(c, X - 45, Y + 14, 90, 28, 5, '#12343c'); text(c, now.toFixed(1) + ' min', X, Y + 28.5, 18, '#8ff0c8'); line(c, [[X, Y], [X + Math.sin(A) * 54, Y - Math.cos(A) * 54]], '#c4126a', 3.4); disc(c, X, Y, 5, '#c4126a');
  }

  // ---------- muddy water ----------
  function waterBench(c, g, s, time) {
    const D = g.desk, wide = g.w > 500, on = s.phase !== 'ready', q = s.q, x = wide ? 150 : 74, xm = wide ? 330 : 196, X = wide ? 510 : 318, y = D - 6, at = K.STEPS.indexOf(s.step), t = K.cloud(Object.assign({}, s, { step: 'stand' })), p = step(q, 0.08, 0.6), clean = step(q, 0.55, 0.8), late = step(q, 0.82, 0.98), mud = '#8a5f30';
    card(c, x - 62, g.rim - 14, 124, D - g.rim + 8); card(c, xm - 50, g.rim - 14, 100, D - g.rim + 8); card(c, X - 58, g.rim - 14, 116, D - g.rim + 8, true);
    // the jar with alum: the mud gathers in flakes and sinks
    beaker(c, x, y, 104, 156, () => { const a = on ? 0.94 * (1 - p) + (0.05 + 0.85 * Math.sqrt(Math.min(1, t / 80))) * p : 0.94; c.fillStyle = 'rgba(180,214,222,.6)'; c.fillRect(x - 52, y - 126, 104, 126); c.fillStyle = rgba(mix('#c9a877', mud, a), a); c.fillRect(x - 52, y - 126, 104, 126); if (on) { const h = 20 * p * (1 - t / 130), f = s.dose ? 120 * (1 - t / 90) : 24; c.fillStyle = mud; c.fillRect(x - 52, y - h, 104, h); if (f > 0) grains(c, x, y - 3, 48, 118 * (1 - p) + 14 * p, f * step(q, 0.05, 0.25), mud, 2.4); } });
    box(c, x + 12, y - 196, 7, 150, 3, '#9fb0b5'); box(c, x - 1, y - 52, 33, 12, 2, '#7f9298'); label(c, s.dose + ' mg/L', x, g.rim + 6, 110);
    // the filters and the chlorine
    const lay = (i, top, h, col, r) => { if (at < i) return; box(c, xm - 32, top, 64, h, 3, 'rgba(226,241,244,.9)'); c.save(); c.beginPath(); c.roundRect(xm - 32, top, 64, h, 3); c.clip(); c.fillStyle = shade(col, -0.05); c.fillRect(xm - 32, top + 10, 64, h); grains(c, xm, top + h, 32, h - 12, 130, col, r); if (on && q > 0.5 && q < 0.85) { c.fillStyle = 'rgba(140,200,216,.35)'; c.fillRect(xm - 32, top, 64, h); } c.restore(); c.strokeStyle = '#7f9fa9'; c.lineWidth = 2.5; c.beginPath(); c.roundRect(xm - 32, top, 64, h, 3); c.stroke(); box(c, xm - 4, top + h, 8, 9, 1, '#7f9fa9'); };
    lay(1, g.rim + 8, 58, '#d9b36a', 2.2); lay(2, g.rim + 78, 58, '#2a2d30', 2.6); if (at >= 3) { bottle(c, xm, D - 2, 'Cl₂'); } else if (at === 0) { pill(c, xm, D - 60, Math.round(20 * (on ? Math.min(1, q / 0.6) : 0)) + ' min'); }
    // the test: a meter, a plate of jelly, or the nose
    const k = on ? late : 0, left = K.cloud(s); if (s.test === 'ntu') { box(c, X - 50, D - 104, 100, 98, 9, lin(c, 0, D - 104, 0, D, ['#f4f7f7', '#b9c7cb'])); box(c, X - 42, D - 94, 84, 34, 4, '#12343c'); text(c, k ? left.toFixed(1) : '- -', X, D - 77, 21, '#8ff0c8'); text(c, 'NTU', X, D - 47, 15, '#10282f'); disc(c, X - 24, D - 26, 7, '#c4126a'); disc(c, X, D - 26, 7, '#5b7480'); disc(c, X + 24, D - 26, 7, '#5b7480'); box(c, X - 17, D - 164, 34, 62, [3, 3, 8, 8], 'rgba(226,241,244,.95)'); if (k) { c.fillStyle = rgba('#8a6a40', 0.04 + 0.9 * Math.sqrt(Math.min(1, left / 80))); c.fillRect(X - 15, D - 152, 30, 48); } c.strokeStyle = '#7f9fa9'; c.lineWidth = 2; c.strokeRect(X - 17, D - 164, 34, 62); }
    if (s.test === 'germs') { const Y = D - 96, n = { 'germs.many': 90, 'germs.few': 22, 'germs.none': 0 }[K.water(s)[0]]; oval(c, X + 3, Y + 5, 53, 53, 'rgba(0,0,0,.35)'); disc(c, X, Y, 52, '#dfe9ea'); disc(c, X, Y, 47, '#f3dfa8'); if (k) for (let i = 0; i < n; i++) { const d = SPOT[i * 2 + 3], r = 43 * Math.sqrt(d.v); disc(c, X + Math.cos(d.p) * r, Y + Math.sin(d.p) * r, (1.6 + d.r * 2.6) * k, i % 3 ? '#fffdf0' : '#d8a24a'); } c.strokeStyle = 'rgba(127,159,169,.9)'; c.lineWidth = 2; c.beginPath(); c.arc(X, Y, 52, 0, TAU); c.stroke(); }
    if (s.test === 'smell') { beaker(c, X, D - 8, 74, 92, (a, b) => { c.fillStyle = 'rgba(180,214,222,.7)'; if (on && clean) c.fillRect(X - 37, b - 62 * clean, 74, 62 * clean); }); if (k && K.water(s)[0] !== 'smell.none') for (let i = 0; i < 3; i++) { const z = (time * 0.4 + i / 3) % 1; c.strokeStyle = 'rgba(255,255,255,' + (0.8 * (1 - z)).toFixed(2) + ')'; c.lineWidth = 3.5; c.lineCap = 'round'; const a = X - 22 + i * 22, b = D - 112 - z * 46; c.beginPath(); c.moveTo(a, b); c.bezierCurveTo(a + 9, b - 9, a - 9, b - 18, a, b - 27); c.stroke(); } }
  }

  const SCENES = { tell: tellBench, split: splitBench, dyes: paperBench, ions: paperBench, amino: paperBench, sol: solBench, dialysis: dialysisBench, emulsion: emulsionBench, water: waterBench };
  const api = { TALL, WIDE, LANES, laneTag, room, pill, bench: (c, g, s, time) => SCENES[s.kind](c, g, s, time) };
  root.MixturesDraw = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
