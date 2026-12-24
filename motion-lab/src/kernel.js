/* Motion and oscillation: a ball on a slope, a ticker-timer, a trolley pulled by a weight, a coin on a card, a spring gun, a track that goes
   down and up again, a pendulum with a light gate, a spring, a floating tube, a bung on a string and a rule on a pipe.
   No page code and no text. Lengths in cm, masses in g, times in s and angles in degrees unless a line says otherwise. g = 9.8 N/kg. */
(function (root) {
  const RAD = Math.PI / 180, G = 980, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), sin = d => Math.sin(d * RAD), cot = d => 1 / Math.tan(d * RAD);
  /* What a rolling body gets of g sin θ: 1 ÷ (1 + I ÷ mr²). slide: a block without friction */
  const BODIES = { ball: 5 / 7, hollow: 3 / 5, ring: 1 / 2, slide: 1 }, BOARD = 220;   // BOARD: where the slope ends

  // ---------- speeding up in a straight line, in cm/s² ----------
  const HOOK = 8, CARD = 5;   // ticker: pieces of tape in one run. CARD: the width of the card on the trolley
  const ACCEL = { ramp: s => BODIES[s.body] * G * sin(s.slope), ticker: s => s.a * 100, trolley: s => Math.max(0, s.m * G - s.f * 1e5) / (s.M * 1000) };   // f in N, M in kg with every weight
  const accel = s => ACCEL[s.kind](s);
  const piece = s => s.gaps / s.hz;                                                       // time for one piece of tape
  const gone = (s, t) => s.u * 100 * t + accel(s) * t * t / 2;                            // ticker: the way since the first clear dot, at first with the speed u in m/s
  const strip = (s, k) => gone(s, k * piece(s)) - gone(s, (k - 1) * piece(s));            // the length of piece k, from 1
  const arrive = s => Math.sqrt(2 * (s.mark - s.z) / accel(s));                           // ramp: from letting go until the ball is at the mark
  // trolley: how long the card covers the light, in ms. D: from the middle of the card to the light
  const blocks = s => { const a = accel(s); return a ? (Math.sqrt(2 * (s.D + CARD / 2) / a) - Math.sqrt(2 * (s.D - CARD / 2) / a)) * 1000 : null; };

  // ---------- a coin on a card, pulled with A m/s². ROOM: from the middle of the coin to the end of the card behind it. MOUTH: how far the coin may slide and still fall in ----------
  const ROOM = 5, MOUTH = 3;
  const slips = s => s.A * 100 > s.mu * G, off = s => (slips(s) ? Math.sqrt(2 * ROOM / (s.A * 100 - s.mu * G)) : null);
  const carried = s => (slips(s) ? s.mu * G * off(s) ** 2 / 2 : null);                    // how far the coin has moved when the card is gone. null: it rides along
  const falls = s => slips(s) && carried(s) <= MOUTH;

  // ---------- a ball from a spring gun, v in m/s. It lands at the height at which it left ----------
  const flight = s => 2 * s.v * 100 * sin(s.ang) / G, range = s => (s.v * 100) ** 2 * sin(2 * s.ang) / G;

  // ---------- down one slope and up the next. c: rolling friction ÷ weight. On each side the ball loses c × weight × cos θ × way ----------
  const LEFT = 10, share = s => Math.max(0, 1 - s.c * cot(LEFT)) / (1 + s.c * cot(s.right)), rises = s => s.h * share(s), climbs = s => rises(s) / sin(s.right);
  const frictionFor = (keep, right) => (1 - keep) / (cot(LEFT) + keep * cot(right));      // the c that keeps this share
  const legs = s => { const a = BODIES.ball * G * (sin(LEFT) - s.c * Math.cos(LEFT * RAD)), b = BODIES.ball * G * (sin(s.right) + s.c * Math.cos(s.right * RAD)), down = s.h / sin(LEFT), v = Math.sqrt(2 * a * down); return { a, b, down, v, t1: v / a, t2: v / b }; };

  // ---------- a pendulum bob, d wide, through a light gate at its lowest point ----------
  const deepest = s => Math.sqrt(2 * G * s.h), gate = s => s.d / deepest(s) * 1000;        // speed there in cm/s; time without light in ms
  const wide = s => Math.acos(1 - s.h / s.L);

  // ---------- things that swing, bob or go round ----------
  const TUBE = 18, STICK = 50, area = d => Math.PI * d * d / 4;                           // mass of the empty tube; length of the half-metre rule
  const loaded = s => TUBE + s.shot, sinks = s => loaded(s) / (s.rho * area(s.d));        // mass of the tube with shot, and how deep it hangs in the liquid
  const PERIOD = {
    spring: s => 2 * Math.PI * Math.sqrt((s.hang + s.load + s.own / 3) / 1000 / s.k),      // k in N/m; own: mass of the spring, a third of it moves with the load
    tube: s => 2 * Math.PI * Math.sqrt(sinks(s) / G),
    whirl: s => 2 * Math.PI * Math.sqrt(s.bung * s.r / (s.load * G)),                       // the pull in the string is mω²r, with r along the string
    rule: s => 2 * Math.PI * Math.sqrt((STICK ** 2 + 4 * s.w ** 2) / 12 / (G * (s.r - s.w / 2))),   // it rolls on a pipe of radius r without slipping; w: its thickness
    drop: s => 2 * Math.PI * Math.sqrt(s.L / G) * (1 + wide(s) ** 2 / 16)
  };
  const period = s => PERIOD[s.kind](s);

  // When the bench comes to rest by itself. Things that swing do not.
  const END = {
    ramp: s => Math.sqrt(2 * (BOARD - s.z) / accel(s)), ticker: s => HOOK * piece(s), trolley: s => (accel(s) ? Math.sqrt(2 * (s.D + 14) / accel(s)) : 0), coin: s => (slips(s) ? off(s) + 0.35 : Math.sqrt(2 * 9 / (s.A * 100))),
    shot: flight, whirl: s => (s.cut == null ? Infinity : (s.cut / 2 / Math.PI + 1) * period(s)),   // when the string is let go, the bung is watched for the time of one more turn
    double: s => { const q = legs(s); return climbs(s) > 100 ? q.t1 + (q.v - Math.sqrt(q.v ** 2 - 200 * q.b)) / q.b : q.t1 + q.t2; }, drop: s => period(s) / 2
  };
  const end = s => (END[s.kind] ? END[s.kind](s) : Infinity);

  /* Where it is t seconds after letting go, and how fast. ramp, ticker, trolley, double: way in m, speed in m/s. shot: height. drop: height of the bob above
     its lowest point in cm, speed in m/s. The others: from the middle, in cm (rule: in degrees), and per second. */
  const AMP = { spring: 2, tube: 1.5, rule: 5 };
  const swing = (A, T, t) => ({ x: A * Math.cos(2 * Math.PI * t / T), v: -A * 2 * Math.PI / T * Math.sin(2 * Math.PI * t / T) });
  const line = (s, t) => ({ x: ((s.u || 0) * 100 * t + accel(s) * t * t / 2) / 100, v: ((s.u || 0) * 100 + accel(s) * t) / 100 });
  const PATH = {
    ramp: line, ticker: line, trolley: line,
    shot: (s, t) => { const v = s.v * sin(s.ang); return { x: v * t - G / 200 * t * t, v: v - G / 100 * t }; },
    double: (s, t) => { const q = legs(s); if (t <= q.t1) return { x: q.a * t * t / 200, v: q.a * t / 100 }; const r = Math.min(t, q.t1 + q.t2) - q.t1; return { x: (q.down + q.v * r - q.b * r * r / 2) / 100, v: (q.v - q.b * r) / 100 }; },
    drop: (s, t) => { const h = s.L * (1 - Math.cos(wide(s) * Math.cos(2 * Math.PI * t / period(s)))); return { x: h, v: Math.sqrt(Math.max(0, 2 * G * (s.h - h))) / 100 }; },
    spring: (s, t) => swing(AMP.spring, period(s), t), tube: (s, t) => swing(AMP.tube, period(s), t), rule: (s, t) => swing(AMP.rule, period(s), t),
    whirl: (s, t) => { const T = period(s), off = s.cut == null ? t : Math.min(t, s.cut / 2 / Math.PI * T), q = swing(s.r, T, off); return { x: q.x + q.v * (t - off), v: q.v }; }   // after the string is let go: straight on at the same speed
  };
  const path = (s, t) => PATH[s.kind](s, t);

  // The line closest to the points: any line, or one through zero
  const fitZero = p => ({ m: p.reduce((a, q) => a + q.x * q.y, 0) / p.reduce((a, q) => a + q.x * q.x, 0), c: 0 });
  function fit(p) { const X = p.reduce((a, q) => a + q.x, 0) / p.length, Y = p.reduce((a, q) => a + q.y, 0) / p.length, m = p.reduce((a, q) => a + (q.x - X) * (q.y - Y), 0) / p.reduce((a, q) => a + (q.x - X) ** 2, 0); return { m, c: Y - m * X }; }

  const LIQUIDS = { alcohol: 0.79, water: 1, salt: 1.15, glycerol: 1.26 };
  const api = { RAD, G, BODIES, BOARD, HOOK, CARD, LEFT, TUBE, STICK, ROOM, MOUTH, LIQUIDS, clamp, accel, piece, gone, strip, arrive, blocks, slips, off, carried, falls, flight, range, share, rises, climbs, frictionFor, legs, deepest, gate, wide, area, loaded, sinks, period, end, path, fit, fitZero };
  root.MotionKernel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
