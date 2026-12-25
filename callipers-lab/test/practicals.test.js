// A careful student must reach the marked value from what the instruments show, for any hidden values. Typical mistakes must not, and the feedback names them.
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js');
const P = E.PRACTICALS, IDS = Object.keys(P);
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const made = (id, n) => P[id].make(seeded(n * 7919));
// All places, moved until the instrument touches. slip: what the student writes instead
function work(id, h, slip = r => r, tool) {
  return P[id].groups.flatMap((G, g) => Array.from({ length: G.n }, (_, i) => {
    const at = { g, i, tool: tool || G.tool || null }, s = E.scene(id, h, at);
    if (E.TOP[s.kind]) { assert.strictEqual(E.unready(s), 'toastTouch', id); E.move(s, E.inner(s) ? 99 : 0); } else if (s.kind === 'film' && g) { assert.strictEqual(E.unready(s), 'toastDrop'); s.phase = 'done'; }
    assert.strictEqual(E.unready(s), null, id); const o = E.row(id, at, s); o.r = slip(o.r.slice(), g, i, h); return o;
  }));
}
// The answers of a student who calculates with the own readings and rounds every value
function answers(id, h, rows) { const m = E.means(id, h, rows), a = {}; for (const q of P[id].answers(h)) a[q.id] = Number(q.from(m, q.near ? undefined : a).toFixed(q.digits)); return a; }
const ENDS = {   // the smallest and the largest hidden values
  rod: [{ D: 2.2, L: 4 }, { D: 3.4, L: 8 }], beaker: [{ D: 4.5, H: 7, wall: 0.15 }, { D: 6.5, H: 9.5, wall: 0.3 }], wire: [{ d: 0.4, t: 0.15 }, { d: 1.2, t: 0.35 }], lamina: [{ t: 1.2 }, { t: 2.5 }],
  lens: [{ R: 15, l: 5.4, z: 6.5 }, { R: 30, l: 4.2, z: 3.5 }], oil: [{ d: 0.42, t: 2.3, z: 0.08 }, { d: 0.56, t: 1.7, z: 0.2 }]
};
const cases = function* (id, many) { for (let n = 1; n <= many; n++) yield made(id, n); for (const over of ENDS[id]) for (const z of over.z ? [over.z] : [-0.05, 0.06]) yield { ...made(id, 9), ...over, z }; };

for (const id of IDS) test(id + ': careful work is good', () => {
  for (const h of cases(id, 300)) {
    const rows = work(id, h), m = E.mark(id, h, rows, answers(id, h, rows)); assert.deepStrictEqual([m.level, m.wrote, m.half, m.outer, m.math], ['good', [], [], [], []], `${id} ${JSON.stringify(h)} ${JSON.stringify(answers(id, h, rows))}`);
    assert.strictEqual(E.lacking(id, rows, true), 0); const z = E.zeroOf(id, h); assert.strictEqual(E.check(id, h, z.sign, z.size), null);
  }
});
for (const id of IDS) test(id + ': two readings of each quantity, and all three sides between the legs, are enough', () => { for (const h of cases(id, 100)) { const rows = work(id, h).filter(o => o.i < (P[id].groups[o.g].need || 2)); assert.strictEqual(E.lacking(id, rows), 0); assert.notStrictEqual(E.mark(id, h, rows, answers(id, h, rows)).level, 'poor', id + JSON.stringify(h)); } });
test('a reading that is one line off passes, and one that is further off is named, in that row only', () => {
  for (const id of IDS) for (let n = 1; n <= 60; n++) {
    const h = made(id, n), by = k => (r, g, i) => { if (i !== 1 && P[id].groups[g].n > 1) return r; const q = P[id].groups[g], v = r.slice(); v[v.length - 1] = K.tidy(v[v.length - 1] + k * (r.length > 1 ? 1 : q.d ? 0.1 : 0.01)); return v; };
    assert.deepStrictEqual(E.mark(id, h, work(id, h, by(1)), answers(id, h, work(id, h))).wrote, [], id); const rows = work(id, h, by(3)); assert.deepStrictEqual(E.mark(id, h, rows, answers(id, h, rows)).wrote, rows.map((o, i) => (o.i === 1 || P[id].groups[o.g].n === 1 ? i : -1)).filter(i => i >= 0), id);
  }
});
test('the zero error left in, or used the wrong way round, is named and never good', () => {
  for (const id of ['rod', 'beaker', 'wire', 'lamina']) for (let n = 1; n <= 100; n++) {
    const h = made(id, n), rows = work(id, h), a = answers(id, h, rows);
    for (const [key, k] of [['trap.z', 1], ['trap.sign', 2]]) { const b = { ...a }; P[id].answers(h).forEach(q => { if (q.near) b[q.id] = K.tidy(b[q.id] + k * h.z); else b[q.id] = Number(q.from(E.means(id, h, rows), b).toFixed(q.digits)); }); const m = E.mark(id, h, rows, b); assert.notStrictEqual(m.level, 'good', id); assert.deepStrictEqual(m.math.map(q => q.slice(0, 2)), P[id].answers(h).filter(q => q.near).map(q => [q.id, key]), id); }
  }
});
test('the flat glass or the left edge left in is never good', () => { for (const [id, q] of [['lens', 'h'], ['oil', 'dd']]) for (let n = 1; n <= 100; n++) { const h = made(id, n), rows = work(id, h), a = answers(id, h, rows), m = E.mark(id, h, rows, { ...a, [q]: K.tidy(a[q] + h.z) }); assert.notStrictEqual(m.level, 'good', id); assert.deepStrictEqual(m.math[0].slice(0, 2), [q, 'trap.z'], id); } });
test('a diameter taken for a radius, and mixed units, are named', () => {
  const V = { rod: ['V', 4, 'trap.radius'], beaker: ['Vb', 4, 'trap.radius'], lamina: ['Vs', 10, 'trap.unit'], oil: ['nm', 100, 'trap.unit'] };
  for (const id in V) for (let n = 1; n <= 100; n++) { const h = made(id, n), rows = work(id, h), a = answers(id, h, rows), [q, k, key] = V[id], m = E.mark(id, h, rows, { ...a, [q]: a[q] * k }); assert.strictEqual(m.level, 'poor'); assert.deepStrictEqual(m.math.map(x => x.slice(0, 2)), [[q, key]], id); }
  for (let n = 1; n <= 100; n++) { const h = made('lens', n), rows = work('lens', h), a = answers('lens', h, rows), m = R => E.mark('lens', h, rows, { ...a, R }); for (const [R, key] of [[a.l ** 2 / 6 / a.h + a.h / 2, 'trap.unit'], [a.l ** 2 / (a.h / 5) + a.h / 20, 'trap.six']]) { assert.notStrictEqual(m(R).level, 'good'); assert.deepStrictEqual(m(R).math.map(x => x.slice(0, 2)), [['R', key]]); } }
});
test('lamina: a missed line of half a millimetre is named', () => {
  let seen = 0; for (let n = 1; n <= 100; n++) { const h = made('lamina', n), rows = work('lamina', h, (r, g) => (g || r[0] % 1 === 0 ? r : [r[0] - 0.5, r[1]])), m = E.mark('lamina', h, rows, answers('lamina', h, rows)), want = rows.map((o, i) => (!o.g && o.truth[0] % 1 ? i : -1)).filter(i => i >= 0); assert.deepStrictEqual([m.half, m.wrote], [want, []]); if (want.length) { seen++; assert.notStrictEqual(m.level, 'good'); } } assert.ok(seen > 30);
});
test('lamina: counting every touched square, or only the whole ones, is never good', () => {
  for (let n = 1; n <= 100; n++) { const h = made('lamina', n), touched = K.cover(h.shape).filter(v => v > 0).length; for (const f of [r => [r[0], touched - r[0]], r => [r[0], 0]]) { const rows = work('lamina', h, (r, g) => (g ? f(r) : r)), m = E.mark('lamina', h, rows, answers('lamina', h, rows)); assert.notStrictEqual(m.level, 'good'); assert.deepStrictEqual(m.wrote, [5]); } }
});
test('lamina: no square of the drawing is about half covered, and the count comes close to the true area', () => { for (let n = 1; n <= 200; n++) { const s = made('lamina', n).shape, list = K.cover(s), q = K.count(list); assert.ok(list.every(v => v < 0.41 || v > 0.59), JSON.stringify(s)); assert.ok(Math.abs((q.whole + q.half) / K.area(s) - 1) < 0.03); } });
test('beaker: the large jaws are named, and the wrong part is refused', () => {
  for (let n = 1; n <= 50; n++) { const h = made('beaker', n), rows = work('beaker', h).map(o => (o.g ? o : E.row('beaker', { ...o, tool: 'out' }, E.scene('beaker', h, { g: 0, i: o.i, tool: 'out' })))), m = E.mark('beaker', h, rows, answers('beaker', h, rows)); assert.deepStrictEqual(m.outer, [0, 1, 2]); assert.notStrictEqual(m.level, 'good'); }
  assert.deepStrictEqual([['out', 0], ['in', 0], ['rod', 0], ['out', 1], ['in', 1], ['rod', 1]].map(([tool, g]) => E.unfit('beaker', { g, i: 0, tool })), [null, null, 'toastNoRod', 'toastRod', 'toastRod', null]);
});
test('the set-up: the sign, the line instead of the length, and counting back from the wrong zero are told apart', () => {
  const h = { ...made('rod', 1), z: -0.04 }; assert.strictEqual(E.check('rod', h, 'minus', 0.04), null); assert.strictEqual(E.check('rod', h, 'plus', 0.04), 'chkSign'); assert.strictEqual(E.check('rod', h, 'minus', 0.06), 'chkBack'); assert.strictEqual(E.check('rod', h, 'minus', 4), 'chkTimes'); assert.strictEqual(E.check('rod', h, 'minus', 0.2), 'chkScale'); assert.strictEqual(E.check('rod', h, '', 0.04), 'chkEmpty'); assert.strictEqual(E.check('rod', h, 'minus', NaN), 'chkEmpty');
  assert.strictEqual(E.check('wire', { ...made('wire', 1), z: 0.03 }, 'plus', 0.03), null); assert.strictEqual(E.check('lamina', { ...made('lamina', 1), z: -0.02 }, 'minus', 0.48), 'chkBack'); const l = made('lens', 1); assert.strictEqual(E.check('lens', l, '', l.z), null); assert.strictEqual(E.check('lens', l, '', l.z + 0.05), 'chkScale');
});
test('the jaws stop at the thing, the small jaws and the rod stop inside it', () => { const s = E.bench({ kind: 'vernier', item: 'coin' }); assert.strictEqual(E.move(s, 0), 2.55); const q = E.bench({ kind: 'vernier', item: 'cup', tool: 'in' }); assert.strictEqual(E.move(q, 12), 5.38); const f = E.bench({ kind: 'sphere', item: 'bowl' }); E.move(f, -9); assert.ok(E.touch(f)); assert.ok(E.shown(f) < E.shown(E.bench({ kind: 'sphere', item: 'flat', open: 0 })), 'a hollow glass shows less than flat glass'); });
test('the places add up to the true value', () => { for (const id of IDS) for (let n = 1; n <= 50; n++) { const h = made(id, n); h.o.forEach(o => assert.strictEqual(o.reduce((a, b) => a + b, 0), 0, id)); } });
test('lens: the mean of the three sides is written to 0.1 cm like the ruler, and a missing 6 is named', () => {
  for (const h of cases('lens', 100)) {
    const rows = work('lens', h); assert.strictEqual(E.lacking('lens', rows.filter(o => !(o.g === 1 && o.i === 2))), 1);
    const a = answers('lens', h, rows), m = E.mark('lens', h, rows, { ...a, l: Number(a.l.toFixed(1)) }); assert.strictEqual(m.level, 'good');
    assert.deepStrictEqual(E.mark('lens', h, rows, { ...a, R: a.l ** 2 / (a.h / 10) + a.h / 20 }).math.map(x => x.slice(0, 2)), [['R', 'trap.six']]);
  }
});
test('a calculated answer rounded to two figures is right, an answer 12% off is not', () => {
  let seen = 0; for (const id of IDS) for (const h of cases(id, 100)) {
    const rows = work(id, h), a = answers(id, h, rows), m = E.means(id, h, rows);
    for (const q of P[id].answers(h).filter(x => !x.near)) {
      const v = q.from(m, a), got = Number(v.toPrecision(2)), math = x => E.mark(id, h, rows, { ...a, [q.id]: x }).math.map(w => w[0]); assert.ok(!math(got).includes(q.id), `${id} ${q.id}: ${got} for ${v}`);
      const rough = [got, v].map(x => Math.abs(x / q.value - 1) * 100 <= q.tol[0]); if (rough[1]) assert.strictEqual(E.mark(id, h, rows, { ...a, [q.id]: got }).coarse.includes(q.id), !rough[0], `${id} ${q.id}: ${got} for ${v}`);   // the rounding alone is named when it costs the "good"
      for (const x of [1.12 * v, 0.88 * v].map(y => Number(y.toPrecision(2)))) if (Math.abs(x - v) > 10 ** -q.digits) { seen++; assert.ok(math(x).includes(q.id), `${id} ${q.id}: ${x} for ${v}`); }
    }
  }
  assert.ok(seen > 100, String(seen));
});
test('a rounded answer is still right: the cylinder to 1 cm³, R to 1 cm, the film to 0.1 nm, the sheet to 0.1 cm³', () => {
  for (const [id, q, d] of [['rod', 'V', 0], ['lens', 'R', 0], ['oil', 'nm', 1], ['lamina', 'Vs', 1]]) for (const h of cases(id, 100)) { const rows = work(id, h), a = answers(id, h, rows), m = E.mark(id, h, rows, { ...a, [q]: Number(a[q].toFixed(d)) }); assert.deepStrictEqual([m.level, m.math], ['good', []], id); }
});
test('a wrong formula is never good by luck, for any hidden values', () => {
  const ways = {   // the radius not squared, D and the length in each other's place, the thickness left out or divided by
    rod: ['V', a => Math.PI * a.D / 2 * a.L, a => Math.PI * a.L ** 2 / 4 * a.D], beaker: ['Vb', a => Math.PI * a.Di / 2 * a.H, a => Math.PI * a.H ** 2 / 4 * a.Di], lamina: ['Vs', (a, m) => m[1] / 10, (a, m) => m[1] / a.t / 10]
  };
  for (const id in ways) for (const h of cases(id, 300)) { const rows = work(id, h), a = answers(id, h, rows), m = E.means(id, h, rows), [q, ...list] = ways[id]; for (const f of list) assert.notStrictEqual(E.mark(id, h, rows, { ...a, [q]: Number(f(a, m).toPrecision(3)) }).level, 'good', `${id} ${JSON.stringify(h)}`); }
  for (const h of cases('wire', 300)) { const rows = work('wire', h), a = answers('wire', h, rows); assert.strictEqual(E.mark('wire', h, rows, { d: a.s, s: a.d }).level, 'poor', JSON.stringify(h)); }
});
test('lens: h ÷ 2 left in mm is named, unless it changes R by less than the rounding', () => {
  let seen = 0;
  for (const h of cases('lens', 300)) { const rows = work('lens', h), a = answers('lens', h, rows), R = Number((a.l ** 2 / 6 / (a.h / 10) + a.h / 2).toFixed(1)), m = E.mark('lens', h, rows, { ...a, R }); if (R % 1 && 0.45 * a.h > 0.018 * h.R) { seen++; assert.deepStrictEqual(m.math.map(x => x.slice(0, 2)), [['R', 'trap.unit']], JSON.stringify(h)); assert.notStrictEqual(m.level, 'good'); } }
  assert.ok(seen > 200, String(seen));
});
