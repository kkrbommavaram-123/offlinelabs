// A careful student must reach the marked value from what the lab shows, for any hidden values.
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js');
const P = E.PRACTICALS;
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

test('every practical: titres fit the burette and give the hidden value', () => {
  for (const id in P) for (let n = 1; n <= 20; n++) {
    const p = P[id], h = p.make(seeded(n * 7919)), g = p.weigh ? E.needed(p.sample) * (0.975 + 0.0025 * n) : 0, b = p.bench(h, g);
    const V = K.exact(p.sample, b.C, p.V, b.M);
    assert.ok(V > 7 && V < 27, `${id}: ${V} mL`);
    p.answers(h, g).forEach(a => {
      assert.ok(Math.abs(a.from(V) / a.value - 1) < 1e-9, id + ' ' + a.id);
      assert.ok(Math.abs(a.from(Math.round(V * 20) / 20 + 0.05) / a.value - 1) * 100 <= p.tol[0], `${id} ${a.id}: one drop over is still good`);
    });
  }
});
test('masses for the standard solutions', () => {
  assert.strictEqual(E.needed('oxalic').toFixed(2), '3.15'); assert.strictEqual(E.needed('iron').toFixed(2), '9.80');
  assert.ok(Math.abs(E.strength('oxalic', 3.15175) - 0.1) < 1e-9);
});
test('trials that agree: the rough one never counts', () => {
  const rows = (...v) => v.map(x => ({ r: [0.5, 0.5 + x] }));
  assert.strictEqual(E.missing(rows(20, 20)), 'toastThree');
  assert.strictEqual(E.missing(rows(20.1, 20.1, 20.4)), 'concNo');
  assert.strictEqual(E.missing(rows(21, 20.05, 20.15)), null);
  assert.ok(Math.abs(E.mean(rows(21, 20.05, 20.15)) - 20.1) < 1e-9);
  assert.deepStrictEqual(E.pair(rows(21, 20, 20.05, 20.5, 20.5)).slice(0, 2), [3, 4]);
});
test('the set-up checks accept a correct set-up only', () => {
  const p = P.oxalic, ok = E.needed('oxalic');
  assert.strictEqual(E.check(p, 'sulphuric', ok), null); assert.strictEqual(E.check(p, 'sulphuric', 2), 'chkMass');
  assert.deepStrictEqual(['hydrochloric', 'nitric', 'none'].map(a => E.check(P.tablet, a, 0)), ['chkChloride', 'chkNitric', 'chkNone']);
});
