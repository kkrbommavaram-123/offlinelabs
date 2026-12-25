/* Pictures of the eleven benches. Knows nothing about words: it is given what stands on the bench (b), how far the closer look has gone (b.q, 0 to 1) and whether it is going on (b.busy).
   b.secret: in Practical Mode the picture gives no name away. b.name: the letter of the specimen.
   Sizes are in scene units: 390 x 464 on a phone and 650 x 440 on a wide screen. Only letters, numbers and units are written on the canvas. */
(function (root) {
  const K = root.FlowersKernel || require('./kernel.js'), A = root.FlowersArt || require('./art.js'), { TAU, draw, dot, oval, put, spray, petal, leaf, stem, floret, grain, seedAt } = A;
  const NUM = '"OL Barlow", "Segoe UI", Roboto, sans-serif', INK = '#10282f', RED = '#c4126a';
  const TALL = { w: 390, h: 464, desk: 412 }, WIDE = { w: 650, h: 440, desk: 390 }, big = g => g.w > 500;

  // ---------- brush helpers ----------
  function lin(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; }
  function box(c, x, y, w, h, r, fill) { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
  function disc(c, x, y, r, fill) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function ring(c, x, y, r, col, width) { c.strokeStyle = col; c.lineWidth = width; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); }
  function line(c, pts, color, width) { c.strokeStyle = color; c.lineWidth = width; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.stroke(); }
  function text(c, s, x, y, size, color, align) { c.font = '600 ' + size + 'px ' + NUM; c.fillStyle = color; c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); }
  function dash(c, pts, color, width) { c.setLineDash([5, 5]); line(c, pts, color, width); c.setLineDash([]); }
  function label(c, s, x, y, size = 16) { if (!s) return; c.font = '600 ' + size + 'px ' + NUM; const w = c.measureText(s).width + 16; box(c, x - w / 2 + 1, y - size * 0.65, w, size * 1.44, 4, 'rgba(60,30,6,.3)'); box(c, x - w / 2, y - size * 0.76, w, size * 1.44, 4, '#fffdf2'); text(c, s, x, y, size, INK); }
  const at = (c, x, y, s, list) => { c.save(); c.translate(x, y); c.scale(s, s); draw(c, list); c.restore(); };
  const ease = q => q * q * (3 - 2 * q);

  // ---------- room: painted once ----------
  function room(c, g) {
    const { w, h, desk: D } = g; c.clearRect(0, 0, w, h);
    c.fillStyle = lin(c, 0, 0, 0, D, ['#e9f1e2', '#c9dcc6']); c.fillRect(0, 0, w, D); draw(c, [[`M${w * 0.5} 0L${w} 0L${w} ${D * 0.6}L${w * 0.66} ${D}z`, 'rgba(255,255,244,.35)']]);
    const y = 54, X = i => w * [0.07, 0.24, 0.42, 0.62, 0.78, 0.92][i];
    [X(0), X(3)].forEach((x, i) => { at(c, x - 32, y - 52, 0.2, i ? A.KINDS.fern : A.INFLO.umbel); box(c, x - 12, y - 17, 24, 17, 3, lin(c, 0, y - 17, 0, y, ['#d98a5c', '#a4552e'])); box(c, x - 14, y - 19, 28, 5, 2, '#c4703c'); });
    [X(2), X(5)].forEach((x, i) => { box(c, x - 15, y - 40, 30, 40, 5, 'rgba(236,246,248,.8)'); [0, 1, 2, 3, 4, 5, 6, 7, 8].forEach(k => disc(c, x - 9 + k % 3 * 9, y - 5 - Math.floor(k / 3) * 8, 4, i ? '#c4543c' : '#eba01c')); box(c, x - 14, y - 45, 28, 7, 2, '#7a5a34'); });
    [['#2f6f9c', 8], ['#c4442e', 10], ['#e2b13c', 7], ['#2f8f5b', 9]].reduce((x, [col, t]) => { box(c, x, y - 34, t, 34, 1.5, col); box(c, x + 1.5, y - 28, t - 3, 3, 0, 'rgba(255,253,242,.8)'); return x + t + 1; }, X(1) - 18); at(c, X(4) - 27, y - 38, 0.22, A.FRUIT.apple);
    box(c, 0, y, w, 8, 0, lin(c, 0, y, 0, y + 8, ['#7d5a3a', '#573a20'])); c.fillStyle = 'rgba(20,50,56,.14)'; c.fillRect(0, y + 8, w, 6);
    const m = 12, top = y + 20, tall = D - 8 - top; box(c, m + 4, top + 5, w - 2 * m, tall, 8, 'rgba(12,44,46,.24)'); box(c, m, top, w - 2 * m, tall, 8, lin(c, 0, top, 0, top + tall, ['#fffefa', '#f3f0e2']));
    c.fillStyle = lin(c, 0, D, 0, h, ['#c08a4f', '#8c5d2c']); c.fillRect(0, D, w, h - D); c.fillStyle = '#e4b57c'; c.fillRect(0, D, w, 2.5); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(0, D + 2.5, w, 3);
  }

  // ---------- the lens ----------
  // A round picture that shows a small place larger. from: that place on the specimen
  function look(c, x, y, r, from, back, picture) {
    if (from) { dash(c, [[x, y], from], 'rgba(16,40,47,.45)', 2); disc(c, from[0], from[1], 4, RED); }
    disc(c, x + 3, y + 5, r + 5, 'rgba(12,44,46,.25)'); c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); c.fillStyle = back; c.fillRect(x - r, y - r, 2 * r, 2 * r); picture(); c.restore(); ring(c, x, y, r, '#0f5c6b', 5); ring(c, x, y, Math.max(0, r - 3), 'rgba(255,255,255,.7)', 1.4);
  }
  // A lens on a ruler.  value: mm;  u: how wide one of them is
  function scale(c, x, y, r, from, value, u) {
    look(c, x, y, r, from, '#fffdf6', () => {
      box(c, x - r, y - 14, 2 * r, 2 * r, 0, '#ffe9a8');
      for (let v = Math.max(0, Math.floor(value - r / u) - 1); v <= value + r / u + 1; v++) { const d = (v - value) * u, l = v % 10 === 0; line(c, [[x + d, y - 14], [x + d, y + (l ? 5 : v % 5 === 0 ? 1 : -4)]], INK, l ? 2 : 1.4); if (l && Math.abs(d) < r - 14) text(c, String(v), x + d, y + 17, 18, INK); }
      line(c, [[x, y - r], [x, y - 8]], RED, 2.5);
    }); label(c, 'mm', x, y + r + 2);
  }
  function watch(c, x, y, r, s) { box(c, x - 7, y - r - 14, 14, 14, 3, '#33454f'); look(c, x, y, r, null, '#24343c', () => { box(c, x - r * 0.78, y - r * 0.34, r * 1.56, r * 0.72, 6, '#cfe0c4'); text(c, s.toFixed(1), x, y + 2, r * 0.62, '#14251a'); }); label(c, 's', x, y + r + 2); }

  // ---------- pictures in the lens, in a box of 100 x 100: [ground, strokes]. Each belongs to one thing that can be seen. A specimen that would not look like it has its own: 'alike umbel' ----------
  const PALE = '#eef6e6', SKY = '#d5e9f2', NIGHT = '#2c3a63', SOIL = '#8a5c34', SE = '#97703c', LEAFG = '#8cc152>#3f7a34', EDGE = '#2f5a27', NO = [['M22 22L78 78M78 22L22 78', null, '#b8322c', 9]];
  const arrow = (x, y, a, col = RED, s = 1) => put(x, y, a, s, [['M0 0L20 0M12 -7L21 0L12 7', null, col, 3.4]]);
  const rings = k => [PALE, [c => { c.translate(50, 50); const on = (i, col) => (i === k ? col : '#dfe3d4'), ed = i => (i === k ? INK : '#b4baa4'); draw(c, [...spray(5, i => put(0, 0, i * 72 + 36, 1, [[`M-15 -34Q0 -56 15 -34Q0 -38 -15 -34z`, on(0, '#5c9440'), ed(0), 1.8]])), ...spray(5, i => put(0, 0, i * 72, 1, [[`M-16 -24Q0 -52 16 -24Q0 -28 -16 -24z`, on(1, '#ee7aa4'), ed(1), 1.8]])), [spray(10, i => dot(19 * Math.sin(i * TAU / 10), 19 * Math.cos(i * TAU / 10), 4.2)).join(''), on(2, '#f2b81c'), ed(2), 1.6], [dot(0, 0, 10), on(3, '#7fb04c'), ed(3), 2]]); }]];
  const moon = [dot(76, 22, 11), '#fbf0c0'], scent = (col, n) => spray(n, i => [`M${26 + i * 48 / Math.max(1, n - 1)} 62c-9 -10 9 -16 0 -26s9 -14 2 -22`, null, col, 4.4]), nose = [...spray(5, i => put(50, 86, -60 + i * 30, 1, [petal(0, 26, 16, '#fff>#e4dcf0', '#77648c')])), [dot(50, 86, 7), '#f2c83c', SE, 1.4]];
  const tag = list => ['#e9dfc2', [['M10 26L78 14L90 30L92 78L16 88z', '#fffdf2', '#8a7a4c', 2.4], [dot(82, 27, 4), '#8a7a4c'], ...list]], bud = open => [open ? c => { c.translate(44, 58); draw(c, [...spray(5, i => petal(i * 72, 25, 24, '#fbd0df>#ee8ab0', '#8f2c58')), ...spray(5, i => grain(i * 72 + 36, 6, 13, '#f2b81c'))]); } : ['M44 80C26 70 28 42 44 28C60 42 62 70 44 80z', '#a9cf62>#5c9440', EDGE, 2.2], open ? ['M20 40l0 .1M26 32l0 .1M66 38l0 .1M70 50l0 .1M22 74l0 .1M64 76l0 .1', null, '#e0a01c', 5] : ['M44 30C38 46 38 62 44 78', null, EDGE, 1.6]], scissors = [['M58 34L88 62M58 62L88 34', null, '#5f7480', 4.4], [dot(54, 30, 5) + dot(54, 66, 5), null, '#5f7480', 3.4]];
  const maizeCut = hue => [['M50 6C80 8 92 36 86 64C80 84 64 92 50 97C36 92 20 84 14 64C8 36 20 8 50 6z', hue, '#8a5608', 3], ['M50 40C60 42 64 56 60 70C57 82 54 88 50 92C46 88 43 82 40 70C36 56 40 42 50 40z', '#fffbe4', SE, 1.6]];
  const young = (up, low) => [SKY, [['M0 60L100 60L100 100L0 100z', SOIL], ['M0 60L100 60', null, '#5c3818', 3], ...up, ...low]], rootlet = (x, y) => [`M${x} ${y}l-2 18M${x} ${y + 4}l-10 10M${x} ${y + 4}l10 10`, null, '#f4ecd0', 2.6], pair = (x, y, a = 60) => [put(x, y, -a, 1, [[oval(0, -11, 7, 12), '#eadca4>#c4ac64', '#7d6428', 1.8]]), put(x, y, a, 1, [[oval(0, -11, 7, 12), '#eadca4>#c4ac64', '#7d6428', 1.8]])];
  const hook = col => [['M46 72C44 30 50 14 60 14C70 14 72 24 70 38', null, col, 10], [oval(70, 42, 6, 8), '#33302c', '#0c0a08', 1.6]], blade = col => [leaf(50, 42, 0, 34, 12, 'parallel'), leaf(50, 44, 40, 28, 11, 'parallel'), ['M44 76L44 46Q50 32 56 46L56 76z', col, EDGE, 2]], taproot = ['M50 58C52 72 48 84 50 98M50 76l-12 8M50 82l12 8', null, '#f4ecd0', 5], corn = [oval(50, 82, 12, 9), '#eba01c', '#8a5608', 2];
  const rays = stem('M50 100L50 72M50 72L12 30M50 72L30 18M50 72L50 12M50 72L70 18M50 72L88 30', 4.4), plate = red => [stem('M50 100L50 70', 9), ['M12 50C20 78 80 78 88 50z', '#6fae4c', EDGE, 2.4], ...red, ...spray(9, i => floret(16 + i * 8.5, 46, 0, 0.5))];
  const wood = [['M0 40L100 40L100 100L0 100z', '#a08260>#6b5034', '#33200c', 2.4]], vessels = [['M50 0L50 100', null, '#4f8fd0', 14], ['M74 0L74 100', null, '#e8a02c', 14], ['M50 0L50 100M74 0L74 100', null, 'rgba(255,255,255,.4)', 4]];
  const cloth = [spray(9, i => `M0 ${8 + i * 11}q6 -8 12.5 0t12.5 0t12.5 0t12.5 0t12.5 0t12.5 0t12.5 0t12.5 0`).join(''), null, '#7a8fae', 4], fuzz = '#aebdd2', burrs = (x, y, a) => put(x, y, a, 1, [['M-5 24C-9 10 -8 -8 -4 -18L4 -18C8 -8 9 10 5 24z', '#7a6238>#40301a', '#241808', 2], ['M-3 -18L-9 -36M3 -18L9 -36M-7 -30l-6 4M7 -30l6 4', null, '#33240f', 3.4]]);
  const PIC = {
    parts: {
      place: { outer: rings(0), second: rings(1), third: rings(2), centre: rings(3) },
      has: {
        nothing: [PALE, [['M30 50L70 50', null, '#97a088', 6]]], dust: ['#fdf3cc', [c => { for (let i = 0; i < 40; i++) draw(c, [[dot(i * 61.8 % 101, i * i * 7.3 % 99, 5.4), '#f2b81c', '#97700c', 1.3]]); }]], caught: ['#dcebb0', [['M0 56C20 40 36 60 50 48C66 38 80 58 100 46L100 100L0 100z', '#b4cf5c>#7fa034', '#4f6a1c', 2.4], [dot(22, 42, 7) + dot(50, 40, 7) + dot(78, 44, 7) + dot(64, 32, 7), '#f2b81c', '#97700c', 1.6]]],
        eggs: ['#a6cf6a', [['M20 96C6 60 30 24 50 6C70 24 94 60 80 96z', '#eef7d4', '#5c8a3c', 3], [oval(38, 48, 9, 12) + oval(62, 48, 9, 12) + oval(36, 76, 9, 12) + oval(64, 76, 9, 12), '#fffdf2', '#8a9a4c', 2.4]]], cell: ['#eef7d4', [[oval(50, 52, 38, 42), '#fbf6dc', '#8a9a4c', 4], [oval(50, 54, 22, 29), '#e4efc4', '#8a9a4c', 2.4], [dot(50, 72, 8), '#e88a5c', '#8a3f1c', 2], [dot(50, 72, 3), '#8a3f1c'], [dot(42, 48, 3) + dot(58, 48, 3) + dot(50, 34, 3), '#a8b46a']]]
      }
    },
    family: {
      stamens: {
        on5: ['#c9b4ea', [['M0 0L100 0L100 100L0 100z', '#a98ad8'], c => { c.translate(50, 50); draw(c, spray(5, i => put(0, 0, i * 72, 1, [['M0 -44L0 -24', null, '#e8dcff', 5], [oval(0, -22, 7, 14), '#ffe05a>#e0a01c', '#7d5210', 1.8]]))); }]],
        ten: [PALE, [['M22 96C20 66 24 50 34 42L62 42C70 50 72 66 70 96z', '#f7f0dc', '#8a7a5c', 2.4], ...spray(9, i => put(28 + i * 4.8, 44, -28 + i * 7, 1, [['M0 0L0 -20', null, '#8a7a5c', 2], [oval(0, -24, 3.4, 5), '#f2b81c', '#7d5210', 1.2]])), ['M84 96C86 70 84 50 78 30', null, '#8a7a5c', 3.4], [oval(77, 25, 4.4, 6.4), '#f2b81c', '#7d5210', 1.4]]],
        six: ['#ffd9ae', [c => { c.translate(50, 54); draw(c, spray(6, i => grain(i * 60 + 30, 9, 34, '#b5521c'))); draw(c, [[dot(0, 0, 8), '#a9cf62', EDGE, 1.8]]); }]], fourtwo: ['#fff1a8', [...[-26, -10, 10, 26].map((d, i) => put(50 + d * 0.7, 88, d * 0.3, 1, [['M0 0L0 -56', null, '#a8b46a', 4], [oval(0, -62, 6, 11), '#f2b81c', '#7d5210', 1.6]])), ...[-38, 38].map(d => put(50 + d * 0.6, 88, d * 0.9, 1, [['M0 0L0 -24', null, '#a8b46a', 4], [oval(0, -30, 6, 10), '#f2b81c', '#7d5210', 1.6]]))]],
        many: ['#f7a0a0', [['M50 100L50 8', null, '#8f2c38', 18], ['M50 100L50 8', null, '#ffd9cc', 14], ...spray(18, i => put(50, 84 - i * 4, i % 2 ? 64 : -64, 1, [['M0 -4L0 -20', null, '#8f2c38', 1.8], [dot(0, -23, 4.2), '#ffd84a', '#8f6410', 1.2]]))]]
      },
      ovary: {
        thick: [PALE, [[dot(50, 50, 40), '#b4d87c', EDGE, 3], ['M20 40C24 24 66 14 78 34C70 42 58 44 48 48C36 52 24 54 20 40zM80 60C76 76 34 86 22 66C30 58 42 56 52 52C64 48 76 46 80 60z', '#f7fbe4', '#5c8a3c', 2.4], [oval(50, 50, 15, 9), '#8cc152', '#5c8a3c', 2], ...seedAt([[34, 40], [44, 32], [58, 30], [66, 36], [66, 60], [56, 68], [42, 70], [34, 64]], 5, 4)]],
        one: [PALE, [['M50 8C74 20 76 70 50 94C24 70 26 20 50 8z', '#b4d87c', EDGE, 3], ['M50 20C64 32 66 66 50 82C34 66 36 32 50 20z', '#f7fbe4', '#5c8a3c', 2.4], ['M50 20L50 34', null, '#5c8a3c', 4], ...seedAt([[50, 42]], 9, 11, '#d9ecac', '#5c8a3c')]],
        three: [PALE, [c => { c.translate(50, 52); draw(c, [...spray(3, i => petal(i * 120, 46, 66, '#b4d87c', EDGE)), ...spray(3, i => put(0, 0, i * 120, 1, [[oval(0, -24, 13, 14), '#f7fbe4', '#5c8a3c', 2.2], ...seedAt([[-5, -20], [5, -20]], 5, 6)]))]); }]],
        thin: [PALE, [[dot(50, 50, 40), '#b4d87c', EDGE, 3], [dot(50, 50, 32), '#f7fbe4', '#5c8a3c', 2], ['M50 18L50 82', null, '#97a86a', 2], ...seedAt([[42, 27], [58, 27], [42, 73], [58, 73]], 6, 5), ['M50 18l-8 6M50 18l8 6M50 82l-8 -6M50 82l8 -6', null, '#5c8a3c', 2.4]]],
        five: [PALE, [c => { c.translate(50, 50); draw(c, [[dot(0, 0, 42), '#b4d87c', EDGE, 3], ...spray(5, i => put(0, 0, i * 72, 1, [[oval(0, -24, 10, 12), '#f7fbe4', '#5c8a3c', 2.2], ...seedAt([[-4, -20], [4, -20]], 4, 4.4)]))]); }]]
      },
      veins: { net: [PALE, [leaf(50, 104, 0, 106, 92)]], parallel: [PALE, [leaf(50, 106, 0, 112, 56, 'parallel')]] }
    },
    inflo: {
      tip: { young: [SKY, [[34, 74, -24], [66, 74, 24], [50, 86, 0]].map(([x, y, a]) => put(x, y, a, 3.4, [floret(0, 0, 0, 0.34), ['M0 -14C-2 -10 -2 -6 0 0M0 -14C2 -10 2 -6 0 0', null, EDGE, 0.6], [dot(0, -14, 1.2), '#f7a9c4']]))], old: [SKY, [stem('M50 100L50 66', 6), put(50, 66, 0, 2.3, [floret(0, 0, 0, 1.4, '#fff>#e4dcf0', '#77648c')])]] },
      stalks: {
        alike: [PALE, [stem('M50 100L50 8M50 84L18 62M50 84L82 62M50 50L18 28M50 50L82 28', 5), ...[[18, 60], [82, 60], [18, 26], [82, 26]].map(([x, y]) => floret(x, y, 0, 1))]], 'alike umbel': [PALE, [rays, ...[[12, 30], [30, 18], [50, 12], [70, 18], [88, 30]].map(([x, y]) => floret(x, y + 6, x - 50, 0.7, '#fff>#e4ecd0', '#6b7a5c'))]], 'none head': [PALE, plate([])], none: [PALE, [stem('M50 100L50 6', 12), ...spray(6, i => floret(i % 2 ? 57 : 43, 90 - i * 14, i % 2 ? 66 : -66, 1.2, '#e49ac4>#b04a86', '#6b1c4c'))]],
        steps: [PALE, [stem('M50 100L50 40M50 92C30 84 14 60 14 38M50 92C70 84 86 60 86 38M50 72C40 66 32 54 32 38M50 72C60 66 68 54 68 38', 4.4), ...[14, 32, 50, 68, 86].map(x => floret(x, 38, 0, 0.8, '#fff>#d8dcec', '#6b7494'))]],
        pair: [PALE, [stem('M50 100L50 30M50 74C34 72 20 60 18 44M50 74C66 72 80 60 82 44', 6), floret(50, 32, 0, 1.6, '#fff>#e4dcf0', '#77648c'), floret(18, 44, 0, 0.4, '#fff>#e4dcf0', '#77648c'), floret(82, 44, 0, 0.4, '#fff>#e4dcf0', '#77648c')]], single: [PALE, [stem('M34 100L30 34M33 74C54 72 74 60 78 42', 6), floret(30, 36, 0, 1.6, '#a8c4f4>#5c84d0', '#2c4a8c'), floret(78, 44, 0, 0.6, '#a8c4f4>#5c84d0', '#2c4a8c')]]
      },
      axis: {
        long: [SKY, [['M50 104L50 8', null, RED, 14], [spray(7, i => dot(i % 2 ? 53 : 47, 90 - i * 12, 3)).join(''), '#ffd9e8']]], point: [SKY, [rays, [dot(50, 72, 8), RED]]],
        disc: [SKY, plate([['M12 50L88 50', null, RED, 8]])], ends: [SKY, [['M50 98L50 46', null, RED, 11], put(50, 44, 0, 2, [floret(0, 0, 0, 1.4, '#fff>#e4dcf0', '#77648c')]), arrow(20, 24, 90), arrow(80, 24, 90)]]
      }
    },
    agent: {
      smell: { nosmell: [SKY, [...nose, ['M30 20L70 52M70 20L30 52', null, '#b8322c', 7]]], fresh: ['#e4f4fb', [[dot(78, 20, 11), '#ffd84a', '#e0a01c', 2], ...nose, ...scent('#6fb8d9', 2)]], musty: [NIGHT, [moon, ...nose, ...scent('#a89a5c', 3)]], heavy: [NIGHT, [moon, ...nose, ...scent('#f7a0dc', 5)]] },
      sweet: { dry: ['#e4ebcf', [['M22 8C26 60 36 90 50 92C64 90 74 60 78 8', '#fffdf2', '#8a9474', 3.4], ['M38 40L62 64M62 40L38 64', null, '#b8322c', 6]]], some: ['#c9cff7', [['M10 8C26 60 36 90 50 92C64 90 74 60 90 8', '#eef0ff', '#4f58c4', 3.4], ['M39 80C46 74 54 74 61 80C58 88 54 92 50 92C46 92 42 88 39 80z', '#f7b52c', '#a86c08', 1.8]]], much: ['#ffd0c0', [['M34 2C34 50 34 88 50 94C66 88 66 50 66 2', '#fff0e8', '#a83c2c', 3.4], ['M35 44C44 38 56 50 65 44C65 74 62 90 50 94C38 90 35 74 35 44z', '#f7b52c', '#a86c08', 2]]] },
      dust: { clouds: [SKY, [c => { for (let i = 0; i < 70; i++) draw(c, [[dot(i * 61.8 % 101, i * i * 7.3 % 97, 3), '#f4e08c', '#b89a34', 0.9]]); }, arrow(30, 50, -10, '#4f8fb0', 1.8)]], sticky: ['#fdf0d4', [['M50 50L30 34M50 50L74 30M50 50L52 78M30 34L52 78M74 30L52 78', null, '#e8c46a', 5], ...[[30, 34], [74, 30], [52, 76]].map(([x, y]) => c => { c.translate(x, y); draw(c, [[spray(10, i => `M0 0L${19 * Math.cos(i * 0.628)} ${19 * Math.sin(i * 0.628)}`).join(''), null, '#97700c', 2.4], [dot(0, 0, 14), '#f2b81c', '#97700c', 2]]); })]] },
      catch: { feather: [SKY, [['M50 100C50 70 40 40 22 10M50 100C52 70 62 40 80 10', null, '#c9864a', 4], [spray(9, i => { const y = 84 - i * 8, d = 1 + i * 2.8; return `M${50 - d} ${y}l-13 -3M${50 - d} ${y}l11 -9M${50 + d} ${y}l13 -3M${50 + d} ${y}l-11 -9`; }).join(''), null, '#e0ac74', 2.4], [dot(20, 34, 3) + dot(66, 24, 3) + dot(84, 40, 3) + dot(38, 60, 3), '#f4e08c', '#b89a34', 1]]], small: [PALE, [['M50 100L50 46', null, EDGE, 10], ['M50 100L50 46', null, '#b9dc86', 6], [oval(50, 40, 15, 10), '#d8e87a>#93b83c', '#4f6a1c', 2.4], ['M42 36C46 33 50 32 54 33', null, '#fff', 3.4]]] }
    },
    cross: {
      anthers: { shut: tag([...bud(false), ...scissors]), burst: tag([...bud(true), ...scissors]), left: tag([c => { c.translate(50, 52); draw(c, [...spray(5, i => petal(i * 72, 32, 30, '#fbd0df>#ee8ab0', '#8f2c58')), ...spray(5, i => grain(i * 72 + 36, 7, 17, '#f2b81c'))]); }]) },
      bag: { whole: [SKY, [['M22 10C36 4 64 4 78 10L82 78C70 84 60 86 56 92L44 92C40 86 30 84 18 78z', '#f4e8c8>#dccc9c', '#97804c', 2.6], ['M34 12L30 78M66 12L70 78', null, 'rgba(151,128,76,.5)', 2], ['M40 91L60 91', null, '#b8322c', 6], stem('M50 100L50 94', 6)]], nobag: [SKY, [stem('M50 100L50 60', 6), c => { c.translate(50, 48); draw(c, spray(5, i => petal(i * 72, 34, 30, '#fbd0df>#ee8ab0', '#8f2c58'))); draw(c, [[dot(0, 0, 6), '#a9cf62', EDGE, 1.6]]); }, ['M8 20l0 .1M20 30l0 .1M84 18l0 .1M92 40l0 .1M12 60l0 .1M88 70l0 .1M72 8l0 .1', null, '#e0a01c', 6]]] },
      brush: { chosen: tag([['M74 26L52 48', null, '#7a5a34', 6], ['M54 44C44 48 36 58 32 72C44 68 54 60 58 50z', '#d9b88a>#8a6a42', '#4d3414', 1.8], ['M26 78l0 .1M34 80l0 .1M42 76l0 .1M30 68l0 .1', null, '#e0a01c', 6]]), nobrush: tag([['M74 26L52 48', null, '#7a5a34', 6], ['M54 44C44 48 36 58 32 72C44 68 54 60 58 50z', '#d9b88a>#8a6a42', '#4d3414', 1.8], ['M24 26L84 78', null, '#b8322c', 7]]) },
      pods: { seeds: [PALE, [stem('M50 0L50 18', 6), ['M50 14C76 26 80 74 50 96C20 74 24 26 50 14z', '#b9d878>#6a9c3c', EDGE, 2.6], ['M50 26C66 36 68 68 50 84C32 68 34 36 50 26z', '#f7fbe4', '#5c8a3c', 2], ...seedAt([[44, 42], [56, 42], [43, 56], [57, 56], [45, 70], [55, 70]], 6, 5, '#6b4422', '#2c1808')]], empty: [PALE, [stem('M50 0L50 44', 6), ['M43 44L57 44', null, '#7d5a34', 5], put(38, 82, 70, 1, [petal(-30, 26, 18, '#e2c4a4>#a8805c', '#6b4a2c'), petal(0, 28, 18, '#e2c4a4>#a8805c', '#6b4a2c'), petal(30, 26, 18, '#e2c4a4>#a8805c', '#6b4a2c')])]] }
    },
    fruit: {
      wall: { soft: ['#f7b08a', [['M0 0L100 0L100 22L0 22z', '#d4402c'], ['M0 22L100 22', null, '#8a1c10', 3], ...[[24, 46], [64, 40], [44, 72], [82, 74], [14, 82]].map(([x, y]) => [`M${x} ${y - 14}C${x + 9} ${y - 2} ${x + 10} ${y + 8} ${x} ${y + 9}C${x - 10} ${y + 8} ${x - 9} ${y - 2} ${x} ${y - 14}z`, '#fde4d0>#f2946c', '#c4603c', 1.8])]], dry: ['#e9dfc2', [['M0 34L100 34L100 58L0 58z', '#c9ae74>#97783c', '#4d3914', 2.6], ['M12 34L22 58M34 34L30 46L40 58M58 34L66 58M82 34L76 44L86 58', null, '#4d3914', 1.8], ['M10 74l14 -5l6 9zM52 78l16 -8l2 12zM80 70l12 4l-10 7z', '#b8995c', '#4d3914', 1.4]]] },
      opens: { closed: [PALE, [[oval(50, 52, 34, 38), '#c4d49a>#8fa85c', '#4f6418', 3], ['M50 14L50 4', null, '#5f4724', 5]]], two: [PALE, [['M50 94C20 70 14 34 34 6C44 34 48 60 50 94zM50 94C80 70 86 34 66 6C56 34 52 60 50 94z', '#d9c07c>#a8843c', '#5f4720', 2.6], ...seedAt([[34, 34], [38, 52], [44, 70]], 6, 5, '#c4543c', '#5c1c10'), arrow(24, 20, 180), arrow(76, 20, 0)]], slits: [PALE, [c => { c.translate(50, 52); draw(c, [...spray(5, i => put(0, 0, i * 72, 1, [['M0 -4C-14 -14 -16 -34 0 -46C16 -34 14 -14 0 -4z', '#d9c894>#a8905c', '#4d3f1c', 2.4], ['M0 -10L0 -40', null, '#4d3f1c', 2]])), [dot(0, 0, 7), '#8f7a44', '#4d3f1c', 2]]); }]] },
      inside: { loose: [PALE, [['M50 4C76 28 82 64 68 92C60 98 40 98 32 92C18 64 24 28 50 4z', '#4d4438', '#15110c', 3], ['M50 16C70 36 74 64 62 86C56 90 44 90 38 86C26 64 30 36 50 16z', '#fffdf6'], ['M50 36C62 50 64 66 56 78C52 82 48 82 44 78C36 66 38 50 50 36z', '#e6cf98>#c4a45c', SE, 2.4], arrow(24, 58, 0, RED, 0.7), arrow(76, 58, 180, RED, 0.7)]], grown: [PALE, maizeCut('#ffd96a')] }
    },
    spread: { water: { weeks: [SKY, [['M0 52C16 44 34 60 50 52C66 44 84 60 100 52L100 100L0 100z', '#6fb0d0>#2f6f9c'], [oval(50, 46, 26, 22), '#b8a86a>#7a6434', '#40300c', 2.6], ['M0 60C16 52 34 68 50 60C66 52 84 68 100 60L100 100L0 100z', 'rgba(79,143,184,.8)']]], soon: [SKY, [['M0 24C16 16 34 32 50 24C66 16 84 32 100 24L100 100L0 100z', '#6fb0d0>#2f6f9c'], [oval(50, 78, 18, 13), '#8a6a3c', '#33200c', 2.6], arrow(50, 38, 90, '#fff'), [dot(36, 58, 3) + dot(64, 52, 4) + dot(32, 44, 3), 'rgba(255,255,255,.7)']]] }, cloth: { sticks: [fuzz, [cloth, burrs(34, 48, 130), burrs(68, 60, -150)]], off: [fuzz, [['M0 0L100 0L100 54L0 54z', '#aebdd2'], c => { c.beginPath(); c.rect(0, 0, 100, 54); c.clip(); draw(c, [cloth]); }, ['M0 56L100 56L100 100L0 100z', '#eef6e6'], arrow(50, 58, 90), ['M20 92L80 92', null, '#97a088', 4]]] } },
    seed: {
      iodine: { blue: ['#f4e8c8', [['M50 6C40 22 34 28 34 36C34 46 42 50 50 50C58 50 66 46 66 36C66 28 60 22 50 6z', '#c4762c>#8a4210', '#4d2408', 2.4], [oval(50, 78, 38, 17), '#1c2254>#10142e', '#0a0c1c', 2.4]]], yellow: ['#f4e8c8', [['M50 6C40 22 34 28 34 36C34 46 42 50 50 50C58 50 66 46 66 36C66 28 60 22 50 6z', '#c4762c>#8a4210', '#4d2408', 2.4], [oval(50, 78, 38, 17), '#e8bc5c>#c98e2c', '#8a5a14', 2.4]]] },
      later: {
        splits: [PALE, [['M50 8C80 20 88 60 66 92L56 60L64 48L50 34z', '#c4684a>#8f3220', '#4d140a', 2.6], ['M50 8C20 20 12 60 34 92L46 62L38 48L50 34z', '#c4684a>#8f3220', '#4d140a', 2.6]]], joined: [PALE, [['M0 8L100 8L100 30L0 30z', '#b9d878>#6a9c3c', EDGE, 2.4], ['M50 28L50 52', null, '#5c8a3c', 9], [oval(50, 74, 28, 22), '#c4684a>#8f3220', '#4d140a', 2.6]]], drinks: [SKY, [['M0 64L100 64L100 100L0 100z', '#c4684a>#8f3220', '#4d140a', 2.4], ['M42 64L58 64L55 84L45 84z', '#33100a'], ['M50 14C42 28 38 34 38 42C38 50 44 54 50 54C56 54 62 50 62 42C62 34 58 28 50 14z', '#8fd0f0>#3f8fc4', '#1c5a84', 2.4]]],
        shrinks: [PALE, [[oval(24, 50, 20, 32), '#fff0b4>#e6c46a', SE, 2.4], arrow(46, 50, 0), [oval(82, 50, 9, 14), '#e6d6a8>#b89a5c', SE, 2.4]]], up: young([stem('M50 78L50 34', 6), leaf(50, 38, -40, 28, 18), leaf(50, 38, 40, 28, 18), arrow(82, 44, -90)], [[oval(50, 80, 14, 9), '#c4684a', '#4d140a', 2]]), 'up mplumule': young([...blade('#cfe08c'), arrow(82, 44, -90)], [corn]), 'down mradicle': young([], [[oval(50, 48, 14, 12), '#eba01c', '#8a5608', 2], taproot, arrow(82, 66, 90)]), down: young([], [[oval(50, 48, 18, 12), '#c4684a', '#4d140a', 2], taproot, arrow(82, 66, 90)]), passes: ['#fff0b4', [['M56 0C34 30 34 70 56 100L74 100C56 70 56 30 74 0z', '#e6d49a', SE, 2.4], arrow(8, 26, 0), arrow(8, 50, 0), arrow(8, 74, 0), arrow(70, 50, 0)]]
      }
    },
    sprout: {
      leaves: { above: young([stem('M50 70L50 36', 6), ...pair(50, 38), arrow(16, 26, 0)], [rootlet(50, 70)]), 'above onion': young([...hook('#8cc152'), arrow(12, 26, 0)], [rootlet(46, 72)]), 'below maize': young(blade('#cfe08c'), [corn, rootlet(50, 88), arrow(16, 82, 0)]), below: young([stem('M50 78L50 26', 5), leaf(50, 30, -40, 22, 13), leaf(50, 30, 40, 22, 13)], [[oval(62, 80, 13, 11), '#eadca4>#c4ac64', '#7d6428', 2], arrow(22, 80, 0)]) },
      number: { two: [PALE, [put(50, 88, 0, 2.4, pair(0, 0, 34))]], one: [PALE, [put(50, 92, 0, 3, [[oval(0, -13, 8, 13), '#eadca4>#c4ac64', '#7d6428', 1]])]] },
      grew: { under: young([['M50 72L50 34', null, RED, 11], ...pair(50, 34), leaf(50, 30, 0, 18, 9)], [rootlet(50, 72)]), over: young([['M50 78L50 24', null, RED, 11], leaf(50, 26, -40, 22, 13), leaf(50, 26, 40, 22, 13)], [[oval(64, 82, 12, 10), '#eadca4>#c4ac64', '#7d6428', 2], rootlet(50, 78)]), leaf: young(hook(RED), [rootlet(46, 72)]), sheath: young(blade(RED), [corn]) }
    },
    kinds: {
      veins: {
        noveins: [PALE, [['M50 6C84 14 90 74 50 94C10 74 16 14 50 6z', '#a8d07a>#7fb04c', EDGE, 2.6], ['M30 40l0 .1M52 28l0 .1M66 46l0 .1M38 62l0 .1M60 68l0 .1M50 48l0 .1', null, 'rgba(47,90,39,.35)', 7]]], fork: [PALE, [['M12 96C2 50 24 10 50 6C76 10 98 50 88 96z', '#8cc152>#4f8c34', EDGE, 2.6], ['M50 96L50 14M50 80L36 66L22 62M36 66L30 48M50 80L64 66L78 62M64 66L70 48M50 50L40 38L30 34M40 38L40 24M50 50L60 38L70 34M60 38L60 24', null, '#eaf7cc', 3.4]]],
        needle: [PALE, [put(50, 100, 14, 1, [['M-8 0L-7 -80L0 -98L7 -80L8 0z', '#4f9c6a>#2c5f3c', '#1c4028', 2.4], ['M0 0L0 -86', null, '#cdeccc', 3]]), put(38, 100, -16, 1, [['M-8 0L-7 -80L0 -98L7 -80L8 0z', '#4f9c6a>#2c5f3c', '#1c4028', 2.4], ['M0 0L0 -86', null, '#cdeccc', 3]])]]
      },
      make: {
        join: [SKY, [['M0 18L100 18L100 42L0 42zM0 60L100 60L100 84L0 84z', '#d9efb4', '#3f7a34', 2.6], ['M18 41L18 61L34 61L34 41M64 41L64 61L80 61L80 41', '#d9efb4', '#3f7a34', 2.6], ['M50 18L50 42M50 60L50 84', null, '#3f7a34', 2.6], [oval(26, 72, 13, 9) + oval(72, 72, 13, 9), '#5c8a2c', '#2c4a14', 2.6]]], gills: ['#f2ddd0', [spray(8, i => `M${2 + i * 13} 0L${10 + i * 11.5} 66`).join(''), null, '#8a4a3c', 6], ['M14 78l0 .1M26 88l0 .1M38 76l0 .1M50 90l0 .1M62 78l0 .1M74 88l0 .1M86 76l0 .1M44 98l0 .1M20 98l0 .1M80 98l0 .1', null, '#5c2c20', 7]],
        bits: ['#d9e4cc', [['M0 70C20 60 80 60 100 70L100 100L0 100z', '#a8bca4', '#4f6a58', 2.4], ...[[24, 46], [54, 34], [78, 52], [46, 60]].map(([x, y]) => put(x, y, 0, 1, [[dot(-4, -2, 5) + dot(4, 1, 5) + dot(-1, 6, 4), '#5cac3c', '#2f6a1c', 1.4], ['M-12 -6C-4 -14 10 -12 12 -2C14 10 -2 14 -10 8C-16 2 -8 -8 2 -8', null, '#f7f7f0', 2.4]]))]], case: [SKY, [['M40 100C40 74 44 60 54 50', null, '#a8502c', 5], put(60, 42, 34, 1, [[oval(0, 0, 15, 24), '#d99a4c>#8a5418', '#4d2c08', 2.6], ['M-13 -14C-8 -20 8 -20 13 -14', null, '#4d2c08', 2.4]]), ['M80 14l0 .1M88 24l0 .1M72 8l0 .1M92 12l0 .1M84 6l0 .1', null, '#7a4a14', 5]]],
        dots: ['#cfe6b0', [['M8 100C-2 50 20 6 50 4C80 6 102 50 92 100z', '#a8d07a', EDGE, 2.6], ['M50 100L50 10', null, '#5c8a3c', 4], ...[[30, 38], [70, 38], [26, 62], [74, 62], [28, 86], [72, 86]].map(([x, y]) => [dot(x, y, 9), '#a8602c>#6b3414', '#40200c', 1.8]), ['M27 36l0 .1M33 40l0 .1M67 36l0 .1M73 40l0 .1M23 60l0 .1M29 64l0 .1M71 60l0 .1M77 64l0 .1M25 84l0 .1M31 88l0 .1M69 84l0 .1M75 88l0 .1', null, '#e0b07c', 4]]],
        cone: [PALE, [['M4 78C20 40 60 26 96 34C90 60 50 84 4 78z', '#c98e52>#8a5a28', '#40240c', 2.8], ...[[42, 54, 62], [66, 44, 68]].map(([x, y, a]) => put(x, y, a, 1, [['M0 0C-10 -8 -10 -30 0 -40C10 -30 10 -8 0 0z', '#f4e0b4', SE, 1.6], [oval(0, -2, 6, 8), '#5c3414', '#2c1808', 1.6]]))]], fruit: [PALE, [[dot(50, 52, 40), '#e8504a>#b01c1c', '#5c0a0a', 3], [dot(50, 52, 32), '#fdd9c0'], ...seedAt([[38, 40, 40], [62, 40, 140], [34, 60, 90], [66, 60, 90], [50, 72, 0], [50, 50, 0]], 8, 5, '#8a5a28', '#40240c')]]
      }
    },
    partner: {
      green: { pink: [SOIL, [['M0 30L100 44M20 34L20 100', null, '#c9b48a', 9], [dot(54, 58, 27), '#f2dcc4', '#7a5a3c', 3], [dot(54, 58, 20), '#e88a8c>#c45058', '#8a2c34', 2]]], grey: ['#e4ebdc', [c => { for (let i = 0; i < 9; i++) draw(c, [[`M${-10 + i * 13} 0C${10 + i * 13} 30 ${-16 + i * 13} 60 ${6 + i * 13} 100`, null, i % 2 ? '#a8b4a4' : '#c4cec0', 5]]); }, [dot(24, 44, 7) + dot(44, 56, 7) + dot(64, 42, 7) + dot(80, 60, 7) + dot(36, 70, 7) + dot(60, 74, 7), '#5cac3c', '#2f6a1c', 2]]], nogreen: ['#fdf3d4', [['M0 30C30 10 60 50 100 24M0 74C34 54 64 92 100 66', null, '#a8641c', 13], ['M0 30C30 10 60 50 100 24M0 74C34 54 64 92 100 66', null, '#f7c84a', 9]]], green: [PALE, [leaf(50, 96, -28, 84, 46, 'parallel'), leaf(50, 96, 30, 84, 46, 'parallel')]] },
      link: {
        knots: ['#8a5c34', [['M0 50C30 40 70 60 100 48', null, '#c9b48a', 12], ['M0 50C30 40 70 60 100 48', null, '#fbf3dc', 7], [oval(28, 32, 17, 15) + oval(66, 72, 21, 18), '#f2c4b4>#c9786c', '#7a3a30', 2.6], ['M60 68l5 2M70 66l5 2M64 78l5 1M74 76l4 3M58 76l0 3M24 28l5 2M32 34l4 2M22 36l4 1', null, '#fff4ec', 3.4]]], wraps: ['#e4ebdc', [[dot(50, 52, 23), '#6fbe4c>#3f8a24', '#2f6a1c', 2.6], ['M-4 30C20 10 50 22 74 24C92 28 88 58 78 74C62 88 34 90 24 72C14 50 28 30 60 30M0 80C24 96 60 96 104 84M100 14C90 40 98 60 84 78', null, '#8a9688', 8], ['M-4 30C20 10 50 22 74 24C92 28 88 58 78 74C62 88 34 90 24 72C14 50 28 30 60 30M0 80C24 96 60 96 104 84M100 14C90 40 98 60 84 78', null, '#eef2ea', 5]]],
        bothtubes: ['#d9ebbc', [...vessels, ['M-6 16C10 20 14 38 12 50C14 64 10 80 -6 86', '#f7c84a', '#a8641c', 2.6], ['M8 42L74 36L74 44L8 52zM8 56L50 62L50 68L8 64z', '#f7c84a', '#a8641c', 2]]], watertubes: ['#d9ebbc', [...vessels, ['M-6 16C10 20 14 38 12 50C14 64 10 80 -6 86', '#cfdc6a', '#6b7a1c', 2.6], ['M8 44L50 48L50 56L8 60z', '#cfdc6a', '#6b7a1c', 2]]], bark: [PALE, [...wood, ['M0 28C30 38 70 30 100 34', null, '#8a9474', 14], ['M0 28C30 38 70 30 100 34', null, '#eef0dc', 10], ['M20 60C40 54 60 66 90 58M10 82C40 76 60 88 96 80', null, '#33200c', 2]]]
      },
      host: { 'better lichen': ['#e4ebdc', [[dot(28, 66, 12) + dot(54, 78, 12) + dot(50, 48, 12), '#5cac3c', '#2f6a1c', 2], ['M8 40C30 20 60 30 70 50C80 74 60 98 30 88C8 80 6 56 20 50C40 40 60 60 70 90', null, '#a8b4a4', 5], arrow(84, 36, -90, '#2f8f5b')]], better: [SKY, [stem('M50 100L50 34', 7), leaf(50, 78, -62, 40, 26), leaf(50, 78, 62, 40, 26), leaf(50, 52, -48, 36, 22), leaf(50, 52, 48, 36, 22), leaf(50, 36, 0, 30, 18), arrow(80, 34, -90, '#2f8f5b')]], weaker: [SKY, [stem('M50 100C50 70 52 50 62 40', 6, '#a8a05c'), leaf(51, 76, -118, 34, 18, 'net', '#d9c86a>#a8883c'), leaf(52, 72, 122, 34, 18, 'net', '#d9c86a>#a8883c'), leaf(62, 40, 150, 30, 16, 'net', '#d9c86a>#a8883c'), arrow(80, 18, 90)]], same: [SKY, [stem('M50 100L50 34', 7), leaf(50, 74, -62, 38, 24), leaf(50, 74, 62, 38, 24), leaf(50, 40, 0, 34, 20), ['M68 22L84 22M68 32L84 32', null, INK, 4.4]]] }
    }
  };
  PIC.kinds.veins.net = PIC.family.veins.net; PIC.kinds.veins.parallel = PIC.family.veins.parallel; PIC.kinds.make.gills = [PIC.kinds.make.gills[0], PIC.kinds.make.gills.slice(1)];
  // Where the specimen itself is shown larger: x, y and radius in its box
  const all = (list, q) => Object.fromEntries(Object.keys(list).map(of => [of, q])), near = (list, r) => Object.fromEntries(Object.entries(list).map(([of, [x, y]]) => [of, [x, y, r]]));
  const ZOOM = {
    parts: { form: Object.assign(near(A.PIN, 26), { petal: [68, 90, 66], ovary: [160, 142, 32], ovule: [166, 154, 11], sepal: [110, 154, 40], stigma: [160, 46, 20], style: [160, 86, 18], filament: [128, 104, 20], anther: [113, 58, 22] }) },
    family: { petals: Object.assign(all(A.FAMILY, [108, 92, 90]), { faba: [108, 88, 80] }) }, agent: { petals: { maize: [160, 34, 52], sage: [232, 96, 74], coral: [140, 100, 78], baobab: [160, 106, 90], tobacco: [160, 90, 84] } },
    fruit: { inside: Object.assign(all(A.FRUIT, [234, 108, 72]), { bean: [228, 128, 82], okra: [226, 104, 84] }) },
    spread: { outside: { parachute: [160, 90, 84], winged: [180, 94, 100], coconut: [234, 102, 70], burr: [160, 40, 44], guava: [234, 108, 70], balsam: [234, 90, 82] } },
    seed: { form: { coat: [34, 100, 52], hilum: [267, 100, 32], micropyle: [267, 138, 13], cotyledon: [142, 104, 82], plumule: [142, 82, 30], radicle: [176, 114, 28], endosperm: [170, 60, 62], scutellum: [134, 134, 48], mplumule: [172, 104, 25], mradicle: [172, 150, 28] } },
    kinds: { body: Object.assign(all(A.KINDS, [160, 106, 104]), { conifer: [150, 110, 110], alga: [160, 108, 90] }), veins: { alga: [160, 108, 46], fungus: [160, 74, 56], lichen: [104, 112, 50] } }
  };
  const SPOT = { sprout: () => [160, 130], cross: b => ({ bag: [160, 90], pods: [160, 110] }[b.look] || [262, 172]), kinds: b => ({ alga: [150, 108], fungus: [160, 98], lichen: [104, 112], moss: [110, 100], fern: [118, 90], conifer: [244, 130], monocot: [168, 110], dicot: [160, 52] }[b.of]), partner: b => ({ nodule: [184, 98], lichen: [104, 112], cuscuta: [146, 136], mistletoe: [160, 146], orchid: [120, 148] }[b.of]), inflo: b => ({ cyme1: [96, 72], cyme2: [160, 68], head: [160, 90], umbel: [160, 128] }[b.of] || [160, 100]) };
  const listOf = b => ({ parts: () => A.HALF, family: () => A.FAMILY[b.of], inflo: () => A.INFLO[b.of], agent: () => A.AGENT[b.of], cross: () => A.cross(b.of), fruit: () => A.FRUIT[b.of], spread: () => A.SPREAD[b.of], seed: () => A.SEED[K.HOME.bean.includes(b.of) ? 'bean' : 'maize'], sprout: () => A.sprout(b.of, 2 * K.tall(b, b.of, b.look === 'd6' ? 6 : 8)), kinds: () => A.KINDS[b.of], partner: () => A.PARTNER[b.of] }[b.kind]());

  // ---------- a fruit that falls beside a rule of 2 m. q: how much of the way is done ----------
  function fall(c, g, b, q) {
    const W = big(g), x = W ? 424 : 56, y0 = W ? 116 : 290, y1 = W ? 372 : 396, y = y0 + (y1 - y0) * q; box(c, x - 6, y0, 9, y1 - y0, 1, '#ffe08a'); for (let i = 0; i <= 20; i++) line(c, [[x - 6, y0 + i * (y1 - y0) / 20], [x - (i % 10 ? 2 : -3), y0 + i * (y1 - y0) / 20]], '#6b5316', 1.2);
    label(c, '2 m', x - (W ? 0 : 6), y0 - 12, 14); label(c, '0', x - 2, y1 + 6, 12); line(c, [[x + 8, y1 + 1], [x + 90, y1 + 1]], '#97804c', 2); dash(c, [[x + 44, y0], [x + 44, y1]], 'rgba(16,40,47,.3)', 1.6); const two = b.of === 'coconut' || b.of === 'guava'; c.save(); c.beginPath(); c.rect(x + 10, y - 40, two ? 34 : 80, 60); c.clip(); at(c, x + (two ? 33 : 22), y - 26, 0.14, A.SPREAD[b.of]); c.restore();
  }

  // ---------- the bench ----------
  function bench(c, g, b) {
    const W = big(g), on = b.n ? 1 : b.busy ? ease(b.q) : 0, inst = K.inst(b), s = W ? 1.18 : 0.98, x0 = W ? 34 : 37, y0 = W ? 104 : 78, P = (x, y) => [x0 + x * s, y0 + y * s];
    c.fillStyle = 'rgba(12,44,46,.1)'; c.beginPath(); c.ellipse(...P(160, 198), 140 * s, 7, 0, 0, TAU); c.fill();
    if (inst === 'clock' && W) { at(c, 30, 120, 1.08, listOf(b)); fall(c, g, b, b.n ? 1 : b.busy ? b.q : 0); } else { at(c, x0, y0, s, listOf(b)); if (inst === 'clock') fall(c, g, b, b.n ? 1 : b.busy ? b.q : 0); }
    const pins = b.kind === 'parts' ? A.PIN : b.kind === 'seed' ? A.PINS : null;
    if (pins && b.secret) { const q = P(...pins[b.of]), t = [q[0] + (q[0] > P(240, 0)[0] ? -30 : 30) * s, q[1] - 32 * s]; line(c, [t, q], INK, 2.4); disc(c, ...q, 4, RED); label(c, b.name, t[0], Math.max(t[1], y0 + 6), 20); }
    else if (b.name) label(c, b.name, W ? 48 : 34, W ? 100 : 96, 24);
    if (inst === 'ruler') {   // a ruler on the soil, and the day
      const mm = 2 * s, [rx, ry] = P(214, 150); box(c, rx + 2, ry - 62 * mm + 3, 24, 62 * mm, 2, 'rgba(12,44,46,.25)'); box(c, rx, ry - 62 * mm, 24, 62 * mm, 2, '#ffe08a'); for (let i = 0; i <= 60; i += 2) line(c, [[rx, ry - i * mm], [rx + (i % 10 ? 6 : 11), ry - i * mm]], '#6b5316', 1.2); for (let i = 10; i <= 50; i += 10) text(c, String(i), rx + 17, ry - i * mm, 10, '#40300c');
      const [dx, dy] = P(262, 24); box(c, dx + 2, dy + 3, 46, 50, 5, 'rgba(12,44,46,.25)'); box(c, dx, dy, 46, 50, 5, '#fffdf6'); box(c, dx, dy, 46, 14, 5, '#c4442e'); text(c, b.look.slice(1), dx + 23, dy + 33, 28, INK);
    }
    const lx = W ? inst === 'clock' ? 558 : 532 : 296, ly = W ? 226 : 336, R = W ? inst === 'clock' ? 66 : 90 : 62, r = R * (b.n ? 1 : 0.35 + 0.65 * on);
    if (inst === 'clock') { watch(c, lx, ly, W ? R : 54, b.n ? K.number(b) : b.busy ? K.number(b) * b.q : 0); return; }
    if (!on) {   // the lens waits on the desk
      line(c, [[lx + 16, ly + 16], [lx + 40, ly + 40]], '#7a5a34', 9); disc(c, lx, ly, 24, 'rgba(214,236,242,.8)'); ring(c, lx, ly, 24, '#0f5c6b', 5); draw(c, [[`M${lx - 12} ${ly - 6}q5 -9 14 -8`, null, '#fff', 3]]); return;
    }
    if (inst === 'ruler') { const v = K.number(b); scale(c, lx, ly, r, P(210, 150 - 2 * v), v, W ? 11 : 7.5); return; }
    const has = K.TAB[b.kind][b.of][b.look], of = list => (list[b.kind] || {})[b.look] || {}, spot = of(ZOOM)[b.of], pic = !spot && (of(PIC)[has + ' ' + b.of] || of(PIC)[has]);
    const from = pins ? P(...pins[b.of]) : spot ? P(spot[0], spot[1]) : SPOT[b.kind] ? P(...SPOT[b.kind](b)) : P(b.kind === 'fruit' ? 84 : 160, b.kind === 'family' ? 100 : 108);
    look(c, lx, ly, r, from, pic ? pic[0] : '#f4f1e4', () => { if (pic) at(c, lx - r, ly - r, r / 50, pic[1]); else { const k = r / spot[2]; at(c, lx - spot[0] * k, ly - spot[1] * k, k, listOf(b)); } });
  }
  const api = { TALL, WIDE, room, bench, PIC, ZOOM };
  root.FlowersDraw = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
