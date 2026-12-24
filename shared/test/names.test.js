// Every function and value that app.js and draw.js take from the kernel and the practicals of their lab must exist there.
// The crystals lab once used one that did not, and the page stopped at the second row of every notebook.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '../..');
const labs = fs.readdirSync(root).filter(d => d.endsWith('-lab') && fs.existsSync(path.join(root, d, 'src/app.js')));

test('app.js and draw.js use only names that the kernel and the practicals have', () => {
  let seen = 0;
  for (const lab of labs) for (const file of ['app', 'draw']) {
    const from = path.join(root, lab, 'src', file + '.js'); if (!fs.existsSync(from)) continue; const code = fs.readFileSync(from, 'utf8');
    for (const [letter, part] of [['K', 'kernel'], ['E', 'practicals']]) {
      const to = path.join(root, lab, 'src', part + '.js');
      if (!fs.existsSync(to) || !new RegExp(`\\b${letter} = (window|root)\\.\\w`).test(code)) continue;   // in some drawings E is something else
      const api = require(to), used = new Set([...code.matchAll(new RegExp(`(?<![\\w.$])${letter}\\.([A-Za-z_]\\w*)`, 'g'))].map(m => m[1]));
      assert.deepStrictEqual([...used].filter(name => !(name in api)), [], `${lab} ${file}.js: missing in ${part}.js`); seen += used.size;
    }
  }
  assert.ok(seen > 900, 'only ' + seen + ' names were found');
});
