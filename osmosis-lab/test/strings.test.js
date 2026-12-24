// Every text the page can ask for exists, in every language. Run: node --test osmosis-lab/test/*.test.js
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
used.delete('ask.dec'); add('ask.dec1', 'ask.dec2', 'pick', 'noRows', 'appTitle', 'helpWith', 'pred'); used.delete('pred');
const KINDS = ['cube', 'race', 'bag', 'pores', 'strip', 'cup', 'stem'];
['kind.', 'hint.', 'real.', 'go.', 'at.'].forEach(x => list(x, KINDS)); used.delete('at.stem'); add('at.before', 'liquid.water'); used.delete('help.cup'); add('help.cup0', 'help.cup1');
list('f.', ['side', 'temp', 'acid', 'in', 'out', 'fill', 'test', 'c', 'type', 'twig', 'look', 'bag', 'cup']); list('fill.', Object.keys(K.FILLS)); list('test.', ['iodine', 'benedict']); list('type.', ['sugar', 'water', 'boiled']); list('twig.', K.TWIGS); list('look.', ['section', 'leaves', 'bark']);
list('read.', Object.values(K.INST)); const SEEN = ['black', 'brown', 'red', 'blue', 'sec.red', 'sec.none', 'leaf.fresh', 'leaf.wilt', 'bark.smooth', 'bark.bulge', 'bark.dead']; list('say.', SEEN); list('why.', SEEN);
list('why.', ['cube', 'race', 'bag.up', 'bag.down', 'bag.same', 'strip.up', 'strip.down', 'strip.same', 'type.sugar', 'type.water', 'type.boiled']);
for (const id in P) {
  ['p.', 'aim.', 'q.', 'cfg.', 'meas.', 'calc.', 'fact.'].forEach(x => add(x + id)); [0, 1, 2].forEach(i => add(`q.${id}.${i}`, `cfg.${id}.${i}`)); add(`cfg.${id}.no`);
  P[id].ask(P[id].make(Math.random)).forEach(([q, a]) => { const u = /^[ABCPQR]$/.test(q); add(`ask.${id}.${u ? 'u' : q}`); if (typeof a !== 'string') a.forEach(v => add((u && { pores: 'fill.', cup: 'type.', stem: 'twig.' }[id] || 'a.') + v)); }); add(...require('../../shared/sheet.js').keys(id));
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
    for (const pre of ['kind.', 'fill.', 'test.', 'type.', 'twig.', 'look.', 'say.', 'go.', 'p.', 'a.', 'read.']) unlike(Object.keys(t).filter(k => k.startsWith(pre)));
    for (const id in P) { unlike([0, 1, 2].map(i => `q.${id}.${i}`)); unlike([0, 1, 2].map(i => `cfg.${id}.${i}`)); unlike(Object.keys(t).filter(k => k.startsWith(`ask.${id}.`))); }
  }
});
