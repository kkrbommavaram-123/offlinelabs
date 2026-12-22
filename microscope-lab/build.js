// Builds dist/microscope-lab.html: one self-contained file. Code stays readable; only indentation and comment lines are removed.
// The text of every language, English too, is packed (shared/pack.js), because this lab is the largest and must stay under 300 KB.
// Run: node build.js
const fs = require('fs');
const path = require('path');
const { pack } = require('../shared/pack.js');
const { flat, withShared, unknownsOf } = require('../shared/build.js');
const r = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
const strings = JSON.stringify(pack(withShared(JSON.parse(r('src/strings.json'))), true), null, 1).replace(/<\//g, '<\\/');
const font = fs.readFileSync(path.join(__dirname, '../shared/fonts/barlow-semi-condensed-600.woff2')).toString('base64');
const html = flat(r('src/shell.html')
  .replace('<body>', () => '<body>\n' + r('../shared/noscript.html'))
  .replace('@STYLE@', () => r('../shared/lab.css') + r('../shared/sheet.css') + r('../shared/discover.css') + r('../shared/testmode.css'))
  .replace('@FONT@', () => 'data:font/woff2;base64,' + font)
  .replace('@STRINGS@', () => strings)
  .replace('/*@I18N@*/', () => r('../shared/i18n.js'))
  .replace('/*@PACK@*/', () => r('../shared/pack.js'))
  .replace('/*@SAVE@*/', () => r('../shared/save.js'))
  .replace('/*@SHEET@*/', () => r('../shared/sheet.js'))
  .replace('/*@DISCOVER@*/', () => r('../shared/discover.js'))
  .replace('/*@TEST@*/', () => r('../shared/testcode.js') + r('../shared/testmode.js'))
  .replace('/*@KERNEL@*/', () => r('src/kernel.js'))
  .replace('/*@SLIDES@*/', () => r('src/slides.js'))
  .replace('/*@PRACTICALS@*/', () => r('src/practicals.js'))
  .replace('/*@DRAW@*/', () => r('src/draw.js'))
  .replace('/*@APP@*/', () => r('src/app.js').replace('/*@UNKNOWNS@*/', () => unknownsOf('microscope'))));
fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'dist/microscope-lab.html'), html);
if (Buffer.byteLength(html) > 300 * 1000) throw new Error('microscope-lab.html is over 300 KB');
console.log('dist/microscope-lab.html', (Buffer.byteLength(html) / 1024).toFixed(1) + ' KB');
