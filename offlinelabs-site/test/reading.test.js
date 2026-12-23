// The text of the reading section: complete in every language, with the same numbers everywhere, short sentences in English,
// and numbers in the tables that agree with the rules on the page.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { LANGS } = require('../../shared/i18n.js');
const dir = path.join(__dirname, '../src/read'), read = f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
const pages = read('pages.json'), strings = JSON.parse(fs.readFileSync(path.join(__dirname, '../src/strings.json'), 'utf8'));
const catalog = JSON.parse(fs.readFileSync(path.join(__dirname, '../src/catalog.json'), 'utf8'));
// Digits with their decimal point. H⁺, CO₂ and cm³ carry no plain digits, so they do not count.
const numbers = s => (s.match(/\d+(?:\.\d+)?/g) || []).sort().join(' ');
const wordless = s => s.replace(/[\s\d.,:;?!·…“”«»"'’()+−×÷=/%–-]/g, '');

for (const page of pages) test(`the page "${page.id}" is complete in every language`, () => {
  const text = read(page.id + '.json');
  assert.deepStrictEqual(Object.keys(text), LANGS.map(l => l.code));
  for (const { code } of LANGS) {
    assert.deepStrictEqual(Object.keys(text[code]), Object.keys(text.en), code + ': the same keys in the same order');
    assert.ok(strings[code]['topic.' + page.id] && strings[code][`topic.${page.id}.text`], code + ': no topic text');
    for (const key in text.en) {
      const here = text[code][key], what = `${code} ${key}: ${here}`;
      assert.strictEqual(numbers(here), numbers(text.en[key]), what + ' | the numbers differ from the English text');
      assert.ok(!/[{}<>]|\s{2}|^\s|\s$/.test(here), what);
      if (code !== 'en' && wordless(here).length > 12) assert.notStrictEqual(here, text.en[key], what + ' | not translated');
    }
  }
  // Every key is used, and every key that the page asks for is there
  const [n] = page.body.filter(b => b.startsWith('fig')).map(b => +b.split(' ')[1]);
  const asked = new Set(['fig', 'myth', 'fact', 'd1', 'd2', 'q1', 'a1', 'q2', 'a2', 'q3', 'a3', 'try']);
  for (let i = 1; i <= n; i++) asked.add('k' + i).add(`k${i}t`);
  for (const b of page.body) { if (/^(short|rule|[hp]\d)$/.test(b)) asked.add(b); if (b === 'deep rule') asked.add('rule'); }
  for (const row of page.table || []) for (const c of row) if (c[0] === '=') asked.add(c.slice(1));
  if (text.en.safe) asked.add('safe');
  assert.deepStrictEqual([...asked].sort(), Object.keys(text.en).sort());
  assert.strictEqual(!!page.table, page.body.includes('table'));
  const svg = fs.readFileSync(path.join(dir, page.id + '.svg'), 'utf8');
  for (let i = 1; i <= n; i++) assert.ok(svg.includes(`>${i}</text>`), 'no number ' + i + ' in the drawing');
  assert.ok(catalog.labs[page.lab].ready && catalog.labs[page.puzzle[0]].ready);
  assert.ok(catalog.subjects.find(s => s.id === page.subject).topics.some(t => t[0] === page.id), 'the page is not in the list of topics');
});

test('English sentences are short', () => {
  for (const { id } of pages) for (const [key, s] of Object.entries(read(id + '.json').en))
    for (const part of s.split(/(?<=[.?!:])\s+/)) assert.ok(part.split(/\s+/).length <= 21, `${id} ${key}: ${part}`);
});

const table = id => pages.find(p => p.id === id).table.slice(1).map(r => r.map(c => parseFloat(c.replace('−', '-'))));
const near = (a, b, d) => assert.ok(Math.abs(a - b) <= d, `${a} is not ${b}`);
test('the tables follow the rules that the pages teach', () => {
  for (const [v, r, i] of table('electricity')) near(v / r, i, 1e-9);
  for (const [u, v] of table('light')) near(1 / (1 / 10 - 1 / u), v, 1e-9);            // a focal length of 10 cm
  for (const [f, l] of table('waves')) near(f * l, 340, 1e-9);
  for (const [t, s] of table('speed')) near(80 / 2 ** ((t - 20) / 10), s, 1e-9);
  // 25 mL of a strong acid, 0.1 mol/L, with a strong base of the same strength
  const pH = mL => { const n = (25 - mL) * 1e-4, L = (25 + mL) / 1000; return n === 0 ? 7 : n > 0 ? -Math.log10(n / L) : 14 + Math.log10(-n / L); };
  for (const [mL, , p] of table('acids')) near(pH(mL), p, 0.05);
  near(pH(22.5) - pH(0), 1.3, 0.05); assert.ok(pH(25) - pH(24.75) > 3.5 && pH(25) - pH(24.75) < 4);
  near(334 / 4.186, 80, 1);                                                             // melting 1 g of ice, or warming 1 g of water to 80 °C
  near(0.05 / 18.015 * 6.022e23 / 8.2e9 / 3.156e7, 6400, 200);                           // years to count a drop of 0.05 mL
  near(1 / 0.9167, 1.09, 0.002);                                                        // ice takes 9% more room than water
});
