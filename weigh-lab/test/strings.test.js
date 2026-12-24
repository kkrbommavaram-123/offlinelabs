// Every text the page can ask for exists, in every language. Run: node --test weigh-lab/test/*.test.js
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
for (const [, k] of app.matchAll(/'((?:toast|fb|btn|hint|need|chk|did|col|help|ans|ask|why|o|tyWhy)(?:[A-Z]\w*|\.\w+(?:\.\w+)?))'/g)) add(k);
for (const [, k] of rules.matchAll(/'((?:help|slip)\.\w+)'/g)) add(k);
add('pick', 'noRows', 'appTitle', 'helpWith', 'pred'); used.delete('pred');
const KINDS = ['flask', 'jar', 'crystal', 'ribbon', 'cup', 'burner', 'drop'];
['kind.', 'hint.', 'real.', 'go.'].forEach(x => list(x, KINDS)); add('go.heat'); list('f.', ['mix', 'neck', 'wool', 'salt', 'flame', 'lid', 'metal', 'c', 'fuel', 'shield', 'test', 'liquid']);
list('neck.', ['closed', 'open']); list('wool.', ['damp', 'dry']); list('flame.', ['gentle', 'strong']); list('lid.', ['lift', 'shut', 'off']); list('shield.', ['yes', 'no']);
list('salt.', Object.keys(K.SALTS)); list('metal.', Object.keys(K.SWAP)); list('fuel.', Object.keys(K.FUELS)); list('test.', Object.keys(K.TESTS)); list('liquid.', Object.keys(K.WET));
list('inst.', ['mass', 'temp']); list('read.', ['mass', 'temp', 'vol', 'top']); list('at.', ['day', 'pot', 'heat', 'flask0', 'flask1', 'crystal1', 'ribbon1', 'cup0', 'cup1', 'burner0', 'burner1']);
list('why.', ['barium', 'closed', 'open', 'dry', 'air', 'rusting', 'burnt', 'drying', 'dried', 'burning', 'lift', 'shut', 'off', 'cup', 'burner', 'shield.yes', 'shield.no', 'sulfate', 'cobalt', 'oil']);
for (const id in P) {
  ['p.', 'aim.', 'q.', 'cfg.', 'meas.', 'calc.', 'fact.'].forEach(x => add(x + id)); [0, 1, 2].forEach(i => add(`q.${id}.${i}`, `cfg.${id}.${i}`)); add(`cfg.${id}.no`);
  P[id].ask.forEach(([q, a]) => { add(`ask.${id}.${q}`); if (typeof a !== 'string') a.filter(v => !/^Mg/.test(v)).forEach(v => add('a.' + v)); }); add(...require('../../shared/sheet.js').keys(id));
}
// The puzzles (d.) are checked in shared/test/discover.test.js
test('every text that the page asks for exists, and none is left over', () => { assert.deepStrictEqual([...used].filter(k => !(k in EN)), []); assert.deepStrictEqual(Object.keys(EN).filter(k => !k.startsWith('d.') && !used.has(k)), []); });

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
    for (const pre of ['kind.', 'neck.', 'wool.', 'salt.', 'flame.', 'lid.', 'metal.', 'fuel.', 'shield.', 'test.', 'liquid.', 'inst.', 'at.', 'go.', 'p.', 'a.']) unlike(Object.keys(t).filter(k => k.startsWith(pre)));
    for (const id in P) { unlike([0, 1, 2].map(i => `q.${id}.${i}`)); unlike([0, 1, 2].map(i => `cfg.${id}.${i}`)); unlike(P[id].ask.map(([q]) => `ask.${id}.${q}`)); }
  }
});
