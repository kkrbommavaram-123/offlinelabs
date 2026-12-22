// Reads the ZIP and Kiwix files back byte by byte. zimcheck in .github/workflows/test.yml is the independent check.
const test = require('node:test');
const assert = require('node:assert');
const crypto = require('crypto');
const zlib = require('zlib');
const zip = require('../bundle/zip.js');
const zim = require('../bundle/zim.js');
const { relative, licence } = require('../bundle/index.js');

test('every file comes out of the ZIP as it went in', () => {
  const files = { 'a/one.html': 'नमस्ते '.repeat(500), 'a/two.txt': '' }, z = zip(files);
  let at = z.readUInt32LE(z.length - 6);
  assert.strictEqual(z.readUInt16LE(z.length - 12), 2);
  for (const name in files) {
    assert.strictEqual(z.toString('latin1', at, at + 4), 'PK\x01\x02');
    const size = z.readUInt32LE(at + 20), nameLength = z.readUInt16LE(at + 28), from = z.readUInt32LE(at + 42);
    assert.strictEqual(z.toString('utf8', at + 46, at + 46 + nameLength), name);
    const data = from + 30 + nameLength;
    assert.strictEqual(zlib.inflateRawSync(z.subarray(data, data + size)).toString(), files[name]);
    at += 46 + nameLength;
  }
  assert.deepStrictEqual(zip(files), z, 'the same files give the same ZIP');
});

function read(file) {
  const u64 = p => Number(file.readBigUInt64LE(p)), text = p => file.toString('utf8', p, file.indexOf(0, p));
  const count = file.readUInt32LE(24), paths = u64(32), clusters = u64(48);
  const all = Array.from({ length: count }, (_, i) => {
    const p = u64(paths + i * 8), ns = String.fromCharCode(file[p + 3]), redirect = file.readUInt16LE(p) === 0xffff;
    const path = text(p + (redirect ? 12 : 16));
    if (redirect) return { path: ns + '/' + path, to: file.readUInt32LE(p + 8) };
    const c = u64(clusters + file.readUInt32LE(p + 8) * 8), blob = file.readUInt32LE(p + 12);
    return { path: ns + '/' + path, get data() {
      const body = file[c] === 5 ? zlib.zstdDecompressSync(file.subarray(c + 1, u64(72))) : file.subarray(c + 1);
      return body.subarray(body.readUInt32LE(blob * 4), body.readUInt32LE(blob * 4 + 4));
    } };
  });
  return { all, main: file.readUInt32LE(64), sum: file.subarray(u64(72)), body: file.subarray(0, u64(72)) };
}

test('the Kiwix file holds every page in order, with its start page and checksum', () => {
  const entries = [
    { path: 'z/index.html', mime: 'text/html', data: 'last', title: 'A' },
    { path: 'index.html', mime: 'text/html', data: 'first', title: 'B' },
    { path: 'img/a.jpg', mime: 'image/jpeg', data: Buffer.from([1, 2, 3]) }];
  const z = read(zim({ entries, metadata: { Title: 'Test' }, main: 'index.html' })), names = z.all.map(e => e.path);
  assert.deepStrictEqual(names, [...names].sort());
  for (const e of entries) assert.deepStrictEqual(Buffer.from(z.all.find(x => x.path === 'C/' + e.path).data), Buffer.from(e.data));
  assert.strictEqual(z.all[z.all[z.main].to].path, 'C/index.html');
  assert.strictEqual(z.all.find(e => e.path === 'M/Counter').data.toString(), 'image/jpeg=1;text/html=2');
  const front = z.all.find(e => e.path === 'X/listing/titleOrdered/v1').data;
  assert.deepStrictEqual([0, 4].map(i => names[front.readUInt32LE(i)]), ['C/z/index.html', 'C/index.html'], 'pages are listed by title');
  assert.deepStrictEqual(z.sum, crypto.createHash('md5').update(z.body).digest());
});

test('site addresses become relative, because a Kiwix page has no fixed root', () => {
  const html = '<a href="/"></a><a href="/titration/#practical-oxalic"></a><img src="/img/a.jpg"><a href="#x"></a><a href="https://a.org/"></a>';
  assert.strictEqual(relative(html, '/tracks/cbse/'), '<a href="../../index.html"></a><a href="../../titration/index.html#practical-oxalic"></a><img src="../../img/a.jpg"><a href="#x"></a><a href="https://a.org/"></a>');
  assert.ok(relative(html, '/').includes('href="titration/index.html#practical-oxalic"'));
});

test('the packages carry an open licence, which Kiwix and Kolibri ask for', () => assert.strictEqual(licence.id, 'CC BY 4.0'));
