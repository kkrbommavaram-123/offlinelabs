/* Pictures of the five benches. Knows nothing about controls or words: it is given what stands on the bench and how far the work has gone (s.q, 0 to 1).
   Sizes are in scene units: 390 x 464 on a phone and 650 x 440 on a wide screen. Only formulas, letters and numbers are written on the canvas. */
(function (root) {
  const K = root.ColumnsKernel || require('./kernel.js');
  const TAU = Math.PI * 2, NUM = '"OL Barlow", "Segoe UI", Roboto, sans-serif';
  const TALL = { w: 390, h: 464, desk: 402 }, WIDE = { w: 650, h: 440, desk: 376 };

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
  function label(c, s, x, y, max) { if (!s) return; let z = 16; c.font = '600 ' + z + 'px ' + NUM; while (c.measureText(s).width > (max || 130) - 14 && z > 10) c.font = '600 ' + --z + 'px ' + NUM; const w = c.measureText(s).width + 16; box(c, x - w / 2 + 1, y - 10, w, 23, 4, 'rgba(60,30,6,.3)'); box(c, x - w / 2, y - 12, w, 23, 4, '#fffdf2'); text(c, s, x, y, z, '#10282f'); }
  function pill(c, x, y, s) {   // a small clock and the time that has passed
    c.font = '600 16px ' + NUM; const w = c.measureText(s).width + 42; box(c, x - w / 2, y - 15, w, 30, 15, '#083f4b'); disc(c, x - w / 2 + 16, y, 9, '#fffdf2'); line(c, [[x - w / 2 + 16, y - 6], [x - w / 2 + 16, y], [x - w / 2 + 20, y + 3]], '#c4126a', 2); text(c, s, x + 12, y + 0.5, 16, '#fff');
  }

  // ---------- thin-layer plates ----------
  const LANES = Object.keys(K.PILLS), laneTag = k => String(LANES.indexOf(k) + 1);
  // How a plate and its spots look: in daylight nothing shows, under the lamp the plate glows green and the spots stay dark, iodine makes them brown
  const LOOK = { day: ['#fdfdf8', '#4b5558', null], uv: ['#7fe08a', '#1f4a2a', '#1c3a4c'], iodine: ['#f3e6bd', '#5a4a26', '#8a4d14'] };
  function plateBench(c, g, s) {
    const wide = g.w > 500, one = s.kind === 'solvent', a = wide ? (one ? 250 : 176) : 66, b = wide ? (one ? 372 : 446) : one ? 190 : 276, y0 = g.desk - 46, u = wide ? 2.34 : 2.42, on = s.phase !== 'ready', look = LOOK[s.kind === 'tablet' ? (s.phase === 'running' ? 'day' : s.lamp) : s.phase === 'done' ? 'uv' : 'day'];
    const names = s.kind === 'tablet' ? [...LANES, 'X'] : one ? ['X'] : ['A', 'A + X', 'X'], n = names.length, F = on ? K.frontOn(s) * Math.sqrt(Math.min(1, s.q / 0.92)) : 0, Y = mm => y0 - mm * u, X = i => a + (b - a) * (i + 0.5) / n, dark = look === LOOK.uv;
    if (dark) { c.fillStyle = 'rgba(16,10,44,.5)'; c.fillRect(0, 0, g.w, g.desk); }
    box(c, a - 14, Y(104), b - a + 28, g.desk - Y(104), 8, 'rgba(222,240,244,.5)'); c.fillStyle = 'rgba(120,190,208,.55)'; c.fillRect(a - 12, y0 + 12, b - a + 24, g.desk - y0 - 14);
    box(c, a, Y(101), b - a, y0 + 30 - Y(101), 1, look[0]); c.fillStyle = 'rgba(110,160,176,.26)'; if (on) { c.fillRect(a, Y(F), b - a, y0 + 30 - Y(F)); line(c, [[a, Y(F)], [b, Y(F)]], dark ? '#1f4a2a' : '#5f98a6', 1.6); } else c.fillRect(a, y0 + 12, b - a, 18);
    line(c, [[a, y0], [b, y0]], look[1], 1.6);
    // The spots of each lane: [Rf, how strong]
    const spots = k => { if (s.kind === 'tablet') return (k === 'X' ? s.X : [k]).map(z => [K.PILLS[z], 1]); if (one) return ['low', 'high'].map(z => [K.rf(s, z), 1]); const l = K.left(s), from = [K.rf(s, 'high'), 1], x = [[K.rf(s, 'high'), l > K.FAINT ? 0.28 + 0.72 * l : 0], [K.rf(s, 'low'), l > 0.995 ? 0 : 0.35 + 0.65 * (1 - l)]]; return k === 'A' ? [from] : k === 'X' ? x : [from, x[1]]; };
    names.forEach((k, i) => {
      const x = X(i); text(c, LANES.includes(k) ? laneTag(k) : k, x, y0 + 21, 15, k === 'X' ? '#c4126a' : dark ? '#0c2417' : '#10282f');
      if (!on || !look[2]) { c.strokeStyle = '#8b979b'; c.lineWidth = 1; c.beginPath(); c.arc(x, y0, 4.5, 0, TAU); c.stroke(); }
      if (on && look[2]) spots(k).forEach(([rf, m]) => { if (!m) return; const mm = rf * F, z = 1 + mm / 170; oval(c, x, Y(mm), 9 * z, 6.4 * z, rgba(look[2], 0.42 * m)); oval(c, x, Y(mm), 6.6 * z, 4.6 * z, rgba(look[2], 0.9 * m)); });
    });
    // the ruler: 0 stands on the start line
    const r = a - 14; box(c, r - 34, Y(103), 32, y0 + 6 - Y(103), 2, '#f4d98c'); for (let mm = 0; mm <= 100; mm++) { const w = mm % 10 ? (mm % 5 ? 5 : 9) : 13; line(c, [[r - 2, Y(mm)], [r - 2 - w, Y(mm)]], '#3a2a08', mm % 10 ? 0.7 : 1.2); if (mm % 10 === 0) text(c, String(mm), r - 25, Y(mm), 11.5, '#3a2a08'); }
    c.strokeStyle = '#7f9fa9'; c.lineWidth = 3; c.beginPath(); c.roundRect(a - 14, Y(104), b - a + 28, g.desk - Y(104) - 1, 8); c.stroke(); box(c, a - 20, Y(104) - 7, b - a + 40, 9, 3, '#8fb3bd');
    if (one) label(c, s.share + ' %', (a + b) / 2, g.desk + 34); if (s.kind === 'watch') pill(c, (a + b) / 2, g.desk + 34, s.time + ' min');
    // the line of what is measured, and a closer look at the ruler there
    const mm = s.phase === 'done' && s.read !== 'lane' && K.seenOn(s) && K.there(s) ? K.travel(s) : null, W = 84, cx = wide ? 548 : g.w - 48, cy = g.desk - 150, H = 176; if (s.read === 'lane') return;
    card(c, cx - W / 2, cy - H / 2, W, H); if (mm == null) return; c.save(); c.beginPath(); c.rect(cx - W / 2, cy - H / 2, W, H); c.clip();
    const v = 13, z = m => cy - (m - mm) * v; box(c, cx - W / 2, cy - H / 2, 50, H, 0, '#f4d98c'); for (let m = Math.max(0, Math.floor(mm - 8)); m <= Math.min(100, mm + 8); m++) { const w = m % 10 ? (m % 5 ? 9 : 15) : 21; line(c, [[cx - W / 2 + 50, z(m)], [cx - W / 2 + 50 - w, z(m)]], '#3a2a08', 1.6); if (m % 5 === 0) text(c, String(m), cx - W / 2 + 15, z(m), 16, '#3a2a08'); }
    box(c, cx - W / 2 + 50, cy - H / 2, W - 50, H, 0, look[0]); if (s.read !== 'front') oval(c, cx + 25, cy, 13, 19, look[2] || look[1]); else { c.fillStyle = 'rgba(110,160,176,.4)'; c.fillRect(cx - W / 2 + 50, cy, W - 50, H); } line(c, [[cx - W / 2, cy], [cx + W / 2, cy]], '#c4126a', 1.8); c.restore();
    const at = s.read === 'front' ? b : X(LANES.includes(s.read) ? LANES.indexOf(s.read) : n - 1); c.save(); c.setLineDash && c.setLineDash([5, 4]); line(c, [[r - 2, Y(mm)], [at, Y(mm)]], '#c4126a', 1.6); c.restore();
  }

  // ---------- a column ----------
  const BED = 208;   // how high the silica stands
  /* x: the middle, D: the desk. bands: [colour, how far down (0 to 1, more has left), half height, how strong]. drop: the colour of what drips out, or null */
  function column(c, x, D, bands, drop, time) {
    const top = D - 322, bed = D - 74 - BED, end = D - 74, r = 21; line(c, [[x + 44, D], [x + 44, top + 6]], '#5b7480', 6); box(c, x - 26, D - 6, 82, 7, 2, '#5b7480'); [bed + 26, end - 26].forEach(y => { line(c, [[x + 44, y], [x + 22, y]], '#5b7480', 6); box(c, x - 26, y - 6, 52, 12, 4, '#3f5560'); });
    c.save(); c.beginPath(); c.roundRect(x - r, top, 2 * r, end - top + 8, [3, 3, 14, 14]); c.fillStyle = 'rgba(226,241,244,.9)'; c.fill(); c.clip(); c.fillStyle = 'rgba(150,205,220,.6)'; c.fillRect(x - r, top + 18, 2 * r, bed - top - 18);
    c.fillStyle = '#fbfbf6'; c.fillRect(x - r, bed, 2 * r, BED); for (let i = 0; i < 150; i++) { const d = SPOT[i]; disc(c, x + d.u * r, bed + d.v * BED, 0.9, 'rgba(120,140,146,.35)'); }
    bands.forEach(([col, at, half, m]) => { const y = bed + at * BED; if (y - half > end) return; c.save(); c.beginPath(); c.rect(x - r, bed, 2 * r, BED); c.clip(); c.fillStyle = lin(c, 0, y - half, 0, y + half, [rgba(col, 0), rgba(col, m), rgba(col, 0)]); c.fillRect(x - r, y - half, 2 * r, 2 * half); c.restore(); });
    [bed - 8, end].forEach(y => { c.fillStyle = '#d9b980'; c.fillRect(x - r, y, 2 * r, 8); }); c.fillStyle = lin(c, x - r, 0, x + r, 0, ['rgba(4,26,34,.2)', 'rgba(255,255,255,.2)', 'rgba(4,26,34,.16)']); c.fillRect(x - r, top, 2 * r, end - top + 8); c.restore();
    c.strokeStyle = '#7f9fa9'; c.lineWidth = 3; c.beginPath(); c.roundRect(x - r, top, 2 * r, end - top + 8, [3, 3, 14, 14]); c.stroke();
    box(c, x - 4, end + 8, 8, 22, 1, '#c3dbe2'); box(c, x - 14, end + 14, 28, 7, 3, '#c4126a'); if (drop) for (let i = 0; i < 2; i++) oval(c, x, end + 34 + ((time * 50 + i * 14) % 26), 2.2, 3.6, drop);
  }

  // ---------- what leaves the column first ----------
  const DYE = { 1: '#2f7fd0', 2: '#d2453a', 3: '#7b4bb0', own: '#1f8f6a', blank: '#8b979b' };   // only to tell the peaks apart: the real compounds have no colour
  function orderBench(c, g, s, time) {
    const wide = g.w > 500, D = g.desk, on = s.phase !== 'ready', x = wide ? 96 : 46, full = K.LONGEST, V = on ? full * Math.min(1, s.q / 0.94) : 0, all = s.run === 'X' ? K.inOrder(s.X).map((k, i) => [DYE[i + 1], K.volume(k, s.hold, K.wash(s))]) : [[s.run === 'blank' ? DYE.blank : DYE.own, K.comes(s)]];
    column(c, x, D, !on ? [['#5b6670', 0.03, 9, 0.8]] : all.map(([col, at]) => [col, V / at, 8 + 9 * Math.sqrt(V / at), 0.9]), s.phase === 'running' ? '#bfe0ea' : null, time);
    // the recorder: what the lamp at the tap sees, against the volume that has come out
    const a = wide ? 196 : 112, b = g.w - (wide ? 34 : 14), base = D - 118, high = 158, P = v => a + (b - a) * v / full; card(c, a - 14, base - high - 24, b - a + 26, high + 54); label(c, s.run === 'X' ? 'X' : s.run === 'blank' ? 'Rf = 1' : K.FORMULA[s.run], (a + b) / 2, base - high - 24, 180);
    for (let v = 0; v <= full; v += 2) line(c, [[P(v), base], [P(v), base + (v % 10 ? 4 : v % 50 ? 8 : 11)]], '#3a2a08', v % 10 ? 0.6 : 1.2); for (let v = 0; v <= full; v += wide ? 10 : 30) text(c, String(v), P(v), base + 19, 12, '#3a2a08'); line(c, [[a, base], [b, base]], '#3a2a08', 1.6); text(c, 'mL', b - 10, base - 12, 13, '#3a2a08');
    if (on) all.forEach(([col, at]) => { const w = at / Math.sqrt(K.PLATES), one = v => base - (high - 20) * Math.min(1, 21 / at) * Math.exp(-Math.pow((v - at) / w, 2) / 2), pts = [], from = Math.max(0, at - 4 * w), to = Math.min(V, at + 4 * w); if (to <= from) return; for (let v = from; v <= to + 0.01; v += (to - from) / 60) pts.push([P(v), one(v)]); poly(c, [[P(from), base], ...pts, [P(to), base]], rgba(col, 0.25)); line(c, pts, col, 2.4); });
    if (on && s.phase === 'running') line(c, [[P(V), base - high + 4], [P(V), base]], 'rgba(196,18,106,.5)', 1.4);
    // a closer look at the scale under the peak that is read
    const W = wide ? 250 : 236, cx = (a + b) / 2, cy = D - 40, at = s.phase === 'done' ? K.comes(s) : null; card(c, cx - W / 2, cy - 27, W, 56); if (at == null) return; c.save(); c.beginPath(); c.rect(cx - W / 2, cy - 27, W, 56); c.clip(); box(c, cx - W / 2, cy - 5, W, 40, 0, '#f4d98c');
    const z = v => cx + (v - at) * 13; for (let v = Math.max(0, Math.floor(at - 11)); v <= at + 11; v++) { line(c, [[z(v), cy - 5], [z(v), cy - 5 + (v % 10 ? (v % 5 ? 8 : 12) : 16)]], '#3a2a08', 1.6); if (v % 5 === 0) text(c, String(v), z(v), cy + 19, 15, '#3a2a08'); } line(c, [[cx, cy - 27], [cx, cy + 29]], '#c4126a', 2); c.restore();
    c.save(); c.setLineDash && c.setLineDash([5, 4]); line(c, [[P(at), base - high + 4], [P(at), base]], '#c4126a', 1.6); c.restore();
  }

  // ---------- ten tubes ----------
  const IRON = ['#e2b400', '#d9541e'];   // ferrocene is yellow, acetylferrocene orange
  function tubesBench(c, g, s, time) {
    const wide = g.w > 500, D = g.desk, on = s.phase !== 'ready', x = wide ? 100 : 46, V = on ? 100 * Math.min(1, s.q / 0.94) : 0, vol = [s.hold / K.PAIR[0], s.hold / K.PAIR[1]]; column(c, x, D, !on ? [['#c98a1a', 0.03, 9, 0.95]] : vol.map((at, i) => [IRON[i], V / at, 9 + 13 * Math.sqrt(V / at), 0.9]), s.phase === 'running' ? '#e2c46a' : null, time);
    const a = wide ? 200 : 106, w = (g.w - a - (wide ? 40 : 10)) / 10, T = i => a + w * (i + 0.5), top = D - 306, h = 104, r = Math.min(10, w / 2 - 3);
    box(c, a - 4, top + h - 2, w * 10 + 8, 16, 3, '#a0642a'); K.TUBES.forEach((t, i) => {
      const full = Math.max(0, Math.min(1, V / 10 - i)), m = K.parts(s, t), sum = m[0] + m[1], X = T(i); if (full) { c.save(); c.beginPath(); c.roundRect(X - r, top, 2 * r, h, [2, 2, r, r]); c.clip(); c.fillStyle = 'rgba(190,222,230,.55)'; c.fillRect(X - r, top + h - 70 * full, 2 * r, 70); if (sum > 0.3) { c.fillStyle = rgba(mix(IRON[0], IRON[1], m[1] / sum), Math.min(0.92, 0.12 + 0.13 * Math.sqrt(sum))); c.fillRect(X - r, top + h - 70 * full, 2 * r, 70); } c.restore(); }
      c.strokeStyle = t === s.tube ? '#c4126a' : '#7f9fa9'; c.lineWidth = t === s.tube ? 3 : 2; c.beginPath(); c.roundRect(X - r, top, 2 * r, h, [2, 2, r, r]); c.stroke(); text(c, String(t), X, top + h + 26, 14, t === s.tube ? '#c4126a' : '#10282f');
    }); box(c, a - 4, top + 34, w * 10 + 8, 9, 3, 'rgba(196,132,63,.92)');
    const y = D - 8, H = 132, done = s.phase === 'done';
    if (s.look === 'weigh') {
      const cx = (a + g.w - 12) / 2; oval(c, cx + 3, y, 92, 7, 'rgba(0,0,0,.25)'); box(c, cx - 88, y - 58, 176, 56, 9, lin(c, 0, y - 58, 0, y, ['#f4f7f7', '#b9c7cb'])); box(c, cx - 62, y - 48, 124, 34, 4, '#12343c'); text(c, done ? K.mass(s, s.tube).toFixed(1) + ' mg' : '- -', cx, y - 30.5, 21, '#8ff0c8'); box(c, cx - 46, y - 68, 92, 8, 3, '#8fa7b0');
      c.fillStyle = 'rgba(226,241,244,.95)'; c.beginPath(); c.moveTo(cx - 34, y - 92); c.quadraticCurveTo(cx - 26, y - 69, cx, y - 69); c.quadraticCurveTo(cx + 26, y - 69, cx + 34, y - 92); c.closePath(); c.fill(); if (done) { const m = K.parts(s, s.tube), sum = m[0] + m[1]; if (sum > 0.3) oval(c, cx, y - 73, Math.min(24, 5 + sum * 0.4), Math.min(7, 2 + sum * 0.12), mix(IRON[0], IRON[1], m[1] / sum)); } c.strokeStyle = '#7f9fa9'; c.lineWidth = 2; c.stroke(); return;
    }
    // one plate with a spot from every tube
    const Y = rf => y - 22 - rf * (H - 34); box(c, a - 4, y - H, w * 10 + 8, H, 2, '#fdfdf8'); c.strokeStyle = '#8b979b'; c.lineWidth = 1.2; c.strokeRect(a - 4, y - H, w * 10 + 8, H); line(c, [[a - 4, Y(0)], [a + w * 10 + 4, Y(0)]], '#4b5558', 1.2); if (done) line(c, [[a - 4, Y(1)], [a + w * 10 + 4, Y(1)]], '#5f98a6', 1.2);
    K.TUBES.forEach((t, i) => { const X = T(i), now = t === s.tube; if (now) { c.fillStyle = 'rgba(196,18,106,.12)'; c.fillRect(X - w / 2, y - H, w, H); } text(c, String(t), X, y - 10, 12, now ? '#c4126a' : '#10282f'); if (!done) return; K.parts(s, t).forEach((m, k) => { if (m >= K.FEW) oval(c, X, Y(K.PAIR[k]), Math.min(w * 0.42, 5.5 + m * 0.06), 5 + Math.min(2, m * 0.03), rgba(IRON[k], 0.62 + Math.min(0.36, m * 0.02))); }); });
  }

  const SCENES = { tablet: plateBench, solvent: plateBench, order: orderBench, tubes: tubesBench, watch: plateBench };
  const api = { TALL, WIDE, LANES, laneTag, room, pill, bench: (c, g, s, time) => SCENES[s.kind](c, g, s, time) };
  root.ColumnsDraw = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
