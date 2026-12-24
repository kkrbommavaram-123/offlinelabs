// Every text the page can ask for exists, in every language. Run: node --test crystals-lab/test/*.test.js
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
for (const [, k] of app.matchAll(/'((?:toast|fb|btn|hint|need|chk|did|col|help|lbl|why|ans|tube)(?:[A-Z]\w*|\.\w+(?:\.\w+)*))'/g)) add(k);
for (const [, k] of rules.matchAll(/'((?:help|slip)(?:\.\w+)+)'/g)) add(k);
const FIELDS = ['target', 'method', 'step', 'powder', 'how', 'run', 'see', 'do', 'with', 'n', 'volume', 'cool', 'sample', 'tube', 'rate', 'read', 'salt', 'second', 'acid', 'speed', 'liquid', 'place'];
add('pick', 'noRows', 'appTitle', 'o.none', 'go.do'); list('f.', FIELDS); list('s.', [...K.TARGETS, ...K.SUBSTANCES, ...K.DOUBLES]); list('method.', K.WAYS);
list('step.', ['stir', 'heat', 'weigh', 'hot', 'paper', 'crystals', 'colour', 'size', 'mix', 'dissolve', 'grow']); list('how.', ['cool', 'dry']); list('run.', ['indicator', 'plain']); list('see.', ['before', 'after', 'salt']); list('do.', ['mix', 'acid', 'wash']); list('with.', K.WITHS); list('cool.', ['ice', 'room']);
list('tube.', ['crude', 'clean', 'mix']); list('rate.', ['slow', 'fast']); list('read.', ['start', 'end']); list('acid.', ['with', 'without']); list('speed.', ['slow', 'fast']); list('liquid.', ['water', 'oxalate']); list('place.', ['dark', 'light']);
list('num.', ['mL', 'g', 'start', 'end']); list('lblRead.', ['mL', 'g', 'deg']); list('rest.', ['oxide', 'vitriol', 'acid']); list('away.', ['common', 'barium', 'silver']); list('where.', ['paper', 'liquid', 'crystals']); list('ans.', ['volume', 'mass', 'share', 'mp', 'yield']);
list('why.weigh.', ['excess', 'neutral', 'double', 'oxalate']);
for (const id in P) {
  ['p.', 'real.', 'aim.', 'q.', 'cfg.', 'fact.', 'meas.'].forEach(x => add(x + id)); [0, 1, 2].forEach(i => add(`q.${id}.${i}`, `cfg.${id}.${i}`)); add(`cfg.${id}.no`); P[id].says.forEach(k => add('o.' + k)); add(...require('../../shared/sheet.js').keys(id));
  if (id !== 'way') for (let i = 1; i < 60; i++) P[id].ask(P[id].make(() => (i * 0.6180339) % 1)).forEach(([q]) => add(`ask.${id}.${q}`, ...(q === 'mass' ? [] : [`help.${id}.${q}`])));
}
const all = (id, h) => { const go = w => { const next = P[id].fields(h, w).find(([f]) => !(f in w)); return next ? next[1].flatMap(v => go(Object.assign({}, w, { [next[0]]: v }))) : [w]; }; return go({}).map(w => P[id].bench(h, w)); };
const every = Object.keys(P).flatMap(id => [0.05, 0.4, 0.8, 0.97].flatMap(x => { let n = 0; return all(id, P[id].make(() => (x + 0.31 * n++) % 1)); }));
// The reason that Explore Mode gives for each result
for (const s of every) if (!K.unit(s)) { const k = [...K.truths(s)][0]; if (k !== 'none' && !(s.kind === 'precip' && s.do === 'wash')) add('why.' + k); }
// The puzzles (d.) are checked in shared/test/discover.test.js
test('every text that the page asks for exists, and none is left over', () => { assert.deepStrictEqual([...used].filter(k => !(k in EN)), []); assert.deepStrictEqual(Object.keys(EN).filter(k => !k.startsWith('d.') && !used.has(k)), []); });

test('everything that any bench can show has a name', () => { for (const s of every) { if (K.unit(s)) continue; assert.ok(K.truths(s).size, JSON.stringify(s)); K.truths(s).forEach(k => assert.ok(EN['o.' + k], k)); } });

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
    for (const pre of ['f.', 's.', 'method.', 'how.', 'run.', 'see.', 'do.', 'with.', 'cool.', 'tube.', 'rate.', 'read.', 'acid.', 'speed.', 'liquid.', 'place.', 'rest.', 'away.', 'where.', 'ans.', 'num.', 'p.']) unlike(Object.keys(t).filter(k => k.startsWith(pre)));
    for (const id in P) { unlike(['none', ...P[id].says].map(k => 'o.' + k)); unlike([0, 1, 2].map(i => `q.${id}.${i}`)); unlike([0, 1, 2].map(i => `cfg.${id}.${i}`)); }
  }
});
