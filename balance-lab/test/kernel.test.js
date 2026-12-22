// The physics is checked against known values and against what must never change: turning effects, energy and work.
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a} is not ${b}`);

test('the seesaw is level exactly when blocks × mark is the same on both sides', () => {
  for (let place = 1; place <= 6; place++) for (let blocks = 0; blocks <= 12; blocks++) for (const weight of [3, 4, 5, 6, 8]) for (const loadAt of [2, 3, 4, 6]) {
    const s = { blocks, place, weight, loadAt }, rest = K.restsAt(s);
    assert.strictEqual(Math.sign(rest), Math.sign(blocks * place - weight * loadAt));
    if (rest) assert.ok(Math.abs(rest) > 0.1, 'a beam that is not level can be seen to tilt');
  }
  assert.deepStrictEqual([1, 2, 3, 4, 5, 6].map(p => K.blocksFor(p, 4, 3)), [12, 6, 4, 3, null, 2]);
  assert.strictEqual(K.blocksFor(1, 8, 3), null, 'more blocks than there are');
});
test('the swinging beam comes to rest where the turning effects say', () => {
  for (const s of [{ blocks: 4, place: 3, weight: 4, loadAt: 3 }, { blocks: 5, place: 3, weight: 4, loadAt: 3 }, { blocks: 0, place: 1, weight: 4, loadAt: 3 }, { blocks: 12, place: 6, weight: 3, loadAt: 2 }]) {
    let v = { tilt: -K.STOP, turn: 0 };
    for (let i = 0; i < 8 * 120; i++) { v = K.swing(v, s, 1 / 120); assert.ok(Math.abs(v.tilt) <= K.STOP); }
    near(v.tilt, K.restsAt(s), 0.01, 'rest'); near(v.turn, 0, 0.02, 'still');
  }
});
test('more ropes share the load, and no pulley gives work for nothing', () => {
  for (const load of [6, 12, 18]) for (const wheels in K.PASSES) {
    const all = [1, 2, 3, 4].map(ropes => K.pulley({ ropes, load, wheels }));
    all.forEach(({ pull, rope }, i) => { assert.ok(pull * rope > load * 20, 'work in is more than work out'); assert.strictEqual(rope, 20 * (i + 1)); assert.ok(pull < 25, 'on the scale'); if (i) assert.ok(all[i - 1].pull - pull > 0.4); });
    assert.ok(Math.abs(all[3].pull / all[0].pull - 0.25) < Math.abs(all[3].pull / all[0].pull - 0.5), 'a quarter is the best answer');
  }
  near(K.pulley({ ropes: 1, load: 12, wheels: 'oiled' }).pull, 12.4, 0.05, 'one'); near(K.pulley({ ropes: 4, load: 12, wheels: 'oiled' }).pull, 3.37, 0.03, 'four');
});
test('perfect wheels and no block would share the load exactly', () => {
  const [oil, hook] = [K.PASSES.oiled, { ...K.HOOK }]; K.PASSES.oiled = 1; [2, 3, 4].forEach(n => { K.HOOK[n] = 0; });
  [1, 2, 3, 4].forEach(ropes => near(K.pulley({ ropes, load: 12, wheels: 'oiled' }).pull, 12 / ropes, 1e-9, ropes));
  K.PASSES.oiled = oil; Object.assign(K.HOOK, hook);
});
test('a ramp twice as long needs about half the pull, and never less work', () => {
  for (const height of [20, 30]) for (const load of [6, 12, 18]) {
    const pull = length => K.slope({ length, height, load }).pull;
    [40, 60].forEach(L => near(pull(2 * L) / pull(L), 0.5, 0.04, 'half'));
    [40, 60, 80, 120].forEach(L => { assert.ok(pull(L) * L > load * height && pull(L) < load); near(pull(L), load * height / L, load * 0.021, 'force along the ramp'); });
  }
  near(K.slope({ length: 60, height: 30, load: 12 }).angle, 30, 1e-9, 'angle');
});
test('a block slips when tan(angle) passes the grip, and rougher surfaces hold longer', () => {
  near(K.slipsAt({ surface: 'wood', base: 'wood' }), 21.8, 0.05, 'wood on wood');
  for (const base of ['wood', 'rubber']) { const a = ['ice', 'tray', 'wood', 'cloth', 'sand'].map(surface => K.slipsAt({ surface, base })); a.slice(1).forEach((x, i) => assert.ok(x > a[i] + 1, base + ' ' + a)); assert.ok(a[4] * 1.07 < 48, 'inside the range of the board'); }
  assert.ok(K.slid(25, 0.4, 1) > 0); assert.strictEqual(K.slid(10, 0.4, 1), 0);
});
test('the distance on the floor uses up the energy from the height, and is where the moving block stops', () => {
  for (const floor in K.FLOOR) for (const height of [10, 20, 30, 40]) {
    const s = { height, floor }, d = K.onFloor(s, 1.05), run = height / Math.tan(K.SLANT);
    near(height, K.SMOOTH * run + K.FLOOR[floor] * 1.05 * d, 1e-9, 'energy');
    const end = K.track(s, 1.05, 20); assert.ok(end.done); near(end.x, d, 1e-6, 'stops there');
    near(K.track(s, 1.05, 0).x, -run, 1e-9, 'starts on the ramp'); near(K.onFloor({ height: 2 * height, floor }) / K.onFloor(s), 2, 1e-9, 'twice as high, twice as far');
    let last = -1e9; for (let t = 0; t < 3; t += 0.01) { const { x } = K.track(s, 1.05, t); assert.ok(x >= last - 1e-9 && x - last < 1e9); last = x; }
  }
});
