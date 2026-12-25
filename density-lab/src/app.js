/* Density and error bars: three benches, the windows with the scales, the graph with its bars and Practical Mode. It is built like fluids-lab/src/app.js.
   Physics comes from DensityKernel, set-ups and marking from DensityPracticals, pictures from DensityDraw.
   All text comes from the JSON block with id "i18n". */
(function () {
  const K = window.DensityKernel, E = window.DensityPracticals, D = window.DensityDraw;
  const STR = window.OfflinePack.unpack(JSON.parse(document.getElementById('i18n').textContent));
  const I18N = window.OfflineI18n, P = E.PRACTICALS;
  const dom = {};
  document.querySelectorAll('[id]').forEach(e => { dom[e.id] = e; });

  const state = { lang: I18N.saved(STR), mode: 'explore', set: null, exploreSet: null, exam: null, ledger: [] };

  // ---------- text ----------
  const t = (key, vars) => I18N.text(STR, state.lang, key, vars).replace(/(\d) (?=(?:cm|mL|g|%)(?![A-Za-z]))/g, '$1\u00a0')   // a number stays on one line with its unit
    .replace(/ ([=+−×÷]) /g, '\u00a0$1 ')   // a line never starts with a sign
    .replace(/\u2066[^\u2066\u2069]{1,28}\u2069/g, f => f.replace(/ /g, '\u00a0'));   // and so does a formula inside Arabic: broken in two, it reads in the wrong order
  const showSheet = window.OfflineSheet.start({ t: (key, vars) => t(key, vars), data: () => sheetData() });
  const showTest = window.OfflineTest.start({   // a teacher's test (shared/testmode.js)
    name: 'density', practicals: /*@UNKNOWNS@*/, t: (key, vars) => t(key, vars), exam: () => state.exam, data: () => sheetData(), notes: () => analyse().notes,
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
  // f changes the bench. A ball that is in the air is caught, and its drops begin again.
  function change(f) { const s = state.set; f(s); E.reset(s); paused = false; renderControls(); renderExplore(); drawPlot(); wake(); }
  function go() { const s = state.set; if (s.kind !== 'ball' || s.phase === 'go') return; paused = false; E.begin(s); renderControls(); renderExplore(); wake(); }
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
    ctx.clearRect(0, 0, g.w, g.h); D.draw(ctx, g, state.set, exam() && state.exam.step < 2);
    if (!exam()) updateReadouts();
  }
  const READ = { liquid: ['outVolume', 'outLiquid', 'outDensity'], solid: ['outVolume', 'outMass', 'outDensity'], ball: ['outMean', 'outBar', 'outPart'] };
  function updateReadouts() {
    const s = state.set, m = K.mass(s) - (s.empty || 0), V = s.kind === 'solid' ? K.room(s) : s.V, done = s.kind === 'ball' && s.phase === 'done', h = done ? K.mean(s.tops) : 0;
    const list = s.kind === 'ball' ? (done ? [h.toFixed(1) + ' cm', '± ' + K.half(s.tops).toFixed(1) + ' cm', (h / s.H).toFixed(2)] : ['–', '–', '–']) : [V.toFixed(1) + ' cm³', m.toFixed(1) + ' g', V ? (m / V).toFixed(2) + ' g/cm³' : '–'];
    dom.readouts.querySelectorAll('output').forEach((o, n) => { const q = tie(list[n]); if (o.textContent !== q) o.textContent = q; });
  }

  // ---------- controls under the bench ----------
  const UNITS = { bars: 'cm' };
  const choice = (big, small, on, f) => { const x = el('button', { className: 'bob-btn' + (on ? ' active' : ''), onclick: f }, el('b', { className: 'num', textContent: big }), small); x.setAttribute('aria-pressed', on); return x; };
  const row = (words, list) => dom.live.append(el('div', {}, el('span', { className: 'flow-label', textContent: words }), el('div', { className: 'bobs' }, ...list)));
  // Explore Mode: what can be slid on each bench: [field, name, lowest, highest, small step, large step]
  const SLIDES = { liquid: [['V', 'do.pour', 0, 100, 0.5, 5]], solid: [['l', 'do.l', 1, 7, 0.1, 1], ['b', 'do.b', 1, 7, 0.1, 1], ['h', 'do.h', 1, 5, 0.1, 1]], ball: [['H', 'do.bars', 40, 120, 5, 20]] };
  // A slider with a large and a small step to each side. The lab is drawn again without making the slider new, so that it can be dragged.
  function slider(id, words, low, high, by, big, get, set) {
    const i = el('input', { type: 'range', id, className: 'range', min: low, max: high, step: by, value: get() }), put = v => { set(K.clamp(Number((Math.round(v / by) * by).toFixed(3)), low, high)); i.value = get(); renderMotion(); wake(); };
    const step = q => el('button', { className: 'btn btn-small', textContent: (q > 0 ? '+' : '−') + Math.abs(q), ariaLabel: words + ' ' + (q > 0 ? '+' : '−') + Math.abs(q), onclick: () => put(get() + q) });
    i.oninput = () => put(Number(i.value)); dom.live.append(el('div', {}, el('label', { className: 'flow-label', htmlFor: id, textContent: words }), el('div', { className: 'slide' }, i, ...[-big, -by, by, big].map(step))));
  }
  function renderControls() {
    const s = state.set, id = exam() && state.exam.id, held = dom.live.contains(document.activeElement) && document.activeElement.id; dom.live.textContent = '';
    if (open() && id) { const at = state.exam.at == null ? prac().list[0] : state.exam.at; row(t('do.' + id), prac().list.map(v => choice(String(v), id === 'liquid' && !v ? t('empty') : UNITS[id] || '', at === v, () => { state.exam.at = v; E.choose(id, s, v, state.exam.h); paused = false; renderControls(); wake(); }))); }
    if (!exam()) SLIDES[s.kind].forEach(([q, words, low, high, by, big]) => slider('in-' + q, t(words), low, high, by, big, () => s[q], v => { if (s[q] === v) return; s[q] = v; E.reset(s); paused = false; }));
    show(dom.hint, open()); dom.hint.textContent = t('hint.' + (id || s.kind)); show(dom.real, open()); dom.real.textContent = t('real.' + s.kind);
    show(dom.entry, exam() && state.exam.step === 2); show(dom.readouts, !exam()); show(dom.btnRecord, !exam());
    if (held && document.getElementById(held)) document.getElementById(held).focus(); renderMotion();
  }
  function renderMotion() {   // the buttons that follow the ball, and the line with the tops of its bounces
    const s = state.set, ball = open() && s.kind === 'ball';
    show(dom.motion, ball); dom.btnGo.textContent = t('btnDrop'); dom.btnGo.disabled = s.phase === 'go'; dom.btnGo.classList.toggle('btn-primary', s.phase !== 'done');
    show(dom.btnPause, s.phase === 'go' && paused); dom.btnPause.textContent = t('btnGoOn');
    const say = ball && s.phase === 'done' ? t('saysTops', { list: ltr(s.tops.join(',\u00a0')) }) : ''; show(dom.tell, !!say); if (dom.tell.textContent !== say) dom.tell.textContent = say;
  }

  // ---------- tables shared by both modes ----------
  const TABLE = {   // what each row is about, and the worked-out columns. q: the place on the graph
    liquid: { more: [], work: () => [] },
    solid: { more: ['V (cm³)'], work: q => [q.x.toFixed(1)] },
    bars: { about: 'H (cm)', more: [], work: () => [] }
  };
  const read = p => p.names.map((n, i) => `${n} (${p.unit[i]})`);
  function table(id) {
    const T = TABLE[id], p = P[id];
    return { heads: [T.about, ...read(p), ...T.more].filter(Boolean).map(ltr), row: o => [...(T.about ? [String(o.x)] : []), ...o.r.map(String), ...T.work(p.point(o))] };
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
  // The graph of free work: what the readings are, and their names. A ball has a bar, d.
  const FREE = { liquid: { names: ['V (cm³)', 'm (g)'], size: [100, 100], digits: [1, 1] }, solid: { names: ['V (cm³)', 'm (g)'], size: [40, 60], digits: [1, 1] }, ball: { names: ['H (cm)', 'h (cm)'], size: [120, 60], digits: [0, 1] } };
  const taken = s => (s.kind === 'liquid' ? { x: s.V, y: K.mass(s) - s.empty } : s.kind === 'solid' ? { x: K.room(s), y: K.mass(s) } : { x: s.H, y: K.mean(s.tops), d: K.half(s.tops) });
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
    choose('selKind', 'propKind', E.KINDS.map(v => [v, t('kind.' + v)]), s.kind, v => change(q => { swap(q, { kind: v }); }));
    const [field, of] = { liquid: ['rho', K.LIQUID], solid: ['rho', K.SOLID], ball: ['k', K.BALL] }[s.kind];
    if (s.mat !== 'secret') choose('selMat', { liquid: 'propLiquid', solid: 'propSolid', ball: 'propBall' }[s.kind], Object.keys(of).map(v => [v, t('mat.' + v)]), s.mat, v => change(q => { q.mat = v; q[field] = of[v]; }));
    dom.readouts.replaceChildren(...READ[s.kind].map(q => el('div', {}, el('span', { textContent: t(q) }), el('output', {})))); if (!exam()) updateReadouts();
    const F = FREE[s.kind]; show(dom.panelLedger, !exam());
    const rows = state.ledger.filter(q => q.kind === s.kind); fillTable(dom.ledgerHead, dom.ledgerBody, F.names.concat(s.kind === 'ball' ? ['Δh (cm)'] : []).map(ltr), rows.map(q => [q.x.toFixed(F.digits[0]), q.y.toFixed(F.digits[1]), ...(q.d == null ? [] : [q.d.toFixed(1)])]), true);
  }
  function record() {
    const s = state.set, no = E.unready(s); if (no) { toast(t(no)); return; }
    state.ledger.push({ kind: s.kind, ...taken(s) }); renderExplore(); drawPlot(); toast(t('toastRecorded'));
  }

  // ---------- Practical Mode ----------
  const inputs = [dom.in0, dom.in1, dom.in2, dom.in3];
  function newExam(id, given) {
    const h = given || P[id].make(Math.random);
    state.exam = { id, run: Math.random(), h, step: 0, maxStep: 0, pred: null, checked: null, helped: false, passed: false, finished: false, at: null, rows: [], by: null, line: null, answers: {}, result: null };
    state.set = P[id].setup(h); paused = false;
    [...inputs, dom.inCheck, dom.inGuess].forEach(e => { e.value = ''; });
    document.querySelectorAll('input[name=pred]').forEach(r => { r.checked = false; });
  }
  const enough = () => !E.missing(state.exam.rows);
  // The furthest step open now. Taking readings back out closes the graph and the marking again.
  function setLimit() { const e = state.exam; e.maxStep = e.finished && enough() ? (onPaper() ? 4 : 3) : e.passed ? 2 : 1; }
  // The paper of the graph with bars: the student chooses its scale. The other graphs have theirs already.
  const onPaper = () => state.exam.id !== 'bars' || !E.paper(state.exam.rows, state.exam.by);
  const toTop = () => { if (window.innerWidth <= 1020) window.scrollTo(0, 0); };
  function goStep(n) {
    const e = state.exam;
    if (n > e.maxStep) return;
    if (e.step === 2 && n !== 2 && state.set.phase === 'go') E.reset(state.set);
    e.step = n;
    if (n >= 3 && !e.line && onPaper()) e.line = startLine();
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
  function pickScale(v) { const e = state.exam; e.by = v; e.line = onPaper() ? startLine() : null; e.result = null; setLimit(); renderExam(); drawPlot(); }
  function toCalc() { if (!onPaper()) { toast(t(E.paper(state.exam.rows, state.exam.by))); return; } goStep(4); }
  function undo() { const e = state.exam; e.rows.pop(); e.line = null; e.result = null; setLimit(); everything(); }
  function toPlot() {
    const no = E.missing(state.exam.rows);
    if (no) { toast(t(no)); return; }
    state.exam.finished = true; setLimit(); goStep(3);
  }

  // ---------- graph ----------
  function graph() {
    if (exam()) { const e = state.exam, by = e.id === 'bars' && e.by, a = E.axes(e.id, e.rows, by || 10); return { pts: e.id === 'bars' && (!by || e.step < 3) ? [] : E.points(e.id, e.rows), a, bare: e.id === 'bars' && !by }; }
    const F = FREE[kind()], all = state.ledger.filter(q => q.kind === kind());
    return { pts: all, a: { x0: 0, x: Math.max(F.size[0], ...all.map(q => q.x * 1.05)), y0: 0, y: Math.max(F.size[1], ...all.map(q => (q.y + (q.d || 0)) * 1.1)), xl: F.names[0], yl: F.names[1] } };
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
    const { pts, a, bare } = graph(), b = plotBox(a), { pad } = b, right = pad.l + b.w, foot = pad.t + b.h;
    c.fillStyle = '#fbfefd'; c.fillRect(pad.l, pad.t, b.w, b.h);
    const sx = a.sx || pitch(a.x - a.x0), sy = a.sy || pitch(a.y - a.y0), each = (lo, hi, s, f) => { for (let q = Math.ceil(lo / s - 1e-6); q * s <= hi + s * 1e-6; q++) f(Number((q * s).toPrecision(8))); };
    const grid = (dx, dy, color) => { c.strokeStyle = color; c.lineWidth = 1; c.beginPath(); each(a.x0, a.x, dx, v => { const x = Math.round(b.X(v)) + 0.5; c.moveTo(x, pad.t); c.lineTo(x, foot); }); each(a.y0, a.y, dy, v => { const y = Math.round(b.Y(v)) + 0.5; c.moveTo(pad.l, y); c.lineTo(right, y); }); c.stroke(); };
    grid(sx / 5, sy / 5, 'rgba(13,92,107,.09)');
    grid(sx, sy, 'rgba(13,92,107,.26)');
    each(a.x0, a.x, sx, v => D.text(c, minus(sig(v, 4)), b.X(v), foot + 14, 13, '#46606a')); if (!bare) each(a.y0, a.y, sy, v => D.text(c, minus(sig(v)), pad.l - 6, b.Y(v), 13, '#46606a', 'right'));
    D.text(c, a.xl, right, H - 14, 14, '#10282f', 'right');
    c.save(); c.translate(11, pad.t + b.h / 2); c.rotate(-Math.PI / 2); D.text(c, a.yl, 0, 0, 14, '#10282f'); c.restore();
    D.line(c, [[pad.l, pad.t], [pad.l, foot], [right, foot]], '#10282f', 1.6);
    c.save(); c.beginPath(); c.rect(pad.l - 7, pad.t - 7, b.w + 14, b.h + 14); c.clip();
    pts.filter(q => q.d).forEach(q => { const x = b.X(q.x), y0 = b.Y(q.y - q.d), y1 = b.Y(q.y + q.d); D.line(c, [[x, y0], [x, y1]], TEAL, 2, 'butt'); [y0, y1].forEach(y => D.line(c, [[x - 6, y], [x + 6, y]], TEAL, 2, 'butt')); });
    pts.forEach(q => { D.disc(c, b.X(q.x), b.Y(q.y), 5.6, '#fff'); D.disc(c, b.X(q.x), b.Y(q.y), 4.2, TEAL); });
    const words = exam() ? '' : t('plot.free.' + kind()); if (dom.plotLegend.textContent !== words) dom.plotLegend.textContent = words;
    const e = state.exam, q = exam() && e.step >= 3 && e.line;
    if (q) {
      const L = E.drawn(e.id, q), across = (m, c0) => D.line(c, [[b.X(a.x0), b.Y(c0 + m * a.x0)], [b.X(a.x), b.Y(c0 + m * a.x)]], PINK, 2); if (e.id === 'bars') { across(L.steep, 0); across(L.flat, 0); } else across(L.m, L.c);
      if (e.step === 3) q.forEach(r => { const x = b.X(r.x), y = b.Y(r.y); D.disc(c, x, y, 12, PINK + '33'); c.lineWidth = 3.4; c.strokeStyle = PINK; c.beginPath(); c.arc(x, y, 7.5, 0, 7); c.stroke(); });
    }
    c.restore();
  }
  // The rings move the line. With one ring, its other end stays at zero.
  let grip = null, chosen = 0;
  const activeLine = () => exam() && state.exam.step === 3 && state.exam.line;
  function moveLine(n, x, y) {
    const q = activeLine(), { a } = box(), w = a.x - a.x0, gap = w * 0.15; x = clamp(x, a.x0 + w * 0.02, a.x); y = clamp(y, a.y0, a.y);
    if (prac().rings === 2) x = n ? Math.max(x, q[0].x + gap) : Math.min(x, q[1].x - gap);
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
    const e = state.exam, [p, q] = { liquid: [1, 1], solid: [1, 1], bars: [2, 2] }[e.id], pair = r => ltr('(' + r.x.toFixed(p) + ',\u00a0' + r.y.toFixed(q) + ')'), w = e.line;
    dom.lineInfo.style.setProperty('--more', e.id === 'bars' ? 2 : 0);   // room for the longest text (shared/lab.css)
    show(dom.lineInfo, !!w); dom.lineInfo.textContent = !w ? '' : t(e.id === 'bars' ? 'linesPoints' : 'linePoints', { a: w.length > 1 ? pair(w[0]) : ltr('(0,\u00a00)'), b: pair(w[w.length - 1]) });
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
    dom.schematic.innerHTML = D.schematic(p.cfg, E.setupValue(e.id, e.h), e.h);
    dom.cfgText.textContent = t('cfg.' + e.id, vars()); dom.btnAuto.textContent = t(e.id === 'bars' ? 'btnWork' : 'btnReadIt');
    dom.labCheck.textContent = t('lbl.' + e.id); dom.inCheck.disabled = e.passed;
    renderCheck();

    // 3 Measure
    dom.measText.textContent = t('meas.' + e.id, vars());
    fillTable(dom.examHead, dom.examBody, T.heads, e.rows.map(T.row));
    [0, 1, 2, 3].forEach(i => { show(dom['box' + i], i < p.names.length); dom['lab' + i].textContent = ltr(read(p)[i] || ''); }); dom.entry.style.setProperty('--n', Math.min(p.names.length, 2));
    dom.btnUndo.disabled = !e.rows.length;
    const left = p.need - e.rows.length, ok = left <= 0;
    dom.needNote.textContent = ok ? t(p.list.every(v => e.rows.some(o => o.x === v)) ? 'needAll' : 'needDone') : t('needMore', { n: left });
    dom.needNote.className = 'note' + (ok ? ' ok' : '');
    // 4 Plot, 5 Calculate
    dom.plotText.textContent = t('plot.' + e.id, vars()); renderLineInfo(); show(dom.scaleBox, e.id === 'bars');
    if (e.id === 'bars') { const no = E.paper(e.rows, e.by); dom.scales.replaceChildren(...E.SCALES.map(v => choice(String(v), 'cm', e.by === v, () => pickScale(v)))); dom.scaleMsg.textContent = no && no !== 'chkScaleNone' ? t(no) : ''; }
    dom.plotCanvas.tabIndex = e.step === 3 ? 0 : -1;
    dom.calcText.textContent = t('calc.' + e.id, vars());
    dom.answers.textContent = '';
    p.answers(e.h, e.rows).forEach(a => {
      const id = 'ans-' + a.id, inp = a.list ? el('select', { id, className: 'input-ctrl' }, new Option(t('choose'), ''), ...a.list.map(v => new Option(t('fits.' + v), v))) : el('input', { type: 'number', id, className: 'input-ctrl', step: 'any', min: 0, inputMode: 'decimal' });
      inp.value = e.answers[a.id] == null ? '' : e.answers[a.id]; inp.oninput = () => { e.answers[a.id] = inp.value; };
      dom.answers.append(el('div', { className: 'field' }, el('label', { className: 'field-label', htmlFor: id, textContent: titled(a) }), inp));
    });
    show(dom.examFeedback, !!e.result); show(dom.afterSubmit, !!e.result);
    if (e.result) renderFeedback();
    showSheet(e.result ? e.id : null); showTest();
  }

  // ---------- marking ----------
  // z: the claim about the ball;  n: how many cm one large square is
  const vars = () => { const e = state.exam; return { z: e.id === 'bars' ? E.claim(e.h).toFixed(2) : '', n: String(e.by || '') }; };
  const titled = a => t('ans.' + a.id, vars());
  function submit() {
    const e = state.exam, list = prac().answers(e.h, e.rows);
    if (list.some(a => (a.list ? !e.answers[a.id] : !(parseFloat(e.answers[a.id]) > 0)))) { toast(t('toastAnswers')); return; }
    e.result = {}; list.forEach(a => { e.result[a.id] = a.list ? e.answers[a.id] : parseFloat(e.answers[a.id]); });
    renderExam();
  }
  const withUnit = (x, a) => (a.list ? t('fits.' + x) : tie((x.toFixed(a.digits) + ' ' + a.unit).trim()));
  function analyse() {
    const e = state.exam, p = prac(), N = [], line = E.drawn(e.id, e.line), best = E.best(e.id, e.rows), val = (i, x) => ltr(p.names[i] + ' = ' + x + ' ' + p.unit[i]), bars = e.id === 'bars';
    const mark = E.mark(e.id, e.h, e.rows, e.line, e.result, graph().a), rows = p.answers(e.h, e.rows).map((a, i) => ({ a, got: e.result[a.id], err: mark.errors[i] }));
    mark.wide.forEach(n => N.push(t('fbWide', { r: n + 1, a: val(1, e.rows[n].truth[1].toFixed(1)), b: val(1, e.rows[n].r[1]) })));
    mark.swap.forEach(([n, i, j]) => N.push(t('fbSwap', { r: n + 1, a: ltr(p.names[i]), b: ltr(p.names[j]) })));
    mark.wrote.forEach(([n, i]) => N.push(t('fbWrote', { r: n + 1, a: val(i, e.rows[n].truth[i].toFixed(p.digits[i])), b: val(i, e.rows[n].r[i]) })));
    if (mark.missed.length) N.push(t('fbMiss', { list: [...new Set(mark.missed.map(q => q[1]))].sort((x, y) => x - y).map(x => ltr(x + ' cm')).join(', ') }));
    rows.filter(q => !q.a.list).forEach(({ a }) => {
      const own = a.from(line), top = a.from(best), q = bars ? ltr(a.id === 'k' ? 'k' : 'Δk') : titled(a);
      if (top > 0 && (bars || own > 0)) N.push(t(bars ? 'fbLines' : 'fbLine', { q, a: ltr(withUnit(own, a)), b: ltr(withUnit(top, a)) })); else if (!N.includes(t(bars ? 'fbNoLine' : 'fbSlope'))) N.push(t(bars ? 'fbNoLine' : 'fbSlope'));
      if (a.id === 'k' && mark.single) N.push(t('fbOne', { a: ltr(String(e.result.k)), b: ltr(withUnit(own, a)) }));
      if (own > 0 && mark.math.includes(a.id)) N.push(t('fbMath', { q, m: ltr(withUnit(own, a)) }));
    });
    if (mark.off && !N.includes(t('fbSlope'))) N.push(t('fbLineOff'));
    if (mark.gap) N.push(t('fbGap'));
    if (mark.bias) N.push(t('fbBias', { a: ltr(Math.max(0.1, Math.abs(mark.bias)).toFixed(1) + ' cm') }));
    if (mark.choice) N.push(t('fbFits', vars()));
    N.push(t('fact.' + e.id, vars())); N.push(t(e.pred.pick === p.right ? 'fbPredYes' : 'fbPredNo', { a: '“' + t('q.' + e.id + '.' + p.right) + '”' }));
    const guess = p.guess(e.h), said = x => ltr((x + ' ' + p.said).trim());
    N.push(Math.abs(e.pred.guess / guess - 1) <= 0.02 ? t('fbPredYes', { a: said(sig(guess, 3)) }) : t('fbGuess', { a: said(sig(e.pred.guess, 4)), b: said(sig(guess, 3)) }));
    if (e.helped) N.push(t('fbHelped'));
    return { rows, notes: N, level: mark.level };
  }
  const errOf = err => (err == null ? '–' : err >= 0 ? '+' : '−') + Math.abs(err).toFixed(1) + '%';
  function renderFeedback() {
    const r = analyse(), box = dom.examFeedback, good = r.level === 'good';
    box.className = 'feedback-box ' + { good: 'pass', fair: 'warn', poor: 'fail' }[r.level];
    box.textContent = '';
    r.rows.forEach(({ a, got, err }) => {
      const g = el('div', { className: 'feedback-grid' });
      [[t(a.best || a.list ? 'fbBest' : 'fbTrue'), withUnit(a.value, a)], [t('fbCalc'), withUnit(got, a)], ...(a.list ? [] : [[t('fbErr'), errOf(err)]])].forEach(([n, v]) => g.append(el('div', {}, el('div', { textContent: n }), el('strong', { className: a.list ? '' : 'num', textContent: v }))));
      if (r.rows.length > 1) box.append(el('div', { className: 'which', textContent: titled(a) }));
      box.append(g);
    });
    if (good) box.append(el('div', { textContent: t('fbGood', { n: Math.max(prac().tol[0][0], Math.ceil(Math.abs(r.rows[0].err))) }) }));
    box.append(el('ul', {}, ...r.notes.map(n => el('li', { textContent: n }))));
  }
  // The finished practical for the printed sheet (shared/sheet.js)
  const said = (a, x) => (a.list ? withUnit(x, a) : ltr(withUnit(x, a))), sure = a => t(a.best || a.list ? 'fbBest' : 'fbTrue');
  function sheetData() {
    const e = state.exam, T = table(e.id);
    return {
      id: e.id, title: t('p.' + e.id), aim: t('aim.' + e.id, vars()),
      tables: [{ heads: ['#', ...T.heads], rows: e.rows.map((o, i) => [i + 1, ...T.row(o, i)]) }],
      graphs: [dom.plotCanvas.toDataURL()], notes: e.id === 'bars' ? [t('fiveEach')] : [], calc: [dom.lineInfo.textContent, dom.calcText.textContent],
      results: analyse().rows.map(({ a, got, err }) => [[titled(a), said(a, got)], [sure(a), said(a, a.value)], ...(a.list ? [] : [[t('fbErr'), ltr(err.toFixed(1) + '%')]])])
    };
  }
  function labSheet() {
    const e = state.exam, r = analyse(), T = table(e.id), out = [t('p.' + e.id), t('aim.' + e.id, vars()), '', T.heads.join('\t')];
    e.rows.forEach((o, i) => out.push(T.row(o, i).join('\t')));
    out.push('', dom.calcText.textContent);
    r.rows.forEach(({ a, got, err }) => out.push(titled(a) + ': ' + iso(said(a, got)), sure(a) + ': ' + iso(said(a, a.value)), ...(a.list ? [] : [t('fbErr') + ': ' + iso(err.toFixed(1) + '%')])));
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
    if (ex) { if (!state.exam || practical) newExam(practical || 'liquid'); else state.set = state.exam.set; } else state.set = state.exploreSet;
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
    dom.btnToCalc.addEventListener('click', toCalc); dom.btnSubmit.addEventListener('click', submit);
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
    name: 'density', v: 1, link: wanted, explore: !!link && link[1] === 'try',
    pack: () => state.exam && { exam: Object.assign({}, state.exam, { set: exam() ? state.set : state.exam.set }) },
    open(work, on) { if (!P[work.exam.id]) throw new Error('unknown practical'); state.exam = work.exam; paused = true; if (on) setMode('exam'); else renderExam(); },
    again() { newExam(state.exam.id); everything(); toast(t('toastNew')); }
  });
  if (wanted && !opened) setMode('exam', wanted);

  // ---------- Discover: puzzles for ages 9 to 14, on the same bench ----------
  function openBench(s) { state.set = state.exploreSet = E.bench(s); paused = state.set.phase === 'go'; renderControls(); renderExplore(); drawPlot(); wake(); }
  const wait = () => { const no = E.unready(state.set); return no === 'toastRun' ? 'd.run' : no; }, near = (a, b) => Math.abs(a - b) < 0.051;
  const TWICE = { l: 3, b: 3, h: 2 };
  const PUZZLES = [
    { id: 'top', mix: [0.79, 1, 1.15], hide: '#readouts, #panelParts', set: rho => openBench({ kind: 'liquid', rho, mat: 'secret', empty: 80, V: 0 }), tested: () => state.set.V >= 20 },
    { id: 'same', hide: '#readouts', set: () => openBench({ kind: 'liquid', empty: 80, V: 46 }), check: () => { const s = state.set, m = K.mass(s) - s.empty; return s.mat !== 'oil' ? 'd.same.oil' : near(m, 46) ? null : m < 46 ? 'd.same.less' : 'd.same.more'; } },
    { id: 'twice', hide: '#readouts, #panelParts', set: () => openBench({ kind: 'solid', ...TWICE }), check: () => { const s = state.set, n = Object.keys(TWICE).filter(q => s[q] !== TWICE[q]).length, m = K.mass(s), aim = 97.2; return !n ? 'd.twice.none' : n > 1 ? 'd.twice.one' : near(m, aim) ? null : m < aim ? 'd.twice.less' : 'd.twice.more'; } },
    { id: 'bounce', mix: [0.7, 0.6, 0.5], hide: '#readouts, #panelParts', set: k => openBench({ kind: 'ball', k, mat: 'secret' }), tested: () => state.set.phase === 'done' }
  ];
  window.OfflineDiscover.start({
    name: 'density', t, puzzles: PUZZLES, hide: '#hint, #real, #panelPlot, #panelLedger, #btnRecord, #selKindBox',
    explore: () => { if (exam()) setMode('explore'); }, pack: () => state.set, open: openBench
  });
  new ResizeObserver(resize).observe(dom.bench);
  new ResizeObserver(() => drawPlot()).observe(dom.panelPlot);
  if (document.fonts && document.fonts.load) document.fonts.load('600 14px "OL Barlow"').then(resize, () => {});
  window.density = { state, K, E };   // for the browser checks
})();
