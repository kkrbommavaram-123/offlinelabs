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
  // Older Safari can refuse to change this tab's copy. Then the other copy is the newer one, also after a new start or in another activity.
  const old = Object.assign({ tab: 0.4 }, mine), next = { tab: 0.4, id: 'b', run: 2, at: 30, begun: true };
  assert.strictEqual(choose(old, next, null), next);
  assert.strictEqual(choose(old, Object.assign({}, next, { tab: 0.7 }), null), old);   // another tab
  assert.strictEqual(choose(mine, Object.assign({}, next, { tab: undefined }), null), mine);   // saved before tabs had a mark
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

// Older Safari refuses the 101st change of the history entry within 30 seconds. On a bench with several activities a reload then opened the one before.
test('a copy that the browser refused is written again a second later', () => {
  const vm = require('vm'), kept = {}, timers = []; let refuse = true, exam = { id: 'a', run: 1, maxStep: 1 };
  const page = { history: { state: null, replaceState(s) { if (refuse) throw new Error('SecurityError'); this.state = s; } }, localStorage: { getItem: k => kept[k] || null, setItem: (k, v) => { kept[k] = v; } },
    document: { hidden: false, body: { dataset: { mode: 'exam' } }, documentElement: { lang: 'en' }, querySelectorAll: () => [], addEventListener() {} }, performance: { getEntriesByType: () => [] }, setInterval: f => timers.push(f), setTimeout() {}, addEventListener() {} };
  page.window = page.top = page.self = page; vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../save.js'), 'utf8'), page);
  page.OfflineSave.start({ name: 'x', v: 1, link: null, pack: () => ({ exam }), open() {}, again() {} });
  const id = s => s && JSON.parse(s).id, second = timers[0];
  refuse = false; second(); assert.strictEqual(id(page.history.state), 'a');
  refuse = true; exam = { id: 'b', run: 2, maxStep: 1 }; second(); assert.strictEqual(id(page.history.state), 'a'); assert.strictEqual(id(kept['offlinelabs.x']), 'b');
  refuse = false; second(); assert.strictEqual(id(page.history.state), 'b');   // nothing was changed since, but it is written now
  const once = page.history.state; second(); assert.strictEqual(page.history.state, once);   // and only once
});
