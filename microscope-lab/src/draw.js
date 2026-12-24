/* Microscope pictures: the slide as light passes through it, the blur of the lenses, and the instrument itself.
   Knows nothing about controls. The scene is 390 x 456 on a phone and 650 x 440 on a wide screen. */
(function (root) {
  const K = root.ScopeKernel, H = root.ScopeSlides.hash, TAU = Math.PI * 2;
  const NUM = '"OL Barlow", "Segoe UI", Roboto, sans-serif';
  const TALL = { w: 390, h: 456, eye: { x: 195, y: 162, r: 152 }, scope: { x: 118, y: 201, k: 0.8, top: 326 }, note: [[14, 366], [14, 428]] };
  const WIDE = { w: 650, h: 440, eye: { x: 437, y: 220, r: 202 }, scope: { x: 2, y: 18, k: 1, top: 0 }, note: [[16, 46], [16, 100]] };
  const RINGS = ['#e2503f', '#ffc94a', '#3f97e8'];   // the usual colour bands of 4x, 10x and 40x lenses
  const MARKS = ['#c4126a', '#0b6fb8', '#8a5a00', '#0b6b45', '#6a3fb5'];

  // ---------- brush helpers ----------
  function lin(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; }
  function box(c, x, y, w, h, r, fill) { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
  function disc(c, x, y, r, fill) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function ring(c, x, y, r, color, w) { c.strokeStyle = color; c.lineWidth = w; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); }
  function line(c, pts, color, width) { c.strokeStyle = color; c.lineWidth = width; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.stroke(); }
  function poly(c, pts, fill) { c.fillStyle = fill; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.closePath(); c.fill(); }
  function text(c, s, x, y, size, color, align) { c.font = '600 ' + size + 'px ' + NUM; c.fillStyle = color; c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); }
  function glow(c, x, y, r, rgb, a) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)'); disc(c, x, y, r, g); }
  function trace(c, p) { c.beginPath(); p.forEach((q, i) => { i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); }); c.closePath(); }
  function soft(c, p) {   // a closed outline with rounded corners
    const n = p.length, m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; let s = m(p[n - 1], p[0]);
    c.beginPath(); c.moveTo(...s); for (let i = 0; i < n; i++) { s = m(p[i], p[(i + 1) % n]); c.quadraticCurveTo(p[i][0], p[i][1], s[0], s[1]); } c.closePath();
  }
  function oval(c, x, y, a, b, t, fill) { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, a, b, t, 0, TAU); c.fill(); }

  // ---------- what is on the slides ----------
  /* Each layer lies at its own height z (µm), so the fine focus brings them in one after another.
     `u` is µm per picture point, `see(cell)` says if it can be in the picture, `e` is how strongly clear edges show. */
  const wide = (w, u) => Math.max(w, 0.8 * u);
  function drawBubbles(c, s, u) {
    s.bubbles.forEach(b => {
      const g = c.createRadialGradient(b.x, b.y, b.r * 0.55, b.x, b.y, b.r);
      [[0, 'rgba(20,24,28,0)'], [0.45, 'rgba(20,24,28,.12)'], [0.72, 'rgba(14,18,22,.8)'], [0.93, 'rgba(6,8,10,.98)'], [1, 'rgba(30,34,38,.75)']].forEach(q => g.addColorStop(...q));
      disc(c, b.x, b.y, b.r, g); ring(c, b.x, b.y, b.r * 0.6, 'rgba(255,255,255,.6)', b.r * 0.035);
    });
  }
  const PAINT = {
    letter: s => [{ z: 0, paint(c, u) {
      // printed "e" on paper fibres
      for (let k = 0; k < 190; k++) { const x = (H(1, k, 1, 1) - 0.5) * 3400, y = (H(1, k, 2, 1) - 0.5) * 2600, a = H(1, k, 3, 1) * TAU, l = 160 + 420 * H(1, k, 4, 1), q = (H(1, k, 5, 1) - 0.5) * 160; c.strokeStyle = 'rgba(150,126,84,.26)'; c.lineWidth = wide(9, u); c.beginPath(); c.moveTo(x - l * Math.cos(a), y - l * Math.sin(a)); c.quadraticCurveTo(x - q * Math.sin(a), y + q * Math.cos(a), x + l * Math.cos(a), y + l * Math.sin(a)); c.stroke(); }
      c.strokeStyle = 'rgba(14,16,26,.9)'; c.lineCap = 'round'; c.lineWidth = 175; c.beginPath(); c.moveTo(-370, 10); c.lineTo(375, 10); c.arc(0, 0, 400, -0.1, -Math.PI * 1.72, true); c.stroke(); c.lineCap = 'butt';
      for (let k = 0; k < 330; k++) { const a = H(2, k, 1, 1) * TAU * 0.86 + 0.6, r = 400 + (H(2, k, 2, 1) - 0.5) * 230; disc(c, r * Math.cos(a), r * Math.sin(a), 5 + 13 * H(2, k, 3, 1), H(2, k, 4, 1) < 0.35 ? 'rgba(255,250,236,.5)' : 'rgba(14,16,26,.75)'); }
    } }],
    micro: () => [{ z: 0, paint(c, u) {
      ring(c, 0, 0, 1500, 'rgba(20,30,40,.75)', wide(30, u));
      for (let k = 0; k <= 100; k++) line(c, [[(k - 50) * 10, 32], [(k - 50) * 10, k % 10 ? (k % 5 ? 4 : -10) : -26]], '#10181d', wide(1.4, u));
      c.save(); c.scale(-1, -1);   // the maker writes the numbers upside down, so they read correctly in the eyepiece
      for (let k = 0; k <= 10; k++) text(c, String(k * 10), -(k - 5) * 100, 42, 21, '#10181d');
      c.restore();
    } }],
    onion: s => [{ z: 0, paint(c, u, see, e) {
      const E = s.edge, cells = s.cells.filter(see);
      const path = q => { const n = 5, a = q.x0 + 1, w = q.x1 - q.x0 - 2; c.beginPath(); for (let k = 0; k <= n; k++) { const x = a + w * k / n; c[k ? 'lineTo' : 'moveTo'](x + (k === 0 ? q.s0 : k === n ? q.s1 : 0), E(q.j, x)); } for (let k = n; k >= 0; k--) { const x = a + w * k / n; c.lineTo(x - (k === 0 ? q.s0 : k === n ? q.s1 : 0), E(q.j + 1, x)); } c.closePath(); };
      cells.forEach(q => { path(q); c.fillStyle = 'rgba(247,196,84,' + (0.36 + 0.2 * H(s.seed, q.j, q.n, 20)) + ')'; c.fill(); });
      c.lineJoin = 'round';
      cells.forEach(q => { path(q); c.strokeStyle = 'rgba(150,84,16,' + 0.62 * e + ')'; c.lineWidth = wide(5, u); c.stroke(); });
      if (u < 2.5) cells.forEach(q => { path(q); c.strokeStyle = 'rgba(255,236,180,.75)'; c.lineWidth = wide(1.5, u); c.stroke(); });
    } }, { z: 7, paint(c, u, see) {
      s.cells.filter(see).forEach(q => {
        if (u < 2.5) {   // cytoplasm pressed against the wall, with threads to the nucleus
          c.strokeStyle = 'rgba(176,110,30,.3)'; c.lineWidth = wide(2, u);
          for (let k = 0; k < 4; k++) { const x = q.x0 + q.len * H(s.seed, q.j, q.n, 30 + k); c.beginPath(); c.moveTo(q.nx, q.ny); c.quadraticCurveTo((x + q.nx) / 2, q.y, x, s.edge(q.j + (k & 1), x) + (k & 1 ? -5 : 5)); c.stroke(); }
          for (let k = 0; k < 26; k++) { const x = q.x0 + 10 + (q.len - 20) * H(s.seed, q.j, q.n, 40 + k), up = k & 1; disc(c, x, s.edge(q.j + up, x) + (up ? -1 : 1) * (5 + 6 * H(s.seed, q.n, q.j, 70 + k)), 0.9, 'rgba(140,80,20,.45)'); }
        }
        oval(c, q.nx, q.ny, q.nr * 1.15, q.nr * 0.92, 0.2, u < 2.5 ? lin(c, q.nx - q.nr, q.ny - q.nr, q.nx + q.nr, q.ny + q.nr, ['rgba(176,92,18,.8)', 'rgba(120,52,6,.92)']) : 'rgba(136,64,10,.8)');
        if (u < 2) { disc(c, q.nx - 3, q.ny - 1, 2.3, 'rgba(74,28,0,.85)'); disc(c, q.nx + 4, q.ny + 2, 1.8, 'rgba(74,28,0,.8)'); }
      });
    } }],
    cheek: s => [{ z: 0, paint(c, u, see, e) {
      s.cells.filter(see).forEach(q => {
        soft(c, q.poly); c.fillStyle = 'rgba(96,162,222,.46)'; c.fill(); c.strokeStyle = 'rgba(48,96,160,' + 0.55 * e + ')'; c.lineWidth = wide(1.3, u); c.stroke();
        if (u < 2.5) {
          c.save(); c.clip();
          for (let k = 0; k < 46; k++) { const a = H(s.seed, q.i, q.j, 30 + k) * TAU, r = q.r * Math.sqrt(H(s.seed, q.j, q.i, 80 + k)); disc(c, q.x + r * Math.cos(a), q.y + r * Math.sin(a), 0.5 + 0.7 * H(s.seed, k, q.i, q.j), 'rgba(40,84,150,.4)'); }
          c.strokeStyle = 'rgba(48,96,160,' + 0.32 * e + ')'; c.lineWidth = wide(0.8, u); const a = H(s.seed, q.i, q.j, 25) * TAU, d = q.r * 0.45;
          c.beginPath(); c.moveTo(q.x + d * Math.cos(a) - 40 * Math.sin(a), q.y + d * Math.sin(a) + 40 * Math.cos(a)); c.quadraticCurveTo(q.x + d * 1.3 * Math.cos(a), q.y + d * 1.3 * Math.sin(a), q.x + d * Math.cos(a) + 40 * Math.sin(a), q.y + d * Math.sin(a) - 40 * Math.cos(a)); c.stroke(); c.restore();
        }
      });
    } }, { z: 2, paint(c, u, see) {
      s.cells.filter(see).forEach(q => { oval(c, q.nx, q.ny, q.nr * 1.2, q.nr, q.i, 'rgba(22,48,128,.86)'); if (u < 1.5) disc(c, q.nx + 1, q.ny - 1, 1.3, 'rgba(8,16,70,.8)'); });
    } }],
    leaf: s => [{ z: 0, paint(c, u, see, e) {
      const cells = s.cells.filter(see); c.lineJoin = 'round';
      cells.forEach(q => { trace(c, q.poly); c.fillStyle = q.stoma ? 'rgba(150,196,96,.4)' : 'rgba(240,176,176,' + (0.2 + 0.16 * H(s.seed, q.i, q.j, 20)) + ')'; c.fill(); });
      cells.forEach(q => { trace(c, q.poly); c.strokeStyle = 'rgba(172,42,74,' + 0.62 * e + ')'; c.lineWidth = wide(2.4, u); c.stroke(); });
      cells.forEach(q => { if (!q.stoma) oval(c, q.nx, q.ny, 4.6, 3.8, q.i, 'rgba(176,34,70,.6)'); });
    } }, { z: 2, paint(c, u, see, e) {
      s.cells.filter(q => q.stoma && see(q)).forEach(q => {
        c.save(); c.translate(q.x, q.y); c.rotate(q.tilt);
        if (u > 2.5) { oval(c, 0, 0, 16, 11, 0, 'rgba(66,122,44,.62)'); oval(c, 0, 0, 7, 2.4, 0, 'rgba(24,44,16,.7)'); c.restore(); return; }
        const g = 3.6 * q.open;
        [1, -1].forEach(k => {   // two bean-shaped guard cells with green grains
          c.beginPath(); c.moveTo(-16.5, 0); c.bezierCurveTo(-15, k * 14.5, 15, k * 14.5, 16.5, 0); c.bezierCurveTo(9, k * g * 1.4, -9, k * g * 1.4, -16.5, 0); c.closePath();
          c.fillStyle = lin(c, 0, k * 2, 0, k * 12, ['rgba(112,172,66,.72)', 'rgba(168,208,112,.5)']); c.fill(); c.strokeStyle = 'rgba(70,72,28,' + 0.85 * e + ')'; c.lineWidth = wide(1.1, u); c.stroke();
          for (let n = 0; n < 9; n++) { const t = (n + 0.5) / 9 * Math.PI, v = 0.62 + 0.24 * (H(s.seed, q.id, n, 31 + k) - 0.5) * 2; disc(c, -13.4 * Math.cos(t), k * (1.5 + 8.6 * Math.sin(t) * v), 1.45, 'rgba(30,104,28,.82)'); }
        });
        c.beginPath(); c.moveTo(-9.5, 0); c.quadraticCurveTo(0, g * 1.5, 9.5, 0); c.quadraticCurveTo(0, -g * 1.5, -9.5, 0); c.closePath(); c.fillStyle = 'rgba(52,44,24,.5)'; c.fill(); c.strokeStyle = 'rgba(40,34,14,.95)'; c.lineWidth = wide(1.2, u); c.stroke();
        c.restore();
      });
    } }],
    rhoeo: s => [{ z: 0, paint(c, u, see, e) {
      s.cells.filter(see).forEach(q => { trace(c, q.poly); c.fillStyle = 'rgba(236,222,238,.3)'; c.fill(); c.strokeStyle = 'rgba(94,74,96,' + 0.66 * e + ')'; c.lineWidth = wide(2.6, u); c.stroke(); });
    } }, { z: 2, paint(c, u, see) {
      s.cells.filter(see).forEach(q => {   // the coloured sap shrinks to the share of its volume that is left
        const gone = 1 - q.left, k = Math.sqrt(q.left) * 0.965 - (gone > 0 ? 0.012 : 0), dx = gone * 16 * Math.cos(q.lean), dy = gone * 7 * Math.sin(q.lean);
        const p = q.poly.map(v => [q.x + (v[0] - q.x) * k + dx, q.y + (v[1] - q.y) * k + dy]);
        if (gone > 0) { const r = Math.min(1, 0.45 + gone * 3), w = []; p.forEach((v, i) => { const n = p[(i + 1) % p.length]; w.push([v[0] + (n[0] - v[0]) * 0.25 * (1 - r), v[1] + (n[1] - v[1]) * 0.25 * (1 - r)], [n[0] + (v[0] - n[0]) * 0.25 * (1 - r), n[1] + (v[1] - n[1]) * 0.25 * (1 - r)]); }); soft(c, r > 0.99 ? p : w); } else trace(c, p);
        const a = Math.min(0.92, (0.5 + 0.2 * q.tone) / Math.pow(q.left, 0.6));
        c.fillStyle = 'rgba(' + (gone > 0 ? '140,24,120' : '158,44,138') + ',' + a + ')'; c.fill(); c.strokeStyle = 'rgba(92,8,84,.55)'; c.lineWidth = wide(1, u); c.stroke();
        if (u < 2.5) oval(c, q.x + dx + 14 * k * (q.tone - 0.5), q.y + dy + 6 * k, 5, 4.2, q.i, 'rgba(255,214,246,.34)');
      });
    } }],
    root: s => [{ z: 0, paint(c, u, see, e) {
      s.cells.filter(see).forEach(q => {
        c.save(); c.translate(q.x, q.y); c.rotate(q.a);
        c.beginPath(); c.roundRect(-q.w / 2, -q.h / 2, q.w, q.h, 6); c.fillStyle = 'rgba(244,184,212,.46)'; c.fill(); c.strokeStyle = 'rgba(150,60,110,' + 0.5 * e + ')'; c.lineWidth = wide(1.2, u); c.stroke();
        const R = n => H(s.seed, q.j, q.n, 100 + n), DARK = 'rgba(112,8,74,.92)';
        if (u > 2.5) { disc(c, 0, 0, q.state === 1 ? 10 : q.state ? 6 : 8, q.state ? 'rgba(112,8,74,.75)' : 'rgba(170,50,120,.5)'); c.restore(); return; }
        c.lineCap = 'round'; c.strokeStyle = DARK;
        const rod = (x, y, bx, by, x2, y2, w) => { c.lineWidth = wide(w || 2, u); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(bx, by, x2, y2); c.stroke(); };
        if (q.state === 0) {
          disc(c, 0, 0, 9, 'rgba(178,56,126,.42)'); for (let k = 0; k < 40; k++) { const a = R(k) * TAU, r = 8.4 * Math.sqrt(R(k + 50)); disc(c, r * Math.cos(a), r * Math.sin(a), 0.75, 'rgba(130,18,86,.42)'); }
          ring(c, 0, 0, 9, 'rgba(130,24,90,.45)', wide(0.7, u)); disc(c, 2.6 * R(1) - 3, 2, 2.1, 'rgba(120,10,80,.7)'); if (R(2) < 0.6) disc(c, 3.4, -2.6, 1.7, 'rgba(120,10,80,.65)');
        } else if (q.state === 1) {   // long tangled threads
          disc(c, 0, 0, 11, 'rgba(190,70,140,.2)');
          for (let k = 0; k < 13; k++) { const a = R(k) * TAU, b = a + 1.2 + 2.2 * R(k + 20), r = 10 * (0.55 + 0.45 * R(k + 40)), m = 9 * (R(k + 60) - 0.5) * 2; rod(r * Math.cos(a), r * Math.sin(a), m, m * (R(k + 80) - 0.5) * 2, r * Math.cos(b), r * Math.sin(b), 1.7); }
        } else if (q.state === 2) {   // lined up across the middle, arms trailing to both sides
          c.lineWidth = wide(0.4, u); c.strokeStyle = 'rgba(150,60,110,.35)'; for (let k = -3; k <= 3; k++) { c.beginPath(); c.moveTo(-q.w * 0.4, 0); c.quadraticCurveTo(0, k * 5, q.w * 0.4, 0); c.stroke(); } c.strokeStyle = DARK;
          for (let k = 0; k < 9; k++) { const y = -10.5 + k * 2.6, d = k & 1 ? 1 : -1; rod(-0.6 * d, y, d * 3, y + 2 * (R(k) - 0.5), d * (4 + 3.4 * R(k + 10)), y + 5 * (R(k + 20) - 0.5), 2.3); }
        } else if (q.state === 3) {   // two sets of Vs pulled apart
          const d = 3.8 + 4 * R(1);
          [1, -1].forEach(g => { for (let k = 0; k < 7; k++) { const y = -7.5 + k * 2.5; rod(g * (d + 3.2 - Math.abs(y) * 0.12), y * 0.72, g * (d - 0.5), y, g * (d - 4.4 + 2 * R(k + 5 + g)), y * 1.22 + 2 * (R(k + 30) - 0.5), 2); } });
        } else {   // two new nuclei and the plate that will part them
          const d = q.w * 0.3;
          [1, -1].forEach(g => { oval(c, g * d, 0, 4.2, 8, 0.1 * g, 'rgba(120,10,80,.72)'); for (let k = 0; k < 7; k++) rod(g * d + 2.4 * (R(k) - 0.5), -6 + 2 * k, g * d + 4 * (R(k + 9) - 0.5), -5 + 2 * k, g * d + 5 * (R(k + 19) - 0.5), -4 + 1.6 * k, 1.5); });
          c.setLineDash([2.2, 1.2]); line(c, [[0, -q.h / 2 + 2], [0, q.h / 2 - 2]], 'rgba(150,60,110,.8)', wide(1.1, u)); c.setLineDash([]);
        }
        c.restore();
      });
    } }],
    pollen: s => [{ z: 0, paint(c, u, see, e) {
      s.cells.filter(see).forEach(q => {
        if (q.len > 1) {
          c.save(); c.translate(q.x, q.y); c.rotate(q.dir); const L = q.R + q.len, bow = q.bend * q.len, y = x => 4 * bow * (x / L) * (1 - x / L);
          c.beginPath(); for (let k = 0; k <= 10; k++) c[k ? 'lineTo' : 'moveTo']((L - 5) * k / 10, y((L - 5) * k / 10) - 5.5); c.arc(L - 5.5, 0, 5.5, -Math.PI / 2, Math.PI / 2); for (let k = 10; k >= 0; k--) c.lineTo((L - 5) * k / 10, y((L - 5) * k / 10) + 5.5); c.closePath();
          c.fillStyle = 'rgba(232,192,92,.72)'; c.fill(); c.strokeStyle = 'rgba(110,72,10,' + 0.95 * e + ')'; c.lineWidth = wide(1.4, u); c.stroke();
          if (u < 3) for (let k = 0; k < q.len / 5; k++) { const x = q.R + q.len * H(s.seed, q.id, k, 41); disc(c, x, y(x) + 7 * (H(s.seed, q.id, k, 42) - 0.5), 0.9, 'rgba(130,86,16,.55)'); }
          if (q.len > 40 && u < 3) { oval(c, L - 24, y(L - 24), 5, 2.4, 0, 'rgba(136,60,20,.6)'); oval(c, L - 38, y(L - 38), 4, 2, 0, 'rgba(136,60,20,.5)'); }
          c.restore();
        }
        disc(c, q.x, q.y, q.R, lin(c, q.x - q.R, q.y - q.R, q.x + q.R, q.y + q.R, ['rgba(250,206,84,.85)', 'rgba(208,140,26,.85)'])); ring(c, q.x, q.y, q.R - 1, 'rgba(116,66,6,.9)', wide(2.4, u)); if (u < 3) ring(c, q.x, q.y, q.R - 4, 'rgba(150,96,20,.5)', wide(0.8, u));
        if (u < 3) for (let k = 0; k < 40; k++) { const a = H(s.seed, q.id, k, 51) * TAU, r = (q.R - 5) * Math.sqrt(H(s.seed, q.id, k, 52)); disc(c, q.x + r * Math.cos(a), q.y + r * Math.sin(a), 1.2, 'rgba(136,80,8,.5)'); }
      });
    } }],
    yeast: s => [{ z: 0, paint(c, u, see, e) {
      s.cells.filter(see).forEach(q => {
        const one = (x, y, R, a) => { oval(c, x, y, R * 1.15, R * 0.95, a, 'rgba(140,178,216,.75)'); c.strokeStyle = 'rgba(36,62,110,' + 0.85 * e + ')'; c.lineWidth = wide(0.55, u); c.stroke(); };
        if (q.bud) { const d = q.R * (1.1 + q.bud * 0.8), t = q.a + q.a2; one(q.x + d * Math.cos(t), q.y + d * Math.sin(t), q.R * q.bud, t); }
        one(q.x, q.y, q.R, q.a);
        if (u < 1.5) { disc(c, q.x + 0.9, q.y + 0.6, q.R * 0.42, 'rgba(240,248,255,.75)'); disc(c, q.x - q.R * 0.45, q.y - q.R * 0.3, 0.75, 'rgba(28,44,96,.8)'); }
      });
    } }],
    amoeba: s => [{ z: 0, paint(c, u, see, e) {
      s.cells.filter(see).forEach(q => {
        soft(c, q.poly); c.fillStyle = 'rgba(220,138,178,.6)'; c.fill(); c.strokeStyle = 'rgba(120,30,80,' + 0.9 * e + ')'; c.lineWidth = wide(2, u); c.stroke();
        c.save(); c.clip(); c.lineWidth = 16; c.strokeStyle = 'rgba(255,244,250,.45)'; c.stroke();
        for (let k = 0; k < 420; k++) { const t = H(s.seed, q.id, k, 1) * TAU, r = q.r * 0.86 * Math.sqrt(H(s.seed, q.id, k, 2)); disc(c, q.x + r * Math.cos(t), q.y + r * Math.sin(t), 1.1 + 1.6 * H(s.seed, q.id, k, 3), 'rgba(140,56,100,.36)'); }
        c.restore();
      });
    } }, { z: 5, paint(c, u, see) {
      s.cells.filter(see).forEach(q => {
        disc(c, q.vac.x, q.vac.y, 16, 'rgba(255,250,253,.85)'); ring(c, q.vac.x, q.vac.y, 16, 'rgba(120,50,90,.65)', wide(1.4, u));
        q.food.forEach(f => { disc(c, f.x, f.y, f.q, 'rgba(120,104,40,.6)'); ring(c, f.x, f.y, f.q + 1.5, 'rgba(90,60,40,.5)', wide(1, u)); });
        q.nuclei.forEach(n => { oval(c, n.x, n.y, q.split === 0.25 ? 30 : 21, 17, q.a, 'rgba(104,12,82,.78)'); disc(c, n.x + 3, n.y - 2, 6, 'rgba(60,0,52,.7)'); });
      });
    } }]
  };

  // ---------- the picture in the eyepiece ----------
  // One box blur along rows, written out turned by a quarter. Two or four of these give a smooth round blur.
  function boxPass(src, dst, w, h, r) {
    const whole = Math.floor(r), part = r - whole, div = 1 / (2 * r + 1), pad = whole + 1, row = new Float32Array(w + 2 * pad);
    for (let y = 0, o = 0; y < h; y++, o += w) {
      for (let i = 0; i < pad; i++) { row[i] = src[o]; row[w + pad + i] = src[o + w - 1]; }
      for (let i = 0; i < w; i++) row[pad + i] = src[o + i];
      let sum = 0; for (let i = 1; i <= 2 * whole + 1; i++) sum += row[i];
      for (let x = 0, q = y; x < w; x++, q += h) { const l = row[x], n = row[x + 2 * pad]; dst[q] = (sum + part * (l + n)) * div; sum += n - row[x + 1]; }
    }
  }
  function blur(planes, n, sigma) {   // three square planes of n x n points
    if (sigma < 0.25) return planes;
    const twice = sigma > 1.1, r = (Math.sqrt((twice ? 6 : 12) * sigma * sigma + 1) - 1) / 2, tmp = new Float32Array(n * n);
    planes.forEach(a => { for (let k = 0; k < (twice ? 2 : 1); k++) { boxPass(a, tmp, n, n, r); boxPass(tmp, a, n, n, r); } });
    return planes;
  }
  const small = document.createElement('canvas'), done = document.createElement('canvas');
  const SPARE = 1.36;   // the picture is made a little wider than the field, so that small moves only slide it
  let made = null;
  /* Works out the picture for this state; returns { canvas, x, y, um } with um the width it covers. */
  function picture(s, o, points) {
    const ob = K.OBJECTIVES[o.obj], um = K.field(ob) / o.zoom * SPARE, still = o.obj + '/' + o.zoom + '/' + o.key;
    const reach = K.field(ob) / o.zoom * (SPARE - 1) / 2;
    if (made && made.still === still && made.slide === s && made.points >= points && Math.hypot(made.x - o.x, made.y - o.y) < reach && made.light === o.iris + '/' + o.lamp + '/' + o.z) return made;
    const layers = PAINT[s.type](s), dz = o.z - K.sharpAt(ob, o.z0);
    if (s.bubbles.length) layers.push({ z: 22, paint: (c, u) => drawBubbles(c, s, u) });
    const sig = layers.map(l => K.blur(ob, o.iris, dz - l.z)), least = Math.min(...sig);
    const N = Math.max(64, Math.round(Math.min(points * SPARE, um / least * 2.6))), px = N / um;   // a blurred picture needs fewer points
    small.width = small.height = N;
    const c = small.getContext('2d', { willReadFrequently: true }), out = [0, 1, 2].map(() => new Float32Array(N * N).fill(1));
    const at = s.local(o.x, o.y), R = um * 0.72, see = q => Math.abs(q.x - at[0]) < R + q.r && Math.abs(q.y - at[1]) < R + q.r, cos = Math.cos(s.rot), sin = Math.sin(s.rot);
    layers.forEach((l, i) => {
      c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#fff'; c.fillRect(0, 0, N, N);
      // The image is turned upside down and back to front, as in a real microscope.
      c.setTransform(-px * cos, -px * sin, px * sin, -px * cos, N / 2 + px * o.x, N / 2 + px * o.y);
      l.paint(c, 1 / px, see, K.contrast(o.iris) * 1.15);
      const d = c.getImageData(0, 0, N, N).data, p = [0, 1, 2].map(k => { const a = new Float32Array(N * N); for (let n = 0; n < a.length; n++) a[n] = d[n * 4 + k] / 255; return a; });
      blur(p, N, sig[i] * px).forEach((a, k) => { const q = out[k]; for (let n = 0; n < a.length; n++) q[n] *= a[n]; });
    });
    const E = K.brightness(ob, o.iris, o.lamp), C = K.contrast(o.iris), img = c.createImageData(N, N), tint = [1, 0.975 + 0.02 * o.lamp, 0.9 + 0.07 * o.lamp];
    for (let k = 0; k < 3; k++) for (let n = 0, a = out[k]; n < a.length; n++) img.data[n * 4 + k] = 250 * E * tint[k] * (1 - (1 - a[n]) * C);
    for (let n = 3; n < img.data.length; n += 4) img.data[n] = 255;
    done.width = done.height = N; done.getContext('2d').putImageData(img, 0, 0);
    made = { canvas: done, x: o.x, y: o.y, um, still, slide: s, points, light: o.iris + '/' + o.lamp + '/' + o.z };
    return made;
  }

  // Where a place on the slide (µm) appears, and the other way round
  const unit = (g, o) => 2 * g.eye.r * o.zoom / K.field(K.OBJECTIVES[o.obj]);
  const toView = (g, o, x, y) => ({ x: g.eye.x - (x - o.x) * unit(g, o), y: g.eye.y - (y - o.y) * unit(g, o) });
  const toSlide = (g, o, x, y) => ({ x: o.x - (x - g.eye.x) / unit(g, o), y: o.y - (y - g.eye.y) / unit(g, o) });

  function eyepieceScale(c, g, o) {   // 100 divisions, 10 mm long in an 18 mm opening
    const d = 2 * g.eye.r * o.zoom / 180, big = d > 3.4;
    c.save(); c.translate(g.eye.x, g.eye.y); c.rotate(o.angle * Math.PI / 180);
    c.strokeStyle = '#0a1216'; c.lineWidth = big ? 1.1 : 0.7; c.beginPath(); c.moveTo(-50 * d, 0); c.lineTo(50 * d, 0);
    for (let k = 0; k <= 100; k++) { const h = k % 10 ? (k % 5 ? 5 : 8) : 12, x = (k - 50) * d; c.moveTo(x, 0); c.lineTo(x, -h * (big ? 1.2 : 0.85)); }
    c.stroke();
    for (let k = 0; k <= 10; k++) { c.font = '600 ' + (big ? 15 : 11) + 'px ' + NUM; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.75)'; c.strokeText(k * 10, (k * 10 - 50) * d, big ? 13 : 10); c.fillStyle = '#0a1216'; c.fillText(k * 10, (k * 10 - 50) * d, big ? 13 : 10); }
    c.restore();
  }
  function paintEye(c, g, s, o, points, marks) {
    const { x, y, r } = g.eye;
    c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); c.fillStyle = '#04090b'; c.fillRect(x - r, y - r, 2 * r, 2 * r);
    if (!o.dark) {
      const p = picture(s, o, points), k = unit(g, o), w = p.um * k; c.imageSmoothingQuality = 'high';
      const swing = o.swing || 0; if (swing) { c.beginPath(); c.arc(x + swing * 2 * r, y, r * 1.02, 0, TAU); c.clip(); }
      c.drawImage(p.canvas, x - w / 2 - (p.x - o.x) * k, y - w / 2 - (p.y - o.y) * k, w, w);
      const v = c.createRadialGradient(x, y, r * 0.7, x, y, r); v.addColorStop(0, 'rgba(20,14,0,0)'); v.addColorStop(0.9, 'rgba(20,14,0,.13)'); v.addColorStop(1, 'rgba(10,8,0,.6)'); c.fillStyle = v; c.fillRect(x - r, y - r, 2 * r, 2 * r);
      if (!swing) {
        marks.forEach(m => { const q = toView(g, o, m.x, m.y); if (Math.hypot(q.x - x, q.y - y) > r + 9) return; c.globalAlpha = m.old ? 0.4 : 1; const R = o.zoom > 1 || o.obj === 2 && m.n === 1 ? 9 : 6.5; ring(c, q.x, q.y, R, '#fff', 4.4); ring(c, q.x, q.y, R, MARKS[m.c], 2.6); if (m.n > 1) { disc(c, q.x + R, q.y - R, 6.4, MARKS[m.c]); text(c, m.c + 1, q.x + R, q.y - R + 0.5, 10, '#fff'); } c.globalAlpha = 1; });
        if (o.scale) eyepieceScale(c, g, o);
      }
    }
    c.restore();
    ring(c, x, y, r + 3.5, lin(c, x - r, y - r, x + r, y + r, ['#ffe9a6', '#b17d1a', '#ffe08a', '#7d560c']), 7); ring(c, x, y, r - 0.5, 'rgba(0,0,0,.65)', 1.6);
    if (o.pin) {   // name of the part that was tapped
      const q = toView(g, o, o.pin.x, o.pin.y);
      if (Math.hypot(q.x - x, q.y - y) < r - 4) {
        c.font = '600 15px -apple-system, "Segoe UI", Roboto, "Noto Sans", sans-serif'; const w = c.measureText(o.pin.text).width + 22, bx = Math.max(6, Math.min(g.w - w - 6, q.x - w / 2)), up = q.y > y - r * 0.5, by = up ? q.y - 48 : q.y + 18;
        line(c, [[q.x, q.y], [q.x, up ? by + 28 : by + 2]], '#083f4b', 2); disc(c, q.x, q.y, 4.5, '#fff'); disc(c, q.x, q.y, 3, '#c4126a');
        box(c, bx, by, w, 30, 9, '#083f4b'); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(o.pin.text, bx + w / 2, by + 15.5);
      }
    }
  }

  // ---------- the instrument ----------
  function room(c, g) {
    c.fillStyle = lin(c, 0, 0, 0, g.h, ['#0d4452', '#0a313c', '#072630']); c.fillRect(0, 0, g.w, g.h);
    const y = g.scope.top ? g.h - 26 : g.h - 48;
    if (!g.scope.top) {
      c.fillStyle = lin(c, 0, y, 0, g.h, ['#8a4c24', '#5f3115']); c.fillRect(0, y, g.w, g.h - y); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(0, y, g.w, 3);
      c.strokeStyle = 'rgba(30,10,0,.22)'; for (let q = y + 9; q < g.h; q += 8) { c.beginPath(); c.moveTo(0, q); for (let p = 0; p <= g.w; p += 65) c.quadraticCurveTo(p + 32, q + Math.sin(p * 0.02 + q) * 3, p + 65, q + Math.sin(p * 0.013 + q * 2) * 2); c.stroke(); }
    } else { c.fillStyle = 'rgba(0,0,0,.24)'; c.fillRect(0, g.scope.top, g.w, g.h); c.fillStyle = 'rgba(255,255,255,.09)'; c.fillRect(0, g.scope.top, g.w, 1.5); }
    glow(c, g.eye.x, g.eye.y, g.eye.r * 1.5, '255,240,200', 0.1);
  }
  const AX = 92, LENS = [30, 46, 69], CREAM = ['#fffaf0', '#efe6d2', '#c9bb9c'], STEEL = ['#7f9198', '#eef4f5', '#5d7078'], BLACK = ['#3a474d', '#1a2529', '#0b1215'];
  const TINT = { letter: '#f6f1e2', micro: '#dfe9ec', onion: '#f0b83f', cheek: '#7fb0e0', leaf: '#dd8f9b', rhoeo: '#a03a90', root: '#d0588f', pollen: '#e8bb45', yeast: '#a8bfd8', amoeba: '#d488ab' };
  function paintScope(c, g, s, o) {
    const S = g.scope; c.save();
    if (S.top) { c.beginPath(); c.rect(0, S.top + 2, g.w, g.h - S.top); c.clip(); }
    c.translate(S.x, S.y); c.scale(S.k, S.k);
    const stage = 254 - Math.max(-6, Math.min(5, (o.z - o.z0) * 0.006)), lit = o.dark ? 0 : o.lamp;
    // tube and head
    oval(c, 118, 392, 104, 9, 0, 'rgba(0,0,0,.4)');
    c.save(); c.translate(120, 112); c.rotate(0.62); box(c, -17, -78, 34, 74, 5, lin(c, -17, 0, 17, 0, CREAM)); box(c, -13, -104, 26, 30, 3, lin(c, -13, 0, 13, 0, STEEL)); box(c, -17, -117, 34, 17, 5, lin(c, -17, 0, 17, 0, BLACK)); box(c, -17, -34, 34, 4, 0, '#c08a1e'); c.restore();
    // arm: one curved casting from the base to the head
    c.fillStyle = lin(c, 140, 0, 206, 0, CREAM); c.beginPath(); c.moveTo(152, 372); c.lineTo(202, 372); c.bezierCurveTo(212, 270, 214, 180, 176, 118); c.bezierCurveTo(166, 102, 150, 98, 132, 98); c.lineTo(62, 98); c.quadraticCurveTo(54, 98, 54, 108); c.lineTo(54, 134); c.quadraticCurveTo(54, 142, 62, 142); c.lineTo(134, 142); c.bezierCurveTo(166, 160, 172, 250, 152, 372); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(120,96,50,.35)'; c.lineWidth = 1; c.stroke();
    // base and lamp
    box(c, 28, 366, 188, 26, [16, 16, 7, 7], lin(c, 0, 366, 0, 392, CREAM)); box(c, 28, 386, 188, 6, [0, 0, 5, 5], '#0d5c6b');
    box(c, AX - 25, 346, 50, 22, [9, 9, 2, 2], lin(c, AX - 25, 0, AX + 25, 0, BLACK)); box(c, AX - 17, 342, 34, 6, 3, lit ? '#fff3c4' : '#5d7078');
    // light: from the lamp, through the condenser, as a cone into the objective
    const cone = 5 + 20 * o.iris * K.OBJECTIVES[o.obj].na / 0.65;
    if (lit) { c.globalCompositeOperation = 'lighter'; glow(c, AX, 344, 46, '255,226,140', 0.25 + 0.55 * lit); poly(c, [[AX - 15, 343], [AX + 15, 343], [AX + 14, 306], [AX - 14, 306]], 'rgba(255,226,140,' + (0.1 + 0.4 * lit) + ')'); poly(c, [[AX - cone, 270], [AX + cone, 270], [AX + 2, stage - 8], [AX - 2, stage - 8]], 'rgba(255,236,170,' + (0.25 + 0.6 * lit) + ')'); c.globalCompositeOperation = 'source-over'; }
    // stage bracket, stage, slide
    box(c, 120, stage + 9, 56, 12, 3, lin(c, 0, stage + 9, 0, stage + 21, BLACK));
    poly(c, [[AX - 22, 272], [AX + 22, 272], [AX + 17, 290], [AX - 17, 290]], lin(c, AX - 22, 0, AX + 22, 0, STEEL)); box(c, AX - 20, 290, 40, 13, 3, lin(c, AX - 20, 0, AX + 20, 0, BLACK));
    line(c, [[AX - 18, 297], [AX - 32 - 6 * o.iris, 297 + 5 * o.iris]], '#c9d6d8', 3); disc(c, AX - 32 - 6 * o.iris, 297 + 5 * o.iris, 4, '#c4126a');
    box(c, 30, stage, 134, 10, 3, lin(c, 0, stage, 0, stage + 10, BLACK)); c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(31, stage, 132, 1.2);
    const sx = AX + Math.max(-16, Math.min(16, o.x / 130));
    box(c, sx - 40, stage - 4, 80, 4, 1, 'rgba(196,232,242,.85)'); oval(c, sx, stage - 4.6, 13, 1.6, 0, TINT[s.type]); box(c, sx - 17, stage - 6.4, 34, 1.8, 0.5, 'rgba(235,250,255,.8)');
    box(c, 34, stage - 7, 15, 7, 2, lin(c, 0, stage - 7, 0, stage, STEEL)); box(c, 136, stage - 7, 15, 7, 2, lin(c, 0, stage - 7, 0, stage, STEEL));
    // nosepiece: the chosen lens points down, the others wait at the sides
    const turn = o.swing || 0, lens = i => { const d = ((i - o.obj + 4) % 3) - 1; return d + turn; };
    [0, 1, 2].sort((a, b) => Math.abs(lens(b)) - Math.abs(lens(a))).forEach(i => {
      const a = lens(i) * 0.98, L = LENS[i]; c.save(); c.translate(AX, 160); c.rotate(-a); if (Math.abs(a) > 0.3) c.scale(0.86, 0.86);
      box(c, -14, 14, 28, L * 0.62, 3, lin(c, -14, 0, 14, 0, STEEL)); box(c, -14, 14 + L * 0.34, 28, 6, 0, RINGS[i]);
      poly(c, [[-12, 14 + L * 0.62], [12, 14 + L * 0.62], [6.5, 14 + L], [-6.5, 14 + L]], lin(c, -12, 0, 12, 0, STEEL)); c.restore();
    });
    poly(c, [[AX - 34, 142], [AX + 34, 142], [AX + 27, 168], [AX - 27, 168]], lin(c, AX - 34, 0, AX + 34, 0, BLACK)); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(AX - 32, 143, 64, 2);
    // focus knobs: coarse outside, fine inside
    const kx = 184, ky = 306, dial = (r, col, a, n) => { disc(c, kx + 1.5, ky + 2.5, r, 'rgba(0,0,0,.35)'); disc(c, kx, ky, r, lin(c, kx - r, ky - r, kx + r, ky + r, col)); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1; c.beginPath(); for (let k = 0; k < n; k++) { const t = a + k / n * TAU; c.moveTo(kx + (r - 4) * Math.cos(t), ky + (r - 4) * Math.sin(t)); c.lineTo(kx + r * Math.cos(t), ky + r * Math.sin(t)); } c.stroke(); disc(c, kx + (r - 6) * Math.cos(a), ky + (r - 6) * Math.sin(a), 1.8, '#fff'); };
    dial(25, BLACK, o.coarse / 160, 26); dial(14, ['#e52a86', '#c4126a', '#8a0a48'], o.fine / 16, 14);
    c.restore();
    const P = K.power(K.OBJECTIVES[o.obj]), n = g.note, f = K.field(K.OBJECTIVES[o.obj]) / 1000;
    text(c, P + '×', n[0][0], n[0][1], 34, '#ffc94a', 'left'); text(c, '10 × ' + P / 10, n[0][0], n[0][1] + 26, 14, '#b9d6da', 'left');
    text(c, 'Ø ' + f + ' mm', n[1][0], n[1][1], 17, '#e6f2f3', 'left');
  }

  // Small key drawings for the slide-making step: each part is added as its step is done
  const LAY = { place: 1, peel: '<path class="tissue" d="M118 60q40-14 84 0q8 14-4 26q-44 10-80-2q-8-12 0-24z"/>', drop: '<ellipse class="water" cx="160" cy="74" rx="62" ry="24"/>', stain: '<ellipse class="stain" cx="160" cy="74" rx="62" ry="24"/>', cover: '<path class="cover" d="M112 42h96v64h-96z"/>', blot: '<path class="paper" d="M210 36h52v76h-52z"/>', press: '<path class="ray" d="M160 14v24M150 28l10 12 10-12"/>', dust: [[136, 66], [152, 82], [166, 64], [184, 80], [174, 90], [144, 74]].map(p => `<circle class="dot" cx="${p[0]}" cy="${p[1]}" r="4"/>`).join(''), cut: '<path class="tissue" d="M150 58h18q8 14 0 32h-18q-8-14 0-32z"/>', wait: '<circle cx="288" cy="34" r="16" class="clock"/><path d="M288 24v10l7 5"/>', ruler: '<path d="M130 74h60M130 66v16M142 70v8M154 70v8M166 70v8M178 70v8M190 66v16"/>', none: '' };
  const schematic = kinds => '<svg viewBox="0 0 320 126" aria-hidden="true"><path class="glass" d="M20 32h280v84H20z"/>' + kinds.map(k => LAY[k] === 1 ? '' : LAY[k]).join('') + '</svg>';

  root.ScopeDraw = { TALL, WIDE, RINGS, MARKS, room, paintEye, paintScope, toView, toSlide, unit, schematic, line, text, disc, ring, forget: () => { made = null; }, PAINT, TINT, tools: { wide, lin, oval, soft, trace, poly } };   // slides-lab adds its own slides to PAINT
})(window);
