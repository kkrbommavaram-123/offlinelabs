// A careful student must reach the marked value from what the lab shows, for any hidden values.
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js');
const P = E.PRACTICALS;
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const STEP = { spring: 0.05, float: 0.05, ball: 0.1, tube: 0.05, gas: 2.5, warm: 0.05 };   // how finely a careful student reads each scale
for (const id in P) test(id + ': careful readings give the answer', () => {
  for (let n = 1; n <= 40; n++) {
    const p = P[id], h = p.make(seeded(n * 7919)), rows = p.list.map(x => { const v = E.reading(Object.assign(p.setup(h), { [p.field]: x })); return { x, r: [Math.round(v / STEP[id]) * STEP[id]] }; });
    assert.strictEqual(E.missing(id, rows), null); assert.ok(rows.length >= p.need); assert.strictEqual(E.check(id, h, E.setupValue(id, h)), null);
    const pts = rows.map(o => p.point(o, h)), a = p.range(rows, h);
    pts.forEach(q => assert.ok(q.x >= a.x0 && q.x <= a.x && q.y >= 0 && q.y <= a.y, `${id}: off the graph ${q.x}, ${q.y}`));
    p.answers(h).forEach(w => { const got = w.from(E.bestLine(id, pts), h); assert.ok(Math.abs(got / w.value - 1) <= 0.8 * p.tol[0] / 100, `${id} ${JSON.stringify(h)}: ${got} is not ${w.value}`); });
  }
});
test('ball: a late or early thumb of 0.2 s does no great harm', () => {
  for (let n = 1; n <= 40; n++) { const h = P.ball.make(seeded(n * 7919)), rows = E.RADII.map((x, i) => ({ x, r: [E.reading(Object.assign(P.ball.setup(h), { r: x })) + (i % 2 ? 0.2 : -0.2)] })), got = P.ball.answers(h)[0].from(E.bestLine('ball', rows.map(P.ball.point)), h); assert.ok(Math.abs(got / h.eta - 1) < 0.1, got + ' ' + h.eta); }
});
test('the set-up checks accept a correct set-up only', () => {
  const at = (id, h, list) => list.map(x => E.check(id, h, x));
  assert.deepStrictEqual(at('spring', { zero: 11.35 }, [11.35, 11.4, 11.45, NaN]), [null, null, 'chkRuler', 'chkEmpty']); assert.deepStrictEqual(at('float', { weight: 5.3 }, [5.3, 5.5]), [null, 'chkBalance']);
  assert.deepStrictEqual(at('ball', { size: 3.27 }, [3.27, 3.28, 3.3, 27.3]), [null, null, 'chkGauge', 'chkGauge']); assert.deepStrictEqual(at('tube', { show: 4.65 }, [4.65, 4.9]), [null, 'chkMeniscus']); assert.deepStrictEqual(at('gas', { fill: 5000 }, [100, 102, 110]), [null, null, 'chkDial']);
  assert.deepStrictEqual(at('warm', { show: 34 }, [34, 34.5, 35, 3.4]), [null, null, 'chkThermo', 'chkThermo']);
});
