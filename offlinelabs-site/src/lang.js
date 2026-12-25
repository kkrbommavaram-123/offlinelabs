// The build puts shared/i18n.js in front of this file. Every page of the site loads it in its head.
// A page comes in the language of its address, with its words in it. Only when another language is wanted does it need /words.js,
// which has all texts in all languages. That happens in two cases: the reader has chosen a language before and opens an address
// without one, or the service worker answers for "/fr/read/" with the page that it keeps for every language.
(function () {
  var root = document.documentElement, codes = {};
  if (root.getAttribute('data-path') === null) return;   // Kiwix: the page loads the words itself
  window.OfflineI18n.LANGS.forEach(function (l) { codes[l.code] = true; });
  // Written into the page, so that the words are there before anything is shown
  if (window.OfflineI18n.saved(codes) !== root.lang) document.write('<script src="/words.js"><\/script>');
})();
