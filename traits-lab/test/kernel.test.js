// The genes, the families and the class. Run: node --test traits-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const share = (l, k) => l.filter(x => x === k).length / l.length;

test('Punnett squares are the ones in the books', () => {
  const look = (t, a, b) => K.square(t, a, b).map(p => K.looks(t, p)).sort().join();
  assert.deepStrictEqual(K.square('colour', 'Yy', 'Yy'), ['YY', 'Yy', 'Yy', 'yy']);
  assert.strictEqual(look('colour', 'YY', 'yy'), 'yellow,yellow,yellow,yellow'); assert.strictEqual(look('colour', 'Yy', 'yy'), 'green,green,yellow,yellow'); assert.strictEqual(look('shape', 'Rr', 'Rr'), 'round,round,round,wrinkled');
  assert.strictEqual(look('flower', 'RR', 'WW'), 'pink,pink,pink,pink'); assert.strictEqual(look('flower', 'RW', 'RW'), 'pink,pink,red,white'); assert.strictEqual(look('flower', 'WW', 'RW'), 'pink,pink,white,white');
});
test('chance keeps close to the rule, and a tray of a practical holds just the green seeds that it says', () => {
  const all = []; for (let seed = 1; seed <= 500; seed++) all.push(...K.tray({ trait: 'colour', a: 'Yy', b: 'Yy', seed })); assert.ok(Math.abs(share(all, 'yy') - 0.25) < 0.01); assert.ok(Math.abs(share(all, 'Yy') - 0.5) < 0.012);
  for (let green = 6; green <= 14; green++) { const l = K.tray({ trait: 'colour', a: 'Yy', b: 'Yy', seed: green, green }); assert.strictEqual(l.length, K.TRAY); assert.strictEqual(l.filter(p => p === 'yy').length, green); }
  assert.ok(K.tray({ trait: 'colour', a: 'YY', b: 'yy', seed: 3, green: 0 }).every(p => p === 'Yy'));
  const sum = { RY: 0, Ry: 0, rY: 0, ry: 0 }; for (let seed = 1; seed <= 300; seed++) { const d = K.dishes({ from: 'f1', seed }); for (const k in d) sum[k] += d[k] / 48000; } [['RY', 9], ['Ry', 3], ['rY', 3], ['ry', 1]].forEach(([k, n]) => assert.ok(Math.abs(sum[k] - n / 16) < 0.01, k + sum[k]));
  assert.deepStrictEqual(K.dishes({ from: 'pure', seed: 5 }), { RY: 160, Ry: 0, rY: 0, ry: 0 }); const back = K.dishes({ from: 'back', seed: 5 }); K.DISHES.forEach(k => assert.ok(back[k] > 24 && back[k] < 56));
});
// Is there any way to give genes to all people, so that this rule explains who has the feature? Married: people who carry no copy.
function possible(way, f) {
  const men = { AY: 1, aY: 1 }, pairs = ['AA', 'Aa', 'aa'], fits = (p, g) => (way === 'dominant' ? g.includes('A') : !g.includes('A')) === f[p].has, clean = way === 'dominant' ? ['aa'] : way === 'recessive' ? ['AA'] : ['AA', 'AY'];
  const opts = p => (way === 'xlinked' && f[p].man ? Object.keys(men) : pairs).filter(g => fits(p, g) && (!K.MARRIED.includes(p) || clean.includes(g)));
  const child = (p, a, b, g) => (way === 'xlinked' ? (f[p].man ? b.includes(g[0]) : [...b].some(m => [m, a[0]].sort().join('') === g)) : [...a].some(x => [...b].some(y => [x, y].sort().join('') === g)));
  const go = (i, got) => { if (i === K.PEOPLE.length) return true; const p = K.PEOPLE[i], from = K.PARENTS[p]; return opts(p).some(g => (!from || !got[from[0]] || !got[from[1]] || child(p, got[from[0]], got[from[1]], g)) && later(p, g, got) && go(i + 1, { ...got, [p]: g })); };
  const later = (p, g, got) => Object.entries(K.PARENTS).every(([k, [a, b]]) => !got[k] || !(a === p || b === p) || !((a === p ? g : got[a]) && (b === p ? g : got[b])) || child(k, a === p ? g : got[a], b === p ? g : got[b], got[k]));
  return go(0, {});
}
test('every family fits one way only', () => {
  for (const way of K.WAYS) for (let seed = 1; seed <= 400; seed++) { const f = K.family(way, seed); assert.deepStrictEqual(K.WAYS.filter(w => possible(w, f)), [way], way + seed); }
});
test('the genes of II-2 and the chance for her next child follow from the tree', () => {
  for (const way of K.WAYS) for (let seed = 1; seed <= 400; seed++) {
    const f = K.family(way, seed), kids = [f.III1, f.III2], g = f.II2.g, c = K.chance(way, f, 'II1', 'II2'); assert.ok(!f.II2.man && f.II1.man && f.I1.man && !f.I2.man && f.II4.man && !f.II5.man);
    if (way === 'recessive') { assert.ok(f.II2.has && g === 'aa' && c === 0 && kids.every(k => !k.has)); }
    if (way === 'dominant') { if (f.II2.has) { assert.ok(g === 'Aa' && c === 50 && kids.some(k => k.has) && kids.some(k => !k.has)); } else assert.ok(g === 'aa' && c === 0 && kids.every(k => !k.has)); }
    if (way === 'xlinked') { assert.ok(!f.II2.has && g === 'Aa' && c === 25 && kids.some(k => k.has && k.man)); assert.ok(K.PEOPLE.every(p => !f[p].has || f[p].man)); }
  }
});
test('a class is a class: 25 pupils, a hump, and no gaps in the hand span', () => {
  K.HUMPS.forEach((l, i) => {
    assert.strictEqual(l.reduce((a, b) => a + b), K.CLASS); const top = Math.max(...l), at = l.indexOf(top); assert.strictEqual(l.filter(n => n === top).length, 1); l.forEach((n, j) => { if (j && j <= at) assert.ok(n > l[j - 1]); if (j > at) assert.ok(n < l[j - 1]); });
    const h = K.heights(130, i, 9); assert.strictEqual(h.length, K.CLASS); assert.ok(h.every(v => v % 5 >= 1 && v % 5 <= 3)); assert.strictEqual(h.filter(v => v === Math.min(...h)).length >= 1, true);
  });
  for (let seed = 1; seed <= 300; seed++) { const l = K.spans(seed).sort((a, b) => a - b); assert.strictEqual(l.length, K.CLASS); assert.ok(l[0] >= 14 && l[0] <= 15.2 && l[24] >= 19.6 && l[24] <= 20.8 && l[1] > l[0] && l[23] < l[24], l.join()); l.forEach((v, i) => { if (i) assert.ok(v - l[i - 1] < 1.1, l.join()); }); }
  const s = K.sample('height', 1000, 4); assert.strictEqual(Object.values(s).reduce((a, b) => a + b), 1000); assert.ok(s[4] > s[3] && s[3] > s[2] && s[2] > s[1] && s[4] > s[5] && s[5] > s[6]); assert.deepStrictEqual(Object.keys(K.sample('blood', 25, 1)), ['O', 'A', 'B', 'AB']);
});
