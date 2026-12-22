// Translation checks, and a check that the English is easy enough for a child of eight to ten.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const I18N = require('../../shared/i18n.js');
const S = require('../src/strings.json');
const E = require('../src/practicals.js');
const src = f => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8');
const holes = s => (s.match(/\{\w+\}/g) || []).sort().join();

test('every language is complete and matches English', () => {
  assert.deepStrictEqual(Object.keys(S).sort(), I18N.LANGS.map(l => l.code).sort());
  for (const code in S) {
    assert.deepStrictEqual(Object.keys(S[code]).sort(), Object.keys(S.en).sort(), code + ' keys');
    for (const k in S.en) {
      assert.ok(S[code][k].trim(), code + '.' + k + ' is empty');
      assert.strictEqual(holes(S[code][k]), holes(S.en[k]), code + '.' + k + ' placeholders');
    }
  }
});

test('every key the lab asks for has text, and every text is used', () => {
  const used = new Set([...src('shell.html').matchAll(/data-i18n(?:-label)?="([^"]+)"/g)].map(m => m[1]));
  // whole keys written in the code
  for (const f of ['app.js', 'draw.js', 'kernel.js', 'practicals.js', '../../shared/fair.js']) for (const m of src(f).matchAll(/'([a-zA-Z]+(?:\.\w+)*)'/g)) if (m[1] in S.en) used.add(m[1]);
  const need = (...k) => k.forEach(q => { assert.ok(q in S.en, q + ' has no text'); used.add(q); });
  for (const id of E.ORDER) {
    const p = E.ACTIVITIES[id], h = p.make(Math.random), rows = p.choices[p.change].map(v => ({ [p.change]: v, value: 1 }));
    need(...['act.', 'aim.', 'q.', 'free.', 'test.', 'why.', 'home.', 'readAgain.', 'read.', 'col.'].map(k => k + id), `try.${id}.0`, `try.${id}.1`);
    [0, 1, 2].forEach(n => need(`q.${id}.${n}`));
    p.things.forEach(v => need('thing.name.' + v));
    for (const what in p.choices) p.choices[what].forEach(v => { if (typeof v === 'string') need(what + '.' + v); });
    p.asks(rows, h).forEach(q => { need(`ask.${id}.${q.id}`, `because.${id}.${q.id}`); if (q.of) q.of.forEach(v => need(q.text + '.' + v)); });
  }
  need(...['n', 'e', 's', 'w'].map(k => 'dir.' + k), ...['new', 'crescent', 'half', 'gibbous', 'full'].map(k => 'phase.' + k));
  for (const id of E.ORDER) if (E.ACTIVITIES[id].free) need('set.' + E.ACTIVITIES[id].change);
  assert.deepStrictEqual(Object.keys(S.en).filter(k => !used.has(k)), [], 'text that nothing uses');
});

// The rule for every Young Scientists bench: short sentences and short words.
test('the English is easy to read', () => {
  const sentences = Object.values(S.en).flatMap(s => s.split(/(?<=[.!?:])\s+/)), words = s => s.match(/[a-z']+/gi) || [];
  sentences.forEach(s => assert.ok(words(s).length <= 16, 'too long for a child: ' + s));
  const text = sentences.filter(s => words(s).length > 3), all = text.flatMap(words);
  const syllables = w => Math.max(1, (w.toLowerCase().replace(/(?:[^laeiouy]es|[^laeiouy]e|[^dt]ed)$/, '').match(/[aeiouy]+/g) || []).length);
  const grade = 0.39 * all.length / text.length + 11.8 * all.reduce((a, w) => a + syllables(w), 0) / all.length - 15.59;
  assert.ok(grade < 4, 'Flesch-Kincaid grade ' + grade.toFixed(1));
});
