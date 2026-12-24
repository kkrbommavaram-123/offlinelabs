// Every text the page can ask for exists, in every language. Run: node --test environ-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js'), P = E.PRACTICALS;
const I18N = require('../../shared/i18n.js');
const src = f => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8');
const S = JSON.parse(src('strings.json')), EN = S.en, app = src('app.js'), rules = src('practicals.js');

const used = new Set([...src('shell.html').matchAll(/data-i18n(?:-label)?="([^"]+)"/g)].map(m => m[1]));
const add = (...k) => k.forEach(x => used.add(x)), list = (pre, a) => a.forEach(x => add(pre + x));
for (const [, k] of app.matchAll(/'((?:toast|fb|btn|hint|need|chk|did|col|help)(?:[A-Z]\w*))'/g)) add(k);
for (const [, k] of rules.matchAll(/'(slip\.\w+)'/g)) add(k);
add('pick', 'noRows', 'helpWith', 'ask.dec1', 'open', 'diff', 'through', 'kept', 'lost', 'vanish', 'go.soil', 'go.jar', 'go.water');
const KINDS = ['air', 'wind', 'soil', 'water'];
['kind.', 'hint.', 'real.'].forEach(x => list(x, KINDS)); list('f.', ['t', 'rh', 'from', 'force', 'type', 'what', 'place', 'sample']);
list('from.', K.FROM); list('force.', ['calm', 'breeze', 'strong']); list('type.', K.SOILS); list('place.', K.WATERS); list('test.', ['dry', 'wet', 'wind', 'light', 'water', 'roll', 'jar', 'oven', 'ph']); list('say.', K.says()); list('read.', [...Object.keys(K.NEAR), 'roll']);
list('why.', ['air.dry', 'air.damp', 'air.full', 'wind.calm', ...K.FROM.map(x => 'wind.' + x), ...['water', 'roll', 'jar'].flatMap(x => K.SOILS.map(s => x + '.' + s)), 'oven', ...K.WATERS.map(x => 'water.' + x)]);
for (const id in P) {
  ['p.', 'aim.', 'q.', 'cfg.', 'meas.', 'calc.', 'fact.'].forEach(x => add(x + id)); [0, 1, 2].forEach(i => add(`q.${id}.${i}`, `cfg.${id}.${i}`)); add(`cfg.${id}.no`); if (P[id].table) add('graph.' + id); list('help.', P[id].fields[1][1]);
  P[id].ask(P[id].make(Math.random)).forEach(([q, a]) => { const u = /^[PQR]$/.test(q); add(`ask.${id}.${u ? 'u' : q}`); if (typeof a === 'string') add(`how.${id}.${q.startsWith('hum') ? 'hum' : q}`); else { add(u ? 'slip.type' : `slip.${id}.${q}`); if (!u && q !== 'crops') a.filter(v => !/^[PQR]$/.test(v)).forEach(v => add('a.' + v)); } }); add(...require('../../shared/sheet.js').keys(id));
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
      assert.strictEqual(here.split('|').length, EN[k].split('|').length, what + ' | parts'); assert.strictEqual((here.match(/[×÷−=]/g) || []).join(), (EN[k].match(/[×÷−=]/g) || []).join(), what + ' | signs');
      if (code !== 'en' && wordless(here).length > 14) assert.notStrictEqual(here, EN[k], what + ' | still English');
    }
  }
});
test('things that must look different have different names in every language', () => {
  for (const code in S) {
    const t = S[code], unlike = keys => { const v = keys.map(k => t[k].toLowerCase()); v.forEach((x, i) => assert.strictEqual(v.indexOf(x), i, `${code}: ${keys[i]} and ${keys[v.indexOf(x)]} are both ${x}`)); };
    for (const pre of ['kind.', 'from.', 'force.', 'type.', 'place.', 'test.', 'say.', 'p.', 'a.', 'read.', 'go.']) unlike(Object.keys(t).filter(k => k.startsWith(pre)));
    for (const id in P) { unlike([0, 1, 2].map(i => `q.${id}.${i}`)); unlike([0, 1, 2].map(i => `cfg.${id}.${i}`)); unlike(Object.keys(t).filter(k => k.startsWith(`ask.${id}.`))); }
  }
});
const bare = s => s.toLowerCase().replace(/(^| )(?:le |la |l’|ال)/g, '$1');   // without the article
test('the names of the soils are the same everywhere', () => { for (const code in S) K.SOILS.forEach((s, i) => assert.strictEqual(bare(S[code]['d.castle.' + i]), bare(S[code]['type.' + s]), code + s)); });
