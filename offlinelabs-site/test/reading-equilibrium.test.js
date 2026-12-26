// The numbers and statements on the reading pages about equilibrium, hard water and electrodes agree with the labs
const test = require('node:test'), assert = require('node:assert'), { lab, en, nums, said, cells, near } = require('./pages.js');
const Q = lab('equilibrium'), W = lab('hardwater'), L = lab('electrodes'), one = x => nums(x)[0], plain = s => s.replace(/\u00a0/g, ' '), whole = (id, key) => nums(plain(en(id, key)).replace(/(\d) (?=\d{3}\b)/g, '$1')), K0 = 273;
const cell = (id, c) => (c[0] === '=' ? en(id, c.slice(1)) : c), rows = id => cells(id).map(r => r.map(c => plain(cell(id, c))));

test('heat and equilibrium', () => {
  for (const [t, share] of rows('heatcolour').map(r => r.map(one))) near(10 * Q.blue({ t, add: 'none' }), share, 0.51);
  const x = whole('heatcolour', 'd2'), dH = Q.CO.heat * 1000; for (const v of [dH, 8.314, 293, 333, 2.47, 12]) assert.ok(x.includes(v), v); const ln = dH / 8.314 * (1 / 293 - 1 / 333); near(ln, 2.47, 0.005); near(Math.exp(ln), 12, 0.3);
  near(Q.ratio({ t: 60, add: 'none' }) / Q.ratio({ t: 20, add: 'none' }), 12, 0.3); const b = add => Q.blue({ t: 40, add }); assert.ok(b('acid') > b('none') && b('water') < b('none'));
});

test('the common ion', () => {
  const pH = (g, solid) => Q.pH({ liquid: 'acid', c: 0.1, solid, g }), c = rows('commonion'); [[0, 'salt'], [0.41, 'ethanoate'], [4.1, 'ethanoate'], [0.41, 'salt']].forEach(([g, s], i) => { near(pH(g, s), one(c[i][1]), 0.006); if (g) assert.strictEqual(one(c[i][0]), g); });
  assert.strictEqual(one(en('commonion', 't1')), Q.PH.litres * 1000); assert.strictEqual(said('commonion', 'p1')[0], 0.1); const d = plain(en('commonion', 'd1')), ka = Q.PH.ka; assert.ok(d.includes('0.0000175')); near(Math.sqrt(ka * 0.1), 0.0013, 0.00003); near(-Math.log10(Math.sqrt(ka * 0.1)), 2.88, 0.005); near(-Math.log10(ka), 4.76, 0.005);
  const [g, , M, mol, mL, conc] = whole('commonion', 'd2'); assert.deepStrictEqual([M, mL], [Q.PH.mass.ethanoate, Q.PH.litres * 1000]); near(g / M, mol, 1e-9); near(mol / Q.PH.litres, conc, 1e-9); near(pH(4.1, 'ethanoate') - pH(0.41, 'ethanoate'), 1, 0.01);
  const base = g => Q.pH({ liquid: 'base', c: 0.1, solid: 'ammonium', g }); assert.ok(base(0.5) < base(0) - 0.5);   // "It falls"
});

test('changes that go back', () => {
  ['copper', 'chromate', 'ammonium', 'carbonate', 'sugar'].forEach((x, i) => { const [what, way] = rows('undo')[i]; assert.ok(what.includes(x), what); assert.strictEqual(way.startsWith('yes'), Q.undone(x), way); assert.ok(way.startsWith('yes') || way.startsWith('no,')); });
  const [stone, lime, gas] = said('undo', 'd2').slice(-3); near(stone * 56.08 / 100.09, lime, 0.05); near(stone - lime, gas, 1e-9); assert.strictEqual(Q.CHANGES.carbonate[0], 'green'); assert.strictEqual(Q.CHANGES.chromate[1], 'orange');
});

test('limescale', () => {
  const w = W.WATERS.both, all = said('limescale', 'p1')[0]; assert.strictEqual(all, w.temp + w.perm); ['filter', 'boil', 'soda', 'distil'].forEach((how, i) => assert.strictEqual(one(rows('limescale')[i][1]), W.after(how, w)));
  assert.strictEqual(said('limescale', 'p1')[1], w.perm); assert.ok(W.after('boil', w) > w.perm && W.after('soda', w) > 0); assert.match(en('limescale', 'p1'), /a little of it stays dissolved/); assert.match(en('limescale', 'a3'), /almost all/);
  const [was, left, mg, L2, g, days, , year] = said('limescale', 'd2'); assert.deepStrictEqual([was, left], [all, W.after('boil', w)]); assert.strictEqual(mg, was - left); near(L2 * mg / 1000, g, 1e-9); near(days * g, year, 0.5); assert.ok(W.solid({ how: 'boil', ...w }) === mg);
});

test('molten salts', () => {
  ['leadBromide', 'tin', 'wax'].forEach((stuff, i) => ['cold', 'hot'].forEach((check, j) => assert.strictEqual(rows('molten')[i][j + 1], L.reading({ kind: 'melt', stuff, check }) === 'bright' ? 'on' : 'off')));
  assert.strictEqual(L.SOLIDS.leadBromide.plus, 'brown'); assert.ok(en('molten', 'd1').includes('Brown bromine')); assert.strictEqual(L.SOLIDS.zincChloride.plus, 'green'); assert.ok(en('molten', 'a3').includes('pale green'));
  const x = whole('molten', 'd2'), C = 3 * L.F; for (const v of [27, 96485, C, 1000, 10700000, 4.2, 45000000, 12.5]) assert.ok(x.includes(v), v); near(C * 1000 / 27, 10700000, 25000); near(10700000 * 4.2, 45000000, 100000); near(45000000 / 3600000, 12.5, 1e-9);
});

test('salt and water', () => {
  ['brine', 'weak', 'acid', 'copperSulfate'].forEach((s, i) => assert.deepStrictEqual(rows('saltproducts')[i].slice(1), [L.LIQUIDS[s].plus, L.LIQUIDS[s].minus])); assert.strictEqual(L.LIQUIDS.brine.ph, 'purple'); assert.strictEqual(L.reading({ kind: 'gases', liquid: 'brine', check: 'litmus' }), 'white'); assert.strictEqual(L.reading({ kind: 'gases', liquid: 'acid', check: 'splint' }), 'relights');
  const x = whole('saltproducts', 'd2'); for (const v of [2, 965, 1930, 96500, 0.02, 0.01, 24000, 240]) assert.ok(x.includes(v), v); assert.strictEqual(2 * 965, 1930); near(1930 / 96500, 0.02, 1e-9); near(0.01 * 24000, 240, 1e-9);
});

test('purifying copper', () => {
  const b = (pair, check) => L.reading({ kind: 'copper', pair, check, amps: 2, pure: L.RAW }); ['carbon', 'copper', 'raw'].forEach((p, i) => near(b(p, 'lost'), one(rows('refining')[i][1]), 0.0051)); const [start, amps, gain] = said('refining', 'p1'); assert.deepStrictEqual([start, amps], [L.START, 2]); near(b('copper', 'gain'), gain, 0.0051);
  assert.strictEqual(b('copper', 'blue'), 'same'); assert.strictEqual(b('carbon', 'blue'), 'paler'); const x = whole('refining', 'd2'); for (const v of [3600, 7200, 96485, 63.55, 2.37, 10, 7.21, 2.79, 85]) assert.ok(x.includes(v), v); near(7200 / (2 * L.F) * L.COPPER, 2.37, 0.005); near(10 - 7.21, 2.79, 1e-9); near(100 * 2.37 / 2.79, 85, 0.5); near(100 * L.RAW, 85, 1e-9);
});
