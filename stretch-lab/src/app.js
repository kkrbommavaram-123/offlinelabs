/* Stretching and bending: three benches, the window with the scale, the graph and Practical Mode. It is built like pressure-lab/src/app.js.
   Physics comes from StretchKernel, set-ups and marking from StretchPracticals, pictures from StretchDraw.
   All text comes from the JSON block with id "i18n". */
(function () {
  const K = window.StretchKernel, E = window.StretchPracticals, D = window.StretchDraw;
  const STR = window.OfflinePack.unpack(JSON.parse(document.getElementById('i18n').textContent));
  const I18N = window.OfflineI18n, P = E.PRACTICALS;
  const dom = {};
  document.querySelectorAll('[id]').forEach(e => { dom[e.id] = e; });

  const state = { lang: I18N.saved(STR), mode: 'explore', set: null, exploreSet: null, exam: null, ledger: [] };

  // ---------- text ----------
  const t = (key, vars) => I18N.text(STR, state.lang, key, vars).replace(/(\d) (?=(?:cm|mm|m|g|kg|N|GPa|MPa|%)(?![A-Za-z]))/g, '$1\u00a0')   // a number stays on one line with its unit
    .replace(/ ([=+−×÷]) /g, '\u00a0$1 ')   // a line never starts with a sign
    .replace(/\u2066[^\u2066\u2069]{1,28}\u2069/g, f => f.replace(/ /g, '\u00a0'));   // and so does a formula inside Arabic: broken in two, it reads in the wrong order
  const showSheet = window.OfflineSheet.start({ t: (key, vars) => t(key, vars), data: () => sheetData() });
  const showTest = window.OfflineTest.start({   // a teacher's test (shared/testmode.js)
    name: 'stretch', practicals: /*@UNKNOWNS@*/, t: (key, vars) => t(key, vars), exam: () => state.exam, data: () => sheetData(), notes: () => analyse().notes,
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
  let paused = false;
  const running = () => !paused && state.set.phase === 'go';
  function advance(dt) { const s = state.set; E.step(s, dt); renderMotion(); if (s.phase === 'done') { renderControls(); renderExplore(); } }

  // ---------- working the bench ----------
  // f changes the bench. What runs already goes to its new place at once.
  function change(f) { const s = state.set; f(s); paused = false; if (s.phase !== 'rest') E.begin(s); renderControls(); renderExplore(); drawPlot(); wake(); }
  function go() {   // starts it, or puts it back to the start
    const s = state.set; paused = false; if (s.phase !== 'rest') E.reset(s); else E.begin(s); renderControls(); renderExplore(); wake();
  }
  function pause() { paused = !paused; renderMotion(); wake(); }

  // ---------- painting ----------
  let scene = D.TALL, k = 1, dpr = 1, asked = false, last = 0, roomFor = null;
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
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now; if (running()) advance(dt);
    paint(); if (running()) requestAnimationFrame(tick); else asked = false;
  }
  function paint() {
    const g = scene;
    if (roomFor !== g) { roomFor = g; D.room(bgCtx, g); }
    ctx.clearRect(0, 0, g.w, g.h); D.draw(ctx, g, state.set);
    if (!exam()) updateReadouts();
  }
  const READ = { wire: ['outForce', 'outStretch', 'outStress'], end: ['outForce', 'outSag'], middle: ['outForce', 'outSag'] };
  function updateReadouts() {
    const s = state.set, list = s.kind === 'wire' ? [(K.G * s.M).toFixed(1) + ' N', K.stretch(s).toFixed(2) + ' mm', K.stress(s).toFixed(0) + ' MPa'] : [(K.G * s.M / 1000).toFixed(2) + ' N', K.sag(s).toFixed(2) + ' cm'];
    dom.readouts.querySelectorAll('output').forEach((o, n) => { const q = tie(list[n] == null ? '' : list[n]); if (o.textContent !== q) o.textContent = q; });
  }

  // ---------- controls under the bench ----------
  const UNITS = { wire: 'kg', end: 'g', middle: 'g', span: 'cm' };
  const choice = (big, small, on, f) => { const x = el('button', { className: 'bob-btn' + (on ? ' active' : ''), onclick: f }, el('b', { className: 'num', textContent: big }), small); x.setAttribute('aria-pressed', on); return x; };
  const row = (words, list) => dom.live.append(el('div', {}, el('span', { className: 'flow-label', textContent: words }), el('div', { className: 'bobs' }, ...list)));
  // Explore Mode: from one load to the next on each bench, a large step, and the largest load
  const SPAN = { wire: [0.5, 3, 1], end: [10, 250, 50], middle: [50, 1000, 200] };
  // A slider with a large and a small step to each side. The lab is drawn again without making the slider new, so that it can be dragged.
  function slider(id, words, low, high, by, big, get, set) {
    const i = el('input', { type: 'range', id, className: 'range', min: low, max: high, step: by, value: get() }), put = v => { set(K.clamp(Number((Math.round(v / by) * by).toFixed(3)), low, high)); i.value = get(); renderMotion(); wake(); };
    const step = q => el('button', { className: 'btn btn-small', textContent: (q > 0 ? '+' : '−') + Math.abs(q), ariaLabel: words + ' ' + (q > 0 ? '+' : '−') + Math.abs(q), onclick: () => put(get() + q) });
    i.oninput = () => put(Number(i.value)); dom.live.append(el('div', {}, el('label', { className: 'flow-label', htmlFor: id, textContent: words }), el('div', { className: 'slide' }, i, ...[-big, -by, by, big].map(step))));
  }
  function renderControls() {
    const s = state.set, id = exam() && state.exam.id, held = dom.live.contains(document.activeElement) && document.activeElement.id; dom.live.textContent = '';
    if (open() && id) { const at = state.exam.at == null ? prac().list[0] : state.exam.at; row(t('do.' + id), prac().list.map(v => choice(String(v), UNITS[id], at === v, () => { state.exam.at = v; E.choose(id, s, v, state.exam.h); paused = false; renderControls(); wake(); }))); }
    if (!exam()) { const [by, top, big] = SPAN[s.kind]; slider('inSet', t('do.' + s.kind), 0, top, by, big, () => s.to, v => { E.aim(s, v); paused = false; }); }
    if (open() && s.kind === 'wire') { slider('inScrew', t('screw'), 0, 10, 0.01, 0.1, () => s.m, v => E.turn(s, v)); dom.live.lastChild.id = 'screwBox'; }
    show(dom.hint, open()); dom.hint.textContent = t('hint.' + (id || s.kind)); show(dom.real, open()); dom.real.textContent = t('real.' + s.kind);
    show(dom.entry, exam() && state.exam.step === 2); show(dom.readouts, !exam()); show(dom.btnRecord, !exam());
    if (held && document.getElementById(held)) document.getElementById(held).focus(); renderMotion();
  }
  function renderMotion() {   // the buttons that follow the motion
    const s = state.set;
    show(dom.motion, open()); dom.btnGo.textContent = t(s.phase === 'rest' ? 'btnHang' : 'btnBack'); dom.btnGo.classList.toggle('btn-primary', s.phase === 'rest');
    show(dom.btnPause, s.phase === 'go' && paused); dom.btnPause.textContent = t('btnGoOn');
    const say = !open() || s.kind !== 'wire' ? '' : t(K.level(s) ? 'saysLevel' : 'saysOff'); show(dom.tell, !!say); if (dom.tell.textContent !== say) dom.tell.textContent = say;
  }

  // ---------- tables shared by both modes ----------
  const TABLE = {   // what each row is about, and the worked-out columns. q: the place on the graph; o: the row
    wire: { about: 'm (kg)', more: ['Δl (mm)'], work: (q, o) => { const none = state.exam.rows.find(r => r.x === 0); return [none ? (o.r[0] - none.r[0]).toFixed(2) : '–']; } },
    end: { about: 'm (g)', more: ['δ (cm)'], work: q => [q.y.toFixed(1)] },
    middle: { about: 'm (g)', more: ['F (N)'], work: q => [q.x.toFixed(2)] },
    span: { about: 'L (cm)', more: ['L³ (m³)', 'δ (cm)'], work: q => [q.x.toFixed(3), q.y.toFixed(1)] }
  };
  const read = p => p.names.map((n, i) => `${n} (${p.unit[i]})`);
  function table(id) {
    const T = TABLE[id], p = P[id];
    return { heads: [T.about, ...read(p), ...T.more].map(ltr), row: o => [String(o.x), ...o.r.map(String), ...T.work(p.point(o, state.exam.h), o).map(minus)] };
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
  // The graph of free work: what the readings are, and their names. The graph of a rule can show the load, the length or the length cubed along the bottom.
  const ALONG = { M: { name: 'm (g)', x: q => q.M, digits: 0 }, L: { name: 'L (cm)', x: q => q.L, digits: 0, top: 100 }, L3: { name: 'L³ (m³)', x: q => (q.L / 100) ** 3, digits: 3 } };
  const free = s => { const A = ALONG[s.axis]; return s.kind === 'wire' ? { x: q => q.M, y: K.stretch, names: ['m (kg)', 'Δl (mm)'], size: [3, 2], digits: [1, 2] } : { x: A.x, y: K.sag, names: [A.name, 'δ (cm)'], size: [A.top || { M: s.kind === 'end' ? 250 : 1000, L3: s.kind === 'end' ? 0.4 : 0.8 }[s.axis], 4], digits: [A.digits, 2] }; };
  function renderExplore() {
    const s = state.exploreSet;
    dom.partProps.textContent = '';
    if (!s) return;
    const choose = (id, key, list, now, f) => {
      const q = el('select', { className: 'input-ctrl', id });
      list.forEach(([v, name]) => q.append(new Option(/^[\d.]/.test(name) ? ltr(name) : name, v))); q.value = now; q.onchange = () => f(q.value);
      dom.partProps.append(el('div', { className: 'field', id: id + 'Box' }, el('label', { className: 'field-label', htmlFor: id, textContent: t(key) }), q));
    };
    const swap = (q, over) => { Object.keys(q).forEach(k => delete q[k]); Object.assign(q, E.bench(over)); };
    const numbers = (id, key, list, unit, field) => choose(id, key, list.map(v => [v, v + ' ' + unit]), s[field], v => change(q => { q[field] = Number(v); }));
    choose('selKind', 'propKind', E.KINDS.map(v => [v, t('kind.' + v)]), s.kind, v => change(q => { swap(q, { kind: v }); }));
    const words = (id, key, list, field, f) => choose(id, key, list.map(v => [v, t(field + '.' + v)]), s[field], v => change(q => { q[field] = v; if (f) f(q, v); }));
    if (s.kind === 'wire') { words('selMetal', 'propMetal', Object.keys(K.METAL), 'metal', (q, v) => { q.Y = K.METAL[v]; }); numbers('selLen', 'propLong', [1, 2, 3], 'm', 'L'); numbers('selThick', 'propDia', [0.6, 0.8, 1], 'mm', 'd'); }
    else {
      if (s.mat !== 'secret') words('selMat', 'propMat', Object.keys(K.RULE), 'mat', (q, v) => Object.assign(q, K.RULE[v])); numbers('selLen', s.kind === 'end' ? 'propFree' : 'propSpan', s.kind === 'end' ? [30, 35, 40, 50, 60, 70] : [40, 45, 50, 60, 70, 80, 90], 'cm', 'L');
      numbers('selThick', 'propThick', [5, 6, 8], 'mm', 'd'); words('selLie', 'propLie', ['flat', 'edge'], 'lie'); choose('selAxis', 'propAxis', Object.keys(ALONG).map(v => [v, ALONG[v].name]), s.axis, v => { s.axis = v; renderExplore(); drawPlot(); });
    }
    dom.readouts.replaceChildren(...READ[s.kind].map(q => el('div', {}, el('span', { textContent: t(q) }), el('output', {})))); if (!exam()) updateReadouts();
    const F = free(s); show(dom.panelLedger, !exam());
    const rows = state.ledger.filter(q => q.kind === s.kind); fillTable(dom.ledgerHead, dom.ledgerBody, F.names.map(ltr), rows.map(q => [F.x(q).toFixed(F.digits[0]), q.y.toFixed(F.digits[1])]), true);
  }
  function record() {
    const s = state.set, no = E.unready(s, true); if (no) { toast(t(no)); return; }
    state.ledger.push({ kind: s.kind, M: s.M, L: s.L, y: free(s).y(s) }); renderExplore(); drawPlot(); toast(t('toastRecorded'));
  }

  // ---------- Practical Mode ----------
  const inputs = [dom.in0, dom.in1];
  function newExam(id, given) {
    const h = given || P[id].make(Math.random);
    state.exam = { id, run: Math.random(), h, step: 0, maxStep: 0, pred: null, checked: null, helped: false, passed: false, finished: false, at: null, rows: [], line: null, answers: {}, result: null };
    state.set = P[id].setup(h); paused = false;
    [...inputs, dom.inCheck, dom.inGuess].forEach(e => { e.value = ''; });
    document.querySelectorAll('input[name=pred]').forEach(r => { r.checked = false; });
  }
  const enough = () => !E.missing(state.exam.rows);
  // The furthest step open now. Taking readings back out closes the graph and the marking again.
  function setLimit() { const e = state.exam; e.maxStep = e.finished && enough() ? 4 : e.passed ? 2 : 1; }
  const toTop = () => { if (window.innerWidth <= 1020) window.scrollTo(0, 0); };
  function goStep(n) {
    const e = state.exam;
    if (n > e.maxStep) return;
    if (e.step === 2 && n !== 2 && state.set.phase !== 'rest') E.reset(state.set);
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
    const e = state.exam, s = state.set, no = E.unready(s); if (no) { toast(t(no)); return; }
    const r = inputs.slice(0, prac().names.length).map(q => parseFloat(q.value)), x = e.at == null ? prac().list[0] : e.at;
    if (!r.every(v => v >= 0)) { toast(t('toastNeed')); return; }
    if (e.rows.some(q => q.x === x)) { toast(t('toastSame')); return; }
    inputs.forEach(q => { q.value = ''; }); e.rows.push(E.row(e.id, s, x, r)); e.line = null; e.result = null; setLimit();
    everything(); toast(t('toastRow', { n: e.rows.length }));
  }
  function undo() { const e = state.exam; e.rows.pop(); e.line = null; e.result = null; setLimit(); everything(); }
  function toPlot() {
    const no = E.missing(state.exam.rows);
    if (no) { toast(t(no)); return; }
    state.exam.finished = true; setLimit(); goStep(3);
  }

  // ---------- graph ----------
  function graph() {
    if (exam()) { const e = state.exam, a = E.axes(e.id, e.rows, e.h); return { pts: E.points(e.id, e.rows, e.h), a }; }
    const F = free(state.set), all = state.ledger.filter(q => q.kind === kind()).map(q => ({ x: F.x(q), y: q.y }));
    return { pts: all, a: { x0: 0, x: Math.max(F.size[0], ...all.map(q => q.x * 1.05)), y0: 0, y: Math.max(F.size[1], ...all.map(q => q.y * 1.1)), xl: F.names[0], yl: F.names[1] } };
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
    each(a.x0, a.x, sx, v => D.text(c, minus(sig(v, 4)), b.X(v), foot + 14, 13, '#46606a')); each(a.y0, a.y, sy, v => D.text(c, minus(sig(v)), pad.l - 6, b.Y(v), 13, '#46606a', 'right'));
    D.text(c, a.xl, right, H - 14, 14, '#10282f', 'right');
    c.save(); c.translate(11, pad.t + b.h / 2); c.rotate(-Math.PI / 2); D.text(c, a.yl, 0, 0, 14, '#10282f'); c.restore();
    D.line(c, [[pad.l, pad.t], [pad.l, foot], [right, foot]], '#10282f', 1.6);
    c.save(); c.beginPath(); c.rect(pad.l - 7, pad.t - 7, b.w + 14, b.h + 14); c.clip();
    pts.forEach(q => { D.disc(c, b.X(q.x), b.Y(q.y), 5.6, '#fff'); D.disc(c, b.X(q.x), b.Y(q.y), 4.2, TEAL); });
    const words = exam() ? '' : t('plot.free.' + kind()); if (dom.plotLegend.textContent !== words) dom.plotLegend.textContent = words;
    const e = state.exam, q = exam() && e.step >= 3 && e.line;
    if (q) {
      const L = E.drawn(e.id, q); D.line(c, [[b.X(a.x0), b.Y(L.c + L.m * a.x0)], [b.X(a.x), b.Y(L.c + L.m * a.x)]], PINK, 2);
      if (e.step === 3) q.forEach(r => { const x = b.X(r.x), y = b.Y(r.y); D.disc(c, x, y, 12, PINK + '33'); c.lineWidth = 3.4; c.strokeStyle = PINK; c.beginPath(); c.arc(x, y, 7.5, 0, 7); c.stroke(); });
    }
    c.restore();
  }
  // The rings move the line. With one ring, its other end stays at zero.
  let grip = null, chosen = 0;
  const activeLine = () => exam() && state.exam.step === 3 && state.exam.line;
  function moveLine(n, x, y) {
    const q = activeLine(), { a } = box(), w = a.x - a.x0, gap = w * 0.15; x = clamp(x, a.x0 + w * 0.02, a.x); y = clamp(y, a.y0, a.y);
    if (q.length > 1) x = n ? Math.max(x, q[0].x + gap) : Math.min(x, q[1].x - gap);
    q[n] = { x, y }; renderLineInfo(); drawPlot();
  }
  function bindPlot() {
    const at = ev => { const r = dom.plotCanvas.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
    dom.plotCanvas.addEventListener('pointerdown', ev => {
      const q = activeLine(); if (!q) return;
      const [x, y] = at(ev), b = box(), far = q.map(r => Math.hypot(b.X(r.x) - x, b.Y(r.y) - y)), n = far.indexOf(Math.min(...far)); if (far[n] > 60) return;
      grip = chosen = n; dom.plotCanvas.setPointerCapture(ev.pointerId); drawPlot();
    });
    dom.plotCanvas.addEventListener('pointermove', ev => { if (grip == null) return; const [x, y] = at(ev), b = box(); moveLine(grip, b.toX(x), b.toY(y)); });
    ['pointerup', 'pointercancel'].forEach(n => dom.plotCanvas.addEventListener(n, () => { grip = null; }));
    dom.plotCanvas.addEventListener('keydown', ev => {
      const q = activeLine(); if (!q) return; if (ev.key === ' ') { ev.preventDefault(); chosen = (chosen + 1) % q.length; return; }
      const { a } = box(), n = Math.min(chosen, q.length - 1), s = ev.shiftKey ? 0.05 : 0.005, d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[ev.key];
      if (d) { ev.preventDefault(); moveLine(n, q[n].x + d[0] * s * (a.x - a.x0), q[n].y + d[1] * s * (a.y - a.y0)); }
    });
  }
  function renderLineInfo() {
    const e = state.exam, [p, q] = { wire: [2, 2], end: [0, 2], middle: [2, 2], span: [3, 2] }[e.id], pair = r => ltr('(' + r.x.toFixed(p) + ',\u00a0' + r.y.toFixed(q) + ')'), w = e.line;
    dom.lineInfo.textContent = !w ? '' : t('linePoints', { a: w.length > 1 ? pair(w[0]) : ltr('(0,\u00a00)'), b: pair(w[w.length - 1]) });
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
    dom.schematic.innerHTML = D.schematic(p.cfg, E.setupValue(e.id, e.h));
    dom.cfgText.textContent = t('cfg.' + e.id, vars()); dom.btnAuto.textContent = t('btnReadIt');
    dom.labCheck.textContent = t('lbl.' + e.id); dom.inCheck.disabled = e.passed;
    renderCheck();

    // 3 Measure
    dom.measText.textContent = t('meas.' + e.id, vars());
    fillTable(dom.examHead, dom.examBody, T.heads, e.rows.map(T.row));
    [0, 1].forEach(i => { show(dom['box' + i], i < p.names.length); dom['lab' + i].textContent = ltr(read(p)[i] || ''); }); dom.entry.style.setProperty('--n', p.names.length);
    dom.btnUndo.disabled = !e.rows.length;
    const left = p.need - e.rows.length, ok = left <= 0;
    dom.needNote.textContent = ok ? t(p.list.every(v => e.rows.some(o => o.x === v)) ? 'needAll' : 'needDone') : t('needMore', { n: left });
    dom.needNote.className = 'note' + (ok ? ' ok' : '');
    // 4 Plot, 5 Calculate
    dom.plotText.textContent = t('plot.' + e.id, vars()); renderLineInfo();
    dom.plotCanvas.tabIndex = e.step === 3 ? 0 : -1;
    dom.calcText.textContent = t('calc.' + e.id, vars()) + ' ' + t('needDigits');
    dom.answers.textContent = '';
    p.answers(e.h).forEach(a => {
      const id = 'ans-' + a.id, inp = el('input', { type: 'number', id, className: 'input-ctrl', step: 'any', min: 0, inputMode: 'decimal' });
      inp.value = e.answers[a.id] == null ? '' : e.answers[a.id]; inp.oninput = () => { e.answers[a.id] = inp.value; };
      dom.answers.append(el('div', { className: 'field' }, el('label', { className: 'field-label', htmlFor: id, textContent: titled(a) }), inp));
    });
    show(dom.examFeedback, !!e.result); show(dom.afterSubmit, !!e.result);
    if (e.result) renderFeedback();
    showSheet(e.result ? e.id : null); showTest();
  }

  // ---------- marking ----------
  // z: the value read in the set-up;  u: how far the rule sinks in the last question;  k: the constant of the rule on two knife edges
  const vars = () => { const e = state.exam, unit = D.RULED[prac().cfg].unit; return { z: tie(E.setupValue(e.id, e.h).toFixed(unit === 'mm' ? 2 : 1) + ' ' + unit), u: tie((e.h.stone || e.h.far ? E.sunk(e.h) : 0).toFixed(1) + ' cm'), k: String(E.BAR) }; };
  const titled = a => t('ans.' + a.id, vars());
  function submit() {
    const e = state.exam, list = prac().answers(e.h);
    if (list.some(a => !(parseFloat(e.answers[a.id]) > 0))) { toast(t('toastAnswers')); return; }
    e.result = {}; list.forEach(a => { e.result[a.id] = parseFloat(e.answers[a.id]); });
    renderExam();
  }
  const withUnit = (x, a) => tie((x.toFixed(a.digits) + ' ' + a.unit).trim());
  function analyse() {
    const e = state.exam, p = prac(), N = [], line = E.drawn(e.id, e.line), best = E.best(e.id, e.rows, e.h), val = (i, x) => ltr(p.names[i] + ' = ' + x + ' ' + p.unit[i]);
    const mark = E.mark(e.id, e.h, e.rows, e.line, e.result, e.answers), rows = p.answers(e.h).map((a, i) => ({ a, got: e.result[a.id], err: mark.errors[i] }));
    mark.swap.forEach(([n, i, j]) => N.push(t('fbSwap', { r: n + 1, a: ltr(p.names[i]), b: ltr(p.names[j]) })));
    mark.wrote.forEach(([n, i]) => N.push(t('fbWrote', { r: n + 1, a: val(i, e.rows[n].truth[i].toFixed(p.digits[i])), b: val(i, e.rows[n].r[i]) })));
    rows.forEach(({ a }) => {
      const own = a.from(line, e.h), top = a.from(best, e.h), q = titled(a);
      if (own > 0 && top > 0) N.push(t('fbLine', { q, a: ltr(withUnit(own, a)), b: ltr(withUnit(top, a)) })); else N.push(t('fbSlope'));
      if (own > 0 && mark.off) N.push(t('fbLineOff'));
      if (own > 0 && mark.math.includes(a.id)) N.push(t('fbMath', { q, m: ltr(withUnit(own, a)) }));
    });
    if (mark.round) N.push(t('fbRound'));
    N.push(t('fact.' + e.id, vars())); N.push(t(e.pred.pick === p.right ? 'fbPredYes' : 'fbPredNo', { a: '“' + t('q.' + e.id + '.' + p.right) + '”' }));
    const guess = p.guess(e.h), said = x => ltr((x + ' ' + p.said).trim());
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
      [[t('fbTrue'), withUnit(a.value, a)], [t('fbCalc'), withUnit(got, a)], [t('fbErr'), errOf(err)]].forEach(([n, v]) => g.append(el('div', {}, el('div', { textContent: n }), el('strong', { className: 'num', textContent: v }))));
      if (r.rows.length > 1) box.append(el('div', { className: 'which', textContent: titled(a) }));
      box.append(g);
    });
    if (good) box.append(el('div', { textContent: t('fbGood', { n: prac().tol[0] }) }));
    box.append(el('ul', {}, ...r.notes.map(n => el('li', { textContent: n }))));
  }
  // The finished practical for the printed sheet (shared/sheet.js)
  const said = (a, x) => ltr(withUnit(x, a));
  function sheetData() {
    const e = state.exam, T = table(e.id);
    return {
      id: e.id, title: t('p.' + e.id), aim: t('aim.' + e.id, vars()),
      tables: [{ heads: ['#', ...T.heads], rows: e.rows.map((o, i) => [i + 1, ...T.row(o, i)]) }],
      graphs: [dom.plotCanvas.toDataURL()], calc: [dom.lineInfo.textContent, dom.calcText.textContent],
      results: analyse().rows.map(({ a, got, err }) => [[titled(a), said(a, got)], [t('fbTrue'), said(a, a.value)], [t('fbErr'), ltr(err.toFixed(1) + '%')]])
    };
  }
  function labSheet() {
    const e = state.exam, r = analyse(), T = table(e.id), out = [t('p.' + e.id), t('aim.' + e.id, vars()), '', T.heads.join('\t')];
    e.rows.forEach((o, i) => out.push(T.row(o, i).join('\t')));
    out.push('', dom.calcText.textContent);
    r.rows.forEach(({ a, got, err }) => out.push(titled(a) + ': ' + iso(said(a, got)), t('fbTrue') + ': ' + iso(said(a, a.value)), t('fbErr') + ': ' + iso(err.toFixed(1) + '%')));
    out.push('', ...r.notes.map(n => '- ' + n));
    return out.join('\n');
  }

  // ---------- modes and language ----------
  function setMode(mode, practical) {
    if (state.mode === 'explore') state.exploreSet = state.set; else if (state.exam) state.exam.set = state.set;
    if (state.set && state.set.phase === 'go') paused = true;
    state.mode = mode; document.body.dataset.mode = mode;
    const ex = mode === 'exam';
    [[dom.tabExplore, !ex], [dom.tabExam, ex]].forEach(([b, on]) => { b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); });
    show(dom.panelExam, ex); show(dom.panelParts, !ex);
    if (ex) { if (!state.exam || practical) newExam(practical || 'wire'); else state.set = state.exam.set; } else state.set = state.exploreSet;
    everything();
  }
  function everything() { renderExplore(); renderExam(); renderControls(); wake(); drawPlot(); }
  function applyLanguage() { I18N.apply(STR, state.lang); document.title = I18N.plain(STR, state.lang, 'appTitle'); everything(); }

  function bind() {
    dom.langSelect.addEventListener('change', e => { state.lang = e.target.value; I18N.save(state.lang); applyLanguage(); });
    [dom.tabExplore, dom.tabExam].forEach(b => b.addEventListener('click', () => { if (state.mode !== b.dataset.mode) setMode(b.dataset.mode); }));
    dom.btnGo.addEventListener('click', go); dom.btnPause.addEventListener('click', pause);
    dom.btnRecord.addEventListener('click', record);
    dom.btnClear.addEventListener('click', () => { state.ledger = state.ledger.filter(r => r.kind !== state.set.kind); renderExplore(); drawPlot(); });

    dom.selPractical.addEventListener('change', e => { newExam(e.target.value); everything(); });
    dom.btnNew.addEventListener('click', () => { newExam(state.exam.id); everything(); toast(t('toastNew')); });
    dom.stepper.addEventListener('click', e => { const b = e.target.closest('.step'); if (b && !b.disabled) goStep(Number(b.dataset.step)); });
    dom.btnLock.addEventListener('click', lock); dom.btnCheck.addEventListener('click', checkSetup); dom.btnAuto.addEventListener('click', helpSetup);
    dom.btnLog.addEventListener('click', logRow);
    inputs.forEach(q => { q.addEventListener('keydown', e => { if (e.key === 'Enter') logRow(); }); });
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
    name: 'stretch', v: 1, link: wanted, explore: !!link && link[1] === 'try',
    pack: () => state.exam && { exam: Object.assign({}, state.exam, { set: exam() ? state.set : state.exam.set }) },
    open(work, on) { if (!P[work.exam.id]) throw new Error('unknown practical'); state.exam = work.exam; paused = true; if (on) setMode('exam'); else renderExam(); },
    again() { newExam(state.exam.id); everything(); toast(t('toastNew')); }
  });
  if (wanted && !opened) setMode('exam', wanted);

  // ---------- Discover: puzzles for ages 9 to 14, on the same bench ----------
  function openBench(s) { state.set = state.exploreSet = E.bench(s); paused = state.set.phase === 'go'; renderControls(); renderExplore(); drawPlot(); wake(); }
  const wait = () => (state.set.phase === 'rest' ? 'd.run' : state.set.phase === 'go' ? 'toastWait' : null);
  const rule = '#selMatBox, #selLieBox, #selThickBox, #selLenBox, #selAxisBox', but = id => rule.replace(id + ', ', '');
  const PUZZLES = [
    { id: 'edge', hide: '#readouts, ' + but('#selLieBox'), set: () => openBench({ kind: 'middle', to: 500 }), check: () => { const s = state.set; return wait() || (s.M < 500 ? 'd.edge.light' : K.sag(s) < 0.2 ? null : 'd.edge.not'); } },
    { id: 'tough', mix: ['steel', 'aluminium', 'wood'], hide: '#readouts, #panelParts', set: v => openBench({ kind: 'end', to: 100, ...K.RULE[v], mat: 'secret' }), tested: () => state.set.phase === 'done' && state.set.M >= 100 },
    { id: 'eight', hide: but('#selLenBox'), set: () => openBench({ kind: 'end', to: 200 }), check: () => { const s = state.set; return wait() || (s.M !== 200 ? 'd.eight.load' : s.L === 35 ? null : s.L > 35 ? 'd.eight.far' : 'd.eight.low'); } },
    { id: 'bubble', hide: '#readouts, #panelParts, #tell', set: () => openBench({ kind: 'wire', to: 2, m: 1 }), check: () => wait() || (state.set.M < 2 ? 'd.bubble.light' : K.level(state.set) ? null : 'd.bubble.not') },
    { id: 'far', hide: '#screwBox, #tell', set: () => openBench({ kind: 'wire', to: 2, d: 0.8 }), check: () => { const s = state.set; return wait() || (s.M !== 2 ? 'd.far.load' : s.L === 3 && s.d === 0.6 && s.metal === 'aluminium' ? null : 'd.far.not'); } }
  ];
  window.OfflineDiscover.start({
    name: 'stretch', t, puzzles: PUZZLES, hide: '#hint, #real, #panelPlot, #panelLedger, #btnRecord, #selKindBox',
    explore: () => { if (exam()) setMode('explore'); }, pack: () => state.set, open: openBench
  });
  new ResizeObserver(resize).observe(dom.bench);
  new ResizeObserver(() => drawPlot()).observe(dom.panelPlot);
  if (document.fonts && document.fonts.load) document.fonts.load('600 14px "OL Barlow"').then(resize, () => {});
  window.stretch = { state, K, E };   // for the browser checks
})();
