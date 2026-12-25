// Every text the page can ask for exists, in every language. Run: node --test dna-lab/test/*.test.js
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
add('part.osci', 'part.mould', 'pick', 'noRows', 'appTitle', 'helpWith', 'ask.dec1', 'ask.dec2', 'go.look', 'read.look', 'f.of', 'f.u', 'f.look');
const SAY = { at: 'pair', gc: 'pair', one: 'match', two: 'match', three: 'match' }, RAW = v => /^[A-D]$|^[ACGTU]{3}$|^[TCG]$|^\d+$/.test(v), word = v => (EN['a.' + v] ? 'a.' : 'type.') + v;   // RAW: letters and numbers that need no words
const chipless = ['copy', 'plus', 'minus'];   // these genes are shown as letters
['kind.', 'hint.', 'real.', 'p.', 'aim.', 'q.', 'cfg.', 'meas.', 'calc.', 'fact.'].forEach(x => list(x, KINDS));
list('read.', Object.keys(K.UNIT)); list('look.', Object.values(K.LOOKS).flat()); list('type.', KINDS.flatMap(id => [...E.SETS[id], ...E.SETS[id].map(P[id].name)]).filter(v => !chipless.includes(v)));
for (const k in K.TAB) for (const l of K.LOOKS[k]) K.says({ kind: k, look: l }).filter(v => v !== '#').forEach(v => add(`say.${SAY[l] || l}.${v}`));
for (const id of KINDS) {
  [0, 1, 2].forEach(i => add(`q.${id}.${i}`, `cfg.${id}.${i}`)); add(`cfg.${id}.no`, ...require('../../shared/sheet.js').keys(id));
  const all = [...new Set(E.SETS[id].map(P[id].name))]; list(`why.${id}.`, all); add(`ask.${id}.u`);
  P[id].ask(P[id].make(Math.random)).forEach(([q, a]) => { if (/^[P-T]$/.test(q)) return; add(`ask.${id}.${q}`); if (typeof a === 'string') add('how.' + id); else { add(`slip.${id}.${q}`); a.filter(v => !RAW(v)).forEach(v => add(word(v))); } });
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
    for (const pre of ['kind.', 'p.', 'read.']) unlike(Object.keys(t).filter(k => k.startsWith(pre)));
    for (const id of KINDS) {
      unlike([0, 1, 2].map(i => `q.${id}.${i}`)); unlike([0, 1, 2].map(i => `cfg.${id}.${i}`)); unlike(Object.keys(t).filter(k => k.startsWith(`ask.${id}.`))); unlike(K.LOOKS[id].map(l => 'look.' + l));
      for (const l of K.LOOKS[id]) if (K.TAB[id]) unlike(K.says({ kind: id, look: l }).filter(v => v !== '#').map(v => `say.${SAY[l] || l}.${v}`));
      P[id].know.forEach(([, a]) => unlike(a.filter(v => !RAW(v)).map(word))); for (const u of P[id].letters) unlike(E.names(id, u).map(v => 'type.' + v)); unlike(E.SETS[id].filter(v => !chipless.includes(v)).map(v => 'type.' + v));
    }
  }
});
