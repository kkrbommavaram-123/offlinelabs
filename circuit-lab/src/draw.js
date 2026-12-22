/* Circuit bench pictures: where every part sits and how it is painted. Knows nothing about controls.
   Sizes are in scene units. The scene is 390 x 516 on a phone and 650 x 404 on a wide screen. */
(function (root) {
  const K = root.CircuitKernel;
  const TAU = Math.PI * 2;
  const NUM = '"OL Barlow", "Segoe UI", Roboto, sans-serif';
  const SLOT_W = 130, SLOT_H = 112, DESK = 172;
  const TALL = { w: 390, h: 516, cols: 3, rows: 3 }, WIDE = { w: 650, h: 404, cols: 5, rows: 2 };

  // ---------- geometry ----------
  const slotAt = (scene, s) => ({ x: (s % scene.cols + 0.5) * SLOT_W, y: DESK + (Math.floor(s / scene.cols) + 0.5) * SLOT_H });
  // `wide` is a better place for the same part when the screen has five columns.
  const slotOf = (scene, p) => (scene === WIDE && p.wide != null ? p.wide : p.slot);
  const center = (scene, p) => { const c = slotAt(scene, slotOf(scene, p)); return p.type === 'bridge' ? { x: c.x + SLOT_W, y: c.y } : c; };
  const meterAt = (scene, k) => ({ x: scene.w / 2 + (k ? 1 : -1) * (scene.cols === 3 ? 97 : 118), y: 88 });
  const PAIR = { '0': [-43, 0], '1': [43, 0] };
  const SPOTS = {
    cell: { '+': PAIR[0], '-': PAIR[1] }, diode: { a: PAIR[0], k: PAIR[1] }, led: { a: PAIR[0], k: PAIR[1] },
    rheostat: { a: [-43, 18], b: [43, 18], c: [43, -30] },
    bridge: { A: [-170, -36], A1: [-116, -36], B1: [-62, -36], B: [0, -36], B2: [62, -36], C1: [116, -36], C: [170, -36] },
    meter: { '+': [-48, 58], '-': [48, 58] }
  };
  const jockeyX = p => -150 + p.at * 3;
  function spots(p) {
    if (p.type === 'bridge') return Object.assign({ J: [jockeyX(p), 6] }, SPOTS.bridge);
    return SPOTS[p.type] || { a: PAIR[0], b: PAIR[1] };
  }
  function postAt(scene, bench, name) {
    const [id, q] = name.split('.');
    const m = /^m([01])$/.exec(id);
    const c = m ? meterAt(scene, Number(m[1])) : center(scene, bench.parts[id]);
    const o = (m ? SPOTS.meter : spots(bench.parts[id]))[q];
    return { x: c.x + o[0], y: c.y + o[1] };
  }
  const rheoKnobX = p => -27 + p.x * 54;

  // ---------- brush helpers ----------
  function lin(c, x0, y0, x1, y1, stops) {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
    return g;
  }
  function box(c, x, y, w, h, r, fill) { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
  function disc(c, x, y, r, fill) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function line(c, pts, color, width) {
    c.strokeStyle = color; c.lineWidth = width; c.beginPath();
    pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); });
    c.stroke();
  }
  function poly(c, pts, fill) { c.fillStyle = fill; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.closePath(); c.fill(); }
  function text(c, s, x, y, size, color, align) { c.font = '600 ' + size + 'px ' + NUM; c.fillStyle = color; c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); }
  const SHADE = 'rgba(52,22,6,.32)';
  const wood = (c, x, y, w, h) => { box(c, x + 4, y + 5, w, h, 7, SHADE); box(c, x, y, w, h, 7, lin(c, 0, y, 0, y + h, ['#f0d3a0', '#dcb377'])); box(c, x, y + h - 4, w, 4, [0, 0, 7, 7], '#b98a4e'); };
  const ebonite = (c, x, y, w, h) => { box(c, x + 4, y + 5, w, h, 8, SHADE); box(c, x, y, w, h, 8, lin(c, 0, y, 0, y + h, ['#3b525b', '#1b323b'])); box(c, x + 3, y + 2, w - 6, 2, 1, 'rgba(255,255,255,.28)'); };

  // Brass binding post seen from above
  function post(c, x, y, cap) {
    disc(c, x + 2.5, y + 3.5, 10, 'rgba(40,16,4,.35)');
    disc(c, x, y, 10, lin(c, x - 8, y - 8, x + 8, y + 8, ['#fff0b8', '#dba93a', '#8a6114']));
    disc(c, x, y, 6.6, cap || lin(c, x - 6, y - 6, x + 6, y + 6, ['#b9851f', '#f6d27a']));
    line(c, [[x - 4, y + 2.4], [x + 4, y - 2.4]], 'rgba(70,40,0,.7)', 1.6);
  }

  // ---------- room ----------
  function room(c, scene) {
    const { w, h } = scene, edge = 134;
    c.fillStyle = lin(c, 0, 0, w, edge, ['#fff3cb', '#ffe193']); c.fillRect(0, 0, w, edge);
    for (let i = 0; i < 3; i++) poly(c, [[w * 0.1 + i * 96, 0], [w * 0.1 + i * 96 + 84, 0], [w * 0.1 + i * 96 + 128, edge], [w * 0.1 + i * 96 + 44, edge]], 'rgba(255,255,255,.4)');
    c.fillStyle = lin(c, 0, 96, w, edge, ['#157383', '#0b5260']); c.fillRect(0, 98, w, edge - 98);
    c.fillStyle = '#083f4b'; c.fillRect(0, 94, w, 5);
    c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(0, 92.5, w, 1.5);
    c.fillStyle = lin(c, 0, edge, 0, h, ['#a86030', '#c07a43', '#b36b38']); c.fillRect(0, edge, w, h - edge);
    // planks and grain
    c.strokeStyle = 'rgba(70,30,8,.13)'; c.lineWidth = 1.1;
    for (let y = edge + 10; y < h; y += 9) {
      c.beginPath(); c.moveTo(0, y);
      for (let x = 0; x <= w; x += 65) c.quadraticCurveTo(x + 32, y + Math.sin(x * 0.02 + y) * 4, x + 65, y + Math.sin(x * 0.013 + y * 2) * 2);
      c.stroke();
    }
    for (let y = edge + 112; y < h; y += 112) { c.fillStyle = 'rgba(60,24,6,.3)'; c.fillRect(0, y, w, 1.6); c.fillStyle = 'rgba(255,226,180,.25)'; c.fillRect(0, y + 1.6, w, 1.2); }
    c.fillStyle = 'rgba(50,20,4,.35)'; c.fillRect(0, edge, w, 3);
  }

  // ---------- moving-coil meter ----------
  const SWEEP = 48 * Math.PI / 180, ARM = 106, PIVOT = 54;
  const trim = v => String(Number(v.toFixed(2)));
  function meterCase(c, key, name) {
    const m = K.METERS[key];
    box(c, -82, 62, 178, 22, 8, 'rgba(40,16,4,.36)');
    box(c, -88, -74, 176, 150, [16, 16, 12, 12], lin(c, 0, -74, 0, 76, ['#3a545e', '#17303a', '#10252d']));
    box(c, -84, -72, 168, 3, 1.5, 'rgba(255,255,255,.3)');
    box(c, -80, -66, 160, 101, 9, '#0b1d24');
    c.save();
    c.beginPath(); c.roundRect(-77, -63, 154, 95, 7); c.fillStyle = lin(c, 0, -63, 0, 32, ['#fffdf4', '#f7efd9']); c.fill(); c.clip();
    // scale
    const lo = m.min || 0, n = Math.round((m.max - lo) / m.div), mid = n / m.label % 2 === 0 && m.label % 10 === 0 ? 5 : m.label;
    c.strokeStyle = '#10282f'; c.lineWidth = 1.2; c.beginPath(); c.arc(0, PIVOT, ARM, -Math.PI / 2 - SWEEP, -Math.PI / 2 + SWEEP); c.stroke();
    for (let k = 0; k <= n; k++) {
      const a = -SWEEP + 2 * SWEEP * k / n, s = Math.sin(a), q = Math.cos(a), major = k % m.label === 0, half = k % (mid === m.label && m.label === 10 ? 5 : mid) === 0;
      const len = major ? 12 : half ? 8.5 : 5.5;
      line(c, [[s * ARM, PIVOT - q * ARM], [s * (ARM - len), PIVOT - q * (ARM - len)]], '#10282f', major ? 1.7 : 0.8);
      if (major) text(c, trim(lo + k * m.div), s * (ARM - 21), PIVOT - q * (ARM - 21), 12, '#10282f');
    }
    text(c, m.unit, 0, 1, m.unit.length > 1 ? 19 : 23, '#0d5c6b');
    c.restore();
    box(c, -77, -63, 154, 95, 7, lin(c, -77, -63, 40, 40, ['rgba(255,255,255,.34)', 'rgba(255,255,255,0)', 'rgba(255,255,255,0)']));
    text(c, '+', -48, 42, 14, '#ff9db9'); text(c, '−', 48, 42, 14, '#cfe0e3');
    if (name) { c.font = '600 12px -apple-system, "Segoe UI", Roboto, "Noto Sans", sans-serif'; c.fillStyle = '#cfe0e3'; c.textAlign = 'center'; c.fillText(name, 0, 65, 66); }
    post(c, -48, 58, '#c4126a'); post(c, 48, 58, '#24343a');
  }
  // `turn` runs from 0 (left end of the scale) to 1 (right end).
  function needle(c, turn) {
    const a = -SWEEP + 2 * SWEEP * turn;
    c.save();
    c.beginPath(); c.roundRect(-77, -63, 154, 95, 7); c.clip();
    c.translate(0, PIVOT); c.rotate(a);
    line(c, [[2.5, 0], [2.5, -ARM + 6]], 'rgba(60,40,10,.18)', 1.6);
    poly(c, [[-1.7, 0], [-0.45, -ARM + 1], [0.45, -ARM + 1], [1.7, 0]], '#c4126a');
    c.restore();
    disc(c, 0, 40, 6.5, lin(c, -5, 35, 5, 45, ['#cfd9da', '#5d7078'])); line(c, [[-4, 40], [4, 40]], '#17303a', 1.6);
  }
  const turnOf = (key, value) => { const m = K.METERS[key], lo = m.min || 0; return Math.max(-0.045, Math.min(1.045, (value - lo) / (m.max - lo))); };

  // Magnified metre scale under the jockey
  function lens(c, at) {
    const r = 74, px = 58;
    disc(c, 5, 8, r + 4, 'rgba(8,40,48,.28)');
    c.save(); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fillStyle = '#c78a4c'; c.fill(); c.clip();
    c.fillStyle = '#fff6d8'; c.fillRect(-r, 0, 2 * r, r);
    line(c, [[-r, -14], [r, -14]], '#59676b', 5); line(c, [[-r, -15.5], [r, -15.5]], '#f4f7f7', 1.6);
    for (let k = Math.ceil((at - 1.5) * 10); k <= (at + 1.5) * 10; k++) {
      if (k < 0 || k > 1000) continue;
      const x = (k / 10 - at) * px, big = k % 10 === 0, half = k % 5 === 0;
      line(c, [[x, 0], [x, big ? 30 : half ? 22 : 14]], '#10282f', big ? 2 : 1.1);
      if (big) text(c, String(k / 10), x, 43, 19, '#10282f');
    }
    text(c, 'cm', 0, 62, 12, '#46606a');
    poly(c, [[-13, -r], [13, -r], [13, -40], [0, -15], [-13, -40]], lin(c, -13, 0, 13, 0, ['#f6d27a', '#a87418']));
    line(c, [[0, -15], [0, 30]], 'rgba(196,18,106,.85)', 1.3);
    c.restore();
    c.lineWidth = 8; c.strokeStyle = lin(c, -r, -r, r, r, ['#2b6d7b', '#083f4b']); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke();
    c.lineWidth = 2; c.strokeStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(0, 0, r + 1, Math.PI * 1.05, Math.PI * 1.45); c.stroke();
  }

  // ---------- parts ----------
  const BANDS = ['#1b1b1b', '#7a4322', '#d0202e', '#ee7b1a', '#f3c614', '#1f8a4c', '#1f5fbf', '#7d3fb0', '#8b949a', '#ffffff'];
  function resistorBands(ohm) {   // 5.6 ohm -> 5, 6, x0.1 (gold)
    let e = Math.floor(Math.log10(ohm)) - 1, n = Math.round(ohm / Math.pow(10, e));
    if (n >= 100) { n = 10; e++; }
    return [BANDS[Math.floor(n / 10)], BANDS[n % 10], e < 0 ? (e === -1 ? '#d4a92c' : '#c0c7ca') : BANDS[e]];
  }
  const DRAW = {
    cell(c, p) {
      ebonite(c, -31, -29, 62, 56);
      if (p.emf > 6) {
        box(c, -24, -22, 48, 22, 4, '#c9dcae'); text(c, p.emf + ' V', 0, -10.5, 15, '#1c2a12');
        disc(c, 0, 13, 8, '#dfe9e8'); line(c, [[0, 13], [5, 7]], '#17303a', 2);
      } else {
        const n = Math.max(1, Math.round(p.emf / 1.5)), w = Math.min(17, 54 / n);
        for (let k = 0; k < n; k++) {
          const x = (k - (n - 1) / 2) * w - w / 2 + 1;
          box(c, x + w / 2 - 3.5, -26, 5, 5, 1.5, '#e7eced');
          box(c, x, -22, w - 2, 42, 3, lin(c, x, 0, x + w - 2, 0, ['#8c0f4c', '#e0408f', '#9c0c53']));
          box(c, x, -22, w - 2, 11, [3, 3, 0, 0], lin(c, x, 0, x + w - 2, 0, ['#b9790a', '#ffe08a', '#b9790a']));
        }
      }
      text(c, '+', -43, -21, 17, '#fff'); text(c, '−', 43, -21, 17, '#fff');
    },
    key(c, p) {
      ebonite(c, -31, -26, 62, 52);
      box(c, -26, -14, 23, 28, [6, 2, 2, 6], lin(c, 0, -14, 0, 14, ['#ffe9a6', '#c08a1e'])); box(c, 3, -14, 23, 28, [2, 6, 6, 2], lin(c, 0, -14, 0, 14, ['#ffe9a6', '#c08a1e']));
      if (p.on) {
        disc(c, 3, 5, 12, 'rgba(0,0,0,.35)'); disc(c, 0, 0, 12, lin(c, -9, -9, 9, 9, ['#ff79b4', '#c4126a', '#8a0a49'])); disc(c, 0, 0, 5, 'rgba(255,255,255,.3)');
      } else {
        disc(c, 0, 0, 5.5, '#0c1a20');
        c.save(); c.translate(15, 32); c.rotate(-0.35); box(c, -13, -4, 14, 8, 2, '#d8a83b'); box(c, 1, -8, 20, 16, 5, lin(c, 0, -8, 0, 8, ['#ff79b4', '#a50d58'])); c.restore();
      }
    },
    resistor(c, p) {
      wood(c, -31, -20, 62, 40);
      line(c, [[-34, 0], [34, 0]], '#c9d2d4', 3);
      box(c, -22, -9, 44, 18, 7, lin(c, 0, -9, 0, 9, ['#f8e9c6', '#d9bd86']));
      if (p.shown) resistorBands(p.ohm).forEach((b, k) => { c.fillStyle = b; c.fillRect(-14 + k * 9, -9, 4.5, 18); });
      else text(c, '?', 0, 0.5, 15, '#7a4a00');
    },
    wire(c) {
      wood(c, -31, -26, 62, 52);
      const z = [[-36, 0]]; for (let k = 0; k <= 8; k++) z.push([-24 + k * 6, k % 2 ? 17 : -17]); z.push([36, 0]);
      c.lineJoin = 'round'; line(c, z.map(q => [q[0] + 1, q[1] + 2]), 'rgba(80,40,0,.3)', 2); line(c, z, '#6b7a80', 2.2); line(c, z.map(q => [q[0], q[1] - 0.6]), '#eef3f4', 0.7);
      z.slice(1, -1).forEach(q => disc(c, q[0], q[1], 1.7, '#b9851f'));
    },
    lamp(c, p, r, glow) {
      ebonite(c, -26, -4, 52, 30);
      if (p.blown) glow = 0;
      if (glow > 0) {
        const R = 24 + glow * 40, g = c.createRadialGradient(0, -18, 4, 0, -18, R);
        g.addColorStop(0, 'rgba(255,244,190,' + Math.min(0.95, 0.35 + glow * 0.6) + ')'); g.addColorStop(1, 'rgba(255,220,110,0)');
        disc(c, 0, -18, R, g);
      }
      box(c, -8, -4, 16, 14, 3, lin(c, -8, 0, 8, 0, ['#8c6a1a', '#ffe08a', '#8c6a1a']));
      disc(c, 0, -20, 18, p.blown ? 'rgba(70,70,70,.75)' : glow > 0 ? 'rgba(255,' + Math.round(200 + 45 * Math.min(1, glow)) + ',' + Math.round(110 + 110 * Math.min(1, glow)) + ',.92)' : 'rgba(225,240,243,.75)');
      c.strokeStyle = 'rgba(30,60,70,.6)'; c.lineWidth = 1.3; c.stroke();
      line(c, [[-5, -5], [-7, -20]], '#46606a', 1.2); line(c, [[5, -5], [7, -20]], '#46606a', 1.2);
      if (!p.blown) line(c, [[-7, -20], [-3.5, -25], [0, -20], [3.5, -25], [7, -20]], glow > 0 ? '#fffbe0' : '#6b4a1a', 1.8);
      else { line(c, [[-7, -20], [-4, -25]], '#ddd', 1.6); line(c, [[7, -20], [4, -16]], '#ddd', 1.6); }
      line(c, [[-12, -27], [-6, -33]], 'rgba(255,255,255,.85)', 2.4);
    },
    led(c, p, r, glow) {
      wood(c, -31, -20, 62, 40);
      line(c, [[-34, 0], [34, 0]], '#c9d2d4', 3);
      if (glow > 0) { const g = c.createRadialGradient(0, 0, 3, 0, 0, 18 + 26 * glow); g.addColorStop(0, 'rgba(255,80,80,.9)'); g.addColorStop(1, 'rgba(255,60,60,0)'); disc(c, 0, 0, 18 + 26 * glow, g); }
      disc(c, 0, 0, 12.5, p.blown ? '#4a4040' : glow > 0 ? '#ff5a5a' : '#b3323c'); c.fillStyle = '#e9d9b0'; c.fillRect(11, -7, 2.5, 14);
      disc(c, -4, -4, 3.4, 'rgba(255,255,255,.7)');
      diodeMark(c, 0, 29);
    },
    diode(c, p) {
      wood(c, -31, -20, 62, 40);
      line(c, [[-34, 0], [34, 0]], '#c9d2d4', 3);
      box(c, -19, -9, 38, 18, 4, lin(c, 0, -9, 0, 9, p.blown ? ['#7a5a45', '#2b1a12'] : ['#59666b', '#15191b'])); c.fillStyle = '#e4e9ea'; c.fillRect(9, -9, 5, 18);
      if (p.blown) line(c, [[-6, -9], [-1, -3], [-5, 2], [1, 9]], '#e9d9b0', 1.8);
      diodeMark(c, 0, 29);
    },
    fuse(c, p) {
      ebonite(c, -31, -15, 62, 30);
      box(c, -25, -8, 50, 16, 6, p.blown ? 'rgba(90,80,75,.9)' : 'rgba(224,241,244,.9)');
      box(c, -27, -9, 11, 18, 3, '#d3b35a'); box(c, 16, -9, 11, 18, 3, '#d3b35a');
      if (p.blown) { line(c, [[-16, 0], [-7, 3]], '#ddd', 1.6); line(c, [[16, 0], [8, -3]], '#ddd', 1.6); } else line(c, [[-16, 0], [-6, -2], [6, 2], [16, 0]], '#46606a', 1.8);
    },
    box(c, p) {
      ebonite(c, -31, -27, 62, 54);
      for (let k = 0; k < 4; k++) { box(c, -27 + k * 14, -20, 12, 16, 2, lin(c, 0, -20, 0, -4, ['#ffe9a6', '#c08a1e'])); if (k < 3) disc(c, -14 + k * 14, -12, 4.4, k < 2 ? '#c4126a' : '#0c1a20'); }
      box(c, -22, 3, 44, 19, 3, '#fff6d8'); text(c, p.ohm + ' Ω', 0, 13, 15, '#10282f');
    },
    rheostat(c, p) {
      box(c, -46, -2, 100, 40, 6, SHADE);
      box(c, -55, -38, 9, 74, 3, lin(c, -55, 0, -46, 0, ['#4d6a74', '#1d3640'])); box(c, 46, -38, 9, 74, 3, lin(c, 46, 0, 55, 0, ['#4d6a74', '#1d3640']));
      box(c, -46, -4, 92, 30, 4, lin(c, 0, -4, 0, 26, ['#c98f5f', '#8c4f28', '#5f3114']));
      c.strokeStyle = 'rgba(255,220,180,.38)'; c.lineWidth = 0.9; c.beginPath(); for (let x = -31; x <= 31; x += 2.6) { c.moveTo(x, -4); c.lineTo(x + 1, 26); } c.stroke();
      line(c, [[-46, -30], [46, -30]], '#dfe7e8', 5); line(c, [[-46, -28.4], [46, -28.4]], '#7d8f94', 1.5);
      const x = rheoKnobX(p);
      poly(c, [[x - 6, -22], [x + 6, -22], [x + 2.5, 0], [x - 2.5, 0]], '#dba93a');
      box(c, x - 11, -40, 22, 20, 5, lin(c, 0, -40, 0, -20, ['#ff79b4', '#a50d58'])); for (let k = -1; k < 2; k++) line(c, [[x + k * 5, -36], [x + k * 5, -24]], 'rgba(255,255,255,.45)', 1.4);
    },
    bridge(c, p) {
      box(c, -186, -46, 380, 100, 8, SHADE);
      box(c, -190, -52, 380, 100, 8, lin(c, 0, -52, 0, 48, ['#edcd97', '#d5a968'])); box(c, -190, 44, 380, 4, [0, 0, 8, 8], '#a87838');
      const strip = (x, y, w, h) => { box(c, x + 1.5, y + 2, w, h, 3, 'rgba(90,40,0,.35)'); box(c, x, y, w, h, 3, lin(c, 0, y, 0, y + h, ['#ffcf9a', '#c96f33', '#a4531f'])); };
      strip(-180, -44, 76, 16); strip(-180, -44, 18, 76); strip(-74, -44, 148, 16); strip(104, -44, 76, 16); strip(162, -44, 18, 76);
      box(c, -152, 28, 304, 15, 2, '#fff6d8');
      c.strokeStyle = '#10282f'; c.lineWidth = 0.7; c.beginPath();
      for (let k = 0; k <= 100; k++) { const x = -150 + k * 3; c.moveTo(x, 28); c.lineTo(x, 28 + (k % 10 === 0 ? 7 : k % 5 === 0 ? 5 : 3)); }
      c.stroke();
      for (let k = 0; k <= 100; k += 10) text(c, String(k), -150 + k * 3, 39, 8.5, '#10282f');
      line(c, [[-162, 22], [162, 22]], 'rgba(80,40,0,.4)', 3.4); line(c, [[-162, 20.5], [162, 20.5]], '#e8eef0', 2.2);
      const x = jockeyX(p);
      poly(c, [[x - 5, 6], [x + 5, 6], [x, 21]], '#8a6114'); box(c, x - 13, -8, 26, 27, 6, 'rgba(60,20,0,.3)'); box(c, x - 14, -11, 28, 27, 6, lin(c, 0, -11, 0, 16, ['#ff79b4', '#a50d58']));
    }
  };
  function diodeMark(c, x, y) {
    line(c, [[x - 16, y], [x + 16, y]], '#fff', 1.6); poly(c, [[x - 6, y - 6], [x - 6, y + 6], [x + 5, y]], '#fff'); line(c, [[x + 6, y - 6], [x + 6, y + 6]], '#fff', 2);
  }
  // The label under a part. Values stay left to right and need no translation.
  function label(p) {
    const val = p.ohm + ' Ω';
    switch (p.type) {
      case 'resistor': return p.shown ? (p.name ? p.name + ' = ' : '') + val : p.name;
      case 'cell': return p.emf <= 6 ? p.emf.toFixed(1) + ' V' : '';
      case 'rheostat': return '0–' + val;
      case 'lamp': return p.volts + ' V, ' + p.amps + ' A';
      case 'fuse': return p.amps + ' A';
      case 'wire': return p.name || '';
      case 'box': return p.name || 'R';
      case 'diode': return '';
    }
    return '';
  }
  function part(c, scene, p, glow, chosen) {
    const q = center(scene, p), big = p.type === 'bridge';
    c.save(); c.translate(q.x, q.y);
    if (chosen) { c.setLineDash([6, 5]); c.lineWidth = 2.4; c.strokeStyle = '#ffe08a'; c.beginPath(); c.roundRect(big ? -193 : -62, -54, big ? 386 : 124, 108, 12); c.stroke(); c.setLineDash([]); }
    DRAW[p.type](c, p, null, glow);
    const at = spots(p);
    for (const k in at) if (k !== 'J') post(c, at[k][0], at[k][1], k === '+' ? '#c4126a' : k === '-' ? '#24343a' : undefined);
    if (at.J) post(c, at.J[0], at.J[1] - 1);
    c.restore();
  }

  // Labels go on last, with a dark edge, so a lead across them does not hide the value.
  function tag(c, scene, p) {
    const l = label(p), q = center(scene, p);
    if (!l) return;
    c.font = '600 14px ' + NUM; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    c.strokeStyle = 'rgba(74,34,12,.85)'; c.lineWidth = 3.5; c.strokeText(l, q.x, q.y + 42);
    c.fillStyle = '#fff'; c.fillText(l, q.x, q.y + 42);
  }

  // ---------- leads ----------
  const LEADS = ['#0d7f92', '#e09a00', '#4a7d2c', '#5b4bb5', '#c2521a'];
  function leadColor(w, k) { return w.some(q => /\.\+$/.test(q)) ? '#cf1f2e' : w.some(q => /\.-$/.test(q)) ? '#1d2a30' : LEADS[k % LEADS.length]; }
  // Control points of the curve between two posts: short leads arch, long leads sag.
  function curve(a, b, k) {
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), sag = 12 + Math.min(34, d * 0.16) + (k % 3) * 5;
    return [a, { x: a.x + dx * 0.22, y: a.y + dy * 0.22 + sag }, { x: a.x + dx * 0.78, y: a.y + dy * 0.78 + sag }, b];
  }
  const along = (q, t) => { const u = 1 - t, f = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; return { x: q.reduce((s, p, i) => s + p.x * f[i], 0), y: q.reduce((s, p, i) => s + p.y * f[i], 0) }; };
  function plug(c, p, color) { disc(c, p.x, p.y, 6.4, color); disc(c, p.x - 1.4, p.y - 1.6, 2.2, 'rgba(255,255,255,.55)'); }
  function lead(c, q, color, chosen) {
    const go = (dx, dy, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(q[0].x + dx, q[0].y + dy); c.bezierCurveTo(q[1].x + dx, q[1].y + dy, q[2].x + dx, q[2].y + dy, q[3].x + dx, q[3].y + dy); c.stroke(); };
    c.lineCap = 'round';
    go(2.5, 4.5, 'rgba(45,18,4,.34)', 5);
    if (chosen) go(0, 0, '#ffe08a', 10);
    go(0, 0, color, 4.8); go(-0.7, -1.1, 'rgba(255,255,255,.42)', 1.2);
    plug(c, q[0], color); plug(c, q[3], color);
    c.lineCap = 'butt';
  }

  // Screw gauge: 1 mm pitch, 100 divisions on the thimble.
  function gauge(c, w, h, mm) {
    c.clearRect(0, 0, w, h);
    const k = h / 130; c.save(); c.scale(k, k);
    const W = w / k, y = 66, x0 = W * 0.4, x1 = x0 + 14 + mm * 24;
    c.fillStyle = lin(c, 0, 0, W, 130, ['#eef7f6', '#d7ebe9']); c.fillRect(0, 0, W, 130);
    c.lineWidth = 17; c.strokeStyle = lin(c, 0, 20, 0, 120, ['#7d8f94', '#3f5259']); c.lineCap = 'round';
    c.beginPath(); c.moveTo(24, y); c.lineTo(24, 104); c.quadraticCurveTo(24, 116, 40, 116); c.lineTo(x0 - 34, 116); c.quadraticCurveTo(x0 - 14, 116, x0 - 14, y + 18); c.stroke(); c.lineCap = 'butt';
    const wx = 48; box(c, 24, y - 8, wx - 24, 16, 2, lin(c, 0, y - 8, 0, y + 8, ['#f5f8f8', '#8fa0a5']));
    disc(c, wx + 3.4, y, 3.4, '#c4126a');
    box(c, wx + 6.8, y - 8, x0 - wx - 22, 16, 2, lin(c, 0, y - 8, 0, y + 8, ['#f5f8f8', '#8fa0a5']));
    box(c, x0 - 22, y - 17, x1 - x0 + 40, 34, 3, lin(c, 0, y - 17, 0, y + 17, ['#fbfcfc', '#cbd6d8', '#93a4a9']));
    line(c, [[x0, y], [x1, y]], '#10282f', 1.5);
    for (let m = 0; m <= 1; m++) { const x = x0 + 12 + m * 24; if (x > x1 + 0.5) break; line(c, [[x, y - 11], [x, y]], '#10282f', 1.5); text(c, String(m), x - 6, y - 9, 11, '#10282f'); }
    // thimble with its scale turning past the reference line
    box(c, x1, y - 46, 58, 92, [4, 0, 0, 4], lin(c, 0, y - 46, 0, y + 46, ['#a9b8bc', '#ffffff', '#f0f4f4', '#8c9da2']));
    c.save(); c.beginPath(); c.rect(x1, y - 45, 58, 90); c.clip();
    const d = Math.round(mm * 100) % 100;
    for (let j = -8; j <= 8; j++) { const n = (d + j + 100) % 100, ty = y - j * 8.2, ten = n % 5 === 0; line(c, [[x1, ty], [x1 + (ten ? 19 : 11), ty]], '#10282f', j === 0 ? 1.8 : 1.1); if (ten) text(c, String(n), x1 + 33, ty, 14, '#10282f'); }
    c.restore();
    box(c, x1 + 58, y - 38, Math.max(20, W - x1 - 74), 76, [0, 8, 8, 0], lin(c, 0, y - 38, 0, y + 38, ['#7d8f94', '#dfe7e8', '#5c7078']));
    c.restore();
  }

  // ---------- circuit diagrams (SVG text) ----------
  const SYM = {
    cell: 'M-22 0H-4M4 0H22M-4 -13V13', key: 'M-22 0H-10M10 0H22', resistor: 'M-24 0H-16L-13 -7L-7 7L-1 -7L5 7L11 -7L14 0H24',
    diode: 'M-22 0H22M7 -9V9'
  };
  function sym(kind, x, y, name, flip) {
    const t = (s, dy, dx) => (s ? `<text x="${x + (dx || 0)}" y="${y + dy}">${s}</text>` : '');
    const back = `<rect x="${x - 23}" y="${y - 8}" width="46" height="16" fill="var(--tint)" stroke="none"/>`;
    if (kind === 'meter') return `<circle cx="${x}" cy="${y}" r="14" fill="#fff"/>${t(name, 5)}<text x="${x + (flip ? 25 : -25)}" y="${y - 7}" class="s">+</text>`;
    let g = back + `<g transform="translate(${x} ${y})${flip ? ' scale(-1 1)' : ''}"><path d="${SYM[kind === 'rheo' ? 'resistor' : kind]}"/>`;
    if (kind === 'cell') g += '<path d="M4 -7V7" stroke-width="5"/>';
    if (kind === 'key') g += '<path d="M-10 -5Q-4 0-10 5M10 -5Q4 0 10 5"/><circle r="2.4" fill="currentColor"/>';
    if (kind === 'diode') g += '<path d="M-7 -9L7 0L-7 9Z" fill="currentColor"/>';
    if (kind === 'rheo') g += '<path d="M-14 15L14 -15M14 -15l-8 2M14 -15l-2 8"/>';
    return g + '</g>' + t(name, kind === 'cell' ? 28 : 25) + (kind === 'cell' ? `<text x="${x - (flip ? -14 : 14)}" y="${y - 7}" class="s">+</text>` : '');
  }
  function schematic(id, stage) {
    const VI = sym('key', 80, 30) + sym('cell', 150, 30, '', true) + sym('rheo', 235, 30);
    let h = 190, d, s;
    if (id === 'ohm' || id === 'resistivity') {
      d = 'M30 30H290V110H30ZM100 110V160H200V110';
      s = VI + sym('meter', 250, 110, 'A', true) + sym('resistor', 150, 110, id === 'ohm' ? 'X' : '') + sym('meter', 150, 160, 'V', true);
    } else if (id === 'series') {
      if (stage === 0) { d = 'M30 30H290V110H30ZM50 110V165H215V110'; s = VI + sym('meter', 255, 110, 'A', true) + sym('resistor', 170, 110, 'R₁') + sym('resistor', 95, 110, 'R₂') + sym('meter', 132, 165, 'V', true); }
      else { h = 222; d = 'M30 30H290V100H30ZM90 100V148H205V100M66 100V195H222V100'; s = VI + sym('meter', 257, 100, 'A', true) + sym('resistor', 148, 100, 'R₁') + sym('resistor', 148, 148, 'R₂') + sym('meter', 148, 195, 'V', true); }
    } else if (id === 'bridge') {
      const L = stage === 0 ? ['X', 'R'] : ['R', 'X'];
      h = 212; d = 'M40 140V40H280V140M160 40V84M160 84L128 134M40 140V190H280V140';
      s = sym('resistor', 100, 40, L[0]) + sym('resistor', 220, 40, L[1]) + sym('meter', 160, 86, 'G').replace(/<text[^>]*class="s">\+<\/text>/, '') +
        '<path d="M40 140H280" stroke-width="4"/><path d="M128 134l1-9M128 134l8-5"/>' + sym('key', 110, 190) + sym('cell', 200, 190, '') +
        '<text x="28" y="145">A</text><text x="292" y="145">C</text><text x="160" y="31">B</text><text x="84" y="160">l</text><text x="205" y="160">100 − l</text>';
    } else {
      const rev = stage === 1; h = 236;
      d = 'M30 30H290V84H30ZM150 96V122H34V172H290V84' + (rev ? 'M132 172V214H266V172' : 'M200 172V214H266V172');
      s = sym('key', 90, 30) + sym('cell', 200, 30) + sym('resistor', 150, 84) + '<path d="M150 96l-4 8M150 96l4 8"/>' + sym('resistor', 80, 172, '100 Ω') +
        sym('meter', 160, 172, rev ? 'µA' : 'mA') + sym('diode', 233, 172, '', rev) + sym('meter', rev ? 199 : 233, 214, 'V');
    }
    return `<svg viewBox="10 0 300 ${h}" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><style>text{font:600 15px ${NUM.replace(/"/g, "'")};fill:currentColor;stroke:none;text-anchor:middle}.s{font-size:14px;fill:#c4126a}</style><path d="${d}"/>${s}</svg>`;
  }

  root.CircuitDraw = { TALL, WIDE, SLOT_W, SLOT_H, DESK, NUM, slotAt, center, meterAt, spots, postAt, rheoKnobX, jockeyX, room, meterCase, needle, turnOf, lens, part, tag, leadColor, curve, along, lead, plug, post, gauge, schematic, line, box, disc, text, lin };
})(window);
