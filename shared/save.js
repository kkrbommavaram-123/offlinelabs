// Keeps a practical across a reload, a closed tab or a phone that runs out of memory. Every lab uses this file.
// Once a second, after every tap, and whenever the page is hidden, the practical is copied to two places:
//  - this tab's history entry: survives a reload, belongs to this tab only, and works where storage is blocked
//  - localStorage: survives closing the tab. The next visitor may be another student, so it opens with a notice.
// In a frame, a third copy goes to the sessionStorage around it, for school servers such as Kolibri.
// See "Lab" in the README for what a lab has to provide. The site build refuses a lab that does not use it.
(function (root) {
  const TEXT = {   // notice, carry on, start new
    en: ['A practical saved on this device is open. Carry on with it, or start a new one?', 'Carry on', 'Start new'],
    hi: ['इस डिवाइस पर सहेजा गया प्रयोग खुला है। इसे जारी रखें या नया शुरू करें?', 'जारी रखें', 'नया शुरू करें'],
    te: ['ఈ పరికరంలో సేవ్ చేసిన ప్రయోగం తెరిచి ఉంది. దీన్ని కొనసాగించాలా, కొత్తది మొదలుపెట్టాలా?', 'కొనసాగించండి', 'కొత్తది మొదలుపెట్టండి'],
    ta: ['இந்தச் சாதனத்தில் சேமித்த சோதனை திறந்துள்ளது. இதைத் தொடரவா, புதியதைத் தொடங்கவா?', 'தொடரவும்', 'புதியதைத் தொடங்கவும்'],
    bn: ['এই ডিভাইসে সংরক্ষিত পরীক্ষাটি খোলা আছে। এটি চালিয়ে যাবেন, না নতুন শুরু করবেন?', 'চালিয়ে যান', 'নতুন শুরু করুন'],
    ar: ['التجربة المحفوظة على هذا الجهاز مفتوحة. هل تتابعها أم تبدأ تجربة جديدة؟', 'متابعة', 'تجربة جديدة'],
    es: ['Está abierta una práctica guardada en este dispositivo. ¿Seguir con ella o empezar otra?', 'Seguir', 'Empezar otra'],
    fr: ['Une pratique enregistrée sur cet appareil est ouverte. La continuer ou en commencer une autre ?', 'Continuer', 'Nouvelle pratique'],
    pt: ['Uma prática salva neste aparelho está aberta. Continuar com ela ou começar outra?', 'Continuar', 'Começar outra'],
    sw: ['Jaribio lililohifadhiwa kwenye kifaa hiki limefunguliwa. Uendelee nalo au uanze jipya?', 'Endelea nalo', 'Anza jipya']
  };
  // Half-typed answers and choices, found by type so that a new box in a lab is kept without being listed here
  const FIELDS = '#panelExam input, #panelExam select, input[type="number"], input[type="radio"]';
  const ticks = e => /radio|checkbox/.test(e.type), nameOf = e => e.id || e.name + '=' + e.value;
  const attempt = f => { try { return f(); } catch (e) { return null; } };   // storage may be blocked, full or damaged
  // Kolibri shows a lab in a frame, and its own localStorage and sessionStorage forget everything when nobody is signed in.
  // The frame around the lab has the browser's real one, which lasts as long as the tab.
  const framed = root.top !== root.self;
  const tab = framed ? attempt(() => root.parent.sessionStorage) || attempt(() => root.sessionStorage) : null;

  // Which copy to open. `mine` is this tab's copy, `kept` the one in localStorage, `link` the practical a link asked for.
  function choose(mine, kept, link) {
    // The newer copy counts if it is the same experiment, or if this same tab wrote it (`tab` is a mark of its own for each tab).
    const same = () => kept.run === mine.run || (!!mine.tab && kept.tab === mine.tab);
    if (mine) return kept && kept.at > mine.at && same() ? kept : mine;
    const test = kept && kept.work && kept.work.exam.test;   // a test is never put aside for a link to another practical
    return kept && (kept.begun || test) && (!link || link === kept.id || test) ? kept : null;
  }

  /* lab.name, lab.v     name of the lab, and a number to raise when the shape of its saved work changes
     lab.link            id of the practical in the address, or null; lab.explore: the address asks for Explore Mode
     lab.pack()          { exam, ... } as plain data, or null before the first practical; exam has id, run and maxStep
     lab.open(work, on)  puts that data back and draws it; `on` says whether to show Practical Mode
     lab.again()         starts a new experiment
     Returns true if a saved practical was opened. */
  function start(lab) {
    const KEY = 'offlinelabs.' + lab.name;
    // Discover (shared/discover.js) keeps its puzzles in this tab's history entry too. It sets `side` to a function that gives them.
    api.kept = attempt(() => JSON.parse(history.state).side);
    const valid = s => attempt(() => { const d = JSON.parse(s); return d && d.v === lab.v ? d : null; });
    const kept = valid(attempt(() => localStorage.getItem(KEY))) || (tab && valid(attempt(() => tab.getItem(KEY))));
    // A very quick reload can lose the last copy in the history entry, but it is still the same tab.
    const again = document.wasDiscarded || attempt(() => performance.getEntriesByType('navigation')[0].type === 'reload');
    const mine = valid(attempt(() => history.state)) || (again ? kept : null);
    const d = choose(mine, kept, lab.link);
    const own = (mine && mine.tab) || Math.random();
    let last = '', bar = null;

    function fill(only) {
      document.querySelectorAll(FIELDS).forEach(e => {
        const v = d.fields[nameOf(e)];
        if (v == null || !e.matches(only)) return;
        if (ticks(e)) e.checked = v; else e.value = v;
      });
    }
    function save() {
      const work = lab.pack(), side = api.side && api.side();
      if (!work) {   // only Discover has been used
        const s = side && JSON.stringify({ side });
        if (s && s !== last) { last = s; attempt(() => history.replaceState(s, '')); }
        return;
      }
      const { id, run, maxStep } = work.exam, fields = {};
      if (bar && run !== d.run) { bar.remove(); bar = null; }
      document.querySelectorAll(FIELDS).forEach(e => { fields[nameOf(e)] = ticks(e) ? e.checked : e.value; });
      const now = { v: lab.v, tab: own, id, run, begun: maxStep > 0, mode: document.body.dataset.mode, fields, work, side };
      const s = JSON.stringify(now);
      if (s === last) return;
      last = s; now.at = Date.now();
      const out = JSON.stringify(now);
      // Older Safari takes only 100 changes of the history entry in 30 seconds. After more, this copy is out of date, so try again a second later.
      if (!attempt(() => { history.replaceState(out, ''); return true; })) last = '';
      attempt(() => localStorage.setItem(KEY, out));
      if (tab) attempt(() => tab.setItem(KEY, out));
    }
    function notice() {
      const [text, go, fresh] = ['p', 'button', 'button'].map(n => document.createElement(n));
      const write = () => { [text, go, fresh].forEach((e, i) => { e.textContent = (TEXT[document.documentElement.lang] || TEXT.en)[i]; }); };
      const close = () => { bar.remove(); bar = null; };
      bar = document.createElement('div'); bar.className = 'kept'; bar.id = 'kept';
      go.className = 'btn btn-primary'; fresh.className = 'btn';
      go.onclick = close; fresh.onclick = () => { close(); lab.again(); };
      bar.append(text, go, fresh); write();
      new MutationObserver(write).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
      document.querySelector('main').before(bar);
    }

    if (d) {
      try {
        fill('input');   // before drawing, for text worked out from what was typed
        lab.open(d.work, mine ? d.mode === 'exam' : !lab.explore && (!!lab.link || d.mode === 'exam'));
        fill('select');   // and after it, because drawing fills the lists
      } catch (e) {   // a save this version cannot open must not lock the student out: drop it and start clean
        console.error(e);
        attempt(() => history.replaceState(null, '')); attempt(() => localStorage.removeItem(KEY)); if (tab) attempt(() => tab.removeItem(KEY));
        if (!attempt(() => history.state) && !attempt(() => localStorage.getItem(KEY)) && !(tab && attempt(() => tab.getItem(KEY)))) { location.reload(); return true; }
        throw e;
      }
      if (!mine) notice();
    }
    setInterval(() => { if (!document.hidden) save(); }, 1000);
    // Straight after every tap too: what is written while the page is closing can get lost on a busy phone.
    ['click', 'change'].forEach(n => document.addEventListener(n, () => setTimeout(save)));
    document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
    window.addEventListener('pagehide', save);
    return !!d;
  }

  const api = { TEXT, choose, start, side: null, kept: null };
  root.OfflineSave = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
