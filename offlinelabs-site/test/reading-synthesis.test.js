// The numbers and statements on the reading pages about making organic compounds and following a reaction agree with the labs
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), { read, lab, en, nums, said, cells, table, near } = require('./pages.js');
const S = lab('synthesis'), C = lab('columns'), one = x => nums(x)[0], svg = id => fs.readFileSync(path.join(__dirname, '../src/read', id + '.svg'), 'utf8');
const every = (id, key, part) => { for (const [code, t] of Object.entries(read(id + '.json'))) assert.ok(t[key].includes(part), `${id} ${code} ${key}: ${part}`); };

test('condensation', () => {
  every('condensation', 'd1', S.EQ.dba);
  const ratio = { ketone: 1 / 4, two: 2, aldehyde: 4 }, looks = { oil: 'oil', crystals: 'crystals', sticky: 'sticky' };      // moles of benzaldehyde to moles of propanone
  for (const [ketone, aldehyde, sight] of cells('condensation')) { const r = S.RATIOS.find(k => ratio[k] === one(aldehyde) / one(ketone)); assert.ok(en('condensation', sight.slice(1)).includes(looks[[...S.truths({ kind: 'dba', step: 'mix', ratio: r })][0]]), r); }
  const [m, mol, b, molB, most] = said('condensation', 'd2'); near(m / S.M.acetone, mol, 0.0005); near(S.needBenzal(m), b, 0.05); near(b / S.M.benzal, molB, 0.0005); near(S.fullDba({ m }), most, 0.05);
  assert.strictEqual(said('condensation', 'a3')[0], 2 * said('condensation', 'q3')[0]);
});

test('iodoform', () => {
  every('iodoform', 'd1', S.EQ.iodoform);
  const id = { 'Pentan-2-one': 'pentan2', 'Pentan-3-one': 'pentan3', Ethanol: 'ethanol', Methanol: 'methanol', 'Propan-2-ol': 'propan2' };
  for (const [name, group, solid] of cells('iodoform')) { const gives = S.LIQUIDS[id[en('iodoform', name.slice(1))]]; assert.strictEqual(typeof gives, 'boolean'); assert.strictEqual(solid === '=yes', gives, name); assert.strictEqual(group !== '=none', gives, name); }
  assert.ok(S.LIQUIDS.ethanal && en('iodoform', 'a1').startsWith('Yes')); assert.ok(!S.LIQUIDS.propan1 && en('iodoform', 'a3').startsWith('No')); assert.deepStrictEqual([...S.truths({ kind: 'iodoform', step: 'alkali', amount: 'few' })], ['brown.stays']);
  const [, m, most] = en('iodoform', 'd2').match(/So ([\d.]+) g .* ([\d.]+) g/).map(Number); near(S.fullIodoform({ m }), most, 0.05);
  const formula = svg('iodoform').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ''); for (const f of ['CH₃COCH₂CH₂CH₃', 'CH₃CH₂COCH₂CH₃']) assert.ok(formula.includes(f), f);
});

const words = lab => JSON.parse(fs.readFileSync(path.join(__dirname, `../../${lab}-lab/src/strings.json`), 'utf8')), bare = s => s.replace(/[\u2060\u2066\u2069]/g, '');
const warns = (id, key) => { const L = words('synthesis'); for (const [code, t] of Object.entries(read(id + '.json'))) assert.strictEqual(bare(t.safe), L[code][key], `${id} ${code}: the lab warns in other words`); };

test('acetanilide', () => {
  every('acetanilide', 'd1', S.EQ.amide); warns('acetanilide', 'real.amide');
  const [m, mol, needs, anhydride, mol2, molar, most] = said('acetanilide', 'd2'); assert.deepStrictEqual([needs, mol2], [mol, mol]);
  near(m / S.M.aniline, mol, 0.0005); near(mol * S.M.anhydride, anhydride, 0.05); near(S.M.amide, molar, 0.5); near(mol * molar, most, 1e-9);
  const [m3, mol3] = said('acetanilide', 'q3'), [g, a, b, c] = said('acetanilide', 'a3'); near(m3 / S.M.aniline, mol3, 0.0005); assert.deepStrictEqual([a, b, c], [mol3, molar, g]); near(a * b, g, 1e-9);
  // What dissolves in 100 g of water: 1 g needs 185 mL of water, or 20 mL of boiling water (Merck Index)
  const [[cool, some], [boil, much]] = table('acetanilide'); assert.deepStrictEqual([cool, boil], [said('acetanilide', 'q2')[0], 100]); near(some, 100 / 185, 0.05); near(much, 100 / 20, 1e-9); assert.ok(/about ten times better in boiling water than in water at room temperature/.test(words('synthesis').en['viva.amide.3.a'])); near(much / some, 10, 1e-9);
  // The lab gives the reason in the words of the page, in every language: pure crystals form when the water cools, and most of the dirt stays in the water
  for (const [code, t] of Object.entries(read('acetanilide.json'))) { const why = t.p3.split(/(?<=[.।]) /).slice(1).join(' '), answer = words('synthesis')[code]['viva.amide.3.a']; assert.ok(why.length > 40 && answer.endsWith(' ' + why) && answer.length > why.length + 40, code + ': ' + answer); }
  assert.deepStrictEqual(said('acetanilide', 'a2'), [some, said('acetanilide', 't2')[0]]);
  assert.deepStrictEqual([...S.truths({ kind: 'amide', step: 'pour', agent: 'acid' })], ['little.solid']); assert.deepStrictEqual([...S.truths({ kind: 'amide', step: 'dry', zinc: 'without' })], ['brown.crystals']);
  const more = second => S.value({ kind: 'amide', step: 'weigh', size: Object.keys(S.FIRSTS)[0], second, y: 70 }), all = S.SECONDS.map(more); assert.strictEqual(all[all.length - 1], all[all.length - 2], 'more anhydride does not always give more crystals');
});

test('p-nitroacetanilide', () => {
  every('nitroacetanilide', 'd1', S.EQ.nitro); warns('nitroacetanilide', 'real.nitro');
  assert.deepStrictEqual(table('nitroacetanilide').map(r => r[1]), [S.NITRO.para, S.NITRO.ortho]);
  assert.deepStrictEqual(['c1', 'c2'].map(k => en('nitroacetanilide', k)), ['para', 'ortho']);
  assert.strictEqual(said('nitroacetanilide', 'd1').reduce((x, y) => x + y), 100);
  const [m, mol, mol2, molar, most, dry, dry2, most2, yields] = said('nitroacetanilide', 'd2'); assert.deepStrictEqual([mol2, dry2, most2], [mol, dry, most]);
  near(m / S.M.amide, mol, 0.0005); near(S.M.nitro, molar, 0.5); near(mol * molar, most, 1e-9); near(S.FULL.nitro({ m }), most, 0.01); near(100 * dry / most, yields, 1e-9);
  const [m3, mol3] = said('nitroacetanilide', 'q3'), [g, a, b, c] = said('nitroacetanilide', 'a3'); assert.deepStrictEqual([a, b, c], [mol3, molar, g]); near(S.FULL.nitro({ m: m3 }), g, 0.01); near(a * b, g, 1e-9);
  assert.deepStrictEqual(['aniline', 'anilide'].map(start => [...S.truths({ kind: 'nitro', step: 'nitrate', start })][0]), ['tar', 'solid.nitro']);
});

test('aniline yellow', () => {
  every('anilineyellow', 'd1', S.EQ.couple); every('anilineyellow', 'd1', S.EQ.turn); warns('anilineyellow', 'real.yellow');
  const at = en('anilineyellow', 'p1'); assert.ok(at.includes('40 to 45 °C') && words('synthesis').en['cfg.yellow.1'].includes('40 to 45 °C'));
  assert.deepStrictEqual(said('anilineyellow', 'fact'), [S.STAGES.first, S.STAGES.warmed]);
  const [m, mol] = said('anilineyellow', 'q2'), [g, a, molar, b] = said('anilineyellow', 'a2'); assert.deepStrictEqual([a, b], [mol, g]); near(m / S.M.aniline, mol, 0.0005); near(S.M.dye, molar, 0.5); near(a * molar, g, 1e-9); near(S.FULL.yellow({ m }), g, 0.005);
  // Both solids have the formula on the page: C₁₂H₁₁N₃
  const small = s => +s.replace(/[₀-₉]/g, d => '₀₁₂₃₄₅₆₇₈₉'.indexOf(d)), count = f => { const n = {}; for (const [, el, k] of f.matchAll(/([CHN])([₀-₉]*)/g)) n[el] = (n[el] || 0) + (k ? small(k) : 1); return n; };
  for (const solid of S.EQ.turn.split(' → ')) assert.deepStrictEqual(count(solid), count(en('anilineyellow', 'q1').match(/C₁₂\S+?(?=\.)/)[0]));
  assert.deepStrictEqual(['ethanoate', 'hcl'].map(medium => [...S.truths({ kind: 'yellow', step: 'couple', medium })][0]), ['solid.first', 'clear']);
});

test('following a reaction', () => {
  every('followreaction', 'd1', C.STEP);
  const b = { kind: 'watch', done: one(en('followreaction', 'p3')), share: 31, front: 80 }, sight = { 'lane.top': 'only the upper one', 'lane.both': 'both', 'lane.low': 'only the lower one' };
  assert.ok(C.DONE.includes(b.done)); assert.ok(b.share >= 25 && b.share <= 40);      // the mixes that the lab uses
  const rows = cells('followreaction'); assert.deepStrictEqual(rows.map(r => one(r[0])), nums(en('followreaction', 'fig'))); for (const [t, spots] of rows) { assert.ok(C.TIMES.includes(one(t))); assert.strictEqual(en('followreaction', spots.slice(1)), sight[C.lane({ ...b, time: one(t) })]); }
  const [front, way, way2, front2, rf] = said('followreaction', 'd2'); assert.deepStrictEqual([way2, front2], [way, front]); near(way / front, rf, 1e-9); near(C.rf(b, 'low'), rf, 0.005);
  const [f, w] = said('followreaction', 'q3'), a = said('followreaction', 'a3'); assert.deepStrictEqual(a.slice(0, 2), [w, f]); near(w / f, a[2], 1e-9);
  // The drawing: every spot stands where the lab puts it
  const s = svg('followreaction'), [start, line] = [292, 92], heights = [...s.matchAll(/<ellipse cx="\d+" cy="(\d+)"/g)].map(m => (start - m[1]) / (start - line)); assert.strictEqual(heights.length, 3 + 5 + 4);
  for (const h of heights) assert.ok(Math.abs(h - C.rf(b, 'low')) < 0.01 || Math.abs(h - C.rf(b, 'high')) < 0.01, String(h)); assert.deepStrictEqual([...s.matchAll(/>(\d+) min</g)].map(m => +m[1]), rows.map(r => one(r[0])));
});
