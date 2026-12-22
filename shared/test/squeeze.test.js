// The page's own DEFLATE reader gives back exactly what went in. Run: node --test shared/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const zlib = require('node:zlib');
const { squeeze, unsqueeze, inflate } = require('../squeeze.js');

test('text in every script comes back unchanged', () => {
  const data = { en: { a: 'Red litmus “turns” blue', b: '' }, te: 'ఎరుపు లిట్మస్ నీలంగా మారుతుంది'.repeat(50), ar: 'يتعكّر ماء الجير ← {n}', ta: ['சுண்ணாம்பு நீர்', 'H₂SO₄ ⇌ 😀'] };
  assert.deepStrictEqual(unsqueeze(squeeze(data)), data);
});
test('every kind of DEFLATE block is read', () => {
  let a = 1; const rnd = n => { a = (a * 16807) % 2147483647; return a % n; };
  for (let i = 0; i < 120; i++) {
    const b = Buffer.from(Array.from({ length: rnd(9000) }, () => (i % 3 ? 97 + rnd(1 + i % 26) : rnd(256))));
    for (const o of [{ level: 9 }, { level: 1 }, { level: 0 }, { strategy: zlib.constants.Z_FIXED }, { strategy: zlib.constants.Z_HUFFMAN_ONLY }]) assert.ok(Buffer.from(inflate(zlib.deflateRawSync(b, o))).equals(b), i + JSON.stringify(o));
  }
  assert.ok(Buffer.from(inflate(zlib.deflateRawSync(Buffer.alloc(200000, 'ab')))).equals(Buffer.alloc(200000, 'ab')));
});
