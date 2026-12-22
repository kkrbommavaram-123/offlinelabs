// Builds dist/titration-lab.html: one self-contained file, no minifying.
// Run: node build.js
const fs = require('fs');
const path = require('path');
const r = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
const strings = JSON.stringify(JSON.parse(r('src/strings.json')), null, 1).replace(/<\//g, '<\\/');
const font = fs.readFileSync(path.join(__dirname, '../shared/fonts/barlow-semi-condensed-600.woff2')).toString('base64');
const html = r('src/shell.html')
  .replace('<body>', () => '<body>\n' + r('../shared/noscript.html'))
  .replace('@STYLE@', () => r('../shared/lab.css'))
  .replace('@FONT@', () => 'data:font/woff2;base64,' + font)
  .replace('@STRINGS@', () => strings)
  .replace('/*@I18N@*/', () => r('../shared/i18n.js'))
  .replace('/*@SAVE@*/', () => r('../shared/save.js'))
  .replace('/*@KERNEL@*/', () => r('src/kernel.js'))
  .replace('/*@APP@*/', () => r('src/app.js'));
fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'dist/titration-lab.html'), html);
console.log('dist/titration-lab.html', (Buffer.byteLength(html) / 1024).toFixed(1) + ' KB');
