// Translation checks: every language has every key, with the same placeholders, and the code only asks for keys that exist.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const I18N = require('../../shared/i18n.js');
const S = require('../src/strings.json');
const { SAMPLES } = require('../src/kernel.js');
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
test('the numbers in the instructions are the same in every language', () => {
  const numbers = s => (s.match(/\d+(?:\.\d+)?/g) || []).sort().join(' ');
  for (const code in S) for (const k in S.en) if (/^(cfg|calc|g|aim|meas|chk|hint|btn|q)/.test(k)) assert.strictEqual(numbers(S[code][k]), numbers(S.en[k]), code + '.' + k);
});

const used = () => {
  const app = src('app.js');
  const keys = [...src('shell.html').matchAll(/data-i18n(?:-label)?="([^"]+)"/g)].map(m => m[1])
    .concat([...app.matchAll(/\bt\('([\w.]+)'(?=[,)])/g)].map(m => m[1]), src('practicals.js').match(/'(?:chk|toast|conc)[A-Z]\w*'/g).map(k => k.slice(1, -1)))
    // names chosen by a condition, such as t(a ? 'one' : 'two'), and names returned or listed
    .concat([...app.matchAll(/(?:[?:]|return|return s.added \?) '((?:hint|toast|fb|btn|n|chk|meas|plot|acid)[A-Z0-9]\w*|thermometer|wire)'/g)].map(m => m[1]));
  for (const id in PRACTICALS) {
    const p = PRACTICALS[id];
    ['p.', 'aim.', 'q.', 'g.', 'cfg.', 'calc.', 'fact.'].forEach(k => keys.push(k + id));
    [0, 1, 2].forEach(n => keys.push('q.' + id + '.' + n));
    keys.push(...require('../../shared/sheet.js').keys(id));   // the printable sheet
    p.answers(p.make(Math.random), 3).forEach(a => keys.push('ans.' + a.id));
  }
  Object.keys(SAMPLES).forEach(id => keys.push('s.' + id));
  return new Set(keys);
};
test('every key used by the page and the marking exists, and no text is left over', () => {
  const keys = used();
  keys.forEach(k => assert.ok(k in S.en, k + ' has no text'));
  // the texts of Discover, d.*, are checked in shared/test/discover.test.js
  Object.keys(S.en).filter(k => !k.startsWith('d.')).forEach(k => assert.ok(keys.has(k), k + ' is never used'));
});
