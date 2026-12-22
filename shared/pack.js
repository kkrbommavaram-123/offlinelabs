// Packs the text of a lab so that seven languages fit in one small file. Tamil, for example, needs three bytes a
// letter in plain text; here its 90 most used letters take one byte each. Source text stays in src/strings.json.
// A language becomes { a: its letters, s: its lines in the order of the English keys }. English is left readable.
(function (root) {
  let CODES = '';
  for (let i = 32; i < 127; i++) if (!'"\\<&~'.includes(String.fromCharCode(i))) CODES += String.fromCharCode(i);

  function pack(strings) {
    const keys = Object.keys(strings.en), out = { en: strings.en, packed: {} };
    for (const code in strings) {
      if (code === 'en') continue;
      const all = keys.map(k => strings[code][k]).join('\n'), count = {};
      if (/~/.test(all) || all.split('\n').length !== keys.length) throw new Error('pack: "~" or a line break in ' + code);
      for (const c of all) if (c !== '\n') count[c] = (count[c] || 0) + 1;
      const a = Object.keys(count).sort((x, y) => count[y] * Buffer.byteLength(y) - count[x] * Buffer.byteLength(x)).slice(0, CODES.length);
      out.packed[code] = { a: a.join(''), s: [...all].map(c => (c === '\n' ? c : a.includes(c) ? CODES[a.indexOf(c)] : '~' + c)).join('') };
    }
    return out;
  }
  function unpack(data) {
    const keys = Object.keys(data.en), out = { en: data.en };
    for (const code in data.packed) {
      const a = Array.from(data.packed[code].a), map = {}, table = out[code] = {};
      a.forEach((c, i) => { map[CODES[i]] = c; });
      data.packed[code].s.replace(/~([^])|./gu, (m, plain) => plain || map[m]).split('\n').forEach((s, i) => { table[keys[i]] = s; });
    }
    return out;
  }
  const api = { pack, unpack };
  root.OfflinePack = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
