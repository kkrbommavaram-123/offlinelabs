/* Pictures of the eight benches. Knows nothing about controls or words: it is given what stands on the bench and how far the test has gone (s.q, 0 to 1).
   Sizes are in scene units: 390 x 464 on a phone and 650 x 440 on a wide screen. Only formulas, letters and numbers are written on the canvas. */
(function (root) {
  const K = root.OrganicKernel || require('./kernel.js');
  const TAU = Math.PI * 2, NUM = '"OL Barlow", "Segoe UI", Roboto, sans-serif', R = 32;
  const TALL = { w: 390, h: 464, desk: 402, rim: 128, base: 374, left: 108, right: 268, mid: 195, pot: 118, side: 296 };
  const WIDE = { w: 650, h: 440, desk: 376, rim: 104, base: 348, left: 236, right: 420, mid: 325, pot: 232, side: 440 };
  const CLEAR = ['#cfe6ec', 0.42];
  // The liquid of each test before the sample goes in, and the solid that belongs to it. tag: what the label says
  const START = {
    mix: { of: CLEAR, tag: 'H₂O' }, bicarb: { of: CLEAR, powder: '#f4f7f6', tag: 'NaHCO₃' }, mg: { of: null, ribbon: true, tag: 'Mg' }, cuo: { of: null, powder: '#241f1f', tag: 'CuO' }, br: { of: ['#ec8a1f', 0.82], tag: 'Br₂' },
    mno4: { of: ['#8a1d8f', 0.86], tag: 'MnO₄⁻' }, baeyer: { of: ['#8a1d8f', 0.86], tag: 'MnO₄⁻' }, ceric: { of: ['#f0a62a', 0.8], tag: 'Ce⁴⁺' }, ferric: { of: ['#e9c35c', 0.6], tag: 'Fe³⁺' }, dnp: { of: ['#f2bd4c', 0.66], tag: '2,4-DNP' },
    tollens: { of: CLEAR, tag: 'Ag⁺ / NH₃' }, fehling: { of: ['#1f4fc4', 0.84], tag: 'Cu²⁺' }, hydro: { of: ['#1f4fc4', 0.84], tag: 'Cu²⁺' }, azo: { of: CLEAR, tag: 'C₁₀H₇O⁻' }, ferrous: { of: ['#a9c79a', 0.6], powder: '#6f9a63', tag: 'Fe(OH)₂' }, tin: { of: CLEAR, tag: 'Sn / H⁺' }, zinc: { of: CLEAR, tag: 'Zn / Ag⁺' },
    iodine: { of: ['#b8651b', 0.72], tag: 'I₂' }, biuret: { of: ['#5fa9e0', 0.58], tag: 'Cu²⁺' }, ninhydrin: { of: CLEAR, tag: '' }, xantho: { of: CLEAR, tag: 'HNO₃' }, millon: { of: CLEAR, tag: 'Hg²⁺' },
    iron: { of: ['#b9d9a4', 0.6], tag: 'Fe²⁺' }, prusside: { of: ['#e0b08c', 0.42], tag: '[Fe(CN)₅NO]²⁻' }, lead: { of: CLEAR, tag: 'Pb²⁺' }, silver: { of: CLEAR, tag: 'Ag⁺' }, ammonia: { of: CLEAR, tag: 'NH₃' }
  };
  // What the tube looks like at the end. into: the liquid;  solid: its colour;  fill: how high it stands;  dust: the liquid stays cloudy
  const END = {
    'fade.orange': { into: CLEAR }, 'fade.purple': { into: CLEAR }, 'solid.white': { into: CLEAR, solid: '#fafcfb', fill: 30, dust: 0.45 }, 'solid.brown': { into: ['#e6d5b4', 0.5], solid: '#6b3d1c', fill: 24, dust: 0.3 }, 'solid.orange': { into: ['#f2c661', 0.6], solid: '#f08a1c', fill: 44, dust: 0.5 },
    'solid.red': { into: ['#c9b1a0', 0.5], solid: '#b23a1c', fill: 34, dust: 0.45 }, 'solid.black': { into: ['#8d9698', 0.5], solid: '#17181a', fill: 28, dust: 0.45 }, 'solid.cream': { into: CLEAR, solid: '#f6ecc4', fill: 32, dust: 0.5 }, 'solid.yellow': { into: CLEAR, solid: '#f4d533', fill: 32, dust: 0.5 },
    'turn.red': { into: ['#b3202a', 0.86] }, 'turn.violet': { into: ['#7430a8', 0.84] }, 'turn.blue': { into: ['#2467cf', 0.8] }, 'turn.black': { into: ['#141a3a', 0.95] }, 'turn.orange': { into: ['#ef8a1a', 0.84], by: ['#f6de4a', 0.8] }, 'turn.brown': { into: ['#e6cfae', 0.55], solid: '#9a4420', fill: 26, dust: 0.3 }, 'solid.dark': { into: ['#a9b0b2', 0.5], solid: '#33383b', fill: 24, dust: 0.45 }, dye: { into: ['#f0b08c', 0.6], solid: '#d9281c', fill: 50, dust: 0.6 }
  };
  const FLOATS = ['oil', 'hexane', 'hexene', 'cyclohexene'];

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
  function bubbles(c, x, base, r, H, force, time, from) {
    c.save(); shape(c, x, base - H - 16, base, r); c.closePath(); c.clip();
    for (let i = 0; i < 48 * force; i++) { const s = SPOT[i * 4 + 1], q = (time * (0.7 + s.r * 0.8) + s.v) % 1, y0 = from == null ? 0 : from * s.r, up = y0 + q * (H - y0); c.strokeStyle = 'rgba(110,150,160,.55)'; c.fillStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 0.8; c.beginPath(); c.arc(x + s.u * chord(r, up + 2) * (from == null ? 0.86 : 0.46 + 0.3 * q), base - up, 1.3 + s.r * 2.6 + q, 0, TAU); c.fill(); c.stroke(); }
    c.restore();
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

  // ---------- one test: the reagent by itself on the left, with the sample on the right ----------
  function bath(c, a, b, top, desk, time, front) {   // a beaker of hot water around the tubes
    if (!front) { box(c, a, top - 26, b - a, desk - top + 26, 8, 'rgba(222,240,244,.55)'); c.fillStyle = 'rgba(150,205,220,.42)'; c.fillRect(a + 3, top, b - a - 6, desk - top - 4); return; }
    c.fillStyle = 'rgba(150,205,220,.07)'; c.fillRect(a + 3, top, b - a - 6, desk - top - 4); line(c, [[a + 3, top], [b - 3, top]], 'rgba(255,255,255,.9)', 2);
    for (let i = 0; i < 14; i++) { const p = SPOT[i * 7 + 2], z = (time * 0.5 + p.v) % 1; c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 1; c.beginPath(); c.arc(a + 14 + p.r * (b - a - 28), desk - 8 - z * (desk - top - 14), 1.5 + p.r * 2, 0, TAU); c.stroke(); }
    c.strokeStyle = '#7f9fa9'; c.lineWidth = 3; c.beginPath(); c.moveTo(a - 5, top - 30); c.lineTo(a, top - 22); c.lineTo(a, desk - 8); c.quadraticCurveTo(a, desk, a + 8, desk); c.lineTo(b - 8, desk); c.quadraticCurveTo(b, desk, b, desk - 8); c.lineTo(b, top - 22); c.lineTo(b + 5, top - 30); c.stroke();
    steam(c, a + 18, top - 10, 0.5, time); steam(c, b - 18, top - 10, 0.5, time);
  }
  function solidIn(c, x, base, top, col, fill, dust, q, much = 1) {   // a solid that forms everywhere and then settles
    const cloud = step(q, 0.1, 0.45), down = step(q, 0.5, 1); if (!cloud) return;
    c.save(); shape(c, x, top, base, R); c.closePath(); c.clip(); c.fillStyle = rgba(col, cloud * (0.9 - (0.9 - dust * 0.5) * down)); c.fillRect(x - R, top, 2 * R, base - top);
    if (down) { const h = fill * down; c.fillStyle = lin(c, 0, base - h, 0, base, [shade(col, 0.08), shade(col, -0.12)]); c.fillRect(x - R, base - h, 2 * R, h); }
    for (let i = 0; i < 90 * cloud * much; i++) { const p = SPOT[(i * 3) % 260], Y = base - 4 - p.v * (base - top - 8) * (1 - 0.8 * down); disc(c, x + p.u * R * 0.92, Y, 1.2 + p.r * 2, i % 3 ? col : shade(col, i % 2 ? 0.3 : -0.18)); } c.restore();
  }
  function ribbon(c, x, y0, y1) { c.save(); c.translate(x, 0); c.rotate(0.02); box(c, -4, y0, 8, y1 - y0, 1.5, lin(c, -4, 0, 4, 0, ['#8f989c', '#eef2f3', '#a9b2b6'])); c.restore(); }
  function powder(c, x, base, col, much) { if (much < 0.03) return; c.save(); shape(c, x, base - 60, base, R); c.closePath(); c.clip(); for (let i = 0; i < 90; i++) { const p = SPOT[(i * 3) % 260], h = 24 * much * (1 - p.u * p.u * 0.5); disc(c, x + p.u * chord(R, 8 + h * p.v) * 0.95, base - 2 - p.v * h, 1.6 + p.r * 1.6, i % 3 ? col : shade(col, i % 2 ? 0.25 : -0.14)); } c.restore(); }
  const layer = s => (s.sample === 'oil' ? ['#f0cf57', 0.75] : ['#eef4ee', 0.5]);
  function tubeBench(c, g, s, time) {
    if (s.test === 'burn') return burnBench(c, g, s, time);
    if (/^litmus|smell/.test(s.test)) return stripBench(c, g, s, time);
    const T = K.TESTS[s.test], A = START[s.test], seen = K.see(s.sample, s.test)[0], q = s.q, on = s.phase !== 'ready', L = g.left, x = g.right, rack1 = rack(c, g, [L, x], 62), top = g.rim + 92, E = (s.test === 'iron' && seen !== 'none' ? { into: ['#12358f', 0.88] } : END[seen]) || (K.see(s.sample, s.test).includes('fade.orange') && seen === 'none' ? { into: ['#ec8a1f', 0.6] } : null);
    card(c, L - 50, g.rim - 22, x - L + 100, g.desk - g.rim + 20, s.test === 'bicarb');
    if (on && /solid.(white|cream|goes|partly)/.test(seen)) { c.save(); c.globalAlpha = step(q, 0.05, 0.3); card(c, L - 50, g.rim - 22, x - L + 100, g.desk - g.rim + 20, true); c.restore(); }   // only once the test runs, or it would give the answer away
    if (T.hot) bath(c, L - 48, x + 48, g.rim + 84, g.desk - 3, time); else rack1.back();
    // the reagent alone
    const low = top + 34; if (A.of) pour(c, L, low, g.base, R, A.of); if (A.powder) powder(c, L, g.base, A.powder, 0.9); if (A.ribbon) ribbon(c, L, g.rim + 150, g.base - 6);
    const X = (K.ELEMENTS[s.sample] || {}).x, col = { Cl: '#fafcfb', Br: '#f6ecc4', I: '#f4d533' }[X], add = s.test === 'ammonia'; if (add && on && col) solidIn(c, L, g.base, low, col, 32, 0.5, Math.min(1, q * 1.8));   // the same solid before ammonia is added
    glass(c, L, g.rim, g.base, R);
    // with the sample: it runs in first, then the change begins
    const fill = step(q, 0, 0.12), p = step(q, 0.14, 0.95), own = A.of || CLEAR, level = on ? low - (low - top) * fill : g.base, floats = FLOATS.includes(s.sample), skin = floats && s.test !== 'mix' ? 26 : 0;
    if (on) {
      const mid = E && E.by ? (p < 0.5 ? fluid(own, E.by, p * 2) : fluid(E.by, E.into, p * 2 - 1)) : fluid(own, seen === 'top.orange' ? CLEAR : E ? E.into : own, p), from = seen === 'mix.two' ? top + 58 : level + skin;
      pour(c, x, from, g.base, R, mid);
      if (skin) pour(c, x, level, g.base, R, seen === 'top.orange' ? fluid(layer(s), ['#ec7a14', 0.86], p) : layer(s), from);
      if (seen === 'mix.two') { pour(c, x, level, g.base, R, layer(s), from); if (q < 0.6) { c.save(); shape(c, x, level, g.base, R); c.closePath(); c.clip(); for (let i = 0; i < 60 * (1 - step(q, 0.2, 0.6)); i++) { const d = SPOT[i * 4 + 1], z = (time * 0.5 + d.v) % 1; disc(c, x + d.u * R * 0.9, g.base - 6 - z * (g.base - level - 8), 2 + d.r * 4, rgba(layer(s)[0], 0.8)); } c.restore(); } }
      if (E && E.solid) solidIn(c, x, g.base, from, E.solid, E.fill, E.dust, q);
      if (s.test === 'ammonia' && col) { const left = 1 - { Cl: 1, Br: 0.5, I: 0 }[X] * step(q, 0.55, 0.95); if (left > 0.03) solidIn(c, x, g.base, from, col, 32 * left, 0.5 * left, Math.min(1, q * 1.8), left); }
      if (A.powder) powder(c, x, g.base, A.powder, /cuo|ferrous/.test(s.test) ? (seen === 'none' ? 0.9 : 0.9 * (1 - (s.test === 'cuo' ? 0.9 : 1) * p)) : seen === 'fizz' ? 0.8 * (1 - p) : 0.35);
      if (A.ribbon) ribbon(c, x, g.rim + 150 + (seen === 'fizz' ? 60 * p * K.force(s.sample, s.test) : 0), g.base - 6);
      if (seen === 'fizz') bubbles(c, x, g.base, R, g.base - level, K.force(s.sample, s.test) * (q < 1 ? 1 : 0.35) + 0.08, time, A.ribbon ? 70 : null);
      if (seen === 'mirror') { c.save(); shape(c, x, level, g.base, R); c.closePath(); c.clip(); c.globalAlpha = p; c.fillStyle = lin(c, x - R, 0, x + R, 0, [[0, '#5d686d'], [0.16, '#f8fbfc'], [0.3, '#9aa6ab'], [0.48, '#e9eef0'], [0.62, '#ffffff'], [0.76, '#8b979d'], [0.9, '#dfe6e9'], [1, '#59646a']]); c.fillRect(x - R, level + 2, 2 * R, g.base - level); c.restore(); }
      if (q < 0.12) line(c, [[x, g.rim - 30], [x, level]], 'rgba(207,230,236,.9)', 6);
    } else { if (A.of) pour(c, x, low, g.base, R, A.of); if (A.powder) powder(c, x, g.base, A.powder, 0.9); if (A.ribbon) ribbon(c, x, g.rim + 150, g.base - 6); }
    glass(c, x, g.rim, g.base, R); if (T.hot) bath(c, L - 48, x + 48, g.rim + 84, g.desk - 3, time, true); else rack1.front();
    const plus = (...a) => a.filter(Boolean).join(' + '), first = add ? 'Ag⁺' : A.tag;
    label(c, on && add ? plus(s.tag, first) : first, L, g.rim + 51, 124); label(c, on ? plus(s.tag, first, add && A.tag) : first, x, g.rim + 51, 150);
  }
  // Litmus paper beside a dry strip, or the vapour above the tube
  function stripBench(c, g, s, time) {
    const x = g.left, stand = rack(c, g, [x], 62), q = s.q, on = s.phase !== 'ready', top = g.rim + 92, hit = K.see(s.sample, s.test)[0]; card(c, x - 50, g.rim - 22, 100, g.desk - g.rim + 20); stand.back();
    pour(c, x, top, g.base, R, s.sample === 'oil' ? layer(s) : CLEAR); glass(c, x, g.rim, g.base, R); stand.front(); label(c, s.tag, x, g.rim + 51, 124);
    if (s.test === 'smell') {
      const X = g.right + 6, Y = g.rim + 6; if (on) for (let i = 0; i < 5; i++) { const z = (time * 0.35 + i / 5) % 1; c.strokeStyle = 'rgba(74,128,140,' + (0.7 * (1 - z)).toFixed(2) + ')'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); const a = x + 6 + z * (X - x - 60), b = g.rim - 8 - Math.sin(z * 3) * 16; c.moveTo(a, b); c.bezierCurveTo(a + 9, b - 12, a + 18, b + 12, a + 28, b); c.stroke(); }
      // an open hand that waves a little vapour across
      c.save(); c.translate(X - 40, Y + 10); c.rotate(on ? Math.sin(time * 5) * 0.22 - 0.1 : -0.1); const skin = '#c98a5c', dark = '#a86d44'; box(c, 22, 18, 76, 34, 14, dark); box(c, 60, 16, 62, 38, 10, '#2f7f86'); box(c, -8, 4, 62, 48, 18, skin); [0, 1, 2, 3].forEach(i => box(c, -44 + (i % 3 ? 0 : 8), 3 + i * 12, 52, 10.5, 5, i % 2 ? skin : shade(skin, 0.06))); c.save(); c.translate(18, 8); c.rotate(-0.9); box(c, 0, -7, 40, 13, 6, skin); c.restore(); c.restore(); return;
    }
    const red = '#dc4a6e', blue = '#5b74d6', dry = s.test === 'litmusRed' ? red : blue, wet = hit === 'paper.red' ? red : hit === 'paper.blue' ? blue : dry, X = g.right, y = g.desk - 150;
    poly(c, [[X - 86, g.desk + 42], [X - 70, g.desk - 6], [X + 80, g.desk - 6], [X + 96, g.desk + 42]], '#ffffff'); poly(c, [[X - 86, g.desk + 42], [X + 96, g.desk + 42], [X + 96, g.desk + 48], [X - 86, g.desk + 48]], '#c3cfd2');
    [[0, dry, false], [1, wet, true]].forEach(([i, , drop]) => { const Y = g.desk + 2 + i * 19; box(c, X - 58, Y, 126, 14, 2, dry); if (drop && q > 0) { const a = 46 * step(q, 0, 0.7); c.save(); c.beginPath(); c.rect(X - 58, Y, 126, 14); c.clip(); oval(c, X + 12, Y + 7, a, a * 0.7, mix(shade(dry, -0.06), wet === dry ? shade(dry, -0.1) : wet, step(q, 0.1, 0.8))); c.restore(); } });
    const up = !on ? 24 : q < 0.5 ? 0 : 40 * step(q, 0.5, 0.8); line(c, [[X + 12, g.desk + 26 - up], [X + 40, y - up]], '#9fc0ca', 7); line(c, [[X + 12, g.desk + 26 - up], [X + 40, y - up]], '#ecf8fa', 4);
  }
  function burnBench(c, g, s, time) {   // a little of the sample in a dish, and a burning splint
    const x = g.mid, y = g.desk - 6, seen = K.see(s.sample, 'burn')[0], q = s.q, on = s.phase !== 'ready', a = on && seen !== 'none' ? step(q, 0.2, 0.4) * (q < 1 ? 1 : 0.8) : 0; card(c, x - 118, g.rim - 14, 236, g.desk - g.rim + 10, true);
    oval(c, x + 4, y + 6, 74, 8, 'rgba(0,0,0,.3)'); c.fillStyle = lin(c, x - 70, 0, x + 70, 0, ['#c9d4d6', '#ffffff', '#dfe7e8', '#b4c2c5']); c.beginPath(); c.moveTo(x - 70, y - 32); c.quadraticCurveTo(x - 54, y + 4, x, y + 4); c.quadraticCurveTo(x + 54, y + 4, x + 70, y - 32); c.closePath(); c.fill(); oval(c, x, y - 32, 70, 11, '#edf2f2'); oval(c, x, y - 30, 56, 8, 'rgba(170,205,214,.9)');
    if (a && /yellow|little/.test(seen)) { for (let i = 0; i < 22; i++) { const p = SPOT[i * 3 + 4], z = (time * 0.35 + p.v) % 1; disc(c, x + p.u * 18 + Math.sin(time + p.p) * 8 * z, y - 120 * a - z * 96, 4 + z * 13, 'rgba(24,24,26,' + (0.42 * a * (1 - z) * (seen === 'flame.yellow' ? 1.4 : 0.2)).toFixed(2) + ')'); } fire(c, x, y - 34, 34, 112 * a, time, ['rgba(255,140,20,.9)', '#ffd84f', '#fff3b8']); }
    if (a && seen === 'flame.blue') fire(c, x, y - 34, 30, 74 * a, time, ['rgba(60,120,255,.62)', 'rgba(120,180,255,.7)', 'rgba(214,234,255,.75)']);
    const k = on ? 1 - step(q, 0.45, 0.7) : 0; const X = x + 44 + 60 * (1 - k), Y = y - 38 - 50 * (1 - k); line(c, [[X, Y], [X + 66, Y - 58]], '#b98a4a', 6); line(c, [[X, Y], [X + 9, Y - 8]], '#2b1a12', 6); fire(c, X - 1, Y + 2, 6, 22, time, ['rgba(255,150,30,.9)', '#ffe9a0', 'rgba(255,235,170,.9)']); label(c, s.tag, x, g.desk + 26, 160);
  }

  // ---------- soap: a beaker over a flame, then a test in a second glass ----------
  function beaker(c, x, y, w, h, fill) { c.save(); c.beginPath(); c.roundRect(x - w / 2, y - h, w, h, [2, 2, 12, 12]); c.fillStyle = 'rgba(222,240,244,.6)'; c.fill(); c.clip(); fill(y - h, y); c.restore(); c.strokeStyle = '#7f9fa9'; c.lineWidth = 3; c.beginPath(); c.moveTo(x - w / 2 - 6, y - h - 5); c.lineTo(x - w / 2, y - h + 3); c.lineTo(x - w / 2, y - 12); c.quadraticCurveTo(x - w / 2, y, x - w / 2 + 12, y); c.lineTo(x + w / 2 - 12, y); c.quadraticCurveTo(x + w / 2, y, x + w / 2, y - 12); c.lineTo(x + w / 2, y - h + 3); c.lineTo(x + w / 2 + 6, y - h - 5); c.stroke(); box(c, x - w / 2 + 7, y - h + 12, 5, h - 34, 2.5, 'rgba(255,255,255,.6)'); }
  const OIL = '#f0cf57', SOAP = '#f7efd8';
  function soapBench(c, g, s, time) {
    const x = g.pot, D = g.desk, q = s.q, on = s.phase !== 'ready', cook = step(q, 0, 0.6), p = K.turned(s) * cook, y = D - 104, late = step(q, 0.66, 1); card(c, x - 82, g.rim - 14, 164, D - g.rim + 8); card(c, g.side - 62, g.rim - 14, 124, D - g.rim + 8, true);
    lamp(c, x, D, time, on && q < 0.62 ? 46 : 0); [[-52, -60], [52, 60]].forEach(([a, b]) => line(c, [[x + a, y + 3], [x + b, D]], '#5b7480', 5)); box(c, x - 62, y, 124, 5, 2, '#5b7480');
    beaker(c, x, y, 104, 116, () => { const top = y - 70, split = top + 30 * (1 - p); c.fillStyle = mix('#cfe6ec', SOAP, Math.min(1, p * 1.3)); c.fillRect(x - 52, split, 104, y - split); if (p < 1) { c.fillStyle = rgba(OIL, 0.92); c.fillRect(x - 52, top, 104, split - top + 1); }
      if (on && q < 0.62) for (let i = 0; i < 40; i++) { const d = SPOT[i * 4 + 1], z = (time * (0.6 + d.r) + d.v) % 1; disc(c, x + d.u * 46, y - 4 - z * 64, 1.5 + d.r * 4, i % 2 && p < 1 ? rgba(OIL, 0.85) : 'rgba(255,255,255,.7)'); } });
    const turn = on && q < 0.62 ? Math.sin(time * 4) * 14 : 6; line(c, [[x + turn, y - 14], [x + 30, y - 176]], '#9fc0ca', 6); line(c, [[x + turn, y - 14], [x + 30, y - 176]], '#eef9fb', 3.5); label(c, s.tag, x, g.rim + 8, 150);
    const X = g.side, B = D - 8, full = K.turned(s), show = late;   // the second glass
    if (s.look === 'drop') beaker(c, X, B, 96, 112, () => { c.fillStyle = 'rgba(160,212,226,.7)'; c.fillRect(X - 48, B - 82, 96, 82); if (!show) return; if (full < 1) for (let i = 0; i < 7; i++) { const d = SPOT[i * 6 + 3]; oval(c, X + d.u * 38, B - 82 + 2, (5 + d.r * 8) * show, 4.2 * show, '#e8bd2c'); } c.fillStyle = rgba(SOAP, 0.5 * full * show); c.fillRect(X - 48, B - 80, 96, 80); });
    if (s.look === 'salt') beaker(c, X, B, 96, 132, () => { const top = B - 104; c.fillStyle = mix(mix('#cfe6ec', SOAP, full * 0.9), '#d5e6e2', show); c.fillRect(X - 48, top, 96, 104); const h = 36 * show; if (full < 1) { c.fillStyle = rgba(OIL, 0.95); c.fillRect(X - 48, top - 2, 96, 26 * (1 - full * 0.5)); } if (full > 0 && show) { const Y = top + (full < 1 ? 24 : 0); for (let i = 0; i < 90 * full; i++) { const d = SPOT[(i * 3 + 1) % 260]; box(c, X + d.u * 46 - 6, Y + d.v * h - 3, 9 + d.r * 7, 7 + d.p, 2.5, i % 3 ? '#fffdf4' : '#e6dcc0'); } } if (on && show < 0.5) for (let i = 0; i < 26; i++) { const d = SPOT[i * 5]; box(c, X + d.u * 20, top - 30 + ((time * 60 + d.v * 90) % 90), 2.4, 2.4, 0.5, '#ffffff'); } });
    if (s.look === 'shake') { const j = on && late > 0 && late < 0.9 ? Math.sin(time * 40) * 5 : 0, foam = (full === 1 ? 92 : 20 * (full > 0 ? 1 : 0)) * step(late, 0.2, 1), top = B - 84; c.save(); c.translate(0, j); pour(c, X, top, B, R, [mix('#cfe6ec', SOAP, full * 0.5), 0.6]); if (!full && late) { c.fillStyle = rgba(OIL, 0.9 * late); c.fillRect(X - R, top - 2, 2 * R, 11); } if (foam) { c.save(); c.beginPath(); c.rect(X - R, top - foam, 2 * R, foam + 4); c.clip(); c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect(X - R, top - foam, 2 * R, foam + 4); for (let i = 0; i < foam * 1.7; i++) { const d = SPOT[(i * 3) % 260]; c.fillStyle = '#ffffff'; c.strokeStyle = 'rgba(120,160,172,.55)'; c.lineWidth = 0.9; c.beginPath(); c.arc(X + d.u * R, top - d.v * foam, 3 + d.r * 6, 0, TAU); c.fill(); c.stroke(); } c.restore(); } glass(c, X, B - 222, B, R); c.restore(); }
    label(c, { drop: 'H₂O', salt: 'NaCl', shake: 'H₂O' }[s.look], X, g.rim + 8, 90);
  }

  // ---------- dye: a beaker in a dish of ice or warm water, and a balance ----------
  function dyeBench(c, g, s, time) {
    const D = g.desk, q = s.q, on = s.phase !== 'ready', see = s.look === 'see', x = see ? g.mid : g.pot, y = D - 18, p = step(q, 0.1, 0.8), good = s.naph === 'naoh', much = { 3: 1, 15: 0.5, 30: 0.16 }[s.temp] * (good ? 1 : 0.06); card(c, x - 92, g.rim - 14, 184, D - g.rim + 8);
    // the dish: ice, cool water or warm water
    c.fillStyle = 'rgba(180,218,230,.75)'; c.beginPath(); c.roundRect(x - 84, D - 74, 168, 70, [3, 3, 22, 22]); c.fill(); if (s.temp < 20) for (let i = 0; i < (s.temp === 3 ? 44 : 5); i++) { const d = SPOT[i * 4 + 2]; c.save(); c.translate(x + d.u * 74, D - 70 + d.v * 52); c.rotate(d.p); box(c, -8, -7, 16, 14, 3, i % 2 ? 'rgba(255,255,255,.85)' : 'rgba(224,242,250,.9)'); c.restore(); }
    beaker(c, x, y, 108, 128, () => { const top = y - 86, L = good ? mix(mix('#dfeaea', '#e98a52', Math.min(1, p * (0.4 + much))), '#7a4a22', s.temp === 30 ? p * 0.75 : s.temp === 15 ? p * 0.2 : 0) : mix('#dfeaea', '#ecd9b8', p); c.fillStyle = L; c.fillRect(x - 54, top, 108, 86);
      if (!good) for (let i = 0; i < 60; i++) { const d = SPOT[(i * 3 + 2) % 260]; disc(c, x + d.u * 50, y - 4 - d.v * 15, 2.5 + d.r * 2, i % 3 ? '#fbfbf6' : '#dcdccf'); }
      if (good) { const down = step(q, 0.6, 1), H = 86 * (1 - down) + 66 * much * down; for (let i = 0; i < 260 * Math.min(1, much * 1.3) * p; i++) { const d = SPOT[(i * 7 + 1) % 260]; disc(c, x + d.u * 52, y - 3 - ((d.v * 7.3 + i * 0.013) % 1) * H, 2.6 + d.r * 2.6, s.temp === 30 ? ['#4b2a15', '#6d3a18', '#8c4a1c'][i % 3] : ['#f0561c', '#e2411a', '#fb7a34'][i % 3]); } }
      if (on && s.temp > 3) for (let i = 0; i < (s.temp === 30 ? 46 : 9) * (q < 1 ? 1 : 0.5); i++) { const d = SPOT[i * 4 + 1], z = (time * (0.6 + d.r) + d.v) % 1; c.fillStyle = 'rgba(255,255,255,.75)'; c.strokeStyle = 'rgba(120,120,110,.6)'; c.lineWidth = 0.8; c.beginPath(); c.arc(x + d.u * 48, y - 4 - z * 82, 1.6 + d.r * 3, 0, TAU); c.fill(); c.stroke(); } });
    if (on && q < 0.5) { c.save(); c.translate(x - 26, y - 176); box(c, -5, 0, 10, 40, 3, 'rgba(210,232,238,.9)'); box(c, -5, 16, 10, 24, 2, 'rgba(240,236,214,.95)'); poly(c, [[-3, 40], [3, 40], [0, 54]], '#cfe3e8'); c.restore(); oval(c, x - 26, y - 116 + (time * 70 % 28), 3, 4.4, '#eadfb4'); }
    // a thermometer in the beaker, with its reading
    const t = x + 30; line(c, [[t, y - 24], [t + 8, y - 186]], '#8fb3bd', 8); line(c, [[t, y - 24], [t + 8, y - 186]], '#f6fbfc', 5); line(c, [[t, y - 24], [t + 3, y - 70 - s.temp * 2.2]], '#c4126a', 2.4); disc(c, t, y - 23, 5, '#c4126a'); label(c, s.temp + ' °C', x + 40, g.rim + 6, 90); label(c, s.tag, x - 36, g.rim + 6, 100);
    if (see) return;
    const X = g.side, B = D - 4, a = step(q, 0.82, 0.95), wet = s.look === 'damp'; card(c, X - 74, g.rim + 60, 148, D - g.rim - 66, true); oval(c, X, B + 3, 74, 6, 'rgba(0,0,0,.3)');
    box(c, X - 68, B - 52, 136, 52, 9, lin(c, 0, B - 52, 0, B, ['#f4f7f7', '#c4d0d3'])); box(c, X - 50, B - 39, 100, 28, 4, '#12343c'); text(c, (a ? K.weigh(s) : 0).toFixed(2) + ' g', X, B - 24, 21, '#8ff0c8'); box(c, X - 6, B - 62, 12, 12, 2, '#9fb0b5'); box(c, X - 58, B - 68, 116, 7, 3, '#dfe8ea');
    if (a) { const W = 14 + 38 * Math.sqrt(much), H = 8 + 32 * much; oval(c, X, B - 69, 50, 6, '#fffdf6'); for (let i = 0; i < 60 + 130 * much; i++) { const d = SPOT[(i * 3 + 5) % 260], h = H * (1 - d.u * d.u); disc(c, X + d.u * W, B - 71 - d.v * h, 2 + d.r * 2, good && s.temp === 30 ? '#6d3a18' : ['#f0561c', '#e2411a', wet ? '#c9340f' : '#ff8a45'][i % 3]); } if (wet) for (let i = 0; i < 9; i++) { const d = SPOT[i * 8 + 3]; oval(c, X + d.u * 46, B - 68, 5, 1.8, 'rgba(150,205,220,.95)'); } }
  }

  const api = { TALL, WIDE, room, pill, bench: (c, g, s, time) => (s.kind === 'soap' ? soapBench : s.kind === 'dye' ? dyeBench : tubeBench)(c, g, s, time) };
  root.OrganicDraw = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
