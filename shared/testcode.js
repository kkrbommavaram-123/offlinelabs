// Test codes and results files of test mode. Used by the exam-level labs and by the teacher's page (teacher-page/).
// A test code is eight letters that a teacher can write on the board. It holds the practical, the values that the teacher
// chose and a number that decides every other hidden value, so the whole class gets the same experiment without internet.
// The scrambling only hides the answer from a quick look. This file is open to all, so it is not a lock.
(function (root) {
  const LETTERS = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';   // without 0, 1, I and O, which look alike on a board
  const LOW = 1024, MOST = 8192;   // room for the number that decides the rest, and for the values
  // A code has room for 128 practicals, which is one page. Every further page uses the same room again, with another check.
  // More pages can be added at any time: the codes of the pages before stay as they are.
  const PAGE = 128, PAGES = 4;

  function hash(text) {   // FNV-1a, then mixed
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
    h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909);
    return (h ^ h >>> 16) >>> 0;
  }
  function random(seed) {   // mulberry32: the same numbers for the same seed, on every phone
    return () => { let x = seed = seed + 0x6D2B79F5 | 0; x = Math.imul(x ^ x >>> 15, x | 1); x ^= x + Math.imul(x ^ x >>> 7, x | 61); return ((x ^ x >>> 14) >>> 0) / 4294967296; };
  }

  // ---------- the values a teacher can choose (shared/unknowns.js) ----------
  const count = f => (f.list ? f.list.length : Math.round((f.to - f.from) / f.step) + 1);
  const valueAt = (f, i) => (f.list ? f.list[i] : Number((f.from + i * f.step).toFixed(6)));

  // ---------- codes ----------
  const write = (x, n) => { let s = ''; for (; n; n--) { s = LETTERS[x % 32] + s; x = Math.floor(x / 32); } return s; };
  const mask = check => hash('test ' + check) % 1073741824;
  const mix = (body, check) => (body ^ mask(check)) >>> 0;   // 30 bits, so the sign never matters
  // The last two letters. They tell a mistake, and on which page the practical is. No two pages give the same check.
  function checkOf(body, page) {
    const taken = [];
    for (let k = 0; ; k++) {
      let check = hash('code ' + (k ? k + ' ' : '') + body) % 1024;
      while (taken.includes(check)) check = (check + 1) % 1024;
      if (k === page) return check;
      taken.push(check);
    }
  }
  // p: { n, set } of a practical;  picks: which value of each field of `set`;  rest: 0 to 1023
  function encode(p, picks, rest) {
    const value = p.set.reduce((v, f, i) => v * count(f) + picks[i], 0), body = p.n % PAGE * MOST * LOW + value * LOW + rest;
    const check = checkOf(body, Math.floor(p.n / PAGE));
    return write(mix(body, check), 6) + write(check, 2);
  }
  // What the student typed, without spaces and dashes. A 1 or an I can only be an L.
  const tidy = text => String(text).toUpperCase().replace(/[1I]/g, 'L').replace(/[^0-9A-Z]/g, '');
  const pretty = code => code.slice(0, 4) + '-' + code.slice(4);
  // Returns null for a code with a mistake in it, otherwise { n, picks(set), body }
  function decode(text) {
    const code = tidy(text);
    if (code.length !== 8 || [...code].some(c => !LETTERS.includes(c))) return null;
    const read = s => [...s].reduce((v, c) => v * 32 + LETTERS.indexOf(c), 0), check = read(code.slice(6)), body = mix(read(code.slice(0, 6)), check);
    let page = 0;
    while (page < PAGES && checkOf(body, page) !== check) page++;
    if (page === PAGES) return null;
    let value = Math.floor(body / LOW) % MOST;
    const picks = set => { let v = value; const out = []; for (let i = set.length - 1; i >= 0; i--) { out[i] = v % count(set[i]); v = Math.floor(v / count(set[i])); } return v ? null : out; };
    return { code, body, n: page * PAGE + Math.floor(body / LOW / MOST), picks };
  }
  /* The experiment of a code, for a lab. practicals: { id: { n, set } };  make(id, random) returns new hidden values.
     Returns { code, id, h }, or the key of what is wrong */
  function open(text, practicals, make) {
    const d = decode(text), id = d && Object.keys(practicals).find(k => practicals[k].n === d.n);
    if (!d) return 'tst.bad';
    if (!id) return 'tst.other';
    const set = practicals[id].set, picks = d.picks(set);
    if (!picks) return 'tst.bad';
    const h = make(id, random(hash('rest ' + d.body)));
    set.forEach((f, i) => {
      const v = valueAt(f, picks[i]), path = f.at.split('.'), last = path.pop();
      path.reduce((o, k) => o[k], h)[last] = v;
      if (h.label) h.label = Math.round(v);   // the rounded value printed on the part
    });
    return { code: d.code, id, h };
  }

  // ---------- results files ----------
  // A results file is a text file: a few lines to read, then one block of letters. A pasted message works too.
  const HEAD = 'OLR1', key = code => random(hash('file ' + code));
  function seal(data) {
    const text = JSON.stringify(data), bytes = new TextEncoder().encode(text), next = key(data.code);
    let s = '';
    for (const b of bytes) s += String.fromCharCode(b ^ next() * 256);
    return [HEAD, data.code, hash(text).toString(36), btoa(s), ''].join('.');
  }
  // Every result in a text. A result that was cut short or changed gives null.
  function unseal(text) {
    const out = [], parts = String(text).split(HEAD + '.').slice(1);
    for (const part of parts) {
      try {
        const [code, check, block, end] = part.split('.'), next = key(code), s = atob(block.replace(/\s/g, ''));
        if (end === undefined) throw 0;
        const all = new TextDecoder().decode(Uint8Array.from(s, c => c.charCodeAt(0) ^ next() * 256)), data = JSON.parse(all);
        out.push(hash(all).toString(36) === check.trim() && data.code === code ? data : null);
      } catch (e) { out.push(null); }
    }
    return out;
  }

  const api = { LETTERS, MOST, MANY: PAGE * PAGES, hash, count, valueAt, encode, decode, open, tidy, pretty, seal, unseal };
  root.OfflineTestCode = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
