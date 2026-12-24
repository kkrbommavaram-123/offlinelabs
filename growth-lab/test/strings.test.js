// Every text the page can ask for exists, in every language. Run: node --test growth-lab/test/*.test.js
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
for (const [, k] of rules.matchAll(/'(slip\.\w+)'/g)) add(k);
const KINDS = Object.keys(K.INST);
['kind.', 'hint.', 'real.', 'go.', 'at.'].forEach(x => list(x, KINDS)); ['dish', 'pea'].forEach(x => used.delete('at.' + x)); add('day', 'run', 'gap');   // what is seen has no time, and the pea plant has its day
list('f.', ['seed', 'light', 'type', 'part', 'dish', 'gap', 'who', 'run', 'from', 'mm', 'plant', 'day', 't']); list('seed.', K.PLANTS); list('light.', ['side', 'turn']); list('type.', K.TYPES); list('part.', ['root', 'shoot']); list('who.', ['lice', 'maggot', 'same']); list('from.', ['above', 'below']); list('plant.', ['whole', 'cut', 'paste']);
list('read.', Object.values(K.INST)); list('say.', K.SAYS.dish); list('graph.', Object.keys(P).filter(id => P[id].graph));
list('why.', [...K.PLANTS.map(x => 'bend.' + x), 'bend.turn', 'dish.root', 'dish.shoot', 'dish.turn', 'dish.cutroot', 'dish.cutshoot', 'root.tip', 'root.zone', 'root.less', 'root.old', 'chamber.lice', 'chamber.maggot', 'chamber.same', 'pea.start', 'pea.whole', 'pea.cut', 'pea.paste', 'shoot.cold', 'shoot.warm']);
list('help.', ['whole', 'cap', 'collar', 'turn', 'lice', 'maggot', 'same', 'above', 'below']); ['help.', 'why.', 'why.bend.', 'why.dish.', 'why.root.', 'why.chamber.', 'why.pea.', 'why.shoot.', 'ask.'].forEach(x => used.delete(x));
for (const id in P) {
  ['p.', 'aim.', 'q.', 'cfg.', 'meas.', 'calc.', 'fact.'].forEach(x => add(x + id)); [0, 1, 2].forEach(i => add(`q.${id}.${i}`, `cfg.${id}.${i}`)); add(`cfg.${id}.no`);
  P[id].ask(P[id].make(Math.random)).forEach(([q, a]) => { const u = /^[PQR]$/.test(q); add(`ask.${id}.${u ? 'u' : q}`); if (typeof a === 'string') add(`how.${id}.${q}`); else a.forEach(v => add((u ? 'type.' : 'a.') + v)); }); add(...require('../../shared/sheet.js').keys(id));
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
    for (const pre of ['kind.', 'seed.', 'light.', 'type.', 'part.', 'who.', 'from.', 'plant.', 'say.', 'p.', 'a.', 'read.']) unlike(Object.keys(t).filter(k => k.startsWith(pre)));
    for (const id in P) { unlike([0, 1, 2].map(i => `q.${id}.${i}`)); unlike([0, 1, 2].map(i => `cfg.${id}.${i}`)); unlike(Object.keys(t).filter(k => k.startsWith(`ask.${id}.`))); }
  }
});
