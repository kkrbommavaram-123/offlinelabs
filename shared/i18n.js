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
    { code: 'es', name: 'Español', dir: 'ltr' },
    { code: 'fr', name: 'Français', dir: 'ltr' },
    { code: 'pt', name: 'Português', dir: 'ltr' },
    { code: 'sw', name: 'Kiswahili', dir: 'ltr' }
  ];
  const DEFAULT = 'en';
  const KEY = 'titration.lang'; // kept from the first release, so saved choices still work
  const info = code => LANGS.find(l => l.code === code) || LANGS[0];

  // On the website every language has its own address, so that a link opens in one language and a search finds it:
  // "/read/" is English, "/fr/read/" is French. <html data-path="/read/"> holds the address without the language.
  // A file that was passed on, and the pages for Kiwix, have no data-path.
  const address = (code, path) => (code === DEFAULT ? '' : '/' + code) + path;
  const place = () => (typeof document === 'undefined' || !document.documentElement ? null : document.documentElement.getAttribute('data-path'));
  const named = () => { const m = /^\/([a-z]{2})\//.exec(location.pathname); return m && info(m[1]).code === m[1] ? m[1] : ''; };
  function move(code) {   // the address of this page, and its links, follow the language
    const path = place(), other = href => href.replace(/^\/([a-z]{2})(?=\/)/, (whole, c) => (info(c).code === c ? '' : whole));
    if (path !== null) document.querySelectorAll('a[href^="/"]:not([href^="/download/"]):not([data-lang])').forEach(a => a.setAttribute('href', address(code, other(a.getAttribute('href')))));
    if (path && named() !== (code === DEFAULT ? '' : code)) try { history.replaceState(history.state, '', address(code, path) + location.search + location.hash); } catch (e) { /* the old address works too */ }
  }

  // The language of the address, or else the reader's saved choice if `strings` has that language, or else the default.
  // An address is remembered only by a reader who has not chosen yet: one French link must not undo the choice of Hindi.
  function saved(strings) {
    const here = place() !== null && named();
    let code = null;
    try { code = localStorage.getItem(KEY); } catch (e) { /* storage may be blocked */ }
    if (here && strings[here]) { if (!code) keep(here); code = here; }
    if (!code || !strings[code]) code = DEFAULT;
    move(code);
    return code;
  }
  function keep(code) {
    try { localStorage.setItem(KEY, code); } catch (e) { /* storage may be blocked */ }
  }
  function save(code) { keep(code); move(code); }

  // In right-to-left text, "0.05 mL" or "HCl + NaOH" would otherwise be shown in the wrong order.
  // Each run of numbers, units and formulas is wrapped in invisible "left-to-right" marks.
  // Greek letters and signs such as Ω, µ and ° belong to the run, and so does a bracket whose partner is inside it.
  // A sign that touches a number or a letter belongs to it: "−5", "−k", "×¼". So does the "/" at the end of an address.
  // A run never crosses the end of a sentence, or a "|", which parts the lines of a list.
  // A text that has these marks already stays as it is.
  const LTR_RUN = /\u2066[^\u2069]*\u2069|(?:[+±−×-](?=[\d½¼])|[+±−](?=[A-Za-z\u0370-\u03FF])|[(\[√]*°?[A-Za-z\u0370-\u03FFµΩ\d½¼])(?:(?:(?!\. )[^\u0590-\u08FF\uFB50-\uFEFC\u2066-\u2069«»|\n])*[A-Za-z\u0370-\u03FFµΩ°′\d½¼₀-₉ₐ-ₜ⁰-⁹¹²³⁺⁻%×)\]](?:\/(?!\S))?)?/g;
  const ISOLATE = s => '\u2066' + (/^[+±−-]?[\d½][\d.,½]* [^\s=×÷+−]+$/.test(s) ? s.replace(' ', '\u00a0') : s) + '\u2069';   // a number keeps its unit on the same line
  function wrapRun(run, at, whole) {
    if (run[0] === '\u2066') return run;
    let a = 0, b = run.length, depth = 0;
    // Brackets around the whole run belong to the sentence, not to the run.
    if (run[0] === '(' && run[b - 1] === ')' && ![...run].slice(0, -1).some(c => (depth += (c === '(') - (c === ')')) === 0)) { a++; b--; }
    while (/\s×$/.test(run.slice(a, b))) b = a + run.slice(a, b).replace(/\s+×$/, '').length;   // "0.1 ×" before an Arabic word: the sign stands between the two
    const count = c => run.slice(a, b).split(c).length - 1;
    while (run[a] === '(' && count('(') > count(')')) a++;
    while (run[b - 1] === ')' && count(')') > count('(')) b--;
    // The bracket of "(the height on day 8 − the height on day 6) ÷ 2" opens before the run "6) ÷ 2": the run ends there, and "2" is one of its own.
    depth = 0;
    for (let i = a; i < b; i++) {
      depth += (run[i] === '(') - (run[i] === ')');
      if (depth < 0) return wrapRun(run.slice(0, i), at, whole) + ')' + run.slice(i + 1).replace(LTR_RUN, (next, j) => wrapRun(next, at + i + 1 + j, whole));
    }
    const inside = run.slice(a, b);
    // "v = 2 × slope" with an Arabic word in it goes from right to left as a whole, so each part of the run stands alone.
    // A formula without such a word, also after "slope =", stays in one piece.
    const mixed = /(?:[\u0600-\u06FF²³][)»]?|\)) [×÷−+] \(?$/.test(whole.slice(0, at + a)) || /^\)? [×÷−+] \(?[\u0600-\u06FF]/.test(whole.slice(at + b));
    return run.slice(0, a) + (mixed ? parts(inside).map((x, i) => (i % 2 ? x : ISOLATE(x))).join('') : ISOLATE(inside)) + run.slice(b);
  }
  // Cuts a run at its signs, but not inside brackets: "v", " = ", "2"
  function parts(run) {
    const out = ['']; let depth = 0;
    for (let i = 0; i < run.length; i++) {
      depth += (run[i] === '(') - (run[i] === ')');
      if (!depth && /^ [=×÷−+] /.test(run.slice(i, i + 3))) { out.push(run.slice(i, i + 3), ''); i += 2; } else out[out.length - 1] += run[i];
    }
    return out;
  }
  const isolate = (text, code) => info(code).dir === 'rtl' ? String(text).replace(LTR_RUN, wrapRun) : String(text);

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
  const plain = (strings, code, key) => text(strings, code, key).replace(/[\u2066\u2069]/g, '').replace(/\u00a0/g, ' ');

  // Browsers from before about 2023 do not know these marks: an iPhone shows "mL 200", and Chrome turns whole words round in buttons,
  // lists and drawings. There the marks from before 2013 do the same work. On both sides stands a mark with the direction of the text around them.
  const older = (s, rtl) => { const m = rtl ? '\u200F' : '\u200E'; return s.replace(/\u2066/g, m + '\u202A').replace(/\u2069/g, '\u202C' + m); };
  const MARKS = /[\u2066\u2069]/, rtl = e => getComputedStyle(e).direction === 'rtl';
  function knowsMarks() {   // two drawings that must look the same, and "2 mL" in a button in Arabic
    const draw = s => { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 90; c.height = 20; x.fillText(s, 5, 14); return c.toDataURL(); };
    if (draw('\u0627\u0628 \u20662 mL\u2069') !== draw(older('\u0627\u0628 \u20662 mL\u2069'))) return false;
    const b = document.createElement('button'), at = i => { const q = document.createRange(); q.setStart(b.firstChild, i); q.setEnd(b.firstChild, i + 1); return q.getBoundingClientRect().left; };
    b.dir = 'rtl'; b.textContent = '\u20662 mL\u2069'; b.style.cssText = 'position:absolute;top:0;visibility:hidden'; document.body.appendChild(b);
    const ok = at(1) < at(3) && at(3) < at(4); b.remove(); return ok;
  }
  function mend() {
    const P = CanvasRenderingContext2D.prototype;
    ['fillText', 'measureText'].forEach(k => { const f = P[k]; P[k] = function (s, ...more) { return f.call(this, MARKS.test(s) ? older(String(s), rtl(this.canvas)) : s, ...more); }; });
    const fix = n => {
      if (n.nodeType === 3) { if (MARKS.test(n.data) && n.parentNode && !/^(SCRIPT|STYLE)$/.test(n.parentNode.nodeName)) n.data = older(n.data, rtl(n.parentNode)); } else n.childNodes.forEach(fix);
    };
    fix(document.body);
    new MutationObserver(list => list.forEach(m => (m.type === 'characterData' ? fix(m.target) : m.addedNodes.forEach(fix)))).observe(document.body, { childList: true, characterData: true, subtree: true });
  }
  if (typeof document !== 'undefined') {
    const start = () => { if (!knowsMarks()) mend(); };
    if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);   // the website loads this file in its head
  }

  // Sets the page language and direction, and fills every data-i18n (text) and data-i18n-label (aria-label).
  function apply(strings, code) {
    const el = document.documentElement;
    el.lang = code;
    el.dir = info(code).dir;
    document.querySelectorAll('[data-i18n]').forEach(n => { n.textContent = text(strings, code, n.getAttribute('data-i18n')); });
    document.querySelectorAll('[data-i18n-label]').forEach(n => { n.setAttribute('aria-label', text(strings, code, n.getAttribute('data-i18n-label'))); });
  }

  // Fills a <select> with the languages that `strings` has: the chosen one first, the rest in LANGS order.
  // A Mac opens the list with the chosen line level with the button. The button is at the top of the page,
  // so any line above the chosen one would be off the screen.
  function menu(select, strings, code) {
    const fill = chosen => {
      select.textContent = '';
      LANGS.filter(l => strings[l.code]).sort((a, b) => (b.code === chosen) - (a.code === chosen))
        .forEach(l => select.appendChild(new Option(l.name, l.code)));
      select.value = chosen;
    };
    fill(code);
    // Sorted again just before the list opens, not on every change: on Windows and Linux the arrow keys
    // change the language while the list is closed, and a moving list would trap them between two languages.
    const sort = () => { if (select.options[0].value !== select.value) fill(select.value); };
    ['mousedown', 'focus'].forEach(e => select.addEventListener(e, sort));
    select.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') sort(); });
    // After "Back" a browser may put the old choice into the menu again, although the page is in its own language
    if (typeof window !== 'undefined') window.addEventListener('pageshow', () => { select.value = document.documentElement.lang; });
  }

  const api = { LANGS, DEFAULT, KEY, info, address, saved, keep, save, isolate, older, text, plain, apply, menu };
  root.OfflineI18n = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
