// Every text the page can ask for exists. Run: node --test testtube-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const K = require('../src/kernel.js');
const D = require('../src/draw.js');
const src = f => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8');
const S = JSON.parse(src('strings.json')), I18N = require('../../shared/i18n.js'), E = require('../src/practicals.js');
const EN = S.en, app = src('app.js'), shell = src('shell.html');
const need = (k, why) => assert.ok(EN[k] && EN[k].trim(), 'no text for ' + k + ' (' + why + ')');

test('labels in the page and fixed keys in the code', () => {
  for (const [, k] of shell.matchAll(/data-i18n(?:-label)?="([^"]+)"/g)) need(k, 'shell');
  for (const [, k] of app.matchAll(/\bt\('([A-Za-z]+)'[,)]/g)) need(k, 'app');
});

test('every ion, bottle, colour, kind of solid and gas sign has a name', () => {
  for (const c in K.SHELF) { need('i.' + c, 'ion'); K.SHELF[c].forEach(a => need('i.' + a, 'ion')); }
  for (const b in K.BOTTLES) need('b.' + b, 'bottle');
  for (const p in K.PROBES) { need('p.' + p, 'gas test'); for (const g in K.PROBES[p]) need('o.sign.' + p + '.' + K.PROBES[p][g], 'gas sign'); }
  for (const c in D.LIQUID) need('c.' + c, 'liquid');
  for (const f in D.FORM) need('f.' + f, 'kind of solid');
});

test('everything a tube can show can be drawn and named', () => {
  const colours = new Set(), forms = new Set(), liquids = new Set();
  for (const salt of [null, ...K.SALTS]) for (const a of Object.keys(K.BOTTLES)) for (const b of Object.keys(K.BOTTLES)) for (const n of [3, 25]) {
    const t = K.tube(salt), see = () => { const l = K.look(t); liquids.add(l.liquid); l.solids.forEach(s => { colours.add(s.colour); forms.add(s.form); assert.ok(app.includes(s.id + ':'), 'no formula for ' + s.id); }); };
    see(); K.add(t, a, n); see(); K.warm(t); see(); K.dropFoil(t); K.add(t, b, n); see(); K.warm(t); see(); K.cool(t); see();
  }
  colours.forEach(c => { need('c.' + c, 'solid'); assert.ok(D.SOLID[c], 'no paint for ' + c); });
  forms.forEach(f => assert.ok(D.FORM[f], f)); liquids.forEach(l => assert.ok(D.LIQUID[l], l));
});

const holes = s => (s.match(/\{\w+\}/g) || []).sort().join(), digits = s => (s.match(/\d+/g) || []).sort().join(' ');
test('every language is complete and matches English', () => {
  assert.deepStrictEqual(Object.keys(S).sort(), I18N.LANGS.map(l => l.code).sort());
  for (const code in S) {
    assert.deepStrictEqual(Object.keys(S[code]), Object.keys(EN), code + ' keys');
    for (const k in EN) {
      assert.ok(S[code][k].trim(), code + '.' + k + ' is empty');
      assert.strictEqual(holes(S[code][k]), holes(EN[k]), code + '.' + k + ' placeholders'); assert.strictEqual(digits(S[code][k]), digits(EN[k]), code + '.' + k + ' numbers');
      if (code !== 'en' && !/^(salt|actDrops|doing|no)$/.test(k)) assert.ok(S[code][k] !== EN[k] || /^(i\.(NO3|SO4|CO3|SO3|Al|Cr|Li|Zn)|c\.(violet|cream|orange)|q\.salt\.0|colTube|ansGas|takeGas|lblGas|lblSolid|actFoil)$/.test(k) && /^(es|fr|pt|sw)$/.test(code), code + '.' + k + ' is still English: ' + EN[k]);
    }
  }
});
test('things that must look different have different names in every language', () => {
  for (const code in S) {
    const t = S[code], unlike = keys => { const v = keys.map(k => t[k]); v.forEach((x, i) => assert.strictEqual(v.indexOf(x), i, code + ': ' + keys[i] + ' and ' + keys[v.indexOf(x)] + ' are both ' + x)); };
    unlike(E.ALL.map(k => 'o.' + k)); unlike(Object.keys(t).filter(k => k.startsWith('c.'))); unlike(Object.keys(t).filter(k => /^b\./.test(k))); unlike(Object.keys(K.PROBES).map(p => 'p.' + p));
    unlike(Object.keys(t).filter(k => /^i\./.test(k))); unlike(K.GASES.map(g => 'gs.' + g)); unlike(Object.keys(K.FOODS).map(f => 'fd.' + f)); unlike(K.FOOD_TESTS.concat('nothing').map(n => 'n.' + n)); unlike(Object.keys(E.PRACTICALS).map(p => 'p.' + p));
    for (const p in E.PRACTICALS) unlike([0, 1, 2].map(i => 'q.' + p + '.' + i));
  }
});
test('no text is left over', () => {
  const code = app + shell + src('practicals.js') + src('kernel.js') + src('draw.js');
  for (const k in EN) if (!/\./.test(k)) assert.ok(code.includes("'" + k + "'") || code.includes('"' + k + '"'), k + ' is never used');
  for (const k in EN) if (/^(help|slip|cfg)\./.test(k)) assert.ok(code.includes(k) || code.includes(k.replace(/^\w+\./, '')), k + ' is never used');
});
