/* Pictures of the three benches. Knows nothing about words: it is given what stands on the bench (b), how far the run has gone (b.q, 0 to 1) and whether it is going on (b.busy).
   b.name: in Practical Mode the picture shows this letter and never what the student has to find out.
   Sizes are in scene units: 390 x 464 on a phone and 650 x 440 on a wide screen. Only formulas, letters and numbers are written on the canvas. */
(function (root) {
  const K = root.GasesKernel || require('./kernel.js');
  const TAU = Math.PI * 2, NUM = '"OL Barlow", "Segoe UI", Roboto, sans-serif';
  const TALL = { w: 390, h: 464, desk: 402 }, WIDE = { w: 650, h: 440, desk: 376 };
  const INK = '#10282f', PINK = '#c4126a', RED = '#c8382c', WATER = 'rgba(120,190,222,.55)', GLASS = '#6f939d';
  const FORMULA = { hydrogen: 'H₂', oxygen: 'O₂', carbonDioxide: 'CO₂', ammonia: 'NH₃', chlorine: 'Cl₂', hydrogenChloride: 'HCl', sulfurDioxide: 'SO₂' }, DRYER = { acid: 'H₂SO₄', lime: 'CaO', chloride: 'CaCl₂' };

  // ---------- brush helpers ----------
  function lin(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => (Array.isArray(s) ? g.addColorStop(s[0], s[1]) : g.addColorStop(i / (stops.length - 1), s))); return g; }
  function box(c, x, y, w, h, r, fill) { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
  function disc(c, x, y, r, fill) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function oval(c, x, y, a, b, fill) { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, TAU); c.fill(); }
  function line(c, pts, color, width) { c.strokeStyle = color; c.lineWidth = width; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.stroke(); }
  function poly(c, pts, fill) { c.fillStyle = fill; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.closePath(); c.fill(); }
  function text(c, s, x, y, size, color, align) { c.font = '600 ' + size + 'px ' + NUM; c.fillStyle = color; c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); }
  const part = (hex, s) => parseInt(hex.slice(1), 16) >> s & 255, hexOf = v => '#' + v.map(x => Math.round(x).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, q) => hexOf([16, 8, 0].map(s => part(a, s) + (part(b, s) - part(a, s)) * q)), shade = (hex, k) => (k < 0 ? mix(hex, '#000000', -k) : mix(hex, '#ffffff', k));
  const step = (q, a, b) => { const x = Math.max(0, Math.min(1, (q - a) / (b - a))); return x * x * (3 - 2 * x); };
  // The same scatter every time, so that nothing flickers between frames.
  const SPOT = []; { let a = 7; const rnd = () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; for (let i = 0; i < 260; i++) SPOT.push({ u: rnd() * 2 - 1, v: rnd(), r: rnd(), p: rnd() * TAU }); }

  // ---------- room: painted once ----------
  function room(c, g) {
    const { w, h, desk: D } = g, wide = w > 500; c.clearRect(0, 0, w, h);
    c.fillStyle = lin(c, 0, 0, 0, D, ['#f7e9d2', '#f2d9b4', '#e8c493']); c.fillRect(0, 0, w, D);
    const T = 52, y0 = D - 3 * T; for (let r = 0; r < 3; r++) for (let i = 0; i * T < w; i++) box(c, i * T + 1.5, y0 + r * T + 1.5, T - 3, T - 3, 3, lin(c, 0, y0 + r * T, 0, y0 + r * T + T, (i + r) % 4 ? ['#2f8f92', '#1f7479'] : ['#e8f0e4', '#cfdfd2']));   // glazed tiles
    c.fillStyle = PINK; c.fillRect(0, y0 - 9, w, 8);
    const y = 54, bottle = (x, col, k) => { oval(c, x + 2, y, 14 * k, 3, 'rgba(70,34,8,.25)'); box(c, x - 11 * k, y - 28 * k, 22 * k, 28 * k, 4, 'rgba(236,244,246,.95)'); box(c, x - 9 * k, y - 18 * k, 18 * k, 16 * k, 3, col); box(c, x - 5 * k, y - 38 * k, 10 * k, 11 * k, 2, 'rgba(214,232,236,.95)'); box(c, x - 6 * k, y - 43 * k, 12 * k, 7 * k, 2, '#7a3a20'); };
    [['#6b2a10', 1], ['#c98f2e', 0.85], ['#1f7479', 1], ['#e9eef0', 0.9], ['#a5305c', 1], ['#3d5a9a', 0.85]].forEach(([col, k], i) => bottle(w * (wide ? [0.06, 0.13, 0.21, 0.74, 0.83, 0.92] : [0.08, 0.19, 0.31, 0.7, 0.82, 0.93])[i], col, k));
    box(c, 0, y, w, 8, 0, lin(c, 0, y, 0, y + 8, ['#9a6a3e', '#6a4322'])); c.fillStyle = 'rgba(60,30,10,.16)'; c.fillRect(0, y + 8, w, 7);
    c.fillStyle = lin(c, 0, D - 30, 0, D, ['rgba(20,40,40,0)', 'rgba(20,40,40,.3)']); c.fillRect(0, D - 30, w, 30);
    c.fillStyle = lin(c, 0, D, 0, h, ['#5b3a26', '#3a2416']); c.fillRect(0, D, w, h - D); c.fillStyle = '#c08a5c'; c.fillRect(0, D, w, 2.5); c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(0, D + 2.5, w, 3);
  }
  function label(c, s, x, y, max) { if (!s) return; let z = 16; c.font = '600 ' + z + 'px ' + NUM; while (c.measureText(s).width > (max || 130) - 14 && z > 10) c.font = '600 ' + --z + 'px ' + NUM; const w = c.measureText(s).width + 16; box(c, x - w / 2 + 1, y - 10, w, 23, 4, 'rgba(60,30,6,.3)'); box(c, x - w / 2, y - 12, w, 23, 4, '#fffdf2'); text(c, s, x, y, z, '#10282f'); }

  // ---------- instruments and glass ----------
  function rim(c, x, y, r) { c.strokeStyle = '#0f5c6b'; c.lineWidth = 5; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1.4; c.beginPath(); c.arc(x, y, r - 3, 0, TAU); c.stroke(); }
  // A round picture that shows a small place larger
  function look(c, x, y, r, from, paint) { c.strokeStyle = 'rgba(16,40,47,.45)'; c.lineWidth = 2; c.setLineDash([5, 5]); c.beginPath(); c.moveTo(x, y); c.lineTo(from[0], from[1]); c.stroke(); c.setLineDash([]); disc(c, x + 3, y + 5, r + 5, 'rgba(12,44,46,.25)'); c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); c.fillStyle = '#eef4e6'; c.fillRect(x - r, y - r, 2 * r, 2 * r); paint(); c.restore(); rim(c, x, y, r); }
  // ---------- glass ----------
  const flame = (c, x, y, time, on) => { box(c, x - 15, y - 7, 30, 7, 3, '#5b6b70'); box(c, x - 6, y - 40, 12, 34, 2, '#8f9da3'); if (!on) return; const f = 1 + 0.07 * Math.sin(time * 17); oval(c, x, y - 58, 9, 21 * f, 'rgba(74,140,226,.8)'); oval(c, x, y - 50, 5, 11 * f, '#cfe8ff'); };
  const bubbles = (c, x, w, top, bottom, time, n = 16, size = 1) => { for (let i = 0; i < n; i++) { const s = SPOT[i * 3], p = (time * 0.5 + s.v) % 1; c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 1.2; c.beginPath(); c.arc(x + s.u * w / 2, bottom - p * (bottom - top), (1.6 + 2.2 * s.r) * size, 0, TAU); c.stroke(); } };
  // The splint in a lens: glowing, burning, or gone out
  function splint(c, x, y, how, time) {
    line(c, [[x + 76, y - 62], [x + 8, y - 6]], '#c99a5c', 10); line(c, [[x + 20, y - 16], [x + 6, y - 5]], '#3a2a20', 10); const f = 1 + 0.08 * Math.sin(time * 15);
    if (how === 'glow') { disc(c, x + 4, y - 3, 8, '#ff7a2c'); disc(c, x + 4, y - 3, 4, '#ffd27a'); } if (how === 'burn') { oval(c, x + 2, y - 20, 13, 27 * f, '#f39a22'); oval(c, x + 2, y - 13, 7, 15 * f, '#fff0a8'); }
    if (how === 'smoke') for (let i = 0; i < 3; i++) { c.strokeStyle = 'rgba(90,100,104,.55)'; c.lineWidth = 3; c.beginPath(); c.moveTo(x + i * 7 - 4, y - 14); c.bezierCurveTo(x + i * 7 - 16, y - 32, x + i * 7 + 10, y - 44, x + i * 7 - 4, y - 62); c.stroke(); }
  }

  const stroke = (c, col, width) => { c.strokeStyle = col; c.lineWidth = width; c.stroke(); };
  const tint = (gas, a) => (gas === 'chlorine' && a ? `rgba(196,214,92,${(0.75 * a).toFixed(3)})` : `rgba(244,250,251,${(0.45 * a).toFixed(3)})`);   // only chlorine has a colour
  const shadow = (c, x, y, r) => oval(c, x + 3, y + 1, r, 5.5, 'rgba(0,0,0,.28)');
  // Grey-blue paper behind the glass, so that clear glass stands out
  const paper = (c, x, y, w, h) => { box(c, x + 4, y + 5, w, h, 5, 'rgba(12,44,46,.24)'); box(c, x, y, w, h, 5, lin(c, 0, y, 0, y + h, ['#5d8794', '#46707e'])); };
  // A bent glass tube through these points. flow: gas is moving through it
  function pipe(c, pts, gas, q, flow, time) {
    const go = () => { c.beginPath(); pts.forEach((p, i) => { if (!i) c.moveTo(p[0], p[1]); else if (i === pts.length - 1) c.lineTo(p[0], p[1]); else c.arcTo(p[0], p[1], pts[i + 1][0], pts[i + 1][1], 9); }); };
    c.lineJoin = 'round'; go(); stroke(c, '#4d737e', 9); go(); stroke(c, '#dcebee', 6); if (q) { go(); stroke(c, tint(gas, q), 6); }
    if (flow) { c.setLineDash([3, 13]); c.lineDashOffset = -time * 46; go(); stroke(c, 'rgba(15,92,107,.6)', 3); c.setLineDash([]); c.lineDashOffset = 0; }
  }
  // A flask with a wide base, a stopper and a funnel with a tap. inside(): what lies in it. foil: it is wrapped, because the label is lost
  function flask(c, x, base, w, h, foil, inside, funnel) {
    const wall = () => { c.beginPath(); c.moveTo(x - 11, base - h); c.lineTo(x - 11, base - h * 0.68); c.lineTo(x - w / 2, base - 12); c.quadraticCurveTo(x - w / 2 - 2, base, x - w / 2 + 11, base); c.lineTo(x + w / 2 - 11, base); c.quadraticCurveTo(x + w / 2 + 2, base, x + w / 2, base - 12); c.lineTo(x + 11, base - h * 0.68); c.lineTo(x + 11, base - h); };
    shadow(c, x, base, w * 0.54); if (funnel) { box(c, x - 6.5, base - h - 44, 5, h + 26, 1, 'rgba(214,232,236,.95)'); disc(c, x - 4, base - h - 40, 12, 'rgba(236,246,248,.96)'); c.beginPath(); c.arc(x - 4, base - h - 40, 12, 0, TAU); stroke(c, GLASS, 2); c.fillStyle = WATER; c.beginPath(); c.arc(x - 4, base - h - 40, 10.5, 0.1, Math.PI - 0.1); c.fill(); box(c, x - 11, base - h - 23, 15, 5, 2, PINK); }
    c.save(); wall(); c.closePath(); c.clip(); c.fillStyle = 'rgba(240,248,250,.6)'; c.fillRect(x - w, base - h, 2 * w, h); inside(); if (foil) { c.fillStyle = lin(c, x - w / 2, 0, x + w / 2, 0, ['#7d8f96', '#dfe6e9', '#97a7ad', '#e6ecee', '#7d8f96']); c.fillRect(x - w, base - h * 0.7, 2 * w, h); } c.restore();
    wall(); stroke(c, GLASS, 2.6); box(c, x - 13, base - h - 5, 26, 13, 3, '#7a3a20'); if (!foil) line(c, [[x - w / 2 + 12, base - 14], [x - 14, base - h * 0.62]], 'rgba(255,255,255,.7)', 3);
  }
  const lumps = (c, x, y, w, h, n, cols, r) => { for (let i = 0; i < n; i++) { const s = SPOT[i]; disc(c, x + s.u * w / 2, y - s.v * h, r * (0.8 + 0.5 * s.r), cols[i % cols.length]); } };
  // A jar for gas. d: 1 when it stands on its base, -1 when its mouth looks down. top, h: its place. fill(): what is in it
  function jarGlass(c, x, top, w, h, d, fill) {
    const r = d > 0 ? [3, 3, 9, 9] : [9, 9, 3, 3]; c.save(); c.beginPath(); c.roundRect(x - w / 2, top, w, h, r); c.clip(); c.fillStyle = 'rgba(240,248,250,.4)'; c.fillRect(x - w / 2, top, w, h); fill(); c.restore();
    c.beginPath(); c.roundRect(x - w / 2, top, w, h, r); stroke(c, GLASS, Math.max(2.4, w / 24)); box(c, x - w / 2 - 3, d > 0 ? top - 3 : top + h - 3, w + 6, 6, 2, '#a9c4cb'); box(c, x - w / 2 + w * 0.1, top + 12, w * 0.07, h - 26, 2, 'rgba(255,255,255,.65)');
  }
  function trough(c, x, base, w, h) { shadow(c, x, base, w * 0.52); box(c, x - w / 2, base - h, w, h, [2, 2, 8, 8], 'rgba(236,246,248,.5)'); box(c, x - w / 2 + 2, base - h + 12, w - 4, h - 14, [0, 0, 7, 7], WATER); c.beginPath(); c.moveTo(x - w / 2, base - h); c.lineTo(x - w / 2, base - 8); c.quadraticCurveTo(x - w / 2, base, x - w / 2 + 8, base); c.lineTo(x + w / 2 - 8, base); c.quadraticCurveTo(x + w / 2, base, x + w / 2, base - 8); c.lineTo(x + w / 2, base - h); stroke(c, GLASS, 2.6); }
  function balance(c, x, base, show) { shadow(c, x, base, 58); box(c, x - 50, base - 45, 100, 6, 3, '#aebbc0'); box(c, x - 8, base - 40, 16, 8, 1, '#7f8f95'); box(c, x - 56, base - 33, 112, 33, 6, lin(c, 0, base - 33, 0, base, ['#5d7480', '#31474f'])); box(c, x - 36, base - 26, 72, 19, 3, '#0d2226'); text(c, show, x, base - 16, 14, '#9df0b4'); }
  // A syringe for 100 mL, drawn upright with its tip at the top. at: mL of gas in it. y: the tip
  function syringe(c, x, y, k, gas, at, q, wet) {
    const L = 100 * k, end = y + 12 + at * k; box(c, x - 3, y, 6, 13, 1, '#a9c4cb'); box(c, x - 15, y + 12, 30, L + 8, 3, 'rgba(240,248,250,.75)'); box(c, x - 14, y + 13, 28, Math.max(0, end - y - 13), 1, tint(gas, q)); if (wet) box(c, x - 14, end - 16, 28, 16, 0, WATER);
    box(c, x - 14, end, 28, 9, 2, '#39484d'); box(c, x - 4, end + 8, 8, L + 22 - at * k + 20, 1, '#c3d3d8'); box(c, x - 17, y + 12 + L + 48, 34, 6, 2, '#8f9da3'); for (let i = 0; i <= 10; i++) line(c, [[x + 14, y + 12 + i * 10 * k], [x + (i % 5 ? 8 : 3), y + 12 + i * 10 * k]], INK, 1); c.beginPath(); c.roundRect(x - 15, y + 12, 30, L + 8, 3); stroke(c, GLASS, 2); box(c, x - 6, y - 5, 12, 7, 2, PINK);
  }
  // Two damp papers, first one red and one blue. After the test: what the gas has made of them
  const DYE = { red: '#d9485a', blue: '#4f6fc4', white: '#fbfaf6' };
  function strips(c, x, y, w, h, how, q) { ['red', 'blue'].forEach((was, i) => { const X = x + (i ? w * 0.25 : -w * 1.25), now = how === 'same' ? was : how; box(c, X + 1.5, y + 2, w, h, 1, 'rgba(12,44,46,.25)'); box(c, X, y, w, h, 1, lin(c, 0, y, 0, y + h, [DYE[was], mix(DYE[was], DYE[now], q * 0.35), mix(DYE[was], DYE[now], q), mix(DYE[was], DYE[now], q)])); }); }

  // ---------- pictures in the lens ----------
  function scale(c, X, Y, R, v, per, u, gas, q, below) {   // a scale that starts at 0 above. v: the reading; a line for every `per` mL, u units apart; below: what is under the gas
    const y = k => Y + (k * per - v) / per * u, top = y(0); box(c, X - R, Y - R, 2 * R, 2 * R, 0, '#5d8794'); box(c, X - 46, Math.max(Y - R, top), 92, 2 * R, 0, 'rgba(240,248,250,.92)'); if (q) box(c, X - 46, Math.max(Y - R, top), 92, Math.max(0, Math.min(R, Y - top)), 0, tint(gas, q));
    if (below === 'water') { c.fillStyle = 'rgba(96,172,212,.75)'; c.beginPath(); c.moveTo(X - 46, Y - 5); c.quadraticCurveTo(X - 40, Y, X - 28, Y); c.lineTo(X + 28, Y); c.quadraticCurveTo(X + 40, Y, X + 46, Y - 5); c.lineTo(X + 46, Y + R); c.lineTo(X - 46, Y + R); c.fill(); } else { box(c, X - 46, Y, 92, 20, 0, '#26363b'); box(c, X - 46, Y + 20, 92, R, 0, '#c3d3d8'); }
    const dark = below === 'water' ? INK : '#0a3a44'; for (let k = Math.max(0, Math.ceil(v / per - R / u)); k <= v / per + R / u; k++) { const big = k % 5 === 0, yy = y(k), col = below !== 'water' && yy > Y - 1 && yy < Y + 20 ? '#fff' : dark; line(c, [[X - 46, yy], [X - (big ? 18 : 30), yy]], col, big ? 2 : 1.2); if (big) text(c, String(k * per), X - 12, yy + (k ? 0.5 : 11), 18, col, 'left'); }
    line(c, [[X - 46, Math.max(Y - R, top)], [X - 46, Y + R]], '#dff0f3', 3); line(c, [[X + 46, Math.max(Y - R, top)], [X + 46, Y + R]], '#dff0f3', 3); if (top > Y - R) line(c, [[X - 47, top], [X + 47, top]], '#dff0f3', 3);
  }
  function screen(c, X, Y, R, show, paint) { box(c, X - R, Y - R, 2 * R, 2 * R, 0, '#e6eef0'); paint(); box(c, X - 46, Y - 14, 92, 7, 3, '#8f9da3'); box(c, X - 62, Y - 7, 124, 60, 7, '#3b4c52'); box(c, X - 54, Y + 3, 108, 38, 4, '#0d2226'); text(c, show, X, Y + 23, 24, '#9df0b4'); }
  const tick = (c, x, y, yes) => { disc(c, x, y, 9.5, yes ? '#2b8a4b' : '#5b6b70'); line(c, yes ? [[x - 4.5, y], [x - 1, y + 4], [x + 5, y - 4]] : [[x - 3.8, y - 3.8], [x + 3.8, y + 3.8]], '#fff', 2.4); if (!yes) line(c, [[x + 3.8, y - 3.8], [x - 3.8, y + 3.8]], '#fff', 2.4); };
  // The test for this gas at one place of the jar
  function spot(c, x, y, gas, yes, time) {
    const { test, litmus } = K.GASES[gas]; if (test === 'litmus') strips(c, x - 12, y - 11, 11, 22, yes ? litmus : 'same', 1);
    else if (gas === 'hydrogen') {   // hydrogen burns only where it meets air: a small tube of it is held to a flame
      box(c, x - 19, y - 14, 13, 21, [6, 6, 1, 1], yes ? tint(gas, 1) : 'rgba(255,255,255,.16)'); c.beginPath(); c.roundRect(x - 19, y - 14, 13, 21, [6, 6, 1, 1]); stroke(c, GLASS, 1.8);
      if (yes) { const f = 1 + 0.1 * Math.sin(time * 15 + y); oval(c, x - 12.5, y + 10, 8.5 * f, 4.5, '#ff9a3c'); oval(c, x - 12.5, y + 9, 4.6, 2.4, '#fff0a8'); }
    } else { line(c, [[x - 34, y + 8], [x - 12, y + 2]], '#c99a5c', 5); line(c, [[x - 17, y + 3.4], [x - 11, y + 1.6]], '#3a2a20', 5); const f = 1 + 0.1 * Math.sin(time * 15 + y); if (yes) { oval(c, x - 11, y - 5, 6.5, 13 * f, '#f39a22'); oval(c, x - 11, y - 2, 3.4, 7 * f, '#fff0a8'); } else disc(c, x - 11, y + 1.4, 3.6, '#ff7a2c'); }
    tick(c, x + 17, y, yes);
  }

  // What makes the gas, by its mixture; `foil`: a wrapped flask that shows nothing. y: the height of the level tube. Returns the points of the tube up to there
  const MIX = { zinc: [['#9aa5aa', '#c9d2d6'], 5], marble: [['#f4f1e6', '#d9d4c4'], 5.5], manganese: [['#2b2624', '#453a35'], 3], sulfite: [['#ffffff', '#e6e6e0'], 2.6], salt: [['#ffffff', '#eceae2'], 2.6], black: [['#2b2624', '#453a35'], 2.6], foil: [['#ffffff'], 1] };
  const FROM = { hydrogen: 'zinc', oxygen: 'black', carbonDioxide: 'marble', ammonia: 'ammonium', chlorine: 'manganese', hydrogenChloride: 'salt', sulfurDioxide: 'sulfite' };
  function maker(c, x, D, mixture, y, gas, start, flow, time) {
    if (mixture === 'ammonium') {   // two dry powders in a tube that slopes down to its mouth
      box(c, x - 40, D - 176, 6, 176, 2, '#6d7b80'); box(c, x - 56, D - 7, 44, 7, 2, '#4d5c61'); shadow(c, x - 34, D, 26); flame(c, x - 14, D - 44, time, start > 0); box(c, x - 30, D - 44, 32, 44, 2, '#7a4f30');
      c.save(); c.translate(x - 8, D - 134); c.rotate(0.14); box(c, -34, -11, 86, 22, [11, 2, 2, 11], 'rgba(240,248,250,.7)'); box(c, -32, 0, 44, 10, [0, 6, 0, 9], '#fbfaf4'); lumps(c, -10, 8, 40, 7, 16, ['#ffffff', '#dcdad0'], 2.4); c.beginPath(); c.roundRect(-34, -11, 86, 22, [11, 2, 2, 11]); stroke(c, GLASS, 2.4); box(c, 48, -12, 9, 24, 2, '#7a3a20');
      if (start) [[38, -4, 2], [30, 3, 1.6], [43, 4, 1.8]].forEach(d => disc(c, ...d, 'rgba(120,190,222,.9)')); box(c, -30, -14, 7, 28, 2, '#8f9da3'); c.restore(); return [[x + 46, D - 125], [x + 60, D - 123], [x + 60, y]];
    }
    const hot = mixture === 'manganese', base = hot ? D - 58 : D, [cols, r] = MIX[mixture]; if (hot) { box(c, x - 44, D - 58, 88, 5, 2, '#39484d'); line(c, [[x - 38, D - 55], [x - 44, D]], '#4d5c61', 5); line(c, [[x + 38, D - 55], [x + 44, D]], '#4d5c61', 5); c.save(); c.translate(x, D); c.scale(0.72, 0.72); flame(c, 0, 0, time, start > 0); c.restore(); }
    flask(c, x, base, hot ? 84 : 92, hot ? 78 : 104, mixture === 'foil', () => { c.fillStyle = hot ? 'rgba(190,196,140,.7)' : 'rgba(150,204,226,.6)'; c.fillRect(x - 60, base - 28, 120, 28); lumps(c, x, base - 4, 62, 10, 30, cols, r); if (start) { c.fillStyle = tint(gas, start); c.fillRect(x - 60, base - 120, 120, 92); } if (flow) bubbles(c, x, 52, base - 28, base - 6, time, 16); }, !hot);
    return [[x + 8, base - (hot ? 80 : 106)], [x + 8, y]];
  }

  // ---------- a gas, and how to catch it ----------
  function jarBench(c, g, b, time) {
    const D = g.desk, wide = g.w > 500, q = b.n ? 1 : b.busy ? step(b.q, 0.1, 0.95) : 0, x = wide ? 130 : 66, X = wide ? 360 : 244, seen = K.reading(b), i = K.inst(b), flow = b.busy, up = D - 176;
    paper(c, X - 62, D - 190, 118, 186);
    if (b.check === 'over') trough(c, X, D, 122, 56);
    const run = maker(c, x, D, b.name ? 'foil' : FROM[b.gas], up + 14, b.gas, q, flow, time);
    label(c, b.name || FORMULA[b.gas], x, D + 16, 90); const pipeTo = pts => pipe(c, [...run, ...pts], b.gas, q, flow, time), frac = { all: 1, some: 0.5, none: 0.03 }[seen];
    if (b.check === 'over') {
      const top = D - 172, h = 146, lev = h * frac * q; jarGlass(c, X + 12, top, 62, h, -1, () => { c.fillStyle = tint(b.gas, q); c.fillRect(X - 30, top, 90, lev); c.fillStyle = 'rgba(96,172,212,.7)'; c.fillRect(X - 30, top + lev, 90, h); c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(X - 30, top + lev, 90, 1.6); if (flow) bubbles(c, X + 10, 26, top + lev, D - 26, time, 14, 1.2); });
      pipeTo([[X - 40, up + 14], [X - 40, D - 13], [X + 12, D - 13], [X + 12, D - 24]]);
    } else if (b.check === 'up' || b.check === 'down') {
      const d = b.check === 'up' ? 1 : -1, top = d > 0 ? D - 134 : D - 172, h = 132; if (d < 0) { box(c, X + 44, D - 184, 6, 184, 2, '#6d7b80'); box(c, X + 22, D - 7, 40, 7, 2, '#4d5c61'); box(c, X + 26, D - 128, 22, 7, 2, '#8f9da3'); shadow(c, X + 42, D, 24); } else shadow(c, X, D, 32);
      jarGlass(c, X, top, 62, h, d, () => { const a = frac * q * h; if (!q) return; c.fillStyle = tint(b.gas, frac < 0.1 ? 0.15 * q : 1); if (d > 0) c.fillRect(X - 40, top + h - a, 80, a); else c.fillRect(X - 40, top, 80, a); });
      pipeTo(d > 0 ? [[X, up + 14], [X, D - 12]] : [[X - 46, up + 14], [X - 46, D - 18], [X, D - 18], [X, top + 16]]);
    } else if (b.check === 'litmus') { pipeTo([[X - 8, up + 14], [X - 8, D - 112]]); strips(c, X - 6, D - 104, 17, 74, seen, q); box(c, X - 34, D - 34, 56, 6, 2, '#8f9da3'); box(c, X - 9, D - 30, 6, 30, 1, '#6d7b80'); box(c, X - 30, D - 6, 48, 6, 2, '#4d5c61'); }
    else { const [ex, ey] = run[run.length - 1]; pipeTo([[ex + 16, ey]]); box(c, ex + 13, ey - 8, 7, 16, 2, PINK); if (b.check === 'mass') { balance(c, X, D, (q === 1 ? seen : 0).toFixed(3)); c.save(); c.translate(X - 78, D - 62); c.rotate(-Math.PI / 2); syringe(c, 0, 0, 0.72, b.gas, 100, q); c.restore(); } else { box(c, X + 40, D - 184, 6, 184, 2, '#6d7b80'); box(c, X + 18, D - 7, 40, 7, 2, '#4d5c61'); box(c, X + 12, D - 150, 34, 7, 2, '#8f9da3'); c.save(); c.translate(X, D - 176); if (flow) c.rotate(0.12 * Math.sin(time * 16)); syringe(c, 0, 0, 1, b.gas, q === 1 ? seen : 100, 1 * (q > 0), flow); c.restore(); } }
    const L = wide ? [530, 170] : [306, 122], R = wide ? 92 : 78, [Lx, Ly] = L, at = { mass: [X, D - 20], shake: [X, q === 1 ? D - 164 + seen : D - 64], litmus: [X, D - 70], over: [X + 12, D - 100], up: [X, D - 66], down: [X, D - 106] }[b.check];
    look(c, Lx, Ly, R, at, () => {
      if (i === 'mass') screen(c, Lx, Ly, R, b.busy ? '– – –' : (b.n ? seen : 0).toFixed(3) + ' g', () => { box(c, Lx - 40, Ly - 44, 72, 28, 3, 'rgba(255,255,255,.95)'); box(c, Lx - 39, Ly - 43, 70, 26, 2, tint(b.gas, q)); box(c, Lx + 32, Ly - 44, 8, 28, 1, '#39484d'); c.beginPath(); c.roundRect(Lx - 40, Ly - 44, 72, 28, 3); stroke(c, GLASS, 2); });
      if (i === 'syringe') scale(c, Lx, Ly, R, q === 1 ? seen : 100, 1, 9, b.gas, q, 'plunger');
      if (i === 'litmus') { box(c, Lx - R, Ly - R, 2 * R, 2 * R, 0, '#eef4e6'); strips(c, Lx, Ly - 46, 32, 98, seen, q); }
      if (i === 'jar') {
        box(c, Lx - R, Ly - R, 2 * R, 2 * R, 0, '#5d8794'); const d = b.check === 'up' ? 1 : -1, top = Ly - R + 14, h = 2 * R - 28, lev = frac * q * h, wet = b.check === 'over';
        jarGlass(c, Lx, top, 86, h, d, () => { if (wet) { c.fillStyle = 'rgba(96,172,212,.8)'; c.fillRect(Lx - 50, top + lev, 100, h); } if (q) { c.fillStyle = tint(b.gas, frac < 0.1 ? 0.15 * q : 1); c.fillRect(Lx - 50, d > 0 ? top + h - lev : top, 100, lev); } });
        if (b.n) [0, 1, 2].forEach(k => { const deep = d > 0 ? 2 - k : k; spot(c, Lx, top + h * (0.18 + 0.32 * k), b.gas, seen === 'all' || (seen === 'some' && deep === 0), time); });
      }
    });
  }

  // ---------- a damp gas, and what dries it ----------
  function dryBench(c, g, b, time) {
    const D = g.desk, wide = g.w > 500, q = b.n ? 1 : b.busy ? step(b.q, 0.35, 0.95) : 0, start = b.n ? 1 : b.busy ? step(b.q, 0, 0.35) : 0, x = wide ? 120 : 60, U = wide ? 268 : 168, X = wide ? 390 : 266, gas = K.MIXES[b.mix], out = K.passes(gas, b.dryer), flow = b.busy, y = D - 138, seen = K.reading(b);
    if (b.dryer !== 'none') paper(c, U - 42, D - 124, 84, 120);
    const run = maker(c, x, D, b.mix, y - 8, gas, start, flow, time);
    if (b.dryer === 'none') pipe(c, [...run, [X, y - 8], [X, D - 92]], gas, q, flow, time);
    else {
      const wash = b.dryer === 'acid', pass = out ? q : 0; pipe(c, [...run, [U - 22, y - 8], [U - 22, D - 96]], gas, start, flow, time); pipe(c, [[U + 22, D - 96], [U + 22, y - 8], [X, y - 8], [X, D - 92]], gas, pass, flow && out, time);
      if (wash) { box(c, U - 32, D - 92, 64, 84, [6, 6, 9, 9], 'rgba(240,248,250,.7)'); box(c, U - 30, D - 52, 60, 42, [0, 0, 8, 8], 'rgba(226,222,186,.85)'); pipe(c, [[U - 22, D - 98], [U - 22, D - 18]], gas, start, false, time); if (flow) bubbles(c, U - 8, 34, D - 52, D - 16, time, 12); c.beginPath(); c.roundRect(U - 32, D - 92, 64, 84, [6, 6, 9, 9]); stroke(c, GLASS, 2.6); box(c, U - 32, D - 98, 64, 10, 3, '#7a3a20'); }
      else {   // a tube like the letter U, with white lumps
        const go = () => { c.beginPath(); c.moveTo(U - 22, D - 94); c.lineTo(U - 22, D - 38); c.arc(U, D - 38, 22, Math.PI, 0, true); c.lineTo(U + 22, D - 94); }; go(); stroke(c, '#4d737e', 23); go(); stroke(c, '#e9f3f5', 18); go(); stroke(c, tint(gas, start * (out ? 1 : 0.4)), 18);
        for (let i = 0; i < 64; i++) { const s = SPOT[i], p = i / 63 * (2 * 40 + Math.PI * 22), [px, py] = p < 40 ? [U - 22, D - 78 + p] : p < 40 + Math.PI * 22 ? [U - 22 * Math.cos((p - 40) / 22), D - 38 + 22 * Math.sin((p - 40) / 22)] : [U + 22, D - 38 - (p - 40 - Math.PI * 22)]; disc(c, px + s.u * 5.5, py, 3.2 + 1.2 * s.r, i % 3 ? '#ffffff' : '#d5d9d6'); }
        [-22, 22].forEach(d => { disc(c, U + d, D - 82, 7, '#f3ead2'); box(c, U + d - 13, D - 99, 26, 10, 3, '#7a3a20'); }); box(c, U - 4, D - 112, 8, 4, 1, '#8f9da3');
      }
      label(c, /^[A-C]$/.test(b.name) ? b.name : DRYER[b.dryer], U, D + 16, 84);
    }
    if (b.check === 'litmus') { strips(c, X, D - 84, 15, 62, seen, q); box(c, X - 26, D - 24, 52, 5, 2, '#8f9da3'); box(c, X - 3, D - 20, 6, 20, 1, '#6d7b80'); box(c, X - 24, D - 6, 48, 6, 2, '#4d5c61'); }
    else { box(c, X + 26, D - 100, 5, 100, 2, '#6d7b80'); box(c, X + 8, D - 7, 32, 7, 2, '#4d5c61'); box(c, X + 8, D - 76, 22, 6, 2, '#8f9da3'); iceTube(c, X, D - 84, 0.62, seen === 'dew' ? q : 0); }
    const L = wide ? [530, 170] : [306, 122], R = wide ? 92 : 78; look(c, L[0], L[1], R, [X, D - 58], () => { box(c, L[0] - R, L[1] - R, 2 * R, 2 * R, 0, b.check === 'ice' ? '#3f6673' : '#eef4e6'); if (b.check === 'litmus') strips(c, L[0], L[1] - 46, 32, 98, seen, q); else iceTube(c, L[0], L[1] - 62, 1.35, seen === 'dew' ? q : 0); });
  }
  function iceTube(c, x, y, k, dew) {   // a test tube with ice, which the gas blows against
    const w = 44 * k, h = 92 * k; box(c, x - w / 2, y, w, h, [2, 2, w / 2, w / 2], 'rgba(214,236,244,.85)'); c.save(); c.beginPath(); c.roundRect(x - w / 2, y, w, h, [2, 2, w / 2, w / 2]); c.clip(); for (let i = 0; i < 11; i++) { const s = SPOT[i + 20]; c.save(); c.translate(x + (i % 3 - 1) * w * 0.31, y + (0.18 + Math.floor(i / 3) * 0.22) * h); c.rotate(s.p); box(c, -8 * k, -8 * k, 16 * k, 16 * k, 3 * k, i % 2 ? 'rgba(255,255,255,.95)' : 'rgba(170,214,232,.95)'); c.restore(); } c.restore(); c.beginPath(); c.roundRect(x - w / 2, y, w, h, [2, 2, w / 2, w / 2]); stroke(c, '#dff0f3', 2.4 * k);
    if (dew) for (let i = 0; i < 46; i++) { const s = SPOT[i + 60], r = (1.6 + 2.2 * s.r) * k * dew, px = x + s.u * w * 0.46, py = y + (0.2 + 0.72 * s.v) * h; disc(c, px, py, r, 'rgba(54,128,166,.85)'); disc(c, px - r * 0.25, py - r * 0.3, r * 0.55, '#eaf7fc'); }
  }

  // ---------- oxygen from hydrogen peroxide, over water ----------
  function oxygenBench(c, g, b, time) {
    const D = g.desk, wide = g.w > 500, q = b.n ? 1 : b.busy ? step(b.q, 0.15, 0.95) : 0, tip = b.n ? 1 : b.busy ? step(b.q, 0, 0.18) : 0, x = wide ? 130 : 64, X = wide ? 340 : 184, flow = b.busy, i = K.inst(b), all = K.volume(b), tube = i === 'splint', got = tube ? 1 : all / K.TUBE;
    paper(c, X - 58, D - 262, 116, 258); trough(c, X, D, 116, 56);
    flask(c, x, D, 98, 96, false, () => { if (tip) { c.fillStyle = 'rgba(170,212,230,.62)'; c.fillRect(x - 60, D - (10 + b.ml) * tip, 120, 60); if (flow) bubbles(c, x, 70, D - 12 - b.ml, D - 6, time, 26); } box(c, x - 44, D - 8, 88, 8, 2, '#2b2624'); lumps(c, x, D - 7, 78, 3 + 5 * b.powder, 40 + 40 * b.powder, ['#2b2624', '#453a35'], 2.6); c.save(); c.translate(x + 6, D - 12); c.rotate(-0.22 - 0.95 * tip); box(c, -7, -50, 14, 52, [2, 2, 7, 7], 'rgba(240,248,250,.8)'); const h = (6 + 1.8 * b.ml) * (1 - tip); if (h > 1) box(c, -6, 1 - h, 12, h, [0, 0, 6, 6], 'rgba(120,186,220,.85)'); c.beginPath(); c.roundRect(-7, -50, 14, 52, [2, 2, 7, 7]); stroke(c, GLASS, 1.8); c.restore(); }, false);
    label(c, 'H₂O₂', x, D + 16, 90);
    const top = tube ? D - 158 : D - 248, h = tube ? 132 : 222, w = tube ? 30 : 42, lev = (tube ? h : 200 * got) * q, m = top + (tube ? 0 : 8);
    jarGlass(c, X + 14, top, w, h, -1, () => { c.fillStyle = 'rgba(244,250,251,.75)'; c.fillRect(X - 20, top, 80, m - top + lev); c.fillStyle = 'rgba(96,172,212,.75)'; c.fillRect(X - 20, m + lev, 80, h); c.fillStyle = 'rgba(255,255,255,.8)'; c.fillRect(X - 20, m + lev, 80, 1.6); if (flow) bubbles(c, X + 12, 18, m + lev, D - 26, time, 14); });
    if (!tube) for (let k = 0; k <= 25; k++) line(c, [[X + 34, m + 8 * k], [X + (k % 5 ? 27 : 20), m + 8 * k]], INK, 1);
    pipe(c, [[x + 6, D - 96], [x + 6, D - 116], [X - 38, D - 116], [X - 38, D - 13], [X + 13, D - 13], [X + 13, D - 24]], 'oxygen', q, flow, time);
    const L = wide ? [530, 170] : [306, 122], R = wide ? 92 : 78, [Lx, Ly] = L; look(c, Lx, Ly, R, i === 'powder' ? [x + 30, D - 8] : [X + 26, tube ? top + 14 : m + lev], () => {
      if (i === 'cylinder') scale(c, Lx, Ly, R, all * q, 2, 9, 'oxygen', q, 'water');
      if (i === 'powder') screen(c, Lx, Ly, R, b.busy ? '– – –' : (b.n ? b.powder : 0).toFixed(2) + ' g', () => { oval(c, Lx, Ly - 20, 40, 9, '#fffef8'); if (b.n) { poly(c, [[Lx - 26, Ly - 20], [Lx, Ly - 32 - 8 * b.powder], [Lx + 26, Ly - 20]], '#2b2624'); } });
      if (tube) { box(c, Lx - R, Ly - R, 2 * R, 2 * R, 0, '#5d8794'); box(c, Lx - 44, Ly - 10, 54, R + 20, 2, 'rgba(244,250,251,.6)'); c.strokeStyle = '#e6f3f5'; c.lineWidth = 3; c.strokeRect(Lx - 44, Ly - 10, 54, R + 20); splint(c, Lx - 18, Ly + 16, b.n && K.reading(b) === 'relights' ? 'burn' : 'glow', time); }
    });
  }

  const BENCH = { jar: jarBench, dry: dryBench, oxygen: oxygenBench };
  const api = { TALL, WIDE, room, bench: (c, g, b, time) => BENCH[b.kind](c, g, b, time) };
  root.GasesDraw = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
