// The picture must show the same thing as the scale. A pretend canvas writes down every line that is drawn.
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const D = require('../src/draw.js');
const E = require('../src/practicals.js');
function paper() {
  const lines = []; let now = [];
  const c = new Proxy({}, { get: (_, k) => (k === 'beginPath' ? () => { now = []; } : k === 'moveTo' || k === 'lineTo' ? (x, y) => now.push([x, y]) : k === 'stroke' ? () => lines.push(now) : k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : () => {}), set: () => true });
  return { c, lines };
}
test('knot: the two strings are drawn at the angle that the protractor shows', () => {
  for (const g of [D.TALL, D.WIDE]) for (const [P, Q] of E.PAIRS) for (const S of [3.2, 3.8, 4.4]) {
    const s = E.bench({ kind: 'knot', P, Q, S }), { c, lines } = paper(), a = K.lean(s); D.knotBench(c, g, s);
    // the strings meet at the knot, where the third one hangs straight down
    const down = lines.find(q => q.length === 2 && q[0][0] === q[1][0] && lines.filter(w => w.length === 2 && w[1][0] === q[0][0] && w[1][1] === q[0][1]).length === 2), [x, y] = down[0];
    const [l, r] = lines.filter(q => q.length === 2 && q[1][0] === x && q[1][1] === y).map(q => Math.atan2(Math.abs(q[0][0] - x), y - q[0][1]) / K.RAD);
    assert.ok(Math.abs(l - a.p) < 0.1 && Math.abs(r - a.q) < 0.1, `P ${P}, Q ${Q}, S ${S}: drawn ${l} and ${r}, true ${a.p} and ${a.q}`);
  }
});
