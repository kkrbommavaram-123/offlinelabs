// The laws against hand calculations, and against forces that are added up in small steps of time. Run: node --test motion-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const near = (a, b, d, what) => assert.ok(Math.abs(a - b) <= d, `${what}: ${a} is not ${b}`);
const g = 9.8, sin = d => Math.sin(d * Math.PI / 180), cos = d => Math.cos(d * Math.PI / 180);
// Follows x'' = acc(x, v) from x with speed v until stop(x, v) is true. Returns the time, the place and the speed
function follow(acc, x, v, stop, dt = 1e-5) { let t = 0; do { const h = v + acc(x, v) * dt / 2; x += h * dt; v = h + acc(x, h) * dt / 2; t += dt; } while (!stop(x, v)); return { t, x, v }; }
// The time of one full swing that starts at rest at x: four times the way to the middle
const swing = (acc, x) => 4 * follow(acc, x, 0, now => now <= 0).t;

test('slope: a ball gets 5/7 of g sin θ, and rolls four times as far in twice the time', () => {
  const s = { kind: 'ramp', body: 'ball', slope: 2, z: 10, mark: 200 }; near(K.accel(s), 5 / 7 * 980 * sin(2), 1e-9, 'ball'); near(K.accel({ ...s, body: 'ring' }) / K.accel({ ...s, body: 'slide' }), 0.5, 1e-12, 'ring');
  near(K.path(s, 4).x / K.path(s, 2).x, 4, 1e-12, 'way'); near(K.path(s, K.arrive(s)).x, 1.9, 1e-9, 'at the mark'); near(K.path(s, 3).v, 2 * K.path(s, 3).x / 3, 1e-12, 'v = 2s ÷ t');
  const order = ['ball', 'hollow', 'ring'].map(body => K.arrive({ ...s, body })); assert.deepStrictEqual(order, order.slice().sort((a, b) => a - b));
});
test('ticker: each piece of tape is longer than the one before by a t²', () => {
  const s = { kind: 'ticker', a: 0.8, u: 0.2, hz: 50, gaps: 5 }; near(K.piece(s), 0.1, 1e-12, 'time of a piece'); near(K.strip(s, 1), 2.4, 1e-9, 'first piece'); for (let k = 2; k <= K.HOOK; k++) near(K.strip(s, k) - K.strip(s, k - 1), 0.8, 1e-9, 'growth in cm'); near(K.strip({ ...s, a: 0 }, 1), K.strip({ ...s, a: 0 }, 8), 1e-12, 'steady speed');
});
test('trolley: 0.1 kg pulls 0.8 kg in all against 0.05 N, and the light gate gives this acceleration', () => {
  const s = { kind: 'trolley', M: 0.8, m: 100, f: 0.05, D: 80 }; near(K.accel(s) / 100, (0.98 - 0.05) / 0.8, 1e-9, 'a');
  const v = 0.05 / (K.blocks(s) / 1000); near(v * v / 1.6, K.accel(s) / 100, 0.001, 'v² ÷ 2D'); assert.strictEqual(K.accel({ ...s, m: 4 }), 0); assert.strictEqual(K.blocks({ ...s, m: 4 }), null);
});
test('coin: it rides on a slow card, is dragged by a card that is not fast enough, and falls into the glass after a hard pull', () => {
  const at = A => ({ kind: 'coin', A, mu: 0.25 }); assert.ok(!K.slips(at(2.4)) && K.slips(at(2.5))); assert.ok(!K.falls(at(3)) && K.falls(at(20))); near(K.carried(at(20)), 0.25 * 9.8 / (20 - 2.45) * K.ROOM, 1e-9, 'way of the coin');
});
test('spring gun: 4 m/s at 30° goes 1.41 m, 30° and 60° go equally far, and 45° goes furthest', () => {
  const at = ang => ({ kind: 'shot', v: 4, ang }), s = at(30), hit = follow(() => -g, 1e-9, 4 * sin(30), x => x <= 0); near(K.range(s), 141.4, 0.1, 'range'); near(4 * cos(30) * hit.t * 100, K.range(s), 0.05, 'step by step'); near(K.flight(s), hit.t, 1e-4, 'time');
  near(K.range(at(60)), K.range(s), 1e-9, 'the other angle'); for (const a of [15, 30, 40, 44, 46, 50, 75]) assert.ok(K.range(at(a)) < K.range(at(45)));
});
test('double slope: the height that is kept follows from the friction on both boards, and without friction all of it is kept', () => {
  const c = K.frictionFor(0.85, 9), s = { kind: 'double', h: 10, right: 9, c }; near(K.rises(s), 8.5, 1e-9, 'height'); for (const right of [5, 10, 20]) near(K.rises({ ...s, c: 0, right }), 10, 1e-9, 'no friction');
  const down = 0.1 / sin(K.LEFT), a = follow(() => 5 / 7 * g * (sin(K.LEFT) - c * cos(K.LEFT)), 0, 0, x => x >= down), b = follow(() => -5 / 7 * g * (sin(9) + c * cos(9)), 0, a.v, (x, v) => v <= 0);
  near(b.x * sin(9) * 100, 8.5, 0.01, 'step by step'); near(K.end(s), a.t + b.t, 1e-3, 'time'); near(K.climbs(s), b.x * 100, 0.1, 'way on the right board');
});
test('pendulum: from 10 cm up the bob comes to 1.4 m/s, four times the height gives twice the speed', () => { near(K.deepest({ h: 10 }), 140, 1e-9, 'speed'); near(K.deepest({ h: 40 }) / K.deepest({ h: 10 }), 2, 1e-12, 'twice'); near(K.gate({ h: 10, d: 2.8 }), 20, 1e-9, 'ms'); });
test('pendulum: the time of a wide swing agrees with the forces added up step by step', () => { const s = { kind: 'drop', L: 80, h: 12, d: 2.4 }; near(K.period(s), swing(x => -g / 0.8 * Math.sin(x), K.wide(s)), 0.002, 'T'); });
test('spring: 100 g on 20 N/m takes 0.444 s, and four times the mass takes twice as long', () => {
  const s = { kind: 'spring', k: 20, hang: 0, load: 100, own: 0 }; near(K.period(s), 0.4443, 1e-4, 'T'); near(K.period({ ...s, load: 400 }) / K.period(s), 2, 1e-12, 'twice'); near(K.period({ ...s, own: 30 }), K.period({ ...s, load: 110 }), 1e-12, 'a third of the spring'); near(K.period(s), swing(x => -20 * x / 0.1, 0.02), 1e-4, 'step by step');
});
test('tube: it hangs as deep as its weight needs, and bobs under weight and upthrust', () => {
  const s = { kind: 'tube', shot: 12, rho: 1, d: Math.sqrt(12 / Math.PI) }; near(K.sinks(s), 10, 1e-9, '30 g on 3 cm² of water'); const m = 0.03, A = 3e-4, up = x => 1000 * A * g * (0.1 - x) - m * g; near(K.period(s), swing(x => up(x) / m, 0.015), 1e-4, 'step by step'); assert.ok(K.period({ ...s, rho: 1.26 }) < K.period(s), 'a denser liquid is faster');
});
test('bung: with the string sloping down, the weight still equals mω²r when r is measured along the string', () => {
  const s = { kind: 'whirl', bung: 20, r: 50, load: 100 }, w = 2 * Math.PI / K.period(s), pull = 0.1 * g, dip = Math.asin(0.02 * g / pull); near(pull * Math.cos(dip), 0.02 * w * w * 0.5 * Math.cos(dip), 1e-9, 'towards the middle'); near(pull, 0.02 * w * w * 0.5, 1e-9, 'F = mω²r'); near(K.period({ ...s, load: 400 }) * 2, K.period(s), 1e-12, 'four times the pull, twice as fast');
});
test('a bung whose string is let go flies straight on at the same speed', () => {
  const s = { kind: 'whirl', bung: 20, r: 50, load: 100, cut: 4 }, T = K.period(s), t = 4 / 2 / Math.PI * T, a = K.path(s, t), b = K.path(s, t + 0.1), c = K.path(s, t + 0.2); near(a.x, 50 * Math.cos(4), 1e-9, 'where it leaves'); near(b.x - a.x, a.v * 0.1, 1e-9, 'straight on'); near(c.x - b.x, b.x - a.x, 1e-9, 'steady'); near(c.v, a.v, 1e-12, 'same speed'); assert.ok(K.end(s) > t);
});
test('rule on a pipe: the time agrees with a rule that rolls without slipping', () => {
  const s = { kind: 'rule', r: 3, w: 0.6 }, L = 0.5, w = 0.006, b = 0.003, r = 0.03, I = (L * L + w * w) / 12;   // per kg, about its middle
  // Height of the middle: (r + b) cos q + r q sin q. Its speed is √(b² + r²q²) × q'. The energy gives q''
  const pull = q => g * (r * q * Math.cos(q) - b * Math.sin(q)); near(K.period(s), swing((q, v) => -(pull(q) + r * r * q * v * v) / (I + b * b + r * r * q * q), 0.02), 0.002, 'step by step'); assert.ok(K.period({ ...s, r: 5 }) < K.period(s), 'a thicker pipe is faster');
});
test('the best line goes through points that lie on a line', () => { const p = [1, 2, 5].map(x => ({ x, y: 3 * x + 2 })), L = K.fit(p); near(L.m, 3, 1e-12, 'm'); near(L.c, 2, 1e-12, 'c'); near(K.fitZero([1, 2, 5].map(x => ({ x, y: 3 * x }))).m, 3, 1e-12, 'through zero'); });
