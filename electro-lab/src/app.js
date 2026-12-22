/* Electrolysis and separation: the clock, the five benches, the graph and Practical Mode.
   Chemistry comes from ElectroKernel, set-ups and marking from ElectroPracticals, pictures from ElectroDraw.
   All text comes from the JSON block with id "i18n". */
{
  const K = window.ElectroKernel, E = window.ElectroPracticals, D = window.ElectroDraw;
  const STR = window.OfflinePack.unpack(JSON.parse(document.getElementById('i18n').textContent));
  const I18N = window.OfflineI18n, P = E.PRACTICALS;
  const dom = {};
  document.querySelectorAll('[id]').forEach(e => { dom[e.id] = e; });

  const state = { lang: I18N.saved(STR), mode: 'explore', set: null, exploreSet: null, exam: null, curves: [] };

  // ---------- text ----------
  const t = (key, vars) => I18N.text(STR, state.lang, key, vars).replace(/(\d) (?=(?:mm|cm|min|mL|mol|mV|kg|°C|g|s|V|A|C|L)(?![A-Za-z]))/g, '$1\u00a0').replace(/ ÷ /g, '\u00a0÷\u00a0').replace(/([₀-₉]) − (?=[A-Za-z])/g, '$1\u00a0−\u00a0');   // a number stays on one line with its unit, and a short formula stays whole
  const showSheet = window.OfflineSheet.start({ t: (key, vars) => t(key, vars), data: () => sheetData() });
  const showTest = window.OfflineTest.start({   // a teacher's test (shared/testmode.js)
    name: 'electro', practicals: /*@UNKNOWNS@*/, t: (key, vars) => t(key, vars), exam: () => state.exam, data: () => sheetData(), notes: () => analyse().notes,
    make: (id, rnd) => P[id].make(rnd), begin: (id, h) => { newExam(id, h); everything(); }
  });
  const big = s => s.charAt(0).toLocaleUpperCase(state.lang) + s.slice(1);   // the first word of an option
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
  const show = (e, on) => e.classList.toggle('hidden', !on);

  // ---------- what is allowed now ----------
  const exam = () => state.mode === 'exam';
  const prac = () => P[state.exam.id];
  const open = () => !exam() || state.exam.step === 2;                             // the bench can be used
  const kind = () => state.set.kind;

  // ---------- time ----------
  // The clock runs only while the page is looked at. Pausing it stops the experiment too, which no real clock can do.
  const running = () => state.set.phase === 'running', B = () => E.BENCH[kind()], end = () => K.limit(state.set), timed = () => kind() !== 'cell';
  function go() {   // one button: start, pause, go on
    const s = state.set;
    if (s.phase === 'ready') { s.phase = 'running'; s.time = 0; if (!exam()) { state.curves.push(Object.assign({}, s, { to: 0 })); if (state.curves.length > COLORS.length) state.curves.shift(); } }
    else s.phase = s.phase === 'running' || s.time >= end() ? 'stopped' : 'running';
    renderMotion(); wake();
  }
  function again() { state.set.time = 0; state.set.phase = 'ready'; if (!timed() && !exam()) { state.curves.push(Object.assign({}, state.set)); if (state.curves.length > 24) state.curves.shift(); } renderMotion(); wake(); }   // every cell that was tried leaves a point
  function change(f) { const was = kind(); f(state.set); if (kind() !== was) { state.curves = []; state.set.speed = 0; } again(); renderControls(); renderExplore(); drawPlot(); }   // another set-up: a clean start

  // ---------- painting ----------
  let scene = D.TALL, k = 1, dpr = 1, asked = false, last = 0, clock = 0, roomFor = null;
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
    if (running()) { s.time = Math.min(end(), s.time + dt * (s.speed || B().speeds[0])); if (s.time >= end()) { s.phase = 'stopped'; renderMotion(); toast(t(s.kind === 'distil' ? 'toastDry' : s.kind === 'water' && !exam() && K.hydrogen(s, s.time) > K.TUBE - 0.01 ? 'toastFull' : 'toastLimit')); } }
    paint();
    if (running() || (!timed() && !calm && s.bridge && !document.hidden)) requestAnimationFrame(tick); else asked = false;   // in the cell the electrons keep running
  }
  function paint() {
    const s = state.set, g = scene, c = ctx, time = calm ? 0 : clock;
    if (roomFor !== g) { roomFor = g; D.room(bgCtx, g); }
    c.clearRect(0, 0, g.w, g.h);
    const to = D[s.kind + 'Bench'](c, g, s, time);
    if (s.kind === 'cell') D.viewCell(c, g, s, time); else if (s.kind === 'plate') D.viewPlate(c, g, s, time, to); else if (s.kind === 'water') D.viewWater(c, g, s, to); else if (s.kind === 'distil') D.viewDistil(c, g, s, to); else D.viewCrystal(c, g, s, time, to);
    if (timed()) D.clock(c, g, s.time, running());
    if (!exam()) { updateReadouts(); const v = state.curves[state.curves.length - 1]; if (timed() && v && s.phase !== 'ready') v.to = s.time; if (timed()) drawPlot(); }
  }
  const READ = { cell: ['outVolt', 'outStandard', 'outRatio'], plate: ['outCharge', 'outMetal', 'outMoles'], water: ['outCharge', 'outHydrogen', 'outOther'], distil: ['outVolume', 'outTemp', 'outLeft'], crystal: ['outTemp', 'outCrystals', 'outSolved'] };
  function updateReadouts() {
    const s = state.set, x = s.time, u = (v, d, unit) => v.toFixed(d) + ' ' + unit;
    const v = { cell: () => [u(K.voltage(s), 3, 'V'), u(K.standard(s), 2, 'V'), sig(K.ratio(s))], plate: () => [u(K.charge(s, x), 0, 'C'), u(K.plated(s, x), 3, 'g'), u(K.charge(s, x) / K.F, 4, 'mol')], water: () => [u(K.amps(s) * x, 0, 'C'), u(K.hydrogen(s, x), 1, 'mL'), u(K.other(s, x), 1, 'mL')],
      distil: () => [u(K.collected(s, x), 1, 'mL'), u(K.vapour(s, x), 1, '°C'), u(K.MIX - K.collected(s, x), 1, 'mL')], crystal: () => [u(K.tubeT(x), 1, '°C'), u(K.crystals(s, x), 2, 'g'), u(s.mass - K.crystals(s, x), 2, 'g')] }[s.kind]();
    dom.readouts.querySelectorAll('output').forEach((o, n) => { const q = tie(v[n]); if (o.textContent !== q) o.textContent = q; });
  }

  // ---------- controls under the bench ----------
  const seg = (list, now, f, cls = '') => el('div', { className: 'segmented ' + cls }, ...list.map(([v, name]) => { const b = el('button', { className: 'seg-btn' + (v === now ? ' active' : ''), textContent: name, onclick: () => f(v) }); b.setAttribute('aria-pressed', v === now); return b; }));
  const choice = (big, small, on, f) => { const x = el('button', { className: 'bob-btn' + (on ? ' active' : ''), onclick: f }, el('b', { className: 'num', textContent: big }), small); x.setAttribute('aria-pressed', on); return x; };
  function renderControls() {
    const s = state.set, live = dom.live, id = exam() && state.exam.id; live.textContent = '';
    const row = (key, list) => live.append(el('div', {}, el('span', { className: 'flow-label', textContent: t(key) }), el('div', { className: 'bobs' }, ...list)));
    if (open()) {
      const p = id && prac();
      if (p && p.list) row('do.' + id, p.list.map(v => choice(v, { cl: 'mol/L', mins: 'min', mass: 'g' }[p.field], s[p.field] === v, () => change(q => { q[p.field] = v; }))));
      if (timed()) live.append(el('div', { className: 'live-row' }, el('span', { className: 'flow-label', textContent: t('speed') }), seg(B().speeds.map(v => [v, ltr('×' + v)]), s.speed || B().speeds[0], v => { s.speed = v; renderControls(); }, 'three')));
    }
    show(dom.hint, open()); dom.hint.textContent = t('hint.' + s.kind); show(dom.real, open()); dom.real.textContent = t('real.' + s.kind);
    const inputs = exam() ? prac().inputs : []; show(dom.entry, exam() && state.exam.step === 2); show(dom.field1, inputs.length > 1); dom.entry.classList.toggle('one', inputs.length < 2); show(dom.readouts, !exam());
    renderMotion();
  }
  function renderMotion() {
    const s = state.set, on = open() && timed(); show(dom.motion, on); if (!on) return;
    dom.btnGo.textContent = t(s.phase === 'ready' ? 'go.' + s.kind : s.phase === 'running' ? 'btnPause' : 'btnGoOn');
    dom.btnGo.classList.toggle('stop', s.phase === 'running'); show(dom.btnAgain, s.phase === 'stopped');
  }

  // ---------- tables shared by both modes ----------
  const TABLE = {   // what each row is about, the names of the values read and typed, their short names in the table, and the worked-out columns
    cell: { about: 'c₁ (mol/L)', read: ['colVolt'], short: ['E (V)'], more: ['log₁₀(c₁ ÷ c₂)'], work: q => [q.x.toFixed(2).replace('-', '−')] },
    plate: { about: 't (min)', read: ['colMass'], short: ['M (g)'], more: ['m (g)', 'Q (C)'], work: q => [q.y.toFixed(3), q.x.toFixed(0)] },
    water: { about: 't (min)', read: ['colHydrogen', 'colOxygen'], short: ['H₂ (mL)', 'O₂ (mL)'], more: ['Q (C)'], work: q => [q.x.toFixed(0)] },
    distil: { read: ['colVolume', 'colTemp'], short: ['V (mL)', 'T (°C)'], more: [], work: () => [] },
    crystal: { about: 'm (g)', read: ['colFirst'], short: ['T (°C)'], more: ['S (g)'], work: q => [q.y.toFixed(0)] }
  };
  function table(id) {
    const T = TABLE[id];
    return { read: T.read.map(q => t(q)), heads: [...(T.about ? [T.about] : []), ...T.short, ...T.more].map(ltr), row: o => [...(T.about ? [String(o.m)] : []), ...o.r.map(String), ...T.work(P[id].point(o, state.exam.h))] };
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
  const COLORS = ['#0d5c6b', '#c4126a', '#b36b00', '#5a3fa0'];
  const curveName = v => big(({
    cell: () => [ltr(v.cl + ' : ' + v.cr)], plate: () => [t('m.' + v.metal), ltr(v.amps + ' A')], water: () => [t('w.' + v.liquid), ltr(v.amps + ' A')], distil: () => [t('f.' + v.first), ltr(v.part + ' mL')], crystal: () => [t('salt.' + v.salt), ltr(v.mass + ' g')]
  })[v.kind]().join(state.lang === 'ar' ? '، ' : ', '));
  function renderExplore() {
    const s = state.exploreSet;
    dom.partProps.textContent = '';
    if (!s) return;
    const choose = (id, key, list, now, f) => {
      const q = el('select', { className: 'input-ctrl', id });
      list.forEach(([v, name]) => q.append(new Option(/^[\d.]/.test(name) ? ltr(name) : name, v))); q.value = now; q.onchange = () => f(q.value);
      dom.partProps.append(el('div', { className: 'field', id: id + 'Box' }, el('label', { className: 'field-label', htmlFor: id, textContent: t(key) }), q));
    };
    const words = (id, key, pre, list, f) => choose(id, key, list.map(v => [v, big(t(pre + v))]), s[f], v => change(q => { q[f] = v; })), numbers = (id, key, list, f, unit) => choose(id, key, list.map(v => [v, v + unit]), s[f], v => change(q => { q[f] = Number(v); }));
    choose('selKind', 'propKind', Object.keys(E.BENCH).map(v => [v, t('kind.' + v)]), s.kind, v => change(q => { q.kind = v; }));
    if (s.kind === 'cell') { words('selLeft', 'propLeft', 'm.', ['zinc', 'iron', 'nickel'], 'left'); numbers('selCl', 'propCl', [1, 0.5, 0.1, 0.05, 0.01, 0.001], 'cl', ' mol/L'); words('selRight', 'propRight', 'm.', ['copper', 'silver'], 'right'); numbers('selCr', 'propCr', [1, 0.5, 0.1, 0.05, 0.01, 0.001], 'cr', ' mol/L'); choose('selBridge', 'propBridge', [['on', t('bridge.on')], ['off', t('bridge.off')]], s.bridge ? 'on' : 'off', v => change(q => { q.bridge = v === 'on'; })); }
    if (s.kind === 'plate') { words('selMetal', 'propMetal', 'm.', ['copper', 'silver', 'nickel', 'zinc'], 'metal'); numbers('selAmps', 'propAmps', E.AMPS, 'amps', ' A'); }
    if (s.kind === 'water') { words('selLiquid', 'propLiquid', 'w.', Object.keys(K.LIQUIDS), 'liquid'); numbers('selAmps', 'propAmps', E.AMPS, 'amps', ' A'); }
    if (s.kind === 'distil') { words('selFirst', 'propFirst', 'f.', Object.keys(K.BOIL), 'first'); numbers('selPart', 'propPart', [10, 15, 20, 25, 30], 'part', ' mL'); }
    if (s.kind === 'crystal') { words('selSalt', 'propSalt', 'salt.', Object.keys(K.TABLE), 'salt'); numbers('selMass', 'propMass', E.MASSES, 'mass', ' g'); }
    dom.readouts.replaceChildren(...READ[s.kind].map(q => el('div', {}, el('span', { textContent: q === 'outRatio' && s.right === 'silver' ? ltr('c₁ ÷ c₂²') : t(q) }), el('output', {})))); if (!exam()) updateReadouts();
    show(dom.btnClearCurves, !exam());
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
    dom.inCheck.value = String(Number(E.setupValue(e.id, e.h).toFixed(2)));
    e.helped = true; e.checked = null; renderCheck(); toast(t('toastAuto'));
  }
  // What the bench shows at this moment, in the order in which the student types it
  const truth = s => ({ cell: () => [K.voltage(s)], plate: () => [s.start + K.plated(s, s.time)], water: () => [K.hydrogen(s, s.time), K.other(s, s.time)], distil: () => [K.collected(s, s.time), K.vapour(s, s.time)], crystal: () => [K.tubeT(s.time)] })[s.kind]();
  function logRow() {
    const e = state.exam, s = state.set, p = prac(), r = p.inputs.map((q, n) => parseFloat([dom.in0, dom.in1][n].value));
    if (s.phase === 'running') { toast(t('toastPause')); return; }
    if (p.run !== 'none' && s.phase === 'ready') { toast(t('toastStart')); return; }
    if (p.run === 'end' && s.time < end() - 1e-6) { toast(t('toastFinish')); return; }
    if (e.id === 'distil' && !K.collected(s, s.time)) { toast(t('toastDrop')); return; }
    if (p.run === 'stop' && !K.crystals(s, s.time)) { toast(t('toastClear')); return; }
    if (!r.every(x => x > 0)) { toast(t('toastNeed')); return; }
    const m = p.field ? s[p.field] : null, now = truth(s);
    if (e.rows.some(o => (p.field ? o.m === m : Math.abs(o.truth[0] - now[0]) < 0.4))) { toast(t(p.field ? 'toastSame' : 'toastSameTime')); return; }
    e.rows.push({ r, m, truth: now, best: p.run === 'stop' ? K.tubeT(K.startAt(s)) : null });
    e.line = null; e.result = null; setLimit(); dom.in0.value = dom.in1.value = ''; if (p.field) again();
    everything(); toast(t('toastRow', { n: e.rows.length }));
  }
  function undo() { const e = state.exam; e.rows.pop(); e.line = null; e.result = null; setLimit(); everything(); }
  function toPlot() {
    const no = E.missing(state.exam.id, state.exam.rows);
    if (no) { toast(t(no)); return; }
    state.exam.finished = true; setLimit(); goStep(3);
  }

  // ---------- graph ----------
  const smooth = () => K.smooth(points());                                          // the line through the points of the solubility graph
  const points = () => state.exam.rows.map(o => prac().point(o, state.exam.h));
  function graph() {
    if (exam()) return { pts: points(), a: prac().range(state.exam.rows, state.exam.h) };
    const k = kind(), up = (v, steps) => steps.find(q => q >= v) || steps[steps.length - 1];
    // Two silver ions take the electrons of one atom on the left, so the strength of the silver solution counts squared.
    const tried = state.curves.filter(v => v.kind === 'cell' && v.bridge), silver = tried.some(v => v.right === 'silver'), two = tried.some(v => v.right !== 'silver');
    if (k === 'cell') return { pts: tried.map(v => ({ x: Math.log10(K.ratio(v)), y: K.voltage(v) })), a: { x0: -7, x: 7, y0: 0, y: 2, xl: (two || !silver ? 'log₁₀(c₁ ÷ c₂)' : '') + (two && silver ? ', Ag: ' : '') + (silver ? 'log₁₀(c₁ ÷ c₂²)' : ''), yl: 'E (V)' } };
    const list = state.curves, most = Math.max(0, ...list.map(v => v.to)) / 60, high = Math.max(0, ...list.map(v => K.shown(v, v.to)));
    return { pts: [], curves: list, unit: 60, a: { x0: 0, x: { plate: 30, water: up(most, [10, 20, 30]), distil: 30, crystal: 25 }[k], y0: 0, y: { plate: up(high, [1.5, 5]), water: 50, distil: 110, crystal: up(high, [5, 10, 15]) }[k], xl: 't (min)', yl: { plate: 'm (g)', water: 'V(H₂) (mL)', distil: 'T (°C)', crystal: 'm (g)' }[k] } };
  }
  function startLine() {
    const a = graph().a, at = (x, y) => ({ x: a.x0 + (a.x - a.x0) * x, y: a.y0 + (a.y - a.y0) * y }), w = prac().line;
    if (w === 'curve') { const f = smooth(); return [0.3, 0.85].map(q => ({ x: a.x * q, y: f(a.x * q) })); }
    return w === 'step' ? [at(0.8, 0.45)] : w === 'start' ? [{ x: 0, y: 0 }, at(0.6, 0.6)] : [at(0.2, 0.7), at(0.85, 0.3)];
  }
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
    const { pts, a, curves, unit } = graph(), b = plotBox(a), { pad } = b, right = pad.l + b.w, foot = pad.t + b.h;
    c.fillStyle = '#fbfefd'; c.fillRect(pad.l, pad.t, b.w, b.h);
    const sx = pitch(a.x - a.x0), sy = pitch(a.y - a.y0), each = (lo, hi, s, f) => { for (let q = Math.ceil(lo / s - 1e-6); q * s <= hi + s * 1e-6; q++) f(Number((q * s).toPrecision(8))); };
    const grid = (dx, dy, color) => { c.strokeStyle = color; c.lineWidth = 1; c.beginPath(); each(a.x0, a.x, dx, v => { const x = Math.round(b.X(v)) + 0.5; c.moveTo(x, pad.t); c.lineTo(x, foot); }); each(a.y0, a.y, dy, v => { const y = Math.round(b.Y(v)) + 0.5; c.moveTo(pad.l, y); c.lineTo(right, y); }); c.stroke(); };
    grid(sx / 5, sy / 5, 'rgba(13,92,107,.09)');
    grid(sx, sy, 'rgba(13,92,107,.26)');
    each(a.x0, a.x, sx, v => D.text(c, sig(v, 6), b.X(v), foot + 14, 13, '#46606a')); each(a.y0, a.y, sy, v => D.text(c, sig(v), pad.l - 6, b.Y(v), 13, '#46606a', 'right'));
    D.text(c, a.xl, right, H - 14, 14, '#10282f', 'right');
    c.save(); c.translate(11, pad.t + b.h / 2); c.rotate(-Math.PI / 2); D.text(c, a.yl, 0, 0, 14, '#10282f'); c.restore();
    D.line(c, [[pad.l, pad.t], [pad.l, foot], [right, foot]], '#10282f', 1.6);
    c.save(); c.beginPath(); c.rect(pad.l - 7, pad.t - 7, b.w + 14, b.h + 14); c.clip();
    (curves || []).forEach((v, n) => { c.strokeStyle = COLORS[n]; c.lineWidth = 2.4; c.lineJoin = 'round'; c.beginPath(); for (let i = 0; i <= 200; i++) { const q = v.to * i / 200; c.lineTo(b.X(q / unit), b.Y(K.shown(v, q))); } c.stroke(); D.disc(c, b.X(v.to / unit), b.Y(K.shown(v, v.to)), 4, COLORS[n]); });
    pts.forEach(q => { D.disc(c, b.X(q.x), b.Y(q.y), 5.6, '#fff'); D.disc(c, b.X(q.x), b.Y(q.y), 4.2, TEAL); });
    if (!exam()) legend(curves);
    else {
      const e = state.exam, L = e.step >= 3 && e.line; dom.plotLegend.textContent = '';
      if (L) {
        const { m, c: o } = lineOf(L);
        if (prac().line === 'step') D.line(c, [[pad.l, b.Y(L[0].y)], [b.X(L[0].x), b.Y(L[0].y)], [b.X(L[0].x), pad.t]], PINK, 2); else if (prac().line === 'curve') { const f = smooth(); D.line(c, Array.from({ length: 121 }, (_, i) => [b.X(a.x * i / 120), b.Y(f(a.x * i / 120))]), PINK, 2); } else D.line(c, [[pad.l, b.Y(o + m * a.x0)], [right, b.Y(o + m * a.x)]], PINK, 2);
        if (e.step === 3) L.forEach((q, n) => { if (fixed(n)) return; D.disc(c, b.X(q.x), b.Y(q.y), 12, 'rgba(196,18,106,.2)'); c.lineWidth = n === lineEnd ? 4 : 2.6; c.strokeStyle = PINK; c.beginPath(); c.arc(b.X(q.x), b.Y(q.y), 7.5, 0, 7); c.stroke(); });
      }
    }
    c.restore();
  }
  let named = '';
  function legend(curves) {   // in Explore Mode: which curve is which
    const key = state.lang + kind() + JSON.stringify((curves || []).map(curveName)); if (key === named) return; named = key;
    dom.plotLegend.replaceChildren(...(curves && curves.length ? curves.map((v, n) => { const i = el('i', { className: 'swatch' }); i.style.background = COLORS[n]; return el('div', {}, i, curveName(v)); }) : [t('plot.free.' + kind())]));
  }
  let lineEnd = 0, lineDrag = false;
  const activeLine = () => exam() && state.exam.step === 3 && state.exam.line;
  const fixed = n => prac().line === 'start' && n === 0;   // a line through zero has only one ring to drag
  function moveLine(x, y) {
    const L = activeLine(), a = graph().a, q = L[lineEnd] || L[0], o = L[1 - lineEnd];
    const nx = clamp(x, a.x0, a.x); if (o && Math.abs(nx - o.x) < (a.x - a.x0) * 0.02) return; q.x = nx;
    q.y = prac().line === 'curve' ? smooth()(nx) : clamp(y, a.y0, a.y);
    renderLineInfo(); drawPlot();
  }
  function bindPlot() {
    const at = ev => { const r = dom.plotCanvas.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
    dom.plotCanvas.addEventListener('pointerdown', ev => {
      const L = activeLine(); if (!L) return;
      const [x, y] = at(ev), b = plotBox(graph().a), d = L.map((q, n) => (fixed(n) ? 1e9 : Math.hypot(b.X(q.x) - x, b.Y(q.y) - y)));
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
  function lineOf(L) { if (L.length < 2) return { m: 0, c: L[0].y, x: L[0].x, y: L[0].y }; if (prac().line === 'curve') { const [p, q] = L[0].x <= L[1].x ? L : [L[1], L[0]]; return { m: 0, c: 0, x1: p.x, y1: p.y, x2: q.x, y2: q.y }; } const m = (L[1].y - L[0].y) / (L[1].x - L[0].x); return { m, c: L[0].y - m * L[0].x, x: L[0].x }; }
  function renderLineInfo() {
    const L = state.exam.line, [p, q] = { cell: [2, 3], plate: [0, 3], water: [0, 1], distil: [1, 1], crystal: [1, 1] }[state.exam.id], pair = w => ltr('(' + w.x.toFixed(p).replace('-', '−') + ',\u00a0' + w.y.toFixed(q) + ')');
    dom.lineInfo.textContent = !L ? '' : L.length > 1 ? t('linePoints', { a: pair(L[0]), b: pair(L[1]) }) : t('lineJump', { a: pair(L[0]) });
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
    dom.schematic.innerHTML = { ratio: () => D.ratio(e.h.left, e.h.ask, e.h.cr), ammeter: () => D.ammeter(e.h.amps), burette: () => D.upside(e.h.show), thermo: () => D.thermometer(e.h.show), tenfold: () => D.heap(e.h.ask) }[p.cfg]();
    dom.cfgText.textContent = t('cfg.' + p.cfg, vars()); dom.btnAuto.textContent = t(p.cfg === 'ratio' || p.cfg === 'tenfold' ? 'btnFill' : 'btnReadIt');
    dom.labCheck.textContent = t('lbl.' + p.cfg, vars()); dom.inCheck.disabled = e.passed;
    renderCheck();

    // 3 Measure
    dom.measText.textContent = t('meas.' + e.id, vars());
    fillTable(dom.examHead, dom.examBody, T.heads, e.rows.map(T.row));
    dom.lab0.textContent = T.read[0]; dom.lab1.textContent = T.read[1] || '';
    dom.btnUndo.disabled = !e.rows.length;
    const left = p.need - e.rows.length, no = E.missing(e.id, e.rows), ok = left <= 0 && !no;
    dom.needNote.textContent = ok ? t('needDone') : left > 0 ? t('needMore', { n: left }) : t(no);
    dom.needNote.className = 'note' + (ok ? ' ok' : '');

    // 4 Plot, 5 Calculate
    dom.plotText.textContent = t('plot.' + e.id, vars()); renderLineInfo();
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
  const vars = () => {
    const h = state.exam.h, L = (x, u) => ltr((x || 0) + ' ' + u), name = h.left ? 'm.' + h.left : h.metal ? 'm.' + h.metal : h.first ? 'f.' + h.first : '';
    return { a: L(h.ask, h.left ? 'mol/L' : 'g'), b: L(h.cr, 'mol/L'), i: L(h.amps, 'A'), z: L((h.start || 0).toFixed(3), 'g'), v: L(Math.round(K.molar(h.t || 20) / 10) * 10, 'mL'), t: L(h.t, '°C'), hot: L(h.hot, '°C'), cold: L(h.cold, '°C'), s: name ? t(name) : '', x: h.left ? { zinc: 'Zn', iron: 'Fe', nickel: 'Ni' }[h.left] : '' };
  };
  function submit() {
    const e = state.exam, list = prac().answers(e.h);
    if (list.some(a => !(parseFloat(e.answers[a.id]) > 0))) { toast(t('toastAnswers')); return; }
    e.result = {}; list.forEach(a => { e.result[a.id] = parseFloat(e.answers[a.id]); });
    renderExam();
  }
  const withUnit = (x, a) => tie(x.toFixed(a.digits) + (a.unit ? ' ' + a.unit : ''));
  function analyse() {
    const e = state.exam, p = prac(), N = [], line = lineOf(e.line), best = E.bestLine(e.id, points(), e.h);
    const rowsOf = f => e.rows.map((o, i) => [i + 1, o]).filter(([, o]) => f(o));
    const rows = p.answers(e.h).map(a => ({ a, got: e.result[a.id], err: (e.result[a.id] / a.value - 1) * 100 }));
    // Was the clock stopped at the right moment? And was the value written down as the lab showed it?
    rowsOf(o => o.best != null && o.best - o.truth[0] > 1.5).forEach(([i, o]) => N.push(t('fbLate', { r: i, a: ltr(o.best.toFixed(1) + ' °C'), b: ltr(o.truth[0].toFixed(1) + ' °C') })));
    p.inputs.forEach((q, n) => rowsOf(o => Math.abs(o.r[n] - o.truth[n]) > p.read[n]).forEach(([i, o]) => N.push(t('fbWrote', { r: i, a: ltr(o.truth[n].toFixed(q === 'volt' || q === 'mass' ? 3 : 1) + ' ' + { volt: 'V', mass: 'g', h2: 'mL', o2: 'mL', vol: 'mL', temp: '°C' }[q]), b: String(o.r[n]) }))));
    rows.forEach(({ a, got }) => {
      const own = a.from(line, e.h), top = a.from(best, e.h), q = t('ans.' + a.id, vars());
      if (own > 0 && top > 0) N.push(t('fbLine', { q, a: ltr(withUnit(own, a)), b: ltr(withUnit(top, a)) }));
      if (own > 0 && Math.abs(got / own - 1) > Math.min(0.03, (a.tol || p.tol)[0] / 100)) N.push(t('fbMath', { q, m: ltr(withUnit(own, a)) }));
    });
    N.push(t('fact.' + e.id, vars())); N.push(t(e.pred.pick === p.right ? 'fbPredYes' : 'fbPredNo', { a: '“' + t('q.' + e.id + '.' + p.right) + '”' }));
    const guess = p.guess(e.h), said = x => ltr((x + ' ' + p.unit).trim());
    N.push(Math.abs(e.pred.guess / guess - 1) <= 0.02 ? t('fbPredYes', { a: said(sig(guess, 3)) }) : t('fbGuess', { a: said(sig(e.pred.guess, 4)), b: said(sig(guess, 3)) }));
    if (e.helped) N.push(t('fbHelped'));
    return { rows, notes: N };
  }
  function renderFeedback() {
    const r = analyse(), box = dom.examFeedback, over = n => Math.max(...r.rows.map(x => Math.abs(x.err) - (x.a.tol || prac().tol)[n])), ok = over(0) <= 0, good = r.rows.map(x => (x.a.tol || prac().tol)[0]).join('% / ');   // each answer has its own limits
    box.className = 'feedback-box ' + (ok ? 'pass' : over(1) <= 0 ? 'warn' : 'fail');
    box.textContent = '';
    r.rows.forEach(({ a, got, err }) => {
      const g = el('div', { className: 'feedback-grid' });
      [[t('fbTrue'), withUnit(a.value, a)], [t('fbCalc'), withUnit(got, a)], [t('fbErr'), (err >= 0 ? '+' : '−') + Math.abs(err).toFixed(1) + '%']].forEach(([n, v]) => g.append(el('div', {}, el('div', { textContent: n }), el('strong', { className: 'num', textContent: v }))));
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
    if (ex) { if (!state.exam || practical) newExam(practical || 'cell'); else state.set = state.exam.set; } else state.set = state.exploreSet;
    everything();
  }
  function everything() { named = ''; renderExplore(); renderExam(); renderControls(); wake(); drawPlot(); }
  function applyLanguage() { I18N.apply(STR, state.lang); document.title = I18N.plain(STR, state.lang, 'appTitle'); everything(); }

  function bind() {
    dom.langSelect.addEventListener('change', e => { state.lang = e.target.value; I18N.save(state.lang); applyLanguage(); });
    [dom.tabExplore, dom.tabExam].forEach(b => b.addEventListener('click', () => { if (state.mode !== b.dataset.mode) setMode(b.dataset.mode); }));
    dom.btnGo.addEventListener('click', go); dom.btnAgain.addEventListener('click', again);
    dom.btnClearCurves.addEventListener('click', () => { state.curves = []; again(); drawPlot(); });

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
  state.set = state.exploreSet = E.bench(); if (link && link[1] === 'try' && E.BENCH[link[2]]) state.set.kind = link[2];
  bind();
  setMode('explore');
  resize();
  applyLanguage();
  const wanted = link && link[1] === 'practical' && P[link[2]] ? link[2] : null;
  // Raise v when the shape of state.exam changes, so that older saved work is not opened. A clock that was running is saved as stopped.
  const still = s => s && Object.assign({}, s, s.phase === 'running' ? { phase: 'stopped' } : null);
  const opened = window.OfflineSave.start({
    name: 'electro', v: 1, link: wanted, explore: !!link && link[1] === 'try',
    pack: () => state.exam && { exam: Object.assign({}, state.exam, { set: still(exam() ? state.set : state.exam.set) }) },
    open(work, on) { if (!P[work.exam.id]) throw new Error('unknown practical'); state.exam = work.exam; if (on) setMode('exam'); else renderExam(); },
    again() { newExam(state.exam.id); everything(); toast(t('toastNew')); }
  });
  if (wanted && !opened) setMode('exam', wanted);

  // ---------- Discover: puzzles for ages 9 to 14, on the same bench ----------
  function openBench(s) { state.set = state.exploreSet = still(s); state.curves = []; renderControls(); renderExplore(); drawPlot(); wake(); }
  const put = over => openBench(E.bench(over));
  const passed = () => (state.set.phase === 'ready' ? 0 : state.set.time);
  const PUZZLES = [
    { id: 'volt', hide: '#selClBox, #selCrBox', set: () => put({ kind: 'cell', left: 'nickel', bridge: false }), check: () => (K.voltage(state.set) > 1.5 ? null : state.set.bridge ? 'd.volt.metal' : 'd.volt.bridge') },
    { id: 'salt', mix: ['salt', 'sugar', 'pure'], hide: '#panelParts', set: liquid => put({ kind: 'water', liquid, blank: true }), tested: () => passed() >= 60 },
    { id: 'polish', mix: [30, 20, 10], hide: '#panelParts', set: part => put({ kind: 'distil', first: 'acetone', part, speed: 80 }), tested: () => K.collected(state.set, passed()) > state.set.part + 2 },
    { id: 'silver', set: () => put({ kind: 'plate', amps: 0.5, speed: 240 }), check: () => { const s = state.set; return passed() < end() ? 'd.silver.wait' : K.plated(s, end()) >= 3 ? null : s.amps < 1.5 ? 'd.silver.amps' : 'd.silver.other'; } }
  ];
  window.OfflineDiscover.start({
    name: 'electro', t, safe: true, puzzles: PUZZLES, hide: '#hint, #real, #readouts, #panelPlot, #panelLedger, #btnRecord, #selKindBox',
    explore: () => { if (exam()) setMode('explore'); }, pack: () => still(state.set), open: openBench
  });
  new ResizeObserver(resize).observe(dom.bench);
  new ResizeObserver(() => drawPlot()).observe(dom.panelPlot);
  if (document.fonts && document.fonts.load) document.fonts.load('600 14px "OL Barlow"').then(resize, () => {});
  window.electro = { state, K, E };   // for the browser checks
}
