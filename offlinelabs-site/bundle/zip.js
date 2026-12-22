// Writes a ZIP file with nothing but Node. No timestamps, so the same files always give the same ZIP.
const zlib = require('zlib');

const TABLE = Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = TABLE[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

// files: { 'folder/name.html': Buffer or string }
module.exports = function zip(files) {
  const parts = [], central = [];
  let at = 0;
  for (const name in files) {
    const data = Buffer.from(files[name]), packed = zlib.deflateRawSync(data, { level: 9 }), path = Buffer.from(name);
    // Fields shared by the entry and the index: version, flags (names are UTF-8), deflate, 1 January 2026 00:00, checksum, sizes, name length
    const common = Buffer.alloc(26);
    common.writeUInt16LE(20, 0);
    common.writeUInt16LE(0x0800, 2);
    common.writeUInt16LE(8, 4);
    common.writeUInt16LE(0, 6);
    common.writeUInt16LE((2026 - 1980) << 9 | 1 << 5 | 1, 8);
    common.writeUInt32LE(crc32(data), 10);
    common.writeUInt32LE(packed.length, 14);
    common.writeUInt32LE(data.length, 18);
    common.writeUInt16LE(path.length, 22);
    parts.push(Buffer.from('PK\x03\x04'), common, path, packed);
    const tail = Buffer.alloc(14);
    tail.writeUInt32LE(at, 10);
    central.push(Buffer.from('PK\x01\x02'), Buffer.from([20, 0]), common, tail.subarray(0, 14), path);
    at += 4 + common.length + path.length + packed.length;
  }
  const index = Buffer.concat(central), end = Buffer.alloc(18), count = Object.keys(files).length;
  end.writeUInt16LE(count, 4);
  end.writeUInt16LE(count, 6);
  end.writeUInt32LE(index.length, 8);
  end.writeUInt32LE(at, 12);
  return Buffer.concat([...parts, index, Buffer.from('PK\x05\x06'), end]);
};
