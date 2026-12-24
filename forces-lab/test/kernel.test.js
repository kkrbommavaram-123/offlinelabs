// The laws against hand calculations. Run: node --test forces-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const near = (a, b, d, what) => assert.ok(Math.abs(a - b) <= d, `${what}: ${a} is not ${b}`);

test('metre rule: 200 g at 15 cm is balanced by 100 g at 30 cm, and the heavier side goes down', () => {
  const m = { load: 200, arm: 15, eff: 100, pos: 80, cog: 50 };
  assert.strictEqual(K.needs(m), 80); assert.ok(K.isLevel(m)); near(K.tilt(m), 0, 1e-9, 'level'); near(K.moment(200, 15), 29.4, 1e-9, 'N cm'); near(K.moment(100, 30), K.moment(200, 15), 1e-9, 'both moments');
  assert.ok(K.tilt({ ...m, pos: 81 }) > 0.5 && K.tilt({ ...m, pos: 79 }) < -0.5); assert.strictEqual(K.tilt({ ...m, pos: 99 }), 12); assert.ok(!K.isLevel({ ...m, pos: 80.3 })); assert.strictEqual(K.needs({ ...m, cog: 49.2 }), 79.2);
});
test('centre of gravity: a rectangle, a triangle, and an L-shape that has it outside the card', () => {
  const at = s => K.centre(K.SHAPES[s].shape); assert.deepStrictEqual(at('sheet'), { x: 6, y: 8 }); near(at('triangle').x, 19 / 3, 1e-9, 'x'); near(at('triangle').y, 5, 1e-9, 'y');
  near(at('corner').x, (42 * 7 + 39 * 1.5) / 81, 1e-9, 'L x'); near(at('corner').y, (42 * 1.5 + 39 * 9.5) / 81, 1e-9, 'L y'); assert.ok(at('corner').x > 3 + 1 && at('corner').y > 3 + 1, 'more than 1 cm outside both arms, so that it can be seen');
});
test('hanging card: hole, centre of gravity and mark lie on one line, and the lines meet at the centre', () => {
  for (const s in K.SHAPES) {
    const { shape, holes } = K.SHAPES[s], c = K.centre(shape), marks = holes.map((_, i) => K.plumb({ shape: s, hole: i + 1 }));
    marks.forEach((x, i) => { const [a, b] = holes[i]; assert.ok(x > 0.5 && x < shape[1][0] - 0.5, s + ' ' + x); near((c.x - a) * (0 - b) - (x - a) * (c.y - b), 0, 1e-9, s); });
    const q = K.meet(holes.map((o, i) => [o, marks[i]])); near(q.x, c.x, 1e-9, s); near(q.y, c.y, 1e-9, s);
  }
});
test('knot: 3 N and 4 N at a right angle hold 5 N, and the three pulls cancel', () => {
  near(K.resultant(3, 4, 90), 5, 1e-9, '3-4-5'); near(K.between({ P: 3, Q: 4, S: 5 }), 90, 1e-9, 'angle'); near(K.between({ P: 3, Q: 3, S: 3 }), 120, 1e-9, 'three equal pulls');
  for (const [P, Q, S] of [[2.5, 2.5, 4], [2, 3, 3.4], [3, 3.5, 3.2], [3, 4, 3.5], [4, 4, 5]]) { const a = K.lean({ P, Q, S }), s = v => Math.sin(v * K.RAD), c = v => Math.cos(v * K.RAD); near(P * s(a.p), Q * s(a.q), 1e-9, 'sideways'); near(P * c(a.p) + Q * c(a.q), S, 1e-9, 'upwards'); assert.ok(a.p < 80 && a.q < 80); near(K.resultant(P, Q, K.between({ P, Q, S })), S, 1e-9, 'back again'); }
});
test('block: it slips at mu × the pressing force, whatever the time, and the pointer stays at the highest pull', () => {
  const m = { base: 'wood', block: 2, put: 3, phase: 'running', time: 1 }; near(K.limit(m), 2, 1e-9, '0.4 × 5 N'); assert.ok(K.pull(m) < 2 && K.slid(m) === 0); const end = { ...m, time: 9, phase: 'stopped' }; near(K.highest(end), 2, 1e-9, 'highest'); near(K.pull(end), 1.6, 1e-9, 'sliding'); assert.strictEqual(K.slid(end), 1);
  assert.strictEqual(K.highest({ ...m, phase: 'ready' }), 0); assert.ok(K.limit({ ...m, base: 'rollers' }) < K.limit({ ...m, base: 'glass' }) / 5);
});
test('slope: 5 N at 30° needs 2.5 N along the slope, and the two parts give back the weight', () => {
  near(K.along({ W: 5, angle: 30 }), 2.5, 1e-9, 'along'); near(Math.hypot(K.along({ W: 5, angle: 37 }), K.into({ W: 5, angle: 37 })), 5, 1e-9, 'both parts'); assert.strictEqual(K.along({ W: 5, angle: 0 }), 0);
});
test('beam balance: the set of weights makes every tenth of a gram up to 111 g, and the pointer goes away from the heavier pan', () => {
  for (let v = 0; v <= 1110; v++) assert.strictEqual(K.sum({ used: K.weigh(v / 10) }), v / 10);
  const m = { box: 20, ball: 'glass', n: 2, rest: 9.5, used: K.weigh(30.4) }; assert.ok(K.isEven(m)); near(K.needle(m), 9.5, 1e-9, 'rest'); assert.ok(K.needle({ ...m, used: K.weigh(30.5) }) < 9 && K.needle({ ...m, used: K.weigh(30.3) }) > 10); assert.ok(!K.isEven({ ...m, used: K.weigh(30.3) }));
  for (const rest of [8, 12]) for (const used of [K.weigh(0), K.weigh(111)]) { const q = K.needle({ ...m, rest, used }); assert.ok(q >= 0 && q <= 20, 'off the scale: ' + q); }
});
