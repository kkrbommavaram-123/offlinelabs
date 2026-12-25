// The picture must show the same thing as the scale. A pretend canvas writes down every line and box that is drawn.
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const D = require('../src/draw.js');
const E = require('../src/practicals.js');
const P = E.PRACTICALS;
function paper() {
  const lines = [], boxes = [], state = {}; let now = [], box = null;
  const does = {
    beginPath: () => { now = []; box = null; }, moveTo: (x, y) => now.push([x, y]), lineTo: (x, y) => now.push([x, y]), stroke: () => lines.push({ at: now, color: state.strokeStyle }), roundRect: (...q) => { box = q; }, fill: () => { if (box) boxes.push(box); },
    createLinearGradient: () => ({ addColorStop() {} })
  };
  const c = new Proxy({}, { get: (_, k) => does[k] || (() => {}), set: (_, k, v) => { state[k] = v; return true; } });
  return { c, lines, boxes };
}
const G = [D.TALL, D.WIDE];
const drawn = (g, s) => { const p = paper(), to = D.BENCH[s.kind](p.c, g, g.strip ? g.strip[1] + g.strip[2] : 0, s, false); return { ...p, to }; };

test('half: the ray leaves at its true angle, and a crooked protractor does not bend it', () => {
  for (const g of G) for (const i of [0, 10, 25, 35]) for (const zero of [0, 3, 6]) {
    const s = { ...P.half.setup({ n: 1.5, zero }), i }, [X, Y] = g.half, { to } = drawn(g, s), r = Math.atan2(to[1] - Y, to[0] - X) / K.RAD;
    assert.ok(Math.abs(r - K.leaves(s)) < 0.01, `i = ${i}, zero = ${zero}: drawn at ${r}`);
  }
});
test('depth: the microscope never stands in the glass', () => {
  for (const g of G) for (let k = 0; k <= 5; k++) for (const n of [1.31, 1.52, 2.42]) for (const eye of ['cross', 'dust']) for (let up = 0; up < 9; up += 0.5) {
    const s = E.settle(E.bench({ kind: 'depth', n, k, eye })); s.at[eye] = s.base + up; const F = g.strip[1] + g.strip[2], { boxes } = drawn(g, s), top = F - 22 - K.deep(s) * 10, tube = boxes.filter(q => q[2] === 14 && q[3] === 14 && q[0] === 163);
    assert.strictEqual(tube.length, 1); assert.ok(tube[0][1] + 14 <= top, `${k} plates, n = ${n}, ${eye}, ${up} cm up: the tube ends at ${tube[0][1] + 14}, the glass at ${top}`);
  }
});
