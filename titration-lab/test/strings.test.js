// Translation checks: every language has every key, with the same placeholders. Run: node --test titration-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const I18N = require('../../shared/i18n.js');
const files = {
  lab: require('../src/strings.json'),
  site: require('../../offlinelabs-site/src/strings.json'),
};
const holes = s => (s.match(/\{\w+\}/g) || []).sort().join();

for (const [name, S] of Object.entries(files)) {
  test(name + ': languages are complete and match English', () => {
    for (const code of Object.keys(S)) {
      assert.ok(I18N.LANGS.some(l => l.code === code), code + ' is missing from LANGS');
      assert.deepStrictEqual(Object.keys(S[code]).sort(), Object.keys(S.en).sort(), code + ' keys');
      for (const k in S.en) {
        assert.ok(S[code][k].trim(), code + '.' + k + ' is empty');
        assert.strictEqual(holes(S[code][k]), holes(S.en[k]), code + '.' + k + ' placeholders');
      }
    }
  });
}

test('the lab has every listed language, and English is the default', () => {
  assert.deepStrictEqual(Object.keys(files.lab).sort(), I18N.LANGS.map(l => l.code).sort());
  assert.strictEqual(I18N.DEFAULT, 'en');
});

test('numbers and formulas stay left to right inside Arabic', () => {
  const iso = s => I18N.isolate(s, 'ar').replace(/\u2066/g, '[').replace(/\u2069/g, ']').replace(/\u00a0/g, ' ');
  assert.strictEqual(iso('حجم (0.05 mL).'), 'حجم ([0.05 mL]).');
  assert.strictEqual(iso('حمض + NaOH'), 'حمض + [NaOH]');
  assert.strictEqual(iso('+½ قطرة'), '[+½] قطرة');
  assert.strictEqual(iso('ضمن 1% من'), 'ضمن [1%] من');
  assert.strictEqual(I18N.isolate('0.05 mL', 'ta'), '0.05 mL');
});

test('every lab carries the message for viewers without scripts, in every listed language', () => {
  const fs = require('node:fs'), root = require('node:path').join(__dirname, '../..');
  const message = fs.readFileSync(root + '/shared/noscript.html', 'utf8');
  for (const l of I18N.LANGS) assert.ok(new RegExp('<p lang="' + l.code + '"[^>]*>[^<]+<b>Chrome</b>[^<]+</p>').test(message), l.code + ' is missing');
  for (const lab of fs.readdirSync(root).filter(d => d.endsWith('-lab'))) {
    assert.ok(fs.readFileSync(root + '/' + lab + '/build.js', 'utf8').includes('noscript.html'), lab + ' does not include the message');
    assert.ok(fs.readFileSync(root + '/' + lab + '/src/shell.html', 'utf8').includes('<body>'), lab + ' has no <body> for the message to follow');
  }
});

test('the lists show the same formulas in every language', () => {
  const formulas = s => (s.match(/[A-Z][A-Za-z₀-₉]*[A-Z₀-₉][A-Za-z₀-₉]*/g) || []).sort().join();
  for (const code in files.lab) for (const k in files.lab.en) if (/^sys[A-Z]/.test(k)) assert.strictEqual(formulas(files.lab[code][k]), formulas(files.lab.en[k]), code + '.' + k);
});

test('in Arabic the formula beside the name of an acid or a base is its own', () => {
  // "acetic acid CH₃COOH + NaOH" would be one run from left to right, with NaOH beside the word "acid"
  const show = k => I18N.isolate(files.lab.ar[k], 'ar').replace(/\u2066/g, '[').replace(/\u2069/g, ']');
  assert.match(show('sysWeakAcid'), /الأسيتيك \[CH₃COOH\] /); assert.match(show('sysWeakBase'), /الأمونيا \[NH₃\] /);
});
