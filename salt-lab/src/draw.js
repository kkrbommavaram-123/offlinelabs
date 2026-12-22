/* Pictures for the unknown salt lab: test tubes, gas papers, a flame, borax beads and a hot dry tube.
   No chemistry: it paints the observation that the kernel gives. The bench is a scene 640 units tall, scaled to the canvas.
   Every picture ends in a still state, so a page that is opened again shows the same result. */
(function (root) {
  const TAU = Math.PI * 2, NUM = '"OL Barlow", "Segoe UI", Roboto, sans-serif', INK = '#10282f', PINK = '#c4126a';
  const GLASS = 'rgba(30,66,76,.85)', CLEAR = [222, 240, 243];
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ease = (t, a, b) => { const q = clamp((t - a) / (b - a), 0, 1); return q * q * (3 - 2 * q); };
  const mix = (a, b, q) => a.map((v, i) => Math.round(v + (b[i] - v) * q)), rgb = (c, a = 1) => `rgba(${c.join()},${a})`;
  const layout = (W, H) => ({ k: H / 640, w: W / (H / 640) });

  function lin(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; }
  function box(c, x, y, w, h, r, fill) { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
  function line(c, pts, color, width) { c.strokeStyle = color; c.lineWidth = width; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); }
  function quad(c, pts, fill) { c.fillStyle = fill; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.fill(); }
  function disc(c, x, y, r, fill) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function text(c, s, x, y, size, color, align = 'center', font = NUM) { c.font = '600 ' + size + 'px ' + font; c.fillStyle = color; c.textAlign = align; c.textBaseline = 'middle'; c.fillText(s, x, y); }
  const noise = i => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };   // the same grains every time

  // Everything that stands still. It is painted once, on a canvas of its own.
  function room(c, sc) {
    const { w } = sc;
    c.fillStyle = lin(c, 0, 0, w, 400, ['#fff3cb', '#ffe193']); c.fillRect(0, 0, w, 420);
    c.fillStyle = lin(c, 0, 420, w, 560, ['#157383', '#0b5260']); c.fillRect(0, 418, w, 150);
    c.fillStyle = '#083f4b'; c.fillRect(0, 412, w, 7); c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(0, 410, w, 2);
    c.fillStyle = lin(c, 0, 548, 0, 590, ['#b26a38', '#c98149']); c.fillRect(0, 548, w, 42);
    c.fillStyle = lin(c, 0, 590, 0, 640, ['#8a4b25', '#6d3818']); c.fillRect(0, 590, w, 50);
    c.fillStyle = 'rgba(255,226,180,.5)'; c.fillRect(0, 589, w, 1.6);
    c.strokeStyle = 'rgba(70,30,8,.2)'; c.lineWidth = 1.2;
    for (let i = 0; i < 5; i++) { const y = 599 + i * 9; c.beginPath(); c.moveTo(0, y); for (let x = 0; x <= w; x += 60) c.quadraticCurveTo(x + 30, y + Math.sin(x * 0.02 + i * 2) * 4, x + 60, y + Math.sin(x * 0.013 + i) * 2); c.stroke(); }
    // a grey card, on which white and black solids can both be seen
    const cw = Math.min(w - 24, 430), cx = w / 2;
    quad(c, [[cx - cw / 2 + 12, 52], [cx + cw / 2 + 12, 52], [cx + cw / 2 + 12, 562], [cx - cw / 2 + 12, 562]], 'rgba(60,40,8,.18)');
    box(c, cx - cw / 2, 44, cw, 516, 10, lin(c, 0, 44, 0, 560, ['#b7cdd0', '#8fabb0'])); box(c, cx - cw / 2, 44, cw, 5, 2, 'rgba(255,255,255,.6)');
  }

  // ---------- colours of what can be seen ----------
  const SALT = { cWhite: [250, 252, 252], cBlue: [38, 112, 205], cGreen: [70, 160, 120], cPink: [205, 60, 95], cPale: [245, 205, 210], cYellow: [205, 140, 40] };
  const WATER = { Cu: [120, 190, 235], Ni: [140, 215, 175], Co: [240, 165, 185], Fe: [240, 205, 110] };   // the solution of each coloured ion
  const PPT = { pWhite: [252, 253, 253], pCloudy: [238, 243, 238], pWhiteEx: [252, 253, 253], pBrowning: [250, 246, 236], pYellow: [250, 208, 20], pBlack: [28, 26, 30], pBrown: [158, 74, 28], pFlesh: [246, 190, 165], pPrussian: [14, 40, 120], pChoc: [104, 50, 32],
    pRed: [222, 24, 48], pGreen: [128, 190, 140], pBluePink: [70, 110, 205], pPink: [235, 130, 160], agCl: [252, 253, 253], agBr: [250, 240, 180], agI: [244, 216, 70], brownPale: [240, 225, 200], lake: [60, 90, 190] };
  const LIQUID = { sRed: [160, 8, 20], sDeepBlue: [22, 40, 170], sBrown: [170, 92, 24], brownPale: [175, 100, 30], allBrown: [92, 52, 30], starchBlue: [22, 24, 84], sPurple: [138, 40, 160], bromine: [214, 110, 24], iodine: [90, 30, 90], fades: CLEAR };
  const GAS = { brownGas: [168, 84, 22], bromine: [176, 52, 14], iodine: [128, 40, 160], hclGas: [255, 255, 255] };
  const FLAME = { flBrick: [226, 92, 40], flCrimson: [226, 12, 52], flApple: [150, 220, 70], flGreen: [30, 190, 130] };
  const BEAD = { bdCu: [[110, 185, 235], [176, 40, 30]], bdFe: [[240, 205, 90], [110, 165, 90]], bdMn: [[178, 130, 215], [235, 242, 244]], bdCo: [[20, 50, 190], [20, 50, 190]], bdNi: [[150, 84, 46], [130, 134, 138]], bdNone: [[235, 242, 244], [235, 242, 244]] };
  const PAPER = { paperBlack: [[250, 250, 244], [40, 36, 40]], paperGreen: [[245, 160, 50], [60, 150, 90]], paperBlue: [[250, 250, 244], [40, 50, 140]], litmusBlue: [[235, 130, 150], [90, 110, 210]] };
  const WARM = ['conc', 'warmNaOH', 'permanganate', 'ester', 'dilute', 'molybdate'];

  // ---------- pieces ----------
  function burner(c, x, y, s, flame, wild) {   // y: top of the barrel
    box(c, x - 34 * s, 566, 68 * s, 12, 4, '#1d3640'); box(c, x - 9 * s, y, 18 * s, 568 - y, 3, lin(c, x - 9 * s, 0, x + 9 * s, 0, ['#6b7f86', '#eef3f3', '#5d7078'])); box(c, x - 12 * s, y + 24, 24 * s, 14, 3, '#3f5f69');
    if (!flame) return;
    const tip = y - flame - Math.sin(wild * 11) * 4, wide = 17 * s;
    const tongue = (h, b, fill) => { c.fillStyle = fill; c.beginPath(); c.moveTo(x - b * 0.6, y); c.bezierCurveTo(x - b * 1.5, y - h * 0.45, x - b * 0.3, y - h * 0.7, x + Math.sin(wild * 7) * 2, y - h); c.bezierCurveTo(x + b * 0.3, y - h * 0.7, x + b * 1.5, y - h * 0.45, x + b * 0.6, y); c.fill(); };
    tongue(y - tip, wide, lin(c, 0, tip, 0, y, ['rgba(90,150,255,.25)', 'rgba(60,120,250,.75)'])); tongue((y - tip) * 0.45, wide * 0.6, 'rgba(200,235,255,.9)');
  }
  function shape(c, x, y0, y1, r) { c.beginPath(); c.moveTo(x - r, y0); c.lineTo(x - r, y1 - r); c.arc(x, y1 - r, r, Math.PI, 0, true); c.lineTo(x + r, y0); }

  /* One test tube. p: liquid (colour), before (colour it had), solid (colour), melt (the solid dissolves again), lower and upper (colour of a layer),
     ring (colour), gas (colour), bubbles, grains (colour of salt at the bottom), cap (words under it), swim (the solid floats) */
  function tube(c, x, r, p, t) {
    const y0 = 116, y1 = 512, level = y1 - 128 - 58 * ease(t, 0.2, 1.2), q = ease(t, 0.7, 1.9), col = mix(p.before || CLEAR, p.liquid || p.before || CLEAR, p.quick ? ease(t, 0.4, 0.9) : q);
    const see = 0.72 + 0.2 * (p.liquid ? q : 0);
    c.save(); shape(c, x, y0, y1, r - 2); c.clip();
    c.fillStyle = 'rgba(235,247,248,.28)'; c.fillRect(x - r, y0, 2 * r, y1 - y0);
    c.fillStyle = lin(c, x - r, 0, x + r, 0, [rgb(mix(col, [0, 30, 40], 0.2), see + 0.05), rgb(col, see), rgb(col, see), rgb(mix(col, [0, 30, 40], 0.24), see + 0.05)]); c.fillRect(x - r, level, 2 * r, y1 - level);
    if (p.lower) { const top = y1 - 74; c.fillStyle = rgb(mix(CLEAR, p.lower, q), 0.92); c.fillRect(x - r, top, 2 * r, 80); line(c, [[x - r, top], [x + r, top]], 'rgba(20,60,70,.45)', 1.6); }
    if (p.upper) { const low = level + 62; c.fillStyle = rgb(mix(CLEAR, p.upper, q), 0.95); c.fillRect(x - r, level, 2 * r, 62); line(c, [[x - r, low], [x + r, low]], 'rgba(20,60,70,.45)', 1.6); }
    if (p.ring) { const y = y1 - 96; c.fillStyle = 'rgba(214,226,214,.5)'; c.fillRect(x - r, y, 2 * r, 100); c.fillStyle = lin(c, 0, y - 13, 0, y + 11, [rgb(p.ring, 0), rgb(p.ring, 0.95 * q), rgb(p.ring, 0)]); c.fillRect(x - r, y - 13, 2 * r, 24); }
    if (p.solid) {
      const there = q * (p.melt ? 1 - ease(t, 2.1, 3.3) : 1), sink = ease(t, 1.7, 3), few = p.few ? 0.35 : 1;
      c.fillStyle = rgb(p.solid, there * (0.86 - 0.62 * sink) * (p.few ? 0.8 : 1)); c.fillRect(x - r, level, 2 * r, y1 - level);
      const h = (p.few ? 14 : 74) * sink * there;
      if (h > 1) {
        const at = p.swim ? level + 88 : y1;
        c.fillStyle = rgb(p.solid, 0.97); c.beginPath(); c.moveTo(x - r, at); for (let i = 0; i <= 10; i++) c.lineTo(x - r + i * r / 5, at - h - noise(i) * 7); c.lineTo(x + r, at); c.fill();
        for (let i = 0; i < 46 * few; i++) disc(c, x + (noise(i) - 0.5) * 2 * r, at - noise(i + 60) * h, 1.5 + noise(i + 90) * 2.4, rgb(mix(p.solid, i % 2 ? [255, 255, 255] : [40, 50, 60], 0.16), 0.8));
      }
      for (let i = 0; i < 22 * few; i++) disc(c, x + (noise(i + 7) - 0.5) * 1.8 * r, level + 12 + noise(i + 31) * (y1 - level - 30), 1.4 + noise(i) * 1.8, rgb(p.solid, there * 0.75));
    }
    if (p.grains) { const n = p.stay ? 30 : 30 - 18 * q; for (let i = 0; i < n; i++) { const a = noise(i) - 0.5; box(c, x + a * 1.3 * r - 4, y1 - 8 - noise(i + 40) * 20 * (1 - Math.abs(a)), 8, 6, 1.5, rgb(mix(p.grains, i % 3 ? [255, 255, 255] : [30, 50, 60], 0.18))); } }
    if (p.dark) for (let i = 0; i < 14; i++) disc(c, x + (noise(i) - 0.5) * 1.5 * r, y1 - 5 - noise(i + 9) * 12, 3, rgb([42, 26, 52], q));
    if (p.bubbles) {
      c.strokeStyle = 'rgba(38,78,88,.45)'; c.lineWidth = 1;
      for (let i = 0; i < 26; i++) { const u = (t * (0.35 + noise(i) * 0.5) + noise(i + 50)) % 1, b = 2 + noise(i + 20) * 4; c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.arc(x + (noise(i + 3) - 0.5) * 1.7 * r + Math.sin(t * 5 + i) * 2, y1 - 14 - u * (y1 - level - 20), b * (0.6 + 0.5 * u), 0, TAU); c.fill(); c.stroke(); }
      for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(x - r + 6 + i * (r / 4.2), level - 1 - (i % 2) * 5, 5.5, 0, TAU); c.fillStyle = 'rgba(255,255,255,.7)'; c.fill(); c.stroke(); }
    }
    if (p.gas) { const a = ease(t, 0.8, 2.2) * (p.gas[0] === 255 ? 0.42 : 0.72); c.fillStyle = lin(c, 0, y0, 0, level, [rgb(p.gas, a * 0.7), rgb(p.gas, a)]); c.fillRect(x - r, y0, 2 * r, level - y0); }
    c.fillStyle = rgb(mix(p.upper && q > 0.5 ? p.upper : col, [255, 255, 255], 0.45), 0.85); c.beginPath(); c.ellipse(x, level, r - 2, r * 0.13, 0, 0, TAU); c.fill();
    c.restore();
    if (p.gas) for (let i = 0; i < 6; i++) { const u = (t * 0.3 + i / 6) % 1; disc(c, x + Math.sin(i * 2.1 + t) * r * 0.5, y0 - u * 52, 10 + u * 16, rgb(p.gas, (1 - u) * 0.2 * ease(t, 1, 2.2))); }
    shape(c, x, y0, y1, r); c.strokeStyle = GLASS; c.lineWidth = 2.6; c.stroke();
    c.beginPath(); c.ellipse(x, y0, r + 4, 6, 0, 0, TAU); c.stroke();
    c.lineCap = 'round'; line(c, [[x - r + 9, y0 + 20], [x - r + 9, y1 - r - 12]], 'rgba(255,255,255,.7)', 5); line(c, [[x + r - 8, y0 + 40], [x + r - 8, y1 - 120]], 'rgba(255,255,255,.35)', 3); c.lineCap = 'butt';
    if (t < 0.9 && p.pours) { const y = y0 - 40 + (t % 0.3) * 900; if (y < level) { c.fillStyle = 'rgba(225,245,250,.95)'; c.beginPath(); c.ellipse(x, y, 4, 7, 0, 0, TAU); c.fill(); } }
  }
  const caption = (c, s, x, max, font) => { if (!s) return; let size = 18; c.font = '600 18px ' + font; const w = c.measureText(s).width; if (w > max) size = Math.max(11, 18 * max / w); const wide = Math.min(max, w) + 18; box(c, x - wide / 2, 526, wide, 27, 8, '#fffaf0'); text(c, s, x, 540, size, INK, 'center', font); };

  // What a tube shows for an observation; a second tube shows what comes next (more reagent, air, or cooling)
  function tubes(v) {
    const S = SALT[v.colour], base = { before: v.water, pours: true }, o = v.obs, cap = v.caps || [];
    const add = (...list) => list.map((p, i) => Object.assign({}, base, { cap: cap[i] }, p));
    if (v.solid) {   // acid or alkali on the solid salt
      const d = { before: v.cation in WATER && v.test !== 'conc' ? mix(CLEAR, WATER[v.cation], 0.5) : CLEAR, grains: S };
      if (['bubbles', 'eggs', 'match', 'ammonia', 'vinegar', 'hclGas', 'brownGas', 'bromine', 'iodine'].includes(o)) Object.assign(d, { bubbles: true, gas: GAS[o], liquid: LIQUID[o] });
      if (o === 'iodine') d.dark = true;
      if (o === 'noGas' || o === 'noAmmonia') d.stay = true;
      return add(d);
    }
    if (o === 'agCl') return add({ solid: PPT.agCl }, { solid: PPT.agCl, melt: true });
    if (o === 'agBr') return add({ solid: PPT.agBr }, { solid: PPT.agBr });
    if (o === 'agI') return add({ solid: PPT.agI }, { solid: PPT.agI });
    if (v.test === 'silver') return add({}, {});
    if (o === 'pWhiteEx') return add({ solid: PPT.pWhite }, { solid: PPT.pWhite, melt: true });
    if (o === 'pBrowning') return add({ solid: PPT.pBrowning }, { solid: [150, 96, 52] });
    if (o === 'pBluePink') return add({ solid: PPT.pBluePink }, { solid: PPT.pPink });
    if (v.test === 'naoh') return add({ solid: PPT[o] }, { solid: PPT[o] });
    if (v.test === 'permanganate') return add({ before: [150, 24, 130], liquid: LIQUID[o] });
    if (v.test === 'chromate') return add({ before: [246, 214, 92], solid: PPT[o] });
    if (o === 'layBrown' || o === 'layViolet') return add({ before: CLEAR, lower: o === 'layBrown' ? [206, 104, 22] : [150, 40, 170] });
    if (v.test === 'layer') return add({ before: CLEAR, lower: CLEAR });
    if (o === 'layBlue') return add({ upper: [22, 70, 205] });
    if (o === 'ring') return add({ before: CLEAR, ring: [84, 40, 20] });
    if (o === 'lake') return add({ solid: PPT.lake, swim: true });
    return add({ liquid: LIQUID[o], solid: PPT[o], few: o === 'pCloudy' });
  }

  function gasTest(c, x, r, v, t) {   // t counts from the moment the tester is held in the gas
    const obs = v.testerObs, q = ease(t, 0.6, 1.7), y = 84;
    if (v.tester === 'lime') {
      c.lineJoin = 'round'; line(c, [[x, 128], [x, 70], [x + r + 58, 70], [x + r + 58, 268]], 'rgba(30,66,76,.7)', 9); line(c, [[x, 128], [x, 70], [x + r + 58, 70], [x + r + 58, 268]], 'rgba(235,247,248,.95)', 5.4); box(c, x - 17, 104, 34, 26, 5, '#8a4b25');
      const X = x + r + 58;
      c.save(); shape(c, X, 160, 292, 24); c.clip(); c.fillStyle = 'rgba(222,240,243,.7)'; c.fillRect(X - 24, 212, 48, 90); if (obs === 'milky') { c.fillStyle = `rgba(255,255,255,${0.93 * q})`; c.fillRect(X - 24, 212, 48, 90); }
      for (let i = 0; i < 6; i++) { const u = (t * 0.6 + i / 6) % 1; disc(c, X + (noise(i) - 0.5) * 22, 280 - u * 66, 3, 'rgba(255,255,255,.85)'); } c.restore();
      shape(c, X, 160, 292, 24); c.strokeStyle = GLASS; c.lineWidth = 2.2; c.stroke();
    } else if (v.tester === 'rodNH3' || v.tester === 'rodHCl') {
      c.lineCap = 'round'; line(c, [[x + 128, 24], [x + 16, y + 14]], 'rgba(30,66,76,.75)', 10); line(c, [[x + 128, 24], [x + 16, y + 14]], 'rgba(240,250,251,.95)', 6); c.lineCap = 'butt'; disc(c, x + 14, y + 16, 6, 'rgba(225,245,250,.95)');
      if (obs === 'smoke') for (let i = 0; i < 12; i++) { const u = (t * 0.25 + i / 12) % 1; disc(c, x + 10 + Math.sin(i * 1.9 + t) * 26 * (0.4 + u), y + 14 - u * 62, 12 + u * 20, `rgba(255,255,255,${(0.6 * (1 - u) * q).toFixed(3)})`); }
    } else if (v.tester === 'nessler') {
      line(c, [[x + 100, 22], [x + 8, y]], '#5d7078', 5); disc(c, x + 2, y + 6, 15, rgb(mix([246, 240, 200], obs === 'pBrown' ? [150, 80, 26] : [246, 240, 200], q))); c.strokeStyle = GLASS; c.lineWidth = 2; c.stroke();
    } else {
      const from = { lead: [250, 250, 244], dichromate: [245, 160, 50], starch: [250, 250, 244], litmus: [235, 130, 150] }[v.tester], to = PAPER[obs] ? PAPER[obs][1] : from;
      c.save(); c.translate(x, y + 24); c.rotate(-0.5); box(c, -12, -76, 26, 92, 2, 'rgba(20,50,60,.25)'); box(c, -14, -78, 26, 92, 2, rgb(from)); c.fillStyle = lin(c, 0, -44, 0, 0, [rgb(to, 0), rgb(to, q)]); c.fillRect(-14, -44, 26, 58); c.restore();
      line(c, [[x + 96, 6], [x + 30, 40]], '#5d7078', 6); line(c, [[x + 100, 14], [x + 32, 48]], '#8fa3a8', 5);
    }
  }

  function heap(c, x, y, w, color) {
    c.fillStyle = 'rgba(20,50,60,.22)'; c.beginPath(); c.ellipse(x + 10, y + 22, w * 1.5, 18, 0, 0, TAU); c.fill();
    c.fillStyle = 'rgba(236,248,250,.75)'; c.strokeStyle = GLASS; c.lineWidth = 2.4; c.beginPath(); c.ellipse(x, y + 4, w * 1.45, 26, 0, 0, TAU); c.fill(); c.stroke();
    for (let i = 0; i < 240; i++) {
      const a = noise(i) * 2 - 1, h = (1 - a * a) * w * 0.78 * noise(i + 300), s = 6 + noise(i + 600) * 8;
      c.save(); c.translate(x + a * w, y + 8 - h); c.rotate(noise(i + 900) * 3); box(c, -s / 2, -s / 3, s, s * 0.7, 1.5, rgb(mix(color, i % 3 ? [255, 255, 255] : [20, 40, 60], 0.05 + noise(i + 77) * 0.24))); c.restore();
    }
  }
  function hotTube(c, x, v, t, cold) {   // a dry tube, tilted over the burner
    const HOT = { htZinc: [[248, 214, 70], [252, 252, 250]], htWhite: [[246, 248, 248], [246, 248, 248]], htBlue: [[40, 80, 200], [40, 80, 200]], htBlack: [[30, 28, 32], [30, 28, 32]] };
    const REST = { black: [[30, 28, 32], [30, 28, 32]], yellow: [[170, 84, 30], [244, 214, 80]], brown: [[90, 34, 22], [150, 66, 34]], zinc: HOT.htZinc };
    const q = cold ? 1 : ease(t, 0.8, 2.4), S = SALT[v.colour], o = v.obs, gone = ['htSub', 'ammonia'].includes(o), end = (HOT[o] || REST[v.rest] || [S, S])[cold ? 1 : 0], col = mix(S, end, q);
    c.save(); c.translate(x, 330); c.rotate(0.42);
    const r = 34, a = -150, b = 128;
    c.save(); shape(c, 0, a, b, r); c.clip(); c.fillStyle = 'rgba(235,247,248,.4)'; c.fillRect(-r, a, 2 * r, b - a);
    const gas = { brownGas: GAS.brownGas, iodine: GAS.iodine, hclGas: [255, 255, 255], ammonia: [255, 255, 255] }[o];
    if (gas && !cold) { c.fillStyle = lin(c, 0, a, 0, b, [rgb(gas, 0.5 * q), rgb(gas, 0.72 * q)]); c.fillRect(-r, a, 2 * r, b - a); }
    const n = gone ? 60 * (1 - 0.86 * q) : 60;
    for (let i = 0; i < n; i++) { const k = noise(i) * 2 - 1; box(c, k * (r - 6) - 5, b - 10 - noise(i + 40) * 46 * (1 - 0.5 * k * k), 10, 7, 1.5, rgb(mix(col, i % 3 ? [255, 255, 255] : [20, 30, 40], noise(i + 5) * 0.2))); }
    if (o === 'htSub') for (let i = 0; i < 90; i++) disc(c, (i % 2 ? 1 : -1) * (r - 3 - noise(i + 4) * 9), a + 46 + noise(i) * 62, 2 + noise(i + 8) * 3.4, `rgba(255,255,255,${0.95 * q})`);
    const wet = /htWater|htWhite|htBlue|ammonia|vinegar|hclGas/.test(o) || v.wet;
    if (wet) for (let i = 0; i < 16; i++) { const X = (noise(i) * 2 - 1) * (r - 7), Y = a + 16 + noise(i + 70) * 84, R = 2.5 + noise(i + 9) * 3; c.globalAlpha = q; disc(c, X, Y, R, 'rgba(160,205,220,.95)'); disc(c, X - 1, Y - 1.4, R * 0.35, '#fff'); c.globalAlpha = 1; }
    c.restore();
    shape(c, 0, a, b, r); c.strokeStyle = GLASS; c.lineWidth = 2.6; c.stroke(); c.beginPath(); c.ellipse(0, a, r + 4, 6, 0, 0, TAU); c.stroke(); line(c, [[-r + 8, a + 18], [-r + 8, b - 50]], 'rgba(255,255,255,.7)', 4);
    if (gas && !cold) for (let i = 0; i < 6; i++) { const u = (t * 0.3 + i / 6) % 1; disc(c, Math.sin(i * 2 + t) * 14 + u * 26, a - u * 56, 9 + u * 16, rgb(gas, (1 - u) * 0.3 * q)); }
    c.restore();
  }

  /* v: what is on the bench. kind: 'look' | 'heat' | 'flame' | 'bead' | 'tube' | 'rest';  colour, cation: of the salt;  obs;  caps: words under the tubes
     tester, testerObs: a gas test;  t: seconds since the test began;  tt: seconds since the tester went in;  still: no movement */
  function bench(c, sc, v, t, tt, font) {
    const x = sc.w / 2, mine = (s, X, max) => caption(c, s, X, max, font);
    c.clearRect(0, 0, sc.w, 640);
    if (v.kind === 'look' || v.kind === 'rest') { heap(c, x, 428, 104, SALT[v.colour]); return; }
    if (v.kind === 'heat') { const d = Math.min(104, sc.w / 4.4); burner(c, x - d - 50, 480, 0.9, t < 6 ? 40 : 40, t); hotTube(c, x - d + 6, v, t, false); hotTube(c, x + d + 6, v, t, true); mine(v.caps[0], x - d + 18, 150); mine(v.caps[1], x + d, 150); return; }
    if (v.kind === 'flame') {
      burner(c, x, 430, 1.7, 230, t);
      const q = ease(t, 0.6, 1.4), F = FLAME[v.obs], w = Math.sin(t * 9) * 5;
      if (F) { c.save(); c.globalAlpha = q; [[1, 0.5], [0.72, 0.75], [0.4, 0.9]].forEach(([s, a]) => { c.fillStyle = rgb(mix(F, [255, 255, 255], (1 - s) * 0.5), a); c.beginPath(); c.moveTo(x - 18 * s, 380); c.bezierCurveTo(x - 56 * s, 300, x - 16 * s, 220, x + w, 368 - 288 * s); c.bezierCurveTo(x + 16 * s, 220, x + 56 * s, 300, x + 18 * s, 380); c.fill(); });
        if (v.obs === 'flGreen') { c.fillStyle = 'rgba(50,120,240,.8)'; c.beginPath(); c.ellipse(x, 336, 12, 46, 0, 0, TAU); c.fill(); } c.restore(); }
      line(c, [[x + 170, 384], [x + 10, 372]], '#7d8f94', 3); c.strokeStyle = '#7d8f94'; c.lineWidth = 3; c.beginPath(); c.arc(x, 371, 9, 0, TAU); c.stroke(); disc(c, x, 371, 7, '#fff'); box(c, x + 118, 372, 86, 20, 8, '#1d3640');
      return;
    }
    if (v.kind === 'bead') {
      const d = Math.min(100, sc.w / 4.6), B = BEAD[v.obs], q = ease(t, 0.5, 1.8);
      [-1, 1].forEach((s, i) => { const X = x + s * d, col = mix([235, 242, 244], B[i], q), R = 58; line(c, [[X, 500], [X, 340]], '#6b7f86', 5); c.strokeStyle = '#6b7f86'; c.lineWidth = 6; c.beginPath(); c.arc(X, 270, R + 5, 0, TAU); c.stroke();
        const clear = v.obs === 'bdCu' && i ? 1 : 0.86, g = c.createRadialGradient(X - 20, 248, 6, X, 270, R); g.addColorStop(0, rgb(mix(col, [255, 255, 255], 0.6), clear)); g.addColorStop(0.5, rgb(col, clear)); g.addColorStop(1, rgb(mix(col, [0, 20, 40], 0.3), clear)); disc(c, X, 270, R, g); disc(c, X - 21, 247, 9, 'rgba(255,255,255,.9)'); box(c, X - 9, 440, 18, 70, 6, '#1d3640'); mine(v.caps[i], X, Math.min(190, d * 1.9)); });
      return;
    }
    const list = tubes(v), two = list.length > 1, d = Math.min(92, sc.w / 5), r = two ? 42 : 48, X0 = v.tester === 'lime' ? x - 50 : x;
    if (WARM.includes(v.test)) burner(c, X0, 540, 0.8, 26, t);
    list.forEach((p, i) => tube(c, two ? x + (i ? d : -d) : X0, r, p, i ? t - 0.9 : t));
    list.forEach((p, i) => mine(p.cap, two ? x + (i ? d : -d) : X0, two ? d * 2 - 24 : 300));
    if (v.tester) gasTest(c, X0, r, v, tt);
  }

  // The six group tubes, as SVG: empty, clear, or with the colour of the solid that fell
  const RACK = ['I', 'II', 'III', 'IV', 'V', 'VI'];
  function rack(seen) {   // seen: observation of each group that has been done
    return `<svg viewBox="0 0 330 92" role="presentation">${RACK.map((n, i) => {
      const x = 30 + i * 54, o = seen[i], solid = o && PPT[o];
      return `<path d="M${x - 13} 8v44a13 13 0 0 0 26 0V8" fill="${o ? '#d6ecef' : 'none'}" stroke="${o ? '#1e424c' : '#8fa9ad'}" stroke-width="2"${o ? '' : ' stroke-dasharray="4 4"'}/>${solid ? `<path d="M${x - 12} 50v2a12 12 0 0 0 24 0v-2z" fill="${rgb(solid, o === 'pCloudy' ? 0.5 : 1)}" stroke="#1e424c" stroke-width="1"/>` : ''}<text x="${x}" y="86" text-anchor="middle">${n}</text>`;
    }).join('')}</svg>`;
  }

  root.SaltDraw = { layout, room, bench, rack, text, line, disc, box, WATER, CLEAR, NUM };
})(window);
