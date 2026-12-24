// The laws against hand calculations. Run: node --test magnets-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const near = (a, b, d, what) => assert.ok(Math.abs(a - b) <= d, `${what}: ${a} is not ${b}`);

test('paper: a needle points away from the north pole and towards the south pole, and the field falls with the square', () => {
  const m = { set: 'one', north: 'A' }; assert.ok(Math.abs(K.points(m, -9, 0)) > 179, 'left of the north end'); assert.ok(Math.abs(K.points(m, 9, 0)) > 179, 'right of the south end: towards it'); near(K.points(m, 0, 5), 0, 1e-9, 'above the middle: from north to south');
  near(K.points({ ...m, north: 'B' }, 0, 5), 180, 1e-9, 'turned round'); const at = (x, y) => K.strength({ set: 'one', north: 'A' }, x, y); near(at(-K.HALF - 1, 0), 12 - 12 / (2 * K.HALF + 1) ** 2, 1e-9, 'by hand, 1 cm from the pole');
  const two = set => K.strength({ set, north: 'A' }, 0, 0); assert.ok(two('repel') < 1e-9 && two('attract') > 0.5, 'between like poles there is a place without field');
});
test('paper: the first dot lies on the line with the asked height, and dots drawn with care follow it', () => {
  for (let high = 3.5; high <= 5.5; high += 0.1) for (const north of ['A', 'B']) {
    const m = { set: 'one', north, dots: [K.firstDot(high)], turn: 90 }, p = K.trace(m, ...m.dots[0], 12, 12); near(Math.max(...p.map(q => q[1])), high, 0.01, 'height'); near(Math.hypot(m.dots[0][0] + K.HALF, m.dots[0][1]), 2.2, 1e-9, 'distance to the pole');
    for (let n = 0; !K.home(m); n++) { assert.ok(n < 9, 'the line comes home'); m.turn = K.settle(m); near(K.off(m), 0, 1e-6, 'the needle lies on the dot'); assert.ok(!K.back(m), 'forwards'); const d = K.next(m); near(Math.hypot(d[0] - m.dots[n][0], d[1] - m.dots[n][1]), K.NEEDLE, 1e-6, 'one needle further'); m.dots.push(d); }
    assert.ok(m.dots.length >= 5); assert.ok(K.back({ ...m, dots: m.dots.slice(0, 3), turn: (Math.atan2(m.dots[1][1] - m.dots[2][1], m.dots[1][0] - m.dots[2][0]) / K.RAD + 360) % 360 }), 'back to the dot before');
  }
});
test('wire: 5 wires with 2 A at 10 cm give 20 µT, and a field like that of the Earth turns the needle by 45°', () => {
  const m = { I: 2, far: 10, earth: 20, way: 'up' }; near(K.around(m), 5 * 4e-7 * Math.PI * 2 / (2 * Math.PI * 0.1) * 1e6, 1e-9, 'µ₀ I ÷ 2πr'); near(K.swing(m), 45, 1e-9, 'swing');
  assert.ok(K.needle(m, 0, 10) < 0, 'current towards us, north of the wire: the field goes to the west (right-hand rule)'); assert.ok(K.needle({ ...m, way: 'down' }, 0, 10) > 0); near(K.needle({ ...m, I: 0 }, 3, 4), 0, 1e-9, 'no current: north'); near(K.needle({ ...m, earth: 0 }, 10, 0), 0, 1e-9, 'east of the wire the field goes north');
});
test('coil: 400 turns on 20 cm with 2 A give almost 5 mT in the middle and half of it at an end', () => {
  const m = { N: 400, I: 2, way: 'up' }; near(K.mid(m), 5.03 * 0.97, 0.01, 'middle'); near(K.end(m) / K.mid(m), 0.5, 0.02, 'end'); assert.ok(Math.abs(K.coilField(m, -15, 0)) > 179, 'north on the left when the current goes up at the front'); near(K.coilField(m, 0, 9), 0, 1e-9, 'beside the coil: from north to south'); near(K.coilField({ ...m, way: 'down' }, 15, 0), 0, 1e-9, 'turned round');
});
test('electromagnet: twice the current or twice the turns pull four times as hard, and wood does not pull', () => { const m = { k: 1.3, N: 400, I: 1, core: 'iron' }; near(K.pull({ ...m, I: 2 }), 4 * 1.3, 1e-9, 'current'); near(K.pull({ ...m, N: 200 }), 1.3 / 4, 1e-9, 'turns'); assert.strictEqual(K.pull({ ...m, core: 'none' }), 0); near(K.pulled({ ...m, time: 3 }), 1.3, 1e-9, 'greatest'); });
test('wire between magnets: 100 mT, 3 A and 5 cm give 15 mN or 1.53 g', () => { const m = { B: 100, I: 3, L: 5, way: 'up' }; near(K.push(m), 15 / 9.81, 1e-9, 'g'); near(K.push({ ...m, way: 'down' }), -15 / 9.81, 1e-9, 'the other way'); });
test('magnet and coil: 200 turns at 0.5 m/s give 0.2 V, first one way and then the other, and nothing at rest', () => {
  const m = { N: 200, v: 0.5, lead: 'N', phase: 'running' }, end = 2 * K.FAR / 50, all = Array.from({ length: 500 }, (_, i) => K.emf({ ...m, time: end * i / 499 })), top = Math.max(...all); near(top, 0.2, 0.003, 'top'); near(Math.min(...all), -top, 0.001, 'second swing'); assert.ok(all.indexOf(top) < all.indexOf(Math.min(...all)));
  near(K.peak({ ...m, time: end }), top, 0.001, 'pointer'); assert.strictEqual(K.peak({ ...m, time: 0 }), 0); assert.strictEqual(K.emf({ ...m, time: 0.2, phase: 'paused' }), 0); near(K.peak({ ...m, lead: 'S', time: end }), -top, 0.001, 'south first');
});
test('coil on alternating current: 10 Ω and 60 mH at 50 Hz, by hand', () => { const m = { R: 10, mH: 60, f: 50, V: 10, supply: 'ac' }; near(K.reactance(m), 18.85, 0.01, 'X'); near(K.impede(m), 21.34, 0.01, 'Z'); near(K.current(m), 0.469, 0.001, 'I'); near(K.current({ ...m, supply: 'dc' }), 1, 1e-9, 'direct'); near(K.impede({ ...m, f: 0 }), 10, 1e-9, 'no change, no reactance'); });
test('electroscope: like charge opens the leaf, unlike charge and no charge close it, and a finger charges it the other way round', () => {
  for (const Q of [0.5, -0.5, 0.66, -0.66]) { const at = ball => K.leaf({ Q, ball, near: true }), rest = K.leaf({ Q, near: false }), same = Q > 0 ? 'pos' : 'neg', other = Q > 0 ? 'neg' : 'pos'; assert.ok(at(same) > rest + 5 && at(other) < rest - 5 && at('none') < rest - 5, String(Q)); }
  const m = { Q: 0, rod: 'polythene', rubbed: true, near: true }; assert.ok(K.leaf(m) > 15, 'influence'); K.finger(m); near(K.leaf(m), 0, 1e-9, 'the finger lets the leaf fall'); m.near = false; assert.ok(m.Q > 0 && K.leaf(m) > 15, 'charged the other way round'); K.finger(m); assert.strictEqual(m.Q, 0);
  K.roll(m); assert.ok(m.Q < 0, 'the charge of the rod'); m.rod = 'copper'; K.roll(m); assert.strictEqual(m.Q, 0);
});
test('a line from halfway between two like poles stops in the middle, where there is no field', () => {
  for (const y of [-6, 4]) { const p = K.trace({ set: 'repel', north: 'A' }, 0, y, 12, 10), end = p.reduce((a, q) => (Math.abs(q[1]) < Math.abs(a[1]) ? q : a)); near(Math.hypot(...end), 0, 0.15, 'the middle'); assert.ok(p.every(q => Math.abs(q[0]) < 0.15), 'no corner'); }
});
