// Translation checks: every language has every key, with the same placeholders and numbers, and the code only asks for keys that exist.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const I18N = require('../../shared/i18n.js');
const S = require('../src/strings.json');
const { PRACTICALS, BENCH } = require('../src/practicals.js');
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
    }
  }
});

const app = src('app.js'), rules = src('practicals.js');
const used = [...src('shell.html').matchAll(/data-i18n(?:-label)?="([^"]+)"/g)].map(m => m[1])
  .concat([...app.matchAll(/'((?:hint|toast|fb|btn|out|col|prop|chk|tab|line|need|no)[A-Z]\w*)'/g)].map(m => m[1]), rules.match(/\b(?:chk|toast)[A-Z]\w+/g), ['speed', 'needMore', 'needDone', 'btnReadIt', 'btnFill']);
for (const id in PRACTICALS) {
  const p = PRACTICALS[id];
  ['p.', 'aim.', 'q.', 'g.', 'calc.', 'meas.', 'plot.', 'fact.'].forEach(k => used.push(k + id));
  [0, 1, 2].forEach(n => used.push('q.' + id + '.' + n));
  used.push('cfg.' + p.cfg, 'lbl.' + p.cfg);
  p.answers(p.make(Math.random)).forEach(a => used.push('ans.' + a.id));
  used.push(...require('../../shared/sheet.js').keys(id));   // the printable sheet
}
for (const kind of Object.keys(BENCH)) ['kind.', 'go.', 'hint.', 'real.', 'plot.free.'].forEach(k => used.push(k + kind));
for (const id in PRACTICALS) if (PRACTICALS[id].list) used.push('do.' + id);
const all = (k, list) => Object.keys(list).forEach(v => used.push(k + v));
all('soda.', K.SODA); all('colour.', K.COLOUR); all('air.', K.AIR); all('grease.', K.GREASE); all('seeds.', K.LIFE); all('missing.', { none: 1, water: 1, air: 1, light: 1 }); all('strip.', K.STRIPS); all('spot.', K.RF); K.STRIPS.green.forEach(v => used.push('hue.' + v));
test('every key used by the page and the marking exists', () => used.forEach(k => assert.ok(k in S.en, k + ' has no text')));
// The puzzles (d.) are checked in shared/test/discover.test.js.
test('no text is left over', () => assert.deepStrictEqual(Object.keys(S.en).filter(k => !k.startsWith('d.') && !used.includes(k)), []));
