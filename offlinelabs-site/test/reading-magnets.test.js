// The numbers on the reading pages about magnets, meters and lamps agree with the labs
const test = require('node:test'), assert = require('node:assert'), { lab, said, table, near } = require('./pages.js');

test('magnets: field, pull, force and voltage', () => {
  const M = lab('magnets'), [first, , second] = said('fieldlines', 'd1');                       // 12 mT at 1 cm and 3 mT at 2 cm
  const pole = r => { const m = { set: 'one', north: 'A' }, [px] = M.poles(m)[0]; return M.strength(m, px - r, 0); };   // on the outer side, where the other pole is far
  near(first / second, 4, 1e-9); near(pole(1), first, 0.2); near(pole(2), second, 0.2);
  for (const [N, I, F] of table('electromagnet')) near(M.pull({ core: 'iron', k: 1, N, I }), F, 1e-9);
  const { a1, q1 } = { a1: said('electromagnet', 'a1'), q1: said('electromagnet', 'q1') }; near(a1[0], q1[0] * 4, 1e-9);
  for (const [B, I, L, F] of table('motorforce')) { near(B * I * L, F, 1e-9); near(M.push({ way: 'up', B: 1000 * B, I, L: 100 * L }), 1000 * F / 9.81, 0.01); }
  const [gram, force] = said('motorforce', 'd2'); near(1000 * force / 9.81, gram, 0.03);
  for (const [N, v, U] of table('induction')) near(N * M.EACH * v, U, 1e-9);
  const [, turns] = said('induction', 'q1'); near(said('induction', 'a1')[0], turns * M.EACH, 1e-9);
});

test('magnets: the signs of the rubbed rods', () => {
  const { RODS } = lab('magnets'), { en, cells } = require('./pages.js'), word = c => en('charge', c.slice(1));
  assert.deepStrictEqual(cells('charge').map(r => word(r[2])), [RODS.polythene, RODS.acetate, RODS.glass, RODS.copper].map(q => (q ? (q < 0 ? 'negative' : 'positive') : 'none')));
});

test('meters: old battery, sensors and lamps in a house', () => {
  const T = lab('meters'), [open, inside, amps, volts] = table('oldcell').map(r => r.slice(1));
  ['fresh', 'old'].forEach((cell, i) => {
    near(T.CELLS[cell].emf, open[i], 1e-9); near(T.CELLS[cell].r, inside[i], 1e-9);
    near(open[i] / (inside[i] + 2.6), amps[i], 0.005); near(open[i] - amps[i] * inside[i], volts[i], 1e-9);   // a lamp of 2.6 ohms
  });
  const [E, r, I] = said('oldcell', 'q1'); near(E - I * r, said('oldcell', 'a1')[0], 1e-9); const [U, R, most] = said('oldcell', 'd2'); near(U / R, most, 1e-9);
  // candela ÷ metres² = lux; the lab takes the distance in cm
  for (const [, lux, kilo] of table('sensors')) near(T.ldr({ lamp: 'dim', d: 100 / Math.sqrt(lux) }), kilo, 0.2);
  const [k0, t0, k25, t25, k50, t50] = said('sensors', 'p2'); [[k0, t0], [k25, t25], [k50, t50]].forEach(([k, t]) => near(T.thermistor(t), k, 0.5));
  const [step, share] = said('sensors', 'd2'); near(100 * (T.coil({ bath: step }) / T.coil({ bath: 0 }) - 1), share, 0.3);
  const [mains, lamps, each] = said('houselamps', 'p1'); near(mains / lamps, each, 0.5); assert.strictEqual(mains, T.MAINS);
  const [u, w1, i1, w2, i2] = said('houselamps', 'p2'); near(w1 / u, i1, 0.005); near(w2 / u, i2, 0.05);
  const [w, v, one, three] = said('houselamps', 'd1'); near(v * v / w, one, 1); near(one / 3, three, 1e-9);
  const [watt, volt] = said('houselamps', 'q1'); near(watt / volt, said('houselamps', 'a1')[0], 1e-9);
});

test('light: photons and the inverse square law', () => {
  const P = lab('photo'), rows = table('lightmetal'), [zinc] = said('lightmetal', 'p1');
  for (const [, nm, eV] of rows) near(P.energy(nm), eV, 0.05);
  assert.strictEqual(zinc, P.METAL.zinc); assert.deepStrictEqual(rows.map(r => r[2] > zinc), [false, false, false, true]);
  const [, top, held, left] = said('lightmetal', 'd2'); near(top - held, left, 1e-9); assert.strictEqual(top, rows[3][2]);
  assert.strictEqual(said('lightmetal', 'q1')[0], P.CATHODE.caesium); assert.ok(rows[0][2] < P.CATHODE.caesium && rows[1][2] > P.CATHODE.caesium);
  for (const [d, squares, part] of table('farlamp')) { assert.strictEqual(d * d, squares); near(100 / squares, part, 0.5); }
  const [cd, lux1, d1, lux2, d2] = said('farlamp', 'd1'); near(cd / d1 ** 2, lux1, 1e-9); near(cd / d2 ** 2, lux2, 1e-9);
  const [near1, lux, far] = said('farlamp', 'q1'); near(lux * near1 / far ** 2, said('farlamp', 'a1')[0], 1e-9);
});
