// The facts behind the eleven benches, checked against the sources named in NOTES.md. Run: node --test dna-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const S = K.TAB, by = (kind, look, v) => Object.keys(S[kind]).filter(of => S[kind][of][look] === v), at = (kind, of, look, x) => K.reading(Object.assign({ kind, of, look }, x));

test('every specimen has one entry for each thing to look at', () => { for (const k in S) for (const of in S[k]) { assert.deepStrictEqual(Object.keys(S[k][of]), K.LOOKS[k], k + of); assert.ok(Object.values(S[k][of]).every(Boolean), k + of); } });
test('DNA out of cells: threads need open cells and alcohol, and there is DNA in the liquid only when the nuclei are open', () => {
  for (const of in S.thread) { const r = S.thread[of]; assert.strictEqual(r.dpa === 'bluedna', r.cells === 'burst', of); assert.strictEqual(r.alcohol === 'threads', r.cells === 'burst' && of !== 'noalcohol', of); assert.strictEqual(r.biuret === 'empty', r.alcohol !== 'threads', of); }
  assert.deepStrictEqual(by('thread', 'biuret', 'violet'), ['noprotease']);
});
test('bases: they add up to 100 %, and are equal in pairs where there are two strands', () => {
  for (const a of [27, 30, 33]) for (const of in S.bases) { const v = K.bases({ of, a }), two = of.startsWith('ds'); assert.strictEqual(v.reduce((s, x) => s + x), 100, of); assert.strictEqual(v[0] === v[1], two); assert.strictEqual(v[2] === v[3], two); if (!two) assert.ok(Math.abs(v[0] - v[1]) >= 7 && Math.abs(v[2] - v[3]) >= 7, of); assert.strictEqual(S.bases[of].at, two ? 'same' : 'apart'); assert.strictEqual(S.bases[of].tu, of.endsWith('dna') ? 'hast' : 'hasu'); }
});
test('the genetic code: 64 triplets, three stops, and the triplets of the books', () => {
  assert.strictEqual(Object.keys(K.CODE).length, 64); assert.deepStrictEqual(Object.keys(K.CODE).filter(t => K.CODE[t] === 'stop').sort(), ['TAA', 'TAG', 'TGA']); assert.strictEqual(new Set(Object.values(K.CODE)).size, 21);
  assert.deepStrictEqual(['ATG', 'TGG', 'GAG', 'GTG', 'GAA', 'AAA', 'CAT', 'TTT', 'GGC', 'CGA', 'AGC', 'ATA'].map(t => K.CODE[t]), ['Met', 'Trp', 'Glu', 'Val', 'Glu', 'Lys', 'His', 'Phe', 'Gly', 'Arg', 'Ser', 'Ile']);
  assert.deepStrictEqual(K.chain(K.GENE), ['Thr', 'Pro', 'Glu', 'Glu', 'Lys', 'Ser', 'Ala', 'Val']);   // amino acids 4 to 11 of human beta-globin
});
test('each change of the gene does to the letters and to the chain what the table says', () => {
  const normal = K.chain(K.GENE), sick = K.letters({ of: 'missense', site: 0 }).all; assert.strictEqual(sick.slice(6, 9), 'GTG'); assert.strictEqual(K.chain(sick)[2], 'Val');
  for (const site of [0, 1, 2]) for (const of in S.gene) {
    const { shown, all } = K.letters({ of, site }), c = K.chain(all), want = S.gene[of], n = shown.length - K.SHOWN, swapped = n ? -1 : [...shown].filter((x, i) => x !== K.GENE[i]).length;
    assert.strictEqual(want.letters, n > 0 ? 'more' : n < 0 ? 'less' : swapped ? 'one' : 'none', of); assert.ok(swapped <= 1); const first = c.findIndex((x, i) => x !== normal[i]);
    const kind = first < 0 ? 'same' : c[first] === 'stop' ? 'stops' : c.filter((x, i) => x !== normal[i]).length === 1 ? 'oneaa' : c.every((x, i) => i < first || x !== normal[i]) ? 'shifted' : 'odd'; assert.strictEqual(kind, want.chain, of + site + c);
    if (of !== 'copy') assert.strictEqual(first < 0 ? 2 + site : first, 2 + site, of + site);
  }
});
test('linked genes: few new mixtures, the outer pair has most, and never as many as unlinked ones', () => {
  for (let k = 0; k < 12; k++) for (const r1 of [5, 8]) for (const r2 of [16, 20]) for (const r3 of [47, 53]) for (const t of [392, 408]) {
    const n = Object.fromEntries(Object.keys(S.link).map(of => [of, at('link', of, 'new', { k, t, r1, r2, r3 })])); assert.ok(n.near < n.middle && n.middle < n.far && n.far < 0.3 * t && n.free > 0.45 * t && n.free < 0.55 * t);
    for (const of in n) { assert.strictEqual(at('link', of, 'like', { k, t, r1, r2, r3 }) + n[of], t); for (const other in n) assert.strictEqual(K.fits('link', other, 'new', n[of]), (other === 'free') === (of === 'free')); }
    const ends = K.genes({ of: 'far', k }), pairs = ['near', 'middle', 'far'].map(of => K.genes({ of, k })), mid = K.ORDER[k][1]; assert.ok(!ends.includes(mid) && pairs[0].includes(mid) && pairs[1].includes(mid)); assert.strictEqual(new Set([...pairs, K.genes({ of: 'free', k })]).size, 4);
  }
});
test('fingerprints: an arch has no delta and no ridges to count, a loop has one, the others have two', () => { assert.deepStrictEqual(Object.values(S.finger).map(r => r.deltas), ['d0', 'd1', 'd2', 'd2']); assert.strictEqual(at('finger', 'arch', 'ridges', { count: 12 }), 0); });
test('microbes: bacteria have no nucleus, a virus no cell, and the real sizes are right', () => {
  assert.deepStrictEqual(by('who', 'nucleus', 'loose'), ['rods', 'osci']); assert.deepStrictEqual(by('who', 'nucleus', 'nocell'), ['virus']); assert.deepStrictEqual(by('who', 'life', 'light'), ['osci']);
  const real = of => 1000 * at('who', of, 'image', { len: 24 }) / K.TIMES[of], range = { rods: [1, 3], osci: [5, 10], yeast: [3, 10], mould: [50, 300], slipper: [150, 300], virus: [0.08, 0.12] }; for (const of in range) assert.ok(real(of) >= range[of][0] && real(of) <= range[of][1], of + real(of));   // µm
});
test('Gram: purple bacteria have a thick wall, pink ones a thin one', () => {
  for (const of in S.gram) assert.strictEqual(S.gram[of].wall, S.gram[of].colour === 'purple' ? 'thick' : 'thin', of); assert.deepStrictEqual(by('gram', 'colour', 'purple'), ['staph', 'strep', 'bacil']); assert.deepStrictEqual(by('gram', 'shape', 'round'), ['staph', 'strep', 'neiss']);
});
test('dishes: the number in the quarter is the number that is drawn there, and the pond has as many in each quarter', () => {
  for (let q = 10; q <= 18; q++) { const l = K.colonies({ of: 'pond', m: q }); assert.strictEqual(l.length, 4 * q); assert.strictEqual(at('plate', 'pond', 'quarter', { m: q }), q); l.forEach(([x, y], i) => { assert.ok(Math.hypot(x, y) < 43); l.slice(0, i).forEach(([a, b]) => assert.ok(Math.hypot(x - a, y - b) > 5, 'two colonies touch')); }); }
  for (const of in S.plate) { const l = K.colonies({ of, m: 12 }), r = S.plate[of]; assert.strictEqual(l.length === 0, r.where === 'nowhere', of); assert.strictEqual(l.some(p => p[2]), r.colony === 'furry', of); assert.strictEqual(at('plate', of, 'quarter', { m: 12 }) === 0, l.length === 0, of); }
});
test('antibiotics: a careful ruler tells no ring, a narrow one and a wide one apart', () => { for (const d of [20, 28]) for (const n of [10, 13]) for (const of in S.disc) for (const e of [-1, 0, 1]) { const x = { d1: d, d2: d, d3: n, d4: d }, v = at('disc', of, 'across', x) + e; assert.ok(K.fits('disc', of, 'across', v), of + v); assert.strictEqual(K.fits('disc', 'useless', 'across', v), of === 'useless'); assert.strictEqual(K.fits('disc', 'weak', 'across', v), of === 'weak'); } assert.deepStrictEqual(by('disc', 'again', 'dead'), ['killer']); });
test('food: only the open jar goes bad, and only there the bacteria multiply', () => {
  assert.deepStrictEqual(by('keep', 'day3', 'bad'), ['open']); assert.deepStrictEqual(by('keep', 'ph', 'sour'), ['pickle']); assert.deepStrictEqual(by('keep', 'water', 'little'), ['brine', 'dried']); assert.deepStrictEqual(by('keep', 'warm', 'spoils'), ['fridge', 'open']);
  for (const times of [3, 6]) for (const of in S.keep) { const a = at('keep', of, 'n0', { times }), b = at('keep', of, 'n2', { times }); assert.strictEqual(b > a, of === 'open', of); assert.strictEqual(a === 0, of === 'canned', of); if (of === 'open') assert.strictEqual(b, a * 2 ** times); }
});
test('every right reading fits its own specimen, and no two specimens with different names look the same in every way', () => {
  const x = { a: 30, k: 0, t: 400, r1: 6, r2: 18, r3: 50.5, count: 13, len: 24, m: 14, d1: 26, d2: 24, d3: 12, d4: 25, times: 4 };
  for (const kind in S) for (const a in S[kind]) { for (const look of K.LOOKS[kind]) assert.ok(K.fits(kind, a, look, at(kind, a, look, x)), kind + a + look); for (const b in S[kind]) if (K.name(kind, a) !== K.name(kind, b)) assert.ok(K.LOOKS[kind].some(l => !K.fits(kind, b, l, at(kind, a, l, x))), kind + a + b); }
});
