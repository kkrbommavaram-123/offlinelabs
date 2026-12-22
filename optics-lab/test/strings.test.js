// Translation checks: every language has every key, with the same placeholders, and the code only asks for keys that exist.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const I18N = require('../../shared/i18n.js');
const S = require('../src/strings.json');
const { PRACTICALS } = require('../src/practicals.js');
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
    .concat([...src('app.js').matchAll(/[?:] '((?:hint|toast|fb|kind|out|btn|height|arm|n|col|plot|cfg)[A-Z]\w*)'/g)].map(m => m[1]));
  for (const id in PRACTICALS) {
    const p = PRACTICALS[id];
    keys.push('p.' + id, 'aim.' + id, 'q.' + id, 'q.' + id + '.' + p.right, 'calc.' + id, 'meas.' + id, 'plot.' + id);
    if (p.guess) keys.push('g.' + id);
    if (p.stages.length > 1) p.stages.forEach(s => keys.push('stage.' + id + '.' + s));
    p.answers(p.make(Math.random)).forEach(a => keys.push('ans.' + a.id));
  }
  keys.forEach(k => assert.ok(k in S.en, k + ' has no text'));
});
