// Kernel tests against hand calculations and conservation laws. Run: node --test redox-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: got ${a}, expected ${b} +/- ${tol}`);
// Titrate by drops, waiting for each to fade, until pink lasts `wait` seconds. Returns mL.
function titrate(f, M, { drop = 0.05, wait = 30, heat = null } = {}) {
  let mL = 0;
  for (; mL < 50; mL += drop) {
    if (K.pink(f)) { let t = 0; while (t < wait && K.pink(f)) { if (heat) f.T = heat; K.step(f, 0.25); t += 0.25; } if (K.pink(f)) return mL; }
    K.pour(f, drop, M);
    if (heat) f.T = heat; K.step(f, 0.25);
  }
  return mL;
}

test('exact volumes match the balanced equations', () => {
  near(K.exact('oxalic', 0.1, 10, 0.02), 20, 1e-9, '2 MnO4 : 5 oxalic acid');
  near(K.exact('iron', 0.1, 10, 0.02), 10, 1e-9, '1 MnO4 : 5 iron(II)');
  near(K.exact('peroxide', 0.05, 20, 0.02), 20, 1e-9, '2 MnO4 : 5 hydrogen peroxide');
});
test('electrons and manganese are conserved, whatever the acid, the heat and the drops', () => {
  for (const s in K.SAMPLES) for (const acid of K.ACIDS) {
    const f = K.flask(s, 0.1, 10, acid);
    for (let i = 0; i < 400; i++) {
      K.pour(f, 0.1, 0.02); K.step(f, 0.05 + (i % 7) * 0.3, i < 60 ? 2 : 0);
      const a = K.account(f);
      near(a.given, a.taken, 1e-9, `${s} ${acid} electrons`); near(a.manganese, f.added, 1e-9, `${s} ${acid} manganese`);
      ['left', 'mn7', 'mn4', 'mn2'].forEach(k => assert.ok(f[k] >= 0, k));
    }
  }
});
test('the end point is within a drop or two of the exact volume', () => {
  near(titrate(K.flask('oxalic', 0.1, 10, 'sulphuric'), 0.02, { heat: 60 }), 20, 0.11, 'oxalic, warm');
  near(titrate(K.flask('iron', 0.1, 10, 'sulphuric'), 0.02), 10, 0.11, 'iron');
  near(titrate(K.flask('iron', 0.0215, 25, 'sulphuric'), 0.005), 21.5, 0.13, 'tablet');
  near(titrate(K.flask('peroxide', 0.035, 25, 'sulphuric'), 0.02), 17.5, 0.11, 'peroxide');
});
test('the wrong acid gives the wrong answer, in the known direction', () => {
  const run = acid => titrate(K.flask('iron', 0.1, 10, acid), 0.02);
  assert.ok(run('hydrochloric') > 10.3, 'chloride uses permanganate'); assert.ok(run('nitric') < 9.6, 'nitric acid uses iron(II)');
  const f = K.flask('iron', 0.1, 10, 'none'); for (let i = 0; i < 100; i++) { K.pour(f, 0.1, 0.02); K.step(f, 1); }
  assert.ok(f.mn4 > 0.1 && f.left > 0.2, 'without acid: brown, and more permanganate is needed');
  const g = K.flask('iron', 0.1, 10, 'sulphuric'); K.pour(g, 9, 0.02); K.step(g, 5); assert.ok(g.mn4 / g.mn2 < 0.001, 'no brown with enough acid');
});
test('oxalic acid: slow when cold, quick when warm, and quicker once manganese(II) is there', () => {
  const fade = (T, before) => { const f = K.flask('oxalic', 0.1, 10, 'sulphuric'); f.T = T; if (before) { K.pour(f, before, 0.02); K.settle(f); } K.pour(f, 0.05, 0.02); let t = 0; while (K.pink(f) && t < 2000) { f.T = T; K.step(f, 0.1); t += 0.1; } return t; };
  assert.ok(fade(25) > 60, 'first drop, cold: ' + fade(25)); assert.ok(fade(60) < 15, 'first drop, warm: ' + fade(60));
  assert.ok(fade(60, 5) < fade(60) / 5, 'after 5 mL');
});
test('oxalic acid that is too hot is lost, and a warm one is not', () => {
  const lost = T => { const f = K.flask('oxalic', 0.1, 10, 'sulphuric'); for (let i = 0; i < 120; i++) { f.T = T; K.step(f, 1); } return f.lost; };
  assert.ok(lost(60) < 0.002 && lost(95) > 0.03, lost(60) + ' ' + lost(95));
});
test('the result does not depend on the time step', () => {
  const run = dt => { const f = K.flask('oxalic', 0.1, 10, 'sulphuric'); f.T = 45; K.pour(f, 1, 0.02); for (let t = 0; t < 20 - 1e-9; t += dt) K.step(f, dt); return f.mn7; };
  near(run(0.1), run(0.002), 0.02 * 0.03, 'permanganate left after 20 s');
});
test('potential of the platinum wire', () => {
  near(K.potential(0.1, 10, 0.02, 5, 1), 0.68, 1e-4, 'half way: the potential of the iron couple');
  near(K.potential(0.1, 10, 0.02, 10, 1), (0.68 + 5 * 1.507) / 6, 1e-3, 'at the exact volume, pH 0');
  near(K.potential(0.1, 10, 0.02, 20, 1), 1.507, 1e-3, 'at twice the exact volume');
  let last = 0; for (let v = 0.05; v < 30; v += 0.05) { const E = K.potential(0.1, 10, 0.02, v, 0.3); assert.ok(E >= last); last = E; }
});
test('sulphuric acid: free acid lies between one and two protons', () => {
  const f = K.flask('iron', 0.1, 10, 'sulphuric'), H = K.acidity(f);
  assert.ok(H > 0.5 && H < 0.55, String(H)); near(H * (H - 0.5) / (1 - H), 0.012, 1e-6, 'second step');
});
test('colours', () => {
  const f = K.flask('oxalic', 0.1, 10, 'sulphuric');
  assert.deepStrictEqual(K.colour(f, 5), [255, 255, 255]);
  K.pour(f, 20, 0.02); K.settle(f); K.pour(f, 0.05, 0.02);
  const [r, g, b] = K.colour(f, 3); assert.ok(r > 245 && g < 215 && g > 150 && b > g + 20, 'pale pink after one drop: ' + [r, g, b]);
});
