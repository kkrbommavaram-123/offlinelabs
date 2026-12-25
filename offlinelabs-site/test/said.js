// For the tests of the reading pages: the numbers that a page says, so that a test never compares a number with its own copy.
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const read = f => JSON.parse(fs.readFileSync(path.join(__dirname, '../src/read', f), 'utf8'));
const pages = read('pages.json'), number = s => Number(s.replace('−', '-').replace(/ /g, ''));
module.exports = {
  // All numbers in one text, in order. Another test sees to it that they are the same in every language.
  said: (id, key) => (read(id + '.json').en[key].match(/\d+(?:\.\d+)?/g) || []).map(Number),
  text: (id, key) => read(id + '.json').en[key],
  // One column of the table of a page, without its heading
  column: (id, i) => pages.find(p => p.id === id).table.slice(1).map(r => number(r[i])),
  near: (a, b, d) => assert.ok(Math.abs(a - b) <= d, `${a} is not ${b}`)
};
