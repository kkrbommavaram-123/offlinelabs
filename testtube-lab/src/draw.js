/* Test-tube bench pictures: the tiled wall, the card, the tube in hand, the rack, the dropper, the lamp and the gas tests.
   Knows nothing about controls or chemistry: it is given what TubeKernel.look() says and how long the solid has stood.
   Sizes are in scene units: 390 x 508 on a phone and 650 x 470 on a wide screen. */
(function (root) {
  const TAU = Math.PI * 2, NUM = '"OL Barlow", "Segoe UI", Roboto, sans-serif';
  const TALL = { w: 390, h: 508, x: 172, rim: 104, base: 356, desk: 374, rack: { x: 50, dx: 58, top: 398 }, side: 322 };
  const WIDE = { w: 650, h: 470, x: 206, rim: 108, base: 372, desk: 392, rack: { x: 390, dx: 42, top: 322 }, side: 356 };
  const R = 37, LIFT = 54;                       // inside radius of the tube in hand; how far it rises above the lamp
  const FULL = 4.2, depth = v => 30 + 50 * Math.min(v, FULL);  // height of v cm³ in it

  const LIQUID = {   // colour and how much of the card behind still shows
    colourless: ['#cfe8ee', 0.2], purple: ['#6b1a86', 0.93], brown: ['#8a3c08', 0.88], yellowOrange: ['#f0a01c', 0.72], darkBlue: ['#1c2ea6', 0.92], darkGreen: ['#1f6a3c', 0.84],
    green: ['#2f8f5c', 0.66], violet: ['#7d62a8', 0.62], blue: ['#2f9fe2', 0.58], yellowBrown: ['#d58a1a', 0.62], paleGreen: ['#a3d6a4', 0.5],
    orangeBrown: ['#c26a14', 0.72], blueBlack: ['#12163a', 0.96], pink: ['#e0507e', 0.62], cloudyWhite: ['#f7f8f3', 0.93], yellow: ['#e3c21c', 0.8], orange: ['#e8801c', 0.86]
  };
  // Food ground with water, before any reagent. The last word is the name of the colour.
  const SAMPLE = {
    potato: ['#e6e2cf', 0.42, 'offWhite'], rice: ['#eceee6', 0.42, 'offWhite'], lentils: ['#d9c27e', 0.46, 'paleYellow'], glucose: ['#cfe8ee', 0.2, 'colourless'], sucrose: ['#cfe8ee', 0.2, 'colourless'],
    milk: ['#fbfaf4', 0.97, 'white'], eggWhite: ['#e6ead2', 0.32, 'colourless'], peanuts: ['#dcc9a0', 0.5, 'cream'], orange: ['#f2a02c', 0.62, 'orange'], oil: ['#e6c558', 0.5, 'yellow']
  };
  const COOK = [[0, 'blue'], [0.2, 'blue'], [0.45, 'green'], [0.65, 'yellow'], [0.85, 'orange'], [1, 'orange']];
  const SOLID = {
    white: '#f8fbfa', greyGreen: '#86a294', lightBlue: '#86c8ee', green: '#5d8a5f', redBrown: '#a5420f', paleYellow: '#f1e7a0', cream: '#f2e2b4', yellow: '#ecd552', brightYellow: '#ffd30f',
    offWhite: '#e9dfc8', brown: '#6a4022', black: '#1c1818', darkGrey: '#5a6064', darkGreen: '#1f5a38', violet: '#6d4f96', blueGreen: '#2fa39a', blue: '#1f7fd0', paleGreen: '#a9d3a2',
    yellowBrown: '#c98a22', paleViolet: '#cdbfe0', blueBlack: '#1a1f3c', brickRed: '#b5371a'
  };
  const own = { CuCO3: '#4bab82' };              // copper carbonate is a brighter green than iron(II) hydroxide
  const tint = s => own[s.id] || SOLID[s.colour];
  const mixed = (a, b, q) => { const n = parseInt(a[0].slice(1), 16), m = parseInt(b[0].slice(1), 16), f = s => Math.round((n >> s & 255) + ((m >> s & 255) - (n >> s & 255)) * q); return ['#' + [16, 8, 0].map(s => f(s).toString(16).padStart(2, '0')).join(''), a[1] + (b[1] - a[1]) * q]; };
  function liquid(look) {   // colour and cover of what is in the tube
    if (!look.food) return LIQUID[look.liquid];
    const under = SAMPLE[look.food]; if (!look.liquid) return under;
    let over = LIQUID[look.liquid];
    if (look.cook != null) { const i = Math.max(1, COOK.findIndex(q => q[0] >= look.cook)), [a, x] = COOK[i - 1], [b, y] = COOK[i]; over = mixed(LIQUID[x], LIQUID[y], (look.cook - a) / (b - a)); if (look.solids.length) over = [over[0], 0.35]; }
    else if (look.weak && look.liquid === 'blueBlack') over = ['#3b3a4e', 0.84]; else if (look.liquid === 'violet') over = ['#9136b0', 0.74];   // clearly redder than DCPIP
    return mixed(under, over, look.part);
  }
  /* bed: how high 0.1 mmol stands once it has settled. rate: how fast it sinks. */
  const FORM = { jelly: { bed: 50, rate: 0.7 }, curd: { bed: 30, rate: 1.7 }, powder: { bed: 19, rate: 1 }, needles: { bed: 24, rate: 2 }, sponge: { bed: 16, rate: 3 } };

  // ---------- brush helpers ----------
  function lin(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => (Array.isArray(s) ? g.addColorStop(s[0], s[1]) : g.addColorStop(i / (stops.length - 1), s))); return g; }
  function box(c, x, y, w, h, r, fill) { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
  function disc(c, x, y, r, fill) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function line(c, pts, color, width) { c.strokeStyle = color; c.lineWidth = width; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.stroke(); }
  function poly(c, pts, fill) { c.fillStyle = fill; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.closePath(); c.fill(); }
  function text(c, s, x, y, size, color, align) { c.font = '600 ' + size + 'px ' + NUM; c.fillStyle = color; c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); }
  function rgba(hex, a) { const n = parseInt(hex.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a.toFixed(3) + ')'; }
  function shade(hex, k) { const n = parseInt(hex.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k))); return '#' + [n >> 16, n >> 8 & 255, n & 255].map(v => f(v).toString(16).padStart(2, '0')).join(''); }
  // The same scatter every time, so that nothing flickers between frames.
  const SPOT = []; { let a = 7; const rnd = () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; for (let i = 0; i < 260; i++) SPOT.push({ u: rnd() * 2 - 1, v: rnd(), r: rnd(), p: rnd() * TAU }); }

  // ---------- room: painted once ----------
  function flower(c, x, y, s) {   // one hand-painted tile
    box(c, x + 1, y + 1, s - 2, s - 2, 2, '#fbfaf3');
    c.save(); c.translate(x + s / 2, y + s / 2); const k = s / 44; c.scale(k, k);
    c.strokeStyle = '#2f8fb0'; c.lineWidth = 1.1; for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { c.beginPath(); c.arc(a * 21, b * 21, 9, 0, TAU); c.stroke(); disc(c, a * 21, b * 21, 4.4, '#1d5fa8'); }
    for (let i = 0; i < 8; i++) { c.rotate(TAU / 8); c.fillStyle = i % 2 ? '#1d5fa8' : '#3aa7bf'; c.beginPath(); c.moveTo(0, -4); c.bezierCurveTo(6, -9, 4.6, -15, 0, i % 2 ? -18 : -15); c.bezierCurveTo(-4.6, -15, -6, -9, 0, -4); c.fill(); }
    disc(c, 0, 0, 4.4, '#ffc94a'); disc(c, 0, 0, 1.7, '#c4126a'); c.restore();
  }
  function room(c, g) {
    const { w, h, x, desk: D } = g, s = w > 500 ? 40.625 : 39;
    c.clearRect(0, 0, w, h);
    c.fillStyle = '#d3dedb'; c.fillRect(0, 0, w, D);
    for (let r = 0; r * s < D; r++) for (let q = 0; q * s < w; q++) {
      if (r === 1) { flower(c, q * s, r * s, s); continue; }
      const warm = SPOT[(r * 11 + q * 7) % 260].r * 0.05;
      box(c, q * s + 1, r * s + 1, s - 2, s - 2, 2, lin(c, 0, r * s, 0, (r + 1) * s, [shade('#f6f8f3', -warm), shade('#e9efea', -warm)]));
      c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(q * s + 3, r * s + 3, s - 10, 1.4);
    }
    // daylight from the window
    c.save(); c.globalAlpha = 0.5; poly(c, [[w * 0.62, 0], [w, 0], [w, D * 0.52], [w * 0.74, D]], 'rgba(255,236,176,.55)'); c.restore();
    c.fillStyle = lin(c, 0, D - 46, 0, D, ['rgba(16,50,56,0)', 'rgba(16,50,56,.22)']); c.fillRect(0, D - 46, w, 46);
    // desk: dark slate top with a wooden front, as in an old laboratory
    c.fillStyle = lin(c, 0, D, 0, h, ['#38505a', '#22353d']); c.fillRect(0, D, w, h - D);
    c.fillStyle = '#5d7884'; c.fillRect(0, D, w, 2.5); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(0, D + 2.5, w, 3);
    // the card, half black and half white, standing against the wall
    const a = x - 74, b = x + 74, y = g.rim - 14;
    poly(c, [[a + 9, y + 8], [b + 12, y + 8], [b + 15, D + 4], [a + 9, D + 4]], 'rgba(10,34,40,.26)');
    c.fillStyle = lin(c, a, 0, x, 0, ['#12262d', '#1b343c']); c.fillRect(a, y, x - a, D + 2 - y);
    c.fillStyle = lin(c, x, 0, b, 0, ['#ffffff', '#f7f6ef']); c.fillRect(x, y, b - x, D + 2 - y);
    c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(a - 3, D + 1, b - a + 8, 4);
  }

  // ---------- a tube and what is in it ----------
  const CHLORINE = 'rgba(196,214,92,.42)';      // the only gas here that can be seen
  function gasIn(c, x, rim, base, r) { shape(c, x, rim, base, r); c.closePath(); c.fillStyle = CHLORINE; c.fill(); }
  function shape(c, x, rim, base, r) { c.beginPath(); c.moveTo(x - r, rim); c.lineTo(x - r, base - r); c.arc(x, base - r, r, Math.PI, 0, true); c.lineTo(x + r, rim); }
  const chord = (r, up) => (up >= r ? r : Math.sqrt(Math.max(0, r * r - (r - up) * (r - up))));   // half width at a height above the bottom

  /* o.look: from the kernel. o.stood: 0 just shaken, 1 settled. o.mix: 1 even, 0 everything still near the top.
     o.time: seconds, for slow movement. o.fine: false for the small tubes in the rack. */
  function contents(c, x, base, r, H, o) {
    const top = base - H, big = r / R, L = liquid(o.look), drift = o.time || 0, stood = o.stood, mix = o.mix;
    c.save(); shape(c, x, top - 2, base, r); c.closePath(); c.clip();
    c.fillStyle = rgba(L[0], L[1]); c.fillRect(x - r, top, 2 * r, H);
    if (o.look.haze) { c.fillStyle = 'rgba(240,247,246,.34)'; c.fillRect(x - r, top, 2 * r, H); }
    let floor = base;   // solids pile up on one another
    o.look.solids.forEach((q, n) => {
      const F = FORM[q.form], share = Math.min(1, q.amount / 0.1) * (q.slight ? 0.3 : 1), S = Math.min(1, stood * F.rate), col = tint(q), thick = 1 - Math.exp(-share * (q.form === 'jelly' ? 10 : 18));
      const bed = Math.max(3, F.bed * Math.pow(share, 0.55)) * big, sunk = S * S * (3 - 2 * S);
      if (q.form !== 'sponge') {   // still floating: an even cloud, heavier near the top until the tube is shaken
        const a = thick * (1 - sunk * (q.form === 'jelly' ? 0.93 : 0.97)) * 0.94;
        c.fillStyle = lin(c, 0, top, 0, base, [[0, rgba(col, a * (1 - sunk * 0.6))], [0.45, rgba(col, a * (0.25 + 0.75 * mix))], [1, rgba(col, a * mix)]]); c.fillRect(x - r, top, 2 * r, H);
      }
      const y0 = floor - bed * sunk, wave = u => Math.sin(u * 5 + n * 2 + 0.6) * 2.2 * big + Math.sin(u * 11 + n) * 1.1 * big;
      if (sunk > 0.02) {   // what has reached the bottom
        c.beginPath(); c.moveTo(x - r, floor + 2); for (let u = -1; u <= 1.001; u += 0.1) c.lineTo(x + u * r, y0 + wave(u) * sunk); c.lineTo(x + r, floor + 2); c.closePath();
        const soft = q.form === 'jelly', a = Math.min(1, 0.5 + 0.5 * sunk);   // jelly has no sharp edge
        c.fillStyle = lin(c, 0, y0 - 3, 0, floor, [[0, rgba(shade(col, 0.12), soft ? 0.25 * a : a)], [soft ? 0.35 : 0.1, rgba(col, a * 0.92)], [1, rgba(shade(col, -0.1), a)]]); c.fill();
      }
      if (o.fine) grains(c, x, top, floor, r, H, q, { col, share, sunk, bed, drift, mix, thick });
      if (q.brownTop) { c.fillStyle = lin(c, 0, y0 - 4, 0, y0 + 12 * big, ['rgba(165,66,15,.95)', 'rgba(165,66,15,0)']); c.fillRect(x - r, y0 - 4, 2 * r, 16 * big); }
      floor = y0 + 1;
    });
    // a cylinder is darker at its edges
    c.fillStyle = lin(c, x - r, 0, x + r, 0, [[0, 'rgba(4,26,34,.42)'], [0.16, 'rgba(4,26,34,.1)'], [0.5, 'rgba(255,255,255,.05)'], [0.84, 'rgba(4,26,34,.08)'], [1, 'rgba(4,26,34,.34)']]); c.fillRect(x - r, top, 2 * r, H);
    c.restore();
    // curved surface
    const w = chord(r, H); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = Math.max(0.8, 1.5 * big); c.beginPath(); c.moveTo(x - w, top - 3 * big); c.quadraticCurveTo(x, top + 3.4 * big, x + w, top - 3 * big); c.stroke();
  }
  // Jelly in soft lumps, curds in flakes, needles that glitter, powder as fine dust.
  function grains(c, x, top, floor, r, H, q, { col, share, sunk, bed, drift, mix, thick }) {
    const count = { jelly: 34, curd: 60, powder: 110, needles: 60, sponge: 40 }[q.form], light = shade(col, 0.35), dark = shade(col, -0.2);
    for (let i = 0; i < count * Math.min(1, 0.45 + share); i++) {
      const s = SPOT[(i * 3 + q.id.length * 17) % 260], fall = Math.min(1, sunk * (1.2 + s.r)), up = s.v * H * (1 - fall) * (0.35 + 0.65 * mix) + (mix < 1 ? (1 - mix) * (1 - fall) * H * 0.6 : 0) + fall * bed * s.v * 0.9 + 3;
      const y = floor - up + Math.sin(drift * (0.5 + s.r) + s.p) * 2.2 * (1 - fall), X = x + s.u * chord(r, up) * 0.94;
      if (y < top) continue;
      if (q.form === 'jelly') { const R1 = 5 + s.r * 8, g = c.createRadialGradient(X - R1 * 0.3, y - R1 * 0.35, 0.5, X, y, R1); g.addColorStop(0, rgba(light, 0.6 * thick + 0.15)); g.addColorStop(0.7, rgba(col, 0.42 * thick + 0.1)); g.addColorStop(1, rgba(col, 0)); c.fillStyle = g; c.beginPath(); c.ellipse(X, y, R1, R1 * 0.72, s.p, 0, TAU); c.fill(); }
      else if (q.form === 'curd') { const k = 2 + s.r * 4.4; c.save(); c.translate(X, y); c.rotate(s.p + drift * 0.1 * (1 - fall)); poly(c, [[-k, -k * 0.3], [-k * 0.2, -k * 0.8], [k, -k * 0.35], [k * 0.7, k * 0.6], [-k * 0.5, k * 0.7]], i % 3 ? light : dark); c.restore(); }
      else if (q.form === 'needles') { const k = 3 + s.r * 5, a = s.p + drift * 0.3 * (1 - fall); line(c, [[X - Math.cos(a) * k, y - Math.sin(a) * k], [X + Math.cos(a) * k, y + Math.sin(a) * k]], i % 2 ? '#ffffff' : dark, 1.1); }
      else if (q.form === 'sponge') disc(c, X, floor - s.v * bed, 2 + s.r * 3, i % 2 ? dark : col);
      else disc(c, X, y, 0.6 + s.r * 1.1, i % 2 ? rgba(light, 0.85) : rgba(dark, 0.55));
    }
  }
  function glass(c, x, rim, base, r) {
    const k = r / R;
    c.lineCap = 'round'; c.lineWidth = 3.2 * k; c.strokeStyle = lin(c, x - r, 0, x + r, 0, [[0, '#e8f7fa'], [0.45, '#b9d3da'], [0.55, '#8fb0ba'], [1, '#6f949f']]); shape(c, x, rim, base + 1.5 * k, r + 1.5 * k); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.42)'; c.beginPath(); c.roundRect(x - r * 0.72, rim + 9 * k, r * 0.15, base - rim - r - 14 * k, 3 * k); c.fill();
    c.fillStyle = 'rgba(255,255,255,.2)'; c.beginPath(); c.roundRect(x + r * 0.62, rim + 14 * k, r * 0.08, base - rim - r - 30 * k, 2 * k); c.fill();
    c.strokeStyle = '#f2fbfd'; c.lineWidth = 3 * k; c.beginPath(); c.ellipse(x, rim, r + 4 * k, 5 * k, 0, 0, TAU); c.stroke(); c.strokeStyle = 'rgba(60,96,108,.55)'; c.lineWidth = 1 * k; c.beginPath(); c.ellipse(x, rim, r + 5.6 * k, 6 * k, 0, 0, TAU); c.stroke();
  }
  function foil(c, x, base, fizz, time) {
    const y = base - 15; c.save(); c.translate(x + 3, y); c.rotate(-0.25);
    poly(c, [[-17, -5], [-9, -13], [2, -8], [13, -14], [18, -1], [9, 8], [-4, 4], [-14, 9]], '#b9c4c8'); poly(c, [[-9, -13], [2, -8], [-4, 4], [-17, -5]], '#e8eef0'); poly(c, [[2, -8], [13, -14], [9, 8], [-4, 4]], '#98a6ac'); poly(c, [[13, -14], [18, -1], [9, 8]], '#d5dee1'); c.restore();
    if (fizz) for (let i = 0; i < 10; i++) { const s = SPOT[i * 5 + 3], q = (time * (0.7 + s.r) + s.v) % 1; disc(c, x + s.u * 15, y - 10 - q * 40, 1 + s.r * 1.4, 'rgba(255,255,255,' + (0.8 * (1 - q)).toFixed(2) + ')'); }
  }
  function bubbles(c, x, base, r, H, force, time) {
    c.save(); shape(c, x, base - H - 16, base, r); c.closePath(); c.clip();
    for (let i = 0; i < 46 * force; i++) { const s = SPOT[i * 4 + 1], q = (time * (0.8 + s.r * 0.9) + s.v) % 1, up = q * H; c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 1; c.fillStyle = 'rgba(255,255,255,.28)'; c.beginPath(); c.arc(x + s.u * chord(r, up + 2) * 0.86, base - up, 1.2 + s.r * 2.8 + q, 0, TAU); c.fill(); c.stroke(); }
    for (let i = 0; i < 26 * force; i++) { const s = SPOT[i * 6 + 2]; c.fillStyle = 'rgba(255,255,255,.5)'; c.strokeStyle = 'rgba(120,160,170,.7)'; c.lineWidth = 0.7; c.beginPath(); c.arc(x + s.u * r * 0.9, base - H - 2 - s.r * 8 * force, 2 + s.v * 3, 0, TAU); c.fill(); c.stroke(); }
    c.restore();
  }

  // ---------- the hand tools ----------
  function peg(c, x, y, right) {   // wooden holder
    c.save(); c.translate(x, y);
    [[-5, 1], [7, -1]].forEach(([d, k]) => { c.fillStyle = lin(c, 0, d - 5, 0, d + 6, ['#e3b271', '#b87b3c', '#8a5522']); c.beginPath(); c.moveTo(R - 4, d - 4); c.lineTo(R + 34, d - 4 + k * 1.5); c.lineTo(right - x + 6, d - 5 - k * 9); c.lineTo(right - x + 6, d + 6 - k * 9); c.lineTo(R + 34, d + 5 + k * 1.5); c.lineTo(R - 4, d + 5); c.closePath(); c.fill(); });
    box(c, R + 22, -13, 10, 29, 3, lin(c, 0, -13, 0, 16, ['#f0f5f6', '#8d9fa6', '#dfe8ea'])); box(c, -R - 6, -10, 2 * R + 12, 5, 2.5, 'rgba(199,143,80,.96)'); box(c, -R - 6, 7, 2 * R + 12, 5, 2.5, 'rgba(160,104,48,.96)'); c.restore();
  }
  function dropper(c, x, tip, color, label, squeeze, drop) {
    c.save(); c.translate(x, tip);
    c.fillStyle = 'rgba(214,238,243,.82)'; c.beginPath(); c.moveTo(-1.8, 0); c.lineTo(-1.8, -16); c.quadraticCurveTo(-7, -20, -7, -26); c.lineTo(-7, -58); c.lineTo(7, -58); c.lineTo(7, -26); c.quadraticCurveTo(7, -20, 1.8, -16); c.lineTo(1.8, 0); c.closePath(); c.fill(); c.strokeStyle = '#7f9fa9'; c.lineWidth = 1.1; c.stroke();
    c.fillStyle = rgba(color, 0.5); c.beginPath(); c.moveTo(-1, -1); c.lineTo(-1, -16); c.quadraticCurveTo(-5.6, -20, -5.6, -26); c.lineTo(-5.6, -48); c.lineTo(5.6, -48); c.lineTo(5.6, -26); c.quadraticCurveTo(5.6, -20, 1, -16); c.lineTo(1, -1); c.closePath(); c.fill();
    const q = 9.5 - squeeze * 2.6; c.fillStyle = lin(c, -q, 0, q, 0, ['#7c0c43', '#e2377f', '#a30f58']); c.beginPath(); c.roundRect(-q, -98, 2 * q, 34, [q, q, 5, 5]); c.fill(); box(c, -10.5, -66, 21, 7, 3, '#8d1050');
    c.font = '600 13px ' + NUM; const lw = c.measureText(label).width + 16; box(c, 14, -92, lw, 22, 11, '#083f4b'); text(c, label, 14 + lw / 2, -80.5, 13, '#fff');
    if (drop > 0) { const r = 1.4 + drop * 2.2; c.fillStyle = rgba(shade(color, 0.25), 0.95); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(r * 1.1, r * 1.3, r, r * 2.1); c.arc(0, r * 2.1, r, 0, Math.PI); c.quadraticCurveTo(-r * 1.1, r * 1.3, 0, 0); c.fill(); }
    c.restore();
  }
  const bead = (c, x, y, color) => { c.fillStyle = rgba(shade(color, 0.2), 0.95); c.beginPath(); c.moveTo(x, y - 7); c.quadraticCurveTo(x + 3.4, y - 1, x + 3.2, y + 1); c.arc(x, y + 1, 3.2, 0, Math.PI); c.quadraticCurveTo(x - 3.4, y - 1, x, y - 7); c.fill(); disc(c, x - 1, y, 0.9, 'rgba(255,255,255,.9)'); };
  function plume(c, x, top, base, r, col, q) {   // the swirl that a falling drop makes
    c.save(); shape(c, x, top, base, r); c.closePath(); c.clip(); const H = base - top;
    for (let i = 0; i < 16; i++) { const s = SPOT[i * 7 + 4], d = q * (0.25 + 0.6 * s.v), R1 = (4 + s.r * 9) * (0.6 + q); c.fillStyle = rgba(col, Math.max(0, 0.62 * (1 - q) * (1 - s.r * 0.4))); c.beginPath(); c.ellipse(x + s.u * r * (0.18 + 0.6 * q), top + 5 + d * H, R1, R1 * 0.7, s.p, 0, TAU); c.fill(); }
    c.restore();
  }
  function lamp(c, x, desk, on, time) {   // spirit lamp
    const y = desk + 6; c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(x + 4, y + 1, 36, 5, 0, 0, TAU); c.fill();
    c.fillStyle = 'rgba(190,226,234,.8)'; c.beginPath(); c.moveTo(x - 30, y - 3); c.quadraticCurveTo(x - 32, y - 24, x - 11, y - 28); c.lineTo(x + 11, y - 28); c.quadraticCurveTo(x + 32, y - 24, x + 30, y - 3); c.quadraticCurveTo(x, y + 3, x - 30, y - 3); c.fill();
    c.fillStyle = 'rgba(120,80,190,.55)'; c.beginPath(); c.moveTo(x - 28, y - 4); c.quadraticCurveTo(x - 29, y - 14, x - 22, y - 16); c.lineTo(x + 22, y - 16); c.quadraticCurveTo(x + 29, y - 14, x + 28, y - 4); c.quadraticCurveTo(x, y + 1, x - 28, y - 4); c.fill();
    box(c, x - 11, y - 35, 22, 8, 2, lin(c, x - 11, 0, x + 11, 0, ['#7a5208', '#ffe9a6', '#d3a02c', '#6d4a08'])); box(c, x - 4, y - 40, 8, 6, 1, '#efe7d4');
    if (on) { const f = 1 + Math.sin(time * 17) * 0.05 + Math.sin(time * 29) * 0.04, sway = Math.sin(time * 7) * 1.6, flame = (w, h, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(x - w, y - 40); c.quadraticCurveTo(x - w * 1.25, y - 40 - h * 0.45, x + sway, y - 40 - h * f); c.quadraticCurveTo(x + w * 1.25, y - 40 - h * 0.45, x + w, y - 40); c.quadraticCurveTo(x, y - 36, x - w, y - 40); c.fill(); }; flame(10, 38, 'rgba(255,150,30,.8)'); flame(7, 27, 'rgba(255,214,90,.95)'); flame(4.5, 13, 'rgba(70,130,255,.85)'); }
  }
  /* Something held at the mouth of the tube. `sign` is what the kernel says the gas does to it. */
  const PAPER = { redLitmus: ['#e0567a', { blue: '#4a63c9', bleached: '#fbf7ef' }], blueLitmus: ['#5b74d6', { red: '#dc4a6e', faintRed: '#b06fa6', redThenBleached: '#fbf3f0' }], manganatePaper: ['#7c2a9a', { colourless: '#f6f0ea' }] };
  function probe(c, g, rim, id, sign, q, time) {
    const x = g.x, y = rim - 8;
    if (PAPER[id]) {
      const [was, now] = PAPER[id], next = now[sign], X = x + 26;
      c.save(); c.translate(X, y - 4); c.rotate(0.5); box(c, -7, -50, 14, 58, 2, was); if (next && q > 0) { c.save(); c.beginPath(); c.rect(-7, 8 - 40 * q, 14, 40 * q); c.clip(); box(c, -7, -50, 14, 58, 2, next); c.restore(); }
      c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 0.8; c.strokeRect(-7, -50, 14, 58); line(c, [[-9, -44], [4, -86]], '#c4d0d4', 4); line(c, [[9, -44], [6, -86]], '#93a4aa', 4); c.restore();
    } else if (id === 'limewater') {
      const X = g.side, Y = rim + 138, milky = sign === 'milky' ? q : 0;
      c.lineCap = 'round'; c.lineJoin = 'round'; [['#8fb3bd', 8], ['#e9f7fa', 5]].forEach(([col, w]) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x, rim + 16); c.lineTo(x, rim - 24); c.quadraticCurveTo(x, rim - 36, x + 14, rim - 36); c.lineTo(X - 14, rim - 36); c.quadraticCurveTo(X, rim - 36, X, rim - 22); c.lineTo(X, Y - 16); c.stroke(); });
      box(c, x - R + 2, rim - 8, 2 * R - 4, 18, 4, lin(c, x - R, 0, x + R, 0, ['#5e3416', '#c08a55', '#7d4a22']));
      c.save(); shape(c, X, Y - 48, Y, 20); c.closePath(); c.clip(); c.fillStyle = 'rgba(205,232,240,.6)'; c.fillRect(X - 20, Y - 48, 40, 50); c.fillStyle = 'rgba(253,254,252,' + (0.94 * milky).toFixed(2) + ')'; c.fillRect(X - 20, Y - 48, 40, 50); c.restore();
      if (sign !== 'none') for (let i = 0; i < 6; i++) { const s = SPOT[i * 9], p = (time * 0.9 + s.v) % 1; c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 1; c.beginPath(); c.arc(X + s.u * 7, Y - 16 - p * 30, 2 + s.r * 1.6, 0, TAU); c.stroke(); }
      glass(c, X, Y - 84, Y, 20);
    } else if (id === 'ammoniaRod') {
      c.save(); c.translate(x + 22, y); c.rotate(0.55); box(c, -3, -84, 6, 92, 3, 'rgba(200,230,238,.95)'); c.strokeStyle = '#7f9fa9'; c.lineWidth = 0.8; c.strokeRect(-3, -84, 6, 92); disc(c, 0, 8, 4.4, 'rgba(180,220,235,.95)'); c.restore();
      if (sign === 'whiteSmoke') for (let i = 0; i < 16; i++) { const s = SPOT[i * 3], p = (time * 0.35 + s.v) % 1; disc(c, x + 16 + s.u * 26 + Math.sin(time + s.p) * 5, y + 4 - p * 62, 6 + p * 15, 'rgba(255,255,255,' + (0.72 * q * (1 - p)).toFixed(2) + ')'); }
    } else {
      const lit = id === 'litSplint', out = sign === 'out' && q > 0.3, pop = sign === 'pop' && q > 0 && q < 0.6, alight = (lit && !out) || (sign === 'relights' && q > 0.3);
      c.save(); c.translate(x + 14, y + 4); c.rotate(0.85); box(c, -3, -96, 6, 92, 1, lin(c, -3, 0, 3, 0, ['#e6c48c', '#b98a4a'])); box(c, -3, -16, 6, 14, 1, '#2b1a12'); c.restore();
      const X = x + 16, Y = y + 1; if (alight) { const big = sign === 'brighter' ? 1.6 : 1, h = 24 * big * (1 + Math.sin(time * 19) * 0.08); c.fillStyle = 'rgba(255,150,30,.85)'; c.beginPath(); c.moveTo(X - 7, Y); c.quadraticCurveTo(X - 9, Y - h * 0.4, X, Y - h); c.quadraticCurveTo(X + 9, Y - h * 0.4, X + 7, Y); c.fill(); c.fillStyle = '#ffe9a0'; c.beginPath(); c.moveTo(X - 3.5, Y); c.quadraticCurveTo(X - 4, Y - h * 0.3, X, Y - h * 0.6); c.quadraticCurveTo(X + 4, Y - h * 0.3, X + 3.5, Y); c.fill(); }
      else if (!out) { disc(c, X, Y - 1, 7, 'rgba(255,90,20,.35)'); disc(c, X, Y - 1, 3.6, '#ff6a1a'); } else for (let i = 0; i < 5; i++) { const p = (time * 0.4 + i / 5) % 1; disc(c, X + Math.sin(i + time) * 4, Y - p * 40, 3 + p * 6, 'rgba(120,130,134,' + (0.4 * (1 - p)).toFixed(2) + ')'); }
      if (pop) { const p = q / 0.6; c.strokeStyle = 'rgba(255,170,40,' + (1 - p).toFixed(2) + ')'; c.lineWidth = 5; for (let i = 0; i < 10; i++) { const a = i * TAU / 10; c.beginPath(); c.moveTo(x + Math.cos(a) * (12 + 22 * p), rim + Math.sin(a) * (8 + 14 * p)); c.lineTo(x + Math.cos(a) * (20 + 40 * p), rim + Math.sin(a) * (14 + 26 * p)); c.stroke(); } }
    }
  }

  function tag(c, x, y, k, letter) { box(c, x - 13 * k, y - 11 * k, 26 * k, 22 * k, 3 * k, '#fffdf2'); c.strokeStyle = 'rgba(16,40,47,.35)'; c.lineWidth = 0.8 * k; c.strokeRect(x - 10.5 * k, y - 8.5 * k, 21 * k, 17 * k); text(c, letter, x, y + 0.6 * k, 15 * k, '#10282f'); }
  const FLAME = { red: ['#ff1f2d', '#ff8f8a'], orangeRed: ['#ff5a1c', '#ffb27a'], yellow: ['#ffc400', '#fff0a0'], lilac: ['#a772ff', '#e6d3ff'], lightGreen: ['#79d63c', '#dcffb8'], blueGreen: ['#0fbf9a', '#a8ffe6'] };
  function burner(c, g, color, q, time) {   // gas burner with a wire loop held in its edge
    const x = g === WIDE ? g.side - 20 : g.side, D = g.desk + 4, mouth = D - 74, sway = Math.sin(time * 6) * 1.5, tongue = (w, h, fill) => { c.fillStyle = fill; c.beginPath(); c.moveTo(x - w * 0.6, mouth); c.bezierCurveTo(x - w * 1.5, mouth - h * 0.35, x - w * 0.5 + sway, mouth - h * 0.75, x + sway, mouth - h); c.bezierCurveTo(x + w * 0.5 + sway, mouth - h * 0.75, x + w * 1.5, mouth - h * 0.35, x + w * 0.6, mouth); c.fill(); };
    c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(x + 5, D + 1, 34, 5, 0, 0, TAU); c.fill();
    box(c, x - 28, D - 9, 56, 10, 4, lin(c, 0, D - 9, 0, D + 1, ['#5b7480', '#24363e'])); box(c, x - 7, mouth, 14, 66, 2, lin(c, x - 7, 0, x + 7, 0, ['#8a5a14', '#ffe3a0', '#c9942e', '#6d4a08'])); box(c, x - 10, mouth + 38, 20, 13, 2, lin(c, x - 10, 0, x + 10, 0, ['#5b7480', '#dfe9ec', '#4a616b'])); disc(c, x + 1, mouth + 44, 2.6, '#1d2c33');
    tongue(13, 84 + Math.sin(time * 21) * 3, 'rgba(70,140,255,.55)');
    if (FLAME[color] && q > 0) { c.globalAlpha = Math.min(1, q * 1.4); tongue(20, 112 + Math.sin(time * 17) * 5, rgba(FLAME[color][0], 0.82)); tongue(12, 78 + Math.sin(time * 23) * 4, rgba(FLAME[color][1], 0.85)); c.globalAlpha = 1; }
    tongue(7, 34, 'rgba(190,235,255,.95)');
    const y = mouth - 34; line(c, [[g.w, y - 18], [x + 20, y - 3], [x + 7, y]], '#8fa1a8', 2); c.strokeStyle = FLAME[color] && q > 0.3 ? FLAME[color][1] : '#ffd9a0'; c.lineWidth = 2.4; c.beginPath(); c.ellipse(x + 1, y, 6, 4, 0, 0, TAU); c.stroke(); box(c, g.w - 26, y - 23, 30, 9, 3, '#5a3412');
  }
  /* The solid on a watch glass, and a little of it shaken with water. For setting up "Find the salt". */
  function samplePicture(solid, liquid, sinks) {
    const heap = SOLID[solid], [w, a] = LIQUID[liquid], dots = SPOT.slice(0, 46).map(s => `<circle cx="${(92 + s.u * 44 * (1 - s.v * 0.7)).toFixed(1)}" cy="${(112 - s.v * 32).toFixed(1)}" r="${(2.4 + s.r * 3.4).toFixed(1)}" fill="${s.p > 3 ? shade(heap, 0.3) : s.p > 1.5 ? heap : shade(heap, -0.16)}"/>`).join('');
    return `<svg viewBox="0 0 320 150" aria-hidden="true"><rect x="0" y="0" width="160" height="150" fill="#12262d"/><rect x="160" y="0" width="160" height="150" fill="#fbfaf5"/><ellipse cx="92" cy="126" rx="74" ry="9" fill="rgba(0,0,0,.35)"/><path d="M14 104q78 42 156 0q-10 24-78 25q-68-1-78-25z" fill="#cfe8ee" opacity=".75"/><path d="M42 116q50 14 100 0q-12-36-50-38q-38 2-50 38z" fill="${heap}"/>${dots}<ellipse cx="92" cy="104" rx="78" ry="9" fill="none" stroke="#e8f7fa" stroke-width="2" opacity=".85"/>
<path d="M214 18v84a26 26 0 0 0 52 0V18" fill="#cfe2e6" opacity=".35"/><path d="M216 58v44a24 24 0 0 0 48 0V58z" fill="${w}" opacity="${Math.max(0.3, a)}"/>${sinks ? `<path d="M217 108a24 24 0 0 0 46 0q-23-8-46 0z" fill="${solid === 'green' ? own.CuCO3 : '#e3e9e8'}" stroke="#9fb0b2" stroke-width=".8"/>` : ''}<path d="M214 18v84a26 26 0 0 0 52 0V18" fill="none" stroke="#7f9fa9" stroke-width="3"/><ellipse cx="240" cy="18" rx="29" ry="4" fill="none" stroke="#7f9fa9" stroke-width="2.4"/><path d="M221 28v62" stroke="#fff" stroke-width="4" opacity=".7"/></svg>`;
  }

  /* A gas-maker tube is wrapped in paper, so that only the gas can be tested. The sign on the paper says how to start it. */
  function sleeve(c, x, rim, base, r, how, shut) {
    const k = r / R, top = base - 150 * k, a = r + 3.5 * k, y = base - 72 * k;
    c.save(); c.beginPath(); c.moveTo(x - a, top); c.lineTo(x - a, base - r); c.arc(x, base - r, a, Math.PI, 0, true); c.lineTo(x + a, top); c.closePath(); c.fillStyle = lin(c, x - a, 0, x + a, 0, [[0, '#8e6a3c'], [0.25, '#c9a26a'], [0.55, '#d8b47c'], [1, '#93703f']]); c.fill(); c.clip();
    c.fillStyle = 'rgba(80,50,16,.3)'; c.fillRect(x - a, top + 7 * k, 2 * a, 1.4 * k); c.restore();
    disc(c, x, y, 21 * k, '#fffdf2');
    c.save(); c.translate(x, y); c.scale(k, k);
    if (how === 'warm') { c.fillStyle = '#e0561c'; c.beginPath(); c.moveTo(0, -15); c.bezierCurveTo(13, -2, 11, 13, 0, 13); c.bezierCurveTo(-11, 13, -12, 1, -5, -4); c.bezierCurveTo(-4, 0, -2, 0, -1, -1); c.bezierCurveTo(2, -6, 0, -11, 0, -15); c.fill(); c.fillStyle = '#ffd34d'; c.beginPath(); c.ellipse(0, 7, 4, 5.4, 0, 0, TAU); c.fill(); }
    else if (how === 'acid') { c.fillStyle = '#c4126a'; c.beginPath(); c.moveTo(0, -14); c.bezierCurveTo(4, -5, 10, 0, 10, 5); c.arc(0, 5, 9.6, 0, Math.PI); c.bezierCurveTo(-10, 0, -4, -5, 0, -14); c.fill(); text(c, 'H⁺', 0, 5, 11, '#fff'); }
    else { box(c, -9, 1, 18, 11, 2, '#8a4a1c'); c.strokeStyle = '#083f4b'; c.lineWidth = 2.6; c.lineCap = 'round'; line(c, [[0, -3], [0, -14]], '#083f4b', 2.6); line(c, [[-5, -9], [0, -14], [5, -9]], '#083f4b', 2.6); }
    c.restore();
    if (shut) box(c, x - r - 1, rim - 15 * k, 2 * r + 2, 27 * k, 4 * k, lin(c, x - r, 0, x + r, 0, ['#3b2414', '#8a5a34', '#4a2d18']));
  }
  function bath(c, x, desk, time, back) {   // beaker of hot water: the back is drawn before the tube, the front after it
    const w = 62, top = desk - 118, y = desk + 6;
    if (back) { c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(x + 5, y + 2, w + 6, 6, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(176,216,226,.55)'; c.fillRect(x - w, top + 22, 2 * w, y - top - 22); return; }
    c.fillStyle = 'rgba(126,190,206,.3)'; c.fillRect(x - w, top + 22, 2 * w, y - top - 22);
    for (let i = 0; i < 22; i++) { const s = SPOT[i * 5 + 1], p = (time * (0.5 + s.r * 0.6) + s.v) % 1, X = x + (s.u < 0 ? -1 : 1) * (R + 5 + Math.abs(s.u) * (w - R - 10)); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 1; c.beginPath(); c.arc(X, y - 6 - p * (y - top - 32), 1.5 + s.r * 2.6, 0, TAU); c.stroke(); }
    c.strokeStyle = '#7f9fa9'; c.lineWidth = 3; c.beginPath(); c.moveTo(x - w - 5, top); c.lineTo(x - w, top + 5); c.lineTo(x - w, y - 5); c.quadraticCurveTo(x - w, y, x - w + 6, y); c.lineTo(x + w - 6, y); c.quadraticCurveTo(x + w, y, x + w, y - 5); c.lineTo(x + w, top + 2); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 1.6; c.beginPath(); c.ellipse(x, top + 22, w - 1, 5, 0, 0, TAU); c.stroke(); c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(x - w + 7, top + 30, 5, 62);
    for (let i = 0; i < 9; i++) { const s = SPOT[i * 7 + 2], p = (time * 0.3 + s.v) % 1; disc(c, x + s.u * w * 0.9 + Math.sin(time + s.p) * 5, top + 12 - p * 58, 6 + p * 12, 'rgba(255,255,255,' + (0.3 * (1 - p)).toFixed(2) + ')'); }
  }

  // ---------- the rack ----------
  const slot = (g, i) => g.rack.x + i * g.rack.dx;
  function rackBack(c, g) {
    const { x, dx, top } = g.rack, a = x - dx * 0.55, b = x + dx * 5.55, foot = top + 98;
    c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.roundRect(a + 5, foot - 3, b - a + 4, 10, 5); c.fill();
    box(c, a, top + 14, b - a, 9, 2, '#6d3e18'); [a, b - 9].forEach(q => box(c, q, top + 12, 9, 84, 2, lin(c, q, 0, q + 9, 0, ['#8f5626', '#c98b4e', '#8a5122'])));
  }
  function rackFront(c, g, active) {
    const { x, dx, top } = g.rack, a = x - dx * 0.55, b = x + dx * 5.55;
    [[26, 13], [76, 20]].forEach(([d, h]) => { box(c, a, top + d, b - a, h, 3, lin(c, 0, top + d, 0, top + d + h, ['#dca867', '#b87b3c', '#8a5524'])); line(c, [[a + 8, top + d + h * 0.45], [b - 8, top + d + h * 0.55]], 'rgba(80,40,10,.22)', 1); });
    for (let i = 0; i < 6; i++) { const X = slot(g, i), on = i === active; disc(c, X, top + 86, 8.6, on ? '#c4126a' : '#fff3d6'); text(c, String(i + 1), X, top + 86.5, 12, on ? '#fff' : '#5a3412'); }
  }
  function small(c, g, i, tube) {   // a tube standing in the rack
    const x = slot(g, i), top = g.rack.top, r = 12, base = top + 72;
    if (tube && tube.gas) { c.save(); shape(c, x, top - 6, base, r); c.closePath(); if (tube.gas.on && tube.gas.gas === 'Cl2') { c.fillStyle = CHLORINE; c.fill(); } c.restore(); sleeve(c, x, top - 6, base + 1, r, tube.gas.how, tube.gas.how === 'open' && !tube.gas.on); }
    else if (tube && tube.look) contents(c, x, base, r, depth(tube.v) * r / R, { look: tube.look, stood: tube.stood, mix: tube.mix });
    glass(c, x, top - 6, base, r); if (tube && tube.u) tag(c, x, top + 14, 0.68, tube.u);
  }

  const api = { TALL, WIDE, R, LIFT, FULL, LIQUID, SAMPLE, SOLID, FORM, liquid, gasIn, sleeve, bath, depth, tint, room, contents, glass, foil, bubbles, peg, dropper, bead, plume, lamp, probe, tag, burner, samplePicture, rackBack, rackFront, small, slot, disc, text, shade };
  root.TubeDraw = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
