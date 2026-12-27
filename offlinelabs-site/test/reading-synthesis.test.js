// The numbers and statements on the reading pages about condensation, iodoform and following a reaction agree with the labs
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), { read, lab, en, nums, said, cells, near } = require('./pages.js');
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
