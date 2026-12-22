// Builds dist/testtube-lab.html: one self-contained file. Code stays readable; only indentation is removed.
// The text of every other language is packed (shared/pack.js), which keeps the file small.
// Run: node build.js
const fs = require('fs');
const path = require('path');
const { pack } = require('../shared/pack.js');
const { squeeze } = require('../shared/squeeze.js');
const r = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
const flat = text => text.replace(/^[ \t]+/gm, '');
const packed = pack(JSON.parse(r('src/strings.json')));
packed.packed = squeeze(packed.packed);   // this lab has more than twice the text of the others
const strings = JSON.stringify(packed, null, 1).replace(/<\//g, '<\\/');
const font = fs.readFileSync(path.join(__dirname, '../shared/fonts/barlow-semi-condensed-600.woff2')).toString('base64');
const html = flat(r('src/shell.html')
  .replace('<body>', () => '<body>\n' + r('../shared/noscript.html'))
  .replace('@STYLE@', () => r('../shared/lab.css'))
  .replace('@FONT@', () => 'data:font/woff2;base64,' + font)
  .replace('@STRINGS@', () => strings)
  .replace('/*@I18N@*/', () => r('../shared/i18n.js'))
  .replace('/*@PACK@*/', () => r('../shared/pack.js'))
  .replace('/*@SQUEEZE@*/', () => r('../shared/squeeze.js'))
  .replace('/*@SAVE@*/', () => r('../shared/save.js'))
  .replace('/*@KERNEL@*/', () => r('src/kernel.js'))
  .replace('/*@PRACTICALS@*/', () => r('src/practicals.js'))
  .replace('/*@DRAW@*/', () => r('src/draw.js'))
  .replace('/*@APP@*/', () => r('src/app.js')));
fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'dist/testtube-lab.html'), html);
if (Buffer.byteLength(html) > 300 * 1000) throw new Error('testtube-lab.html is over 300 KB');
console.log('dist/testtube-lab.html', (Buffer.byteLength(html) / 1024).toFixed(1) + ' KB');
