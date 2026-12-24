/* Magnets and electromagnetism: bar magnets on paper, a wire and a coil with compasses, an electromagnet, a wire between magnets,
   a magnet that goes through a coil, a coil on direct and alternating current, and an electroscope.
   No page code and no text. Lengths in cm, currents in A, fields in mT or µT as named, times in s. Angles in degrees. */
(function (root) {
  const RAD = Math.PI / 180, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const bend = a => { const q = ((a % 180) + 180) % 180; return q > 90 ? q - 180 : q; };   // the smallest turn that lays one line on another

  /* ---------- magnets on paper ----------
     A bar magnet acts like two poles a little inside its ends. The field of a pole falls with the square of the distance.
     bars: where each magnet lies, half its length and which end is its north pole. N and S: +1 and −1 */
  const POLE = 12, INSIDE = 0.8, THICK = 0.75, NEEDLE = 1.6;   // mT at 1 cm from a pole; cm from the end to the pole; half the width of a magnet; length of the needle
  const SETS = { one: [[0, 5, 1]], attract: [[-6.5, 3.5, 1], [6.5, 3.5, 1]], repel: [[-6.5, 3.5, 1], [6.5, 3.5, -1]] };   // [middle, half length, 1 when the left end is north]
  const bars = m => SETS[m.set].map(([x, half, left]) => ({ x, half, left: left * (m.north === 'B' ? -1 : 1) }));
  const poles = m => bars(m).flatMap(b => [[b.x - b.half + INSIDE, b.left], [b.x + b.half - INSIDE, -b.left]]);
  function field(m, x, y) { let u = 0, v = 0; poles(m).forEach(([p, q]) => { const dx = x - p, r = Math.max(0.3, Math.hypot(dx, y)) ** 3; u += POLE * q * dx / r; v += POLE * q * y / r; }); return [u, v]; }
  const strength = (m, x, y) => Math.hypot(...field(m, x, y)), points = (m, x, y) => { const [u, v] = field(m, x, y); return Math.atan2(v, u) / RAD; };   // the way the north end of a needle points: 0 to the right, 90 up
  const onBar = (m, x, y) => bars(m).some(b => Math.abs(x - b.x) < b.half && Math.abs(y) < THICK);
  // The field line through a place, as far as a magnet, the edge of the paper or the place between two like poles where there is no field. w and h: half the paper
  function trace(m, x, y, w, h) {
    const run = way => { const p = []; let a = x, b = y, was = null; for (let i = 0; i < 900; i++) { let q = points(m, a, b) * RAD; const c = a + way * 0.05 * Math.cos(q), d = b + way * 0.05 * Math.sin(q); q = points(m, c, d) * RAD; if (was !== null && Math.cos(q - was) < 0.5) break; was = q; a += way * 0.1 * Math.cos(q); b += way * 0.1 * Math.sin(q); if (Math.abs(a) > w || Math.abs(b) > h || onBar(m, a, b)) break; p.push([a, b]); } return p; };
    return onBar(m, x, y) ? [] : [...run(-1).reverse(), [x, y], ...run(1)];
  }
  /* One field line drawn from dot to dot. high: cm from the middle of the magnet to the highest place of the line.
     Along a line of two poles, cos a − cos b stays the same, where a and b are the angles at the poles. That gives the first dot. */
  const HALF = 5 - INSIDE, FIRST = 2.2;   // cm from the first dot to the left pole
  function firstDot(high) {
    const c = 2 * HALF / Math.hypot(HALF, high), at = q => { const x = FIRST * Math.cos(q) - HALF, y = FIRST * Math.sin(q); return Math.cos(q) - (x - HALF) / Math.hypot(x - HALF, y); };
    let lo = 0, hi = Math.PI; for (let i = 0; i < 60; i++) { const q = (lo + hi) / 2; if (at(q) > c) lo = q; else hi = q; } return [FIRST * Math.cos(lo) - HALF, FIRST * Math.sin(lo)];
  }
  // The compass touches the last dot, turned round it by `turn`. middle: its pivot; off: how far the needle misses the dot; next: the dot at the far end of the needle
  const middle = m => { const [x, y] = m.dots[m.dots.length - 1]; return [x + NEEDLE / 2 * Math.cos(m.turn * RAD), y + NEEDLE / 2 * Math.sin(m.turn * RAD)]; };
  const LIES = 3;   // degrees: closer than this, the needle lies on the dot. The bench takes no other dot
  const off = m => bend(points(m, ...middle(m)) - m.turn);
  const next = m => { const [x, y] = middle(m), a = (m.turn + off(m)) * RAD; return [x + NEEDLE / 2 * Math.cos(a), y + NEEDLE / 2 * Math.sin(a)]; };
  const back = m => { const n = m.dots.length; if (n < 2) return next(m)[0] < m.dots[0][0]; const [p, q] = [m.dots[n - 2], next(m)]; return Math.hypot(p[0] - q[0], p[1] - q[1]) < NEEDLE; };   // would the line go back on itself?
  const home = m => { const [x, y] = m.dots[m.dots.length - 1]; return x > 0 && Math.hypot(x - HALF, y) < 2.6; };   // the line is back at the magnet
  // Where a careful student puts the compass: turned until the needle lies on the dot, forwards
  function settle(m) { let a = m.turn; for (let i = 0; i < 40; i++) a += bend(points(m, ...middle({ ...m, turn: a })) - a); return ((a % 360) + 360) % 360; }

  /* ---------- a wire that goes straight up through a card ----------
     A cable of five wires, so that a small current is enough: 5 × 0.2 µT × I ÷ r with r in m. Seen from above, and north is at the top.
     The needle follows the field of the cable and of the Earth together. */
  const WIRES = 5, around = m => 20 * WIRES * m.I / m.far;   // µT
  const needle = (m, x, y) => { const r = Math.hypot(x, y), q = (m.way === 'down' ? -1 : 1) * 20 * WIRES * m.I / (r * r); return Math.atan2(-y * q, x * q + m.earth) / RAD; };   // clockwise from north
  const swing = m => Math.abs(needle(m, 0, m.far));   // of the compass that stands north of the cable

  // ---------- a long coil: the field in its middle and at its ends, in mT. 20 cm long, 2.5 cm radius ----------
  const COIL = { long: 20, wide: 2.5 }, full = m => 4 * Math.PI * 1e-2 * m.N * m.I / COIL.long;
  const mid = m => full(m) * COIL.long / Math.hypot(COIL.long, 2 * COIL.wide), end = m => full(m) / 2 * COIL.long / Math.hypot(COIL.long, COIL.wide);
  const coilField = (m, x, y) => { const q = (m.way === 'down' ? 1 : -1), h = COIL.long / 2; let u = 0, v = 0; [[-h, -q], [h, q]].forEach(([p, s]) => { const dx = x - p, r = Math.max(0.5, Math.hypot(dx, y)) ** 3; u += s * dx / r; v += s * y / r; }); return Math.atan2(v, u) / RAD; };   // outside the coil. Current up at the front: the left end is north

  // ---------- an electromagnet that holds an iron plate, with a thin card between them ----------
  const TURNS = 400, pull = m => (m.core === 'none' ? 0 : m.k * (m.N / TURNS * m.I) ** 2), PULL = 3;   // N; s until the plate comes off
  const pulled = m => pull(m) * Math.min(1, m.time / (0.9 * PULL)), loose = m => m.time > 0.9 * PULL;

  // ---------- a wire between magnets that stand on a balance: how much more the balance shows, in g ----------
  const G = 9.81, push = m => (m.way === 'down' ? -1 : 1) * m.B * m.I * m.L / 100 / G;   // B in mT, L in cm

  /* ---------- a magnet that goes through a coil ----------
     The flux through one turn changes fastest while a pole goes through it. One turn then gives EACH volts for each m/s. */
  const EACH = 0.002, TUBE = 1.5, FAR = 12, SLOW = 0.4;   // V for 1 m/s; radius of the coil in cm; where the magnet starts; the film is slowed down
  const place = m => Math.min(FAR, -FAR + 100 * m.v * m.time), bump = u => (TUBE * TUBE / (u * u + TUBE * TUBE)) ** 1.5;
  const emfAt = (m, x) => (m.lead === 'S' ? -1 : 1) * m.N * EACH * m.v * (bump(x + HALF) - bump(x - HALF)), emf = m => (m.phase === 'running' ? emfAt(m, place(m)) : 0);
  const peak = m => (place(m) > -HALF ? emfAt(m, -HALF) : m.time > 0 ? emfAt(m, place(m)) : 0);   // the greatest first swing until now

  // ---------- a coil on direct and on alternating current ----------
  const IN = { out: 12, half: 30, in: 60 }, reactance = m => 2 * Math.PI * m.f * m.mH / 1000;   // mH without an iron core, with half of it, with all of it
  const impede = m => (m.supply === 'ac' ? Math.hypot(m.R, reactance(m)) : m.R), current = m => m.V / impede(m);

  /* ---------- an electroscope ----------
     Q: its charge, below 0 for too many electrons. near: a body is held close to the cap. A charged body drives charge of the same kind down to the leaf.
     A body without charge draws a part of the charge up to the cap, whatever its sign. The leaf shows only how much charge is there. */
  const RODS = { polythene: -1, glass: 1, acetate: 1, copper: 0 }, SIGN = { pos: 1, neg: -1, none: 0 }, NEAR = 0.35, DRAWN = 0.3, OPEN = 60, ROLL = 0.6;
  const body = m => (m.ball ? SIGN[m.ball] : m.rubbed ? RODS[m.rod] : 0), below = (m, q = m.Q) => (!m.near ? q : body(m) ? q + NEAR * body(m) : q * (1 - DRAWN));
  const leaf = m => Math.min(75, OPEN * Math.abs(below(m)));
  const finger = m => { m.Q = m.near && body(m) ? -NEAR * body(m) : 0; };   // charge flows through the hand until the leaf hangs down
  const roll = m => { if (body(m)) m.Q = ROLL * body(m); else if (m.rod === 'copper') m.Q = 0; };   // copper leads the charge away through the hand

  const limit = m => ({ pull: PULL, push: 2 * FAR / (100 * m.v) })[m.kind], pace = m => (m.kind === 'push' ? SLOW : 1);
  const fitZero = p => p.reduce((a, q) => a + q.x * q.y, 0) / p.reduce((a, q) => a + q.x * q.x, 0);   // the slope of the line through zero closest to the points

  const api = { RAD, clamp, bend, THICK, NEEDLE, INSIDE, HALF, SETS, bars, poles, field, strength, points, onBar, trace, firstDot, middle, LIES, off, next, back, home, settle, WIRES, around, needle, swing, COIL, mid, end, coilField, TURNS, pull, pulled, loose, G, push, EACH, FAR, TUBE, place, emfAt, emf, peak, IN, reactance, impede, current, RODS, SIGN, NEAR, OPEN, body, below, leaf, finger, roll, limit, pace, fitZero };
  root.MagnetKernel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
