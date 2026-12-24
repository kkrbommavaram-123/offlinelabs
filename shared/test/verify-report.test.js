// The check that asks for a verify report in each pull request that changes something students see (.github/verify-report.js)
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { seen, missing, HOW } = require('../../.github/verify-report.js');
const root = path.join(__dirname, '../..'), lab = ['quadrat-lab/src/strings.json'];
const good = '## Verify report\n\n**Checked:** density against NCERT\n**Found and fixed:** nothing\n**Not checked:** a real phone';

test('files that students see need a report, all others do not', () => {
  for (const f of ['heat-lab/src/kernel.js', 'shared/sheet.json', 'shared/lab.css', 'teacher-page/src/app.js', 'offlinelabs-site/pages.js', 'offlinelabs-site/src/read/density.json', 'offlinelabs-site/src/tracks/cbse.json', 'offlinelabs-site/src/img/heat.jpg']) assert.ok(missing([f], ''), f);
  for (const f of ['README.md', 'CLAUDE.md', 'heat-lab/NOTES.md', 'heat-lab/build.js', 'heat-lab/test/kernel.test.js', 'shared/test/done.js', 'shared/build.js', 'offlinelabs-site/src/_headers', '.github/workflows/test.yml', '.claude/skills/verify/SKILL.md']) assert.strictEqual(missing([f], ''), null, f);
});
test('every lab is covered', () => {
  const labs = fs.readdirSync(root).filter(d => fs.existsSync(path.join(root, d, 'src/shell.html')));
  assert.ok(labs.length >= 20); labs.forEach(d => assert.strictEqual(seen([d + '/src/shell.html']).length, 1, d));
});
test('a report is accepted in the usual ways of writing it', () => {
  for (const body of [good, good.replace(/\n/g, '\r\n'), 'What it adds\n\n' + good + '\n\n## Tests\nall pass', good.replace(/\*\*(.+?):\*\*/g, '- **$1**:'),
    '### Verify report\n#### Checked\n- a\n- b\n#### Found and fixed\n- c\n#### Not checked\nd', '**Verify report**\n\n- **Checked:** a\n- **Found and fixed:** b\n- **Not checked:** c']) assert.strictEqual(missing(lab, body), null, body);
  assert.strictEqual(missing(lab, '## Verify report\n**Not needed:** only a comment in the code changes.'), null);
});
test('no report, half a report and an empty one are refused', () => {
  for (const body of [null, '', '**Checks**\n- 495 tests pass\n\n**Not checked:** a teacher', 'I ran the verify report.', '<!--\n' + good + '\n-->', '```\n' + good + '\n```', '## Verify report', '## Verify report\n**Not needed:**', '## Verify report\n**Not needed:** TODO']) assert.ok(missing(lab, body), body);
  assert.match(missing(lab, good.replace(/\*\*Not checked.*/, '')), /: Not checked\./);
  assert.match(missing(lab, good.replace('density against NCERT', '')), /: Checked\./);
  assert.match(missing(lab, '## Verify report\n## Tests\n' + good.split('\n').slice(2).join('\n')), /Checked, Found and fixed, Not checked/);   // the parts belong under the heading
});
test('the form that the message shows is accepted', () => { HOW.split(/(?=## Verify report)/).slice(1).forEach(f => assert.strictEqual(missing(lab, f), null, f)); });
