// Translation checks: every language has every key, with the same placeholders and numbers, and the code only asks for keys that exist.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const I18N = require('../../shared/i18n.js');
const S = require('../src/strings.json');
const E = require('../src/practicals.js'), { PRACTICALS } = E;
const K = require('../src/kernel.js');
const src = f => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8');
const holes = s => (s.match(/\{\w+\}/g) || []).sort().join(), numbers = s => (s.match(/\d+/g) || []).sort().join();

test('every language is complete and matches English', () => {
  assert.deepStrictEqual(Object.keys(S).sort(), I18N.LANGS.map(l => l.code).sort());
  for (const code in S) {
    assert.deepStrictEqual(Object.keys(S[code]).sort(), Object.keys(S.en).sort(), code + ' keys');
    for (const k in S.en) {
      assert.ok(S[code][k].trim(), code + '.' + k + ' is empty');
      assert.strictEqual(holes(S[code][k]), holes(S.en[k]), code + '.' + k + ' placeholders');
      assert.strictEqual(numbers(S[code][k]), numbers(S.en[k]), code + '.' + k + ' numbers');
      if (k.startsWith('care.')) assert.strictEqual(S[code][k].split('|').length, S.en[k].split('|').length, code + '.' + k + ' parts');
    }
  }
});

const app = src('app.js'), rules = src('practicals.js');
const used = [...src('shell.html').matchAll(/data-i18n(?:-label)?="([^"]+)"/g)].map(m => m[1])
  .concat([...app.matchAll(/'((?:toast|fb|btn|out|col|prop|chk|line|need|no|is|pick)[A-Z]\w*)'/g)].map(m => m[1]), rules.match(/\b(?:chk|toast)[A-Z]\w+/g), ['pickOne']);
for (const id in PRACTICALS) {
  ['p.', 'aim.', 'q.', 'g.', 'calc.', 'meas.', 'fact.', 'cfg.', 'lbl.', 'plot.', 'do.', 'kind.', 'hint.', 'real.', 'plot.free.'].forEach(k => used.push(k + id));
  [0, 1, 2].forEach(n => used.push('q.' + id + '.' + n));
  PRACTICALS[id].answers(PRACTICALS[id].make(Math.random)).forEach(a => used.push('ans.' + a.id));
  used.push(...require('../../shared/sheet.js').keys(id));   // the printable sheet
  if (K.FOCUS[id]) used.push('focus.' + id);
  if (K.EYES[id]) used.push('eye.' + id, ...K.EYES[id].map(e => 'see.' + (['liquid', 'pool'].includes(id) ? id + '.' : '') + e));
}
const all = (k, list) => list.forEach(v => used.push(k + v));
all('mat.', Object.keys(K.MATERIAL)); all('liq.', Object.keys(K.LIQUIDS)); all('col.', [450, 532, 633]);
test('every key used by the page and the marking exists', () => used.forEach(k => assert.ok(k in S.en, k + ' has no text')));
// The puzzles (d.) are checked in shared/test/discover.test.js.
test('no text is left over', () => assert.deepStrictEqual(Object.keys(S.en).filter(k => !k.startsWith('d.') && !used.includes(k)), []));
