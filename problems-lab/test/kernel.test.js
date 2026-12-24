// Kernel tests against hand calculations and conservation laws. Run: node --test problems-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: got ${a}, expected ${b} +/- ${tol}`);
const usual = (job, more) => { const j = K.JOBS[job]; return Object.assign({ job, C: j.C[3], C2: j.C2 ? j.C2[3] : 0, V: 25, M: j.M[3], ind: job === 'soda' ? 'mo' : 'phen', acid: 'tartaric', phos: true }, more); };
// Titrate by drops until the colour changes; `stops` is 2 for the carbonate mixture. Returns the volumes in mL.
function titrate(s, stops = 1, starchAt = 1e-3) {
  const f = K.flask(s), out = [];
  for (let mL = 0; mL < 50 && out.length < stops; mL += 0.05) {
    if (K.reached(f, out.length) && !(f.held > 0)) { out.push(mL); if (stops > 1) f.ind.push('mo'); if (out.length === stops) break; }
    K.pour(f, 0.05, s.M); K.step(f, 2);
    if (f.kind === 'iodine' && f.iodine / f.vol < starchAt) K.addStarch(f);
  }
  return out;
}

test('exact volumes follow from the balanced equations', () => {
  near(K.exact(usual('soda', { C: 0.04 }))[0], 20, 1e-9, '2 HCl : 1 Na2CO3');
  near(K.exact(usual('acid', { C: 0.04, acid: 'citric' }))[0], 30, 1e-9, '3 NaOH : 1 citric acid');
  near(K.exact(usual('chalk', { C: 0.08 }))[0], 20, 1e-9, '1 NaOH : 1 HCl');
  near(K.exact(usual('lime', { C: 0.02 }))[0], 20, 1e-9, '2 HCl : 1 Ca(OH)2');
  near(K.exact(usual('iodine', { C: 0.04 }))[0], 20, 1e-9, '2 thiosulfate : 1 iodine');
  near(K.exact(usual('iron', { C: 0.09 }))[0], 25, 1e-9, '1 dichromate : 6 iron(II)');
  const [a, b] = K.exact(usual('pair', { C: 0.03, C2: 0.02 })); near(a, 7.5, 1e-9, 'first end point'); near(b, 20, 1e-9, 'second end point');
});
test('pH agrees with hand calculations', () => {
  const f = K.flask(usual('soda')), at = (s, mL) => { const g = K.flask(s); K.pour(g, mL, s.M); return K.pH(g); };
  near(K.pH(f), 11.35, 0.05, '0.025 mol/L sodium carbonate: pH = 7 + (10.33 + log c) / 2');
  near(at(usual('soda'), 10), 8.34, 0.05, 'hydrogencarbonate: half of pK1 + pK2');
  near(at(usual('soda'), 20), 4.03, 0.06, 'carbonic acid');
  near(at(usual('acid', { acid: 'ethanoic' }), 5), 4.756, 0.02, 'half neutralised: pH = pKa');
  near(at(usual('chalk', { C: 0.1 }), 25), 7, 0.01, 'strong acid and strong base');
});
test('every right indicator changes within a drop or two of the exact point', () => {
  const off = (s, n, a) => titrate(s, n).forEach((v, i) => near(v, K.exact(s)[i], a, `${s.job} ${s.acid} ${s.ind}, end point ${i + 1}`));
  off(usual('soda'), 1, 0.13); off(usual('iodine'), 1, 0.11); off(usual('iron'), 1, 0.11); off(usual('pair'), 2, 0.2);
  for (const acid in K.ACIDS) off(usual('acid', { acid }), 1, 0.11);
  for (const ind of ['phen', 'mo', 'btb']) ['chalk', 'lime'].forEach(job => off(usual(job, { ind }), 1, 0.11));
});
test('a wrong indicator is wrong in the known direction', () => {
  near(titrate(usual('soda', { ind: 'phen' }))[0], 10, 0.2, 'phenolphthalein sees half of the carbonate');
  for (const acid in K.ACIDS) assert.ok(titrate(usual('acid', { acid, ind: 'mo' }))[0] < K.exact(usual('acid', { acid }))[0] - 1, acid + ' with methyl orange');
  const s = usual('iron', { phos: false }), f = K.flask(s); let mL = 0; while (K.violet(f) < 0.03) { K.pour(f, 0.05, s.M); mL += 0.05; }
  assert.ok(mL < K.exact(s)[0], 'without phosphoric acid the violet starts too early');
});
test('starch: too early gives too much, late gives the right volume', () => {
  const s = usual('iodine'), quick = early => { const f = K.flask(s); if (early) K.addStarch(f); let mL = 0; while (f.iodine / f.vol > 4e-6 && mL < 50) { K.pour(f, 0.05, s.M); K.step(f, 0.2); mL += 0.05; } return [f, mL]; };
  const [f] = quick(true); assert.ok(f.held > 0, 'starch still holds iodine when the free iodine is gone');
  const g = K.flask(s); while (g.iodine / g.vol > 1e-3) K.pour(g, 0.05, s.M); K.addStarch(g); assert.strictEqual(g.held, 0); assert.strictEqual(g.early, false);
});
test('electrons and iodine are conserved, whatever the drops', () => {
  for (const size of [0.05, 0.37, 2]) {
    const f = K.flask(usual('iodine')), g = K.flask(usual('iron')); K.addStarch(f);
    for (let v = 0; v < 40; v += size) {
      K.pour(f, size, 0.1); K.step(f, 1.7); K.pour(g, size, 0.015);
      near(f.iodine + f.held + f.made, f.start, 1e-9, 'iodine'); near(2 * f.made + f.thio, f.added, 1e-9, 'electrons of thiosulfate');
      near(g.fe2 + g.fe3, g.start, 1e-9, 'iron'); near(g.cr6 + g.cr3 / 2, g.added, 1e-9, 'dichromate'); near(3 * g.cr3, g.fe3, 1e-9, 'electrons of iron');
    }
  }
});
test('calcium hydroxide dissolves less in warm water, as in the table', () => {
  K.LIME.forEach(([T, g]) => near(K.limeAt(T), g, 1e-12, T + ' °C')); near(K.limeAt(25), 1.665, 1e-9, '25 °C');
  for (let T = 1; T <= 40; T++) assert.ok(K.limeAt(T) < K.limeAt(T - 1));
});
test('the colours are the ones in the instructions', () => {
  const at = (s, mL, add) => { const f = K.flask(s); if (add) add(f); K.pour(f, mL, s.M); return K.colour(f); };
  const pale = c => Math.min(...c) > 225;
  let c = at(usual('soda'), 5); assert.ok(c[0] > 240 && c[1] > 190 && c[2] < 90, 'yellow ' + c);
  c = at(usual('soda'), 22); assert.ok(c[0] > 230 && c[1] < 80, 'red ' + c);
  c = at(usual('chalk', { C: 0.1 }), 26); assert.ok(c[0] > 220 && c[1] < 60 && c[2] > 100, 'pink ' + c); assert.ok(pale(at(usual('chalk', { C: 0.1 }), 20)), 'colourless before');
  assert.ok(at(usual('iodine'), 1)[2] < 40, 'brown'); assert.ok(Math.max(...at(usual('iodine'), 24, K.addStarch)) < 60 + 15, 'blue-black'); assert.ok(pale(at(usual('iodine'), 26)), 'colourless after');
  c = at(usual('iron'), 20); assert.ok(c[1] > c[0] && c[1] > c[2], 'green ' + c); c = at(usual('iron'), 25.3); assert.ok(c[2] > c[1] && c[0] > c[1], 'violet ' + c);
});
