// Builds dist/testtube-lab.html: one self-contained file. Code stays readable; only indentation and comment lines are removed.
// The text of every language, English too, and the drawing code are packed (shared/pack.js), because this lab would pass the 300 KB limit.
// Run: node build.js
const fs = require('fs');
const path = require('path');
const { pack, squeeze } = require('../shared/pack.js');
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
  .replace('/*@PRACTICALS@*/', () => r('src/practicals.js'))
  .replace('@DRAW@', () => JSON.stringify(squeeze(flat(r('src/draw.js')))).replace(/</g, '\\u003c'))
  .replace('/*@APP@*/', () => r('src/app.js').replace('/*@UNKNOWNS@*/', () => unknownsOf('testtube'))));
fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'dist/testtube-lab.html'), html);
if (Buffer.byteLength(html) > 300 * 1000) throw new Error('testtube-lab.html is over 300 KB');
console.log('dist/testtube-lab.html', (Buffer.byteLength(html) / 1024).toFixed(1) + ' KB');
