/* Permanganate titration lab: the bench, controls, graph and Practical Mode.
   Chemistry comes from RedoxKernel, set-ups and marking from RedoxPracticals, pictures from RedoxDraw.
   All text comes from the JSON block with id "i18n". */
(function () {
  const K = window.RedoxKernel, E = window.RedoxPracticals, D = window.RedoxDraw;
  const STR = window.OfflinePack.unpack(JSON.parse(document.getElementById('i18n').textContent));
  const I18N = window.OfflineI18n, P = E.PRACTICALS;
  const dom = {};
  document.querySelectorAll('[id]').forEach(e => { dom[e.id] = e; });

  const DROP = 0.05;   // mL
  const state = { lang: I18N.saved(STR), mode: 'explore', set: null, exploreSet: null, exam: null, ledger: [], graph: 'amounts' };

  // ---------- text ----------
  const t = (key, vars) => I18N.text(STR, state.lang, key, vars);
  const iso = s => I18N.isolate(s, state.lang);
  const ltr = s => (I18N.info(state.lang).dir === 'rtl' && s ? '\u2066' + s + '\u2069' : s);   // a whole formula, kept left to right inside Arabic
  const showSheet = window.OfflineSheet.start({ t: (key, vars) => t(key, vars), data: () => sheetData() });
  const showTest = window.OfflineTest.start({   // a teacher's test (shared/testmode.js)
    name: 'redox', practicals: /*@UNKNOWNS@*/, t: (key, vars) => t(key, vars), exam: () => state.exam, data: () => sheetData(), notes: () => analyse().notes,
    make: (id, rnd) => P[id].make(rnd), begin: (id, h) => { newExam(id, h); everything(); }
  });
  function toast(msg) {
    dom.toast.textContent = msg; dom.toast.classList.add('show');
    clearTimeout(toast.timer); toast.timer = setTimeout(() => dom.toast.classList.remove('show'), 3400);
  }
  function el(tag, props, ...kids) { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k != null)); return e; }
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), show = (e, on) => e.classList.toggle('hidden', !on);
  const f2 = x => x.toFixed(2), signed = x => (Math.abs(x) < 0.005 ? '' : x > 0 ? '+' : '−') + f2(Math.abs(x)), avg = list => list.reduce((a, b) => a + b, 0) / list.length;
  const FORMULA = { oxalic: 'H₂C₂O₄', iron: 'Fe²⁺', peroxide: 'H₂O₂' };
  const HALF = { oxalic: 'H₂C₂O₄ → 2 CO₂ + 2 H⁺ + 2 e⁻', iron: 'Fe²⁺ → Fe³⁺ + e⁻', peroxide: 'H₂O₂ → O₂ + 2 H⁺ + 2 e⁻' };
  const TAKES = 'MnO₄⁻ + 8 H⁺ + 5 e⁻ → Mn²⁺ + 4 H₂O', BROWN = 'MnO₄⁻ + 4 H⁺ + 3 e⁻ → MnO₂ + 2 H₂O';
  const ACID = { sulphuric: 'acidS', hydrochloric: 'acidCl', nitric: 'acidN', none: 'acid0' };

  // ---------- the bench ----------
  /* set: sample, C (mol/L), V (mL), M (mol/L of permanganate), acid, start (reading before the first drop), added (mL),
     eye (-1 to 1), heat, low (the coolest the flask was while permanganate went in), f: the flask of the kernel */
  const exam = () => state.mode === 'exam';
  const prac = () => P[state.exam.id];
  const open = () => !exam() || state.exam.step === 2;
  const reading = () => state.set.start + state.set.added;
  const seen = () => clamp(reading() - state.set.eye * D.PARALLAX, 0, 50);   // what this eye level would read
  let fx = D.effects(), flow = 0, pouring = false, timer = 0, waited = null, trace = [];

  const stand = (sample, C, V, M, acid, start, eye) => ({ sample, C, V, M, acid, start, eye, added: 0, heat: false, low: null, f: K.flask(sample, C, V, acid) });
  // Work is saved as it was at the last thing the student did, so a reload never finds a flask that reacted on its own.
  function keep() { if (exam()) state.exam.set = JSON.parse(JSON.stringify(Object.assign({}, state.set, { heat: false }))); }
  function setFlow(n) {
    flow = n;
    dom.flowSelector.querySelectorAll('.seg-btn').forEach(b => { const on = Number(b.dataset.flow) === n; b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); });
  }
  function stopPour() { pouring = false; dom.btnPour.classList.remove('pouring'); }
  function atRest() { setFlow(0); stopPour(); fx = D.effects(); waited = null; }
  function freshFlask() {
    const s = state.set;
    if (exam()) {   // a full burette is rarely at zero, and the eye is rarely level with it
      const b = prac().bench(state.exam.h, state.exam.mass);
      state.set = stand(prac().sample, b.C, prac().V, b.M, state.exam.acid, Number((0.1 + Math.random() * 1.3).toFixed(3)), (Math.random() < 0.5 ? -1 : 1) * Number((0.35 + Math.random() * 0.45).toFixed(2)));
    } else state.set = stand(s.sample, s.C, s.V, s.M, s.acid, 0, 0);
    trace = [];
    atRest(); note(); keep(); renderBench(); drawPlot();
  }
  function dispense(mL) {
    const s = state.set, give = Math.min(mL, 50 - reading());
    if (!open()) return;
    if (give <= 1e-9) { atRest(); toast(t('toastEmpty')); return; }
    K.pour(s.f, give, s.M); s.added += give; s.last = s.f.T; waited = 0;
    if (s.f.left > 0) s.low = s.low == null ? s.f.T : Math.min(s.low, s.f.T);
    D.drip(fx, give); note(); keep(); stale = true;
  }
  function setHeat(on) { state.set.heat = on; keep(); renderHeat(); }
  const setEye = v => { const s = state.set; s.eye = Math.abs(v) < 0.03 ? 0 : clamp(v, -1, 1); dom.rngEye.value = s.eye; keep(); stale = true; };

  // The graph of Explore Mode: what is in the flask after each drop. The last point follows the reaction.
  const VOLTS = s => s.sample === 'iron' && s.acid === 'sulphuric';
  function note() {
    if (exam()) return;
    const s = state.set, f = s.f, last = trace[trace.length - 1], p = { v: s.added, left: f.left, mn7: f.mn7, mn2: f.mn2, mn4: f.mn4, E: VOLTS(s) && s.added ? K.wire(f) : null };
    if (last && last.v === p.v) trace[trace.length - 1] = p; else trace.push(p);
  }

  // ---------- painting ----------
  let sc = null, dpr = 1, last = 0, stale = true, drawnAt = 0;
  const roomCtx = dom.benchRoom.getContext('2d'), ctx = dom.benchCanvas.getContext('2d'), plotCtx = dom.plotCanvas.getContext('2d');
  function resize() {
    const W = dom.benchCanvas.clientWidth, H = dom.benchCanvas.clientHeight;
    if (!W) return;
    dpr = Math.min(navigator.deviceMemory <= 2 ? 1.5 : 2, window.devicePixelRatio || 1);
    sc = D.layout(W, H);
    [dom.benchCanvas, dom.benchRoom].forEach(c => { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); });
    [roomCtx, ctx].forEach(c => c.setTransform(dpr * sc.k, 0, 0, dpr * sc.k, 0, 0));
    D.room(roomCtx, sc);
    const k = sc.k, place = (e, x, y) => Object.assign(e.style, { left: x * k + 'px', top: y * k + 'px' });
    place(dom.loupeHit, sc.lx - sc.r, sc.ly - sc.r); dom.loupeHit.style.width = dom.loupeHit.style.height = 2 * sc.r * k + 'px';
    place(dom.valveHit, sc.cx, D.BU.valve); place(dom.volChip, sc.lx, sc.ly + sc.r - 8);
    dom.meter.style.bottom = (640 - D.DESK - 4) * k + 'px';
    fx.drawn = ''; drawPlot();
  }
  const FLOW = [null, [0.6, DROP], [0.2, DROP], [0.05, DROP]];   // seconds between drops, mL
  function tick(now) {
    const gap = Math.max(0, (now - last) / 1000), dt = Math.min(0.05, gap), s = state.set; last = now;
    if (open()) {
      const f = pouring ? [0.05, 0.1] : FLOW[flow];
      if (f && (timer += dt) >= f[0]) { timer = 0; dispense(f[1]); }
      const before = s.f.mn7;
      K.step(s.f, Math.min(0.25, gap), s.heat ? 2.5 : 0);
      if (waited != null) waited += Math.min(0.25, gap);
      if (Math.abs(before - s.f.mn7) > 1e-9) note();
      fx.fizz = clamp((before - s.f.mn7) / Math.max(dt, 0.001) * K.SAMPLES[s.sample].gas * 40, 0, 1) || 0;
    }
    if (stale || now - drawnAt > 250) { drawnAt = now; stale = false; readouts(); if (!exam()) drawPlot(); }
    if (sc) D.bench(ctx, sc, s, fx, { open: pouring ? 1 : [0, 0.4, 0.7, 1][flow], probe: probe(), fizz: fx.fizz || 0 }, dt);
    requestAnimationFrame(tick);
  }
  const probe = () => (state.set.sample === 'oxalic' ? 'heat' : !exam() && VOLTS(state.set) ? 'wire' : '');
  const put = (e, v) => { if (e.textContent !== v) e.textContent = v; };
  function readouts() {
    const s = state.set, f = s.f, kind = probe();
    put(dom.volVal, exam() ? t('readScale') : f2(seen()) + ' mL'); dom.volVal.classList.toggle('off', exam()); dom.volVal.classList.toggle('num', !exam());
    put(dom.since, waited == null || !open() ? '' : t('since', { n: Math.floor(waited) }));
    show(dom.meter, !!kind);
    if (kind) { put(dom.meterName, t(kind === 'heat' ? 'thermometer' : 'wire')); put(dom.meterVal, kind === 'heat' ? f.T.toFixed(0) : s.added ? K.wire(f).toFixed(2) : '–'); put(dom.meterUnit, kind === 'heat' ? '°C' : 'V'); }
    if (exam()) return;
    const e = K.SAMPLES[s.sample].e, given = K.account(f).given, all = e * f.start, share = clamp(given / all, 0, 1) * 100;
    dom.segGiven.style.width = share.toFixed(1) + '%'; put(dom.segGiven, share >= 12 ? share.toFixed(0) + '%' : '');
    put(dom.eGiven, t('eGiven', { a: ltr(f2(given) + ' mmol') })); put(dom.eLeft, t('eLeft', { a: ltr(f2(e * f.left) + ' mmol') }));
    put(dom.flaskNote, t(noteFor(s)));
  }
  // One line on what the flask shows now. The first that fits wins.
  function noteFor(s) {
    const f = s.f;
    if (f.mn4 / f.vol > 2e-4) return 'nBrown';
    if (f.lost > 0.01 * f.start) return 'nTooHot';
    if (K.pink(f) && f.left > 0.002 * f.start) return s.sample === 'oxalic' && f.T < 45 ? 'nCold' : 'nReacting';
    if (K.pink(f)) return 'nEnd';
    if (s.acid === 'hydrochloric' && s.added) return 'nChloride';
    if (s.acid === 'nitric' && s.added) return 'nNitric';
    return s.added ? 'nGoing' : 'nStart';
  }

  // ---------- controls ----------
  function renderHeat() { const on = state.set.heat; dom.btnHeat.textContent = t(on ? 'btnHeatOff' : 'btnHeat'); dom.btnHeat.classList.toggle('on', on); dom.btnHeat.setAttribute('aria-pressed', on); }
  function renderBench() {
    const s = state.set, ex = exam();
    show(dom.tools.parentElement, open()); dom.hint.textContent = t(ex ? 'hintExam' : s.sample === 'oxalic' ? 'hintWarm' : 'hintFree');
    show(dom.btnHeat, s.sample === 'oxalic'); show(dom.btnRecord, !ex); show(dom.entry, ex);
    dom.rngEye.value = s.eye; renderHeat(); stale = true;
  }
  function options(select, list, value) { select.textContent = ''; list.forEach(([v, name]) => select.append(new Option(name, v))); select.value = value; }
  const acids = () => K.ACIDS.map(a => [a, t(ACID[a])]);
  function renderExplore() {
    const s = state.exploreSet; if (!s) return;
    options(dom.selSample, Object.keys(K.SAMPLES).map(id => [id, t('s.' + id)]), s.sample); options(dom.selAcidX, acids(), s.acid);
    [['C', s.C.toFixed(3) + ' M'], ['V', s.V + ' mL'], ['M', s.M.toFixed(3) + ' M']].forEach(([k, v]) => { dom['rng' + k].value = s[k]; dom['val' + k].textContent = v; });
    dom.halves.replaceChildren(el('div', { textContent: HALF[s.sample] }), el('div', { textContent: s.acid === 'none' ? BROWN : TAKES }));
    dom.ledgerBody.textContent = '';
    if (!state.ledger.length) dom.ledgerBody.append(message(t('noReadings'), 6));
    state.ledger.forEach((r, i) => dom.ledgerBody.prepend(cells([i + 1, FORMULA[r.sample], t(ACID[r.acid]), r.T.toFixed(0), f2(r.used), f2(r.exact)])));
    if (!VOLTS(s)) state.graph = 'amounts';
    show(dom.plotTabs, !exam() && VOLTS(s));
    dom.plotTabs.querySelectorAll('.seg-btn').forEach(b => { const on = b.dataset.graph === state.graph; b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); });
  }
  const cells = list => el('tr', {}, ...list.map(c => el('td', { className: /^[\d.–]/.test(c) ? 'num' : '', textContent: c })));
  function message(text, span) { const td = el('td', { colSpan: span, textContent: text }); td.style.textAlign = 'center'; td.style.color = 'var(--muted)'; return el('tr', {}, td); }
  function change(k, v) { state.set[k] = v; freshFlask(); state.exploreSet = state.set; renderExplore(); }
  function record() {
    const s = state.set;
    state.ledger.push({ sample: s.sample, acid: s.acid, T: s.f.T, used: seen() - s.start, exact: K.exact(s.sample, s.C, s.V, s.M) });
    renderExplore(); toast(t('toastRecorded'));
  }

  // ---------- Practical Mode ----------
  function newExam(id, given) {
    const h = given || P[id].make(Math.random);
    state.exam = { id, run: Math.random(), h, mass: 0, acid: '', step: 0, maxStep: 0, pred: null, checked: null, helped: false, passed: false, finished: false, rows: [], line: null, answers: {}, result: null, set: null };
    [dom.in0, dom.in1, dom.inGuess].forEach(e => { e.value = ''; });
    document.querySelectorAll('input[name=pred]').forEach(r => { r.checked = false; });
    // Until the set-up is checked, the stand shows an untouched flask.
    const p = P[id], b = p.bench(h, p.weigh ? E.needed(p.sample) : 0);
    state.set = stand(p.sample, b.C, p.V, b.M, 'sulphuric', 0.5, 0); atRest(); keep();
  }
  function setLimit() { const e = state.exam; e.maxStep = e.finished && !E.missing(e.rows) ? 4 : e.passed ? 2 : 1; }
  const toTop = () => { if (window.innerWidth <= 1020) window.scrollTo(0, 0); };
  function goStep(n) {
    const e = state.exam;
    if (n > e.maxStep) return;
    e.step = n; atRest(); state.set.heat = false;
    if (n >= 3 && e.line == null) e.line = E.start(e.rows);
    everything(); toTop();
  }
  function lock() {
    const e = state.exam, r = document.querySelector('input[name=pred]:checked'), g = parseFloat(dom.inGuess.value);
    if (!r || !(g > 0)) { toast(t('toastPredict')); return; }
    e.pred = { pick: Number(r.value), guess: g };
    e.maxStep = 1; goStep(1);
  }
  function addSolid(g) {   // a spatula never gives exactly what you want
    const e = state.exam;
    e.mass = clamp(Number((e.mass + g * (0.8 + Math.random() * 0.4)).toFixed(3)), 0, 30); e.checked = null; renderSetup();
  }
  function checkSetup() {
    const e = state.exam;
    e.checked = e.acid ? E.check(prac(), e.acid, e.mass) || 'ok' : 'chkAcid';
    if (e.checked !== 'ok') { renderSetup(); return; }
    e.passed = true; setLimit(); freshFlask(); goStep(2); toast(t('toastReady'));
  }
  function helpSetup() {
    const e = state.exam, p = prac();
    if (p.weigh) e.mass = Number((E.needed(p.sample) * (0.985 + Math.random() * 0.03)).toFixed(3));
    e.acid = 'sulphuric'; e.helped = true; e.checked = null; renderSetup(); toast(t('toastAuto'));
  }
  function renderSetup() {
    const e = state.exam, p = prac();
    show(dom.weighBox, !!p.weigh);
    if (p.weigh) dom.schematic.innerHTML = D.balance(e.mass, E.needed(p.sample), p.sample === 'iron' ? '#a9d8c4' : '#ffffff');
    options(dom.selAcid, [['', '–'], ...acids()], e.acid);
    [...dom.weigh.children, dom.selAcid, dom.btnCheck, dom.btnAuto].forEach(b => { b.disabled = e.passed; });
    dom.checkMsg.textContent = e.checked && e.checked !== 'ok' ? t(e.checked) : '';
  }
  function logRow() {
    const e = state.exam, s = state.set, r = [dom.in0, dom.in1].map(i => parseFloat(i.value));
    if (!r.every(x => x >= 0 && x <= 50)) { toast(t('toastNeedReadings')); return; }
    if (r[1] <= r[0]) { toast(t('toastFinalLower')); return; }
    if (!s.added) { toast(t('toastNoDrop')); return; }
    e.rows.push({ r, truth: [s.start, reading()], exact: K.exact(s.sample, s.C, s.V, s.M), low: s.low, lost: s.f.lost / s.f.start });   // the truth explains errors at the end
    e.line = null; e.result = null; setLimit(); dom.in0.value = dom.in1.value = '';
    freshFlask(); everything(); toast(t('toastRow', { n: e.rows.length }));
  }
  function undo() { const e = state.exam; e.rows.pop(); e.line = null; e.result = null; setLimit(); everything(); }
  function toPlot() {
    const no = E.missing(state.exam.rows);
    if (no) { toast(t(no)); return; }
    state.exam.finished = true; setLimit(); goStep(3);
  }

  // ---------- graph ----------
  function range() {   // of Practical Mode: one mL on each side of the trials that agree
    const rows = state.exam.rows, mid = E.mean(rows) || (rows.length ? E.titre(rows[rows.length - 1]) : 10), y0 = E.foot(mid);
    return { x0: 0, x: Math.max(5, rows.length + 1), y0, y: y0 + 2, xl: t('colTrial'), yl: t('colTitre'), sx: 1, sy: 0.5 };
  }
  function graph() {
    if (exam()) return range();
    if (state.graph === 'volts') return { x0: 0, x: 50, y0: 0.4, y: 1.6, xl: t('axisVol'), yl: 'E (V)', sx: 10, sy: 0.2 };
    const top = state.set.f.start * 1.08, p = Math.pow(10, Math.floor(Math.log10(top / 4)));
    return { x0: 0, x: 50, y0: 0, y: top, xl: t('axisVol'), yl: 'mmol', sx: 10, sy: [1, 2, 5, 10].map(m => m * p).find(v => top / v <= 6) };
  }
  function plotBox(a) {
    const W = dom.plotCanvas.clientWidth, H = dom.plotCanvas.clientHeight, pad = { l: 52, r: 14, t: 12, b: 46 }, w = W - pad.l - pad.r, h = H - pad.t - pad.b;
    return { a, W, H, pad, w, h, X: v => pad.l + (v - a.x0) / (a.x - a.x0) * w, Y: v => pad.t + h - (v - a.y0) / (a.y - a.y0) * h, toY: q => a.y0 + (pad.t + h - q) / h * (a.y - a.y0) };
  }
  const TEAL = '#0d5c6b', PINK = '#c4126a';
  const SERIES = [['left', TEAL], ['mn2', '#d98500'], ['mn7', PINK], ['mn4', '#7a4a1e']];
  function drawPlot() {
    const c = plotCtx, W = dom.plotCanvas.clientWidth, H = dom.plotCanvas.clientHeight;
    if (!W || !state.set) return;
    const cw = Math.round(W * dpr), ch = Math.round(H * dpr);
    if (dom.plotCanvas.width !== cw || dom.plotCanvas.height !== ch) { dom.plotCanvas.width = cw; dom.plotCanvas.height = ch; }
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
    const a = graph(), b = plotBox(a), { pad } = b, right = pad.l + b.w, foot = pad.t + b.h, words = getComputedStyle(document.body).fontFamily;
    c.fillStyle = '#fbfefd'; c.fillRect(pad.l, pad.t, b.w, b.h);
    const each = (lo, hi, s, f) => { for (let q = Math.ceil(lo / s - 1e-6); q * s <= hi + s * 1e-6; q++) f(Number((q * s).toPrecision(6))); };
    const grid = (dx, dy, color) => { c.strokeStyle = color; c.lineWidth = 1; c.beginPath(); each(a.x0, a.x, dx, v => { const x = Math.round(b.X(v)) + 0.5; c.moveTo(x, pad.t); c.lineTo(x, foot); }); each(a.y0, a.y, dy, v => { const y = Math.round(b.Y(v)) + 0.5; c.moveTo(pad.l, y); c.lineTo(right, y); }); c.stroke(); };
    grid(exam() ? 1 : a.sx / 5, a.sy / 5, 'rgba(13,92,107,.09)'); grid(a.sx, a.sy, 'rgba(13,92,107,.26)');
    each(a.x0, a.x, a.sx, v => { if (!exam() || (v > 0 && v < a.x)) D.text(c, String(v), b.X(v), foot + 14, 13, '#46606a'); });
    each(a.y0, a.y, a.sy, v => D.text(c, exam() ? v.toFixed(1) : String(v), pad.l - 6, b.Y(v), 13, '#46606a', 'right'));
    D.text(c, a.xl, pad.l + b.w / 2, H - 12, 14, '#10282f', 'center', words);
    c.save(); c.translate(10, pad.t + b.h / 2); c.rotate(-Math.PI / 2); D.text(c, a.yl, 0, 0, 14, '#10282f', 'center', words); c.restore();
    D.line(c, [[pad.l, pad.t], [pad.l, foot], [right, foot]], '#10282f', 1.6);
    c.save(); c.beginPath(); c.rect(pad.l - 1, pad.t - 7, b.w + 8, b.h + 14); c.clip();
    if (exam()) drawTrials(c, a, b, right);
    else if (state.graph === 'volts') D.line(c, trace.filter(p => p.E != null).map(p => [b.X(p.v), b.Y(p.E)]), PINK, 2.6);
    else SERIES.forEach(([k, color]) => { if (trace.some(p => p[k] > 0)) D.line(c, trace.map(p => [b.X(p.v), b.Y(p[k])]), color, 2.6); });
    c.restore();
    legend();
  }
  function drawTrials(c, a, b, right) {
    const e = state.exam, two = (E.pair(e.rows) || []).slice(0, 2);
    if (e.step >= 3 && e.line != null) {
      D.line(c, [[b.pad.l, b.Y(e.line)], [right, b.Y(e.line)]], PINK, 2);
      if (e.step === 3) { D.disc(c, right - 30, b.Y(e.line), 13, 'rgba(196,18,106,.2)'); D.disc(c, right - 30, b.Y(e.line), 8, PINK); }
    }
    e.rows.forEach((o, i) => {
      const v = E.titre(o), x = b.X(i + 1), y = b.Y(clamp(v, a.y0, a.y)), off = v < a.y0 || v > a.y;
      D.disc(c, x, y, 6.6, off ? '#8fa9ad' : '#fff'); D.disc(c, x, y, off ? 3.4 : 5, off ? '#fff' : two.includes(i) ? TEAL : '#8fa9ad');
    });
  }
  const brown = s => s.f.mn4 > 0.002;   // mmol: enough to show on the graph
  let legendFor = '';
  function legend() {
    const s = state.set, key = [state.lang, state.mode, state.graph, s.sample, brown(s), exam() && state.exam.rows.length].join();
    if (key === legendFor) return;
    legendFor = key;
    const entry = (color, name) => { const w = el('i', { className: 'swatch' }); w.style.background = color; return el('span', { className: 'legend-dot' }, w, el('bdi', { textContent: name })); };
    if (exam()) dom.plotLegend.replaceChildren(entry(TEAL, t('legendAgree')), entry('#8fa9ad', t('legendOther')));
    else if (state.graph === 'volts') dom.plotLegend.textContent = t('voltsNote');
    else dom.plotLegend.replaceChildren(...[FORMULA[s.sample], 'Mn²⁺', 'MnO₄⁻', 'MnO₂'].slice(0, brown(s) ? 4 : 3).map((n, i) => entry(SERIES[i][1], n)));
  }
  let drag = false;
  const activeLine = () => exam() && state.exam.step === 3 && state.exam.line != null;
  function moveLine(y) { const a = range(); state.exam.line = Number(clamp(y, a.y0, a.y).toFixed(2)); renderLine(); drawPlot(); }
  function bindPlot() {
    const at = ev => { const b = plotBox(range()); moveLine(b.toY(ev.clientY - dom.plotCanvas.getBoundingClientRect().top)); };
    dom.plotCanvas.addEventListener('pointerdown', ev => { if (!activeLine()) return; drag = true; dom.plotCanvas.setPointerCapture(ev.pointerId); at(ev); });
    dom.plotCanvas.addEventListener('pointermove', ev => { if (drag) at(ev); });
    ['pointerup', 'pointercancel'].forEach(n => dom.plotCanvas.addEventListener(n, () => { drag = false; }));
    dom.plotCanvas.addEventListener('keydown', ev => {
      const d = { ArrowUp: 0.01, ArrowDown: -0.01 }[ev.key];
      if (d && activeLine()) { ev.preventDefault(); moveLine(state.exam.line + d * (ev.shiftKey ? 10 : 1)); }
    });
  }
  function renderLine() { const y = state.exam.line; dom.lineInfo.textContent = y == null ? '' : t('lineAt', { a: ltr(f2(y) + ' mL') }); }

  // ---------- render Practical Mode ----------
  function renderExam() {
    const e = state.exam;
    if (!e) return;
    const p = prac();
    document.body.dataset.step = e.step;
    dom.examTitle.textContent = t('p.' + e.id);
    dom.stepper.querySelectorAll('.step').forEach(b => {
      const i = Number(b.dataset.step);
      b.classList.toggle('active', i === e.step); b.classList.toggle('done', i < e.maxStep && i !== e.step); b.disabled = i > e.maxStep;
      if (i === e.step) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
    for (let i = 0; i < 5; i++) show(dom['st' + i], i === e.step);

    // 1 Predict
    options(dom.selPractical, Object.keys(P).map(id => [id, t('p.' + id)]), e.id);
    dom.aim.textContent = t('aim.' + e.id); dom.predText.textContent = t('q.' + e.id); dom.guessText.textContent = t('g.' + e.id);
    [0, 1, 2].forEach(i => { dom['pred' + i].textContent = t('q.' + e.id + '.' + i); });
    document.querySelectorAll('#predQ input, #inGuess, #btnLock').forEach(x => { x.disabled = !!e.pred; });

    // 2 Configure
    dom.cfgText.textContent = t('cfg.' + e.id); renderSetup();

    // 3 Measure
    dom.measText.textContent = t(p.sample === 'oxalic' ? 'measWarm' : 'measPlain');
    dom.examBody.textContent = '';
    if (!e.rows.length) dom.examBody.append(message(t('noTrials'), 4));
    e.rows.forEach((o, i) => dom.examBody.append(cells([i ? i + 1 : t('trialRough'), ...o.r.map(f2), f2(E.titre(o))])));
    dom.btnUndo.disabled = !e.rows.length;
    const two = E.pair(e.rows);
    dom.needNote.textContent = two ? t('concYes', { a: two[0] + 1, b: two[1] + 1 }) : t(E.missing(e.rows)); dom.needNote.className = 'note' + (two ? ' ok' : '');

    // 4 Plot, 5 Calculate
    renderLine(); dom.plotCanvas.tabIndex = e.step === 3 ? 0 : -1;
    dom.calcEq.textContent = ltr(EQUATION[p.sample]);
    dom.calcText.textContent = t('calc.' + e.id, p.weigh ? { m: ltr(e.mass.toFixed(3) + ' g') } : null);
    dom.answers.textContent = '';
    p.answers(e.h, e.mass).forEach(a => {
      const id = 'ans-' + a.id, inp = el('input', { type: 'number', id, className: 'input-ctrl', step: 'any', min: 0, inputMode: 'decimal', value: e.answers[a.id] == null ? '' : e.answers[a.id] });
      inp.oninput = () => { e.answers[a.id] = inp.value; };
      dom.answers.append(el('div', { className: 'field' }, el('label', { className: 'field-label', htmlFor: id, textContent: t('ans.' + a.id) }), inp));
    });
    show(dom.examFeedback, !!e.result); show(dom.afterSubmit, !!e.result);
    showSheet(e.result ? e.id : null);
    if (e.result) renderFeedback();
    showTest();
  }
  const EQUATION = {
    oxalic: '2 MnO₄⁻ + 5 H₂C₂O₄ + 6 H⁺ → 2 Mn²⁺ + 10 CO₂ + 8 H₂O',
    iron: 'MnO₄⁻ + 5 Fe²⁺ + 8 H⁺ → Mn²⁺ + 5 Fe³⁺ + 4 H₂O',
    peroxide: '2 MnO₄⁻ + 5 H₂O₂ + 6 H⁺ → 2 Mn²⁺ + 5 O₂ + 8 H₂O'
  };

  // ---------- marking ----------
  function submit() {
    const e = state.exam, list = prac().answers(e.h, e.mass);
    if (list.some(a => !(parseFloat(e.answers[a.id]) > 0))) { toast(t('toastAnswers')); return; }
    e.result = {}; list.forEach(a => { e.result[a.id] = parseFloat(e.answers[a.id]); });
    renderExam();
  }
  const withUnit = (x, a) => x.toFixed(a.digits) + ' ' + a.unit;
  function analyse() {
    const e = state.exam, p = prac(), N = [], V = o => o.truth[1] - o.truth[0], used = E.pair(e.rows).slice(0, 2).map(i => e.rows[i]), list = f => e.rows.map((o, i) => [i + 1, o]).filter(([, o]) => f(o));
    const rows = p.answers(e.h, e.mass).map(a => ({ a, got: e.result[a.id], err: (e.result[a.id] / a.value - 1) * 100 }));
    N.push(t('fbReading', { d: ltr(signed(avg(e.rows.map(o => E.titre(o) - V(o))))) }));
    const off12 = o => Math.abs(E.titre(o) - V(o)) > 0.12;   // another reading than the burette gave
    list(off12).forEach(([i, o]) => N.push(t('fbWrote', { r: i, a: ltr(f2(V(o)) + ' mL'), b: ltr(f2(E.titre(o)) + ' mL') })));
    const over = avg(used.map(o => V(o) - o.exact));
    N.push(t(over >= 0 ? 'fbAfter' : 'fbBefore', { d: ltr(f2(Math.abs(over)) + ' mL') }));
    const cold = list(o => p.sample === 'oxalic' && o.low < 45), hot = list(o => o.lost > 0.004), names = l => l.map(([i]) => i).join(state.lang === 'ar' ? '، ' : ', ');
    if (cold.length) N.push(t('fbCold', { r: names(cold) }));
    if (hot.length) N.push(t('fbHot', { r: names(hot) }));
    N.push(t('fbMean', { a: ltr(f2(e.line) + ' mL'), b: ltr(f2(E.mean(e.rows)) + ' mL') }));
    const off = E.away(e.rows, e.line), near = (got, V) => Math.abs(got / V - 1) <= p.tol[0] / 100;   // as wide as the limit for good work below
    if (off) N.push(t('fbPlaceOff'));
    rows.forEach(({ a, got }) => { const own = a.from(e.line); if (!near(got, own) && !near(got, a.from(E.mean(e.rows)))) N.push(t('fbMath', { q: t('ans.' + a.id), m: ltr(withUnit(own, a)) })); });
    N.push(t('fact.' + e.id));
    N.push(t(e.pred.pick === p.right ? 'fbPredYes' : 'fbPredNo', { a: t('q.' + e.id + '.' + p.right) }));
    N.push(t('fbGuess', { a: ltr(e.pred.guess + ' mL'), b: ltr(p.guess().toFixed(1) + ' mL') }));
    if (e.helped) N.push(t('fbHelped'));
    // A right number alone is not good work: it has to follow from the student's own trials, with true readings.
    const fits = !used.some(off12) && rows.every(({ a, got }) => [e.line, E.mean(e.rows)].some(V => Math.abs(got / a.from(V) - 1) <= p.tol[0] / 100));
    return { rows, notes: N, off, fits };
  }
  function renderFeedback() {
    const r = analyse(), box = dom.examFeedback, worst = Math.max(...r.rows.map(x => Math.abs(x.err))), [good, fair] = prac().tol, ok = worst <= good && !r.off && r.fits;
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
    const e = state.exam;
    return {
      id: e.id, title: t('p.' + e.id), aim: t('aim.' + e.id),
      tables: [{ heads: ['colTrial', 'colInit', 'colFinal', 'colTitre'].map(k => t(k)), rows: e.rows.map((o, i) => [i + 1, ...o.r.map(f2), f2(E.titre(o))]) }],
      graphs: [dom.plotCanvas.toDataURL()], calc: [dom.lineInfo.textContent, dom.calcEq.textContent, dom.calcText.textContent],
      results: analyse().rows.map(({ a, got, err }) => [[t('ans.' + a.id), ltr(withUnit(got, a))], [t('fbTrue'), ltr(withUnit(a.value, a))], [t('fbErr'), ltr(err.toFixed(1) + '%')]])
    };
  }
  function labSheet() {
    const e = state.exam, r = analyse(), out = [t('p.' + e.id), t('aim.' + e.id), ''];
    out.push(['colTrial', 'colInit', 'colFinal', 'colTitre'].map(k => t(k)).join('\t'));
    e.rows.forEach((o, i) => out.push([i + 1, ...o.r.map(f2), f2(E.titre(o))].join('\t')));
    out.push('', dom.lineInfo.textContent, dom.calcEq.textContent, dom.calcText.textContent);
    r.rows.forEach(({ a, got, err }) => out.push(t('ans.' + a.id) + ': ' + iso(withUnit(got, a)), t('fbTrue') + ': ' + iso(withUnit(a.value, a)), t('fbErr') + ': ' + iso(err.toFixed(1) + '%')));
    out.push('', ...r.notes.map(n => '- ' + n));
    return out.join('\n');
  }

  // ---------- modes and language ----------
  function setMode(mode, practical) {
    state.set.heat = false;   // a practical was already kept at the last thing the student did
    if (state.mode === 'explore') state.exploreSet = state.set;
    state.mode = mode; document.body.dataset.mode = mode;
    const ex = mode === 'exam';
    [[dom.tabExplore, !ex], [dom.tabExam, ex]].forEach(([b, on]) => { b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); });
    show(dom.panelExam, ex); [dom.panelElectrons, dom.panelParts, dom.panelLedger].forEach(e => show(e, !ex));
    if (ex) { if (!state.exam || practical) newExam(practical || 'oxalic'); else state.set = JSON.parse(JSON.stringify(state.exam.set)); } else state.set = state.exploreSet;
    atRest(); everything();
  }
  function everything() {
    renderExplore(); renderExam(); renderBench(); show(dom.panelPlot, !exam() || state.exam.step >= 2);
    dom.plotTitle.textContent = t(exam() ? 'plotTrials' : 'plotTitle');
    legendFor = ''; fx.drawn = ''; drawPlot();
  }
  function applyLanguage() {
    I18N.apply(STR, state.lang);
    document.title = I18N.plain(STR, state.lang, 'appTitle');
    everything();
  }

  function bind() {
    dom.langSelect.addEventListener('change', e => { state.lang = e.target.value; I18N.save(state.lang); applyLanguage(); });
    [dom.tabExplore, dom.tabExam].forEach(b => b.addEventListener('click', () => { if (state.mode !== b.dataset.mode) setMode(b.dataset.mode); }));
    dom.flowSelector.addEventListener('click', e => { const b = e.target.closest('.seg-btn'); if (b) setFlow(Number(b.dataset.flow)); });
    dom.btnHalfDrop.addEventListener('click', () => dispense(DROP / 2)); dom.btnOneDrop.addEventListener('click', () => dispense(DROP)); dom.btnOneMl.addEventListener('click', () => dispense(1));
    dom.btnPour.addEventListener('pointerdown', e => { e.preventDefault(); pouring = true; dom.btnPour.classList.add('pouring'); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => dom.btnPour.addEventListener(n, stopPour));
    window.addEventListener('keydown', e => { if (e.code === 'Space' && !/^(INPUT|SELECT|BUTTON)$/.test(document.activeElement.tagName)) { e.preventDefault(); dispense(DROP); } });
    dom.rngEye.addEventListener('input', e => setEye(parseFloat(e.target.value)));
    const eyeAt = e => { if (!open()) return; const b = dom.loupeHit.getBoundingClientRect(); setEye(-(e.clientY - b.top - b.height / 2) / (b.height * 0.35)); };
    dom.loupeHit.addEventListener('pointerdown', e => { dom.loupeHit.setPointerCapture(e.pointerId); eyeAt(e); });
    dom.loupeHit.addEventListener('pointermove', e => { if (dom.loupeHit.hasPointerCapture(e.pointerId)) eyeAt(e); });
    dom.valveHit.addEventListener('click', () => { if (open()) setFlow(flow ? 0 : 1); });
    dom.btnHeat.addEventListener('click', () => setHeat(!state.set.heat));
    dom.btnFresh.addEventListener('click', () => { freshFlask(); if (!exam()) state.exploreSet = state.set; toast(t('toastReset')); });
    dom.btnRecord.addEventListener('click', record);
    dom.btnClear.addEventListener('click', () => { state.ledger = []; renderExplore(); });
    dom.selSample.addEventListener('change', e => change('sample', e.target.value)); dom.selAcidX.addEventListener('change', e => change('acid', e.target.value));
    ['C', 'V', 'M'].forEach(k => dom['rng' + k].addEventListener('input', e => change(k, parseFloat(e.target.value))));
    dom.plotTabs.addEventListener('click', e => { const b = e.target.closest('.seg-btn'); if (b) { state.graph = b.dataset.graph; renderExplore(); drawPlot(); } });

    dom.selPractical.addEventListener('change', e => { newExam(e.target.value); everything(); });
    dom.btnNew.addEventListener('click', () => { newExam(state.exam.id); everything(); toast(t('toastNew')); });
    dom.stepper.addEventListener('click', e => { const b = e.target.closest('.step'); if (b && !b.disabled) goStep(Number(b.dataset.step)); });
    dom.weigh.addEventListener('click', e => { const b = e.target.closest('.btn'); if (b) addSolid(parseFloat(b.dataset.g)); });
    dom.selAcid.addEventListener('change', e => { state.exam.acid = e.target.value; state.exam.checked = null; renderSetup(); });
    dom.btnLock.addEventListener('click', lock); dom.btnCheck.addEventListener('click', checkSetup); dom.btnAuto.addEventListener('click', helpSetup);
    dom.btnLog.addEventListener('click', logRow);
    [dom.in0, dom.in1].forEach(i => i.addEventListener('keydown', e => { if (e.key === 'Enter') logRow(); }));
    dom.btnUndo.addEventListener('click', undo); dom.btnToPlot.addEventListener('click', toPlot);
    dom.btnToCalc.addEventListener('click', () => goStep(4)); dom.btnSubmit.addEventListener('click', submit);
    dom.btnCopy.addEventListener('click', () => { try { navigator.clipboard.writeText(labSheet()).then(() => toast(t('toastCopied')), () => toast(t('toastCopyFailed'))); } catch (x) { toast(t('toastCopyFailed')); } });
    bindPlot();
  }

  // ---------- start ----------
  I18N.menu(dom.langSelect, STR, state.lang);
  const link = /^#practical-(\w+)$/.exec(location.hash);   // the library links straight to one practical
  state.set = state.exploreSet = stand('iron', 0.1, 10, 0.02, 'sulphuric', 0, 0);
  bind();
  setMode('explore');
  freshFlask(); state.exploreSet = state.set;
  applyLanguage(); resize();
  const wanted = link && P[link[1]] ? link[1] : null;
  // Raise v when the shape of state.exam changes, so that older saved work is not opened.
  const opened = window.OfflineSave.start({
    name: 'redox', v: 1, link: wanted, explore: false,
    pack: () => state.exam && { exam: state.exam },
    open(work, on) { if (!P[work.exam.id]) throw new Error('unknown practical'); state.exam = work.exam; if (on) setMode('exam'); else renderExam(); },
    again() { newExam(state.exam.id); everything(); toast(t('toastNew')); }
  });
  if (wanted && !opened) setMode('exam', wanted);

  // ---------- Discover: puzzles for ages 9 to 14 (shared/discover.js) ----------
  function openFlask(s) { state.set = state.exploreSet = s; trace = []; atRest(); note(); everything(); }
  const PUZZLES = [
    { id: 'stay', set: () => openFlask(stand('iron', Number((0.08 + Math.random() * 0.04).toFixed(3)), 10, 0.02, 'sulphuric', 0, 0)), check() {
      const s = state.set, over = s.added - K.exact(s.sample, s.C, s.V, s.M);
      return s.f.left > 0.002 * s.f.start || !K.pink(s.f) ? 'd.stay.clear' : over > 0.21 ? 'd.stay.dark' : null;
    } },
    { id: 'wake', set() { const s = stand('oxalic', 0.1, 10, 0.02, 'sulphuric', 0, 0); K.pour(s.f, 1, s.M); s.added = 1; openFlask(s); }, check() {
      const s = state.set, f = s.f;   // s.last: how warm the flask was when the last drop went in
      return f.T > 76 ? 'd.wake.hot' : f.T < 48 ? 'd.wake.cold' : !(s.last >= 48) ? 'd.wake.drop' : K.pink(f) ? 'd.wake.pink' : null;
    } },
    { id: 'noacid', mix: [['none', 0.1], ['sulphuric', 0.1], ['sulphuric', 0.08]], set: ([acid, C]) => openFlask(stand('iron', C, 10, 0.02, acid, 0, 0)), tested: () => state.set.added >= 0.5 },
    { id: 'oldest', mix: [0.03, 0.05, 0.08], set: C => openFlask(stand('peroxide', C, 10, 0.02, 'sulphuric', 0, 0)), tested: () => K.pink(state.set.f) && state.set.f.left <= 0.002 * state.set.f.start }
  ];
  window.OfflineDiscover.start({
    name: 'redox', t, safe: true, puzzles: PUZZLES, hide: '#panelElectrons, #panelParts, #panelPlot, #panelLedger, #btnRecord, #hint, .eye-row, #loupeHit',
    explore: () => { if (exam()) setMode('explore'); }, pack: () => state.set, open: openFlask
  });

  new ResizeObserver(resize).observe(dom.bench);
  new ResizeObserver(() => drawPlot()).observe(dom.panelPlot);
  requestAnimationFrame(now => { last = now; tick(now); });
  if (document.fonts && document.fonts.load) document.fonts.load('600 14px "OL Barlow"').then(resize, () => {});
  window.redox = { state, K, E };   // for the browser checks
})();
