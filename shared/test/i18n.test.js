// Right-to-left text: numbers, units and formulas stay in one left-to-right run, and every lab's text is cut cleanly.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const I = require('../i18n.js');
const show = s => I.isolate(s, 'ar').replace(/\u2066/g, '[').replace(/\u2069/g, ']');

test('signs and Greek letters belong to the run', () => {
  assert.strictEqual(show('المقاومة 100 Ω.'), 'المقاومة [100 Ω].');
  assert.strictEqual(show('زاوية 35° هنا'), 'زاوية [35°] هنا');
  assert.strictEqual(show('ρ = R × π d² ÷ 4 L'), '[ρ = R × π d² ÷ 4 L]');
  assert.strictEqual(show('g = 4π² × L ÷ T²، لأي نقطة'), '[g = 4π² × L ÷ T²]، لأي نقطة');
  assert.strictEqual(show('0.05 mL'), '[0.05 mL]');
  assert.strictEqual(I.isolate('100 Ω', 'en'), '100 Ω');
});

test('a bracket goes with its partner', () => {
  assert.strictEqual(show('X = R (100 − l) ÷ l'), '[X = R (100 − l) ÷ l]');
  assert.strictEqual(show('الجهد (V)'), 'الجهد ([V])');
  assert.strictEqual(show('(a) + (b)'), '[(a) + (b)]');
  assert.strictEqual(show('الحجم (نحو 5 mL)'), 'الحجم (نحو [5 mL])');
});

test('in every Arabic text the marks are paired, never nested, and hold balanced brackets', () => {
  const root = path.join(__dirname, '..', '..');
  for (const dir of ['titration-lab', 'circuit-lab', 'optics-lab', 'microscope-lab', 'pendulum-lab', 'offlinelabs-site']) {
    const ar = JSON.parse(fs.readFileSync(path.join(root, dir, 'src', 'strings.json'), 'utf8')).ar;
    for (const key in ar) {
      const where = dir + ' ' + key;
      assert.ok(!/[\u2066-\u2069]/.test(ar[key]), where + ' has marks typed in by hand');
      const out = show(ar[key].replace(/[[\]]/g, ''));
      assert.match(out, /^(?:[^[\]]|\[[^[\]]+\])*$/, where);
      for (const run of out.match(/\[[^\]]*\]/g) || []) assert.strictEqual(run.split('(').length, run.split(')').length, where + ': ' + run);
    }
  }
});
