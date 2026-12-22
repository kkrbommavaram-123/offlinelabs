// Translation checks: every language has every key, with the same placeholders, and the code only asks for keys that exist.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const I18N = require('../../shared/i18n.js');
const PACK = require('../../shared/pack.js');
const S = require('../src/strings.json');
const { slide, TYPES, PHASES } = require('../src/slides.js');
const { PRACTICALS, PREP } = require('../src/practicals.js');
const src = f => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8');
const holes = s => (s.match(/\{\w+\}/g) || []).sort().join();

test('every language is complete and matches English', () => {
  assert.deepStrictEqual(Object.keys(S).sort(), I18N.LANGS.map(l => l.code).sort());
  for (const code in S) {
    assert.deepStrictEqual(Object.keys(S[code]).sort(), Object.keys(S.en).sort(), code + ' keys');
    for (const k in S.en) { assert.ok(S[code][k].trim(), code + '.' + k + ' is empty'); assert.strictEqual(holes(S[code][k]), holes(S.en[k]), code + '.' + k + ' placeholders'); }
  }
});

test('packed text comes back exactly the same', () => {
  assert.deepStrictEqual(PACK.unpack(JSON.parse(JSON.stringify(PACK.pack(S)))), S);
});

test('every key used by the page, the slides and the marking exists', () => {
  const app = src('app.js');
  const keys = [...src('shell.html').matchAll(/data-i18n(?:-label)?="([^"]+)"/g)].map(m => m[1])
    .concat([...app.matchAll(/\b(?:t|say)\('([\w.]+)'(?=[,)])/g)].map(m => m[1]), app.match(/'(?:chk|toast|hint|fb|out|btn|lbl)[A-Z]\w*'/g).map(s => s.slice(1, -1)));
  TYPES.forEach(id => keys.push('slide.' + id, 'about.' + id));
  [...src('slides.js').matchAll(/'(ink|micro|nucleus|wall|vacuole|cytoplasm|pore|guard|epidermis|sap|gap|grain|tube|bud|yeast|contractile|food|pseudopod|bubble)'/g)].forEach(m => keys.push('part.' + m[1]));
  keys.push('part.empty', 'part.blurred', 'meas.size.0', 'meas.size.1', 'plot.cal', 'plot.pollen', 'plot.level', 'plot.cross', 'plot.bars', ...PHASES.map(p => 'cls.' + p));
  for (const t in PREP) for (let i = 0; i < 4; i++) keys.push('prep.' + t + '.' + i);
  for (const id in PRACTICALS) {
    const p = PRACTICALS[id];
    keys.push('p.' + id, 'aim.' + id, 'q.' + id, 'q.' + id + '.0', 'q.' + id + '.1', 'q.' + id + '.2', 'calc.' + id, 'why.' + id, ...require('../../shared/sheet.js').keys(id));
    if (id !== 'size') keys.push('meas.' + id);
    (p.classes || []).forEach(c => keys.push('cls.' + c));
    if (p.stages.length > 1) p.stages.forEach(s => keys.push('stage.' + id + '.' + s));
    p.answers(p.make(Math.random), p.stages.map(() => [])).forEach(a => keys.push('ans.' + a.id));
  }
  keys.forEach(k => assert.ok(k in S.en, k + ' has no text'));
  const used = new Set(keys), dynamic = /^(shared|mode|step|coarse|fine)/;
  // the texts of Discover, d.*, are checked in shared/test/discover.test.js
  Object.keys(S.en).filter(k => !k.startsWith('d.')).forEach(k => { if (!used.has(k) && !dynamic.test(k)) assert.ok(app.includes("'" + k + "'"), k + ' is never used'); });
  assert.ok(slide('micro', 1).partAt(0, 0) === 'micro');
});
