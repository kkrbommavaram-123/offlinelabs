/* Balance, pulleys and ramps: controls, graph and the investigations.
   Science comes from BalanceKernel, plans and marking from BalancePracticals, pictures from BalanceDraw.
   All text comes from the JSON block with id "i18n". */
(function () {
  const K = window.BalanceKernel, E = window.BalancePracticals, D = window.BalanceDraw, Voice = window.OfflineVoice;
  const STR = window.OfflinePack.unpack(JSON.parse(document.getElementById('i18n').textContent));
  const I18N = window.OfflineI18n, A = E.ACTIVITIES;
  const dom = {};
  document.querySelectorAll('[id]').forEach(e => { dom[e.id] = e; });

  /* free: the activity open in Play, with its bench in `benches` and its results in `notes`
     exam: the investigation that is open; exams keeps one for each activity, so that going to another one loses nothing */
  const state = { lang: I18N.saved(STR), mode: 'explore', free: E.ORDER[0], benches: {}, notes: {}, exam: null, exams: {} };
  E.ORDER.forEach(id => { state.benches[id] = E.BENCH[id]({}); state.notes[id] = []; });
  Object.assign(state.benches.seesaw, { place: 2, blocks: 3 });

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
  const LOOK = { parcel: 'parcel', surface: 'surface' };   // choices shown as pictures
  // The name of one choice, such as "Sandpaper", 2 or "20 cm"
  const UNITS = { load: 'N', length: 'cm', height: 'cm', rope: 'cm' };
  const nameOf = (what, v) => (typeof v === 'number' ? num(v, UNITS[what]) : t(what + '.' + v));
  const about = o => nameOf(E.about[act()], o[E.about[act()]]);

  // ---------- painting ----------
  let scene = D.TALL, k = 1, dpr = 1, asked = false, last = 0, sure = false, beam = { tilt: 0, turn: 0 }, since = null;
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
  /* What moves is not part of the saved work: `beam` is the swinging seesaw, `since` the seconds since a block began to slide
     (null when it lies still). After a reload everything is shown at rest. */
  const rest = () => { beam = { tilt: act() === 'seesaw' ? K.restsAt(E.beam(bench())) : 0, turn: 0 }; since = null; };
  const go = () => { since = calm ? null : 0; wake(); };
  function tick(now) {
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)), b = bench(), id = act(); last = now; asked = false;
    let busy = false;
    if (id === 'seesaw') {
      const s = E.beam(b), to = K.restsAt(s);
      if (calm) beam = { tilt: to, turn: 0 };
      for (let i = 0; i < 12 && !calm; i++) beam = K.swing(beam, s, dt / 12);
      busy = Math.abs(beam.tilt - to) > 0.002 || Math.abs(beam.turn) > 0.004;
      if (!busy) beam = { tilt: to, turn: 0 };
    }
    if (since != null) {   // slides are shown at 0.6 of their real speed, so that a child can follow them
      since += dt * 0.6; busy = true;
      if (id === 'slide' ? K.track(b, b.extra, since).done : since > 3) { since = null; busy = false; if (id === 'slide') renderControls(); }
    }
    paint();
    if (busy) wake();
  }
  function paint() {
    const b = bench(), id = act(), still = id === 'tilt' ? (E.slides(b) ? 99 : null) : null;
    ctx.clearRect(0, 0, scene.w, scene.h);
    D.bench(ctx, scene, id, b, { tilt: beam.tilt, slideT: since == null ? still : since }, t);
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
    const b = bench(), id = act(); b[what] = v; since = null;
    if (id === 'pulley') b.rope = 0;
    if (id === 'slope') b.way = 0;
    if (id === 'tilt') b.angle = 0;
    if (id === 'slide') b.gone = false;
    said(null); renderControls(); wake();
  }
  const rows = id => {   // the choices of a bench as rows of buttons, with the thing to test first
    const p = A[id], b = bench(), set = what => v => change(what, v);
    return Object.keys(p.choices).map(what => group(t('thing.name.' + what), LOOK[what] ? tiles(LOOK[what], p.choices[what], b[what], set(what)) : seg(p.choices[what].map(v => [v, nameOf(what, v)]), b[what], set(what))));
  };
  const slide = (key, max, value, set) => group(t(key), slider(t(key), { min: 0, max, step: 1, value, set: v => { set(v); said(null); renderTip(); renderSaid(); wake(); } }));
  const CONTROLS = {
    seesaw: b => [slide('hang', 12, b.blocks, v => { b.blocks = v; }), ...rows('seesaw')],
    pulley: b => [slide('pullRope', E.LIFT * b.ropes, b.rope, v => { b.rope = v; }), ...rows('pulley')],
    slope: b => [slide('pullCart', b.length, b.way, v => { b.way = v; }), ...rows('slope')],
    tilt: b => [slide('lift', 50, b.angle, v => { const was = E.slides(b); b.angle = v; if (!E.slides(b)) since = null; else if (!was) go(); }), ...rows('tilt')],
    slide(b) {
      const start = button('btn-primary', t(b.gone ? 'btnBack' : 'btnGo'), () => { b.gone = !b.gone; since = null; said(null); if (b.gone) go(); renderControls(); wake(); });
      start.disabled = since != null;
      return [start, ...rows('slide')];
    }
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
      if (id === 'seesaw') { const s = E.beam(b), n = K.net(s); said = n ? t(n > 0 ? 'see.heavy' : 'see.light') : t('see.level', { a: num(s.weight), b: num(s.loadAt), c: num(s.blocks), d: num(s.place), e: num(s.blocks * s.place) }); }
      if (id === 'pulley' && b.rope) said = t('see.pulley', { a: num(b.ropes), b: num(b.rope, 'cm'), c: num(Math.round(b.rope / b.ropes), 'cm') });
      if (id === 'slope' && b.way) said = t(b.way < b.length ? 'see.slope' : 'see.top');
      if (id === 'tilt') said = t(E.slides(b) ? 'see.slides' : 'see.holds');
    }
    dom.did.textContent = said;
  }

  // ---------- Play ----------
  function record() {
    const id = act(), b = bench(), wait = waiting(id, b);
    if (wait) { toast(t(wait)); return; }
    state.notes[id].push(E.row(id, b, Math.round(A[id].read(b))));
    renderPlay(); showPlot(); drawPlot(); toast(t('toastRecorded'));
  }
  // The lab fills in the length of rope by itself; the pull is the child's own reading
  const shown = (id, o) => [num(o.value, A[id].unit), ...(id === 'pulley' ? [nameOf('rope', o.rope)] : [])];
  const heads = id => [t('col.' + id), ...(id === 'pulley' ? [t('nRope')] : [])];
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
  function checkPlan() {
    const e = state.exam; e.checked = E.check(A[e.id], e.marks) || 'ok';
    if (e.checked !== 'ok') { renderExam(); return; }
    e.planned = true; setLimit(); goStep(2);
  }
  function said(tip) { if (exam()) state.exam.tip = tip; }
  function renderTip() {   // tip: [key] or ['slip', names of the things that changed]
    const e = state.exam, tip = exam() && e.step === 2 && e.tip;
    dom.tip.textContent = !tip ? '' : tip[0] === 'slip' ? t('slip', { a: list(tip[1].map(v => t('thing.name.' + v))) }) : t(tip[0]);
    dom.tip.classList.toggle('good', !!tip && tip[0] === 'tipGood');
  }
  function renderEntry() {
    const e = state.exam, id = e.id, good = E.counted(e.rows).length, need = A[id].need, miss = E.missing(id, e.rows);
    dom.lab0.textContent = t('read.' + id); if (dom.in0.value !== e.typed) dom.in0.value = e.typed;
    dom.dots.replaceChildren(...Array.from({ length: need }, (x, i) => el('i', { className: i < good ? 'on' : '' })), el('span', { textContent: t('dots', { a: num(Math.min(good, need)), b: num(need) }) }));
    dom.btnToPlot.disabled = !!miss;
  }
  const waiting = (id, b) => (since != null && id === 'slide' ? 'waitSlide' : A[id].wait(b));
  function log() {
    const e = state.exam, b = e.bench, id = e.id, value = parseFloat(String(e.typed).replace('−', '-').replace(',', '.'));
    const wait = waiting(id, b), stop = tip => { e.tip = [tip]; renderTip(); };
    if (wait) return stop(wait);
    if (Number.isNaN(value)) return stop('waitRead');
    if (E.misread(id, b, value)) { e.misses++; return stop(e.misses > 1 ? 'readHelp' : 'readAgain.' + id); }
    const o = E.row(id, b, value), key = E.about[id], others = e.rows.filter(q => q[key] !== o[key]), slips = E.unfair(id, others, o, e.h);
    if (slips.length) o.slips = slips;
    e.rows = E.sorted(id, [...others, o]);
    Object.assign(e, { typed: '', misses: 0, tip: slips.length ? ['slip', slips] : ['tipGood'], drawn: null, drawTip: null, bar: 0, done: false, ans: {}, result: null });
    setLimit(); renderExam(); renderControls();
  }
  // Uses the bench and reads it for the child, who still has to press "Add"
  const USE = {
    seesaw: b => { const n = K.blocksFor(b.place, E.weighs(b), b.loadAt); if (n != null) b.blocks = n; }, pulley: b => { b.rope = E.LIFT * b.ropes; }, slope: b => { b.way = b.length; },
    tilt: b => { b.angle = Math.ceil(E.slips(b)); since = null; }, slide: b => { b.gone = true; since = null; }
  };
  function help() {
    const e = state.exam, b = e.bench, id = e.id; USE[id](b);
    const wait = A[id].wait(b);
    if (wait) { e.tip = [wait]; renderControls(); wake(); return; }
    e.typed = String(Math.round(A[id].read(b))); e.helped = true; e.tip = ['tipHelp']; renderControls(); wake();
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
  function renderDrawing() {
    const e = state.exam, id = e.id, p = A[id], n = clamp(e.bar, 0, good().length - 1), redo = () => { e.done = false; e.drawTip = null; e.ans = {}; e.result = null; setLimit(); renderDrawTip(); drawPlot(); };
    const set = (i, v) => { e.drawn[i] = v; redo(); };
    dom.plotText.textContent = t('graphBars');
    const o = good()[n], name = t('barFor', { a: about(o), b: num(o.value, p.unit) });
    dom.drawing.replaceChildren(el('p', { className: 'group-name', textContent: name }), slider(name, { min: 0, max: p.top, step: p.tick, value: e.drawn[n], set: v => set(n, v) }));
    renderDrawTip();
  }
  function renderDrawTip() {   // drawTip: positions of what is not right yet
    const e = state.exam, w = e.drawTip; dom.drawMsg.textContent = !w ? '' : t('drawWrong', { a: list(w.map(i => about(good()[i]))) });
  }
  function checkDrawing() {
    const e = state.exam, w = E.wrong(e.id, e.rows, e.drawn);
    if (w.length) { e.drawTip = w; e.bar = w[0]; renderDrawing(); drawPlot(); return; }
    e.drawTip = null; e.done = true; setLimit(); goStep(4);
  }
  function helpDrawing() { const e = state.exam; e.drawn = E.drawnRight(e.id, e.rows); e.drawTip = null; e.helped = true; renderDrawing(); drawPlot(); }

  // ---------- the questions ----------
  const optionText = (q, v) => t(q.text + '.' + v);
  function renderAnswers() {
    const e = state.exam;
    dom.answers.replaceChildren(...E.asks(e.id, e.rows, e.h).map(q => {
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
    const e = state.exam, asks = E.asks(e.id, e.rows, e.h);
    if (asks.some(q => e.ans[q.id] == null || e.ans[q.id] === '')) { toast(t('toastAnswers')); return; }
    e.result = Object.assign({}, e.ans); renderAnswers(); renderActs(); dom.examFeedback.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
  }
  // Everything there is to say at the end: [text, true, false or null when it is neither right nor wrong]
  function report() {
    const e = state.exam, id = e.id, p = A[id], out = [];
    E.asks(id, e.rows, e.h).forEach(q => { const ok = E.right(q, e.result[q.id]), a = q.of ? optionText(q, q.right) : num(Math.round(q.right), q.unit); out.push([t(ok ? 'fbYes' : 'fbNo', { a }) + ' ' + t(`because.${id}.${q.id}`), ok]); });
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
    return [t('act.' + e.id), t('q.' + e.id), '', ...T, '', ...E.asks(e.id, e.rows, e.h).map(q => t(`ask.${e.id}.${q.id}`) + ' ' + (q.of ? optionText(q, e.result[q.id]) : e.result[q.id])), '', ...report().map(r => '- ' + r[0])].join('\n');
  }

  // ---------- graph ----------
  const COLORS = ['#0d5c6b', '#c4126a', '#e09a00', '#2f8ea0', '#8c5fc0', '#0b6b45', '#b3541e', '#46606a'];
  const hasPlot = () => !exam() || state.exam.step === 3;
  function plotBox(p, count) {
    const W = dom.plotCanvas.clientWidth, H = dom.plotCanvas.clientHeight, pad = { l: 46, r: 12, t: 26, b: 40 }, w = W - pad.l - pad.r, h = H - pad.t - pad.b;
    return { W, H, pad, w, h, slot: w / Math.max(1, count), Y: v => pad.t + h - v / p.top * h, V: y => (pad.t + h - y) / h * p.top };
  }
  const plotted = () => (exam() ? good() : state.notes[act()].slice(-8));
  function drawPlot() {
    const c = plotCtx, W = dom.plotCanvas.clientWidth, H = dom.plotCanvas.clientHeight;
    if (!W || !hasPlot()) return;
    const cw = Math.round(W * dpr), ch = Math.round(H * dpr);
    if (dom.plotCanvas.width !== cw || dom.plotCanvas.height !== ch) { dom.plotCanvas.width = cw; dom.plotCanvas.height = ch; }
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
    const id = act(), p = A[id], pts = plotted(), b = plotBox(p, pts.length), { pad } = b, right = pad.l + b.w, foot = pad.t + b.h, e = state.exam;
    c.fillStyle = '#fbfefd'; c.fillRect(pad.l, pad.t, b.w, b.h);
    for (let v = 0; v <= p.top; v += p.tick) { const big = v % p.major === 0; D.line(c, [[pad.l, b.Y(v)], [right, b.Y(v)]], big ? 'rgba(13,92,107,.38)' : 'rgba(13,92,107,.12)', 1); if (big) D.text(c, String(v), pad.l - 7, b.Y(v), 15, D.INK, 'right'); }
    D.text(c, p.unit, pad.l - 7, 11, 15, '#46606a', 'right');
    pts.forEach((o, i) => {
      const x = pad.l + (i + 0.5) * b.slot, w = Math.min(46, b.slot * 0.68), v = exam() ? e.drawn[i] || 0 : o.value, y = b.Y(Math.min(p.top, v)), on = exam() && i === e.bar;
      if (on) { c.fillStyle = 'rgba(255,201,74,.32)'; c.fillRect(pad.l + i * b.slot, pad.t, b.slot, b.h); }
      D.box(c, x - w / 2, y, w, Math.max(0, foot - y), 3, COLORS[i % COLORS.length]);
      if (exam()) { D.disc(c, x, y, on ? 10 : 7, '#fff'); D.disc(c, x, y, on ? 7 : 4.5, COLORS[i % COLORS.length]); }
      const q = o[E.about[id]], kind = LOOK[E.about[id]]; c.save();
      if (kind) { const s = Math.min(b.slot - 2, 52); c.beginPath(); c.rect(x - s / 2, foot + 3, s, 36); c.clip(); c.translate(x - s / 2, foot + 5 + (34 - s * 0.59) / 2); c.scale(s / 78, s / 78); c.drawImage(picture(kind, q), 0, 0, 78, 46); } else D.text(c, q + (UNITS[E.about[id]] ? ' ' + UNITS[E.about[id]] : ''), x, foot + 18, 16, D.INK);
      c.restore();
    });
    D.line(c, [[pad.l, pad.t], [pad.l, foot], [right, foot]], D.INK, 2);
  }
  function bindPlot() {
    let drag = false;
    const at = ev => { const r = dom.plotCanvas.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
    const set = ev => {
      const e = state.exam, p = A[e.id], b = plotBox(p, good().length), v = clamp(Math.round(b.V(at(ev)[1]) / p.tick) * p.tick, 0, p.top);
      e.drawn[e.bar] = v; e.done = false; e.drawTip = null; e.ans = {}; e.result = null; setLimit(); renderDrawing(); drawPlot();
    };
    dom.plotCanvas.addEventListener('pointerdown', ev => {
      if (!exam() || state.exam.step !== 3) return;
      const e = state.exam, b = plotBox(A[e.id], good().length), [x] = at(ev);
      e.bar = clamp(Math.floor((x - b.pad.l) / b.slot), 0, good().length - 1);
      drag = true; dom.plotCanvas.setPointerCapture(ev.pointerId); set(ev);
    });
    dom.plotCanvas.addEventListener('pointermove', ev => { if (drag) set(ev); });
    ['pointerup', 'pointercancel'].forEach(n => dom.plotCanvas.addEventListener(n, () => { if (drag) { drag = false; renderExam(); } }));
  }

  // ---------- modes and language ----------
  const won = id => { const e = state.exams[id]; return !!e && !!e.result && E.asks(id, e.rows, e.h).every(q => E.right(q, e.result[q.id])); };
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
    (exam() ? dom.plotExam : dom.plotFree).append(dom.plotCanvas); show(dom.plotCanvas, hasPlot()); showPlot();
    dom.plotCanvas.style.touchAction = exam() ? 'none' : 'pan-y';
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
    dom.benchCanvas.addEventListener('click', ev => {   // a tap on the beam hangs the blocks at that mark
      const r = dom.benchCanvas.getBoundingClientRect(), p = act() === 'seesaw' && open() ? D.markAt(scene, (ev.clientX - r.left) / k, (ev.clientY - r.top) / k) : null;
      if (p) change('place', p);
    });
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
    name: 'balance', v: 1, link: null, explore: !!link && link[1] === 'try',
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
  window.balance = { state, K, E };   // for the browser checks
})();
