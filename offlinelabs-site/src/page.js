// Offline Labs site script: language switch, offline caching, install button.
(function () {
  // On the site a page comes in the language of its address, and choosing another language opens the page at its other address.
  // Then STR is missing, unless this is the English page that the service worker keeps for all languages (see lang.js).
  // A page in a file of its own, and the pages for Kiwix, carry all languages and change in place.
  var I18N = window.OfflineI18n, STR = window.SITE_STRINGS, root = document.documentElement; // from /lang.js and /words.js
  var select = document.getElementById('langSelect'), path = root.getAttribute('data-path');

  function show(code) {
    I18N.apply(STR, code);
    document.title = I18N.plain(STR, code, root.getAttribute('data-title'));
  }
  var lang = STR ? I18N.saved(STR) : root.lang; // the lab uses the same saved choice
  if (STR) show(lang);
  document.querySelectorAll('a[data-lang]').forEach(function (a) {   // the saved copy of a page was written in English
    if (a.getAttribute('data-lang') === lang) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
  });
  if (select) {
    var codes = {};
    I18N.LANGS.forEach(function (l) { codes[l.code] = true; });
    I18N.menu(select, STR || codes, lang);
    select.addEventListener('change', function () {
      if (path === null) { I18N.save(select.value); show(select.value); return; }
      I18N.keep(select.value);
      location.href = I18N.address(select.value, path || '/') + location.hash;
    });
  }
  // The links to the other languages at the foot of a page: the choice counts, or the saved one would win again.
  // The other two events are for a link that is opened in a new tab.
  ['click', 'auxclick', 'contextmenu'].forEach(function (kind) {
    document.addEventListener(kind, function (e) {
      var a = e.target.closest && e.target.closest('a[data-lang]');
      if (a) I18N.keep(a.getAttribute('data-lang'));
    });
  });

  // Cache the whole site for offline use (only works over https or localhost).
  // The Kiwix copy has no manifest and no sw.js.
  if (document.querySelector('link[rel="manifest"]') && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('/sw.js').catch(function () {}); });
  }

  // Printing, and messages to copy or send (the first lesson for teachers)
  function message(id) { return document.getElementById(id).textContent.replace(/[\u200E\u200F\u202A-\u202C\u2066\u2069]/g, ''); }
  function told(ok) {
    var said = document.querySelectorAll('#copied span');
    said[0].hidden = !ok; said[1].hidden = ok;
  }
  function copyByHand(text) {
    var area = document.createElement('textarea'), ok = false;
    area.value = text; document.body.appendChild(area); area.select();
    try { ok = document.execCommand('copy'); } catch (e) { /* the reader is told to copy it by hand */ }
    area.remove(); told(ok);
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-print], [data-copy], [data-share]');
    if (!b) return;
    if (b.hasAttribute('data-print')) { window.print(); return; }
    if (b.hasAttribute('data-share')) { navigator.share({ text: message(b.getAttribute('data-share')) }).catch(function () {}); return; }
    var text = message(b.getAttribute('data-copy'));
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { told(true); }, function () { copyByHand(text); });
    else copyByHand(text);
  });
  if (navigator.share) document.querySelectorAll('[data-share]').forEach(function (b) { b.hidden = false; });

  // "Install app" button, shown only where the browser offers it (Chrome on Android, desktop Chrome/Edge).
  var deferred = null;
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferred = e;
    var btns = document.querySelectorAll('[data-install]');
    for (var i = 0; i < btns.length; i++) btns[i].hidden = false;
  });
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-install]');
    if (!b || !deferred) return;
    deferred.prompt();
    deferred.userChoice.then(function () {
      deferred = null;
      var btns = document.querySelectorAll('[data-install]');
      for (var i = 0; i < btns.length; i++) btns[i].hidden = true;
    });
  });
})();
