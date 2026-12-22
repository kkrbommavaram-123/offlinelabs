// The packed text of every lab must come back letter for letter, and stay readable by old phones and inside a script tag.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { pack, unpack, squeeze, expand, inflate } = require('../pack.js');
const { flat } = require('../build.js');
const root = path.join(__dirname, '../..');
const open = data => { const o = unpack(JSON.parse(JSON.stringify(data))), all = {}; for (const c in o) all[c] = o[c]; return all; };

test('the text of every lab comes back exactly', () => {
  const labs = fs.readdirSync(root).filter(d => fs.existsSync(path.join(root, d, 'src/strings.json')) && d.endsWith('-lab'));
  assert.ok(labs.length >= 12);
  for (const lab of labs) {
    const S = JSON.parse(fs.readFileSync(path.join(root, lab, 'src/strings.json'), 'utf8')), P = pack(S);
    assert.deepStrictEqual(open(P), S, lab);
    assert.deepStrictEqual(open(pack(S, true)), S, lab + ', tight');
    for (const c in P.packed) assert.ok(!/[<&"\\\n]/.test(P.packed[c].s), lab + ' ' + c);
  }
});

test('odd text: nothing repeated, more letters than fit in a byte, characters of four bytes', () => {
  const many = Array.from({ length: 700 }, (_, i) => String.fromCharCode(0x4e00 + i)).join('');
  for (const line of ['a', '', many + many, 'x😀y😀', 'ab'.repeat(40000)]) assert.deepStrictEqual(open(pack({ en: { k: 'K', l: 'L' }, xx: { k: line, l: 'end' } })).xx, { k: line, l: 'end' });
  assert.throws(() => pack({ en: { k: 'K' }, xx: { k: 'a\nb' } }), /line break/);
});

test('inflate reads all three kinds of block', () => {
  let seed = 1; const noise = Buffer.from(Array.from({ length: 70000 }, () => (seed = seed * 16807 % 2147483647) & 255));
  const words = Buffer.from('the water moves out of the cell. '.repeat(300));
  for (const data of [noise, words]) for (const opt of [{ level: 0 }, { level: 9 }, { strategy: zlib.constants.Z_FIXED }]) {
    assert.ok(Buffer.from(inflate(zlib.deflateRawSync(data, opt), data.length)).equals(data));
  }
});

test('packed code comes back exactly (the drawing code of the test-tube bench)', () => {
  for (const code of [flat(fs.readFileSync(path.join(root, 'testtube-lab/src/draw.js'), 'utf8')), 'a\nb </script> é 😀']) assert.strictEqual(expand(JSON.parse(JSON.stringify(squeeze(code)))), code);
});
