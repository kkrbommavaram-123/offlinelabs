// The numbers and statements on the reading pages about carbon compounds and about weighing and heating agree with the labs
const test = require('node:test'), assert = require('node:assert'), { lab, en, nums, said, cells, near } = require('./pages.js');
const O = lab('organic'), W = lab('weigh'), one = x => nums(x)[0];
const plain = s => s.replace(/\u00a0/g, ' '), whole = (id, key) => nums(plain(en(id, key)).replace(/(\d) (?=\d{3}\b)/g, '$1'));      // "17 200" is one number here

test('vinegar and other liquids', () => {
  const id = { vinegar: 'ethanoicAcid', 'hydrochloric acid': 'hcl', water: 'water', ethanol: 'ethanol' };
  for (const [name, sight] of cells('vinegar').map(r => r.map(c => en('vinegar', c.slice(1))))) { assert.strictEqual(O.see(id[name], 'litmusBlue').includes('paper.red'), sight.includes('turns red'), name); assert.strictEqual(O.see(id[name], 'bicarb').includes('fizz'), sight.includes('soda fizzes'), name); }
  assert.ok(O.force('hcl', 'mg') > O.force('ethanoicAcid', 'mg')); assert.deepStrictEqual(O.see('ethanoicAcid', 'cuo'), ['turn.blue']);
  const [, g, M, g2, M2, c] = said('vinegar', 'd1'); assert.deepStrictEqual([g2, M2], [g, M]); near(g / M, c, 0.005); near(Math.sqrt(10 ** -4.756 / c), 1 / said('vinegar', 'd2')[1], 0.0005);      // the share that has split up
});

test('alkanes and alkenes', () => {
  const sub = n => [...String(n)].map(d => '₀₁₂₃₄₅₆₇₈₉'[d]).join(''); for (const [n, a, b] of cells('alkenes')) { assert.strictEqual(a, `C${sub(n)}H${sub(2 * n + 2)}`); assert.strictEqual(b, `C${sub(n)}H${sub(2 * n)}`); }
  assert.deepStrictEqual([O.FORMULA.hexane, O.FORMULA.hexene], cells('alkenes')[3].slice(1)); assert.ok(O.see('hexene', 'br').includes('fade.orange')); assert.ok(!O.see('hexane', 'br').includes('fade.orange'));
  const [n, C, m, m1, alkene, p1, m2, alkane, p2] = said('alkenes', 'd2'); assert.strictEqual(n * C, m); assert.deepStrictEqual([m1, m2, alkene, alkane], [m, m, 6 * 12 + 12, 6 * 12 + 14]); near(100 * m / alkene, p1, 0.5); near(100 * m / alkane, p2, 0.5);
  const [k, h] = said('alkenes', 'a1'); assert.strictEqual(h, 2 * k + 2);
});

test('functional groups', () => {
  const group = { alkene: ['br', 'fade.orange'], alcohol: ['ceric', 'turn.red'], phenol: ['ferric', 'turn.violet'], aldehyde: ['tollens', 'mirror'], acid: ['bicarb', 'fizz'] };
  for (const row of cells('functional')) { const name = en('functional', row[0].slice(1)).split(',')[0], [t, sign] = group[name]; for (const s in O.GROUP) if (O.GROUP[s] === name) assert.ok(O.see(s, t).includes(sign), s + ' ' + t); if (name !== 'alkene') for (const s in O.GROUP) if (O.GROUP[s] !== name) assert.ok(!O.see(s, t).includes(sign), s + ' ' + t); }
  for (const s of ['phenol', 'aniline', 'ethanal', 'benzaldehyde']) assert.ok(O.see(s, 'br').includes('fade.orange')); for (const s of ['ethanal', 'propanone']) assert.ok(O.see(s, 'dnp').includes('solid.orange')); assert.ok(!O.see('propanone', 'tollens').includes('mirror')); assert.ok(!O.see('phenol', 'bicarb').includes('fizz'));
});

test('soap and dye', () => {
  const need = one(en('soap', 'h1')); for (const [t, share] of cells('soap')) near(100 * O.turned({ with: 'naoh', min: one(en('soap', t.slice(1))), need }), one(share), 1e-9); assert.strictEqual(O.turned({ with: 'water', min: 30, need }), 0);
  const [M, m, mol, three, mol2, base, base2, Mb, g] = said('soap', 'd2'); near(m / M, mol, 1e-9); assert.deepStrictEqual([mol2, base2], [mol, base]); near(three * mol, base, 1e-9); near(base * Mb, g, 1e-9);
  const run = { m: 10, y: 100, naph: 'naoh' }; for (const [t, share] of cells('dyes')) near(100 * O.dry({ ...run, temp: one(t) }) / O.dry({ ...run, temp: 3 }), one(share), 0.1);
  const [a, d, small, small2, d2, a2, best, got, got2, best2, pct] = said('dyes', 'd2').filter(x => x !== undefined); assert.deepStrictEqual([a, d, a2, d2], [O.ANILINE, O.DYE, a, d]); assert.strictEqual(small, small2); near(O.theory(small), best, 0.005); assert.deepStrictEqual([got2, best2], [got, best]); near(100 * got / best, pct, 0.5);
});

test('mass in a reaction', () => {
  const b = { kind: 'flask', mix: 'soda', total: 100, n: 1 }; for (const [soda, shut, open] of cells('masskept').map(r => r.map(one))) { near(100 - W.shown({ ...b, salt: soda, neck: 'closed' }).mass, shut, 1e-9); near(100 - W.shown({ ...b, salt: soda, neck: 'open' }).mass, open, 0.005); assert.ok(soda <= 1, 'NOTES.md of the lab: at most 1 g of carbonate in a closed bottle'); }
  const [left, right] = nums(en('masskept', 'fig')).slice(-2); near(left - right, one(cells('masskept')[2][2]), 1e-9);
  const x = said('masskept', 'd1').slice(2), [M, co2, m, m2, c2, M2, out] = x; assert.deepStrictEqual([M, co2, m2, c2, M2], [W.M.Na2CO3, W.M.CO2, m, co2, M]); near(m * co2 / M, out, 0.005); near(44 / 24, said('masskept', 'fact')[0], 0.05);
  const [stone, lime] = said('masskept', 'q2'); near(stone - lime, said('masskept', 'a2')[0], 1e-9); near(stone * 44.01 / 100.09, said('masskept', 'a2')[0], 0.05);
});

test('air', () => {
  const [before, after, , , , pct] = said('air', 'd1'); near(W.shown({ kind: 'jar', wool: 'damp', air: before, n: 7 }).vol, after, 0.05); near(100 * W.OXYGEN, pct, 0.05); near(W.OXYGEN * 100, one(cells('air')[1][1]), 0.5); assert.strictEqual(W.shown({ kind: 'jar', wool: 'dry', air: before, n: 7 }).vol, before);
  near(cells('air').reduce((s, r) => s + one(r[1]), 0), 100, 0.1); const [a, M1, b, M2, c, M3, all] = said('air', 'd2'); near(a * M1 + b * M2 + c * M3, all, 0.05); assert.strictEqual(said('air', 'a3')[0], said('air', 'q3')[0] * 0.21);
});

test('water in crystals, and a formula', () => {
  ['vitriol', 'epsom', 'barium'].forEach((s, i) => { const [name, pct] = cells('crystalwater')[i], x = W.SALTS[s]; assert.ok(en('crystalwater', name.slice(1)).endsWith(`, ${x.formula}·${x.x}H₂O`)); near(100 * W.part(s), one(pct), 0.5); });
  const [m, dry, gone, g, M, n, d, Mx, nx, , , five] = said('crystalwater', 'd1'); near(m * (1 - W.part('vitriol')), dry, 0.005); near(m - dry, gone, 1e-9); assert.deepStrictEqual([g, M, d, Mx], [gone, W.M.H2O, dry, W.SALTS.vitriol.dry]); near(g / M, n, 0.0005); near(d / Mx, nx, 0.0005); assert.strictEqual(five, 5); near(n / nx, five, 1e-9);
  const q = said('crystalwater', 'q2')[0], [left, pct, whole2, water] = said('crystalwater', 'a2'); assert.strictEqual(whole2, q); near(q * pct / 100, water, 1e-9); near(q - water, left, 1e-9);
  const mg = said('formula', 'h1')[0]; [0.5, 1, 2].forEach((r, i) => near(mg + r * mg / W.M.Mg * W.M.O, one(cells('formula')[i][1]), 0.005)); assert.strictEqual(said('formula', 'p1')[0], one(cells('formula')[1][1]));
  const [a, b, o, a2, , nMg, o2, , nO] = said('formula', 'd1'); near(a * (1 + W.M.O / W.M.Mg), b, 0.005); near(b - a, o, 1e-9); assert.deepStrictEqual([a2, o2], [a, o]); near(a / W.M.Mg, nMg, 0.0005); near(o / W.M.O, nO, 0.0005);
});

test('heat from fuels', () => {
  ['methanol', 'ethanol', 'propanol', 'butanol'].forEach((f, i) => near(W.FUELS[f].burns / W.FUELS[f].m, one(cells('fuels')[i][1]), 0.5));
  const [burnt, water, up, , , , J, kJ, M, , , mole, book, pct] = whole('fuels', 'd1'); near(W.rise({ shield: 'yes', burnt, fuel: 'ethanol', water }), up, 0.05); near(water * W.C * up, J, 50); near(J / 1000, kJ, 1e-9); assert.strictEqual(M, W.FUELS.ethanol.m); near(kJ * M, mole, 0.5); assert.strictEqual(book, W.FUELS.ethanol.burns); near(100 * mole / book, pct, 0.5);
  const b = Object.values(W.FUELS).map(f => f.burns); [1, 2, 3].forEach(i => near(b[i] - b[i - 1], said('fuels', 'd2').slice(-1)[0], 10)); const [m, h] = said('fuels', 'q1'); assert.strictEqual(said('fuels', 'a1')[0], h / m);
});
