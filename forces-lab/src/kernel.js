/* Forces and moments: a metre rule on a pivot, a card that hangs from a pin, three strings that meet in a knot, a block that is
   pulled until it slips, a roller on a slope, and a beam balance. Everything follows from the laws of forces. No page code and no text.
   Masses in g, lengths in cm, forces in N, angles in degrees. */
(function (root) {
  const G = 9.8, RAD = Math.PI / 180;   // N/kg

  /* ---------- the metre rule: principle of moments ----------
     The rule rests on a pivot at its own balancing point, cog, so its own weight has no turning effect.
     load hangs arm cm to the left of the pivot; eff hangs at the mark pos. The balancing point of a real rule lies a little below
     the pivot, so a rule that is not level comes to rest at a tilt. */
  const FLOP = 1700, STOP = 12;                                         // g cm that tilt it by 45°; where it touches the stand
  const moment = (mass, cm) => mass / 1000 * G * cm;                    // N cm
  const left = m => m.load * m.arm, right = m => m.eff * (m.pos - m.cog);   // g cm
  const tilt = m => Math.max(-STOP, Math.min(STOP, Math.atan((right(m) - left(m)) / FLOP) / RAD));   // above 0: the right end goes down
  const needs = m => m.cog + left(m) / m.eff;                           // the mark where eff makes the rule level
  const isLevel = m => Math.abs(m.pos - needs(m)) <= 0.1 + 1e-9;

  /* ---------- the card on a pin: centre of gravity ----------
     A card that hangs freely turns until its centre of gravity is straight under the pin. The thread of a plumb line on the same
     pin then crosses the lower edge, which has a scale. shape: corners in cm, the lower edge from [0, 0] to [width, 0] */
  function centre(shape) {
    let a = 0, x = 0, y = 0;
    shape.forEach((p, i) => { const q = shape[(i + 1) % shape.length], c = p[0] * q[1] - q[0] * p[1]; a += c; x += (p[0] + q[0]) * c; y += (p[1] + q[1]) * c; });
    return { x: x / a / 3, y: y / a / 3 };
  }
  const SHAPES = {
    triangle: { shape: [[0, 0], [15, 0], [4, 15]], holes: [[2.9, 8], [4.2, 13.2], [8.4, 8]] },
    sheet: { shape: [[0, 0], [12, 0], [12, 16], [0, 16]], holes: [[1.5, 15], [6, 15], [10.5, 15]] },
    corner: { shape: [[0, 0], [14, 0], [14, 3], [3, 3], [3, 16], [0, 16]], holes: [[1, 9], [1, 12], [1.6, 15]] }
  };
  const card = m => (m.shape.holes ? m.shape : SHAPES[m.shape]);
  const crossing = (hole, c) => hole[0] + (c.x - hole[0]) * hole[1] / (hole[1] - c.y);   // where the line through both meets the lower edge
  const plumb = m => { const k = card(m); return crossing(k.holes[m.hole - 1], centre(k.shape)); };
  /* Five holes along the two upper sides of a five-cornered card, 0.8 cm below the rim, spread over all places
     from which the thread crosses the scale. */
  function drill(shape) {
    const [, , r, top, l] = shape, c = centre(shape), w = shape[1][0], all = [];
    for (let i = 1; i < 40; i++) { const q = i / 20, [a, b, s] = q < 1 ? [l, top, q] : [top, r, q - 1], p = [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s - 0.8]; if (p[0] > 0.8 && p[0] < w - 0.8 && p[1] > c.y + 2) { const x = crossing(p, c); if (x > 0.8 && x < w - 0.8) all.push(p); } }
    return [0, 1, 2, 3, 4].map(i => all[Math.round(i * (all.length - 1) / 4)].map(v => Math.round(v * 10) / 10));
  }

  /* ---------- three strings in a knot: parallelogram law ----------
     P and Q pull over two pulleys at the same height, S hangs from the knot. At rest the three forces close a triangle. */
  const cosine = (a, b, c) => Math.acos((a * a + b * b - c * c) / (2 * a * b)) / RAD;   // angle between the sides a and b
  const lean = m => ({ p: cosine(m.S, m.P, m.Q), q: cosine(m.S, m.Q, m.P) });   // of each string from the upright
  const between = m => { const a = lean(m); return a.p + a.q; };                 // angle between the strings P and Q
  const resultant = (P, Q, angle) => Math.sqrt(P * P + Q * Q + 2 * P * Q * Math.cos(angle * RAD));

  /* ---------- the block that is pulled: limiting friction ----------
     The pull grows slowly. The block slips when it reaches mu × the force that presses the surfaces together, and then rubs a little
     less. One pointer of the balance stays at the highest pull. block, put: N */
  const BASES = { sand: 0.7, wood: 0.4, glass: 0.2, rollers: 0.03 }, MOVING = 0.8, RISE = 2.6, SLIDE = 1.4;   // s for the pull to grow; s of sliding
  const mu = m => m.mu || BASES[m.base], press = m => m.block + m.put, limit = m => mu(m) * press(m);
  const pull = m => (m.phase === 'ready' ? 0 : m.time < RISE ? limit(m) * m.time / RISE : limit(m) * MOVING);
  const highest = m => (m.phase === 'ready' ? 0 : m.time < RISE ? pull(m) : limit(m));
  const slid = m => (m.phase === 'ready' ? 0 : Math.max(0, Math.min(1, (m.time - RISE) / SLIDE)));   // 0 to 1

  // ---------- the roller on a slope: it turns so easily that friction is left out ----------
  const along = m => m.W * Math.sin(m.angle * RAD), into = m => m.W * Math.cos(m.angle * RAD);

  /* ---------- the beam balance ----------
     A box with n equal balls on the left pan, weights on the right one. The pointer hangs down from the beam, so it moves to the left
     when the right pan sinks. rest: where it stands with empty pans, on a scale from 0 to 20 */
  const BALLS = { wood: 1.6, glass: 5.2, steel: 16.4 }, WEIGHTS = [50, 20, 20, 10, 5, 2, 2, 1, 0.5, 0.2, 0.2, 0.1];
  const one = m => m.one || BALLS[m.ball], inPan = m => m.box + m.n * one(m);
  const sum = m => Number(WEIGHTS.reduce((a, w, i) => a + (m.used[i] ? w : 0), 0).toFixed(1));
  const over = m => sum(m) - inPan(m);                                  // g too much on the right
  const needle = m => { const d = over(m); return m.rest - Math.sign(d) * 8 * (1 - Math.exp(-Math.abs(d) / 1.2)); };
  const isEven = m => Math.abs(over(m)) < 0.05;
  // The weights that make a mass, the largest first
  function weigh(mass) { let rest = Math.round(mass * 10); return WEIGHTS.map(w => { const v = Math.round(w * 10), on = v <= rest; if (on) rest -= v; return on; }); }

  // ---------- lines ----------
  function fitLine(p) {   // the straight line closest to the points, by least squares
    const n = p.length, mx = p.reduce((a, q) => a + q.x, 0) / n, my = p.reduce((a, q) => a + q.y, 0) / n;
    const m = p.reduce((a, q) => a + (q.x - mx) * (q.y - my), 0) / p.reduce((a, q) => a + (q.x - mx) ** 2, 0); return { m, c: my - m * mx };
  }
  const fitZero = p => ({ m: p.reduce((a, q) => a + q.x * q.y, 0) / p.reduce((a, q) => a + q.x * q.x, 0), c: 0 });   // the same, through zero
  // The point closest to several lines, each from a hole to a mark on the lower edge
  function meet(lines) {
    let a = 0, b = 0, d = 0, e = 0, f = 0;
    lines.forEach(([[x, y], mark]) => { const l = Math.hypot(y, x - mark), n = [y / l, (mark - x) / l], k = n[0] * mark; a += n[0] * n[0]; b += n[0] * n[1]; d += n[1] * n[1]; e += n[0] * k; f += n[1] * k; });
    const D = a * d - b * b; return { x: (e * d - f * b) / D, y: (a * f - b * e) / D };
  }

  const api = { G, RAD, moment, left, right, tilt, needs, isLevel, centre, SHAPES, card, crossing, plumb, drill, lean, between, resultant, BASES, RISE, SLIDE, MOVING, mu, press, limit, pull, highest, slid, along, into, BALLS, WEIGHTS, one, inPan, sum, over, needle, isEven, weigh, fitLine, fitZero, meet };
  root.ForceKernel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
