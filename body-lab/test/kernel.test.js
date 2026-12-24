// What the instruments show. Run: node --test body-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');

test('the pulse falls after a run, fast at first, and is back exactly after the recovery time', () => {
  for (let rest = 16; rest <= 20; rest++) for (let top = 32; top <= 38; top++) for (let back = 4; back <= 6; back++) {
    const at = when => K.beats({ kind: 'pulse', when, rest, top, back }), l = [0, 1, 2, 3, 4, 5, 6, 7].map(at);
    assert.strictEqual(at('rest'), rest); assert.strictEqual(l[0], top); l.forEach((v, m) => { assert.strictEqual(v === rest, m >= back, JSON.stringify([rest, top, back, m, v])); if (m) assert.ok(v <= l[m - 1]); }); assert.ok(l[0] - l[1] > l[back - 1] - l[back]);
    assert.ok(4 * rest >= 60 && 4 * rest <= 100);   // a normal pulse at rest: 60 to 100 a minute
  }
});
test('only breathed-out air turns limewater milky in a few breaths', () => {
  for (const m of [6, 8, 10]) { for (let n = 2; n <= 12; n += 2) assert.strictEqual(K.milk({ flask: 'P', out: 'Q', m, breaths: n }), 'clear'); assert.strictEqual(K.milk({ flask: 'Q', out: 'Q', m, breaths: m }), 'milky'); assert.strictEqual(K.milk({ flask: 'Q', out: 'Q', m, breaths: m - 2 }), 'cloudy'); assert.strictEqual(K.milk({ flask: 'Q', out: 'Q', m, breaths: 2 }), 'clear'); }
});
test('model of the chest: only the airtight jar with an open tube moves its balloons', () => {
  const see = (type, part, push = 'down') => K.chest({ type, part, push });
  assert.deepStrictEqual(K.JARS.map(j => see(j, 'balloons')), ['bigger', 'same', 'same']); assert.deepStrictEqual(K.JARS.map(j => see(j, 'balloons', 'up')), ['smaller', 'same', 'same']); assert.deepStrictEqual(K.JARS.map(j => see(j, 'tube')), ['little', 'level', 'far']);
});
test('urine: each fault shows in one test only, and phosphates clear with acid', () => {
  const see = (what, test, salts = false) => K.urine({ what, test, salts, shade: 'brick' });
  assert.deepStrictEqual(K.KINDS.map(w => see(w, 'sugar')), ['blue', 'blue', 'brick', 'blue', 'blue']); assert.deepStrictEqual(K.KINDS.map(w => see(w, 'protein')), ['clear', 'clear', 'clear', 'cloud', 'clear']); assert.deepStrictEqual(K.KINDS.map(w => see(w, 'bile')), ['floats', 'floats', 'floats', 'floats', 'sinks']); assert.deepStrictEqual(K.KINDS.map(w => see(w, 'urea')), ['yellow', 'pink', 'pink', 'pink', 'pink']);
  assert.strictEqual(see('healthy', 'protein', true), 'clears'); assert.strictEqual(see('protein', 'protein', true), 'cloud');
});
test('ruler: the time is that of free fall', () => { for (const [cm, s] of [[5, 0.10], [10, 0.14], [15, 0.17], [20, 0.20], [30.5, 0.25]]) assert.ok(Math.abs(K.time(cm) - s) < 0.006, cm); assert.ok(Math.abs(K.time(100) - Math.sqrt(2 / 9.8)) < 1e-9); });
test('the near edge of the blind spot: 11.5 to 13.1 degrees beside the centre of sight', () => { for (const f of [4.3, 4.6, 4.9]) { const deg = Math.atan(1 / f) * 180 / Math.PI; assert.ok(deg > 11.5 && deg < 13.2, deg); assert.strictEqual(K.away({ gap: 10, f }), 10 * f); } });
test('skin and knee', () => { const edge = { finger: 3, palm: 10, arm: 35 }; assert.deepStrictEqual([2, 3, 10].map(gap => K.feel({ place: 'finger', gap, edge })), ['one', 'two', 'two']); assert.strictEqual(K.feel({ place: 'arm', gap: 30, edge }), 'one'); for (const spot of K.SPOTS) for (const leg of ['loose', 'tense']) assert.strictEqual(K.kick({ spot, leg }), spot === 'below' && leg === 'loose' ? 'kicks' : 'still'); });
test('nothing can be seen before the waiting is over, and the moving instruments end at their reading', () => {
  assert.strictEqual(K.reading({ kind: 'air', n: 0, flask: 'P', out: 'P', m: 6, breaths: 12 }), null); const p = { kind: 'pulse', n: 0, when: 0, rest: 18, top: 35, back: 5 }; assert.strictEqual(K.shown(p, 0), 0); assert.strictEqual(K.shown(p, 1), 35); const e = { kind: 'eye', n: 0, gap: 10, f: 3.6 }; assert.strictEqual(K.shown(e, 0), 60); assert.ok(Math.abs(K.shown(e, 1) - 36) < 1e-9);
});
