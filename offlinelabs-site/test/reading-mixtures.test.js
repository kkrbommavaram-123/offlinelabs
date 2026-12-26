// The numbers and statements on the reading pages about mixtures, solubility, crystals and catalysts agree with the labs
const test = require('node:test'), assert = require('node:assert'), { lab, en, nums, said, cells, near } = require('./pages.js');
const M = lab('mixtures'), P = lab('plan'), X = lab('crystals'), C = lab('catalyst'), one = x => nums(x)[0], plain = s => s.replace(/\u00a0/g, ' '), whole = (id, key) => nums(plain(en(id, key)).replace(/(\d) (?=\d{3}\b)/g, '$1'));
const cell = (id, c) => (c[0] === '=' ? en(id, c.slice(1)) : c);

test('solution, colloid, suspension', () => {
  const jar = { salt: 'solution', milk: 'colloid', soil: 'suspension' }; cells('colloids').forEach((r, i) => { const [s, type] = Object.entries(jar)[i], [name, sight] = r.map(c => cell('colloids', c)); assert.ok(name.startsWith(s) && name.endsWith(type) && M.TYPE[s] === type);
    assert.strictEqual(sight.startsWith('a bright beam'), M.see(s, 'beam').includes('beam.path')); assert.strictEqual(sight.includes('a solid stays'), M.see(s, 'filter').includes('paper.solid')); });
  assert.ok(M.see('starch', 'look').includes('clear')); assert.deepStrictEqual([M.sol({ what: 'iron', water: 'boil', look: 'see' })[0], M.sol({ what: 'ready', sol: 'ironSol', look: 'drops' })[0], M.sol({ what: 'ready', sol: 'starchSol', look: 'drops' })[0]], ['red', 'flakes', 'none']); assert.strictEqual(M.equation({ kind: 'sol', what: 'iron', water: 'boil' }), plain(en('colloids', 'd1')).match(/FeCl₃.*?3HCl/)[0]);
  const [cm, face, nm, cut, more, cm2, m2] = whole('colloids', 'd2'); assert.strictEqual(6 * cm * cm, face); assert.strictEqual(cm * 1e7 / nm, cut); assert.deepStrictEqual([more, cm2, m2], [cut, face * cut, face * cut / 1e4]);
});

test('separating mixtures', () => {
  const how = { 'separating funnel': 'funnel', 'gentle heat under a cold funnel': 'sublime', 'shake with hexane': 'extract', 'filter paper': 'filter' };
  ['oilWater', 'amSalt', 'iodineWater', 'chalkWater'].forEach((m, i) => assert.strictEqual(M.BEST[m][0], how[cell('separating', cells('separating')[i][1])]));
  const [k, a, b, , five, pct, half, , three, , nine, left] = said('separating', 'd2'); near(100 / (1 + k * b / a), pct, 1e-9); assert.strictEqual(five, 1 + k); assert.strictEqual(three, 1 + k * half / a); assert.strictEqual(nine, three ** 2); near(100 / nine, left, 0.5);
});

test('emulsions', () => {
  ['nothing', 'sugar', 'soap', 'eggYolk'].forEach((agent, i) => near(M.apart({ oil: 'mustard', agent, speed: 1 }), one(cell('emulsions', cells('emulsions')[i][1])), 1e-9)); assert.ok(!M.holds('sugar') && M.holds('soap') && M.holds('eggYolk'));
  const [mL, area, r, three, r2, all, m2] = whole('emulsions', 'd1'); near(Math.cbrt(36 * Math.PI * mL ** 2), area, 0.05); assert.deepStrictEqual([three, r2], [3, r]); near(three / r, all, 1e-6); near(all / 1e4, m2, 1e-9);
});

test('solubility', () => {
  const S = P.SOLUBLE; ['chloride', 'ammonium', 'nitrate'].forEach((s, i) => { const [, cool, warm] = cells('solubility')[i]; assert.deepStrictEqual([one(cool), one(warm)], [S[s][20], S[s][60]]); });
  const [t, all, dry, , , water, , , , sol] = said('solubility', 'd1'); near(all - dry, water, 1e-9); near(dry / water * 100, sol, 0.05); assert.strictEqual(sol, S.chloride[t]);
  const n = S.nitrate, k = S.chloride, x = said('solubility', 'd2'); for (const v of [n[60], n[20], 78.4, 71, 11.6, k[60], 25]) assert.ok(x.includes(v), v); near(n[60] - n[20], 78.4, 1e-9); near(100 * 78.4 / n[60], 71, 0.5); near(k[60] - k[20], 11.6, 1e-9); near(100 * 11.6 / k[60], 25, 0.5);
  assert.ok(said('solubility', 'q1')[0] < k[20]); assert.strictEqual(said('solubility', 'a1')[0], k[20]);
});

test('making salts', () => {
  const how = { y1: 'excess', y2: 'titrate', y3: 'mix' }; ['copperSulfate', 'sodiumChloride', 'potassiumNitrate', 'silverChloride'].forEach((s, i) => assert.strictEqual(X.best(s), how[cells('makesalts')[i][1].slice(1)]));
  const d1 = plain(en('makesalts', 'd1')); for (const [s, m] of [['copperSulfate', 'excess'], ['potassiumNitrate', 'titrate'], ['silverChloride', 'mix']]) assert.ok(d1.includes(X.WAY[s][1][m][1]), s); assert.strictEqual(X.WAY.leadSulfate[1].excess[0], 'stops');
  const [mL, c, mol, , Mo, need, take, Mc, , , most, got] = said('makesalts', 'd2'); near(mL / 1000 * c, mol, 1e-9); near(Mo, X.M.CuO, 0.06); near(mol * Mo, need, 0.005); assert.ok(take > need); assert.strictEqual(Mc, X.M.vitriol); near(X.value({ kind: 'excess', step: 'weigh', powder: take, c, y: 100 }), most, 0.006); near(100 * got / most, said('makesalts', 'd2').pop(), 0.5);
});

test('pure crystals', () => {
  const pure = 72, all = 5 * pure / 100, b = volume => X.back({ sample: 'benzoic', pure, volume, cool: 'ice' }); assert.strictEqual(said('purify', 'p1')[0], all); for (const [v, g] of cells('purify').map(r => r.map(one))) near(b(v), g, 0.006); assert.strictEqual(X.volumeFor('benzoic', pure), 70); assert.ok(b(70) > b(60) && b(70) > b(80));
  const s = X.IMPURE.benzoic.s, [, hot, ice, , , h, , need, w, i, , rest, best, a, pct] = said('purify', 'd1'); near(s.hot, hot, 0.005); assert.deepStrictEqual([ice, h, w, i, a], [s.ice, hot, need, ice, all]); near(all / hot * 100, need, 0.5); near(need * ice / 100, rest, 0.005); near(all - rest, best, 1e-9); near(100 * best / all, pct, 0.5); assert.ok(said('purify', 'd2')[0] < rest);
});

test('melting points', () => {
  assert.deepStrictEqual(cells('meltpoint').map(r => nums(cell('meltpoint', r[1])).slice(0, 2)), [X.range('benzoic', 'clean'), X.range('benzoic', 'crude', 10), X.range('benzoic', 'cinnamic')]); assert.deepStrictEqual(said('meltpoint', 'q1'), X.range('benzoic', 'crude', 10));
  assert.match(en('meltpoint', 'p1'), /Only 109\s°C is a value that we chose/);   // the lab's own setting: see range() and NOTES.md
  const [T0, H] = X.MELT.benzoic, fall = x => 8.314 * (T0 + 273) ** 2 * x / (H * 1000); near(fall(0.02), said('meltpoint', 'fact')[1], 0.06); const x = whole('meltpoint', 'd1'); for (const v of [T0 + 273, H * 1000, 5, 0.05, 3.6]) assert.ok(x.includes(v), v); near(fall(0.05), 3.6, 0.05);
  assert.deepStrictEqual([X.MELT.urea[0], X.MELT.cinnamic[0]], [133, 133]); assert.ok(en('meltpoint', 'q3').includes('133')); assert.ok(X.range('urea', 'cinnamic')[0] < 133);
});

test('iodine clock', () => {
  assert.match(en('clocks', 'p1'), /^The liquids are at 25\s°C\./);   // the table holds at this temperature only
  for (const [v, t] of cells('clocks').map(r => r.map(one))) near(C.blueTime({ c: C.BLUE.stock, v, t: 25 }), t, 0.5);
  const [thio, used, t, , , rate] = said('clocks', 'd2').filter((x, i, a) => x >= 0.0000001 && !(i === 1 && x === 1)); assert.strictEqual(thio, C.BLUE.thio); assert.strictEqual(used, thio / 2); near(C.blueTime({ c: 0.1, v: 10, t: 25 }), t, 0.5); near(used / t, rate, 0.0000005); near(C.blueTime({ c: 0.1, v: 10, t: 35 }) / C.blueTime({ c: 0.1, v: 10, t: 25 }), 0.5, 0.05);
});

test('catalysts', () => {
  const k = { good: 0.03, poor: 0.002, inert: 0 }; ['good', 'poor', 'inert'].forEach((p, i) => { near(C.oxygen({ k: k[p], top: 80 }, 60), one(cells('catalysts')[i][1]), 0.5); }); for (const p of ['good', 'poor']) near(C.oxygen({ k: k[p], top: 80 }, 3600), said('catalysts', 'p1')[1], 0.5); assert.deepStrictEqual(said('catalysts', 'p1').slice(-2), [C.GRAMS, C.GRAMS]);
  const [E, T, E2, R, T2, q] = whole('catalysts', 'd1'); assert.deepStrictEqual([E2, T2], [E, T]); near(E / R / T, q, 0.005); near(Math.exp(q), 3200, 50); const x = whole('catalysts', 'd2'); near(0.0067 / 2, 0.00335, 1e-9); near(0.00335 * 24000, 80, 0.5); for (const v of [0.0067, 0.00335, 24000, 80]) assert.ok(x.includes(v), v);
});
