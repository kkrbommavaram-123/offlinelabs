// Translation checks: every language has every key, with the same placeholders, and the code only asks for keys that exist.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const I18N = require('../../shared/i18n.js');
const S = require('../src/strings.json');
const { PRACTICALS } = require('../src/practicals.js');
const K = require('../src/kernel.js');
const src = f => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8');
const holes = s => (s.match(/\{\w+\}/g) || []).sort().join();

test('every language is complete and matches English', () => {
  assert.deepStrictEqual(Object.keys(S).sort(), I18N.LANGS.map(l => l.code).sort());
  for (const code in S) {
    assert.deepStrictEqual(Object.keys(S[code]).sort(), Object.keys(S.en).sort(), code + ' keys');
    for (const k in S.en) {
      assert.ok(S[code][k].trim(), code + '.' + k + ' is empty');
      assert.strictEqual(holes(S[code][k]), holes(S.en[k]), code + '.' + k + ' placeholders');
    }
  }
});

test('every key used by the page and the marking exists', () => {
  const keys = [...src('shell.html').matchAll(/data-i18n(?:-label)?="([^"]+)"/g)].map(m => m[1])
    .concat([...src('app.js').matchAll(/\bt\('([\w.]+)'(?=[,)])/g)].map(m => m[1]), src('practicals.js').match(/chk[A-Z]\w+/g))
    // names chosen by a condition, such as t(a ? 'one' : 'two')
    .concat([...src('app.js').matchAll(/[?:] '((?:hint|toast|fb|btn|watch|shot|cfg|n|col|plot|line)[A-Z]\w*)'/g)].map(m => m[1]), ['outL', 'outT', 'outBook', 'outG', 'propWorld', 'propAir']);
  Object.keys(K.WORLDS).forEach(w => keys.push('world.' + w)); Object.keys(K.BOBS).forEach(b => keys.push('bob.' + b));
  for (const id in PRACTICALS) {
    const p = PRACTICALS[id];
    ['p.', 'aim.', 'q.', 'calc.', 'meas.', 'plot.', 'fact.'].forEach(k => keys.push(k + id));
    [0, 1, 2].forEach(n => keys.push('q.' + id + '.' + n));
    if (p.guess) keys.push('g.' + id);
    p.answers(p.make(Math.random)).forEach(a => keys.push('ans.' + a.id));
  }
  keys.forEach(k => assert.ok(k in S.en, k + ' has no text'));
});
