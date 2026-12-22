// Writes a ZIM file, the format that Kiwix opens, with nothing but Node.
// Format: https://wiki.openzim.org/wiki/ZIM_file_format (version 6.1: pages in "C", facts in "M", start page in "W", lists in "X").
// There is no full-text search index; Kiwix still finds pages by title.
// offlinelabs-site/test/bundle.test.js reads the result back. zimcheck and kiwix-serve are the independent checks.
const crypto = require('crypto');
const zlib = require('zlib');

const PACKED = /^(text\/|application\/(javascript|json)|image\/svg)/;
const CLUSTER = 1024 * 1024;   // pages are squeezed together in groups of about this size

function u32s(list) {
  const b = Buffer.alloc(list.length * 4);
  list.forEach((n, i) => b.writeUInt32LE(n, i * 4));
  return b;
}
function u64s(list) {
  const b = Buffer.alloc(list.length * 8);
  list.forEach((n, i) => b.writeBigUInt64LE(BigInt(n), i * 8));
  return b;
}
const order = (a, b) => Buffer.compare(Buffer.from(a), Buffer.from(b));

// entries: [{ path, mime, data, title }], where only pages a reader would look for have a title.
// metadata: { Title: '…', 'Illustration_48x48@1': Buffer }
module.exports = function zim({ entries, metadata, main }) {
  const counts = {};
  for (const e of entries) counts[e.mime] = (counts[e.mime] || 0) + 1;
  const all = entries.map(e => ({ ns: 'C', ...e, data: Buffer.from(e.data) }));
  const facts = { ...metadata, Counter: Object.keys(counts).sort().map(m => `${m}=${counts[m]}`).join(';') };
  for (const key in facts) {
    const picture = Buffer.isBuffer(facts[key]);
    all.push({ ns: 'M', path: key, mime: picture ? 'image/png' : 'text/plain;charset=utf-8', data: Buffer.from(facts[key]), loose: true });
  }
  all.push({ ns: 'W', path: 'mainPage', redirect: main });
  const list = { ns: 'X', path: 'listing/titleOrdered/v1', mime: 'application/octet-stream+zimlisting', data: null, loose: true };
  all.push(list);

  all.sort((a, b) => order(a.ns + a.path, b.ns + b.path));
  all.forEach((e, i) => { e.index = i; });
  const byTitle = [...all].sort((a, b) => order(a.ns + (a.title || a.path), b.ns + (b.title || b.path)) || a.index - b.index);
  list.data = u32s(byTitle.filter(e => e.ns === 'C' && e.title).map(e => e.index));

  // Clusters: text is squeezed, pictures and lists are stored as they are
  const squeeze = zlib.zstdCompressSync && (b => zlib.zstdCompressSync(b, { params: { [zlib.constants.ZSTD_c_compressionLevel]: 19 } }));   // Node 22.15 or newer
  const clusters = [], open = {};
  for (const e of all) {
    if (e.redirect) continue;
    const kind = squeeze && !e.loose && PACKED.test(e.mime) ? 'squeezed' : 'stored';
    if (!open[kind] || open[kind].size > CLUSTER) clusters.push(open[kind] = { kind, size: 0, blobs: [], n: clusters.length });
    const c = open[kind];
    e.cluster = c.n;
    e.blob = c.blobs.push(e.data) - 1;
    c.size += e.data.length;
  }
  const clusterData = clusters.map(c => {
    let at = (c.blobs.length + 1) * 4;
    const body = Buffer.concat([u32s([at, ...c.blobs.map(b => (at += b.length))]), ...c.blobs]);
    return c.kind === 'squeezed' ? Buffer.concat([Buffer.from([5]), squeeze(body)]) : Buffer.concat([Buffer.from([1]), body]);
  });

  const mimes = [...new Set(all.filter(e => e.mime).map(e => e.mime))].sort();
  const mimeList = Buffer.from(mimes.join('\0') + '\0\0');
  const find = path => {
    const e = all.find(x => x.ns === 'C' && x.path === path);
    if (!e) throw new Error('zim: no page called ' + path);
    return e.index;
  };
  const dirents = all.map(e => {
    const b = Buffer.alloc(e.redirect ? 12 : 16);
    b.writeUInt16LE(e.redirect ? 0xffff : mimes.indexOf(e.mime), 0);
    b.write(e.ns, 3, 'latin1');
    if (e.redirect) b.writeUInt32LE(find(e.redirect), 8);
    else { b.writeUInt32LE(e.cluster, 8); b.writeUInt32LE(e.blob, 12); }
    return Buffer.concat([b, Buffer.from(`${e.path}\0${e.title || ''}\0`)]);
  });

  const HEADER = 80;
  const pathPtrPos = HEADER + mimeList.length, titlePtrPos = pathPtrPos + all.length * 8, clusterPtrPos = titlePtrPos + all.length * 4;
  let at = clusterPtrPos + clusters.length * 8;
  const place = b => { const p = at; at += b.length; return p; };
  const direntPos = dirents.map(place), clusterPos = clusterData.map(place);

  const head = Buffer.alloc(HEADER);
  head.writeUInt32LE(0x044d495a, 0);
  head.writeUInt16LE(6, 4);
  head.writeUInt16LE(1, 6);
  const content = crypto.createHash('sha256');
  for (const b of [...dirents, ...clusterData]) content.update(b);
  content.digest().copy(head, 8, 0, 16);   // the file's own id: the same content always gets the same one
  head.writeUInt32LE(all.length, 24);
  head.writeUInt32LE(clusters.length, 28);
  u64s([pathPtrPos, titlePtrPos, clusterPtrPos, HEADER]).copy(head, 32);
  head.writeUInt32LE(all.find(e => e.ns === 'W').index, 64);
  head.writeUInt32LE(0xffffffff, 68);
  head.writeBigUInt64LE(BigInt(at), 72);
  const file = Buffer.concat([head, mimeList, u64s(direntPos), u32s(byTitle.map(e => e.index)), u64s(clusterPos), ...dirents, ...clusterData]);
  return Buffer.concat([file, crypto.createHash('md5').update(file).digest()]);
};
