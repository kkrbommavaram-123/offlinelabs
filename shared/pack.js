// Packs the text of a lab so that ten languages fit in one small file. Source text stays in src/strings.json.
// A language becomes { a: its letters, n: its length, s: the packed text }. English is left readable,
// except in a lab with no room to spare: pack(strings, true) packs English and the keys as well, about 12 KB less.
// Packing: the lines in the order of the English keys, one byte a letter, squeezed by zlib, written in 85 plain characters.
// Unpacking uses no browser feature newer than typed arrays, so it also works on old phones, and a language is
// unpacked only when somebody chooses it.
(function (root) {
  let CODES = '';
  for (let i = 35; i < 127 && CODES.length < 85; i++) if (!'<&\\'.includes(String.fromCharCode(i))) CODES += String.fromCharCode(i);

  function squeeze(text) {
    const count = {};
    for (const c of text.split('')) if (!/[\ud800-\udfff]/.test(c)) count[c] = (count[c] || 0) + 1;
    const a = Object.keys(count).sort((x, y) => count[y] - count[x]).slice(0, 255);
    // Letter 0 to 254 is byte 1 to 255. Byte 0 announces any other character, written in the next two bytes.
    const bytes = text.split('').flatMap(c => (a.includes(c) ? [a.indexOf(c) + 1] : [0, c.charCodeAt(0) >> 8, c.charCodeAt(0) & 255]));
    // memLevel decides how long the blocks are. Which length packs best depends on the text, so take the smallest result.
    const small = [5, 6, 7, 8, 9].map(memLevel => require('zlib').deflateRawSync(Buffer.from(bytes), { level: 9, memLevel })).sort((x, y) => x.length - y.length)[0];
    let s = '';
    for (let i = 0; i < small.length; i += 4) {
      let v = 0, five = '';
      for (let j = 0; j < 4; j++) v = v * 256 + (small[i + j] || 0);
      for (let j = 0; j < 5; j++) { five = CODES[v % 85] + five; v = Math.floor(v / 85); }
      s += five;
    }
    return { a: a.join(''), n: bytes.length, s };
  }

  function pack(strings, tight) {
    const keys = Object.keys(strings.en), out = { en: tight ? undefined : strings.en, packed: {} };
    const texts = Object.assign(tight ? { '': Object.fromEntries(keys.map(k => [k, k])) } : {}, strings);   // the keys are packed under the name ''
    for (const code in texts) {
      if (code === 'en' && !tight) continue;
      const all = keys.map(k => texts[code][k]).join('\n');
      if (all.split('\n').length !== keys.length) throw new Error('pack: a line break in ' + code);
      out.packed[code] = squeeze(all);
    }
    return out;
  }

  // The plain characters back to bytes, five to four
  function toBytes(s) {
    const map = {}, out = new Uint8Array(s.length / 5 * 4);
    [...CODES].forEach((c, i) => { map[c] = i; });
    for (let i = 0, o = 0; i < s.length; i += 5, o += 4) {
      let v = 0;
      for (let j = 0; j < 5; j++) v = v * 85 + map[s[i + j]];
      for (let j = 3; j >= 0; j--) { out[o + j] = v % 256; v = Math.floor(v / 256); }
    }
    return out;
  }

  // The standard "inflate" (RFC 1951): undoes what zlib did. `size` is the length of the result.
  function inflate(data, size) {
    const out = new Uint8Array(size);
    let at = 0, hold = 0, held = 0, n = 0, last;
    const bits = k => {
      while (held < k) { hold |= (data[at++] || 0) << held; held += 8; }
      const v = hold & ((1 << k) - 1); hold >>>= k; held -= k; return v;
    };
    const tree = lengths => {   // how many codes of each length, and the symbols in the order of their codes
      const count = new Array(16).fill(0), start = [0, 0], symbols = [];
      lengths.forEach(l => { count[l]++; }); count[0] = 0;
      for (let i = 1; i < 15; i++) start[i + 1] = start[i] + count[i];
      lengths.forEach((l, s) => { if (l) symbols[start[l]++] = s; });
      return { count, symbols };
    };
    const read = t => {
      for (let l = 1, code = 0, first = 0, index = 0; l < 16; l++) {
        code |= bits(1);
        const c = t.count[l];
        if (code - c < first) return t.symbols[index + code - first];
        index += c; first = (first + c) << 1; code <<= 1;
      }
      throw new Error('unpack: damaged text');
    };
    const series = (from, groups, step) => { const base = [], extra = []; for (let i = 0, v = from; i < groups; i++) { const e = Math.max(0, Math.floor(i / step) - 1); base.push(v); extra.push(e); v += 1 << e; } return { base, extra }; };
    const LEN = series(3, 28, 4), DIST = series(1, 30, 2);
    LEN.base.push(258); LEN.extra.push(0);
    do {
      last = bits(1);
      const type = bits(2);
      if (type === 0) {   // stored as it is
        hold = held = 0;
        const len = data[at] | data[at + 1] << 8; at += 4;
        for (let i = 0; i < len; i++) out[n++] = data[at++];
        continue;
      }
      let lit, dist;
      if (type === 1) { lit = tree(Array.from({ length: 288 }, (_, i) => (i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8))); dist = tree(new Array(30).fill(5)); }
      else {
        const nl = bits(5) + 257, nd = bits(5) + 1, nc = bits(4) + 4, first = new Array(19).fill(0), lengths = [];
        [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15].slice(0, nc).forEach(i => { first[i] = bits(3); });
        const t = tree(first);
        while (lengths.length < nl + nd) {
          const s = read(t);
          if (s < 16) { lengths.push(s); continue; }
          const v = s === 16 ? lengths[lengths.length - 1] : 0;
          for (let k = s === 16 ? 3 + bits(2) : s === 17 ? 3 + bits(3) : 11 + bits(7); k; k--) lengths.push(v);
        }
        lit = tree(lengths.slice(0, nl)); dist = tree(lengths.slice(nl));
      }
      for (let s = read(lit); s !== 256; s = read(lit)) {
        if (s < 256) { out[n++] = s; continue; }
        const len = LEN.base[s - 257] + bits(LEN.extra[s - 257]), d = read(dist), back = DIST.base[d] + bits(DIST.extra[d]);
        for (let i = 0; i < len; i++, n++) out[n] = out[n - back];
      }
    } while (!last);
    return out;
  }

  function expand({ a, n, s }) {
    const b = inflate(toBytes(s), n), text = [];
    for (let i = 0; i < n; i++) text.push(b[i] ? a[b[i] - 1] : String.fromCharCode(b[++i] << 8 | b[++i]));
    return text.join('');
  }
  function unpack(data) {
    const lines = code => expand(data.packed[code]).split('\n');
    const keys = data.en ? Object.keys(data.en) : lines(''), out = data.en ? { en: data.en } : {};
    const open = code => { const table = {}; lines(code).forEach((line, i) => { table[keys[i]] = line; }); return table; };
    Object.keys(data.packed).filter(code => code).forEach(code => {
      let table;
      Object.defineProperty(out, code, { enumerable: true, get: () => table || (table = open(code)) });
    });
    return out;
  }
  const api = { pack, unpack, squeeze, expand, toBytes, inflate };
  root.OfflinePack = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
