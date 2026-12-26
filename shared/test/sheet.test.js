// Checks the words of the printable lab sheet: every practical of every exam-level lab has its apparatus,
// precautions and five viva questions, in every language.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const TEXT = require('../sheet.json');
const { LANGS } = require('../i18n.js');
const root = path.join(__dirname, '../..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const labs = fs.readdirSync(root).filter(d => d.endsWith('-lab') && read(d + '/src/shell.html').includes('@SHEET@'));

test('the words of the sheet are in every language', () => {
  assert.deepEqual(Object.keys(TEXT).sort(), LANGS.map(l => l.code).sort());
  const used = [...read('shared/sheet.js').matchAll(/(?:word|part)\('(\w+)'|\['name', 'class', 'roll', 'date'\]|blank\('(\w+)'\)/g)].map(m => m[1] || m[2]).filter(Boolean).concat('name', 'class', 'roll', 'date');
  for (const code in TEXT) {
    assert.deepEqual(Object.keys(TEXT[code]), Object.keys(TEXT.en), code);
    assert(Object.values(TEXT[code]).every(s => s.trim()), code);
  }
  assert.deepEqual([...new Set(used)].map(k => 'sheet.' + k).sort(), Object.keys(TEXT.en).sort());
});

test('the exam-level labs use the shared sheet', () => {
  assert.deepEqual(labs, ['animals', 'body', 'callipers', 'catalyst', 'circuit', 'columns', 'crystals', 'density', 'dna', 'electro', 'electrodes', 'electronics', 'environ', 'equilibrium', 'flowers', 'fluids', 'forces', 'gases', 'growth', 'hardwater', 'heat', 'leaves', 'magnets', 'metals', 'meters', 'microscope', 'mirrors', 'mixtures', 'motion', 'optics', 'organic', 'osmosis', 'pendulum', 'photo', 'plan', 'plants', 'pressure', 'problems', 'quadrat', 'rates', 'redox', 'respire', 'salt', 'slides', 'sound', 'stretch', 'synthesis', 'testtube', 'titration', 'traits', 'transfer', 'waves', 'weigh'].map(x => x + '-lab'));
});

for (const lab of labs) test(lab + ': apparatus, precautions and five questions in every language', () => {
  const s = JSON.parse(read(lab + '/src/strings.json')), en = s.en;
  const ids = [...new Set(Object.keys(en).map(k => (k.match(/^viva\.(.+)\.\d\.[qa]$/) || [])[1]).filter(Boolean))];
  const listed = Object.keys(en).map(k => (k.match(/^aim\.(\w+)$/) || [])[1]).filter(Boolean);
  if (listed.length) assert.deepEqual([...ids].sort(), listed.sort());   // titration keeps its aims under other names
  else assert(ids.length >= 2);
  for (const lang in s) for (const id of ids) {
    const own = k => s[lang][k + '.' + id] || (lab === 'salt-lab' && s[lang][k + '.any']);   // the salt practicals share one list
    assert(own('app'), `${lang} app.${id}`);
    const care = own('care'); assert(care, `${lang} care.${id}`);
    assert.equal(care.split('|').length, (en['care.' + id] || en['care.any']).split('|').length, `${lang} care.${id}`);
    for (let i = 0; i < 5; i++) for (const p of 'qa') {
      const k = `viva.${id}.${i}.${p}`, v = s[lang][k];
      assert(v && v.trim(), `${lang} ${k}`);
      // A formula may stay as it is; a sentence may not.
      if (lang !== 'en' && /[a-z]{4,} [a-z]{3,}/.test(en[k])) assert.notEqual(v, en[k], `${lang} ${k} is still in English`);
    }
    assert(!en['viva.' + id + '.5.q'], id + ' has more than five questions');
  }
});
