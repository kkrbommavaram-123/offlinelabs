/* The teacher's side of test mode: makes a code for a practical, and reads the results files that students give back.
   Codes and files come from shared/testcode.js. Nothing leaves this device: results are kept in the browser's own database. */
(function () {
  const C = window.OfflineTestCode, I18N = window.OfflineI18n, packed = id => JSON.parse(document.getElementById(id).textContent);
  const STR = window.OfflinePack.unpack(packed('i18n')), LABS = JSON.parse(window.OfflinePack.expand(packed('labs')));
  const dom = {};
  document.querySelectorAll('[id]').forEach(e => { dom[e.id] = e; });
  let lang = I18N.saved(STR);
  const t = (key, vars) => I18N.text(STR, lang, key, vars);
  const has = key => STR.en[key] != null;
  const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter(k => k != null)); return e; };
  const button = (id, key, click, cls = 'btn') => { const b = el('button', cls, t(key)); b.type = 'button'; b.id = id; b.onclick = click; return b; };
  const attempt = f => { try { return f(); } catch (e) { return null; } };
  const bdi = s => el('bdi', '', s);
  function toast(key) { dom.toast.textContent = t(key); dom.toast.classList.add('show'); clearTimeout(toast.timer); toast.timer = setTimeout(() => dom.toast.classList.remove('show'), 3400); }

  // ---------- 1 Set a test ----------
  const KEY = 'offlinelabs.teacher', dice = n => Math.floor(Math.random() * n);
  const task = () => LABS[now.lab].practicals[now.id];
  const random = () => {
    const taken = [], free = n => { let v; do v = dice(n); while (task().differ && taken.includes(v)); taken.push(v); return v; };
    now.picks = task().set.map(f => free(C.count(f))); now.rest = dice(1024);
  };
  let now = attempt(() => JSON.parse(localStorage.getItem(KEY)));   // the last test, so that a reload does not change the code on the board
  if (!attempt(() => task().set.length === now.picks.length && task().set.every((f, i) => now.picks[i] >= 0 && now.picks[i] < C.count(f)) && now.rest >= 0 && now.rest < 1024)) { now = { lab: 'titration', id: 'oxalic' }; random(); }
  const code = () => C.encode(task(), now.picks, now.rest);
  const shown = (f, i) => { const v = C.valueAt(f, i); return f.names ? (has(f.names[i]) ? t(f.names[i]) : I18N.isolate(f.names[i], lang)) : I18N.isolate((f.list ? String(v) : v.toFixed((String(f.step).split('.')[1] || '').length)) + (f.unit ? ' ' + f.unit : ''), lang); };
  const label = f => (has(f.label) ? t(f.label) : I18N.isolate(f.label, lang));
  function message() {
    const L = LABS[now.lab], c = code();
    return [t(task().name), t('tch.lab') + ': ' + t(L.name), t('tch.code') + ': ' + C.pretty(c), 'https://offlinelabs.org' + I18N.address(lang, L.url) + '#test-' + c, t('tch.how', { a: t(L.mode), b: t('tst.have') })].join('\n').replace(/[\u2066\u2069]/g, '');
  }
  function renderCode() {
    dom.code.textContent = C.pretty(code()); dom.message.textContent = message();
    attempt(() => localStorage.setItem(KEY, JSON.stringify(now)));
  }
  function renderSet() {
    const list = (sel, items, value) => { sel.replaceChildren(...items.map(([v, name]) => new Option(name, v))); sel.value = value; };
    list(dom.selLab, Object.keys(LABS).map(id => [id, t(LABS[id].name)]), now.lab);
    list(dom.selPractical, Object.keys(LABS[now.lab].practicals).map(id => [id, t(LABS[now.lab].practicals[id].name)]), now.id);
    const S = task().set;
    dom.values.replaceChildren(...S.map((f, i) => {
      const id = 'value' + i, name = el('label', 'field-label', el('span', '', label(f))), set = v => { now.picks[i] = Math.max(0, Math.min(C.count(f) - 1, Number(v))); };
      name.htmlFor = id;
      if (f.list && f.list.length < 80) {
        const s = el('select', 'input-ctrl'); s.id = id;
        list(s, f.list.map((_, n) => [n, shown(f, n)]), now.picks[i]); s.onchange = () => {
          const twin = task().differ ? now.picks.indexOf(Number(s.value)) : -1;
          if (twin >= 0) { now.picks[twin] = now.picks[i]; dom.values.querySelector('#value' + twin).value = now.picks[twin]; }   // the two change places: no two samples are the same
          set(s.value); renderCode();
        };
        return el('div', 'field', name, s);
      }
      const out = el('output', 'field-val'), r = el('input'); r.type = 'range'; r.id = id; r.min = 0; r.max = C.count(f) - 1;
      const draw = () => { r.value = now.picks[i]; out.textContent = shown(f, now.picks[i]); r.setAttribute('aria-valuetext', out.textContent); };
      const step = (d, sign) => { const b = el('button', 'btn', sign); b.type = 'button'; b.setAttribute('aria-label', sign + ' ' + label(f)); b.onclick = () => { set(now.picks[i] + d); draw(); renderCode(); }; return b; };
      r.oninput = () => { set(r.value); draw(); renderCode(); };
      name.append(out); draw();
      return el('div', 'field', name, el('div', 'value-row', step(-1, '−'), r, step(1, '+')));
    }), ...(S.length ? [] : [el('p', 'note', t('tch.none'))]));
    renderCode();
  }

  // ---------- 2 Results ----------
  // A results file comes from somebody else, so only plain text and pictures of the expected shape are taken from it.
  const text = (x, n = 400) => String(x == null ? '' : x).slice(0, n), lines = (x, n = 40) => (Array.isArray(x) ? x.slice(0, n).map(s => text(s, 1000)) : []);
  function clean(d) {
    if (!d || !C.decode(d.code) || !Array.isArray(d.score)) return null;
    const w = { code: C.tidy(d.code), name: text(d.name, 60), roll: text(d.roll, 60), start: Number(d.start) || 0, end: Number(d.end) || 0, helped: !!d.helped, title: text(d.title), lang: I18N.info(d.lang).code,
      score: d.score.slice(0, 8).map(r => lines(r, 4).concat('', '', '', '').slice(0, 4)), notes: lines(d.notes), calc: lines(d.calc), said: lines(d.said),
      tables: (Array.isArray(d.tables) ? d.tables : []).slice(0, 6).filter(Boolean).map(T => ({ name: text(T.name || ''), heads: lines(T.heads, 12), rows: (Array.isArray(T.rows) ? T.rows : []).slice(0, 200).map(r => lines(r, 12)) })),
      graphs: (Array.isArray(d.graphs) ? d.graphs : []).slice(0, 4).filter(g => /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(g)) };
    w.id = [w.code, text(d.run, 30), w.roll, w.name, w.end].join('|');
    return w;
  }
  let results = [], opened = null, sure = '', told = null, keeps = true;
  const db = new Promise((ok, no) => { const q = indexedDB.open('offlinelabs.teacher', 1); q.onupgradeneeded = () => q.result.createObjectStore('results', { keyPath: 'id' }); q.onsuccess = () => ok(q.result); q.onerror = no; });
  const store = (mode, f) => db.then(d => new Promise((ok, no) => { const x = d.transaction('results', mode), q = f(x.objectStore('results')); x.oncomplete = () => ok(q && q.result); x.onerror = x.onabort = no; }));
  const keep = f => store('readwrite', f).catch(() => { keeps = false; render(); });

  function add(texts) {
    let fresh = 0, again = 0, broken = 0;
    for (const s of texts) {
      const found = C.unseal(s).map(clean);
      if (!found.length && texts.length > 1) broken++;
      for (const w of found) {
        if (!w) broken++;
        else if (results.some(r => r.id === w.id)) again++;
        else { fresh++; results.push(w); keep(s1 => s1.put(w)); }
      }
    }
    told = { fresh, again, broken }; opened = null; render();
  }
  const order = (a, b) => a.localeCompare(b, undefined, { numeric: true });
  const practicalOf = c => { const n = C.decode(c).n; for (const L in LABS) for (const p in LABS[L].practicals) if (LABS[L].practicals[p].n === n) return LABS[L].practicals[p]; return null; };
  const minutes = w => (w.end > w.start && w.start ? String(Math.max(1, Math.round((w.end - w.start) / 60000))) : '');
  const began = w => (w.start ? new Date(w.start).toLocaleString(lang, { dateStyle: 'short', timeStyle: 'short' }) : '');
  function groups() {   // one for each code, the newest first
    const by = {};
    results.forEach(w => { (by[w.code] = by[w.code] || []).push(w); });
    return Object.values(by).map(g => g.sort((a, b) => order(a.roll || a.name, b.roll || b.name) || a.start - b.start)).sort((a, b) => Math.max(...b.map(w => w.end)) - Math.max(...a.map(w => w.end)));
  }
  const nameOf = w => { const p = practicalOf(w.code); return p ? t(p.name) : w.title; };

  function render() {
    const parts = told ? [told.fresh && t('tch.added', { n: told.fresh }), told.again && t('tch.again', { n: told.again }), told.broken && t('tch.broken', { n: told.broken })].filter(Boolean) : [];
    if (told && !parts.length) parts.push(t('tch.nothing'));
    if (!keeps) parts.push(t('tch.notKept'));
    dom.told.textContent = parts.join(' '); dom.told.classList.toggle('good', !!told && keeps && !told.broken && told.fresh + told.again > 0);
    dom.table.replaceChildren(...(results.length ? groups().map(g => {
      const heads = ['sheet.roll', 'sheet.name', 'tch.answer', 'tch.right', 'tch.error', 'tch.began', 'tch.mins', 'tch.help'].map(k => el('th', '', t(k)));
      const body = g.map(w => {
        const column = i => el('td', '', ...w.score.map(r => bdi(r[i] || '–'))), open = el('button', 'open', bdi(w.name || w.roll || '–'));
        open.type = 'button'; open.onclick = () => { opened = w; sure = ''; render(); dom.one.scrollIntoView(); };
        return el('tr', '', el('td', '', bdi(w.roll)), el('td', '', open), column(1), column(2), column(3), el('td', '', bdi(began(w))), el('td', 'num', minutes(w)), el('td', '', w.helped ? t('tch.yes') : ''));
      });
      return el('div', 'group', el('h3', '', nameOf(g[0]) + ' · ', el('bdi', 'num', C.pretty(g[0].code))), el('div', 'scroll', el('table', 'ledger-table', el('thead', '', el('tr', '', ...heads)), el('tbody', '', ...body))));
    }) : [el('p', 'note', t('tch.empty'))]));
    dom.actions.replaceChildren(...(!results.length ? [] : sure === 'all' ? ask('tch.sure', () => { results = []; opened = told = null; keep(s => s.clear()); })
      : [button('btnSheet', 'tch.csv', saveSheet), button('btnPrint', 'tch.print', () => window.print()), button('btnWipe', 'tch.wipe', () => { sure = 'all'; render(); })]));
    renderOne();
  }
  const ask = (question, yes) => [question && el('p', 'told', t(question)), button('btnYes', 'tch.yesDel', () => { sure = ''; yes(); render(); }), button('btnNo', 'tch.back', () => { sure = ''; render(); })].filter(k => k);

  function renderOne() {   // the whole work of one student, in the language in which it was done
    const w = opened;
    dom.one.classList.toggle('hidden', !w); dom.one.replaceChildren();
    if (!w) return;
    const own = el('div', 'step-panel');
    own.lang = w.lang; own.dir = I18N.info(w.lang).dir;
    const say = key => I18N.text(STR, w.lang, key), part = (key, ...kids) => (kids.length ? [el('h3', '', say(key)), ...kids] : []), list = a => (a.length ? [el('ul', '', ...a.map(s => el('li', '', s)))] : []);
    const table = T => el('div', 'scroll', T.name ? el('p', 'flow-label', T.name) : null, el('table', 'ledger-table', el('thead', '', el('tr', '', ...T.heads.map(h => el('th', '', h)))), el('tbody', '', ...T.rows.map(r => el('tr', '', ...r.map(c => el('td', '', bdi(c))))))));
    own.append(...part('sheet.result', ...w.score.map(r => el('p', '', el('strong', '', bdi(r[0]), ': ', bdi(r[1])), ' · ', say('tch.right') + ': ', bdi(r[2]), r[3] ? ' · ' : '', r[3] ? bdi(r[3]) : ''))),
      ...part('tch.said', ...list(w.said)), ...part('sheet.readings', ...w.notes.map(s => el('p', '', s)), ...w.tables.map(table)),
      ...part('sheet.graph', ...w.graphs.map(g => { const i = el('img'); i.alt = ''; i.src = g; return i; })), ...part('sheet.calc', ...w.calc.map(s => el('p', '', s))));
    const head = el('h2', 'card-title', bdi([w.name, w.roll].filter(Boolean).join(' · ') || '–'));
    dom.one.append(el('div', 'card-header', head, button('btnClose', 'sheet.close', () => { opened = null; render(); dom.cardResults.scrollIntoView(); }, 'btn btn-small')),
      el('div', 'card-body', el('p', 'note', nameOf(w) + ' · ', el('bdi', 'num', C.pretty(w.code)), ' · ', bdi(began(w))), own,
        el('div', 'btn-row', ...(sure === 'one' ? ask('', () => { results = results.filter(r => r !== w); opened = null; keep(s => s.delete(w.id)); }) : [button('btnDelete', 'tch.del', () => { sure = 'one'; render(); })]))));
  }

  // A spreadsheet reads a cell that begins with = + - or @ as a formula. Only plain numbers may begin like that.
  function cell(x) {
    let s = String(x).replace(/[\u2066\u2069]/g, '').replace(/^−/, '-');
    if (/^[=+\-@\t\r]/.test(s) && !/^[+-]?[\d.]+ ?%?$/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  }
  function saveSheet() {
    const most = Math.max(...results.map(w => w.score.length)), many = n => (most > 1 ? ' ' + (n + 1) : '');
    const rows = [[t('sheet.roll'), t('sheet.name'), t('tch.prac'), t('tch.code'), ...Array.from({ length: most }, (_, n) => [t('sheet.result') + many(n), t('tch.answer') + many(n), t('tch.right') + many(n), t('tch.error') + many(n)]).flat(), t('tch.began'), t('tch.mins'), t('tch.help')]];
    groups().flat().forEach(w => rows.push([w.roll, w.name, nameOf(w), C.pretty(w.code), ...Array.from({ length: most }, (_, n) => w.score[n] || ['', '', '', '']).flat(), began(w), minutes(w), w.helped ? t('tch.yes') : '']));
    const a = el('a'), url = URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
    a.href = url; a.download = 'offlinelabs-results-' + new Date().toISOString().slice(0, 10) + '.csv'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  // ---------- start ----------
  function applyLanguage() { I18N.apply(STR, lang); document.title = I18N.plain(STR, lang, 'appTitle'); renderSet(); render(); }
  dom.langSelect.onchange = () => { lang = dom.langSelect.value; I18N.save(lang); applyLanguage(); };
  dom.selLab.onchange = () => { now = { lab: dom.selLab.value, id: Object.keys(LABS[dom.selLab.value].practicals)[0] }; random(); renderSet(); };
  dom.selPractical.onchange = () => { now.id = dom.selPractical.value; random(); renderSet(); };
  dom.btnRandom.onclick = () => { random(); renderSet(); };
  dom.btnCopy.onclick = () => {
    const byHand = () => { const a = el('textarea'); a.value = message(); document.body.append(a); a.select(); const ok = attempt(() => document.execCommand('copy')); a.remove(); toast(ok ? 'tch.copied' : 'tch.copyFail'); };
    const c = attempt(() => navigator.clipboard.writeText(message()));
    if (c) c.then(() => toast('tch.copied'), byHand); else byHand();
  };
  if (navigator.share) { dom.btnShare.classList.remove('hidden'); dom.btnShare.onclick = () => navigator.share({ text: message() }).catch(() => {}); }
  const read = f => new Promise(ok => { const q = new FileReader(); q.onload = () => ok(q.result); q.onerror = () => ok(''); q.readAsText(f); });
  dom.files.onchange = () => { Promise.all([...dom.files.files].map(read)).then(add); dom.files.value = ''; };
  dom.btnPaste.onclick = () => { if (dom.pasted.value.trim()) { add([dom.pasted.value]); if (told.fresh + told.again && !told.broken) dom.pasted.value = ''; } };
  if (/^https?:$/.test(location.protocol)) dom.online.classList.remove('hidden');   // the page can be saved as a file
  I18N.menu(dom.langSelect, STR, lang);
  applyLanguage();
  store('readonly', s => s.getAll()).then(all => { const have = results.map(r => r.id); results = all.filter(w => !have.includes(w.id)).concat(results); render(); }, () => { keeps = false; render(); });
})();
