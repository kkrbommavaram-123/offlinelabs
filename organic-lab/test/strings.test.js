// Every text the page can ask for exists, in every language. Run: node --test organic-lab/test/*.test.js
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
for (const [, k] of app.matchAll(/'((?:toast|fb|btn|hint|need|chk|did|col|help|lbl|why|ans)(?:[A-Z]\w*|\.\w+))'/g)) add(k);
for (const [, k] of rules.matchAll(/'((?:help|slip)\.\w+)'/g)) add(k);
add('why.burn.alkane', 'why.burn.alkene', 'pick', 'noRows', 'appTitle', 'o.none', 'o.mass', 'noSmell', 'hint.tube', 'hint.soap', 'hint.dye'); list('go.', ['test', 'boil', 'dye']); list('f.', ['sample', 'test', 'with', 'min', 'look', 'temp', 'naph']);
for (const kind in K.KINDS) { list('x.', K.KINDS[kind].samples); list('test.', K.KINDS[kind].tests); list('why.', K.KINDS[kind].tests); }
list('with.', ['naoh', 'water']); list('naph.', ['naoh', 'water']); list('look.', [...K.LOOKS, 'see', 'damp', 'dry']); list('fam.', K.FAMILIES); list('g.', [...new Set([...K.GROUPS, ...K.NITRO])]); list('hal.', ['none', 'Cl', 'Br', 'I']); list('a.', ['yes', 'no']);
list('ask.', ['n', 's', 'x', 'alkali', 'time', 'salt', 'temp', 'naph', 'yield']); list('does.', ['makes', 'apart', 'foam']);
for (const id in P) { ['p.', 'aim.', 'q.', 'cfg.', 'fact.', 'real.'].forEach(x => add(x + id)); add('meas.' + (P[id].tube ? 'tube' : id)); [0, 1, 2].forEach(i => add(`q.${id}.${i}`, `cfg.${id}.${i}`)); add(`cfg.${id}.no`); P[id].says.forEach(k => add('o.' + k)); add(...require('../../shared/sheet.js').keys(id)); }
// The puzzles (d.) are checked in shared/test/discover.test.js
test('every text that the page asks for exists, and none is left over', () => { assert.deepStrictEqual([...used].filter(k => !(k in EN)), []); assert.deepStrictEqual(Object.keys(EN).filter(k => !k.startsWith('d.') && !used.has(k)), []); });

test('everything that any bench can show has a name', () => {
  for (const kind in K.KINDS) for (const s of K.KINDS[kind].samples) for (const t of K.KINDS[kind].tests) K.see(s, t).forEach(k => assert.ok(EN['o.' + k], k));
});

const holes = s => [...new Set(s.match(/\{\w+\}/g))].sort().join(), digits = s => (s.match(/\d+/g) || []).sort().join(' '), wordless = s => s.replace(/\{\w+\}|[\s\d.,:;?!()+→|–-]/g, '');
test('every language is complete and matches English', () => {
  assert.deepStrictEqual(Object.keys(S).sort(), I18N.LANGS.map(l => l.code).sort());
  for (const code in S) {
    assert.deepStrictEqual(Object.keys(S[code]), Object.keys(EN), code + ' keys');
    for (const k in EN) {
      const here = S[code][k], what = `${code}.${k}: ${here}`;
      assert.ok(here.trim() && !/\s{2}|^\s|\s$|</.test(here), what);
      assert.strictEqual(holes(here), holes(EN[k]), what + ' | placeholders'); assert.strictEqual(digits(here), digits(EN[k]), what + ' | numbers');
      assert.strictEqual(here.split('|').length, EN[k].split('|').length, what + ' | parts'); assert.strictEqual((here.match(/→/g) || []).length, (EN[k].match(/→/g) || []).length, what);
      if (code !== 'en' && wordless(here).length > 14) assert.notStrictEqual(here, EN[k], what + ' | still English');
    }
  }
});
test('things that must look different have different names in every language', () => {
  for (const code in S) {
    const t = S[code], unlike = keys => { const v = keys.map(k => t[k].toLowerCase()); v.forEach((x, i) => assert.strictEqual(v.indexOf(x), i, `${code}: ${keys[i]} and ${keys[v.indexOf(x)]} are both ${x}`)); };
    for (const pre of ['x.', 'test.', 'with.', 'naph.', 'look.', 'fam.', 'g.', 'hal.', 'does.', 'a.', 'p.', 'f.', 'ask.']) unlike(Object.keys(t).filter(k => k.startsWith(pre)));
    for (const id in P) { unlike(['none', ...P[id].says].map(k => 'o.' + k)); unlike([0, 1, 2].map(i => `q.${id}.${i}`)); unlike([0, 1, 2].map(i => `cfg.${id}.${i}`)); }
  }
});
test('the text about a missing smell names the answer in the list', () => { for (const code in S) assert.ok(S[code].noSmell.includes(S[code]['o.none']), `${code}: ${S[code].noSmell} | ${S[code]['o.none']}`); });
