// Every text the page can ask for exists, in every language, and says the same numbers. Run: node --test problems-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const K = require('../src/kernel.js');
const { PRACTICALS: P } = require('../src/practicals.js');
const I18N = require('../../shared/i18n.js');
const src = f => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8');
const S = JSON.parse(src('strings.json')), EN = S.en, app = src('app.js'), rules = src('practicals.js');

const used = new Set([...src('shell.html').matchAll(/data-i18n(?:-label)?="([^"]+)"/g)].map(m => m[1]));
const add = (...k) => k.forEach(x => used.add(x)), list = (pre, a) => a.forEach(x => add(pre + x));
for (const [, k] of (app + rules).matchAll(/'((?:toast|fb|btn|hint|chk|conc|slip|meter|col|plot)[A-Z]\w*|end\.\w+|n[A-Z]\w+)'/g)) add(k);
for (const [, k] of app.matchAll(/\bt\('([\w.]+)'(?=[,)])/g)) add(k);
list('s.', Object.keys(K.JOBS)); list('acid.', Object.keys(K.ACIDS)); list('o.ind.', K.INDICATORS); add('f.temp', 'exactAt', 'exactFar');
for (const id in P) {
  ['p.', 'aim.', 'q.', 'g.', 'cfg.', 'meas.', 'calc.', 'fact.', 'q.'].forEach(x => add(x + id)); [0, 1, 2].forEach(i => add(`q.${id}.${i}`)); add(...require('../../shared/sheet.js').keys(id));
  P[id].choose.forEach(c => { add('ch.' + c.id); c.list.forEach(v => add(`o.${c.id}.${v}`)); });
  P[id].answers(P[id].make(() => 0.5), 2).forEach(a => add('ans.' + a.id));
}
// The puzzles (d.) are checked in shared/test/discover.test.js
test('every text that the page asks for exists, and none is left over', () => {
  assert.deepStrictEqual([...used].filter(k => !(k in EN)), []);
  assert.deepStrictEqual(Object.keys(EN).filter(k => !k.startsWith('d.') && !used.has(k)), []);
});

// A formula such as Na₂CO₃·10H₂O counts as one mark, and so does an arrow, whichever way it points
const marks = s => (s.replace(/←/g, '→').match(/\{\w+\}|\d+(?:\.\d+)?|[₀-₉]+|→|H⁺|Fe²⁺|[A-Z][A-Za-z₀-₉()·]*[₀-₉]/g) || []).sort().join(' '), wordless = s => s.replace(/\{\w+\}|[\s\d.,:;?!()+→|–-]/g, '');
test('every language is complete and matches English', () => {
  assert.deepStrictEqual(Object.keys(S).sort(), I18N.LANGS.map(l => l.code).sort());
  for (const code in S) {
    assert.deepStrictEqual(Object.keys(S[code]).sort(), Object.keys(EN).sort(), code + ' keys');
    for (const k in EN) {
      const here = S[code][k], what = `${code}.${k}: ${here}`;
      assert.ok(here.trim() && !/\s{2}|^\s|\s$|</.test(here), what);
      assert.strictEqual(marks(here), marks(EN[k]), what + ' | numbers, formulas and placeholders'); assert.strictEqual(here.split('|').length, EN[k].split('|').length, what + ' | parts');
      if (code !== 'en' && wordless(here).length > 14) assert.notStrictEqual(here, EN[k], what + ' | still English');
    }
    [['meas.pair', 'btnAddMo'], ['meas.iodine', 'btnAddStarch']].forEach(([k, b]) => assert.ok(S[code][k].includes(S[code][b]), `${code}.${k} calls the button by its name`));
  }
});
test('things that must look different have different names in every language', () => {
  for (const code in S) {
    const t = S[code], unlike = keys => { const v = keys.map(k => t[k].toLowerCase()); v.forEach((x, i) => assert.strictEqual(v.indexOf(x), i, `${code}: ${keys[i]} and ${keys[v.indexOf(x)]} are both ${x}`)); };
    for (const pre of ['s.', 'acid.', 'ans.', 'p.', 'o.ind.', 'o.acid.', 'o.take.', 'o.order.', 'o.starch.', 'o.mix.', 'end.']) unlike(Object.keys(t).filter(k => k.startsWith(pre)));
    for (const id in P) unlike([0, 1, 2].map(i => `q.${id}.${i}`));
  }
});
