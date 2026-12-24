// Translation checks: every language has every key, with the same placeholders and numbers, and the code only asks for keys that exist.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const I18N = require('../../shared/i18n.js');
const S = require('../src/strings.json');
const { PRACTICALS, KINDS, TOP } = require('../src/practicals.js');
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
      if (/^(care|app)\./.test(k)) assert.strictEqual(S[code][k].split('|').length, S.en[k].split('|').length, code + '.' + k + ' parts');
    }
  }
});

const app = src('app.js'), rules = src('practicals.js');
const used = [...src('shell.html').matchAll(/data-i18n(?:-label)?="([^"]+)"/g)].map(m => m[1])
  .concat([...app.matchAll(/'((?:toast|fb|btn|out|col|prop|chk|lbl|sq|need|no|zero|flat|left|do)[A-Z]\w*)'/g)].map(m => m[1]), rules.match(/\b(?:chk|toast)[A-Z]\w+|\btrap\.\w+/g));
const all = (k, list) => list.forEach(v => used.push(k + v));
for (const id in PRACTICALS) {
  const p = PRACTICALS[id];
  ['p.', 'aim.', 'q.', 'g.', 'calc.', 'meas.', 'fact.'].forEach(k => used.push(k + id)); used.push('cfg.' + (p.cfg === 'vernier' ? 'vernier' : id));
  all('q.' + id + '.', [0, 1, 2]); all('do.' + id + '.', p.groups.map((_, g) => g));
  p.answers(p.make(Math.random)).forEach(a => used.push('ans.' + a.id));
  used.push(...require('../../shared/sheet.js').keys(id));   // the printable sheet
}
KINDS.forEach(kind => ['kind.', 'hint.', 'real.'].forEach(k => used.push(k + kind))); all('hint.', ['side']); all('real.', ['side']);
KINDS.filter(q => q !== 'squares').forEach(kind => ['go.', 'says.'].forEach(k => used.push(k + kind)));
Object.keys(TOP).forEach(kind => ['move.', 'main.', 'line.'].forEach(k => used.push(k + kind)));
all('one.', ['side', 'drop', 'patch']); all('show.', ['drop', 'patch']); all('tool.', ['out', 'in', 'rod']); all('sign.', ['plus', 'minus', 'none']); all('shape.', ['odd', 'round']);
all('item.', ['none', 'rod', 'ball', 'coin', 'cup', 'wire', 'sheet', 'hair', 'paper', 'flat', 'lens', 'bowl']);
test('every key used by the page and the marking exists', () => used.forEach(k => assert.ok(k in S.en, k + ' has no text')));
// The puzzles (d.) are checked in shared/test/discover.test.js.
test('no text is left over', () => assert.deepStrictEqual(Object.keys(S.en).filter(k => !k.startsWith('d.') && !used.includes(k)), []));
