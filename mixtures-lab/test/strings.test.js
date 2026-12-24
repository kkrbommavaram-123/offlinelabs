// Every text the page can ask for exists, in every language. Run: node --test mixtures-lab/test/*.test.js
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
for (const [, k] of app.matchAll(/'((?:toast|fb|btn|hint|need|chk|did|col|help|lbl|why|no|ans)(?:[A-Z]\w*|\.\w+))'/g)) add(k);
for (const [, k] of rules.matchAll(/'((?:help|slip)\.\w+)'/g)) add(k);
const PAPERS = Object.keys(K.PAPER), AGENTS = Object.keys(K.AGENTS), OILS = Object.keys(K.OILS), KINDS = ['tell', 'split', ...PAPERS, 'sol', 'dialysis', 'emulsion', 'water'];
add('pick', 'noRows', 'appTitle', 'o.none', 'o.pale', 'o.dim.sol', 'o.clear.sol', 'ans.rf', 'ans.times', 'help.iron', 'help.starch'); list('go.', ['do', 'test', 'run', 'shake']); list('f.', ['sample', 'test', 'mixture', 'method', 'ink', 'spray', 'read', 'what', 'water', 'look', 'trough', 'n', 'agent', 'oil', 'dose', 'step']);
list('x.', K.SAMPLES); list('type.', K.TYPES); list('test.', [...K.TESTS, 'silver', 'colour', ...K.CHECKS]); list('mixture.', K.MIXTURES); list('method.', K.METHODS); list('spray.', ['bare', 'ammonia', 'dmg', 'ninhydrin']); list('read.', ['front', 'low', 'high']);
for (const k of PAPERS) if (k !== 'ions') list('s.', Object.keys(K.PAPER[k].rf)); list('s.', K.SOLS); list('what.', ['iron', 'starch']); list('water.', ['boil', 'cold']); list('look.', K.LOOKS); list('trough.', ['fresh', 'same']); list('agent.', ['nothing', ...AGENTS]); list('oil.', OILS); list('step.', K.STEPS);
list('num.', ['mm', 'min', 'NTU']); list('lblRead.', ['mm', 'min', 'NTU']); list('love.', ['philic', 'phobic']); list('keeps.', ['sol', 'ions', 'both']); list('a.', ['yes', 'no']);
list('why.', [...K.TESTS, ...K.MIXTURES, ...PAPERS, 'iron', 'ironCold', 'starch', 'starchCold', 'smell', 'germs', 'same.soon', 'sand.none', 'sand.far']); list('no.', K.METHODS);
list('ask.', ['low', 'high', 'rf', 'iron', 'starch', 'time', 'change', 'stays', 'agent', 'times', 'dose', 'smell', 'germs']);
for (const kind of KINDS) add('p.' + kind, 'real.' + kind);
for (const id in P) { ['aim.', 'q.', 'cfg.', 'fact.', 'meas.'].forEach(x => add(x + id)); [0, 1, 2].forEach(i => add(`q.${id}.${i}`, `cfg.${id}.${i}`)); add(`cfg.${id}.no`); P[id].says.forEach(k => add('o.' + k)); add(...require('../../shared/sheet.js').keys(id)); }
// The puzzles (d.) are checked in shared/test/discover.test.js
test('every text that the page asks for exists, and none is left over', () => { assert.deepStrictEqual([...used].filter(k => !(k in EN)), []); assert.deepStrictEqual(Object.keys(EN).filter(k => !k.startsWith('d.') && !used.has(k)), []); });

test('everything that any bench can show has a name', () => {
  const all = [...K.SAMPLES.flatMap(sample => K.TESTS.map(test => ({ kind: 'tell', sample, test }))), ...K.MIXTURES.flatMap(mixture => K.METHODS.map(method => ({ kind: 'split', mixture, method }))),
    ...K.LOOKS.flatMap(look => [...K.SOLS.map(sol => ({ kind: 'sol', what: 'ready', sol, look })), ...['iron', 'starch'].flatMap(what => ['boil', 'cold'].map(water => ({ kind: 'sol', what, water, look })))]),
    ...K.HALVES.flatMap(n => ['fresh', 'same'].flatMap(water => ['silver', 'colour'].map(test => ({ kind: 'dialysis', need: 5, water, n, test })))), ...K.STEPS.flatMap(step => ['smell', 'germs'].map(test => ({ kind: 'water', best: 30, dose: 30, step, test })))];
  for (const b of all) { assert.ok(K.truths(b).size, JSON.stringify(b)); K.truths(b).forEach(k => assert.ok(EN['o.' + k], k)); if (P[b.kind]) K.truths(b).forEach(k => assert.ok(k === 'none' || P[b.kind].says.includes(k), `${b.kind}: ${k} cannot be written down`)); }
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
      assert.strictEqual(here.split('|').length, EN[k].split('|').length, what + ' | parts'); assert.strictEqual((here.match(/→/g) || []).length, (EN[k].match(/→/g) || []).length, what);
      if (code !== 'en' && wordless(here).length > 14) assert.notStrictEqual(here, EN[k], what + ' | still English');
    }
  }
});
test('things that must look different have different names in every language', () => {
  for (const code in S) {
    const t = S[code], unlike = keys => { const v = keys.map(k => t[k].toLowerCase()); v.forEach((x, i) => assert.strictEqual(v.indexOf(x), i, `${code}: ${keys[i]} and ${keys[v.indexOf(x)]} are both ${x}`)); };
    for (const pre of ['x.', 's.', 'type.', 'test.', 'mixture.', 'method.', 'spray.', 'read.', 'what.', 'water.', 'look.', 'trough.', 'agent.', 'oil.', 'step.', 'love.', 'keeps.', 'a.', 'p.', 'ask.']) unlike(Object.keys(t).filter(k => k.startsWith(pre)));
    for (const id in P) { unlike(['none', ...P[id].says].map(k => 'o.' + k)); unlike([0, 1, 2].map(i => `q.${id}.${i}`)); unlike([0, 1, 2].map(i => `cfg.${id}.${i}`)); }
  }
});
