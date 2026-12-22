/* Resonance tube pictures: the room, the tube with its water and rings, the fork or loudspeaker, the loudness meter and the
   magnifier. Knows nothing about controls. Sizes are in scene units: 390 x 524 on a phone and 650 x 470 on a wide screen.
   The tube is drawn wider than life. Heights are to scale. */
(function (root) {
  const E = root.SoundPracticals, TAU = Math.PI * 2;
  const NUM = '"OL Barlow", "Segoe UI", Roboto, sans-serif', SANS = '-apple-system, "Segoe UI", Roboto, "Noto Sans", sans-serif';
  const TALL = { w: 390, h: 524, px: 3.15, mouth: [204, 88], desk: 462, res: 318, lens: [68, 232], r: 54, cm: 40, meter: [68, 374], warm: [372, 118] };
  const WIDE = { w: 650, h: 470, px: 2.8, mouth: [322, 82], desk: 412, res: 440, lens: [114, 178], r: 84, cm: 62, meter: [570, 330], warm: [570, 74] };
  const DEEP = 112;   // cm from the mouth to the stopper
  const A_COL = '#ffc94a', B_COL = '#ff5fa2';   // the two rings; the water shares its colour with its magnifier
  const WATER = '#5fc6de';

  // ---------- brush helpers ----------
  function lin(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; }
  function box(c, x, y, w, h, r, fill) { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
  function disc(c, x, y, r, fill) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function line(c, pts, color, width) { c.strokeStyle = color; c.lineWidth = width; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.stroke(); }
  function poly(c, pts, fill) { c.fillStyle = fill; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.closePath(); c.fill(); }
  function text(c, s, x, y, size, color, align, font) { c.font = '600 ' + size + 'px ' + (font || NUM); c.fillStyle = color; c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); }

  const STEEL = ['#5c7078', '#eef5f6', '#93a6ad', '#41535a'], BRASS = ['#7a5208', '#ffe9a6', '#d3a02c', '#6d4a08'];
  const half = d => 5 + d * 3;   // half the width of the tube as drawn
  const yOf = (g, cm) => g.mouth[1] + cm * g.px;

  // ---------- room, stand and scale: painted once ----------
  function room(c, g, s) {
    const [x, y] = g.mouth, D = g.desk, w = g.w;
    c.clearRect(0, 0, w, g.h);
    c.fillStyle = lin(c, 0, 0, 0, D, ['#0a3b47', '#0f5563', '#0b4450']); c.fillRect(0, 0, w, D);
    // a wall of pierced stone, as in an old music hall: every opening is an eight-pointed star
    c.save(); c.beginPath(); c.rect(0, 0, w, D); c.clip();
    c.strokeStyle = 'rgba(140,220,225,.13)'; c.lineWidth = 1.2;
    for (let q = 0; q * 44 < w + 44; q++) for (let v = 0; v * 44 < D + 44; v++) { c.beginPath(); for (let k = 0; k <= 16; k++) { const a = k * TAU / 16, r = k % 2 ? 10 : 19; c.lineTo(q * 44 + r * Math.cos(a), v * 44 + r * Math.sin(a)); } c.stroke(); c.strokeRect(q * 44 + 17, v * 44 + 17, 10, 10); }
    const glow = c.createRadialGradient(x, D * 0.36, 10, x, D * 0.36, D * 0.75); glow.addColorStop(0, 'rgba(255,226,150,.34)'); glow.addColorStop(1, 'rgba(255,226,150,0)'); c.fillStyle = glow; c.fillRect(0, 0, w, D);
    c.fillStyle = lin(c, 0, D - 30, 0, D, ['rgba(3,22,28,0)', 'rgba(3,22,28,.45)']); c.fillRect(0, D - 30, w, 30);
    c.restore();
    // desk
    c.fillStyle = lin(c, 0, D, 0, g.h, ['#a05c2f', '#7a411f', '#542a12']); c.fillRect(0, D, w, g.h - D);
    c.strokeStyle = 'rgba(30,10,0,.22)'; c.lineWidth = 1;
    for (let q = D + 9; q < g.h; q += 8) { c.beginPath(); c.moveTo(0, q); for (let p = 0; p <= w; p += 65) c.quadraticCurveTo(p + 32, q + Math.sin(p * 0.02 + q) * 3, p + 65, q + Math.sin(p * 0.013 + q * 2) * 2); c.stroke(); }
    c.fillStyle = '#c98a55'; c.fillRect(0, D, w, 3); c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(0, D + 3, w, 3);
    // back board, foot, and the rail that carries the reservoir
    c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(x - 32, y - 10, 90, D - y + 10);
    box(c, x - 38, y - 14, 90, D - y + 18, 4, lin(c, x - 38, 0, x + 52, 0, ['#7a411f', '#b26c3a', '#a05c2f', '#6b3718']));
    box(c, x - 62, D - 6, 138, 16, 4, lin(c, 0, D - 6, 0, D + 10, ['#8a4c24', '#4b2410']));
    box(c, g.res + 27, y - 26, 6, D - y + 26, 2, lin(c, g.res + 27, 0, g.res + 33, 0, STEEL)); box(c, g.res + 4, D - 4, 52, 10, 3, lin(c, 0, D - 4, 0, D + 6, ['#5d7079', '#26343a']));
    // thermometer on the wall
    const [tx, ty] = g.warm, H = 108, at = t => ty + H - 12 - (t + 5) / 55 * (H - 20);
    box(c, tx - 13, ty - 6, 26, H + 24, 6, '#f6f3ea'); box(c, tx - 2.5, ty, 5, H, 2.5, '#dbe6e6'); disc(c, tx, ty + H + 5, 6.5, '#c4126a'); c.fillStyle = '#c4126a'; c.fillRect(tx - 1.4, at(s.t), 2.8, ty + H + 4 - at(s.t));
    for (let t = 0; t <= 45; t += 5) line(c, [[tx + 4, at(t)], [tx + (t % 10 ? 7 : 10), at(t)]], '#10282f', 0.8);
    [0, 20, 40].forEach(t => text(c, String(t), tx - 4, at(t), 6.5, '#10282f', 'right'));
  }

  // ---------- the scale, the tube, the water ----------
  function scale(c, g, s) {
    const x = g.mouth[0] + 26, y = yOf(g, s.shift), len = 110 * g.px;
    box(c, x, y - 4, 22, len + 6, 2, lin(c, x, 0, x + 22, 0, ['#fff9e4', '#fff0c4', '#ecd596']));
    for (let k = 0; k <= 110; k++) { const v = y + k * g.px, big = k % 10 === 0; if (big || k % 2 === 0) line(c, [[x, v], [x + (big ? 7 : 3.4), v]], '#10282f', big ? 1.1 : 0.45); if (big) text(c, String(k), x + 20.5, v + (k ? 0 : 1.5), 7.6, '#10282f', 'right'); }
  }
  function water(c, x, y, w, h) {   // water in glass, with its curved surface
    c.fillStyle = lin(c, x - w, 0, x + w, 0, ['#2f8ea8', '#8fe0ee', WATER, '#1f7390']); c.beginPath(); c.moveTo(x - w, y - 2.4); c.quadraticCurveTo(x, y + 2.4, x + w, y - 2.4); c.lineTo(x + w, y + h); c.lineTo(x - w, y + h); c.closePath(); c.fill();
    c.strokeStyle = '#e9fbff'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x - w, y - 2.4); c.quadraticCurveTo(x, y + 2.4, x + w, y - 2.4); c.stroke();
  }
  /* view.wave: null, or { a: 0 to 1 how far the air moves, kq: wave number per cm, phase, extra: cm above the mouth, air: true for
     movement and false for pressure } */
  function tube(c, g, s, { grip, wave }) {
    const [x, y] = g.mouth, w = half(s.d), top = yOf(g, s.level), foot = yOf(g, DEEP), rx = g.res;
    // hose from the reservoir to the stopper
    c.lineCap = 'round'; [['#5e1f12', 9], ['#b8452c', 6.4], ['rgba(255,190,160,.5)', 1.6]].forEach(([col, width]) => { c.strokeStyle = col; c.lineWidth = width; c.beginPath(); c.moveTo(x, foot + 6); c.bezierCurveTo(x, foot + 30, rx - 34, g.desk + 34, rx, Math.max(top + 62, g.desk - 40)); c.lineTo(rx, top + 34); c.stroke(); }); c.lineCap = 'butt';
    // tube
    c.fillStyle = 'rgba(6,34,42,.62)'; c.fillRect(x - w, y, 2 * w, foot - y);
    if (wave) inside(c, g, s, wave, w);
    water(c, x, top, w, foot - top);
    box(c, x - w - 2, foot - 2, 2 * w + 4, 12, 3, '#2a1a12');
    [[x - w - 2.5, '#d9f3f7'], [x + w, '#9fcbd4']].forEach(([q, col]) => { c.globalAlpha = 0.85; c.fillStyle = col; c.fillRect(q, y - 1, 2.5, foot - y + 1); c.globalAlpha = 1; });
    c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(x - w * 0.62, y + 4, Math.max(1.5, w * 0.16), foot - y - 14);
    c.strokeStyle = '#e9fbff'; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y, w + 1.5, 3.4, 0, 0, TAU); c.stroke();
    s.marks.forEach((m, n) => { if (m == null) return; const v = yOf(g, m), col = n ? B_COL : A_COL; box(c, x - w - 5, v - 2, 2 * w + 10, 4, 2, col); box(c, x - w - 23, v - 8, 16, 16, 8, col); text(c, String(n + 1), x - w - 15, v + 0.5, 11, '#083f4b'); });
    // reservoir, its surface level with the water in the tube
    const y0 = top - 26;
    box(c, rx + 16, top - 6, 22, 9, 3, lin(c, 0, top - 6, 0, top + 3, BRASS));
    c.fillStyle = 'rgba(6,34,42,.45)'; c.beginPath(); c.roundRect(rx - 22, y0, 44, 58, [3, 3, 14, 14]); c.fill();
    c.save(); c.beginPath(); c.roundRect(rx - 21, y0, 42, 57, [3, 3, 13, 13]); c.clip(); water(c, rx, top, 21, 40); c.restore();
    c.strokeStyle = '#d9f3f7'; c.lineWidth = 2; c.beginPath(); c.roundRect(rx - 22, y0, 44, 58, [3, 3, 14, 14]); c.stroke(); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(rx - 16, y0 + 6, 4, 38);
    if (grip) [-1, 1].forEach(q => { const v = q < 0 ? y0 - 9 : y0 + 67; poly(c, [[rx, v + q * 8], [rx - 8, v - q * 2], [rx + 8, v - q * 2]], WATER); });
  }
  function inside(c, g, s, { a, kq, phase, extra, air }, w) {
    const [x, y] = g.mouth, from = -extra, now = Math.cos(phase), shape = q => (air ? Math.sin(kq * (s.level - q)) : Math.cos(kq * (s.level - q)));
    c.save(); c.beginPath(); c.rect(x - w, yOf(g, from) - 1, 2 * w, yOf(g, s.level) - yOf(g, from) + 1); c.clip();
    if (air) for (let q = from; q < s.level + 1; q += 1.5) for (let j = -2; j <= 2; j++) { const v = q + (j % 2 ? 0.75 : 0); if (v > s.level) continue; disc(c, x + j * w * 0.38, yOf(g, v) + shape(v) * a * now * 6, 1.15, 'rgba(255,240,200,.85)'); }
    else for (let q = from; q < s.level; q += 0.5) { const p = shape(q) * a * now; c.fillStyle = p > 0 ? 'rgba(255,95,162,' + (p * 0.85).toFixed(3) + ')' : 'rgba(110,190,255,' + (-p * 0.85).toFixed(3) + ')'; c.fillRect(x - w, yOf(g, q), 2 * w, 0.5 * g.px + 0.5); }
    [-1, 1].forEach(e => { const pts = []; for (let q = from; q <= s.level; q += 0.5) pts.push([x + e * shape(q) * a * w * 0.92, yOf(g, q)]); if (pts.length > 1) line(c, pts, air ? B_COL : '#fffaf0', 1.7); });
    c.restore();
  }

  // ---------- what makes the sound ----------
  // ring: how strongly it sounds, 0 to 1;  loud: 0 to 1 for the rings of sound;  time in seconds
  function source(c, g, s, { ring, loud, time }) {
    const [x, y] = g.mouth, yy = y - 20;
    if (ring > 0.01) for (let k = 0; k < 4; k++) { const q = (time * 0.7 + k / 4) % 1, r = 16 + q * 62; c.strokeStyle = 'rgba(255,225,140,' + ((1 - q) * loud * 0.75).toFixed(3) + ')'; c.lineWidth = 1 + 2 * loud; [-0.55, Math.PI - 0.55].forEach(a => { c.beginPath(); c.arc(x, y - 8, r + 10, a, a + 1.1); c.stroke(); }); }
    if (s.source === 'speaker') {
      box(c, x - 3, 0, 6, y - 66, 0, lin(c, x - 3, 0, x + 3, 0, STEEL));
      box(c, x - 41, y - 73, 82, 44, 8, 'rgba(0,0,0,.3)'); box(c, x - 41, y - 76, 82, 44, 8, lin(c, 0, y - 76, 0, y - 32, ['#3b4f58', '#1c2a30']));
      box(c, x - 34, y - 70, 68, 24, 4, '#c9dcae'); text(c, s.f + ' Hz', x, y - 57.5, 19, '#1c2a12');
      const e = ring > 0.01 ? Math.sin(time * 60) * 1.2 : 0; poly(c, [[x - 13, y - 32], [x + 13, y - 32], [x + 24, y - 16], [x - 24, y - 16]], lin(c, x - 24, 0, x + 24, 0, STEEL)); c.fillStyle = '#10282f'; c.beginPath(); c.ellipse(x, y - 16 + e, 23, 4, 0, 0, TAU); c.fill(); disc(c, x, y - 15.5 + e, 3.6, '#c4126a');
      return;
    }
    const len = 84 * Math.sqrt(256 / s.f), tip = x + 15, root = tip - len, shake = ring > 0.01 ? 2.6 * ring : 0;
    box(c, root - 29, 0, 6, yy + 4, 0, lin(c, root - 29, 0, root - 23, 0, STEEL)); box(c, root - 36, yy - 7, 20, 14, 3, lin(c, 0, yy - 7, 0, yy + 7, BRASS));
    box(c, root - 44, yy - 2.6, 48, 5.2, 2.6, lin(c, 0, yy - 3, 0, yy + 3, STEEL));
    c.strokeStyle = lin(c, 0, yy - 12, 0, yy + 12, STEEL); c.lineWidth = 5; c.beginPath(); c.arc(root + 7, yy, 7.5, Math.PI / 2, Math.PI * 1.5); c.stroke();
    (shake ? [-1, -0.5, 0, 0.5, 1] : [0]).forEach(q => { c.globalAlpha = shake ? 0.36 : 1; [-1, 1].forEach(e => { const v = yy + e * 7.5, z = v + e * q * shake; c.fillStyle = lin(c, 0, v - 3, 0, v + 3, STEEL); c.beginPath(); c.moveTo(root + 7, v - 2.5); c.quadraticCurveTo(root + len * 0.6, v - 2.5, tip, z - 2.5); c.lineTo(tip, z + 2.5); c.quadraticCurveTo(root + len * 0.6, v + 2.5, root + 7, v + 2.5); c.fill(); }); }); c.globalAlpha = 1;
    const tag = s.unknown ? '?' : s.f + ' Hz'; c.font = '600 12px ' + NUM; const tw = c.measureText(tag).width + 12;
    box(c, root - 8, yy - 33, tw, 17, 8.5, '#f6f3ea'); text(c, tag, root - 8 + tw / 2, yy - 24, 12, '#10282f');
  }
  // Where to tap the fork: centre x, y and size
  const forkSpot = g => [g.mouth[0] - 16, g.mouth[1] - 24, 118, 52];

  // ---------- loudness meter ----------
  function meter(c, g, dB, name) {
    const [x, y] = g.meter, a = v => Math.PI * (1.14 + 0.72 * (Math.max(20, Math.min(90, v)) - 20) / 70), R = 50, cy = y + 16;
    box(c, x - 57, y - 45, 118, 104, 12, 'rgba(0,0,0,.3)'); box(c, x - 60, y - 49, 120, 104, 12, '#f6f3ea'); box(c, x - 60, y + 49, 120, 6, 3, '#d9d2bd');
    box(c, x - 54, y - 43, 108, 58, 7, '#fffdf4');
    c.save(); c.beginPath(); c.rect(x - 54, y - 43, 108, 58); c.clip();
    c.lineWidth = 5; [[20, 60, '#8fc7b0'], [60, 80, A_COL], [80, 90, B_COL]].forEach(([p, q, col]) => { c.strokeStyle = col; c.beginPath(); c.arc(x, cy, R, a(p), a(q)); c.stroke(); });
    for (let v = 20; v <= 90; v += 5) { const q = a(v), r = v % 10 ? 43 : 40; line(c, [[x + 47 * Math.cos(q), cy + 47 * Math.sin(q)], [x + r * Math.cos(q), cy + r * Math.sin(q)]], '#10282f', v % 10 ? 0.8 : 1.4); if (v % 20 === 0) text(c, String(v), x + 32 * Math.cos(q), cy + 32 * Math.sin(q), 9.5, '#10282f'); }
    const q = a(dB); line(c, [[x, cy], [x + 48 * Math.cos(q), cy + 48 * Math.sin(q)]], '#c4126a', 2); disc(c, x, cy, 6, '#10282f'); c.restore();
    box(c, x - 54, y + 20, 58, 25, 5, '#c9dcae'); text(c, dB.toFixed(1), x - 25, y + 33.5, 19, '#1c2a12'); text(c, 'dB', x + 17, y + 33.5, 13, '#4b4a3d');
    disc(c, x + 42, y + 33, 9, '#33474f'); [[0, 0], [-3.6, 0], [3.6, 0], [0, -3.6], [0, 3.6]].forEach(p => disc(c, x + 42 + p[0], y + 33 + p[1], 1.2, '#a9b8bc'));
    c.font = '600 12px ' + SANS; const w = Math.min(122, c.measureText(name).width + 16); box(c, x - w / 2, y + 47, w, 19, 9.5, WATER); c.fillStyle = '#083f4b'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(name, x, y + 57, w - 8);
  }

  // ---------- magnifier: the water, or the mouth of the tube, against the scale ----------
  function lens(c, g, s, name, atMouth) {
    const [x, y] = g.lens, r = g.r, u = g.cm, focus = atMouth ? 0 : s.level, Y = cm => y + (cm - focus) * u, color = atMouth ? B_COL : WATER;
    disc(c, x + 3, y + 5, r + 4, 'rgba(0,0,0,.4)');
    c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = '#d3e4e6'; c.fill(); c.clip();
    const e = x - r * 0.06, wall = e - r * 0.1, rim = Math.max(y - 2 * r, Y(0));
    c.fillStyle = '#eef8f9'; c.fillRect(x - r, rim, wall - x + r, 3 * r);
    if (!atMouth) { const v = Y(s.level), b = r * 0.1; c.fillStyle = lin(c, x - r, 0, wall, 0, ['#8fe0ee', WATER, '#3a9db8']); c.beginPath(); c.moveTo(x - r * 1.5, v - b); c.quadraticCurveTo((x - r * 1.5 + wall) / 2, v + b, wall, v - b); c.lineTo(wall, y + r); c.lineTo(x - r * 1.5, y + r); c.closePath(); c.fill(); c.strokeStyle = '#1f7390'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x - r * 1.5, v - b); c.quadraticCurveTo((x - r * 1.5 + wall) / 2, v + b, wall, v - b); c.stroke(); }
    c.fillStyle = '#9fcbd4'; c.fillRect(wall, rim, r * 0.07, 3 * r); if (atMouth) line(c, [[x - r, y], [wall + r * 0.07, y]], '#5b98a5', 3);
    c.fillStyle = '#fff6d8'; c.fillRect(e, Math.max(y - 2 * r, Y(s.shift - 1)), 2 * r, 4 * r);
    for (let k = Math.max(0, Math.ceil((focus - s.shift - r / u) * 10 - 1e-6)); k <= (focus - s.shift + r / u) * 10 && k <= 1100; k++) {
      const v = Y(k / 10 + s.shift), big = k % 10 === 0;
      line(c, [[e, v], [e + r * (big ? 0.36 : k % 5 ? 0.17 : 0.27), v]], '#10282f', big ? 1.8 : 1);
      if (big) text(c, String(k / 10), e + r * 0.62, v, r * 0.28, '#10282f');
    }
    line(c, [[x - r, y], [e + r * 0.36, y]], '#c4126a', 1.4);
    c.restore();
    c.lineWidth = 6; c.strokeStyle = color; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke();
    c.lineWidth = 1.5; c.strokeStyle = 'rgba(255,255,255,.65)'; c.beginPath(); c.arc(x, y, r + 1.5, Math.PI * 1.05, Math.PI * 1.45); c.stroke();
    c.font = '600 12px ' + SANS; const w = Math.min(2 * r + 8, c.measureText(name).width + 16);
    box(c, x - w / 2, y + r - 9, w, 19, 9.5, color); c.fillStyle = '#083f4b'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(name, x, y + r + 1, w - 8);
  }

  // ---------- thermometer, as an SVG for the page ----------
  function thermometer(t) {
    const w = 344, u = 34, from = Math.floor(t) - 4 + (Math.round(t * 2) % 3) * 0.7, X = v => 20 + (v - from) * u, out = [];   // the reading is not always in the same place
    out.push(`<rect class="paper" x="6" y="8" width="${w - 12}" height="112" rx="12"/><rect x="-12" y="70" width="${w + 24}" height="18" rx="9" fill="#dbe6e6"/><rect x="-12" y="75" width="${(X(t) + 12).toFixed(1)}" height="8" fill="#c4126a"/>`);
    for (let k = Math.ceil((from - 0.2) * 2); X(k / 2) < w - 12; k++) { const x = X(k / 2).toFixed(1), whole = k % 2 === 0; out.push(`<path d="M${x} 68V${whole ? (k % 10 ? 50 : 42) : 58}" ${k % 10 ? '' : 'class="bold"'}/>`); if (k % 10 === 0) out.push(`<text x="${x}" y="32">${k / 2}</text>`); }
    return `<svg viewBox="0 0 ${w} 128" aria-hidden="true">${out.join('')}<text class="unit" x="${w - 30}" y="110">°C</text></svg>`;
  }

  const api = { TALL, WIDE, A_COL, B_COL, WATER, room, scale, tube, source, forkSpot, meter, lens, thermometer, yOf, text, line, disc };
  root.SoundDraw = api;
})(typeof window !== 'undefined' ? window : globalThis);
