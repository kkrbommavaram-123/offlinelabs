// The numbers on the reading pages about waves and electronics agree with the labs
const test = require('node:test'), assert = require('node:assert'), { lab, en, nums, said, table, near, cells } = require('./pages.js');
const W = lab('waves'), E = lab('electronics'), root = Math.sqrt;
const big = (id, key) => nums(en(id, key).replace(/(\d) (?=\d{3}(?!\d))/g, '$1'));      // "100 000" is one number

test('waves: a pulse on a slinky', () => {
  for (const [m, t, v] of table('pulses')) near(W.pulse({ L: m * 100, trip: t }), v, 1e-9);
  const [T, mu, T2, mu2, ratio, v] = said('pulses', 'd1'); assert.deepStrictEqual([T2, mu2, ratio], [T, mu, 400]); near(T / mu, ratio, 1e-9); near(root(ratio), v, 1e-9);
  near(W.along({ M: T / W.G, mu: mu * 1000 }), v, 1e-9);
  assert.strictEqual(W.place({ trip: 1, end: 'held' }, 1.5).side, -1); assert.strictEqual(W.place({ trip: 1, end: 'loose' }, 1.5).side, 1);      // a held end turns the pulse over, a loose one does not
  const [m, s] = said('pulses', 'q1'); assert.deepStrictEqual(said('pulses', 'a1'), [m / s, m, s, m / s]); assert.strictEqual(said('pulses', 'a2')[0], 2 * said('pulses', 'q2')[0]);
});

test('waves: a wire and loops on a string', () => {
  const rows = table('twang'); for (const [cm, hz] of rows) near(cm * hz, rows[0][0] * rows[0][1], 30); near(rows[3][1] / rows[0][1], rows[0][0] / rows[3][0], 1e-9);
  const wire = { kind: 'wire', M: 9, mu: 1, P: 60 }; for (const [cm, hz] of rows) near(W.note({ ...wire, P: cm }, 1) / W.note(wire, 1), hz / rows[0][1], 0.002);
  near(W.note({ ...wire, M: 18 }, 1) / W.note(wire, 1), said('twang', 'fact')[0], 0.005); near(W.note({ ...wire, M: 36 }, 1) / W.note(wire, 1), 2, 1e-9); near(W.note({ ...wire, M: 81 }, 1) / W.note(wire, 1), said('twang', 'a2')[0], 1e-9);
  const [, T, mu, L, , , v, , , f] = said('twang', 'd1'); near(root(T / mu), v, 1e-9); near(v / 2 / L, f, 1e-9); near(W.note({ kind: 'wire', M: T / W.G, mu: mu * 1000, P: L * 100 }, 1), f, 1e-9);
  const [cm, hz, half] = said('twang', 'q1'); near(cm * hz / half, said('twang', 'a1')[0], 1e-9);
  const [Lm] = said('standing', 'h1'), [, vs, Ls, n, , , f3] = said('standing', 'd1'); assert.strictEqual(Ls, Lm); assert.strictEqual(n, 3); near(n * vs / 2 / Ls, f3, 1e-9);
  const s = { kind: 'loops', L: Lm * 100, M: vs * vs * 0.001 / W.G, mu: 1 }; for (const [k, f, one] of table('standing')) { near(W.note(s, k), f, 1e-9); near(200 / k, one, 0.5); near(W.loops({ ...s, f }), k, 1e-9); assert.ok(W.strength({ ...s, f }) > 0.99); }
  near(W.note({ ...s, M: 4 * s.M }, 1), 2 * W.note(s, 1), 1e-9); assert.ok(W.strength({ ...s, f: 60 }) < 0.1);
  assert.strictEqual(said('standing', 'a1')[0], 4 * said('standing', 'q1')[0]); const [len, k] = said('standing', 'q2'); assert.strictEqual(said('standing', 'a2')[0], 2 * len / k); assert.strictEqual(said('standing', 'a3')[0], said('standing', 'q3')[0] + 1);
});

test('waves: ripples in shallow water and behind a gap', () => {
  for (const [mm, v, one] of table('ripples')) { near(W.ripple(mm, 10), v, 0.051); near(W.wave(mm, 10), one, 0.0051); }
  const [h, h2, v1, v2, r, i, , r2, s, angle] = said('ripples', 'd1'); assert.deepStrictEqual([h, h2], [10, 2]); assert.strictEqual(r2, r); near(W.ripple(h, 10), v1, 0.05); near(W.ripple(h2, 10), v2, 0.05);
  near(v1 / v2, r, 0.005); assert.strictEqual(i, 45); near(W.bend({ h, h2, f: 10, i }), angle, 0.5); near(W.sin(i) / r, s, 0.0005);
  const [n, cm] = said('ripples', 'q1'); assert.strictEqual(said('ripples', 'a1')[0], n * cm); assert.strictEqual(said('ripples', 'a2')[0], n * said('ripples', 'q2')[0]);
  for (const row of cells('corners').slice(1)) { const waves = nums(en('corners', row[0].slice(1)))[0], angle = nums(row[1])[0], one = W.wave(5, 10); near(W.quiet({ h: 5, f: 10, a: waves * one }), angle, 0.55); }
  assert.strictEqual(W.quiet({ h: 5, f: 10, a: W.wave(5, 10) }), null); assert.strictEqual(en('corners', 'y1'), 'none');
  const [a2, l2, , , half, deg] = said('corners', 'd1'); near(l2 / a2, half, 1e-9); near(W.asin(half), deg, 1e-9); const [gap, one] = said('corners', 'q1'); near(W.asin(one / gap), said('corners', 'a1')[0], 1e-9);
});

test('waves: sound and its echo', () => {
  for (const [c, v] of table('echoes')) near(W.sound(c), v, 0.5);
  const [s, km] = said('echoes', 'p1'); near(1000 * km / W.sound(20), s, 0.1);
  const [, m, claps, t, , , one, , , , v] = said('echoes', 'd1'); near(t / claps, one, 1e-9); near(2 * m / one, v, 1e-9);
  const [ear, way, wall, v0, , k, c, v20] = said('echoes', 'd2'); near(ear * v, way, 1e-9); assert.strictEqual(wall, way / 2); near(v0 * root(1 + c / k), v20, 0.5); near(W.sound(c), v20, 0.5);
  for (const [t, v] of table('echoes')) assert.strictEqual(Math.round(v0 * root(1 + t / k)), v);      // the formula on the page gives every row of its table
  const [t2, u] = said('echoes', 'q1'); assert.strictEqual(said('echoes', 'a1')[0], t2 * u / 2); const [sea, t3] = said('echoes', 'q3'); near(sea * t3 / 2, said('echoes', 'a3')[0], 1e-9);
  assert.strictEqual(said('echoes', 'a2')[0], said('echoes', 'q2')[0] / said('echoes', 'p1')[2]);
});

test('electronics: transistor and gates', () => {
  const [, , gain] = said('transistor', 'p1'); for (const [ib, ic] of table('transistor')) near(gain * ib / 1000, ic, 1e-9);
  const [ic, ib, b, c1, c2, sum, , b2, b3, alpha] = said('transistor', 'd1'); near(ic / ib, b, 1e-9); near(c1 + c2, sum, 1e-9); assert.deepStrictEqual([b2, b3], [b, b + 1]); near(b / (b + 1), alpha, 0.0005);
  const [g, uA] = said('transistor', 'q1'); assert.strictEqual(said('transistor', 'a1')[0], g * uA / 1000); const [mA, small] = said('transistor', 'q3'); near(mA / small, said('transistor', 'a3')[0], 1e-9);
  const [head, ...rows] = [['A', 'B', 'AND', 'OR', 'NAND'], ...cells('logic')]; assert.strictEqual(rows.length, 4);
  for (const row of rows) head.slice(2).forEach((name, i) => assert.strictEqual(E.logic({ gate: name.toLowerCase(), A: +row[0], B: +row[1] }), +row[i + 2]));
  for (const [A, B] of [[0, 0], [0, 1], [1, 0], [1, 1]]) { assert.strictEqual(E.logic({ gate: 'nand', A, B }), E.logic({ gate: 'no', A, B })); assert.strictEqual(E.logic({ gate: 'nor', A, B }), E.logic({ gate: 'nn', A, B })); assert.strictEqual(A + B, 2 * E.logic({ gate: 'and', A, B }) + E.logic({ gate: 'xor', A, B })); }
  assert.strictEqual(parseInt('101', 2), 5);
});

test('electronics: rectifier and capacitor', () => {
  const [top] = said('rectifier', 'h1'), [[, one, h1], [, two, h2]] = cells('rectifier').map(r => r.map(c => nums(c)[0])); near(E.peak({ top, way: 'half' }), h1, 1e-9); near(E.peak({ top, way: 'full' }), h2, 1e-9);
  assert.deepStrictEqual([1000 / 50 / E.period({ f: 50, way: 'half' }), 1000 / 50 / E.period({ f: 50, way: 'full' })], [one, two]); assert.strictEqual(said('rectifier', 'p1')[0], E.DROP);
  const [, , V, peak] = said('rectifier', 'd1'); near(V * Math.SQRT2, peak, 0.5); const [I, f, C] = said('rectifier', 'd2'); near(I / f / C, said('rectifier', 'd2').slice(-1)[0], 1e-9);
  near(E.peak({ top: said('rectifier', 'q2')[0], way: 'full' }), said('rectifier', 'a2')[0], 1e-9); assert.strictEqual(said('rectifier', 'a1')[0], 2 * said('rectifier', 'q1')[0]);
  const [R, F, tau, left, full] = big('capacitor', 'd1'), s = { R: R / 1000, C: F * 1e6, V0: table('capacitor')[0][1] }; near(E.tau(s), tau, 1e-9); near(100 * E.volts({ ...s, V0: 1 }, tau), left, 0.5); near(100 * E.volts({ ...s, V0: 1, way: 'charge' }, tau), full, 0.5);
  for (const [t, v] of table('capacitor')) near(E.volts(s, t), v, 0.05); assert.deepStrictEqual(said('capacitor', 'p1'), [left, tau]);
  const [, , hz, F2, U, A] = big('capacitor', 'd2'); near(E.flow({ f: hz, C: F2 * 1e6, V: U }) / 1000, A, 0.005);
  const [V0, t1, t2] = said('capacitor', 'q1'); assert.strictEqual(said('capacitor', 'a1')[0], V0 / 2 ** (t2 / t1));
});
