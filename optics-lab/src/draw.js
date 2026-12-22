/* Optical bench pictures: where every part sits and how it is painted. Knows nothing about controls.
   Sizes are in scene units. The scene is 390 x 516 on a phone and 650 x 404 on a wide screen.
   Heights on the bench are drawn several times larger than lengths, as in textbook ray diagrams. */
(function (root) {
  const K = root.OpticsKernel, RAD = K.RAD, TAU = Math.PI * 2;
  const NUM = '"OL Barlow", "Segoe UI", Roboto, sans-serif', SANS = '-apple-system, "Segoe UI", Roboto, "Noto Sans", sans-serif';
  const TALL = { w: 390, h: 516, x0: 27, px: 2.8, axis: 356, vs: 17, rail: 440, view: { x: 12, y: 12, w: 236, h: 224 }, glass: [[322, 66], [322, 184]], r: 50,
    dial: [[108, 72], [282, 72]], dr: 60, slab: [172, 286], prism: [163, 336] };
  const WIDE = { w: 650, h: 404, x0: 42, px: 4.75, axis: 280, vs: 14, rail: 345, view: { x: 14, y: 12, w: 262, h: 200 }, glass: [[378, 96], [544, 96]], r: 74,
    dial: [[556, 106], [556, 294]], dr: 78, slab: [226, 146], prism: [178, 214] };
  const A_COL = '#ffc94a', B_COL = '#ff5fa2';   // the two moving parts, their knobs and their magnifiers share a colour
  const LIGHT = {   // [wavelength in nm, red, green, blue]
    white: [[620, 1, 0, 0], [540, 0, 1, 0], [460, 0, 0, 1]],
    red: [[656.3, 1, 0.12, 0.08]], yellow: [[K.SODIUM, 1, 0.76, 0.12]], green: [[540, 0.2, 1, 0.3]], blue: [[460, 0.25, 0.45, 1]]
  };
  const RAINBOW = [[650, '255,40,40'], [610, '255,130,20'], [580, '250,220,30'], [545, '60,230,70'], [500, '30,220,210'], [465, '60,110,255'], [430, '160,60,255']];
  const css = l => LIGHT[l][0].slice(1).map(v => Math.round(v * 255)).join();

  // ---------- brush helpers ----------
  function lin(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; }
  function box(c, x, y, w, h, r, fill) { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
  function disc(c, x, y, r, fill) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function line(c, pts, color, width) { c.strokeStyle = color; c.lineWidth = width; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.stroke(); }
  function poly(c, pts, fill) { c.fillStyle = fill; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.closePath(); c.fill(); }
  function text(c, s, x, y, size, color, align, font) { c.font = '600 ' + size + 'px ' + (font || NUM); c.fillStyle = color; c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); }
  function glow(c, x, y, r, rgb, a) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)'); disc(c, x, y, r, g); }
  function wood(c, x, y, w, h, stops) {
    c.fillStyle = lin(c, 0, y, 0, y + h, stops); c.fillRect(x, y, w, h);
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.strokeStyle = 'rgba(30,10,0,.22)'; c.lineWidth = 1;
    for (let q = y + 5; q < y + h; q += 7) { c.beginPath(); c.moveTo(x, q); for (let p = x; p <= x + w; p += 65) c.quadraticCurveTo(p + 32, q + Math.sin(p * 0.02 + q) * 3, p + 65, q + Math.sin(p * 0.013 + q * 2) * 2); c.stroke(); }
    c.restore();
  }

  // ---------- the bench ----------
  const X = (g, cm) => g.x0 + cm * g.px, Yc = (g, cm) => g.axis - cm * g.vs;
  const mirrorOf = s => /Mirror$/.test(s.shape);
  const distances = s => ({ u: s.far ? Infinity : Math.abs(s.pos.opt - s.pos.obj), v: s.pos.scr - s.pos.opt });

  function benchRoom(c, g) {
    c.fillStyle = lin(c, 0, 0, 0, g.rail, ['#0b3a46', '#0a313c', '#072630']); c.fillRect(0, 0, g.w, g.h);
    c.fillStyle = 'rgba(255,255,255,.035)'; c.fillRect(0, g.axis - 78, g.w, 1.5);
    wood(c, 0, g.rail + 22, g.w, g.h - g.rail - 22, ['#8a4c24', '#5f3115']);
    c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(0, g.rail + 22, g.w, 4);
    // rail: a steel bar with a paper scale along it
    const x = X(g, 0) - 14, w = 120 * g.px + 28;
    box(c, x + 6, g.rail + 21, w - 6, 9, 3, 'rgba(0,0,0,.4)');
    box(c, x, g.rail, w, 24, 4, lin(c, 0, g.rail, 0, g.rail + 24, ['#f2f6f6', '#a9b8bc', '#6c7f85']));
    c.fillStyle = '#fff6d8'; c.fillRect(x + 6, g.rail + 7, w - 12, 13);
    for (let k = 0; k <= 120; k++) { const big = k % 10 === 0; line(c, [[X(g, k), g.rail + 7], [X(g, k), g.rail + (big ? 13 : k % 5 ? 9.5 : 11)]], '#10282f', big ? 1.2 : 0.5); if (k % 20 === 0) text(c, String(k), X(g, k) + (k ? 0 : 1), g.rail + 16.5, 8, '#10282f'); }
    // frame for the front view of the screen
    const v = g.view;
    box(c, v.x + 3, v.y + 5, v.w, v.h, 14, 'rgba(0,0,0,.35)');
    box(c, v.x, v.y, v.w, v.h, 14, lin(c, v.x, v.y, v.x + v.w, v.y + v.h, ['#ffe08a', '#c08a1e', '#ffe08a', '#9a6a10']));
  }

  // The far view out of a window, used as the picture and beside the bench
  function farView(c, w, h) {
    c.fillStyle = lin(c, 0, 0, 0, h * 0.7, ['#3f8fd0', '#bfe3f5']); c.fillRect(0, 0, w, h);
    disc(c, w * 0.8, h * 0.16, w * 0.07, '#fff3b0');
    poly(c, [[0, h * 0.62], [w * 0.3, h * 0.42], [w * 0.55, h * 0.6], [w * 0.8, h * 0.46], [w, h * 0.6], [w, h], [0, h]], '#5d8f6a');
    c.fillStyle = '#a9c25a'; c.fillRect(0, h * 0.68, w, h);
    c.fillStyle = '#5a3416'; c.fillRect(w * 0.27, h * 0.42, w * 0.06, h * 0.42);
    [[0.3, 0.27, 0.15], [0.19, 0.38, 0.11], [0.41, 0.38, 0.11], [0.3, 0.42, 0.13]].forEach(q => disc(c, w * q[0], h * q[1], w * q[2], '#1f6a35'));
    c.fillStyle = '#f6e3c0'; c.fillRect(w * 0.6, h * 0.56, w * 0.26, h * 0.26); poly(c, [[w * 0.56, h * 0.57], [w * 0.73, h * 0.4], [w * 0.9, h * 0.57]], '#c23b2c');
    c.fillStyle = '#3b525b'; c.fillRect(w * 0.7, h * 0.67, w * 0.07, h * 0.15);
  }
  // An arrow with a flag on one side, cut in a plate and covered with fine wire gauze
  function arrowView(c, w, h) {
    c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.save(); c.scale(w / 24, h / 24);
    poly(c, [[12, 2], [16.4, 8], [13.4, 8], [13.4, 12.2], [18.6, 12.2], [18.6, 16.4], [13.4, 16.4], [13.4, 22], [10.6, 22], [10.6, 8], [7.6, 8]], '#fff');
    c.restore(); c.strokeStyle = '#000'; c.lineWidth = w / 110;
    for (let k = 1; k < 16; k++) { c.beginPath(); c.moveTo(k * w / 16, 0); c.lineTo(k * w / 16, h); c.moveTo(0, k * h / 16); c.lineTo(w, k * h / 16); c.stroke(); }
  }
  const TEX = 160, OBJECT = { near: 1.2, far: 0.14 };   // half size: cm for the arrow, slope for the far view
  const textures = {};
  function texture(far) {
    const key = far ? 'far' : 'near';
    if (!textures[key]) {
      const cv = document.createElement('canvas'); cv.width = cv.height = TEX;
      const c = cv.getContext('2d', { willReadFrequently: true }); (far ? farView : arrowView)(c, TEX, TEX);
      const d = c.getImageData(0, 0, TEX, TEX).data, out = new Float32Array(TEX * TEX * 3);
      for (let k = 0; k < TEX * TEX; k++) for (let q = 0; q < 3; q++) out[k * 3 + q] = Math.pow(d[k * 4 + q] / 255, 2.2);
      textures[key] = out;
    }
    return textures[key];
  }

  /* The light on the screen. For each colour the traced rays give the size of the picture and how far
     light from one point spreads; the picture is the object at that size, blurred by that spread. */
  const small = document.createElement('canvas');
  function paintView(c, g, s, el, wide, detail, dark) {
    const v = g.view, x = v.x + 7, y = v.y + 7, w = v.w - 14, h = v.h - 14, unit = w / wide;   // unit: scene units per cm
    c.save(); c.beginPath(); c.roundRect(x, y, w, h, 9); c.clip();
    c.fillStyle = '#1c2b30'; c.fillRect(x, y, w, h);
    const { u, v: dist } = distances(s), D = s.stop, hl = s.height.opt, hs = s.height.scr;
    if (dist > 0.5 && !dark) {
      const tex = texture(s.far), size = s.far ? OBJECT.far : OBJECT.near;
      const cols = LIGHT[s.light].map(l => ({ m: K.scale(el, l[0], u, dist), eps: K.spread(el, l[0], u, dist, D, 24), rgb: l.slice(1) }));
      const blur = Math.max(...cols.map(q => Math.max(...q.eps.map(Math.abs)))), mm = Math.max(...cols.map(q => Math.abs(q.m)));
      const cy = q => (s.far ? hl : hl - q.m * hl) - hs;
      const B = size * mm + blur, mid = cy(cols[0]);
      const L = Math.max(-wide / 2, -B), R = Math.min(wide / 2, B), top = Math.min(h / unit / 2, mid + B), bot = Math.max(-h / unit / 2, mid - B);
      if (top > bot) {
        const p = Math.max((R - L) / detail, (top - bot) / detail, blur / (detail < 100 ? 5 : 7)), nx = Math.max(2, Math.ceil((R - L) / p)), ny = Math.max(2, Math.ceil((top - bot) / p));
        const out = new Float32Array(nx * ny * 3), gain = 1.7 * Math.pow(D / dist / 0.09, 0.8);
        for (const q of cols) blurInto(out, nx, ny, p, L, top - cy(q), q, tex, size);
        small.width = nx; small.height = ny;
        const sc = small.getContext('2d'), img = sc.createImageData(nx, ny);
        for (let k = 0; k < nx * ny; k++) { for (let q = 0; q < 3; q++) img.data[k * 4 + q] = 255 * Math.pow(1 - Math.exp(-gain * out[k * 3 + q]), 0.4545); img.data[k * 4 + 3] = 255; }
        sc.putImageData(img, 0, 0);
        c.globalCompositeOperation = 'lighter'; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
        c.drawImage(small, x + w / 2 + L * unit, y + h / 2 - top * unit, nx * p * unit, ny * p * unit);
        c.globalCompositeOperation = 'source-over';
      }
    }
    // faint centimetre squares printed on the screen, and its centre
    c.strokeStyle = 'rgba(255,255,255,.13)'; c.lineWidth = 0.8; c.beginPath();
    for (let k = -4; k <= 4; k++) { c.moveTo(x + w / 2 + k * unit, y); c.lineTo(x + w / 2 + k * unit, y + h); c.moveTo(x, y + h / 2 + k * unit); c.lineTo(x + w, y + h / 2 + k * unit); }
    c.stroke();
    line(c, [[x + w / 2 - 9, y + h / 2], [x + w / 2 + 9, y + h / 2]], 'rgba(255,95,162,.9)', 1.4); line(c, [[x + w / 2, y + h / 2 - 9], [x + w / 2, y + h / 2 + 9]], 'rgba(255,95,162,.9)', 1.4);
    line(c, [[x + w - 12 - unit, y + h - 10], [x + w - 12, y + h - 10]], '#fff', 2); text(c, '1 cm', x + w - 12 - unit / 2, y + h - 19, 11, '#fff');
    c.restore();
  }
  function blurInto(out, nx, ny, p, left, top, q, tex, size) {
    // the spread as a small round stencil
    const far = Math.max(...q.eps.map(Math.abs)) / p, k = Math.ceil(far) + 1, w = 2 * k + 1, st = new Float32Array(w * w);
    q.eps.forEach(e => {
      const r = Math.abs(e) / p, n = Math.max(4, Math.ceil(TAU * r * 1.5));
      for (let a = 0; a < n; a++) {
        const x = k + r * Math.cos(a / n * TAU), y = k + r * Math.sin(a / n * TAU), i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, m = 1 / n / q.eps.length;
        st[j * w + i] += m * (1 - fx) * (1 - fy);
        if (fx) st[j * w + i + 1] += m * fx * (1 - fy);
        if (fy) st[(j + 1) * w + i] += m * (1 - fx) * fy;
        if (fx && fy) st[(j + 1) * w + i + 1] += m * fx * fy;
      }
    });
    const taps = [];
    for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) if (st[j * w + i] > 1e-6) taps.push([i - k, j - k, st[j * w + i]]);
    const mono = q.rgb.filter(x => x > 0).length > 1, ch = q.rgb.indexOf(1);
    const step = TEX / (2 * size * q.m);
    for (let j = -k; j < ny + k; j++) {
      const ty = TEX / 2 - (top - (j + 0.5) * p) * step - 0.5, y0 = Math.floor(ty), fy = ty - y0;
      if (y0 < 0 || y0 >= TEX - 1) continue;
      for (let i = -k; i < nx + k; i++) {
        const tx = TEX / 2 + (left + (i + 0.5) * p) * step - 0.5, x0 = Math.floor(tx), fx = tx - x0;
        if (x0 < 0 || x0 >= TEX - 1) continue;
        const a = (y0 * TEX + x0) * 3 + (mono ? 1 : ch), b = a + TEX * 3;
        const val = (tex[a] * (1 - fx) + tex[a + 3] * fx) * (1 - fy) + (tex[b] * (1 - fx) + tex[b + 3] * fx) * fy;
        if (val < 0.004) continue;
        for (const t of taps) {
          const X = i + t[0], Y = j + t[1];
          if (X < 0 || Y < 0 || X >= nx || Y >= ny) continue;
          const o = (Y * nx + X) * 3;
          if (mono) { out[o] += val * t[2] * q.rgb[0]; out[o + 1] += val * t[2] * q.rgb[1]; out[o + 2] += val * t[2] * q.rgb[2]; } else out[o + ch] += val * t[2];
        }
      }
    }
  }

  function upright(c, g, cm, yTop, color) {
    const x = X(g, cm);
    box(c, x - 2, yTop, 4, g.rail - yTop, 1, lin(c, x - 2, 0, x + 2, 0, ['#8a6114', '#ffe9a6', '#8a6114']));
    box(c, x - 13, g.rail - 9, 26, 15, 3, lin(c, 0, g.rail - 9, 0, g.rail + 6, ['#3b525b', '#152a32']));
    line(c, [[x, g.rail - 4], [x, g.rail + 13]], '#c4126a', 1.4);
    if (color) knob(c, x, g.rail + 36, color);
  }
  function knob(c, x, y, color) {
    disc(c, x + 2, y + 3, 14, 'rgba(0,0,0,.4)'); disc(c, x, y, 14, '#fff'); disc(c, x, y, 12, color);
    poly(c, [[x - 9, y], [x - 4, y - 5], [x - 4, y + 5]], '#083f4b'); poly(c, [[x + 9, y], [x + 4, y - 5], [x + 4, y + 5]], '#083f4b');
  }
  function lampBox(c, g, x, dir, rgb, dark) {
    const y = g.axis;
    if (dark) rgb = '70,90,96'; else { c.globalCompositeOperation = 'lighter'; glow(c, x, y, 70, rgb, 0.4); c.globalCompositeOperation = 'source-over'; }
    box(c, dir > 0 ? x - 22 : x + 3, y - 28, 19, 56, 4, lin(c, 0, y - 28, 0, y + 28, ['#4a626b', '#1b323b']));
    box(c, x - 2.5, y - 32, 5, 64, 1.5, '#0c1a20');
    line(c, [[x, y + g.vs], [x, y - g.vs]], 'rgb(' + rgb + ')', 3); poly(c, [[x, y - g.vs - 5], [x - 5, y - g.vs + 4], [x + 5, y - g.vs + 4]], 'rgb(' + rgb + ')');
  }
  function windowBox(c, g, right) {
    const w = right ? 26 : 24, h = 96, x = right ? g.w - w - 2 : 2, y = g.axis - 50;
    c.globalCompositeOperation = 'lighter'; glow(c, x + w / 2, g.axis, 90, '190,225,255', 0.3); c.globalCompositeOperation = 'source-over';
    box(c, x - 2, y - 3, w + 4, h + 6, 3, '#fff6d8'); c.save(); c.beginPath(); c.rect(x + 1, y, w - 2, h); c.clip(); c.translate(x - 32, y); farView(c, 96, 96); c.restore();
    c.fillStyle = '#fff6d8'; c.fillRect(x, g.axis - 3, w, 3);
  }
  function optic(c, g, s) {
    const x = X(g, s.pos.opt), y = Yc(g, s.height.opt), H = K.HALF * g.vs, b = 3 + 60 / s.f, D = s.stop / 2 * g.vs;
    const path = f => { c.beginPath(); f(); c.closePath(); };
    if (mirrorOf(s)) {   // silvered on the right, where the light arrives
      const k = s.shape === 'concaveMirror' ? 1 : -1;
      path(() => { c.moveTo(x + k * b, y - H); c.quadraticCurveTo(x - k * b, y, x + k * b, y + H); c.lineTo(x + k * b - 5, y + H); c.quadraticCurveTo(x - k * b - 5, y, x + k * b - 5, y - H); });
      c.fillStyle = lin(c, 0, y - H, 0, y + H, ['#8aa0a7', '#f8fbfb', '#8aa0a7']); c.fill();
      c.strokeStyle = '#ffffff'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x + k * b, y - H); c.quadraticCurveTo(x - k * b, y, x + k * b, y + H); c.stroke();
    } else {
      const k = s.shape === 'convexLens' ? 1 : -1, e = k > 0 ? 1.5 : b + 2, m = k > 0 ? 2 * b + 1.5 : 2 - b;
      path(() => { c.moveTo(x - e, y - H); c.quadraticCurveTo(x - m, y, x - e, y + H); c.lineTo(x + e, y + H); c.quadraticCurveTo(x + m, y, x + e, y - H); });
      c.fillStyle = lin(c, x - b, 0, x + b, 0, ['rgba(190,240,250,.75)', 'rgba(120,200,220,.35)', 'rgba(220,250,255,.8)']); c.fill(); c.strokeStyle = 'rgba(230,252,255,.95)'; c.lineWidth = 1.2; c.stroke();
    }
    // iris: dark blades leave an opening D wide
    const q = mirrorOf(s) ? x + b + 6 : x - b - 7;
    [[-1, y - H - 3, H + 3 - D], [1, y + D, H + 3 - D]].forEach(r => box(c, q - 2, r[1], 4, r[2], 1, '#050c0f'));
    [y - D, y + D].forEach(r => line(c, [[q - 4, r], [q + 4, r]], A_COL, 1.4));
    box(c, x - 6, y - H - 7, 12, 5, 2, '#d8a83b'); box(c, x - 6, y + H + 2, 12, 5, 2, '#d8a83b');
  }
  function rays(c, g, s, el) {
    const { u, v } = distances(s), dir = el.mirror ? -1 : 1, hl = s.height.opt, D = s.stop, list = [-0.48, -0.24, 0, 0.24, 0.48].map(k => k * D);
    const place = p => [X(g, s.pos.opt + dir * p.x), Yc(g, p.y + hl)];
    const nm = s.light === 'white' ? K.SODIUM : LIGHT[s.light][0][0], one = s.light === 'white' ? '255,205,90' : css(s.light), two = s.light === 'white' ? '90,220,235' : css(s.light);
    c.save(); c.beginPath(); c.rect(0, g.axis - 108, g.w, g.rail - 4 - g.axis + 108); c.clip();
    c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    (s.far ? [-0.06, 0.06] : [1, -1]).forEach((y, n) => {
      const rgb = n ? two : one, vi = K.paraxial(el, nm, u);
      list.forEach(h => {
        const r = K.ray(el, nm, u, s.far ? y : y - hl, h);
        if (!r) return;
        const pts = r.path.slice();
        if (s.far) pts[0] = { x: -130, y: h - 130 * y };
        const end = Math.max(2, v), out = (el.mirror ? -1 : 1) * end;
        pts.push({ x: out, y: K.heightAt(el, r, end) });
        line(c, pts.map(place), 'rgba(' + rgb + ',.62)', 1.5);
        if (vi < 0 && vi > -130) { c.setLineDash([3, 5]); const back = pts[pts.length - 2], w = el.mirror ? -vi : vi; line(c, [place(back), place({ x: w, y: K.heightAt(el, r, vi) })], 'rgba(' + rgb + ',.4)', 1.2); c.setLineDash([]); }
      });
    });
    c.restore();
  }
  function paintBench(c, g, s, el, opt) {
    const { v } = distances(s), m = mirrorOf(s), rgb = css(s.light === 'white' ? 'yellow' : s.light).replace('255,194,31', '255,214,120');
    c.setLineDash([2, 6]); line(c, [[X(g, 0), g.axis], [X(g, 120), g.axis]], 'rgba(255,255,255,.28)', 1); c.setLineDash([]);
    if (s.far) windowBox(c, g, m); else { upright(c, g, s.pos.obj, g.axis + 28, s.move[0] === 'obj' ? A_COL : null); lampBox(c, g, X(g, s.pos.obj), m ? -1 : 1, rgb, opt.dark); }
    upright(c, g, s.pos.opt, Yc(g, s.height.opt) + K.HALF * g.vs, s.move[0] === 'opt' ? A_COL : null);
    if (opt.rays) rays(c, g, s, el);
    optic(c, g, s);
    // The screen. In front of a mirror it stands a little to one side, so it is drawn as see-through.
    const x = X(g, s.pos.scr), y = Yc(g, s.height.scr);
    upright(c, g, s.pos.scr, y + 46, B_COL);
    c.globalAlpha = m ? 0.62 : 1;
    if (v > 0 && !opt.dark) { c.globalCompositeOperation = 'lighter'; glow(c, x, y, 34, '255,240,200', 0.22); c.globalCompositeOperation = 'source-over'; }
    box(c, x - 3, y - 50, 6, 100, 2, lin(c, x - 3, 0, x + 3, 0, ['#ffffff', '#c9d6d8'])); c.globalAlpha = 1;
    line(c, [[x - 5, y], [x + 5, y]], '#ff5fa2', 1.6);
  }

  // Round magnifier over a scale. `spots` are beams near the pointer: [offset in scale units, colour].
  function magnifier(c, x, y, r, value, o) {
    const px = o.px;
    disc(c, x + 3, y + 5, r + 4, 'rgba(0,0,0,.35)');
    c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = '#e3eaea'; c.fill(); c.clip();
    c.fillStyle = '#fff6d8'; c.fillRect(x - r, y - r * 0.12, 2 * r, 2 * r);
    if (o.spots) { c.fillStyle = '#0c2a33'; c.fillRect(x - r, y - r, 2 * r, r * 0.88); }
    const per = o.per, span = r / px;
    for (let k = Math.ceil((value - span) * per); k <= (value + span) * per; k++) {
      if (k < 0 || k > o.max * per) continue;
      const q = x + (k / per - value) * px, big = k % (o.label * per) === 0, half = o.label === 1 ? k % 5 === 0 : k % per === 0;
      line(c, [[q, y - r * 0.12], [q, y + r * (big ? 0.27 : half ? 0.16 : 0.06)]], '#10282f', big ? 1.8 : 1);
      if (big) text(c, String(k / per), q, y + r * 0.45, r * 0.29, '#10282f');
    }
    text(c, o.unit, x, y + r * 0.77, r * 0.2, '#46606a');
    if (o.spots) { c.globalCompositeOperation = 'lighter'; o.spots.forEach(s => { const q = x + s[0] * px; if (Math.abs(q - x) < r + 8) { line(c, [[q, y - r], [q, y - r * 0.12]], 'rgba(' + s[1] + ',.3)', 7); line(c, [[q, y - r], [q, y - r * 0.12]], 'rgba(' + s[1] + ',.95)', 2.4); } }); c.globalCompositeOperation = 'source-over'; }
    else box(c, x - 13, y - r, 26, r * 0.62, 2, lin(c, 0, y - r, 0, y - r * 0.4, ['#3b525b', '#152a32']));
    line(c, [[x, y - r * (o.spots ? 1 : 0.4)], [x, y + r * 0.27]], '#c4126a', 1.5);
    c.restore();
    c.lineWidth = 6; c.strokeStyle = o.color; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke();
    c.lineWidth = 1.5; c.strokeStyle = 'rgba(255,255,255,.65)'; c.beginPath(); c.arc(x, y, r + 1.5, Math.PI * 1.05, Math.PI * 1.45); c.stroke();
    if (o.name) {
      c.font = '600 12px ' + SANS; const w = Math.min(2 * r, c.measureText(o.name).width + 16);
      box(c, x - w / 2, y - r - 8, w, 19, 9.5, o.color); c.fillStyle = '#083f4b'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(o.name, x, y - r + 2, w - 8);
    }
  }

  // ---------- the drawing board ----------
  const THICK = 78, SLAB_CM = 6, SIDE = 150, ARC = 104;
  const rot = (p, a) => ({ x: p.x * Math.cos(a) - p.y * Math.sin(a), y: p.x * Math.sin(a) + p.y * Math.cos(a) });
  const polar = (o, a, r) => ({ x: o.x + r * Math.cos(a), y: o.y + r * Math.sin(a) });
  const turn = (from, to) => { let d = (to - from) / RAD; while (d > 180) d -= 360; while (d < -180) d += 360; return d; };
  // Everything the board needs: glass outline, rays, and where each protractor and arm turns
  function layout(g, s) {
    const slab = s.shape === 'slab', o = slab ? g.slab : g.prism, O = { x: o[0], y: o[1] }, h = slab ? 0 : (90 - s.A / 2) * RAD;
    // N points out of the face the light enters. The ray box swings from N towards T.
    const N = slab ? -Math.PI / 2 : Math.PI + s.A / 2 * RAD;
    const side = Math.min(SIDE, 118 / Math.sin(s.A / 2 * RAD) / 2);
    const half = side * Math.sin(s.A / 2 * RAD), tall = side * Math.cos(s.A / 2 * RAD);
    const base = slab ? [{ x: -112, y: 0 }, { x: 136, y: 0 }, { x: 136, y: THICK }, { x: -112, y: THICK }]
      : [{ x: half / 2, y: -tall / 2 }, { x: half * 1.5, y: tall / 2 }, { x: -half / 2, y: tall / 2 }];
    const put = q => { const p = rot(q, s.tilt * RAD); return { x: O.x + p.x, y: O.y + p.y }; };
    const shape = base.map(put), from = N - s.i * RAD, S = polar(O, from, 300), d = { x: -Math.cos(from), y: -Math.sin(from) };
    const nmOf = K.index, cols = s.light === 'white' ? RAINBOW : [[LIGHT[s.light][0][0], css(s.light)]];
    const beams = cols.map(q => Object.assign(K.through(shape, nmOf(s.glass, q[0]), S, d), { rgb: q[1] }));
    const main = s.light === 'white' ? K.through(shape, nmOf(s.glass, K.SODIUM), S, d) : beams[0];
    const right = main.exit && main.exit.face === (slab ? 2 : 0) ? main.exit : null;   // left by the face it should
    const out = { O, N, shape, from, d, beams, main, right, slab, base: base.map(q => ({ x: O.x + q.x, y: O.y + q.y })), side };
    const angle = q => Math.atan2(q.y, q.x);
    if (slab) {
      const at = s.at === 'e' && right ? right.p : O;
      Object.assign(out, { pivot: at, zero: Math.PI / 2, sign: -1, reach: s.at === 'e' ? ARC - 6 : 132, seen: s.at === 'e' ? b => b.exit && b.exit.d : b => b.inner });
    } else {
      let P = { x: O.x + half / 2, y: O.y };
      if (right) { const e = right, det = d.x * e.d.y - d.y * e.d.x; if (Math.abs(det) > 1e-3) { const t = ((e.p.x - O.x) * e.d.y - (e.p.y - O.y) * e.d.x) / det; P = { x: O.x + d.x * t, y: O.y + d.y * t }; } }
      Object.assign(out, { pivot: P, zero: angle(d), sign: 1, reach: 138, seen: b => b.exit && b.exit.face === 0 && b.exit.d });
    }
    out.armAngle = out.zero + out.sign * s.arm * RAD;
    out.source = polar(O, from, ARC + 16); out.tip = polar(out.pivot, out.armAngle, out.reach + 16);
    out.spots = beams.map(b => { const q = out.seen(b); return q ? [out.sign * turn(out.zero, angle(q)) - s.arm, b.rgb] : null; }).filter(Boolean);
    const m = out.seen(main); out.true = m ? out.sign * turn(out.zero, angle(m)) : null;
    return out;
  }
  function boardRoom(c, g) {
    wood(c, 0, 0, g.w, g.h, ['#8a4c24', '#6b3a1a']);
    box(c, 9, 9, g.w - 18, g.h - 18, 8, lin(c, 0, 0, g.w, g.h, ['#0d3b46', '#082a34']));
    c.strokeStyle = 'rgba(160,220,230,.07)'; c.lineWidth = 1; c.beginPath();
    for (let x = 29; x < g.w - 10; x += 20) { c.moveTo(x, 9); c.lineTo(x, g.h - 9); }
    for (let y = 29; y < g.h - 10; y += 20) { c.moveTo(9, y); c.lineTo(g.w - 9, y); }
    c.stroke();
  }
  // Part of a protractor: marks every degree from 0 to `to`
  function protractor(c, o, r, zero, sign, to, color) {
    c.strokeStyle = color; c.lineWidth = 1; c.beginPath(); c.arc(o.x, o.y, r, zero, zero + sign * to * RAD, sign < 0); c.stroke();
    for (let k = 0; k <= to; k++) {
      const a = zero + sign * k * RAD, l = k % 10 ? (k % 5 ? 4 : 7) : 10, p = polar(o, a, r), q = polar(o, a, r - l);
      line(c, [[p.x, p.y], [q.x, q.y]], color, k % 10 ? 0.7 : 1.2);
      if (k % 10 === 0) { const t = polar(o, a, r - 18); text(c, String(k), t.x, t.y, 10.5, color); }
    }
  }
  function beam(c, pts, rgb, a, halo) { line(c, pts, 'rgba(' + rgb + ',' + (halo || 0.22) * a + ')', 7); line(c, pts, 'rgba(' + rgb + ',' + a + ')', 2); }
  function paintBoard(c, g, s, L, opt) {
    const CH = 'rgba(214,240,244,.8)', dash = (a, b) => { c.setLineDash([5, 5]); line(c, [[a.x, a.y], [b.x, b.y]], 'rgba(214,240,244,.55)', 1.1); c.setLineDash([]); };
    c.save(); c.beginPath(); c.roundRect(9, 9, g.w - 18, g.h - 18, 8); c.clip();
    // the outline drawn on the board, where the glass must stand
    c.setLineDash([7, 4]); c.strokeStyle = '#ffc94a'; c.lineWidth = 1.4; c.beginPath(); L.base.forEach((p, i) => { i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y); }); c.closePath(); c.stroke(); c.setLineDash([]);
    dash(polar(L.O, L.N, ARC + 6), polar(L.O, L.N, -46));
    protractor(c, L.O, ARC, L.N, -1, 85, CH);
    if (L.slab && s.at === 'e' && L.right) dash(polar(L.pivot, Math.PI / 2, ARC), polar(L.pivot, Math.PI / 2, -30));
    if (!L.slab) dash(L.O, polar(L.pivot, L.zero, L.reach + 6));
    // glass
    c.beginPath(); L.shape.forEach((p, i) => { i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y); }); c.closePath();
    c.fillStyle = lin(c, L.shape[0].x, L.shape[0].y, L.shape[2].x, L.shape[2].y, ['rgba(190,240,250,.34)', 'rgba(120,200,220,.14)', 'rgba(200,245,255,.3)']); c.fill();
    c.strokeStyle = 'rgba(230,252,255,.9)'; c.lineWidth = 1.8; c.stroke();
    protractor(c, L.pivot, L.reach, L.zero, L.sign, L.slab ? (s.at === 'e' ? 85 : 50) : 80, CH);
    // light: the ray box, then the traced path of each colour
    c.globalCompositeOperation = 'lighter';
    const inRgb = s.light === 'white' ? '255,255,255' : css(s.light), S = L.source, O = L.beams[0].first ? L.beams[0].first.p : L.O;
    if (!opt.dark) beam(c, [[S.x, S.y], [O.x, O.y]], inRgb, 0.95);
    if (!opt.dark && L.beams[0].first) { const f = L.beams[0].first, a = Math.min(0.8, 0.08 + 2.2 * f.share), e = { x: f.p.x + f.d.x * 90, y: f.p.y + f.d.y * 90 }; line(c, [[f.p.x, f.p.y], [e.x, e.y]], 'rgba(' + inRgb + ',' + a * 0.6 + ')', 1.4); }
    const white = s.light === 'white';
    if (!opt.dark) L.beams.forEach(b => {
      const a = (white ? 0.62 : 0.95) * Math.max(0.35, b.share), pts = b.path.slice(1).map(p => [p.x, p.y]);
      if (b.exit) pts.push([b.exit.p.x + b.exit.d.x * 260, b.exit.p.y + b.exit.d.y * 260]);
      beam(c, pts, b.rgb, a, white ? 0.06 : 0);
    });
    c.globalCompositeOperation = 'source-over';
    // ray box
    c.save(); c.translate(S.x, S.y); c.rotate(L.from + Math.PI); box(c, -26, -11, 30, 22, 4, lin(c, 0, -11, 0, 11, ['#4a626b', '#1b323b'])); box(c, 1, -3, 4, 6, 1, 'rgb(' + inRgb + ')'); c.restore();
    disc(c, polar(S, L.from, 11).x, polar(S, L.from, 11).y, 8, A_COL);
    if (opt.arm) {
      const q = L.pivot, a = L.armAngle, e = polar(q, a, L.reach + 4), n = { x: -Math.sin(a) * 5, y: Math.cos(a) * 5 }, st = polar(q, a, 24);
      [1, -1].forEach(k => line(c, [[st.x + n.x * k, st.y + n.y * k], [e.x + n.x * k, e.y + n.y * k]], 'rgba(255,95,162,.55)', 1.2));
      line(c, [[q.x, q.y], [e.x, e.y]], B_COL, 1.1); disc(c, q.x, q.y, 3.4, B_COL);
      disc(c, L.tip.x + 2, L.tip.y + 3, 13, 'rgba(0,0,0,.4)'); disc(c, L.tip.x, L.tip.y, 13, '#fff'); disc(c, L.tip.x, L.tip.y, 11, B_COL);
    }
    c.restore();
  }

  // ---------- plans of the set-ups (SVG text) ----------
  function schematic(id, stage) {
    const t = (x, y, s) => `<text x="${x}" y="${y}">${s}</text>`, p = (d, cls) => `<path class="${cls || ''}" d="${d}"/>`;
    const lens = 'M150 30c15 24 15 56 0 80c-15-24-15-56 0-80z', axis = p('M20 70H300', 'dash');
    let b;
    if (id === 'focal' && !stage) b = axis + p(lens) + p('M30 44H150L236 70M30 70H236M30 96H150L236 70', 'ray') + p('M236 28V112') + p('M150 126H236M150 121v10M236 121v10') + t(193, 122, 'f');
    else if (id === 'focal') b = axis + p('M96 28q-20 42 0 84') + p('M300 44H90L172 70M300 70H172M300 96H90L172 70', 'ray') + p('M172 40V100') + p('M86 126H172M86 121v10M172 121v10') + t(129, 122, 'f');
    else if (id === 'lens') b = axis + p(lens) + p('M40 88V50M34 58l6-8 6 8') + p('M40 50H150L262 92M40 50L262 92', 'ray') + p('M262 28V112') + p('M40 126H150M150 126H262M40 121v10M150 121v10M262 121v10') + t(95, 122, 'u') + t(206, 122, 'v');
    else if (id === 'mirror') b = axis + p('M62 28q-20 42 0 84') + p('M270 88V50M264 58l6-8 6 8') + p('M270 50H56L158 86M270 50L52 70L158 86', 'ray') + p('M158 44V108') + p('M52 118H158M52 132H270M52 113v24M158 113v10M270 127v10') + t(108, 114, 'v') + t(215, 128, 'u');
    else if (id === 'slab') b = p('M70 56H250V100H70z') + p('M140 10V130', 'dash') + p('M172 78V136', 'dash') + p('M88 8L140 56L164 100L216 148', 'ray') + t(126, 34, 'i') + t(148, 84, 'r') + t(182, 128, 'e');
    else b = p('M160 20L214 114H106z') + p('M98 40L166 80', 'dash') + p('M52 92L133 66L188 68L262 104', 'ray') + p('M133 66L230 35', 'dash') + t(104, 66, 'i') + t(218, 62, 'D') + t(160, 40, 'A');
    return '<svg viewBox="0 0 320 152" aria-hidden="true">' + b + '</svg>';
  }

  root.OpticsDraw = { TALL, WIDE, A_COL, B_COL, LIGHT, X, Yc, distances, benchRoom, paintView, paintBench, magnifier, layout, boardRoom, paintBoard, schematic, turn, text, line, disc, SLAB_CM, THICK };
})(window);
