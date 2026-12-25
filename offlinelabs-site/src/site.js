// Offline Labs site script: language switch, offline caching, install button.
(function () {
  var I18N = window.OfflineI18n, STR = window.SITE_STRINGS; // from /i18n.js
  var select = document.getElementById('langSelect');

  function show(code) {
    I18N.apply(STR, code);
    document.title = I18N.plain(STR, code, document.documentElement.getAttribute('data-title'));
  }
  var lang = I18N.saved(STR); // the lab uses the same saved choice
  show(lang);
  if (select) {
    I18N.menu(select, STR, lang);
    select.addEventListener('change', function () { I18N.save(select.value); show(select.value); });
  }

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
