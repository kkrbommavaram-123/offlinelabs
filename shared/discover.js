// Discover: short puzzles for ages 9 to 14, on the same bench as Explore Mode. Every exam-level lab uses this file.
// A puzzle is either something to do on the bench ("make the picture bigger"), or a mystery to test and answer
// ("which lens is the strongest?"). See "Discover puzzles" in the README for what a lab has to provide.
(function (root) {
  const LETTERS = 'ABC';
  const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter(k => k != null)); return e; };
  const button = (cls, text, click) => { const b = el('button', cls, text); b.type = 'button'; b.onclick = click; return b; };
  const attempt = f => { try { return f(); } catch (e) { return null; } };   // storage may be blocked, full or damaged
  const copy = x => JSON.parse(JSON.stringify(x));
  function shuffle(list, rnd = Math.random) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  // The place of the right answer. In a mystery the lab always names the right thing first in `mix`.
  const answerOf = (p, work) => (p.mix ? work.order.indexOf(0) : p.right);
  // Everything a puzzle remembers. order: which thing of `mix` stands at A, B and C
  const begin = (p, rnd) => ({ id: p.id, order: p.mix ? shuffle(p.mix.map((_, i) => i), rnd) : null, at: 0, seen: [], wrong: [], say: '', hint: false, done: false, bench: null });

  /* lab.name       name of the lab, as in OfflineSave.start
     lab.t(k, v)    the lab's text function
     lab.explore()  goes to Explore Mode if the lab is in Practical Mode
     lab.pack()     the bench of Explore Mode as plain data;  lab.open(data) puts it back and draws it
     lab.hide       CSS selectors of what would give answers away or is not needed
     lab.safe       true when the lab has a safety line, d.safe
     lab.puzzles    [{ id, set, hide, vars, ... }]. The text of a puzzle is d.<id>.name, .task, .hint and .why
       to do:       set() lays the bench;  check() returns null when it is solved, or the key of what to say
       mystery:     mix: three things, the right one first;  set(thing, letter) puts one on the bench
                    tested() is true once the thing on the bench has been tested
       question:    ask: number of answers d.<id>.0 ...;  right;  need: what must be tested first;  tested() names what is tested now
     Returns nothing: it listens for a change of language by itself. */
  function start(lab) {
    const KEY = 'offlinelabs.' + lab.name + '.discover', V = 1, t = lab.t, P = lab.puzzles;
    const tabs = document.querySelector('.mode-tabs'), tabExplore = document.getElementById('tabExplore'), main = document.querySelector('main');
    const tab = button('mode-tab', '', () => { if (!on) enter(); });
    tab.id = 'tabDiscover'; tab.setAttribute('aria-pressed', 'false'); tabExplore.after(tab);
    document.body.classList.add('three-modes');
    const goal = el('section', 'card goal'), reply = el('section', 'card reply'), style = el('style');
    goal.id = 'panelDiscover'; reply.id = 'panelAnswer';
    main.prepend(goal); document.querySelector('.side-col').prepend(reply); document.head.append(style);

    const fits = d => (d && d.v === V && Array.isArray(d.solved) ? d : null);
    // This tab's own copy survives a reload even where storage is blocked. The other one survives closing the tab.
    // A very quick reload can lose the last change of the first; then the second is the newer one of the same run.
    const kept = fits(attempt(() => JSON.parse(localStorage.getItem(KEY)))), again = attempt(() => performance.getEntriesByType('navigation')[0].type === 'reload');
    const own = fits(root.OfflineSave.kept), mine = own && kept && kept.run === own.run && kept.at > own.at ? kept : own || (again ? kept : null);
    const from = mine || kept, run = mine ? mine.run : Math.random();
    let on = false, held = null, last = '';
    let data = from ? { v: V, solved: from.solved.filter(id => P.some(p => p.id === id)), works: from.works || {}, now: P.some(p => p.id === from.now) ? from.now : P[0].id } : { v: V, solved: [], works: {}, now: P[0].id };
    const puzzle = () => P.find(p => p.id === data.now), work = () => data.works[data.now];
    const thing = () => puzzle().mix[work().order[work().at]];

    // ---------- the bench ----------
    function lay() { const p = puzzle(); if (p.mix) p.set(thing(), LETTERS[work().at]); else p.set(); }
    function show(fresh) {   // the puzzle data.now, new or as it was left
      const p = puzzle();
      style.textContent = `${[lab.hide, p.hide].filter(Boolean).join().split(/,(?![^(]*\))/).map(x => 'body.discover ' + x.trim()).join()} { display: none !important; }`;   // written out, because old phones skip :is()
      if (fresh || !work()) { data.works[p.id] = begin(p); lay(); }
      else if (!work().bench || attempt(() => { lab.open(copy(work().bench)); return true; }) == null) lay();
      draw(); save();
    }
    function enter() {
      lab.explore();
      held = lab.pack() && copy(lab.pack());
      on = true; document.body.classList.add('discover');
      tabExplore.classList.remove('active'); tabExplore.setAttribute('aria-pressed', 'false');
      tab.classList.add('active'); tab.setAttribute('aria-pressed', 'true');
      show(); toTop();
    }
    function leave() {
      keep(); on = false; document.body.classList.remove('discover');
      tab.classList.remove('active'); tab.setAttribute('aria-pressed', 'false');
      tabExplore.classList.add('active'); tabExplore.setAttribute('aria-pressed', 'true');
      lab.open(held); save();
    }
    const toTop = () => { if (window.innerWidth <= 1020) window.scrollTo(0, 0); };
    // The other two tabs still work as before; Discover only steps aside first.
    tabs.addEventListener('click', e => { const b = e.target.closest('.mode-tab'); if (on && b && b !== tab) leave(); }, true);

    // ---------- keeping the work ----------
    function keep() { if (work()) work().bench = lab.pack(); }
    function save() {
      if (on) keep();
      if (!work()) return;
      const s = JSON.stringify(Object.assign({ on, run }, data));
      if (s === last) return;
      last = s; at = Date.now();
      attempt(() => localStorage.setItem(KEY, JSON.stringify(now())));
    }
    let at = mine ? mine.at : 0;   // when it last changed
    const now = () => Object.assign({ on, run, at }, data);
    root.OfflineSave.side = () => { if (on) keep(); return work() ? now() : undefined; };

    // ---------- answering ----------
    function watch() {   // what has been tested so far
      if (!on || document.hidden) return;
      const w = work(), p = puzzle(), now = p.tested && p.tested(), key = p.mix ? (now ? w.at : null) : now;
      if (key != null && key !== false && !w.seen.includes(key)) { w.seen.push(key); draw(); }
    }
    const all = () => { const p = puzzle(), n = work().seen.length; return !p.tested || n >= (p.mix ? p.mix.length : p.need); };
    function solve() { const w = work(); w.done = true; w.say = ''; if (!data.solved.includes(w.id)) data.solved.push(w.id); }
    function check() { const w = work(), say = puzzle().check(); if (say) w.say = say; else solve(); answered(); }
    function pick(i) {
      const w = work(); watch();
      if (!all()) w.say = 'dis.first';
      else if (i === answerOf(puzzle(), w)) solve();
      else { w.say = 'dis.wrong'; if (!w.wrong.includes(i)) w.wrong.push(i); }
      answered();
    }
    function answered() { draw(); save(); const f = reply.querySelector('.told'); if (f && f.scrollIntoView) f.scrollIntoView({ block: 'nearest' }); }

    // ---------- the two cards ----------
    function draw() {
      if (!on) return;
      const p = puzzle(), w = work(), n = P.indexOf(p), say = (k, v) => t(k, v), vars = p.vars ? p.vars() : undefined, d = k => say('d.' + p.id + '.' + k, vars);
      const list = el('div', 'puzzles', ...P.map((q, i) => {
        const won = data.solved.includes(q.id), b = button('puzzle' + (q === p ? ' active' : '') + (won ? ' won' : ''), won ? '✓' : String(i + 1), () => { if (q !== puzzle()) { keep(); data.now = q.id; show(); } });
        b.setAttribute('aria-label', t('dis.of', { n: i + 1, m: P.length }) + ': ' + t('d.' + q.id + '.name') + (won ? ' ✓' : '')); b.setAttribute('aria-pressed', q === p); b.dataset.puzzle = q.id;
        return b;
      }));
      goal.replaceChildren(el('div', 'goal-top', el('h2', '', d('name')), list), el('p', 'task', d('task')));
      if (p.mix) goal.append(el('div', 'things', el('span', 'flow-label', t('dis.bench')), ...p.mix.map((_, i) => {
        const seen = w.seen.includes(i), b = button('thing' + (i === w.at ? ' active' : ''), LETTERS[i] + (seen ? ' ✓' : ''), () => { watch(); if (i !== w.at) { w.at = i; w.say = ''; lay(); draw(); save(); } });
        b.setAttribute('aria-pressed', i === w.at); b.setAttribute('aria-label', LETTERS[i] + (seen ? ', ' + t('dis.tried') : '')); b.dataset.thing = i;
        return b;
      })));

      const kids = [];
      if (!w.done) {
        if (p.check) { const b = button('btn btn-primary', t('dis.check'), check); b.id = 'btnPuzzle'; kids.push(b); }
        else kids.push(el('div', 'answers-row' + (p.mix ? '' : ' long'), el('span', 'flow-label', t('dis.answer')), ...Array.from({ length: p.mix ? p.mix.length : p.ask }, (_, i) => { const b = button('btn', p.mix ? LETTERS[i] : d(String(i)), () => pick(i)); b.dataset.answer = i; b.disabled = w.wrong.includes(i); return b; })));
      }
      const told = el('div', 'told');
      told.setAttribute('role', 'status');
      if (w.done) {
        const more = P.slice(n + 1).concat(P.slice(0, n)).find(q => !data.solved.includes(q.id));
        told.append(el('strong', '', t('dis.right')), el('p', '', d('why')));
        if (!more) told.append(el('p', '', t('dis.all')));
        told.classList.add('good');
        if (more) { const b = button('btn btn-primary', t('dis.next'), () => { data.now = more.id; show(); toTop(); }); b.id = 'btnNextPuzzle'; kids.push(b); }
      } else if (w.say) told.append(el('p', '', t(w.say, vars)));
      kids.unshift(told);
      if (!w.done && w.hint) kids.push(el('p', 'exam-banner', d('hint')));
      const row = el('div', 'btn-row');
      if (!w.done && !w.hint) row.append(button('btn', t('dis.hint'), () => { w.hint = true; draw(); save(); }));
      row.append(button('btn', t('dis.again'), () => { show(true); toTop(); }));
      row.lastChild.id = 'btnPuzzleAgain'; kids.push(row);
      if (lab.safe) kids.push(el('p', 'note', t('d.safe')));
      reply.replaceChildren(el('div', 'card-body step-panel', ...kids));
    }
    const name = () => { tab.textContent = t('dis.tab'); draw(); };
    new MutationObserver(name).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    name();
    setInterval(watch, 300);
    setInterval(() => { if (on && !document.hidden) save(); }, 1000);
    ['click', 'change'].forEach(n => document.addEventListener(n, () => { if (on) setTimeout(() => { if (on) save(); }); }));
    window.addEventListener('pagehide', save);

    // Open Discover again after a reload, or when the address asks for it (#discover or #discover-<puzzle>)
    const link = /^#discover(?:-(\w+))?$/.exec(location.hash);
    if (mine ? mine.on : link) { if (!mine && P.some(p => p.id === link[1])) data.now = link[1]; enter(); }
  }

  const api = { start, begin, answerOf, shuffle };
  root.OfflineDiscover = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
