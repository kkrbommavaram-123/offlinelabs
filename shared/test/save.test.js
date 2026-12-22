// Saved practicals: the notice in every language, which copy is opened, and that every lab folder uses shared/save.js.
// The check in a real browser is reload.browser.js, beside this file.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { TEXT, choose } = require('../save.js');
const { LANGS } = require('../i18n.js');
const top = path.join(__dirname, '../..');

test('the notice is in every language', () => {
  assert.deepStrictEqual(Object.keys(TEXT).sort(), LANGS.map(l => l.code).sort());
  for (const code in TEXT) assert.ok(TEXT[code].length === 3 && TEXT[code].every(s => s.trim()), code);
});

test('every lab keeps its practical', () => {
  const labs = fs.readdirSync(top).filter(d => /-lab$/.test(d));
  assert.ok(labs.length >= 4);
  labs.forEach(d => {
    assert.match(fs.readFileSync(path.join(top, d, 'src/app.js'), 'utf8'), /OfflineSave\.start\(/, d + ' does not call OfflineSave.start');
    assert.match(fs.readFileSync(path.join(top, d, 'src/shell.html'), 'utf8'), /@SAVE@/, d + ' does not include shared/save.js');
  });
});

test('a reload opens this tab\'s own work', () => {
  const mine = { id: 'a', run: 1, at: 10, begun: false }, other = { id: 'b', run: 2, at: 99, begun: true };
  assert.strictEqual(choose(mine, other, 'a'), mine);                                  // another tab saved later
  assert.strictEqual(choose(mine, null, 'c'), mine);                                   // storage blocked, old address
  const newer = { id: 'a', run: 1, at: 20, begun: true };
  assert.strictEqual(choose(mine, newer, null), newer);                                // same work, carried on elsewhere
});

test('a new visit opens started work, unless a link asks for another practical', () => {
  const kept = { id: 'a', run: 1, at: 10, begun: true };
  assert.strictEqual(choose(null, kept, null), kept);
  const test = { id: 'a', begun: false, work: { exam: { test: {} } } };
  assert.strictEqual(choose(null, test, 'b'), test);                                    // a teacher's test is not put aside for a link to another practical
  assert.strictEqual(choose(null, kept, 'a'), kept);
  assert.strictEqual(choose(null, kept, 'b'), null);
  assert.strictEqual(choose(null, Object.assign({}, kept, { begun: false }), null), null);
  assert.strictEqual(choose(null, null, 'a'), null);
});
