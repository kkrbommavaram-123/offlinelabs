// Every text the page can ask for exists, in every language. Run: node --test metals-lab/test/*.test.js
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
add('pick', 'noRows', 'never', 'appTitle', 'helpWith', 'c.x'); used.delete('c.x');
for (const k of ['strip', 'water', 'solid', 'pair', 'ph', 'rust', 'heat', 'type', 'halo']) add('kind.' + k, 'hint.' + k, 'real.' + k);
list('go.', ['dip', 'start', 'acid', 'drop', 'week', 'mix']); list('help.', K.SORTS); list('f.', ['metal', 'salt', 'rubbed', 'by', 'solid', 'acid', 'tool', 'sample', 'bottle', 'test', 'stuff', 'check', 'ind', 'nail', 'r', 'halide', 'halogen', 'hexane']);
list('rubbed.', ['yes', 'no']); list('by.', ['cold', 'steam']); list('hexane.', ['yes', 'no']); list('acid.', ['h2so4', 'hcl']);
list('m.', K.ORDER.filter(m => m !== 'H')); list('s.', K.STRIPS); list('x.', Object.keys(K.SOLIDS)); list('tool.', K.TOOLS); list('sm.', Object.keys(K.SAMPLES)); list('ind.', Object.keys(K.INDICATORS)); list('nail.', K.NAILS); list('why.', K.NAILS); list('r.', Object.keys(K.REACTIONS));
['hw.', 'k.', 'h.'].forEach(x => list(x, K.HALOGENS)); list('w.', ['flame', 'ball', 'stream', 'few', 'none', 'bright', 'yellow', 'glow']); list('rule.', K.SORTS); list('sort.', K.SORTS); list('n.', ['acid', 'neutral', 'alkali']); list('ty.', K.TYPES); list('tyWhy.', K.TYPES); list('c.', K.NAMES); list('rank.', ['1', '2', '3', '4']); list('a.', ['yes', 'no', 'faster', 'slower', 'same', 'stops', 'acidOnly', 'alkaliOnly', 'both']); add('go.heat', 'a.coldOther', 'a.hotColour', 'a.itMelts'); for (const pre of ['u.', 'why.']) list(pre, Object.keys(K.STUFF)); list('check.', K.CHECKS); list('way.', K.WAYS); add('test.zinc', 'b.nacl', 'why.saltwater', 'why.zincate', 'why.noGas'); list('ask.', ['zn', 'co', 'new', 'low', 'air', 'water', 'salt', 'coat']);
for (const id in P) { ['p.', 'aim.', 'q.', 'cfg.', 'meas.', 'fact.'].forEach(x => add(x + id)); [0, 1, 2].forEach(i => add(`q.${id}.${i}`, `cfg.${id}.${i}`)); add(`cfg.${id}.no`); P[id].says.filter(k => !k.startsWith('ph.')).forEach(k => add('o.' + k)); add(...require('../../shared/sheet.js').keys(id)); }
add('o.none', 'o.paper', 'o.turn.blueGreen');
// The puzzles (d.) are checked in shared/test/discover.test.js
test('every text that the page asks for exists, and none is left over', () => { assert.deepStrictEqual([...used].filter(k => !(k in EN)), []); assert.deepStrictEqual(Object.keys(EN).filter(k => !k.startsWith('d.') && !used.has(k)), []); });

test('everything that any bench can show has a name', () => {
  const see = s => K.truths(s).forEach(k => assert.ok(k.startsWith('ph.') || EN['o.' + k], k));
  for (const m of K.STRIPS) for (const s of [...K.STRIPS, 'H']) for (const rubbed of [true, false]) see({ kind: 'strip', metal: m, salt: s, rubbed });
  for (const x in K.SOLIDS) for (const acid of ['h2so4', 'hcl']) for (const tool of K.TOOLS) see({ kind: 'solid', solid: x, acid, tool });
  for (const bottle of K.BOTTLES) for (const t of K.TESTS) for (const tool of K.TOOLS) see({ kind: 'pair', bottle, test: t, tool });
  for (const stuff in K.STUFF) for (const check of K.CHECKS) see({ kind: 'heat', stuff, check });
  for (const a of K.HALOGENS) for (const b of K.HALOGENS) for (const hexane of [true, false]) see({ kind: 'halo', water: a, salt: b, hexane });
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
      assert.strictEqual(here.split('|').length, EN[k].split('|').length, what + ' | parts'); assert.strictEqual((here.match(/[→←]/g) || []).length, (EN[k].match(/→/g) || []).length, what);
      if (code !== 'en' && wordless(here).length > 14) assert.notStrictEqual(here, EN[k], what + ' | still English');
    }
  }
});
test('things that must look different have different names in every language', () => {
  for (const code in S) {
    const t = S[code], unlike = keys => { const v = keys.map(k => t[k].toLowerCase()); v.forEach((x, i) => assert.strictEqual(v.indexOf(x), i, `${code}: ${keys[i]} and ${keys[v.indexOf(x)]} are both ${x}`)); };
    for (const pre of ['m.', 's.', 'sm.', 'ind.', 'nail.', 'u.', 'check.', 'way.', 'o.h.', 'o.cold.', 'o.scale.', 'r.', 'hw.', 'k.', 'h.', 'ty.', 'sort.', 'n.', 'a.', 'rank.', 'kind.', 'o.rust.', 'o.top.', 'o.turn.', 'o.coat.', 'o.sign.', 'p.']) unlike(Object.keys(t).filter(k => k.startsWith(pre)));
    for (const id in P) { unlike(['none', ...P[id].says].filter(k => !k.startsWith('ph.')).map(k => 'o.' + k)); unlike([0, 1, 2].map(i => `q.${id}.${i}`)); unlike([0, 1, 2].map(i => `cfg.${id}.${i}`)); }
  }
});
test('the halogen lines name both halogens, never "the first" and "the second"', () => {
  // The bench lists the salt first and the added halogen second, so "the first" could mean either
  const count = (s, x) => s.split(x).length - 1;
  for (const code in S) for (const k of ['why.halOn', 'why.halOff']) {
    const s = S[code][k]; assert.ok(count(s, '{b}') === (code === 'fr' ? 1 : 2) && count(s, '{a}') >= 1, `${code}.${k}: ${s}`);
    assert.ok(!/primer|segundo|premier|second|primeiro|முதல|இரண்டாவ/.test(s), `${code}.${k}: ${s}`);
  }
});
