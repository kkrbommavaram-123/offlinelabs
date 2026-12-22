// Builds dist/microscope-lab.html: one self-contained file. Code stays readable; only indentation and comment lines are removed.
// The text of every language but English is packed (shared/pack.js), because in plain form it would pass the 300 KB limit.
// Run: node build.js
const fs = require('fs');
const path = require('path');
const { pack } = require('../shared/pack.js');
const { flat, withDiscover } = require('../shared/build.js');
const r = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
const strings = JSON.stringify(pack(withDiscover(JSON.parse(r('src/strings.json')))), null, 1).replace(/<\//g, '<\\/');
const font = fs.readFileSync(path.join(__dirname, '../shared/fonts/barlow-semi-condensed-600.woff2')).toString('base64');
const html = flat(r('src/shell.html')
  .replace('<body>', () => '<body>\n' + r('../shared/noscript.html'))
  .replace('@STYLE@', () => r('../shared/lab.css') + r('../shared/sheet.css') + r('../shared/discover.css'))
  .replace('@FONT@', () => 'data:font/woff2;base64,' + font)
  .replace('@STRINGS@', () => strings)
  .replace('/*@I18N@*/', () => r('../shared/i18n.js'))
  .replace('/*@PACK@*/', () => r('../shared/pack.js'))
  .replace('/*@SAVE@*/', () => r('../shared/save.js'))
  .replace('/*@SHEET@*/', () => r('../shared/sheet.js'))
  .replace('/*@DISCOVER@*/', () => r('../shared/discover.js'))
  .replace('/*@KERNEL@*/', () => r('src/kernel.js'))
  .replace('/*@SLIDES@*/', () => r('src/slides.js'))
  .replace('/*@PRACTICALS@*/', () => r('src/practicals.js'))
  .replace('/*@DRAW@*/', () => r('src/draw.js'))
  .replace('/*@APP@*/', () => r('src/app.js')));
fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'dist/microscope-lab.html'), html);
if (Buffer.byteLength(html) > 300 * 1000) throw new Error('microscope-lab.html is over 300 KB');
console.log('dist/microscope-lab.html', (Buffer.byteLength(html) / 1024).toFixed(1) + ' KB');
