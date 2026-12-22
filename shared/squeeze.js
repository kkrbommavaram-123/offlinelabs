// Squeezes packed text (shared/pack.js) a second time, for a lab with a lot of it. About half the size again.
// build.js calls squeeze(), which uses Node's zlib. The page calls unsqueeze(), a small DEFLATE reader (RFC 1951)
// written out here, because the browser's own one is missing on older phones and cannot answer at once.
(function (root) {
  const squeeze = data => require('zlib').deflateRawSync(Buffer.from(JSON.stringify(data)), { level: 9 }).toString('base64');

  function inflate(src) {
    let at = 0, hold = 0, held = 0, out = new Uint8Array(src.length * 4), end = 0;
    const bits = n => { while (held < n) { hold |= src[at++] << held; held += 8; } const v = hold & ((1 << n) - 1); hold >>>= n; held -= n; return v; };
    const put = v => { if (end === out.length) { const more = new Uint8Array(end * 2); more.set(out); out = more; } out[end++] = v; };
    // A Huffman code, kept as: how many codes there are of each length, and the symbols in order.
    function code(lengths) { const count = new Array(16).fill(0), from = [0, 0], symbols = []; lengths.forEach(l => { count[l]++; }); count[0] = 0; for (let i = 1; i < 15; i++) from[i + 1] = from[i] + count[i]; lengths.forEach((l, s) => { if (l) symbols[from[l]++] = s; }); return { count, symbols }; }
    function read(h) { let v = 0, first = 0, index = 0; for (let l = 1; l < 16; l++) { v |= bits(1); const n = h.count[l]; if (v - n < first) return h.symbols[index + v - first]; index += n; first = (first + n) << 1; v <<= 1; } throw new Error('damaged text'); }
    const LEN = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LX = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
    const FAR = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], FX = FAR.map((v, i) => (i < 4 ? 0 : (i >> 1) - 1));
    for (let last = 0; !last;) {
      last = bits(1); const type = bits(2); let lit, far;
      if (type === 0) { hold = held = 0; const n = src[at] | src[at + 1] << 8; at += 4; for (let i = 0; i < n; i++) put(src[at++]); continue; }
      if (type === 1) { const l = []; for (let i = 0; i < 288; i++) l.push(i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8); lit = code(l); far = code(new Array(30).fill(5)); }
      else {
        const nl = bits(5) + 257, nf = bits(5) + 1, nc = bits(4) + 4, cl = new Array(19).fill(0), l = [];
        for (let i = 0; i < nc; i++) cl[[16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15][i]] = bits(3);
        const h = code(cl);
        while (l.length < nl + nf) { const s = read(h); if (s < 16) l.push(s); else { const v = s === 16 ? l[l.length - 1] : 0, n = s === 16 ? 3 + bits(2) : s === 17 ? 3 + bits(3) : 11 + bits(7); for (let i = 0; i < n; i++) l.push(v); } }
        lit = code(l.slice(0, nl)); far = code(l.slice(nl));
      }
      for (let s; (s = read(lit)) !== 256;) {
        if (s < 256) { put(s); continue; }
        const n = LEN[s - 257] + bits(LX[s - 257]), d = read(far), back = FAR[d] + bits(FX[d]);
        for (let i = 0; i < n; i++) put(out[end - back]);
      }
    }
    return out.subarray(0, end);
  }
  function unsqueeze(text) { const raw = atob(text), b = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) b[i] = raw.charCodeAt(i); return JSON.parse(new TextDecoder().decode(inflate(b))); }

  const api = { squeeze, unsqueeze, inflate };
  root.OfflineSqueeze = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
