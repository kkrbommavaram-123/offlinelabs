// Right-to-left text: numbers, units and formulas stay in one left-to-right run, and every lab's text is cut cleanly.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const I = require('../i18n.js');
const show = s => I.isolate(s, 'ar').replace(/\u2066/g, '[').replace(/\u2069/g, ']').replace(/\u00a0/g, ' ');

test('signs and Greek letters belong to the run', () => {
  assert.strictEqual(show('المقاومة 100 Ω.'), 'المقاومة [100 Ω].');
  assert.strictEqual(show('زاوية 35° هنا'), 'زاوية [35°] هنا');
  assert.strictEqual(show('درجة الحرارة (°C)'), 'درجة الحرارة ([°C])');
  assert.strictEqual(show('ρ = R × π d² ÷ 4 L'), '[ρ = R × π d² ÷ 4 L]');
  assert.strictEqual(show('g = 4π² × L ÷ T²، لأي نقطة'), '[g = 4π² × L ÷ T²]، لأي نقطة');
  assert.strictEqual(show('0.05 mL'), '[0.05 mL]');
  assert.strictEqual(I.isolate('100 Ω', 'en'), '100 Ω');
});

test('small letters below the line belong to the run', () => {
  assert.strictEqual(show('القدرة Pₓ هنا'), 'القدرة [Pₓ] هنا');
  assert.strictEqual(show('احسب fₓ = 100 ÷ Pₓ.'), 'احسب [fₓ = 100 ÷ Pₓ].');
});

test('a times sign before a word stands between the number and the word', () => {
  assert.strictEqual(show('المولات = 5 × 0.100 × الحجم ÷ 1000'), 'المولات = [5 × 0.100] × الحجم ÷ [1000]');
  assert.strictEqual(show('عدسة 10× هنا'), 'عدسة [10×] هنا');
});

test('a short run stays on one line, a long one may break', () => {
  assert.strictEqual(I.isolate('نسبته المئوية ÷ 100 × 24', 'ar'), 'نسبته المئوية ÷ \u2066100\u00a0×\u00a024\u2069');
  assert.strictEqual(I.isolate('g = 4π² × L ÷ T²', 'ar'), '\u2066g = 4π² × L ÷ T²\u2069');
  assert.strictEqual(I.isolate('100 × 24', 'en'), '100 × 24');
  assert.strictEqual(I.plain({ en: { x: 'Read · Offline Labs' }, ar: { x: 'اقرأ · Offline Labs' } }, 'ar', 'x'), 'اقرأ · Offline Labs');   // the browser tab gets ordinary spaces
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

test('when the language menu opens, the chosen language is first and every other one follows', () => {
  const on = {}, had = globalThis.Option;
  globalThis.Option = function (text, value) { this.text = text; this.value = value; };
  try {
    const select = { options: [], value: '', set textContent(v) { this.options = []; }, appendChild(o) { this.options.push(o); }, addEventListener(e, f) { on[e] = f; } };
    const all = I.LANGS.map(l => l.code), strings = Object.fromEntries(all.map(c => [c, {}]));
    const first = c => [c, ...all.filter(x => x !== c)], now = () => select.options.map(o => o.value);
    I.menu(select, strings, 'ar');
    assert.deepStrictEqual(now(), first('ar'));
    for (const open of [() => on.mousedown({}), () => on.focus({}), () => on.keydown({ key: ' ' }), () => on.keydown({ key: 'Enter' })]) {
      for (const c of all) { select.value = c; open(); assert.deepStrictEqual(now(), first(c)); assert.strictEqual(select.value, c); }
    }
    select.value = 'hi'; const before = now(); on.keydown({ key: 'ArrowDown' });
    assert.deepStrictEqual(now(), before, 'arrow keys on a closed menu must not move the list');
  } finally { globalThis.Option = had; }
});
