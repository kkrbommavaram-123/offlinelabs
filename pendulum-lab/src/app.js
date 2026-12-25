/* Pendulum lab: the clock, controls, graph and Practical Mode.
   Mechanics come from PendulumKernel, set-ups and marking from PendulumPracticals, pictures from PendulumDraw.
   All text comes from the JSON block with id "i18n". */
(function () {
  const K = window.PendulumKernel, E = window.PendulumPracticals, D = window.PendulumDraw;
  const STR = window.OfflinePack.unpack(JSON.parse(document.getElementById('i18n').textContent));
  const I18N = window.OfflineI18n, P = E.PRACTICALS, RAD = K.RAD;
  const dom = {};
  document.querySelectorAll('[id]').forEach(e => { dom[e.id] = e; });

  const state = { lang: I18N.saved(STR), mode: 'explore', set: null, exploreSet: null, exam: null, ledger: [], graph: 'wave' };

  // ---------- text ----------
  const t = (key, vars) => I18N.text(STR, state.lang, key, vars);
  const iso = s => I18N.isolate(s, state.lang);
  const ltr = s => (I18N.info(state.lang).dir === 'rtl' && s ? '\u2066' + s + '\u2069' : s);   // a whole formula, kept left to right inside Arabic
  const showSheet = window.OfflineSheet.start({ t: (key, vars) => t(key, vars), data: () => sheetData() });
  const showTest = window.OfflineTest.start({   // a teacher's test (shared/testmode.js)
    name: 'pendulum', practicals: /*@UNKNOWNS@*/, t: (key, vars) => t(key, vars), exam: () => state.exam, data: () => sheetData(), notes: () => analyse().notes,
    make: (id, rnd) => P[id].make(rnd), begin: (id, h) => { newExam(id, h); everything(); }
  });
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
  const lining = () => exam() && state.exam.step === 1 && prac().cfg === 'zero' && !state.exam.passed;   // sliding the sideways scale to its zero
  const open = () => !exam() || state.exam.step === 2;                             // the pendulum can be used
  const camera = () => !exam() || !!prac().camera;
  // One damping run is one swing: once a reading is in the table, the bob and the watch must not start again.
  const committed = () => exam() && !!prac().camera && state.exam.rows.length > 0;
  const has = what => !exam() || (open() && prac().free.includes(what));

  // ---------- the clock ----------
  let paused = false, sys = null, sysFor = '', last = 0, spare = 0, trail = [], trace = [], gate = { at: null, T: null }, start = 0;
  function system() {
    const s = state.set, key = [s.world, s.top, s.d, s.bob, s.air, s.loss].join();
    if (key !== sysFor) { sysFor = key; sys = E.systemOf(s); }
    return sys;
  }
  const running = () => !paused && (state.set.phase === 'swing' || state.set.watch.on);
  function advance(dt) {   // whole steps of the solver; what is left over waits for the next frame
    const s = state.set, S = system();
    for (spare += dt; spare >= K.STEP; spare -= K.STEP) {
      if (s.phase === 'swing') {
        const q = K.step(S, s);
        if (s.th < 0 && q.th >= 0) {   // the light gate at the lowest point times whole swings
          const at = s.t + K.STEP * s.th / (s.th - q.th);
          if (gate.at != null) gate.T = at - gate.at;
          gate.at = at;
        }
        const turned = s.om > 0 && q.om <= 0;
        s.th = q.th; s.om = q.om; s.t += K.STEP;
        if (turned && s.photo) { s.photo = false; s.shot = true; paused = true; spare = 0; renderMotion(); return; }
      } else s.t += K.STEP;
    }
  }
  function tick(now) {
    const s = state.set, dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now;
    if (!running()) { asked = false; paint(); return; }
    advance(dt * s.speed);
    if (s.phase === 'swing') { trail.push(s.th); if (trail.length > 12) trail.shift(); if (!exam()) { trace.push([s.t, s.th / RAD]); while (trace.length && trace[0][0] < s.t - 12) trace.shift(); } }
    paint(); requestAnimationFrame(tick);
  }

  // ---------- moving the bob ----------
  const widest = s => Math.min(60, Math.asin(Math.min(1, 62 / E.lengthOf(s))) / RAD);   // so that the bob stays in the picture
  function still(phase) {   // take hold of the bob
    const s = state.set;
    s.phase = phase; s.om = 0; s.photo = s.shot = false; paused = false; trail = []; gate = { at: null, T: null };
    if (s.watch.on) s.watch.start = null;   // this timing is spoilt
    if (phase === 'rest') s.th = 0;
  }
  function hold(angle) {   // pull aside to an angle in degrees
    const s = state.set, a = clamp(tenth(angle), -widest(s), widest(s));
    if (s.phase !== 'held') still('held');
    s.angle = Math.abs(a); s.th = a * RAD; wake();
  }
  function letGo() {
    const s = state.set;
    if (s.phase === 'rest') hold(s.angle || 8);
    s.phase = 'swing'; s.om = 0; paused = false; trace = []; start = system() && K.energy(sys, s).height; renderMotion(); wake();
  }
  function resetWatch() { state.set.watch = { on: false, from: 0, sum: 0, start: null }; }
  function changeStand(f) {   // a new length or bob: the bob hangs still and the old time no longer counts
    if (state.set.phase !== 'rest') still('rest');
    f(state.set); resetWatch(); state.set.angle = Math.min(state.set.angle, widest(state.set)); syncLive(); renderMotion(); wake();
  }
  const setTop = v => changeStand(s => { s.top = clamp(tenth(v), E.LOW, E.HIGH); });
  function pressWatch() {
    const s = state.set, w = s.watch;
    if (!open() || paused) return;
    if (w.on) { w.sum = E.watchOf(s); w.on = false; }
    else {
      if (w.sum) resetWatch();
      Object.assign(s.watch, { on: true, from: s.t, start: s.phase === 'swing' ? { amp: K.amplitude(system(), s) / RAD, speed: s.speed } : null });
    }
    renderMotion(); wake();
  }

  // ---------- painting ----------
  let scene = D.TALL, k = 1, dpr = 1, roomFor = '', asked = false;
  const bgCtx = dom.benchRoom.getContext('2d'), ctx = dom.benchCanvas.getContext('2d'), plotCtx = dom.plotCanvas.getContext('2d');
  function resize() {
    const W = dom.bench.clientWidth;
    if (!W) return;
    scene = W >= 560 ? D.WIDE : D.TALL;
    dom.bench.classList.toggle('wide', scene === D.WIDE);
    k = W / scene.w; dpr = Math.min(navigator.deviceMemory <= 2 ? 1.5 : 2, window.devicePixelRatio || 1);
    [dom.benchCanvas, dom.benchRoom].forEach(c => { c.width = Math.round(W * dpr); c.height = Math.round(scene.h * k * dpr); });
    [bgCtx, ctx].forEach(c => c.setTransform(dpr * k, 0, 0, dpr * k, 0, 0));
    roomFor = ''; wake(); drawPlot();
  }
  function wake() { if (!asked) { asked = true; last = performance.now(); requestAnimationFrame(tick); } }
  const secret = () => (exam() ? !!prac().secret && !state.exam.result : !!state.set.secret);
  function paint() {
    const s = state.set, room = s.world + s.ruler + secret();
    if (roomFor !== room) { roomFor = room; D.room(bgCtx, scene, s, secret()); }
    ctx.clearRect(0, 0, scene.w, scene.h);
    const hand = open() && !committed();
    D.pendulum(ctx, scene, s, { trail: paused ? [] : trail, grip: hand && s.phase !== 'swing' });
    D.lengthLens(ctx, scene, s, t('nLength'));
    D.swingLens(ctx, scene, s, t(s.ruler ? 'nPlace' : 'nAngle'));
    const p = D.place(scene, s);
    show(dom.knob, hand);
    dom.knob.style.left = p.x * k + 'px'; dom.knob.style.top = p.y * k + 'px';
    dom.watchFace.textContent = E.watchOf(s).toFixed(2);
    if (!exam()) { updateReadouts(); if (state.graph === 'wave') drawPlot(); }
  }
  function updateReadouts() {
    const s = state.set, S = system(), e = K.energy(S, s), now = e.kinetic + e.height, all = s.phase === 'swing' ? Math.max(start, now) : now;
    const list = dom.readouts.querySelectorAll('output'), put = (n, v) => { if (list[n].textContent !== v) list[n].textContent = v; };
    put(0, S.L.toFixed(3) + ' m'); put(1, gate.T && s.phase === 'swing' ? gate.T.toFixed(3) + ' s' : '–'); put(2, K.small(S.g, S.L).toFixed(3) + ' s'); put(3, S.g.toFixed(2) + ' m/s²');
    [[dom.eK, e.kinetic], [dom.eH, e.height], [dom.eL, all - now]].forEach(([b, v]) => { b.style.width = (all > 0 ? v / all * 100 : 0).toFixed(1) + '%'; });
  }

  // ---------- controls under the stand ----------
  const sync = [];
  const syncLive = () => { sync.forEach(f => f()); };
  function row(name, range, extra, color) {
    const label = el('span', { className: 'flow-label', textContent: name }), kids = [label];
    if (color) { const w = el('i', { className: 'swatch' }); w.style.background = color; label.prepend(w); }
    if (range) {
      const r = el('input', { type: 'range', min: range.min, max: range.max(), step: range.step, ariaLabel: name });
      r.value = range.get(); r.oninput = () => range.set(parseFloat(r.value));
      sync.push(() => { r.max = range.max(); r.value = range.get(); });
      kids.push(r);
    }
    return el('div', { className: 'live-row' + (range ? ' has-range' : '') + (extra ? '' : ' plain') }, ...kids, extra);
  }
  const steps = (list, unit, f) => el('div', { className: 'steps-btn' }, ...list.map(d => { const s = (d < 0 ? '−' : '+') + Math.abs(d); return el('button', { className: 'btn', textContent: s, ariaLabel: s + ' ' + unit, onclick: () => f(d) }); }));
  const seg = (list, now, f, cls = '') => el('div', { className: 'segmented ' + cls }, ...list.map(([v, name]) => { const b = el('button', { className: 'seg-btn' + (v === now ? ' active' : ''), textContent: name, onclick: () => f(v) }); b.setAttribute('aria-pressed', v === now); return b; }));
  function renderControls() {
    const s = state.set, live = dom.live;
    sync.length = 0; live.textContent = '';
    if (lining()) live.append(row(t('slideScale'), { min: -4, max: () => 4, step: 0.05, get: () => s.shift, set: v => { s.shift = v; wake(); } }, steps([-0.1, 0.1], 'cm', d => { s.shift = clamp(tenth(s.shift + d), -4, 4); syncLive(); wake(); }), D.B_COL));
    if (open()) {
      if (has('bob')) live.append(el('div', { className: 'bobs' }, ...Object.keys(K.BOBS).map(b => {
        const x = el('button', { className: 'bob-btn' + (b === s.bob ? ' active' : ''), onclick: () => { changeStand(q => { q.bob = b; }); renderControls(); } }, t('bob.' + b), el('b', { className: 'num', textContent: E.massOf(b, s.d) + ' g' }));
        x.setAttribute('aria-pressed', b === s.bob); return x;
      })));
      if (has('top')) live.append(row(t('length'), { min: E.LOW, max: () => E.HIGH, step: 0.5, get: () => s.top, set: setTop }, steps([-5, -0.1, 0.1, 5], 'cm', d => { setTop(s.top + d); }), D.A_COL));
      if (!committed()) live.append(row(t('pull'), { min: 0, max: () => widest(s), step: 0.5, get: () => (s.phase === 'held' ? Math.abs(s.th / RAD) : 0), set: v => { hold(v); renderMotion(); } }, steps([-1, 1], '°', d => { hold((s.phase === 'held' ? s.th / RAD : 0) + d); syncLive(); renderMotion(); }), D.B_COL));
      live.append(row(t('speed'), null, seg([[1, '×1'], [2, '×2'], [4, '×4']], s.speed, v => { s.speed = v; if (s.watch.on && s.watch.start) s.watch.start.speed = Math.max(v, s.watch.start.speed); renderControls(); })));
    }
    show(dom.hint, open() || lining());
    dom.hint.textContent = t(lining() ? 'hintZero' : !exam() ? 'hintFree' : prac().camera ? 'hintDamping' : 'hintTiming');
    show(dom.entry, exam() && state.exam.step === 2);
    [dom.btnRecord, dom.readouts, dom.energy].forEach(e => show(e, !exam()));
    renderMotion();
  }
  function renderMotion() {   // buttons that follow the bob and the watch
    const s = state.set, w = s.watch, go = s.phase === 'swing';
    show(dom.motion, open());
    show(dom.btnGo, !committed()); dom.btnGo.textContent = t(go ? 'btnCatch' : 'btnGo');
    show(dom.btnPause, go && (paused || camera())); dom.btnPause.textContent = t(paused ? 'btnGoOn' : 'btnPause');
    show(dom.btnPhoto, camera() && go && !paused); dom.btnPhoto.disabled = s.photo;
    show(dom.watch, open() || !!E.watchOf(s));
    dom.btnWatch.textContent = t(w.on ? 'watchStop' : 'watchStart'); dom.btnWatch.classList.toggle('on', w.on);
    dom.btnWatch.disabled = !open() || paused || committed(); dom.btnReset.disabled = !open() || committed();
    show(dom.shotFlag, open() && paused); dom.shotFlag.textContent = t(s.shot ? 'shotTurn' : 'shotPause');
  }

  // ---------- tables shared by both modes ----------
  const EXPLORE = { read: () => [t('colWorld'), 'L (cm)', 'm (g)', t('colSwing'), 'T (s)'].map(ltr) };
  const TABLE = {   // names of the two values read, the worked-out columns, and how to work them out
    square: p => ({ read: [t('colTop'), t('colTime', { n: p.swings })], more: ['L (cm)', 'T (s)', 'T² (s²)'].map(ltr), work: (r, d) => { const q = p.point(r, d, p.swings); return [q.x.toFixed(1), Math.sqrt(q.y).toFixed(3), q.y.toFixed(3)]; } }),
    mass: p => ({ read: [t('colMass'), t('colTime', { n: p.swings })], more: [ltr('T (s)')], work: r => [(r[1] / p.swings).toFixed(3)] }),
    damping: () => ({ read: [t('colClock'), t('colWide')], more: [ltr('A² (cm²)')], work: r => [(r[1] ** 2).toFixed(1)] })
  };
  const table = id => (TABLE[id] || TABLE.square)(P[id]);
  const cells = list => { const tr = el('tr'); list.forEach(c => tr.append(el('td', { className: /^[\d.–]/.test(c) ? 'num' : '', textContent: c }))); return tr; };
  function message(text, span) { const td = el('td', { colSpan: span, textContent: text }); td.style.textAlign = 'center'; td.style.color = 'var(--muted)'; return el('tr', {}, td); }
  function fillTable(head, body, heads, rows, newestFirst) {
    head.textContent = ''; body.textContent = '';
    head.append(el('tr', {}, ...['#', ...heads].map(h => el('th', { textContent: h }))));
    if (!rows.length) { body.append(message(t('noReadings'), heads.length + 1)); return; }
    rows.forEach((r, i) => body[newestFirst ? 'prepend' : 'append'](cells([i + 1, ...r])));
  }

  // ---------- explore panel ----------
  function renderExplore() {
    const s = state.exploreSet;
    dom.partProps.textContent = '';
    if (!s) return;
    const pick = (id, key, list, now, f) => {
      const q = el('select', { className: 'input-ctrl', id });
      list.forEach(([v, name]) => q.append(new Option(name, v))); q.value = now; q.onchange = () => f(q.value);
      dom.partProps.append(el('div', { className: 'field' }, el('label', { className: 'field-label', htmlFor: id, textContent: t(key) }), q));
    };
    pick('selWorld', 'propWorld', Object.keys(K.WORLDS).map(w => [w, t('world.' + w) + ltr(' (g = ' + K.WORLDS[w].toFixed(2) + ' m/s²)')]), s.world, v => changeStand(q => { q.world = v; }));
    pick('selAir', 'propAir', [['yes', t('airYes')], ['no', t('airNo')]], s.air ? 'yes' : 'no', v => changeStand(q => { q.air = v === 'yes'; q.loss = q.air ? 0.004 : 0; }));
    fillTable(dom.ledgerHead, dom.ledgerBody, EXPLORE.read(), state.ledger.map(r => [t('world.' + r.world), r.L.toFixed(1), r.m, r.amp.toFixed(0) + '°', r.T.toFixed(3)]), true);
    dom.plotTabs.replaceChildren(...seg([['wave', t('tabWave')], ['readings', t('tabReadings')]], state.graph, v => { state.graph = v; renderExplore(); drawPlot(); }).childNodes);
  }
  function record() {
    const s = state.set;
    if (!(gate.T && s.phase === 'swing')) { toast(t('toastSwing')); return; }
    state.ledger.push({ world: s.world, L: E.lengthOf(s), m: String(E.massOf(s.bob, s.d)), amp: K.amplitude(system(), s) / RAD, T: gate.T });
    state.graph = 'readings'; renderExplore(); drawPlot(); toast(t('toastRecorded'));
  }

  // ---------- Practical Mode ----------
  function newExam(id, given) {
    const h = given || P[id].make(Math.random);
    state.exam = { id, run: Math.random(), h, step: 0, maxStep: 0, pred: null, checked: null, helped: false, d: null, passed: false, finished: false, rows: [], line: null, answers: {}, result: null };
    state.set = P[id].setup(h); paused = false; trail = [];
    [dom.in0, dom.in1, dom.inDia, dom.inGuess].forEach(e => { e.value = ''; });
    document.querySelectorAll('input[name=pred]').forEach(r => { r.checked = false; });
  }
  const LEAST = E.LEAST;   // readings needed before the graph
  // Damping: the readings must reach down past half of the first A², or the graph has no answer on it.
  const deepEnough = () => { const e = state.exam, q = points(); return e.id !== 'damping' || (q.length > 1 && Math.min(...q.map(p => p.y)) < q[0].y / 2); };
  const enough = () => state.exam.rows.length >= LEAST && deepEnough();
  // The furthest step open now. Taking readings back out closes the graph and the marking again.
  function setLimit() { const e = state.exam; e.maxStep = e.finished && enough() ? 4 : e.passed ? 2 : 1; }
  const toTop = () => { if (window.innerWidth <= 1020) window.scrollTo(0, 0); };
  function goStep(n) {
    const e = state.exam;
    if (n > e.maxStep) return;
    if (e.step === 2 && n !== 2 && state.set.phase === 'swing') paused = true;   // the swing waits for the student to come back
    e.step = n;
    if (n >= 3 && !e.line) e.line = startLine();
    everything(); toTop();
  }
  function lock() {
    const e = state.exam, p = prac(), r = document.querySelector('input[name=pred]:checked'), g = parseFloat(dom.inGuess.value);
    if (!r || (p.guess && !(g > 0))) { toast(t('toastPredict')); return; }
    e.pred = { pick: Number(r.value), guess: g };
    e.maxStep = 1; goStep(1);
  }
  function checkSetup() {
    const e = state.exam, p = prac(), d = parseFloat(dom.inDia.value);
    e.checked = E.check(p, e.h, state.set, d) || 'ok';
    renderCheck();
    if (e.checked !== 'ok') return;
    if (p.cfg === 'vernier') e.d = d;
    if (!e.passed) { p.start(state.set, e.h); e.passed = true; }
    setLimit(); goStep(2); toast(t('toastReady'));
  }
  function renderCheck() { const c = state.exam.checked; dom.checkMsg.textContent = c && c !== 'ok' ? t(c) : ''; }
  function helpSetup() {
    const e = state.exam;
    if (prac().cfg === 'zero') { state.set.shift = 0; syncLive(); wake(); } else dom.inDia.value = e.h.d.toFixed(2);
    e.helped = true; e.checked = null; renderCheck(); toast(t('toastAuto'));
  }
  function logRow() {
    const e = state.exam, p = prac(), s = state.set, w = s.watch, r = [dom.in0, dom.in1].map(i => parseFloat(i.value));
    if (!r.every(x => x > 0 || (p.camera && x === 0))) { toast(t('toastNeed')); return; }
    if (p.camera) {
      if (!s.shot) { toast(t('toastPhoto')); return; }
      if (!w.on) { toast(t('toastWatchOn')); return; }
      const truth = [E.watchOf(s), E.lengthOf(s) * Math.sin(s.th)];
      if (e.rows.some(o => Math.abs(o.truth[0] - truth[0]) < 1)) { toast(t('toastSameTime')); return; }
      e.rows.push({ r, truth });
    } else {
      if (w.on || !w.sum || !w.start) { toast(t('toastWatch')); return; }
      const truth = [p.free.includes('bob') ? E.massOf(s.bob, s.d) : s.top, w.sum];
      if (e.rows.some(o => Math.abs(o.truth[0] - truth[0]) < 0.95)) { toast(t(e.id === 'mass' ? 'toastSameBob' : 'toastSamePlace')); return; }
      const T = K.period(system(), w.start.amp * RAD);   // tells how many swings really passed, to explain errors at the end
      e.rows.push({ r, truth, n: w.sum / T, T, amp: w.start.amp, speed: w.start.speed });
      still('rest'); resetWatch();
    }
    e.line = null; e.result = null; setLimit(); dom.in0.value = dom.in1.value = '';
    everything(); toast(t('toastRow', { n: e.rows.length }));
  }
  function undo() {
    const e = state.exam; e.rows.pop(); e.line = null; e.result = null; setLimit(); everything();
  }
  function toPlot() {
    const e = state.exam;
    if (e.rows.length < LEAST) { toast(t('toastMore')); return; }
    if (!deepEnough()) { toast(t('toastHalf')); return; }
    e.finished = true; setLimit(); goStep(3);
  }

  // ---------- graph ----------
  const points = () => E.points(state.exam.id, state.exam.rows, state.exam.d);
  function graph() {
    if (exam()) { const pts = points(); return { pts, a: prac().range(pts) }; }
    if (state.graph === 'wave') { const x = Math.max(12, state.set.t), top = Math.max(10, Math.ceil(Math.max(state.set.angle, Math.abs(state.set.th / RAD)) / 5) * 5); return { wave: true, pts: [], a: { x0: x - 12, x, y0: -top, y: top, xl: 't (s)', yl: 'θ (°)' } }; }
    const pts = state.ledger.map(r => ({ x: r.L, y: r.T ** 2, color: D.COLOR[r.world] })), most = Math.max(5, ...pts.map(p => p.y * 1.1));
    const big = 10 ** Math.floor(Math.log10(most));
    return { pts, a: { x0: 0, x: 140, y0: 0, y: Math.ceil(most / big) * big, xl: 'L (cm)', yl: 'T² (s²)' } };
  }
  const startLine = () => E.start(state.exam.id, state.exam.rows, state.exam);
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
    const { pts, a, wave } = graph(), b = plotBox(a), { pad } = b, right = pad.l + b.w, foot = pad.t + b.h;
    c.fillStyle = '#fbfefd'; c.fillRect(pad.l, pad.t, b.w, b.h);
    const sx = pitch(a.x - a.x0), sy = pitch(a.y - a.y0), each = (lo, hi, s, f) => { for (let q = Math.ceil(lo / s - 1e-6); q * s <= hi + s * 1e-6; q++) f(Number((q * s).toPrecision(8))); };
    const grid = (dx, dy, color) => { c.strokeStyle = color; c.lineWidth = 1; c.beginPath(); each(a.x0, a.x, dx, v => { const x = Math.round(b.X(v)) + 0.5; c.moveTo(x, pad.t); c.lineTo(x, foot); }); each(a.y0, a.y, dy, v => { const y = Math.round(b.Y(v)) + 0.5; c.moveTo(pad.l, y); c.lineTo(right, y); }); c.stroke(); };
    if (!wave) grid(sx / 5, sy / 5, 'rgba(13,92,107,.09)');
    grid(sx, sy, 'rgba(13,92,107,.26)');
    each(a.x0, a.x, sx, v => D.text(c, sig(v, 6), b.X(v), foot + 14, 13, '#46606a')); each(a.y0, a.y, sy, v => D.text(c, sig(v), pad.l - 6, b.Y(v), 13, '#46606a', 'right'));
    D.text(c, a.xl, right, H - 14, 14, '#10282f', 'right');
    c.save(); c.translate(11, pad.t + b.h / 2); c.rotate(-Math.PI / 2); D.text(c, a.yl, 0, 0, 14, '#10282f'); c.restore();
    D.line(c, [[pad.l, pad.t], [pad.l, foot], [right, foot]], '#10282f', 1.6);
    c.save(); c.beginPath(); c.rect(pad.l - 7, pad.t - 7, b.w + 14, b.h + 14); c.clip();
    if (wave) { if (trace.length > 1) D.line(c, trace.map(q => [b.X(q[0]), b.Y(q[1])]), PINK, 2.4); }
    else if (exam() && prac().curve && pts.length > 1) D.line(c, pts.map(q => [b.X(q.x), b.Y(q.y)]), 'rgba(13,92,107,.5)', 1.8);
    pts.forEach(q => { D.disc(c, b.X(q.x), b.Y(q.y), 5.6, '#fff'); D.disc(c, b.X(q.x), b.Y(q.y), 4.2, q.color || TEAL); });
    dom.plotLegend.textContent = '';
    if (!exam()) {
      if (wave) dom.plotLegend.textContent = t('plotWave');
      else { const seen = [...new Set(state.ledger.map(r => r.world))], box = el('div', { className: 'legend-items' }); seen.forEach(w => { const i = el('i', { className: 'swatch' }); i.style.background = D.COLOR[w]; box.append(el('span', { className: 'legend-dot' }, i, t('world.' + w))); }); dom.plotLegend.append(seen.length ? box : t('plotFree')); }
    } else {
      const e = state.exam, L = e.step >= 3 && e.line;
      if (e.id === 'second' && L) { c.setLineDash([6, 5]); D.line(c, [[pad.l, b.Y(4)], [right, b.Y(4)]], '#b36b00', 1.6); c.setLineDash([]); dom.plotLegend.textContent = t('plotFour'); }
      if (L) {
        const { m, c: o } = lineOf(L);
        D.line(c, [[pad.l, b.Y(o + m * a.x0)], [right, b.Y(o + m * a.x)]], PINK, 2);
        if (e.step === 3) L.forEach((q, n) => { D.disc(c, b.X(q.x), b.Y(q.y), 12, 'rgba(196,18,106,.2)'); c.lineWidth = n === lineEnd ? 4 : 2.6; c.strokeStyle = PINK; c.beginPath(); c.arc(b.X(q.x), b.Y(q.y), 7.5, 0, 7); c.stroke(); });
      }
    }
    c.restore();
  }
  let lineEnd = 0, lineDrag = false;
  const activeLine = () => exam() && state.exam.step === 3 && state.exam.line;
  function moveLine(x, y) {
    const L = activeLine(), a = graph().a, q = L[lineEnd] || L[0], o = L[1 - lineEnd];
    if (L.length > 1) { const nx = clamp(x, a.x0, a.x); if (Math.abs(nx - o.x) < (a.x - a.x0) * 0.02) return; q.x = nx; }
    q.y = clamp(y, a.y0, a.y);
    renderLineInfo(); drawPlot();
  }
  function bindPlot() {
    const at = ev => { const r = dom.plotCanvas.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
    dom.plotCanvas.addEventListener('pointerdown', ev => {
      const L = activeLine(); if (!L) return;
      const [x, y] = at(ev), b = plotBox(graph().a), d = L.map(q => (L.length > 1 ? Math.hypot(b.X(q.x) - x, b.Y(q.y) - y) : Math.abs(b.Y(q.y) - y)));
      if (Math.min(...d) > 60) return;
      lineEnd = d.length < 2 || d[0] <= d[1] ? 0 : 1; lineDrag = true;
      dom.plotCanvas.setPointerCapture(ev.pointerId); drawPlot();
    });
    dom.plotCanvas.addEventListener('pointermove', ev => { if (!lineDrag) return; const [x, y] = at(ev), b = plotBox(graph().a); moveLine(b.toX(x), b.toY(y)); });
    ['pointerup', 'pointercancel'].forEach(n => dom.plotCanvas.addEventListener(n, () => { lineDrag = false; }));
    dom.plotCanvas.addEventListener('keydown', ev => {
      const L = activeLine(); if (!L) return;
      const a = graph().a, q = L[lineEnd] || L[0], s = ev.shiftKey ? 0.05 : 0.005, d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[ev.key];
      if (d) { ev.preventDefault(); moveLine(q.x + d[0] * s * (a.x - a.x0), q.y + d[1] * s * (a.y - a.y0)); }
      else if ((ev.key === 'Enter' || ev.key === ' ') && L.length > 1) { ev.preventDefault(); lineEnd = 1 - lineEnd; drawPlot(); }
    });
  }
  const lineOf = E.drawn;
  function renderLineInfo() {
    const e = state.exam, L = e.line, pair = w => ltr('(' + w.x.toFixed(1) + ', ' + w.y.toFixed(2) + ')');
    dom.lineInfo.textContent = !L ? '' : L.length > 1 ? t('linePoints', { a: pair(L[0]), b: pair(L[1]) }) : t('lineLevel', { a: ltr(e.id === 'mass' ? 'T = ' + L[0].y.toFixed(3) + ' s' : 'A² = ' + L[0].y.toFixed(1) + ' cm²') });
  }

  // ---------- render Practical Mode ----------
  const unitOf = a => (a.id === 'g' ? 'm/s²' : a.unit);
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
    dom.aim.textContent = t('aim.' + e.id); dom.predText.textContent = t('q.' + e.id);
    [0, 1, 2].forEach(i => { dom['pred' + i].textContent = t('q.' + e.id + '.' + i); });
    show(dom.guessField, !!p.guess);
    if (p.guess) dom.guessText.textContent = t('g.' + e.id, p.ask && p.ask(e.h));
    document.querySelectorAll('#predQ input, #inGuess, #btnLock').forEach(x => { x.disabled = !!e.pred; });

    // 2 Configure
    const ver = p.cfg === 'vernier';
    show(dom.schematic, ver); show(dom.diaField, ver);
    if (ver) dom.schematic.innerHTML = D.callipers(e.h.d, p.setup(e.h).bob);
    dom.cfgText.textContent = t(ver ? 'cfgVernier' : 'cfgZero'); dom.btnAuto.textContent = t(ver ? 'btnReadIt' : 'btnSlideIt');
    dom.inDia.disabled = e.passed;
    renderCheck();

    // 3 Measure
    dom.measText.textContent = t('meas.' + e.id) + (ver && e.d ? ' ' + t('radius', { r: ltr((e.d / 2).toFixed(2) + ' cm') }) : '');
    fillTable(dom.examHead, dom.examBody, [...T.read, ...T.more], e.rows.map(o => [...o.r.map(String), ...T.work(o.r, e.d)]));
    dom.lab0.textContent = T.read[0]; dom.lab1.textContent = T.read[1];
    dom.btnUndo.disabled = !e.rows.length;
    const left = p.need - e.rows.length, ok = left <= 0 && deepEnough();
    dom.needNote.textContent = ok ? t('needDone') : left > 0 ? t('needMore', { n: left }) : t('toastHalf');
    dom.needNote.className = 'note' + (ok ? ' ok' : '');

    // 4 Plot, 5 Calculate
    dom.plotText.textContent = t('plot.' + e.id); renderLineInfo();
    dom.plotCanvas.tabIndex = e.step === 3 ? 0 : -1;
    dom.calcText.textContent = t('calc.' + e.id);
    dom.answers.textContent = '';
    p.answers(e.h, e.rows).forEach(a => {
      const id = 'ans-' + a.id, inp = el('input', { type: 'number', id, className: 'input-ctrl', step: 'any', min: 0, inputMode: 'decimal', value: e.answers[a.id] == null ? '' : e.answers[a.id] });
      inp.oninput = () => { e.answers[a.id] = inp.value; };
      dom.answers.append(el('div', { className: 'field' }, el('label', { className: 'field-label', htmlFor: id, textContent: t('ans.' + a.id) }), inp));
    });
    show(dom.examFeedback, !!e.result); show(dom.afterSubmit, !!e.result);
    showSheet(e.result ? e.id : null);
    if (e.result) renderFeedback();
    showTest();
  }

  // ---------- marking ----------
  function submit() {
    const e = state.exam, list = prac().answers(e.h, e.rows);
    if (list.some(a => !(parseFloat(e.answers[a.id]) > 0))) { toast(t('toastAnswers')); return; }
    e.result = {}; list.forEach(a => { e.result[a.id] = parseFloat(e.answers[a.id]); });
    renderExam(); wake();   // the shutters open once a secret world is marked
  }
  const withUnit = (x, a) => x.toFixed(a.digits) + ' ' + unitOf(a);
  function analyse() {
    const e = state.exam, p = prac(), N = [], pts = points(), line = lineOf(e.line), rowsOf = f => e.rows.map((o, i) => [i + 1, o]).filter(([, o]) => f(o));
    const rows = p.answers(e.h, e.rows).map(a => ({ a, got: e.result[a.id], err: (e.result[a.id] / a.value - 1) * 100 }));
    const worst = i => Math.max(...e.rows.map(o => Math.abs(o.r[i] - o.truth[i])));
    if (p.secret) N.push(t('fbWorld', { w: t('world.' + e.h.world) }));
    if (p.camera) N.push(t('fbPlace', { n: worst(1).toFixed(1) }));
    else {
      if (e.id !== 'mass') N.push(t('fbScale', { n: worst(0).toFixed(1) }));
      const off = o => Math.round(o.n) !== p.swings;
      rowsOf(off).forEach(([i, o]) => N.push(t('fbCount', { r: i, k: o.n.toFixed(1), n: p.swings })));
      const good = e.rows.filter(o => !off(o)), slip = Math.max(0, ...good.map(o => Math.abs(o.truth[1] - p.swings * o.T)));
      if (good.length) N.push(t('fbSlip', { a: ltr(slip.toFixed(2) + ' s'), n: p.swings, b: ltr((slip / p.swings).toFixed(3) + ' s') }));
      if (Math.max(...e.rows.map(o => o.speed)) > 1) N.push(t('fbSpeed'));
      const wide = Math.max(...e.rows.map(o => o.amp));
      if (wide > 12) { const S = p.setup(e.h), y = E.systemOf(S); N.push(t('fbWide', { a: ltr(wide.toFixed(0) + '°'), n: ((K.period(y, wide * RAD) / K.period(y, 0.02) - 1) * 100).toFixed(1) })); }
    }
    rowsOf(o => Math.abs(o.r[1] - o.truth[1]) > (p.camera ? 0.35 : 0.06)).forEach(([i, o]) => N.push(t(p.camera ? 'fbWrotePlace' : 'fbWrote', { r: i, a: o.truth[1].toFixed(p.camera ? 1 : 2), b: String(o.r[1]) })));
    if (p.camera) rowsOf(o => Math.abs(o.r[0] - o.truth[0]) > 0.6).forEach(([i, o]) => N.push(t('fbWrote', { r: i, a: o.truth[0].toFixed(2), b: String(o.r[0]) })));
    const best = E.bestLine(e.id, pts), off = E.away(e.id, e.rows, e, e.line);
    if (p.curve) N.push(t('fbHalf', { a: ltr(best.c.toFixed(1) + ' cm²'), b: ltr(line.c.toFixed(1) + ' cm²') }));
    let slip = false;   // an answer that follows neither from the student's own line nor from the best one is never good work
    rows.forEach(({ a, got }) => {
      const own = a.from(line, pts), top = a.from(best, pts), limit = Math.min(0.03, p.tol[0] / 100), fits = (v, part) => Math.abs(got - v) <= part * v + 0.5 * 10 ** -a.digits || got === Number(v.toPrecision(2));   // rounded, perhaps to two figures
      if (own > 0 && top > 0) N.push(t(e.id === 'mass' ? 'fbMean' : 'fbLine', { q: t('ans.' + a.id), a: ltr(withUnit(own, a)), b: ltr(withUnit(top, a)) }));
      if (own > 0 && !fits(own, limit) && !fits(top, off ? 0.05 : limit) && !(a.any && E.agrees(got, [own, a.from(E.fromZero(line, e.line, pts), pts)], limit))) { slip = true; N.push(t('fbMath', { q: t('ans.' + a.id), m: ltr(withUnit(own, a)) })); }
    });
    if (off) N.push(t(p.curve ? 'fbPlaceOff' : 'fbLineOff'));
    N.push(t('fact.' + e.id));
    N.push(t(e.pred.pick === p.right ? 'fbPredYes' : 'fbPredNo', { a: t('q.' + e.id + '.' + p.right) }));
    if (p.guess) N.push(t('fbGuess', { a: ltr(sig(e.pred.guess) + ' ' + (p.unit || 's')), b: ltr(sig(p.guess(e.h), 2) + ' ' + (p.unit || 's')) }));
    if (e.helped) N.push(t('fbHelped'));
    return { rows, notes: N, off, slip };
  }
  function renderFeedback() {
    const r = analyse(), box = dom.examFeedback, worst = Math.max(...r.rows.map(x => Math.abs(x.err))), [good, fair] = prac().tol, ok = worst <= good && !r.off && !r.slip;
    box.className = 'feedback-box ' + (ok ? 'pass' : worst <= fair ? 'warn' : 'fail');
    box.textContent = '';
    r.rows.forEach(({ a, got, err }) => {
      if (r.rows.length > 1) box.append(el('p', { className: 'stage-title', textContent: t('ans.' + a.id) }));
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
      id: e.id, title: t('p.' + e.id), aim: t('aim.' + e.id),
      notes: [e.d && t('lblDia') + ': ' + iso(String(e.d))],
      tables: [{ heads: ['#', ...T.read, ...T.more], rows: e.rows.map((o, i) => [i + 1, ...o.r, ...T.work(o.r, e.d)]) }],
      graphs: [dom.plotCanvas.toDataURL()], calc: [dom.lineInfo.textContent, t('calc.' + e.id)],
      results: analyse().rows.map(({ a, got, err }) => [[t('ans.' + a.id), ltr(withUnit(got, a))], [t('fbTrue'), ltr(withUnit(a.value, a))], [t('fbErr'), ltr(err.toFixed(1) + '%')]])
    };
  }
  function labSheet() {
    const e = state.exam, r = analyse(), T = table(e.id), out = [t('p.' + e.id), t('aim.' + e.id), ''];
    if (e.d) out.push(t('lblDia') + ': ' + iso(String(e.d)));
    out.push([...T.read, ...T.more].join('\t'));
    e.rows.forEach(o => out.push([...o.r, ...T.work(o.r, e.d)].join('\t')));
    out.push('', t('calc.' + e.id));
    r.rows.forEach(({ a, got, err }) => out.push(t('ans.' + a.id) + ': ' + iso(withUnit(got, a)), t('fbTrue') + ': ' + iso(withUnit(a.value, a)), t('fbErr') + ': ' + iso(err.toFixed(1) + '%')));
    out.push('', ...r.notes.map(n => '- ' + n));
    return out.join('\n');
  }

  // ---------- modes and language ----------
  function setMode(mode, practical) {
    const before = state.set;
    if (state.mode === 'explore') state.exploreSet = before; else if (state.exam) state.exam.set = before;
    state.mode = mode; document.body.dataset.mode = mode;
    const ex = mode === 'exam';
    [[dom.tabExplore, !ex], [dom.tabExam, ex]].forEach(([b, on]) => { b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); });
    show(dom.panelExam, ex); [dom.panelParts, dom.panelLedger, dom.plotTabs].forEach(e => show(e, !ex));
    if (ex) { if (!state.exam || practical) newExam(practical || 'second'); else state.set = state.exam.set; } else state.set = state.exploreSet;
    if (state.set !== before) { trail = []; trace = []; gate = { at: null, T: null }; paused = state.set.phase === 'swing' || state.set.watch.on; }
    everything();
  }
  function everything() { renderExplore(); renderExam(); renderControls(); wake(); drawPlot(); }
  function applyLanguage() {
    I18N.apply(STR, state.lang);
    document.title = I18N.plain(STR, state.lang, 'appTitle');
    dom.readouts.replaceChildren(...['outL', 'outT', 'outBook', 'outG'].map(q => el('div', {}, el('span', { textContent: t(q) }), el('output', {}))));
    everything();
  }

  function bind() {
    dom.langSelect.addEventListener('change', e => { state.lang = e.target.value; I18N.save(state.lang); applyLanguage(); });
    [dom.tabExplore, dom.tabExam].forEach(b => b.addEventListener('click', () => { if (state.mode !== b.dataset.mode) setMode(b.dataset.mode); }));
    let drag = null;
    const angleAt = e => { const r = dom.bench.getBoundingClientRect(), x = (e.clientX - r.left) / k + drag.x - scene.pivot[0], y = (e.clientY - r.top) / k + drag.y - scene.pivot[1]; return Math.atan2(x, Math.max(1, y)) / RAD; };
    dom.knob.addEventListener('pointerdown', e => {
      const r = dom.bench.getBoundingClientRect(), p = D.place(scene, state.set);
      drag = { x: p.x - (e.clientX - r.left) / k, y: p.y - (e.clientY - r.top) / k };
      dom.knob.setPointerCapture(e.pointerId); e.preventDefault(); dom.knob.focus({ preventScroll: true });
      if (state.set.phase !== 'rest') { still('held'); renderMotion(); }
    });
    dom.knob.addEventListener('pointermove', e => { if (drag) { hold(angleAt(e)); syncLive(); renderMotion(); } });
    dom.knob.addEventListener('pointerup', () => { if (!drag) return; drag = null; if (state.set.phase === 'held') { if (Math.abs(state.set.th) > 0.5 * RAD) letGo(); else { still('rest'); renderMotion(); wake(); } } syncLive(); });
    dom.knob.addEventListener('pointercancel', () => { drag = null; });
    dom.knob.addEventListener('keydown', e => {
      const d = { ArrowLeft: -0.5, ArrowRight: 0.5 }[e.key];
      if (d) { e.preventDefault(); hold((state.set.phase === 'held' ? state.set.th / RAD : 0) + d * (e.shiftKey ? 10 : 1)); syncLive(); renderMotion(); }
      else if (e.key === 'Enter') { e.preventDefault(); if (state.set.phase === 'held') letGo(); }
    });
    dom.btnGo.addEventListener('click', () => { if (state.set.phase === 'swing') { still('rest'); syncLive(); renderMotion(); wake(); } else letGo(); });
    dom.btnPause.addEventListener('click', () => { paused = !paused; state.set.shot = false; renderMotion(); wake(); });
    dom.btnPhoto.addEventListener('click', () => { state.set.photo = true; renderMotion(); });
    dom.btnWatch.addEventListener('pointerdown', e => { if (e.button === 0) pressWatch(); });   // on the press, not on the release
    dom.btnWatch.addEventListener('click', e => { if (!e.detail) pressWatch(); });   // keyboard and screen readers
    document.addEventListener('keydown', e => { if (e.key === ' ' && !e.repeat && !/^(INPUT|SELECT|BUTTON|CANVAS)$/.test(document.activeElement.tagName)) { e.preventDefault(); pressWatch(); } });
    dom.btnReset.addEventListener('click', () => { resetWatch(); renderMotion(); wake(); });
    dom.btnRecord.addEventListener('click', record);
    dom.btnClear.addEventListener('click', () => { state.ledger = []; renderExplore(); drawPlot(); });

    dom.selPractical.addEventListener('change', e => { newExam(e.target.value); everything(); });
    dom.btnNew.addEventListener('click', () => { newExam(state.exam.id); everything(); toast(t('toastNew')); });
    dom.stepper.addEventListener('click', e => { const b = e.target.closest('.step'); if (b && !b.disabled) goStep(Number(b.dataset.step)); });
    dom.btnLock.addEventListener('click', lock); dom.btnCheck.addEventListener('click', checkSetup); dom.btnAuto.addEventListener('click', helpSetup);
    dom.btnLog.addEventListener('click', logRow);
    [dom.in0, dom.in1].forEach(i => i.addEventListener('keydown', e => { if (e.key === 'Enter') logRow(); }));
    dom.inDia.addEventListener('keydown', e => { if (e.key === 'Enter') checkSetup(); });
    dom.btnUndo.addEventListener('click', undo); dom.btnToPlot.addEventListener('click', toPlot);
    dom.btnToCalc.addEventListener('click', () => goStep(4)); dom.btnSubmit.addEventListener('click', submit);
    dom.btnCopy.addEventListener('click', () => { try { navigator.clipboard.writeText(labSheet()).then(() => toast(t('toastCopied')), () => toast(t('toastCopyFailed'))); } catch (x) { toast(t('toastCopyFailed')); } });
    bindPlot();
  }

  // ---------- start ----------
  I18N.menu(dom.langSelect, STR, state.lang);
  // The library links straight to one practical, or to one world in Explore Mode
  const link = /^#practical-(\w+)$/.exec(location.hash), there = /^#world-(\w+)$/.exec(location.hash);
  state.set = state.exploreSet = E.stand({ world: there && K.WORLDS[there[1]] ? there[1] : 'earth', top: 80, angle: 20 });
  bind();
  setMode('explore');
  resize();
  applyLanguage();
  const wanted = link && P[link[1]] ? link[1] : null;
  // Raise v when the shape of state.exam changes, so that older saved work is not opened.
  // A swing that was going on when the page closed waits, paused, for the student to carry on.
  const opened = window.OfflineSave.start({
    name: 'pendulum', v: 1, link: wanted, explore: !!there,
    pack: () => state.exam && { exam: Object.assign({}, state.exam, { set: exam() ? state.set : state.exam.set }) },
    open(work, on) { if (!P[work.exam.id]) throw new Error('unknown practical'); state.exam = work.exam; if (on) setMode('exam'); else renderExam(); },
    again() { newExam(state.exam.id); everything(); toast(t('toastNew')); }
  });
  if (wanted && !opened) setMode('exam', wanted);

  // ---------- Discover: puzzles for ages 9 to 14 (shared/discover.js) ----------
  // As in setMode, a swing that was going on waits for the student to carry on.
  function openStand(s) {
    state.set = state.exploreSet = s; trail = []; trace = []; gate = { at: null, T: null }; paused = s.phase === 'swing' || s.watch.on;
    everything();
  }
  const timed = () => (state.set.phase === 'swing' ? gate.T : null);   // the last full swing, in seconds
  const PUZZLES = [
    { id: 'two', hide: '.bobs', set: () => openStand(E.stand({ top: 50, angle: 10 })), check() { const T = timed() || K.small(system().g, system().L); return T < 1.95 ? 'd.two.fast' : T > 2.05 ? 'd.two.slow' : null; } },
    { id: 'heavy', hide: '#live > :nth-child(2)', ask: 3, right: 2, need: 2, set: () => openStand(E.stand({ bob: 'wood', top: 80, angle: 10 })), tested: () => (timed() && state.set.top === 80 && ['wood', 'lead'].includes(state.set.bob) ? state.set.bob : null) },
    { id: 'freeze', hide: '.bobs', set: () => openStand(E.stand({ top: 115, angle: 25 })), vars: () => ({ a: t('btnPause'), b: t('btnGoOn') }), check() {
      if (state.set.phase !== 'swing' || !paused) return 'd.freeze.go';
      const e = K.energy(system(), state.set); return e.kinetic > 0.85 * (e.kinetic + e.height) ? null : 'd.freeze.high';
    } },
    { id: 'moon', hide: '.bobs', mix: ['moon', 'earth', 'jupiter'], set: world => openStand(E.stand({ world, secret: true, top: 80, angle: 15 })), tested: timed }
  ];
  window.OfflineDiscover.start({
    name: 'pendulum', t, puzzles: PUZZLES, hide: '#panelParts, #panelPlot, #panelLedger, #readouts, #btnRecord, #btnPhoto',
    explore: () => { if (exam()) setMode('explore'); }, pack: () => state.set, open: openStand
  });

  new ResizeObserver(resize).observe(dom.bench);
  new ResizeObserver(() => drawPlot()).observe(dom.panelPlot);
  if (document.fonts && document.fonts.load) document.fonts.load('600 14px "OL Barlow"').then(resize, () => {});
  window.pendulum = { state, K, E };   // for the browser checks
})();
