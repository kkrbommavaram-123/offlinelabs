// The science of the three benches against hand calculations and published results. Run: node --test electrodes-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a} is not ${b}`);
const melt = (stuff, check) => K.reading({ kind: 'melt', stuff, check }), gases = (liquid, check) => K.reading({ kind: 'gases', liquid, check }), copper = (pair, check, amps = 1.5, pure = 0.85) => K.reading({ kind: 'copper', pair, check, amps, pure });

test('melt: a salt conducts only when molten, a metal always, wax never', () => {
  const lamp = Object.fromEntries(K.SHELF.map(s => [s, melt(s, 'cold') + ' ' + melt(s, 'hot')]));
  assert.deepStrictEqual(lamp, { leadBromide: 'dark bright', zincChloride: 'dark bright', leadIodide: 'dark bright', tin: 'bright bright', wax: 'dark dark' });
});
test('melt: the halogen comes off at the positive rod and the metal forms at the negative one, but only from a salt', () => {
  assert.deepStrictEqual(K.SHELF.map(s => melt(s, 'plus')), ['brown', 'green', 'violet', 'nothing', 'nothing']); assert.deepStrictEqual(K.SHELF.map(s => melt(s, 'minus')), ['metal', 'metal', 'metal', 'nothing', 'nothing']);
});
test('melt: melting points as in the tables', () => { const want = { leadBromide: 370.6, zincChloride: 290, leadIodide: 402, tin: 231.9, wax: 58 }; for (const s of K.SHELF) near(melt(s, 'point'), want[s], 0.6, s); });
test('solutions: products as in the Cambridge syllabus and on chemguide', () => {
  assert.deepStrictEqual(K.RACK.map(l => K.LIQUIDS[l].plus + ' ' + K.LIQUIDS[l].minus), ['oxygen hydrogen', 'chlorine hydrogen', 'oxygen hydrogen', 'oxygen copper', 'chlorine copper']);
  for (const l of K.RACK) {
    const cl = K.LIQUIDS[l].plus === 'chlorine', cu = K.LIQUIDS[l].minus === 'copper';   // all tests at one electrode tell the same story
    assert.deepStrictEqual(K.AT_PLUS.map(c => gases(l, c)), cl ? ['pale', 'out', 'white'] : ['clear', 'relights', 'blue'], l); assert.deepStrictEqual(['seeM', 'flame'].map(c => gases(l, c)), cu ? ['copper', 'nogas'] : ['clear', 'pop'], l);
  }
  assert.deepStrictEqual(K.RACK.map(l => gases(l, 'paper')), ['red', 'purple', 'purple', 'orange', 'orange']);
});
test('copper: 1.5 A for one hour brings down 1.78 g, by Faraday', () => {
  near(copper('copper', 'gain') - 10, 1.5 * 3600 / 96485 / 2 * 63.55, 1e-9, 'gain'); near(copper('copper', 'gain'), 11.78, 0.005, 'gain'); for (const p of K.PAIRS) assert.strictEqual(copper(p, 'gain'), copper('copper', 'gain'), 'the other electrode does not matter');
});
test('copper: what the positive electrode loses', () => {
  near(10 - copper('copper', 'lost'), copper('copper', 'gain') - 10, 1e-9, 'pure copper'); near((copper('raw', 'gain') - 10) / (10 - copper('raw', 'lost')), 0.85, 1e-9, 'share of copper'); assert.ok(10 - copper('carbon', 'lost') < 0.05);
});
test('copper: the blue fades only with carbon, and never quite goes away', () => {
  assert.deepStrictEqual(K.PAIRS.map(p => copper(p, 'blue')), ['paler', 'same', 'same']); for (const amps of [1, 1.2, 1.8, 2]) { const s = K.left({ pair: 'carbon', amps }); assert.ok(s > 0.2 && s < 0.7, amps + ' A: ' + s); assert.strictEqual(K.left({ pair: 'raw', amps }), 1); }
});
