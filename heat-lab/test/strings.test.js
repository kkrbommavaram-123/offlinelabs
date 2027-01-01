// Translation checks: every language has every key, with the same placeholders and numbers, and the code only asks for keys that exist.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const I18N = require('../../shared/i18n.js');
const S = require('../src/strings.json');
const { PRACTICALS, PURE, METALS } = require('../src/practicals.js');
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
    }
  }
});

const app = src('app.js'), rules = src('practicals.js');
const used = [...src('shell.html').matchAll(/data-i18n(?:-label)?="([^"]+)"/g)].map(m => m[1])
  .concat([...app.matchAll(/'((?:hint|toast|fb|btn|out|col|prop|chk|tab|line|need|no)[A-Z]\w*)'/g)].map(m => m[1]), rules.match(/\b(?:chk|toast)[A-Z]\w+/g), ['speed', 'needMore', 'needDone', 'plot.free', 's.wax', 'lid.on', 'lid.off', 'r.acid', 'r.nitrate', 'r.chloride', 'r.blue', 'r.white', 'c.blue', 'c.white', 'hint.fine', 'real.copper', 'go.copper']);
for (const id in PRACTICALS) {
  const p = PRACTICALS[id];
  ['p.', 'aim.', 'q.', 'g.', 'calc.', 'meas.', 'plot.', 'fact.'].forEach(k => used.push(k + id));
  [0, 1, 2].forEach(n => used.push('q.' + id + '.' + n));
  used.push('cfg.' + p.cfg, 'lbl.' + p.cfg);
  p.answers(p.make(Math.random)).forEach(a => used.push('ans.' + a.id));
  used.push(...require('../../shared/sheet.js').keys(id));   // the printable sheet
}
for (const kind of ['cup', 'tube', 'mix', 'react']) ['kind.', 'go.', 'hint.', 'real.'].forEach(k => used.push(k + kind));
PURE.forEach(v => used.push('s.' + v)); METALS.forEach(v => used.push('m.' + v));
test('every key used by the page and the marking exists', () => used.forEach(k => assert.ok(k in S.en, k + ' has no text')));
// The puzzles (d.) are checked in shared/test/discover.test.js.
test('no text is left over', () => assert.deepStrictEqual(Object.keys(S.en).filter(k => !k.startsWith('d.') && !used.includes(k)), []));
test('the feedback fills every blank of its texts', () => {
  let n = 0;
  for (const [, key, vars = ''] of app.matchAll(/t\('(fb\w+)'(?:, \{([^}]*)\})?/g)) for (const [, hole] of S.en[key].matchAll(/\{(\w+)\}/g)) { n++; assert.match(' ' + vars + ' ', new RegExp('[ ,]' + hole + '[ ,:]'), key + ' needs {' + hole + '}'); }
  assert.ok(n > 10, String(n));
});
