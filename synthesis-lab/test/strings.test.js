// Every text the page can ask for exists, in every language. Run: node --test synthesis-lab/test/*.test.js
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
for (const [, k] of app.matchAll(/'((?:toast|fb|btn|hint|need|chk|did|col|help|lbl|why|ans|tube)(?:[A-Z]\w*|\.\w+(?:\.\w+)*))'/g)) add(k);
for (const [, k] of rules.matchAll(/'((?:help|slip)(?:\.\w+)+)'/g)) add(k);
const FIELDS = ['step', 'ratio', 'sample', 'sub', 'made', 'ald', 'ket', 'agent', 'zinc', 'second', 'liquid', 'amount', 'start', 'powder', 'medium', 'stage'];
add('pick', 'noRows', 'appTitle', 'go.do', 'hint.start', 'withKet', 'ansBottle', 'ansPowder', 'why.product', 'why.enough', 'ask.pair.sub', 'fbTrue'); list('f.', FIELDS); list('s.', [...K.TESTS, ...K.ALDS, ...K.KETS, ...K.SHELF]);
list('step.', ['mix', 'melt', 'weigh', 'test', 'pour', 'colour', 'alkali', 'nitrate', 'couple']); list('ratio.', K.RATIOS); list('sample.', ['crude', 'pure']); list('why.', ['crude', 'pure']); list('made.', ['XY', 'X', 'Y']); list('agent.', ['anhydride', 'acid']); list('zinc.', ['with', 'without']); list('amount.', ['few', 'enough']); list('has.', ['yes', 'no']);
list('start.', K.STARTS); list('powder.', ['crystals', 'left']); list('medium.', K.MEDIA); list('stage.', Object.keys(K.STAGES)); list('why.', ['para', 'ortho', ...Object.keys(K.STAGES)]); list('s.', Object.keys(K.STAGES));
list('num.', ['g', 'deg']); list('lblRead.', ['g', 'deg']); list('ans.', ['need', 'mp', 'yield']); list('why.weigh.', ['dba', 'amide', 'iodoform', 'nitro', 'yellow']);
for (const id in P) {
  ['p.', 'real.', 'aim.', 'q.', 'cfg.', 'fact.', 'meas.'].forEach(x => add(x + id)); [0, 1, 2].forEach(i => add(`q.${id}.${i}`, `cfg.${id}.${i}`)); add(`cfg.${id}.no`); P[id].says.forEach(k => add('o.' + k)); add(...require('../../shared/sheet.js').keys(id));
P[id].ask(P[id].make(() => 0.5)).forEach(([q]) => { if (!(q in K.SUBS)) add(`ask.${id}.${q}`); }); E.mark({ id, h: P[id].make(() => 0.5), rows: [], answers: {} }).forEach(m => add(m.help.k));
}
const all = (id, h) => { const go = w => { const next = P[id].fields(h, w).find(([f]) => !(f in w)); return next ? next[1].flatMap(v => go(Object.assign({}, w, { [next[0]]: v }))) : [w]; }; return go({}).map(w => P[id].bench(h, w)); };
const every = Object.keys(P).flatMap(id => [0.05, 0.4, 0.8, 0.97].flatMap(x => { let n = 0; return all(id, P[id].make(() => (x + 0.31 * n++) % 1)); }));
// The reason that Explore Mode gives for each result
for (const s of every) if (!K.unit(s)) { const k = [...K.truths(s)][0]; add('why.' + k); }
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
    for (const pre of ['f.', 's.', 'step.', 'ratio.', 'sample.', 'made.', 'agent.', 'zinc.', 'amount.', 'has.', 'ans.', 'p.', 'start.', 'powder.', 'medium.', 'stage.']) unlike(Object.keys(t).filter(k => k.startsWith(pre)));
    for (const id in P) { unlike(P[id].says.map(k => 'o.' + k)); unlike([0, 1, 2].map(i => `q.${id}.${i}`)); unlike([0, 1, 2].map(i => `cfg.${id}.${i}`)); }
  }
});
// Benzophenone is a solid, and the crystals are washed until no alkali is left
test('the text agrees with the bench', () => { assert.doesNotMatch(EN['step.test'], /liquid/i); assert.doesNotMatch(EN['why.crude'], /alkali/i); assert.match(EN['ask.iodoform.yield'], /more than enough propanone/); });
