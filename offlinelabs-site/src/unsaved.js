// The page that the service worker shows without internet for an address that is not saved on this device.
// It names the lab, and lists the labs that are saved. The build writes LABS (address: text key) in front of this file,
// and page.js with the texts behind it. page.js reads the language from the address, as on every page.
(function () {
  const asked = location.pathname.replace(/([^/])$/, (last, c) => (/\.\w+$/.test(location.pathname) ? c : c + '/'));
  const other = /^\/([a-z]{2})(\/.*)$/.exec(asked), known = other && window.OfflineI18n.LANGS.some(l => l.code === other[1]);
  const path = known ? other[2] : asked, at = id => document.getElementById(id);
  document.documentElement.setAttribute('data-path', path);
  document.addEventListener('DOMContentLoaded', async () => {
    const code = document.documentElement.lang, say = (key, vars) => window.OfflineI18n.text(window.SITE_STRINGS, code, key, vars), name = p => say(LABS[p]);
    if (LABS[path]) {
      at('what').textContent = say('off.lab', { lab: window.SITE_STRINGS[code][LABS[path]] }); at('how').textContent = say('off.howLab');
      document.title = at('what').textContent.replace(/[\u2066\u2069]/g, '');
    }
    at('again').addEventListener('click', () => location.reload());
    window.addEventListener('online', () => location.reload());
    const saved = {};
    try {
      for (const store of await caches.keys()) for (const r of await (await caches.open(store)).keys()) saved[new URL(r.url).pathname] = true;
    } catch (e) { /* then the list stays empty */ }
    const labs = Object.keys(LABS).filter(p => saved[p]), add = p => { const a = document.createElement('a'); a.className = 'btn'; a.href = window.OfflineI18n.address(code, p); a.textContent = name(p); at('labs').appendChild(a); };
    labs.forEach(add);
    // The home button of a lab, and the installed app, lead to the home page: then the saved labs are what the reader wants to see
    if (path === '/' && labs.length) { at('what').textContent = document.title = say('off.list'); document.querySelector('#list h2').hidden = true; }
    at(labs.length ? 'list' : 'none').hidden = false;
    at('home').hidden = !saved['/'];
  });
})();
