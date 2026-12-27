// The texts about saving for use without internet. offline.browser.js tests the saving itself.
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const S = JSON.parse(fs.readFileSync(path.join(__dirname, '../src/strings.json'), 'utf8')), codes = Object.keys(S);

test('every page that says "wait until it says Saved" uses the word of the message', () => {
  for (const code of codes) {
    const word = S[code]['save.saved'].split(/\s*:/)[0]; assert.ok(word.length > 3 && word.length < 20, code + ': ' + word);
    for (const key of ['offline.phone2', 'off.howLab', 'first.s1', 'first.classText']) assert.match(S[code][key], new RegExp(`[“«]\\s?${word}\\s?[”»]`), `${code} ${key}`);
    // Only the finished lab begins with this word, so that nobody takes "not saved yet" for it
    for (const key of ['save.saving', 'save.lost', 'save.full', 'save.cannot']) assert.ok(!S[code][key].startsWith(word), `${code} ${key}`);
  }
});

test('every message on a lab names the lab', () => {
  for (const code of codes) for (const key of ['save.saving', 'save.saved', 'save.lost', 'save.full', 'save.cannot', 'off.lab']) assert.ok(S[code][key].includes('{lab}'), `${code} ${key}`);
});
