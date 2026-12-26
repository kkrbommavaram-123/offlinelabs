// The numbers on the reading pages about pressure, density and stretching agree with the labs
const test = require('node:test'), assert = require('node:assert'), { lab, en, nums, said, table, near } = require('./pages.js');
const P = lab('pressure'), D = lab('density'), S = lab('stretch'), g = P.G, AIR = 101325;
const big = (id, key) => nums(en(id, key).replace(/(\d) (?=\d{3}(?!\d))/g, '$1'));      // "98 000" is one number

test('pressure: under water', () => {
  for (const [m, kPa] of table('deepwater')) near(P.push(P.WATER, m * 100) / 1000, kPa, 1e-9);
  const [depth, rho, grav, d2, pa] = big('deepwater', 'd1'); assert.deepStrictEqual([rho, grav, d2], [P.WATER, g, depth]); near(rho * grav * depth, pa, 1e-6);
  const [air, at, water, air2, sum] = said('deepwater', 'd2'); near(air, AIR / 1000, 0.5); assert.strictEqual(at, depth); near(water, pa / 1000, 1e-9); assert.strictEqual(air, air2); near(water + air, sum, 1e-9);
  const [five] = said('deepwater', 'q1'), [kPa, a, b, c] = said('deepwater', 'a1'); near(five * g, kPa, 1e-9); assert.deepStrictEqual([a, b, c], [five, g, kPa]);
});

test('pressure: two liquids and the air', () => {
  const oil = P.LIQUIDS.oil / P.WATER; for (const [o, w] of table('twoliquids')) near(o * oil, w, 1e-9);
  assert.deepStrictEqual(said('twoliquids', 'p1'), [9.2, 10, oil, oil]); assert.deepStrictEqual(said('twoliquids', 'd1').slice(-2), [P.WATER, P.LIQUIDS.oil]);
  const [col, sink, rise, water] = said('twoliquids', 'd2'), s = P.columns({ V: col, bore: 1, rho: P.LIQUIDS.oil, z: 0 }); near(-s.A, sink, 1e-9); near(s.W, rise, 1e-9); near(sink + rise, water, 1e-9);
  const [k, w] = said('twoliquids', 'q1'); near(w / k, P.LIQUIDS.paraffin / P.WATER, 1e-9); near(said('twoliquids', 'a1')[0], w / k, 1e-9);
  const top = rho => AIR / (rho * g); [P.LIQUIDS.oil, P.WATER, P.LIQUIDS.salt, 13600].forEach((rho, i) => { const h = table('airpush')[i][1]; near(top(rho), h, h < 1 ? 0.005 : 0.05); });
  near(top(P.WATER), said('airpush', 'p2')[0], 0.05); assert.strictEqual(said('airpush', 'a3')[0], said('airpush', 'p2')[0]); assert.ok(said('airpush', 'q3')[0] > top(P.WATER));
  const [kPa, pa, rho, grav, h, hg] = big('airpush', 'd1'); assert.strictEqual(kPa * 1000, pa); near(pa / rho / grav, h, 0.05); assert.strictEqual(hg * 1000, 13600);
  const [w1, w2, , , r] = said('airpush', 'd2'); near(w1 / w2, r, 1e-9); near(r, P.LIQUIDS.salt / P.WATER, 1e-9);
});

test('pressure: jets and the narrow pipe', () => {
  const [H] = said('jets', 'h1'); for (const [d, v, x] of table('jets')) { near(P.jet({ d }), v, 0.05); near(P.lands({ d, H, up: 0 }), x, 0.5); }
  const far = d => P.lands({ d, H, up: 0 }), best = up => { let b = 0; for (let d = 1; d <= H; d++) if (P.lands({ d, H, up }) > P.lands({ d: b, H, up })) b = d; return b; };
  assert.strictEqual(best(0), H / 2); assert.strictEqual(best(H), H);                              // the lowest hole wins only when the can stands high
  near(far(5), far(35), 1e-9); near(P.jet({ d: 20 }) / P.jet({ d: 5 }), 2, 1e-9);
  const [cm, two, grav, m, v] = said('jets', 'd1').slice(-5); assert.deepStrictEqual([two, grav, m], [2, g, cm / 100]); near(Math.sqrt(two * grav * m), v, 0.05);
  const [Q] = said('fastwater', 'h1'); for (const [mm, v1, cm1] of table('fastwater')) { near(P.speed(Q, mm), v1, 0.005); near(100 * P.speed(Q, mm) ** 2 / 2 / g, cm1, 0.05); }
  const [slow, fast, rho2, sq, sq2, dp, col] = said('fastwater', 'd1'); near(fast ** 2, sq, 1e-9); near(slow ** 2, sq2, 1e-9); assert.strictEqual(rho2, 1000); near(rho2 * (sq - sq2) / 2, dp, 1e-9); near(dp / P.PA, col, 0.5);
});

test('density: oil on water, and five drops of a ball', () => {
  const L = D.LIQUID; assert.deepStrictEqual(table('oilwater').map(r => r[1]), [L.alcohol, L.oil, L.water, L.brine, L.glycerine]);
  const [m1, v1, m2, v2, dm, dv, rho] = said('oilwater', 'd1'); assert.deepStrictEqual([dm, dv, rho], [m2 - m1, v2 - v1, L.oil]); near(dm / dv, rho, 1e-9);
  assert.strictEqual(said('oilwater', 'a1')[0], said('oilwater', 'q1')[0] * L.oil); const [V, m] = said('oilwater', 'q3'); near(m / V, L.glycerine, 1e-9);
  const tops = table('errorbars').map(r => r[1]), mean = D.mean(tops), half = D.half(tops); const [sum, n, a, all, h, a2, h2] = said('errorbars', 'p1');
  assert.deepStrictEqual([sum, n, a, all, h, a2, h2], [tops.reduce((x, y) => x + y), tops.length, mean, D.spread(tops), half, mean, half]);
  const [b, db, lo, hi, lo2, hi2, c, dc] = said('errorbars', 'p2'); assert.deepStrictEqual([lo, hi, lo2, hi2], [mean - half, mean + half, b - db, b + db]); assert.ok(lo2 <= hi && lo <= hi2 && c - dc > hi);
  const [up, low, k, dk] = said('errorbars', 'd1'); near((up + low) / 2, k, 1e-9); near((up - low) / 2, dk, 1e-9);
  const t = said('errorbars', 'q1'), [tm, th] = said('errorbars', 'a1'); assert.deepStrictEqual([tm, th], [D.mean(t), D.half(t)]);
  const [label, v, dv2] = said('errorbars', 'q2'); assert.ok(label > v + dv2); assert.deepStrictEqual(said('errorbars', 'a2').map(x => Math.round(x * 100)), [52, 58]);
});

test('stretch: wires, rules and beams', () => {
  const [Lm, kg] = said('stretchy', 'h1'); [['steel', 1], ['steel', .5], ['copper', .5], ['aluminium', .5]].forEach(([metal, d], i) => { const [, dd, mm] = table('stretchy')[i]; assert.strictEqual(dd, d); near(S.stretch({ M: kg, L: Lm, d, Y: S.METAL[metal] }), mm, 0.005); }); near(table('stretchy')[1][2] / table('stretchy')[0][2], 4, 1e-9);                    // half as thick: exactly four times as far, also in the table
  const w = { M: kg, L: Lm, d: .5, Y: S.METAL.steel }, [stress, dl, len, strain, , , MPa, GPa] = big('stretchy', 'd1'); near(S.stress(w), stress, 0.5); near(dl / len, strain, 1e-9); near(stress / strain, MPa, 1e-6); assert.strictEqual(MPa / 1000, GPa); assert.strictEqual(GPa, S.METAL.steel);
  const [mm, k1, k2] = said('stretchy', 'q3'); near(mm / k1 * k2, said('stretchy', 'a3')[0], 1e-9);
  const [b, d] = said('bending', 'p1'), [load] = said('bending', 'h1'), rule = { kind: 'end', M: load, b, d, Y: S.RULE.wood.Y, lie: 'flat' }; for (const [L, sink] of table('bending')) near(10 * S.sag({ ...rule, L }), sink, sink < 1 ? 0.005 : sink < 20 ? 0.05 : 0.5); near(table('bending')[2][1] / table('bending')[0][1], 27, 0.1);
  near(S.sag({ ...rule, L: 60 }) / S.sag({ ...rule, L: 20 }), 27, 1e-9); near(S.sag({ ...rule, L: 40 }) / S.sag({ ...rule, L: 20 }), 8, 1e-9);
  const beam = { kind: 'middle', M: 10000, L: 200, b: 40, Y: S.RULE.wood.Y, lie: 'flat' }; for (const [cm, sink] of table('beams')) near(10 * S.sag({ ...beam, d: cm * 10 }), sink, sink < 1 ? 0.005 : sink < 10 ? 0.05 : 0.5);
  assert.deepStrictEqual(said('beams', 'h1'), [2, 10]); near(10 * S.sag({ ...beam, d: 40 }), 7, 0.05); near(S.sag({ ...beam, b: 80, d: 40, lie: 'flat' }) / S.sag({ ...beam, b: 80, d: 40, lie: 'edge' }), 4, 1e-9);
  near(S.sag({ ...beam, b: 80, d: 40 }) * 2, S.sag({ ...beam, d: 40 }), 1e-9); near(S.sag({ ...beam, d: 80 }) * 8, S.sag({ ...beam, d: 40 }), 1e-9);
});
