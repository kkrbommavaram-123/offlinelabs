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
  assert.strictEqual(show('المولات = 5 × 0.100 × الحجم ÷ 1000'), 'المولات = [5] × [0.100] × الحجم ÷ [1000]');
  assert.strictEqual(show('عدسة 10× هنا'), 'عدسة [10×] هنا');
});

test('a number keeps its unit on the same line, and signs keep their spaces', () => {
  assert.strictEqual(I.isolate('قطرة (0.05 mL)', 'ar'), 'قطرة (\u20660.05\u00a0mL\u2069)');
  assert.strictEqual(I.isolate('حيث pH = −log [H⁺]، و[H⁺] بوحدة mol/L', 'ar'), 'حيث \u2066pH = −log [H⁺]\u2069، و\u2066[H⁺]\u2069 بوحدة \u2066mol/L\u2069');   // square brackets belong to the formula
  assert.strictEqual(I.isolate('100 × 24', 'ar'), '\u2066100 × 24\u2069');   // the labs cut their formulas at " × "
  assert.strictEqual(show('الجهد Vₚ للمصدر'), 'الجهد [Vₚ] للمصدر');   // a letter below the line belongs to its symbol
  assert.strictEqual(I.isolate('5 mL', 'en'), '5 mL');
  assert.strictEqual(I.plain({ en: { x: '5 mL' }, ar: { x: 'نحو 5 mL' } }, 'ar', 'x'), 'نحو 5 mL');   // the browser tab gets ordinary spaces
});

test('what has the marks already is not marked again', () => {
  assert.strictEqual(I.isolate('بُعد \u2066(cm)\u2069 هو 5', 'ar'), 'بُعد \u2066(cm)\u2069 هو \u20665\u2069');
});

test('a formula with an Arabic word in it goes from right to left as a whole', () => {
  // As one piece, "v = 2" would stand on the wrong side of "× slope", and "÷ 100 × 24" would read as "÷ 24 × 100"
  assert.strictEqual(show('إذن v = 2 × الميل، بوحدة m/s.'), 'إذن [v] = [2] × الميل، بوحدة [m/s].');
  assert.strictEqual(show('زمن الطور = نسبته المئوية ÷ 100 × 24.'), 'زمن الطور = نسبته المئوية ÷ [100] × [24].');
  assert.strictEqual(show('الضوء 50% = x₁ + (50 − y₁) ÷ الميل'), 'الضوء [50%] = [x₁] + [(50 − y₁)] ÷ الميل');
  assert.strictEqual(show('الميل = (y₂ − y₁) ÷ (x₂ − x₁) لنقطتين'), 'الميل = [(y₂ − y₁) ÷ (x₂ − x₁)] لنقطتين');   // no word among the signs: one piece
  assert.strictEqual(show('لدينا v = f × λ. إذن'), 'لدينا [v = f × λ]. إذن');
});

test('two sentences, and two lines of a list, never become one piece', () => {
  // As one piece, "1. OR" would stand as "OR .1" for a reader who goes from right to left: the rule of OR would seem to belong to AND
  assert.strictEqual(show('AND: الخرج 1. OR: عكس NOR.'), '[AND]: الخرج [1]. [OR]: عكس [NOR].');
  assert.strictEqual(show('عكس AND.|NOR: عكس OR'), 'عكس [AND].|[NOR]: عكس [OR]');
  assert.strictEqual(show('الجهد 0.05 V. 1000 mA = 1 A.'), 'الجهد [0.05 V]. [1000 mA = 1 A].');
});

test('a bracket goes with its partner', () => {
  assert.strictEqual(show('X = R (100 − l) ÷ l'), '[X = R (100 − l) ÷ l]');
  assert.strictEqual(show('الجهد (V)'), 'الجهد ([V])');
  assert.strictEqual(show('(a) + (b)'), '[(a) + (b)]');
  assert.strictEqual(show('الحجم (نحو 5 mL)'), 'الحجم (نحو [5 mL])');
});

test('a sign that touches a letter, a number or a fraction belongs to it', () => {
  // Outside the run, the minus of "−k" stands behind the letter: "k−"
  assert.strictEqual(show('خط مستقيم ميله −k. ثم'), 'خط مستقيم ميله [−k]. ثم');
  assert.strictEqual(show('جهد الماء = −R × T × التركيز'), 'جهد الماء = [−R] × [T] × التركيز');
  assert.strictEqual(show('عند ×¼ يكون الوقت أوسع'), 'عند [×¼] يكون الوقت أوسع');
  assert.strictEqual(show('الكتلة − x'), 'الكتلة − [x]');   // between two things it stays between them
  assert.strictEqual(show('الرابط: https://offlinelabs.org/first-lesson/\n'), 'الرابط: [https://offlinelabs.org/first-lesson/]\n');
});

test('a bracket that opened before the run closes after it', () => {
  assert.strictEqual(show('النمو = (الارتفاع في اليوم 8 − الارتفاع في اليوم 6) ÷ 2'), 'النمو = (الارتفاع في اليوم [8] − الارتفاع في اليوم [6]) ÷ [2]');
  assert.strictEqual(show('الباقي = (حجم الأنبوب 0) × 1.00 ÷ 1000'), 'الباقي = (حجم الأنبوب [0]) × [1.00] ÷ [1000]');
});

test('in every Arabic text of the labs, plans and reading pages arrows point the way the text goes, and brackets are balanced', () => {
  const root = path.join(__dirname, '..', '..'), src = path.join(root, 'offlinelabs-site/src'), read = f => JSON.parse(fs.readFileSync(f, 'utf8')).ar || {};
  const check = (o, where) => {
    if (typeof o !== 'string') { for (const k in o) check(o[k], where + ' ' + k); return; }
    const runs = /\u2066[^\u2069]*\u2069/g, out = I.isolate(o.replace(/\{\w+\}/g, '5'), 'ar');
    if (/[\u0600-\u06FF]/.test(out)) assert.ok(!out.replace(runs, '').includes('→'), where + ': an arrow to the right between Arabic words: ' + o);
    for (const run of out.match(runs) || []) assert.strictEqual(run.split('(').length, run.split(')').length, where + ': ' + run);
  };
  for (const lab of fs.readdirSync(root).filter(d => d.endsWith('-lab'))) check(read(path.join(root, lab, 'src/strings.json')), lab);
  check(read(path.join(src, 'strings.json')), 'site');
  for (const dir of ['read', 'plans']) for (const f of fs.readdirSync(path.join(src, dir)).filter(f => f.endsWith('.json'))) check(read(path.join(src, dir, f)), dir + '/' + f);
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
test('a typed "-273" keeps its minus sign in front in Arabic: every box for a number goes from left to right', () => {
  const root = path.join(__dirname, '..', '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
  assert.match(read('shared/lab.css'), /\[dir="rtl"\] \.input-ctrl\[type="number"\], \[dir="rtl"\] \.input-ctrl\[inputmode="decimal"\] \{ direction: ltr; text-align: right; \}/);
  for (const lab of fs.readdirSync(root).filter(f => f.endsWith('-lab'))) for (const f of ['shell.html', 'app.js']) for (const [box] of read(`${lab}/src/${f}`).matchAll(/<input[^>]*>|'input', \{[^}]*\}/g))
    if (/number|decimal|numeric/.test(box)) assert.match(box, /input-ctrl/, `${lab}/src/${f}: this box has not the style of the others: ${box}`);
});
