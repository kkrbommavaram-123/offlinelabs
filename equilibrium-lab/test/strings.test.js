// Every text the page can ask for exists, in every language. Run: node --test equilibrium-lab/test/*.test.js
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
for (const [, k] of app.matchAll(/'((?:toast|fb|btn|hint|need|chk|did|col)[A-Z]\w*)'/g)) add(k);
for (const [, k] of rules.matchAll(/'((?:help|slip)\.\w+)'/g)) add(k);
add('pick', 'noRows', 'appTitle', 'helpWith', 'bathX', 'nothing', 'dayN', 'sample', 'solidU', 'bottle'); list('help.', K.TUBES);
const KINDS = ['red', 'cobalt', 'ph', 'ester', 'change'], OWN = { tube: K.TUBES, liquid: ['acid', 'base'], flask: E.FLASKS, thing: Object.keys(K.CHANGES), stage: K.STAGES, add: ['none', 'acid', 'water'] };
['kind.', 'hint.', 'real.'].forEach(x => list(x, KINDS)); list('go.', KINDS.slice(0, 4)); for (const f in OWN) list(f + '.', OWN[f]);
list('f.', ['tube', 'add', 't', 'liquid', 'solid', 'g', 'flask', 'day', 'thing', 'stage']); list('read.', ['red', 'shade', 'ph', 'titre', 'colour']); for (const i in K.LOOKS) list(`say.${i}.`, K.LOOKS[i]); list('type.', [...K.BOTTLES, ...K.SALTS]);
list('why.red.', ['water', 'alone', 'iron', 'thio', 'turns', 'solid', 'brown']); list('why.cobalt.', ['cold', 'hot', 'room', 'acid', 'water']); list('why.ph.', ['acid', 'base', 'ethanoate', 'ammonium', 'none']); list('why.ester.', ['blank', 'start', 'go', 'still', 'two', 'three']); add('why.change.start'); for (const x of OWN.thing) list(`why.change.${x}.`, ['there', 'back']);
Object.keys(P).filter(id => P[id].graph).forEach(id => add('graph.' + id));
for (const id in P) {
  ['p.', 'aim.', 'q.', 'cfg.', 'meas.', 'calc.', 'fact.'].forEach(x => add(x + id)); [0, 1, 2].forEach(i => add(`q.${id}.${i}`, `cfg.${id}.${i}`)); add(`cfg.${id}.no`);
  P[id].ask(P[id].make(Math.random)).forEach(([q, a]) => { const u = /^[A-DP-S]$/.test(q); add(`ask.${id}.${u ? 'u' : q}`); if (typeof a !== 'string' && !(id === 'cobalt' && q === 'acid')) a.forEach(v => add((u && id !== 'reverse' ? 'type.' : 'a.') + v)); }); add(...require('../../shared/sheet.js').keys(id));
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
      if (code !== 'en' && !/[→⇌]/.test(here) && wordless(here).length > 14) assert.notStrictEqual(here, EN[k], what + ' | still English');
    }
  }
});
test('goggles are called protective in every language', () => {
  const word = { en: 'goggles', hi: 'सुरक्षा चश्मा', te: 'రక్షణ కళ్లద్దాలు', ta: 'பாதுகாப்புக் கண்ணாடி', bn: 'নিরাপত্তা চশমা', ar: 'نظارات واقية', es: 'gafas de protección', fr: 'lunettes de protection', pt: 'óculos de proteção', sw: 'miwani ya kinga' };
  for (const code in S) for (const k of Object.keys(EN).filter(k => /^(real|care)\./.test(k))) assert.ok(S[code][k].includes(word[code]), code + ' ' + k);
});
test('things that must look different have different names in every language', () => {
  for (const code in S) {
    const t = S[code], unlike = keys => { const v = keys.map(k => t[k].toLowerCase()); v.forEach((x, i) => assert.strictEqual(v.indexOf(x), i, `${code}: ${keys[i]} and ${keys[v.indexOf(x)]} are both ${x}`)); };
    for (const pre of ['kind.', 'type.', 'tube.', 'add.', 'liquid.', 'flask.', 'thing.', 'stage.', 'say.red.', 'say.colour.', 'p.', 'read.']) unlike(Object.keys(t).filter(k => k.startsWith(pre)));
    for (const id in P) { unlike([0, 1, 2].map(i => `q.${id}.${i}`)); unlike([0, 1, 2].map(i => `cfg.${id}.${i}`)); unlike(Object.keys(t).filter(k => k.startsWith(`ask.${id}.`))); P[id].ask(P[id].make(Math.random)).forEach(([q, a]) => { if (typeof a !== 'string' && `a.${a[0]}` in t) unlike(a.map(v => 'a.' + v)); }); }
  }
});
