/* Reaction rate lab: the clock, the three benches, the graph and Practical Mode.
   Chemistry comes from RateKernel, set-ups and marking from RatePracticals, pictures from RateDraw.
   All text comes from the JSON block with id "i18n". */
(function () {
  const K = window.RateKernel, E = window.RatePracticals, D = window.RateDraw;
  const STR = window.OfflinePack.unpack(JSON.parse(document.getElementById('i18n').textContent));
  const I18N = window.OfflineI18n, P = E.PRACTICALS;
  const dom = {};
  document.querySelectorAll('[id]').forEach(e => { dom[e.id] = e; });

  const state = { lang: I18N.saved(STR), mode: 'explore', set: null, exploreSet: null, exam: null, ledger: [], curves: [], axis: 'amount' };

  // ---------- text ----------
  const t = (key, vars) => I18N.text(STR, state.lang, key, vars).replace(/(\d) (?=(?:mm|cm|mL|L|mol|min|kJ|J|kg|°C|g|s|K)(?![A-Za-z]))/g, '$1\u00a0').replace(/ ÷ /g, '\u00a0÷\u00a0').replace(/([₀-₉]) − (?=[A-Za-z])/g, '$1\u00a0−\u00a0');   // a number stays on one line with its unit, and a short formula stays whole
  const showSheet = window.OfflineSheet.start({ t: (key, vars) => t(key, vars), data: () => sheetData() });
  const showTest = window.OfflineTest.start({   // a teacher's test (shared/testmode.js)
    name: 'rates', practicals: /*@UNKNOWNS@*/, t: (key, vars) => t(key, vars), exam: () => state.exam, data: () => sheetData(), notes: () => analyse().notes,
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
  const kind = () => state.set.kind;

  // ---------- the reaction ----------
  // The clock runs only while the page is looked at. Pausing it stops the reaction too, which no real clock can do.
  const running = () => state.set.phase === 'running';
  function go() {   // one button: start, stop, and for the gas go on
    const s = state.set;
    if (s.phase === 'ready') { s.phase = 'running'; s.time = 0; if (!exam() && s.kind === 'gas') { state.curves.push({ size: s.size, c: s.c, t: s.t, room: s.room, to: 0 }); if (state.curves.length > COLORS.length) state.curves.shift(); } }
    else if (s.phase === 'running') s.phase = 'stopped';
    else if (s.kind === 'gas') s.phase = 'running';
    else again();
    renderMotion(); wake();
  }
  function again() { state.set.time = 0; state.set.phase = 'ready'; renderMotion(); wake(); }
  function change(f) { f(state.set); again(); renderControls(); renderExplore(); drawPlot(); }   // other amounts: clean glass and a clock at zero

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
    if (running()) { s.time = Math.min(E.LIMIT, s.time + dt * s.speed); if (s.time >= E.LIMIT) { s.phase = 'stopped'; renderMotion(); toast(t('toastLimit')); } }
    paint();
    if (running()) requestAnimationFrame(tick); else asked = false;
  }
  function paint() {
    const s = state.set, g = scene, c = ctx, time = calm ? 0 : clock;
    if (roomFor !== g) { roomFor = g; D.room(bgCtx, g); }
    c.clearRect(0, 0, g.w, g.h);
    let to = null;
    if (s.kind === 'cross') { D.crossBench(c, g, s, time); to = [g.x + 6, g.desk - 108]; } else if (s.kind === 'gas') { const [x, y] = D.gasBench(c, g, s, time); to = [x + 4, y - 14]; } else { D.starchBench(c, g, s, time); to = [g.x + (g === D.TALL ? 138 : 152), g.desk + 14]; }
    D.view(c, g, s, to); if (s.kind !== 'gas') D.thermo(c, g, s.t);
    D.clock(c, g, s.time, running());
    if (!exam()) { updateReadouts(); if (s.kind === 'gas') { const v = state.curves[state.curves.length - 1]; if (v && s.phase !== 'ready') v.to = s.time; drawPlot(); } }
  }
  const READ = { cross: ['outThio', 'outSeen', 'outTemp'], gas: ['outVol', 'outRate', 'outAcid'], starch: ['outStarch', 'outAlive', 'outTemp'] };
  function updateReadouts() {
    const s = state.set, w = s.phase === 'ready' ? 0 : s.time, pc = x => Math.round(100 * x) + '%';
    const v = s.kind === 'cross' ? [K.thio(s).toFixed(3) + ' mol/L', pc(K.crossSeen(s, w)), s.t + ' °C'] : s.kind === 'gas' ? [K.gas(s, w).toFixed(1) + ' mL', (s.phase === 'ready' ? 0 : K.gasRate(s, w)).toFixed(2) + ' mL/s', pc(1 - K.gas(s, w) / K.gasEnd(s))] : [pc(K.starch(s, w)), pc(K.alive(s, w)), s.t + ' °C'];
    dom.readouts.querySelectorAll('output').forEach((o, n) => { if (o.textContent !== v[n]) o.textContent = v[n]; });
  }

  // ---------- controls under the bench ----------
  const seg = (list, now, f, cls = '') => el('div', { className: 'segmented ' + cls }, ...list.map(([v, name]) => { const b = el('button', { className: 'seg-btn' + (v === now ? ' active' : ''), textContent: name, onclick: () => f(v) }); b.setAttribute('aria-pressed', v === now); return b; }));
  const choice = (big, small, on, f) => { const x = el('button', { className: 'bob-btn' + (on ? ' active' : ''), onclick: f }, el('b', { className: 'num', textContent: big }), small); x.setAttribute('aria-pressed', on); return x; };
  function renderControls() {
    const s = state.set, live = dom.live, id = exam() && state.exam.id; live.textContent = '';
    const row = (key, list) => live.append(el('div', {}, el('span', { className: 'flow-label', textContent: t(key) }), el('div', { className: 'bobs' }, ...list)));
    if (open()) {
      if (id === 'conc') row('propAmount', E.AMOUNTS.map(v => choice(v, 'mL', s.v === v, () => change(q => { q.v = v; }))));
      if (id === 'temp') row('propBath', state.exam.h.baths.map((b, n) => choice('≈ ' + E.BATHS[n], ltr('°C'), s.t === b, () => change(q => { q.t = b; }))));
      if (id === 'starch') row('propBath', E.WARM.map(b => choice(b, ltr('°C'), s.t === b, () => change(q => { q.t = b; }))));
      live.append(el('div', { className: 'live-row' }, el('span', { className: 'flow-label', textContent: t('speed') }), seg([1, 5, 20].map(v => [v, ltr('×' + v)]), s.speed, v => { s.speed = v; renderControls(); }, 'three')));
    }
    show(dom.hint, open()); dom.hint.textContent = t('hint.' + s.kind); show(dom.real, open()); dom.real.textContent = t('real.' + s.kind);
    const inputs = exam() ? prac().inputs : []; show(dom.entry, exam() && state.exam.step === 2); show(dom.field1, inputs.length > 1); dom.entry.classList.toggle('one', inputs.length < 2); show(dom.readouts, !exam()); show(dom.btnRecord, !exam() && s.kind !== 'gas');
    renderMotion();
  }
  function renderMotion() {
    const s = state.set, on = open(); show(dom.motion, on); if (!on) return;
    dom.btnGo.textContent = t(s.phase === 'ready' ? 'go.' + s.kind : s.phase === 'running' ? (s.kind === 'gas' ? 'btnPause' : 'btnStop') : s.kind === 'gas' ? 'btnGoOn' : 'btnAgain');
    dom.btnGo.classList.toggle('stop', s.phase === 'running'); show(dom.btnAgain, s.kind === 'gas' && s.phase === 'stopped');
  }

  // ---------- tables shared by both modes ----------
  const time = o => o.r[o.r.length - 1], per = o => E.rate(time(o)).toFixed(1);
  const TABLE = {   // what each row is about, the names of the values read, the worked-out columns, and how to work them out
    conc: { about: 'V (mL)', name: o => String(o.v), read: () => [t('colTime')], more: ['1000/t'], work: o => [per(o)] },
    temp: { read: () => [t('colTemp'), t('colTime')], short: ['T (°C)', 't (s)'],   // five columns have to fit on a small phone
      more: ['1000/T', 'ln(1000/t)'], work: o => { const q = P.temp.point(o); return [q.x.toFixed(3), q.y.toFixed(2)]; } },
    gas: { read: () => [t('colTime'), t('colVol')], more: [], work: () => [] },
    starch: { about: 'T (°C)', name: o => String(o.t), read: () => [t('colTime')], more: ['1000/t'], work: o => [per(o)] }
  };
  function table(id) {
    const T = TABLE[id], read = T.read(), more = T.more.map(ltr);
    return { read, heads: [...(T.about ? [ltr(T.about)] : []), ...(T.short ? T.short.map(ltr) : read), ...more], row: o => [...(T.name ? [T.name(o)] : []), ...o.r.map(String), ...T.work(o)] };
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
  const curveName = v => t('size.' + v.size) + ', ' + ltr(v.c + ' mol/L') + ', ' + ltr(v.t + ' °C');
  function renderExplore() {
    const s = state.exploreSet;
    dom.partProps.textContent = '';
    if (!s) return;
    const choose = (id, key, list, now, f) => {
      const q = el('select', { className: 'input-ctrl', id });
      list.forEach(([v, name]) => q.append(new Option(/^[\d.]|^pH/.test(name) ? ltr(name) : name, v))); q.value = now; q.onchange = () => f(q.value);
      dom.partProps.append(el('div', { className: 'field', id: id + 'Box' }, el('label', { className: 'field-label', htmlFor: id, textContent: t(key) }), q));
    };
    const temps = (a, b) => { const l = []; for (let v = a; v <= b; v += 5) l.push([v, v + ' °C']); return l; };
    choose('selKind', 'propKind', ['cross', 'gas', 'starch'].map(v => [v, t('kind.' + v)]), s.kind, v => change(q => { q.kind = v; q.t = v === 'starch' ? 35 : 20; }));
    if (s.kind === 'cross') choose('selAmount', 'propAmount', E.AMOUNTS.map(v => [v, v + ' mL']), s.v, v => change(q => { q.v = Number(v); }));
    if (s.kind === 'gas') { choose('selSize', 'propSize', E.SIZES.map(v => [v, t('size.' + v)]), s.size, v => change(q => { q.size = v; })); choose('selAcid', 'propAcid', [0.1, 0.2, 0.3].map(v => [v, v + ' mol/L']), s.c, v => change(q => { q.c = Number(v); })); }
    choose('selTemp', 'propTemp', s.kind === 'starch' ? temps(5, 80) : temps(10, 60), s.t, v => change(q => { q.t = Number(v); }));
    if (s.kind === 'starch') choose('selPh', 'propPh', [4, 5, 6, 7, 8, 9].map(v => [v, 'pH ' + v]), s.ph, v => change(q => { q.ph = Number(v); }));
    dom.readouts.replaceChildren(...READ[s.kind].map(q => el('div', {}, el('span', { textContent: t(q) }), el('output', {}))));
    const rows = state.ledger.filter(r => r.kind === s.kind), cross = s.kind === 'cross';
    show(dom.panelLedger, !exam() && s.kind !== 'gas');
    fillTable(dom.ledgerHead, dom.ledgerBody, [cross ? 'V (mL)' : 'pH', 'T (°C)', 't (s)', '1000/t'].map(ltr), rows.map(r => [String(cross ? r.v : r.ph), String(r.t), r.time ? r.time.toFixed(1) : '–', E.rate(r.time).toFixed(1)]), true);
    show(dom.plotTabs, !exam() && cross); show(dom.btnClearCurves, !exam() && s.kind === 'gas');
    dom.plotTabs.replaceChildren(...seg([['amount', t('tabAmount')], ['temp', t('tabTemp')]], state.axis, v => { state.axis = v; renderExplore(); drawPlot(); }).childNodes);
  }
  function record() {
    const s = state.set;
    if (s.phase !== 'stopped') { toast(t('toastStop')); return; }
    const last = state.ledger.filter(r => r.kind === s.kind).pop();
    if (s.kind === 'cross' && last && last.t !== s.t && last.v === s.v) state.axis = 'temp'; else if (last && last.v !== s.v && last.t === s.t) state.axis = 'amount';
    state.ledger.push({ kind: s.kind, v: s.v, t: s.t, ph: s.ph, time: s.time >= E.LIMIT ? 0 : s.time }); renderExplore(); drawPlot(); toast(t('toastRecorded'));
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
    const e = state.exam; e.checked = E.check(prac(), e.h, parseFloat(dom.inCheck.value)) || 'ok';
    renderCheck(); if (e.checked !== 'ok') return;
    e.passed = true; setLimit(); goStep(2); toast(t('toastReady'));
  }
  function renderCheck() { const c = state.exam.checked; dom.checkMsg.textContent = c && c !== 'ok' ? t(c) : ''; }
  function helpSetup() {
    const e = state.exam, cfg = prac().cfg;
    dom.inCheck.value = String(cfg === 'mix' ? K.CROSS.total - e.h.take : cfg === 'syringe' ? e.h.show : e.h.t);
    e.helped = true; e.checked = null; renderCheck(); toast(t('toastAuto'));
  }
  function logRow() {
    const e = state.exam, s = state.set, p = prac(), r = p.inputs.map((q, n) => parseFloat([dom.in0, dom.in1][n].value)), gas = s.kind === 'gas';
    if (s.phase !== 'stopped') { toast(t(gas ? 'toastPause' : 'toastStop')); return; }
    if (!r.every(x => x > 0 || (p.zero && x === 0))) { toast(t('toastNeed')); return; }
    if (gas ? e.rows.some(o => Math.abs(o.truth[0] - s.time) < 1) : e.rows.some(o => o.v === s.v && o.t === s.t)) { toast(t(gas ? 'toastSameTime' : 'toastSame')); return; }
    // Starch: what counts is the last drop on the tile. Where the starch never goes, the time to write is 0.
    const due = E.due(s), shown = s.kind !== 'starch' ? s.time : due === Infinity ? 0 : Math.floor(s.time / E.DROP.starch + 1e-6) * E.DROP.starch;
    e.rows.push({ r, v: s.v, t: s.t, truth: gas ? [s.time, K.gas(s, s.time)] : p.inputs.length > 1 ? [s.t, shown] : [shown], due: gas ? null : due === Infinity ? 0 : due, clock: s.time });
    e.line = null; e.result = null; setLimit(); dom.in0.value = dom.in1.value = ''; if (!gas) again();
    everything(); toast(t('toastRow', { n: e.rows.length }));
  }
  function undo() { const e = state.exam; e.rows.pop(); e.line = null; e.result = null; setLimit(); everything(); }
  function toPlot() {
    const no = E.missing(state.exam.id, state.exam.rows);
    if (no) { toast(t(no)); return; }
    state.exam.finished = true; setLimit(); goStep(3);
  }

  // ---------- graph ----------
  const points = () => state.exam.rows.map(prac().point);
  function graph() {
    if (exam()) return { pts: points(), a: prac().range(state.exam.rows) };
    if (kind() === 'gas') return { pts: [], curves: state.curves, a: { x0: 0, x: Math.max(120, Math.min(E.LIMIT, Math.ceil(Math.max(0, ...state.curves.map(v => v.to)) / 60) * 60)), y0: 0, y: 100, xl: 't (s)', yl: 'V (mL)' } };
    const rows = state.ledger.filter(r => r.kind === kind()), warm = kind() === 'starch' || state.axis === 'temp', pts = rows.map(r => ({ x: warm ? r.t : r.v, y: E.rate(r.time) })), most = Math.max(kind() === 'starch' ? 10 : 40, ...pts.map(p => p.y)) * 1.1;
    return { pts, a: { x0: 0, x: warm ? 85 : 60, y0: 0, y: most, xl: warm ? 'T (°C)' : 'V (mL)', yl: '1000/t (1/s)' } };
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
    const { pts, a, curves } = graph(), b = plotBox(a), { pad } = b, right = pad.l + b.w, foot = pad.t + b.h;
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
    (curves || []).forEach((v, n) => { c.strokeStyle = COLORS[n]; c.lineWidth = 2.4; c.lineJoin = 'round'; c.beginPath(); for (let i = 0; i <= 80; i++) { const q = v.to * i / 80; c.lineTo(b.X(q), b.Y(K.gas(v, q))); } c.stroke(); D.disc(c, b.X(v.to), b.Y(K.gas(v, v.to)), 4, COLORS[n]); });
    pts.forEach(q => { D.disc(c, b.X(q.x), b.Y(q.y), 5.6, '#fff'); D.disc(c, b.X(q.x), b.Y(q.y), 4.2, TEAL); });
    if (!exam()) legend(curves);
    else {
      const e = state.exam, L = e.step >= 3 && e.line; dom.plotLegend.textContent = '';
      if (L) {
        const { m, c: o } = lineOf(L);
        if (L.length < 2) D.line(c, [[b.X(L[0].x), pad.t], [b.X(L[0].x), foot]], PINK, 2); else D.line(c, [[pad.l, b.Y(o + m * a.x0)], [right, b.Y(o + m * a.x)]], PINK, 2);
        if (e.step === 3) L.forEach((q, n) => { if (fixed(n)) return; D.disc(c, b.X(q.x), b.Y(q.y), 12, 'rgba(196,18,106,.2)'); c.lineWidth = n === lineEnd ? 4 : 2.6; c.strokeStyle = PINK; c.beginPath(); c.arc(b.X(q.x), b.Y(q.y), 7.5, 0, 7); c.stroke(); });
      }
    }
    c.restore();
  }
  let named = '';
  function legend(curves) {   // in Explore Mode: which curve is which
    const key = state.lang + (curves ? JSON.stringify(curves.map(v => [v.size, v.c, v.t])) : kind()); if (key === named) return; named = key;
    dom.plotLegend.replaceChildren(...(curves && curves.length ? curves.map((v, n) => { const i = el('i', { className: 'swatch' }); i.style.background = COLORS[n]; return el('div', {}, i, curveName(v)); }) : [t('plot.free.' + kind())]));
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
    const L = state.exam.line, [p, q] = { conc: [1, 1], temp: [3, 2], gas: [0, 1], starch: [1, 1] }[state.exam.id], pair = w => ltr('(' + w.x.toFixed(p) + ',\u00a0' + w.y.toFixed(q) + ')');
    dom.lineInfo.textContent = !L ? '' : L.length > 1 ? t('linePoints', { a: pair(L[0]), b: pair(L[1]) }) : t('lineTop', { a: ltr(L[0].x.toFixed(1) + ' °C') });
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
    dom.schematic.innerHTML = p.cfg === 'mix' ? D.mixing(e.h.take) : p.cfg === 'syringe' ? D.syringe(e.h.show) : D.thermometer(e.h.t);
    dom.cfgText.textContent = t('cfg.' + p.cfg, { v: ltr((e.h.take || 0) + ' mL') }); dom.btnAuto.textContent = t(p.cfg === 'mix' ? 'btnFill' : 'btnReadIt');
    dom.labCheck.textContent = t('lbl.' + p.cfg); dom.inCheck.disabled = e.passed;
    renderCheck();

    // 3 Measure
    dom.measText.textContent = t('meas.' + e.id);
    fillTable(dom.examHead, dom.examBody, T.heads, e.rows.map(T.row));
    dom.lab0.textContent = T.read[0]; dom.lab1.textContent = T.read[1] || '';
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
  const vars = () => ({ v: ltr((state.exam.h.ask || 0) + ' mL') });
  function submit() {
    const e = state.exam, list = prac().answers(e.h);
    if (list.some(a => !(parseFloat(e.answers[a.id]) > 0))) { toast(t('toastAnswers')); return; }
    e.result = {}; list.forEach(a => { e.result[a.id] = parseFloat(e.answers[a.id]); });
    renderExam();
  }
  const withUnit = (x, a) => tie(x.toFixed(a.digits) + (a.unit ? ' ' + a.unit : ''));
  function analyse() {
    const e = state.exam, p = prac(), N = [], off = E.away(e.id, e.rows, e.h, e.line), line = lineOf(e.line), gas = e.id === 'gas', best = E.bestLine(e.id, points()), sec = x => ltr(x.toFixed(1) + ' s');
    const rowsOf = f => e.rows.map((o, i) => [i + 1, o]).filter(([, o]) => f(o));
    const rows = p.answers(e.h).map(a => ({ a, got: e.result[a.id], err: (e.result[a.id] / a.value - 1) * 100 }));
    if (!gas) {   // was the clock stopped at the right moment?
      const shown = o => o.truth[o.truth.length - 1], off = o => (o.due ? Math.abs(shown(o) / o.due - 1) : time(o) ? 1 : 0);
      rowsOf(o => off(o) > (e.id === 'starch' ? 0.14 : 0.1)).forEach(([i, o]) => N.push(o.due ? t('fbStop', { r: i, a: sec(shown(o)), b: sec(o.due) }) : t('fbNever', { r: i })));
    }
    const units = { temp: '°C', time: 's', volume: 'mL' }, ok = { temp: 0.6, time: 0.6, volume: 1.1 };
    p.inputs.forEach((q, n) => rowsOf(o => o.due !== 0 && Math.abs(o.r[n] - o.truth[n]) > ok[q] && !(e.id === 'starch' && Math.abs(o.r[n] - o.clock) <= ok[q])).forEach(([i, o]) => N.push(t('fbWrote', { r: i, a: ltr(o.truth[n].toFixed(q === 'time' ? 1 : 0) + ' ' + units[q]), b: String(o.r[n]) }))));
    let slip = false;   // an answer that follows neither from the student's own line nor from the best one is never good work
    rows.forEach(({ a, got }) => {
      const own = a.from(line, e), top = a.from(best, e), q = t('ans.' + a.id, vars()), fits = (v, part) => Math.abs(got - v) <= part * v + 0.5 * 10 ** -a.digits || got === Number(v.toPrecision(2));   // rounded, perhaps to two figures
      if (a.id !== 'end' && own > 0 && top > 0) N.push(t('fbLine', { q, a: ltr(withUnit(own, a)), b: ltr(withUnit(top, a)) }));
      if (own > 0 && !fits(own, 0.03) && !fits(top, off ? 0.05 : 0.03)) { slip = true; N.push(t(a.id === 'end' ? 'fbEnd' : 'fbMath', { q, m: ltr(withUnit(own, a)) })); }
    });
    if (off) N.push(t(p.line === 'free' ? 'fbLineOff' : 'fbPlaceOff'));
    N.push(t('fact.' + e.id)); N.push(t(e.pred.pick === p.right ? 'fbPredYes' : 'fbPredNo', { a: '“' + t('q.' + e.id + '.' + p.right) + '”' }));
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
    if (ex) { if (!state.exam || practical) newExam(practical || 'conc'); else state.set = state.exam.set; } else state.set = state.exploreSet;
    everything();
  }
  function everything() { named = ''; renderExplore(); renderExam(); renderControls(); wake(); drawPlot(); }
  function applyLanguage() { I18N.apply(STR, state.lang); document.title = I18N.plain(STR, state.lang, 'appTitle'); everything(); }

  function bind() {
    dom.langSelect.addEventListener('change', e => { state.lang = e.target.value; I18N.save(state.lang); applyLanguage(); });
    [dom.tabExplore, dom.tabExam].forEach(b => b.addEventListener('click', () => { if (state.mode !== b.dataset.mode) setMode(b.dataset.mode); }));
    dom.btnGo.addEventListener('click', go); dom.btnAgain.addEventListener('click', again);
    dom.btnRecord.addEventListener('click', record);
    dom.btnClear.addEventListener('click', () => { state.ledger = state.ledger.filter(r => r.kind !== state.set.kind); renderExplore(); drawPlot(); });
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
  state.set = state.exploreSet = E.bench({ v: 30 }); if (link && link[1] === 'try' && ['gas', 'starch'].includes(link[2])) Object.assign(state.set, { kind: link[2], t: link[2] === 'starch' ? 35 : 20 });
  bind();
  setMode('explore');
  resize();
  applyLanguage();
  const wanted = link && link[1] === 'practical' && P[link[2]] ? link[2] : null;
  // Raise v when the shape of state.exam changes, so that older saved work is not opened. A clock that was running is saved as stopped.
  const still = s => s && Object.assign({}, s, s.phase === 'running' ? { phase: 'stopped' } : null);
  const opened = window.OfflineSave.start({
    name: 'rates', v: 1, link: wanted, explore: !!link && link[1] === 'try',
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
    { id: 'hide', set: () => put({ kind: 'cross', v: 20 }), check: () => { const end = K.crossTime(state.set); return passed() < Math.min(end, 10) ? 'd.hide.wait' : end < 10 ? null : 'd.hide.slow'; } },
    { id: 'chips', hide: '#selTempBox', set: () => put({ kind: 'gas', size: 'large', c: 0.1, speed: 5 }), check: () => { const s = state.set; return passed() < 40 && K.gas(s, passed()) < 60 ? 'd.chips.wait' : K.gas(s, 40) >= 60 ? null : s.c < 0.3 ? 'd.chips.acid' : 'd.chips.slow'; } },
    { id: 'spit', mix: [40, 10, 70], hide: '#panelParts', set: at => put({ kind: 'starch', t: at, speed: 20 }), tested: () => passed() >= Math.min(240, K.starchTime(state.set)) },
    { id: 'most', mix: [0.3, 0.2, 0.1], hide: '#panelParts', set: c => put({ kind: 'gas', size: 'small', c, speed: 5 }), tested: () => K.gas(state.set, passed()) > 0.95 * K.gasEnd(state.set) }
  ];
  window.OfflineDiscover.start({
    name: 'rates', t, safe: true, puzzles: PUZZLES, hide: '#hint, #real, #readouts, #panelPlot, #panelLedger, #btnRecord, #selKindBox',
    explore: () => { if (exam()) setMode('explore'); }, pack: () => still(state.set), open: openBench
  });
  new ResizeObserver(resize).observe(dom.bench);
  new ResizeObserver(() => drawPlot()).observe(dom.panelPlot);
  if (document.fonts && document.fonts.load) document.fonts.load('600 14px "OL Barlow"').then(resize, () => {});
  window.rates = { state, K, E };   // for the browser checks
})();
