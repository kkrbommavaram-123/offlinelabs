// Translation checks: every language has every key, with the same placeholders, and the code only asks for keys that exist.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const I18N = require('../../shared/i18n.js');
const S = require('../src/strings.json');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js');
const { PRACTICALS, SOLVENTS } = E;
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
test('numbers, formulas and group numbers are the same in every language', () => {
  const numbers = s => (s.match(/\d+(?:\.\d+)?|\b[IVX]+(?=:)/g) || []).sort().join(' ');
  for (const code in S) for (const k in S.en) assert.strictEqual(numbers(S[code][k]), numbers(S.en[k]), code + '.' + k);
});
test('no two observations of one test read the same, in any language', () => {
  for (const code in S) for (const t in K.TESTS) for (const w of ['', ...(K.TESTS[t].gas || [])]) { const list = K.options(t, w).map(o => S[code]['o.' + o]); assert.strictEqual(new Set(list).size, list.length, code + ' ' + t); }
});

const used = () => {
  const app = src('app.js');
  const keys = [...src('shell.html').matchAll(/data-i18n(?:-label)?="([^"]+)"/g)].map(m => m[1])
    .concat([...app.matchAll(/\bt\('([\w.]+)'(?=[,)])/g)].map(m => m[1]), src('practicals.js').match(/'chk[A-Z]\w*'/g).map(k => k.slice(1, -1)))
    .concat([...app.matchAll(/(?:[?:]) '((?:hint|fb|plot|sm)[A-Z]\w*)'/g)].map(m => m[1]), app.match(/'sm[A-Z]\w*'/g).map(k => k.slice(1, -1)));
  for (const id in PRACTICALS) { ['p.', 'aim.', 'q.'].forEach(k => keys.push(k + id)); [0, 1, 2].forEach(n => keys.push('q.' + id + '.' + n)); keys.push(...require('../../shared/sheet.js').keys(id).filter(k => k.startsWith('viva.'))); }   // app and care are shared: app.any, care.any
  for (const t in K.TESTS) { keys.push('x.' + t, 'cat.' + K.TESTS[t].cat, 'note.' + K.TESTS[t].cat); ['', ...(K.TESTS[t].gas || [])].forEach(w => { if (w) keys.push('w.' + w); K.options(t, w).forEach(o => keys.push('o.' + o)); }); }
  Object.keys(K.IONS).forEach(i => keys.push('fact.' + i));
  SOLVENTS.forEach(s => keys.push('sol.' + s));
  E.mark('CuSO4', [], {}).parts.forEach(p => keys.push('m.' + p[0]));
  return new Set(keys);
};
test('every key used by the page and the marking exists, and no text is left over', () => {
  const keys = used();
  keys.forEach(k => assert.ok(k in S.en, k + ' has no text'));
  // the texts of Discover, d.*, are checked in shared/test/discover.test.js
  Object.keys(S.en).filter(k => !k.startsWith('d.')).forEach(k => assert.ok(keys.has(k), k + ' is never used'));
});
