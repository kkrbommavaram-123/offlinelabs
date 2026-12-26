// The numbers and statements on the reading pages about DNA and microbes agree with the DNA lab
const test = require('node:test'), assert = require('node:assert'), { lab, en, nums, said, cells, near } = require('./pages.js');
const D = lab('dna'), one = x => nums(x)[0], plain = s => s.replace(/\u00a0/g, ' '), whole = (id, key) => nums(plain(en(id, key)).replace(/(\d) (?=\d{3}\b)/g, '$1'));
const rows = id => cells(id).map(r => r.map(c => plain(c[0] === '=' ? en(id, c.slice(1)) : c))), has = (id, key, list) => list.forEach(v => assert.ok(whole(id, key).includes(v), `${id} ${key} ${v}`));
const aa = s => D.chain(s.replace(/ /g, '')), row = (id, i) => rows(id)[i];

test('DNA out of cells', () => {
  [['nogrind', 'grinding'], ['nosoap', 'soap'], ['noprotease', 'protease'], ['noalcohol', 'alcohol']].forEach(([of, step], i) => { const [what, see] = row('dnaout', i); assert.strictEqual(what, step); assert.strictEqual(see.startsWith('no threads'), D.TAB.thread[of].alcohol !== 'threads'); assert.strictEqual(see.includes('protein'), D.TAB.thread[of].biuret === 'violet'); });
  assert.strictEqual(D.TAB.thread.noalcohol.dpa, 'bluedna'); assert.strictEqual(D.TAB.thread.nosoap.cells, 'nuclei');   // "it is in the tube", "still inside the nuclei"
  has('dnaout', 'd2', [6.4e9, 0.34, 2.2e9, 2.2, 2]); near(6.4e9 * 0.34, 2.2e9, 0.03e9);
});

test('bases', () => {
  D.bases({ of: 'ssrna' }).forEach((v, i) => assert.strictEqual(one(row('basepairs', i)[2]), v)); [29.3, 30.0, 20.7, 20.0].forEach((v, i) => assert.strictEqual(one(row('basepairs', i)[1]), Math.round(v)));   // Chargaff, in the notes of the lab
  const [a, t, g, c] = D.bases({ of: 'dsdna', a: 30 }); assert.deepStrictEqual([a, t, g, c], [30, 30, 20, 20]); has('basepairs', 'd2', [30, 100, 60, 40, 2, 20]); const [x, y] = D.bases({ of: 'ssdna' }); has('basepairs', 'q2', [x, y]); has('basepairs', 'd1', [2, 3]);
  const fits = { A: 'T', T: 'A', G: 'C', C: 'G' }; assert.ok(en('basepairs', 'a1').startsWith([...'ATGC'].map(l => fits[l]).join('')));
});

test('changes in a gene', () => {
  assert.strictEqual(D.GENE.slice(3, 12), 'CCTGAGGAG'); assert.ok(plain(en('mutations', 'fig')).includes('CCT GAG GAG'));
  [['silent', 'GAA', /^no change/], ['missense', 'GTG', /^one other/], ['nonsense', 'TAG', /^a stop/]].forEach(([of, word, get], i) => { assert.strictEqual(D.letters({ of, site: 0 }).shown.slice(6, 9), word); assert.ok(row('mutations', i)[0].includes(word)); assert.match(row('mutations', i)[1], get); });
  assert.deepStrictEqual([D.CODE.GAG, D.CODE.GAA, D.CODE.GTG, D.CODE.TAG, D.CODE.AAA, D.CODE.AAG], ['Glu', 'Glu', 'Val', 'stop', 'Lys', 'Lys']);
  const all = Object.values(D.CODE), stops = all.filter(x => x === 'stop').length; has('mutations', 'd1', [4, 64, 61, 20, 3]); assert.deepStrictEqual([all.length, all.length - stops, new Set(all).size - 1, stops], [64, 61, 20, 3]);
  const pair = { A: 'U', T: 'A', G: 'C', C: 'G' }, other = { A: 'T', T: 'A', G: 'C', C: 'G' }, copy = [...'GTG'].map(l => pair[other[l]]).join(''); assert.strictEqual(copy, 'GUG'); assert.ok(en('mutations', 'd1').endsWith(`GTG becomes ${copy}.`));   // copied along the second strand
  const d2 = plain(en('mutations', 'd2')), was = 'CCT GAG GAG AAG TCT', now = 'CCT GGG AGA AGT CT', s = was.replace(/ /g, ''); assert.ok(d2.includes(was) && d2.includes(now)); assert.strictEqual(s.replace('A', ''), now.replace(/ /g, ''));
  const x = aa(was).slice(0, 5), y = aa(now).slice(0, 4); assert.strictEqual(x[0], y[0]); for (const i of [1, 2, 3]) assert.notStrictEqual(x[i], y[i]);   // "nearly every amino acid is different"
  const gene = 'GTGCATCTGACTCCTGAGGAGAAGTCTGCCGTTACTGCCCTGTGGGGCAAGGTGAACGTGGATGAAGTTGGTGGT', cut = gene.replace('CCTGAG', 'CCTGG'), read = g => { const l = []; for (let i = 0; i + 3 <= g.length && l[l.length - 1] !== 'stop'; i += 3) l.push(D.CODE[g.slice(i, i + 3)]); return l; };
  assert.ok(gene.includes(D.GENE)); assert.ok(!read(gene).includes('stop')); assert.strictEqual(read(cut).indexOf('stop'), 17);   // the real gene without this A: "a stop often comes too early", here at place 18 of 147
});

test('a DNA test', () => {
  [1, 2, 3, 6].forEach((n, i) => { const [tests, fit] = row('dnatest', i); assert.strictEqual(Number(tests), n); assert.ok(plain(fit).replace(/(\d) (?=\d{3}\b)/g, '$1').endsWith(` ${10 ** n}`), fit); }); has('dnatest', 'p1', [1, 10, 20]); has('dnatest', 'd2', [10, 1, 1024]); assert.ok(plain(en('dnatest', 'd2')).includes('2¹⁰ = 1024')); assert.strictEqual(2 ** 10, 1024);
  for (let k = 0; k < 6; k++) for (const look of D.LOOKS.match) { const b = D.bands({ of: 'man1', look, k }); assert.ok(b.child.some(x => b.mother.includes(x)) && b.child.some(x => b.man.includes(x))); assert.ok(b.ladder[0] < b.ladder[5]); }   // short pieces get farther
});

test('linked genes', () => {
  const [r1, r2, far] = [0, 1, 2].map(i => one(row('linkedgenes', i)[1])); assert.ok(r1 + r2 > far && far > r2 && r2 > r1); near(D.share({ of: 'far', r1, r2 }), far, 0.5); assert.strictEqual(one(row('linkedgenes', 3)[1]), 50); has('linkedgenes', 'd2', [r1, r2, far]); near(r1 + r2, 25.4, 1e-9); has('linkedgenes', 'd2', [25.4]);
  const [all, old, fresh] = whole('linkedgenes', 'd1'); assert.strictEqual(old + fresh, all); assert.strictEqual(D.mixed({ of: 'near', r1: 6, t: all }), fresh); near(fresh / all * 100, 6, 1e-9); has('linkedgenes', 'd1', [6]);
});

test('fingerprints', () => {
  ['arch', 'loop', 'whorl'].forEach((of, i) => { const r = row('fingerprints', i); assert.strictEqual(r[0], of); assert.strictEqual(r[1], D.TAB.finger[of].deltas.slice(1)); }); assert.strictEqual([0, 1, 2].reduce((s, i) => s + one(row('fingerprints', i)[2]), 0), 100); has('fingerprints', 'd1', [one(row('fingerprints', 1)[2]), 100]);
  assert.strictEqual(D.TAB.finger.double.deltas, 'd2'); assert.strictEqual(D.number({ kind: 'finger', of: 'arch', count: 9 }), 0); const x = whole('fingerprints', 'd2'); assert.strictEqual(x[0], 0); assert.strictEqual(x.slice(1, 6).reduce((s, v) => s + v, 0), x[6]);
});

test('groups of microbes', () => {
  [['virus', 0.1], ['rods', 2], ['yeast', 5], ['slipper', 220]].forEach(([of, um], i) => { assert.strictEqual(one(row('microbegroups', i)[1]), um); near((of === 'rods' ? 20 : D.IMAGE[of]) / D.TIMES[of] * 1000, um, 1e-9); });
  has('microbegroups', 'd2', [20, D.TIMES.rods, 0.002, 2, 500, 0.1]); near(1 / 0.002, 500, 1e-9); near(1000 / 0.1, 10000, 1e-6); assert.strictEqual(D.TAB.who.osci.nucleus, 'loose'); assert.strictEqual(D.TAB.who.virus.nucleus, 'nocell'); assert.strictEqual(D.name('who', 'mould'), 'fungus');
});

test('the Gram stain', () => {
  [['staph', 'Staph'], ['strep', 'Strep'], ['coli', 'Esch'], ['vibrio', 'Vibrio']].forEach(([of, name], i) => { const [who, see] = row('gramstain', i), T = D.TAB.gram[of]; assert.ok(who.startsWith(name)); assert.ok(see.startsWith(T.colour)); assert.strictEqual(T.wall, T.colour === 'purple' ? 'thick' : 'thin'); assert.ok(see.includes({ round: 'round', rod: 'rods', comma: 'comma' }[T.shape])); if (T.colour === 'purple') assert.ok(see.includes(T.group)); });
  has('gramstain', 'd2', [100, 10, 1000]);
});

test('microbes on a dish', () => {
  const T = D.TAB.plate; ['air', 'finger', 'hair', 'pond', 'boiled'].forEach((of, i) => { const see = row('microbesaround', i)[1]; assert.strictEqual(see === 'no spots', T[of].where === 'nowhere'); assert.strictEqual(see.includes('furry'), T[of].colony === 'furry'); });
  const air = D.colonies({ of: 'air' }); assert.ok(air.some(c => c[2]) && air.some(c => !c[2])); const all = D.colonies({ of: 'pond', m: 14 }).length; assert.strictEqual(all, 56); has('microbesaround', 'd1', [10, 0.1, all, 560, 5600]); near(all / 0.1, 560, 1e-9);
});

test('antibiotics on a dish', () => {
  assert.deepStrictEqual([24, 12, 6].map(D.zone), [2, 1, 0]); const x = whole('antibiotics', 'd1'); for (const v of [24, 12, 452, 113, 4]) assert.ok(x.includes(v), v); near(Math.PI * 144, 452, 0.5); near(Math.PI * 36, 113, 0.5); assert.strictEqual(D.TAB.disc.mixed.inside, 'spots'); assert.strictEqual(D.TAB.disc.stopper.again, 'grows'); assert.strictEqual(D.TAB.disc.useless.inside, 'lawn');
});

test('keeping food', () => {
  [['pickle', 'acid'], ['brine', 'nowater'], ['fridge', 'cold'], ['canned', 'heat']].forEach(([of, why], i) => { assert.strictEqual(D.name('keep', of), why); assert.match(row('keepfood', i)[1], { acid: /acid/, nowater: /water/, cold: /slowly/, heat: /killed/ }[why]); });
  assert.strictEqual(D.TAB.keep.fridge.warm, 'spoils'); assert.strictEqual(D.living({ of: 'open', look: 'n2', times: 120 / 30 }), 1600); has('keepfood', 'd1', [30, 20, 2, 120, 4, 100, 1600, 10, 100000000]); near(100 * 2 ** 20, 1e8, 0.06e8); has('keepfood', 'd2', [100, 4.6, 120]);
});
