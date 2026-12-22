// Optics and cell checks. Run: node --test microscope-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const S = require('../src/slides.js');
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, (msg || '') + ' ' + a + ' vs ' + b);
const [low, mid, high] = K.OBJECTIVES;

test('field, power and scale match a school microscope', () => {
  assert.deepStrictEqual(K.OBJECTIVES.map(K.power), [40, 100, 400]);
  assert.deepStrictEqual(K.OBJECTIVES.map(K.field), [4500, 1800, 450]);
  near(K.fieldArea(high), 0.159, 0.0005);
  assert.deepStrictEqual(K.OBJECTIVES.map(o => K.perDivision(o)), [25, 10, 2.5]);
});

test('resolution is the Rayleigh limit with an open diaphragm and gets worse when it closes', () => {
  near(K.resolution(high, 1), 0.61 * 0.55 / 0.65, 1e-12);
  K.OBJECTIVES.forEach(o => { assert.ok(K.resolution(o, 0.3) > K.resolution(o, 1)); assert.ok(K.depth(o, 0.3) > K.depth(o, 1)); });
});

test('a stronger lens sees finer detail in a thinner slice, and blurs sooner', () => {
  assert.ok(K.resolution(low, 0.7) > K.resolution(mid, 0.7) && K.resolution(mid, 0.7) > K.resolution(high, 0.7));
  assert.ok(K.depth(low, 0.7) > 40 && K.depth(high, 0.7) < 3);
  near(K.spread(high, 1, 10), 10 * Math.tan(Math.asin(0.65)), 1e-9);
  assert.ok(K.blur(high, 0.7, 20) > 3 * K.blur(low, 0.7, 20) / 2);
});

test('only the 40x lens can reach the slide, and it looks darker', () => {
  assert.ok(K.touches(high, 700, 0)); assert.ok(!K.touches(high, 500, 0)); assert.ok(!K.touches(mid, 1200, 0));
  assert.ok(K.brightness(high, 0.7, 0.7) < K.brightness(mid, 0.7, 0.7));
});

test('sap: sugar times volume stays the same while water leaves', () => {
  assert.strictEqual(K.protoplast(0.3, 0.2), 1);
  for (const out of [0.35, 0.5, 0.7]) near(K.protoplast(0.3, out) * out, 0.3, 1e-12);
  near(K.waterPotential(0.3), -0.748, 0.001);
});

test('the same seed grows the same slide', () => {
  const o = { density: 80, sap: 0.3, sugar: 0.3, mix: [0.8, 0.1, 0.04, 0.03, 0.03], rate: 4, t: 60 };
  S.TYPES.forEach(t => assert.deepStrictEqual(S.slide(t, 11, o).cells, S.slide(t, 11, o).cells));
});

test('leaf: stomata have the density asked for, and never touch', () => {
  for (const density of [25, 60, 100]) {
    let n = 0, area = 0;
    for (let seed = 1; seed < 8; seed++) { const s = S.slide('leaf', seed, { density }); for (const x of [-700, 0, 700]) for (const y of [-450, 0, 450]) { n += s.within(x, y, 225).length; area += K.fieldArea(high); } }
    near(n / area / density, 1, 0.12, 'density');
  }
  const p = S.slide('leaf', 3, { density: 100 }).items;
  p.forEach((a, i) => p.slice(i + 1).forEach(b => assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > 36)));
});

test('root tip: phases appear in the shares asked for', () => {
  const mix = [0.75, 0.12, 0.05, 0.03, 0.05], n = [0, 0, 0, 0, 0]; let all = 0;
  for (let seed = 1; seed < 6; seed++) S.slide('root', seed, { mix }).cells.forEach(c => { n[c.state]++; all++; });
  mix.forEach((m, i) => near(n[i] / all, m, 0.02));
});

test('half of the Rhoeo cells are plasmolysed when the solution is as strong as the mean sap', () => {
  const c = S.slide('rhoeo', 4, { sap: 0.32, sugar: 0.32 }).cells;
  near(c.filter(q => q.state === 0).length / c.length, 0.5, 0.05);
});

test('a turned slide still knows what lies where', () => {
  const s = S.slide('onion', 5, { rot: 0.7 }), c = s.cells[200], at = s.world(c.x, c.y);
  assert.strictEqual(s.hitAt(...at).id, c.id);
  assert.strictEqual(s.partAt(...s.world(c.nx, c.ny)), 'nucleus');
});
