/* Pictures of the eleven benches. Knows nothing about words: it is given what stands on the bench (b), how far the closer look has gone (b.q, 0 to 1) and whether it is going on (b.busy).
   Before the look, the picture of every specimen of a bench is the same, so it gives no name away. b.name: the letter of the specimen.
   Sizes are in scene units: 390 x 464 on a phone and 650 x 440 on a wide screen. Only letters, numbers, units and the short names of amino acids are written on the canvas. */
(function (root) {
  const K = root.DnaKernel || require('./kernel.js'), TAU = Math.PI * 2;
  const NUM = '"OL Barlow", "Segoe UI", Roboto, sans-serif', INK = '#10282f', RED = '#c4126a', BASE = { A: '#e0a010', T: '#d9542f', U: '#a8509c', G: '#2b7ea6', C: '#3a8f55' };
  const TALL = { w: 390, h: 464, desk: 412 }, WIDE = { w: 650, h: 440, desk: 390 }, big = g => g.w > 500;

  // ---------- brush helpers. A picture is a list of strokes [path, fill, stroke, width]; fill 'a>b' runs from a at the top to b at the bottom; a stroke can be a function (c) ----------
  function lin(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; }
  function draw(c, list, y0 = 0, y1 = 100) {
    c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
    list.forEach(s => { if (typeof s === 'function') { c.save(); s(c); c.restore(); return; } const p = new Path2D(s[0]); if (s[1]) { c.fillStyle = s[1].includes('>') ? lin(c, 0, y0, 0, y1, s[1].split('>')) : s[1]; c.fill(p); } if (s[2]) { c.strokeStyle = s[2]; c.lineWidth = s[3] || 1.6; c.stroke(p); } });
    c.restore();
  }
  function box(c, x, y, w, h, r, fill) { c.fillStyle = fill; c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); c.fill(); }
  function disc(c, x, y, r, fill) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function ring(c, x, y, r, col, width) { c.strokeStyle = col; c.lineWidth = width; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); }
  function line(c, pts, color, width) { c.strokeStyle = color; c.lineWidth = width; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.stroke(); }
  function text(c, s, x, y, size, color, align) { c.font = '600 ' + size + 'px ' + NUM; c.fillStyle = color; c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); }
  function label(c, s, x, y, size = 16) { if (!s) return; c.font = '600 ' + size + 'px ' + NUM; const w = c.measureText(s).width + 16; box(c, x - w / 2 + 1, y - size * 0.65, w, size * 1.44, 4, 'rgba(10,30,40,.3)'); box(c, x - w / 2, y - size * 0.76, w, size * 1.44, 4, '#fffdf2'); text(c, s, x, y, size, INK); }
  const at = (c, x, y, s, list) => { c.save(); c.translate(x, y); c.scale(s, s); draw(c, list); c.restore(); }, ease = q => q * q * (3 - 2 * q);
  const oval = (x, y, a, b) => `M${x - a} ${y}a${a} ${b} 0 1 0 ${2 * a} 0a${a} ${b} 0 1 0 ${-2 * a} 0z`, dot = (x, y, r) => oval(x, y, r, r), spray = (n, f) => Array.from({ length: n }, (_, i) => f(i)), dots = (list, r) => list.map(([x, y]) => dot(x, y, r)).join('');
  const put = (x, y, a, s, list) => c => { c.translate(x, y); c.rotate(a * Math.PI / 180); c.scale(s, s); draw(c, list); };
  const noise = i => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };   // always the same scatter

  // ---------- room: painted once ----------
  const helix = (n, w, h, col = ['#2b7ea6', '#d9542f']) => { const P = f => 'M' + spray(n * 12 + 1, i => `${(i * w / 12).toFixed(1)} ${(h * Math.sin(i * TAU / 24 + f)).toFixed(1)}`).join('L'); return [[spray(n * 4, i => { const x = (i + 0.5) * w / 4, y = h * Math.sin((i * 3 + 1.5) * TAU / 24); return `M${x} ${y}L${x} ${-y}`; }).join(''), null, '#9fb6bd', 1.8], [P(0), null, col[0], 3.4], [P(Math.PI), null, col[1], 3.4]]; };
  function room(c, g) {
    const { w, h, desk: D } = g; c.clearRect(0, 0, w, h);
    c.fillStyle = lin(c, 0, 0, 0, D, ['#e4f0f4', '#c3d8df']); c.fillRect(0, 0, w, D); draw(c, [[`M${w * 0.5} 0L${w} 0L${w} ${D * 0.6}L${w * 0.66} ${D}z`, 'rgba(255,255,255,.35)']]);
    const y = 54, X = i => w * [0.07, 0.25, 0.45, 0.66, 0.92][i];
    [['#7a3f98', '#5c2a78'], ['#c98a2c', '#8f5c12'], ['#d9577f', '#a8325a']].forEach(([a, b], i) => { const x = X(0) - 14 + i * 21; box(c, x, y - 28, 17, 28, 3, lin(c, 0, y - 28, 0, y, [a, b])); box(c, x + 4, y - 37, 9, 10, 2, '#33454f'); box(c, x + 2, y - 19, 13, 10, 1, 'rgba(255,253,242,.85)'); });
    [0, 1, 2, 3].forEach(i => { box(c, X(1) - 4, y - 8 - i * 9, 46, 8, 3, 'rgba(255,255,255,.85)'); box(c, X(1) - 1, y - 4 - i * 9, 40, 3, 1, ['#e8d49a', '#d9b0a0', '#e8d49a', '#c9dcb0'][i]); });
    c.save(); c.translate(X(2) + 12, y - 22); draw(c, helix(w > 500 ? 5 : 3, 20, 13)); c.restore();
    [['#2f6f9c', 8], ['#c4442e', 10], ['#e2b13c', 7], ['#2f8f5b', 9]].reduce((x, [col, t]) => { box(c, x, y - 34, t, 34, 1.5, col); box(c, x + 1.5, y - 28, t - 3, 3, 0, 'rgba(255,253,242,.8)'); return x + t + 1; }, X(3) + 24);
    draw(c, [[`M${X(4) - 6} ${y - 42}l12 0l0 14l14 24q2 4 -3 4l-34 0q-5 0 -3 -4l14 -24z`, 'rgba(255,255,255,.75)', '#7d98a4', 1.6], [`M${X(4) - 12} ${y - 16}l24 0l7 12q1 3 -2 3l-34 0q-3 0 -2 -3z`, '#8cc9b4']]);
    box(c, 0, y, w, 8, 0, lin(c, 0, y, 0, y + 8, ['#8fa6b0', '#5f7884'])); c.fillStyle = 'rgba(20,50,56,.14)'; c.fillRect(0, y + 8, w, 6);
    const m = 12, top = y + 20, tall = D - 8 - top; box(c, m + 4, top + 5, w - 2 * m, tall, 8, 'rgba(12,44,46,.24)'); box(c, m, top, w - 2 * m, tall, 8, lin(c, 0, top, 0, top + tall, ['#ffffff', '#eef4f5']));
    c.fillStyle = lin(c, 0, D, 0, h, ['#5b7f8c', '#3b5a66']); c.fillRect(0, D, w, h - D); c.fillStyle = '#a9c4cc'; c.fillRect(0, D, w, 2.5); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(0, D + 2.5, w, 3);
  }

  // ---------- the lens and the instruments ----------
  function look(c, x, y, r, from, back, picture) {
    if (from) { c.setLineDash([5, 5]); line(c, [[x, y], from], 'rgba(16,40,47,.45)', 2); c.setLineDash([]); disc(c, from[0], from[1], 4, RED); }
    disc(c, x + 3, y + 5, r + 5, 'rgba(12,44,46,.25)'); c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); c.fillStyle = back; c.fillRect(x - r, y - r, 2 * r, 2 * r); picture(); c.restore(); ring(c, x, y, r, '#0f5c6b', 6); ring(c, x, y, Math.max(0, r - 4), 'rgba(255,255,255,.7)', 1.6);
  }
  // A ruler in the lens with its zero at the left end of the thing. show(x0, u): draws that thing; u: how wide one mm is
  function measure(c, x, y, r, show) {
    const u = r * 1.56 / 32, x0 = x - 16 * u; show(x0, u); const top = y + r * 0.34; box(c, x - r, top, 2 * r, r, 0, '#ffe9a8'); line(c, [[x - r, top], [x + r, top]], '#a8852c', 1.4);
    for (let v = 0; v <= 34; v++) { const l = v % 10 === 0, f = v % 5 === 0; line(c, [[x0 + v * u, top], [x0 + v * u, top + (l ? 0.2 : f ? 0.16 : 0.1) * r]], INK, l ? 2 : 1.2); if (l) text(c, String(v), x0 + v * u, top + r * 0.28, r * 0.14, INK); }
    text(c, 'mm', x, top + r * 0.47, r * 0.13, INK);
  }
  function counter(c, x, y, r, n, unit) { box(c, x - r * 0.62, y - r * 0.2, r * 1.24, r * 0.52, 7, '#24343c'); box(c, x - r * 0.56, y - r * 0.14, r * 1.12, r * 0.4, 4, '#cfe0c4'); text(c, String(n), x, y + r * 0.07, r * 0.36, '#14251a'); if (unit) label(c, unit, x, y + r * 0.6, r * 0.17); }

  // ---------- pictures in the lens, in a box of 100 x 100: [ground, strokes]. One for each thing that can be seen; a specimen that would not look like it has its own: 'loose osci' ----------
  const PALE = '#eef6f2', FIELD = '#fbf8ee', CELL = '#d6ebb0>#a9cf7c', WALL = '#4f7a34', PINK = '#e8709c', PINKE = '#a02c5c', VIO = '#7a48ac', VIOE = '#4a2078', GREEN = '#6fbe4c>#2f8a3c', AGAR = '#f3e3b0', COL = '#fffbe8';
  const strand = (x, y, s = 1, col = '#2b7ea6') => put(x, y, 0, s, [['M0 0q5 -9 10 0t10 0t10 0t10 0', null, col, 2.2]]), nucleus = (x, y, r = 8) => [[dot(x, y, r), '#8fb4d9', '#2f5a8c', 2.2], [`M${x - r * 0.5} ${y}q${r * 0.25} ${-r * 0.7} ${r * 0.5} 0t${r * 0.5} 0`, null, '#2b4a7c', 1.8]];
  const tube = (list, x = 50) => [...list, [`M${x - 20} 6L${x - 20} 74a20 20 0 0 0 40 0L${x + 20} 6`, null, '#6f8d98', 3.4], [`M${x - 25} 6L${x + 25} 6`, null, '#6f8d98', 5], [`M${x - 13} 14L${x - 13} 70`, null, 'rgba(255,255,255,.7)', 4]], fill = (y, col, x = 50) => [`M${x - 18.5} ${y}L${x + 18.5} ${y}L${x + 18.5} 74a18.5 18.5 0 0 1 -37 0z`, col];
  const cloud = (x, y) => [[`M${x - 15} ${y}c4 -9 8 3 12 -4s6 -9 10 -2s6 4 9 -3M${x - 14} ${y + 6}c6 -6 9 4 14 -2s8 -4 14 1M${x - 9} ${y - 9}c3 -8 8 1 11 -5s6 -2 8 2M${x - 12} ${y + 2}c8 -3 12 6 24 -1M${x - 3} ${y - 14}c2 -6 5 0 6 -6`, null, '#8fa4ac', 3.6], [`M${x - 15} ${y}c4 -9 8 3 12 -4s6 -9 10 -2s6 4 9 -3M${x - 14} ${y + 6}c6 -6 9 4 14 -2s8 -4 14 1M${x - 9} ${y - 9}c3 -8 8 1 11 -5s6 -2 8 2M${x - 12} ${y + 2}c8 -3 12 6 24 -1M${x - 3} ${y - 14}c2 -6 5 0 6 -6`, null, '#fff', 2.2]];
  const scraps = ['M10 30l14 -6M70 16l16 6M14 74l10 10M76 72l14 -8M44 12l10 -4M40 90l14 2M30 52l8 -6M64 48l6 8', null, WALL, 4], leafcells = spray(4, i => [[2 + (i % 2) * 48, 2 + (i >> 1) * 48], i]).flatMap(([[x, y], i]) => [[`M${x} ${y}h46v46h-46z`, CELL, WALL, 4], [dots([[x + 12, y + 12], [x + 34, y + 10], [x + 36, y + 34]], 4), '#4f9c3c'], ...nucleus(x + 19 + i, y + 28)]);
  const rod = (x, y, a, s, f, e, l = 11) => put(x, y, a, s, [[`M${-l} -5h${2 * l}a5 5 0 0 1 0 10h${-2 * l}a5 5 0 0 1 0 -10z`, f, e, 1.8]]), ball = (x, y, r, f, e) => [dot(x, y, r), f, e, 1.8], cross = ['M24 24L76 76M76 24L24 76', null, '#b8322c', 7], comma = (x, y, a, s) => put(x, y, a, s, [['M-12 3Q0 -10 12 3', null, PINKE, 10], ['M-12 3Q0 -10 12 3', null, PINK, 7]]), screw = (x, y, a, s) => put(x, y, a, s, [['M-24 0q4 -11 8 0t8 0t8 0t8 0t8 0', null, PINKE, 6.4], ['M-24 0q4 -11 8 0t8 0t8 0t8 0t8 0', null, PINK, 3.8]]);
  const slipper = (s, more = []) => put(50, 50, -24, s, [[spray(22, i => { const a = i * TAU / 22; return `M${34 * Math.cos(a)} ${15 * Math.sin(a)}L${39 * Math.cos(a + 0.05)} ${19.5 * Math.sin(a + 0.05)}`; }).join(''), null, '#5c8a94', 1.4], ['M-34 2C-34 -12 -10 -17 10 -15C28 -13 36 -6 35 2C33 12 14 16 -8 15C-26 14 -34 10 -34 2z', '#dff0ee>#b4d4d0', '#3f6f78', 2.4], ['M-6 -14Q4 -4 -4 4', null, '#3f6f78', 2.4], ...more]);
  const virus = (x, y, r) => [[spray(12, i => { const a = i * TAU / 12; return `M${x + r * Math.cos(a)} ${y + r * Math.sin(a)}L${x + r * 1.32 * Math.cos(a)} ${y + r * 1.32 * Math.sin(a)}`; }).join(''), null, '#b0442c', r * 0.12], [spray(12, i => { const a = i * TAU / 12; return dot(x + r * 1.34 * Math.cos(a), y + r * 1.34 * Math.sin(a), r * 0.1); }).join(''), '#d9542f'], [dot(x, y, r), '#f7c9a8>#e09a78', '#8f3a20', 2.2], [`M${x - r * 0.55} ${y}q${r * 0.14} ${-r * 0.6} ${r * 0.28} 0t${r * 0.28} 0t${r * 0.28} 0t${r * 0.28} 0`, null, '#6b2c8a', r * 0.09]];
  const chainOf = n => spray(n, i => [[`M8 ${i}`]]), thread = (x, y, a, n, s = 1) => put(x, y, a, s, [...spray(n, i => [`M${i * 6 - n * 3} -8h6v16h-6z`, GREEN, '#1c5c2a', 1.4])]), yeast = (x, y, s, a = 0) => put(x, y, a, s, [[oval(13, -13, 6, 7), '#f3e3b8>#d9bc7c', '#8a6a2c', 1.8], [oval(0, 0, 12, 14), '#f3e3b8>#d9bc7c', '#8a6a2c', 1.8]]);
  const moulds = [['M-4 88C20 80 40 92 104 84M-4 70C30 76 60 62 104 70M30 84L28 34M66 72L70 28M50 84L52 58', null, '#8a949c', 4.4], ['M-4 88C20 80 40 92 104 84M-4 70C30 76 60 62 104 70M30 84L28 34M66 72L70 28M50 84L52 58', null, '#f4f6f6', 2.4], [dot(28, 27, 10) + dot(70, 20, 10) + dot(52, 52, 7), '#3f474c', '#1c2226', 2]];
  const sun = [[spray(8, i => `M${82 + 11 * Math.cos(i * TAU / 8)} ${18 + 11 * Math.sin(i * TAU / 8)}l${6 * Math.cos(i * TAU / 8)} ${6 * Math.sin(i * TAU / 8)}`).join(''), null, '#e0a010', 3], [dot(82, 18, 8), '#ffd84a', '#e0a010', 2]], jar = (spoiled, open) => [['M20 22h60v60q0 8 -8 8h-44q-8 0 -8 -8z', 'rgba(255,255,255,.6)', '#6f8d98', 3], ['M22 38h56v43q0 7 -7 7h-42q-7 0 -7 -7z', spoiled ? '#b8a878>#8f8458' : '#f2dc9c>#e4bc5c'], ...(spoiled ? [[dots([[34, 58], [48, 70], [62, 56], [56, 80], [40, 78], [68, 74]], 3), 'rgba(255,255,255,.65)', '#7a7048', 1], ['M22 38q7 -9 14 -2q8 -9 14 0q7 -8 13 0q8 -7 15 2l0 5l-56 0z', '#e8efe4', '#7a8c74', 1.6], [dots([[32, 37], [52, 36], [70, 37]], 3.4), '#5c8a64']] : [[oval(36, 72, 8, 6) + oval(60, 76, 8, 6) + oval(50, 60, 8, 6), '#e0703c', '#a84820', 1.6]]), ...(open ? [] : [['M16 22h68', null, '#6f8d98', 7]])];
  const wet = jar(false), dry = [wet[0], ...[[34, 82, 4], [52, 83, -5], [68, 81, 8], [42, 73, -10], [60, 72, 6], [35, 65, 12], [52, 62, -4], [67, 63, -14]].map(([x, y, a]) => put(x, y, a, 1, [['M-10 0q3 -6 9 -4q8 -3 11 3q-3 6 -10 4q-7 2 -10 -3z', '#b8663c', '#7a3a1c', 1.6], ['M-5 0q4 -2 9 0', null, '#7a3a1c', 1]])), wet[wet.length - 1]];   // dried food lies dry and shrivelled in its jar
  const microbe = (x, y, s, plump) => put(x, y, 0, s, plump ? [[oval(0, 0, 15, 9), '#a8d4e8', '#2f6f8c', 2.2], ['M-7 0q3.5 -6 7 0t7 0', null, '#2b4a7c', 1.8]] : [[oval(0, 0, 15, 9), null, '#2f6f8c', 1.8], ['M-9 -1C-7 -6 -2 -2 1 -5C5 -6 9 -2 7 2C4 6 -1 2 -4 5C-8 5 -10 2 -9 -1z', '#a8d4e8', '#2f6f8c', 1.8]]), drop = (x, y, s) => put(x, y, 0, s, [['M0 -9C5 -2 7 1 7 4A7 7 0 0 1 -7 4C-7 1 -5 -2 0 -9z', '#7cc0e4', '#2f7ca8', 1.6]]), grains = [spray(14, i => `M${8 + noise(i) * 84} ${12 + noise(i + 40) * 76}h5v5h-5z`).join(''), '#fff', '#8a9aa0', 1.4];
  const PH = ['#d9342c', '#ee7a2c', '#f2c83c', '#8cc152', '#3a8f55', '#2b6ea6'], hot = [['M84 20a5 5 0 0 1 10 0v44a9 9 0 1 1 -10 0z', '#fff', '#6f8d98', 2], ['M89 34v36', null, '#d23c2c', 4], [dot(89, 71, 6), '#d23c2c']], strip = i => [put(9, 12, 0, 0.76, [['M30 4h22v92h-22z', '#fffdf2', '#8a9aa0', 2], ['M31 60h20v35h-20z', PH[i]], ...PH.map((x, k) => [`M72 ${2 + k * 16}h16v13h-16z`, x, k === i ? INK : null, 3]), [`M68 ${8.5 + i * 16}l-12 0`, null, INK, 2.6], c => PH.forEach((x, k) => text(c, String(2 * k + 1), 98, 9 + k * 16, 12, INK))])];
  const FIELDS = {   // what the microscope shows of the stained bacteria
    staph: [...[[26, 30], [70, 62], [34, 78]].flatMap(([x, y], j) => spray(9, i => ball(x + (i % 3) * 8 - 8 + (i > 5 ? 3 : 0), y + Math.floor(i / 3) * 7.6 - 8 + (i % 2) * 2, 4.8, VIO, VIOE)).slice(j)), ball(82, 22, 4.8, VIO, VIOE)],
    strep: [[8, 24, 0.35], [18, 56, -0.2], [40, 86, 0.15]].flatMap(([x, y, a], j) => spray(8, i => ball(x + i * 8.6, y + 6 * Math.sin(i * 0.8 + j) + i * 8.6 * a * 0.4, 4.6, VIO, VIOE))),
    bacil: [[14, 26, 12], [38, 31, 12], [62, 36, 12], [86, 41, 12], [18, 74, -10], [43, 70, -10], [68, 66, -10]].map(([x, y, a]) => rod(x, y, a, 0.95, VIO, VIOE, 7.5)),
    coli: [[20, 22, 30], [62, 18, -20], [40, 48, 70], [80, 50, 10], [18, 72, -40], [56, 80, 24], [86, 82, 80]].map(([x, y, a]) => rod(x, y, a, 0.9, PINK, PINKE, 7)),
    neiss: [[22, 24, 20], [66, 20, -30], [44, 50, 80], [80, 56, 10], [22, 76, -20], [62, 82, 40]].map(([x, y, a]) => put(x, y, a, 1, [[oval(-5, 0, 4.4, 5.8), PINK, PINKE, 1.8], [oval(5, 0, 4.4, 5.8), PINK, PINKE, 1.8]])),
    vibrio: [[22, 24, 20], [66, 20, 200], [42, 50, 100], [80, 56, 10], [22, 78, 300], [62, 82, 150]].map(([x, y, a]) => comma(x, y, a, 0.8)), spir: [[34, 24, 14], [66, 52, -30], [32, 78, 6]].map(([x, y, a]) => screw(x, y, a, 1))
  };
  const ONE = { round: f => [ball(50, 50, 24, f, INK)], rod: f => [rod(50, 50, -20, 2.3, f, INK, 11)], comma: () => [comma(50, 52, -10, 2.4)], spiral: () => [screw(50, 50, -8, 1.8)] }, layer = (y, h, col, e) => [`M0 ${y}h100v${h}h-100z`, col, e, 1.8], oily = y => [[`M0 ${y}h100v10h-100z`, '#f7dc8c'], [spray(13, i => dot(4 + i * 8, y, 2.6) + dot(4 + i * 8, y + 10, 2.6)).join(''), '#c98a2c']], net = (y, n) => spray(n, j => [`M0 ${y + j * 6.4}` + spray(10, i => `q5 -4 10 0`).join(''), null, VIO, 3]);
  const PIC = {
    thread: {
      cells: { whole: [PALE, leafcells], nuclei: [PALE, [scraps, ...nucleus(30, 34, 10), ...nucleus(68, 30, 10), ...nucleus(48, 68, 10)]], burst: [PALE, [scraps, strand(16, 40), strand(46, 30), strand(28, 64), strand(56, 60), strand(20, 84), strand(52, 84, 0.9)]] },
      alcohol: { threads: [PALE, tube([fill(14, '#eaf4f8'), fill(56, '#b4d48c>#7fae54'), ...cloud(50, 44)])], nothing: [PALE, tube([fill(14, '#eaf4f8'), fill(56, '#b4d48c>#7fae54')])], mixed: [PALE, tube([fill(14, '#d6e8bc>#c4dca4')])] },
      biuret: { nopro: [PALE, tube([fill(30, '#8cc4ec>#5a9cd4'), ...cloud(50, 60)])], violet: [PALE, tube([fill(30, '#b08cd4>#8a5cb8'), ...cloud(50, 60)])], empty: [PALE, [...tube([]), cross]] },
      dpa: { bluedna: [PALE, tube([fill(26, '#5c84cc>#2f56a4')])], pale: [PALE, tube([fill(26, '#f4f6ee>#e6ecdc')])] }
    },
    who: {
      seen: { tiny: ['#e9f2f6', spray(16, i => rod(10 + noise(i) * 80, 10 + noise(i + 30) * 80, noise(i + 60) * 180, 0.42, '#5c8cc0', '#2f5a8c', 7))], green: ['#e9f2f6', [thread(48, 26, 14, 16), thread(52, 54, -10, 18), thread(44, 82, 6, 16)]], buds: ['#e9f2f6', [yeast(26, 34, 1.1), yeast(66, 28, 1, 120), yeast(46, 70, 1.2, 40), yeast(82, 70, 0.9, 200)]], hairy: ['#f2ecd8', moulds], swims: ['#e9f2f6', [slipper(1.15, [[oval(4, 2, 8, 6), '#8fb4d9', '#2f5a8c', 2], [dot(-22, 1, 4) + dot(24, 0, 4), '#fff', '#3f6f78', 1.6]])]], spikes: ['#dfe3e6', virus(50, 50, 30)] },
      nucleus: {
        loose: ['#e9f2f6', [rod(50, 50, 0, 2.6, '#bcd8ec', '#2f5a8c', 11), ['M26 50c4 -14 10 10 16 -2s8 10 14 -2s8 8 14 2s4 6 0 8s-14 -8 -20 0s-14 2 -18 -2z', null, '#d9542f', 2.6]]], 'loose osci': ['#e9f2f6', [...[-1, 0, 1].map(i => [`M${22 + i * 58} 16h56v68h-56z`, GREEN, '#1c5c2a', 3]), ['M32 50c4 -14 8 10 12 -2s6 10 10 -2s6 8 10 2s4 6 0 8s-10 -8 -14 0s-10 2 -14 -2z', null, '#fff3c4', 2.8]]],
        core: ['#e9f2f6', [[oval(50, 50, 32, 38), '#f3e3b8>#d9bc7c', '#8a6a2c', 3], ...nucleus(50, 52, 13)]], 'core mould': ['#f2ecd8', [['M-4 34H104V66H-4z', '#fbfbf6', '#6f7a80', 3], ...nucleus(20, 50, 8), ...nucleus(52, 48, 8), ...nucleus(82, 52, 8)]], 'core slipper': ['#e9f2f6', [slipper(1.25, [...nucleus(2, 1, 9), [dot(13, 5, 3), '#2f5a8c']])]],
        nocell: ['#dfe3e6', [...virus(50, 50, 30), cross.slice(0, 0)].filter(s => s.length)]
      },
      life: {
        splits: ['#e9f2f6', [['M14 50C14 38 24 38 34 38C44 38 46 45 50 45C54 45 56 38 66 38C78 38 86 38 86 50C86 62 78 62 66 62C56 62 54 55 50 55C46 55 44 62 34 62C24 62 14 62 14 50z', '#bcd8ec', '#2f5a8c', 3], strand(20, 52, 0.55, '#d9542f'), strand(58, 52, 0.55, '#d9542f'), ['M50 20v14M50 80v-14M44 28l6 7l6 -7M44 72l6 -7l6 7', null, RED, 3]]], light: ['#d5e9f2', [...sun, thread(46, 58, -12, 14, 1.2), [dots([[30, 32], [42, 22], [56, 34]], 4), '#fff', '#5c9cc0', 1.6], ['M72 28L60 42M62 34l-3 9l9 -2', null, '#e0a010', 3]]],
        sugar: ['#e9f2f6', [yeast(40, 58, 2), ...[[82, 60], [88, 76], [76, 84], [86, 40]].map(([x, y]) => [`M${x - 5} ${y - 5}h10v10h-10z`, '#fff', '#8a9aa0', 2]), ['M76 68L64 62M70 58l-7 4l4 7', null, RED, 3]]], spores: ['#f2ecd8', [['M0 74h100v26h-100z', '#e0b878>#c08c4c', '#8a5a24', 2.6], ['M50 76V40', null, '#8a949c', 5], ['M50 76V40', null, '#f4f6f6', 3], ['M38 34a13 13 0 0 1 24 -2', null, '#1c2226', 5], [dots(spray(16, i => [14 + noise(i + 5) * 72, 8 + noise(i + 25) * 46]), 2.6), '#3f474c']]],
        eats: ['#e9f2f6', [slipper(1.2, [[dot(12, 2, 8), '#f4fbfa', '#3f6f78', 1.8], rod(12, 2, 30, 0.42, '#5c8cc0', '#2f5a8c', 7), rod(-10, 8, 80, 0.42, '#5c8cc0', '#2f5a8c', 7)]), rod(26, 18, 40, 0.5, '#5c8cc0', '#2f5a8c', 7), rod(46, 14, 100, 0.5, '#5c8cc0', '#2f5a8c', 7), ['M36 22L42 34M34 32l8 3l3 -8', null, RED, 3]]], needs: ['#dfe3e6', [['M30 -4C10 30 14 76 40 104H104V-4z', '#f7dccf>#eac0b0', '#a85c48', 3], ...nucleus(84, 50, 11), ...virus(18, 48, 8), ...virus(48, 26, 6), ...virus(56, 52, 6), ...virus(48, 78, 6), ...virus(66, 84, 6), ...virus(68, 18, 6)]]
      }
    },
    keep: {
      day3: { fresh: [PALE, jar(false)], 'fresh dried': [PALE, dry], bad: [PALE, jar(true)], 'bad open': [PALE, jar(true, true)] }, ph: { sour: [PALE, strip(1)], mild: [PALE, strip(3)] },
      water: { much: ['#d3eaf5', [microbe(34, 40, 1.4, true), microbe(66, 68, 1.4, true), ...[[14, 16], [54, 12], [86, 22], [82, 44], [12, 66], [34, 84], [92, 88], [58, 40]].map(([x, y]) => drop(x, y, 1))]], little: ['#f0e6cc', [microbe(34, 40, 1.4, false), microbe(66, 68, 1.4, false), grains]], 'little dried': ['#f0e6cc', [microbe(34, 40, 1.4, false), microbe(66, 68, 1.4, false)]] },
      warm: { stays: ['#fdeede', [put(-8, 4, 0, 0.94, jar(false)), ...hot]], 'stays dried': ['#fdeede', [put(-8, 4, 0, 0.94, dry), ...hot]], spoils: ['#fdeede', [put(-8, 4, 0, 0.94, jar(true)), ...hot]], 'spoils open': ['#fdeede', [put(-8, 4, 0, 0.94, jar(true, true)), ...hot]] }
    },
    disc: { again: { dead: [PALE, [[dot(50, 50, 44), AGAR, '#8aa4ae', 4], ['M22 40q14 -10 28 0t28 0M22 60q14 -10 28 0t28 0', null, 'rgba(150,120,50,.28)', 3]]], grows: [PALE, [[dot(50, 50, 44), AGAR, '#8aa4ae', 4], [spray(34, i => dot(20 + (i % 17) * 3.7, (i < 17 ? 40 : 60) - 6 * Math.sin((i % 17) * 0.42), 3.4)).join(''), COL, '#b09c5c', 1.2]]] } }
  };
  PIC.who.nucleus.nocell = ['#dfe3e6', virus(50, 50, 32)];

  // ---------- fingerprints: lines that follow the direction of a field with cores and deltas (the model of Sherlock and Monro) ----------
  const PRINT = { arch: [[], []], loop: [[[3, 6]], [[-30, -27]]], whorl: [[[0, 5], [0, -3]], [[-31, -30], [31, -30]]], double: [[[-10, 9], [10, -9]], [[-34, -31], [34, -33]]] }, made = {};   // [cores, deltas], up is plus
  function print(of) {
    if (made[of]) return made[of]; const [cores, deltas] = PRINT[of], R = 43, GAP = 4.7, taken = [], ways = [], cell = {}, key = (x, y) => Math.floor(x / GAP) + ',' + Math.floor(y / GAP);
    const turn = (x, y) => { if (of === 'arch') return Math.atan(-(x / 14) * 1.5 * Math.exp(-x * x / 420) * Math.exp(-Math.pow((y + 2) / 34, 2))); const sum = l => l.reduce((s, [a, b]) => s + Math.atan2(y - b, x - a), 0); let t = (sum(cores) - sum(deltas)) / 2;
      if (of === 'loop') { const [[a, b]] = cores, [[p, q]] = deltas; let f = Math.atan2(y - b, x - a) + Math.atan2(b - q, a - p); while (f > Math.PI) f -= TAU; while (f < -Math.PI) f += TAU; t += 0.8 * Math.exp(-(Math.pow(x - a, 2) + Math.pow(y - b, 2)) / 900) * (Math.sign(f) * Math.max(0, Math.abs(f) - Math.PI / 2) - f / 2); }   // the ridges of a loop run side by side
      return of === 'double' ? t + 1.05 * Math.exp(-(x * x + y * y) / 380) : t; };   // turns the middle into an S
    const free = (x, y, d) => { const i = Math.floor(x / GAP), j = Math.floor(y / GAP); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const [p, q] of cell[(i + a) + ',' + (j + b)] || []) if (Math.hypot(p - x, q - y) < d) return false; return true; };
    const inside = (x, y) => Math.hypot(x, y * 0.86) < R, walk = (x, y, s) => { const out = []; let a = turn(x, y) + (s < 0 ? Math.PI : 0); for (let n = 0; n < 160; n++) { let t = turn(x, y); while (t - a > Math.PI / 2) t -= Math.PI; while (t - a < -Math.PI / 2) t += Math.PI; a = t; x += Math.cos(a) * 1.3; y += Math.sin(a) * 1.3; if (!inside(x, y) || !free(x, y, GAP * 0.62) || (out.length > 12 && Math.hypot(x - out[0][0], y - out[0][1]) < 1.6)) break; out.push([x, y]); } return out; };
    const seeds = [[0, 6]]; let guard = 0; const more = []; for (let y = 46; y > -50; y -= 2.6) for (let x = -44; x < 45; x += 5.2) more.push([x + (Math.round(y) % 2), y]);
    while ((seeds.length || more.length) && guard++ < 4000) { const [x, y] = seeds.length ? seeds.shift() : more.shift(); if (!inside(x, y) || !free(x, y, GAP * 0.96)) continue; const way = [...walk(x, y, -1).reverse(), [x, y], ...walk(x, y, 1)]; if (way.length < 7) continue; way.forEach(p => { const k = key(...p); (cell[k] = cell[k] || []).push(p); }); taken.push(way); ways.push('M' + way.map(([a, b]) => `${(50 + a).toFixed(1)} ${(50 - b).toFixed(1)}`).join('L')); for (let i = 0; i < way.length - 1; i += 4) { const [a, b] = way[i], [p, q] = way[i + 1], l = Math.hypot(p - a, q - b) || 1; seeds.push([a - (q - b) / l * GAP, b + (p - a) / l * GAP], [a + (q - b) / l * GAP, b - (p - a) / l * GAP]); } }
    return (made[of] = [ways.join(''), null, '#33406e', 2.5]);
  }
  const triangle = (x, y, s = 1) => [`M${x} ${y - 6 * s}l${5.6 * s} ${9.8 * s}h${-11.2 * s}z`, '#fff', '#d2232c', 2.4 * s];
  const PAPER = '#fbf7ea';
  function finger(b) {
    const [, deltas] = PRINT[b.of]; if (b.look !== 'ridges' || b.of === 'arch') return [PAPER, [print(b.of), ...(b.look === 'deltas' ? deltas.map(([x, y]) => triangle(50 + x, 50 - y)) : [])]];
    const n = b.count, X = i => 10 + (i + 1) * 80 / (n + 1), w = Math.min(3.4, 40 / (n + 1)); return [PAPER, [...spray(n, i => [`M${X(i) - 4} -4C${X(i) + 5} 20 ${X(i) - 1} 40 ${X(i)} 50S${X(i) + 5} 84 ${X(i) - 3} 104`, null, '#33406e', w]), ['M10 50L90 50', null, '#d2232c', 1.8], triangle(10, 51), [dot(90, 50, 4.6), '#fff', '#d2232c', 2.4]]];
  }

  // ---------- a plate ----------
  function dish(b, part) {   // in a box of 100 x 100, seen from above. part: 'where' all of it, 'colony' one colony close by, 'quarter' the quarter that is counted
    const list = K.colonies(b), one = ([x, y, h], s) => (h ? [[dot(x, y, 6 * s), '#dfe8e0', '#8a9c94', 0.8], [spray(18, i => { const a = i * TAU / 18; return `M${x} ${y}L${x + 7.4 * s * Math.cos(a)} ${y + 7.4 * s * Math.sin(a)}`; }).join(''), null, '#a8bab0', 0.9], [dot(x, y, 3 * s), '#5c8a6c']] : [[dot(x, y, 2.3 * s), COL, '#a88c3c', 0.9]]);
    const all = [[dot(0, 0, 47), '#dfe9ec', '#7d98a4', 2.4], [dot(0, 0, 44.5), AGAR], ['M0 -44V44M-44 0H44', null, 'rgba(90,110,130,.5)', 0.8], ...list.flatMap(p => one(p, 1))];
    if (part === 'where') return [PALE, [put(50, 50, 0, 1, all)]]; if (part === 'quarter') return ['#c4d4da', [put(16.2, 83.8, 0, 1.52, [['M0 0V-44.5A44.5 44.5 0 0 1 44.5 0z', AGAR, '#5f7f8c', 2], ...list.filter(([x, y]) => x > 0 && y < 0).flatMap(p => one(p, 1))])]];
    if (!list.length) return [AGAR, [['M0 30Q50 22 100 34M0 70Q50 60 100 74', null, 'rgba(255,255,255,.6)', 4]]];
    const smooth = (x, y, r) => [[dot(x, y, r), '#fffbe8>#e8d49a', '#a88c3c', 2.4], [oval(x - r * 0.3, y - r * 0.35, r * 0.3, r * 0.18), '#fff']];
    return [AGAR, list.some(p => p[2]) ? [put(58, 56, 0, 4.4, one([0, 0, 1], 1.1)), ...smooth(18, 22, 12)] : [...smooth(46, 52, 27), ...smooth(84, 20, 10)]];
  }
  // The clear circle round a disc, with a ruler under it
  function lawn(c, x, y, r, wide, spots) {   // wide, r: in scene units. spots: colonies in the clear part
    c.fillStyle = '#d9c78a'; c.fillRect(x - 400, y - 400, 800, 800); for (let i = 0; i < 260; i++) disc(c, x + (noise(i) - 0.5) * 3.2 * r, y + (noise(i + 300) - 0.5) * 3.2 * r, 0.02 * r, 'rgba(255,250,225,.75)'); disc(c, x, y, wide / 2, '#f7eec8'); ring(c, x, y, wide / 2, 'rgba(150,120,50,.55)', 1.2); spots.forEach(([a, l]) => { disc(c, x + l * Math.cos(a), y + l * Math.sin(a), 0.04 * r, COL); ring(c, x + l * Math.cos(a), y + l * Math.sin(a), 0.04 * r, '#a88c3c', 1.4); });
  }
  const pill = (c, x, y, r) => { disc(c, x, y, r, '#fff'); ring(c, x, y, r, '#8a9aa0', 1.6); };

  // ---------- flies ----------
  const fly = (x, y, s) => put(x, y, 0, s, [[oval(-9, 4, 5, 13) + oval(9, 4, 5, 13), 'rgba(200,220,228,.85)', '#7d98a4', 1.2], [oval(0, 4, 5.5, 11), '#c9985c>#8a5a2c', '#4a2c10', 1.4], ['M-5 4h10M-5 9h10', null, '#4a2c10', 1.2], [dot(0, -9, 5), '#c9985c', '#4a2c10', 1.4], [dot(-4, -11, 2.6) + dot(4, -11, 2.6), '#d2232c']]);

  // ---------- what stands on the bench before the look: the same for every specimen. In a box of 120 x 170 ----------
  const shade = ['M10 164a50 6 0 1 0 100 0a50 6 0 1 0 -100 0z', 'rgba(12,44,46,.12)'], petri = more => [shade, [oval(60, 96, 56, 52), '#dfe9ec>#b8ccd4', '#7d98a4', 3], [oval(60, 92, 50, 45), '#f4ecd0'], [oval(60, 90, 50, 45), 'rgba(255,255,255,.62)', '#a8bcc4', 1.6], ['M4 90l12 -3v13l-12 3zM116 90l-12 -3v13l12 3z', '#f2c83c', '#a8852c', 1.4], ['M28 66q14 -16 36 -16', null, '#fff', 5], ...more], slide = more => [shade, put(60, 96, -14, 1, [['M-54 -20h108v40h-108z', 'rgba(222,238,244,.95)', '#7d98a4', 2.4], ...more])];
  const STAND = {
    thread: [shade, ['M10 60h100v10h-100zM10 128h100v10h-100zM14 60v100h8v-100zM98 60v100h8v-100z', '#c9985c', '#7a5324', 1.8], put(10, 34, 0, 1, tube([fill(40, '#b4d48c>#7fae54')])), ['M10 60h100v10h-100z', 'rgba(201,152,92,.55)']],
    bases: [shade, ['M34 40h52v10h-52z', '#5a9cd4', '#2f6f9c', 2], ['M38 50h44v52l-14 46q-8 10 -16 0l-14 -46z', 'rgba(230,242,247,.95)', '#7d98a4', 2.6], ['M40 84h40v18l-13 42q-7 8 -14 0l-13 -42z', '#a8d4e8']],
    link: [shade, ['M36 34h48v14q18 8 18 30v76q0 8 -8 8h-68q-8 0 -8 -8v-76q0 -22 18 -30z', 'rgba(236,246,248,.95)', '#7d98a4', 2.8], ['M20 128h80v26q0 6 -6 6h-68q-6 0 -6 -6z', '#e8c88c'], ['M34 24h52v12h-52z', '#f4f1e4', '#a8a48c', 2], fly(42, 84, 0.7), fly(74, 72, 0.7), fly(62, 106, 0.7), fly(84, 112, 0.6), fly(34, 114, 0.6)],
    finger: [shade, ['M8 122h104v40h-104z', '#24343c', '#10181c', 2], ['M16 128h88v28h-88z', '#33406e'], put(60, 66, 0, 1, [['M-17 58V-14a17 22 0 0 1 34 0V58z', '#d9a27c>#b87c54', '#6b4020', 2.6], ['M-10 -14a10 13 0 0 1 20 0v8q-10 6 -20 0z', '#f4d6c0', '#8a5a3c', 1.6]])],
    who: slide([['M-16 -16h32v32h-32z', 'rgba(255,255,255,.9)', '#a8bcc4', 1.8], [oval(0, 0, 10, 9), '#c4dcd4']]), gram: [...slide([[oval(0, 0, 26, 12), '#cdb8d0', '#a894ac', 1.4]]), ...['#7a3f98', '#c98a2c', '#dfeef4', '#d9577f'].flatMap((col, i) => [[`M${12 + i * 26} 28h18v26h-18z`, col, INK, 1.4], [`M${17 + i * 26} 18h8v10h-8z`, '#33454f']])],
    plate: petri([]), disc: petri([[dot(60, 90, 6), 'rgba(255,255,255,.95)', '#8a9aa0', 1.6]]), keep: [shade, ['M22 48h76v98q0 14 -14 14h-48q-14 0 -14 -14z', '#c98a5c>#8f5530', '#5c3018', 2.8], ['M22 74h76v8h-76z', '#e8d4b0'], ['M16 38q44 -14 88 0l-4 16q-40 -10 -80 0z', '#fdf6e4', '#a89a74', 2], ['M22 54q38 -10 76 0', null, '#c4442e', 3]]
  };

  // ---------- two benches fill the whole board ----------
  function gene(c, g, b, on) {   // upper row: the normal gene or chain. Lower row: the specimen
    const W = big(g), S = W ? 36 : 25.5, gap = W ? 8 : 6, x0 = (g.w - (12 * S + 3 * gap)) / 2 - (W ? S / 2 : S * 0.42), y0 = W ? 108 : 122, chain = b.look === 'chain', D = K.letters(b), H = W ? 34 : 30, step = W ? 42 : 36;
    label(c, b.name, W ? 40 : 34, W ? 98 : 98, 22); const place = (i, row, lower) => [x0 + (i % 12) * S + Math.floor((i % 12) / 3) * gap, y0 + row * (2 * step + (W ? 22 : 30)) + (lower ? step : 0)];
    const seen = Math.ceil(on * 26), tile = (ch, x, y, hid) => { box(c, x + 1, y, S - 2, H, 5, hid ? '#c9d4d8' : BASE[ch]); if (!hid) text(c, ch, x + S / 2, y + H / 2 + 1, W ? 20 : 17, '#fff'); };
    if (!chain) { [...K.GENE.slice(0, K.SHOWN)].forEach((ch, i) => tile(ch, ...place(i, Math.floor(i / 12), false)));
      for (let i = 0; i < Math.max(K.SHOWN, on >= 1 ? D.shown.length : 0); i++) { const last = i >= 24, [x, y] = last ? [place(23, 1, true)[0] + S + gap, place(23, 1, true)[1]] : place(i, Math.floor(i / 12), true); if (i < seen && i >= D.shown.length) { c.setLineDash([4, 4]); line(c, [[x + 3, y + 2], [x + S - 3, y + 2], [x + S - 3, y + H - 2], [x + 3, y + H - 2], [x + 3, y + 2]], '#8a9aa0', 1.6); c.setLineDash([]); } else tile(D.shown[i], x, y, i >= seen); } }
    else { const rows = [K.chain(K.GENE), K.chain(D.all)], bead = 3 * S; rows.forEach((list, k) => { for (let i = 0; i < 8; i++) { const [x, y] = place(3 * i, Math.floor(i / 4), k === 1), hid = k === 1 && i * 3 >= seen, aa = list[i]; if (!aa && !hid) continue; if (i % 4) line(c, [[x - gap - 2, y + H / 2], [x + 4, y + H / 2]], '#8a9aa0', 5);
      if (hid) box(c, x + 1, y, bead - 2, H, H / 2, '#c9d4d8'); else if (aa === 'stop') { const cx = x + bead / 2, cy = y + H / 2, r = H * 0.56; c.fillStyle = '#c8202c'; c.beginPath(); for (let j = 0; j < 8; j++) { const a = (j + 0.5) * TAU / 8; j ? c.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a)) : c.moveTo(cx + r * Math.cos(a), cy + r * Math.sin(a)); } c.fill(); box(c, cx - r * 0.55, cy - r * 0.16, r * 1.1, r * 0.32, 1, '#fff'); } else { box(c, x + 1, y, bead - 2, H, H / 2, { Thr: '#7a5ca8', Pro: '#b0662c', Glu: '#2b7ea6', Lys: '#3a8f55', Ser: '#c44c6c', Ala: '#6b7f2c', Val: '#d9542f' }[aa] || '#51606b'); text(c, aa, x + bead / 2, y + H / 2 + 1, W ? 19 : 16, '#fff'); } } }); }
    const hy = W ? 338 : 352; c.save(); c.translate(W ? 85 : 45, hy); draw(c, helix(W ? 12 : 10, W ? 40 : 30, W ? 16 : 20)); c.restore();
  }
  function person(c, x, y, s, who) { const col = { mother: '#a8509c', child: '#e0a010', man: '#2b7ea6' }[who]; c.save(); c.translate(x, y); c.scale(s, s); draw(c, [[dot(0, -11, 5.4), col], [who === 'mother' ? 'M-4 -4h8l7 18h-22z' : 'M-8 -4h16v18h-16z', col]]); c.restore(); }
  function gel(c, g, b, on) {
    const W = big(g), x0 = W ? 100 : 30, w = W ? 450 : 330, y0 = W ? 126 : 124, h = W ? 240 : 266, B = K.bands(b), X = [0.13, 0.4, 0.62, 0.86].map(f => x0 + w * f), Y = p => y0 + 14 + p * (h - 24) / 92, half = W ? 34 : 25;
    box(c, x0, y0, w, h, 8, '#16242e'); X.forEach((x, i) => { box(c, x - half + (i ? 0 : W ? 18 : 16), y0 + 5, 2 * half, 6, 2, '#33485a'); }); person(c, X[1], y0 - 20, 1, 'mother'); person(c, X[2], y0 - 16, 0.72, 'child'); person(c, X[3] + (b.name ? 14 : 0), y0 - 20, 1, 'man'); label(c, b.name, X[3] - 14, y0 - 22, 20);
    const glow = (x, p, bright) => { const y = Y(p * on); c.globalAlpha = Math.min(1, 0.25 + on * 0.75); box(c, x - half, y - 5, 2 * half, 10, 4, bright ? 'rgba(120,255,190,.25)' : 'rgba(170,210,230,.18)'); box(c, x - half + 2, y - 2.5, 2 * half - 4, 5, 2, bright ? '#a8ffd4' : '#a9c4d2'); c.globalAlpha = 1; };
    if (!on) return; B.ladder.forEach((p, i) => { glow(X[0] + (W ? 18 : 16), p, false); if (on >= 1) text(c, B.kb[i] + (i ? '' : ' kb'), x0 + 5, Y(p), W ? 13 : 11, '#cfe0e8', 'left'); });
    B.mother.forEach(p => glow(X[1], p, true)); B.child.forEach(p => glow(X[2], p, true)); B.man.forEach(p => glow(X[3], p, true));
    if (on >= 1) B.child.forEach(p => { c.setLineDash([3, 5]); line(c, [[X[1] + half, Y(p)], [X[3] + half, Y(p)]], 'rgba(255,255,255,.4)', 1); c.setLineDash([]); });
  }

  // ---------- the bench ----------
  function bench(c, g, b) {
    const W = big(g), on = b.n ? 1 : b.busy ? ease(b.q) : 0; if (b.kind === 'gene') return gene(c, g, b, on); if (b.kind === 'match') return gel(c, g, b, on);
    const s = W ? 1.45 : 1.02, x0 = W ? 34 : 18, y0 = W ? 96 : 100; at(c, x0, y0, s, STAND[b.kind]); label(c, b.name, W ? 48 : 36, W ? 100 : 98, 24); if (b.kind === 'link') label(c, [...K.genes(b)].join('  '), x0 + 60 * s, y0 + 143 * s, W ? 24 : 18);
    const R = W ? 142 : 113, lx = W ? 470 : 250, ly = W ? 230 : 278, r = R * (b.n ? 1 : 0.3 + 0.7 * on), from = [x0 + 60 * s, y0 + { finger: 58, keep: 96, thread: 116, bases: 118, gram: 96, plate: 78, disc: 90 }[b.kind] * s || y0 + 96 * s];
    if (!on) { line(c, [[lx + 22, ly + 22], [lx + 58, ly + 58]], '#7a5a34', 12); disc(c, lx, ly, 34, 'rgba(214,236,242,.8)'); ring(c, lx, ly, 34, '#0f5c6b', 6); draw(c, [[`M${lx - 17} ${ly - 8}q7 -12 19 -11`, null, '#fff', 4]]); return; }
    const pic = (back, list) => look(c, lx, ly, r, from, back, () => at(c, lx - r, ly - r, r / 50, list)), say = K.TAB[b.kind][b.of][b.look], n = say === '#' ? K.number(b) : 0;
    if (b.kind === 'finger') return pic(...finger(b));
    if (b.kind === 'plate') return pic(...dish(b, b.look));
    if (b.kind === 'bases') return look(c, lx, ly, r, from, '#fffdf6', () => {
      const v = K.bases(b), four = /ds?dna|ssdna/.test(b.of) ? 'T' : 'U', bar = (i, x, ch, scale, hw) => { const h = v[i] * scale; box(c, x - hw, ly + r * 0.55 - h, 2 * hw, h, 4, BASE[ch]); text(c, ch, x, ly + r * 0.7, r * 0.2, INK); };
      if (b.look === 'tu') { box(c, lx - r * 0.42, ly - r * 0.42, r * 0.84, r * 0.84, 12, BASE[four]); text(c, four, lx, ly + r * 0.03, r * 0.62, '#fff'); return; }
      if (b.look === 'a') { const u = r * 1.3 / 40, y = ly + r * 0.55; box(c, lx + r * 0.02, y - n * u, r * 0.5, n * u, 4, BASE.A); text(c, 'A', lx + r * 0.27, y + r * 0.15, r * 0.2, INK); for (let p = 0; p <= 40; p++) { const l = p % 10 === 0, f = p % 5 === 0; line(c, [[lx - r * 0.12 - (l ? 0.16 : f ? 0.12 : 0.07) * r, y - p * u], [lx - r * 0.12, y - p * u]], INK, l ? 2 : 1.2); if (l && p) text(c, String(p), lx - r * 0.44, y - p * u, r * 0.15, INK); if (f && p) line(c, [[lx - r * 0.12, y - p * u], [lx + r * 0.6, y - p * u]], 'rgba(16,40,47,.22)', 1); } line(c, [[lx - r * 0.12, y - 40 * u], [lx - r * 0.12, y]], INK, 2); text(c, '%', lx - r * 0.44, y, r * 0.15, INK); return; }
      const k = r * 1.15 / 34; [[1, 0, 'A'], [1, 1, four], [0, 2, 'G'], [0, 3, 'C']].filter(([a]) => a === (b.look === 'at' ? 1 : 0)).forEach(([, i, ch], j) => bar(i, lx + (j ? 0.3 : -0.3) * r, ch, k, r * 0.22)); line(c, [[lx - r * 0.7, ly + r * 0.55], [lx + r * 0.7, ly + r * 0.55]], INK, 2);
    });
    if (b.kind === 'link') { const [x, y] = K.genes(b), low = x.toLowerCase(), l2 = y.toLowerCase(), two = b.look === 'like' ? [x + y, low + l2] : [x + l2, low + y]; return look(c, lx, ly, r, from, '#fbf8ee', () => { two.forEach((t, i) => { const fx = lx + (i ? 0.34 : -0.34) * r; at(c, fx, ly - r * 0.58, r / 66, [fly(0, 0, 1)]); label(c, t, fx, ly - r * 0.19, r * 0.17); }); counter(c, lx, ly + r * 0.24, r * 0.95, n); }); }
    if (b.kind === 'disc' && b.look !== 'again') return look(c, lx, ly, r, from, '#d9c78a', () => { const spots = b.of === 'mixed' ? [[0.4, 0.62], [1.9, 0.7], [3.1, 0.6], [4.4, 0.72], [5.4, 0.55]] : [];
      if (b.look === 'across') measure(c, lx, ly, r, (x, u) => { const d = K.wide(b) * u; lawn(c, x + d / 2, ly - r * 0.3, r, d, spots.map(([a, l]) => [a, l * d / 2])); pill(c, x + d / 2, ly - r * 0.3, 3 * u); [x, x + d].forEach(v => { c.setLineDash([3, 3]); line(c, [[v, ly - r * 0.3], [v, ly + r * 0.34]], RED, 1.4); c.setLineDash([]); }); });
      else { const wide = b.of === 'useless' ? r * 0.7 : b.of === 'weak' ? r * 1.3 : r * 3; lawn(c, lx, ly, r, wide, b.of === 'mixed' ? [[0.5, 0.62], [1.7, 0.7], [2.9, 0.58], [4.1, 0.76], [5.3, 0.6]].map(([a, l]) => [a, l * r]) : []); pill(c, lx, ly, r * 0.34); } });
    if (b.look === 'image') return look(c, lx, ly, r, from, '#eef4f6', () => { measure(c, lx, ly, r, (x, u) => { const l = n * u, y = ly - r * 0.12, h = Math.min(l * 0.42, r * 0.5); if (b.of === 'virus' || b.of === 'mould') { disc(c, x + l / 2, y, l / 2, b.of === 'virus' ? '#f0b48c' : '#3f474c'); ring(c, x + l / 2, y, l / 2 - 1, '#5c3018', 2); } else { box(c, x, y - h / 2, l, h, b.of === 'osci' ? 2 : h / 2, { rods: '#8fb8dc', osci: '#4f9c4c', yeast: '#e4cc94', slipper: '#c4deda' }[b.of]); } [x, x + l].forEach(v => { c.setLineDash([3, 3]); line(c, [[v, y], [v, ly + r * 0.34]], RED, 1.4); c.setLineDash([]); }); }); label(c, '× ' + String(K.TIMES[b.of]).replace(/(\d)(?=(\d{3})+$)/g, '$1 '), lx, ly - r * 0.81, r * 0.15); });
    if (b.kind === 'keep' && say === '#') return look(c, lx, ly, r, from, '#e9f2f6', () => { [...Array(Math.min(24, Math.round(n / 25)))].forEach((_, i) => at(c, lx + (noise(i) - 0.5) * 1.5 * r, ly - r * 0.34 - noise(i + 50) * r * 0.5, r / 100, [rod(0, 0, noise(i + 9) * 180, 1, '#5c8cc0', '#2f5a8c', 7)])); counter(c, lx, ly + r * 0.06, r * 0.95, n); label(c, (b.look === 'n0' ? 0 : 2) + ' h', lx, ly + r * 0.62, r * 0.2); });
    if (b.kind === 'gram') { const f = say === 'thick' || say === 'thin' ? null : FIELDS[b.of]; if (b.look === 'shape') return pic(FIELD, ONE[say](K.TAB.gram[b.of].colour === 'purple' ? VIO : PINK)); if (f) return pic(FIELD, f);
      return pic('#dceaf0', [layer(74, 30, '#c9dcec', 'none'), ...oily(62), ...(say === 'thick' ? net(22, 6) : [...net(50, 1), ...oily(28)])]); }
    const P = PIC[b.kind][b.look]; pic(...(P[say + ' ' + b.of] || P[say]));
  }
  const api = { TALL, WIDE, room, bench, PIC, print };
  root.DnaDraw = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
