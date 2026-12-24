// Builds dist/slides-lab.html: one self-contained file. Code stays readable; only indentation and comment lines are removed.
// The text of every language, English too, and the code of this lab are packed (shared/pack.js), because it would pass the 300 KB limit.
// Run: node build.js
const fs = require('fs');
const path = require('path');
const { pack, squeeze } = require('../shared/pack.js');
const { flat, withShared, unknownsOf } = require('../shared/build.js');
const r = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
const strings = JSON.stringify(pack(withShared(JSON.parse(r('src/strings.json'))), true), null, 1).replace(/<\//g, '<\\/');
const font = fs.readFileSync(path.join(__dirname, '../shared/fonts/barlow-semi-condensed-600.woff2')).toString('base64');
// The optics and the eyepiece come from the microscope lab, without its own slides, the instrument and the scale, which this lab does not use.
const SPARE = {
  slides: [[/  const MAKE = \{[\s\S]*?\n  \};/, '  const MAKE = {};']],
  draw: [[/  const PAINT = \{[\s\S]*?\n  \};/, '  const PAINT = {};'], [/  function paintScope[\s\S]*?\n  \}\n/, '  const paintScope = null;\n'], [/  const LAY = .*\n/, '  const LAY = {};\n'], [/  function eyepieceScale[\s\S]*?\n  \}\n/, '']]
};
const eyepiece = f => (SPARE[f] || []).reduce((code, [what, put]) => { if (!what.test(code)) throw new Error(`microscope-lab/src/${f}.js has changed: ${what}`); return code.replace(what, put); }, r(`../microscope-lab/src/${f}.js`));
const CODE = [eyepiece('kernel'), eyepiece('slides'), r('src/slides.js'), eyepiece('draw'), r('src/kernel.js'), r('src/practicals.js'), r('src/paint.js'), r('src/app.js')].join('\n');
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
  .replace('@CODE@', () => JSON.stringify(squeeze(flat(CODE.replace('/*@UNKNOWNS@*/', () => unknownsOf('slides'))))).replace(/</g, '\\u003c')));
fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'dist/slides-lab.html'), html);
if (Buffer.byteLength(html) > 300 * 1000) throw new Error('slides-lab.html is over 300 KB');
console.log('dist/slides-lab.html', (Buffer.byteLength(html) / 1024).toFixed(1) + ' KB');
