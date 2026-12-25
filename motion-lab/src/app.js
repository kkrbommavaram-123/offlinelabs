/* Motion and oscillation: eleven benches, the clock, the graph and Practical Mode. It follows mirrors-lab/src/app.js.
   Physics comes from MotionKernel, set-ups and marking from MotionPracticals, pictures from MotionDraw.
   All text comes from the JSON block with id "i18n". */
(function () {
  const K = window.MotionKernel, E = window.MotionPracticals, D = window.MotionDraw;
  const STR = window.OfflinePack.unpack(JSON.parse(document.getElementById('i18n').textContent));
  const I18N = window.OfflineI18n, P = E.PRACTICALS;
  const dom = {};
  document.querySelectorAll('[id]').forEach(e => { dom[e.id] = e; });

  const state = { lang: I18N.saved(STR), mode: 'explore', set: null, exploreSet: null, exam: null, ledger: [], graph: 'way' };

  // ---------- text ----------
  const t = (key, vars) => I18N.text(STR, state.lang, key, vars).replace(/(\d) (?=(?:cm|mm|ms|m|s|g|kg|N|%)(?![A-Za-z]))/g, '$1\u00a0')   // a number stays on one line with its unit
    .replace(/ ([=+−×÷]) /g, '\u00a0$1 ')   // a line never starts with a sign
    .replace(/\u2066[^\u2066\u2069]{1,28}\u2069/g, f => f.replace(/ /g, '\u00a0'));   // and so does a formula inside Arabic: broken in two, it reads in the wrong order
  const showSheet = window.OfflineSheet.start({ t: (key, vars) => t(key, vars), data: () => sheetData() });
  const showTest = window.OfflineTest.start({   // a teacher's test (shared/testmode.js)
    name: 'motion', practicals: /*@UNKNOWNS@*/, t: (key, vars) => t(key, vars), exam: () => state.exam, data: () => sheetData(), notes: () => analyse().notes,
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
  const running = () => !paused && (state.set.phase === 'go' || state.set.watch.on);
  const stopWatch = at => { const w = state.set.watch; w.sum = Number(at.toFixed(2)); w.on = false; };
  function advance(dt) {
    const s = state.set; s.clock += dt; if (s.phase !== 'go') return;
    s.t += dt; if (!exam() && s.kind === 'ramp' && s.watch.on && s.t >= K.arrive(s)) stopWatch(K.arrive(s));   // free work has a light gate at the flag
    if (s.t >= K.end(s)) { s.t = K.end(s); s.phase = 'done'; renderControls(); renderExplore(); }
  }

  // ---------- working the bench ----------
  function change(f, keep) { f(state.set); if (!keep) { E.reset(state.set); paused = false; } renderControls(); renderExplore(); drawPlot(); wake(); }
  function go() {   // lets it go, or puts it back to the start
    const s = state.set; if (s.phase !== 'rest') { change(() => {}); return; }
    s.phase = 'go'; s.t = 0; paused = false; if (s.kind === 'ramp') Object.assign(s.watch, { on: true, from: s.clock, sum: 0 }); renderControls(); wake();
  }
  function pressWatch() {
    const s = state.set, w = s.watch; if (paused) return;
    if (w.on) stopWatch(E.watchOf(s)); else if (s.phase === 'go') Object.assign(w, { on: true, from: s.clock, sum: 0 });
    renderMotion(); wake();
  }
  // The string of the bung is let go. From now on there are no turns to time
  function letGo() { const s = state.set; s.cut = 2 * Math.PI * s.t / K.period(s); if (s.watch.on) Object.assign(s.watch, { on: false, sum: 0 }); renderMotion(); wake(); }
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
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now; if (running()) { advance(dt * state.set.speed); if (!exam() && state.graph !== 'readings') drawPlot(); }
    paint(); if (running()) requestAnimationFrame(tick); else asked = false;
  }
  function paint() {
    const g = scene;
    if (roomFor !== g) { roomFor = g; D.room(bgCtx, g); }
    ctx.clearRect(0, 0, g.w, g.h); D.draw(ctx, g, state.set);
    if (!exam()) updateReadouts();
  }
  const READ = { ramp: ['outAccel', 'outSpeed', 'outWay'], ticker: ['outAccel', 'outPiece'], trolley: ['outForce', 'outAccel', 'outSpeed'], coin: ['outSlid'], shot: ['outRange', 'outTop', 'outAir'], double: ['outHeight', 'outKept'], drop: ['outSpeed', 'outHigh', 'outMoves'], spring: ['outPeriod', 'outEach'], tube: ['outPeriod', 'outDeep'], whirl: ['outPeriod', 'outForce'], rule: ['outPeriod', 'outEach'] };
  function updateReadouts() {
    const s = state.set, now = K.path && s.kind !== 'coin' ? K.path(s, s.t) : null, a = () => minus((K.accel(s) / 100).toFixed(2)) + ' m/s²', T = () => K.period(s).toFixed(2) + ' s', each = () => (1 / K.period(s)).toFixed(2) + ' Hz', done = s.phase === 'done', v = () => (s.phase === 'rest' ? 0 : now.v).toFixed(2) + ' m/s';
    const part = q => (100 * q).toFixed(0) + '%', list = {
      ramp: () => [a(), v(), (s.phase === 'rest' ? 0 : now.x).toFixed(2) + ' m'], ticker: () => [a(), done ? K.strip(s, s.piece).toFixed(1) + ' cm' : '–'], trolley: () => [(s.m * 0.0098).toFixed(2) + ' N', a(), v()], coin: () => [!done ? '–' : K.slips(s) ? K.carried(s).toFixed(1) + ' cm' : t('rides')],
      shot: () => (done ? [(K.range(s) / 100).toFixed(2) + ' m', ((s.v * Math.sin(s.ang * K.RAD)) ** 2 / 19.6).toFixed(2) + ' m', K.flight(s).toFixed(2) + ' s'] : ['–', '–', '–']), double: () => (done ? [Math.min(K.rises(s), 100 * Math.sin(s.right * K.RAD)).toFixed(1) + ' cm', part(K.share(s))] : ['–', '–']),
      drop: () => [v(), part(now.x / s.h), part(1 - now.x / s.h)], spring: () => [T(), each()], tube: () => [T(), K.sinks(s).toFixed(1) + ' cm'], whirl: () => (s.cut == null ? [T(), (s.load * 0.0098).toFixed(2) + ' N'] : ['–', '–']), rule: () => [T(), each()]
    }[s.kind]();
    dom.readouts.querySelectorAll('output').forEach((o, n) => { const q = tie(list[n] == null ? '' : list[n]); if (o.textContent !== q) o.textContent = q; });
  }

  // ---------- controls under the bench ----------
  const UNITS = { ramp: 'cm', ticker: '', trolley: 'g', shot: '', double: 'cm', drop: 'cm', spring: 'g', tube: 'g', whirl: 'g', rule: 'cm' }, label = (id, v) => [id === 'shot' ? v + '°' : v, UNITS[id]];
  const choice = (big, small, on, f) => { const x = el('button', { className: 'bob-btn' + (on ? ' active' : ''), onclick: f }, el('b', { className: 'num', textContent: big }), small); x.setAttribute('aria-pressed', on); return x; };
  const row = (key, list) => dom.live.append(el('div', {}, el('span', { className: 'flow-label', textContent: t(key) }), el('div', { className: 'bobs' }, ...list)));
  // A slider with a large and a small step to each side. The lab is drawn again without making the slider new, so that it can be dragged.
  function slider(id, words, low, high, by, big, get, set) {
    const i = el('input', { type: 'range', id, className: 'range', min: low, max: high, step: by, value: get() }), put = v => { set(K.clamp(Number((Math.round(v / by) * by).toFixed(3)), low, high)); i.value = get(); E.reset(state.set); paused = false; renderMotion(); drawPlot(); wake(); };
    const step = q => el('button', { className: 'btn btn-small', textContent: (q > 0 ? '+' : '−') + Math.abs(q), ariaLabel: words + ' ' + (q > 0 ? '+' : '−') + Math.abs(q), onclick: () => put(get() + q) });
    i.oninput = () => put(Number(i.value)); dom.live.append(el('div', {}, el('label', { className: 'flow-label', htmlFor: id, textContent: words }), el('div', { className: 'slide' }, i, ...[-big, -by, by, big].map(step))));
  }
  function renderControls() {
    const s = state.set, id = exam() && state.exam.id, held = dom.live.contains(document.activeElement) && document.activeElement.id; dom.live.textContent = '';
    const values = (which, p) => row('do.' + which, p.list.map(v => { const [big, small] = label(which, v); return choice(String(big), small, s[p.field] === v, () => change(q => { q[p.field] = v; }, which === 'ticker')); }));
    if (open() && id) values(id, prac());
    if (!exam() && s.kind === 'ticker') values('ticker', P.ticker);
    if (!exam() && s.kind === 'shot') slider('inTurn', t('do.shot'), 5, 85, 1, 5, () => s.ang, v => { s.ang = v; });
    if (!exam() && s.kind === 'coin') slider('inPull', t('propPull'), 1, 20, 1, 5, () => s.A, v => { s.A = v; });
    if (open()) row('film', [[0.25, '×¼'], [1, '×1'], [2, '×2']].map(([v, name]) => choice(name, null, s.speed === v, () => change(q => { q.speed = v; }, true)))); if (open()) dom.live.lastChild.className = 'film';
    show(dom.hint, open()); dom.hint.textContent = t('hint.' + s.kind) + (E.timed(s.kind) && (id || s.kind !== 'ramp') ? ' ' + t('hintFilm', { x: iso('×¼') }) : ''); show(dom.real, open()); dom.real.textContent = t('real.' + s.kind);
    show(dom.entry, exam() && state.exam.step === 2); show(dom.readouts, !exam());
    if (held && document.getElementById(held)) document.getElementById(held).focus(); renderMotion();
  }
  function renderMotion() {   // the buttons that follow the motion
    const s = state.set, w = s.watch, moving = s.phase === 'go';
    show(dom.motion, open()); dom.btnGo.textContent = t(s.phase === 'rest' ? 'go.' + s.kind : 'btnBack'); dom.btnGo.classList.toggle('btn-primary', s.phase === 'rest');
    show(dom.btnWatch, E.timed(s.kind) && s.cut == null && (moving || w.on) && (s.kind !== 'ramp' || w.on)); dom.btnWatch.textContent = t(w.on ? 'watchStop' : 'watchStart'); dom.btnWatch.classList.toggle('stop', w.on); dom.btnWatch.disabled = paused;
    show(dom.btnPause, moving && (paused || !exam() || !E.timed(s.kind))); dom.btnPause.textContent = t(paused ? 'btnGoOn' : 'btnPause');
    show(dom.btnRecord, !exam() && s.cut == null); show(dom.btnCut, !exam() && s.kind === 'whirl' && moving && s.cut == null);
    const say = !open() ? '' : E.timed(s.kind) && !w.on && w.sum ? t('saysWatch', { a: iso(w.sum.toFixed(2) + ' s') }) : ['trolley', 'drop'].includes(s.kind) && s.phase === 'done' && E.reads(s) ? t('saysTimer', { a: iso(E.reads(s).toFixed(1) + ' ms') }) : s.kind === 'coin' && s.phase === 'done' ? t(K.falls(s) ? 'coinIn' : K.slips(s) ? 'coinFar' : 'coinRides') : '';
    show(dom.tell, !!say); if (dom.tell.textContent !== say) dom.tell.textContent = say;
  }

  // ---------- tables shared by both modes ----------
  const TABLE = {   // what each row is about, the value read, the worked-out columns. q: the place on the graph; h: the hidden values
    ramp: { about: 'P (cm)', read: 'colTime', short: 't (s)', more: ['s (m)', 'v (m/s)'], work: (q, o, h) => [((o.x - h.z) / 100).toFixed(2), q.y.toFixed(2)] },
    ticker: { about: 'colPiece', read: 'colLength', short: 'L (cm)', more: ['t (s)', 'v (m/s)'], work: q => [q.x.toFixed(2), q.y.toFixed(2)] },
    trolley: { about: 'm (g)', read: 'colGate', short: 't (ms)', more: ['v (m/s)', 'a (m/s²)', 'F (N)'], work: (q, o) => [(K.CARD * 10 / o.r[0]).toFixed(2), q.x.toFixed(2), q.y.toFixed(2)] },
    shot: { about: 'θ (°)', read: 'colLand', short: 'P (cm)', more: ['R (m)', 'sin 2θ'], work: q => [q.y.toFixed(2), q.x.toFixed(2)] },
    double: { about: 'h₁ (cm)', read: 'colTop', short: 's₂ (cm)', more: ['h₂ (cm)'], work: q => [q.y.toFixed(1)] },
    drop: { about: 'h (cm)', read: 'colGate', short: 't (ms)', more: ['v (m/s)', 'v² (m²/s²)'], work: q => [Math.sqrt(q.y).toFixed(2), q.y.toFixed(2)] },
    spring: { about: 'M (g)', read: 'colTime', short: 't (s)', more: ['m (kg)', 'T (s)', 'T² (s²)'], work: q => [q.x.toFixed(3), Math.sqrt(q.y).toFixed(3), q.y.toFixed(3)] },
    tube: { about: 'M (g)', read: 'colTime', short: 't (s)', more: ['m (g)', 'T (s)', 'T² (s²)'], work: q => [sig(q.y), Math.sqrt(q.x).toFixed(3), q.x.toFixed(3)] },
    whirl: { about: 'M (g)', read: 'colTime', short: 't (s)', more: ['T (s)', 'ω² (1/s²)', 'F (N)'], work: (q, o) => [(o.r[0] / E.TURNS.whirl).toFixed(3), q.x.toFixed(0), q.y.toFixed(2)] },
    rule: { about: 'r (cm)', read: 'colTime', short: 't (s)', more: ['T (s)', 'T² (s²)', '1/(r − w/2)'], work: q => [Math.sqrt(q.y).toFixed(2), q.y.toFixed(2), q.x.toFixed(3)] }
  };
  function table(id) {
    const T = TABLE[id], p = P[id], name = k => (/^col/.test(k) ? t(k) : ltr(k));
    return { read: t(T.read), heads: [T.about, T.short, ...T.more].map(name), row: (o, i) => [minus(o.x), ...o.r.map(String), ...T.work(p.point(o, state.exam.h, i), o, state.exam.h).map(minus)] };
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
  // The graph of free work: the live graphs, what the readings are, and their names
  const WAY = { shot: 'h (m)', drop: 'h (cm)', spring: 'x (cm)', tube: 'x (cm)', whirl: 'x (cm)', rule: 'θ (°)' }, FAST = { spring: 'v (cm/s)', tube: 'v (cm/s)', whirl: 'v (cm/s)', rule: 'ω (°/s)' };
  const FREE = {
    ramp: { x: s => s.slope, y: s => K.accel(s) / 100, names: ['θ (°)', 'a (m/s²)'], size: [6, 1], digits: [0, 2] }, ticker: { x: s => (s.piece - 0.5) * K.piece(s), y: s => K.strip(s, s.piece) / 100 / K.piece(s), names: ['t (s)', 'v (m/s)'], size: [0.8, 1.6], digits: [2, 2] }, trolley: { x: s => s.m * 0.0098, y: s => K.accel(s) / 100, names: ['F (N)', 'a (m/s²)'], size: [1.2, 2], digits: [2, 2] },
    coin: { x: s => s.A, y: s => K.carried(s), names: ['a (m/s²)', 'x (cm)'], size: [21, 10], digits: [0, 1] }, shot: { x: s => s.ang, y: s => K.range(s) / 100, names: ['θ (°)', 'R (m)'], size: [90, 2.4], digits: [0, 2] }, double: { x: s => s.h, y: s => K.rises(s), names: ['h₁ (cm)', 'h₂ (cm)'], size: [14, 14], digits: [0, 1] }, drop: { x: s => s.h, y: s => K.deepest(s) / 100, names: ['h (cm)', 'v (m/s)'], size: [14, 1.8], digits: [0, 2] },
    spring: { x: s => s.load + s.hang, y: s => K.period(s), names: ['m (g)', 'T (s)'], size: [350, 1.2], digits: [0, 3] }, tube: { x: s => K.sinks(s), y: s => K.period(s), names: ['d (cm)', 'T (s)'], size: [16, 0.9], digits: [1, 3] }, whirl: { x: s => s.load * 0.0098, y: s => 2 * Math.PI / K.period(s), names: ['F (N)', 'ω (1/s)'], size: [2.4, 20], digits: [2, 1] }, rule: { x: s => s.r, y: s => K.period(s), names: ['r (cm)', 'T (s)'], size: [6, 3], digits: [1, 3] }
  };
  const live = () => !exam() && state.graph !== 'readings' && kind() !== 'coin';
  function renderExplore() {
    const s = state.exploreSet;
    dom.partProps.textContent = '';
    if (!s) return;
    const choose = (id, key, list, now, f) => {
      const q = el('select', { className: 'input-ctrl', id });
      list.forEach(([v, name]) => q.append(new Option(/^[\d.]/.test(name) ? ltr(name) : name, v))); q.value = now; q.onchange = () => f(q.value);
      dom.partProps.append(el('div', { className: 'field', id: id + 'Box' }, el('label', { className: 'field-label', htmlFor: id, textContent: t(key) }), q));
    };
    const numbers = (id, key, list, unit, field) => choose(id, key, list.map(v => [v, v + (/^\w/.test(unit) ? ' ' : '') + unit]), s[field], v => change(q => { q[field] = Number(v); }));
    choose('selKind', 'propKind', E.KINDS.map(v => [v, t('kind.' + v)]), s.kind, v => change(q => { Object.keys(q).forEach(k => delete q[k]); Object.assign(q, E.bench({ kind: v })); }));
    const C = E.CHOICES[s.kind], more = { ramp: () => { choose('selBody', 'propBody', Object.keys(K.BODIES).map(v => [v, t('body.' + v)]), s.body, v => change(q => { q.body = v; })); numbers('selSlope', 'propSlope', C.slope, '°', 'slope'); },
      ticker: () => { choose('selAcc', 'propAcc', C.a.map(v => [v, minus(v) + ' m/s²']), s.a, v => change(q => { q.a = Number(v); })); numbers('selFirst', 'propFirst', C.u, 'm/s', 'u'); },
      trolley: () => { numbers('selPull', 'do.trolley', P.trolley.list, 'g', 'm'); numbers('selMass', 'propMass', C.M, 'kg', 'M'); numbers('selRub', 'propRub', C.f, 'N', 'f'); },
      coin: () => choose('selCard', 'propCard', C.mu.map((v, i) => [v, t('card.' + ['smooth', 'paper', 'rough'][i])]), s.mu, v => change(q => { q.mu = Number(v); })), shot: () => numbers('selSpeed', 'propSpeed', C.v, 'm/s', 'v'),
      double: () => { numbers('selH', 'do.double', P.double.list, 'cm', 'h'); numbers('selRight', 'propRight', C.right, '°', 'right'); choose('selTrack', 'propTrack', C.c.map((v, i) => [v, t('track.' + ['none', 'smooth', 'soft'][i])]), s.c, v => change(q => { q.c = Number(v); })); },
      drop: () => { numbers('selH', 'do.drop', P.drop.list, 'cm', 'h'); numbers('selLong', 'propThread', C.L, 'cm', 'L'); }, spring: () => { numbers('selLoad', 'do.spring', P.spring.list, 'g', 'load'); numbers('selK', 'propK', C.k, 'N/m', 'k'); },
      tube: () => { numbers('selShot', 'do.tube', P.tube.list, 'g', 'shot'); choose('selLiquid', 'propLiquid', Object.keys(K.LIQUIDS).map(v => [K.LIQUIDS[v], t('liq.' + v)]), s.rho, v => change(q => { q.rho = Number(v); })); numbers('selWide', 'propWide', C.d, 'cm', 'd'); },
      whirl: () => { numbers('selLoad', 'do.whirl', P.whirl.list, 'g', 'load'); numbers('selBung', 'propBung', C.bung, 'g', 'bung'); numbers('selString', 'propString', C.r, 'cm', 'r'); }, rule: () => numbers('selPipe', 'do.rule', P.rule.list, 'cm', 'r') };
    more[s.kind]();
    dom.plotTabs.replaceChildren(...(s.kind === 'coin' ? [] : [['way', 'tabWay'], ['fast', 'tabFast'], ['readings', 'tabReadings']].map(([v, key]) => { const b = el('button', { className: 'seg-btn' + (v === state.graph ? ' active' : ''), textContent: t(key), onclick: () => { state.graph = v; renderExplore(); drawPlot(); } }); b.setAttribute('aria-pressed', v === state.graph); return b; })));
    dom.readouts.replaceChildren(...READ[s.kind].map(q => el('div', {}, el('span', { textContent: t(q) }), el('output', {})))); if (!exam()) updateReadouts();
    const F = FREE[s.kind]; show(dom.panelLedger, !exam());
    const rows = state.ledger.filter(q => q.kind === s.kind); fillTable(dom.ledgerHead, dom.ledgerBody, F.names.map(ltr), rows.map(q => [minus(q.x.toFixed(F.digits[0])), minus(q.y.toFixed(F.digits[1]))]), true);
  }
  function record() {
    const s = state.set, F = FREE[s.kind], no = E.timed(s.kind) ? (s.phase === 'rest' ? 'toastRun' : null) : E.unready(s) || (s.kind === 'coin' && !K.slips(s) ? 'coinRides' : null); if (no) { toast(t(no)); return; }
    state.ledger.push({ kind: s.kind, x: F.x(s), y: F.y(s) }); state.graph = 'readings'; renderExplore(); drawPlot(); toast(t('toastRecorded'));
  }

  // ---------- Practical Mode ----------
  function newExam(id, given) {
    const h = given || P[id].make(Math.random);
    state.exam = { id, run: Math.random(), h, step: 0, maxStep: 0, pred: null, checked: null, helped: false, passed: false, finished: false, rows: [], line: null, answers: {}, result: null };
    state.set = P[id].setup(h); paused = false;
    [dom.in0, dom.inCheck, dom.inGuess].forEach(e => { e.value = ''; });
    document.querySelectorAll('input[name=pred]').forEach(r => { r.checked = false; });
  }
  const enough = () => !E.missing(state.exam.rows);
  // The furthest step open now. Taking readings back out closes the graph and the marking again.
  function setLimit() { const e = state.exam; e.maxStep = e.finished && enough() ? 4 : e.passed ? 2 : 1; }
  const toTop = () => { if (window.innerWidth <= 1020) window.scrollTo(0, 0); };
  function goStep(n) {
    const e = state.exam;
    if (n > e.maxStep) return;
    if (e.step === 2 && n !== 2 && state.set.phase !== 'rest' && e.id !== 'ticker') E.reset(state.set);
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
    const r = [parseFloat(dom.in0.value)], x = s[prac().field];
    if (!r.every(v => v > 0)) { toast(t('toastNeed')); return; }
    if (e.rows.some(q => q.x === x)) { toast(t('toastSame')); return; }
    dom.in0.value = ''; e.rows.push(E.row(e.id, s, r)); if (e.id !== 'ticker') E.reset(s); e.line = null; e.result = null; setLimit();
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
    if (exam()) { const e = state.exam, p = prac(), a = E.axes(e.id, e.rows, e.h); return p.first && e.step < 3 ? { pts: p.first(e.rows, e.h), a: { ...a, ...p.firstRange() }, first: true } : { pts: E.points(e.id, e.rows, e.h), a }; }
    if (live()) return wave();
    const F = FREE[kind()], all = state.ledger.filter(q => q.kind === kind());
    return { pts: all, a: { x0: 0, x: Math.max(F.size[0], ...all.map(q => q.x * 1.1)), y0: 0, y: Math.max(F.size[1], ...all.map(q => q.y * 1.1)), xl: F.names[0], yl: F.names[1] } };
  }
  // Distance or speed against time, drawn while it moves
  function wave() {
    const s = state.set, fast = state.graph === 'fast', key = fast ? 'v' : 'x', end = K.end(s), swings = end === Infinity || s.cut != null, far = swings ? 5 * K.period(s) : end || 1, x0 = swings ? Math.max(0, s.t - far) : 0, now = s.phase === 'rest' ? 0 : s.t, pts = [];
    for (let i = 0; i <= 160; i++) { const q = x0 + (now - x0) * i / 160; pts.push({ x: q, y: K.path(s, q)[key] }); } let low = 0, top = 0; for (let i = 0; i <= 60; i++) { const y = K.path(s, (s.cut == null ? 0 : x0) + far * i / 60)[key]; low = Math.min(low, y); top = Math.max(top, y); }
    if (swings) low = -(top = Math.max(top, -low)); return { pts: [], curve: pts, a: { x0, x: x0 + far * (swings ? 1 : 1.05), y0: low * 1.15, y: top * 1.15 || 1, xl: 't (s)', yl: (fast ? FAST : WAY)[s.kind] || (fast ? 'v (m/s)' : 's (m)') } };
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
    const { pts, a, curve, first } = graph(), b = plotBox(a), { pad } = b, right = pad.l + b.w, foot = pad.t + b.h;
    c.fillStyle = '#fbfefd'; c.fillRect(pad.l, pad.t, b.w, b.h);
    const sx = pitch(a.x - a.x0), sy = pitch(a.y - a.y0), each = (lo, hi, s, f) => { for (let q = Math.ceil(lo / s - 1e-6); q * s <= hi + s * 1e-6; q++) f(Number((q * s).toPrecision(8))); };
    const grid = (dx, dy, color) => { c.strokeStyle = color; c.lineWidth = 1; c.beginPath(); each(a.x0, a.x, dx, v => { const x = Math.round(b.X(v)) + 0.5; c.moveTo(x, pad.t); c.lineTo(x, foot); }); each(a.y0, a.y, dy, v => { const y = Math.round(b.Y(v)) + 0.5; c.moveTo(pad.l, y); c.lineTo(right, y); }); c.stroke(); };
    grid(sx / 5, sy / 5, 'rgba(13,92,107,.09)');
    grid(sx, sy, 'rgba(13,92,107,.26)');
    each(a.x0, a.x, sx, v => D.text(c, minus(sig(v, 4)), b.X(v), foot + 14, 13, '#46606a')); each(a.y0, a.y, sy, v => D.text(c, minus(sig(v)), pad.l - 6, b.Y(v), 13, '#46606a', 'right'));
    D.text(c, a.xl, right, H - 14, 14, '#10282f', 'right');
    c.save(); c.translate(11, pad.t + b.h / 2); c.rotate(-Math.PI / 2); D.text(c, a.yl, 0, 0, 14, '#10282f'); c.restore();
    D.line(c, [[pad.l, pad.t], [pad.l, foot], [right, foot]], '#10282f', 1.6); if (a.y0 < 0) D.line(c, [[pad.l, b.Y(0)], [right, b.Y(0)]], '#10282f', 1);
    c.save(); c.beginPath(); c.rect(pad.l - 7, pad.t - 7, b.w + 14, b.h + 14); c.clip();
    if (curve) D.line(c, curve.map(q => [b.X(q.x), b.Y(q.y)]), PINK, 2.4);
    pts.forEach(q => { D.disc(c, b.X(q.x), b.Y(q.y), 5.6, '#fff'); D.disc(c, b.X(q.x), b.Y(q.y), 4.2, TEAL); });
    const words = exam() ? (first ? t('plotFirst') : '') : curve ? t('plotLive') : t('plot.free.' + kind()); if (dom.plotLegend.textContent !== words) dom.plotLegend.textContent = words;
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
    const e = state.exam, [p, q] = E.SHOWN[e.id], pair = r => ltr('(' + r.x.toFixed(p) + ',\u00a0' + r.y.toFixed(q) + ')'), w = e.line;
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
    dom.schematic.innerHTML = D.schematic(p.cfg, p.cfg === 'dots' ? E.tape(e.h) : E.setupValue(e.id, e.h));
    dom.cfgText.textContent = t('cfg.' + e.id, vars()); dom.btnAuto.textContent = t('btnReadIt');
    dom.labCheck.textContent = t('lbl.' + e.id); dom.inCheck.disabled = e.passed;
    renderCheck();

    // 3 Measure
    dom.measText.textContent = t('meas.' + e.id, vars());
    fillTable(dom.examHead, dom.examBody, T.heads, e.rows.map(T.row));
    dom.lab0.textContent = T.read;
    dom.btnUndo.disabled = !e.rows.length;
    const left = p.need - e.rows.length, ok = left <= 0;
    dom.needNote.textContent = ok ? t(p.list.every(v => e.rows.some(o => o.x === v)) ? 'needAll' : 'needDone') : t('needMore', { n: left });
    dom.needNote.className = 'note' + (ok ? ' ok' : '');
    // 4 Plot, 5 Calculate
    dom.plotText.textContent = t('plot.' + e.id, vars()); renderLineInfo();
    dom.plotCanvas.tabIndex = e.step === 3 ? 0 : -1;
    dom.calcText.textContent = t('calc.' + e.id, vars());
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
  // z: the value read in the set-up;  s: cross-section of the tube
  const UNIT = { rule: 'cm', fine: 'cm', tape: 'cm', gram: 'g', dots: 's' }, vars = () => { const e = state.exam, c = prac().cfg; return { z: tie(E.setupValue(e.id, e.h).toFixed({ rule: 1, fine: 2, tape: 0, gram: 0, dots: 2 }[c]) + ' ' + UNIT[c]), s: e.id === 'tube' ? tie(K.area(e.h.d).toFixed(2) + ' cm²') : '', n: E.TURNS[e.id] || '' }; };
  const titled = a => t('ans.' + a.id);
  function submit() {
    const e = state.exam, list = prac().answers(e.h);
    if (list.some(a => !(parseFloat(e.answers[a.id]) > 0))) { toast(t('toastAnswers')); return; }
    e.result = {}; list.forEach(a => { e.result[a.id] = parseFloat(e.answers[a.id]); });
    renderExam();
  }
  const withUnit = (x, a) => tie(x.toFixed(a.digits) + (a.unit === '%' ? '' : ' ') + a.unit);
  function analyse() {
    const e = state.exam, p = prac(), N = [], line = E.drawn(e.id, e.line), best = E.best(e.id, e.rows, e.h), unit = TABLE[e.id].short.match(/\((.*)\)/)[1], val = x => ltr(x.toFixed(p.digits) + ' ' + unit);
    const mark = E.mark(e.id, e.h, e.rows, e.line, e.result, e.answers), rows = p.answers(e.h).map((a, i) => ({ a, got: e.result[a.id], err: mark.errors[i] }));
    mark.wrote.forEach(i => N.push(t('fbWrote', { r: i + 1, a: val(e.rows[i].truth[0]), b: String(e.rows[i].r[0]) })));
    mark.count.forEach(([i, n]) => N.push(t('fbCount', { r: i + 1, a: n, n: E.TURNS[e.id] })));
    mark.late.forEach(i => N.push(t('fbLate', { r: i + 1, a: val(e.rows[i].truth[0]), b: val(e.rows[i].due) })));
    if (mark.by) N.push(t(mark.by > 0 ? 'fbSlow' : 'fbEarly', { a: val(Math.abs(mark.by)), x: iso('×¼') }));
    rows.forEach(({ a }) => {
      const own = a.from(line, e.h), top = a.from(best, e.h), q = titled(a);
      if (own > 0 && top > 0) N.push(t('fbLine', { q, a: ltr(withUnit(own, a)), b: ltr(withUnit(top, a)) })); else N.push(t('fbSlope'));
      if (own > 0 && mark.math.includes(a.id)) N.push(t('fbMath', { q, m: ltr(withUnit(own, a)) }));
      if (mark.coarse.includes(a.id)) N.push(t('fbRound', { q }));
    });
    if (mark.off && !N.includes(t('fbSlope'))) N.push(t('fbLineOff'));   // a line that falls was named above
    N.push(t('fact.' + e.id, vars())); N.push(t(e.pred.pick === p.right ? 'fbPredYes' : 'fbPredNo', { a: '“' + t('q.' + e.id + '.' + p.right) + '”' }));
    const guess = p.guess(e.h), said = x => ltr(x + (p.unit === '°' ? '' : ' ') + p.unit);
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
    if (ex) { if (!state.exam || practical) newExam(practical || 'ramp'); else state.set = state.exam.set; } else state.set = state.exploreSet;
    everything();
  }
  function everything() { renderExplore(); renderExam(); renderControls(); wake(); drawPlot(); }
  function applyLanguage() { I18N.apply(STR, state.lang); document.title = I18N.plain(STR, state.lang, 'appTitle'); everything(); }

  function bind() {
    dom.langSelect.addEventListener('change', e => { state.lang = e.target.value; I18N.save(state.lang); applyLanguage(); });
    [dom.tabExplore, dom.tabExam].forEach(b => b.addEventListener('click', () => { if (state.mode !== b.dataset.mode) setMode(b.dataset.mode); }));
    dom.btnGo.addEventListener('click', go); dom.btnWatch.addEventListener('click', pressWatch); dom.btnPause.addEventListener('click', pause);
    dom.btnCut.addEventListener('click', letGo);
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
  state.set = state.exploreSet = E.bench(link && link[1] === 'try' && READ[link[2]] ? { kind: link[2] } : {});
  bind();
  setMode('explore');
  resize();
  applyLanguage();
  const wanted = link && link[1] === 'practical' && P[link[2]] ? link[2] : null;
  // Raise v when the shape of state.exam changes, so that older saved work is not opened.
  const opened = window.OfflineSave.start({
    name: 'motion', v: 1, link: wanted, explore: !!link && link[1] === 'try',
    pack: () => state.exam && { exam: Object.assign({}, state.exam, { set: exam() ? state.set : state.exam.set }) },
    open(work, on) { if (!P[work.exam.id]) throw new Error('unknown practical'); state.exam = work.exam; paused = true; if (on) setMode('exam'); else renderExam(); },
    again() { newExam(state.exam.id); everything(); toast(t('toastNew')); }
  });
  if (wanted && !opened) setMode('exam', wanted);

  // ---------- Discover: puzzles for ages 9 to 14, on the same bench ----------
  function openBench(s) { state.set = state.exploreSet = E.bench(s); paused = state.set.phase === 'go'; renderControls(); renderExplore(); drawPlot(); wake(); }
  const done = () => state.set.phase === 'done';
  const PUZZLES = [
    { id: 'race', mix: ['ball', 'hollow', 'ring'], hide: '#panelParts', set: body => openBench({ kind: 'ramp', body, slope: 3, same: true }), tested: done },
    { id: 'steady', mix: [0, 0.6, -0.4], hide: '#panelParts', set: a => openBench({ kind: 'ticker', a, u: 0.5 }), tested: done },
    { id: 'coin', set: () => openBench({ kind: 'coin', A: 2 }), hide: '#panelParts', check: () => { const s = state.set; return !done() ? 'd.run' : K.falls(s) ? null : K.slips(s) ? 'd.coin.far' : 'd.coin.ride'; } },
    { id: 'far', set: () => openBench({ kind: 'shot', ang: 15 }), hide: '#panelParts', check: () => { const s = state.set; return !done() ? 'd.run' : Math.sin(2 * s.ang * K.RAD) >= 0.984 ? null : s.ang < 45 ? 'd.far.low' : 'd.far.high'; } },
    { id: 'long', set: () => openBench({ kind: 'double', right: 15 }), hide: '#selHBox, #selTrackBox', check: () => (!done() ? 'd.run' : K.climbs(state.set) >= 60 ? null : 'd.long.short') }
  ];
  window.OfflineDiscover.start({
    name: 'motion', t, puzzles: PUZZLES, hide: '#hint, #real, #readouts, #panelPlot, #panelLedger, #btnRecord, #selKindBox',
    safe: true, explore: () => { if (exam()) setMode('explore'); }, pack: () => state.set, open: openBench
  });
  new ResizeObserver(resize).observe(dom.bench);
  new ResizeObserver(() => drawPlot()).observe(dom.panelPlot);
  if (document.fonts && document.fonts.load) document.fonts.load('600 14px "OL Barlow"').then(resize, () => {});
  window.motion = { state, K, E };   // for the browser checks
})();
