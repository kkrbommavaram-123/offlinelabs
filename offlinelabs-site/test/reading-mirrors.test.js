// The numbers on the reading pages about mirrors, lenses, callipers and oil on water agree with the labs
const test = require('node:test'), assert = require('node:assert'), { lab, nums, en, cells, table, near } = require('./pages.js');
const whole = s => nums(s.replace(/(\d) (?=\d{3}(?!\d))/g, '$1')), said = (id, key) => whole(en(id, key));   // "225 000" is one number
const M = lab('mirrors'), C = lab('callipers'), RAD = Math.PI / 180;

test('mirrors: distances, angles and trapped light', () => {
  for (const [a, b, c] of table('mirrorimage')) { assert.strictEqual(a, b); assert.strictEqual(a + b, c); }
  near(said('mirrorimage', 'a1')[0], 2 * said('mirrorimage', 'q1')[0], 1e-9); near(said('mirrorimage', 'a3')[0], 2 * said('mirrorimage', 'q3')[0], 1e-9);
  const [turn, twice] = said('mirrorimage', 'd2'); assert.strictEqual(twice, 2 * turn);
  for (const [, n, c] of table('trappedlight')) near(M.critical(n), c, 0.5);
  const water = table('trappedlight')[0], window = table('trappedlight')[1], gem = table('trappedlight')[3];
  const [, top, n, share, angle] = said('trappedlight', 'd1').slice(-5); assert.deepStrictEqual([n, angle], [window[1], window[2]]); near(top / n, share, 0.005);
  const [i] = said('trappedlight', 'q1'); assert.ok(i > window[2] && said('trappedlight', 'a1')[1] === window[2]);
  assert.strictEqual(said('trappedlight', 'a2')[0], gem[2]); assert.strictEqual(said('trappedlight', 'a3')[0], water[2]);
});

test('mirrors: a pool looks less deep', () => {
  const [n] = said('deeppool', 'p1'); for (const [real, seen] of table('deeppool')) near(real / n, seen, 0.01);
  const [slow, fast, c, v, q] = said('deeppool', 'd1'); assert.deepStrictEqual([slow, fast], [v, c]); near(c / v, q, 0.005); assert.strictEqual(q, n);
  const [glass, block, up] = said('deeppool', 'd2').slice(2); near(M.raised({ k: 1, t: block, n: glass }), up, 1e-9); near(1 - 1 / glass, 1 / 3, 1e-9);
  near(said('deeppool', 'q1')[0] / n, said('deeppool', 'a1')[0], 0.005);
});

test('mirrors: two lenses and a slit', () => {
  const sign = c => (c.includes('−') ? -1 : 1) * nums(c)[0];
  for (const row of cells('twolenses')) { const [a, b, sum, cm] = row.map(sign); assert.strictEqual(a + b, sum); near(100 / sum, cm, 1e-9); near(M.join(100 / a, 100 / b), cm, 1e-9); }
  const [f, D] = said('twolenses', 'p1').slice(-2); near(1 / f, D, 1e-9); near(M.join(20, 30), said('twolenses', 'd1').pop(), 1e-9);
  near(1 / said('twolenses', 'q1')[0], said('twolenses', 'a1')[0], 1e-9); const [p, q] = said('twolenses', 'q3'); near(1 / (p - q), said('twolenses', 'a3')[0], 1e-9);
  const [far, nm, mm] = said('spreadlight', 'p1'); near(nm / 1e6, mm, 1e-12);
  for (const [a, w] of table('spreadlight')) near(2 * M.spreads({ nm, D: far, a }), w, 1e-9);
});

test('callipers and the screw gauge', () => {
  for (const [main, line, length] of table('vernier')) near(main + line / 10, length, 1e-9);
  near(1 - 9 / 10, 0.1, 1e-9); near(1 - 49 / 50, 0.02, 1e-9); assert.deepStrictEqual(said('vernier', 'd1'), [1, 0.9, 0.1, 50, 49, 1, 0.98, 0.02]);
  const [m, , k] = said('vernier', 'q1'); near(m + k / 10, said('vernier', 'a1')[0], 1e-9); const [zero, shown] = said('vernier', 'q2'); near(shown - zero, said('vernier', 'a2')[0], 1e-9);
  for (const [, mm, lines] of table('thinthings')) near(mm * 100, lines, 1e-9);
  const [sheets, pile, one] = said('thinthings', 'p2'); near(pile / sheets, one, 1e-9); assert.deepStrictEqual(said('thinthings', 'd1'), [1, 100, 0.01, 0.5, 50, 0.01]);
  near(said('thinthings', 'q1')[0] + said('thinthings', 'q1')[1] / 100, said('thinthings', 'a1')[0], 1e-9); const [many, high] = said('thinthings', 'q2'); near(high / many, said('thinthings', 'a2')[0], 1e-9);
  const [closed, wire] = said('thinthings', 'q3'); near(wire - closed, said('thinthings', 'a3')[0], 1e-9);
});

test('a curved glass and a molecule', () => {
  const [side] = said('curvedglass', 'p1'); for (const [h, R] of table('curvedglass')) near(C.radius(h, side), R, 0.25);
  near(C.radius(2, 6), said('curvedglass', 'd1').pop(), 1e-9); near(C.rise(30.1, 6), 2, 1e-3);
  const [d, volume, wide, area, thick] = cells('molecule').map(r => whole(r[1])[0]);
  near(C.drop(d), volume, 0.0005); near(C.patch(wide / 10), area, 20); near(C.film(d, wide / 10), 1e6 * thick, 0.1); assert.strictEqual(said('molecule', 'p1')[1], 1e6 * thick);
  const hair = table('thinthings')[2][1]; assert.ok(hair / thick > said('molecule', 'p1')[2]); near(1.02 ** 3, 1.06, 0.002);
  const [, water, mL, , film] = said('molecule', 'd2'); near(1000 * mL / (water * 1e6) * 1e6, film, 1e-9);   // 1 mL is 1000 mm³, 1 m² is a million mm²
});
