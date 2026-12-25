// Every text the page can ask for exists, in every language. Run: node --test animals-lab/test/*.test.js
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
const add = (...k) => k.forEach(x => used.add(x)), list = (pre, a) => a.forEach(x => add(pre + x)), KINDS = Object.keys(P);
for (const [, k] of app.matchAll(/'((?:toast|fb|btn|hint|need|chk|col|help|ans)(?:[A-Z]\w*))'/g)) add(k);
for (const [, k] of rules.matchAll(/'(help\.\w+|slip\.\w+)'/g)) add(k);
add('pick', 'noRows', 'appTitle', 'helpWith', 'ask.dec1', 'go.look', 'go.joints', 'read.look');
['kind.', 'hint.', 'real.', 'p.', 'aim.', 'q.', 'cfg.', 'meas.', 'calc.', 'fact.'].forEach(x => list(x, KINDS)); for (const [, k] of app.matchAll(/\['(\w+)', (?:E\.|K\.|Object)/g)) add('f.' + k);
list('read.', Object.keys(K.NEAR)); list('look.', Object.values(K.LOOKS).flat()); list('type.', [...Object.keys(K.HOME), ...Object.values(K.GROUP), ...Object.values(K.CLASS), ...['groups', 'classes', 'bones', 'spine', 'limbs', 'teeth', 'heart', 'organs'].flatMap(k => Object.keys(K.TAB[k])), ...K.JOINTS]);
for (const k in K.TAB) for (const l of K.LOOKS[k]) K.says({ kind: k, look: l }).filter(v => v !== '#').forEach(v => add(`say.${l}.${v}`));
for (const id of KINDS) {
  add('f.u');   // the letter of the specimen
  [0, 1, 2].forEach(i => add(`q.${id}.${i}`, `cfg.${id}.${i}`)); add(`cfg.${id}.no`, ...require('../../shared/sheet.js').keys(id));
  const all = id === 'organs' ? Object.values(K.HOME).flat() : [...new Set(E.SETS[id].map(P[id].name))]; list(`why.${id}.`, all); add(`ask.${id}.u`);
  P[id].ask(P[id].make(Math.random)).forEach(([q, a]) => { if (/^[P-U]$/.test(q)) return; add(`ask.${id}.${q.replace(/^n[PQR]$/, 'n')}`); if (typeof a === 'string') add('how.' + id); else { add(`slip.${id}.${q}`); a.forEach(v => add(EN['a.' + v] ? 'a.' + v : 'type.' + v)); } });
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
      assert.strictEqual(here.split('|').length, EN[k].split('|').length, what + ' | parts');
      if (code !== 'en' && wordless(here).length > 14) assert.notStrictEqual(here, EN[k], what + ' | still English');
    }
  }
});
test('things that must look different have different names in every language', () => {
  for (const code in S) {
    const t = S[code], unlike = keys => { const v = keys.map(k => t[k].toLowerCase()); v.forEach((x, i) => assert.strictEqual(v.indexOf(x), i, `${code}: ${keys[i]} and ${keys[v.indexOf(x)]} are both ${x}`)); };
    for (const pre of ['kind.', 'p.', 'a.', 'read.']) unlike(Object.keys(t).filter(k => k.startsWith(pre)));
    for (const id of KINDS) {
      unlike([0, 1, 2].map(i => `q.${id}.${i}`)); unlike([0, 1, 2].map(i => `cfg.${id}.${i}`)); unlike(Object.keys(t).filter(k => k.startsWith(`ask.${id}.`))); unlike(K.LOOKS[id].map(l => 'look.' + l));
      for (const l of K.LOOKS[id]) if (K.TAB[id]) unlike(K.says({ kind: id, look: l }).filter(v => v !== '#').map(v => `say.${l}.${v}`));
      for (const u of P[id].letters) unlike(E.names(id, u).map(v => 'type.' + v)); if (id !== 'organs') unlike(E.SETS[id].map(v => 'type.' + v));
    }
    unlike(Object.keys(K.HOME).map(v => 'type.' + v));
  }
});
