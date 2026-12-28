// The buttons "Read aloud" and "Stop" of a reading page. The part that is being read is marked.
(function () {
  const Voice = window.OfflineVoice, root = document.documentElement;
  const start = document.querySelector('[data-aloud]'), stop = document.querySelector('[data-hush]');
  let turn = 0, now = null;
  const mark = el => { if (now) now.classList.remove('now'); now = el; if (el) el.classList.add('now'); };
  function hush() { turn++; Voice.stop(); mark(null); show(); }
  function show() { const can = Voice.canSay(root.lang), on = !!now; start.hidden = !can || on; stop.hidden = !on; }
  function aloud() {
    // Everything that can be seen: closed answers and buttons are left out
    const parts = [...document.querySelectorAll('.head h1, .head h1 + p, .read [data-i18n]')].filter(e => e.offsetParent && !e.closest('.btns, .after') && (!e.closest('details:not([open])') || e.tagName === 'SUMMARY'));
    const mine = ++turn, lang = root.lang;
    (function next(i) {
      if (mine !== turn) return;
      if (i === parts.length) { hush(); return; }
      mark(parts[i]); show();
      parts[i].scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      Voice.say(parts[i].textContent.replace(/\u00ad/g, ''), lang, () => next(i + 1));
    })(0);
  }
  start.addEventListener('click', aloud); stop.addEventListener('click', hush);
  new MutationObserver(hush).observe(root, { attributes: true, attributeFilter: ['lang'] });
  window.addEventListener('pagehide', hush);
  Voice.onVoices(show); show();
  let shut = [];
  window.addEventListener('beforeprint', () => { shut = [...document.querySelectorAll('details:not([open])')]; shut.forEach(d => { d.open = true; }); });
  window.addEventListener('afterprint', () => shut.forEach(d => { d.open = false; }));
})();
