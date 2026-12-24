// Every text the page can ask for exists, in every language. Run: node --test slides-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const K = require('../src/kernel.js');
const { PRACTICALS: P } = require('../src/practicals.js');
const I18N = require('../../shared/i18n.js');
const src = f => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8');
const S = JSON.parse(src('strings.json')), EN = S.en, app = src('app.js');

const used = new Set([...src('shell.html').matchAll(/data-i18n(?:-label)?="([^"]+)"/g)].map(m => m[1]));
const add = (...k) => k.forEach(x => used.add(x)), list = (pre, a) => a.forEach(x => add(pre + x));
for (const [, k] of app.matchAll(/'((?:toast|fb|btn|hint|need|chk|col)[A-Z]\w*)'/g)) add(k);
add('pick', 'noRows', 'appTitle', 'slide', 'cell', 'f.slide', 'f.look', 'f.cell', 'f.type', 'f.part', 'help.look', 'help.cell');
for (const g in K.GROUPS) {
  add('kind.' + g); if (g !== 'meiosis') list('look.', K.looks(g));
  for (const type of K.GROUPS[g]) {
    add('about.' + type); if (g !== 'meiosis') add('type.' + type, 'tell.' + type); K.looks(g).forEach(look => list('say.', K.says({ type, look })));
    // Every name that a tap can give: the parts that can be looked for, and what lies anywhere on the slide
    const s = K.S.slide(type, 7, {}), R = K.START[type] * 0.6, parts = new Set(Object.keys(s.find)); for (let i = 0; i < 90000; i++) { const p = s.part((i % 300 - 150) / 150 * R, (Math.floor(i / 300) - 150) / 150 * R); if (p) parts.add(p); } parts.forEach(p => add('part.' + p, 'does.' + p));
  }
}
for (const id in P) {
  ['p.', 'aim.', 'q.', 'cfg.', 'meas.', 'calc.', 'fact.'].forEach(x => add(x + id)); [0, 1, 2].forEach(i => add(`q.${id}.${i}`, `cfg.${id}.${i}`)); add(`cfg.${id}.no`);
  P[id].ask(P[id].make(Math.random)).forEach(([q, a]) => { const u = /^[PQRS]$/.test(q); add(`ask.${id}.${u ? 'u' : q}`); if (Array.isArray(a)) a.filter(v => !/^[A-T]$/.test(v) && !K.groupOf(v)).forEach(v => add('a.' + v)); if (!u && id !== 'meiosis' ) add(`slip.${id}.${q}`); });
  add(...require('../../shared/sheet.js').keys(id));
}
list('slip.meiosis.', ['order', 'twice', 'pairs', 'half', 'each', 'why']);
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
    for (const pre of ['kind.', 'type.', 'part.', 'does.', 'say.', 'p.', 'a.', 'tell.', 'look.']) unlike(Object.keys(t).filter(k => k.startsWith(pre)));
    for (const id in P) { unlike([0, 1, 2].map(i => `q.${id}.${i}`)); unlike([0, 1, 2].map(i => `cfg.${id}.${i}`)); unlike(Object.keys(t).filter(k => k.startsWith(`ask.${id}.`))); }
  }
});
