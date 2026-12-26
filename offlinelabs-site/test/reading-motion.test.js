// The numbers on the reading pages about motion and forces agree with the labs
const test = require('node:test'), assert = require('node:assert'), { lab, said, table, near } = require('./pages.js');
const M = lab('motion'), F = lab('forces'), RAD = Math.PI / 180, g = M.G / 100;

test('motion: a rolling ball and a trolley', () => {
  const [a] = said('speedup', 'p1'); for (const [t, v, s] of table('speedup')) { near(a * t, v, 1e-9); near(a * t * t / 2, s, 1e-9); }
  assert.strictEqual(said('speedup', 'p2')[0], g); assert.strictEqual(M.BODIES.ball, 5 / 7); assert.strictEqual(M.BODIES.ring, 1 / 2); assert.deepStrictEqual(said('speedup', 'd2'), [5, 7]);
  const [gain, sec] = said('speedup', 'q1'); near(gain * sec, said('speedup', 'a1')[0], 1e-9); const [first, late] = said('speedup', 'q2'); near(first * late * late, said('speedup', 'a2')[0], 1e-9);
  for (const [f, m, acc] of table('pullharder')) near(f / m, acc, 1e-9);
  const [m, pull, rub, , , , out] = said('pullharder', 'd1'); near((pull - rub) / m, out, 1e-9); const [kg, push] = said('pullharder', 'q1'); near(push / kg, said('pullharder', 'a1')[0], 1e-9);
  assert.strictEqual(said('pullharder', 'q3')[0], said('pullharder', 'a3')[0]);
});

test('motion: the coin on its card', () => {
  const [mu, , , most] = said('inertia', 'd1'), [room, mouth] = said('inertia', 'p1'); near(mu * g, most, 1e-9); assert.deepStrictEqual([room, mouth], [M.ROOM, M.MOUTH]);
  for (const [A, t, cm] of table('inertia')) { near(M.off({ A, mu }), t, 0.005); near(M.carried({ A, mu }), cm, 0.05); assert.strictEqual(M.falls({ A, mu }), cm <= mouth); }
});

test('motion: shots, circles and springs', () => {
  const [v] = said('thrown', 'p1'); for (const [ang, far, t] of table('thrown')) { near(M.range({ v, ang }) / 100, far, 0.05); near(M.flight({ v, ang }), t, 0.05); }
  assert.strictEqual(said('thrown', 'd1')[0], g); near(v * v / g, said('thrown', 'd2').pop(), 1e-9); assert.strictEqual(said('thrown', 'q1')[0] + said('thrown', 'a1')[0], 90);
  const [gram, cm] = said('circles', 'p1'); for (const [speed, pull] of table('circles')) near(gram / 1000 * speed ** 2 / (cm / 100), pull, 1e-9);
  assert.deepStrictEqual(said('circles', 'd1').slice(0, 7), [gram / 1000, 2, cm / 100, 0.1, 4, 0.5, 0.8]);
  const [k] = said('bounce', 'p1'), T = kg => 2 * Math.PI * Math.sqrt(kg / k); for (const [mass, t] of table('bounce')) near(T(mass / 1000), t, 0.005);
  near(M.period({ kind: 'spring', hang: 0, load: 400, own: 0, k }), said('bounce', 'd1').slice(-1)[0], 0.005); near(0.4 / k, said('bounce', 'd1')[5], 1e-9);
  const [n, all] = said('bounce', 'q3'); near(all / n, said('bounce', 'a3')[0], 1e-9); near(Math.sqrt(said('bounce', 'q1')[0]), said('bounce', 'a1')[0], 1e-9);
});

test('forces: balance, sums, friction and slopes', () => {
  const [m1, x1, m2, x2, moment, sum, x] = said('gravitycentre', 'd2').slice(-7); near(m1 * x1 + m2 * x2, moment, 1e-9); near(moment / sum, x, 1e-9); assert.strictEqual(m1 + m2, sum);
  for (const [angle, both] of table('addforces')) near(F.resultant(3, 4, angle), both, 0.05);
  const [pull, tilt, along, up] = said('addforces', 'd2'); near(pull * Math.cos(tilt * RAD), along, 0.5); near(pull * Math.sin(tilt * RAD), up, 1e-9); const [p, q] = said('addforces', 'q3'); near(F.resultant(p, q, 90), said('addforces', 'a3')[0], 1e-9);
  const [W] = said('friction', 'p1'), pulls = table('friction').map(r => r[1]); ['sand', 'wood', 'glass', 'rollers'].forEach((base, i) => near(F.BASES[base] * W, pulls[i], 1e-9));
  const [kg, , , N, mu, , , need] = said('friction', 'd1'); near(kg * g, N, 1e-9); near(mu * N, need, 0.5); const [box, start] = said('friction', 'q1'); near(start / box, said('friction', 'a1')[0], 1e-9);
  const [w] = said('ramps', 'p1'); for (const [angle, f, way] of table('ramps')) { near(F.along({ W: w, angle }), f, 0.05); near(1 / Math.sin(angle * RAD), way, 0.05); }
  near(w * Math.cos(30 * RAD), said('ramps', 'd1').pop(), 0.05); const [m, deg] = said('ramps', 'd2'); near(Math.atan(m) / RAD, deg, 0.5); near(said('ramps', 'q1')[0] * Math.sin(30 * RAD), said('ramps', 'a1')[0], 1e-6);
});

test('forces: weighing', () => {
  const [earth, , moon] = table('weighing').map(r => r[1]); assert.strictEqual(earth, F.G); near(earth / moon, 6, 0.2);
  const [, five, , gg, newton] = said('weighing', 'fact'); near(five * gg, newton, 1e-9);
  const [low, few, high, many, ...sums] = said('weighing', 'd2'), ball = (high - low) / (many - few); assert.deepStrictEqual(sums, [high - low, many - few, ball, low, few * ball, low - few * ball]);
  const [grains, g5] = said('weighing', 'q1'); near(g5 / grains, said('weighing', 'a1')[0], 1e-9);
});
