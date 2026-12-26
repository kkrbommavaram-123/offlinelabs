/* Mirrors, blocks and lenses: nine benches, the graph and Practical Mode. It follows magnets-lab/src/app.js.
   Physics comes from MirrorKernel, set-ups and marking from MirrorPracticals, pictures from MirrorDraw.
   All text comes from the JSON block with id "i18n". */
(function () {
  const K = window.MirrorKernel, E = window.MirrorPracticals, D = window.MirrorDraw;
  const STR = window.OfflinePack.unpack(JSON.parse(document.getElementById('i18n').textContent));
  const I18N = window.OfflineI18n, P = E.PRACTICALS;
  const dom = {};
  document.querySelectorAll('[id]').forEach(e => { dom[e.id] = e; });

  const state = { lang: I18N.saved(STR), mode: 'explore', set: null, exploreSet: null, exam: null, ledger: [] };

  // ---------- text ----------
  const t = (key, vars) => I18N.text(STR, state.lang, key, vars).replace(/(\d) (?=(?:cm|mm|nm|m|D|%)(?![A-Za-z]))/g, '$1\u00a0')   // a number stays on one line with its unit
    .replace(/ ([=+−×÷]) /g, '\u00a0$1 ')   // a line never starts with a sign
    .replace(/\u2066[^\u2066\u2069]{1,28}\u2069/g, f => f.replace(/ /g, '\u00a0'));   // and so does a formula inside Arabic: broken in two, it reads in the wrong order
  const showSheet = window.OfflineSheet.start({ t: (key, vars) => t(key, vars), data: () => sheetData() });
  const showTest = window.OfflineTest.start({   // a teacher's test (shared/testmode.js)
    name: 'mirrors', practicals: /*@UNKNOWNS@*/, t: (key, vars) => t(key, vars), exam: () => state.exam, data: () => sheetData(), notes: () => analyse().notes,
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

  // ---------- working the bench ----------
  const focus = () => K.FOCUS[kind()], spot = () => state.set.eye || 'one';
  function change(f) { f(state.set); look.sway = SWAY; renderControls(); renderExplore(); drawPlot(); wake(); }
  // The part goes to the sharp place by itself. Only in free work.
  function settle() { E.settle(state.set); change(() => {}); }

  // ---------- painting ----------
  let scene = D.TALL, k = 1, dpr = 1, asked = false, last = 0, roomFor = null;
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
  // The head moves from side to side for a moment after each change, and then stays at one side: that shows parallax
  const SWAY = 2.4, look = { sway: 0, side: 1, free: true };
  function tick(now) {
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now;
    look.sway = calm ? 0 : Math.max(0, look.sway - dt); look.side = Math.cos((SWAY - look.sway) * Math.PI * 2 / 1.2);
    paint(); if (look.sway > 0) requestAnimationFrame(tick); else asked = false;
  }
  function paint() {
    const g = scene;
    if (roomFor !== g) { roomFor = g; D.room(bgCtx, g); }
    look.free = !exam() && !document.body.classList.contains('discover'); ctx.clearRect(0, 0, g.w, g.h); D.draw(ctx, g, exam() && state.exam.step < 2 ? E.scene(state.exam.id, state.exam.h) : state.set, look);
    if (!exam()) updateReadouts();
  }
  const READ = { plane: ['outIn', 'outOut', 'outImage'], half: ['outBent', 'outCrit', 'outBack'], depth: ['outDeep', 'outSeems'], convex: ['outBehind', 'outGap'], concave: ['outFar'], liquid: ['outAlone', 'outWith'], pool: ['outAlone', 'outWith'], pair: ['outBoth', 'outPower'], slit: ['outWide'] };
  function updateReadouts() {
    const s = state.set, far = (v, n = 1) => (v > 0 && v < 1000 ? v.toFixed(n) + ' cm' : '–');
    const v = {
      plane: () => [K.meets(s).toFixed(0) + '°', K.meets(s).toFixed(0) + '°', s.d.toFixed(1) + ' cm'], half: () => { const r = K.leaves(s); return [r == null ? '–' : r.toFixed(0) + '°', K.critical(s.n).toFixed(1) + '°', (100 * K.mirrored(s.i, s.n)).toFixed(0) + '%']; },
      depth: () => [K.deep(s).toFixed(2) + ' cm', (K.deep(s) / s.n).toFixed(2) + ' cm'], convex: () => [far(K.behind(s)), far(K.behind(s) - s.R)], concave: () => [far(K.pushed(s))], liquid: () => ['dry', 'wet'].map(e => far(K.target(s, e))), pool: () => ['dry', 'wet'].map(e => far(K.target(s, e))),
      pair: () => { const f = K.join(s.f, s.g); return [Math.abs(f) < 1000 ? minus(f.toFixed(1)) + ' cm' : '–', minus((100 / f).toFixed(2)) + ' D']; }, slit: () => [(2 * K.spreads(s)).toFixed(1) + ' mm']
    }[s.kind]();
    dom.readouts.querySelectorAll('output').forEach((o, n) => { const q = tie(v[n] == null ? '' : v[n]); if (o.textContent !== q) o.textContent = q; });
  }

  // ---------- controls under the bench ----------
  const label = (id, v) => ({ plane: [v, 'cm'], half: [v + '°', ''], depth: [v, ''], convex: [v, 'cm'], concave: [v, 'cm'], liquid: [v, 'cm'], pool: [v, ''], pair: [(v > 0 ? '+' : '−') + Math.abs(v), 'cm'], slit: [v, 'mm'] }[id]);
  const choice = (big, small, on, f) => { const x = el('button', { className: 'bob-btn' + (on ? ' active' : ''), onclick: f }, big === '' ? null : el('b', { className: 'num', textContent: big }), small); x.setAttribute('aria-pressed', on); return x; };
  const row = (key, list) => dom.live.append(el('div', {}, el('span', { className: 'flow-label', textContent: t(key) }), el('div', { className: 'bobs' }, ...list)));
  // A slider with a large and a small step to each side. The lab is drawn again without making the slider new, so that it can be dragged.
  function slider(id, words, low, high, by, big, get, set) {
    const i = el('input', { type: 'range', id, className: 'range', min: low, max: high, step: by, value: get() }), put = v => { set(K.clamp(Number((Math.round(v / by) * by).toFixed(3)), low, high)); i.value = get(); look.sway = SWAY; renderTell(); wake(); };
    const step = q => el('button', { className: 'btn btn-small', textContent: (q > 0 ? '+' : '−') + Math.abs(q), ariaLabel: words + ' ' + (q > 0 ? '+' : '−') + Math.abs(q), onclick: () => put(get() + q) });
    i.oninput = () => put(Number(i.value)); dom.live.append(el('div', {}, el('label', { className: 'flow-label', htmlFor: id, textContent: words }), el('div', { className: 'slide' }, i, ...[-big, -by, by, big].map(step))));
  }
  const seen = (kind, e) => t('see.' + (['liquid', 'pool'].includes(kind) ? kind + '.' : '') + e);
  function renderControls() {
    const s = state.set, id = exam() && state.exam.id, held = dom.live.contains(document.activeElement) && document.activeElement.id; dom.live.textContent = '';
    if (open() && id) row('do.' + id, prac().list.map(v => { const [big, small] = label(id, v); return choice(String(big), small, s[prac().field] === v, () => change(q => { q[prac().field] = v; if (prac().put) prac().put(q, v, state.exam.h); })); }));
    if (open() && K.EYES[s.kind]) row('eye.' + s.kind, K.EYES[s.kind].map(e => choice('', seen(s.kind, e), s.eye === e, () => change(q => { q.eye = e; }))));
    if (open() && focus()) { const [low, high, by] = focus(); slider('inPlace', t('focus.' + s.kind), low, high, by, by * 10, () => s.at[spot()], v => { s.at[spot()] = v; }); }
    if (!exam() && s.kind === 'plane') slider('inX', t('propX'), 0.5, 10, 0.5, 1, () => s.x, v => { s.x = v; });
    if (!exam() && s.kind === 'half') slider('inTurn', t('propI'), 0, 80, 1, 5, () => s.i, v => { s.i = v; });
    show(dom.hint, open()); dom.hint.textContent = t('hint.' + s.kind); show(dom.real, open()); dom.real.textContent = t('real.' + s.kind);
    show(dom.entry, exam() && state.exam.step === 2); show(dom.readouts, !exam()); show(dom.btnRecord, !exam()); show(dom.motion, !exam() && !!focus());
    if (held && dom[held] == null && document.getElementById(held)) document.getElementById(held).focus(); renderTell();
  }
  // In words, for everybody who cannot see the image well
  function renderTell() {
    const s = state.set, pins = ['liquid', 'pool'].includes(s.kind) || s.kind === 'convex', on = open() && (!!focus() || s.kind === 'half'); show(dom.tell, on); if (!on) return;
    const ok = focus() && K.sharp(s), key = s.kind === 'half' ? (K.leaves(s) == null ? 'isTrapped' : 'isLeaving') : pins ? (ok ? 'isStill' : 'isMoving') : ok ? 'isSharp' : 'isBlurred';
    const words = t(key); if (dom.tell.textContent !== words) dom.tell.textContent = words; dom.tell.classList.toggle('ok', !!ok);
  }

  // ---------- tables shared by both modes ----------
  const TABLE = {   // what each row is about, the names of the values read, the worked-out columns. q: the place on the graph; h: the hidden values
    plane: { about: 'x (cm)', read: ['colIn', 'colOut'], short: ['i (°)', 'r (°)'], more: ['tan r'], work: q => [q.x.toFixed(2)] },
    half: { about: 'i (°)', read: ['colShows'], short: ['p (°)'], more: ['r (°)', 'sin i', 'sin r'], work: (q, o, h) => [sig(o.r[0] - h.zero), q.x.toFixed(3), q.y.toFixed(3)] },
    depth: { about: 'colPlates', read: ['colCross', 'colDust'], short: ['s₂ (cm)', 's₃ (cm)'], more: ['d (cm)', 'dₐ (cm)'], work: q => [q.y.toFixed(2), q.x.toFixed(2)] },
    convex: { about: 'u (cm)', read: ['colMirror', 'colPin'], short: ['P (cm)', 'C (cm)'], more: ['R (cm)'], work: q => [q.y.toFixed(1)] },
    concave: { about: 'u (cm)', read: ['colScreen'], short: ['S (cm)'], more: ['v (cm)', 'v − u', 'u × v'], work: (q, o) => [(q.x + o.x).toFixed(1), q.x.toFixed(1), q.y.toFixed(0)] },
    liquid: { about: 'R (cm)', read: ['colDry', 'colWet'], short: ['h₁ (cm)', 'h₂ (cm)'], more: ['1/R', '1/f₁ − 1/F'], work: q => [q.x.toFixed(4), q.y.toFixed(4)] },
    pool: { about: 'colNumber', read: ['colDry', 'colWet'], short: ['h₁ (cm)', 'h₂ (cm)'], more: ['h₁ − d', 'h₂ − d'], work: q => [q.y.toFixed(1), q.x.toFixed(1)] },
    pair: { about: 'f (cm)', read: ['colScreen'], short: ['S (cm)'], more: ['F (cm)', 'Pₓ (D)'], work: (q, o, h) => [(o.r[0] - h.zero).toFixed(1), q.y.toFixed(2)] },
    slit: { about: 'a (mm)', read: ['colLeft', 'colRight'], short: ['x₁ (mm)', 'x₂ (mm)'], more: ['w (mm)', '1/a (mm⁻¹)'], work: q => [sig(q.y), q.x.toFixed(2)] }
  };
  function table(id) {
    const T = TABLE[id], p = P[id], name = k => (/^col/.test(k) ? t(k) : ltr(k));
    return { read: T.read.map(k => t(k)), heads: [T.about, ...T.short, ...(T.more || [])].map(name), row: (o, i) => [minus(o.x), ...o.r.map(String), ...T.work(p.point(o, state.exam.h, i), o, state.exam.h).map(minus)] };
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
  // The graph of free work: what goes along, what goes up, and the names of both
  const FREE = {
    plane: { x: s => K.meets(s), y: s => K.meets(s), names: ['i (°)', 'r (°)'], size: [90, 90], digits: [0, 0] }, half: { x: s => s.i, y: s => K.leaves(s), names: ['i (°)', 'r (°)'], size: [60, 90], digits: [0, 0] }, depth: { x: s => K.deep(s), y: s => K.deep(s) / s.n, names: ['d (cm)', 'dₐ (cm)'], size: [6, 5], digits: [2, 2] },
    convex: { x: s => K.behind(s), y: s => K.behind(s) - s.R, names: ['LC (cm)', 'LP (cm)'], size: [80, 80], digits: [1, 1] }, concave: { x: s => s.u, y: s => K.pushed(s), names: ['u (cm)', 'v (cm)'], size: [14, 50], digits: [0, 1] }, liquid: { x: s => K.target(s, 'dry'), y: s => K.target(s, 'wet'), names: ['f₁ (cm)', 'F (cm)'], size: [25, 45], digits: [1, 1] },
    pool: { x: s => K.target(s, 'dry'), y: s => K.target(s, 'wet'), names: ['h₁ (cm)', 'h₂ (cm)'], size: [40, 40], digits: [1, 1] }, pair: { x: s => 100 / s.f + 100 / s.g, y: s => 100 / K.join(s.f, s.g), names: ['P₁ + P₂ (D)', 'P (D)'], size: [22, 22], digits: [2, 2] }, slit: { x: s => s.a, y: s => 2 * K.spreads(s), names: ['a (mm)', 'w (mm)'], size: [0.35, 60], digits: [2, 1] }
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
    const numbers = (id, key, list, unit, field) => choose(id, key, list.map(v => [v, v + (unit && ' ') + unit]), s[field], v => change(q => { q[field] = Number(v); }));
    choose('selKind', 'propKind', E.KINDS.map(v => [v, t('kind.' + v)]), s.kind, v => change(q => { Object.keys(q).forEach(k => delete q[k]); Object.assign(q, E.bench({ kind: v })); E.settle(q); }));
    const lens = v => [v, (v > 0 ? '+' : '−') + Math.abs(v) + ' cm'], stuff = (key, pre, N) => choose('selStuff', key, Object.keys(N).map(v => [N[v], t(pre + v)]), s.n, v => change(q => { q.n = Number(v); }));
    if (s.kind === 'plane') numbers('selD', 'propD', [3, 5, 7], 'cm', 'd');
    if (s.kind === 'half' || s.kind === 'depth') stuff('propBlock', 'mat.', K.MATERIAL);
    if (s.kind === 'depth') { numbers('selPlates', 'propPlates', [1, 2, 3, 4, 5], '', 'k'); numbers('selThick', 'propPlate', [0.5, 1, 1.5], 'cm', 't'); }
    if (s.kind === 'convex') { numbers('selU', 'propU', P.convex.list, 'cm', 'u'); choose('selF', 'propF', [8, 12, 16].map(v => [2 * v, v + ' cm']), s.R, v => change(q => { q.R = Number(v); })); }
    if (s.kind === 'concave') { numbers('selU', 'propSpot', [4, 6, 8, 10, 12], 'cm', 'u'); choose('selF', 'propF', [15, 20, 30].map(v => [v, '−' + v + ' cm']), s.f, v => change(q => { q.f = Number(v); })); }
    if (s.kind === 'liquid') { numbers('selR', 'propR', P.liquid.list, 'cm', 'R'); stuff('propLiquid', 'liq.', K.LIQUIDS); }
    if (s.kind === 'pool') { numbers('selR', 'propR', [20, 24, 28, 32, 36], 'cm', 'R'); stuff('propLiquid', 'liq.', K.LIQUIDS); }
    if (s.kind === 'pair') ['f', 'g'].forEach((q, n) => { choose('selLens' + n, 'propLens', E.LENSES.map(lens), s[q], v => change(o => { o[q] = Number(v); })); dom.partProps.lastChild.firstChild.textContent += ' ' + (n + 1); });
    if (s.kind === 'slit') { numbers('selSlit', 'propSlit', [0.05, ...P.slit.list], 'mm', 'a'); choose('selColour', 'propColour', [450, 532, 633].map(v => [v, t('col.' + v)]), s.nm, v => change(q => { q.nm = Number(v); })); numbers('selFar', 'propFar', [1, 1.5, 2], 'm', 'D'); }
    dom.readouts.replaceChildren(...READ[s.kind].map(q => el('div', {}, el('span', { textContent: t(q) }), el('output', {})))); if (!exam()) updateReadouts();
    const F = FREE[s.kind]; show(dom.panelLedger, !exam());
    const rows = state.ledger.filter(q => q.kind === s.kind); fillTable(dom.ledgerHead, dom.ledgerBody, F.names.map(ltr), rows.map(q => [minus(q.x.toFixed(F.digits[0])), minus(q.y.toFixed(F.digits[1]))]), true);
  }
  function record() {
    const s = state.set, F = FREE[s.kind], no = E.unready(s); if (no) { toast(t(no)); return; }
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
  const enough = () => !E.missing(state.exam.rows);
  // The furthest step open now. Taking readings back out closes the graph and the marking again.
  function setLimit() { const e = state.exam; e.maxStep = e.finished && enough() ? 4 : e.passed ? 2 : 1; }
  const toTop = () => { if (window.innerWidth <= 1020) window.scrollTo(0, 0); };
  function goStep(n) {
    const e = state.exam;
    if (n > e.maxStep) return;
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
    const r = [dom.in0, dom.in1].slice(0, TABLE[e.id].read.length).map(i => parseFloat(i.value)), x = s[prac().field];
    if (!r.every(v => v > 0)) { toast(t('toastNeed')); return; }
    if (e.rows.some(q => q.x === x)) { toast(t('toastSame')); return; }
    const o = E.row(e.id, s, r); if (!E.possible(e.id, o, e.h)) { toast(t('toastOdd')); return; }
    dom.in0.value = dom.in1.value = ''; e.rows.push(o); e.line = null; e.result = null; setLimit();
    everything(); toast(t('toastRow', { n: e.rows.length }));
  }
  function undo() { const e = state.exam; e.rows.pop(); e.line = null; e.result = null; setLimit(); everything(); }
  function toPlot() {
    const no = E.missing(state.exam.rows);
    if (no) { toast(t(no)); return; }
    state.exam.finished = true; setLimit(); goStep(3);
  }

  // ---------- graph ----------
  const flat = () => prac().graph === 'level';
  function graph() {
    if (exam()) { const e = state.exam; return { pts: E.points(e.id, e.rows, e.h), a: E.axes(e.id, e.rows, e.h) }; }
    const F = FREE[kind()], all = state.ledger.filter(q => q.kind === kind());
    return { pts: all, a: { x0: 0, x: Math.max(F.size[0], ...all.map(q => q.x * 1.1)), y0: 0, y: Math.max(F.size[1], ...all.map(q => q.y * 1.1)), xl: F.names[0], yl: F.names[1] } };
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
    each(a.x0, a.x, sx, v => D.text(c, minus(sig(v, 6)), b.X(v), foot + 14, 13, '#46606a')); each(a.y0, a.y, sy, v => D.text(c, minus(sig(v)), pad.l - 6, b.Y(v), 13, '#46606a', 'right'));
    D.text(c, a.xl, right, H - 14, 14, '#10282f', 'right');
    c.save(); c.translate(11, pad.t + b.h / 2); c.rotate(-Math.PI / 2); D.text(c, a.yl, 0, 0, 14, '#10282f'); c.restore();
    D.line(c, [[pad.l, pad.t], [pad.l, foot], [right, foot]], '#10282f', 1.6);
    c.save(); c.beginPath(); c.rect(pad.l - 7, pad.t - 7, b.w + 14, b.h + 14); c.clip();
    pts.forEach(q => { D.disc(c, b.X(q.x), b.Y(q.y), 5.6, '#fff'); D.disc(c, b.X(q.x), b.Y(q.y), 4.2, TEAL); });
    dom.plotLegend.textContent = exam() ? '' : t('plot.free.' + kind());
    const e = state.exam, q = exam() && e.step >= 3 && e.line;
    if (q) {
      const x = b.X(q.x), y = b.Y(q.y); D.line(c, flat() ? [[pad.l, y], [right, y]] : [[pad.l, b.Y(0)], [right, b.Y(q.y / q.x * a.x)]], PINK, 2);
      if (e.step === 3) { D.disc(c, x, y, 12, PINK + '33'); c.lineWidth = 3.4; c.strokeStyle = PINK; c.beginPath(); c.arc(x, y, 7.5, 0, 7); c.stroke(); }
    }
    c.restore();
  }
  // The ring moves the line. Its other end stays at zero, or the line stays level.
  let lineDrag = false;
  const activeLine = () => exam() && state.exam.step === 3 && state.exam.line;
  function moveLine(x, y) {
    const q = activeLine(), { a } = box(), w = a.x - a.x0; q.x = clamp(x, a.x0 + w * 0.02, a.x); q.y = clamp(y, a.y0, a.y);
    renderLineInfo(); drawPlot();
  }
  function bindPlot() {
    const at = ev => { const r = dom.plotCanvas.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
    dom.plotCanvas.addEventListener('pointerdown', ev => {
      const q = activeLine(); if (!q) return;
      const [x, y] = at(ev), b = box(); if (Math.hypot(b.X(q.x) - x, b.Y(q.y) - y) > 60) return;
      lineDrag = true; dom.plotCanvas.setPointerCapture(ev.pointerId); drawPlot();
    });
    dom.plotCanvas.addEventListener('pointermove', ev => { if (!lineDrag) return; const [x, y] = at(ev), b = box(); moveLine(b.toX(x), b.toY(y)); });
    ['pointerup', 'pointercancel'].forEach(n => dom.plotCanvas.addEventListener(n, () => { lineDrag = false; }));
    dom.plotCanvas.addEventListener('keydown', ev => {
      const q = activeLine(); if (!q) return;
      const { a } = box(), s = ev.shiftKey ? 0.05 : 0.005, d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[ev.key];
      if (d) { ev.preventDefault(); moveLine(q.x + d[0] * s * (a.x - a.x0), q.y + d[1] * s * (a.y - a.y0)); }
    });
  }
  function renderLineInfo() {
    const e = state.exam, [p, q] = { plane: [2, 1], half: [3, 3], depth: [2, 2], convex: [0, 1], concave: [1, 0], liquid: [4, 4], pool: [1, 1], pair: [0, 2], slit: [2, 1] }[e.id], pair = (x, y) => ltr('(' + x + ',\u00a0' + y + ')'), w = e.line;
    dom.lineInfo.textContent = !w ? '' : flat() ? t('lineLevel', { a: ltr(w.y.toFixed(q) + ' ' + { convex: 'cm', pair: 'D' }[e.id]) }) : t('linePoints', { a: pair(0, 0), b: pair(w.x.toFixed(p), w.y.toFixed(q)) });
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
    dom.schematic.innerHTML = D.schematic(p.cfg, E.shown(e.id, e.h));
    dom.cfgText.textContent = t('cfg.' + e.id, vars()); dom.btnAuto.textContent = t('btnReadIt');
    dom.labCheck.textContent = t('lbl.' + e.id); dom.inCheck.disabled = e.passed;
    renderCheck();

    // 3 Measure
    dom.measText.textContent = t('meas.' + e.id, vars());
    fillTable(dom.examHead, dom.examBody, T.heads, e.rows.map(T.row));
    show(dom.box0, T.read.length > 0); dom.lab0.textContent = T.read[0] || ''; show(dom.box1, T.read.length > 1); dom.lab1.textContent = T.read[1] || ''; dom.entry.classList.toggle('one', T.read.length < 2);
    dom.btnUndo.disabled = !e.rows.length;
    const left = p.need - e.rows.length, ok = left <= 0;
    dom.needNote.textContent = ok ? t(p.list.filter(v => E.takes(e.id, v)).every(v => e.rows.some(o => o.x === v)) ? 'needAll' : 'needDone') : t('needMore', { n: left });
    dom.needNote.className = 'note' + (ok ? ' ok' : '');
    // 4 Plot, 5 Calculate
    dom.plotText.textContent = t('plot.' + e.id, vars()); renderLineInfo();
    dom.plotCanvas.tabIndex = e.step === 3 ? 0 : -1;
    dom.calcText.textContent = t('calc.' + e.id, vars());
    dom.answers.textContent = '';
    p.answers(e.h).forEach(a => {
      const id = 'ans-' + a.id, now = e.answers[a.id] == null ? '' : e.answers[a.id], inp = a.list ? el('select', { id, className: 'input-ctrl' }, new Option(t('pickOne'), ''), ...a.list.map(v => new Option(named(a, v), v))) : el('input', { type: 'number', id, className: 'input-ctrl', step: 'any', min: a.signed ? '' : 0, inputMode: 'decimal' });
      inp.value = now; inp.oninput = () => { e.answers[a.id] = inp.value; };
      dom.answers.append(el('div', { className: 'field' }, el('label', { className: 'field-label', htmlFor: id, textContent: titled(a) }), inp));
    });
    show(dom.examFeedback, !!e.result); show(dom.afterSubmit, !!e.result);
    if (e.result) renderFeedback();
    showSheet(e.result ? e.id : null); showTest();
  }

  // ---------- marking ----------
  // z: the value read in the set-up (for the plane mirror: how far the pin stands in front of it);  f: what the two lenses together have to give
  const UNIT = { rule: 'cm', fine: 'cm', tape: 'm', angle: '°' }, vars = () => { const e = state.exam, u = UNIT[P[e.id].cfg], h = e.h; return { z: e.id === 'plane' ? tie(h.d.toFixed(1) + ' cm') : tie(E.setupValue(e.id, h).toFixed({ rule: 1, fine: 2, tape: 2, angle: 0 }[P[e.id].cfg]) + (u === '°' ? '' : ' ') + u), f: e.id === 'pair' ? E.wanted(h).toFixed(1) : '' }; };
  const titled = a => t('ans.' + a.id, vars()), named = (a, v) => (v == null || v === '' ? '–' : ltr((v > 0 ? '+' : '−') + Math.abs(v) + ' cm'));
  function submit() {
    const e = state.exam, list = prac().answers(e.h);
    if (list.some(a => (a.list ? !e.answers[a.id] : !(E.number(a, e.answers[a.id]) > 0)))) { toast(t('toastAnswers')); return; }
    e.result = {}; list.forEach(a => { e.result[a.id] = a.list ? e.answers[a.id] : E.number(a, e.answers[a.id]); });
    renderExam();
  }
  const withUnit = (x, a) => (a.list ? named(a, x) : tie(x.toFixed(a.digits) + (a.unit === '°' ? '' : ' ') + a.unit).trim());
  function analyse() {
    const e = state.exam, p = prac(), N = [], line = E.drawn(e.id, e.line), best = E.best(e.id, e.rows, e.h), val = (x, n) => ltr(({ plane: () => x.toFixed(0) + '°', half: () => x.toFixed(0) + '°', depth: () => x.toFixed(2) + ' cm', slit: () => x.toFixed(0) + ' mm' }[e.id] || (() => x.toFixed(1) + ' cm'))());
    const mark = E.mark(e.id, e.h, e.rows, e.line, e.result, e.answers), rows = p.answers(e.h).map((a, i) => ({ a, got: e.result[a.id], err: mark.errors[i] })), column = n => ltr(TABLE[e.id].short[n].replace(/ \(.*/, ''));
    mark.wrote.forEach(([i, n]) => N.push(t('fbWrote', { r: i + 1, a: val(e.rows[i].truth[n]), b: String(e.rows[i].r[n]) })));
    mark.blurred.forEach(([i, n]) => N.push(t('fbBlur', { r: i + 1, a: column(n) })));
    rows.forEach(({ a }) => {
      if (a.list) return; const own = a.from(line, e.h), top = a.from(best, e.h), q = titled(a);
      if (own > 0 && top > 0) N.push(t('fbLine', { q, a: ltr(withUnit(own, a)), b: ltr(withUnit(top, a)) }));
      if (own > 0 && mark.math.includes(a.id)) N.push(t('fbMath', { q, m: ltr(withUnit(own, a)) }));
      if (mark.coarse.includes(a.id)) N.push(t('fbRound', { q }));
    });
    if (mark.off) N.push(t(flat() ? 'fbPlaceOff' : 'fbLineOff'));
    if (mark.wrong.length) N.push(t('fbPick', { a: named(null, e.h.pick) }));
    N.push(t('fact.' + e.id, vars())); N.push(t(e.pred.pick === p.right ? 'fbPredYes' : 'fbPredNo', { a: '“' + t('q.' + e.id + '.' + p.right) + '”' }));
    const guess = p.guess(e.h), said = x => ltr(x + (p.unit && ' ') + p.unit);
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
      [[t('fbTrue'), withUnit(a.value, a)], [t('fbCalc'), withUnit(got, a)], ...(a.list ? [] : [[t('fbErr'), errOf(err)]])].forEach(([n, v]) => g.append(el('div', {}, el('div', { textContent: n }), el('strong', { className: a.list ? '' : 'num', textContent: v }))));
      if (r.rows.length > 1) box.append(el('div', { className: 'which', textContent: titled(a) }));
      box.append(g);
    });
    if (good) box.append(el('div', { textContent: t('fbGood', { n: prac().tol[0] }) }));
    box.append(el('ul', {}, ...r.notes.map(n => el('li', { textContent: n }))));
  }  // The finished practical for the printed sheet (shared/sheet.js)
  const said = (a, x) => (a.list ? named(a, x) : ltr(withUnit(x, a)));
  function sheetData() {
    const e = state.exam, T = table(e.id);
    return {
      id: e.id, title: t('p.' + e.id), aim: t('aim.' + e.id, vars()),
      tables: [{ heads: ['#', ...T.heads], rows: e.rows.map((o, i) => [i + 1, ...T.row(o, i)]) }],
      graphs: [dom.plotCanvas.toDataURL()], calc: [dom.lineInfo.textContent, dom.calcText.textContent],
      results: analyse().rows.map(({ a, got, err }) => [[titled(a), said(a, got)], [t('fbTrue'), said(a, a.value)], ...(a.list ? [] : [[t('fbErr'), ltr(err.toFixed(1) + '%')]])])
    };
  }
  function labSheet() {
    const e = state.exam, r = analyse(), T = table(e.id), out = [t('p.' + e.id), t('aim.' + e.id, vars()), '', T.heads.join('\t')];
    e.rows.forEach((o, i) => out.push(T.row(o, i).join('\t')));
    out.push('', dom.calcText.textContent);
    r.rows.forEach(({ a, got, err }) => out.push(titled(a) + ': ' + iso(said(a, got)), t('fbTrue') + ': ' + iso(said(a, a.value)), ...(a.list ? [] : [t('fbErr') + ': ' + iso(err.toFixed(1) + '%')])));
    out.push('', ...r.notes.map(n => '- ' + n));
    return out.join('\n');
  }

  // ---------- modes and language ----------
  function setMode(mode, practical) {
    if (state.mode === 'explore') state.exploreSet = state.set; else if (state.exam) state.exam.set = state.set;
    state.mode = mode; document.body.dataset.mode = mode;
    const ex = mode === 'exam';
    [[dom.tabExplore, !ex], [dom.tabExam, ex]].forEach(([b, on]) => { b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); });
    show(dom.panelExam, ex); show(dom.panelParts, !ex);
    if (ex) { if (!state.exam || practical) newExam(practical || 'plane'); else state.set = state.exam.set; } else state.set = state.exploreSet;
    everything();
  }
  function everything() { renderExplore(); renderExam(); renderControls(); wake(); drawPlot(); }
  function applyLanguage() { I18N.apply(STR, state.lang); document.title = I18N.plain(STR, state.lang, 'appTitle'); everything(); }

  function bind() {
    dom.langSelect.addEventListener('change', e => { state.lang = e.target.value; I18N.save(state.lang); applyLanguage(); });
    [dom.tabExplore, dom.tabExam].forEach(b => b.addEventListener('click', () => { if (state.mode !== b.dataset.mode) setMode(b.dataset.mode); }));
    dom.btnGo.addEventListener('click', settle);
    dom.btnRecord.addEventListener('click', record);
    dom.btnClear.addEventListener('click', () => { state.ledger = state.ledger.filter(r => r.kind !== state.set.kind); renderExplore(); drawPlot(); });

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
  state.set = state.exploreSet = E.settle(E.bench(link && link[1] === 'try' && READ[link[2]] ? { kind: link[2] } : {}));
  bind();
  setMode('explore');
  resize();
  applyLanguage();
  const wanted = link && link[1] === 'practical' && P[link[2]] ? link[2] : null;
  // Raise v when the shape of state.exam changes, so that older saved work is not opened.
  const opened = window.OfflineSave.start({
    name: 'mirrors', v: 1, link: wanted, explore: !!link && link[1] === 'try',
    pack: () => state.exam && { exam: Object.assign({}, state.exam, { set: exam() ? state.set : state.exam.set }) },
    open(work, on) { if (!P[work.exam.id]) throw new Error('unknown practical'); state.exam = work.exam; if (on) setMode('exam'); else renderExam(); },
    again() { newExam(state.exam.id); everything(); toast(t('toastNew')); }
  });
  if (wanted && !opened) setMode('exam', wanted);

  // ---------- Discover: puzzles for ages 9 to 14, on the same bench ----------
  function openBench(s) { state.set = state.exploreSet = E.bench(s); renderControls(); renderExplore(); drawPlot(); wake(); }
  const put = over => openBench(E.settle(E.bench(over)));
  const PUZZLES = [
    { id: 'gem', mix: [K.MATERIAL.diamond, K.MATERIAL.glass, K.MATERIAL.water], hide: '#panelParts', set: n => put({ kind: 'half', n, i: 0 }), tested: () => state.set.i >= 8 },
    { id: 'trap', set: () => put({ kind: 'half', i: 10 }), hide: '#panelParts', check: () => (K.leaves(state.set) == null ? null : 'd.trap.out') },
    { id: 'corner', set: () => put({ kind: 'plane', x: 2, d: 5 }), check: () => { const q = K.meets(state.set) - 45; return Math.abs(q) < 1.5 ? null : q < 0 ? 'd.corner.small' : 'd.corner.large'; } },
    { id: 'short', set: () => put({ kind: 'pair', f: 30, g: -60 }), check: () => { const s = state.set, f = K.join(s.f, s.g); return f > 0 && f <= 8 ? null : s.f < 0 || s.g < 0 ? 'd.short.spread' : 'd.short.long'; } },
    { id: 'wide', set: () => put({ kind: 'slit', a: 0.3, nm: 532, D: 1 }), check: () => { const s = state.set; return 2 * K.spreads(s) >= 40 ? null : s.a > 0.1 ? 'd.wide.slit' : s.D < 2 ? 'd.wide.far' : s.a > 0.05 ? 'd.wide.narrow' : 'd.wide.colour'; } }
  ];
  window.OfflineDiscover.start({
    name: 'mirrors', t, puzzles: PUZZLES, hide: '#hint, #real, #readouts, #panelPlot, #panelLedger, #btnRecord, #selKindBox',
    safe: true, explore: () => { if (exam()) setMode('explore'); }, pack: () => state.set, open: openBench
  });
  new ResizeObserver(resize).observe(dom.bench);
  new ResizeObserver(() => drawPlot()).observe(dom.panelPlot);
  if (document.fonts && document.fonts.load) document.fonts.load('600 14px "OL Barlow"').then(resize, () => {});
  window.mirrors = { state, K, E };   // for the browser checks
})();
