/* Heat transfer and latent heat: ten benches, the clock, the graph and Practical Mode. It follows forces-lab/src/app.js.
   Physics comes from TransferKernel, set-ups and marking from TransferPracticals, pictures from TransferDraw.
   All text comes from the JSON block with id "i18n". */
(function () {
  const K = window.TransferKernel, E = window.TransferPracticals, D = window.TransferDraw;
  const STR = window.OfflinePack.unpack(JSON.parse(document.getElementById('i18n').textContent));
  const I18N = window.OfflineI18n, P = E.PRACTICALS;
  const dom = {};
  document.querySelectorAll('[id]').forEach(e => { dom[e.id] = e; });

  const state = { lang: I18N.saved(STR), mode: 'explore', set: null, exploreSet: null, exam: null, ledger: [] };

  // ---------- text ----------
  const t = (key, vars) => I18N.text(STR, state.lang, key, vars).replace(/(\d) (?=(?:mm|cm|kg|kJ|g|s|A|V|W|°C|%)(?![A-Za-z]))/g, '$1\u00a0')   // a number stays on one line with its unit
    .replace(/\u2066[^\u2066\u2069]{1,28}\u2069/g, f => f.replace(/ /g, '\u00a0'))   // and so does a formula inside Arabic: broken in two, it reads in the wrong order
    .replace(/°\u2066C/g, '\u2066°C');   // "(°C)": the sign belongs to its letter, or Arabic shows C°
  const showSheet = window.OfflineSheet.start({ t: (key, vars) => t(key, vars), data: () => sheetData() });
  const showTest = window.OfflineTest.start({   // a teacher's test (shared/testmode.js)
    name: 'transfer', practicals: /*@UNKNOWNS@*/, t: (key, vars) => t(key, vars), exam: () => state.exam, data: () => sheetData(), notes: () => analyse().notes,
    make: (id, rnd) => P[id].make(rnd), begin: (id, h) => { newExam(id, h); everything(); }
  });
  const iso = s => I18N.isolate(s, state.lang);
  const tie = s => String(s).replace(/(\d|g) (?=[°A-Za-zΩ%])/g, '$1\u00a0');   // a number stays on one line with its unit
  const ltr = s => (I18N.info(state.lang).dir === 'rtl' && s ? '\u2066' + tie(s) + '\u2069' : tie(s));   // a whole formula, kept left to right inside Arabic
  function toast(msg) {
    dom.toast.textContent = msg; dom.toast.classList.add('show');
    clearTimeout(toast.timer); toast.timer = setTimeout(() => dom.toast.classList.remove('show'), 3400);
  }
  function el(tag, props, ...kids) { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k != null)); return e; }
  const sig = (x, n = 3) => String(Number(Number(x).toPrecision(n)));
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), tenth = x => Math.round(x * 10) / 10;
  const minus = s => String(s).replace('-', '−');
  const show = (e, on) => e.classList.toggle('hidden', !on);

  // ---------- what is allowed now ----------
  const exam = () => state.mode === 'exam';
  const prac = () => P[state.exam.id];
  const open = () => !exam() || state.exam.step === 2;                             // the bench can be used
  const kind = () => state.set.kind;

  // ---------- the clock ----------
  // One button starts a run. A run with an end stops by itself; the others are stopped by the student. Nothing moves while the page is not looked at.
  const running = () => state.set.phase === 'running', FREE_RUN = ['cans', 'loop', 'level'];
  function go() {
    const s = state.set;
    if (s.kind === 'dew') { if (running()) s.phase = 'paused'; else { s.way = 'cool'; s.phase = 'running'; } }
    else if (running()) { if (!FREE_RUN.includes(s.kind)) return; s.phase = 'paused'; }
    else if (s.phase === 'stopped') { again(); return; } else s.phase = 'running';
    renderMotion(); wake();
  }
  function warmUp() { Object.assign(state.set, { way: 'warm', phase: 'running' }); renderMotion(); wake(); }
  function again() { Object.assign(state.set, { time: 0, phase: 'ready', T: state.set.room, way: null, mist: false, turn: null, seen: false }); renderMotion(); wake(); }
  // Turning the cube or looking at another rod starts nothing again: all rods stand in the same hot water.
  function change(f) { const s = state.set, was = s.rod + s.face; f(s); if (was === s.rod + s.face) again(); renderControls(); renderExplore(); drawPlot(); wake(); }
  function step(dt) {
    const s = state.set;
    if (s.kind === 'dew') { const was = s.mist; K.cool(s, dt); if (was !== s.mist) renderTell(); if (s.T <= K.COLDEST || s.way === 'warm' && s.T >= s.room) { s.phase = 'paused'; renderMotion(); } return; }
    const end = K.limit(s); s.time += dt * K.pace(s); if (s.time >= end) { s.time = end; s.phase = 'stopped'; renderMotion(); } else if (s.kind === 'loop') renderTell();
  }

  // ---------- painting ----------
  let scene = D.TALL, k = 1, dpr = 1, asked = false, last = 0, roomFor = null;
  const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const bgCtx = dom.benchRoom.getContext('2d'), ctx = dom.benchCanvas.getContext('2d'), plotCtx = dom.plotCanvas.getContext('2d');
  function resize() {
    const W = dom.bench.clientWidth;
    if (!W) return;
    scene = W >= 560 ? D.WIDE : D.TALL;
    dom.bench.classList.toggle('wide', scene === D.WIDE);
    k = W / scene.w; dpr = Math.min(navigator.deviceMemory <= 2 ? 1.5 : 2, window.devicePixelRatio || 1);
    [dom.benchCanvas, dom.benchRoom].forEach(c => { c.width = Math.round(W * dpr); c.height = Math.round(scene.h * k * dpr); });
    [bgCtx, ctx].forEach(c => c.setTransform(dpr * k, 0, 0, dpr * k, 0, 0));
    roomFor = null; wake(); drawPlot();
  }
  function wake() { if (!asked) { asked = true; last = performance.now(); requestAnimationFrame(tick); } }
  const look = { mist: 0 };   // how much mist the eye sees; it comes and goes within a moment
  function tick(now) {
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)), s = state.set, to = s.mist ? 1 : 0; last = now;
    if (running()) step(dt);
    look.mist = calm || Math.abs(to - look.mist) < 0.03 ? to : look.mist + (to - look.mist) * (1 - Math.exp(-9 * dt)); paint(now / 1000);
    if (running() || look.mist !== to) requestAnimationFrame(tick); else asked = false;
  }
  function paint(time) {
    const g = scene;
    if (roomFor !== g) { roomFor = g; D.room(bgCtx, g); }
    ctx.clearRect(0, 0, g.w, g.h); D.draw(ctx, g, state.set, look, calm ? 0 : time);
    if (!exam()) updateReadouts();
  }
  const READ = { heater: ['outPower', 'outHeat', 'outTemp'], ice: ['outMelted', 'outTaken', 'outTemp'], steam: ['outTurned', 'outGiven', 'outTemp'], dew: ['outTemp', 'outDew', 'outDamp'], rods: ['outK', 'outWax'], face: ['outShare', 'outSignal'], cans: ['outBlack', 'outOther'], loop: ['outTurns', 'outOnce'], strip: ['outTemp', 'outBend'], level: ['outGlass', 'outInside', 'outChange'] };
  function updateReadouts() {
    const s = state.set, C = x => x.toFixed(1) + ' °C', J = x => (x / 1000).toFixed(1) + ' kJ', mm = x => D.minus((Math.abs(x) < 0.05 ? 0 : x).toFixed(1)) + ' mm';
    const v = {
      heater: () => [K.power(s).toFixed(1) + ' W', J(K.power(s) * s.time), C(K.heated(s))], ice: () => [K.melted(s).toFixed(1) + ' g', J(K.melted(s) * (K.ICE + K.WATER * K.iced(s))), C(K.iced(s))], steam: () => [K.blown(s).toFixed(1) + ' g', J(K.blown(s) * (K.STEAM + K.WATER * (100 - K.steamed(s)))), C(K.steamed(s))],
      dew: () => [C(s.T), C(K.dewOf(s)), s.rh + ' %'], rods: () => [K.conducts(s) + ' W/(m °C)', K.wax(s).toFixed(1) + ' cm'], face: () => [Math.round(100 * K.emits(s)) + ' %', K.signal(s).toFixed(2) + ' mV'], cans: () => [C(K.sunned(s, 'black')), C(K.sunned(s))],
      loop: () => [Math.abs(K.turns(s)).toFixed(1), K.way(s) ? Math.round(K.once(s)) + ' s' : '–'], strip: () => [C(K.stripTemp(s)), mm(K.bend(s))], level: () => [C(K.wall(s)), C(K.inside(s)), mm(K.level(s) - K.FLASK.start)]
    }[s.kind]();
    dom.readouts.querySelectorAll('output').forEach((o, n) => { const q = tie(v[n] == null ? '' : v[n]); if (o.textContent !== q) o.textContent = q; });
  }

  // ---------- controls under the bench ----------
  const label = (id, v) => ({ elec: [v, 'min'], joule: [v, 'A'], ice: [v, 'g'], steam: [v, 'g'], rods: [v === 'X' ? 'X' : '', v === 'X' ? '' : t('o.' + v)], face: [v, ltr('°C')] }[id]);
  const choice = (big, small, on, f) => { const x = el('button', { className: 'bob-btn' + (on ? ' active' : ''), onclick: f }, big === '' ? null : el('b', { className: 'num', textContent: big }), small); x.setAttribute('aria-pressed', on); return x; };
  const row = (key, list) => dom.live.append(el('div', {}, el('span', { className: 'flow-label', textContent: t(key) }), el('div', { className: 'bobs' }, ...list)));
  function renderControls() {
    const s = state.set, id = exam() && state.exam.id; dom.live.textContent = '';
    if (open() && id && prac().field) row('do.' + id, prac().list.map(v => { const [big, small] = label(id, v); return choice(big, small, s[prac().field] === v, () => change(q => { q[prac().field] = v; })); }));
    if (open() && id === 'face') row('do.turn', ['black', 'X'].map(v => choice('', t('f.' + v), s.face === v, () => change(q => { q.face = v; }))));
    show(dom.hint, open()); dom.hint.textContent = t('hint.' + s.kind); show(dom.real, open()); dom.real.textContent = t('real.' + s.kind);
    show(dom.entry, exam() && state.exam.step === 2); show(dom.readouts, !exam()); show(dom.btnRecord, !exam());
    renderMotion();
  }
  // In words, for everybody who cannot see the mist or the dye well
  function renderTell() {
    const s = state.set, on = open() && ['dew', 'loop'].includes(s.kind); show(dom.tell, on); if (!on) return;
    const words = t(s.kind === 'dew' ? (s.mist ? 'isMist' : 'isClear') : s.phase === 'ready' || !K.way(s) ? 'isStill' : K.way(s) > 0 ? 'isRound' : 'isBack'); if (dom.tell.textContent !== words) dom.tell.textContent = words;
  }
  function renderMotion() {
    renderTell(); const s = state.set, on = open() && s.kind !== 'face', free = s.kind === 'dew' || FREE_RUN.includes(s.kind); show(dom.motion, on); if (!on) return;
    dom.btnGo.textContent = t(running() && free ? 'btnStop' : s.phase === 'stopped' ? 'btnAgain' : s.phase === 'paused' && s.kind !== 'dew' ? 'btnGoOn' : 'go.' + s.kind); dom.btnGo.disabled = running() && !free;
    show(dom.btnAlt, s.kind === 'dew' && !running() && s.T < s.room); show(dom.btnReset, s.phase === 'paused' && s.kind !== 'dew');
  }

  // ---------- tables shared by both modes ----------
  const TABLE = {   // what each row is about, the names of the values read, the worked-out columns
    elec: { about: 't (min)', read: ['colTemp'], short: ['T (°C)'], more: ['m × (T − T₀)', 'Q (kJ)'], work: q => [q.x.toFixed(2), q.y.toFixed(1)] },
    joule: { about: 'I (A)', read: ['colTemp'], short: ['T (°C)'], more: ['I² (A²)', 'P (W)'], work: q => [q.x.toFixed(2), q.y.toFixed(1)] },
    ice: { about: 'm (g)', read: ['colLow'], short: ['T (°C)'], more: ['Q (kJ)'], work: q => [q.y.toFixed(2)] },
    steam: { about: 'm (g)', read: ['colHigh'], short: ['T (°C)'], more: ['Q (kJ)'], work: q => [q.y.toFixed(2)] },
    dew: { about: 'colMist', name: o => t('mist.' + o.x), read: ['colCan'], short: ['T (°C)'], more: [] },
    rods: { about: 'colRod', name: o => (o.x === 'X' ? 'X' : t('o.' + o.x)), read: ['colWax'], short: ['x (cm)'], more: ['l² (cm²)', 'k (W/(m °C))'], work: q => [q.x.toFixed(1), q.y == null ? '?' : String(q.y)] },
    face: { about: 'T (°C)', read: ['colBlack', 'colX'], short: ['A (mV)', 'B (mV)'], more: ['E₁ (mV)', 'E₂ (mV)'], work: q => [q.x.toFixed(2), q.y.toFixed(2)] }
  };
  function table(id) {
    const T = TABLE[id], p = P[id];
    return { read: T.read.map(k => t(k)), heads: [T.about.startsWith('col') ? t(T.about) : ltr(T.about), ...[...T.short, ...T.more].map(ltr)], row: o => [String(T.name ? T.name(o) : o.x), ...o.r.map(String), ...(T.work ? T.work(p.point(o, state.exam.h)).map(minus) : [])] };
  }
  const cells = list => { const tr = el('tr'); list.forEach(c => tr.append(el('td', { className: /^[\d.–−?]/.test(c) ? 'num' : '', textContent: c }))); return tr; };
  function message(text, span) { const td = el('td', { colSpan: span, textContent: text }); td.style.textAlign = 'center'; td.style.color = 'var(--muted)'; return el('tr', {}, td); }
  function fillTable(head, body, heads, rows, newestFirst) {
    head.textContent = ''; body.textContent = '';
    head.append(el('tr', {}, ...['#', ...heads].map(h => el('th', { textContent: h }))));
    if (!rows.length) { body.append(message(t('noReadings'), heads.length + 1)); return; }
    rows.forEach((r, i) => body[newestFirst ? 'prepend' : 'append'](cells([i + 1, ...r])));
  }

  // ---------- explore panel ----------
  // The graph of free work: what goes along, what goes up, and the names of both
  const FREE = {
    heater: { x: s => K.power(s) * s.time / 1000, y: s => K.heated(s) - s.room, names: ['Q (kJ)', 'T − T₀ (°C)'], size: [30, 40], digits: [1, 1] }, ice: { x: s => s.add, y: K.iced, names: ['m (g)', 'T (°C)'], size: [60, 50], digits: [0, 1] }, steam: { x: s => s.add, y: K.steamed, names: ['m (g)', 'T (°C)'], size: [12, 60], digits: [0, 1] },
    dew: { x: s => s.rh, y: s => s.T, names: ['RH (%)', 'T (°C)'], size: [100, 30], digits: [0, 1] }, rods: { x: s => K.conducts(s), y: s => K.wax(s), names: ['k (W/(m °C))', 'l (cm)'], size: [450, 25], digits: [1, 1] }, face: { x: s => s.hot, y: s => K.signal(s), names: ['T (°C)', 'E (mV)'], size: [100, 10], digits: [0, 2] },
    cans: { x: s => s.time / 60, y: s => K.sunned(s), names: ['t (min)', 'T (°C)'], size: [10, 40], digits: [1, 1] }, loop: { x: s => s.watts, y: s => K.once(s), names: ['P (W)', 't (s)'], size: [50, 70], digits: [0, 0] }, strip: { x: s => K.stripTemp(s), y: K.bend, names: ['T (°C)', 's (mm)'], size: [150, 40], low: -10, digits: [0, 1] }, level: { x: s => s.time, y: s => K.level(s), names: ['t (s)', 'h (mm)'], size: [300, 140], digits: [0, 1] }
  };
  function renderExplore() {
    const s = state.exploreSet;
    dom.partProps.textContent = '';
    if (!s) return;
    const choose = (id, key, list, now, f) => {
      const q = el('select', { className: 'input-ctrl', id });
      list.forEach(([v, name]) => q.append(new Option(/^[\d.]/.test(name) ? ltr(name) : name, v))); q.value = now; q.onchange = () => f(q.value);
      dom.partProps.append(el('div', { className: 'field', id: id + 'Box' }, el('label', { className: 'field-label', htmlFor: id, textContent: t(key) }), q));
    };
    const words = (id, key, pre, list, field) => choose(id, key, list.map(v => [v, t(pre + v)]), s[field], v => change(q => { q[field] = v; })), numbers = (id, key, list, unit, field) => choose(id, key, list.map(v => [v, v + ' ' + unit]), s[field], v => change(q => { q[field] = Number(v); }));
    choose('selKind', 'propKind', Object.keys(READ).map(v => [v, t('kind.' + v)]), s.kind, v => change(q => Object.assign(q, E.bench({ kind: v }))));
    if (s.kind === 'heater') { choose('selSample', 'propSample', Object.keys(K.SAMPLES).map(v => [v, t('o.' + v)]), s.sample, v => change(q => { q.sample = v; if (!E.masses(v).includes(q.mass)) q.mass = E.masses(v)[0]; })); numbers('selMass', 'propMass', E.masses(s.sample), 'g', 'mass'); numbers('selAmps', 'propAmps', E.AMPS, 'A', 'I'); numbers('selMin', 'propMin', E.MINUTES, 'min', 'min'); }
    if (s.kind === 'ice') { numbers('selWarm', 'propWarm', [30, 40, 50], '°C', 'warm'); numbers('selIce', 'propIce', E.ICES, 'g', 'add'); }
    if (s.kind === 'steam') { numbers('selWarm', 'propWarm', [10, 20, 30], '°C', 'warm'); numbers('selSteam', 'propSteam', E.STEAMS, 'g', 'add'); }
    if (s.kind === 'dew') { numbers('selRoom', 'propRoom', [20, 25, 30], '°C', 'room'); numbers('selDamp', 'propDamp', [40, 60, 80], '%', 'rh'); }
    if (s.kind === 'rods') words('selRod', 'propRod', 'o.', Object.keys(K.RODS), 'rod');
    if (s.kind === 'face') { words('selFace', 'propFace', 'f.', Object.keys(K.FACES), 'face'); numbers('selHot', 'propHot', E.HOTS, '°C', 'hot'); }
    if (s.kind === 'cans') words('selCan', 'propCan', 'f.', ['white', 'shiny'], 'can');
    if (s.kind === 'loop') { words('selAt', 'propAt', 'at.', ['left', 'right', 'top'], 'at'); numbers('selWatts', 'propWatts', [10, 20, 40], 'W', 'watts'); }
    if (s.kind === 'strip') { choose('selPair', 'propPair', Object.entries(K.PAIRS).map(([v, q]) => [v, q.map(m => t('o.' + m)).join(' + ')]), s.pair, v => change(q => { q.pair = v; })); numbers('selTemp', 'propTemp', [0, 50, 80, 110, 140], '°C', 'temp'); }
    if (s.kind === 'level') words('selLiquid', 'propLiquid', 'o.', ['water', 'glycerol'], 'liquid');
    dom.readouts.replaceChildren(...READ[s.kind].map(q => el('div', {}, el('span', { textContent: t(q) }), el('output', {})))); if (!exam()) updateReadouts();
    const rows = state.ledger.filter(q => q.kind === s.kind), F = FREE[s.kind];
    show(dom.panelLedger, !exam()); fillTable(dom.ledgerHead, dom.ledgerBody, F.names.map(ltr), rows.map(q => [q.x.toFixed(F.digits[0]), minus(q.y.toFixed(F.digits[1]))]), true);
  }
  function record() {
    const s = state.set, F = FREE[s.kind], no = E.unready(s) || (s.kind === 'loop' && !K.way(s) ? 'isStill' : null); if (no) { toast(t(no)); return; }
    state.ledger.push({ kind: s.kind, x: F.x(s), y: F.y(s) }); if (s.kind === 'dew') s.turn = null; renderExplore(); drawPlot(); toast(t('toastRecorded'));
  }

  // ---------- Practical Mode ----------
  function newExam(id, given) {
    const h = given || P[id].make(Math.random);
    state.exam = { id, run: Math.random(), h, step: 0, maxStep: 0, pred: null, checked: null, helped: false, passed: false, finished: false, rows: [], line: null, answers: {}, result: null };
    state.set = P[id].setup(h);
    [dom.in0, dom.in1, dom.inCheck, dom.inGuess].forEach(e => { e.value = ''; });
    document.querySelectorAll('input[name=pred]').forEach(r => { r.checked = false; });
  }
  const enough = () => !E.missing(state.exam.id, state.exam.rows);
  // The furthest step open now. Taking readings back out closes the graph and the marking again.
  function setLimit() { const e = state.exam; e.maxStep = e.finished && enough() ? 4 : e.passed ? 2 : 1; }
  const toTop = () => { if (window.innerWidth <= 1020) window.scrollTo(0, 0); };
  function goStep(n) {
    const e = state.exam;
    if (n > e.maxStep) return;
    if (n !== 2 && running()) { if (state.set.kind === 'dew') state.set.phase = 'paused'; else again(); }
    e.step = n;
    if (n >= 3 && !e.line) e.line = startLine();
    everything(); toTop();
  }
  function lock() {
    const e = state.exam, r = document.querySelector('input[name=pred]:checked'), g = parseFloat(dom.inGuess.value);
    if (!r || !(g > 0)) { toast(t('toastPredict')); return; }
    e.pred = { pick: Number(r.value), guess: g };
    e.maxStep = 1; goStep(1);
  }
  function checkSetup() {
    const e = state.exam; e.checked = E.check(e.id, e.h, parseFloat(dom.inCheck.value)) || 'ok';
    renderCheck(); if (e.checked !== 'ok') return;
    e.passed = true; setLimit(); goStep(2); toast(t('toastReady'));
  }
  function renderCheck() { const c = state.exam.checked; dom.checkMsg.textContent = c && c !== 'ok' ? t(c) : ''; }
  function helpSetup() {
    const e = state.exam;
    dom.inCheck.value = String(E.setupValue(e.id, e.h));
    e.helped = true; e.checked = null; renderCheck(); toast(t('toastAuto'));
  }
  function logRow() {
    const e = state.exam, s = state.set, p = prac(), T = TABLE[e.id], r = [dom.in0, dom.in1].slice(0, T.read.length).map(i => parseFloat(i.value)), x = p.field ? s[p.field] : s.turn;
    const no = E.unready(s); if (no) { toast(t(no)); return; }
    if (!r.every(v => v > 0)) { toast(t('toastNeed')); return; }
    if (p.field && e.rows.some(o => o.x === x)) { toast(t('toastSame')); return; }
    e.rows.push({ x, r, truth: E.truth(e.id, s) });
    e.line = null; e.result = null; setLimit(); dom.in0.value = dom.in1.value = ''; if (s.kind === 'dew') s.turn = null; else if (!['rods', 'face'].includes(s.kind)) again();
    everything(); toast(t('toastRow', { n: e.rows.length }));
  }
  function undo() { const e = state.exam; e.rows.pop(); e.line = null; e.result = null; setLimit(); everything(); }
  function toPlot() {
    const no = E.missing(state.exam.id, state.exam.rows);
    if (no) { toast(t(no)); return; }
    state.exam.finished = true; setLimit(); goStep(3);
  }

  // ---------- graph ----------
  const curved = () => prac().graph === 'curve', points = () => (prac().point ? E.points(state.exam.id, state.exam.rows, state.exam.h) : []);
  function graph() {
    if (exam()) return { pts: points(), a: prac().range(state.exam.rows, state.exam.h) };
    const F = FREE[kind()], all = state.ledger.filter(q => q.kind === kind());
    return { pts: all, a: { x0: 0, x: Math.max(F.size[0], ...all.map(q => q.x * 1.1)), y0: F.low || 0, y: Math.max(F.size[1], ...all.map(q => q.y * 1.1)), xl: F.names[0], yl: F.names[1] } };
  }
  const startLine = () => E.start(state.exam.id, graph().a);
  function plotBox(a) {
    const W = dom.plotCanvas.clientWidth, H = dom.plotCanvas.clientHeight, pad = { l: 52, r: 14, t: 12, b: 46 }, w = W - pad.l - pad.r, h = H - pad.t - pad.b;
    return { a, W, H, pad, w, h, X: v => pad.l + (v - a.x0) / (a.x - a.x0) * w, Y: v => pad.t + h - (v - a.y0) / (a.y - a.y0) * h, toX: q => a.x0 + (q - pad.l) / w * (a.x - a.x0), toY: q => a.y0 + (pad.t + h - q) / h * (a.y - a.y0) };
  }
  const box = () => plotBox(graph().a);
  function pitch(range) { const p = Math.pow(10, Math.floor(Math.log10(range / 4))); return [1, 2, 5, 10].map(m => m * p).find(v => range / v <= 7); }
  const TEAL = '#0d5c6b', PINK = '#c4126a';
  function drawPlot() {
    const c = plotCtx, W = dom.plotCanvas.clientWidth, H = dom.plotCanvas.clientHeight;
    if (!W || !state.set) return;
    const cw = Math.round(W * dpr), ch = Math.round(H * dpr);
    if (dom.plotCanvas.width !== cw || dom.plotCanvas.height !== ch) { dom.plotCanvas.width = cw; dom.plotCanvas.height = ch; }
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
    const { pts, a } = graph(), b = plotBox(a), { pad } = b, right = pad.l + b.w, foot = pad.t + b.h;
    c.fillStyle = '#fbfefd'; c.fillRect(pad.l, pad.t, b.w, b.h);
    const sx = pitch(a.x - a.x0), sy = pitch(a.y - a.y0), each = (lo, hi, s, f) => { for (let q = Math.ceil(lo / s - 1e-6); q * s <= hi + s * 1e-6; q++) f(Number((q * s).toPrecision(8))); };
    const grid = (dx, dy, color) => { c.strokeStyle = color; c.lineWidth = 1; c.beginPath(); each(a.x0, a.x, dx, v => { const x = Math.round(b.X(v)) + 0.5; c.moveTo(x, pad.t); c.lineTo(x, foot); }); each(a.y0, a.y, dy, v => { const y = Math.round(b.Y(v)) + 0.5; c.moveTo(pad.l, y); c.lineTo(right, y); }); c.stroke(); };
    grid(sx / 5, sy / 5, 'rgba(13,92,107,.09)');
    grid(sx, sy, 'rgba(13,92,107,.26)');
    each(a.x0, a.x, sx, v => D.text(c, minus(sig(v, 6)), b.X(v), foot + 14, 13, '#46606a')); each(a.y0, a.y, sy, v => D.text(c, minus(sig(v)), pad.l - 6, b.Y(v), 13, '#46606a', 'right'));
    D.text(c, a.xl, right, H - 14, 14, '#10282f', 'right');
    c.save(); c.translate(11, pad.t + b.h / 2); c.rotate(-Math.PI / 2); D.text(c, a.yl, 0, 0, 14, '#10282f'); c.restore();
    D.line(c, [[pad.l, pad.t], [pad.l, foot], [right, foot]], '#10282f', 1.6);
    c.save(); c.beginPath(); c.rect(pad.l - 7, pad.t - 7, b.w + 14, b.h + 14); c.clip();
    pts.forEach(q => { D.disc(c, b.X(q.x), b.Y(q.y), 5.6, '#fff'); D.disc(c, b.X(q.x), b.Y(q.y), 4.2, TEAL); });
    if (!exam()) dom.plotLegend.textContent = t('plot.free.' + kind());
    else {
      const e = state.exam, L = e.step >= 3 && e.line, X = e.id === 'rods' && e.rows.find(o => o.x === 'X'); dom.plotLegend.textContent = '';
      if (curved()) D.vapour(c, b.X, b.Y, a, e.rows.map(o => o.r[0]), e.h.room);
      if (X) { const x = b.X(prac().point(X, e.h).x); c.setLineDash([5, 4]); D.line(c, [[x, foot], [x, pad.t + 16]], '#6b56a0', 2); c.setLineDash([]); D.text(c, 'X', x, pad.t + 8, 15, '#6b56a0'); }
      if (L) {
        if (!curved()) { const { m } = E.drawn(e.id, L); D.line(c, [[pad.l, b.Y(0)], [right, b.Y(m * a.x)]], PINK, 2); }
        const q = L[L.length - 1], x = b.X(q.x), y = b.Y(q.y); if (e.step === 3 || curved()) { D.disc(c, x, y, 12, 'rgba(196,18,106,.2)'); if (curved()) { D.line(c, [[x - 5, y], [x + 5, y]], PINK, 1.4); D.line(c, [[x, y - 5], [x, y + 5]], PINK, 1.4); } c.lineWidth = 3.4; c.strokeStyle = PINK; c.beginPath(); c.arc(x, y, 7.5, 0, 7); c.stroke(); }
      }
    }
    c.restore();
  }
  // One ring moves: the last one. The other end of a line through zero stays at zero.
  let lineDrag = false;
  const activeLine = () => exam() && state.exam.step === 3 && state.exam.line;
  function moveLine(x, y) {
    const L = activeLine(), { a } = box(), q = L[L.length - 1]; q.x = clamp(x, a.x0 + (a.x - a.x0) * 0.02, a.x); q.y = clamp(y, a.y0, a.y);
    renderLineInfo(); drawPlot();
  }
  function bindPlot() {
    const at = ev => { const r = dom.plotCanvas.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
    dom.plotCanvas.addEventListener('pointerdown', ev => {
      const L = activeLine(); if (!L) return;
      const [x, y] = at(ev), b = box(), q = L[L.length - 1]; if (Math.hypot(b.X(q.x) - x, b.Y(q.y) - y) > 60) return;
      lineDrag = true; dom.plotCanvas.setPointerCapture(ev.pointerId); drawPlot();
    });
    dom.plotCanvas.addEventListener('pointermove', ev => { if (!lineDrag) return; const [x, y] = at(ev), b = box(); moveLine(b.toX(x), b.toY(y)); });
    ['pointerup', 'pointercancel'].forEach(n => dom.plotCanvas.addEventListener(n, () => { lineDrag = false; }));
    dom.plotCanvas.addEventListener('keydown', ev => {
      const L = activeLine(); if (!L) return;
      const { a } = box(), q = L[L.length - 1], s = ev.shiftKey ? 0.05 : 0.005, d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[ev.key];
      if (d) { ev.preventDefault(); moveLine(q.x + d[0] * s * (a.x - a.x0), q.y + d[1] * s * (a.y - a.y0)); }
    });
  }
  function renderLineInfo() {
    const L = state.exam.line, [p, q] = { elec: [2, 1], joule: [2, 1], ice: [4, 2], steam: [4, 2], dew: [1, 2], rods: [0, 0], face: [2, 2] }[state.exam.id], pair = w => ltr('(' + w.x.toFixed(p) + ',\u00a0' + w.y.toFixed(q) + ')');
    dom.lineInfo.textContent = !L ? '' : curved() ? t('ringAt', { a: pair(L[0]) }) : t('linePoints', { a: pair(L[0]), b: pair(L[1]) });
  }

  // ---------- render Practical Mode ----------
  function renderExam() {
    const e = state.exam;
    if (!e) return;
    const p = prac(), T = table(e.id);
    document.body.dataset.step = e.step; document.body.dataset.cfg = p.cfg;
    dom.examTitle.textContent = t('p.' + e.id);
    dom.stepper.querySelectorAll('.step').forEach(b => {
      const i = Number(b.dataset.step);
      b.classList.toggle('active', i === e.step); b.classList.toggle('done', i < e.maxStep && i !== e.step); b.disabled = i > e.maxStep;
      if (i === e.step) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
    for (let i = 0; i < 5; i++) show(dom['st' + i], i === e.step);

    // 1 Predict
    dom.selPractical.textContent = '';
    Object.keys(P).forEach(id => dom.selPractical.append(new Option(t('p.' + id), id)));
    dom.selPractical.value = e.id;
    dom.aim.textContent = t('aim.' + e.id, vars()); dom.predText.textContent = t('q.' + e.id);
    [0, 1, 2].forEach(i => { dom['pred' + i].textContent = t('q.' + e.id + '.' + i); });
    dom.guessText.textContent = t('g.' + e.id);
    document.querySelectorAll('#predQ input, #inGuess, #btnLock').forEach(x => { x.disabled = !!e.pred; });

    // 2 Configure
    dom.schematic.innerHTML = D[{ amps: 'amps', thermo: 'thermometer', rule: 'rule', volt: 'volt' }[p.cfg]](E.setupValue(e.id, e.h));
    dom.cfgText.textContent = t('cfg.' + e.id, vars()); dom.btnAuto.textContent = t('btnReadIt');
    dom.labCheck.textContent = t('lbl.' + e.id); dom.inCheck.disabled = e.passed;
    renderCheck();

    // 3 Measure
    dom.measText.textContent = t('meas.' + e.id, vars());
    fillTable(dom.examHead, dom.examBody, T.heads, e.rows.map(T.row));
    dom.lab0.textContent = T.read[0]; show(dom.box1, T.read.length > 1); dom.lab1.textContent = T.read[1] || ''; dom.entry.classList.toggle('one', T.read.length < 2);
    dom.btnUndo.disabled = !e.rows.length;
    const left = p.need - e.rows.length, no = E.missing(e.id, e.rows), ok = left <= 0 && !no;
    dom.needNote.textContent = ok ? t('needDone') : left > 0 ? t('needMore', { n: left }) : t(no);
    dom.needNote.className = 'note' + (ok ? ' ok' : '');

    // 4 Plot, 5 Calculate
    dom.plotText.textContent = t('plot.' + e.id); renderLineInfo();
    dom.plotCanvas.tabIndex = e.step === 3 ? 0 : -1;
    dom.calcText.textContent = t('calc.' + e.id, vars());
    dom.answers.textContent = '';
    p.answers(e.h).forEach(a => {
      const id = 'ans-' + a.id, inp = el('input', { type: 'number', id, className: 'input-ctrl', step: 'any', min: 0, inputMode: 'decimal', value: e.answers[a.id] == null ? '' : e.answers[a.id] });
      inp.oninput = () => { e.answers[a.id] = inp.value; };
      dom.answers.append(el('div', { className: 'field' }, el('label', { className: 'field-label', htmlFor: id, textContent: t('ans.' + a.id, vars()) }), inp));
    });
    show(dom.examFeedback, !!e.result); show(dom.afterSubmit, !!e.result);
    if (e.result) renderFeedback();
    showSheet(e.result ? e.id : null); showTest();
  }

  // ---------- marking ----------
  // z: the value read in the set-up; t: the temperature of the room; s: the pressure of full air at that temperature
  const vars = () => { const e = state.exam, h = e.h; return { z: tie(E.setupValue(e.id, h) + ' ' + { amps: 'A', thermo: '°C', rule: 'cm', volt: 'mV' }[P[e.id].cfg]), t: tie((h.room == null ? '' : h.room) + ' °C'), s: tie(K.svp(h.room || 0).toFixed(2) + ' kPa') }; };   // t() keeps "T₀ = 23.5 °C" together inside Arabic
  function submit() {
    const e = state.exam, list = prac().answers(e.h);
    if (list.some(a => !(parseFloat(e.answers[a.id]) > 0))) { toast(t('toastAnswers')); return; }
    e.result = {}; list.forEach(a => { e.result[a.id] = parseFloat(e.answers[a.id]); });
    renderExam();
  }
  const withUnit = (x, a) => tie(x.toFixed(a.digits) + (a.unit ? ' ' + a.unit : ''));
  function analyse() {
    const e = state.exam, p = prac(), N = [], line = E.drawn(e.id, e.line), best = E.best(e.id, e.rows, e.h), val = x => ltr(e.id === 'rods' ? x.toFixed(1) + ' cm' : e.id === 'face' ? x.toFixed(2) + ' mV' : x.toFixed(1) + ' °C');
    const mark = E.mark(e.id, e.h, e.rows, e.line, e.result, e.answers), rows = p.answers(e.h).map((a, i) => ({ a, got: e.result[a.id], err: mark.errors[i] }));
    mark.wrote.forEach(([i, n]) => { const o = e.rows[i]; N.push(t('fbWrote', { r: i + 1, a: val(o.truth[n]), b: String(o.r[n]) })); });
    mark.late.forEach(i => N.push(t('fbLate', { r: i + 1 })));
    rows.forEach(({ a }) => {
      const own = a.from(line, e.h, e.rows), top = a.from(best, e.h, e.rows), q = t('ans.' + a.id, vars());
      if (own > 0 && top > 0) N.push(t(p.point ? 'fbLine' : 'fbRing', { q, a: ltr(withUnit(own, a)), b: ltr(withUnit(top, a)) }));
      if (own > 0 && mark.math.includes(a.id)) N.push(mark.raw ? t('fbRaw', { q, ...vars() }) : t('fbMath', { q, m: ltr(withUnit(own, a)) }));
      if (mark.coarse.includes(a.id)) N.push(t('fbRound', { q }));
    });
    if (mark.off) N.push(t(p.point ? 'fbLineOff' : 'fbRingOff'));
    N.push(t('fact.' + e.id, vars())); N.push(t(e.pred.pick === p.right ? 'fbPredYes' : 'fbPredNo', { a: '“' + t('q.' + e.id + '.' + p.right) + '”' }));
    const guess = p.guess(e.h), said = x => ltr(x + ' ' + p.unit);
    N.push(Math.abs(e.pred.guess / guess - 1) <= 0.02 ? t('fbPredYes', { a: said(sig(guess, 3)) }) : t('fbGuess', { a: said(sig(e.pred.guess, 4)), b: said(sig(guess, 3)) }));
    if (e.helped) N.push(t('fbHelped'));
    return { rows, notes: N, level: mark.level };
  }
  function renderFeedback() {
    const r = analyse(), box = dom.examFeedback, good = r.level === 'good';
    box.className = 'feedback-box ' + { good: 'pass', fair: 'warn', poor: 'fail' }[r.level];
    box.textContent = '';
    r.rows.forEach(({ a, got, err }) => {
      const g = el('div', { className: 'feedback-grid' });
      [[t('fbTrue'), withUnit(a.value, a).replace('/', '/\u200b')], [t('fbCalc'), withUnit(got, a).replace('/', '/\u200b')], [t('fbErr'), (err >= 0 ? '+' : '−') + Math.abs(err).toFixed(1) + '%']].forEach(([n, v]) => g.append(el('div', {}, el('div', { textContent: n }), el('strong', { className: 'num', textContent: v }))));
      if (r.rows.length > 1) box.append(el('div', { className: 'which', textContent: t('ans.' + a.id, vars()) }));
      box.append(g);
    });
    if (good) box.append(el('div', { textContent: t('fbGood', { n: prac().tol[0] }) }));
    box.append(el('ul', {}, ...r.notes.map(n => el('li', { textContent: n }))));
  }
  // The finished practical for the printed sheet (shared/sheet.js)
  function sheetData() {
    const e = state.exam, T = table(e.id);
    return {
      id: e.id, title: t('p.' + e.id), aim: t('aim.' + e.id, vars()),
      tables: [{ heads: ['#', ...T.heads], rows: e.rows.map((o, i) => [i + 1, ...T.row(o)]) }],
      graphs: [dom.plotCanvas.toDataURL()], calc: [dom.lineInfo.textContent, dom.calcText.textContent],
      results: analyse().rows.map(({ a, got, err }) => [[t('ans.' + a.id, vars()), ltr(withUnit(got, a))], [t('fbTrue'), ltr(withUnit(a.value, a))], [t('fbErr'), ltr(err.toFixed(1) + '%')]])
    };
  }
  function labSheet() {
    const e = state.exam, r = analyse(), T = table(e.id), out = [t('p.' + e.id), t('aim.' + e.id, vars()), '', T.heads.join('\t')];
    e.rows.forEach(o => out.push(T.row(o).join('\t')));
    out.push('', dom.calcText.textContent);
    r.rows.forEach(({ a, got, err }) => out.push(t('ans.' + a.id, vars()) + ': ' + iso(withUnit(got, a)), t('fbTrue') + ': ' + iso(withUnit(a.value, a)), t('fbErr') + ': ' + iso(err.toFixed(1) + '%')));
    out.push('', ...r.notes.map(n => '- ' + n));
    return out.join('\n');
  }

  // ---------- modes and language ----------
  // A run that was not finished starts again; a can that was cooling and a run that the student stops only wait.
  const still = s => s && Object.assign({}, s, s.phase !== 'running' ? null : s.kind === 'dew' || FREE_RUN.includes(s.kind) ? { phase: 'paused' } : { phase: 'ready', time: 0 });
  function setMode(mode, practical) {
    if (state.set && running()) state.set = still(state.set);
    if (state.mode === 'explore') state.exploreSet = state.set; else if (state.exam) state.exam.set = state.set;
    state.mode = mode; document.body.dataset.mode = mode;
    const ex = mode === 'exam';
    [[dom.tabExplore, !ex], [dom.tabExam, ex]].forEach(([b, on]) => { b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); });
    show(dom.panelExam, ex); show(dom.panelParts, !ex);
    if (ex) { if (!state.exam || practical) newExam(practical || 'elec'); else state.set = state.exam.set; } else state.set = state.exploreSet;
    everything();
  }
  function everything() { renderExplore(); renderExam(); renderControls(); wake(); drawPlot(); }
  function applyLanguage() { I18N.apply(STR, state.lang); document.title = I18N.plain(STR, state.lang, 'appTitle'); everything(); }

  function bind() {
    dom.langSelect.addEventListener('change', e => { state.lang = e.target.value; I18N.save(state.lang); applyLanguage(); });
    [dom.tabExplore, dom.tabExam].forEach(b => b.addEventListener('click', () => { if (state.mode !== b.dataset.mode) setMode(b.dataset.mode); }));
    dom.btnGo.addEventListener('click', go); dom.btnAlt.addEventListener('click', warmUp); dom.btnReset.addEventListener('click', again);
    dom.btnRecord.addEventListener('click', record);
    dom.btnClear.addEventListener('click', () => { state.ledger = state.ledger.filter(r => r.kind !== state.set.kind); renderExplore(); drawPlot(); });

    dom.selPractical.addEventListener('change', e => { newExam(e.target.value); everything(); });
    dom.btnNew.addEventListener('click', () => { newExam(state.exam.id); everything(); toast(t('toastNew')); });
    dom.stepper.addEventListener('click', e => { const b = e.target.closest('.step'); if (b && !b.disabled) goStep(Number(b.dataset.step)); });
    dom.btnLock.addEventListener('click', lock); dom.btnCheck.addEventListener('click', checkSetup); dom.btnAuto.addEventListener('click', helpSetup);
    dom.btnLog.addEventListener('click', logRow);
    [dom.in0, dom.in1].forEach(i => i.addEventListener('keydown', e => { if (e.key === 'Enter') logRow(); }));
    dom.inCheck.addEventListener('keydown', e => { if (e.key === 'Enter') checkSetup(); });
    dom.btnUndo.addEventListener('click', undo); dom.btnToPlot.addEventListener('click', toPlot);
    dom.btnToCalc.addEventListener('click', () => goStep(4)); dom.btnSubmit.addEventListener('click', submit);
    dom.btnCopy.addEventListener('click', () => { try { navigator.clipboard.writeText(labSheet()).then(() => toast(t('toastCopied')), () => toast(t('toastCopyFailed'))); } catch (x) { toast(t('toastCopyFailed')); } });
    bindPlot();
  }

  // ---------- start ----------
  I18N.menu(dom.langSelect, STR, state.lang);
  const link = /^#(practical|try)-(\w+)$/.exec(location.hash);   // the library links straight to one practical, or to one bench
  state.set = state.exploreSet = E.bench(link && link[1] === 'try' && READ[link[2]] ? { kind: link[2] } : {});
  bind();
  setMode('explore');
  resize();
  applyLanguage();
  const wanted = link && link[1] === 'practical' && P[link[2]] ? link[2] : null;
  // Raise v when the shape of state.exam changes, so that older saved work is not opened.
  const opened = window.OfflineSave.start({
    name: 'transfer', v: 1, link: wanted, explore: !!link && link[1] === 'try',
    pack: () => state.exam && { exam: Object.assign({}, state.exam, { set: still(exam() ? state.set : state.exam.set) }) },
    open(work, on) { if (!P[work.exam.id]) throw new Error('unknown practical'); state.exam = work.exam; if (on) setMode('exam'); else renderExam(); },
    again() { newExam(state.exam.id); everything(); toast(t('toastNew')); }
  });
  if (wanted && !opened) setMode('exam', wanted);

  // ---------- Discover: puzzles for ages 9 to 14, on the same bench ----------
  function openBench(s) { state.set = state.exploreSet = E.bench(still(s)); renderControls(); renderExplore(); drawPlot(); wake(); }
  const put = over => openBench(E.bench(over));
  const PUZZLES = [
    { id: 'rod', mix: ['copper', 'iron', 'glass'], hide: '#panelParts', set: rod => put({ kind: 'rods', rod: 'X', kX: K.RODS[rod], only: true }), tested: () => state.set.phase === 'stopped' },
    { id: 'can', mix: ['shiny', 'white', 'black'], hide: '#panelParts', set: can => put({ kind: 'cans', can }), tested: () => state.set.time >= 300 },
    { id: 'round', set: () => put({ kind: 'loop', at: 'left' }), check: () => (K.turns(state.set) < -0.5 ? null : K.way(state.set) < 0 ? 'd.round.wait' : K.way(state.set) ? 'd.round.same' : 'd.round.still') },
    { id: 'alarm', set: () => put({ kind: 'strip', pair: 'brassBrass', temp: 50, bell: true }), check: () => (state.set.temp > 80 ? 'd.alarm.hot' : state.set.phase !== 'stopped' ? 'd.alarm.wait' : K.bend(state.set) >= 15 ? null : state.set.pair === 'brassBrass' ? 'd.alarm.same' : 'd.alarm.more') },
    { id: 'dip', set: () => put({ kind: 'level' }), ask: 3, right: 2, need: 1, tested: () => state.set.time >= 60 && 'seen' }
  ];
  window.OfflineDiscover.start({
    name: 'transfer', t, puzzles: PUZZLES, hide: '#hint, #real, #readouts, #panelPlot, #panelLedger, #btnRecord, #selKindBox',
    safe: true, explore: () => { if (exam()) setMode('explore'); }, pack: () => still(state.set), open: openBench
  });
  new ResizeObserver(resize).observe(dom.bench);
  new ResizeObserver(() => drawPlot()).observe(dom.panelPlot);
  if (document.fonts && document.fonts.load) document.fonts.load('600 14px "OL Barlow"').then(resize, () => {});
  window.transfer = { state, K, E };   // for the browser checks
})();
