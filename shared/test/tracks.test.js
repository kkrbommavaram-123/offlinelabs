// Every row of an exam or country page opens a lab that works, and a practical that this lab has.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../..'), site = path.join(root, 'offlinelabs-site'), read = f => fs.readFileSync(f, 'utf8');
const { labs } = JSON.parse(read(path.join(site, 'src/catalog.json')));
const folder = Object.fromEntries([...read(path.join(site, 'build.js')).matchAll(/^ {2}(\w+): \{ dir: '([\w-]+)'/gm)].map(m => m.slice(1)));

test('the folder of every lab is known', () => assert.deepEqual(Object.keys(labs).filter(id => labs[id].ready && !folder[id]), []));

for (const file of fs.readdirSync(path.join(site, 'src/tracks'))) test('exam page ' + file, () => {
  for (const g of JSON.parse(read(path.join(site, 'src/tracks', file))).groups) {
    const names = g.practicals.map(p => p[0]);
    assert.equal(new Set(names).size, names.length, `${g.id}: a practical is listed twice`);
    for (const [name, lab, where = ''] of g.practicals) {
      assert(labs[lab] && labs[lab].ready, `${name}: the lab ${lab} does not work yet`);
      const id = (/^(?:#practical-)?(\w+)$/.exec(where) || [])[1], own = path.join(root, folder[lab], 'src/practicals.js');
      if (id && fs.existsSync(own)) assert(id === 'any' || require(own).PRACTICALS[id], `${name}: ${lab} has no practical ${id}`);
    }
  }
});
