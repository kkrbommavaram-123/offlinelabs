// Saves pages on this device for use without internet. Every page and every lab of the site loads this file.
// The build puts src/keep.js in front of it and fills in WORDS. What it does, in this order:
//  1. saves the page that is open, with everything it needs, and says so on a lab when the service worker has checked it
//  2. moves what was saved before December 2026 to the new store, without loading it again
//  3. if the reader wants all labs ("Save all labs" on the home page): saves what is missing, and goes on after a lost connection
//  4. once a day, renews the saved pages that have changed, one by one. An old copy goes only when the new one has arrived.
(function () {
  const WORDS = @WORDS@;
  const K = OfflineKeep, root = document.documentElement, me = document.currentScript;
  const path = root.getAttribute('data-path'), names = me && me.getAttribute('data-names') && JSON.parse(me.getAttribute('data-names'));
  if (!/^https?:$/.test(location.protocol) || window.isSecureContext === false) return;   // a file, or a server from which browsers save nothing
  const DAY = 24 * 3600 * 1000, wait = ms => new Promise(done => setTimeout(done, ms));
  const trouble = kind => Object.assign(new Error(kind), { kind });   // 'lost' (it tries again), 'full', 'cannot', 'none'
  const asKind = e => (e.kind ? e : trouble(e.name === 'QuotaExceededError' ? 'full' : 'lost'));

  // ---- What the reader sees ----

  // Numbers and names in Latin letters inside Arabic (shared/i18n.js, which every page and lab has)
  const ordered = text => (window.OfflineI18n ? window.OfflineI18n.isolate(text, root.lang) : text);

  // The message on a lab. It names the lab, so that nobody thinks that every lab is saved. A tap takes it away.
  let box = null, shown = '', hide = 0;
  function tell(what, seconds) {
    if (!names || shown === what) return;
    if (!box) {
      box = document.createElement('div'); box.id = 'offlineSaved'; box.setAttribute('role', 'status');
      box.style.cssText = 'position:fixed;left:0;right:0;margin:0 auto;width:-moz-fit-content;width:fit-content;max-width:92vw;max-width:min(92vw,560px);box-sizing:border-box;z-index:60;' +
        'background:#fff;color:#10282f;border:2px solid #0d5c6b;border-radius:12px;padding:9px 16px;font-size:15px;line-height:1.4;font-weight:600;text-align:center;box-shadow:0 4px 14px rgba(0,0,0,.3);cursor:pointer';
      const css = document.createElement('style'); css.textContent = '#offlineSaved[hidden]{display:none}@media print{#offlineSaved{display:none}}'; document.head.appendChild(css);
      box.addEventListener('click', () => { box.hidden = true; });
      document.body.appendChild(box);
      new MutationObserver(write).observe(root, { attributes: true, attributeFilter: ['lang'] });   // another language in the menu of the lab
      window.addEventListener('resize', write);
    }
    shown = what; box.hidden = false; write();
    clearTimeout(hide); if (seconds) hide = setTimeout(() => { box.hidden = true; }, seconds * 1000);
  }
  function write() {
    const code = WORDS[root.lang] ? root.lang : 'en';
    // Below the bar of the lab, and below the question whether to carry on with a saved practical (shared/save.js)
    const under = ['.topbar', '#kept'].map(s => document.querySelector(s)).map(e => (e ? e.getBoundingClientRect().bottom : 0));
    box.style.top = Math.max(0, Math.max.apply(null, under)) + 8 + 'px';
    box.setAttribute('data-now', shown);
    box.textContent = (shown === 'saved' ? '✓ ' : '') + ordered(WORDS[code][shown].split('{lab}').join(names[code] || names.en));
  }

  // "Save all labs" on the home page. The texts stand in the page, in its language. state: none, going, lost, full, done
  const panel = document.getElementById('saveAll'); let latest = null;
  function show(state, done, list) {
    if (!panel || !list) return;
    latest = { state, done, list };
    const size = Math.ceil(list.size / 1e6), part = state === 'done' ? size : Math.min(size - 1, Math.floor(done / 1e6));
    panel.hidden = false; panel.setAttribute('data-now', state);
    panel.querySelectorAll('[data-save]').forEach(e => {
      if (!e.hasAttribute('data-text')) e.setAttribute('data-text', e.textContent.replace(/[\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, ''));   // the marks for Arabic come again below
      e.textContent = ordered(e.getAttribute('data-text').replace(/ MB/g, '\u00a0MB').replace('{size}', size).replace('{space}', Math.ceil(list.space / 1e6)).replace('{done}', part).replace('{count}', list.count));
      e.hidden = e.getAttribute('data-save').split(' ').indexOf(state) < 0;
    });
    const bar = panel.querySelector('progress'); bar.hidden = state === 'none' || state === 'done'; bar.max = list.size; bar.value = done;
  }

  // ---- Loading and saving ----

  let stop = null;   // ends the downloads that run now
  // A file from the site itself, whole. A connection that brings nothing for half a minute counts as lost.
  async function load(file) {
    const mine = new AbortController(), end = () => mine.abort(), all = stop.signal; let quiet = 0;
    const alive = () => { clearTimeout(quiet); quiet = setTimeout(end, 30000); };
    if (all.aborted) throw trouble('lost');
    all.addEventListener('abort', end);
    try {
      alive();
      const res = await fetch(file, { cache: 'no-cache', headers: { 'x-save': '1' }, signal: mine.signal });
      if (!res.ok || res.redirected) throw trouble('lost');
      if (!res.body || !res.body.getReader) return { data: await res.arrayBuffer(), headers: res.headers };
      const reader = res.body.getReader(), parts = []; let size = 0, at = 0;
      for (;;) { alive(); const { done, value } = await reader.read(); if (done) break; parts.push(value); size += value.length; }
      const data = new Uint8Array(size); parts.forEach(p => { data.set(p, at); at += p.length; });
      return { data: data.buffer, headers: res.headers };
    } catch (e) { throw trouble('lost'); } finally { clearTimeout(quiet); all.removeEventListener('abort', end); }
  }
  const words = data => new TextDecoder().decode(data);
  async function save(file) {
    const { data, headers } = await load(file);
    // Is it that page, up to its end? A school network can answer with a page of its own.
    if (file.endsWith('/')) { const text = words(data); if (text.indexOf(` data-path="${file}"`) < 0 || !/<\/html>\s*$/.test(text)) throw trouble('lost'); }
    return K.keep(file, data, headers);
  }
  // All files of the site: { size, space, count, sets, files: { '/pendulum/': [fingerprint, bytes to load, which of the sets it needs] } }
  async function getList() {
    try { const text = words((await load('/files.json')).data), list = JSON.parse(text); await K.note('/-files', text).catch(() => {}); return { list, fresh: true }; } catch (e) {
      const text = await K.noted('/-files'); return { list: text && JSON.parse(text), fresh: false };
    }
  }

  // A question to the service worker. The one from before December 2026 does not answer, and is replaced after a moment.
  const ask = (worker, question, ms) => new Promise(done => {
    const line = new MessageChannel(); setTimeout(done, ms, null);
    line.port1.onmessage = e => done(e.data); worker.postMessage(question, [line.port2]);
  });
  async function getWorker() {
    try { if (!await navigator.serviceWorker.register('/sw.js')) throw trouble('none'); } catch (e) {   // none: the browser of a test, which has been told not to save
      if (e.kind) throw e; if (/Security|NotSupported|InvalidState/.test(e.name)) throw trouble('cannot');
    }
    for (const end = Date.now() + 40000; Date.now() < end && !stop.signal.aborted; await wait(300)) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (!reg) break;   // it could not be loaded
      if (reg.active && await ask(reg.active, { saved: [] }, 2000)) return reg.active;
    }
    throw trouble('lost');
  }
  // It looks into its store as it does for a page, and says whether these files would open without internet
  const sound = async (worker, files) => { const a = await ask(worker, { saved: files }, 20000); return !!a && a.ok; };

  // ---- The work ----

  let safe = false, fresher = false;   // this page is saved; it was saved in this visit
  async function go() {
    const over = stop.signal;   // this round has ended: a download failed, the reader tapped "Stop", or the connection came back
    const have = await K.list().catch(() => { throw trouble('cannot'); });
    if (path && !have[path]) fresher = true;
    if (fresher && names) { const slow = setTimeout(() => { if (!safe) tell('saving'); }, 700); over.addEventListener('abort', () => clearTimeout(slow)); }
    const worker = await getWorker(), { list, fresh } = await getList(), files = list ? list.files : {};
    const needs = p => (files[p] ? list.sets[files[p][2]] : []), coming = {};
    const current = f => !files[f] || (have[f] || []).indexOf(files[f][0]) >= 0;
    const bring = async f => { if (!current(f)) await (coming[f] = coming[f] || save(f).then(mark => { have[f] = [mark]; files[f][0] = mark; })); };
    const bringPage = async p => { for (const f of needs(p)) await bring(f); await bring(p); };   // the page last: it never stands beside older parts

    // 1. This page. Without internet an older copy of it is as good.
    if (path && !files[path] && !fresh) throw trouble('lost');
    if (files[path]) {
      const mine = needs(path).concat(path), renew = () => bringPage(path).catch(e => { bad = asKind(e); }); let bad = null;
      const good = async () => mine.every(f => have[f]) && sound(worker, mine);
      for (const f of mine) if (!have[f]) { const old = await K.findEarlier(f); if (old && old.ok) have[f] = [await K.keep(f, await old.arrayBuffer(), old.headers)]; }
      if (fresh) await renew();
      let ok = await good();
      if (!ok && fresh && !bad) { mine.forEach(f => { delete have[f]; delete coming[f]; }); await renew(); ok = await good(); }   // a damaged copy: once more from the site
      if (!ok) throw bad || trouble('lost');
      safe = true; if (fresh) tell('saved', fresher ? 8 : 4);   // shorter for a lab that was saved before
      else if (box) box.hidden = true;
    }

    // 2. From the stores of the earlier service worker. Each held the whole site, so its reader keeps the whole site.
    for (const name of await K.earlier()) {
      const before = await caches.open(name), all = await before.keys();
      if (all.length && await K.noted('/-all') === null) await K.note('/-all', '1');
      for (const r of all) {
        const p = new URL(r.url).pathname, hit = !have[p] && !/^\/(download\/|files\.json$|sw\.js$)/.test(p) && await before.match(r);
        if (hit && hit.ok) have[p] = [await K.keep(p, await hit.arrayBuffer(), hit.headers)];
        await before.delete(r);
      }
      await caches.delete(name);
    }

    // 3. All labs, if the reader wants them
    if (!list) return;
    if (over.aborted) throw trouble('lost');
    const wanted = await K.noted('/-all') !== null, every = Object.keys(files), missing = every.filter(f => !have[f]);
    const state = () => { if (over.aborted) return; const left = every.filter(f => !have[f]); show(!wanted ? 'none' : left.length ? 'going' : 'done', list.size - left.reduce((sum, f) => sum + files[f][1], 0), list); };
    const several = async todo => {   // three at a time
      const next = async () => { while (todo.length && !over.aborted) { await bringPage(todo.shift()); state(); } };
      await Promise.all([next(), next(), next()]);
    };
    state();
    if (wanted && missing.length) { if (!fresh) throw trouble('lost'); await several(missing); }

    // 4. New copies of the other saved pages, once a day, and not for a reader who saves data
    const line = navigator.connection, last = +await K.noted('/-checked') || 0;
    if (!fresh || Math.abs(Date.now() - last) < DAY || (line && line.saveData)) return;
    await several(every.filter(f => have[f] && !current(f)));
    await K.note('/-checked', String(Date.now()));
  }

  let busy = false, again = false, tries = 0, timer = 0;
  async function work() {
    if (busy) { again = true; stop.abort(); return; }
    busy = true; again = false; clearTimeout(timer); stop = new AbortController();
    let bad = null;
    try { await go(); tries = 0; } catch (e) { bad = asKind(e).kind; }
    stop.abort(); busy = false;
    if (again) { work(); return; }
    if (!bad || bad === 'none') return;
    if (!safe) tell(bad, 20);
    if (latest && latest.state !== 'none' && latest.state !== 'done') show(bad === 'full' ? 'full' : 'lost', latest.done, latest.list);
    if (bad === 'lost') timer = setTimeout(work, Math.min(60, 5 * Math.pow(2, tries++)) * 1000);
  }

  // ---- Start ----

  if (!('serviceWorker' in navigator && window.caches && window.AbortController && window.crypto && crypto.subtle)) { tell('cannot', 20); return; }
  if (panel) panel.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    const on = b.hasAttribute('data-start');
    if (on && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});   // asks the browser not to clear them away
    try { await K.note('/-all', on ? '1' : null); } catch (err) { show('full', latest.done, latest.list); return; }   // no room for the note itself
    tries = 0; work();
  });
  window.addEventListener('online', () => { tries = 0; work(); });
  if (document.readyState === 'complete') work(); else window.addEventListener('load', work);
})();
