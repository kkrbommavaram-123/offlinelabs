// The numbers on the reading pages about titrations, making gases, pH, rust and types of reaction agree with the labs
const test = require('node:test'), assert = require('node:assert'), { lab, en, nums, said, cells, near } = require('./pages.js');
const P = lab('problems'), G = lab('gases'), T = lab('metals'), one = x => nums(x)[0];
const whole = s => nums(s.replace(/(\d) (?=\d{3}\b)/g, '$1'));      // "24 000" is one number here

test('how many hydrogens an acid gives', () => {
  const acids = ['ethanoic', 'tartaric', 'citric'], mL = one(en('basicity', 'h1'));
  cells('basicity').forEach(([, n, alkali], i) => { const a = P.ACIDS[acids[i]]; assert.strictEqual(Number(n), a.n); assert.strictEqual(P.exact({ job: 'acid', acid: acids[i], C: 0.1, V: mL, M: 0.1 })[0], one(alkali)); });
  const [V, C, V2, M, ...sum] = said('basicity', 'd1'); near(M * V2 / (C * V), P.ACIDS.citric.n, 1e-9); assert.deepStrictEqual(sum, [M, V2, C, V, 2.4, 0.8, 3]); near(M * V2, 2.4, 1e-9); near(C * V, 0.8, 1e-9);
  near(P.exact({ job: 'acid', acid: 'citric', C, V, M })[0], V2, 1e-9);
  const p = P.ACIDS.citric.pKa; assert.ok(p[2] - p[0] < 4);      // the three steps of citric acid lie close together
});

test('limestone by back titration', () => {
  const [put, left, used] = cells('backtitration').map(r => one(r[1])); assert.strictEqual(put - left, used);
  const [, n, half, g, pure] = said('backtitration', 'p1'); assert.strictEqual(n, used); assert.strictEqual(half, used / 2); near(half * P.M.chalk / 1000, g, 0.005); near(100 * g / one(en('backtitration', 'h1')), pure, 1e-9);
  const [V, C, C2, V2, start, all, part, need, M, M2, need2, times, rest] = said('backtitration', 'd1').slice(1);
  assert.deepStrictEqual([C, V, start], [C2, V2, put]); near(C * V, put, 1e-9); assert.deepStrictEqual([M, need], [M2, need2]); assert.strictEqual(times, all / part); assert.strictEqual(rest, left); near(M * need * times, left, 1e-9);
  near(P.exact({ job: 'chalk', C: left / all, V: part, M })[0], need, 1e-9);
  const [x, y] = said('backtitration', 'q1'); assert.strictEqual(said('backtitration', 'a1')[0], x - y);
});

test('two end points', () => {
  const at = (C, C2) => P.exact({ job: 'pair', C, C2, V: 10, M: 0.1 }); [[0.1, 0], [0, 0.1], [0.1, 0.1]].forEach(([C, C2], i) => at(C, C2).forEach((v, k) => near(v, one(cells('twoends')[i][k + 1]), 1e-9)));
  const [V1, V2, M, , , carb, , , , , bi] = said('twoends', 'd2'); near(M * V1, carb, 1e-9); near(M * (V2 - 2 * V1), bi, 1e-9);
  near(P.exact({ job: 'pair', C: carb / 25, C2: bi / 25, V: 25, M })[0], V1, 1e-9); near(P.exact({ job: 'pair', C: carb / 25, C2: bi / 25, V: 25, M })[1], V2, 1e-9);
  const [a, b] = said('twoends', 'q3'); assert.strictEqual(said('twoends', 'a3')[0], b - 2 * a);
  const f = P.flask({ job: 'pair', C: 0.03, C2: 0.03, V: 25, ind: 'phen' }), v = P.exact({ job: 'pair', C: 0.03, C2: 0.03, V: 25, M: 0.1 }); P.pour(f, v[0], 0.1); near(P.pH(f), 8.3, 0.15); P.pour(f, v[1] - v[0], 0.1); near(P.pH(f), 4, 0.25);
  const only = P.flask({ job: 'pair', C: 0, C2: 0.03, V: 25, ind: 'phen' }); near(P.pH(only), 8.3, 0.15); assert.ok(P.share('phen', 8.3) < 0.02);
});

test('iodine and starch', () => {
  const start = { job: 'iodine', C: 0.05, V: 25 }, end = P.exact({ ...start, M: 0.1 })[0]; near(end, 25, 1e-9);
  for (const [mL, share] of cells('iodine')) { const f = P.flask(start); P.pour(f, one(mL), 0.1); near(100 * f.iodine / f.start, one(share), 1e-6); }
  const [V0, C, , , mmol, half, V, half2, V2, c] = said('iodine', 'd1').slice(2); near(C * V0, mmol, 1e-9); assert.deepStrictEqual([half, half2, V, V2], [mmol / 2, half, 25, 25]); near(half / V, c, 1e-9);
  const early = P.flask(start); P.addStarch(early); assert.ok(early.early && early.held > 0); const late = P.flask(start); P.pour(late, one(cells('iodine')[1][0]), 0.1); P.addStarch(late); assert.ok(!late.early);      // pale yellow in the table is late enough for the starch in the lab
});

test('catching a gas', () => {
  const m = { hydrogen: G.GASES.hydrogen.m, ammonia: G.GASES.ammonia.m, air: G.AIR, oxygen: G.GASES.oxygen.m, 'carbon dioxide': G.GASES.carbonDioxide.m }, key = { hydrogen: 'hydrogen', ammonia: 'ammonia', oxygen: 'oxygen', 'carbon dioxide': 'carbonDioxide' };
  for (const [name, g, litres] of cells('catchgas')) { const id = en('catchgas', name.slice(1)); near(m[id], one(g), 0.5); if (key[id]) near(G.GASES[key[id]].sol / one(litres), 1, 0.07); }
  const best = { oxygen: 'over', hydrogen: 'over', carbonDioxide: 'up', ammonia: 'down' }; for (const g in best) assert.strictEqual(G.filled(g, best[g]), 'all'); assert.strictEqual(G.filled('hydrogen', 'down'), 'all'); assert.strictEqual(G.filled('ammonia', 'over'), 'none'); assert.strictEqual(G.filled('oxygen', 'up'), 'some'); assert.strictEqual(G.filled('carbonDioxide', 'over'), 'all');
  const [mole, mL, mc, mL2, , co2, ma, mL3, , air] = whole(en('catchgas', 'd1')); assert.strictEqual(mole, G.MOLE); assert.deepStrictEqual([mL2, mL3], [mL, mL]); near(mc * mL / mole, co2, 0.0005); near(ma * mL / mole, air, 0.0005); near(mc, m['carbon dioxide'], 0.05); near(ma, G.AIR, 0.05);
});

test('drying a gas', () => {
  const agents = ['acid', 'lime', 'chloride'].map(k => G.DRYERS.find(d => d.toLowerCase().includes(k)) || k), gases = ['ammonia', 'carbonDioxide', 'hydrogen'];
  cells('drygas').forEach((row, i) => row.slice(1).forEach((c, k) => assert.strictEqual(en('drygas', c.slice(1)) === 'yes', G.passes(gases[i], agents[k]), gases[i] + ' ' + agents[k])));
  assert.deepStrictEqual(gases.map(g => G.passes(g, agents[2])), [false, true, true]);      // calcium chloride
  const p = 2339, [t, mg] = said('drygas', 'd2').slice(-2); near(p * 18.015 / 8.314 / (t + 273.15), mg, 0.5);
});

test('oxygen from hydrogen peroxide', () => {
  for (const [mL, gas] of cells('makeoxygen')) near(G.volume({ ml: one(mL), c: 1 }), one(gas), 1e-9);
  const [mL, c, mol, half, mole, half2, mole2, gas] = whole(en('makeoxygen', 'd1')).slice(2); near(mL * c / 1000, mol, 1e-9); assert.deepStrictEqual([half, half2, mole, mole2], [mol / 2, mol / 2, G.MOLE, G.MOLE]); near(half * mole, gas, 1e-9);
  const [a, b, d] = said('makeoxygen', 'q1'); near(said('makeoxygen', 'a1')[0], b * d / a, 1e-9);
  const [vol, , o2, percent] = said('makeoxygen', 'd2'); assert.strictEqual(vol, o2); near(2 * vol / 22.4 * 34.01 / 10, percent, 0.1);      // g of hydrogen peroxide in 100 mL
});

test('pH and indicators', () => {
  const id = { 'lemon juice': 'lemon', vinegar: 'vinegar', 'clean rain': 'rain', 'pure water': 'water', 'baking soda in water': 'soda', 'soap in water': 'soap', limewater: 'limewater' };
  for (const [name, v] of cells('ph')) assert.strictEqual(T.SAMPLES[id[en('ph', name.slice(1))]], Number(v));
  assert.strictEqual(Math.round(T.SAMPLES.lemon), said('ph', 'k1t')[0]); assert.strictEqual(Math.round(T.SAMPLES.soap), said('ph', 'k3t')[0]);
  const [low, times, high] = said('ph', 'p1'); assert.strictEqual(times, 10 ** (high - low));
  const [, moA, moB, bA, bB, fA, fB] = [0, ...said('ph', 'd2')], ends = k => { const s = T.INDICATORS[k].stops; return [s[0][0], s[s.length - 1][0]]; }; assert.deepStrictEqual([moA, moB], ends('methylOrange')); near(fA, ends('phenolphthalein')[0], 0.11); assert.strictEqual(fB, ends('phenolphthalein')[1]); assert.deepStrictEqual([bA, bB], [6, 7.6]);
  assert.strictEqual(said('ph', 'a3')[0], 10 ** (said('ph', 'q3')[1] - said('ph', 'q3')[0]));
  const colour = ['red', 'green', 'violet'], at = [1, 7, 13]; at.forEach((n, i) => { assert.strictEqual(T.NAMES[n - 1], colour[i]); assert.ok(en('ph', 'short').includes(colour[i])); });
});

test('rust and types of reaction', () => {
  const nail = ['salt', 'wet', 'dry', 'grease', 'zinc'], word = { y1: 'much', y2: 'some', y3: 'none' }; cells('rusting').forEach((r, i) => assert.strictEqual(T.rustName(T.rust(nail[i], T.WEEK)), word[r[1].slice(1)])); assert.strictEqual(T.rustName(T.rust('boiled', T.WEEK)), 'none');
  const x = said('rusting', 'd1').slice(-6); near(x[0] * x[1], x[2], 0.5); near(x[3] * x[4], x[5], 0.5);
  const small = q => [...q].reduce((s, c) => 10 * s + '₀₁₂₃₄₅₆₇₈₉'.indexOf(c), 0) || 1, count = (f, k, n) => { f = f.replace(/\((\w[\w₀-₉]*)\)([₀-₉]+)/g, (_, inside, q) => { count(inside, k * small(q), n); return ''; }); for (const [, el, q] of f.matchAll(/([A-Z][a-z]?)([₀-₉]*)/g)) n[el] = (n[el] || 0) + k * small(q); return n; };
  const atoms = side => { const n = {}; for (const part of side.split(' + ')) { const [, k, f] = part.match(/^(\d*)(.*)$/); count(f, Number(k || 1), n); } return JSON.stringify(Object.entries(n).sort()); };
  const eq = cells('reactiontypes').map(r => r[1].replace(/\u00a0/g, ' ')); for (const e of [...eq, 'CaCO₃ + 2HCl → CaCl₂ + H₂O + CO₂', '2H₂O₂ → 2H₂O + O₂', '2NH₃ + H₂SO₄ → (NH₄)₂SO₄']) { const [a, b] = e.split(' → '); assert.strictEqual(atoms(a), atoms(b), e); }
  assert.deepStrictEqual([eq[0], eq[2], eq[3]], ['lime', 'nails', 'barium'].map(k => T.REACTIONS[k].eq)); assert.deepStrictEqual(['lime', 'ferrous', 'nails', 'barium'].map(k => T.REACTIONS[k].type), T.TYPES);
});
