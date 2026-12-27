// The topics page: every topic of catalog.json stands on it once, and "headings" gives some of them a heading of their own.
const test = require('node:test'), assert = require('node:assert');
const catalog = require('../src/catalog.json'), strings = require('../src/strings.json');

for (const { id, topics, headings = {} } of catalog.subjects) test(`the topics of ${id}`, () => {
  const all = topics.map(t => t[0]), moved = [].concat(...Object.values(headings));
  assert.strictEqual(new Set(all).size, all.length, 'a topic is listed twice');
  assert.strictEqual(new Set(moved).size, moved.length, 'a topic stands under two headings');
  for (const t of moved) assert.ok(all.includes(t), 'no topic ' + t);
  for (const code in strings) for (const key of [...[id, ...Object.keys(headings)].map(h => 'subject.' + h), ...all.flatMap(t => ['topic.' + t, `topic.${t}.text`])]) assert.ok(strings[code][key], `${code}: no text ${key}`);
});

test('organic chemistry has a heading of its own', () => {
  const { topics, headings } = catalog.subjects.find(s => s.id === 'chemistry');
  for (const [t, lab] of topics) if (lab === 'organic' || lab === 'synthesis') assert.ok(headings.organic.includes(t), t + ' stands apart from the other organic topics');
});
