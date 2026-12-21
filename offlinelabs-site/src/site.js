// Offline Labs site script: language switch, offline caching, install button.
(function () {
  var KEY = 'titration.lang'; // shared with the lab, so one choice sets both
  var root = document.documentElement;

  function getLang() {
    try { var l = localStorage.getItem(KEY); if (l) return l === 'hi' ? 'hi' : 'en'; } catch (e) {}
    return 'hi';
  }
  function setLang(l) {
    root.setAttribute('data-lang', l);
    root.lang = l;
    var btns = document.querySelectorAll('.lang button');
    for (var i = 0; i < btns.length; i++) btns[i].setAttribute('aria-pressed', btns[i].getAttribute('data-set') === l ? 'true' : 'false');
    var t = document.querySelector('meta[name="title-' + l + '"]');
    if (t) document.title = t.content;
  }
  setLang(getLang());
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.lang button');
    if (!b) return;
    var l = b.getAttribute('data-set');
    try { localStorage.setItem(KEY, l); } catch (err) {}
    setLang(l);
  });

  // Cache the whole site for offline use (only works over https or localhost).
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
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
