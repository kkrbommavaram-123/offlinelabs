// Translation checks, and a check that the English is easy enough for a child of eight to ten.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const I18N = require('../../shared/i18n.js');
const S = require('../src/strings.json');
const K = require('../src/kernel.js');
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
    const p = E.ACTIVITIES[id], h = p.make(Math.random), rows = [{ filter: 'none', part: 'iron', value: 1 }];
    need(...['act.', 'aim.', 'q.', 'free.', 'test.', 'why.', 'home.', 'readAgain.'].map(k => k + id), `try.${id}.0`, `try.${id}.1`, 'graph.' + p.graph, 'thing.name.' + E.about[id]);
    [0, 1, 2].forEach(n => need(`q.${id}.${n}`));
    p.things.forEach(v => need((p.change ? 'thing.name.' : 'part.') + v));
    if (id !== 'colour') need('read.' + id, 'col.' + id);
    for (const what in p.choices) p.choices[what].concat(what === E.about[id] ? p.extra || [] : []).forEach(v => { if (typeof v === 'string') need(what + '.' + v); });
    p.asks(rows, h).forEach(q => { need(`ask.${id}.${q.id}`, `because.${id}.${q.id}`); if (q.of && !['filter'].includes(q.text)) q.of.forEach(v => need((['drink', 'taste', 'socket'].includes(q.text) ? 'opt' : q.text) + '.' + v)); });
  }
  E.PARTS.forEach(q => need('waitEmpty.' + q, 'tool.' + q)); ['magnet', 'filter', 'heat'].forEach(q => need('tool.name.' + q)); ['magnet', 'water', 'stir', 'filter', 'heat'].forEach(q => need('do.' + q));
  E.PAPERS.forEach(q => need('paper.' + q, `col.${q}.0`, `col.${q}.1`)); E.KINDS.forEach(q => need('kind.' + q));
  ['ice', 'melting', 'water', 'boiling', 'dry'].forEach(q => need('stage.' + q)); E.ACTIVITIES.heat.places.forEach(q => need('place.' + q)); need('liquid.mystery');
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
