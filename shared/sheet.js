// The printable lab sheet and the viva questions of a practical. Every lab with exam practicals uses this file and sheet.css.
// After the student submits an answer, a button opens the sheet: one page with blanks for the name, the aim, the
// apparatus, the student's own readings and graph, the result, precautions and five questions for the viva. The page then
// prints it, or saves it as a PDF. See "Printable sheet" in the README for what a lab has to provide.
(function (root) {
  const QUESTIONS = 5;
  const PAGE = 965;        // the height in px that fits on both A4 and Letter paper, with the margins set in sheet.css
  const SIZES = [15.5, 15, 14.5, 14, 13.5, 13, 12.5, 12, 11.5, 11, 10.5, 10, 9.5];   // letter sizes in px, tried until the sheet fits on one page

  const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter(k => k != null && k !== '')); return e; };
  let say = key => key;   // the text function of the lab
  const word = key => say('sheet.' + key);   // the words of the sheet itself, from shared/sheet.json

  /* lab.t(key)    the lab's own text function. It is asked for app.<id>, care.<id> (parts split by "|"), and
                   viva.<id>.<n>.q and .a, with n from 0 to 4
     lab.data()    the finished practical, as text in the student's language:
                   { id, title, aim, notes, tables, graphs, calc, results }
       notes       lines above the tables, such as a diameter that was read once
       tables      [{ name, heads, rows }]
       graphs      pictures of the student's graphs (canvas.toDataURL()), in the order of the tables; may be empty. A graph without a table of its own has no caption
       calc        lines with the formulas;  results  one line for each answer: [[name, value], [name, value], ...]
       apparatus, care   only when they do not come from app.<id> and care.<id>
     Returns show(id): call it whenever the page is drawn, with the id of a practical that has been submitted, or null. */
  function start(lab) {
    const after = document.getElementById('afterSubmit'), open = el('button', 'btn'), viva = el('section', 'viva hidden');
    let shown = null;
    say = lab.t;
    open.id = 'btnSheet'; viva.id = 'viva'; open.type = 'button';
    after.append(open); after.after(viva);
    const ask = id => Array.from({ length: QUESTIONS }, (_, n) => ['q', 'a'].map(x => lab.t(`viva.${id}.${n}.${x}`)));

    function show(id) {
      const what = id && id + ' ' + document.documentElement.lang;
      if (what === shown) return;   // drawn again without a change: leave open answers open
      shown = what; viva.textContent = '';
      viva.classList.toggle('hidden', !id);
      if (!id) return;
      open.textContent = word('open');
      viva.append(el('h3', '', word('viva')), el('p', 'note', word('hint')), ...ask(id).map(([q, a]) => el('details', '', el('summary', '', q), el('p', '', a))));
    }

    function paper(d, answers) {
      const part = (key, ...kids) => el('section', 'part-' + key, el('h2', '', word(key)), ...kids);
      const lines = list => (list || []).filter(Boolean).map(s => el('p', '', s));
      const blank = key => el('span', 'blank', word(key) + ':');
      const table = T => el('table', '', ...(T.name ? [el('caption', '', T.name)] : []),
        el('thead', '', el('tr', '', ...T.heads.map(h => el('th', '', h)))),
        el('tbody', '', ...T.rows.map(r => el('tr', '', ...r.map(c => el('td', /^[\d.+−–-]/.test(c) ? 'num' : '', String(c)))))));
      const obs = part('readings', ...lines(d.notes), el('div', 'tables', ...d.tables.map(table)));
      const picture = (src, n) => {
        const img = el('img'); img.alt = ''; img.src = src;
        return el('figure', '', d.graphs.length > 1 && d.tables[n] && d.tables[n].name ? el('figcaption', '', d.tables[n].name) : null, img);
      };
      const graph = d.graphs.length ? part('graph', ...d.graphs.map(picture)) : null;
      return el('article', 'lab-sheet',
        el('header', '', el('h1', '', d.title), el('span', 'from', 'offlinelabs.org')),
        el('div', 'who', ...['name', 'class', 'roll', 'date'].map(blank)),
        part('aim', el('p', '', d.aim)),
        part('apparatus', el('p', '', d.apparatus || lab.t('app.' + d.id))),
        graph && d.graphs.length < 2 ? el('div', 'pair', obs, graph) : obs,
        d.graphs.length > 1 ? graph : null,
        d.calc.length ? part('calc', ...lines(d.calc)) : null,   // tests on foods and flames have nothing to work out
        part('result', ...d.results.map(line => el('dl', '', ...line.map(([k, v]) => el('div', '', el('dt', '', k), el('dd', '', v)))))),
        part('care', el('ol', '', ...(d.care || lab.t('care.' + d.id)).split('|').map(s => el('li', '', s.trim())))),
        part('viva', el('ol', 'ask', ...ask(d.id).map(([q, a]) => el('li', '', q, answers ? el('p', 'answer', a) : null)))),
        el('div', 'who end', blank('marks'), blank('sign')));
    }
    function openSheet() {
      const d = lab.data(), page = window.scrollY, title = document.title;
      const box = el('div'), bar = el('div', 'sheet-bar'), hold = el('div', 'sheet-hold'), print = el('button', 'btn btn-primary', word('print')), shut = el('button', 'btn', word('close')), tick = el('input');
      tick.type = 'checkbox'; box.id = 'sheet';
      // The largest letters with which everything fits on one page
      const shrink = () => {
        const p = hold.firstChild;
        p.style.zoom = 1;
        const edge = 2 * parseFloat(getComputedStyle(p).paddingTop);   // white space around the page, on the screen only
        for (const size of SIZES) { p.style.fontSize = size + 'px'; if (p.offsetHeight - edge <= PAGE) break; }
        fit();
      };
      const draw = () => {
        hold.replaceChildren(paper(d, tick.checked)); shrink();
        hold.querySelectorAll('img').forEach(i => { i.onload = shrink; });   // only now is the height of the graph known
      };
      const fit = () => { const p = hold.firstChild; p.style.zoom = 1; p.style.zoom = Math.min(1, hold.clientWidth / p.offsetWidth); };   // on a phone the whole page is shown, smaller
      const close = () => {
        box.remove(); document.body.classList.remove('sheet-open'); document.title = title;
        window.removeEventListener('resize', fit); document.removeEventListener('keydown', key);
        window.scrollTo(0, page); open.focus({ preventScroll: true });
      };
      const key = e => { if (e.key === 'Escape') close(); };
      print.onclick = () => window.print(); shut.onclick = close; tick.onchange = draw;
      bar.append(print, shut, el('label', 'toggle-item', tick, word('answers')));
      box.append(bar, hold);
      document.body.append(box); document.body.classList.add('sheet-open');
      document.title = d.title.replace(/[\u2066\u2069]/g, '');   // the name of the PDF
      window.addEventListener('resize', fit); document.addEventListener('keydown', key);
      draw(); window.scrollTo(0, 0); print.focus({ preventScroll: true });
    }
    open.addEventListener('click', openSheet);
    return show;
  }

  // The text a practical needs in the lab's strings.json, for the tests of the labs.
  const keys = id => ['app.' + id, 'care.' + id].concat(...Array.from({ length: QUESTIONS }, (_, i) => ['viva.' + id + '.' + i + '.q', 'viva.' + id + '.' + i + '.a']));

  const api = { QUESTIONS, keys, word, start };
  root.OfflineSheet = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
