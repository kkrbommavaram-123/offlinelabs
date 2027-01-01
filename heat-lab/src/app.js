/* Heat lab: the clock, the benches, the graph and Practical Mode.
   Physics comes from HeatKernel, set-ups and marking from HeatPracticals, pictures from HeatDraw.
   All text comes from the JSON block with id "i18n". */
(function () {
  const K = window.HeatKernel, E = window.HeatPracticals, D = window.HeatDraw;
  const STR = window.OfflinePack.unpack(JSON.parse(document.getElementById('i18n').textContent));
  const I18N = window.OfflineI18n, P = E.PRACTICALS;
  const dom = {};
  document.querySelectorAll('[id]').forEach(e => { dom[e.id] = e; });

  const state = { lang: I18N.saved(STR), mode: 'explore', set: null, exploreSet: null, exam: null, curves: [] };

  // ---------- text ----------
  const t = (key, vars) => I18N.text(STR, state.lang, key, vars).replace(/(\d) (?=(?:mm|cm|mL|L|mol|min|kJ|J|kg|°C|g|s|K|W)(?![A-Za-z]))/g, '$1\u00a0').replace(/ ÷ /g, '\u00a0÷\u00a0').replace(/([₀-₉]) − (?=[A-Za-z])/g, '$1\u00a0−\u00a0');   // a number stays on one line with its unit, and a short formula stays whole
  const showSheet = window.OfflineSheet.start({ t: (key, vars) => t(key, vars), data: () => sheetData() });
  const showTest = window.OfflineTest.start({   // a teacher's test (shared/testmode.js)
    name: 'heat', practicals: /*@UNKNOWNS@*/, t: (key, vars) => t(key, vars), exam: () => state.exam, data: () => sheetData(), notes: () => analyse().notes,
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
  const show = (e, on) => e.classList.toggle('hidden', !on);

  // ---------- what is allowed now ----------
  const exam = () => state.mode === 'exam';
  const prac = () => P[state.exam.id];
  const open = () => !exam() || state.exam.step === 2;                             // the bench can be used
  const kind = () => state.set.kind, fine = () => exam() && !!prac().fine;         // fine: a thermometer with tenths of a degree

  // ---------- time ----------
  // The clock runs only while the page is looked at. Pausing it stops the heat too, which no real clock can do.
  const running = () => state.set.phase === 'running', B = () => E.BENCH[kind()], tempNow = s => K.temp(s, s.phase === 'ready' ? 0 : s.time);
  function go() {   // one button: start, pause, go on
    const s = state.set;
    if (s.phase === 'ready') { s.phase = 'running'; s.time = 0; if (!exam()) { state.curves.push(Object.assign({}, s, { to: 0 })); if (state.curves.length > COLORS.length) state.curves.shift(); } }
    else s.phase = s.phase === 'running' || s.time >= B().limit ? 'stopped' : 'running';
    renderMotion(); wake();
  }
  function again() { state.set.time = 0; state.set.phase = 'ready'; renderMotion(); wake(); }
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
    if (running()) { s.time = Math.min(B().limit, s.time + dt * (s.speed || B().speeds[0])); if (s.time >= B().limit) { s.phase = 'stopped'; renderMotion(); toast(t('toastLimit')); } }
    paint();
    if (running()) requestAnimationFrame(tick); else asked = false;
  }
  function paint() {
    const s = state.set, g = scene, c = ctx, time = calm ? 0 : clock;
    if (roomFor !== g) { roomFor = g; D.room(bgCtx, g); }
    c.clearRect(0, 0, g.w, g.h);
    const to = D[(s.cup ? 'beaker' : s.kind) + 'Bench'](c, g, s, time), q = s.kind === 'tube' && K.tube(s, s.time);
    if (q) D.particles(c, g, q, time, [to[0] + 14, to[1]]);
    D.view(c, g, tempNow(s), q ? [to[0], to[1] - 100] : to, fine()); D.clock(c, g, s.time, running(), B().minutes);
    if (!exam()) { updateReadouts(); const v = state.curves[state.curves.length - 1]; if (v && s.phase !== 'ready') v.to = s.time; drawPlot(); }
  }
  const READ = { cup: ['outTemp', 'outOver', 'outFall'], tube: ['outTemp', 'outLiquid', 'outFall'], mix: ['outTemp', 'outMetal', 'outTaken'], react: ['outTemp', 'outMol', 'outGiven'] };
  function updateReadouts() {
    const s = state.set, w = s.phase === 'ready' ? 0 : s.time, now = tempNow(s), deg = x => x.toFixed(1) + ' °C', fall = Math.max(0, (K.temp(s, w) - K.temp(s, w + 6)) * 10), kJ = x => (x / 1000).toFixed(2) + ' kJ';
    const v = s.kind === 'cup' ? [deg(now), deg(now - s.room), fall.toFixed(1) + ' °C/min'] : s.kind === 'tube' ? [deg(now), Math.round(100 * K.tube(s, w).liquid) + '%', fall.toFixed(1) + ' °C/min']
      : s.kind === 'mix' ? [deg(now), deg(K.metalTemp(s, w)), kJ(K.potGain(s, now))] : [deg(now), K.mol(s).toFixed(3) + ' mol', kJ(K.foamGain(s, now)).replace('-', '−')];
    dom.readouts.querySelectorAll('output').forEach((o, n) => { if (o.textContent !== v[n]) o.textContent = v[n]; });
  }

  // ---------- controls under the bench ----------
  const seg = (list, now, f, cls = '') => el('div', { className: 'segmented ' + cls }, ...list.map(([v, name]) => { const b = el('button', { className: 'seg-btn' + (v === now ? ' active' : ''), textContent: name, onclick: () => f(v) }); b.setAttribute('aria-pressed', v === now); return b; }));
  const FORMULA = { blue: 'CuSO₄·5H₂O', white: 'CuSO₄' }, copper = s => !!K.MOLAR[s.change] && s.kind === 'react';
  const choice = (big, small, on, f) => { const x = el('button', { className: 'bob-btn' + (on ? ' active' : ''), onclick: f }, el('b', { className: 'num', textContent: big }), small); x.setAttribute('aria-pressed', on); return x; };
  function renderControls() {
    const s = state.set, live = dom.live, id = exam() && state.exam.id; live.textContent = '';
    const row = (key, list) => live.append(el('div', {}, el('span', { className: 'flow-label', textContent: t(key) }), el('div', { className: 'bobs' }, ...list)));
    if (open()) {
      if (id === 'mix') row('propMass', E.MASSES.map(v => choice(v, 'g', s.mass === v, () => change(q => { q.mass = v; }))));
      if (id === 'dissolve') {
        row('propSalt', ['blue', 'white'].map(v => choice(FORMULA[v], t('c.' + v), s.change === v, () => change(q => E.pour(q, v, E.GRAMS[v][0])))));
        row('propGrams', E.GRAMS[s.change].map(v => choice(v, 'g', s.g === v, () => change(q => E.pour(q, s.change, v)))));
      }
      if (id === 'neut') row('propStrength', E.STRENGTHS.map(v => choice(v, 'mol/L', s.c === v, () => change(q => { q.c = v; }))));
      live.append(el('div', { className: 'live-row' }, el('span', { className: 'flow-label', textContent: t('speed') }), seg(B().speeds.map(v => [v, ltr('×' + v)]), s.speed || B().speeds[0], v => { s.speed = v; renderControls(); }, 'three')));
    }
    show(dom.hint, open()); dom.hint.textContent = t('hint.' + (fine() ? 'fine' : s.kind)); show(dom.real, open()); dom.real.textContent = t('real.' + (copper(s) ? 'copper' : s.kind));
    const inputs = exam() ? prac().inputs : []; show(dom.entry, exam() && state.exam.step === 2); show(dom.field1, inputs.length > 1); dom.entry.classList.toggle('one', inputs.length < 2); show(dom.readouts, !exam());
    renderMotion();
  }
  function renderMotion() {
    const s = state.set, on = open(); show(dom.motion, on); if (!on) return;
    dom.btnGo.textContent = t(s.phase === 'ready' ? 'go.' + (copper(s) ? 'copper' : s.kind) : s.phase === 'running' ? 'btnPause' : 'btnGoOn');
    dom.btnGo.classList.toggle('stop', s.phase === 'running'); show(dom.btnAgain, s.phase === 'stopped');
  }

  // ---------- tables shared by both modes ----------
  const TABLE = {   // what each row is about, the names of the values read, the worked-out columns, and how to work them out
    cool: { read: () => [t('colTime'), t('colTemp')], more: ['ln(T − T₀)'], work: o => [P.cool.point(o, state.exam.h).y.toFixed(2)] },
    melt: { read: () => [t('colTime'), t('colTemp')], more: [], work: () => [] },
    mix: { about: 'm (g)', read: () => [t('colTop')], short: ['T (°C)'], more: ['m × (T₁ − T)', 'Q (kJ)'], work: o => { const q = P.mix.point(o, state.exam.h); return [q.x.toFixed(2), q.y.toFixed(2)]; } },
    dissolve: { about: 'm (g)', name: o => o.m + (state.lang === 'ar' ? '، ' : ', ') + t('c.' + o.salt), read: () => [t('colFar')], short: ['T (°C)'], more: ['n (mol)', 'Q (kJ)'], work: o => { const q = P.dissolve.point(o, state.exam.h); return [q.x.toFixed(4), q.y.toFixed(3).replace('-', '−')]; } },
    neut: { about: 'n (mol)', name: o => (o.m * 0.025).toFixed(3), read: () => [t('colTop')], short: ['T (°C)'], more: ['Q (kJ)'], work: o => [P.neut.point(o, state.exam.h).y.toFixed(2)] }
  };
  function table(id) {
    const T = TABLE[id], read = T.read(), more = T.more.map(ltr);
    return { read, heads: [...(T.about ? [ltr(T.about)] : []), ...(T.short ? T.short.map(ltr) : read), ...more], row: o => [...(T.about ? [T.name ? T.name(o) : String(o.m)] : []), ...o.r.map(String), ...T.work(o)] };
  }
  const cells = list => { const tr = el('tr'); list.forEach(c => tr.append(el('td', { className: /^[−\d.–][^,،]*$/.test(c) ? 'num' : '', textContent: c }))); return tr; };
  function message(text, span) { const td = el('td', { colSpan: span, textContent: text }); td.style.textAlign = 'center'; td.style.color = 'var(--muted)'; return el('tr', {}, td); }
  function fillTable(head, body, heads, rows, newestFirst) {
    head.textContent = ''; body.textContent = '';
    head.append(el('tr', {}, ...['#', ...heads].map(h => el('th', { textContent: h }))));
    if (!rows.length) { body.append(message(t('noReadings'), heads.length + 1)); return; }
    rows.forEach((r, i) => body[newestFirst ? 'prepend' : 'append'](cells([i + 1, ...r])));
  }

  // ---------- explore panel ----------
  const COLORS = ['#0d5c6b', '#c4126a', '#b36b00', '#5a3fa0'];
  const curveName = v => (v.kind === 'cup' ? [ltr(v.water + ' mL'), t(v.lid ? 'lid.on' : 'lid.off')] : v.kind === 'tube' ? [t('s.' + v.sample)] : v.kind === 'mix' ? [t('m.' + v.metal), ltr(v.mass + ' g')] : [t('r.' + v.change), ltr(v.change === 'acid' ? v.c + ' mol/L' : v.n + ' mol')]).join(state.lang === 'ar' ? '، ' : ', ');
  function renderExplore() {
    const s = state.exploreSet;
    dom.partProps.textContent = '';
    if (!s) return;
    const choose = (id, key, list, now, f) => {
      const q = el('select', { className: 'input-ctrl', id });
      list.forEach(([v, name]) => q.append(new Option(/^[\d.]/.test(name) ? ltr(name) : name, v))); q.value = now; q.onchange = () => f(q.value);
      dom.partProps.append(el('div', { className: 'field', id: id + 'Box' }, el('label', { className: 'field-label', htmlFor: id, textContent: t(key) }), q));
    };
    choose('selKind', 'propKind', ['cup', 'tube', 'mix', 'react'].map(v => [v, t('kind.' + v)]), s.kind, v => change(q => { q.kind = v; q.water = v === 'mix' ? 100 : 200; }));
    if (s.kind === 'cup') { choose('selWater', 'propWater', E.WATERS.map(v => [v, v + ' mL']), s.water, v => change(q => { q.water = Number(v); })); choose('selLid', 'propLid', [['on', t('lid.on')], ['off', t('lid.off')]], s.lid ? 'on' : 'off', v => change(q => { q.lid = v === 'on'; })); }
    if (s.kind === 'tube') choose('selSample', 'propSample', [...E.PURE, 'wax'].map(v => [v, t('s.' + v)]), s.sample, v => change(q => { q.sample = v; }));
    if (s.kind === 'mix') { choose('selMetal', 'propMetal', E.METALS.map(v => [v, t('m.' + v)]), s.metal, v => change(q => { q.metal = v; })); choose('selMass', 'propMass', E.MASSES.map(v => [v, v + ' g']), s.mass, v => change(q => { q.mass = Number(v); })); }
    if (s.kind === 'react') { choose('selChange', 'propChange', ['acid', 'nitrate', 'chloride', 'blue', 'white'].map(v => [v, t('r.' + v)]), s.change, v => change(q => { q.change = v; })); if (s.change === 'acid') choose('selStrength', 'propStrength', E.STRENGTHS.map(v => [v, v + ' mol/L']), s.c, v => change(q => { q.c = Number(v); })); else choose('selMol', 'propMol', [0.01, 0.02, 0.03, 0.04, 0.05].map(v => [v, v + ' mol']), s.n, v => change(q => { q.n = Number(v); })); }
    dom.readouts.replaceChildren(...READ[s.kind].map(q => el('div', {}, el('span', { textContent: t(q) }), el('output', {}))));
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
  const enough = () => !E.missing(state.exam.id, state.exam.rows, state.exam.h);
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
    const e = state.exam; e.checked = E.check(prac(), e.h, parseFloat(dom.inCheck.value)) || 'ok';
    renderCheck(); if (e.checked !== 'ok') return;
    e.passed = true; setLimit(); goStep(2); toast(t('toastReady'));
  }
  function renderCheck() { const c = state.exam.checked; dom.checkMsg.textContent = c && c !== 'ok' ? t(c) : ''; }
  function helpSetup() {
    const e = state.exam;
    dom.inCheck.value = String(Number(E.setupValue(prac(), e.h).toFixed(4)));
    e.helped = true; e.checked = null; renderCheck(); toast(t('toastAuto'));
  }
  function logRow() {
    const e = state.exam, s = state.set, p = prac(), r = p.inputs.map((q, n) => parseFloat([dom.in0, dom.in1][n].value));
    if (s.phase === 'running') { toast(t('toastPause')); return; }
    if (p.top && s.phase === 'ready') { toast(t('toastStart')); return; }
    if (!r.every((x, n) => x > 0 || (p.inputs[n] === 'time' && x === 0))) { toast(t('toastNeed')); return; }
    const salt = e.id === 'dissolve' ? s.change : undefined, m = s.kind === 'mix' ? s.mass : salt ? s.g : s.c, now = Math.floor(s.time / 6 + 1e-6) / 10;
    if (e.rows.some(o => (p.top ? o.m === m : Math.abs(o.truth[0] - now) < 0.1))) { toast(t(p.top ? 'toastSame' : 'toastSameTime')); return; }
    e.rows.push({ r, m, salt, truth: p.top ? [tempNow(s)] : [now, tempNow(s)], best: p.top ? K.extreme(s) : null });
    e.line = null; e.result = null; setLimit(); dom.in0.value = dom.in1.value = ''; if (p.top) again();
    everything(); toast(t('toastRow', { n: e.rows.length }));
  }
  function undo() { const e = state.exam; e.rows.pop(); e.line = null; e.result = null; setLimit(); everything(); }
  function toPlot() {
    const no = E.missing(state.exam.id, state.exam.rows, state.exam.h);
    if (no) { toast(t(no)); return; }
    state.exam.finished = true; setLimit(); goStep(3);
  }

  // ---------- graph ----------
  const points = () => E.points(state.exam.id, state.exam.rows, state.exam.h);
  function graph() {
    if (exam()) return { pts: points(), a: prac().range(state.exam.rows, state.exam.h) };
    const slow = B().minutes, unit = slow ? 60 : 1, most = Math.max(0, ...state.curves.map(v => v.to)) / unit, x = slow ? Math.max(20, 10 * Math.ceil(most / 10)) : Math.max(60, 60 * Math.ceil(most / 60));
    return { pts: [], curves: state.curves, unit, a: { x0: 0, x, y0: 0, y: slow ? 100 : 60, xl: slow ? 't (min)' : 't (s)', yl: 'T (°C)' } };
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
    (curves || []).forEach((v, n) => { c.strokeStyle = COLORS[n]; c.lineWidth = 2.4; c.lineJoin = 'round'; c.beginPath(); for (let i = 0; i <= 160; i++) { const q = v.to * i / 160; c.lineTo(b.X(q / unit), b.Y(K.temp(v, q))); } c.stroke(); D.disc(c, b.X(v.to / unit), b.Y(K.temp(v, v.to)), 4, COLORS[n]); });
    pts.forEach(q => { D.disc(c, b.X(q.x), b.Y(q.y), 5.6, '#fff'); D.disc(c, b.X(q.x), b.Y(q.y), 4.2, TEAL); });
    if (!exam()) legend(curves);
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
  let named = '';
  function legend(curves) {   // in Explore Mode: which curve is which
    const key = state.lang + (curves ? JSON.stringify(curves.map(curveName)) : kind()); if (key === named) return; named = key;
    dom.plotLegend.replaceChildren(...(curves && curves.length ? curves.map((v, n) => { const i = el('i', { className: 'swatch' }); i.style.background = COLORS[n]; return el('div', {}, i, curveName(v)); }) : [t('plot.free')]));
  }
  let lineEnd = 0, lineDrag = false;
  const activeLine = () => exam() && state.exam.step === 3 && state.exam.line;
  const fixed = n => prac().line === 'start' && n === 0;   // the line for the start of the gas always leaves from zero
  function moveLine(x, y) {
    const L = activeLine(), a = graph().a, q = L[lineEnd] || L[0], o = L[1 - lineEnd];
    const nx = clamp(x, a.x0, a.x); if (o && Math.abs(nx - o.x) < (a.x - a.x0) * 0.02) return; q.x = nx;
    q.y = clamp(y, a.y0, a.y);
    renderLineInfo(); drawPlot();
  }
  function bindPlot() {
    const at = ev => { const r = dom.plotCanvas.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
    dom.plotCanvas.addEventListener('pointerdown', ev => {
      const L = activeLine(); if (!L) return;
      const [x, y] = at(ev), b = plotBox(graph().a), d = L.map((q, n) => (fixed(n) ? 1e9 : L.length > 1 ? Math.hypot(b.X(q.x) - x, b.Y(q.y) - y) : Math.abs(b.Y(q.y) - y)));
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
    const L = state.exam.line, [p, q] = { cool: [1, 2], melt: [1, 1], mix: [1, 2], neut: [3, 2], dissolve: [4, 3] }[state.exam.id], pair = w => ltr('(' + w.x.toFixed(p) + ',\u00a0' + w.y.toFixed(q) + ')');
    dom.lineInfo.style.setProperty('--more', state.exam.id === 'dissolve' ? 1 : 0);   // room for the longest text (shared/lab.css)
    dom.lineInfo.textContent = !L ? '' : L.length > 1 ? t('linePoints', { a: pair(L[0]), b: pair(L[1]) }) : t('lineTop', { a: ltr(L[0].y.toFixed(1) + ' °C') });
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
    dom.schematic.innerHTML = p.cfg === 'weigh' ? D.balances(e.h.empty, e.h.empty + e.h.water) : p.cfg === 'moles' ? D.measured(e.h.take) : p.cfg === 'beaker' ? D.mixing(e.h.room, e.h.hot, K.mixed(e.h)) : D.thermometer(e.h.room);
    dom.cfgText.textContent = t('cfg.' + p.cfg, vars()); dom.btnAuto.textContent = t(p.cfg === 'thermo' ? 'btnReadIt' : 'btnFill');
    dom.labCheck.textContent = t('lbl.' + p.cfg); dom.inCheck.disabled = e.passed;
    renderCheck();

    // 3 Measure
    dom.measText.textContent = t('meas.' + e.id, vars());
    fillTable(dom.examHead, dom.examBody, T.heads, e.rows.map(T.row));
    dom.lab0.textContent = T.read[0]; dom.lab1.textContent = T.read[1] || '';
    dom.btnUndo.disabled = !e.rows.length;
    const left = p.need - e.rows.length, no = E.missing(e.id, e.rows, e.h), ok = left <= 0 && !no;
    dom.needNote.textContent = ok ? t('needDone') : left > 0 ? t('needMore', { n: left }) : t(no);
    dom.needNote.className = 'note' + (ok ? ' ok' : '');

    // 4 Plot, 5 Calculate
    dom.plotText.textContent = t('plot.' + e.id); renderLineInfo();
    dom.plotCanvas.tabIndex = e.step === 3 ? 0 : -1;
    dom.calcText.textContent = t('calc.' + e.id, vars());
    dom.answers.textContent = '';
    p.answers(e.h).forEach(a => {
      const id = 'ans-' + a.id, inp = el('input', { type: 'number', id, className: 'input-ctrl', step: 'any', min: a.signed || a.sign ? '' : 0, inputMode: a.sign ? '' : 'decimal', value: e.answers[a.id] == null ? '' : e.answers[a.id] });
      inp.oninput = () => { e.answers[a.id] = inp.value; };
      dom.answers.append(el('div', { className: 'field' }, el('label', { className: 'field-label', htmlFor: id, textContent: t('ans.' + a.id, vars()) }), inp));
    });
    show(dom.examFeedback, !!e.result); show(dom.afterSubmit, !!e.result);
    if (e.result) renderFeedback();
    showSheet(e.result ? e.id : null); showTest();
  }

  // ---------- marking ----------
  const vars = () => { const h = state.exam.h; return { w: ltr(h.cup + ' J'), t: ltr(h.room + ' °C'), hot: ltr((h.hot || 0) + ' °C'), c: ltr((h.take || 0) + ' mol/L'), s: h.sample ? t('s.' + h.sample) : h.metal ? t('m.' + h.metal) : '' }; };
  function submit() {
    const e = state.exam, list = prac().answers(e.h);
    if (list.some(a => !(a.sign ? Math.abs(parseFloat(e.answers[a.id])) : E.number(a, e.answers[a.id])) > 0)) { toast(t('toastAnswers')); return; }
    e.result = {}; list.forEach(a => { e.result[a.id] = E.number(a, e.answers[a.id]); });
    renderExam();
  }
  const withUnit = (x, a) => tie(x.toFixed(a.digits).replace('-', '−') + (a.unit ? ' ' + a.unit : ''));
  function analyse() {
    const e = state.exam, p = prac(), N = [], off = E.away(e.id, e.rows, e.h, e.line), line = lineOf(e.line), best = E.bestLine(e.id, points()), deg = x => ltr(x.toFixed(p.fine ? 2 : 1) + ' °C'), [late, blind] = p.fine ? [0.06, 0.11] : [0.4, 0.4];   // °C that a reading may miss the top by, and the scale
    const rowsOf = f => e.rows.map((o, i) => [i + 1, o]).filter(([, o]) => f(o));
    const rows = p.answers(e.h).map(a => ({ a, got: e.result[a.id], err: (e.result[a.id] / a.value - 1) * 100, far: Math.abs((a.sign ? Math.abs(e.result[a.id] / a.value) : e.result[a.id] / a.value) - 1) * 100 }));   // err is shown. far decides the mark: a wrong sign is told apart
    // Was the reading taken at the top? And was it written down as the lab showed it?
    rowsOf(o => o.best != null && Math.abs(o.best - o.truth[0]) > late).forEach(([i, o]) => N.push(t('fbTop', { r: i, a: deg(o.truth[0]), b: deg(o.best) })));
    let wrong = 0;   // readings written down wrongly
    p.inputs.forEach((q, n) => rowsOf(o => Math.abs(o.r[n] - o.truth[n]) > (q === 'time' ? 0.25 : blind)).forEach(([i, o]) => { wrong++; N.push(t('fbWrote', { r: i, a: q === 'time' ? ltr(o.truth[n].toFixed(1) + ' min') : deg(o.truth[n]), b: String(o.r[n]) })); }));
    // Never good work: an answer that follows neither from the student's own line nor from the best one and, on the fine scale, two readings that are written down wrongly
    let slip = !!p.fine && wrong > 1;
    rows.forEach(({ a, got }) => {
      const size = a.sign ? Math.abs : x => x, own = size(a.from(line, e)), top = size(a.from(best, e)), said = size(got), q = t('ans.' + a.id, vars()), limit = Math.min(0.03, p.tol[0] / 100), fits = (v, part) => Math.abs(said - v) <= part * v + 0.5 * 10 ** -a.digits || [v, Number(v.toFixed(a.digits))].some(x => said === Number(x.toPrecision(2)));   // rounded, perhaps to two figures, and perhaps in two steps
      if (a.table) N.push(t('fbTable', { q, a: ltr(withUnit(a.from(best, e), a)) })); else if (own > 0 && top > 0) N.push(t('fbLine', { q, a: ltr(withUnit(own, a)), b: ltr(withUnit(top, a)) }));
      // The water follows from the two other answers as the student gave them, too
      const sum = a.id === 'water' && fits(size(e.result.white - e.result.blue), 0);
      if (own > 0 && !fits(own, 0.03) && !fits(top, off ? 0.05 : limit) && !sum) { slip = true; N.push(a.id === 'water' ? t('fbHess', { q }) : t(a.table ? 'fbSum' : 'fbMath', { q, m: ltr(withUnit(a.table ? a.from(line, e) : own, a)) })); }
      else if (a.sign && got * a.value < 0) { slip = true; N.push(t(a.value > 0 ? 'fbSignIn' : 'fbSignOut', { q })); }
    });
    if (off) N.push(t(p.line === 'flat' ? 'fbPlaceOff' : 'fbLineOff'));
    N.push(t('fact.' + e.id, vars())); N.push(t(e.pred.pick === p.right ? 'fbPredYes' : 'fbPredNo', { a: '“' + t('q.' + e.id + '.' + p.right) + '”' }));
    const guess = p.guess(e.h), said = x => ltr((x + ' ' + p.unit).trim());
    N.push(Math.abs(e.pred.guess / guess - 1) <= 0.02 ? t('fbPredYes', { a: said(sig(guess, 3)) }) : t('fbGuess', { a: said(sig(e.pred.guess, 4)), b: said(sig(guess, 3)) }));
    if (e.helped) N.push(t('fbHelped'));
    return { rows, notes: N, off, slip };
  }
  function renderFeedback() {
    const r = analyse(), box = dom.examFeedback, worst = Math.max(...r.rows.map(x => x.far)), [good, fair] = prac().tol, ok = worst <= good && !r.off && !r.slip;
    box.className = 'feedback-box ' + (ok ? 'pass' : worst <= fair ? 'warn' : 'fail');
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
    if (ex) { if (!state.exam || practical) newExam(practical || 'cool'); else state.set = state.exam.set; } else state.set = state.exploreSet;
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
  state.set = state.exploreSet = E.bench(); if (link && link[0] === '#try-wax') Object.assign(state.set, { kind: 'tube', sample: 'wax' });
  if (link && link[1] === 'try' && E.BENCH[link[2]]) Object.assign(state.set, { kind: link[2], water: link[2] === 'mix' ? 100 : 200 });
  bind();
  setMode('explore');
  resize();
  applyLanguage();
  const wanted = link && link[1] === 'practical' && P[link[2]] ? link[2] : null;
  // Raise v when the shape of state.exam changes, so that older saved work is not opened. A clock that was running is saved as stopped.
  const still = s => s && Object.assign({}, s, s.phase === 'running' ? { phase: 'stopped' } : null);
  const opened = window.OfflineSave.start({
    name: 'heat', v: 1, link: wanted, explore: !!link && link[1] === 'try',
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
    { id: 'warm', set: () => put({ kind: 'cup', water: 100, lid: false, speed: 60 }), check: () => (passed() < 1200 ? 'd.warm.wait' : K.cup(state.set, 1200) > 50 ? null : 'd.warm.cold') },
    { id: 'metal', mix: ['aluminium', 'copper', 'lead'], hide: '#panelParts', set: metal => put({ kind: 'mix', metal, water: 100, mass: 200, speed: 5 }), tested: () => passed() > 40 },
    { id: 'cold', set: () => put({ kind: 'react', change: 'acid', n: 0.02 }), check: () => { const s = state.set, coldest = passed() > 60 ? K.extreme(s) : tempNow(s); return !passed() ? 'd.cold.wait' : s.change === 'blue' ? 'd.cold.weak' : s.change !== 'nitrate' ? 'd.cold.hot' : coldest < 13 ? null : s.n < 0.05 ? 'd.cold.more' : 'd.cold.wait'; } },
    { id: 'candle', mix: ['stearic', 'myristic', 'lauric'], hide: '#panelParts', set: sample => put({ kind: 'tube', sample, speed: 30 }), tested: () => K.tube(state.set, passed()).liquid < 0.8 }
  ];
  window.OfflineDiscover.start({
    name: 'heat', t, safe: true, puzzles: PUZZLES, hide: '#hint, #real, #readouts, #panelPlot, #panelLedger, #btnRecord, #selKindBox',
    explore: () => { if (exam()) setMode('explore'); }, pack: () => still(state.set), open: openBench
  });
  new ResizeObserver(resize).observe(dom.bench);
  new ResizeObserver(() => drawPlot()).observe(dom.panelPlot);
  if (document.fonts && document.fonts.load) document.fonts.load('600 14px "OL Barlow"').then(resize, () => {});
  window.heat = { state, K, E };   // for the browser checks
})();
