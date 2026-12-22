// Builds dist/titration-lab.html: one self-contained file, no minifying.
// Run: node build.js
const fs = require('fs');
const path = require('path');
const r = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
const strings = JSON.stringify(JSON.parse(r('src/strings.json')), null, 1).replace(/<\//g, '<\\/');
const html = r('src/shell.html')
  .replace('@STRINGS@', () => strings)
  .replace('/*@I18N@*/', () => r('../shared/i18n.js'))
  .replace('/*@KERNEL@*/', () => r('src/kernel.js'))
  .replace('/*@APP@*/', () => r('src/app.js'));
fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'dist/titration-lab.html'), html);
console.log('dist/titration-lab.html', (Buffer.byteLength(html) / 1024).toFixed(1) + ' KB');
