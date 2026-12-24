// Every slide can be made from any seed, and the finder leads to the part that it names. Run: node --test slides-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const S = require('../src/slides.js');
const options = { dleaf: [{ flip: 0 }, { flip: 1 }], mleaf: [{ flip: 0 }, { flip: 1 }], meiosis: [{ n: 6, order: [3, 1, 4, 0, 2] }, { n: 10, order: [4, 3, 2, 1, 0] }] };

test('the finder of every slide leads to the part it names', () => {
  for (const type of S.ALL) for (const o of options[type] || [{}]) for (let seed = 1; seed < 500; seed += 37) {
    const s = S.slide(type, seed, o); assert.ok(Object.keys(s.find).length, type);
    for (const [part, p] of Object.entries(s.find)) { assert.ok(p.every(Number.isFinite), `${type} ${seed} ${part}`); assert.strictEqual(s.part(...p), part, `${type} ${seed} ${JSON.stringify(o)}`); }
  }
});
test('sections: the whole slide is all of it, and the middle of the maize root and of the sunflower stem shows only soft cells', () => {
  const K = require('../src/kernel.js');
  for (const type of ['droot', 'mroot', 'dstem', 'mstem']) for (let seed = 1; seed < 500; seed += 37) {
    const s = S.slide(type, seed, {}), { whole, centre } = K.VIEW[type], r = centre[1] / 2; assert.ok(whole[1] > 2 * s.R, type + ': the slide is wider than the picture');
    const pipes = (s.xylem || []).some(p => Math.hypot(p.x, p.y) - p.r < r) || (s.bundles || []).some(b => Math.hypot(b.x, b.y) - b.r < r); assert.strictEqual(pipes, K.TRUTH.section.centre[type] !== 'soft', type + ' ' + seed);
  }
});
