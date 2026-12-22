// Every text the page can ask for exists. Run: node --test testtube-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const K = require('../src/kernel.js');
const D = require('../src/draw.js');
const src = f => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8');
const EN = JSON.parse(src('strings.json')).en, app = src('app.js'), shell = src('shell.html');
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
