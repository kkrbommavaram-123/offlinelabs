const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const older = require('../older.js');
test('an old browser gets a form that it can read, before the new one', () => {
  assert.strictEqual(older('.a { padding-inline: max(20px, env(safe-area-inset-left)); color: red; }'), '.a { padding-inline-start: 20px; padding-inline-end: 20px; padding-inline: max(20px, env(safe-area-inset-left)); color: red; }');
  assert.strictEqual(older('.a { padding-block: clamp(12px, 3vw, 44px) calc(.3 * var(--sh) + 28px); }'), '.a { padding-block-start: 12px; padding-block-end: calc(.3 * var(--sh) + 28px); padding-block: clamp(12px, 3vw, 44px) calc(.3 * var(--sh) + 28px); }');
  assert.strictEqual(older('h1 { font-size: clamp(38px, 5.2vw, 64px); }'), 'h1 { font-size: 38px; font-size: clamp(38px, 5.2vw, 64px); }');
  assert.strictEqual(older('a { border-block: 14px solid red }'), 'a { border-block-start: 14px solid red; border-block-end: 14px solid red; border-block: 14px solid red }');
});
test('it leaves everything else alone', () => {
  for (const s of ['.a { grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); }', '.a { padding: 4px 8px; }', '@media (min-width: 5px) { .a { color: red; } }', '@supports (width: min(1px, 2px)) { .hero { --sh: min(50vw, 640px); } }', '.a { padding-inline-start: 4px; }']) assert.strictEqual(older(s), s);
  const css = fs.readFileSync(path.join(__dirname, '..', 'src', 'site.css'), 'utf8'), out = older(css);
  assert.strictEqual((out.match(/\{/g) || []).length, (css.match(/\{/g) || []).length);
  for (const m of css.match(/[a-z-]+: [^;{}]+(?=[;}])/g)) assert.ok(out.includes(m), m);   // the new form is always still there
});
