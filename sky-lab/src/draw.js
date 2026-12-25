/* Sky, seasons and shadows, pictures: the lawn with its stick, the sky, the globe, the Moon and the shadows in space.
   Knows nothing about controls. Sizes are in scene units: 390 x 500 on a phone and 650 x 480 on a wide screen. */
(function (root) {
  const K = root.SkyKernel, E = root.SkyPracticals, TAU = Math.PI * 2, RAD = K.RAD;
  const NUM = '"OL Barlow", "Segoe UI", Roboto, sans-serif', SANS = '-apple-system, "Segoe UI", Roboto, "Noto Sans", sans-serif';
  /* at: the middle of the lawn, the globe or the Earth;  r: its radius;  cm: scene units for one centimetre
     sky: radius of the Sun's way over the lawn;  lens: x, y and size of the magnifier;  card, dial: where those stand; eye: what a child sees in the sky */
  const TALL = { w: 390, h: 500, name: 'tall',
    shadow: { at: [195, 384], r: 180, cm: 0.71, sky: 172, lens: [318, 76, 56], card: [72, 44] },
    season: { at: [195, 430], r: 176, lens: [306, 98, 70], card: [78, 48] },
    tilt: { sun: [-26, 300, 74], at: [222, 316], r: 116, lens: [310, 84, 60], dial: [88, 88, 52] },
    moon: { sun: [-30, 128, 58], at: [216, 128], r: 96, eye: [195, 360, 90], card: [68, 262] },
    eclipse: { sun: [-26, 196, 66], near: 150, far: 296, y: 196, eye: [195, 372, 82] } };
  const WIDE = { w: 650, h: 480, name: 'wide',
    shadow: { at: [262, 346], r: 240, cm: 0.96, sky: 206, lens: [566, 110, 70], card: [566, 236] },
    season: { at: [256, 412], r: 236, lens: [562, 130, 78], card: [562, 262] },
    tilt: { sun: [-30, 240, 96], at: [292, 250], r: 164, lens: [556, 130, 80], dial: [556, 344, 72] },
    moon: { sun: [-34, 240, 78], at: [234, 240], r: 124, eye: [512, 176, 98], card: [512, 380] },
    eclipse: { sun: [-30, 210, 88], near: 170, far: 330, y: 210, eye: [526, 210, 90] } };
  const GOLD = '#ffc94a', INK = '#10282f', DEEP = '#083f4b', PINK = '#c4126a', TEAL = '#0d5c6b', SKY = '#8fb7ff';
  const WOOD = ['#a05c2f', '#7a411f', '#542a12'];

  // ---------- brush helpers ----------
  function lin(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; }
  function box(c, x, y, w, h, r, fill) { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
  function disc(c, x, y, r, fill) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function oval(c, x, y, rx, ry, fill) { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); }
  function line(c, pts, color, width) { c.strokeStyle = color; c.lineWidth = width; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.stroke(); }
  function poly(c, pts, fill) { c.fillStyle = fill; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.closePath(); c.fill(); }
  function text(c, s, x, y, size, color, align, font) { c.font = '600 ' + size + 'px ' + (font || NUM); c.fillStyle = color; c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); }
  function label(c, s, x, y, color = GOLD, most = 150) { c.font = '600 13px ' + SANS; const w = Math.min(most, c.measureText(s).width + 18); box(c, x - w / 2, y - 11, w, 22, 11, color); c.fillStyle = DEEP; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y + 1, w - 10); }
  function at(c, x, y, turn, draw) { c.save(); c.translate(x, y); c.rotate(turn); draw(); c.restore(); }
  const dice = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // ---------- magnifier and card ----------
  function lens(c, [x, y, r], value, { low, high, unit, name, flat, color = GOLD }) {
    const u = r / 7.4, from = Math.max(low, Math.ceil(value - r / u)), to = Math.min(high, value + r / u), wall = -r * 0.1;
    disc(c, x + 4, y + 6, r + 4, 'rgba(60,26,8,.30)');
    c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); c.fillStyle = '#fffdf3'; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.translate(x, y);
    c.fillStyle = '#ffedb8'; if (flat) c.fillRect(-r, -r, 2 * r, r + wall); else c.fillRect(-r, -r, r + wall, 2 * r);
    for (let v = from; v <= to; v++) {
      const q = (v - value) * u * (flat ? 1 : -1), big = v % 5 === 0, L = r * (big ? 0.32 : 0.17), p = (a, b) => (flat ? [b, a] : [a, b]);
      line(c, [p(wall, q), p(wall + L, q)], INK, big ? 2.4 : 1.3);
      if (big && Math.abs(q) < r * 0.8) text(c, String(v), ...p(wall + r * 0.56, q), r * 0.27, INK);
    }
    if (flat) { line(c, [[0, -r], [0, wall + r * 0.34]], PINK, 2.4); poly(c, [[-7, wall - 12], [7, wall - 12], [0, wall]], PINK); } else { line(c, [[-r, 0], [wall + r * 0.34, 0]], PINK, 2.4); poly(c, [[wall - 12, -7], [wall - 12, 7], [wall, 0]], PINK); }
    text(c, unit, -r * 0.5, -r * 0.45, r * 0.26, '#46606a'); c.restore();
    c.lineWidth = 7; c.strokeStyle = color; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); c.lineWidth = 1.6; c.strokeStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.arc(x, y, r + 1.6, Math.PI * 1.05, Math.PI * 1.45); c.stroke();
    label(c, name, x, y + r + 1, color, 2 * r + 24);
  }
  function card(c, [x, y], name, value) {   // a small slate with one number
    box(c, x - 58 + 3, y - 30 + 5, 116, 60, 12, 'rgba(60,26,8,.28)'); box(c, x - 58, y - 30, 116, 60, 12, '#a4652f'); box(c, x - 53, y - 25, 106, 50, 8, DEEP);
    c.font = '600 13px ' + SANS; c.fillStyle = '#d9efe9'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(name, x, y - 12, 98); text(c, value, x, y + 9, 23, GOLD);
  }

  const ring = (c, x, y, r, color, width, a = 0, b = TAU) => { c.strokeStyle = color; c.lineWidth = width; c.beginPath(); c.arc(x, y, r, a, b); c.stroke(); };
  const dashed = (c, pts, color, width, gap = [5, 5]) => { c.setLineDash(gap); line(c, pts, color, width); c.setLineDash([]); };
  function mix(a, b, f) { const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), [x, y] = [p(a), p(b)]; return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * f))})`; }
  function arrow(c, x0, y0, x1, y1, color, width) { const a = Math.atan2(y1 - y0, x1 - x0); line(c, [[x0, y0], [x1 - 5 * Math.cos(a), y1 - 5 * Math.sin(a)]], color, width); at(c, x1, y1, a, () => poly(c, [[0, 0], [-10, -5], [-10, 5]], color)); }
  function glow(c, x, y, r) {   // the Sun
    const g = c.createRadialGradient(x, y, r * 0.6, x, y, r * 2.4); g.addColorStop(0, 'rgba(255,214,102,.85)'); g.addColorStop(1, 'rgba(255,201,74,0)'); disc(c, x, y, r * 2.4, g);
    const s = c.createRadialGradient(x - r * 0.2, y - r * 0.2, r * 0.1, x, y, r); s.addColorStop(0, '#fffbe6'); s.addColorStop(0.7, '#ffe07a'); s.addColorStop(1, '#ffb52e'); disc(c, x, y, r, s);
  }

  // ---------- space, painted once ----------
  function stars(c, w, h, seed, count) { const d = dice(seed); for (let i = 0; i < count; i++) disc(c, d() * w, d() * h, 0.5 + d() * 1.1, `rgba(255,${235 + d() * 20 | 0},${200 + d() * 55 | 0},${0.3 + d() * 0.6})`); }
  function room(c, g) {
    c.fillStyle = lin(c, 0, 0, 0, g.h, ['#071a33', '#0c2f4c', '#0b2440']); c.fillRect(0, 0, g.w, g.h);
    const haze = c.createRadialGradient(g.w * 0.7, g.h * 0.25, 10, g.w * 0.7, g.h * 0.25, g.w * 0.7); haze.addColorStop(0, 'rgba(196,18,106,.20)'); haze.addColorStop(0.5, 'rgba(23,119,137,.16)'); haze.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = haze; c.fillRect(0, 0, g.w, g.h);
    stars(c, g.w, g.h, 11, g.w / 3);
  }

  // ---------- the lawn, seen from above at a slant ----------
  /* A camera that looks towards `face` (0 north, 90 east, 180 south) and `down` degrees below the horizon.
     Gives a function from (east, north, up) to the scene. Nothing gets smaller with distance, so lengths can be compared. */
  function camera([x, y], face, down) {
    const s = Math.sin(face * RAD), k = Math.cos(face * RAD), a = Math.sin(down * RAD), b = Math.cos(down * RAD);
    return (e, n, u) => [x + e * k - n * s, y - (u * b + (e * s + n * k) * a)];
  }
  const COLORS = [['#07152e', '#12305a'], ['#2d3d78', '#ff9e5e'], ['#5aa9dc', '#ffe3a8'], ['#2f8fd0', '#cdeefb']];   // night, Sun on the horizon, low, high
  function sky(c, g, height, horizon) {
    const p = height < 0 ? Math.max(0, 1 + height / 12) : height < 14 ? 1 + height / 14 : 2 + Math.min(1, (height - 14) / 26), i = Math.min(2, Math.floor(p)), f = p - i;
    c.fillStyle = lin(c, 0, 0, 0, horizon, [mix(COLORS[i][0], COLORS[i + 1][0], f), mix(COLORS[i][1], COLORS[i + 1][1], f)]); c.fillRect(0, 0, g.w, g.h);
    if (height < 4) { c.save(); c.globalAlpha = Math.min(1, (4 - height) / 14); stars(c, g.w, horizon, 7, g.w / 4); c.restore(); }
  }
  const dusk = height => Math.max(0, Math.min(1, (height + 8) / 20));   // how bright the ground is
  function ground(c, g, L, cam, down, light, say, aside) {   // aside: [direction, side], a name that moves out of the way of the tape or the protractor
    const { at: [x, y], r } = L, top = y - r * Math.sin(down * RAD) - 14;
    const ridge = (q, high, long, shift, a, b) => { c.fillStyle = mix(a, b, light); c.beginPath(); c.moveTo(0, g.h); for (let u = 0; u <= g.w + 6; u += 6) c.lineTo(u, q - high * Math.sin(u / long + shift) - high * 0.4 * Math.sin(u / long * 2.3 + shift * 2)); c.lineTo(g.w, g.h); c.fill(); };
    ridge(top - 6, 13, 92, 0.6, '#12283c', '#a3d0b4'); ridge(top + 8, 9, 64, 2.4, '#0f2434', '#74b592'); ridge(top + 26, 3, 120, 1, '#0c1f2a', '#4f9d6c');
    const round = (k, fill) => oval(c, x, y, r * k, r * k * Math.sin(down * RAD), fill);
    round(1.03, mix('#142c2c', '#e9d29a', light)); round(0.985, mix('#10302b', '#7cc47f', light)); round(0.62, mix('#123630', '#8ace8a', light));
    [['n', 0, 1], ['e', 1, 0], ['s', 0, -1], ['w', -1, 0]].forEach(([k, e, n]) => {
      let [a, b] = cam(e * r * 0.88, n * r * 0.88, 0); const [p, q] = cam(e * r * 0.6, n * r * 0.6, 0); line(c, [cam(0, 0, 0), [p, q]], 'rgba(255,255,255,.30)', 1.2);
      c.font = '600 13px ' + SANS; const s = say('dir.' + k), w = Math.max(24, c.measureText(s).width + 12); if (k === aside[0]) a += aside[1] * (w / 2 + 9); box(c, a - w / 2, b - 11, w, 22, 11, k === 'n' ? PINK : '#fffdf3'); c.fillStyle = k === 'n' ? '#fff' : INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, a, b + 1);
    });
    return top;
  }
  // The way of the Sun over the lawn on one day, from sunrise to sunset
  function way(c, cam, r, up, lat, dec, color, width) {
    const half = K.daylight(lat, dec) / 2; if (!half) return;
    const pts = []; for (let i = 0; i <= 60; i++) { const s = K.sun(lat, dec, 12 - half + i / 60 * 2 * half); pts.push(cam(s.east * r, s.north * r, s.up * r + up)); }
    line(c, pts, color, width);
  }

  // ---------- 1. the shadow of a stick ----------
  function shadow(c, g, v, say) {
    const L = g.shadow, down = 30, cam = camera(L.at, v.lat >= 0 ? 180 : 0, down), s = K.sun(v.lat, v.dec, v.hour), len = K.shadow(v.stick, s.height), high = v.stick * L.cm;
    sky(c, g, s.height, L.at[1] - L.r * 0.5); const top = cam(0, 0, high), light = dusk(s.height);
    ground(c, g, L, cam, down, light, say, [Math.abs(s.east) > 0.4 * Math.abs(s.north) ? '' : s.north < 0 ? 'n' : 's', v.lat >= 0 === s.north < 0 ? -1 : 0]);
    way(c, cam, L.sky, high, v.lat, v.dec, 'rgba(255,255,255,.75)', 2);
    const half = K.daylight(v.lat, v.dec) / 2; for (let q = 1; q < 24; q++) if (Math.abs(q - 12) <= half) { const p = K.sun(v.lat, v.dec, q), [a, b] = cam(p.east * L.sky, p.north * L.sky, p.up * L.sky + high); disc(c, a, b, q % 2 ? 2 : 3.4, '#fff'); }
    if (len != null) {
      const long = Math.min(len, 1.35 * L.r / L.cm), h = Math.hypot(s.east, s.north) || 1, e = -s.east / h, n = -s.north / h, to = q => cam(e * q * L.cm, n * q * L.cm, 0), wide = 4.5, P = (q, z) => cam((e * q - n * z) * L.cm, (n * q + e * z) * L.cm, 0);
      // the tape lies beside the shadow
      const T = Math.min(E.TAPE, 0.985 * L.r / L.cm); poly(c, [P(0, 7), P(T, 7), P(T, 20), P(0, 20)], '#ffe08a'); for (let q = 0; q <= T; q += 10) line(c, [P(q, 7), P(q, q % 50 ? 12 : 20)], INK, q % 50 ? 0.8 : 1.6);
      poly(c, [P(0, -wide), P(long, -wide), P(long, wide), P(0, wide)], `rgba(8,32,40,${0.35 + 0.4 * light})`);
      if (len <= T) { line(c, [P(len, -4), P(len, 22)], PINK, 3); const S = cam(s.east * L.sky, s.north * L.sky, s.up * L.sky + high); dashed(c, [to(len), S], 'rgba(255,236,150,.95)', 1.8); }
    }
    const [bx, by] = cam(0, 0, 0); oval(c, bx, by, 9, 5, '#7a411f'); line(c, [[bx, by], top], '#542a12', 8); line(c, [[bx, by - 1], top], '#e0a35c', 5); disc(c, top[0], top[1], 4, PINK);
    if (s.height > -3) { const [a, b] = cam(s.east * L.sky, s.north * L.sky, s.up * L.sky + high); glow(c, a, b, 14); }
    lens(c, L.lens, len == null ? 0 : Math.min(len, 300), { low: 0, high: 300, unit: 'cm', name: say('nTape'), flat: true });
    card(c, L.card, say('nHour'), clock(v.hour));
  }
  const clock = h => { const m = Math.round(h * 60); return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); };

  // ---------- 2. how high does the Sun climb? Seen from the side, with south on the right ----------
  function season(c, g, v, say) {
    const L = g.season, down = 13, r = L.r, cam = camera(L.at, 90, down), s = K.sun(v.lat, v.dec, v.hour), on = (e, n, a, q) => cam(e * Math.cos(a * RAD) * q, n * Math.cos(a * RAD) * q, Math.sin(a * RAD) * q);
    sky(c, g, s.height, L.at[1] - 30); ground(c, g, L, cam, down, dusk(s.height), say, ['e', s.north > 0 ? 1 : -1]);
    E.ACTIVITIES.season.choices.month.forEach(m => way(c, cam, r * 0.97, 0, v.lat, K.overhead(K.season(m)), 'rgba(255,255,255,.28)', 1.4));
    way(c, cam, r * 0.97, 0, v.lat, v.dec, '#fff3b8', 3.4);
    // a big protractor that stands on the lawn under the Sun
    const h = Math.hypot(s.east, s.north) || 1, e = s.east / h, n = s.north / h, q = r * 0.62, arc = []; for (let a = 0; a <= 90; a += 3) arc.push(on(e, n, a, q));
    poly(c, [cam(0, 0, 0), ...arc], 'rgba(255,253,243,.55)'); line(c, [cam(0, 0, 0), ...arc, cam(0, 0, 0)], INK, 1.6);
    for (let a = 0; a <= 90; a += 5) line(c, [on(e, n, a, q), on(e, n, a, q - (a % 10 ? 5 : 10))], INK, a % 10 ? 0.9 : 1.6);
    if (r > 200) [30, 60].forEach(a => { const [x, y] = on(e, n, a, q - 22); text(c, String(a), x, y, 14, INK); });
    const [x0, y0] = cam(0, 0, 0), tip = on(e, n, v.aim, r * 0.9); line(c, [[x0, y0], tip], '#fff', 6.5); line(c, [[x0, y0], tip], PINK, 4); disc(c, x0, y0, 7, DEEP); disc(c, x0, y0, 3, GOLD);
    if (s.height > -3) { const [a, b] = cam(s.east * r * 0.97, s.north * r * 0.97, s.up * r * 0.97); glow(c, a, b, 13); }
    lens(c, L.lens, v.aim, { low: 0, high: 90, unit: '°', name: say('nHigh') });
    card(c, L.card, say('nHour'), clock(v.hour));
  }

  // ---------- 3. the globe ----------
  const LAND = Uint8Array.from(atob('AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABf+Af/gAAAAAAAAAAAAAAAAAAAAAAA///////AABAAgAADgAAAAAAAAAAACNf+////wAA9AAAAAB8AAAAAAAAAABxCz4f///wAAYAAAEAAHwAAAAAAAAAAOivgAf//wAAAAADgAf/4AHAAAAAAAD+334AP//gAAAAAMBD///8DAAABjwADfy3/gP//gAAA4AMD///////wAf///////////////38f03f///////eP///////////////gANAAgAAAAAAAAD///////////////9////////////+CP/////xg4B4AAAH9/////////////Af/////gHgA4AAAP5///////////PwAHoP///gH0AAAAAH4//////////yIAADQB///8H+AAAAGDx/////////8A8AAAAA////v/gAAAOCr/////////wA4AAAAAP///v/wAAAbv///////////AwAAAAAP/////wAAAD////////////AAAAAAAD////6YAAAD///////////9AAAAAAAD////8AAAAB///////////5AAAAAAAD////+AAAAB/f4ff//////wAAAAAAAD////gAAAAP5vwPP//////jAAAAAAAD////AAAAAfi/3/n/////+CAAAAAAAD///+AAAAAfCDf/n////+MCAAAAAAAB///8AAAAAOeBP///////mOAAAAAAAA///8AAAAAH+AA///////E8AAAAAAAAf//wAAAAAP/gB///////hgAAAAAAAAP//wAAAAAf/7////////gAAAAAAAAAD/AwAAAAAf////f/////gAAAAAAAAAF/AQAAAAB///+/n/////AAAAAAAAAAC+AAAAAAD/////0/////AAAAAAAAAAAeAQAAAAD////f/D///8gAAAAAAAAAAfEEAAAAD////v/B/z/AAAAAAAAAAAAPMBwAAAD////v+A/B+gAAAAAAAAAAAD8AAAAAD////34A+B/AgAAAAAAAAAAAPAAAAAH////3wAcAfggAAAAAAAAAAAHAAAAAH////+AAcAfgQAAAAAAAAAAABDaAAAD////9wAMATAAAAAAAAAAAAAA3/AAAB/////gAKAQAIAAAAAAAAAAAAH/gAAA/////gACAICIAAAAAAAAAAAAH/8AAAfH///AAAAsHAAAAAAAAAAAAAH/+AAAAB//+AAAAUOAAAAAAAAAAAAAP/+AAAAD//8AAAAc+yAAAAAAAAAAAAP//gAAAD//4AAAAMeggAAAAAAAAAAAP//8AAAB//wAAAAGdg+AAAAAAAAAAAf///AAAA//wAAAACAQPkAAAAAAAAAAP///gAAA//wAAAABwAHwAAAAAAAAAAP///AAAA//wAAAAABACQIAAAAAAAAAH///AAAAf/wAAAAAAAAAAAAAAAAAAAD//+AAAA//4gAAAAABxAAAAAAAAAAAD//+AAAA//wgAAAAAPxgAAAAAAAAAAA//+AAAA//zgAAAAAf/gAAAAAAAAAAAf/8AAAA//DgAAAAAf/gAAAAAAAAAAAf/8AAAAf/DAAAAAD//4CAAAAAAAAAAf/4AAAAf/DAAAAAH//4AAAAAAAAAAA//AAAAAf+CAAAAAH//8AAAAAAAAAAA//AAAAAf+AAAAAAH//+AAAAAAAAAAA/+AAAAAP8AAAAAAH//+AAAAAAAAAAA/+AAAAAH4AAAAAAD//+AAAAAAAAAAA/8AAAAAHwAAAAAAD4f8AAAAAAAAAAA/4AAAAAAAAAAAAACAH4AAAAAAAAAAB/wAAAAAAAAAAAAAAAD4AEAAAAAAAAB/AAAAAAAAAAAAAAAAAAAGAAAAAAAAB+AAAAAAAAAAAAAAAAAQAMAAAAAAAAB8AAAAAAAAAAAAAAAAAQAYAAAAAAAAB4AAAAAAAAAAAAAAAAAAAwAAAAAAAAD4AAAAAAAAAAAAAAAAAAAgAAAAAAAADwAAAAAAAAAAAAAAAAAAAAAAAAAAAADwgAAAAAAAAAAAAAAAAAAAAAAAAAAABwAAAAAAAAAAAAAAAAAAAAAAAAAAAAA4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMAAAAAAAAA/AB/////gAAAAAAAAAAAsAAAAAAADv/+H//////gAAAAAAAAAB+AAAAH/////8////////gAAAAAAGeI/AAAD///////////////gAAB//////8AAAH//////////////+AAB///////gAAP///////////////8AAM//////4ABw////////////////+AAAf///////Hj////////////////wAAAf//////////////////////////A3AB///////////////////////4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'), s => s.charCodeAt(0));   // 180 x 90 squares of 2 degrees, 1 for land; from Natural Earth (public domain)
  const square = (x, y) => { const i = Math.max(0, Math.min(89, y)) * 180 + ((x % 180) + 180) % 180; return LAND[i >> 3] >> (7 - (i & 7)) & 1; };
  const isLand = (lon, lat) => {   // a smooth coast between the squares
    const u = (lon + 180) / 2 - 0.5, v = (90 - lat) / 2 - 0.5, x = Math.floor(u), y = Math.floor(v), a = u - x, b = v - y;
    return (square(x, y) * (1 - a) + square(x + 1, y) * a) * (1 - b) + (square(x, y + 1) * (1 - a) + square(x + 1, y + 1) * a) * b > 0.5;
  };
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  /* The Sun is far to the left, x points right, y up and z to the viewer. `axis` is the north end of the Earth's axis:
     it leans to the Sun in June and away in December. `noon` points from the axis to the midday side, `east` is a quarter turn further. */
  function frame(lean, lon) {
    const a = lean * RAD, l = lon * RAD, axis = [-Math.sin(a) * Math.sin(l), Math.cos(a), Math.sin(a) * Math.cos(l)], S = [-1, 0, 0], k = dot(S, axis), m = S.map((q, i) => q - k * axis[i]), z = Math.hypot(...m), noon = m.map(q => q / z);
    return { axis, noon, east: cross(axis, noon) };
  }
  // The point of the globe at a latitude and at an hour of Sun time
  const spot = (f, lat, hour) => { const h = (hour - 12) * 15 * RAD, q = Math.cos(lat * RAD); return f.axis.map((a, i) => a * Math.sin(lat * RAD) + q * (f.noon[i] * Math.cos(h) + f.east[i] * Math.sin(h))); };
  const ball = typeof document === 'undefined' ? null : document.createElement('canvas'); let painted = '';
  // Paints the globe point by point. `zero`: the longitude that has midday now
  function globe(c, x, y, r, f, zero) {
    const N = Math.min(240, Math.round(r * 1.5)), key = [N, ...f.axis, zero].map(q => q.toFixed(3)).join();
    if (key !== painted) {
      painted = key; ball.width = ball.height = N; const q = ball.getContext('2d'), im = q.createImageData(N, N);
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const X = (i + 0.5) / N * 2 - 1, Y = 1 - (j + 0.5) / N * 2, d = X * X + Y * Y; if (d > 1.03) continue;
        const p = [X, Y, Math.sqrt(Math.max(0, 1 - d))], lat = Math.asin(Math.max(-1, Math.min(1, dot(p, f.axis)))) / RAD, lon = zero + Math.atan2(dot(p, f.east), dot(p, f.noon)) / RAD, o = (j * N + i) * 4;
        const col = isLand(lon, lat) ? (lat < -62 || (lat > 66 && lon - 360 * Math.round(lon / 360) < -18 && lon - 360 * Math.round(lon / 360) > -60) ? [244, 250, 252] : [131, 190, 112]) : [38, 128, 176];
        const day = Math.max(0, Math.min(1, 0.5 - X * 9)), b = 0.2 + day * (0.62 + 0.3 * Math.sqrt(Math.max(0, -X)));
        im.data[o] = col[0] * b; im.data[o + 1] = col[1] * b; im.data[o + 2] = Math.min(255, col[2] * b + 34 * (1 - day)); im.data[o + 3] = 255 * Math.max(0, Math.min(1, (1.012 - Math.sqrt(d)) * N / 2));
      }
      q.putImageData(im, 0, 0);
    }
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(ball, x - r, y - r, 2 * r, 2 * r);
  }
  function rays(c, x0, x1, y, high, n) { for (let i = 0; i < n; i++) { const q = y + (i / (n - 1) * 2 - 1) * high; arrow(c, x0, q, x1, q, 'rgba(255,214,102,.75)', 2); } }
  function tilt(c, g, v, say) {
    const L = g.tilt, [x, y] = L.at, r = L.r, f = frame(v.lean, v.lon), P = p => [x + p[0] * r, y - p[1] * r];
    glow(c, ...L.sun); rays(c, L.sun[0] + L.sun[2] + 8, x - r - 12, y, r * 0.8, 5);
    // the upright line and the axis
    dashed(c, [[x, y - r * 1.27], [x, y + r * 1.27]], 'rgba(255,255,255,.55)', 1.5);
    const N = f.axis.map(q => q * 1.25), stick = s => { const p = f.axis.map(q => q * s), a = P(p), b = P(N.map(q => q * s)); line(c, [a, b], '#fff', 4); }; const back = f.axis[2] > 0.001 ? -1 : 1;
    stick(back);
    globe(c, x, y, r, f, v.east - (v.spin - 12) * 15);
    stick(-back); disc(c, ...P(N), 6, PINK);
    // the round that the place makes in a day: gold in the light, blue in the dark, broken where it is behind the globe
    for (let q = 0; q < 24; q += 0.5) { const a = spot(f, v.lat, q), b = spot(f, v.lat, q + 0.5), front = a[2] + b[2] > 0; if (!front && q % 1) continue; c.globalAlpha = front ? 1 : 0.65; line(c, [P(a), P(b)], a[0] + b[0] < 0 ? GOLD : SKY, front ? 4 : 2); } c.globalAlpha = 1;
    const p = spot(f, v.lat, v.spin); c.globalAlpha = p[2] < 0 ? 0.55 : 1; disc(c, ...P(p), 9, '#fff'); disc(c, ...P(p), 6.5, PINK); c.globalAlpha = 1;
    label(c, say(v.place), P(p)[0] + (P(p)[0] > g.w * 0.62 ? -26 : 26), P(p)[1] + 23, '#fffdf3');
    // a round clock of 24 hours that fills up while the Earth turns
    const [X, Y, R] = L.dial, half = K.daylight(v.lat, v.dec) / 2, ang = h => (h / 24 + 0.25) * TAU; disc(c, X, Y, R + 5, '#fffdf3'); disc(c, X, Y, R, '#dfe9ea');
    const wedge = (a, b, fill) => { if (b <= a) return; c.fillStyle = fill; c.beginPath(); c.moveTo(X, Y); c.arc(X, Y, R, ang(a), ang(b)); c.fill(); };
    wedge(0, v.spin, '#1c3f7a'); wedge(12 - half, Math.min(v.spin, 12 + half), GOLD); for (let h = 0; h < 24; h++) line(c, [[X + R * Math.cos(ang(h)), Y + R * Math.sin(ang(h))], [X + (R - (h % 6 ? 6 : 11)) * Math.cos(ang(h)), Y + (R - (h % 6 ? 6 : 11)) * Math.sin(ang(h))]], INK, h % 6 ? 1 : 2.2);
    disc(c, X, Y, R * 0.42, '#fffdf3'); text(c, String(Math.floor(v.spin + 0.001)), X, Y + 1, R * 0.42, INK);
    lens(c, L.lens, K.lightSince(v.lat, v.dec, v.spin), { low: 0, high: 24, unit: 'h', name: say('nLight') });
  }

  // ---------- 4. the Moon ----------
  const SEAS = [[-0.58, 0.12, 0.2, 0.38], [-0.32, 0.46, 0.29, 0.24], [0.2, 0.42, 0.19, 0.17], [0.36, 0.14, 0.23, 0.2], [0.62, -0.02, 0.15, 0.2], [0.46, -0.16, 0.11, 0.14], [0.76, 0.3, 0.09, 0.13], [-0.18, -0.32, 0.2, 0.15], [-0.52, -0.36, 0.12, 0.11]];
  function face(c, r) {   // the Moon as seen from the north, its middle at (0, 0)
    const g = c.createRadialGradient(0, 0, r * 0.2, 0, 0, r); g.addColorStop(0, '#fbf6e4'); g.addColorStop(1, '#d9d2bc'); disc(c, 0, 0, r, g);
    c.fillStyle = 'rgba(120,124,132,.42)'; c.beginPath(); SEAS.forEach(([x, y, a, b]) => { c.moveTo((x + a) * r, -y * r); c.ellipse(x * r, -y * r, a * r, b * r, 0, 0, TAU); }); c.fill(); disc(c, -0.12 * r, 0.7 * r, r * 0.05, '#fffdf3'); disc(c, -0.33 * r, -0.16 * r, r * 0.04, '#fffdf3');
  }
  // The part that the Sun does not reach. `way` is how far the Moon has gone round.
  function night(c, r, way) {
    const k = Math.cos(way * RAD); c.save(); if (way > 180) c.scale(-1, 1);
    c.fillStyle = 'rgba(9,24,44,.93)'; c.beginPath(); c.arc(0, 0, r + 0.6, Math.PI / 2, Math.PI * 1.5); c.ellipse(0, 0, Math.abs(k) * r, r + 0.6, 0, -Math.PI / 2, Math.PI / 2, k < 0); c.fill(); c.restore();
  }
  /* Ten squares across a disc, from the side where counting begins. (ux, uy) points from square 10 back to square 1. */
  function squares(c, x, y, r, ux, uy, color) {
    const a = r / 5, p = (i, z) => [x + ux * (r - i * a) - uy * z, y + uy * (r - i * a) + ux * z];
    for (let i = 0; i < 10; i++) { c.beginPath(); [p(i, -a / 2), p(i + 1, -a / 2), p(i + 1, a / 2), p(i, a / 2)].forEach((q, n) => (n ? c.lineTo(...q) : c.moveTo(...q))); c.closePath(); c.strokeStyle = '#071a33'; c.lineWidth = 3.4; c.stroke(); c.strokeStyle = color; c.lineWidth = 1.6; c.stroke(); }
    const mark = (n, q) => { disc(c, ...q, 10, 'rgba(7,26,51,.85)'); text(c, String(n), q[0], q[1] + 0.5, 15, GOLD); };
    mark(0, [x + ux * r * 1.13, y + uy * r * 1.13]); mark(10, [x - ux * r * 1.13, y - uy * r * 1.13]); mark(5, p(5, -a * 1.15));
  }
  function small(c, x, y, r, lightLeft = true) { disc(c, x, y, r, '#33455c'); c.fillStyle = '#f7efd6'; c.beginPath(); c.arc(x, y, r, Math.PI / 2, Math.PI * 1.5, !lightLeft); c.fill(); }
  function moon(c, g, v, say) {
    const L = g.moon, [x, y] = L.at, way = ((K.moonAt(v.day) % 360) + 360) % 360, r = L.r, mx = x - r * Math.cos(way * RAD), my = y + r * Math.sin(way * RAD), e = g.name === 'wide' ? 24 : 17;
    // from above the north pole: the Moon goes round against the clock
    glow(c, ...L.sun); rays(c, L.sun[0] + L.sun[2] + 6, x - r - 22, y, r * 0.75, 4); c.setLineDash([4, 6]); ring(c, x, y, r, 'rgba(255,255,255,.5)', 1.5); c.setLineDash([]);
    dashed(c, [[x, y], [mx, my]], 'rgba(255,95,162,.9)', 2); disc(c, x, y, e, '#17406b'); c.fillStyle = '#4fb0d8'; c.beginPath(); c.arc(x, y, e, Math.PI / 2, Math.PI * 1.5); c.fill(); label(c, say('ball.earth'), x, y + e + 13, '#fffdf3');
    small(c, mx, my, e * 0.55);
    // the Moon in the sky, turned as it looks at this place
    const [X, Y, R] = L.eye, turn = (way < 180 ? 1 : -1) * (90 - v.lat) * RAD, [a, b] = K.litSide(v.lat, v.day); disc(c, X, Y, R * 1.32, 'rgba(5,16,34,.75)'); ring(c, X, Y, R * 1.32, GOLD, 5);
    at(c, X, Y, turn, () => { face(c, R); night(c, R, way); }); ring(c, X, Y, R, 'rgba(255,255,255,.28)', 1); squares(c, X, Y, R, a, -b, '#ff5fa2');
    label(c, say(way < 180 ? 'nSet' : 'nRise'), X, Y + R * 1.32, GOLD, 2.6 * R); card(c, L.card, say('nDay'), String(Math.round(v.day)));
  }

  // ---------- 5. shadows in space ----------
  function eclipse(c, g, v, say) {
    const L = g.eclipse, full = v.moon === 'full', y = L.y, km = g.name === 'wide' ? 1 / 220 : 1 / 260, e = K.EARTH * km, m = K.MOON * km, shift = v.far === 'far' ? 14 : -8, ex = full ? L.near : L.far, mx = full ? L.far + shift : L.near - shift, my = y - v.high * km, [X, Y, R] = L.eye;
    const now = K.eclipse(v), way = K.AWAY[v.far];
    // Heights and sizes of the Earth, the Moon and the shadows are to one scale. Only the distances are squeezed.
    glow(c, ...L.sun); dashed(c, [[L.sun[0], y], [g.w, y]], 'rgba(255,214,102,.45)', 1.4);
    const cone = (x0, y0, r0, x1, r1, x2, fill) => { const k = (x2 - x0) / (x1 - x0), r2 = r0 + (r1 - r0) * k; poly(c, [[x0, y0 - r0], [x2, y0 - r2], [x2, y0 + r2], [x0, y0 + r0]], fill); };
    const edge = g.name === 'wide' ? X - R * 1.3 : g.w;
    c.save(); c.beginPath(); c.rect(0, 0, edge, full || g.name === 'wide' ? g.h : Y - R * 1.3); c.clip();
    if (full) { cone(ex, y, e, mx, (K.EARTH + (696000 + K.EARTH) * way / 149.6e6) * km, edge, 'rgba(0,0,0,.25)'); cone(ex, y, e, mx, K.shade(v.far) * km, edge, 'rgba(0,0,0,.72)'); }
    else { const d = way - K.EARTH; cone(mx, my, m, ex, (K.MOON + (696000 + K.MOON) * d / 149.6e6) * km, ex, 'rgba(0,0,0,.32)'); cone(mx, my, m, ex, Math.max(0, K.MOON - (696000 - K.MOON) * d / 149.6e6) * km, ex, 'rgba(0,0,0,.8)'); }
    c.restore();
    const earth = () => { globe(c, ex, y, e, frame(0, 0), 60); label(c, say('ball.earth'), ex, y + e + 14, '#fffdf3'); }; earth();
    if (!full && v.high * km < e + 14) { c.save(); c.beginPath(); c.arc(ex, y, e, 0, TAU); c.clip(); const p = (K.MOON + 697737 * (way - K.EARTH) / 149.6e6) * km; c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(ex - e, my - p, e, 2 * p); c.restore(); }
    if (!full) disc(c, ex - e, y, 3.6, PINK);   // the place from which the picture below is seen
    // the Moon's path round the Earth, seen from its edge
    { const q = 2 * ex - mx; c.globalAlpha = 0.8; dashed(c, [[mx, my], [ex, y]], '#ff5fa2', 1.6, [3, 5]); dashed(c, [[ex, y], [q, 2 * y - my]], '#ff5fa2', 1.6, [3, 5]); c.globalAlpha = 1; }
    // On its way the Moon first stands in front of the shadow or behind it, and is as bright here as in the picture below. `aside`: how far it still has to go, km.
    const aside = Math.abs(v.pass / E.MIDDLE - 1) * (now.cover + now.disc) * 1.08, chord = full ? Math.sqrt(Math.max(0, now.cover ** 2 - aside ** 2)) : 0;
    small(c, mx, my, m); if (chord > 0 && now.hidden > 0) { c.save(); c.beginPath(); c.arc(mx, my, m, 0, TAU); c.clip(); const s = chord * km; c.fillStyle = 'rgba(120,34,20,.9)'; c.fillRect(mx - m, y - s, 2 * m, 2 * s); c.restore(); }
    ring(c, mx, my, m + 4, PINK, 2); label(c, say('ball.moon'), mx, my - m - 16, '#fffdf3');
    // what is seen from the Earth, while the Moon passes from right to left across the shadow or the Sun
    const disk = R * 0.86, u = disk / now.disc, side = (v.pass - E.MIDDLE) / E.MIDDLE * (now.cover + now.disc) * 1.08 * u, off = now.off * u, cr = now.cover * u;
    c.save(); c.beginPath(); c.arc(X, Y, R * 1.3, 0, TAU); c.clip();
    if (full) {
      c.fillStyle = '#071a33'; c.fillRect(X - 2 * R, Y - 2 * R, 4 * R, 4 * R); at(c, X, Y, 0, () => face(c, disk));
      c.beginPath(); c.arc(X, Y, disk, 0, TAU); c.clip(); const sx = X + side, sy = Y + off, q = c.createRadialGradient(sx, sy, cr * 0.2, sx, sy, cr); q.addColorStop(0, 'rgba(92,24,14,.93)'); q.addColorStop(0.8, 'rgba(120,38,20,.9)'); q.addColorStop(1, 'rgba(70,30,30,.9)'); disc(c, sx, sy, cr, q);
    } else {
      const d = Math.hypot(side, off), dark = Math.max(0, Math.min(1, 1 - (d - Math.abs(cr - disk)) / (2 * Math.min(cr, disk)))), total = cr > disk && d <= cr - disk;
      c.fillStyle = total ? '#0a1c3a' : mix('#4ba3da', '#27588a', dark); c.fillRect(X - 2 * R, Y - 2 * R, 4 * R, 4 * R);
      if (total) { const q = c.createRadialGradient(X, Y, disk * 0.95, X, Y, disk * 1.5); q.addColorStop(0, 'rgba(255,255,255,.95)'); q.addColorStop(1, 'rgba(255,255,255,0)'); disc(c, X, Y, disk * 1.5, q); }
      disc(c, X, Y, disk, '#ffdc6b'); disc(c, X - side, Y - off, cr, total ? '#050d1c' : '#15253f');
    }
    c.restore(); ring(c, X, Y, R * 1.3, GOLD, 5); ring(c, X, Y, disk, 'rgba(255,255,255,.35)', 1); squares(c, X, Y, disk, 0, full ? 1 : -1, full ? '#ff5fa2' : '#fff');
    label(c, say(full ? 'nSeeMoon' : 'nSeeSun'), X, Y + R * 1.3, GOLD, 2.6 * R);
    label(c, say('nScale'), g.name === 'wide' ? 220 : 195, g.name === 'wide' ? g.h - 18 : 16, 'rgba(255,253,243,.85)', 360);
  }

  // ---------- small pictures for the buttons ----------
  const ICON = {
    shadow(c) { oval(c, 32, 64, 32, 15, '#7cc47f'); poly(c, [[30, 64], [34, 66], [60, 74], [58, 77]], INK); line(c, [[32, 65], [32, 26]], '#a05c2f', 5); glow(c, 12, 16, 8); },
    season(c) { oval(c, 32, 70, 32, 9, '#7cc47f'); c.lineWidth = 3; [[30, GOLD], [20, PINK], [11, TEAL]].forEach(([r, k]) => { c.strokeStyle = k; c.beginPath(); c.ellipse(32, 68, 29, r * 1.7, 0, Math.PI, TAU); c.stroke(); }); glow(c, 32, 17, 7); },
    tilt(c) { at(c, 32, 42, 0.41, () => { line(c, [[0, -38], [0, 38]], INK, 3.4); disc(c, 0, 0, 25, '#2680b0'); oval(c, -7, -8, 10, 8, '#83be70'); oval(c, 9, 8, 8, 10, '#83be70'); }); c.fillStyle = 'rgba(7,26,51,.62)'; c.beginPath(); c.arc(32, 42, 25, -Math.PI / 2, Math.PI / 2); c.fill(); },
    moon(c) { disc(c, 32, 42, 30, '#0c2f4c'); at(c, 32, 42, 0.4, () => { face(c, 23); night(c, 23, 62); }); },
    eclipse(c) { disc(c, 32, 42, 31, '#0c2f4c'); const g = c.createRadialGradient(32, 42, 17, 32, 42, 30); g.addColorStop(0, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)'); disc(c, 32, 42, 30, g); disc(c, 32, 42, 18, '#050d1c'); disc(c, 46, 30, 4, '#fff3b8'); }
  };
  function thumb(c, w, h, kind, id) { c.clearRect(0, 0, w, h); c.save(); const s = h / 84; c.translate((w - 64 * s) / 2, 0); c.scale(s, s); ICON[id](c); c.restore(); }

  /* What a picture needs, as numbers, so that the page can glide from one set-up to the next.
     Names, such as the place, are taken over at once. */
  function view(id, b) {
    const v = Object.assign({}, b);
    if (b.place) [v.lat, v.east] = K.PLACES[b.place];
    if (b.month) { v.lon = K.season(b.month); v.dec = E.dec(b); }
    if (b.place) v.place = 'place.' + b.place;
    return v;
  }
  const BENCH = { shadow, season, tilt, moon, eclipse };
  const bench = (c, g, id, v, say) => BENCH[id](c, g, v, say);
  root.SkyDraw = { TALL, WIDE, room, bench, view, thumb, text, line, disc, box, INK };
})(typeof window !== 'undefined' ? window : globalThis);
