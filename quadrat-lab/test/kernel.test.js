// Checks the field and the line from the tree against plain counting and against what ecology textbooks expect.
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js');
const near = (a, b, d, what) => assert.ok(Math.abs(a - b) <= d, `${what || ''} ${a} is not ${b}`);
const field = (plants, seed = 5) => E.bench({ seed, plants: Object.assign({ A: [0, 'even'], B: [0, 'even'], C: [0, 'even'], D: [0, 'even'] }, plants) });

test('the field holds exactly as many plants as asked for, in every pattern', () => {
  for (const p of K.PATTERNS) for (const d of [0.5, 2, 9.5]) { const s = field({ A: [d, p] }); assert.strictEqual(K.whole(s, 'A').total, d * 400); near(K.whole(s, 'A').density, d, 1e-9); }
});
test('all squares together give the whole field, for every size of frame', () => {
  const s = field({ A: [6, 'even'], B: [2, 'groups'], C: [1.5, 'edge'] });
  for (const size of E.SIZES) for (const w of ['A', 'B', 'C']) {
    let sum = 0, with1 = 0, n = 0;
    for (let x = 0; x < K.SIDE; x += size) for (let y = 0; y < K.SIDE; y += size) { const c = K.count(s, w, x, y, size); sum += c; if (c) with1++; n++; }
    const all = K.whole(s, w, size); assert.strictEqual(sum, all.total); near(100 * with1 / n, all.frequency, 1e-9);
  }
});
test('no plant can be counted in two ways: every middle keeps clear of the frame', () => {
  for (let seed = 1; seed <= 20; seed++) K.field(field({ A: [14, 'even'], B: [2, 'groups'], D: [1, 'edge'] }, seed)).flat().forEach(p => [p.x, p.y].forEach(v => { const q = (v * 2) % 1 / 2; assert.ok(q > 0.03 && q < 0.47, String(v)); assert.ok(v > 0 && v < K.SIDE); }));
});
test('the same seed grows the same field', () => {
  const a = JSON.stringify(K.field(field({ A: [3, 'groups'] }, 9))); for (let i = 100; i < 110; i++) K.field(field({ A: [3, 'groups'] }, i));
  assert.strictEqual(JSON.stringify(K.field(field({ A: [3, 'groups'] }, 9))), a); assert.notStrictEqual(JSON.stringify(K.field(field({ A: [3, 'groups'] }, 10))), a);
});
test('plants that fall by chance follow the Poisson law, and groups give a lower frequency', () => {
  let even = 0, groups = 0; const N = 40;
  for (let i = 1; i <= N; i++) { even += K.whole(field({ A: [2, 'even'] }, i), 'A').frequency / N; groups += K.whole(field({ A: [2, 'groups'] }, i), 'A').frequency / N; }
  near(even, 100 * (1 - Math.exp(-2)), 1); assert.ok(groups < 55, String(groups));
});
test('a bigger frame never lowers the frequency', () => {
  for (const p of K.PATTERNS) { const s = field({ A: [1, p] }), f = E.SIZES.map(z => K.whole(s, 'A', z).frequency); assert.ok(f[0] <= f[1] && f[1] <= f[2], f.join()); }
});
test('squares beside the path show too many of the plants that grow there', () => {
  const s = field({ C: [3, 'edge'] }), side = K.mean(Array.from({ length: 20 }, (_, y) => K.count(s, 'C', 0, y))); assert.ok(side > 6, String(side));
});
test('about 95 of 100 samples lie within the range that the feedback names', () => {
  let inside = 0, insideF = 0, all = 0; const rnd = K.dice(77);
  for (let i = 1; i <= 60; i++) {
    const h = E.PRACTICALS.density.make(rnd), s = E.PRACTICALS.density.setup(h), q = E.PRACTICALS.frequency.make(rnd), f = E.PRACTICALS.frequency.setup(q);
    const chance = K.chanceDensity(s, h.who, 10), chanceF = K.chanceFrequency(f, q.group, 10), F = K.whole(f, q.group).frequency;
    for (let t = 0; t < 25; t++) {
      const draw = b => { b.places = []; for (let n = 0; n < 10; n++) b.places.push(E.lot(b, rnd)); return b.places; };
      all++; if (Math.abs(K.mean(draw(s).map(([x, y]) => K.count(s, h.who, x, y))) - h.d) <= chance + 1e-9) inside++;
      if (Math.abs(100 * K.mean(draw(f).map(([x, y]) => (K.count(f, q.group, x, y) ? 1 : 0))) - F) <= chanceF + 1e-9) insideF++;
    }
  }
  for (const n of [inside, insideF]) assert.ok(n / all > 0.92 && n / all < 0.985, String(n / all));
});
test('light grows from the trunk into the sun, and the cover with it', () => {
  const l = K.STATIONS.map(K.light); l.forEach((v, i) => assert.ok(v >= K.DARK && v <= K.SUN && (!i || v > l[i - 1])));
  const m = { half: 44, gain: 1.05, seed: 3 }; near(K.cover(Object.assign({}, m, { half: K.light(8) }), 8), 50, 1e-9);
  assert.strictEqual(K.covered(m, 0) < 5, true); assert.ok(K.covered(m, 18) > 20);
});
test('exactly the covered squares are more than half full, and none is close to half', () => {
  for (let k = 0; k <= 25; k++) for (let s = 1; s < 20; s++) { const f = K.carpet(k, s); assert.strictEqual(f.length, 25); assert.strictEqual(f.filter(v => v > 0.5).length, k); f.forEach(v => assert.ok(v < 0.3 || v > 0.7)); }
});
