/* Kitchen and water lab: controls, graph and the investigations.
   Science comes from KitchenKernel, plans and marking from KitchenPracticals, pictures from KitchenDraw.
   All text comes from the JSON block with id "i18n". */
(function () {
  const K = window.KitchenKernel, E = window.KitchenPracticals, D = window.KitchenDraw, Voice = window.OfflineVoice;
  const STR = window.OfflinePack.unpack(JSON.parse(document.getElementById('i18n').textContent));
  const I18N = window.OfflineI18n, A = E.ACTIVITIES;
  const dom = {};
  document.querySelectorAll('[id]').forEach(e => { dom[e.id] = e; });

  /* free: the activity open in Play, with its bench in `benches` and its results in `notes`
     exam: the investigation that is open; exams keeps one for each activity, so that going to another one loses nothing */
  const state = { lang: I18N.saved(STR), mode: 'explore', free: E.ORDER[0], benches: {}, notes: {}, exam: null, exams: {} };
  E.ORDER.forEach(id => { state.benches[id] = E.BENCH[id]({}); state.notes[id] = []; });
  state.benches.filter.filter = 'cloth';

  // ---------- text ----------
  const t = (key, vars) => I18N.text(STR, state.lang, key, vars);
  const num = (x, unit) => { const s = String(x).replace('-', '−') + (unit ? ' ' + unit : ''); return I18N.info(state.lang).dir === 'rtl' ? '\u2066' + s + '\u2069' : s; };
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
  const LOOK = { filter: 'filter', thing: 'thing', liquid: 'liquid' };   // choices shown as pictures
  // The name of one choice, such as "Cotton wool", 2 or "200 g"
  const nameOf = (what, v) => (typeof v === 'number' ? num(v, { ice: 'g', time: 'min' }[what]) : t(what + '.' + v));
  const about = o => nameOf(E.about[act()], o[E.about[act()]]);

  // ---------- painting ----------
  let scene = D.TALL, k = 1, dpr = 1, asked = false, clock = 0, last = 0, running = false, move = null, names = false, sure = false;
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
  function animate(what, seconds) { move = calm ? null : { what, seconds, from: clock, act: act() }; wake(); }
  const heating = b => act() === 'heat' && (running || (b.goal != null && b.pot.t < b.goal * 60 - 0.01));
  function tick(now) {
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)), b = bench(); last = now; clock += dt; asked = false;
    if (heating(b)) {   // one minute on the kitchen clock passes in a second
      const was = K.stage(b.pot, E.boils(b)); let s = dt * 60;
      if (b.goal != null) s = Math.min(s * 1.4, b.goal * 60 - b.pot.t);
      b.pot = K.warm(b.pot, K.FLAMES[b.flame], s, E.boils(b));
      const dry = b.pot.water + b.pot.ice < 8;
      if (!exam()) trace(b);
      if (dry) { running = false; b.goal = null; }
      if (dry || !heating(b)) { if (b.goal != null) b.pot.t = Math.round(b.pot.t); b.goal = null; renderControls(); drawPlot(); } else if (was !== K.stage(b.pot, E.boils(b))) renderSaid();
    }
    if (move && (move.act !== act() || clock - move.from >= move.seconds)) move = null;
    paint();
    if (move || heating(b)) wake();
  }
  function paint() {
    const b = bench(), id = act(), v = { time: calm ? 0 : clock, on: id === 'heat' && heating(b), act: move && move.what, p: move ? (clock - move.from) / move.seconds : null, names };
    ctx.clearRect(0, 0, scene.w, scene.h);
    D.bench(ctx, scene, id, b, v, t);
  }

  // ---------- parts of the controls ----------
  const button = (cls, text, f) => el('button', { className: 'btn ' + cls, textContent: text, onclick: f });
  const press = (e, on) => { e.classList.toggle('active', on); e.setAttribute('aria-pressed', on); return e; };
  const seg = (options, now, f) => el('div', { className: 'segmented' }, ...options.map(([v, name]) => press(el('button', { className: 'seg-btn', textContent: name, onclick: () => f(v) }), v === now)));
  const group = (name, body) => el('div', { className: 'group' + (body.className === 'segmented' ? ' inline' : '') }, el('p', { className: 'group-name', textContent: name }), body);
  function picture(kind, id, w = 78, h = 46) { const c = el('canvas', { width: w * 2, height: h * 2 }), q = c.getContext('2d'); q.scale(2, 2); D.thumb(q, w, h, kind, id); return c; }
  function tiles(kind, options, now, f) { return el('div', { className: 'tiles' }, ...options.map(v => press(el('button', { className: 'tile', onclick: () => f(v) }, picture(kind, v), el('span', { textContent: t(kind + '.' + v) })), v === now))); }
  function slider(name, { min, max, step, value, set }) {
    const r = el('input', { type: 'range', min, max, step, value, ariaLabel: name }), go = v => { r.value = clamp(v, min, max); set(Number(r.value)); };
    r.oninput = () => go(Number(r.value));
    return el('div', { className: 'slide' }, el('button', { className: 'btn', textContent: '−', ariaLabel: '− ' + name, onclick: () => go(Number(r.value) - step) }), r, el('button', { className: 'btn', textContent: '+', ariaLabel: '+ ' + name, onclick: () => go(Number(r.value) + step) }));
  }

  // ---------- controls under the bench ----------
  function change(what, v) {
    const b = bench();
    // colours already on the papers belong to the liquid that made them, so they are worked out before anything changes
    if (act() === 'colour' && what !== 'strips' && b.dipped) { b.used = E.papers(b); b.dipped = false; }
    b[what] = v;
    if (act() === 'filter') { b.ran = false; b.level = 0; }
    if (what === 'ice') freshPot(b);
    if (what === 'thing') animate('join', 0.35);
    said(null); renderControls(); wake();
  }
  function freshPot(b) { running = false; b.goal = null; b.pot = K.pot(b.ice); if (!exam()) state.trace = []; }
  const rows = id => {   // the choices of a bench as rows of buttons, with the pictures first
    const p = A[id], b = bench(), out = [];
    for (const what in p.choices) {
      const more = exam() ? (id === 'colour' && what === 'liquid' ? ['mystery'] : []) : what === E.about[id] ? p.extra || [] : [], all = p.choices[what].concat(more), set = v => change(what, v);
      out.push(group(t('thing.name.' + what), LOOK[what] ? tiles(LOOK[what], all, b[what], set) : seg(all.map(v => [v, nameOf(what, v)]), b[what], set)));
    }
    return out;
  };
  const CONTROLS = {
    filter(b) {
      const out = [...rows('filter')];
      if (!b.ran) out.push(button('btn-primary', t('btnPour'), () => { b.ran = true; b.level = 0; animate('pour', 3.6); renderControls(); }));
      else out.push(group(t('tubeWater'), slider(t('tubeWater'), { min: 0, max: K.TUBE, step: 1, value: b.level, set: v => { b.level = v; wake(); } })));
      return out;
    },
    sort(b) {
      const step = what => { const [s, key] = K.act(b.s, what); b.s = s; b.pan = null; b.did = key; animate(what, 1.1); renderControls(); };
      return [
        el('div', { className: 'btn-row' }, ...['magnet', 'water', 'stir', 'filter', 'heat'].map(q => button('', t('do.' + q), () => step(q)))),
        group(t('weigh'), seg(E.PARTS.map(q => [q, t('part.' + q)]), b.pan, q => { b.pan = q; b.did = null; animate('weigh', 0.7); renderControls(); })),
        button('btn-small', t('btnMixAgain'), () => { Object.assign(b, E.BENCH.sort(exam() ? state.exam.h : {}), { did: null }); renderControls(); wake(); })
      ];
    },
    wire: () => rows('wire'),
    colour(b) {
      return [...rows('colour'),
        button('btn-primary', t('btnDip'), () => { if (b.dipped) b.used = E.papers(b); if (b.strips === 'new') b.used = null; b.dipped = true; animate('dip', 1.2); renderControls(); }),
        button('btn-small', t(names ? 'btnHide' : 'btnNames'), () => { names = !names; renderControls(); wake(); })];
    },
    heat(b) {
      const out = rows('heat'), busy = heating(b);
      if (!exam()) out.push(group(t('thing.name.place'), seg(A.heat.places.map(v => [v, t('place.' + v)]), b.place, v => { b.place = v; freshPot(b); renderControls(); wake(); })));
      const go = exam() ? button('btn-primary', t('btnTwo'), () => { b.goal = Math.round(b.pot.t / 60) + A.heat.step; state.exam.tip = null; renderControls(); wake(); })
        : button('btn-primary', t(running ? 'btnOff' : 'btnLight'), () => { running = !running; renderControls(); wake(); });
      go.disabled = exam() && busy;
      out.push(el('div', { className: 'btn-row' }, go, button('btn-small', t('btnIce'), () => { freshPot(b); renderControls(); wake(); drawPlot(); })));
      return out;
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
  function renderSaid() {   // what just happened. In an investigation the child has to work out the answer.
    const b = bench(), id = act(); let key = null;
    if (open() && id === 'sort') key = b.did;
    if (!exam() && id === 'heat') key = b.pot.water + b.pot.ice < 8 ? 'stage.dry' : 'stage.' + K.stage(b.pot, E.boils(b));
    if (!exam() && id === 'wire' && b.thing) key = E.passes(b);
    dom.did.textContent = key ? t(key) : '';
  }

  // ---------- Play ----------
  state.trace = [];
  const trace = b => { const l = state.trace, m = b.pot.t / 60; if (!l.length || m - l[l.length - 1][0] > 0.12) { l.push([m, b.pot.T]); drawPlot(); } };
  function record() {
    const id = act(), b = bench(), wait = id === 'filter' && b.ran && b.level > 0 ? null : A[id].wait(b);
    if (wait) { toast(t(wait)); return; }
    const v = A[id].read(b);
    state.notes[id].push(E.row(id, b, id === 'colour' ? v : Math.round(v)));
    renderPlay(); showPlot(); drawPlot(); toast(t('toastRecorded'));
  }
  const shown = (id, o) => (id === 'colour' ? o.value.map((v, i) => t('col.' + E.PAPERS[i] + '.' + v)) : [num(o.value, A[id].unit)]);
  const heads = id => (id === 'colour' ? E.PAPERS.map(q => t('paper.' + q)) : [t('col.' + id)]);
  function fillTable(head, body, id, all, full) {
    const first = E.about[id], more = full ? Object.keys(A[id].choices).filter(v => v !== first && v !== 'strips') : [];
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
    state.exam = state.exams[id] = { id, run: Math.random(), h, step: 0, maxStep: 0, guess: null, locked: false, marks: {}, planned: false, checked: null, helped: false, bench: E.BENCH[id](h), rows: [], typed: '', picks: [null, null, null], misses: 0, tip: null, drawn: null, drawTip: null, bar: 0, done: false, ans: {}, result: null };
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
  const numeric = id => id !== 'colour';
  const swatch = (paper, v) => { const i = el('i', { className: 'dot' }); i.style.background = `rgb(${K.paperRGB(paper, v)})`; return i; };
  function renderEntry() {
    const e = state.exam, id = e.id, good = E.counted(e.rows).length, need = A[id].need, miss = E.missing(id, e.rows);
    show(dom.numField, numeric(id)); show(dom.strips, !numeric(id)); dom.entry.classList.toggle('many', !numeric(id));
    dom.lab0.textContent = t('read.' + id); if (dom.in0.value !== e.typed) dom.in0.value = e.typed;
    dom.strips.replaceChildren(...(numeric(id) ? [] : E.PAPERS.map((q, i) => { const s = seg([0, 1].map(v => [v, t(`col.${q}.${v}`)]), e.picks[i], v => { e.picks[i] = v; renderEntry(); }); [...s.children].forEach((b, v) => b.prepend(swatch(q, v))); return el('div', { className: 'paper-row' }, el('span', { textContent: t('paper.' + q) }), s); })));
    dom.dots.replaceChildren(...Array.from({ length: need }, (x, i) => el('i', { className: i < good ? 'on' : '' })), el('span', { textContent: t('dots', { a: num(Math.min(good, need)), b: num(need) }) }));
    dom.needNote.textContent = miss && miss !== 'more' ? t(miss) : ''; dom.btnToPlot.disabled = !!miss;
  }
  function log() {
    const e = state.exam, b = e.bench, id = e.id, p = A[id], value = numeric(id) ? parseFloat(String(e.typed).replace('−', '-').replace(',', '.')) : e.picks;
    const wait = p.wait(b), stop = tip => { e.tip = [tip]; renderTip(); };
    if (wait) return stop(wait);
    if (numeric(id) ? Number.isNaN(value) : value.includes(null)) return stop('waitRead');
    if (E.misread(id, b, value)) { e.misses++; return stop(e.misses > 1 ? 'readHelp' : 'readAgain.' + id); }
    const o = E.row(id, b, numeric(id) ? value : value.slice()), key = E.about[id], others = e.rows.filter(q => q[key] !== o[key]), slips = E.slips(id, others, o);
    if (slips.length) o.slips = slips;
    e.rows = id === 'heat' ? [...others, o].sort((x, y) => x.time - y.time) : [...others, o];
    Object.assign(e, { typed: '', picks: [null, null, null], misses: 0, tip: slips.length ? ['slip', slips] : ['tipGood'], drawn: null, drawTip: null, bar: 0, done: false, ans: {}, result: null });
    setLimit(); renderExam(); renderControls();
  }
  function help() {   // reads the instrument for the child, who still has to press "Add"
    const e = state.exam, b = e.bench, id = e.id;
    if (id === 'filter' && b.ran) b.level = clamp(Math.round(K.seeDepth(E.ntu(b))), 1, K.TUBE);
    const wait = A[id].wait(b);
    if (wait) { e.tip = [wait]; renderTip(); return; }
    if (numeric(id)) e.typed = String(Math.round(A[id].read(b))); else e.picks = E.turned(b);
    e.helped = true; e.tip = ['tipHelp']; renderControls(); wake();
  }

  function renderExam() {
    const e = state.exam;
    if (!e) return;
    const id = e.id, p = A[id];
    document.body.dataset.step = e.step;
    dom.examTitle.textContent = t('act.' + id); dom.stepShow.textContent = t(p.graph === 'shelf' ? 'stepSort' : 'stepGraph');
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
    dom.planText.textContent = t(p.change ? 'planFair' : 'planTools');
    const options = p.change ? [['change', t('markChange')], ['same', t('markSame')]] : ['magnet', 'filter', 'heat'].map(q => [q, t('tool.name.' + q)]);
    dom.plan.replaceChildren(...things(e).map(v => el('div', { className: 'plan-row' }, el('b', { textContent: t((p.change ? 'thing.name.' : 'part.') + v) }), seg(options, e.marks[v], m => { e.marks[v] = m; e.checked = null; renderExam(); }))));
    dom.checkMsg.textContent = e.checked && e.checked !== 'ok' ? t(e.checked, { a: p.change ? t('thing.name.' + p.change) : '' }) : '';

    // 3 Test
    fillTable(dom.examHead, dom.examBody, id, e.rows);
    // 4 Graph, 5 Explain
    if (e.step === 3) renderDrawing();
    if (e.step === 4) renderAnswers();
  }

  // ---------- drawing the graph, or sorting the liquids ----------
  const good = () => E.counted(state.exam.rows);
  function renderDrawing() {
    const e = state.exam, id = e.id, p = A[id], n = clamp(e.bar, 0, good().length - 1), redo = () => { e.done = false; e.drawTip = null; e.ans = {}; e.result = null; setLimit(); renderDrawTip(); drawPlot(); };
    const set = (i, v) => { e.drawn[i] = v; redo(); };
    dom.plotText.textContent = t('graph.' + p.graph);
    if (p.graph === 'bars') {
      const o = good()[n], name = t('barFor', { a: about(o), b: num(o.value, p.unit) });
      dom.drawing.replaceChildren(el('p', { className: 'group-name', textContent: name }), slider(name, { min: 0, max: p.top, step: p.tick, value: e.drawn[n], set: v => set(n, v) }));
    } else if (p.graph === 'flat') {
      dom.drawing.replaceChildren(...['flatMelt', 'flatBoil'].map((q, i) => { const g = group(t(q), slider(t(q), { min: -10, max: 110, step: 1, value: e.drawn[i], set: v => set(i, v) })), dot = el('i', { className: 'dot' }); dot.style.background = LINES[i]; g.firstChild.prepend(dot); return g; }));
    } else {
      dom.drawing.replaceChildren(...good().map((o, i) => el('div', { className: 'card-row' }, picture('liquid', o.liquid), el('div', {}, el('b', { textContent: about(o) + ' ' }), ...o.value.map((v, j) => { const s = swatch(E.PAPERS[j], v); s.title = t(`col.${E.PAPERS[j]}.${v}`); return s; })),
        seg(E.KINDS.map(q => [q, t('kind.' + q)]), e.drawn[i], v => { set(i, v); renderDrawing(); }))));
    }
    renderDrawTip();
  }
  function renderDrawTip() {   // drawTip: positions of what is not right yet
    const e = state.exam, w = e.drawTip; dom.drawMsg.textContent = !w ? '' : t(A[e.id].graph === 'flat' ? 'flatWrong' : 'drawWrong', { a: list(w.map(i => (A[e.id].graph === 'flat' ? t(['flatMelt', 'flatBoil'][i]) : about(good()[i])))) });
  }
  function checkDrawing() {
    const e = state.exam, w = E.wrong(e.id, e.rows, e.drawn);
    if (w.length) { e.drawTip = w; if (A[e.id].graph === 'bars') e.bar = w[0]; renderDrawing(); drawPlot(); return; }
    e.drawTip = null; e.done = true; setLimit(); goStep(4);
  }
  function helpDrawing() { const e = state.exam; e.drawn = E.drawnRight(e.id, e.rows); e.drawTip = null; e.helped = true; renderDrawing(); drawPlot(); }

  // ---------- the questions ----------
  const PREFIX = { filter: 'filter', part: 'part', kind: 'kind', drink: 'opt', taste: 'opt', socket: 'opt', made: 'made', where: 'where' };
  const optionText = (q, v) => t(PREFIX[q.text] + '.' + v), unitOf = id => (id === 'wire' ? '' : A[id].unit);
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
    E.asks(id, e.rows, e.h).forEach(q => { const ok = E.right(q, e.result[q.id]), a = q.of ? optionText(q, q.right) : num(Math.round(q.right), unitOf(id)); out.push([t(ok ? 'fbYes' : 'fbNo', { a }) + ' ' + t(`because.${id}.${q.id}`), ok]); });
    out.push([t(e.guess === p.right ? 'fbGuessYes' : 'fbGuessNo', { a: t(`q.${id}.${p.right}`) }), null]);
    if (id === 'sort') out.push([t('fbMix', { a: num(e.h.mix.iron, 'g'), b: num(e.h.mix.sand, 'g'), c: num(e.h.mix.salt, 'g') }), null]);
    if (id === 'heat') out.push([t('fbPlace', { a: num(e.h.place, 'm'), b: num(Math.round(K.boilsAt(e.h.place)), '°C') }), null]);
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
  const LINES = ['#c4126a', '#0d5c6b'], COLORS = ['#0d5c6b', '#c4126a', '#e09a00', '#2f8ea0', '#8c5fc0', '#0b6b45', '#b3541e', '#46606a', '#d3174f', '#177789'];
  const hasPlot = () => (exam() ? state.exam.step === 3 && A[act()].graph !== 'shelf' : A[act()].graph !== 'shelf');
  function plotBox(p, count) {
    const W = dom.plotCanvas.clientWidth, H = dom.plotCanvas.clientHeight, bars = p.graph === 'bars', low = bars ? 0 : -10, pad = { l: 46, r: 12, t: 26, b: bars ? 40 : 34 }, w = W - pad.l - pad.r, h = H - pad.t - pad.b;
    return { W, H, pad, w, h, low, bars, slot: w / Math.max(1, count), Y: v => pad.t + h - (v - low) / (p.top - low) * h, V: y => low + (pad.t + h - y) / h * (p.top - low) };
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
    const major = p.major || 20;
    for (let v = b.low; v <= p.top; v += b.bars ? p.tick : 5) { const big = v % major === 0; D.line(c, [[pad.l, b.Y(v)], [right, b.Y(v)]], big ? 'rgba(13,92,107,.38)' : 'rgba(13,92,107,.12)', 1); if (big) D.text(c, String(v).replace('-', '−'), pad.l - 7, b.Y(v), 15, D.INK, 'right'); }
    D.text(c, p.unit, pad.l - 7, 11, 15, '#46606a', 'right');
    if (b.bars) pts.forEach((o, i) => {
      const x = pad.l + (i + 0.5) * b.slot, w = Math.min(46, b.slot * 0.68), v = exam() ? e.drawn[i] || 0 : o.value, y = b.Y(Math.min(p.top, v)), on = exam() && i === e.bar;
      if (on) { c.fillStyle = 'rgba(255,201,74,.32)'; c.fillRect(pad.l + i * b.slot, pad.t, b.slot, b.h); }
      D.box(c, x - w / 2, y, w, Math.max(0, foot - y), 3, COLORS[i % COLORS.length]);
      if (exam()) { D.disc(c, x, y, on ? 10 : 7, '#fff'); D.disc(c, x, y, on ? 7 : 4.5, COLORS[i % COLORS.length]); }
      const q = o[E.about[id]], kind = LOOK[E.about[id]]; c.save();
      if (kind) { const s = Math.min(b.slot - 2, 52); c.beginPath(); c.rect(x - s / 2, foot + 3, s, 36); c.clip(); c.translate(x - s / 2, foot + 5 + (34 - s * 0.59) / 2); c.scale(s / 78, s / 78); c.drawImage(picture(kind, q), 0, 0, 78, 46); } else D.text(c, t('part.' + q), x, foot + 18, 15, D.INK, 'center', getComputedStyle(document.body).fontFamily);
      c.restore();
    });
    else {
      const now = exam() ? pts.map(o => [o.time, o.value]) : state.trace, most = Math.max(20, ...now.map(q => q[0])), X = m => pad.l + m / (Math.ceil(most / 5) * 5) * b.w;
      for (let m = 0; m <= Math.ceil(most / 5) * 5; m += 5) { D.line(c, [[X(m), pad.t], [X(m), foot]], 'rgba(13,92,107,.2)', 1); D.text(c, String(m), X(m), foot + 13, 15, D.INK); }
      D.text(c, 'min', right, foot + 27, 14, '#46606a', 'right');
      if (now.length > 1) D.line(c, now.map(q => [X(q[0]), b.Y(q[1])]), '#e09a00', 3);
      if (exam()) { now.forEach(q => { D.disc(c, X(q[0]), b.Y(q[1]), 6.5, '#fff'); D.disc(c, X(q[0]), b.Y(q[1]), 5, D.INK); }); e.drawn.forEach((v, i) => { D.line(c, [[pad.l, b.Y(v)], [right, b.Y(v)]], LINES[i], 3); D.disc(c, right - 14 - i * 34, b.Y(v), 11, LINES[i]); D.disc(c, right - 14 - i * 34, b.Y(v), 5, '#fff'); }); }
      else if (now.length) { const q = now[now.length - 1]; D.disc(c, X(q[0]), b.Y(q[1]), 6, LINES[0]); }
    }
    D.line(c, [[pad.l, pad.t], [pad.l, foot], [right, foot]], D.INK, 2);
  }
  function bindPlot() {
    let drag = false;
    const at = ev => { const r = dom.plotCanvas.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
    const set = ev => {
      const e = state.exam, p = A[e.id], b = plotBox(p, good().length), v = clamp(Math.round(b.V(at(ev)[1]) / (b.bars ? p.tick : 1)) * (b.bars ? p.tick : 1), b.low, p.top);
      e.drawn[e.bar] = v; e.done = false; e.drawTip = null; e.ans = {}; e.result = null; setLimit(); renderDrawing(); drawPlot();
    };
    dom.plotCanvas.addEventListener('pointerdown', ev => {
      if (!exam() || state.exam.step !== 3) return;
      const e = state.exam, b = plotBox(A[e.id], good().length), [x, y] = at(ev);
      if (b.bars) e.bar = clamp(Math.floor((x - b.pad.l) / b.slot), 0, good().length - 1);
      else { const d = e.drawn.map(v => Math.abs(b.Y(v) - y)); if (Math.min(...d) > 50) return; e.bar = d[0] <= d[1] ? 0 : 1; }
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
  function choose(id) { running = false; if (exam()) openExam(id); else state.free = id; everything(); }
  function setMode(mode) {
    running = false; state.mode = mode; document.body.dataset.mode = mode;
    const ex = mode === 'exam';
    if (ex) openExam(state.exam ? state.exam.id : state.free);
    [[dom.tabExplore, !ex], [dom.tabExam, ex]].forEach(([b, on]) => press(b, on));
    show(dom.panelExam, ex); [dom.panelTry, dom.panelLedger].forEach(e => show(e, !ex));
    everything();
  }
  function everything() {
    Voice.stop(); move = null; sure = false; dom.btnNew.textContent = t('btnNew');
    renderActs(); renderPlay(); renderExam(); renderControls();
    (exam() ? dom.plotExam : dom.plotFree).append(dom.plotCanvas); show(dom.plotCanvas, hasPlot()); showPlot();
    dom.plotCanvas.style.touchAction = exam() ? 'none' : 'pan-y';
    wake(); drawPlot();
  }
  const showPlot = () => show(dom.panelPlot, !exam() && hasPlot() && (act() === 'heat' || state.notes[act()].length > 0));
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
    name: 'kitchen', v: 1, link: null, explore: !!link && link[1] === 'try',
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
  window.kitchen = { state, K, E };   // for the browser checks
})();
