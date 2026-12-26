/* Optical bench: controls, dragging, graph and Practical Mode.
   Physics comes from OpticsKernel, set-ups and marking from OpticsPracticals, pictures from OpticsDraw.
   All text comes from the JSON block with id "i18n". */
(function () {
  const K = window.OpticsKernel, E = window.OpticsPracticals, D = window.OpticsDraw;
  const STR = window.OfflinePack.unpack(JSON.parse(document.getElementById('i18n').textContent));
  const I18N = window.OfflineI18n, P = E.PRACTICALS;
  const dom = {};
  document.querySelectorAll('[id]').forEach(e => { dom[e.id] = e; });

  const state = { lang: I18N.saved(STR), mode: 'explore', preset: 'convexLens', set: null, exploreSet: null, exam: null, close: false, rays: true, ledger: [] };

  // ---------- text ----------
  const t = (key, vars) => I18N.text(STR, state.lang, key, vars);
  const iso = s => I18N.isolate(s, state.lang);
  const ltr = s => (I18N.info(state.lang).dir === 'rtl' && s ? '\u2066' + s + '\u2069' : s);   // a whole formula, kept left to right inside Arabic
  const showSheet = window.OfflineSheet.start({ t: (key, vars) => t(key, vars), data: () => sheetData() });
  const showTest = window.OfflineTest.start({   // a teacher's test (shared/testmode.js)
    name: 'optics', practicals: /*@UNKNOWNS@*/, t: (key, vars) => t(key, vars), exam: () => state.exam, data: () => sheetData(), notes: () => analyse().notes,
    make: (id, rnd) => P[id].make(rnd), begin: (id, h) => { newExam(id, h); everything(); }
  });
  function toast(msg) {
    dom.toast.textContent = msg; dom.toast.classList.add('show');
    clearTimeout(toast.timer); toast.timer = setTimeout(() => dom.toast.classList.remove('show'), 3400);
  }
  function el(tag, props, ...kids) { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k != null)); return e; }
  const sig = (x, n = 3) => String(Number(Number(x).toPrecision(n)));
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), tenth = x => Math.round(x * 10) / 10;

  // ---------- set-ups ----------
  const PRESETS = {
    convexLens: () => E.bench({ f: 15, pos: { obj: 0, opt: 35, scr: 70 } }),
    concaveLens: () => E.bench({ shape: 'concaveLens', f: 20, pos: { obj: 0, opt: 40, scr: 60 } }),
    concaveMirror: () => E.bench({ shape: 'concaveMirror', f: 15, pos: { obj: 40, opt: 0, scr: 30 }, move: ['obj', 'scr'] }),
    convexMirror: () => E.bench({ shape: 'convexMirror', f: 20, pos: { obj: 45, opt: 0, scr: 25 }, move: ['obj', 'scr'] }),
    farLens: () => E.bench({ far: true, pos: { obj: 0, opt: 25, scr: 42 } }),
    farMirror: () => E.bench({ shape: 'concaveMirror', far: true, pos: { obj: 0, opt: 25, scr: 42 } }),
    slab: () => E.board({ i: 50, arm: 24 }),
    prism: () => E.board({ shape: 'prism', glass: 'flint', i: 55, arm: 40, at: 'd', light: 'white' })
  };
  const exam = () => state.mode === 'exam';
  const lining = () => exam() && state.exam.step === 1;      // lining up, before any reading
  const open = () => !exam() || state.exam.step === 1 || state.exam.step === 2;   // parts can be moved
  const dark = () => exam() && state.exam.step === 0;        // the lamp stays off until the predictions are locked
  const onBoard = () => state.set.scene === 'board';
  const isMirror = s => /Mirror$/.test(s.shape);
  // Which practical a set-up belongs to decides its table and its graph
  const kindOf = s => (s.scene === 'board' ? s.shape : s.far ? 'focal' : isMirror(s) ? 'mirror' : 'lens');
  const glassOf = s => (typeof s.glass === 'string' ? K.GLASS[s.glass] : s.glass);
  let element = null, elementFor = '', plan = null;
  function solve() {   // the lens or mirror and the paths of light for the set-up on screen
    const s = state.set;
    if (onBoard()) { plan = D.layout(scene, Object.assign({}, s, { glass: glassOf(s) })); return; }
    const want = s.shape + s.f + JSON.stringify(s.glass);
    if (want !== elementFor) { elementFor = want; element = K.element(s.shape, s.f, glassOf(s)); }
  }
  const nmOf = s => (s.light === 'white' ? K.SODIUM : D.LIGHT[s.light][0][0]);
  const sharpAt = s => K.sharpest(element, nmOf(s), D.distances(s).u, s.stop);

  function setPos(part, v) {   // parts cannot pass through each other
    const s = state.set, p = s.pos;
    let lo = 0, hi = 120;
    if (part === 'scr') lo = p.opt + 2;
    if (part === 'obj') lo = p.opt + 3;
    if (part === 'opt') { hi = p.scr - 2; if (!s.far) lo = p.obj + 3; }
    p[part] = clamp(tenth(v), lo, hi);
  }
  const setAngle = (key, v) => { state.set[key] = clamp(tenth(v), 0, key === 'i' ? 85 : state.set.at === 'r' ? 50 : 85); };

  // ---------- painting ----------
  let scene = D.TALL, k = 1, dpr = 1, roomFor = '', asked = false, fine = 0, plotStale = false;
  const bgCtx = dom.benchRoom.getContext('2d'), ctx = dom.benchCanvas.getContext('2d'), plotCtx = dom.plotCanvas.getContext('2d');
  function resize() {
    const W = dom.bench.clientWidth;
    if (!W) return;
    scene = W >= 560 ? D.WIDE : D.TALL;
    dom.bench.classList.toggle('wide', scene === D.WIDE);
    k = W / scene.w;
    dpr = Math.min(navigator.deviceMemory <= 2 ? 1.5 : 2, window.devicePixelRatio || 1);
    [dom.benchCanvas, dom.benchRoom].forEach(c => { c.width = Math.round(W * dpr); c.height = Math.round(scene.h * k * dpr); });
    [bgCtx, ctx].forEach(c => c.setTransform(dpr * k, 0, 0, dpr * k, 0, 0));
    roomFor = '';
    changed(); drawPlot();
  }
  // Paints only when something changed. While a part is moving the picture on the screen is coarser, then it is redrawn finely.
  function wake() { if (!asked) { asked = true; requestAnimationFrame(() => { asked = false; paint(false); }); } }
  function paint(finely) {
    const s = state.set;
    clearTimeout(fine);
    if (roomFor !== s.scene) { roomFor = s.scene; (onBoard() ? D.boardRoom : D.benchRoom)(bgCtx, scene); }
    ctx.clearRect(0, 0, scene.w, scene.h);
    const names = partNames();
    if (onBoard()) {
      D.paintBoard(ctx, scene, s, plan, { arm: !lining(), dark: dark() });
      const o = { unit: '°', per: 2, label: 5, max: 90, px: scene === D.TALL ? 8.6 : 11 };
      if (!lining()) {
        D.magnifier(ctx, scene.dial[0][0], scene.dial[0][1], scene.dr, s.i, Object.assign({ color: D.A_COL, name: names[0], spots: dark() ? [] : [[0, s.light === 'white' ? '255,255,255' : '255,214,120']] }, o));
        D.magnifier(ctx, scene.dial[1][0], scene.dial[1][1], scene.dr, s.arm, Object.assign({ color: D.B_COL, name: names[1], spots: dark() ? [] : plan.spots }, o));
      }
    } else {
      D.paintView(ctx, scene, s, element, state.close ? 2.8 : 7, finely ? 190 : s.far ? 64 : 90, dark());
      D.paintBench(ctx, scene, s, element, { rays: !exam() && state.rays, dark: dark() });
      const o = { unit: 'cm', per: 10, label: 1, max: 120, px: scene === D.TALL ? 42 : 56 };
      s.move.forEach((m, n) => D.magnifier(ctx, scene.glass[n][0], scene.glass[n][1], scene.r, s.pos[m], Object.assign({ color: n ? D.B_COL : D.A_COL, name: names[n] }, o)));
      if (!finely) fine = setTimeout(() => paint(true), 140);
    }
    if (plotStale) { plotStale = false; drawPlot(); }
  }
  function partNames() {
    const s = state.set;
    if (onBoard()) return ['i', s.at === 'd' ? 'D' : s.at];
    return s.move.map(m => t(m === 'obj' ? 'nObject' : m === 'scr' ? 'nScreen' : isMirror(s) ? 'nMirror' : 'nLens'));
  }
  function changed() { solve(); placeKnobs(); updateReadouts(); plotStale = !exam(); wake(); }

  // ---------- dragging ----------
  function knobAt(n) {
    if (onBoard()) return n ? plan.tip : { x: plan.O.x + Math.cos(plan.from) * 131, y: plan.O.y + Math.sin(plan.from) * 131 };
    return { x: D.X(scene, state.set.pos[state.set.move[n]]), y: scene.rail + 36 };
  }
  function placeKnobs() {
    [dom.knobA, dom.knobB].forEach((e, n) => {
      const p = knobAt(n);
      e.style.left = p.x * k + 'px'; e.style.top = p.y * k + 'px';
      e.style.height = (onBoard() ? 50 : 62) + 'px';
      e.classList.toggle('hidden', lining() || !open());
      e.setAttribute('aria-label', onBoard() ? t(n ? 'arm' : 'rayBox') : partNames()[n]);
    });
    dom.viewHit.classList.toggle('hidden', onBoard() || dark());
    const v = scene.view;
    Object.assign(dom.viewHit.style, { left: v.x * k + 'px', top: v.y * k + 'px', width: v.w * k + 'px', height: v.h * k + 'px' });
  }
  let drag = null;
  const scenePoint = e => { const r = dom.bench.getBoundingClientRect(); return { x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k }; };
  const around = (o, p) => Math.atan2(p.y - o.y, p.x - o.x);
  function grab(n, e) {
    const p = scenePoint(e), at = knobAt(n);
    drag = { n, dx: at.x - p.x, dy: at.y - p.y };
    e.currentTarget.setPointerCapture(e.pointerId); e.preventDefault();
  }
  function pull(e) {
    if (!drag) return;
    const p = scenePoint(e), s = state.set; p.x += drag.dx; p.y += drag.dy;
    if (!onBoard()) setPos(s.move[drag.n], (p.x - scene.x0) / scene.px);
    else if (drag.n) setAngle('arm', plan.sign * D.turn(plan.zero, around(plan.pivot, p)));
    else setAngle('i', -D.turn(plan.N, around(plan.O, p)));
    syncLive(); changed();
  }
  function nudge(n, d) {
    const s = state.set;
    if (onBoard()) setAngle(n ? 'arm' : 'i', s[n ? 'arm' : 'i'] + d); else setPos(s.move[n], s.pos[s.move[n]] + d);
    syncLive(); changed();
  }

  // ---------- controls under the bench ----------
  const sync = [];
  const syncLive = () => { sync.forEach(f => f()); };
  function row(name, range, extra) {
    const kids = [el('span', { className: 'flow-label', textContent: name })];
    if (range) {
      const r = el('input', { type: 'range', min: range.min, max: range.max, step: range.step, ariaLabel: name });
      r.value = range.get();
      r.oninput = () => { range.set(parseFloat(r.value)); changed(); };
      sync.push(() => { r.value = range.get(); });
      kids.push(r);
    }
    return el('div', { className: 'live-row' + (range ? ' has-range' : '') + (extra ? '' : ' plain') }, ...kids, extra);
  }
  const steps = (n, unit) => el('div', { className: 'steps-btn' }, ...[[-1, '−1'], [-0.1, '−0.1'], [0.1, '+0.1'], [1, '+1']].map(([d, s]) => el('button', { className: 'btn', textContent: s, ariaLabel: s + ' ' + unit, onclick: () => nudge(n, d) })));
  function swatch(n) { const w = el('i', { className: 'swatch' }); w.style.background = n ? D.B_COL : D.A_COL; return w; }
  function moverRow(n, name, range, unit) { const r = row(name, range, steps(n, unit)); r.firstChild.prepend(swatch(n)); return r; }
  function renderControls() {
    const s = state.set, live = dom.live;
    sync.length = 0; live.textContent = '';
    if (!open()) { /* nothing to move while predicting, plotting or calculating */ }
    else if (lining()) {
      if (onBoard()) live.append(row(t('turnGlass'), { min: -15, max: 15, step: 0.5, get: () => s.tilt, set: v => { s.tilt = v; } }));
      else ['opt', 'scr'].forEach(p => live.append(row(t(p === 'scr' ? 'heightScreen' : isMirror(s) ? 'heightMirror' : 'heightLens'), { min: -1.5, max: 1.5, step: 0.05, get: () => s.height[p], set: v => { s.height[p] = v; } })));
    } else if (onBoard()) {
      live.append(moverRow(0, t('rayBox'), { min: 0, max: 85, step: 0.5, get: () => s.i, set: v => setAngle('i', v) }, '°'));
      if (s.shape === 'slab') live.append(el('div', { className: 'segmented two' }, ...['r', 'e'].map(q => el('button', { className: 'seg-btn' + (s.at === q ? ' active' : ''), textContent: t(q === 'r' ? 'armIn' : 'armOut'), onclick: () => { s.at = q; setAngle('arm', s.arm); renderControls(); changed(); } }))));
      live.append(moverRow(1, t('arm'), { min: 0, max: s.at === 'r' ? 50 : 85, step: 0.5, get: () => s.arm, set: v => setAngle('arm', v) }, '°'));
    } else {
      s.move.forEach((m, n) => live.append(moverRow(n, partNames()[n], { min: 0, max: 120, step: 0.5, get: () => s.pos[m], set: v => { setPos(m, v); syncLive(); } }, 'cm')));
      const out = el('output', { className: 'field-val num' }), show = () => { out.textContent = s.stop.toFixed(1) + ' cm'; };
      live.append(row(t('opening'), { min: 1, max: 5, step: 0.5, get: () => s.stop, set: v => { s.stop = v; show(); } }, out)); show();
    }
    dom.hint.classList.toggle('hidden', !open());
    dom.hint.textContent = t(lining() ? (onBoard() ? 'hintTilt' : 'hintHeights') : onBoard() ? (s.at === 'r' ? 'hintSlabIn' : s.at === 'e' ? 'hintSlabOut' : 'hintPrism') : 'hintBench');
    dom.btnZoom.classList.toggle('hidden', onBoard() || dark());
    dom.btnZoom.textContent = t(state.close ? 'btnUnzoom' : 'btnZoom'); dom.btnZoom.setAttribute('aria-pressed', state.close);
    dom.raysToggle.classList.toggle('hidden', exam() || onBoard());
    dom.btnRecord.classList.toggle('hidden', exam()); dom.readouts.classList.toggle('hidden', exam());
    dom.entry.classList.toggle('hidden', !(exam() && state.exam.step === 2));
  }
  function updateReadouts() {
    if (exam()) return;
    const s = state.set, out = [];
    if (onBoard()) {
      const e = plan.right, D1 = plan.d, deg = x => x.toFixed(1) + '°';
      out.push([ltr('i'), deg(s.i)]);
      if (s.shape === 'slab') {
        const shift = e ? Math.abs((e.p.x - plan.O.x) * D1.y - (e.p.y - plan.O.y) * D1.x) * D.SLAB_CM / D.THICK : 0;
        out.push([ltr('r'), deg(K.bend(s.i, K.index(glassOf(s), nmOf(s))))], [ltr('e'), e ? deg(e.angle) : '–'], [t('outShift'), shift.toFixed(2) + ' cm']);
      } else {
        out.push([t('outDev'), plan.true == null ? '–' : deg(plan.true)], [t('outLeave'), e ? deg(e.angle) : t('outTrapped')], [t('outLeast'), leastText(s)]);
      }
    } else {
      const { u, v } = D.distances(s), at = sharpAt(s), real = at > 0, m = Math.abs(K.scale(element, nmOf(s), u, at));
      const far = Math.abs(at) > 2000;
      out.push([ltr('u'), s.far ? t('outFar') : u.toFixed(1) + ' cm'], [t('outScreen'), v.toFixed(1) + ' cm']);
      out.push([t('outSharp'), far ? '–' : real ? at.toFixed(1) + ' cm' : t('outNone')], [t('outKind'), far ? '–' : t(real ? 'kindReal' : 'kindVirtual') + (s.far ? '' : ' ' + ltr('×' + m.toFixed(2)))]);
    }
    dom.readouts.textContent = '';
    out.forEach(([n, v]) => dom.readouts.append(el('div', {}, el('span', { textContent: n }), el('output', { className: /\d/.test(v) && !/[^\x00-\u024f\u2000-\u22ff°×]/.test(v) ? 'num' : '', textContent: v }))));
  }
  function leastText(s) { const q = K.leastDeviation(s.A, K.index(glassOf(s), nmOf(s))); return isNaN(q) ? '–' : q.toFixed(1) + '°'; }

  // ---------- tables shared by both modes ----------
  const inv = x => (x > 0 ? (1 / x).toFixed(4) : '–');
  const TABLE = {   // names of the values read, the worked-out columns, and how to work them out
    focal: s => ({ read: [t(isMirror(s) ? 'colMirror' : 'colLens'), t('colScreen')], more: [ltr('f (cm)')], work: r => [Math.abs(r[1] - r[0]).toFixed(1)] }),
    lens: () => ({ read: [t('colLensU'), t('colScreen')], more: ['v', '1/u', '1/v'].map(ltr), work: r => [(r[1] - r[0]).toFixed(1), inv(r[0]), inv(r[1] - r[0])] }),
    mirror: () => ({ read: [t('colObjectU'), t('colScreenV')], more: ['1/u', '1/v'].map(ltr), work: r => [inv(r[0]), inv(r[1])] }),
    slab: () => ({ read: ['i (°)', 'r (°)', 'e (°)'].map(ltr), more: ['sin i', 'sin r'].map(ltr), work: r => [Math.sin(r[0] * K.RAD).toFixed(3), Math.sin(r[1] * K.RAD).toFixed(3)] }),
    prism: () => ({ read: ['i (°)', 'D (°)'].map(ltr), more: [], work: () => [] })
  };
  const shownNow = () => {   // the values a careful reader would write down now
    const s = state.set;
    if (!onBoard()) return s.move.map(m => s.pos[m]);
    return s.shape === 'slab' ? [s.i, K.bend(s.i, K.index(glassOf(s), nmOf(s))), s.i] : [s.i, plan.true];
  };
  const cells = list => { const tr = el('tr'); list.forEach(c => tr.append(el('td', { className: 'num', textContent: c }))); return tr; };
  function message(text, span) { const td = el('td', { colSpan: span, textContent: text }); td.style.textAlign = 'center'; td.style.color = 'var(--muted)'; return el('tr', {}, td); }
  function fillTable(head, body, set, rows, newestFirst) {
    const T = TABLE[kindOf(set)](set), heads = ['#', ...T.read, ...T.more];
    head.textContent = ''; body.textContent = '';
    head.append(el('tr', {}, ...heads.map(h => el('th', { textContent: h }))));
    if (!rows.length) { body.append(message(t('noReadings'), heads.length)); return; }
    rows.forEach((r, i) => body[newestFirst ? 'prepend' : 'append'](cells([i + 1, ...r.map(x => String(tenth(x))), ...T.work(r)])));
  }

  // ---------- explore panel ----------
  const PROPS = {   // values that can be changed: [field, text key, choices, how to show one]
    f: ['f', 'propF', [8, 10, 12, 15, 20, 25], v => v + ' cm'], glass: ['glass', 'propGlass', ['crown', 'flint', 'acrylic'], v => t('glass.' + v) + ltr(' (n = ' + K.GLASS[v].nd.toFixed(2) + ')')],
    light: ['light', 'propLight', ['white', 'red', 'yellow', 'green', 'blue'], v => t('light.' + v)], A: ['A', 'propA', [30, 45, 60], v => v + '°']
  };
  function renderExplore() {
    const sel = dom.selPreset, s = state.exploreSet;
    sel.textContent = ''; Object.keys(PRESETS).forEach(id => sel.append(new Option(t('pre.' + id), id))); sel.value = state.preset;
    dom.partProps.textContent = '';
    if (!s) return;
    (s.scene === 'board' ? (s.shape === 'prism' ? ['A', 'glass', 'light'] : ['glass', 'light']) : isMirror(s) ? ['f', 'light'] : ['f', 'glass', 'light']).forEach(id => {
      const [field, key, list, show] = PROPS[id], q = el('select', { className: 'input-ctrl', id: 'prop-' + id });
      list.forEach(v => q.append(new Option(show(v), v))); q.value = s[field];
      q.onchange = () => { s[field] = typeof list[0] === 'number' ? Number(q.value) : q.value; changed(); };
      dom.partProps.append(el('div', { className: 'field' }, el('label', { className: 'field-label', htmlFor: 'prop-' + id, textContent: t(key) }), q));
    });
    fillTable(dom.ledgerHead, dom.ledgerBody, s, state.ledger, true);
  }
  function record() {
    const r = shownNow();
    if (onBoard() ? r[1] == null || r[0] < 1 : !(sharpAt(state.set) > 0)) { toast(t(onBoard() ? 'toastNoRay' : /^(concaveLens|convexMirror)$/.test(state.set.shape) ? 'toastSpreads' : 'toastNoImage')); return; }
    state.ledger.push(r); renderExplore(); drawPlot(); toast(t('toastRecorded'));
  }

  // ---------- Practical Mode ----------
  function newExam(id, given) {
    state.exam = { id, run: Math.random(), h: given || P[id].make(Math.random), stage: 0, step: 0, maxStep: 0, pred: null, checked: null, helped: false, rows: P[id].stages.map(() => []), lines: P[id].stages.map(() => null), lineTab: 0, answers: {}, result: null, passed: P[id].stages.map(() => false), sets: P[id].stages.map(() => null), finished: false };
    clearInputs(); dom.inGuess.value = '';
    document.querySelectorAll('input[name=pred]').forEach(r => { r.checked = false; });
    layStage(0);
  }
  const clearInputs = () => { ['in0', 'in1', 'in2'].forEach(i => { dom[i].value = ''; }); };
  function layStage(s) {
    const e = state.exam;
    e.stage = s; e.checked = null; state.set = P[e.id].setup(e.h, s); clearInputs();
  }
  // Work saved before a student could go back to an earlier stage lacks these three.
  const withStages = e => Object.assign({ passed: e.rows.map((_, s) => s < e.stage || (s === e.stage && e.maxStep >= 2)), sets: e.rows.map(() => null), finished: e.maxStep >= 4 }, e);
  // Go to a stage, new or already begun. Its bench and readings are as they were left.
  function openStage(s) {
    const e = state.exam;
    e.sets[e.stage] = state.set;
    layStage(s);
    if (e.sets[s]) state.set = e.sets[s];
    else if (e.passed[s]) { state.set.height = { opt: 0, scr: 0 }; P[e.id].start(state.set, e.h); state.set.ready = true; }
    setLimit(); goStep(e.passed[s] ? 2 : 1);
  }
  const least = () => Math.min(3, P[state.exam.id].need);   // readings needed in every stage before the graph
  // The furthest step open now. Taking readings back out closes the graph and the marking again.
  function setLimit() {
    const e = state.exam;
    e.maxStep = e.finished && e.rows.every(r => r.length >= least()) ? 4 : e.passed[e.stage] ? 2 : 1;
  }
  const stageName = (id, s) => t('stage.' + id + '.' + P[id].stages[s]);
  const toTop = () => { if (window.innerWidth <= 1020) window.scrollTo(0, 0); };
  function goStep(n) {
    const e = state.exam;
    if (n > e.maxStep) return;
    e.step = n;
    if (n === 3) e.lines.forEach((L, s) => { if (!L) e.lines[s] = startLine(s); });
    renderExam(); renderControls(); changed(); drawPlot(); toTop();
  }
  function lock() {
    const e = state.exam, p = P[e.id], r = document.querySelector('input[name=pred]:checked'), g = parseFloat(dom.inGuess.value);
    if (!r || (p.guess && !(g > 0))) { toast(t('toastPredict')); return; }
    e.pred = { pick: Number(r.value), guess: g };
    e.maxStep = 1; goStep(1);
  }
  function checkSetup() {
    const e = state.exam, s = state.set;
    e.checked = E.check(s) || 'ok';
    renderCheck();
    if (e.checked !== 'ok') return;
    if (!s.ready) { if (onBoard()) s.tilt = 0; else s.height = { opt: 0, scr: 0 }; P[e.id].start(s, e.h); s.ready = true; }
    e.passed[e.stage] = true; setLimit(); goStep(2);
    toast(t('toastLined'));
  }
  function renderCheck() { if (state.exam) dom.checkMsg.textContent = state.exam.checked && state.exam.checked !== 'ok' ? t(state.exam.checked) : ''; }
  function lineUp() {
    const s = state.set;
    if (onBoard()) s.tilt = 0; else s.height = { opt: 0, scr: 0 };
    state.exam.helped = true; state.exam.checked = null;
    renderControls(); renderCheck(); changed(); toast(t('toastAuto')); toTop();
  }
  function logRow() {
    const e = state.exam, s = state.set, need = TABLE[e.id](s).read.length, r = ['in0', 'in1', 'in2'].slice(0, need).map(i => parseFloat(dom[i].value));
    if (r.some(x => !(x >= 0)) || (e.id !== 'focal' && !(r[0] > 0 && r[1] > 0)) || (!onBoard() && e.id !== 'mirror' && !(r[1] > r[0]))) { toast(t('toastNeed')); return; }
    if (onBoard() && plan.true == null) { toast(t('toastNoRay')); return; }
    if (!onBoard() && !(sharpAt(s) > 0)) { toast(t('toastNoImage')); return; }
    const truth = shownNow(), rows = e.rows[e.stage];
    if (rows.some(o => Math.abs(o.truth[0] - truth[0]) < 0.95)) { toast(t(onBoard() ? 'toastSameAngle' : 'toastSamePlace')); return; }
    // How far the screen was from the sharpest place is kept, to explain errors at the end.
    rows.push({ r, truth, off: onBoard() ? 0 : Math.abs(D.distances(s).v - sharpAt(s)), stop: s.stop });
    e.lines[e.stage] = null; e.result = null; setLimit(); clearInputs();
    renderExam(); drawPlot(); toast(t('toastRow', { n: rows.length }));
  }
  function nextStage() {
    const e = state.exam, p = P[e.id];
    if (e.rows[e.stage].length < least()) { toast(t('toastMore')); return; }
    if (e.stage + 1 < p.stages.length) { openStage(e.stage + 1); return; }
    const short = e.rows.findIndex(r => r.length < least());
    if (short >= 0) { openStage(short); toast(t('toastMore')); return; }
    e.finished = true; setLimit(); goStep(3);
  }

  // ---------- graph ----------
  const points = s => state.exam.rows[s].map((o, n) => P[state.exam.id].point(o.r, s, n));
  function graph() {   // what the graph shows now: practical, points and range
    if (exam()) { const e = state.exam, s = e.step >= 3 ? e.lineTab : e.stage, pts = points(s); return { p: P[e.id], id: e.id, pts, a: P[e.id].range(pts) }; }
    const id = kindOf(state.set), p = P[id], pts = state.ledger.map((r, n) => p.point(r, 0, n));
    const a = id === 'prism' ? { x0: 20, x: 80, y0: 0, y: 70, xl: 'i (°)', yl: 'D (°)' } : p.range(pts);
    return { p, id, pts, a };
  }
  const startLine = s => E.start(state.exam.id, state.exam.rows[s], state.exam.h, s);
  function plotBox(a) {
    const W = dom.plotCanvas.clientWidth, H = dom.plotCanvas.clientHeight, pad = { l: 52, r: 14, t: 12, b: 46 }, w = W - pad.l - pad.r, h = H - pad.t - pad.b;
    return { a, W, H, pad, w, h, X: v => pad.l + (v - a.x0) / (a.x - a.x0) * w, Y: v => pad.t + h - (v - a.y0) / (a.y - a.y0) * h, toX: q => a.x0 + (q - pad.l) / w * (a.x - a.x0), toY: q => a.y0 + (pad.t + h - q) / h * (a.y - a.y0) };
  }
  function step(range) { const p = Math.pow(10, Math.floor(Math.log10(range / 4))); return [1, 2, 5, 10].map(m => m * p).find(v => range / v <= 7); }
  const TEAL = '#0d5c6b', PINK = '#c4126a';
  function drawPlot() {
    const c = plotCtx, W = dom.plotCanvas.clientWidth, H = dom.plotCanvas.clientHeight;
    if (!W || !state.set) return;
    dom.plotCanvas.width = Math.round(W * dpr); dom.plotCanvas.height = Math.round(H * dpr);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const { p, id, pts, a } = graph(), b = plotBox(a), { pad } = b, right = pad.l + b.w, foot = pad.t + b.h;
    c.fillStyle = '#fbfefd'; c.fillRect(pad.l, pad.t, b.w, b.h);
    const sx = step(a.x - a.x0), sy = step(a.y - a.y0), each = (lo, hi, s, f) => { for (let q = Math.ceil(lo / s - 1e-6); q * s <= hi + s * 1e-6; q++) f(Number((q * s).toPrecision(8))); };
    const grid = (dx, dy, color) => { c.strokeStyle = color; c.lineWidth = 1; c.beginPath(); each(a.x0, a.x, dx, v => { const x = Math.round(b.X(v)) + 0.5; c.moveTo(x, pad.t); c.lineTo(x, foot); }); each(a.y0, a.y, dy, v => { const y = Math.round(b.Y(v)) + 0.5; c.moveTo(pad.l, y); c.lineTo(right, y); }); c.stroke(); };
    if (id !== 'focal') grid(sx / 5, sy / 5, 'rgba(13,92,107,.09)');
    grid(sx, sy, 'rgba(13,92,107,.26)');
    each(a.x0, a.x, sx, v => D.text(c, sig(v), b.X(v), foot + 14, 13, '#46606a')); each(a.y0, a.y, sy, v => D.text(c, sig(v), pad.l - 6, b.Y(v), 13, '#46606a', 'right'));
    D.text(c, a.xl, right, H - 14, 14, '#10282f', 'right');
    c.save(); c.translate(11, pad.t + b.h / 2); c.rotate(-Math.PI / 2); D.text(c, a.yl, 0, 0, 14, '#10282f'); c.restore();
    D.line(c, [[pad.l, pad.t], [pad.l, foot], [right, foot]], '#10282f', 1.6);
    c.save(); c.beginPath(); c.rect(pad.l - 7, pad.t - 7, b.w + 14, b.h + 14); c.clip();
    if (p.curve && pts.length > 2) smooth(c, pts.map(q => [b.X(q.x), b.Y(q.y)]).sort((u, v) => u[0] - v[0]));
    pts.forEach(q => { D.disc(c, b.X(q.x), b.Y(q.y), 5.6, '#fff'); D.disc(c, b.X(q.x), b.Y(q.y), 4.2, TEAL); });
    if (!exam()) {
      const now = shownNow(), ok = id !== 'focal' && now[1] != null && (onBoard() || sharpAt(state.set) > 0), q = ok && p.point(now, 0, 0);
      if (ok) { c.lineWidth = 2.4; c.strokeStyle = PINK; c.beginPath(); c.arc(b.X(q.x), b.Y(q.y), 6.5, 0, 7); c.stroke(); }
      dom.plotLegend.textContent = t(id === 'focal' ? 'plotFar' : 'plotLive');
    } else {
      const e = state.exam, L = e.step === 3 && e.lines[e.lineTab];
      if (L) {
        const m = L.length > 1 ? (L[1].y - L[0].y) / (L[1].x - L[0].x) : 0, at = x => L[0].y + m * (x - L[0].x);
        D.line(c, [[pad.l, b.Y(at(a.x0))], [right, b.Y(at(a.x))]], PINK, 2);
        L.forEach((q, n) => { D.disc(c, b.X(q.x), b.Y(q.y), 12, 'rgba(196,18,106,.2)'); c.lineWidth = n === lineEnd ? 4 : 2.6; c.strokeStyle = PINK; c.beginPath(); c.arc(b.X(q.x), b.Y(q.y), 7.5, 0, 7); c.stroke(); });
      }
      dom.plotLegend.textContent = P[e.id].stages.length > 1 ? stageName(e.id, e.step >= 3 ? e.lineTab : e.stage) : '';
    }
    c.restore();
  }
  function smooth(c, p) {   // a curve through every point
    c.strokeStyle = 'rgba(13,92,107,.5)'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(...p[0]);
    for (let j = 0; j < p.length - 1; j++) {
      const o = p[j - 1] || p[j], q = p[j], r = p[j + 1], s = p[j + 2] || r;
      const slope = (u, v) => (v[0] === u[0] ? 0 : (v[1] - u[1]) / (v[0] - u[0])), h = (r[0] - q[0]) / 3;
      c.bezierCurveTo(q[0] + h, q[1] + slope(o, r) * h, r[0] - h, r[1] - slope(q, s) * h, r[0], r[1]);
    }
    c.stroke();
  }
  let lineEnd = 0, lineDrag = false;
  const activeLine = () => exam() && state.exam.step === 3 && state.exam.lines[state.exam.lineTab];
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
  function renderLineInfo() {
    const e = state.exam, L = e.lines[e.lineTab], a = graph().a;
    if (!L) { dom.lineInfo.textContent = ''; return; }
    dom.lineInfo.style.setProperty('--more', L.length < 2 ? 0 : 1);   // room for the longest text (shared/lab.css)
    const q = E.drawn(L), pair = w => ltr('(' + w.x.toFixed(3) + ', ' + w.y.toFixed(3) + ')');
    if (L.length < 2) dom.lineInfo.textContent = t('lineLevel', { a: ltr(q.c.toFixed(1) + (e.id === 'prism' ? '°' : ' cm')) });
    else if (e.id === 'slab') dom.lineInfo.textContent = t('linePoints', { a: pair(L[0]), b: pair(L[1]) });
    else { const x = -q.c / q.m; dom.lineInfo.textContent = x > 0 && q.c > 0 ? t('lineCross', { a: ltr(x.toFixed(4)), b: ltr(q.c.toFixed(4)) }) : t('lineBad'); }
  }

  // ---------- render Practical Mode ----------
  // A button for each stage, to go back and add readings
  function renderStages(box) {
    const e = state.exam;
    box.textContent = '';
    box.append(el('div', { className: 'segmented two' }, ...P[e.id].stages.map((_, s) => {
      const b = el('button', { className: 'seg-btn' + (s === e.stage ? ' active' : ''), textContent: stageName(e.id, s), disabled: s > e.stage && !e.passed[s], onclick: () => { if (s !== e.stage) openStage(s); } });
      b.setAttribute('aria-pressed', s === e.stage);
      return b;
    })));
  }
  function renderExam() {
    const e = state.exam;
    if (!e) return;
    const p = P[e.id], s = e.stage, rows = e.rows[s];
    document.body.dataset.step = e.step;
    dom.examTitle.textContent = t('p.' + e.id);
    dom.stepper.querySelectorAll('.step').forEach(b => {
      const i = Number(b.dataset.step);
      b.classList.toggle('active', i === e.step); b.classList.toggle('done', i < e.maxStep && i !== e.step); b.disabled = i > e.maxStep;
      if (i === e.step) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
    for (let i = 0; i < 5; i++) dom['st' + i].classList.toggle('hidden', i !== e.step);

    // 1 Predict
    dom.selPractical.textContent = '';
    Object.keys(P).forEach(id => dom.selPractical.append(new Option(t('p.' + id), id)));
    dom.selPractical.value = e.id;
    dom.aim.textContent = t('aim.' + e.id); dom.predText.textContent = t('q.' + e.id);
    [0, 1, 2].forEach(i => { dom['pred' + i].textContent = t('q.' + e.id + '.' + i); });
    dom.guessField.classList.toggle('hidden', !p.guess);
    if (p.guess) dom.guessText.textContent = t('g.' + e.id, p.ask(e.h));
    document.querySelectorAll('#predQ input, #inGuess, #btnLock').forEach(x => { x.disabled = !!e.pred; });

    // 2 Configure, 3 Measure
    const many = p.stages.length > 1;
    [dom.stage1, dom.stage2].forEach(x => { x.classList.toggle('hidden', !many); if (many) renderStages(x); });
    dom.schematic.innerHTML = D.schematic(e.id, s);
    dom.cfgText.textContent = t(p.setup(e.h, s).scene === 'board' ? 'cfgBoard' : 'cfgBench');
    renderCheck();
    dom.measText.textContent = t('meas.' + e.id);
    fillTable(dom.examHead, dom.examBody, state.set, rows.map(o => o.r));
    const read = TABLE[e.id](state.set).read;
    dom.entry.classList.toggle('three', read.length > 2);
    [0, 1, 2].forEach(i => { dom['fld' + i].classList.toggle('hidden', i >= read.length); dom['lab' + i].textContent = read[i] || ''; });
    dom.btnUndo.disabled = !rows.length;
    dom.needNote.textContent = rows.length >= p.need ? t('needDone') : t('needMore', { n: p.need - rows.length });
    dom.needNote.className = 'note' + (rows.length >= p.need ? ' ok' : '');
    dom.btnStage.textContent = s + 1 < p.stages.length ? t('btnNextStage', { s: stageName(e.id, s + 1) }) : t('btnNext');

    // 4 Plot
    dom.plotText.textContent = t('plot.' + e.id);
    dom.lineTabs.classList.toggle('hidden', !many); dom.lineTabs.textContent = '';
    p.stages.forEach((q, i) => dom.lineTabs.append(el('button', { className: 'seg-btn' + (i === e.lineTab ? ' active' : ''), textContent: stageName(e.id, i), onclick: () => { e.lineTab = i; renderExam(); drawPlot(); } })));
    if (e.step === 3) renderLineInfo();
    dom.plotCanvas.tabIndex = e.step === 3 ? 0 : -1;

    // 5 Calculate
    dom.calcText.textContent = t('calc.' + e.id);
    dom.answers.textContent = '';
    p.answers(e.h).forEach(a => {
      const id = 'ans-' + a.id, inp = el('input', { type: 'number', id, className: 'input-ctrl', step: 'any', min: a.signed ? '' : 0, inputMode: 'decimal', value: e.answers[a.id] == null ? '' : e.answers[a.id] });
      inp.oninput = () => { e.answers[a.id] = inp.value; };
      dom.answers.append(el('div', { className: 'field' }, el('label', { className: 'field-label', htmlFor: id, textContent: t('ans.' + a.id) }), inp));
    });
    dom.examFeedback.classList.toggle('hidden', !e.result); dom.afterSubmit.classList.toggle('hidden', !e.result);
    showSheet(e.result ? e.id : null);
    if (e.result) renderFeedback();
    showTest();
  }

  // ---------- marking ----------
  function submit() {
    const e = state.exam, list = P[e.id].answers(e.h);
    if (list.some(a => !(E.number(a, e.answers[a.id]) > 0))) { toast(t('toastAnswers')); return; }
    e.result = {}; list.forEach(a => { e.result[a.id] = E.number(a, e.answers[a.id]); });
    renderExam();
  }
  const withUnit = (x, a) => x.toFixed(a.digits) + (a.unit === 'cm' ? ' cm' : a.unit);
  function analyse() {
    const e = state.exam, p = P[e.id], lines = e.lines.map(E.drawn), all = e.rows.flat(), N = [], board = e.id === 'slab' || e.id === 'prism';
    const rows = p.answers(e.h).map(a => ({ a, got: e.result[a.id], err: (e.result[a.id] / a.value - 1) * 100 }));
    const worst = Math.max(...all.map(o => Math.max(...o.r.map((x, i) => Math.abs(x - o.truth[i])))));
    N.push(t(board ? 'fbAngle' : 'fbScale', { n: worst.toFixed(1) }));
    if (!board) {
      N.push(t('fbFocus', { n: Math.max(...all.map(o => o.off)).toFixed(1) }));
      const wide = Math.max(...all.map(o => o.stop)), at = e.rows.findIndex(r => r.some(o => o.stop === wide));
      if (wide > 3) { const { shape, f } = p.setup(e.h, at), q = K.element(shape, f); N.push(t('fbStop', { d: wide, n: ((K.paraxial(q, K.SODIUM, Infinity) - K.edge(q, K.SODIUM, Infinity, wide)) * 10).toFixed(1) })); }
    }
    const best = p.stages.map((_, s) => E.bestLine(e.id, e.rows[s], s)), off = e.lines.map((L, s) => E.away(e.id, e.rows[s], e.h, L, s)), isOff = off.some(Boolean);
    let slip = false;   // an answer that follows neither from the student's own line nor from the best one is never good work
    p.answers(e.h).forEach((a, i) => {
      const own = a.from(lines), top = a.from(best), { got } = rows[i], fits = (v, part) => Math.abs(got - v) <= part * v + 0.5 * 10 ** -a.digits || got === Number(v.toPrecision(2));   // rounded, perhaps to two figures
      if (e.id !== 'prism' && own > 0 && top > 0) N.push(t(p.line === 'slope' ? 'fbLine' : 'fbMean', { s: p.stages.length > 1 ? stageName(e.id, i) : t('p.' + e.id), a: ltr(withUnit(own, a)), b: ltr(withUnit(top, a)) }));
      if (own > 0 && !fits(own, 0.03) && !fits(top, isOff ? 0.05 : 0.03) && !(p.zero && E.agrees(got, [own, a.from([E.fromZero(lines[0], e.lines[0], points(0))])], 0.03))) { slip = true; N.push(t('fbMath', { m: ltr(withUnit(own, a)) })); }
    });
    off.forEach((x, s) => { if (x) N.push((off.length > 1 ? stageName(e.id, s) + ': ' : '') + t(p.curve ? 'fbPlaceOff' : 'fbLineOff')); });
    if (e.id === 'slab') N.push(t('fbParallel', { n: (all.reduce((q, o) => q + Math.abs(o.r[2] - o.r[0]), 0) / all.length).toFixed(1) }));
    if (e.id === 'prism') N.push(t('fbSym', { i: ((60 + rows[0].a.value) / 2).toFixed(1) }));
    N.push(t(e.pred.pick === p.right ? 'fbPredYes' : 'fbPredNo', { a: t('q.' + e.id + '.' + p.right) }));
    if (p.guess) N.push(t('fbGuess', { a: ltr(sig(e.pred.guess) + ' cm'), b: ltr(sig(p.guess(e.h)) + ' cm') }));
    if (e.helped) N.push(t('fbHelped'));
    return { rows, notes: N, off: isOff, slip };
  }
  function renderFeedback() {
    const r = analyse(), box = dom.examFeedback, worst = Math.max(...r.rows.map(x => Math.abs(x.err))), ok = worst <= 5 && !r.off && !r.slip;
    box.className = 'feedback-box ' + (ok ? 'pass' : worst <= 10 ? 'warn' : 'fail');
    box.textContent = '';
    r.rows.forEach(({ a, got, err }) => {
      if (r.rows.length > 1) box.append(el('p', { className: 'stage-title', textContent: t('ans.' + a.id) }));
      const g = el('div', { className: 'feedback-grid' });
      [[t('fbTrue'), withUnit(a.value, a)], [t('fbCalc'), withUnit(got, a)], [t('fbErr'), (err >= 0 ? '+' : '−') + Math.abs(err).toFixed(1) + '%']].forEach(([n, v]) => g.append(el('div', {}, el('div', { textContent: n }), el('strong', { className: 'num', textContent: v }))));
      box.append(g);
    });
    if (ok) box.append(el('div', { textContent: t('fbGood') }));
    box.append(el('ul', {}, ...r.notes.map(n => el('li', { textContent: n }))));
  }
  // The student's graphs with their lines, as they looked in Plot: one picture for each stage
  function graphPictures() {
    const e = state.exam, was = [e.step, e.lineTab], hidden = dom.panelPlot.classList.contains('hidden');
    e.step = 3; dom.panelPlot.classList.remove('hidden');
    const list = P[e.id].stages.map((_, n) => { e.lineTab = n; drawPlot(); return dom.plotCanvas.toDataURL(); });
    [e.step, e.lineTab] = was; dom.panelPlot.classList.toggle('hidden', hidden); drawPlot();
    return list;
  }
  // The finished practical for the printed sheet (shared/sheet.js)
  function sheetData() {
    const e = state.exam, p = P[e.id];
    return {
      id: e.id, title: t('p.' + e.id), aim: t('aim.' + e.id),
      tables: p.stages.map((_, n) => { const T = TABLE[e.id](p.setup(e.h, n)); return { name: p.stages.length > 1 && stageName(e.id, n), heads: ['#', ...T.read, ...T.more], rows: e.rows[n].map((o, i) => [i + 1, ...o.r, ...T.work(o.r)]) }; }),
      graphs: graphPictures(), calc: [dom.lineInfo.textContent, t('calc.' + e.id)],
      results: analyse().rows.map(({ a, got, err }) => [[t('ans.' + a.id), ltr(withUnit(got, a))], [t('fbTrue'), ltr(withUnit(a.value, a))], [t('fbErr'), ltr(err.toFixed(1) + '%')]])
    };
  }
  function labSheet() {
    const e = state.exam, p = P[e.id], r = analyse(), out = [t('p.' + e.id), t('aim.' + e.id), ''];
    p.stages.forEach((_, n) => {
      const T = TABLE[e.id](p.setup(e.h, n));
      if (p.stages.length > 1) out.push(stageName(e.id, n));
      out.push([...T.read, ...T.more].join('\t'));
      e.rows[n].forEach(o => out.push([...o.r, ...T.work(o.r)].join('\t')));
      out.push('');
    });
    out.push(t('calc.' + e.id));
    r.rows.forEach(({ a, got, err }) => out.push(t('ans.' + a.id) + ': ' + iso(withUnit(got, a)), t('fbTrue') + ': ' + iso(withUnit(a.value, a)), t('fbErr') + ': ' + iso(err.toFixed(1) + '%')));
    out.push('', ...r.notes.map(n => '- ' + n));
    return out.join('\n');
  }

  // ---------- modes and language ----------
  function setMode(mode, practical) {
    if (state.mode === 'explore') state.exploreSet = state.set; else if (state.exam) state.exam.set = state.set;
    state.mode = mode; state.close = false;
    document.body.dataset.mode = mode;
    const ex = mode === 'exam';
    [[dom.tabExplore, !ex], [dom.tabExam, ex]].forEach(([b, on]) => { b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); });
    dom.panelExam.classList.toggle('hidden', !ex); dom.panelParts.classList.toggle('hidden', ex); dom.panelLedger.classList.toggle('hidden', ex);
    if (ex) { if (!state.exam || practical) newExam(practical || 'focal'); else state.set = state.exam.set; } else state.set = state.exploreSet;
    everything();
  }
  function everything() { renderExplore(); renderExam(); renderControls(); changed(); drawPlot(); }
  function applyLanguage() {
    I18N.apply(STR, state.lang);
    document.title = I18N.plain(STR, state.lang, 'appTitle');
    everything();
  }
  function toggleClose() { state.close = !state.close; renderControls(); wake(); }

  function bind() {
    dom.langSelect.addEventListener('change', e => { state.lang = e.target.value; I18N.save(state.lang); applyLanguage(); });
    [dom.tabExplore, dom.tabExam].forEach(b => b.addEventListener('click', () => { if (state.mode !== b.dataset.mode) setMode(b.dataset.mode); }));
    [dom.knobA, dom.knobB].forEach((b, n) => {
      b.addEventListener('pointerdown', e => grab(n, e)); b.addEventListener('pointermove', pull);
      ['pointerup', 'pointercancel'].forEach(v => b.addEventListener(v, () => { drag = null; }));
      b.addEventListener('keydown', e => { const d = { ArrowLeft: -0.1, ArrowDown: -0.1, ArrowRight: 0.1, ArrowUp: 0.1 }[e.key]; if (d) { e.preventDefault(); nudge(n, e.shiftKey ? d * 10 : d); } });
    });
    dom.viewHit.addEventListener('click', toggleClose); dom.btnZoom.addEventListener('click', toggleClose);
    dom.chkRays.addEventListener('change', e => { state.rays = e.target.checked; wake(); });
    dom.btnRecord.addEventListener('click', record);
    dom.btnClear.addEventListener('click', () => { state.ledger = []; renderExplore(); drawPlot(); });
    dom.selPreset.addEventListener('change', e => { state.preset = e.target.value; state.set = state.exploreSet = PRESETS[state.preset](); state.ledger = []; everything(); toTop(); });

    dom.selPractical.addEventListener('change', e => { newExam(e.target.value); everything(); });
    dom.btnNew.addEventListener('click', () => { newExam(state.exam.id); everything(); toast(t('toastNew')); });
    dom.stepper.addEventListener('click', e => { const b = e.target.closest('.step'); if (b && !b.disabled) goStep(Number(b.dataset.step)); });
    dom.btnLock.addEventListener('click', lock); dom.btnCheck.addEventListener('click', checkSetup); dom.btnAuto.addEventListener('click', lineUp);
    dom.btnLog.addEventListener('click', logRow);
    ['in0', 'in1', 'in2'].forEach(i => dom[i].addEventListener('keydown', e => { if (e.key === 'Enter') logRow(); }));
    dom.btnUndo.addEventListener('click', () => { const e = state.exam; e.rows[e.stage].pop(); e.lines[e.stage] = null; e.result = null; setLimit(); renderExam(); drawPlot(); });
    dom.btnStage.addEventListener('click', nextStage);
    dom.btnToCalc.addEventListener('click', () => goStep(4)); dom.btnSubmit.addEventListener('click', submit);
    dom.btnCopy.addEventListener('click', () => { try { navigator.clipboard.writeText(labSheet()).then(() => toast(t('toastCopied')), () => toast(t('toastCopyFailed'))); } catch (x) { toast(t('toastCopyFailed')); } });
    bindPlot();
  }

  // ---------- start ----------
  I18N.menu(dom.langSelect, STR, state.lang);
  state.set = state.exploreSet = PRESETS[state.preset]();
  document.body.dataset.mode = 'explore';
  bind();
  I18N.apply(STR, state.lang);
  const link = /^#practical-(\w+)$/.exec(location.hash);   // the library links straight to one practical
  resize();
  setMode('explore');
  applyLanguage();
  const wanted = link && P[link[1]] ? link[1] : null;
  // Raise v when the shape of state.exam changes, so that older saved work is not opened.
  const opened = window.OfflineSave.start({
    name: 'optics', v: 1, link: wanted,
    pack: () => state.exam && { exam: Object.assign({}, state.exam, { set: exam() ? state.set : state.exam.set }) },
    open(work, on) { state.exam = withStages(work.exam); if (on) setMode('exam'); else renderExam(); },
    again() { newExam(state.exam.id); everything(); toast(t('toastNew')); }
  });
  if (wanted && !opened) setMode('exam', wanted);

  // ---------- Discover: puzzles for ages 9 to 14 (shared/discover.js) ----------
  function openSet(s) { state.set = state.exploreSet = s; state.close = false; everything(); }
  // How far the screen is from the sharpest place, as a share of the distance. Null when no picture can form on a screen.
  const missed = () => { const at = sharpAt(state.set); return at > 0 && at < 2000 ? Math.abs(D.distances(state.set).v - at) / at : null; };
  const BOARD = '#hint, #knobB, #live > :not(:first-child)';
  const PUZZLES = [
    { id: 'big', set: () => openSet(E.bench({ f: 12, pos: { obj: 0, opt: 38, scr: 62 } })), check() {
      const s = state.set, off = missed(), v = D.distances(s).v;
      return off == null ? 'd.big.near' : off > 0.04 ? 'd.big.blur' : v / D.distances(s).u < 1.1 ? 'd.big.small' : null;
    } },
    { id: 'strong', mix: [9, 14, 21], hide: '#raysToggle', set: f => openSet(E.bench({ far: true, f, pos: { obj: 0, opt: 25, scr: 60 } })), tested: () => missed() < 0.05 },
    { id: 'straight', hide: BOARD, set: () => openSet(E.board({ i: 50, arm: 0 })), check: () => (state.set.i > 1 ? 'd.straight.bends' : null) },
    { id: 'rainbow', hide: BOARD, set: () => openSet(E.board({ shape: 'prism', glass: 'flint', i: 8, arm: 0, at: 'd', light: 'white' })), check: () => (plan.spots.length < 7 ? 'd.rainbow.trapped' : null) }
  ];
  window.OfflineDiscover.start({
    name: 'optics', t, safe: true, puzzles: PUZZLES, hide: '#panelParts, #panelPlot, #panelLedger, #readouts, #btnRecord',
    explore: () => { if (exam()) setMode('explore'); }, pack: () => state.set, open: openSet
  });

  new ResizeObserver(resize).observe(dom.bench);
  new ResizeObserver(() => drawPlot()).observe(dom.panelPlot);
  if (document.fonts && document.fonts.load) document.fonts.load('600 14px "OL Barlow"').then(resize, () => {});
  window.optics = { state, K, E, D, sharpAt, shownNow };   // for the browser checks
})();
