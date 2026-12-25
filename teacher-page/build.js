// Builds dist/teacher-page.html: the teacher's side of test mode in one self-contained file.
// The names of labs, practicals and values come from the labs themselves, so they always match what students see.
// All text, English too, and the list of labs are packed (shared/pack.js), so that there is room for many more labs.
// Run: node build.js
const fs = require('fs');
const path = require('path');
const { pack, squeeze } = require('../shared/pack.js');
const { flat } = require('../shared/build.js');
const { LABS } = require('../shared/unknowns.js');
const r = f => fs.readFileSync(path.join(__dirname, f), 'utf8'), json = f => JSON.parse(r(f));
const catalog = json('../offlinelabs-site/src/catalog.json').labs, { saltName } = require('../salt-lab/src/kernel.js');

const text = json('src/strings.json'), sheet = json('../shared/sheet.json'), test = json('../shared/testmode.json'), labs = {};
const SHEET = ['name', 'roll', 'readings', 'graph', 'calc', 'result', 'close'];
for (const code in text) {
  SHEET.forEach(k => { text[code]['sheet.' + k] = sheet[code]['sheet.' + k]; });
  text[code]['tst.have'] = test[code]['tst.have'];
}
for (const id in LABS) {
  const words = json(`../${LABS[id].dir}/src/strings.json`);
  // A key of the lab, copied under the name of the lab. {u} is the unit, or the letter of a tube: then each tube has a key of its own.
  const put = (key, say) => { for (const code in text) text[code][id + '.' + key] = say(words[code], code); return id + '.' + key; };
  const take = (key, unit = '') => put(words.en[key].includes('{u}') ? key + '.' + unit : key, w => w[key].replace('{u}', unit));
  labs[id] = { url: catalog[id].url, name: take('appTitle'), mode: take('modeExam'), practicals: {} };
  for (const [p, { n, name, set, differ }] of Object.entries(LABS[id].practicals)) {
    labs[id].practicals[p] = { n, name: take(name || 'p.' + p), differ, set: set.map(({ label, unit, from, to, step, list, text: words1, say }) => ({
      label: words.en[label] ? take(label, unit) : label, unit, from, to, step, list,
      names: list && (words1 ? list.map(v => take(words1 + v)) : say ? list.map(v => put('say.' + v, (w, code) => say(w, v, code))) : id === 'salt' ? list.map(saltName) : undefined)   // keys, or formulas that need no translation
    })) };
  }
}
const strings = JSON.stringify(pack(text, true), null, 1).replace(/<\//g, '<\\/');
const font = fs.readFileSync(path.join(__dirname, '../shared/fonts/barlow-semi-condensed-600.woff2')).toString('base64');
const html = flat(r('src/shell.html')
  .replace('<body>', () => '<body>\n' + r('../shared/noscript.html'))
  .replace('@STYLE@', () => r('../shared/lab.css'))
  .replace('@FONT@', () => 'data:font/woff2;base64,' + font)
  .replace('@STRINGS@', () => strings)
  .replace('@LABS@', () => JSON.stringify(squeeze(JSON.stringify(labs))).replace(/</g, '\\u003c'))
  .replace('/*@I18N@*/', () => r('../shared/i18n.js'))
  .replace('/*@PACK@*/', () => r('../shared/pack.js'))
  .replace('/*@CODE@*/', () => r('../shared/testcode.js'))
  .replace('/*@APP@*/', () => r('src/app.js')));
fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'dist/teacher-page.html'), html);
if (Buffer.byteLength(html) > 300 * 1000) throw new Error('teacher-page.html is over 300 KB');
console.log('dist/teacher-page.html', (Buffer.byteLength(html) / 1024).toFixed(1) + ' KB');
