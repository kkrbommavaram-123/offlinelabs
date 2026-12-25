/* Measuring, graphs and chance: controls, graph and the investigations.
   Maths comes from MeasureKernel, plans and marking from MeasurePracticals, pictures from MeasureDraw.
   All text comes from the JSON block with id "i18n". */
(function () {
  const K = window.MeasureKernel, E = window.MeasurePracticals, D = window.MeasureDraw, Voice = window.OfflineVoice;
  const STR = window.OfflinePack.unpack(JSON.parse(document.getElementById('i18n').textContent));
  const I18N = window.OfflineI18n, A = E.ACTIVITIES;
  const dom = {};
  document.querySelectorAll('[id]').forEach(e => { dom[e.id] = e; });

  /* free: the activity open in Play, with its bench in `benches` and its results in `notes`
     exam: the investigation that is open; exams keeps one for each activity, so that going to another one loses nothing */
  const state = { lang: I18N.saved(STR), mode: 'explore', free: E.ORDER[0], benches: {}, notes: {}, exam: null, exams: {} };
  E.ORDER.forEach(id => { state.benches[id] = E.BENCH[id]({}); state.notes[id] = []; });
  Object.assign(state.benches.ruler, { start: 2 }); Object.assign(state.benches.angle, { arm: 30 }); Object.assign(state.benches.tile, { wide: 3, laid: 9 });
  Object.assign(state.benches.spring, { marbles: 3 }); Object.assign(state.benches.chance, { throws: 200, seed: 11 });

  // ---------- text ----------
  const t = (key, vars) => I18N.text(STR, state.lang, key, vars);
  const num = (x, unit) => { const s = String(x).replace('-', '−') + (unit ? (unit === '°' ? '' : ' ') + unit : ''); return I18N.info(state.lang).dir === 'rtl' ? '\u2066' + s + '\u2069' : s; };
  const list = names => names.join(', ');
  function toast(msg) {
    dom.toast.textContent = msg; dom.toast.classList.add('show');
    clearTimeout(toast.timer); toast.timer = setTimeout(() => dom.toast.classList.remove('show'), 3400);
  }
  function el(tag, props, ...kids) { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k != null)); return e; }
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const show = (e, on) => e.classList.toggle('hidden', !on);

  // ---------- what is open now ----------
  const exam = () => state.mode === 'exam', act = () => (exam() ? state.exam.id : state.free);
  const bench = () => (exam() ? state.exam.bench : state.benches[act()]);
  const open = () => !exam() || state.exam.step === 2;   // the bench can be used
  const LOOK = { thing: 1, shape: 1, what: 1 };   // choices shown as pictures
  // The name of one choice, such as "Triangle", 5 or "3 cm"
  const UNITS = { start: ' cm', wide: ' cm', string: ' cm', temp: ' °C' };
  const nameOf = (what, v) => (typeof v === 'number' ? num(v + (UNITS[what] || '')) : t(what + '.' + v));
  const about = o => nameOf(E.about[act()], o[E.about[act()]]);

  // ---------- painting ----------
  let scene = D.TALL, k = 1, dpr = 1, asked = false, last = 0, sure = false, seen = null, bounce = 0, play = 1;
  const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const roomCtx = dom.benchRoom.getContext('2d'), ctx = dom.benchCanvas.getContext('2d'), plotCtx = dom.plotCanvas.getContext('2d');
  function resize() {
    const W = dom.bench.clientWidth;
    if (!W) return;
    scene = W >= 560 ? D.WIDE : D.TALL;
    dom.bench.classList.toggle('wide', scene === D.WIDE);
    k = W / scene.w; dpr = Math.min(navigator.deviceMemory <= 2 ? 1.5 : 2, window.devicePixelRatio || 1);
    [dom.benchRoom, dom.benchCanvas].forEach(c => { c.width = Math.round(W * dpr); c.height = Math.round(scene.h * k * dpr); });
    [roomCtx, ctx].forEach(c => c.setTransform(dpr * k, 0, 0, dpr * k, 0, 0));
    D.room(roomCtx, scene); wake(); drawPlot();
  }
  function wake() { if (!asked) { asked = true; last = performance.now(); requestAnimationFrame(tick); } }
  /* The picture glides to every new set-up. `seen` holds the numbers that are drawn now, `bounce` the speed of the spring and
     `play` how much of the throwing is shown (1: all of it). None of it is saved work: after a reload, or in another activity,
     the picture stands at its place at once. */
  const rest = () => { seen = null; bounce = 0; play = 1; };
  const PACE = { mix: 3 };   // water warms up slowly
  function tick(now) {
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)), id = act(), to = D.view(id, bench()), f = 1 - Math.exp(-dt * (PACE[id] || 9)); last = now; asked = false;
    let busy = false;
    if (!seen || calm) seen = to;
    if (id === 'spring') {
      for (let i = 0; i < 8; i++) { bounce += ((to.length - seen.length) * 160 - bounce * 7) * dt / 8; seen.length += bounce * dt / 8; }
      if (Math.abs(to.length - seen.length) < 0.01 && Math.abs(bounce) < 0.05) { seen = to; bounce = 0; } else busy = true;
    } else for (const q in to) {
      const way = to[q] - seen[q];
      if (Math.abs(way) < 0.02) seen[q] = to[q]; else { seen[q] += way * f; busy = true; }
    }
    if (id === 'chance' && play < 1) { play = Math.min(1, play + dt / 2.6); if (play < 1) busy = true; else renderSaid(); }
    ctx.clearRect(0, 0, scene.w, scene.h);
    D.bench(ctx, scene, id, bench(), Object.assign({ play }, seen), t);
    if (busy) wake();
  }

  // ---------- parts of the controls ----------
  const button = (cls, text, f) => el('button', { className: 'btn ' + cls, textContent: text, onclick: f });
  const press = (e, on) => { e.classList.toggle('active', on); e.setAttribute('aria-pressed', on); return e; };
  const seg = (options, now, f) => el('div', { className: 'segmented' + (typeof options[0][0] === 'number' ? ' nums' : '') }, ...options.map(([v, name]) => press(el('button', { className: 'seg-btn', textContent: name, onclick: () => f(v) }), v === now)));
  const group = (name, body) => el('div', { className: 'group' + (body.classList.contains('segmented') ? ' inline' : '') }, el('p', { className: 'group-name', textContent: name }), body);
  function picture(kind, id, w = 78, h = 46) { const c = el('canvas', { width: w * 2, height: h * 2 }), q = c.getContext('2d'); q.scale(2, 2); D.thumb(q, w, h, kind, id); return c; }
  function tiles(kind, options, now, f) { return el('div', { className: 'tiles' }, ...options.map(v => press(el('button', { className: 'tile', onclick: () => f(v) }, picture(kind, v), el('span', { textContent: t(kind + '.' + v) })), v === now))); }
  function slider(name, { min, max, step, value, set }) {
    const r = el('input', { type: 'range', min, max, step, value, ariaLabel: name }), go = v => { r.value = clamp(v, min, max); set(Number(r.value)); };
    r.oninput = () => go(Number(r.value));
    return el('div', { className: 'slide' }, el('button', { className: 'btn', textContent: '−', ariaLabel: '− ' + name, onclick: () => go(Number(r.value) - step) }), r, el('button', { className: 'btn', textContent: '+', ariaLabel: '+ ' + name, onclick: () => go(Number(r.value) + step) }));
  }

  // ---------- controls under the bench ----------
  function change(what, v) {
    const b = bench(), id = act(); b[what] = v;
    if (id === 'mix') b.poured = false;   // each set-up starts before the pouring, the laying and the throwing
    if (id === 'tile') b.laid = 0;
    if (id === 'chance') b.seed = null;
    said(null); renderControls(); wake();
  }
  const rows = id => {   // the choices of a bench as rows of buttons, with the thing to test first
    const p = A[id], b = bench(), set = what => v => change(what, v);
    return Object.keys(p.choices).map(what => group(t('thing.name.' + what), LOOK[what] ? tiles(what, p.choices[what], b[what], set(what)) : seg(p.choices[what].map(v => [v, nameOf(what, v)]), b[what], set(what))));
  };
  const slide = (key, max, value, set) => group(t(key), slider(t(key), { min: 0, max, step: 1, value, set: v => { set(v); said(null); renderTip(); renderSaid(); wake(); } }));
  const act1 = (key, f) => button('btn-primary', t(key), () => { f(); said(null); renderControls(); wake(); });
  function throwAll(b) { b.seed = Math.floor(Math.random() * 1e9); play = calm ? 1 : 0; }
  const CONTROLS = {
    ruler: () => rows('ruler'), spring: () => rows('spring'),
    angle: b => [slide('turnArm', 180, b.arm, v => { b.arm = v; }), ...rows('angle')],
    mix: b => [act1(b.poured ? 'btnEmpty' : 'btnPour', () => { b.poured = !b.poured; }), ...rows('mix')],
    tile: b => [slide('lay', K.tiles(b), b.laid, v => { b.laid = v; }), ...rows('tile')],
    chance: b => [act1(b.seed == null ? 'btnThrow' : 'btnAgain', () => throwAll(b)), ...rows('chance')]
  };
  function renderControls() {
    const id = act(), b = bench(), e = state.exam, testing = exam() && e.step === 2;
    // a button that is still there after drawing keeps the focus, for people who use a keyboard
    const at = [...dom.live.querySelectorAll('button, input')].indexOf(document.activeElement);
    const slid = dom.live.querySelector('.tiles'), was = slid && dom.live.dataset.act === id ? slid.scrollLeft : 0;
    dom.live.replaceChildren(...(open() ? CONTROLS[id](b) : [])); dom.live.dataset.act = id;
    if (was && open()) dom.live.querySelector('.tiles').scrollLeft = was;
    if (at >= 0) { const next = dom.live.querySelectorAll('button, input')[at]; if (next) next.focus({ preventScroll: true }); }
    show(dom.benchAsk, testing); dom.benchAsk.textContent = t('q.' + id);
    dom.hint.parentElement.classList.toggle('hidden', !open()); dom.hint.textContent = t((exam() ? 'test.' : 'free.') + id);
    dom.benchCanvas.setAttribute('aria-label', t('act.' + id));
    show(dom.entry, testing); show(dom.nextBox, testing); show(dom.btnRecord, !exam());
    if (testing) renderEntry();
    renderSaid(); renderTip();
  }
  function renderSaid() {   // what just happened, in Play. In an investigation the child has to work out the answer.
    const b = bench(), id = act(); let said = '';
    if (!exam()) {
      if (id === 'ruler') said = b.lie === 'slant' ? t('see.slant') : t('see.ruler', { a: num(b.start, 'cm'), b: num(E.round(E.end(b), 0.1), 'cm') });
      if (id === 'angle' && !A.angle.wait(b)) said = t(b.shape === 'three' ? 'see.sharp' : b.shape === 'four' ? 'see.right' : 'see.wide', { a: num(b.arm, '°') });
      if (id === 'mix' && b.poured) said = t('see.mix', { a: num(b.cold), b: num(b.hot), c: num(E.shows(id, b), '°C') });
      if (id === 'tile' && b.laid === K.tiles(b)) { const l = K.longSide(b.wide, b.string), n = b.wide * l; said = t('see.tile', { a: num(b.wide), b: num(l), c: num(n) }) + (b.layers > 1 ? ' ' + t('see.cubes', { a: num(b.layers), b: num(n), c: num(n * b.layers) }) : ''); }
      if (id === 'spring' && b.marbles) said = t('see.spring', { a: num(b.marbles), b: num(E.round(A.spring.read(b) - K.BARE, 0.1), 'cm') });
      if (id === 'chance' && b.seed != null && play === 1) { const n = b.throws * b.kids, hits = K.run(b).paths.reduce((s, p) => s + p[p.length - 1], 0); said = t('see.chance', { a: num(n), b: num(hits), c: num(Math.round(hits / n * 100)) }); }
    }
    dom.did.textContent = said;
  }

  // ---------- Play ----------
  function record() {
    const id = act(), b = bench(), wait = waiting(id, b);
    if (wait) { toast(t(wait)); return; }
    state.notes[id].push(E.row(id, b, E.shows(id, b)));
    renderPlay(); showPlot(); drawPlot(); toast(t('toastRecorded'));
  }
  const shown = (id, o) => [num(o.value, A[id].unit)];
  const heads = id => [t('col.' + id)];
  function fillTable(head, body, id, all, full) {
    const first = E.about[id], more = full ? Object.keys(A[id].choices).filter(v => v !== first) : [];
    head.replaceChildren(el('tr', {}, ...[t('thing.name.' + first), ...more.map(v => t('thing.name.' + v)), ...heads(id)].map(h => el('th', { textContent: h }))));
    body.replaceChildren(...all.map(o => el('tr', { className: o.slips ? 'off' : '' }, ...[nameOf(first, o[first]), ...more.map(v => nameOf(v, o[v])), ...shown(id, o)].map(c => el('td', { textContent: c })))));
    if (!all.length) body.append(el('tr', {}, el('td', { colSpan: 9, textContent: t('noReadings') })));
  }
  function renderPlay() {
    const id = state.free;
    dom.tries.replaceChildren(...[0, 1].map(n => el('li', {}, el('span', { textContent: t(`try.${id}.${n}`) }))));
    dom.whyText.textContent = t('why.' + id);
    fillTable(dom.ledgerHead, dom.ledgerBody, id, state.notes[id], true);
  }

  // ---------- Investigate ----------
  function newExam(id) {
    const h = A[id].make(Math.random);
    state.exam = state.exams[id] = { id, run: Math.random(), h, step: 0, maxStep: 0, guess: null, locked: false, marks: {}, planned: false, checked: null, helped: false, bench: E.BENCH[id](h), rows: [], typed: '', misses: 0, tip: null, drawn: null, drawTip: null, bar: 0, done: false, ans: {}, result: null };
  }
  const openExam = id => { state.exam = state.exams[id]; if (!state.exam) newExam(id); };
  // The furthest step open now. Changing the table closes the graph and the questions again.
  function setLimit() { const e = state.exam; e.maxStep = !e.locked ? 0 : !e.planned ? 1 : E.missing(e.id, e.rows) ? 2 : e.done ? 4 : 3; }
  const toTop = () => { if (window.innerWidth <= 1020) window.scrollTo(0, 0); };
  function goStep(n) { const e = state.exam; if (n > e.maxStep) return; e.step = n; if (n === 3 && !e.drawn) e.drawn = E.drawnStart(e.id, e.rows); everything(); toTop(); }
  function lock() { const e = state.exam; if (e.guess == null) { toast(t('toastGuess')); return; } e.locked = true; setLimit(); goStep(1); }
  const things = e => A[e.id].things;
  const waiting = (id, b) => (id === 'chance' && play < 1 ? 'waitDone' : A[id].wait(b));
  function checkPlan() {
    const e = state.exam; e.checked = E.check(A[e.id], e.marks) || 'ok';
    if (e.checked !== 'ok') { renderExam(); return; }
    e.planned = true; setLimit(); goStep(2);
  }
  function said(tip) { if (exam()) state.exam.tip = tip; }
  function renderTip() {   // tip: [key] or ['slip', names of the things that changed]
    const e = state.exam, tip = exam() && e.step === 2 && e.tip;
    dom.tip.textContent = !tip ? '' : tip[0] === 'slip' ? t('slip', { a: list(tip[1].map(v => t('thing.name.' + v) + ': ' + nameOf(v, E.BENCH[e.id](e.h)[v]))) }) : t(tip[0]);
    dom.tip.classList.toggle('good', !!tip && tip[0] === 'tipGood');
  }
  function renderEntry() {
    const e = state.exam, id = e.id, good = E.counted(e.rows).length, need = A[id].need, miss = E.missing(id, e.rows);
    dom.lab0.textContent = t('read.' + id); if (dom.in0.value !== e.typed) dom.in0.value = e.typed;
    dom.dots.replaceChildren(...Array.from({ length: need }, (x, i) => el('i', { className: i < good ? 'on' : '' })), el('span', { textContent: t('dots', { a: num(Math.min(good, need)), b: num(need) }) }));
    dom.btnToPlot.disabled = !!miss;
  }
  function log() {
    const e = state.exam, b = e.bench, id = e.id, value = parseFloat(String(e.typed).replace('−', '-').replace(',', '.'));
    const wait = waiting(id, b), stop = tip => { e.tip = [tip]; renderTip(); };
    if (wait) return stop(wait);
    if (Number.isNaN(value)) return stop('waitRead');
    if (E.misread(id, b, value)) { e.misses++; return stop(e.misses > 2 ? 'readHelp' : E.hint(id, b, value)); }
    const o = E.row(id, b, value), key = E.about[id], others = e.rows.filter(q => q[key] !== o[key]), slips = E.unfair(id, o, e.h);
    if (slips.length) o.slips = slips;
    e.rows = E.sorted(id, [...others, o]);
    Object.assign(e, { typed: '', misses: 0, tip: slips.length ? ['slip', slips] : ['tipGood'], drawn: null, drawTip: null, bar: 0, done: false, ans: {}, result: null });
    setLimit(); renderExam(); renderControls();
  }
  // Uses the bench and reads it for the child, who still has to press "Add"
  const USE = { angle: b => { b.arm = Math.round(E.corner(b)); }, mix: b => { b.poured = true; }, tile: b => { b.laid = K.tiles(b); }, chance: b => { if (b.seed == null) throwAll(b); play = 1; } };
  function help() {
    const e = state.exam, b = e.bench, id = e.id; if (USE[id]) USE[id](b);
    const wait = A[id].wait(b);
    if (wait) { e.tip = [wait]; renderControls(); wake(); return; }
    seen = null; e.typed = String(E.shows(id, b)); e.helped = true; e.tip = ['tipHelp']; renderControls(); wake();
  }

  function renderExam() {
    const e = state.exam;
    if (!e) return;
    const id = e.id, p = A[id];
    document.body.dataset.step = e.step;
    dom.examTitle.textContent = t('act.' + id); 
    dom.stepper.querySelectorAll('.step').forEach(b => {
      const i = Number(b.dataset.step);
      b.classList.toggle('active', i === e.step); b.classList.toggle('done', i < e.maxStep && i !== e.step); b.disabled = i > e.maxStep;
      if (i === e.step) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
    for (let i = 0; i < 5; i++) show(dom['st' + i], i === e.step);

    // 1 Guess
    dom.selPractical.replaceChildren(...E.ORDER.map(q => new Option(t('act.' + q), q))); dom.selPractical.value = id;
    dom.aim.textContent = t('aim.' + id); dom.predText.textContent = t('q.' + id);
    [0, 1, 2].forEach(i => { dom['pred' + i].textContent = t(`q.${id}.${i}`); });
    document.querySelectorAll('input[name=pred]').forEach((r, i) => { r.checked = e.guess === i; r.disabled = e.locked; });
    dom.btnLock.textContent = t(e.locked ? 'btnNext' : 'btnLock');

    // 2 Plan
    dom.planText.textContent = t('planFair');
    const options = [['change', t('markChange')], ['same', t('markSame')]];
    dom.plan.replaceChildren(...things(e).map(v => el('div', { className: 'plan-row' }, el('b', { textContent: t('thing.name.' + v) }), seg(options, e.marks[v], m => { e.marks[v] = m; e.checked = null; renderExam(); }))));
    dom.checkMsg.textContent = e.checked && e.checked !== 'ok' ? t(e.checked, { a: t('thing.name.' + p.change) }) : '';

    // 3 Test
    fillTable(dom.examHead, dom.examBody, id, e.rows);
    // 4 Graph, 5 Explain
    if (e.step === 3) renderDrawing();
    if (e.step === 4) renderAnswers();
  }

  // ---------- drawing the graph ----------
  const good = () => E.counted(state.exam.rows);
  // Anything drawn anew closes the questions again
  function redo() { const e = state.exam; e.done = false; e.drawTip = null; e.ans = {}; e.result = null; setLimit(); renderDrawTip(); drawPlot(); }
  function renderDrawing() {
    const e = state.exam, id = e.id, p = A[id], n = clamp(e.bar, 0, good().length - 1), o = good()[n];
    const pull = (name, max, step, value, set) => group(name, slider(name, { min: 0, max, step, value, set: v => { set(v); redo(); } }));
    if (!p.line) {
      const name = t('barFor', { a: about(o), b: num(o.value, p.unit) });
      dom.plotText.textContent = t('graphBars'); dom.drawing.replaceChildren(pull(name, p.top, p.tick, e.drawn[n], v => { e.drawn[n] = v; }));
    } else if (!e.drawn.line) {   // first every point
      const put = (i, v) => { e.drawn.at[n][i] = v; };
      dom.plotText.textContent = t('graphPoints');
      dom.drawing.replaceChildren(el('div', { className: 'segmented nums' }, ...good().map((q, i) => press(el('button', { className: 'seg-btn', textContent: about(q), ariaLabel: t('barFor', { a: about(q), b: num(q.value, p.unit) }), onclick: () => { e.bar = i; renderDrawing(); drawPlot(); } }), i === n))),
        el('p', { className: 'ask', textContent: t('barFor', { a: t('thing.name.marbles') + ' ' + about(o), b: num(o.value, p.unit) }) }),
        pull(t('across'), p.across, 1, e.drawn.at[n][0], v => put(0, v)), pull(t('up'), p.top, p.tick, e.drawn.at[n][1], v => put(1, v)));
    } else {   // then the line, by its two ends
      dom.plotText.textContent = t('graphLine');
      dom.drawing.replaceChildren(...[0, 1].map(i => pull(t(i ? 'lineRight' : 'lineLeft'), p.top, p.tick, e.drawn.line[i], v => { e.drawn.line[i] = v; })));
    }
    renderDrawTip();
  }
  function renderDrawTip() {   // drawTip: positions of what is not right yet, or what is wrong with the line
    const e = state.exam, w = e.drawTip; dom.drawMsg.textContent = !w ? '' : typeof w === 'string' ? t('line.' + w) : t('drawWrong', { a: list(w.map(i => about(good()[i]))) });
  }
  function checkDrawing() {
    const e = state.exam, w = E.wrong(e.id, e.rows, e.drawn), p = A[e.id];
    if (w.length) { e.drawTip = w; e.bar = w[0]; if (p.line) e.drawn.line = null; renderDrawing(); drawPlot(); return; }
    e.drawTip = null;
    if (p.line) {
      if (!e.drawn.line) { e.drawn.line = [2, 2]; renderDrawing(); drawPlot(); toast(t('toastPoints')); return; }
      const off = E.wrongLine(e.id, e.rows, e.drawn.line);
      if (off) { e.drawTip = off; renderDrawTip(); return; }
    }
    e.done = true; setLimit(); goStep(4);
  }
  function helpDrawing() {
    const e = state.exam, line = A[e.id].line && e.drawn.line;
    if (line) e.drawn.line = E.bestLine(e.rows); else e.drawn = E.drawnRight(e.id, e.rows);
    e.drawTip = null; e.helped = true; renderDrawing(); drawPlot();
  }

  // ---------- the questions ----------
  const optionText = (q, v) => t(q.text + '.' + v);
  function renderAnswers() {
    const e = state.exam;
    dom.answers.replaceChildren(...E.asks(e.id, e.rows, e.drawn).map(q => {
      const id = 'ans-' + q.id, name = t(`ask.${e.id}.${q.id}`), clear = () => { if (e.result) { e.result = null; show(dom.examFeedback, false); show(dom.afterSubmit, false); renderActs(); } };
      if (q.of) return el('div', { className: 'answer', role: 'group', ariaLabel: name }, el('p', { textContent: name }), el('div', { className: 'picks' }, ...q.of.map(v => press(el('button', { className: 'pick', textContent: optionText(q, v), onclick: ev => { e.ans[q.id] = v; clear(); [...ev.target.parentElement.children].forEach(x => press(x, x === ev.target)); } }), e.ans[q.id] === v))));
      const inp = el('input', { type: 'number', id, className: 'input-ctrl', step: 'any', inputMode: 'decimal', value: e.ans[q.id] == null ? '' : e.ans[q.id] });
      inp.oninput = () => { e.ans[q.id] = inp.value; clear(); };
      return el('div', { className: 'answer' }, el('p', {}, el('label', { htmlFor: id, textContent: name })), inp);
    }));
    show(dom.examFeedback, !!e.result); show(dom.afterSubmit, !!e.result);
    if (e.result) renderFeedback();
  }
  function submit() {
    const e = state.exam, asks = E.asks(e.id, e.rows, e.drawn);
    if (asks.some(q => e.ans[q.id] == null || e.ans[q.id] === '')) { toast(t('toastAnswers')); return; }
    e.result = Object.assign({}, e.ans); renderAnswers(); renderActs(); dom.examFeedback.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
  }
  // Everything there is to say at the end: [text, true, false or null when it is neither right nor wrong]
  function report() {
    const e = state.exam, id = e.id, p = A[id], out = [];
    E.asks(id, e.rows, e.drawn).forEach(q => { const ok = E.right(q, e.result[q.id]), a = q.of ? optionText(q, q.right) : num(E.round(q.right, q.step || 1), q.unit); out.push([t(ok ? 'fbYes' : 'fbNo', { a }) + ' ' + t(`because.${id}.${q.id}`), ok]); });
    out.push([t(e.guess === p.right ? 'fbGuessYes' : 'fbGuessNo', { a: t(`q.${id}.${p.right}`) }), null]);
    if (e.rows.some(o => o.slips)) out.push([t('fbSlip'), null]);
    out.push([t('home.' + id), null]);
    return out;
  }
  function renderFeedback() {
    const r = report(), marks = r.filter(x => x[1] != null), n = marks.filter(x => x[1]).length;
    dom.examFeedback.replaceChildren(el('p', { className: 'ask', textContent: t(n === marks.length ? 'fbAll' : 'fbSome', { a: num(n), b: num(marks.length) }) }),
      ...r.map(([text, ok]) => el('p', { className: ok == null ? 'formula' : 'tip' + (ok ? ' good' : ''), textContent: (ok == null ? '' : ok ? '✓ ' : '• ') + text })));
  }
  function sheet() {
    const e = state.exam, T = [...dom.examHead.rows, ...dom.examBody.rows].map(r => [...r.cells].map(c => c.textContent).join('\t'));
    return [t('act.' + e.id), t('q.' + e.id), '', ...T, '', ...E.asks(e.id, e.rows, e.drawn).map(q => t(`ask.${e.id}.${q.id}`) + ' ' + (q.of ? optionText(q, e.result[q.id]) : e.result[q.id])), '', ...report().map(r => '- ' + r[0])].join('\n');
  }

  // ---------- graph ----------
  const COLORS = ['#0d5c6b', '#c4126a', '#e09a00', '#2f8ea0', '#8c5fc0', '#0b6b45', '#b3541e', '#46606a'];
  // The points and their line stay in sight for the questions, because the answers are read from them
  const hasPlot = () => !exam() || state.exam.step === 3 || (state.exam.step === 4 && !!A[state.exam.id].line);
  // `top`: the end of the axis. In Play some results need a taller graph than the investigation.
  function plotBox(p, count, tallest = 0) {
    const W = dom.plotCanvas.clientWidth, H = dom.plotCanvas.clientHeight, pad = { l: 46, r: 14, t: 26, b: 40 }, w = W - pad.l - pad.r, h = H - pad.t - pad.b, times = Math.max(1, Math.ceil(tallest / p.top)), top = p.top * times;
    return { W, H, pad, w, h, times, top, slot: w / Math.max(1, count), X: v => pad.l + v / p.across * w, Y: v => pad.t + h - v / top * h, U: x => (x - pad.l) / w * p.across, V: y => (pad.t + h - y) / h * top };
  }
  const plotted = () => (exam() ? good() : state.notes[act()].slice(A[act()].line ? -20 : -8));
  function drawPlot() {
    const c = plotCtx, W = dom.plotCanvas.clientWidth, H = dom.plotCanvas.clientHeight;
    if (!W || !hasPlot()) return;
    const cw = Math.round(W * dpr), ch = Math.round(H * dpr);
    if (dom.plotCanvas.width !== cw || dom.plotCanvas.height !== ch) { dom.plotCanvas.width = cw; dom.plotCanvas.height = ch; }
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
    const id = act(), p = A[id], pts = plotted(), b = plotBox(p, pts.length, Math.max(0, ...pts.map(o => o.value))), { pad } = b, right = pad.l + b.w, foot = pad.t + b.h, e = state.exam;
    const faint = 'rgba(13,92,107,.12)', strong = 'rgba(13,92,107,.38)', name = (s, x, y, w) => { c.font = '600 15px "OL Barlow", "Segoe UI", Roboto, "Noto Sans", sans-serif'; c.fillStyle = D.INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s.replace(/[\u2066\u2069]/g, ''), x, y, w); };
    c.fillStyle = '#fbfefd'; c.fillRect(pad.l, pad.t, b.w, b.h);
    for (let i = 0; i * p.grid <= p.top + 1e-9; i++) { const v = i * p.grid, big = Number.isInteger(v / p.major), y = b.Y(v * b.times); D.line(c, [[pad.l, y], [right, y]], big ? strong : faint, 1); if (big) D.text(c, String(v * b.times), pad.l - 7, y, 15, D.INK, 'right'); }
    D.text(c, id === 'chance' ? '%' : p.unit, pad.l - 7, 11, 15, '#46606a', 'right');
    if (p.line) drawPoints(c, p, b, pts, right, foot, name);
    else pts.forEach((o, i) => {
      const x = pad.l + (i + 0.5) * b.slot, w = Math.min(46, b.slot * 0.68), v = exam() ? e.drawn[i] || 0 : o.value, y = b.Y(v), on = exam() && i === e.bar;
      if (on) { c.fillStyle = 'rgba(255,201,74,.32)'; c.fillRect(pad.l + i * b.slot, pad.t, b.slot, b.h); }
      D.box(c, x - w / 2, y, w, Math.max(0, foot - y), 3, COLORS[i % COLORS.length]);
      if (exam()) { D.disc(c, x, y, on ? 10 : 7, '#fff'); D.disc(c, x, y, on ? 7 : 4.5, COLORS[i % COLORS.length]); }
      name(about(o), x, foot + 18, b.slot - 4);
    });
    D.line(c, [[pad.l, pad.t], [pad.l, foot], [right, foot]], D.INK, 2);
  }
  function drawPoints(c, p, b, pts, right, foot, name) {
    const e = state.exam, own = exam() ? e.drawn : null;
    for (let v = 0; v <= p.across; v++) { D.line(c, [[b.X(v), b.pad.t], [b.X(v), foot]], v % 5 ? 'rgba(13,92,107,.12)' : 'rgba(13,92,107,.38)', 1); D.text(c, String(v), b.X(v), foot + 11, 15, D.INK); }
    name(t('thing.name.marbles'), b.pad.l + b.w / 2, foot + 29, b.w);
    if (own && own.line) { D.line(c, [[b.X(0), b.Y(own.line[0])], [right, b.Y(own.line[1])]], D.PINK, 3); if (e.step === 3) own.line.forEach((v, i) => { D.disc(c, b.X(i * p.across), b.Y(v), 11, D.PINK); D.disc(c, b.X(i * p.across), b.Y(v), 6, '#fff'); }); }
    const spots = own ? own.at : pts.map(o => [o.marbles, o.value]), placing = own && !own.line;
    spots.forEach(([u, v], i) => {
      const x = b.X(u), y = b.Y(v), on = placing && i === e.bar;
      if (placing && !on && !u && !v) return;   // not placed yet
      if (on) { D.dashed(c, [[b.pad.l, y], [x, y], [x, foot]], '#c98a12', 1.6); D.disc(c, x, y, 11, 'rgba(255,201,74,.9)'); }
      D.disc(c, x, y, 5.5, '#0d5c6b');
    });
  }
  function bindPlot() {
    let drag = false;
    const at = ev => { const r = dom.plotCanvas.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
    let end = 0;   // the end of the line that is being moved
    const set = ev => {
      const e = state.exam, p = A[e.id], b = plotBox(p, good().length), [x, y] = at(ev), v = clamp(E.round(b.V(y), p.tick), 0, p.top);
      if (!p.line) e.drawn[e.bar] = v; else if (e.drawn.line) e.drawn.line[end] = v; else e.drawn.at[e.bar] = [clamp(Math.round(b.U(x)), 0, p.across), v];
      redo(); renderDrawing();
    };
    dom.plotCanvas.addEventListener('pointerdown', ev => {
      if (!exam() || state.exam.step !== 3) return;
      const e = state.exam, p = A[e.id], b = plotBox(p, good().length), [x] = at(ev);
      if (!p.line) e.bar = clamp(Math.floor((x - b.pad.l) / b.slot), 0, good().length - 1); else end = b.U(x) > p.across / 2 ? 1 : 0;
      drag = true; dom.plotCanvas.setPointerCapture(ev.pointerId); set(ev);
    });
    dom.plotCanvas.addEventListener('pointermove', ev => { if (drag) set(ev); });
    ['pointerup', 'pointercancel'].forEach(n => dom.plotCanvas.addEventListener(n, () => { if (drag) { drag = false; renderExam(); } }));
  }

  // ---------- modes and language ----------
  const won = id => { const e = state.exams[id]; return !!e && !!e.result && E.asks(id, e.rows, e.drawn).every(q => E.right(q, e.result[q.id])); };
  function renderActs() {
    dom.acts.replaceChildren(...E.ORDER.map(id => { const b = press(el('button', { className: 'act', onclick: () => choose(id) }, picture('act', id, 58, 66), el('span', { textContent: t('act.' + id) })), id === act()); if (won(id)) b.append(el('span', { className: 'won', textContent: '✓' })); return b; }));
    // on a phone the row slides: keep the open activity in the middle
    const a = dom.acts.querySelector('.active').getBoundingClientRect(), box = dom.acts.getBoundingClientRect(); dom.acts.scrollLeft += a.left - box.left - (box.width - a.width) / 2;
  }
  function choose(id) { if (exam()) openExam(id); else state.free = id; everything(); }
  function setMode(mode) {
    state.mode = mode; document.body.dataset.mode = mode;
    const ex = mode === 'exam';
    if (ex) openExam(state.exam ? state.exam.id : state.free);
    [[dom.tabExplore, !ex], [dom.tabExam, ex]].forEach(([b, on]) => press(b, on));
    show(dom.panelExam, ex); [dom.panelTry, dom.panelLedger].forEach(e => show(e, !ex));
    everything();
  }
  function everything() {
    Voice.stop(); rest(); sure = false; dom.btnNew.textContent = t('btnNew');
    renderActs(); renderPlay(); renderExam(); renderControls();
    (!exam() ? dom.plotFree : state.exam.step === 4 ? dom.plotAnswer : dom.plotExam).append(dom.plotCanvas); show(dom.plotCanvas, hasPlot()); showPlot();
    dom.plotCanvas.style.touchAction = exam() && state.exam.step === 3 ? 'none' : 'pan-y';
    wake(); drawPlot();
  }
  const showPlot = () => show(dom.panelPlot, !exam() && state.notes[act()].length > 0);
  function applyLanguage() {
    I18N.apply(STR, state.lang);
    document.title = I18N.plain(STR, state.lang, 'appTitle');
    renderVoice(); everything();
  }
  function renderVoice() { document.querySelectorAll('.say').forEach(b => show(b, Voice.canSay(state.lang))); }

  function bind() {
    dom.langSelect.addEventListener('change', e => { state.lang = e.target.value; I18N.save(state.lang); applyLanguage(); });
    [dom.tabExplore, dom.tabExam].forEach(b => b.addEventListener('click', () => { if (state.mode !== b.dataset.mode) setMode(b.dataset.mode); }));
    document.querySelectorAll('.say').forEach(b => {
      b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" stroke="none"/><path d="M16 9q2 3 0 6M18.5 6.5q4 5.5 0 11" fill="none" stroke-width="2" stroke-linecap="round"/></svg>';
      b.addEventListener('click', () => Voice.say([b.dataset.say === 'hint' && exam() ? dom.benchAsk.textContent : '', dom[b.dataset.say].textContent, b.dataset.say === 'aim' ? [dom.predText, dom.pred0, dom.pred1, dom.pred2].map(x => x.textContent).join('. ') : ''].join(' '), state.lang));
    });
    Voice.onVoices(renderVoice);
    dom.btnRecord.addEventListener('click', record);
    dom.btnClear.addEventListener('click', () => { state.notes[act()] = []; renderPlay(); showPlot(); drawPlot(); });
    document.querySelectorAll('input[name=pred]').forEach((r, i) => r.addEventListener('change', () => { state.exam.guess = i; }));
    // A tap by accident must not wipe a child's work, so the button asks once more.
    dom.btnNew.addEventListener('click', () => {
      if (state.exam.maxStep && !sure) { sure = true; dom.btnNew.textContent = t('btnSure'); return; }
      newExam(state.exam.id); everything(); toast(t('toastNew'));
    });
    dom.stepper.addEventListener('click', e => { const b = e.target.closest('.step'); if (b && !b.disabled) goStep(Number(b.dataset.step)); });
    dom.btnLock.addEventListener('click', lock); dom.btnCheck.addEventListener('click', checkPlan);
    dom.btnAuto.addEventListener('click', () => { const e = state.exam; e.marks = E.plan(A[e.id]); e.checked = null; e.helped = true; renderExam(); toast(t('toastShown')); });
    dom.in0.addEventListener('input', () => { state.exam.typed = dom.in0.value; });
    dom.in0.addEventListener('keydown', e => { if (e.key === 'Enter') log(); });
    dom.btnLog.addEventListener('click', log); dom.btnHelp.addEventListener('click', help);
    dom.btnToPlot.addEventListener('click', () => goStep(3)); dom.btnDrawn.addEventListener('click', checkDrawing); dom.btnDrawHelp.addEventListener('click', helpDrawing);
    dom.btnSubmit.addEventListener('click', submit);
    dom.btnCopy.addEventListener('click', () => { try { navigator.clipboard.writeText(sheet()).then(() => toast(t('toastCopied')), () => toast(t('toastCopyFailed'))); } catch (x) { toast(t('toastCopyFailed')); } });
    bindPlot();
  }

  // ---------- start ----------
  I18N.menu(dom.langSelect, STR, state.lang);
  const link = /^#(practical|try)-(\w+)$/.exec(location.hash), wanted = link && A[link[2]] ? link[2] : null;   // the library links to one activity
  // On a reload the child goes on where they were, not back to the link
  const sameTab = !!history.state || document.wasDiscarded || performance.getEntriesByType('navigation').some(n => n.type === 'reload');
  if (wanted) state.free = wanted;
  bind(); setMode('explore'); resize(); applyLanguage();
  // Raise v when the shape of state.exam changes, so that older saved work is not opened.
  // The link is not given to OfflineSave: it would drop the work saved for the other activities.
  window.OfflineSave.start({
    name: 'chance', v: 1, link: null, explore: !!link && link[1] === 'try',
    pack: () => state.exam && { exam: state.exam, others: E.ORDER.map(id => state.exams[id]).filter(e => e && e !== state.exam) },
    open(work, on) {
      [work.exam, ...work.others].forEach(e => { if (!A[e.id]) throw new Error('unknown activity'); state.exams[e.id] = e; });
      state.exam = work.exam; if (on) setMode('exam'); else renderActs();
    },
    again() { newExam(state.exam.id); everything(); toast(t('toastNew')); }
  });
  if (wanted && !sameTab && link[1] === 'practical') {
    openExam(wanted); setMode('exam');
    const kept = document.getElementById('kept');   // it speaks of saved work, and this activity has none yet
    if (kept && !state.exam.maxStep) kept.remove();
  }
  new ResizeObserver(resize).observe(dom.bench);
  new ResizeObserver(() => drawPlot()).observe(dom.plotCanvas);
  if (document.fonts && document.fonts.load) document.fonts.load('600 14px "OL Barlow"').then(resize, () => {});
  window.chance = { state, K, E };   // for the browser checks
})();
