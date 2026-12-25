// The numbers on the reading pages about genes, cells that divide, yeast and enzymes: they follow from each other and agree with the labs.
const test = require('node:test');
const assert = require('node:assert');
const { said, text, column, near } = require('./said.js');
const lab = name => require(`../../${name}-lab/src/kernel.js`);

test('doubling: bacteria and cells', () => {
  const [every] = said('multiply', 'p2'), hours = ['c1', 'c2', 'c3'].map(k => said('multiply', k)[0]);
  assert.deepStrictEqual(column('multiply', 1), hours.map(h => 2 ** (h * 60 / every)));
  assert.strictEqual(said('multiply', 'a3')[0], 2 ** said('multiply', 'q3')[0]);
  assert.strictEqual(said('newlife', 'a1')[0], 2 ** 3); assert.match(text('newlife', 'q1'), /three times/);
});

test('chromosomes and the size of cells', () => {
  const [all, pairs, egg] = said('meiosis', 'p1'); assert.deepStrictEqual([all, egg], [2 * pairs, pairs]);
  assert.deepStrictEqual([column('meiosis', 1), column('meiosis', 2)].map(c => c.slice(0, 2)), [[2, all], [4, pairs]]);
  assert.strictEqual(said('meiosis', 'd1')[0], pairs); assert.ok(2 ** pairs > 8e6 && 2 ** pairs < 9e6); assert.match(text('meiosis', 'd1'), /eight million/);
  assert.strictEqual(said('meiosis', 'a1')[0], said('meiosis', 'q1')[0] / 2); assert.deepStrictEqual([said('meiosis', 'q3')[0], said('meiosis', 'a3')[0]], [all, 2 * all]);
  const [egg2] = said('newlife', 'k1t'), [sperm, times] = said('newlife', 'd1'); near(egg2 / sperm, times, 1e-9);
});

test('Mendel’s peas, and the ratios that he found', () => {
  const [yellow, green, ratio] = column('inherit', 1); near(yellow / green, ratio, 0.005);
  const { square } = lab('traits'), looks = square('colour', 'Yy', 'Yy').filter(p => p === 'yy').length; assert.strictEqual(looks, 1);   // one of four
  const counted = column('twotraits', 1), rule = column('twotraits', 2), sum = l => l.reduce((a, b) => a + b, 0), [seeds] = said('twotraits', 'p2');
  assert.deepStrictEqual([sum(counted), sum(rule)], [seeds, seeds]); [9, 3, 3, 1].forEach((n, i) => near(rule[i], seeds * n / 16, 0.5));
  const [n, round, wrinkled, round2, ry, rg, wrinkled2, wy, wg] = said('twotraits', 'p1');
  assert.deepStrictEqual([round + wrinkled, round2, ry + rg, wrinkled2, wy + wg, [ry, rg, wy, wg]], [n, round, round, wrinkled, wrinkled, said('twotraits', 'h1')]);
  assert.strictEqual(said('twotraits', 'q1')[0] / 16, said('twotraits', 'a1')[0]);
});

test('families and blood groups', () => {
  const [one, four, percent] = said('familytree', 'd1'); near(100 * one / four, percent, 1e-9); assert.deepStrictEqual(said('familytree', 'd2'), [50]);
  const forms = ['A', 'B', 'O'], pairs = forms.flatMap((a, i) => forms.slice(i).map(b => a + b)), group = p => (p === 'AB' ? 'AB' : p.replace('O', '')[0]);
  assert.deepStrictEqual(said('variation', 'd1'), [pairs.length, new Set(pairs.map(group)).size]);
});

test('yeast, catalase and the wash agree with their labs', () => {
  const { shade } = lab('catalyst'), at = t => shade({ t, bio: 1, best: 50 }); assert.deepStrictEqual(said('washpowder', 'fig'), [20, 50, 80]);
  assert.ok(at(20) > 7 && at(50) < 2 && at(80) > 7, 'only the cloth in the middle is almost clean');
  const [cold, hot, more, mild, less] = said('washpowder', 'd2'); assert.deepStrictEqual([hot - cold, mild - cold], [more, less]); near(more / less, said('washpowder', 'd2').at(-1), 0.01);
  assert.match(text('ferment', 'c1'), /slowly/); assert.match(text('ferment', 'c2'), /fastest/); assert.match(text('ferment', 'c3'), /dies/);
  const { foam } = lab('respire'), gas = t => foam({ n: 1, t, best: 39, top: 40, food: 'sugar' }); assert.ok(gas(40) > 3 * gas(10) && gas(60) < 0.05 * gas(40));
});

test('the equations are balanced', () => {
  function atoms(side) {   // '2 C₂H₅OH + 2 CO₂' becomes { C: 6, H: 12, O: 6 }
    const n = {};
    for (const part of side.replace(/[₀-₉]/g, d => '₀₁₂₃₄₅₆₇₈₉'.indexOf(d)).split(' + ')) {
      const [, times, formula] = part.match(/^(?:(\d+) )?(.*)$/);
      for (const [, element, many] of formula.matchAll(/([A-Z][a-z]?)(\d*)/g)) n[element] = (n[element] || 0) + (times || 1) * (many || 1);
    }
    return n;
  }
  for (const [id, key] of [['ferment', 'd1'], ['catalase', 'd1']]) { const [, left, right] = text(id, key).match(/is (.*?) → (.*?)\. /); assert.deepStrictEqual(atoms(left), atoms(right), id); }
});
