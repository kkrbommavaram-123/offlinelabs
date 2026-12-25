/* Titration problems: the bench, controls, graph and Practical Mode.
   Chemistry comes from ProblemsKernel, set-ups and marking from ProblemsPracticals, pictures from ProblemsDraw.
   All text comes from the JSON block with id "i18n". */
(function () {
  const K = window.ProblemsKernel, E = window.ProblemsPracticals, D = window.ProblemsDraw;
  const STR = window.OfflinePack.unpack(JSON.parse(document.getElementById('i18n').textContent));
  const I18N = window.OfflineI18n, P = E.PRACTICALS;
  const dom = {};
  document.querySelectorAll('[id]').forEach(e => { dom[e.id] = e; });

  const DROP = 0.05;   // mL
  const state = { lang: I18N.saved(STR), mode: 'explore', set: null, exploreSet: null, exam: null, ledger: [] };

  // ---------- text ----------
  const t = (key, vars) => I18N.text(STR, state.lang, key, vars);
  const iso = s => I18N.isolate(s, state.lang);
  const ltr = s => (I18N.info(state.lang).dir === 'rtl' && s ? '\u2066' + s + '\u2069' : s);   // a whole formula, kept left to right inside Arabic
  const showSheet = window.OfflineSheet.start({ t: (key, vars) => t(key, vars), data: () => sheetData() });
  const showTest = window.OfflineTest.start({   // a teacher's test (shared/testmode.js)
    name: 'problems', practicals: /*@UNKNOWNS@*/, t: (key, vars) => t(key, vars), exam: () => state.exam, data: () => sheetData(), notes: () => analyse().notes,
    make: (id, rnd) => P[id].make(rnd), begin: (id, h) => { newExam(id, h); everything(); }
  });
  function toast(msg) {
    dom.toast.textContent = msg; dom.toast.classList.add('show');
    clearTimeout(toast.timer); toast.timer = setTimeout(() => dom.toast.classList.remove('show'), 3400);
  }
  function el(tag, props, ...kids) { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k != null)); return e; }
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), show = (e, on) => e.classList.toggle('hidden', !on);
  const f2 = x => x.toFixed(2), signed = x => (Math.abs(x) < 0.005 ? '' : x > 0 ? '+' : '−') + f2(Math.abs(x)), avg = list => list.reduce((a, b) => a + b, 0) / list.length;
  const TITRANT = job => K.JOBS[job].titrant;
  // What stands in the flask, as a formula, and the balanced equations. H and A stand for the acid.
  const FORMULA = { soda: 'Na₂CO₃', acid: 'HₙA', chalk: 'HCl', lime: 'Ca(OH)₂', pair: 'Na₂CO₃', iodine: 'I₂', iron: 'Fe²⁺' };
  const SODA = 'Na₂CO₃ + 2 HCl → 2 NaCl + H₂O + CO₂', HALVES = ['Na₂CO₃ + HCl → NaHCO₃ + NaCl', 'NaHCO₃ + HCl → NaCl + H₂O + CO₂'], NEUTRAL = 'HCl + NaOH → NaCl + H₂O';
  const EQUATION = {
    soda: [SODA], acid: ['HₙA + n NaOH → NaₙA + n H₂O'], chalk: [NEUTRAL], lime: ['Ca(OH)₂ + 2 HCl → CaCl₂ + 2 H₂O'], pair: HALVES,
    iodine: ['I₂ + 2 S₂O₃²⁻ → 2 I⁻ + S₄O₆²⁻'], iron: ['Cr₂O₇²⁻ + 6 Fe²⁺ + 14 H⁺ → 2 Cr³⁺ + 6 Fe³⁺ + 7 H₂O']
  };
  const BANDS = { phen: [8.2, 10], mo: [3.1, 4.4], btb: [6, 7.6] };   // pH over which each indicator changes
  const PLUME = { soda: '250,120,70', acid: '225,40,140', chalk: '225,40,140', lime: '255,255,255', pair: '255,255,255', iodine: '255,250,230', iron: '110,30,150' };

  // ---------- the bench ----------
  /* set: job, C, C2 and M (mol/L), V (mL), ind, acid, phos, rust: as in the kernel;  start (reading before the first drop),
     added (mL), eye (-1 to 1), mid (what was added when the second indicator went in), f: the flask of the kernel */
  const exam = () => state.mode === 'exam';
  const prac = () => P[state.exam.id];
  const open = () => !exam() || state.exam.step === 2;
  const reading = () => state.set.start + state.set.added;
  const seen = () => clamp(reading() - state.set.eye * D.PARALLAX, 0, 50);   // what this eye level would read
  let fx = D.effects(), flow = 0, pouring = false, timer = 0, waited = null, trace = [];
  const two = () => state.set.job === 'pair';   // two end points in one flask

  const stand = (s, start = 0, eye = 0) => Object.assign({}, s, { start, eye, added: 0, mid: null, f: K.flask(s) });
  const usual = job => { const j = K.JOBS[job]; return { job, C: j.C[3], C2: j.C2 ? j.C2[3] : 0, V: 25, M: j.M[3], ind: job === 'soda' ? 'mo' : 'phen', acid: 'tartaric', phos: true, rust: 0.1 }; };
  // Work is saved as it was at the last thing the student did, so a reload never finds a flask that reacted on its own.
  function keep() { if (exam()) state.exam.set = JSON.parse(JSON.stringify(state.set)); }
  function setFlow(n) {
    flow = n;
    dom.flowSelector.querySelectorAll('.seg-btn').forEach(b => { const on = Number(b.dataset.flow) === n; b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); });
  }
  function stopPour() { pouring = false; dom.btnPour.classList.remove('pouring'); }
  function atRest() { setFlow(0); stopPour(); fx = D.effects(); waited = null; }
  function freshFlask() {
    const s = state.set;
    if (exam()) {   // a full burette is rarely at zero, and the eye is rarely level with it
      const e = state.exam;
      state.set = stand(E.flaskOf(e.id, e.h, e.mass, e.choice), Number((0.1 + Math.random() * 1.3).toFixed(3)), (Math.random() < 0.5 ? -1 : 1) * Number((0.35 + Math.random() * 0.45).toFixed(2)));
    } else state.set = stand(s);
    trace = [];
    atRest(); note(); keep(); renderBench(); drawPlot();
  }
  function dispense(mL) {
    const s = state.set, give = Math.min(mL, 50 - reading());
    if (!open()) return;
    if (give <= 1e-9) { atRest(); toast(t('toastEmpty')); return; }
    K.pour(s.f, give, s.M); s.added += give; waited = 0;
    D.drip(fx, give); note(); keep(); stale = true;
  }
  // The second thing that goes into the flask: starch, or methyl orange at the first end point
  const canAdd = () => { const s = state.set; return s.job === 'iodine' ? !s.f.starch : two() && s.mid == null; };
  function addMore() {
    const s = state.set;
    if (!open() || !canAdd()) return;
    if (two()) { if (!s.added) { toast(t('toastNoDrop')); return; } s.f.ind.push('mo'); s.mid = s.added; } else K.addStarch(s.f);
    stopPour(); setFlow(0); note(); keep(); renderAdd(); stale = true;
  }
  const setEye = v => { const s = state.set; s.eye = Math.abs(v) < 0.03 ? 0 : clamp(v, -1, 1); dom.rngEye.value = s.eye; keep(); stale = true; };

  // The graph of Explore Mode: pH, voltage or amounts after each drop. The last point follows the reaction.
  function note() {
    if (exam()) return;
    const s = state.set, f = s.f, last = trace[trace.length - 1], p = { v: s.added };
    if (f.kind === 'acid') p.y = K.pH(f); else if (f.kind === 'iron') p.y = K.volts(f); else { p.y = f.iodine + f.held; p.z = f.thio; }
    if (last && last.v === p.v) trace[trace.length - 1] = p; else trace.push(p);
  }

  // ---------- painting ----------
  let sc = null, dpr = 1, last = 0, stale = true, drawnAt = 0;
  const roomCtx = dom.benchRoom.getContext('2d'), ctx = dom.benchCanvas.getContext('2d'), plotCtx = dom.plotCanvas.getContext('2d');
  function resize() {
    const W = dom.benchCanvas.clientWidth, H = dom.benchCanvas.clientHeight;
    if (W < 100) return;   // not laid out yet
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
      const held = s.f.held;
      K.step(s.f, Math.min(0.25, gap));
      if (waited != null) waited += Math.min(0.25, gap);
      if (held !== s.f.held) note();
    }
    if (stale || now - drawnAt > 250) { drawnAt = now; stale = false; readouts(); if (!exam()) drawPlot(); }
    if (sc) D.bench(ctx, sc, s, fx, { open: pouring ? 1 : [0, 0.4, 0.7, 1][flow], probe: probe(), fizz: 0, label: TITRANT(s.job), plume: PLUME[s.job] }, dt);
    requestAnimationFrame(tick);
  }
  const probe = () => (exam() ? '' : { acid: 'glass', iron: 'wire', iodine: '' }[state.set.f.kind]);
  const put = (e, v) => { if (e.textContent !== v) e.textContent = v; };
  function readouts() {
    const s = state.set, f = s.f, kind = probe();
    put(dom.volVal, exam() ? t('readScale') : f2(seen()) + ' mL'); dom.volVal.classList.toggle('off', exam()); dom.volVal.classList.toggle('num', !exam());
    put(dom.since, waited == null || !open() ? '' : t('since', { n: Math.floor(waited) }));
    show(dom.meter, !!kind);
    if (kind) { put(dom.meterName, t(kind === 'glass' ? 'meterPh' : 'meterWire')); put(dom.meterVal, kind === 'glass' ? K.pH(f).toFixed(2) : K.volts(f).toFixed(2)); put(dom.meterUnit, kind === 'glass' ? 'pH' : 'V'); }
    if (exam()) return;
    const ends = K.exact(s), part = clamp(s.added / ends[ends.length - 1], 0, 1) * 100;
    dom.segDone.style.width = part.toFixed(1) + '%'; put(dom.segDone, part >= 12 ? part.toFixed(0) + '%' : '');
    put(dom.exactNote, two() ? t('exactTwo', { a: ltr(f2(ends[0]) + ' mL'), b: ltr(f2(ends[1]) + ' mL') }) : t(ends[0] > 50 ? 'exactFar' : 'exactAt', { a: ltr(f2(ends[0]) + ' mL') }));
    put(dom.flaskNote, t(noteFor(s, ends)));
  }
  // One line on what the flask shows now. The first that fits wins.
  function noteFor(s, ends) {
    const f = s.f, v = s.added, end = ends[ends.length - 1], near = Math.abs(v - end) < 0.11;
    if (!v) return 'nStart';
    if (f.held > 0 && f.thio > 0) return 'nHeld';
    if (two()) {
      if (s.mid == null && v > ends[0] - 0.3) return v > ends[0] + 0.5 ? 'nAddLate' : 'nAddNow';
      return v < ends[0] - 0.3 ? 'nFirst' : near ? 'nEnd' : v < end ? 'nSecond' : 'nPast';
    }
    if (f.kind === 'acid' && !f.ind.length) return 'nNoInd';
    const seenIt = K.reached(f);
    if (seenIt && v < end - Math.max(0.3, 0.02 * end)) return 'nTooSoon';
    if (!seenIt && v > end + 0.3) return 'nTooLate';
    return near ? 'nEnd' : v < end ? (f.kind === 'iodine' && !f.starch ? 'nPale' : 'nGoing') : 'nPast';
  }

  // ---------- controls ----------
  function renderAdd() {
    const s = state.set, has = s.job === 'iodine' || two(), done = has && !canAdd();
    show(dom.btnAdd, has); if (!has) return;
    dom.btnAdd.textContent = t(two() ? 'btnAddMo' : 'btnAddStarch'); dom.btnAdd.disabled = done; dom.btnAdd.classList.toggle('on', done);
  }
  function renderBench() {
    const s = state.set, ex = exam();
    show(dom.tools.parentElement, open()); dom.hint.textContent = t(ex ? 'hintExam' : 'hintFree');
    show(dom.btnRecord, !ex); show(dom.entry, ex); show(dom.midField, ex && two()); dom.entry.classList.toggle('three', two());
    dom.rngEye.value = s.eye; renderAdd(); stale = true;
  }
  function options(select, list, value) { select.textContent = ''; list.forEach(([v, name]) => select.append(new Option(name, v))); select.value = value; }
  const decimals = step => (String(step).split('.')[1] || '').length;
  function renderExplore() {
    const s = state.exploreSet; if (!s) return;
    const j = K.JOBS[s.job];
    options(dom.selJob, Object.keys(K.JOBS).map(id => [id, t('s.' + id)]), s.job);
    options(dom.selAcid, Object.keys(K.ACIDS).map(a => [a, t('acid.' + a)]), s.acid); options(dom.selInd, K.INDICATORS.map(i => [i, t('o.ind.' + i)]), s.ind);
    options(dom.selPhos, [['yes', t('o.mix.both')], ['no', t('o.mix.sulfuric')]], s.phos ? 'yes' : 'no');
    show(dom.fieldAcid, s.job === 'acid'); show(dom.fieldInd, j.kind === 'acid' && s.job !== 'pair'); show(dom.fieldPhos, s.job === 'iron'); show(dom.fieldC2, !!j.C2);
    dom.nameC.textContent = ltr(FORMULA[s.job] + ' (mol/L)'); dom.nameM.textContent = ltr(j.titrant + ' (mol/L)');
    [['C', j.C], ['C2', j.C2], ['M', j.M]].forEach(([k, q]) => { if (!q) return; const e = dom['rng' + k]; e.min = q[0]; e.max = q[1]; e.step = q[2]; e.value = s[k]; dom['val' + k].textContent = s[k].toFixed(Math.max(3, decimals(q[2]))); });
    dom.rngV.value = s.V; dom.valV.textContent = s.V;
    dom.halves.replaceChildren(...EQUATION[s.job].map(x => el('div', { textContent: x })));
    dom.ledgerBody.textContent = '';
    if (!state.ledger.length) dom.ledgerBody.append(message(t('noReadings'), 4));
    state.ledger.forEach((r, i) => dom.ledgerBody.prepend(cells([i + 1, ltr(FORMULA[r.job]), f2(r.used), f2(r.exact)])));
  }
  const cells = list => el('tr', {}, ...list.map(c => el('td', { className: /^[\d.–]/.test(c) ? 'num' : '', textContent: c })));
  function message(text, span) { const td = el('td', { colSpan: span, textContent: text }); td.style.textAlign = 'center'; td.style.color = 'var(--muted)'; return el('tr', {}, td); }
  function change(k, v) { state.set[k] = v; freshFlask(); state.exploreSet = state.set; renderExplore(); }
  function record() {
    const s = state.set, ends = K.exact(s);
    state.ledger.push({ job: s.job, used: seen() - s.start, exact: ends[ends.length - 1] });
    renderExplore(); toast(t('toastRecorded'));
  }

  // ---------- Practical Mode ----------
  function newExam(id, given) {
    const h = given || P[id].make(Math.random);
    state.exam = { id, run: Math.random(), h, mass: 0, choice: {}, step: 0, maxStep: 0, pred: null, checked: null, helped: false, passed: false, finished: false, rows: [], lines: [], end: 0, answers: {}, result: null, set: null };
    [dom.in0, dom.inMid, dom.in1, dom.inGuess].forEach(e => { e.value = ''; });
    document.querySelectorAll('input[name=pred]').forEach(r => { r.checked = false; });
    // Until the set-up is checked, the stand shows an untouched flask.
    state.set = stand(E.flaskOf(id, h, P[id].weigh || 0, null), 0.5); atRest(); keep();
  }
  function setLimit() { const e = state.exam; e.maxStep = e.finished && !E.missing(e.rows) ? 4 : e.passed ? 2 : 1; }
  const toTop = () => { if (window.innerWidth <= 1020) window.scrollTo(0, 0); };
  function goStep(n) {
    const e = state.exam;
    if (n > e.maxStep) return;
    e.step = n; atRest();
    if (n >= 3 && !e.lines.length) e.lines = E.means(e.rows).map((_, k) => range(k).y0 + 0.35);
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
    e.mass = clamp(Number((e.mass + g * (0.8 + Math.random() * 0.4)).toFixed(3)), 0, 20); e.checked = null; renderSetup();
  }
  function checkSetup() {
    const e = state.exam;
    e.checked = E.check(prac(), e.choice, e.mass) || 'ok';
    if (e.checked !== 'ok') { renderSetup(); return; }
    e.passed = true; setLimit(); freshFlask(); goStep(2); toast(t('toastReady'));
  }
  function helpSetup() {
    const e = state.exam, p = prac();
    if (p.weigh) e.mass = Number((p.weigh * (0.985 + Math.random() * 0.03)).toFixed(3));
    p.choose.forEach(c => { e.choice[c.id] = c.ok[0]; }); e.helped = true; e.checked = null; renderSetup(); toast(t('toastAuto'));
  }
  const HEAP = { soda: '#ffffff', chalk: '#efe9dc', iron: '#a9d6a4' };
  function renderSetup() {
    const e = state.exam, p = prac();
    show(dom.weighBox, !!p.weigh);
    if (p.weigh) dom.schematic.innerHTML = D.balance(e.mass, p.weigh, HEAP[p.set]);
    dom.choices.replaceChildren(...p.choose.map(c => {
      const id = 'ch-' + c.id, sel = el('select', { id, className: 'input-ctrl', disabled: e.passed });
      options(sel, [['', '–'], ...c.list.map(v => [v, t('o.' + c.id + '.' + v)])], e.choice[c.id] || '');
      sel.onchange = () => { e.choice[c.id] = sel.value; e.checked = null; dom.checkMsg.textContent = ''; };
      return el('div', { className: 'field' }, el('label', { className: 'field-label', htmlFor: id, textContent: t('ch.' + c.id) }), sel);
    }));
    [...dom.weigh.children, dom.btnCheck, dom.btnAuto].forEach(b => { b.disabled = e.passed; });
    dom.checkMsg.textContent = e.checked && e.checked !== 'ok' ? t(e.checked) : '';
  }
  function logRow() {
    const e = state.exam, s = state.set, boxes = two() ? [dom.in0, dom.inMid, dom.in1] : [dom.in0, dom.in1], r = boxes.map(i => parseFloat(i.value));
    if (!r.every(x => x >= 0 && x <= 50)) { toast(t('toastNeedReadings')); return; }
    if (r.some((x, i) => i && x <= r[i - 1])) { toast(t('toastFinalLower')); return; }
    if (!s.added) { toast(t('toastNoDrop')); return; }
    if (two() && s.mid == null) { toast(t('toastNoMo')); return; }
    // The truth explains errors at the end.
    e.rows.push({ r, truth: two() ? [s.start, s.start + s.mid, reading()] : [s.start, reading()], exact: K.exact(s), early: !!s.f.early, bare: s.job === 'iodine' && !s.f.starch });
    e.lines = []; e.result = null; setLimit(); boxes.forEach(i => { i.value = ''; });
    freshFlask(); everything(); toast(t('toastRow', { n: e.rows.length }));
  }
  function undo() { const e = state.exam; e.rows.pop(); e.lines = []; e.result = null; setLimit(); everything(); }
  function toPlot() {
    const no = E.missing(state.exam.rows);
    if (no) { toast(t(no)); return; }
    state.exam.finished = true; setLimit(); goStep(3);
  }

  // ---------- graph ----------
  function range(end = state.exam.end) {   // of Practical Mode: one mL on each side of the trials that agree
    const rows = state.exam.rows, m = E.means(rows), mid = m ? m[end] : rows.length ? E.titres(rows[rows.length - 1])[end] : 10, y0 = Math.max(0, Math.round(mid * 2) / 2 - 1);
    return { x0: 0, x: Math.max(5, rows.length + 1), y0, y: y0 + 2, xl: t('colTrial'), yl: t(two() ? (end ? 'colSecondTitre' : 'colFirstTitre') : 'colTitre'), sx: 1, sy: 0.5 };
  }
  function graph() {
    if (exam()) return range();
    const f = state.set.f, axis = (y0, y, yl, sy) => ({ x0: 0, x: 50, y0, y, xl: t('axisVol'), yl, sx: 10, sy });
    if (f.kind === 'acid') return axis(0, 14, 'pH', 2);
    if (f.kind === 'iron') return axis(0.4, 1.2, 'E (V)', 0.2);
    const top = f.start * 1.08, p = Math.pow(10, Math.floor(Math.log10(top / 4)));
    return axis(0, top, 'mmol', [1, 2, 5, 10].map(m => m * p).find(v => top / v <= 6));
  }
  function plotBox(a) {
    const W = dom.plotCanvas.clientWidth, H = dom.plotCanvas.clientHeight, pad = { l: 52, r: 14, t: 12, b: 46 }, w = W - pad.l - pad.r, h = H - pad.t - pad.b;
    return { a, W, H, pad, w, h, X: v => pad.l + (v - a.x0) / (a.x - a.x0) * w, Y: v => pad.t + h - (v - a.y0) / (a.y - a.y0) * h, toY: q => a.y0 + (pad.t + h - q) / h * (a.y - a.y0) };
  }
  const TEAL = '#0d5c6b', PINK = '#c4126a';
  const BAND = { phen: '#f3a6cf', mo: '#f7b98a', btb: '#a7c2f2' };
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
    if (!exam() && state.set.f.kind === 'acid') state.set.f.ind.forEach(i => { const [lo, hi] = BANDS[i]; c.globalAlpha = 0.45; c.fillStyle = BAND[i]; c.fillRect(pad.l, b.Y(hi), b.w, b.Y(lo) - b.Y(hi)); c.globalAlpha = 1; });
    each(a.x0, a.x, a.sx, v => { if (!exam() || (v > 0 && v < a.x)) D.text(c, String(v), b.X(v), foot + 14, 13, '#46606a'); });
    each(a.y0, a.y, a.sy, v => D.text(c, exam() ? v.toFixed(1) : String(v), pad.l - 6, b.Y(v), 13, '#46606a', 'right'));
    D.text(c, a.xl, pad.l + b.w / 2, H - 12, 14, '#10282f', 'center', words);
    c.save(); c.translate(10, pad.t + b.h / 2); c.rotate(-Math.PI / 2); D.text(c, a.yl, 0, 0, 14, '#10282f', 'center', words); c.restore();
    D.line(c, [[pad.l, pad.t], [pad.l, foot], [right, foot]], '#10282f', 1.6);
    c.save(); c.beginPath(); c.rect(pad.l - 1, pad.t - 7, b.w + 8, b.h + 14); c.clip();
    if (exam()) drawTrials(c, a, b, right);
    else {
      D.line(c, trace.map(p => [b.X(p.v), b.Y(p.y)]), PINK, 2.6);
      if (state.set.job === 'iodine') D.line(c, trace.map(p => [b.X(p.v), b.Y(Math.min(p.z, a.y * 2))]), TEAL, 2.6);
    }
    c.restore();
    legend();
  }
  function drawTrials(c, a, b, right) {
    const e = state.exam, used = (E.pair(e.rows) || []).slice(0, 2), y = e.lines[e.end];
    if (e.step >= 3 && y != null) {
      D.line(c, [[b.pad.l, b.Y(y)], [right, b.Y(y)]], PINK, 2);
      if (e.step === 3) { D.disc(c, right - 30, b.Y(y), 13, 'rgba(196,18,106,.2)'); D.disc(c, right - 30, b.Y(y), 8, PINK); }
    }
    e.rows.forEach((o, i) => {
      const v = E.titres(o)[e.end], x = b.X(i + 1), y = b.Y(clamp(v, a.y0, a.y)), off = v < a.y0 || v > a.y;
      D.disc(c, x, y, 6.6, off ? '#8fa9ad' : '#fff'); D.disc(c, x, y, off ? 3.4 : 5, off ? '#fff' : used.includes(i) ? TEAL : '#8fa9ad');
    });
  }
  let legendFor = '';
  function legend() {
    const s = state.set, f = s.f, key = [state.lang, state.mode, s.job, f.ind, exam() && state.exam.rows.length].join();
    if (key === legendFor) return;
    legendFor = key;
    const entry = (color, name) => { const w = el('i', { className: 'swatch' }); w.style.background = color; return el('span', { className: 'legend-dot' }, w, el('bdi', { textContent: name })); };
    if (exam()) dom.plotLegend.replaceChildren(entry(TEAL, t('legendAgree')), entry('#8fa9ad', t('legendOther')));
    else if (f.kind === 'iron') dom.plotLegend.textContent = t('voltsNote');
    else if (f.kind === 'iodine') dom.plotLegend.replaceChildren(entry(PINK, 'I₂'), entry(TEAL, 'S₂O₃²⁻'));
    else dom.plotLegend.replaceChildren(entry(PINK, 'pH'), ...f.ind.map(i => entry(BAND[i], t('o.ind.' + i))));
  }
  let drag = false;
  const activeLine = () => exam() && state.exam.step === 3 && state.exam.lines.length > 0;
  function moveLine(y) { const a = range(); state.exam.lines[state.exam.end] = Number(clamp(y, a.y0, a.y).toFixed(2)); renderLine(); drawPlot(); }
  function bindPlot() {
    const at = ev => { const b = plotBox(range()); moveLine(b.toY(ev.clientY - dom.plotCanvas.getBoundingClientRect().top)); };
    dom.plotCanvas.addEventListener('pointerdown', ev => { if (!activeLine()) return; drag = true; dom.plotCanvas.setPointerCapture(ev.pointerId); at(ev); });
    dom.plotCanvas.addEventListener('pointermove', ev => { if (drag) at(ev); });
    ['pointerup', 'pointercancel'].forEach(n => dom.plotCanvas.addEventListener(n, () => { drag = false; }));
    dom.plotCanvas.addEventListener('keydown', ev => {
      const d = { ArrowUp: 0.01, ArrowDown: -0.01 }[ev.key];
      if (d && activeLine()) { ev.preventDefault(); moveLine(state.exam.lines[state.exam.end] + d * (ev.shiftKey ? 10 : 1)); }
    });
  }
  function renderLine() {
    const y = state.exam.lines, mL = x => ltr(f2(x) + ' mL');
    dom.lineInfo.textContent = !y.length ? '' : two() ? t('linesAt', { a: mL(y[0]), b: mL(y[1]) }) : t('lineAt', { a: mL(y[0]) });
    show(dom.endTabs, exam() && two());
    dom.endTabs.querySelectorAll('.seg-btn').forEach(b => { const on = Number(b.dataset.end) === state.exam.end; b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); });
  }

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
    const label = p.label ? p.label(e.h) : null;
    dom.cfgText.textContent = t('cfg.' + e.id, label); renderSetup();

    // 3 Measure
    dom.measText.textContent = t('meas.' + e.id);
    dom.examHead.replaceChildren(...heads().map(h => el('th', { textContent: h }))); dom.examBody.textContent = ''; dom.examHead.closest('table').classList.toggle('six', two());
    if (!e.rows.length) dom.examBody.append(message(t('noTrials'), heads().length));
    e.rows.forEach((o, i) => dom.examBody.append(cells([i ? i + 1 : t('trialRough'), ...o.r.map(f2), ...E.titres(o).map(f2)])));
    dom.btnUndo.disabled = !e.rows.length;
    const agree = E.pair(e.rows);
    dom.needNote.textContent = agree ? t('concYes', { a: agree[0] + 1, b: agree[1] + 1 }) : t(E.missing(e.rows)); dom.needNote.className = 'note' + (agree ? ' ok' : '');

    // 4 Plot, 5 Calculate
    renderLine(); dom.plotCanvas.tabIndex = e.step === 3 ? 0 : -1;
    dom.plotText.textContent = t(two() ? 'plotBoth' : 'plotText');
    dom.calcEq.replaceChildren(...equations(p).map(x => el('div', { textContent: ltr(x) })));
    dom.calcText.textContent = t('calc.' + e.id, Object.assign({ m: ltr(e.mass.toFixed(3) + ' g') }, label));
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
  const heads = () => ['colTrial', 'colInit', ...(two() ? ['colFirst', 'colFinal', 'colFirstTitre', 'colSecondTitre'] : ['colFinal', 'colTitre'])].map(k => t(k));
  const equations = p => (p.set === 'chalk' ? ['CaCO₃ + 2 HCl → CaCl₂ + H₂O + CO₂', NEUTRAL] : EQUATION[p.set]);

  // ---------- marking ----------
  function submit() {
    const e = state.exam, list = prac().answers(e.h, e.mass);
    if (list.some(a => !(parseFloat(e.answers[a.id]) > 0))) { toast(t('toastAnswers')); return; }
    e.result = {}; list.forEach(a => { e.result[a.id] = parseFloat(e.answers[a.id]); });
    renderExam();
  }
  const withUnit = (x, a) => x.toFixed(a.digits) + (a.unit === '%' ? '%' : a.unit && ' ' + a.unit);
  const FACT = { basic: h => ({ a: t('acid.' + h.acid) }), lime: h => ({ t: ltr(h.T + ' °C') }) };   // what the last line about a practical needs
  function analyse() {
    const e = state.exam, p = prac(), N = [], V = o => E.titres({ r: o.truth }), used = E.pair(e.rows).slice(0, 2).map(i => e.rows[i]), means = E.means(e.rows);
    const names = f => e.rows.map((o, i) => (f(o) ? i + 1 : 0)).filter(Boolean).join(state.lang === 'ar' ? '، ' : ', '), mL = x => ltr(f2(x) + ' mL'), end = k => t(two() ? (k ? 'end.second' : 'end.first') : 'end.only');
    const rows = p.answers(e.h, e.mass).map(a => ({ a, got: e.result[a.id], err: (e.result[a.id] / a.value - 1) * 100 }));
    N.push(t('fbReading', { d: ltr(signed(avg(e.rows.map(o => E.last(o) - E.last({ r: o.truth }))))) }));
    e.rows.forEach((o, i) => { const k = E.titres(o).findIndex((x, n) => Math.abs(x - V(o)[n]) > 0.12); if (k >= 0) N.push(t('fbWrote', { r: i + 1, a: mL(V(o)[k]), b: mL(E.titres(o)[k]) })); });
    means.forEach((m, k) => { const over = avg(used.map(o => V(o)[k] - o.exact[k])); N.push(t(over >= 0 ? 'fbAfter' : 'fbBefore', { e: end(k), d: mL(Math.abs(over)) })); });
    const early = names(o => o.early), bare = names(o => o.bare);
    if (early) N.push(t('fbStarch', { r: early }));
    if (bare) N.push(t('fbNoStarch', { r: bare }));
    means.forEach((m, k) => N.push(t('fbMean', { e: end(k), a: mL(e.lines[k]), b: mL(m) })));
    // The answer may follow from the student's own lines or from the means of the trials. Any other answer is a slip, and never good work.
    let slip = false;
    rows.forEach(({ a, got }) => { const say = E.arithmetic(p, a, got, means, e.h, e.mass) && E.arithmetic(p, a, got, e.lines, e.h, e.mass); if (!say) return; slip = true; N.push(t(say, { q: t('ans.' + a.id), m: ltr(withUnit(a.whole ? Math.round(a.from(e.lines)) : a.from(e.lines), a)) })); });
    N.push(t('fact.' + e.id, FACT[e.id] ? FACT[e.id](e.h) : null));
    N.push(t(e.pred.pick === p.right ? 'fbPredYes' : 'fbPredNo', { a: t('q.' + e.id + '.' + p.right) }));
    N.push(t('fbGuess', { a: ltr(e.pred.guess + ' mL'), b: ltr(p.guess().toFixed(1) + ' mL') }));
    if (e.helped) N.push(t('fbHelped'));
    return { rows, notes: N, slip };
  }
  const percent = err => (Math.abs(err) < 0.05 ? '' : err > 0 ? '+' : '−') + Math.abs(err).toFixed(1) + '%';
  const shown = (got, a) => (a.whole && !Number.isInteger(got) ? String(got) : withUnit(got, a));   // a whole number is not rounded for the student
  function renderFeedback() {
    const r = analyse(), box = dom.examFeedback, worst = Math.max(r.slip ? 1 : 0, ...r.rows.map(x => E.level(x.a, x.got)));
    box.className = 'feedback-box ' + ['pass', 'warn', 'fail'][worst];
    box.textContent = '';
    r.rows.forEach(({ a, got, err }) => {
      const g = el('div', { className: 'feedback-grid' });
      [[t('fbTrue'), withUnit(a.value, a)], [t('fbCalc'), shown(got, a)], [t('fbErr'), percent(err)]].forEach(([n, v]) => g.append(el('div', {}, el('div', { textContent: n }), el('strong', { className: 'num', textContent: v }))));
      box.append(el('div', { className: 'asked', textContent: t('ans.' + a.id) }), g);
    });
    if (!worst) box.append(el('div', { textContent: t('fbWell') }));
    box.append(el('ul', {}, ...r.notes.map(n => el('li', { textContent: n }))));
  }
  function pictures() {   // the graph of each end point
    const e = state.exam, was = e.end, out = e.lines.map((_, k) => { e.end = k; drawPlot(); return dom.plotCanvas.toDataURL(); });
    e.end = was; drawPlot();
    return out;
  }
  // The finished practical for the printed sheet (shared/sheet.js)
  function sheetData() {
    const e = state.exam;
    return {
      id: e.id, title: t('p.' + e.id), aim: t('aim.' + e.id),
      tables: [{ heads: heads(), rows: e.rows.map((o, i) => [i + 1, ...o.r.map(f2), ...E.titres(o).map(f2)]) }],
      graphs: pictures(), calc: [dom.lineInfo.textContent, ...equations(prac()).map(ltr), dom.calcText.textContent],
      results: analyse().rows.map(({ a, got, err }) => [[t('ans.' + a.id), ltr(shown(got, a))], [t('fbTrue'), ltr(withUnit(a.value, a))], [t('fbErr'), ltr(percent(err))]])
    };
  }
  function labSheet() {
    const e = state.exam, r = analyse(), out = [t('p.' + e.id), t('aim.' + e.id), ''];
    out.push(heads().join('\t'));
    e.rows.forEach((o, i) => out.push([i + 1, ...o.r.map(f2), ...E.titres(o).map(f2)].join('\t')));
    out.push('', dom.lineInfo.textContent, ...equations(prac()).map(ltr), dom.calcText.textContent);
    r.rows.forEach(({ a, got, err }) => out.push(t('ans.' + a.id) + ': ' + iso(shown(got, a)), t('fbTrue') + ': ' + iso(withUnit(a.value, a)), t('fbErr') + ': ' + iso(percent(err))));
    out.push('', ...r.notes.map(n => '- ' + n));
    return out.join('\n');
  }

  // ---------- modes and language ----------
  function setMode(mode, practical) {
    if (state.mode === 'explore') state.exploreSet = state.set;
    state.mode = mode; document.body.dataset.mode = mode;
    const ex = mode === 'exam';
    [[dom.tabExplore, !ex], [dom.tabExam, ex]].forEach(([b, on]) => { b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); });
    show(dom.panelExam, ex); [dom.panelReaction, dom.panelParts, dom.panelLedger].forEach(e => show(e, !ex));
    if (ex) { if (!state.exam || practical) newExam(practical || 'water'); else state.set = JSON.parse(JSON.stringify(state.exam.set)); } else state.set = state.exploreSet;
    atRest(); everything();
  }
  function everything() {
    renderExplore(); renderExam(); renderBench(); show(dom.panelPlot, !exam() || state.exam.step >= 2);
    dom.plotTitle.textContent = t(exam() ? 'plotTrials' : 'plotTitle');
    show(dom.endTabs, exam() && two()); legendFor = ''; fx.drawn = ''; drawPlot();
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
    dom.btnAdd.addEventListener('click', addMore);
    dom.endTabs.addEventListener('click', e => { const b = e.target.closest('.seg-btn'); if (b && state.exam) { state.exam.end = Number(b.dataset.end); renderLine(); drawPlot(); } });
    dom.btnFresh.addEventListener('click', () => { freshFlask(); if (!exam()) state.exploreSet = state.set; toast(t('toastReset')); });
    dom.btnRecord.addEventListener('click', record);
    dom.btnClear.addEventListener('click', () => { state.ledger = []; renderExplore(); });
    dom.selJob.addEventListener('change', e => { state.set = usual(e.target.value); freshFlask(); state.exploreSet = state.set; everything(); });
    dom.selAcid.addEventListener('change', e => change('acid', e.target.value)); dom.selInd.addEventListener('change', e => change('ind', e.target.value)); dom.selPhos.addEventListener('change', e => change('phos', e.target.value === 'yes'));
    ['C', 'C2', 'V', 'M'].forEach(k => dom['rng' + k].addEventListener('input', e => change(k, parseFloat(e.target.value))));

    dom.selPractical.addEventListener('change', e => { newExam(e.target.value); everything(); });
    dom.btnNew.addEventListener('click', () => { newExam(state.exam.id); everything(); toast(t('toastNew')); });
    dom.stepper.addEventListener('click', e => { const b = e.target.closest('.step'); if (b && !b.disabled) goStep(Number(b.dataset.step)); });
    dom.weigh.addEventListener('click', e => { const b = e.target.closest('.btn'); if (b) addSolid(parseFloat(b.dataset.g)); });
    dom.btnLock.addEventListener('click', lock); dom.btnCheck.addEventListener('click', checkSetup); dom.btnAuto.addEventListener('click', helpSetup);
    dom.btnLog.addEventListener('click', logRow);
    [dom.in0, dom.inMid, dom.in1].forEach(i => i.addEventListener('keydown', e => { if (e.key === 'Enter') logRow(); }));
    dom.btnUndo.addEventListener('click', undo); dom.btnToPlot.addEventListener('click', toPlot);
    dom.btnToCalc.addEventListener('click', () => goStep(4)); dom.btnSubmit.addEventListener('click', submit);
    dom.btnCopy.addEventListener('click', () => { try { navigator.clipboard.writeText(labSheet()).then(() => toast(t('toastCopied')), () => toast(t('toastCopyFailed'))); } catch (x) { toast(t('toastCopyFailed')); } });
    bindPlot();
  }

  // ---------- start ----------
  I18N.menu(dom.langSelect, STR, state.lang);
  const link = /^#practical-(\w+)$/.exec(location.hash);   // the library links straight to one practical
  state.set = state.exploreSet = stand(usual('soda'));
  bind();
  setMode('explore');
  freshFlask(); state.exploreSet = state.set;
  applyLanguage(); resize();
  const wanted = link && P[link[1]] ? link[1] : null;
  // Raise v when the shape of state.exam changes, so that older saved work is not opened.
  const opened = window.OfflineSave.start({
    name: 'problems', v: 1, link: wanted, explore: false,
    pack: () => state.exam && { exam: state.exam },
    open(work, on) { if (!P[work.exam.id]) throw new Error('unknown practical'); state.exam = work.exam; if (on) setMode('exam'); else renderExam(); },
    again() { newExam(state.exam.id); everything(); toast(t('toastNew')); }
  });
  if (wanted && !opened) setMode('exam', wanted);

  // ---------- Discover: puzzles for ages 9 to 14 (shared/discover.js) ----------
  function openFlask(s) { state.set = state.exploreSet = s; trace = []; atRest(); note(); everything(); }
  const lay = (job, more) => openFlask(stand(Object.assign(usual(job), more)));
  const past = () => { const ends = K.exact(state.set); return state.set.added - ends[ends.length - 1]; };   // mL beyond the exact end point
  const changed = () => state.set.added > 0 && K.reached(state.set.f);
  const PUZZLES = [
    { id: 'blue', set() {   // the last stretch of an iodine titration, with the starch already in
      const s = stand(Object.assign(usual('iodine'), { C: Number((0.03 + Math.random() * 0.015).toFixed(3)), V: 10 })), most = K.exact(s)[0], v = Number((most - 1.2 - Math.random() * 0.4).toFixed(2));
      K.pour(s.f, v, s.M); s.added = v; s.f.starch = true; openFlask(s);
    }, check: () => (!changed() ? 'd.blue.still' : past() > 0.21 ? 'd.blue.over' : null) },
    { id: 'hands', mix: ['citric', 'tartaric', 'ethanoic'], set: acid => lay('acid', { acid, V: 10 }), tested: changed },
    { id: 'wet', mix: [10, 7, 1], set: x => lay('soda', { C: 1 / E.hydrate(x) / 0.25, V: 10 }), tested: changed },
    { id: 'violet', set: () => lay('iron', { C: Number((0.05 + Math.random() * 0.03).toFixed(3)), V: 10 }), check: () => (!changed() ? 'd.violet.green' : past() > 0.21 ? 'd.violet.dark' : null) }
  ];
  window.OfflineDiscover.start({
    name: 'problems', t, safe: true, puzzles: PUZZLES, hide: '#panelReaction, #panelParts, #panelPlot, #panelLedger, #btnRecord, #btnAdd, #meter, #hint, .eye-row, #loupeHit',
    explore: () => { if (exam()) setMode('explore'); }, pack: () => state.set, open: openFlask
  });

  new ResizeObserver(resize).observe(dom.bench);
  new ResizeObserver(() => drawPlot()).observe(dom.panelPlot);
  requestAnimationFrame(now => { last = now; tick(now); });
  if (document.fonts && document.fonts.load) document.fonts.load('600 14px "OL Barlow"').then(resize, () => {});
})();
