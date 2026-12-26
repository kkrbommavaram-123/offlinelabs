/* Springs and fluids: seven benches, their scales, the stopwatch, the graph and Practical Mode.
   Physics comes from FluidKernel, set-ups and marking from FluidPracticals, pictures from FluidDraw.
   All text comes from the JSON block with id "i18n". */
(function () {
  const K = window.FluidKernel, E = window.FluidPracticals, D = window.FluidDraw;
  const STR = window.OfflinePack.unpack(JSON.parse(document.getElementById('i18n').textContent));
  const I18N = window.OfflineI18n, P = E.PRACTICALS;
  const dom = {};
  document.querySelectorAll('[id]').forEach(e => { dom[e.id] = e; });

  const state = { lang: I18N.saved(STR), mode: 'explore', set: null, exploreSet: null, exam: null, ledger: [] };

  // ---------- text ----------
  const t = (key, vars) => I18N.text(STR, state.lang, key, vars).replace(/(\d) (?=(?:mm|cm|cm³|m|mL|N|mN|kPa|Pa|kg|g|s)(?![A-Za-z]))/g, '$1\u00a0');   // a number stays on one line with its unit
  const showSheet = window.OfflineSheet.start({ t: (key, vars) => t(key, vars), data: () => sheetData() });
  const showTest = window.OfflineTest.start({   // a teacher's test (shared/testmode.js)
    name: 'fluids', practicals: /*@UNKNOWNS@*/, t: (key, vars) => t(key, vars), exam: () => state.exam, data: () => sheetData(), notes: () => analyse().notes,
    make: (id, rnd) => P[id].make(rnd), begin: (id, h) => { newExam(id, h); everything(); }
  });
  const iso = s => I18N.isolate(s, state.lang);
  const tie = s => String(s).replace(/(\d|g) (?=[°A-Za-z])/g, '$1\u00a0');   // a number stays on one line with its unit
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

  // ---------- the ball and the stopwatch ----------
  // One button: let go, start the watch at the upper mark, stop it at the lower one. Nothing moves while the page is not looked at.
  const LONGEST = 120, running = () => state.set.phase === 'running';
  function go() {
    const s = state.set;
    if (s.phase === 'ready') { s.phase = 'running'; s.time = 0; s.watch = 0; }
    else if (s.phase === 'running' && s.on) { s.on = false; s.phase = 'stopped'; }
    else if (s.phase === 'running' && !s.watch) s.on = true;
    else again();
    renderMotion(); wake();
  }
  function again() { Object.assign(state.set, { time: 0, watch: 0, on: false, phase: 'ready' }); lively = clock + 5; renderMotion(); wake(); }
  function change(f) { f(state.set); again(); renderControls(); renderExplore(); drawPlot(); }

  // ---------- painting ----------
  let scene = D.TALL, k = 1, dpr = 1, asked = false, last = 0, clock = 0, roomFor = null, lively = 5;   // lively: until when the particles of the gas move, to spare the battery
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
  function tick(now) {
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)), s = state.set; last = now; clock += dt;
    if (running()) {
      s.time += dt * s.speed; if (s.on) s.watch += dt * s.speed;
      if (s.watch > LONGEST || (!s.on && K.ballAt(s, s.time) >= K.MARKS.foot)) { s.on = false; s.phase = 'stopped'; renderMotion(); }
    }
    paint();
    if (running() || (['gas', 'warm'].includes(s.kind) && !calm && clock < lively)) requestAnimationFrame(tick); else asked = false;
  }
  function paint() {
    const s = state.set, g = scene, c = ctx, time = calm ? 0 : clock;
    if (roomFor !== g) { roomFor = g; D.room(bgCtx, g); }
    c.clearRect(0, 0, g.w, g.h);
    const to = D[s.kind + 'Bench'](c, g, s, time); D.view(c, g, s, to); if (s.kind === 'ball') D.watch(c, g, s.watch, s.on);
    if (!exam()) updateReadouts();
  }
  const READ = { spring: ['outLoad', 'outStretch', 'outStiff'], float: ['outWeight', 'outUp', 'outBalance'], ball: ['outRadius', 'outFall', 'outThick'], tube: ['outBore', 'outClimb', 'outTension'], gas: ['outP', 'outV', 'outPV'], warm: ['propTemp', 'outLong', 'outShare'], density: ['outMass', 'outVolume', 'outDensity'] };
  function updateReadouts() {
    const s = state.set, N = x => x.toFixed(2) + ' N';
    const v = { spring: () => [N(K.load(s)), K.stretch(s).toFixed(1) + ' cm', K.springK(s).toFixed(0) + ' N/m'], float: () => [N(K.weight(s)), N(K.upthrust(s)), N(K.balance(s))], ball: () => [s.r + ' mm', K.fall(s).toFixed(2) + ' cm/s', K.eta(s) + ' Pa s'], tube: () => [s.bore + ' mm', K.climb(s).toFixed(2).replace('-', '−') + ' cm', K.tension(s) + ' mN/m'], gas: () => [K.pressure(s).toFixed(0) + ' kPa', s.gasV + ' mL', (K.pressure(s) * s.gasV / 1000).toFixed(2) + ' J'], warm: () => [s.bath + ' °C', K.airLength(s).toFixed(2) + ' cm', (K.airLength(s) / (s.bath - K.ZERO)).toFixed(4) + ' cm/K'], density: () => [K.mass(s).toFixed(1) + ' g', s.size + ' cm³', K.METALS[s.metal].toFixed(1) + ' g/cm³'] }[s.kind]();
    dom.readouts.querySelectorAll('output').forEach((o, n) => { const q = tie(v[n]); if (o.textContent !== q) o.textContent = q; });
  }

  // ---------- controls under the bench ----------
  const seg = (list, now, f, cls = '') => el('div', { className: 'segmented ' + cls }, ...list.map(([v, name]) => { const b = el('button', { className: 'seg-btn' + (v === now ? ' active' : ''), textContent: name, onclick: () => f(v) }); b.setAttribute('aria-pressed', v === now); return b; }));
  const label = (id, v) => ({ spring: [v, 'g'], float: [Math.round(Math.min(1, v) * 120) + (v > 1 ? ' ↓' : ''), 'cm³'], ball: [v, 'mm'], tube: [v, 'mm'], gas: [v, 'mL'], warm: [v, ltr('°C')], density: [v, t('colBlock')] }[id]);
  const choice = (big, small, on, f) => { const x = el('button', { className: 'bob-btn' + (on ? ' active' : ''), onclick: f }, el('b', { className: 'num', textContent: big }), small); x.setAttribute('aria-pressed', on); return x; };
  function renderControls() {
    const s = state.set, live = dom.live, id = exam() && state.exam.id; live.textContent = '';
    const row = (key, list) => live.append(el('div', {}, el('span', { className: 'flow-label', textContent: t(key) }), el('div', { className: 'bobs' }, ...list)));
    if (open()) {
      if (id) row('do.' + id, prac().list.map(v => { const [big, small] = label(id, v); return choice(big, small, s[prac().field] === v, () => change(q => { q[prac().field] = v; q.where = 'pan'; })); }));   // another block is weighed first, while it is dry
      if (id === 'density') live.append(el('div', {}, el('span', { className: 'flow-label', textContent: t('propWhere') }), seg(['pan', 'water'].map(v => [v, t('where.' + v)]), s.where, v => change(q => { q.where = v; }), 'two')));
      if (s.kind === 'ball') live.append(el('div', { className: 'live-row' }, el('span', { className: 'flow-label', textContent: t('speed') }), seg([1, 2, 4].map(v => [v, ltr('×' + v)]), s.speed, v => { s.speed = v; renderControls(); }, 'three')));
    }
    show(dom.hint, open()); dom.hint.textContent = t('hint.' + s.kind); show(dom.real, open()); dom.real.textContent = t('real.' + s.kind);
    show(dom.entry, exam() && state.exam.step === 2); show(dom.readouts, !exam()); show(dom.btnRecord, !exam());
    renderMotion();
  }
  function renderMotion() {
    const s = state.set, on = open() && s.kind === 'ball'; show(dom.motion, on); if (!on) return;
    dom.btnGo.textContent = t(s.phase === 'ready' ? 'btnDrop' : s.phase === 'running' && s.on ? 'btnStop' : s.phase === 'running' && !s.watch ? 'btnStart' : 'btnAgain');
    dom.btnGo.classList.toggle('stop', s.on);
  }

  // ---------- tables shared by both modes ----------
  const TABLE = {   // what each row is about, how it is written, the name of the value read, the worked-out columns
    spring: { about: 'm (g)', read: 'colPointer', short: 'L (cm)', more: ['x (cm)', 'F (N)'], work: q => [q.x.toFixed(2), q.y.toFixed(2)] },
    float: { about: 'V (cm³)', name: o => label('float', o.x)[0], read: 'colBalance', short: 'F (N)', more: ['U (N)'], work: q => [q.y.toFixed(2)] },
    ball: { about: 'r (mm)', read: 'colTime', short: 't (s)', more: ['r² (mm²)', 'v (cm/s)'], work: q => [q.x.toFixed(2), q.y.toFixed(2)] },
    tube: { about: 'r (mm)', read: 'colHeight', short: 'h (cm)', more: ['1/r (1/mm)'], work: q => [q.x.toFixed(2)] },
    gas: { about: 'V (mL)', read: 'colPressure', short: 'P (kPa)', more: ['1/V (1/mL)'], work: q => [q.x.toFixed(4)] },
    warm: { about: 't (°C)', read: 'colLong', short: 'L (cm)', more: [], work: () => [] },
    density: { about: 'colBlock', read: 'colMass', short: 'm (g)', second: 'colLevel', more: ['V₁ (mL)', 'V (cm³)'], work: (q, o) => [String(o.r[1]), q.x.toFixed(1)] }
  };
  function table(id) {
    const T = TABLE[id], p = P[id];
    return { read: t(T.read), second: T.second && t(T.second), heads: [T.about === 'colBlock' ? t(T.about) : ltr(T.about), ...[T.short, ...T.more].map(ltr)], row: o => [String(T.name ? T.name(o) : o.x), String(o.r[0]), ...T.work(p.point(o, state.exam.h), o)] };
  }
  const cells = list => { const tr = el('tr'); list.forEach(c => tr.append(el('td', { className: /^[\d.–]/.test(c) ? 'num' : '', textContent: c }))); return tr; };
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
    spring: { x: s => K.stretch(s), y: s => K.load(s), names: ['x (cm)', 'F (N)'], size: [20, 3] }, float: { x: s => K.under(s) * s.volume, y: s => K.upthrust(s), names: ['V (cm³)', 'U (N)'], size: [110, 1.4] },
    ball: { x: s => s.r * s.r, y: s => K.MARKS.gap / s.watch, names: ['r² (mm²)', 'v (cm/s)'], size: [5, 6] }, tube: { x: s => 1 / s.bore, y: s => K.climb(s), names: ['1/r (1/mm)', 'h (cm)'], size: [6, 8] }, gas: { x: s => 1 / s.gasV, y: s => K.pressure(s), names: ['1/V (1/mL)', 'P (kPa)'], size: [0.06, 300] },
    warm: { x: s => s.bath, y: s => K.airLength(s), names: ['t (°C)', 'L (cm)'], size: [100, 20], from: -300 },
    density: { x: s => s.size, y: s => K.mass(s), names: ['V (cm³)', 'm (g)'], size: [35, 600] }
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
    words('selKind', 'propKind', 'kind.', Object.keys(READ), 'kind');
    if (s.kind === 'spring') { words('selSpring', 'propSpring', 'k.', ['soft', 'medium', 'stiff'], 'spring'); words('selWay', 'propWay', 'way.', ['one', 'series', 'parallel'], 'way'); numbers('selMass', 'propMass', [0, ...E.MASSES], 'g', 'mass'); }
    if (s.kind === 'float') { words('selBlock', 'propBlock', 'b.', ['wood', 'aluminium', 'iron'], 'block'); words('selLiquid', 'propLiquid', 'l.', ['water', 'salt', 'alcohol', 'oil', 'glycerine'], 'liquid'); choose('selDip', 'propDip', [0, ...E.DIPS].map(v => [v, v > 1 ? t('deeper') : v * 100 + '%']), s.dip, v => change(q => { q.dip = Number(v); })); }
    if (s.kind === 'ball') { words('selThick', 'propLiquid', 'l.', ['glycerine', 'syrup', 'castor'], 'thick'); words('selBall', 'propBall', 'o.', ['steel', 'glass'], 'ball'); numbers('selR', 'propR', E.RADII, 'mm', 'r'); }
    if (s.kind === 'tube') { words('selWet', 'propLiquid', 'l.', ['water', 'soap', 'ethanol', 'mercury'], 'wet'); numbers('selBore', 'propBore', E.BORES, 'mm', 'bore'); }
    if (s.kind === 'gas') { numbers('selV', 'propV', [20, 25, 30, 40, 50, 60], 'mL', 'gasV'); numbers('selT', 'propTemp', [0, 20, 40, 60], '°C', 't'); }
    if (s.kind === 'warm') { numbers('selBath', 'propTemp', [0, ...E.BATHS, 95], '°C', 'bath'); numbers('selAir', 'propAir', [9, 12, 15], 'cm', 'air'); }
    if (s.kind === 'density') { words('selMetal', 'propMetal', 'b.', Object.keys(K.METALS), 'metal'); numbers('selSize', 'propSize', E.SIZES, 'cm³', 'size'); words('selWhere', 'propWhere', 'where.', ['pan', 'water'], 'where'); }
    dom.readouts.replaceChildren(...READ[s.kind].map(q => el('div', {}, el('span', { textContent: t(q) }), el('output', {})))); if (!exam()) updateReadouts();
    const rows = state.ledger.filter(q => q.kind === s.kind), F = FREE[s.kind], n = s.kind === 'gas' ? 4 : s.kind === 'warm' || s.kind === 'density' ? 0 : 2;
    show(dom.panelLedger, !exam()); fillTable(dom.ledgerHead, dom.ledgerBody, F.names.map(ltr), rows.map(q => [q.x.toFixed(n), q.y.toFixed(2).replace('-', '−')]), true);
  }
  function record() {
    const s = state.set, F = FREE[s.kind];
    if (s.kind === 'ball' && (s.on || !s.watch)) { toast(t('toastWatch')); return; }
    state.ledger.push({ kind: s.kind, x: F.x(s), y: F.y(s) }); renderExplore(); drawPlot(); toast(t('toastRecorded'));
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
    if (n !== 2 && running()) state.set.phase = 'stopped';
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
    dom.inCheck.value = String(Number(E.setupValue(e.id, e.h).toFixed(e.id === 'gas' ? 0 : 2)));
    e.helped = true; e.checked = null; renderCheck(); toast(t('toastAuto'));
  }
  function logRow() {
    const e = state.exam, s = state.set, p = prac(), v = parseFloat(dom.in0.value), x = s[p.field];
    if (!p.list.includes(x)) { toast(t('toastChoose')); return; }
    if (s.kind === 'ball' && (s.on || !s.watch)) { toast(t('toastWatch')); return; }
    const two = !!TABLE[e.id].second, w = parseFloat(dom.in1.value);
    if (!(v > 0) || (two && !(w > 0))) { toast(t('toastNeed')); return; }
    if (two && w <= e.h.start) { toast(t('toastLevel', vars())); return; }   // the rise instead of the level
    if (e.rows.some(o => o.x === x)) { toast(t('toastSame')); return; }
    e.rows.push({ x, r: two ? [v, w] : [v], truth: s.kind === 'ball' ? s.watch : E.reading(s), due: s.kind === 'ball' ? E.reading(s) : null });
    e.line = null; e.result = null; setLimit(); dom.in0.value = dom.in1.value = ''; if (s.kind === 'ball') again();
    everything(); toast(t('toastRow', { n: e.rows.length }));
  }
  function undo() { const e = state.exam; e.rows.pop(); e.line = null; e.result = null; setLimit(); everything(); }
  function toPlot() {
    const no = E.missing(state.exam.id, state.exam.rows);
    if (no) { toast(t(no)); return; }
    state.exam.finished = true; setLimit(); goStep(3);
  }

  // ---------- graph ----------
  const points = () => state.exam.rows.map(o => prac().point(o, state.exam.h));
  function graph() {
    if (exam()) { const p = prac(); return { pts: points(), a: p.range(state.exam.rows, state.exam.h) }; }
    const F = FREE[kind()], pts = state.ledger.filter(q => q.kind === kind()), up = Math.max(F.size[1], ...pts.map(q => q.y * 1.1)), low = pts.some(q => q.y < 0) ? -4 : 0;
    return { pts, a: { x0: F.from || 0, x: Math.max(F.size[0], ...pts.map(q => q.x * 1.1)), y0: low, y: up, xl: F.names[0], yl: F.names[1] } };
  }
  const startLine = () => E.start(state.exam.id, state.exam.rows, state.exam.h);
  function plotBox(a) {
    const W = dom.plotCanvas.clientWidth, H = dom.plotCanvas.clientHeight, pad = { l: 52, r: 14, t: 12, b: 46 }, w = W - pad.l - pad.r, h = H - pad.t - pad.b;
    return { a, W, H, pad, w, h, X: v => pad.l + (v - a.x0) / (a.x - a.x0) * w, Y: v => pad.t + h - (v - a.y0) / (a.y - a.y0) * h, toX: q => a.x0 + (q - pad.l) / w * (a.x - a.x0), toY: q => a.y0 + (pad.t + h - q) / h * (a.y - a.y0) };
  }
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
    each(a.x0, a.x, sx, v => D.text(c, minus(sig(v, 6)), b.X(v), foot + 14, 13, '#46606a')); each(a.y0, a.y, sy, v => D.text(c, sig(v), pad.l - 6, b.Y(v), 13, '#46606a', 'right'));
    D.text(c, a.xl, right, H - 14, 14, '#10282f', 'right');
    c.save(); c.translate(11, pad.t + b.h / 2); c.rotate(-Math.PI / 2); D.text(c, a.yl, 0, 0, 14, '#10282f'); c.restore();
    D.line(c, [[pad.l, pad.t], [pad.l, foot], [right, foot]], '#10282f', 1.6);
    if (a.x0 < 0) { c.setLineDash([4, 4]); D.line(c, [[b.X(0), pad.t], [b.X(0), foot]], '#46606a', 1.2); c.setLineDash([]); }   // 0 °C
    c.save(); c.beginPath(); c.rect(pad.l - 7, pad.t - 7, b.w + 14, b.h + 14); c.clip();
    pts.forEach(q => { D.disc(c, b.X(q.x), b.Y(q.y), 5.6, '#fff'); D.disc(c, b.X(q.x), b.Y(q.y), 4.2, TEAL); });
    if (!exam()) dom.plotLegend.textContent = t('plot.free.' + kind());
    else {
      const e = state.exam, L = e.step >= 3 && e.line; dom.plotLegend.textContent = '';
      if (L) {
        const { m, c: o } = lineOf(L);
        D.line(c, [[pad.l, b.Y(o + m * a.x0)], [right, b.Y(o + m * a.x)]], PINK, 2);
        if (e.step === 3) L.forEach((q, n) => { if (fixed(n)) return; D.disc(c, b.X(q.x), b.Y(q.y), 12, 'rgba(196,18,106,.2)'); c.lineWidth = n === lineEnd ? 4 : 2.6; c.strokeStyle = PINK; c.beginPath(); c.arc(b.X(q.x), b.Y(q.y), 7.5, 0, 7); c.stroke(); });
      }
    }
    c.restore();
  }
  let lineEnd = 0, lineDrag = false;
  const activeLine = () => exam() && state.exam.step === 3 && state.exam.line;
  const slides = n => n === 0 && prac().line === 'axis';   // this end stays on the axis, where the length is zero
  const fixed = n => n === 0 && !slides(n);                 // every other line in this lab leaves from zero
  function moveLine(x, y) {
    const L = activeLine(), a = graph().a, q = L[lineEnd] || L[0], o = L[1 - lineEnd];
    const nx = clamp(x, a.x0, a.x); if (o && Math.abs(nx - o.x) < (a.x - a.x0) * 0.02) return; q.x = nx;
    q.y = slides(lineEnd) ? a.y0 : clamp(y, a.y0, a.y);
    renderLineInfo(); drawPlot();
  }
  function bindPlot() {
    const at = ev => { const r = dom.plotCanvas.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
    dom.plotCanvas.addEventListener('pointerdown', ev => {
      const L = activeLine(); if (!L) return;
      const [x, y] = at(ev), b = plotBox(graph().a), d = L.map((q, n) => (fixed(n) ? 1e9 : L.length > 1 ? Math.hypot(b.X(q.x) - x, b.Y(q.y) - y) : Math.abs(b.X(q.x) - x)));
      if (Math.min(...d) > 60) return;
      lineEnd = d.length < 2 || d[0] <= d[1] ? 0 : 1; lineDrag = true;
      dom.plotCanvas.setPointerCapture(ev.pointerId); drawPlot();
    });
    dom.plotCanvas.addEventListener('pointermove', ev => { if (!lineDrag) return; const [x, y] = at(ev), b = plotBox(graph().a); moveLine(b.toX(x), b.toY(y)); });
    ['pointerup', 'pointercancel'].forEach(n => dom.plotCanvas.addEventListener(n, () => { lineDrag = false; }));
    dom.plotCanvas.addEventListener('keydown', ev => {
      const L = activeLine(); if (!L) return;
      if (fixed(lineEnd) || !L[lineEnd]) lineEnd = L.length - 1;
      const a = graph().a, q = L[lineEnd], s = ev.shiftKey ? 0.05 : 0.005, d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[ev.key];
      if (d) { ev.preventDefault(); moveLine(q.x + d[0] * s * (a.x - a.x0), q.y + d[1] * s * (a.y - a.y0)); }
      else if ((ev.key === 'Enter' || ev.key === ' ') && L.length > 1 && !fixed(0)) { ev.preventDefault(); lineEnd = 1 - lineEnd; drawPlot(); }
    });
  }
  const lineOf = L => E.drawn(state.exam.id, L);
  function renderLineInfo() {
    const L = state.exam.line, [p, q] = { spring: [1, 2], float: [1, 2], ball: [2, 2], tube: [2, 2], gas: [4, 0], warm: [0, 1], density: [1, 1] }[state.exam.id], pair = w => ltr('(' + minus(w.x.toFixed(p)) + ',\u00a0' + w.y.toFixed(q) + ')');
    dom.lineInfo.textContent = L ? t('linePoints', { a: pair(L[0]), b: pair(L[1]) }) : '';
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
    dom.schematic.innerHTML = { spring: D.ruled, float: D.newtons, ball: D.gauge, tube: D.meniscus, gas: D.dial, warm: D.thermo, density: D.cylinder }[e.id](E.setupValue(e.id, e.h));
    dom.cfgText.textContent = t('cfg.' + e.id); dom.btnAuto.textContent = t('btnReadIt');
    dom.labCheck.textContent = t('lbl.' + e.id); dom.inCheck.disabled = e.passed;
    renderCheck();

    // 3 Measure
    dom.measText.textContent = t('meas.' + e.id, vars());
    fillTable(dom.examHead, dom.examBody, T.heads, e.rows.map(T.row));
    dom.lab0.textContent = T.read; dom.lab1.textContent = T.second || ''; show(dom.box1, !!T.second); dom.entry.classList.toggle('one', !T.second);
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
      const id = 'ans-' + a.id, inp = el('input', { type: 'number', id, className: 'input-ctrl', step: 'any', min: a.signed ? '' : 0, inputMode: 'decimal', value: e.answers[a.id] == null ? '' : e.answers[a.id] });
      inp.oninput = () => { e.answers[a.id] = inp.value; };
      dom.answers.append(el('div', { className: 'field' }, el('label', { className: 'field-label', htmlFor: id, textContent: t('ans.' + a.id, vars()) }), inp));
    });
    show(dom.examFeedback, !!e.result); show(dom.afterSubmit, !!e.result);
    if (e.result) renderFeedback();
    showSheet(e.result ? e.id : null); showTest();
  }

  // ---------- marking ----------
  const vars = () => { const h = state.exam.h; return { v: ltr((h.ask || 0) + (state.exam.id === 'warm' ? ' °C' : ' mL')), z: ltr((h.zero || h.weight || h.start || 0) + (h.zero ? ' cm' : h.start ? ' mL' : ' N')), m: h.metal ? t('b.' + h.metal) : '', c: K.stokes({ ball: 'steel', thick: 'glycerine' }).toFixed(2) }; };
  function submit() {
    const e = state.exam, list = prac().answers(e.h);
    if (list.some(a => !(E.number(a, e.answers[a.id]) > 0))) { toast(t('toastAnswers')); return; }
    e.result = {}; list.forEach(a => { e.result[a.id] = E.number(a, e.answers[a.id]); });
    renderExam();
  }
  const withUnit = (x, a) => tie(x.toFixed(a.digits) + (a.unit ? ' ' + a.unit : ''));
  function analyse() {
    const e = state.exam, p = prac(), N = [], off = E.away(e.id, e.rows, e.h, e.line), line = lineOf(e.line), best = E.bestLine(e.id, points()), unit = { spring: 'cm', float: 'N', ball: 's', tube: 'cm', gas: 'kPa', warm: 'cm', density: ['g', 'mL'] }[e.id], each = (v, n) => (Array.isArray(v) ? v[n] : v), val = (x, n) => ltr(x.toFixed(e.id === 'gas' ? 0 : e.id === 'density' ? 1 : 2) + ' ' + each(unit, n));
    const rowsOf = f => e.rows.map((o, i) => [i + 1, o]).filter(([, o]) => f(o));
    const rows = p.answers(e.h).map(a => ({ a, got: e.result[a.id], err: (e.result[a.id] / a.value - 1) * 100 }));
    rowsOf(o => o.due && Math.abs(o.truth - o.due) > Math.max(0.35, 0.05 * o.due)).forEach(([i, o]) => N.push(t('fbBall', { r: i, a: val(o.truth), b: val(o.due) })));   // was the watch started and stopped at the marks?
    rowsOf(() => true).forEach(([i, o]) => o.r.forEach((v, n) => { const is = each(o.truth, n); if (Math.abs(v - is) > each(p.read, n)) N.push(t('fbWrote', { r: i, a: val(is, n), b: String(v) })); }));
    let slip = false;   // an answer that follows neither from the student's own line nor from the best one is never good work
    rows.forEach(({ a, got }) => {
      const own = a.from(line, e.h), top = a.from(best, e.h), q = t('ans.' + a.id, vars()), fits = (v, part) => Math.abs(got - v) <= part * v + 0.5 * 10 ** -a.digits || got === Number(v.toPrecision(2));   // rounded, perhaps to two figures
      if (own > 0 && top > 0) N.push(t('fbLine', { q, a: ltr(withUnit(own, a)), b: ltr(withUnit(top, a)) }));
      if (own > 0 && !fits(own, 0.03) && !fits(top, off ? 0.05 : 0.03)) { slip = true; N.push(t('fbMath', { q, m: ltr(withUnit(own, a)) })); }
    });
    if (off) N.push(t('fbLineOff'));
    N.push(t('fact.' + e.id, vars())); N.push(t(e.pred.pick === p.right ? 'fbPredYes' : 'fbPredNo', { a: '“' + t('q.' + e.id + '.' + p.right) + '”' }));
    const guess = p.guess(e.h), said = x => ltr((x + ' ' + p.unit).trim());
    N.push(Math.abs(e.pred.guess / guess - 1) <= 0.02 ? t('fbPredYes', { a: said(sig(guess, 3)) }) : t('fbGuess', { a: said(sig(e.pred.guess, 4)), b: said(sig(guess, 3)) }));
    if (e.helped) N.push(t('fbHelped'));
    return { rows, notes: N, off, slip };
  }
  function renderFeedback() {
    const r = analyse(), box = dom.examFeedback, worst = Math.max(...r.rows.map(x => Math.abs(x.err))), [good, fair] = prac().tol, ok = worst <= good && !r.off && !r.slip;
    box.className = 'feedback-box ' + (ok ? 'pass' : worst <= fair ? 'warn' : 'fail');
    box.textContent = '';
    r.rows.forEach(({ a, got, err }) => {
      const g = el('div', { className: 'feedback-grid' });
      [[t('fbTrue'), withUnit(a.value, a)], [t('fbCalc'), withUnit(got, a)], [t('fbErr'), (err >= 0 ? '+' : '−') + Math.abs(err).toFixed(1) + '%']].forEach(([n, v]) => g.append(el('div', {}, el('div', { textContent: n }), el('strong', { className: 'num', textContent: v }))));
      if (r.rows.length > 1) box.append(el('div', { className: 'which', textContent: t('ans.' + a.id, vars()) }));
      box.append(g);
    });
    if (ok) box.append(el('div', { textContent: t('fbGood', { n: good }) }));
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
  function setMode(mode, practical) {
    if (state.set && running()) state.set.phase = 'stopped';
    if (state.mode === 'explore') state.exploreSet = state.set; else if (state.exam) state.exam.set = state.set;
    state.mode = mode; document.body.dataset.mode = mode;
    const ex = mode === 'exam';
    [[dom.tabExplore, !ex], [dom.tabExam, ex]].forEach(([b, on]) => { b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); });
    show(dom.panelExam, ex); show(dom.panelParts, !ex);
    if (ex) { if (!state.exam || practical) newExam(practical || 'spring'); else state.set = state.exam.set; } else state.set = state.exploreSet;
    everything();
  }
  function everything() { renderExplore(); renderExam(); renderControls(); wake(); drawPlot(); }
  function applyLanguage() { I18N.apply(STR, state.lang); document.title = I18N.plain(STR, state.lang, 'appTitle'); everything(); }

  function bind() {
    dom.langSelect.addEventListener('change', e => { state.lang = e.target.value; I18N.save(state.lang); applyLanguage(); });
    [dom.tabExplore, dom.tabExam].forEach(b => b.addEventListener('click', () => { if (state.mode !== b.dataset.mode) setMode(b.dataset.mode); }));
    dom.btnGo.addEventListener('click', go);
    dom.btnRecord.addEventListener('click', record);
    dom.btnClear.addEventListener('click', () => { state.ledger = state.ledger.filter(r => r.kind !== state.set.kind); renderExplore(); drawPlot(); });

    dom.selPractical.addEventListener('change', e => { newExam(e.target.value); everything(); });
    dom.btnNew.addEventListener('click', () => { newExam(state.exam.id); everything(); toast(t('toastNew')); });
    dom.stepper.addEventListener('click', e => { const b = e.target.closest('.step'); if (b && !b.disabled) goStep(Number(b.dataset.step)); });
    dom.btnLock.addEventListener('click', lock); dom.btnCheck.addEventListener('click', checkSetup); dom.btnAuto.addEventListener('click', helpSetup);
    dom.btnLog.addEventListener('click', logRow);
    dom.in0.addEventListener('keydown', e => { if (e.key !== 'Enter') return; if (TABLE[state.exam.id].second && !dom.in1.value) dom.in1.focus(); else logRow(); });
    dom.in1.addEventListener('keydown', e => { if (e.key === 'Enter') logRow(); });
    dom.inCheck.addEventListener('keydown', e => { if (e.key === 'Enter') checkSetup(); });
    dom.btnUndo.addEventListener('click', undo); dom.btnToPlot.addEventListener('click', toPlot);
    dom.btnToCalc.addEventListener('click', () => goStep(4)); dom.btnSubmit.addEventListener('click', submit);
    dom.btnCopy.addEventListener('click', () => { try { navigator.clipboard.writeText(labSheet()).then(() => toast(t('toastCopied')), () => toast(t('toastCopyFailed'))); } catch (x) { toast(t('toastCopyFailed')); } });
    bindPlot();
  }

  // ---------- start ----------
  I18N.menu(dom.langSelect, STR, state.lang);
  const link = /^#(practical|try)-(\w+)$/.exec(location.hash);   // the library links straight to one practical, or to one bench
  state.set = state.exploreSet = E.bench(); if (link && link[1] === 'try' && READ[link[2]]) state.set.kind = link[2];
  bind();
  setMode('explore');
  resize();
  applyLanguage();
  const wanted = link && link[1] === 'practical' && P[link[2]] ? link[2] : null;
  // Raise v when the shape of state.exam changes, so that older saved work is not opened. A ball that was falling is saved as stopped.
  const still = s => s && Object.assign({}, s, s.phase === 'running' ? { phase: 'stopped', on: false } : null);
  const opened = window.OfflineSave.start({
    name: 'fluids', v: 1, link: wanted, explore: !!link && link[1] === 'try',
    pack: () => state.exam && { exam: Object.assign({}, state.exam, { set: still(exam() ? state.set : state.exam.set) }) },
    open(work, on) { if (!P[work.exam.id]) throw new Error('unknown practical'); state.exam = work.exam; if (on) setMode('exam'); else renderExam(); },
    again() { newExam(state.exam.id); everything(); toast(t('toastNew')); }
  });
  if (wanted && !opened) setMode('exam', wanted);

  // ---------- Discover: puzzles for ages 9 to 14, on the same bench ----------
  function openBench(s) { state.set = state.exploreSet = E.bench(still(s)); renderControls(); renderExplore(); drawPlot(); wake(); }
  const put = over => openBench(E.bench(over));
  const ran = share => state.set.phase === 'stopped' && K.ballAt(state.set, state.set.time) > share * K.MARKS.foot;   // the ball has sunk that far
  const PUZZLES = [
    { id: 'low', hide: '#selMassBox', set: () => put({ kind: 'spring' }), check: () => (K.stretch(state.set) > 9 ? null : state.set.spring === 'soft' ? 'd.low.way' : 'd.low.stiff') },
    { id: 'push', mix: [1.26, 1, 0.79], hide: '#selBlockBox, #selLiquidBox', set: rho => put({ kind: 'float', rho }), tested: () => state.set.dip >= 1 },
    { id: 'thick', mix: [2.4, 1.2, 0.75], hide: '#panelParts', set: eta => put({ kind: 'ball', r: 2, eta }), tested: () => ran(0.8) },
    { id: 'climb', set: () => put({ kind: 'tube', wet: 'soap', bore: 0.5 }), check: () => (K.climb(state.set) > 7 ? null : state.set.bore > 0.2 ? 'd.climb.wide' : 'd.climb.other') },
    { id: 'grow', set: () => put({ kind: 'warm' }), check: () => (K.airLength(state.set) > 18 ? null : state.set.air < 15 ? 'd.grow.more' : 'd.grow.cold') },
    // Neither the heaviest block nor the smallest one is gold, so only grams for each cm³ gives it away.
    { id: 'gold', mix: [{ metal: 'gold', size: 15 }, { metal: 'lead', size: 30 }, { metal: 'brass', size: 10 }], hide: '#selMetalBox, #selSizeBox', set: b => put({ kind: 'density', paint: true, ...b }), tested: () => state.set.where === 'water' }
  ];
  window.OfflineDiscover.start({
    name: 'fluids', t, puzzles: PUZZLES, hide: '#hint, #real, #readouts, #panelPlot, #panelLedger, #btnRecord, #selKindBox',
    explore: () => { if (exam()) setMode('explore'); }, pack: () => still(state.set), open: openBench
  });
  new ResizeObserver(resize).observe(dom.bench);
  new ResizeObserver(() => drawPlot()).observe(dom.panelPlot);
  if (document.fonts && document.fonts.load) document.fonts.load('600 14px "OL Barlow"').then(resize, () => {});
  window.fluids = { state, K, E };   // for the browser checks
})();
