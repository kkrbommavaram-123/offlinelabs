/* Forces and moments: six benches, their scales, the graph and Practical Mode. It follows fluids-lab/src/app.js.
   Physics comes from ForceKernel, set-ups and marking from ForcePracticals, pictures from ForceDraw.
   All text comes from the JSON block with id "i18n". */
(function () {
  const K = window.ForceKernel, E = window.ForcePracticals, D = window.ForceDraw;
  const STR = window.OfflinePack.unpack(JSON.parse(document.getElementById('i18n').textContent));
  const I18N = window.OfflineI18n, P = E.PRACTICALS;
  const dom = {};
  document.querySelectorAll('[id]').forEach(e => { dom[e.id] = e; });

  const state = { lang: I18N.saved(STR), mode: 'explore', set: null, exploreSet: null, exam: null, ledger: [] };

  // ---------- text ----------
  const t = (key, vars) => I18N.text(STR, state.lang, key, vars).replace(/(\d) (?=(?:mm|cm|m|N|kg|g|s)(?![A-Za-z]))/g, '$1\u00a0')   // a number stays on one line with its unit
    .replace(/\u2066[^\u2066\u2069]{1,28}\u2069/g, f => f.replace(/ /g, '\u00a0'));   // and so does a formula inside Arabic: broken in two, it reads in the wrong order
  const showSheet = window.OfflineSheet.start({ t: (key, vars) => t(key, vars), data: () => sheetData() });
  const showTest = window.OfflineTest.start({   // a teacher's test (shared/testmode.js)
    name: 'forces', practicals: /*@UNKNOWNS@*/, t: (key, vars) => t(key, vars), exam: () => state.exam, data: () => sheetData(), notes: () => analyse().notes,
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
  const minus = s => String(s).replace('-', '−');
  const show = (e, on) => e.classList.toggle('hidden', !on);

  // ---------- what is allowed now ----------
  const exam = () => state.mode === 'exam';
  const prac = () => P[state.exam.id];
  const open = () => !exam() || state.exam.step === 2;                             // the bench can be used
  const kind = () => state.set.kind;

  // ---------- the pull on the block ----------
  // One button: pull slowly until the block has slipped, then start again. Nothing moves while the page is not looked at.
  const running = () => state.set.phase === 'running';
  function go() {
    const s = state.set;
    if (s.phase === 'ready') { s.phase = 'running'; s.time = 0; renderMotion(); wake(); } else again();
  }
  function again() { Object.assign(state.set, { time: 0, phase: 'ready' }); renderMotion(); wake(); }
  function change(f) { const was = state.set.hole + String(state.set.shape); f(state.set); E.setPair(state.set); if (state.set.kind === 'card' && was !== state.set.hole + String(state.set.shape)) look.swing = 14; again(); renderControls(); renderExplore(); drawPlot(); }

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
  // What the eye sees follows the laws a little later: the rule and the beam tip slowly, and the card swings to rest.
  const look = { tilt: 0, lean: 0, needle: 10, swing: 0 };
  const goal = s => ({ tilt: s.kind === 'lever' ? K.tilt(s) : 0, lean: s.kind === 'beam' ? (s.rest - K.needle(s)) * 0.9 : 0, needle: s.kind === 'beam' ? K.needle(s) : 10, swing: 0 });
  function ease(dt) {
    const to = goal(state.set), share = calm ? 1 : 1 - Math.exp(-7 * dt); let far = false;
    for (const q in to) { const d = to[q] - look[q]; if (Math.abs(d) < 0.02) look[q] = to[q]; else { look[q] += d * share; far = true; } }
    return far;
  }
  function tick(now) {
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)), s = state.set; last = now;
    if (running()) { s.time += dt; if (s.time >= K.RISE + K.SLIDE) { s.time = K.RISE + K.SLIDE; s.phase = 'stopped'; renderMotion(); } }
    const moving = ease(dt); paint();
    if (running() || moving) requestAnimationFrame(tick); else asked = false;
  }
  function paint() {
    const s = state.set, g = scene, c = ctx;
    if (roomFor !== g) { roomFor = g; D.room(bgCtx, g); }
    c.clearRect(0, 0, g.w, g.h);
    const to = D[s.kind + 'Bench'](c, g, s, look); D.view(c, g, s, look, to);
    if (!exam()) updateReadouts();
  }
  const READ = { lever: ['outLeft', 'outRight', 'outGain'], card: ['propHole', 'outMark', 'outCentre'], knot: ['outAngle', 'outMiddle', 'outSum'], block: ['outPress', 'outPull', 'outShare'], slope: ['outWeight', 'outAlong', 'outInto'], beam: ['outLoad', 'outWeights', 'outOver'] };
  function updateReadouts() {
    const s = state.set, N = x => x.toFixed(2) + ' N', g = x => D.minus(x.toFixed(1)) + ' g', done = s.phase === 'stopped';
    const v = {
      lever: () => [K.moment(s.load, s.arm).toFixed(1) + ' N cm', D.minus(K.moment(s.eff, s.pos - s.cog).toFixed(1)) + ' N cm', K.isLevel(s) ? '×' + (s.load / s.eff).toFixed(1) : '–'],
      card: () => { const c = K.centre(K.card(s).shape); return [String(s.hole), K.plumb(s).toFixed(1) + ' cm', '(' + c.x.toFixed(1) + ', ' + c.y.toFixed(1) + ') cm']; },
      knot: () => [K.between(s).toFixed(0) + '°', N(s.S), N(s.P + s.Q)], block: () => [N(K.press(s)), done ? N(K.limit(s)) : '–', done ? K.mu(s).toFixed(2) : '–'],
      slope: () => [N(s.W), N(K.along(s)), N(K.into(s))], beam: () => [g(K.inPan(s)), g(K.sum(s)), g(K.over(s))]
    }[s.kind]();
    dom.readouts.querySelectorAll('output').forEach((o, n) => { const q = tie(v[n]); if (o.textContent !== q) o.textContent = q; });
  }

  // ---------- controls under the bench ----------
  const seg = (list, now, f, cls = '') => el('div', { className: 'segmented ' + cls }, ...list.map(([v, name]) => { const b = el('button', { className: 'seg-btn' + (v === now ? ' active' : ''), textContent: name, onclick: () => f(v) }); b.setAttribute('aria-pressed', v === now); return b; }));
  const label = (id, v) => ({ lever: [v, 'cm'], card: [v, ''], knot: [(E.PAIRS[v] || []).join(' + '), 'N'], block: ['+' + v, 'N'], slope: [v + '°', ''], beam: [v, ''] }[id]);
  const choice = (big, small, on, f) => { const x = el('button', { className: 'bob-btn' + (on ? ' active' : ''), onclick: f }, el('b', { className: 'num', textContent: big }), small); x.setAttribute('aria-pressed', on); return x; };
  const row = (key, list) => dom.live.append(el('div', {}, el('span', { className: 'flow-label', textContent: t(key) }), el('div', { className: 'bobs' }, ...list)));
  // The mass on the right is pushed along the rule: with the slider for long ways, with the buttons for 1 mm
  const END = 99;   // the last mark where it can hang
  function slider() {
    const s = state.set, low = Math.ceil(s.cog + 1), bar = el('input', { type: 'range', id: 'inPos', min: low, max: END, step: 0.1, value: s.pos }), move = v => { s.pos = tenth(clamp(v, low, END)); bar.value = s.pos; renderTell(); wake(); };
    bar.setAttribute('aria-label', t('do.slide')); bar.oninput = () => move(Number(bar.value));
    const push = (id, sign, d) => { const b = el('button', { className: 'btn', id, textContent: sign, onclick: () => move(s.pos + d) }); b.setAttribute('aria-label', sign + '1 mm'); return b; };
    dom.live.append(el('div', {}, el('span', { className: 'flow-label', textContent: t('do.slide') }), el('div', { className: 'slide' }, push('posLess', '−', -0.1), bar, push('posMore', '+', 0.1))));
  }
  function renderControls() {
    const s = state.set, id = exam() && state.exam.id; dom.live.textContent = '';
    if (open()) {
      if (id) row('do.' + id, prac().list.map(v => { const [big, small] = label(id, v); return choice(big, small, s[prac().field] === v, () => change(q => { q[prac().field] = v; })); }));
      if (s.kind === 'lever') slider();
      if (s.kind === 'beam') row('do.weights', K.WEIGHTS.map((w, i) => choice(w, 'g', s.used[i], () => change(q => { q.used = q.used.map((u, n) => (n === i ? !u : u)); }))));
    }
    show(dom.hint, open()); dom.hint.textContent = t('hint.' + s.kind); show(dom.real, open()); dom.real.textContent = t('real.' + s.kind);
    show(dom.entry, exam() && state.exam.step === 2); show(dom.readouts, !exam()); show(dom.btnRecord, !exam());
    renderMotion();
  }
  // In words, for everybody who cannot see small tilts: is the bench at rest where it should be?
  function renderTell() {
    const s = state.set, on = open() && ['lever', 'beam'].includes(s.kind); show(dom.tell, on); if (!on) return;
    const even = s.kind === 'lever' ? K.isLevel(s) : K.isEven(s), short = s.kind === 'lever' && K.needs(s) > END + 0.1, heavy = (s.kind === 'lever' ? K.tilt(s) : K.over(s)) > 0;
    dom.tell.textContent = t(even ? (s.kind === 'lever' ? 'isLevel' : 'isEven') : short ? 'isShort' : heavy ? 'isRight' : 'isLeft'); dom.tell.classList.toggle('ok', even);
  }
  function renderMotion() {
    renderTell(); const s = state.set, on = open() && s.kind === 'block'; show(dom.motion, on); if (!on) return;
    dom.btnGo.textContent = t(s.phase === 'ready' ? 'btnPull' : 'btnAgain'); dom.btnGo.disabled = running();
  }

  // ---------- tables shared by both modes ----------
  const TABLE = {   // what each row is about, the name of the value read, the worked-out columns
    lever: { about: 'a (cm)', read: 'colMark', short: 'p (cm)', more: ['b (cm)'], work: q => [q.y.toFixed(1)] },
    card: { about: 'colHole', read: 'colCross', short: 'x (cm)', more: [] },
    knot: { about: 'P, Q (N)', name: o => E.PAIRS[o.x].join(', '), read: 'colAngle', short: 'θ (°)', more: [] },
    block: { about: 'L (N)', read: 'colPull', short: 'F (N)', more: ['R (N)'], work: q => [q.x.toFixed(1)] },
    slope: { about: 'θ (°)', read: 'colHold', short: 'F (N)', more: ['sin θ'], work: q => [q.x.toFixed(3)] },
    beam: { about: 'colBalls', read: 'colMass', short: 'm (g)', more: [] }
  };
  function table(id) {
    const T = TABLE[id], p = P[id];
    return { read: t(T.read), heads: [T.about.startsWith('col') ? t(T.about) : ltr(T.about), ...[T.short, ...T.more].map(ltr)], row: o => [String(T.name ? T.name(o) : o.x), String(o.r[0]), ...(T.work ? T.work(p.point(o, state.exam.h)) : [])] };
  }
  const cells = list => { const tr = el('tr'); list.forEach(c => tr.append(el('td', { className: /^[\d.–−]/.test(c) ? 'num' : '', textContent: c }))); return tr; };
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
    lever: { x: s => s.arm, y: s => s.pos - s.cog, names: ['a (cm)', 'b (cm)'], size: [45, 50], digits: [0, 1] }, card: { x: s => s.hole, y: s => K.plumb(s), names: ['colHole', 'x (cm)'], digits: [0, 1] },
    knot: { x: s => K.between(s), y: s => s.S, names: ['θ (°)', 'S (N)'], size: [150, 6], digits: [0, 1] }, block: { x: s => K.press(s), y: s => K.limit(s), names: ['R (N)', 'F (N)'], size: [8, 5], digits: [0, 2] },
    slope: { x: s => Math.sin(s.angle * K.RAD), y: s => K.along(s), names: ['sin θ', 'F (N)'], size: [0.7, 5], digits: [3, 2] }, beam: { x: s => s.n, y: s => K.sum(s), names: ['n', 'm (g)'], size: [6, 60], digits: [0, 1] }
  };
  const mine = q => q.kind === kind() && (q.kind !== 'card' || q.shape === state.set.shape);   // the readings that belong to the bench as it is
  function renderExplore() {
    const s = state.exploreSet;
    dom.partProps.textContent = '';
    if (!s) return;
    const choose = (id, key, list, now, f) => {
      const q = el('select', { className: 'input-ctrl', id });
      list.forEach(([v, name]) => q.append(new Option(/^[\d.]/.test(name) ? ltr(name) : name, v))); q.value = now; q.onchange = () => f(q.value);
      dom.partProps.append(el('div', { className: 'field', id: id + 'Box' }, el('label', { className: 'field-label', htmlFor: id, textContent: t(key) }), q));
    };
    const words = (id, key, pre, list, field) => choose(id, key, list.map(v => [v, t(pre + v)]), s[field], v => change(q => { q[field] = v; })), numbers = (id, key, list, unit, field) => choose(id, key, list.map(v => [v, v + ' ' + unit]), s[field], v => change(q => { q[field] = Number(v); }));
    words('selKind', 'propKind', 'kind.', Object.keys(READ), 'kind');
    if (s.kind === 'lever') { numbers('selLoad', 'propLoad', [50, 100, 150, 200], 'g', 'load'); numbers('selArm', 'propArm', [5, 10, 15, 20, 25, 30, 40], 'cm', 'arm'); numbers('selEff', 'propEff', [50, 100, 200], 'g', 'eff'); }
    if (s.kind === 'card') { choose('selShape', 'propShape', Object.keys(K.SHAPES).map(v => [v, t('sh.' + v)]), s.shape, v => change(q => { q.shape = v; q.hole = 1; })); choose('selHole', 'propHole', [1, 2, 3].map(v => [v, String(v)]), s.hole, v => change(q => { q.hole = Number(v); })); }
    if (s.kind === 'knot') { numbers('selP', 'propP', [3, 3.5, 4], 'N', 'P'); numbers('selQ', 'propQ', [3, 3.5, 4], 'N', 'Q'); numbers('selS', 'propS', [3.5, 4, 4.5, 5], 'N', 'S'); }
    if (s.kind === 'block') { words('selBase', 'propBase', 'base.', Object.keys(K.BASES), 'base'); numbers('selPut', 'propPut', E.PUT, 'N', 'put'); }
    if (s.kind === 'slope') { choose('selAngle', 'propAngle', [0, ...E.ANGLES].map(v => [v, v + '°']), s.angle, v => change(q => { q.angle = Number(v); })); numbers('selW', 'propW', [3, 4, 5, 6], 'N', 'W'); }
    if (s.kind === 'beam') { words('selBall', 'propBall', 'o.', Object.keys(K.BALLS), 'ball'); choose('selN', 'propN', E.COUNTS.map(v => [v, String(v)]), s.n, v => change(q => { q.n = Number(v); })); }
    dom.readouts.replaceChildren(...READ[s.kind].map(q => el('div', {}, el('span', { textContent: t(q) }), el('output', {})))); if (!exam()) updateReadouts();
    const rows = state.ledger.filter(q => q.kind === s.kind && (s.kind !== 'card' || q.shape === s.shape)), F = FREE[s.kind];
    show(dom.panelLedger, !exam()); fillTable(dom.ledgerHead, dom.ledgerBody, F.names.map(q => (q.startsWith('col') ? t(q) : ltr(q))), rows.map(q => [q.x.toFixed(F.digits[0]), q.y.toFixed(F.digits[1])]), true);
  }
  function record() {
    const s = state.set, F = FREE[s.kind];
    const no = E.unready(s); if (no) { toast(t(no)); return; }
    state.ledger.push({ kind: s.kind, shape: s.shape, x: F.x(s), y: F.y(s) }); renderExplore(); drawPlot(); toast(t('toastRecorded'));
  }

  // ---------- Practical Mode ----------
  function newExam(id, given) {
    const h = given || P[id].make(Math.random);
    state.exam = { id, run: Math.random(), h, step: 0, maxStep: 0, pred: null, checked: null, helped: false, passed: false, finished: false, rows: [], line: null, answers: {}, result: null };
    state.set = P[id].setup(h);
    [dom.in0, dom.inCheck, dom.inGuess].forEach(e => { e.value = ''; });
    document.querySelectorAll('input[name=pred]').forEach(r => { r.checked = false; });
  }
  const enough = () => !E.missing(state.exam.id, state.exam.rows);
  // The furthest step open now. Taking readings back out closes the graph and the marking again.
  function setLimit() { const e = state.exam; e.maxStep = e.finished && enough() ? 4 : e.passed ? 2 : 1; }
  const toTop = () => { if (window.innerWidth <= 1020) window.scrollTo(0, 0); };
  function goStep(n) {
    const e = state.exam;
    if (n > e.maxStep) return;
    if (n !== 2 && running()) again();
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
    const e = state.exam, s = state.set, p = prac(), v = parseFloat(dom.in0.value), x = s[p.field];
    const no = E.unready(s); if (no) { toast(t(no)); return; }
    if (!(v > 0)) { toast(t('toastNeed')); return; }
    if (e.rows.some(o => o.x === x)) { toast(t('toastSame')); return; }
    e.rows.push({ x, r: [v], truth: s.kind === 'lever' ? s.pos : E.reading(s) });
    e.line = null; e.result = null; setLimit(); dom.in0.value = ''; if (s.kind === 'block') again();
    everything(); toast(t('toastRow', { n: e.rows.length }));
  }
  function undo() { const e = state.exam; e.rows.pop(); e.line = null; e.result = null; setLimit(); everything(); }
  function toPlot() {
    const no = E.missing(state.exam.id, state.exam.rows);
    if (no) { toast(t(no)); return; }
    state.exam.finished = true; setLimit(); goStep(3);
  }

  // ---------- graph ----------
  const kindOf = () => prac().graph, points = () => (prac().point ? state.exam.rows.map(o => prac().point(o, state.exam.h)) : []);
  function graph() {
    if (exam()) { const p = prac(); return { pts: points(), a: p.range(state.exam.rows, state.exam.h), even: !p.point }; }
    const F = FREE[kind()], all = state.ledger.filter(mine);
    if (kind() === 'card') { const [w, h] = [0, 1].map(n => Math.max(...K.card(state.set).shape.map(p => p[n]))); return { pts: [], a: { x0: -1, x: w + 1, y0: -0.6, y: h + 1, xl: 'x (cm)', yl: 'y (cm)' }, even: true, rows: all.map(q => ({ x: q.x, r: [q.y] })) }; }
    return { pts: all, a: { x0: 0, x: Math.max(F.size[0], ...all.map(q => q.x * 1.1)), y0: 0, y: Math.max(F.size[1], ...all.map(q => q.y * 1.1)), xl: F.names[0], yl: F.names[1] } };
  }
  const startLine = () => E.start(state.exam.id, graph().a, state.exam.rows.length);
  // even: one unit is as long upwards as along, as on squared paper; then the wider way gets some more room on both sides
  function plotBox(all, even) {
    const W = dom.plotCanvas.clientWidth, H = dom.plotCanvas.clientHeight, pad = { l: 52, r: 14, t: 12, b: 46 }, w = W - pad.l - pad.r, h = H - pad.t - pad.b, a = Object.assign({}, all);
    if (even) { const u = Math.max((a.x - a.x0) / w, (a.y - a.y0) / h), mid = (a.x + a.x0) / 2; a.x0 = mid - u * w / 2; a.x = mid + u * w / 2; a.y = a.y0 + u * h; }
    return { a, W, H, pad, w, h, X: v => pad.l + (v - a.x0) / (a.x - a.x0) * w, Y: v => pad.t + h - (v - a.y0) / (a.y - a.y0) * h, toX: q => a.x0 + (q - pad.l) / w * (a.x - a.x0), toY: q => a.y0 + (pad.t + h - q) / h * (a.y - a.y0) };
  }
  const box = () => { const g = graph(); return plotBox(g.a, g.even); };
  function pitch(range) { const p = Math.pow(10, Math.floor(Math.log10(range / 4))); return [1, 2, 5, 10].map(m => m * p).find(v => range / v <= 7); }
  const TEAL = '#0d5c6b', PINK = '#c4126a';
  function drawPlot() {
    const c = plotCtx, W = dom.plotCanvas.clientWidth, H = dom.plotCanvas.clientHeight;
    if (!W || !state.set) return;
    const cw = Math.round(W * dpr), ch = Math.round(H * dpr);
    if (dom.plotCanvas.width !== cw || dom.plotCanvas.height !== ch) { dom.plotCanvas.width = cw; dom.plotCanvas.height = ch; }
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
    const { pts, a: asked, even, rows } = graph(), b = plotBox(asked, even), { a, pad } = b, right = pad.l + b.w, foot = pad.t + b.h;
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
    if (!exam()) { dom.plotLegend.textContent = t('plot.free.' + kind()); if (rows) D.cardPlan(c, b.X, b.Y, K.card(state.set), rows); }
    else {
      const e = state.exam, L = e.step >= 3 && e.line, g = kindOf(); dom.plotLegend.textContent = '';
      if (g === 'card') D.cardPlan(c, b.X, b.Y, e.h, e.rows);
      if (L) {
        if (g === 'arms') D.armsPlan(c, b.X, b.Y, E.arms(e.rows[ringNow()]), L[ringNow()]);
        else if (g !== 'card') { const { m, c: o } = E.drawn(e.id, L); D.line(c, [[pad.l, b.Y(o + m * a.x0)], [right, b.Y(o + m * a.x)]], PINK, 2); }
        L.forEach((q, n) => { if (e.step !== 3 && g !== 'card' || fixed(n)) return; const X = b.X(q.x), Y = b.Y(q.y); D.disc(c, X, Y, 12, 'rgba(196,18,106,.2)'); if (g === 'card') { D.line(c, [[X - 5, Y], [X + 5, Y]], PINK, 1.4); D.line(c, [[X, Y - 5], [X, Y + 5]], PINK, 1.4); } c.lineWidth = n === lineEnd ? 4 : 2.6; c.strokeStyle = PINK; c.beginPath(); c.arc(X, Y, 7.5, 0, 7); c.stroke(); });
      }
    }
    c.restore();
  }
  let lineEnd = 0, lineDrag = false;
  const activeLine = () => exam() && state.exam.step === 3 && state.exam.line;
  const ringNow = () => Math.min(lineEnd, state.exam.line.length - 1);
  const slides = n => n === 0 && kindOf() === 'up';   // this end stays on the upright axis
  const fixed = n => (kindOf() === 'zero' ? n === 0 : kindOf() === 'arms' && n !== ringNow());   // the zero of the axes, and the drawings that are not shown
  function moveLine(x, y) {
    const L = activeLine(), { a } = box(), q = L[lineEnd] || L[0], o = L.length === 2 && prac().point && L[1 - lineEnd];
    const nx = slides(lineEnd) ? 0 : clamp(x, a.x0, a.x); if (o && Math.abs(nx - o.x) < (a.x - a.x0) * 0.02) return; q.x = nx; q.y = clamp(y, a.y0, a.y);
    renderLineInfo(); drawPlot();
  }
  function bindPlot() {
    const at = ev => { const r = dom.plotCanvas.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
    dom.plotCanvas.addEventListener('pointerdown', ev => {
      const L = activeLine(); if (!L) return;
      const [x, y] = at(ev), b = box(), d = L.map((q, n) => (fixed(n) ? 1e9 : Math.hypot(b.X(q.x) - x, b.Y(q.y) - y)));
      if (Math.min(...d) > 60) return;
      lineEnd = d.indexOf(Math.min(...d)); lineDrag = true;
      dom.plotCanvas.setPointerCapture(ev.pointerId); drawPlot();
    });
    dom.plotCanvas.addEventListener('pointermove', ev => { if (!lineDrag) return; const [x, y] = at(ev), b = box(); moveLine(b.toX(x), b.toY(y)); });
    ['pointerup', 'pointercancel'].forEach(n => dom.plotCanvas.addEventListener(n, () => { lineDrag = false; }));
    dom.plotCanvas.addEventListener('keydown', ev => {
      const L = activeLine(); if (!L) return;
      if (!L[lineEnd] || fixed(lineEnd)) lineEnd = L.length - 1;
      const { a } = box(), q = L[lineEnd], s = ev.shiftKey ? 0.05 : 0.005, d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[ev.key];
      if (d) { ev.preventDefault(); moveLine(q.x + d[0] * s * (a.x - a.x0), q.y + d[1] * s * (a.y - a.y0)); }
      else if ((ev.key === 'Enter' || ev.key === ' ') && ['up', 'arms'].includes(kindOf())) { ev.preventDefault(); lineEnd = (lineEnd + 1) % L.length; renderSets(); drawPlot(); }
    });
  }
  // For the knot: one drawing for each reading, chosen here
  function renderSets() {
    const L = kindOf() === 'arms' && state.exam.line; show(dom.sets, !!L); if (!L) return;
    dom.sets.replaceChildren(...state.exam.rows.map((o, n) => choice(E.PAIRS[o.x].join(' + '), 'N', n === ringNow(), () => { lineEnd = n; renderSets(); drawPlot(); })));
  }
  function renderLineInfo() {
    const L = state.exam.line, g = kindOf(), [p, q] = { lever: [1, 1], card: [1, 1], knot: [2, 2], block: [2, 2], slope: [3, 2], beam: [1, 1] }[state.exam.id], pair = w => ltr('(' + minus(w.x.toFixed(p)) + ',\u00a0' + w.y.toFixed(q) + ')');
    dom.lineInfo.style.setProperty('--more', state.exam.id === 'knot' ? 1 : 0);   // room for the longest text (shared/lab.css)
    dom.lineInfo.textContent = !L ? '' : g === 'arms' ? t('ringSides', { a: ltr(L.map(w => Math.hypot(w.x, w.y).toFixed(2) + ' N').join(', ')) }) : g === 'card' ? t('ringAt', { a: pair(L[0]) }) : t('linePoints', { a: pair(L[0]), b: pair(L[1]) });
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
    dom.schematic.innerHTML = { lever: D.rule, card: D.rule, knot: D.protractor, block: D.newtons, slope: D.protractor, beam: D.pointer }[e.id](E.setupValue(e.id, e.h));
    dom.cfgText.textContent = t('cfg.' + e.id); dom.btnAuto.textContent = t('btnReadIt');
    dom.labCheck.textContent = t('lbl.' + e.id); dom.inCheck.disabled = e.passed;
    renderCheck();

    // 3 Measure
    dom.measText.textContent = t('meas.' + e.id, vars());
    fillTable(dom.examHead, dom.examBody, T.heads, e.rows.map(T.row));
    dom.lab0.textContent = T.read;
    dom.btnUndo.disabled = !e.rows.length;
    const left = p.need - e.rows.length, no = E.missing(e.id, e.rows), ok = left <= 0 && !no;
    dom.needNote.textContent = ok ? t('needDone') : left > 0 ? t('needMore', { n: left }) : t(no);
    dom.needNote.className = 'note' + (ok ? ' ok' : '');

    // 4 Plot, 5 Calculate
    dom.plotText.textContent = t('plot.' + e.id); renderLineInfo(); renderSets();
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
  const vars = () => { const h = state.exam.h; return { z: ltr({ lever: h.cog + ' cm', block: h.block + ' N', beam: String(h.rest) }[state.exam.id] || '') }; };
  function submit() {
    const e = state.exam, list = prac().answers(e.h);
    if (list.some(a => !(parseFloat(e.answers[a.id]) > 0))) { toast(t('toastAnswers')); return; }
    e.result = {}; list.forEach(a => { e.result[a.id] = parseFloat(e.answers[a.id]); });
    renderExam();
  }
  const withUnit = (x, a) => tie(x.toFixed(a.digits) + (a.unit ? ' ' + a.unit : ''));
  function analyse() {
    const e = state.exam, p = prac(), N = [], line = E.drawn(e.id, e.line), best = E.best(e.id, e.rows, e.h), unit = { lever: ' cm', card: ' cm', knot: '°', block: ' N', slope: ' N', beam: ' g' }[e.id], val = x => ltr(x.toFixed(e.id === 'knot' ? 0 : p.read < 0.1 ? 2 : 1) + unit);
    const mark = E.mark(e.id, e.h, e.rows, e.line, e.result), rows = p.answers(e.h).map((a, i) => ({ a, got: e.result[a.id], err: mark.errors[i] }));
    mark.wrote.forEach(i => { const o = e.rows[i]; N.push(t('fbWrote', { r: i + 1, a: val(o.truth), b: String(o.r[0]) })); });
    rows.forEach(({ a }) => {
      const own = a.from(line, e.h), top = a.from(best, e.h), q = t('ans.' + a.id, vars());
      if (own > 0 && top > 0) N.push(t(p.point ? 'fbLine' : 'fbDrawing', { q, a: ltr(withUnit(own, a)), b: ltr(withUnit(top, a)) }));
      if (own > 0 && mark.math.includes(a.id)) N.push(mark.middle ? t('fbMiddle', vars()) : t('fbMath', { q, m: ltr(withUnit(own, a)) }));
    });
    if (mark.off) { const far = E.astray(e.id, e.h, e.rows, e.line).map(i => ltr(E.PAIRS[e.rows[i].x].join(' + ') + ' N')); N.push((far.length ? far.join(state.lang === 'ar' ? '، ' : ', ') + ': ' : '') + t(p.point ? 'fbLineOff' : far.length > 1 ? 'fbRingsOff' : 'fbRingOff')); }
    N.push(t('fact.' + e.id, vars())); N.push(t(e.pred.pick === p.right ? 'fbPredYes' : 'fbPredNo', { a: '“' + t('q.' + e.id + '.' + p.right) + '”' }));
    const guess = p.guess(e.h), said = x => ltr((x + ' ' + p.unit).trim());
    N.push(Math.abs(e.pred.guess / guess - 1) <= 0.02 ? t('fbPredYes', { a: said(sig(guess, 3)) }) : t('fbGuess', { a: said(sig(e.pred.guess, 4)), b: said(sig(guess, 3)) }));
    if (e.helped) N.push(t('fbHelped'));
    return { rows, notes: N, level: mark.level };
  }
  function renderFeedback() {
    const r = analyse(), box = dom.examFeedback, good = r.level === 'good';
    box.className = 'feedback-box ' + { good: 'pass', fair: 'warn', poor: 'fail' }[r.level];
    box.textContent = '';
    r.rows.forEach(({ a, got, err }) => {
      const g = el('div', { className: 'feedback-grid' });
      [[t('fbTrue'), withUnit(a.value, a)], [t('fbCalc'), withUnit(got, a)], [t('fbErr'), (err >= 0 ? '+' : '−') + Math.abs(err).toFixed(1) + '%']].forEach(([n, v]) => g.append(el('div', {}, el('div', { textContent: n }), el('strong', { className: 'num', textContent: v }))));
      if (r.rows.length > 1) box.append(el('div', { className: 'which', textContent: t('ans.' + a.id, vars()) }));
      box.append(g);
    });
    if (good) box.append(el('div', { textContent: t('fbGood', { n: prac().tol[0] }) }));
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
    if (state.set && running()) Object.assign(state.set, { time: 0, phase: 'ready' });
    if (state.mode === 'explore') state.exploreSet = state.set; else if (state.exam) state.exam.set = state.set;
    state.mode = mode; document.body.dataset.mode = mode;
    const ex = mode === 'exam';
    [[dom.tabExplore, !ex], [dom.tabExam, ex]].forEach(([b, on]) => { b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); });
    show(dom.panelExam, ex); show(dom.panelParts, !ex);
    if (ex) { if (!state.exam || practical) newExam(practical || 'lever'); else state.set = state.exam.set; } else state.set = state.exploreSet;
    everything();
  }
  function everything() { renderExplore(); renderExam(); renderControls(); wake(); drawPlot(); }
  function applyLanguage() { I18N.apply(STR, state.lang); document.title = I18N.plain(STR, state.lang, 'appTitle'); everything(); }

  function bind() {
    dom.langSelect.addEventListener('change', e => { state.lang = e.target.value; I18N.save(state.lang); applyLanguage(); });
    [dom.tabExplore, dom.tabExam].forEach(b => b.addEventListener('click', () => { if (state.mode !== b.dataset.mode) setMode(b.dataset.mode); }));
    dom.btnGo.addEventListener('click', go);
    dom.btnRecord.addEventListener('click', record);
    dom.btnClear.addEventListener('click', () => { state.ledger = state.ledger.filter(r => r.kind !== state.set.kind); renderExplore(); drawPlot(); });

    dom.selPractical.addEventListener('change', e => { newExam(e.target.value); everything(); });
    dom.btnNew.addEventListener('click', () => { newExam(state.exam.id); everything(); toast(t('toastNew')); });
    dom.stepper.addEventListener('click', e => { const b = e.target.closest('.step'); if (b && !b.disabled) goStep(Number(b.dataset.step)); });
    dom.btnLock.addEventListener('click', lock); dom.btnCheck.addEventListener('click', checkSetup); dom.btnAuto.addEventListener('click', helpSetup);
    dom.btnLog.addEventListener('click', logRow);
    dom.in0.addEventListener('keydown', e => { if (e.key === 'Enter') logRow(); });
    dom.inCheck.addEventListener('keydown', e => { if (e.key === 'Enter') checkSetup(); });
    dom.btnUndo.addEventListener('click', undo); dom.btnToPlot.addEventListener('click', toPlot);
    dom.btnToCalc.addEventListener('click', () => goStep(4)); dom.btnSubmit.addEventListener('click', submit);
    dom.btnCopy.addEventListener('click', () => { try { navigator.clipboard.writeText(labSheet()).then(() => toast(t('toastCopied')), () => toast(t('toastCopyFailed'))); } catch (x) { toast(t('toastCopyFailed')); } });
    bindPlot();
  }

  // ---------- start ----------
  I18N.menu(dom.langSelect, STR, state.lang);
  const link = /^#(practical|try)-(\w+)$/.exec(location.hash);   // the library links straight to one practical, or to one bench
  state.set = state.exploreSet = E.bench(); if (link && link[1] === 'try' && READ[link[2]]) state.set.kind = link[2];
  bind();
  setMode('explore');
  resize();
  applyLanguage();
  const wanted = link && link[1] === 'practical' && P[link[2]] ? link[2] : null;
  // Raise v when the shape of state.exam changes, so that older saved work is not opened. A pull that was not finished starts again.
  const still = s => s && Object.assign({}, s, s.phase === 'running' ? { phase: 'ready', time: 0 } : null);
  const opened = window.OfflineSave.start({
    name: 'forces', v: 1, link: wanted, explore: !!link && link[1] === 'try',
    pack: () => state.exam && { exam: Object.assign({}, state.exam, { set: still(exam() ? state.set : state.exam.set) }) },
    open(work, on) { if (!P[work.exam.id]) throw new Error('unknown practical'); state.exam = work.exam; if (on) setMode('exam'); else renderExam(); },
    again() { newExam(state.exam.id); everything(); toast(t('toastNew')); }
  });
  if (wanted && !opened) setMode('exam', wanted);

  // ---------- Discover: puzzles for ages 9 to 14, on the same bench ----------
  function openBench(s) { state.set = state.exploreSet = E.bench(still(s)); renderControls(); renderExplore(); drawPlot(); wake(); }
  const put = over => openBench(E.bench(over));
  const PUZZLES = [
    { id: 'lift', hide: '#panelParts', set: () => put({ load: 200, arm: 20, eff: 100, pos: 70 }), check: () => (K.isLevel(state.set) ? null : K.tilt(state.set) > 0 ? 'd.lift.far' : 'd.lift.near') },
    { id: 'heavy', mix: [170, 130, 90], hide: '#panelParts', set: load => put({ load, X: true, arm: 20, eff: 100, pos: 60 }), tested: () => K.isLevel(state.set) },
    { id: 'slip', mix: ['glass', 'wood', 'sand'], hide: '#panelParts', set: base => put({ kind: 'block', base, plain: true, put: 2 }), tested: () => state.set.phase === 'stopped' },
    { id: 'steep', hide: '#selWBox', set: () => put({ kind: 'slope', W: 5, angle: 40 }), check: () => (K.along(state.set) >= 2 ? 'd.steep.less' : state.set.angle < 20 ? 'd.steep.more' : null) },
    { id: 'middle', hide: '#selShapeBox', set: () => put({ kind: 'card', shape: 'corner' }), ask: 3, right: 2, need: 3, tested: () => state.set.hole }
  ];
  window.OfflineDiscover.start({
    name: 'forces', t, puzzles: PUZZLES, hide: '#hint, #real, #readouts, #panelPlot, #panelLedger, #btnRecord, #selKindBox',
    explore: () => { if (exam()) setMode('explore'); }, pack: () => still(state.set), open: openBench
  });
  new ResizeObserver(resize).observe(dom.bench);
  new ResizeObserver(() => drawPlot()).observe(dom.panelPlot);
  if (document.fonts && document.fonts.load) document.fonts.load('600 14px "OL Barlow"').then(resize, () => {});
  window.forces = { state, K, E };   // for the browser checks
})();
