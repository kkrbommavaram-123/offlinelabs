// Checks the text of the Discover puzzles, and the parts of shared/discover.js that need no browser.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const D = require('../discover.js');
const I18N = require('../i18n.js');
const WORDS = require('../discover.json');
const root = path.join(__dirname, '../..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
const LABS = ['columns', 'titration', 'circuit', 'optics', 'microscope', 'pendulum', 'sound', 'redox', 'salt', 'testtube', 'rates', 'heat', 'fluids', 'pressure', 'stretch', 'plants', 'osmosis', 'respire', 'quadrat', 'environ', 'electro', 'electronics', 'forces', 'photo', 'density', 'meters', 'waves', 'motion', 'mirrors', 'metals', 'weigh', 'organic', 'mixtures', 'crystals', 'synthesis', 'problems', 'catalyst', 'equilibrium', 'slides', 'body', 'animals', 'flowers', 'dna', 'leaves', 'growth', 'hardwater', 'electrodes', 'plan', 'traits', 'callipers', 'transfer', 'gases', 'magnets'];
const holes = s => (s.match(/\{\w+\}/g) || []).sort().join();
const catalog = JSON.parse(read('offlinelabs-site/src/catalog.json'));
const strings = lab => JSON.parse(read(lab + '-lab/src/strings.json'));
const code = lab => { const s = read(lab + '-lab/src/app.js'); return s.slice(s.indexOf('Discover: puzzles')); };
const puzzles = lab => [...code(lab).matchAll(/\{ id: '(\w+)'/g)].map(m => m[1]);
const syllables = w => { w = w.toLowerCase().replace(/[^a-z]/g, ''); return w.length <= 3 ? 1 : (w.replace(/(?:[^laeiouy]es|[^laeiouytd]ed|[^laeiouy]e)$/, m => m[0]).replace(/^y/, '').match(/[aeiouy]{1,2}/g) || [1]).length; };

test('every exam-level lab has three to six puzzles, with text that is all used', () => {
  for (const lab of LABS) {
    const ids = puzzles(lab), en = strings(lab).en, src = code(lab), used = new Set();
    assert.ok(ids.length >= 3 && ids.length <= 6, lab + ' has ' + ids.length);
    for (const id of ids) for (const k of ['name', 'task', 'hint', 'why']) { assert.ok(en[`d.${id}.${k}`], `${lab}: d.${id}.${k} has no text`); used.add(`d.${id}.${k}`); }
    for (const m of src.matchAll(/'(d(?:\.\w+)+)'/g)) { assert.ok(en[m[1]], `${lab}: ${m[1]} has no text`); used.add(m[1]); }
    for (const m of src.matchAll(/id: '(\w+)'[^\n]*ask: (\d)/g)) for (let i = 0; i < m[2]; i++) { assert.ok(en[`d.${m[1]}.${i}`]); used.add(`d.${m[1]}.${i}`); }
    assert.strictEqual(/safe: true/.test(src), 'd.safe' in en, lab + ': the safety line is not shown');
    if (en['d.safe']) used.add('d.safe');
    assert.deepStrictEqual(Object.keys(en).filter(k => k.startsWith('d.') && !used.has(k)), [], lab + ': unused text');
  }
});

test('every language is complete', () => {
  const codes = I18N.LANGS.map(l => l.code).sort();
  for (const [name, S] of [['shared', WORDS], ...LABS.map(l => [l, strings(l)])]) {
    assert.deepStrictEqual(Object.keys(S).sort(), codes, name);
    const keys = Object.keys(S.en).filter(k => /^d(is)?\./.test(k));
    for (const c of codes) for (const k of keys) {
      assert.ok(S[c][k] && S[c][k].trim(), `${name} ${c} ${k} is empty`);
      assert.strictEqual(holes(S[c][k]), holes(S.en[k]), `${name} ${c} ${k} placeholders`);
      if (c !== 'en' && S.en[k].length > 25) assert.notStrictEqual(S[c][k], S.en[k], `${name} ${c} ${k} is still English`);
    }
  }
});

test('the English is easy enough for a child of nine', () => {
  const all = [WORDS.en, ...LABS.map(l => strings(l).en)].flatMap(s => Object.entries(s).filter(([k]) => /^d(is)?\./.test(k)));
  let words = 0, sentences = 0, parts = 0;
  for (const [k, text] of all) for (const s of text.split(/(?<=[.?!:])\s+/)) {
    const w = s.split(/\s+/).filter(x => /[a-z]/i.test(x));
    assert.ok(w.length <= 16, `${k}: ${w.length} words: ${s}`);
    if (/[.?!]$/.test(s)) { words += w.length; sentences++; parts += w.reduce((n, x) => n + syllables(x), 0); }
  }
  const grade = 0.39 * words / sentences + 11.8 * parts / words - 15.59;
  assert.ok(grade < 4, 'Flesch-Kincaid grade ' + grade.toFixed(1));
});

test('a mystery is shuffled and its answer follows', () => {
  const p = { id: 'x', mix: ['right', 'b', 'c'] }, places = [0, 0, 0];
  for (let i = 0; i < 3000; i++) { const w = D.begin(p); assert.deepStrictEqual(w.order.slice().sort(), [0, 1, 2]); const a = D.answerOf(p, w); assert.strictEqual(p.mix[w.order[a]], 'right'); places[a]++; }
  places.forEach(n => assert.ok(n > 850 && n < 1150, 'not evenly shuffled: ' + places));
  assert.strictEqual(D.answerOf({ ask: 3, right: 2 }, {}), 2);
});

test('the site lists one real puzzle of each of these labs', () => {
  const dirs = { circuits: 'circuit' };
  assert.deepStrictEqual(catalog.puzzles.map(([id]) => dirs[id] || id).sort(), LABS.slice().sort());
  for (const [id, first] of catalog.puzzles) assert.ok(puzzles(dirs[id] || id).includes(first), id + ' ' + first);
});
