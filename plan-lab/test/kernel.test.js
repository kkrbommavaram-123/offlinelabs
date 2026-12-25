// The science behind the helper, without marks and without a browser. Run: node --test plan-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what || ''} ${a} is not ${b}`);
const run = (id, h, more) => K.carry(id, h, { ...K.sound(id), ...more }).runs;
const steps = (id, h, ...list) => K.carry(id, h, { steps: list });

test('hot water: 100 cm³ cools by 10 °C in a few minutes, and faster when it starts hotter', () => {
  const s = run('cool', { room: 24, loss: 0.7, s: 0 }).map(r => r.pure[0]); assert.ok(s[0] > 60 && s[3] < 600, s); assert.ok(s.every((v, i) => !i || v > s[i - 1]));
  // Newton's law in small steps, as a check on the formula
  let T = 80, t = 0; while (T > 70) { T -= 0.7 * (T - 24) / (100 * 4.18) * 0.01; t += 0.01; } near(s[0], t, 0.1);
});
test('hot water: a lid slows the cooling, moving air and a small volume make it faster', () => {
  const h = { room: 24, loss: 0.7, s: 0 }, fair = run('cool', h), without = k => run('cool', h, { keep: ['volume', 'beaker', 'air'].filter(x => x !== k) }); near(without('beaker')[0].pure[0] / fair[0].pure[0], 1.7, 0.01); assert.ok(without('air')[3].pure[0] < fair[3].pure[0]);
  const v = run('cool', h, { levels: 'water' }).map(r => r.pure[0]); assert.ok(v.every((x, i) => !i || x > v[i - 1])); near(v[3] / v[0], 4, 1e-6);
});
test('lamp: the resistance grows with the current, and the current at 6 V is the hidden one', () => {
  near(K.current(0.45, 6), 0.45, 1e-9); const r = run('lamp', { amps: 0.45, s: 0 }).map(x => x.read[0] / x.read[1]); assert.ok(r.every((v, i) => !i || v > r[i - 1])); assert.ok(r[4] / r[0] > 1.6 && r[4] / r[0] < 2.2, r);
  // a wire that glows gives off heat as T^4, and its resistance grows as T^1.2: then I grows as V^0.54
  const amps = T => T ** 1.4 / 1e4, volts = T => amps(T) * T ** 1.2; near(Math.log(amps(2600) / amps(1300)) / Math.log(volts(2600) / volts(1300)), 0.55, 0.02);
});
test('lamp: with the voltmeter in the loop no current flows that the ammeter could show', () => { for (const circuit of ['swap', 'row']) { const c = K.carry('lamp', { amps: 0.4, s: 0 }, { ...K.sound('lamp'), circuit }); assert.ok(c.stuck); c.runs.forEach(r => assert.strictEqual(r.read[1], 0)); } });
test('wind: the first wind matters most, and the bubble never leaves the scale of 150 mm', () => {
  assert.strictEqual(K.WIND(0), 1); const w = K.WINDS.map(K.WIND); assert.ok(w[1] - w[0] > w[2] - w[1] && w[2] > w[1] && w[3] > w[2] && w[3] < 2.2, w);
  for (const levels of ['far', 'speed', 'one', 'days']) for (const keep of [[], ['light'], ['warm'], ['leaves'], ['light', 'warm', 'leaves']]) for (const wait of ['settle', 'hurry']) for (let s = 0; s < 1; s += 0.05) for (const r of run('wind', { base: 56, s }, { levels, keep, wait })) [r.read, ...r.others].forEach(v => assert.ok(v[0] >= 0 && v[1] > v[0] && v[1] <= 150, JSON.stringify([levels, keep, v])));
});
test('dough: more salt, less rise, and it never leaves the cylinder', () => {
  assert.strictEqual(K.SALTED(0), 1); near(K.SALTED(1.5), 0.94, 0.03); near(K.SALTED(3), 0.79, 0.03);   // measured: 0.96 to 0.98 and 0.78 to 0.84, see NOTES.md
  for (const levels of ['four', 'three', 'pinch', 'one']) for (const keep of [[], ['flour', 'warm'], ['size'], ['flour', 'warm', 'size']]) for (let s = 0; s < 1; s += 0.05) for (const r of run('dough', { rise: 130, s }, { levels, keep })) [r.read, ...r.others].forEach(v => assert.ok(v[1] >= v[0] && v[1] <= 168, JSON.stringify([levels, keep, v])));
});
test('a solid in water: what dissolves and what stays add up, and more dissolves in hot water', () => {
  for (const salt in K.SOLUBLE) { const S = K.SOLUBLE[salt], T = [20, 40, 50, 60, 100]; assert.ok(T.every((t, i) => !i || S[t] > S[T[i - 1]])); assert.ok(S[60] < K.LOT);
    for (const t of [40, 50, 60]) { const w = steps('solub', { salt, t }, 'water', 'warm', 'lot', 'filter', 'left', 'dish').state.weighed; near(w.left + w.dish, w.added, 1e-9); near(w.dish, S[t], 1e-9); const few = steps('solub', { salt, t }, 'water', 'warm', 'few').state.weighed.added; assert.ok(few > S[t] && few <= S[t] + 1, few); } }
});
test('blue crystals: the masses follow from the equation', () => {
  near(K.ACID * K.MOL.oxide, 3.98, 0.01); near(K.MOST, 12.5, 0.01); near(63.546 + 15.999, K.MOL.oxide, 0.01); near(63.546 + 32.06 + 4 * 15.999, K.MOL.white, 0.02); near(K.MOL.white + 5 * 18.015, K.MOL.crystals, 0.02);
  const h = { y: 80, s: 0 }, mass = (...l) => steps('make', h, ...l).runs.find(r => r.key === 'mass').read[0];
  near(mass('acid', 'warm', 'lots', 'filter', 'edge', 'blot'), 10, 0.05); near(mass('acid', 'warm', 'lots', 'filter', 'dry'), 0.05 * K.MOL.white, 0.05); near(mass('acid', 'warm', 'pinch', 'filter', 'edge', 'blot'), 10 * (1 / 79.55) / 0.05, 0.05);
});
test('a plan is ready only when every question has a choice', () => { for (const id of K.IDS) { assert.ok(!K.ready(id, K.empty(id))); assert.ok(K.ready(id, K.sound(id))); assert.strictEqual(K.carry(id, { room: 24, loss: 0.7, amps: 0.4, base: 50, rise: 100, salt: 'chloride', t: 50, y: 80, s: 0 }, K.sound(id)).stuck, null); } });
