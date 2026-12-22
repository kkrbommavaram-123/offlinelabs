// Languages shared by every lab and by the website. Both builds inline or copy this file.
// To add a language: add a line to LANGS, then add its text to the strings.json files.
(function (root) {
  const LANGS = [
    { code: 'en', name: 'English', dir: 'ltr' },
    { code: 'hi', name: 'हिन्दी', dir: 'ltr' },
    { code: 'te', name: 'తెలుగు', dir: 'ltr' },
    { code: 'ta', name: 'தமிழ்', dir: 'ltr' },
    { code: 'bn', name: 'বাংলা', dir: 'ltr' },
    { code: 'ar', name: 'العربية', dir: 'rtl' },
    { code: 'es', name: 'Español', dir: 'ltr' }
  ];
  const DEFAULT = 'en';
  const KEY = 'titration.lang'; // kept from the first release, so saved choices still work
  const info = code => LANGS.find(l => l.code === code) || LANGS[0];

  // The reader's saved choice if `strings` has that language, otherwise the default.
  function saved(strings) {
    try { const l = localStorage.getItem(KEY); if (l && strings[l]) return l; } catch (e) { /* storage may be blocked */ }
    return DEFAULT;
  }
  function save(code) {
    try { localStorage.setItem(KEY, code); } catch (e) { /* storage may be blocked */ }
  }

  // In right-to-left text, "0.05 mL" or "HCl + NaOH" would otherwise be shown in the wrong order.
  // Each run of numbers, units and formulas is wrapped in invisible "left-to-right" marks.
  const LTR_RUN = /(?:[+±−-](?=[\d½])|[A-Za-zΔ\d½])(?:[^\u0590-\u08FF\uFB50-\uFEFC\u2066-\u2069«»\n]*[A-Za-z\d½₀-₉⁰-⁹⁺⁻%×])?/g;
  const isolate = (text, code) => info(code).dir === 'rtl' ? String(text).replace(LTR_RUN, '\u2066$&\u2069') : String(text);

  // Text for a key, with {name} placeholders filled in. Falls back to English, then to the key.
  function text(strings, code, key, vars) {
    const table = strings[code] || {};
    let s = table[key];
    if (s == null) { s = strings[DEFAULT][key]; code = DEFAULT; }
    if (s == null) return key;
    if (vars) for (const k in vars) s = s.split('{' + k + '}').join(vars[k]);
    return isolate(s, code);
  }

  // The same text without the invisible marks, for places that may not support them (the browser tab).
  const plain = (strings, code, key) => text(strings, code, key).replace(/[\u2066\u2069]/g, '');

  // Sets the page language and direction, and fills every data-i18n (text) and data-i18n-label (aria-label).
  function apply(strings, code) {
    const el = document.documentElement;
    el.lang = code;
    el.dir = info(code).dir;
    document.querySelectorAll('[data-i18n]').forEach(n => { n.textContent = text(strings, code, n.getAttribute('data-i18n')); });
    document.querySelectorAll('[data-i18n-label]').forEach(n => { n.setAttribute('aria-label', text(strings, code, n.getAttribute('data-i18n-label'))); });
  }

  // Fills a <select> with the languages that `strings` has, in LANGS order.
  function menu(select, strings, code) {
    select.textContent = '';
    LANGS.forEach(l => { if (strings[l.code]) select.appendChild(new Option(l.name, l.code)); });
    select.value = code;
  }

  const api = { LANGS, DEFAULT, KEY, info, saved, save, isolate, text, plain, apply, menu };
  root.OfflineI18n = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
