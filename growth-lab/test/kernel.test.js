// What the seven benches show. Run: node --test growth-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');

test('light from one side bends the seedling only when its tip is free', () => {
  const b = (seed, light = 'side', n = 1) => K.reading({ kind: 'bend', seed, light, a: 40, n });
  assert.deepStrictEqual(K.PLANTS.map(s => b(s)), [40, 0, 32, 0]); K.PLANTS.forEach(s => { assert.strictEqual(b(s, 'turn'), 0); assert.strictEqual(b(s, 'side', 0), 0); });
});
test('roots grow down and shoots grow up. A root without its tip, and everything on a clinostat, grows straight on', () => {
  const b = (type, part) => K.reading({ kind: 'dish', type, part, n: 1 });
  assert.deepStrictEqual(K.TYPES.map(t => [b(t, 'root'), b(t, 'shoot')]), [['down', 'up'], ['level', 'level'], ['level', 'up']]); assert.strictEqual(K.reading({ kind: 'dish', type: 'still', part: 'root', n: 0 }), null);
});
test('a root grows behind its tip, and the old part keeps its length', () => {
  for (const peak of [3, 4, 5]) for (let total = 12; total <= 22; total++) {
    const g = K.gaps({ peak, total }), max = Math.max(...g); assert.strictEqual(g.length, 8); assert.strictEqual(g.reduce((a, b) => a + b, 0), total + 8); assert.strictEqual(g.indexOf(max), peak - 1); assert.strictEqual(g.filter(x => x > max - 1).length, 1);
    assert.strictEqual(g[7], 1); assert.ok(g[0] <= 2); assert.ok(max <= 10.5); g.forEach(x => { assert.ok(x >= 1); assert.strictEqual(x * 2, Math.round(x * 2)); });
  }
  assert.strictEqual(K.reading({ kind: 'root', gap: 4, peak: 4, total: 20, n: 0 }), 1);
});
test('the touch-me-not signal takes twice as long for twice the way', () => { const t = mm => K.reading({ kind: 'mimosa', mm, v: 25, from: 'above', n: 1 }); assert.strictEqual(t(50), 2); assert.strictEqual(t(20), 0.8); });
test('side shoots grow only when no auxin holds them back', () => {
  const l = (plant, day) => K.reading({ kind: 'pea', plant, day, start: 10, r: 5, n: 1 }); assert.strictEqual(l('cut', 12), 70); assert.ok(l('whole', 12) < 12); assert.ok(l('paste', 12) < 12); ['whole', 'cut', 'paste'].forEach(p => assert.strictEqual(l(p, 0), 10));
});
test('warm leaves lose more water', () => {
  const s = t => K.reading({ kind: 'shoot', t, d: 20, f: 2, n: 1 }); assert.deepStrictEqual([10, 20, 30].map(s), [10, 20, 40]);
  for (const d of [16, 26]) for (const f of [1.6, 2.4]) { const top = K.bubble({ t: 35, d, f, n: 1 }), low = K.bubble({ t: 10, d, f, n: 1 }); assert.ok(top < 100 && low > 5, top + ' ' + low); }
});
test('the waiting starts at the first value and ends at the last one', () => {
  const B = [{ kind: 'bend', seed: 'whole', light: 'side', a: 40 }, { kind: 'root', gap: 3, peak: 3, total: 20 }, { kind: 'mimosa', mm: 30, v: 20 }, { kind: 'pea', plant: 'cut', day: 9, start: 10, r: 4 }, { kind: 'shoot', t: 30, d: 20, f: 2 }];
  for (const b of B) { let old = K.shown({ ...b, n: 0 }, 0); for (let q = 0; q <= 1.0001; q += 0.05) { const v = K.shown({ ...b, n: 0 }, Math.min(1, q)); assert.ok(v >= old - 1e-9); old = v; } assert.ok(Math.abs(old - K.shown({ ...b, n: 1 })) < 1e-9); }
});
