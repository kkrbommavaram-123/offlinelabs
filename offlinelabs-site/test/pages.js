// Helpers for the tests that compare the numbers on reading pages with the labs
const assert = require('node:assert'), fs = require('fs'), path = require('path');
const read = f => JSON.parse(fs.readFileSync(path.join(__dirname, '../src/read', f), 'utf8')), pages = read('pages.json');
const lab = name => require(`../../${name}-lab/src/kernel.js`);
const nums = s => (String(s).match(/\d+(?:\.\d+)?/g) || []).map(Number);
const en = (id, key) => read(id + '.json').en[key], said = (id, key) => nums(en(id, key));      // the English line, and its numbers
const cells = id => pages.find(p => p.id === id).table.slice(1), table = id => cells(id).map(row => row.map(c => (c[0] === '=' ? nums(en(id, c.slice(1)))[0] : nums(c)[0])));   // the rows without the head; their first numbers
const near = (a, b, d) => assert.ok(Math.abs(a - b) <= d, `${a} is not ${b}`);
module.exports = { read, pages, lab, nums, en, said, cells, table, near };
