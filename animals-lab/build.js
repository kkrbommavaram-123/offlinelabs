// Builds dist/animals-lab.html: one self-contained file. Code stays readable; only indentation and comment lines are removed.
// The text of every language, English too, and the code of this lab are packed (shared/pack.js), because it would pass the 300 KB limit.
// Run: node build.js
const fs = require('fs');
const path = require('path');
const { pack, squeeze } = require('../shared/pack.js');
const { flat, withShared, unknownsOf } = require('../shared/build.js');
const r = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
const strings = JSON.stringify(pack(withShared(JSON.parse(r('src/strings.json'))), true), null, 1).replace(/<\//g, '<\\/');
const font = fs.readFileSync(path.join(__dirname, '../shared/fonts/barlow-semi-condensed-600.woff2')).toString('base64');
// The shared scripts are packed too, because the pictures and the ten languages of this lab leave little room.
const PACKED = /<!-- Packed with .*?-->\s*/, shell = r('src/shell.html');   // the page names the shared scripts to pack
const CODE = shell.match(PACKED)[0].match(/@\w+@/g).map(m => r(`../shared/${m.slice(1, -1).toLowerCase()}.js`)).concat(['kernel', 'practicals', 'art', 'draw', 'app'].map(f => r(`src/${f}.js`))).join('\n').replace('/*@UNKNOWNS@*/', () => unknownsOf('animals'));
const html = flat(shell.replace(PACKED, '')
  .replace('<body>', () => '<body>\n' + r('../shared/noscript.html'))
  .replace('@STYLE@', () => r('../shared/lab.css') + r('../shared/sheet.css') + r('../shared/discover.css') + r('../shared/testmode.css'))
  .replace('@FONT@', () => 'data:font/woff2;base64,' + font)
  .replace('@STRINGS@', () => strings)
  .replace('/*@I18N@*/', () => r('../shared/i18n.js'))
  .replace('/*@PACK@*/', () => r('../shared/pack.js'))
  .replace('@CODE@', () => JSON.stringify(squeeze(flat(CODE))).replace(/</g, '\\u003c')));
fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'dist/animals-lab.html'), html);
if (Buffer.byteLength(html) > 300 * 1000) throw new Error('animals-lab.html is over 300 KB');
console.log('dist/animals-lab.html', (Buffer.byteLength(html) / 1024).toFixed(1) + ' KB');
