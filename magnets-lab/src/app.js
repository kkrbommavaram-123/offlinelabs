/* Magnets and electromagnetism: eight benches, the clock, the graph and Practical Mode. It follows forces-lab/src/app.js.
   Physics comes from MagnetKernel, set-ups and marking from MagnetPracticals, pictures from MagnetDraw.
   All text comes from the JSON block with id "i18n". */
(function () {
  const K = window.MagnetKernel, E = window.MagnetPracticals, D = window.MagnetDraw;
  const STR = window.OfflinePack.unpack(JSON.parse(document.getElementById('i18n').textContent));
  const I18N = window.OfflineI18n, P = E.PRACTICALS;
  const dom = {};
  document.querySelectorAll('[id]').forEach(e => { dom[e.id] = e; });

  const state = { lang: I18N.saved(STR), mode: 'explore', set: null, exploreSet: null, exam: null, ledger: [] };

  // ---------- text ----------
  const t = (key, vars) => I18N.text(STR, state.lang, key, vars).replace(/(\d) (?=(?:cm|kg|g|s|A|V|N|mN|mT|µT|mV|Hz|mH|m\/s|Ω|%)(?![A-Za-z]))/g, '$1\u00a0')   // a number stays on one line with its unit
    .replace(/\u2066[^\u2066\u2069]{1,28}\u2069/g, f => f.replace(/ /g, '\u00a0'));   // and so does a formula inside Arabic: broken in two, it reads in the wrong order
  const showSheet = window.OfflineSheet.start({ t: (key, vars) => t(key, vars), data: () => sheetData() });
  const showTest = window.OfflineTest.start({   // a teacher's test (shared/testmode.js)
    name: 'magnets', practicals: /*@UNKNOWNS@*/, t: (key, vars) => t(key, vars), exam: () => state.exam, data: () => sheetData(), notes: () => analyse().notes,
    make: (id, rnd) => P[id].make(rnd), begin: (id, h) => { newExam(id, h); everything(); }
  });
  const iso = s => I18N.isolate(s, state.lang);
  const tie = s => String(s).replace(/(\d) (?=[°A-Za-zΩµ%])/g, '$1\u00a0');   // a number stays on one line with its unit
  const ltr = s => (I18N.info(state.lang).dir === 'rtl' && s ? '\u2066' + tie(s) + '\u2069' : tie(s));   // a whole formula, kept left to right inside Arabic
  function toast(msg) {
    dom.toast.textContent = msg; dom.toast.classList.add('show');
    clearTimeout(toast.timer); toast.timer = setTimeout(() => dom.toast.classList.remove('show'), 3400);
  }
  function el(tag, props, ...kids) { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k != null)); return e; }
  const sig = (x, n = 3) => String(Number(Number(x).toPrecision(n)));
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const minus = s => String(s).replace('-', '−');
  const show = (e, on) => e.classList.toggle('hidden', !on);

  // ---------- what is allowed now ----------
  const exam = () => state.mode === 'exam';
  const prac = () => P[state.exam.id];
  const open = () => !exam() || state.exam.step === 2;                             // the bench can be used
  const kind = () => state.set.kind;

  // ---------- the clock ----------
  // One button works the bench. The plate is pulled until it comes off, and the magnet goes through the coil. Nothing moves while the page is not looked at.
  const running = () => state.set.phase === 'running', RUNS = ['pull', 'push'];
  function go() {
    const s = state.set;
    if (s.kind === 'paper') { if (K.onBar(s, s.x, s.y)) { toast(t('toastOnBar')); return; } s.lines = [...s.lines.slice(-11), [s.x, s.y]]; }
    else if (s.kind === 'scope') s.near = !s.near;
    else if (running()) { if (s.kind !== 'push') return; s.phase = 'paused'; }
    else if (s.phase === 'stopped') { again(); return; } else s.phase = 'running';
    renderMotion(); wake();
  }
  function again() { Object.assign(state.set, { time: 0, phase: 'ready', near: false, lines: [] }); renderMotion(); wake(); }
  function change(f) { f(state.set); again(); renderControls(); renderExplore(); drawPlot(); }
  function step(dt) { const s = state.set, end = K.limit(s); s.time += dt * K.pace(s); if (s.time >= end) { s.time = end; s.phase = 'stopped'; renderMotion(); } }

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
  function wake() { if (!asked) { asked = true; last = performance.now(); requestAnimationFrame(tick); } }  const look = { leaf: 0, near: 0, rub: 0, hand: 0 };   // what the eye sees: the leaf and the rod take a moment to move; rub and hand: seconds that are left
  function tick(now) {
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)), s = state.set, to = { leaf: s.kind === 'scope' ? K.leaf(s) : 0, near: s.near ? 1 : 0 }; last = now; let busy = false;
    if (running()) step(dt);
    for (const q in to) { look[q] = calm || Math.abs(to[q] - look[q]) < 0.01 ? to[q] : look[q] + (to[q] - look[q]) * (1 - Math.exp(-8 * dt)); busy = busy || look[q] !== to[q]; }
    for (const q of ['rub', 'hand']) { look[q] = calm ? 0 : Math.max(0, look[q] - dt); busy = busy || look[q] > 0; }
    paint(); if (running() || busy) requestAnimationFrame(tick); else asked = false;
  }
  function paint() {
    const g = scene;
    if (roomFor !== g) { roomFor = g; D.room(bgCtx, g); }
    ctx.clearRect(0, 0, g.w, g.h); D.draw(ctx, g, Object.assign({}, state.set, { still: exam() && state.exam.step !== 2 }), look);
    if (!exam()) updateReadouts();
  }
  const READ = { paper: ['outStrength'], wire: ['outField', 'outSwing'], coil: ['outMid', 'outEnd'], pull: ['outTurns', 'outPull'], force: ['outForce', 'outBalance'], push: ['outNow', 'outPeak'], choke: ['outCurrent', 'outRatio'], scope: ['outLeaf', 'outCap', 'outRod'] };
  const SCALED = Object.keys(READ).filter(k => k !== 'paper' && k !== 'scope');   // the benches with something to record
  function updateReadouts() {
    const s = state.set, sign = x => (x > 0 ? '+' : x < 0 ? '−' : '0');
    const v = {
      paper: () => [K.onBar(s, s.x, s.y) ? '–' : sig(K.strength(s, s.x, s.y), 2) + ' mT'], wire: () => [K.around(s).toFixed(0) + ' µT', K.swing(s).toFixed(0) + '°'], coil: () => [K.mid(s).toFixed(2) + ' mT', K.end(s).toFixed(2) + ' mT'],
      pull: () => [s.N * s.I + ' A', K.pulled(s).toFixed(1) + ' N'], force: () => [Math.abs(K.push(s) * K.G).toFixed(1) + ' mN', minus(K.push(s).toFixed(2)) + ' g'], push: () => [minus((K.emf(s) + 0).toFixed(2)) + ' V', minus(K.peak(s).toFixed(2)) + ' V'],
      choke: () => [K.current(s).toFixed(2) + ' A', K.impede(s).toFixed(1) + ' Ω'], scope: () => [K.leaf(s).toFixed(0) + '°', sign(s.Q), sign(K.body(s))]
    }[s.kind]();
    dom.readouts.querySelectorAll('output').forEach((o, n) => { const q = tie(v[n] == null ? '' : v[n]); if (o.textContent !== q) o.textContent = q; });
  }

  // ---------- controls under the bench ----------
  const label = (id, v) => ({ wire: [v, 'A'], pull: [v, 'A'], force: [v, 'A'], push: [v, 'm/s'], choke: [v, 'V'] }[id]);
  const choice = (big, small, on, f) => { const x = el('button', { className: 'bob-btn' + (on ? ' active' : ''), onclick: f }, big === '' ? null : el('b', { className: 'num', textContent: big }), small); x.setAttribute('aria-pressed', on); return x; };
  const row = (key, list) => dom.live.append(el('div', {}, el('span', { className: 'flow-label', textContent: t(key) }), el('div', { className: 'bobs' }, ...list)));
  // A slider with a small step to each side. The lab is drawn again without making the slider new, so that it can be dragged.
  function slider(id, key, low, high, by, get, set) {
    const i = el('input', { type: 'range', id, className: 'range', min: low, max: high, step: by, value: get() }), put = v => { set(v); i.value = get(); renderTell(); wake(); }, side = (q, name) => el('button', { className: 'btn btn-small', textContent: name, ariaLabel: t(key) + ' ' + name, onclick: () => put(get() + q * by * 2) });
    i.oninput = () => put(Number(i.value)); dom.live.append(el('div', {}, el('label', { className: 'flow-label', htmlFor: id, textContent: t(key) }), el('div', { className: 'slide' }, side(-1, '−'), i, side(1, '+'))));
  }
  function renderControls() {
    const s = state.set, id = exam() && state.exam.id; dom.live.textContent = '';
    if (open() && id && prac().field) row('do.' + id, prac().list.map(v => { const [big, small] = label(id, v); return choice(big, small, s[prac().field] === v, () => change(q => { q[prac().field] = v; })); }));
    if (open() && id === 'choke') row('propSupply', ['dc', 'ac'].map(v => choice(v.toUpperCase(), t('supply.' + v), s.supply === v, () => change(q => { q.supply = v; }))));
    if (open() && id === 'map') slider('inTurn', 'do.map', 0, 360, 1, () => s.turn, v => { s.turn = (v + 360) % 360; });
    if (open() && id === 'charge') { row('do.charge', E.BALLS.map(b => choice(b, '', s.name === b, () => change(q => { q.name = b; q.ball = state.exam.h[b]; })))); row('propKnown', E.KNOWN.map(k => choice(k === 'pos' ? '+' : '−', t('ch.' + k), Math.sign(s.Q) === K.SIGN[k], () => change(q => { q.Q = K.SIGN[k] * state.exam.h.leaf / K.OPEN; })))); }
    if (!exam() && s.kind === 'paper') { slider('inX', 'propX', -9, 9, 0.5, () => s.x, v => { s.x = K.clamp(v, -9, 9); }); slider('inY', 'propY', -8, 8, 0.5, () => s.y, v => { s.y = K.clamp(v, -8, 8); }); }
    if (!exam() && s.kind === 'scope' && !s.ball) dom.live.append(el('div', { className: 'btn-row' }, ...[['btnRub', () => { s.rubbed = true; look.rub = 0.9; }], ['btnRoll', () => { K.roll(s); }], ['btnFinger', () => { K.finger(s); look.hand = 1; }]].map(([k, f]) => el('button', { className: 'btn', id: k, textContent: t(k), onclick: () => { f(); renderTell(); wake(); } }))));
    show(dom.hint, open()); dom.hint.textContent = t('hint.' + (id === 'map' ? 'map' : id === 'charge' ? 'charge' : s.kind)); show(dom.real, open()); dom.real.textContent = t('real.' + s.kind);
    show(dom.entry, exam() && state.exam.step === 2); show(dom.readouts, !exam()); show(dom.btnRecord, !exam() && SCALED.includes(s.kind));
    renderMotion();
  }
  // In words, for everybody who cannot see the needle or the leaf well
  function renderTell() {
    const s = state.set, map = exam() && state.exam.id === 'map', on = open() && (map || ['coil', 'scope', 'force'].includes(s.kind)); show(dom.tell, on); if (!on) return;
    const key = map ? (K.home(s) ? 'isHome' : K.back(s) && Math.abs(K.off(s)) < 20 ? 'isBack' : Math.abs(K.off(s)) <= K.LIES ? 'isOn' : 'isBeside') : s.kind === 'coil' ? (!s.I ? 'isDead' : s.way === 'down' ? 'isRightN' : 'isLeftN') : s.kind === 'force' ? (!s.I ? 'isDead' : K.push(s) > 0 ? 'isHeavy' : 'isLight') : K.leaf(s) > 4 ? 'isOut' : 'isShut';
    const words = t(key); if (dom.tell.textContent !== words) dom.tell.textContent = words; dom.tell.classList.toggle('ok', key === 'isOn' || key === 'isHome');
  }
  function renderMotion() {
    renderTell(); const s = state.set, on = open() && (RUNS.includes(s.kind) || s.kind === 'scope' || (s.kind === 'paper' && !exam())), free = s.kind === 'push'; show(dom.motion, on); if (!on) return;
    dom.btnGo.textContent = t(s.kind === 'scope' ? (s.near ? 'btnAway' : 'btnNear') : running() && free ? 'btnStop' : s.phase === 'stopped' ? 'btnAgain' : s.phase === 'paused' ? 'btnGoOn' : 'go.' + s.kind); dom.btnGo.disabled = running() && !free;
    dom.btnReset.textContent = t(s.kind === 'paper' ? 'btnWipe' : 'btnAgain'); show(dom.btnReset, s.phase === 'paused' || (s.kind === 'paper' && s.lines.length > 0));
  }

  // ---------- tables shared by both modes ----------
  const TABLE = {   // what each row is about, the names of the values read, the worked-out columns
    map: { about: 'colDot', read: [], short: ['x (cm)', 'y (cm)'], cells: (o, i) => [i + 2, ...o.p.map(v => minus(v.toFixed(1)))] },
    wire: { about: 'I (A)', read: ['colSwing'], short: ['θ (°)'], more: ['tan θ', 'B (µT)'], work: q => [q.x.toFixed(2), q.y.toFixed(1)] },
    pull: { about: 'I (A)', read: ['colPull'], short: ['F (N)'], more: ['I² (A²)'], work: q => [q.x.toFixed(2)] },
    force: { about: 'I (A)', read: ['colGram'], short: ['m (g)'], more: ['I × L (A m)', 'F (mN)'], work: q => [q.x.toFixed(3), q.y.toFixed(1)] },
    push: { about: 'v (m/s)', read: ['colPeak'], short: ['A (V)'], more: ['E (V)'], work: q => [q.y.toFixed(3)] },
    choke: { about: 'V (V)', read: ['colDc', 'colAc'], short: ['DC: I (A)', 'AC: I (A)'], more: [] },
    charge: { about: 'colBall', read: [], short: ['colKnown', 'colSaw'], cells: o => [o.x, t('ch.' + o.known), t('saw.' + o.r[0])] }
  };
  function table(id) {
    const T = TABLE[id], p = P[id], name = k => (/^col/.test(k) ? t(k) : ltr(k));
    return { read: T.read.map(k => t(k)), heads: [T.about, ...T.short, ...(T.more || [])].map(name), row: T.cells ? (o, i) => T.cells(o, i).map(String) : o => [String(o.x), ...o.r.map(String), ...(T.work ? T.work(p.point(o, state.exam.h)).map(minus) : [])] };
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
    wire: { x: s => s.I, y: s => K.swing(s), names: ['I (A)', 'θ (°)'], size: [6, 90], digits: [0, 0] }, coil: { x: s => s.N * s.I, y: s => K.mid(s), names: ['N × I (A)', 'B (mT)'], size: [1300, 8], digits: [0, 2] }, pull: { x: s => s.N * s.I, y: s => K.pull(s), names: ['N × I (A)', 'F (N)'], size: [1100, 10], digits: [0, 1] },
    force: { x: s => s.I, y: s => K.push(s), names: ['I (A)', 'm (g)'], size: [6, 4], low: -4, digits: [0, 2] }, push: { x: s => s.v, y: s => K.peak(s), names: ['v (m/s)', 'E (V)'], size: [0.6, 0.7], low: -0.7, digits: [1, 2] }, choke: { x: s => K.current(s), y: s => s.V, names: ['I (A)', 'V (V)'], size: [1.1, 12], digits: [2, 0] }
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
    const words = (id, key, pre, list, field) => choose(id, key, list.map(v => [v, t(pre + v)]), s[field], v => change(q => { q[field] = v; })), numbers = (id, key, list, unit, field) => choose(id, key, list.map(v => [v, v + (unit && ' ') + unit]), s[field], v => change(q => { q[field] = Number(v); }));
    choose('selKind', 'propKind', Object.keys(READ).map(v => [v, t('kind.' + v)]), s.kind, v => change(q => Object.assign(q, E.bench({ kind: v }))));    if (s.kind === 'paper') { words('selSet', 'propSet', 'set.', Object.keys(K.SETS), 'set'); }
    if (s.kind === 'wire') { numbers('selAmps', 'propAmps', [0, ...E.AMPS], 'A', 'I'); words('selWay', 'propWay', 'wire.', ['up', 'down'], 'way'); numbers('selFar', 'propFar', [4, 8, 12], 'cm', 'far'); }
    if (s.kind === 'coil') { numbers('selAmps', 'propAmps', [0, 1, 2, 3], 'A', 'I'); numbers('selTurns', 'propTurns', [100, 200, 400], '', 'N'); words('selWay', 'propWay', 'coil.', ['up', 'down'], 'way'); }
    if (s.kind === 'pull') { numbers('selAmps', 'propAmps', E.PULLS, 'A', 'I'); numbers('selTurns', 'propTurns', [100, 200, 300, 400], '', 'N'); words('selCore', 'propCore', 'core.', ['iron', 'none'], 'core'); }
    if (s.kind === 'force') { numbers('selAmps', 'propAmps', [0, ...E.AMPS], 'A', 'I'); words('selWay', 'propWay', 'force.', ['up', 'down'], 'way'); choose('selMags', 'propMags', [1, 2, 3].map(n => [40 * n, String(n)]), s.B, v => change(q => { q.B = Number(v); })); }
    if (s.kind === 'push') { numbers('selSpeed', 'propSpeed', [0.1, 0.2, 0.3, 0.5], 'm/s', 'v'); numbers('selTurns', 'propTurns', [200, 400, 600], '', 'N'); words('selLead', 'propLead', 'lead.', ['N', 'S'], 'lead'); }
    if (s.kind === 'choke') { choose('selSupply', 'propSupply', ['dc', 'ac'].map(v => [v, t('supply.' + v)]), s.supply, v => change(q => { q.supply = v; })); numbers('selVolts', 'propVolts', E.VOLTS, 'V', 'V'); choose('selInside', 'propInside', ['out', 'half', 'in'].map(v => [v, t('inside.' + v)]), s.inside, v => change(q => { q.inside = v; q.mH = K.IN[v]; })); }
    if (s.kind === 'scope') choose('selRod', 'propRod', Object.keys(K.RODS).map(v => [v, t('rod.' + v)]), s.rod, v => change(q => { q.rod = v; q.rubbed = false; }));
    dom.readouts.replaceChildren(...READ[s.kind].map(q => el('div', {}, el('span', { textContent: t(q) }), el('output', {})))); if (!exam()) updateReadouts();
    const F = FREE[s.kind]; show(dom.panelLedger, !exam() && F); show(dom.panelPlot, exam() ? prac().graph !== 'none' : F); if (!F) return;
    const rows = state.ledger.filter(q => q.kind === s.kind); fillTable(dom.ledgerHead, dom.ledgerBody, F.names.map(ltr), rows.map(q => [minus(q.x.toFixed(F.digits[0])), minus(q.y.toFixed(F.digits[1]))]), true);
  }
  function record() {
    const s = state.set, F = FREE[s.kind], no = E.unready(s); if (no) { toast(t(no)); return; }
    state.ledger.push({ kind: s.kind, x: F.x(s), y: F.y(s) }); renderExplore(); drawPlot(); toast(t('toastRecorded'));
  }

  // ---------- Practical Mode ----------
  function newExam(id, given) {
    const own = given || P[id].make(Math.random), h = P[id].settle ? P[id].settle(own) : own;
    state.exam = { id, run: Math.random(), h, step: 0, maxStep: 0, pred: null, checked: null, helped: false, passed: false, finished: false, rows: [], line: null, answers: {}, result: null };
    state.set = P[id].setup(h);
    [dom.in0, dom.in1, dom.inCheck, dom.inGuess, dom.selObs].forEach(e => { e.value = ''; });
    document.querySelectorAll('input[name=pred]').forEach(r => { r.checked = false; });
  }
  const enough = () => !E.missing(state.exam.id, state.exam.rows);
  // The furthest step open now. Taking readings back out closes the graph and the marking again.
  function setLimit() { const e = state.exam; e.maxStep = e.finished && enough() ? 4 : e.passed ? 2 : 1; }
  const toTop = () => { if (window.innerWidth <= 1020) window.scrollTo(0, 0); };  const STEPS = () => (prac().graph === 'none' ? [0, 1, 2, 4] : [0, 1, 2, 3, 4]);   // the electroscope needs no graph
  function goStep(n) {
    const e = state.exam;
    if (n > e.maxStep || !STEPS().includes(n)) return;
    if (n !== 2 && RUNS.includes(state.set.kind)) again();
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
  }  function logRow() {
    const e = state.exam, s = state.set, p = prac(), no = E.unready(s); if (no) { toast(t(no)); return; }
    let o;
    if (e.id === 'map') {
      const why = K.home(s) ? 'toastHome' : Math.abs(K.off(s)) > K.LIES ? 'toastBeside' : K.back(s) ? 'toastBack' : null; if (why) { toast(t(why)); return; }
      const off = K.off(s), dot = K.next(s); s.dots.push(dot); o = { x: e.rows.length + 2, r: [off], truth: [0], p: dot };
    } else if (e.id === 'charge') {
      if (!dom.selObs.value) { toast(t('toastSaw')); return; }
      const known = s.Q > 0 ? 'pos' : 'neg'; if (e.rows.some(q => q.x === s.name && q.known === known)) { toast(t('toastSame')); return; }
      o = { x: s.name, known, r: [dom.selObs.value], truth: E.truth(e.id, s) }; dom.selObs.value = '';
    } else {
      const r = [dom.in0, dom.in1].slice(0, TABLE[e.id].read.length).map(i => parseFloat(i.value)), x = s[p.field];
      if (!r.every(v => v > 0)) { toast(t('toastNeed')); return; }
      if (e.rows.some(q => q.x === x)) { toast(t('toastSame')); return; }
      o = { x, r, truth: E.truth(e.id, s) }; dom.in0.value = dom.in1.value = ''; if (RUNS.includes(s.kind)) again();
    }
    e.rows.push(o); e.line = null; e.result = null; if (e.id === 'charge') s.near = false; setLimit();
    everything(); toast(t(e.id === 'map' ? 'toastDot' : 'toastRow', { n: e.rows.length }));
  }
  function undo() { const e = state.exam; e.rows.pop(); if (e.id === 'map') state.set.dots.length = e.rows.length + 1; e.line = null; e.result = null; setLimit(); everything(); }
  function toPlot() {
    const no = E.missing(state.exam.id, state.exam.rows);
    if (no) { toast(t(no)); return; }
    state.exam.finished = true; setLimit(); goStep(prac().graph === 'none' ? 4 : 3);
  }

  // ---------- graph ----------
  const mapped = () => prac().graph === 'map', points = n => (prac().point ? E.points(state.exam.id, state.exam.rows, state.exam.h, n) : []);
  function graph() {
    if (exam()) return { pts: points(0), a: prac().range(state.exam.rows, state.exam.h) || { x0: 0, x: 1, y0: 0, y: 1, xl: '', yl: '' } };
    const F = FREE[kind()] || FREE.wire, all = state.ledger.filter(q => q.kind === kind());
    return { pts: all, a: { x0: 0, x: Math.max(F.size[0], ...all.map(q => q.x * 1.1)), y0: F.low || 0, y: Math.max(F.size[1], ...all.map(q => q.y * 1.1)), xl: F.names[0], yl: F.names[1] } };
  }
  const startLine = () => E.start(state.exam.id, graph().a);
  function plotBox(a) {
    const W = dom.plotCanvas.clientWidth, H = dom.plotCanvas.clientHeight, pad = { l: 52, r: 14, t: 12, b: 46 }, w = W - pad.l - pad.r, h = H - pad.t - pad.b;
    return { a, W, H, pad, w, h, X: v => pad.l + (v - a.x0) / (a.x - a.x0) * w, Y: v => pad.t + h - (v - a.y0) / (a.y - a.y0) * h, toX: q => a.x0 + (q - pad.l) / w * (a.x - a.x0), toY: q => a.y0 + (pad.t + h - q) / h * (a.y - a.y0) };
  }
  const box = () => plotBox(graph().a);
  function pitch(range) { const p = Math.pow(10, Math.floor(Math.log10(range / 4))); return [1, 2, 5, 10].map(m => m * p).find(v => range / v <= 7); }
  const TEAL = '#0d5c6b', PINK = '#c4126a', AMBER = '#b36b00', HUES = [PINK, AMBER];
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
    c.save(); c.beginPath(); c.rect(pad.l - 7, pad.t - 7, b.w + 14, b.h + 14); c.clip();    const dots = (list, color) => list.forEach(q => { D.disc(c, b.X(q.x), b.Y(q.y), 5.6, '#fff'); D.disc(c, b.X(q.x), b.Y(q.y), 4.2, color); }); dots(pts, exam() && prac().lines ? PINK : TEAL);
    if (!exam()) dom.plotLegend.textContent = FREE[kind()] ? t('plot.free.' + kind()) : '';
    else {
      const e = state.exam, L = e.step >= 3 && e.line; dom.plotLegend.textContent = '';
      if (mapped()) D.map(c, b.X, b.Y, E.dots(e.rows, e.h));
      if (prac().lines) dots(points(1), AMBER);
      if (e.id === 'pull') { const y = b.Y(e.h.W); c.setLineDash([5, 4]); D.line(c, [[pad.l, y], [right, y]], '#6b56a0', 2); c.setLineDash([]); D.text(c, 'W', pad.l + 12, y - 11, 15, '#6b56a0'); }
      if (L) L.forEach((q, n) => {
        const x = b.X(q.x), y = b.Y(q.y), hue = HUES[n];
        if (mapped()) { c.setLineDash([5, 4]); D.line(c, [[pad.l, y], [right, y]], hue, 1.4); c.setLineDash([]); } else D.line(c, [[pad.l, b.Y(0)], [right, b.Y(q.y / q.x * a.x)]], hue, 2);
        if (e.step !== 3 && !mapped()) return;
        D.disc(c, x, y, 12, hue + '33'); c.lineWidth = 3.4; c.strokeStyle = hue; c.beginPath(); c.arc(x, y, 7.5, 0, 7); c.stroke(); if (prac().lines) D.text(c, n ? 'AC' : 'DC', x, y - 20, 14, hue);
      });
    }
    c.restore();
  }
  // Each ring moves one line, whose other end stays at zero. The keys move the ring that was used last.
  let lineDrag = false, grabbed = 0;
  const activeLine = () => exam() && state.exam.step === 3 && state.exam.line;
  function moveLine(x, y) {
    const L = activeLine(), { a } = box(), q = L[grabbed] || L[0], w = a.x - a.x0; q.x = clamp(x, a.x0 + w * 0.02, a.x); q.y = clamp(y, a.y0, a.y);
    renderLineInfo(); drawPlot();
  }
  function bindPlot() {
    const at = ev => { const r = dom.plotCanvas.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
    dom.plotCanvas.addEventListener('pointerdown', ev => {
      const L = activeLine(); if (!L) return;
      const [x, y] = at(ev), b = box(), far = L.map(q => Math.hypot(b.X(q.x) - x, b.Y(q.y) - y)), n = far.indexOf(Math.min(...far)); if (far[n] > 60) return;
      grabbed = n; lineDrag = true; dom.plotCanvas.setPointerCapture(ev.pointerId); drawPlot();
    });
    dom.plotCanvas.addEventListener('pointermove', ev => { if (!lineDrag) return; const [x, y] = at(ev), b = box(); moveLine(b.toX(x), b.toY(y)); });
    ['pointerup', 'pointercancel'].forEach(n => dom.plotCanvas.addEventListener(n, () => { lineDrag = false; }));
    dom.plotCanvas.addEventListener('keydown', ev => {
      const L = activeLine(); if (!L) return; if (L.length > 1 && /^[12]$/.test(ev.key)) { grabbed = Number(ev.key) - 1; return; }
      const { a } = box(), q = L[grabbed] || L[0], s = ev.shiftKey ? 0.05 : 0.005, d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[ev.key];
      if (d) { ev.preventDefault(); moveLine(q.x + d[0] * s * (a.x - a.x0), q.y + d[1] * s * (a.y - a.y0)); }
    });
  }
  function renderLineInfo() {
    const e = state.exam, [p, q] = { map: [1, 2], wire: [2, 1], pull: [2, 1], force: [3, 1], push: [2, 3], choke: [2, 1], charge: [0, 0] }[e.id], pair = w => ltr('(' + minus(w.x.toFixed(p)) + ',\u00a0' + w.y.toFixed(q) + ')');
    dom.lineInfo.style.setProperty('--more', prac().lines ? 2 : 0);   // room for the longest text (shared/lab.css)
    dom.lineInfo.textContent = !e.line || prac().graph === 'none' ? '' : mapped() ? t('ringAt', { a: pair(e.line[0]) }) : e.line.map((w, n) => (prac().lines ? ltr(n ? 'AC' : 'DC') + ': ' : '') + t('linePoints', { a: pair({ x: 0, y: 0 }), b: pair(w) })).join(' ');
  }
  // The compass on the paper goes where the finger is; in the practical it turns round the last dot
  function bindBench() {
    let held = false;
    const move = ev => {
      const s = state.set, r = dom.bench.getBoundingClientRect(), [X, Y, px] = s.dots ? scene.dots : scene.paper, x = ((ev.clientX - r.left) / k - X) / px, y = (Y - (ev.clientY - r.top) / k) / px;
      if (exam()) { const [a, b] = s.dots[s.dots.length - 1]; if (Math.hypot(x - a, y - b) < 0.3) return; s.turn = Math.round((Math.atan2(y - b, x - a) / K.RAD + 360) % 360); if (dom.live.querySelector('#inTurn')) dom.live.querySelector('#inTurn').value = s.turn; }
      else { s.x = K.clamp(x, -9, 9); s.y = K.clamp(y, -8, 8); ['inX', 'inY'].forEach((id, i) => { const q = dom.live.querySelector('#' + id); if (q) q.value = i ? s.y : s.x; }); }
      renderTell(); wake();
    };
    dom.bench.addEventListener('pointerdown', ev => { if (state.set.kind !== 'paper' || !open()) return; held = true; dom.bench.setPointerCapture(ev.pointerId); move(ev); });
    dom.bench.addEventListener('pointermove', ev => { if (held) move(ev); }); ['pointerup', 'pointercancel'].forEach(n => dom.bench.addEventListener(n, () => { held = false; }));
  }

  // ---------- render Practical Mode ----------
  function renderExam() {
    const e = state.exam;
    if (!e) return;
    const p = prac(), T = table(e.id);
    document.body.dataset.step = e.step; document.body.dataset.cfg = p.cfg;
    dom.examTitle.textContent = t('p.' + e.id);
    dom.stepper.querySelectorAll('.step').forEach(b => {
      const i = Number(b.dataset.step), at = STEPS().indexOf(i); show(b, at >= 0); b.querySelector('b').textContent = at + 1;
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
    dom.schematic.innerHTML = D.schematic(p.cfg, E.setupValue(e.id, e.h));
    dom.cfgText.textContent = t('cfg.' + e.id, vars()); dom.btnAuto.textContent = t('btnReadIt');
    dom.labCheck.textContent = t('lbl.' + e.id); dom.inCheck.disabled = e.passed;
    renderCheck();

    // 3 Measure
    dom.measText.textContent = t('meas.' + e.id, vars());
    fillTable(dom.examHead, dom.examBody, T.heads, e.rows.map(T.row));
    show(dom.box0, T.read.length > 0); dom.lab0.textContent = T.read[0] || ''; show(dom.box1, T.read.length > 1); dom.lab1.textContent = T.read[1] || ''; dom.entry.classList.toggle('one', T.read.length < 2);
    show(dom.boxObs, e.id === 'charge'); const saw = dom.selObs.value; dom.selObs.replaceChildren(new Option(t('pickOne'), ''), ...E.SAYS.map(v => new Option(t('saw.' + v), v))); dom.selObs.value = saw; dom.btnLog.textContent = t(e.id === 'map' ? 'btnDot' : 'btnLog');
    dom.btnUndo.disabled = !e.rows.length;
    const no = E.missing(e.id, e.rows), left = e.id === 'map' ? 0 : p.need - e.rows.length, ok = left <= 0 && !no;
    dom.needNote.textContent = ok ? t(e.id === 'map' ? 'toastHome' : 'needDone') : left > 0 ? t('needMore', { n: left }) : t(no);
    dom.needNote.className = 'note' + (ok ? ' ok' : '');
    // 4 Plot, 5 Calculate
    dom.plotText.textContent = p.graph === 'none' ? '' : t('plot.' + e.id, vars()); renderLineInfo();
    dom.plotCanvas.tabIndex = e.step === 3 ? 0 : -1;
    dom.calcText.textContent = t('calc.' + e.id, vars());
    dom.answers.textContent = '';
    p.answers(e.h).forEach(a => {
      const id = 'ans-' + a.id, now = e.answers[a.id] == null ? '' : e.answers[a.id], inp = a.list ? el('select', { id, className: 'input-ctrl' }, new Option(t('pickOne'), ''), ...a.list.map(v => new Option(named(a, v), v))) : el('input', { type: 'number', id, className: 'input-ctrl', step: 'any', min: 0, inputMode: 'decimal' });
      inp.value = now; inp.oninput = () => { e.answers[a.id] = inp.value; };
      dom.answers.append(el('div', { className: 'field' }, el('label', { className: 'field-label', htmlFor: id, textContent: titled(a) }), inp));
    });
    show(dom.examFeedback, !!e.result); show(dom.afterSubmit, !!e.result);
    if (e.result) renderFeedback();
    showSheet(e.result ? e.id : null); showTest();
  }

  // ---------- marking ----------
  // z: the value read in the set-up
  const UNIT = { rule: 'cm', newton: 'N', volt: 'V', hertz: 'Hz', angle: '°' }, vars = () => { const e = state.exam, u = UNIT[P[e.id].cfg]; return { z: tie(E.setupValue(e.id, e.h) + (u === '°' ? '' : ' ') + u) }; };
  const titled = a => (state.exam.id === 'charge' ? t('ans.ball', { b: a.id }) : t('ans.' + a.id, vars())), named = (a, v) => (v == null || v === '' ? '–' : E.CHARGES.includes(v) ? t('ch.' + v) : v);
  function submit() {
    const e = state.exam, list = prac().answers(e.h);
    if (list.some(a => (a.list ? !e.answers[a.id] : !(parseFloat(e.answers[a.id]) > 0)))) { toast(t('toastAnswers')); return; }
    e.result = {}; list.forEach(a => { e.result[a.id] = a.list ? e.answers[a.id] : parseFloat(e.answers[a.id]); });
    renderExam();
  }
  const withUnit = (x, a) => (a.list ? named(a, x) : tie(x.toFixed(a.digits) + (a.unit ? ' ' + a.unit : '')));
  function analyse() {
    const e = state.exam, p = prac(), N = [], charge = e.id === 'charge', line = charge ? null : E.drawn(e.id, e.line), best = charge ? null : E.best(e.id, e.rows, e.h), val = x => ltr({ wire: () => x.toFixed(0) + '°', pull: () => x.toFixed(1) + ' N', force: () => x.toFixed(2) + ' g', push: () => x.toFixed(2) + ' V', choke: () => x.toFixed(2) + ' A' }[e.id]());
    const mark = E.mark(e.id, e.h, e.rows, e.line, e.result, e.answers), rows = p.answers(e.h).map((a, i) => ({ a, got: e.result[a.id], err: mark.errors[i] }));
    mark.wrote.forEach(([i, n]) => { const o = e.rows[i]; N.push(e.id === 'map' ? t('fbOff', { r: i + 2 }) : charge ? t('fbSaw', { r: i + 1, a: t('saw.' + o.truth[0]), b: t('saw.' + o.r[0]) }) : t('fbWrote', { r: i + 1, a: val(o.truth[n]), b: String(o.r[n]) })); });
    mark.bare.forEach(b => N.push(t('fbBare', { b })));
    mark.off.forEach(n => N.push((p.lines ? ltr(n ? 'AC' : 'DC') + ': ' : '') + t(mapped() ? 'fbRingOff' : 'fbLineOff')));
    if (mark.wrong.includes('north')) N.push(t('fbNorth')); if (charge && mark.wrong.length) N.push(t('fbCharge'));
    rows.forEach(({ a }) => {
      if (a.list) return; const own = a.from(line, e.h), top = a.from(best, e.h), q = titled(a);
      if (own > 0 && top > 0) N.push(t(p.point ? 'fbLine' : 'fbRing', { q, a: ltr(withUnit(own, a)), b: ltr(withUnit(top, a)) }));
      if (own > 0 && mark.math.includes(a.id)) N.push(t('fbMath', { q, m: ltr(withUnit(own, a)) }));
      if (mark.coarse.includes(a.id)) N.push(t('fbRound', { q }));
    });
    N.push(t('fact.' + e.id, vars())); N.push(t(e.pred.pick === p.right ? 'fbPredYes' : 'fbPredNo', { a: '“' + t('q.' + e.id + '.' + p.right) + '”' }));
    const guess = p.guess(e.h), said = x => ltr(x + (p.unit && ' ') + p.unit);
    N.push(Math.abs(e.pred.guess / guess - 1) <= 0.02 ? t('fbPredYes', { a: said(sig(guess, 3)) }) : t('fbGuess', { a: said(sig(e.pred.guess, 4)), b: said(sig(guess, 3)) }));
    if (e.helped) N.push(t('fbHelped'));
    return { rows, notes: N, level: mark.level };
  }
  const errOf = err => (err >= 0 ? '+' : '−') + Math.abs(err).toFixed(1) + '%';
  function renderFeedback() {
    const r = analyse(), box = dom.examFeedback, good = r.level === 'good';
    box.className = 'feedback-box ' + { good: 'pass', fair: 'warn', poor: 'fail' }[r.level];
    box.textContent = '';
    r.rows.forEach(({ a, got, err }) => {
      const g = el('div', { className: 'feedback-grid' });
      [[t('fbTrue'), withUnit(a.value, a)], [t('fbCalc'), withUnit(got, a)], ...(a.list ? [] : [[t('fbErr'), errOf(err)]])].forEach(([n, v]) => g.append(el('div', {}, el('div', { textContent: n }), el('strong', { className: a.list ? '' : 'num', textContent: v }))));
      if (r.rows.length > 1) box.append(el('div', { className: 'which', textContent: titled(a) }));
      box.append(g);
    });
    if (good) box.append(el('div', { textContent: prac().tol ? t('fbGood', { n: prac().tol[0] }) : t('fbAll') }));
    box.append(el('ul', {}, ...r.notes.map(n => el('li', { textContent: n }))));
  }  // The finished practical for the printed sheet (shared/sheet.js)
  const said = (a, x) => (a.list ? named(a, x) : ltr(withUnit(x, a)));
  function sheetData() {
    const e = state.exam, T = table(e.id);
    return {
      id: e.id, title: t('p.' + e.id), aim: t('aim.' + e.id, vars()),
      tables: [{ heads: ['#', ...T.heads], rows: e.rows.map((o, i) => [i + 1, ...T.row(o, i)]) }],
      graphs: prac().graph === 'none' ? [] : [dom.plotCanvas.toDataURL()], calc: [dom.lineInfo.textContent, dom.calcText.textContent],
      results: analyse().rows.map(({ a, got, err }) => [[titled(a), said(a, got)], [t('fbTrue'), said(a, a.value)], ...(a.list ? [] : [[t('fbErr'), ltr(err.toFixed(1) + '%')]])])
    };
  }
  function labSheet() {
    const e = state.exam, r = analyse(), T = table(e.id), out = [t('p.' + e.id), t('aim.' + e.id, vars()), '', T.heads.join('\t')];
    e.rows.forEach((o, i) => out.push(T.row(o, i).join('\t')));
    out.push('', dom.calcText.textContent);
    r.rows.forEach(({ a, got, err }) => out.push(titled(a) + ': ' + iso(said(a, got)), t('fbTrue') + ': ' + iso(said(a, a.value)), ...(a.list ? [] : [t('fbErr') + ': ' + iso(err.toFixed(1) + '%')])));
    out.push('', ...r.notes.map(n => '- ' + n));
    return out.join('\n');
  }

  // ---------- modes and language ----------
  // A run that was not finished starts again
  const still = s => s && Object.assign({}, s, s.phase === 'running' ? { phase: 'ready', time: 0 } : null);
  function setMode(mode, practical) {
    if (state.set && running()) state.set = still(state.set);
    if (state.mode === 'explore') state.exploreSet = state.set; else if (state.exam) state.exam.set = state.set;
    state.mode = mode; document.body.dataset.mode = mode;
    const ex = mode === 'exam';
    [[dom.tabExplore, !ex], [dom.tabExam, ex]].forEach(([b, on]) => { b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); });
    show(dom.panelExam, ex); show(dom.panelParts, !ex);
    if (ex) { if (!state.exam || practical) newExam(practical || 'map'); else state.set = state.exam.set; } else state.set = state.exploreSet;
    everything();
  }
  function everything() { renderExplore(); renderExam(); renderControls(); wake(); drawPlot(); }
  function applyLanguage() { I18N.apply(STR, state.lang); document.title = I18N.plain(STR, state.lang, 'appTitle'); everything(); }

  function bind() {
    dom.langSelect.addEventListener('change', e => { state.lang = e.target.value; I18N.save(state.lang); applyLanguage(); });
    [dom.tabExplore, dom.tabExam].forEach(b => b.addEventListener('click', () => { if (state.mode !== b.dataset.mode) setMode(b.dataset.mode); }));
    dom.btnGo.addEventListener('click', go); dom.btnReset.addEventListener('click', again);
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
    bindPlot(); bindBench();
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
    name: 'magnets', v: 1, link: wanted, explore: !!link && link[1] === 'try',
    pack: () => state.exam && { exam: Object.assign({}, state.exam, { set: still(exam() ? state.set : state.exam.set) }) },
    open(work, on) { if (!P[work.exam.id]) throw new Error('unknown practical'); state.exam = work.exam; if (on) setMode('exam'); else renderExam(); },
    again() { newExam(state.exam.id); everything(); toast(t('toastNew')); }
  });
  if (wanted && !opened) setMode('exam', wanted);

  // ---------- Discover: puzzles for ages 9 to 14, on the same bench ----------
  function openBench(s) { state.set = state.exploreSet = E.bench(still(s)); renderControls(); renderExplore(); drawPlot(); wake(); }
  const put = over => openBench(E.bench(over));  const PUZZLES = [
    { id: 'same', mix: ['neg', 'pos', 'none'], hide: '#panelParts', set: (ball, name) => put({ kind: 'scope', ball, name, Q: -0.6 }), tested: () => state.set.near },
    { id: 'round', set: () => put({ kind: 'wire', I: 4, far: 4 }), check: () => (state.set.way === 'up' ? 'd.round.same' : state.set.I > 0 ? null : 'd.round.off') },
    { id: 'hold', set: () => put({ kind: 'pull', N: 100, I: 1, core: 'none' }), check: () => { const s = state.set; return s.I > 1.5 ? 'd.hold.hot' : s.phase !== 'stopped' ? 'd.hold.wait' : K.pull(s) >= 2.5 ? null : s.core === 'none' ? 'd.hold.core' : 'd.hold.weak'; } },
    { id: 'left', set: () => put({ kind: 'push', v: 0.2, N: 200 }), check: () => { const s = state.set; return s.time === 0 || K.peak(s) === 0 ? 'd.left.wait' : s.lead === 'N' ? 'd.left.right' : Math.abs(K.peak(s)) < 0.3 ? 'd.left.small' : null; } },
    { id: 'light', set: () => put({ kind: 'force', I: 2, B: 40 }), check: () => (!state.set.I ? 'd.light.off' : K.push(state.set) > 0 ? 'd.light.more' : K.push(state.set) > -2 ? 'd.light.little' : null) }
  ];
  window.OfflineDiscover.start({
    name: 'magnets', t, puzzles: PUZZLES, hide: '#hint, #real, #readouts, #panelPlot, #panelLedger, #btnRecord, #selKindBox',
    safe: true, explore: () => { if (exam()) setMode('explore'); }, pack: () => still(state.set), open: openBench
  });
  new ResizeObserver(resize).observe(dom.bench);
  new ResizeObserver(() => drawPlot()).observe(dom.panelPlot);
  if (document.fonts && document.fonts.load) document.fonts.load('600 14px "OL Barlow"').then(resize, () => {});
  window.magnets = { state, K, E };   // for the browser checks
})();
