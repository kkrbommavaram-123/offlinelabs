// A careful student must reach the marked value from what the lab shows, for any hidden values.
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js');
const P = E.PRACTICALS;
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const STEP = { lever: 0.1, card: 0.1, knot: 1, block: 0.05, slope: 0.05, beam: 0.1 };   // how finely a careful student reads each scale
const work = (id, h, list = P[id].list) => list.map(x => { const v = E.reading(Object.assign(P[id].setup(h), { [P[id].field]: x })); return { x, r: [Math.round(v / STEP[id]) * STEP[id]] }; });
for (const id in P) test(id + ': careful readings give the answer', () => {
  for (let n = 1; n <= 60; n++) {
    const p = P[id], h = p.make(seeded(n * 7919)), rows = work(id, h), a = p.range(rows, h);
    assert.strictEqual(E.missing(id, rows), null); assert.ok(rows.length >= p.need); assert.strictEqual(E.check(id, h, E.setupValue(id, h)), null);
    if (p.point) rows.map(o => p.point(o, h)).forEach(q => assert.ok(q.x >= a.x0 && q.x <= a.x && q.y >= 0 && q.y <= a.y, `${id}: off the graph ${q.x}, ${q.y}`));
    for (const some of [rows, rows.filter((_, i) => i % 2 === 0)]) p.answers(h).forEach(w => { const got = w.from(E.best(id, some, h), h); assert.ok(Math.abs(got / w.value - 1) <= 0.8 * p.tol[0] / 100, `${id} ${JSON.stringify(h)}: ${got} is not ${w.value}`); });
  }
});
test('the rings of a careful drawing give the same as the best line', () => {
  for (const id in P) {
    const h = P[id].make(seeded(77)), rows = work(id, h), b = E.best(id, rows, h), on = x => ({ x, y: b.c + b.m * x });
    const rings = { zero: () => [on(0), on(4)], up: () => [on(0), on(4)], card: () => [b], arms: () => rows.map(o => E.arms(o).far) }[P[id].graph]();
    P[id].answers(h).forEach(w => assert.ok(Math.abs(w.from(E.drawn(id, rings), h) - w.from(b, h)) < 1e-9, id));
  }
});
test('card: five different holes inside the card, and threads that cross at a good angle', () => {
  for (let n = 1; n <= 300; n++) {
    const h = P.card.make(seeded(n * 7919)), marks = work('card', h).map(o => o.r[0]), c = K.centre(h.shape), w = h.shape[1][0], turn = h.holes.map(([x, y]) => Math.atan2(x - c.x, y - c.y) / K.RAD);
    assert.strictEqual(new Set(h.holes.map(String)).size, 5); marks.forEach(x => assert.ok(x > 0.6 && x < w - 0.6, x + ' of ' + w)); assert.ok(Math.max(...turn) - Math.min(...turn) > 35, 'threads almost in one line: ' + turn);
  }
});
test('knot: every pair of loads holds every hidden weight with both strings well above the level', () => {
  for (let S = 3.2; S <= 4.4; S += 0.05) E.PAIRS.forEach(([p, q]) => { const a = K.lean({ P: p, Q: q, S }); assert.ok(a.p > 10 && a.q > 10 && a.p < 72 && a.q < 72, [p, q, S, a.p, a.q].join()); });
});
test('lever: the 100 g mass always stays on the rule', () => { for (const X of [70, 145]) for (const cog of [48.6, 51.4]) for (const arm of E.ARMS) { const at = K.needs({ load: X, arm, eff: 100, cog }); assert.ok(at > 55 && at < 97, at); } });
test('a reading counts only when the bench has been worked', () => {
  assert.strictEqual(E.unready(E.bench({ load: 100, arm: 20, pos: 70 })), null); assert.strictEqual(E.unready(E.bench({ load: 100, arm: 20, pos: 75 })), 'toastTilt');
  assert.strictEqual(E.unready(E.bench({ kind: 'block' })), 'toastPull'); assert.strictEqual(E.unready(E.bench({ kind: 'block', phase: 'stopped', time: 9 })), null);
  assert.strictEqual(E.unready(E.bench({ kind: 'beam' })), 'toastEven'); assert.strictEqual(E.unready(E.bench({ kind: 'beam', used: K.weigh(20) })), null); assert.strictEqual(E.unready(E.bench({ kind: 'slope' })), null);
});
test('the set-up checks accept a correct set-up only', () => {
  const at = (id, h, list) => list.map(x => E.check(id, h, x));
  assert.deepStrictEqual(at('lever', { cog: 49.7 }, [49.7, 49.8, 50, NaN]), [null, null, 'chkRule', 'chkEmpty']); assert.deepStrictEqual(at('card', { shape: [[0, 0], [14.2, 0]] }, [14.2, 14.5]), [null, 'chkRule']);
  assert.deepStrictEqual(at('knot', { show: 97 }, [97, 98, 103]), [null, null, 'chkAngle']); assert.deepStrictEqual(at('block', { block: 2.3 }, [2.3, 2.4]), [null, 'chkBalance']); assert.deepStrictEqual(at('beam', { rest: 9.5 }, [9.5, 10.5]), [null, 'chkPointer']); assert.deepStrictEqual(at('slope', { show: 23 }, [23, 27]), [null, 'chkAngle']);
});
