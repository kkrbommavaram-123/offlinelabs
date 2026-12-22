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
