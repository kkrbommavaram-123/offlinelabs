// Translation checks: every language has every key, with the same placeholders and numbers, and the code only asks for keys that exist.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const I18N = require('../../shared/i18n.js');
const S = require('../src/strings.json');
const { PRACTICALS } = require('../src/practicals.js');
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
  .concat([...app.matchAll(/'((?:hint|toast|fb|btn|out|col|prop|chk|tab|line|need|no|is|ring)[A-Z]\w*)'/g)].map(m => m[1]), rules.match(/\b(?:chk|toast)[A-Z]\w+/g), ['do.turn', 'mist.came', 'mist.went']);
for (const id in PRACTICALS) {
  const p = PRACTICALS[id];
  ['p.', 'aim.', 'q.', 'g.', 'calc.', 'meas.', 'plot.', 'fact.', 'cfg.', 'lbl.'].forEach(k => used.push(k + id));
  [0, 1, 2].forEach(n => used.push('q.' + id + '.' + n));
  if (p.field) used.push('do.' + id);
  p.answers(p.make(Math.random)).forEach(a => used.push('ans.' + a.id));
  used.push(...require('../../shared/sheet.js').keys(id));   // the printable sheet
}
const KINDS = ['heater', 'ice', 'steam', 'dew', 'rods', 'face', 'cans', 'loop', 'strip', 'level'];
for (const kind of KINDS) ['kind.', 'hint.', 'real.', 'plot.free.', ...(kind === 'face' ? [] : ['go.'])].forEach(k => used.push(k + kind));
const all = (k, list) => Object.keys(list).forEach(v => used.push(k + v));
all('o.', K.SAMPLES); all('o.', K.RODS); all('o.', K.GROWS); all('f.', { ...K.FACES, X: 1 }); all('at.', { left: 1, right: 1, top: 1 });
test('every key used by the page and the marking exists', () => used.forEach(k => assert.ok(k in S.en, k + ' has no text')));
// The puzzles (d.) are checked in shared/test/discover.test.js.
test('no text is left over', () => assert.deepStrictEqual(Object.keys(S.en).filter(k => !k.startsWith('d.') && !used.includes(k)), []));
