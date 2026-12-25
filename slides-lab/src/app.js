/* Prepared slides: the choices under the eyepiece, the notebook, Practical Mode and the puzzles.
   What can be seen comes from SlidesKernel, hidden slides and marking from SlidesPracticals, the pictures from ScopeSlides and ScopeDraw (microscope-lab) with the painters of paint.js.
   All text comes from the JSON block with id "i18n". */
(function () {
  const K = window.SlidesKernel, E = window.SlidesPracticals, S = window.ScopeSlides, O = window.ScopeKernel, D = window.ScopeDraw, P = E.PRACTICALS, I18N = window.OfflineI18n;
  const STR = window.OfflinePack.unpack(JSON.parse(document.getElementById('i18n').textContent));
  O.OBJECTIVES.push({ m: 100, na: 0.95, wd: 130, par: 0 }); O.brightness = () => 1;   // the oil lens; the lamp is always set well here
  const dom = {};
  document.querySelectorAll('[id]').forEach(e => { dom[e.id] = e; });
  const T = K.LETTERS.split(''), SEED = 7, LENSES = [40, 100, 400, 1000];
  const start = type => ({ type, x: 0, y: 0, f: K.START[type], part: null });
  const state = { lang: I18N.saved(STR), mode: 'explore', free: start('par'), exam: null };
  const exam = () => state.mode === 'exam', prac = () => P[state.exam.id], w = () => state.exam.w, spot = () => (exam() ? state.exam.view : state.free);   // spot: where the microscope looks: x, y and f, the width of the picture in µm
  const open = () => !exam() || state.exam.step === 2;   // the bench can be used
  const letter = v => T.includes(v);

  // ---------- text ----------
  const t = (key, vars) => I18N.text(STR, state.lang, key, vars).replace(/(\d) (?=(?:mm|µm)(?![A-Za-z]))/g, '$1\u00a0');
  const showSheet = window.OfflineSheet.start({ t: (key, vars) => t(key, vars), data: () => sheetData() });
  const showTest = window.OfflineTest.start({   // a teacher's test (shared/testmode.js)
    name: 'slides', practicals: /*@UNKNOWNS@*/, t: (key, vars) => t(key, vars), exam: () => state.exam, data: () => sheetData(), notes: () => { const v = verdicts(); return v.lines.map(x => x.title + '. ' + x.out.join(' ')).concat(v.notes); },
    make: (id, rnd) => P[id].make(rnd), begin: (id, h) => { newExam(id, h); everything(); }
  });
  function toast(msg) { dom.toast.textContent = msg; dom.toast.classList.add('show'); clearTimeout(toast.timer); toast.timer = setTimeout(() => dom.toast.classList.remove('show'), 3000); }
  function el(tag, props, ...kids) { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k != null)); return e; }
  const rtl = () => I18N.info(state.lang).dir === 'rtl', show = (e, on) => e.classList.toggle('hidden', !on), list = a => a.join(rtl() ? '، ' : ', '), low = s => s.charAt(0).toLocaleLowerCase(state.lang) + s.slice(1), said = v => t('say.' + v);
  const didText = r => (r.w.cell ? t('cell', { u: r.w.cell }) : list([t('slide', { u: r.w.slide }), low(t('look.' + r.w.look))]));   // what was looked at for one row

  // ---------- the microscope ----------
  const TALL = { w: 390, h: 456, eye: { x: 195, y: 188, r: 180 } }, WIDE = { w: 650, h: 440, eye: { x: 430, y: 220, r: 209 } };
  const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let scene = TALL, scale = 1, dpr = 1, asked = false, kept = {};
  const bg = dom.benchRoom.getContext('2d'), ctx = dom.benchCanvas.getContext('2d');
  // The bench as the kernel knows it, and its slide. The last slide is kept, because it takes a moment to make one.
  const bench = () => (exam() ? prac().bench(state.exam.h, w()) : { type: state.free.type, seed: SEED });
  function slide(b = bench()) { const key = JSON.stringify([b.type, b.seed, b.o]); if (kept.key !== key) kept = { key, s: S.slide(b.type, b.seed, Object.assign({ rot: Math.PI }, b.o)) }; return kept.s; }   // turned half round, so that the picture stands the right way up, as in a camera
  function eye() { const v = spot(), obj = K.lens(v.f), b = bench(); return { obj, zoom: O.field(O.OBJECTIVES[obj]) / v.f, x: v.x, y: v.y, z: O.sharpAt(O.OBJECTIVES[obj], 0), z0: 0, iris: 0.6, lamp: 1, key: b.type, dark: exam() && state.exam.step < 2 }; }
  function resize() {
    const W = dom.bench.clientWidth; if (!W) return;
    scene = W >= 560 ? WIDE : TALL; dom.bench.classList.toggle('wide', scene === WIDE); scale = W / scene.w; dpr = Math.min(navigator.deviceMemory <= 2 ? 1.5 : 2, window.devicePixelRatio || 1);
    [dom.benchCanvas, dom.benchRoom].forEach(c => { c.width = Math.round(W * dpr); c.height = Math.round(scene.h * scale * dpr); });
    [bg, ctx].forEach(c => c.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0)); D.stand(bg, scene); D.forget(); wake();
    const g = scene.eye; Object.assign(dom.viewHit.style, { left: (g.x - g.r) * scale + 'px', top: (g.y - g.r) * scale + 'px', width: 2 * g.r * scale + 'px', height: 2 * g.r * scale + 'px' });
  }
  function wake() { if (!asked) { asked = true; requestAnimationFrame(draw); } }
  function draw() {
    asked = false; ctx.clearRect(0, 0, scene.w, scene.h); const s = slide(), o = eye(), v = spot(), h = exam() && state.exam.h;
    if (!exam() && v.part && v.at) { const [x, y] = s.world(...v.at); o.pin = { x, y, text: t('part.' + v.part) }; }
    D.paintEye(ctx, scene, s, o, Math.round(2 * scene.eye.r * scale * Math.min(dpr, 1.6)), []);
    if (h && h.order && !o.dark) s.cells.filter(c => c.tag != null).forEach(c => { const q = D.toView(scene, o, ...s.world(c.x, c.y)), r = (c.R + 5) * D.unit(scene, o); D.tag(ctx, scene, q.x, q.y - r, T[c.tag], T[c.tag] === w().cell); });
    if (h && h.up && !o.dark) [['A', -1], ['B', 1]].forEach(([u, d]) => D.tag(ctx, scene, scene.eye.x, scene.eye.y + d * (scene.eye.r - 19) + 13, u));
    D.info(ctx, scene, { type: s.type, lens: LENSES[o.obj], zoom: o.zoom, um: v.f, name: exam() ? w().slide || '' : '', dark: o.dark });
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function look(x, y, f) { const v = spot(), far = K.START[slide().type] * 0.62; v.f = clamp(f, K.CLOSEST, K.WIDEST); v.x = clamp(x, -far, far); v.y = clamp(y, -far, far); wake(); }
  const zoom = k => { const v = spot(); look(v.x, v.y, v.f * k); renderZoom(); };
  function where(place) { const s = slide(); return s.world(...(Array.isArray(place) ? place : s.find[place] || s.spots[place])); }
  const goTo = (place, f) => look(...where(place), f);
  // Practical Mode: choosing what to look at moves the slide there, as a teacher would who sets up the microscope
  function aim() { const b = bench(), v = K.VIEW[b.type][b.look]; if (b.cell) goTo('stage' + b.order[T.indexOf(b.cell)], v[1]); else goTo(...v); }
  function find(part) { const v = state.free; goTo(part, K.field(v.type, part)); v.part = part; v.at = slide().find[part]; everything(); }
  function tap(q) {
    const g = scene.eye; if (Math.hypot(q.x - g.x, q.y - g.y) > g.r || exam()) return; const v = state.free, s = slide(), p = D.toSlide(scene, eye(), q.x, q.y), at = s.local(p.x, p.y), part = s.part(...at);
    v.part = part; v.at = part ? at : null; everything(); if (!part) toast(t('toastEmpty'));
  }

  // ---------- panels ----------
  function chips(f, values, now, name, act) {
    const big = values.every(letter), box = el('div', { className: 'chips' + (big ? '' : ' words') }, ...values.map(v => { const b = el('button', { className: 'chip', type: 'button', onclick: () => act(v) }, big ? el('b', { textContent: v }) : name(v)); b.dataset.v = v; b.setAttribute('aria-pressed', v === now); return b; }));
    return el('div', { className: 'row-' + f }, el('span', { className: 'flow-label', textContent: t('f.' + f) }), box);
  }
  // Another choice moves the slide. The same choice again brings the place back after the student has moved away.
  function choose(f, v) { w()[f] = v; dom.selRead.value = ''; aim(); everything(); }
  function setType(type) { state.free = start(type); everything(); }
  // Explore Mode on a wide screen: the choices beside the bench. Otherwise they stand under it.
  const broad = matchMedia('(min-width: 1021px)');
  function place() {
    const side = broad.matches && !exam(); show(dom.panelParts, side); if ((dom.live.parentNode === dom.parts) === side) return;
    if (side) dom.parts.append(dom.kindBox, dom.live); else { dom.under.prepend(dom.kindBox); dom.real.before(dom.live); }
  }
  function renderZoom() { const i = K.lens(spot().f); [...dom.lenses.children].forEach((b, j) => b.setAttribute('aria-pressed', j === i)); dom.btnOut.disabled = spot().f >= K.WIDEST; dom.btnIn.disabled = spot().f <= K.CLOSEST; }
  function renderBench() {
    const v = state.free, group = K.groupOf(v.type); place(); show(dom.tools, open()); show(dom.kindBox, !exam());
    dom.selKind.replaceChildren(...Object.keys(K.GROUPS).map(g => new Option(t('kind.' + g), g))); dom.selKind.value = group;
    const on = document.activeElement, held = dom.live.contains(on) ? on.parentNode.parentNode.className + ' [data-v="' + on.dataset.v + '"]' : null;   // for students who use the keyboard
    dom.live.replaceChildren(...(exam() ? prac().fields.map(([f, l]) => chips(f, l, w()[f], x => t('look.' + x), x => choose(f, x))) : [
      K.GROUPS[group].length > 1 ? chips('type', K.GROUPS[group], v.type, x => t('type.' + x), setType) : '', chips('part', Object.keys(slide().find), v.part, x => t('part.' + x), find)]));
    if (held) { const b = dom.live.querySelector('.' + held); if (b) b.focus({ preventScroll: true }); }
    dom.hint.textContent = t(exam() ? 'hintLook' : 'about.' + v.type); dom.real.textContent = t(exam() ? 'hintAgain' : 'hintMove');
    // Explore Mode says what a part is. In Practical Mode the student tells it from the picture.
    const told = exam() && state.exam.told ? K.reading(bench()) : null;
    dom.seen.replaceChildren(...(told ? [el('b', { textContent: said(told) })] : !exam() && v.part ? [el('b', { textContent: t('part.' + v.part) }), el('p', { textContent: t('does.' + v.part) })] : []));
    renderZoom(); wake();
  }
  function renderEntry() {
    const e = state.exam; show(dom.entry, exam() && e.step === 2); if (!exam()) return;
    const was = dom.selRead.value, l = K.says(bench()); dom.doing.textContent = didText({ w: e.w });
    dom.selRead.replaceChildren(new Option(t('pick'), ''), ...l.map(v => new Option(said(v), v))); dom.selRead.value = l.includes(was) ? was : ''; dom.chkRead.checked = e.told;
  }
  function everything() { renderBench(); renderEntry(); renderExam(); }
  function applyLanguage() { I18N.apply(STR, state.lang); document.title = I18N.plain(STR, state.lang, 'appTitle'); everything(); }

  // ---------- Practical Mode ----------
  function newExam(id, given) {
    const h = given || P[id].make(Math.random);
    state.exam = { id, run: Math.random(), h, step: 0, maxStep: 0, pred: null, setup: null, checked: null, passed: false, helped: false, told: false, w: Object.fromEntries(P[id].fields.map(([f, v]) => [f, v[0]])), view: { x: 0, y: 0, f: 1000 }, rows: [], answers: {}, result: null };
    document.querySelectorAll('input[name=pred], input[name=cfg]').forEach(x => { x.checked = false; }); dom.selRead.value = ''; if (exam()) aim();
  }
  const enough = () => state.exam.rows.length >= prac().need;
  function setLimit() { const e = state.exam; e.maxStep = e.passed ? (enough() ? 3 : 2) : e.pred ? 1 : 0; }
  const toTop = () => { if (window.innerWidth <= 1020) window.scrollTo(0, 0); };
  function goStep(n) { const e = state.exam; if (n > e.maxStep) return; e.step = n; everything(); toTop(); }
  function lock() { const x = document.querySelector('input[name=pred]:checked'); if (!x) { toast(t('toastPredict')); return; } state.exam.pred = { pick: Number(x.value) }; setLimit(); goStep(1); }
  function checkSetup() {
    const e = state.exam; e.checked = e.setup == null ? 'chkEmpty' : e.setup === prac().cfg ? 'ok' : 'cfg.' + e.id + '.no'; renderExam(); if (e.checked !== 'ok') return;
    e.passed = true; setLimit(); goStep(2); toast(t('toastReady'));
  }
  function helpSetup() { const e = state.exam; e.setup = prac().cfg; e.checked = null; e.helped = true; renderExam(); toast(t('toastAuto')); }
  function logRow() {
    const e = state.exam, v = dom.selRead.value; if (!v) { toast(t('toastSee')); return; }
    const row = E.row(e.id, e.h, e.w, v); if (e.rows.some(r => E.same([r.w, r.read], [row.w, row.read]))) { toast(t('toastSame')); return; }
    e.rows.push(row); dom.selRead.value = ''; e.result = null; setLimit(); everything(); toast(t('toastRow', { n: e.rows.length }));
  }
  function undo() { const e = state.exam; e.rows.pop(); e.result = null; setLimit(); everything(); }
  function submit() { const e = state.exam; if (prac().ask(e.h).some(([q]) => e.answers[q] == null || e.answers[q] === '')) { toast(t('toastAnswers')); return; } e.result = Object.assign({}, e.answers); renderExam(); }

  const label = q => t('ask.' + state.exam.id + '.' + (letter(q) ? 'u' : q), { u: q });
  const choice = v => (letter(v) || v === 'A' || v === 'B' ? v : t((K.groupOf(v) ? 'type.' : 'a.') + v)), showAnswer = m => (m.num ? String(m.truth) : choice(m.truth)), showGot = m => (m.num ? String(Number(m.got)).replace('-', '−') : choice(m.got));
  function renderExam() {
    const ex = exam(), e = state.exam; show(dom.panelExam, ex); if (!e) return;
    const p = prac(), step = e.step, ask = p.ask(e.h); document.body.dataset.step = step; dom.examTitle.textContent = t('p.' + e.id);
    dom.stepper.querySelectorAll('.step').forEach(b => {
      const i = Number(b.dataset.step);
      b.classList.toggle('active', i === step); b.classList.toggle('done', i < e.maxStep && i !== step); b.disabled = i > e.maxStep;
      if (i === step) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
    for (let i = 0; i < 4; i++) show(dom['st' + i], i === step);
    show(dom.records, step >= 2); show(dom.after2, step === 2);

    // 1 Predict
    dom.selPractical.replaceChildren(...Object.keys(P).map(id => new Option(t('p.' + id), id))); dom.selPractical.value = e.id;
    dom.aim.textContent = t('aim.' + e.id); dom.predText.textContent = t('q.' + e.id); [0, 1, 2].forEach(i => { dom['pred' + i].textContent = t('q.' + e.id + '.' + i); });
    document.querySelectorAll('#predQ input, #btnLock').forEach(x => { x.disabled = !!e.pred; });

    // 2 Set up
    dom.cfgText.textContent = t('cfg.' + e.id); document.querySelectorAll('#cfgQ input').forEach((x, i) => { dom['cfg' + i].textContent = t('cfg.' + e.id + '.' + i); x.checked = e.setup === i; x.disabled = e.passed; });
    dom.checkMsg.textContent = e.checked && e.checked !== 'ok' ? t(e.checked) : '';

    // 3 Look
    dom.measText.textContent = t('meas.' + e.id); dom.examHead.replaceChildren(el('tr', {}, ...heads().map(x => el('th', { textContent: x }))));
    dom.examBody.replaceChildren(...(e.rows.length ? e.rows.map((r, i) => el('tr', {}, ...cells(r, i).map(y => el('td', { textContent: y })))) : [el('tr', {}, el('td', { colSpan: 3, textContent: t('noRows') }))]));
    dom.btnUndo.disabled = !e.rows.length; dom.btnToCalc.disabled = !enough(); dom.needNote.textContent = enough() ? t('needDone') : t('needMore', { n: p.need - e.rows.length }); dom.needNote.className = 'note' + (enough() ? ' ok' : '');

    // 4 Conclude
    dom.calcText.textContent = t('calc.' + e.id);
    if (dom.answers.dataset.run !== String(e.run) + state.lang) {   // the boxes stay while the student types
      dom.answers.dataset.run = String(e.run) + state.lang;
      dom.answers.replaceChildren(...ask.map(([q, a]) => {
        const id = 'ans-' + q, num = typeof a === 'string', x = num ? el('input', { className: 'input-ctrl', id, type: 'number', step: '1', inputMode: 'numeric' }) : el('select', { className: 'input-ctrl', id }, new Option(t('pick'), ''), ...a.map(v => new Option(choice(v), v)));
        x.oninput = () => { e.answers[q] = x.value; }; return el('div', { className: 'field' }, el('label', { className: 'field-label', htmlFor: id, textContent: label(q) }), x);
      }));
    }
    ask.forEach(([q]) => { const x = document.getElementById('ans-' + q); if (x !== document.activeElement) x.value = e.answers[q] == null ? '' : e.answers[q]; });
    show(dom.examFeedback, !!e.result); show(dom.afterSubmit, !!e.result); if (e.result) renderFeedback();
    showSheet(e.result ? e.id : null); showTest();
  }
  const heads = () => ['#', t('colDid'), t('colSaw')], cells = (r, i) => [String(i + 1), didText(r), said(r.read)];
  const helpText = h => t(h.k, { u: h.u, w: h.w && low(t(h.w)) });
  function verdicts() {
    const e = state.exam, x = Object.assign({}, e, { answers: e.result }), marks = E.mark(x);
    const lines = marks.map(m => {
      const out = m.right ? [t(!m.proved ? 'fbLucky' : m.know ? 'fbRight' : 'fbProved')] : [t(m.num ? 'fbWrote' : 'fbWrong', { b: showGot(m) }), m.proved && !m.know ? t(m.num ? 'fbCount' : 'fbCheck') : null]; if (!m.proved) out.push(helpText(m.help));
      return { title: label(m.id) + (/[?؟]$/.test(label(m.id)) ? ' ' : ': ') + showAnswer(m), out: out.filter(Boolean) };
    });
    const notes = []; e.rows.forEach((r, n) => { if (!r.ok) notes.push(t('fbSaw', { r: n + 1, a: low(said(r.read)), b: low(said(r.truth)) })); });
    E.slips(x).forEach(k => notes.push(t(k))); notes.push(t('fact.' + e.id)); notes.push(t(e.pred.pick === prac().right ? 'fbPredYes' : 'fbPredNo', { a: t('q.' + e.id + '.' + prac().right) }));
    if (e.told) notes.push(t('fbTold')); if (e.helped) notes.push(t('fbHelped'));
    const [kind, head] = { all: ['pass', 'fbAll'], notes: ['warn', 'fbNotes'], some: ['warn', 'fbSome'], not: ['fail', 'fbNot'] }[E.grade(x, marks)];
    return { kind, head: t(head), lines, notes };
  }
  function renderFeedback() {
    const v = verdicts(), box = dom.examFeedback; box.className = 'feedback-box ' + v.kind;
    box.replaceChildren(el('p', { textContent: v.head, style: 'font-weight:600;margin-bottom:10px' }), ...v.lines.map(x => el('div', { className: 'verdict' }, el('b', { textContent: x.title }), ...x.out.map(o => el('span', { textContent: o })))), el('ul', {}, ...v.notes.map(n => el('li', { textContent: n }))));
  }
  function sheetData() {   // the finished practical for the printed sheet (shared/sheet.js)
    const e = state.exam, marks = E.mark(Object.assign({}, e, { answers: e.result }));
    return { id: e.id, title: t('p.' + e.id), aim: t('aim.' + e.id), notes: [], graphs: [], tables: [{ heads: heads(), rows: e.rows.map(cells) }], calc: [t('calc.' + e.id)], results: marks.map(m => [[label(m.id), showGot(m)], [t('fbTrue'), showAnswer(m)]]) };
  }
  function labSheet() {
    const e = state.exam, v = verdicts(), out = [t('p.' + e.id), t('aim.' + e.id), '', heads().join('\t')]; e.rows.forEach((r, i) => out.push(cells(r, i).join('\t')));
    out.push(''); v.lines.forEach(x => out.push(x.title, ...x.out.map(o => '  ' + o))); out.push('', ...v.notes.map(n => '- ' + n)); return out.join('\n');
  }
  function setMode(mode, practical) {
    state.mode = mode; if (mode === 'exam' && (!state.exam || practical)) newExam(practical || 'tissue');
    document.body.dataset.mode = mode;
    [[dom.tabExplore, mode !== 'exam'], [dom.tabExam, mode === 'exam']].forEach(([b, on]) => { b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); });
    everything();
  }

  // ---------- start ----------
  function bind() {
    dom.langSelect.addEventListener('change', e => { state.lang = e.target.value; I18N.save(state.lang); applyLanguage(); });
    [dom.tabExplore, dom.tabExam].forEach(b => b.addEventListener('click', () => { if (state.mode !== b.dataset.mode) setMode(b.dataset.mode); }));
    dom.selKind.onchange = () => setType(K.GROUPS[dom.selKind.value][0]);
    dom.lenses.replaceChildren(...LENSES.map((m, i) => el('button', { className: 'chip', type: 'button', onclick: () => { const v = spot(); look(v.x, v.y, K.LENS[i]); renderZoom(); } }, el('b', { textContent: m + '×' }))));
    dom.btnIn.onclick = () => zoom(1 / 1.4); dom.btnOut.onclick = () => zoom(1.4);
    dom.selPractical.addEventListener('change', e => { newExam(e.target.value); everything(); }); dom.btnNew.onclick = () => { newExam(state.exam.id); everything(); toast(t('toastNew')); };
    dom.stepper.addEventListener('click', e => { const b = e.target.closest('.step'); if (b && !b.disabled) goStep(Number(b.dataset.step)); });
    dom.cfgQ.addEventListener('change', e => { state.exam.setup = Number(e.target.value); state.exam.checked = null; dom.checkMsg.textContent = ''; });
    dom.btnLock.onclick = lock; dom.btnCheck.onclick = checkSetup; dom.btnAuto.onclick = helpSetup; dom.btnLog.onclick = logRow; dom.btnUndo.onclick = undo; dom.btnToCalc.onclick = () => goStep(3); dom.btnSubmit.onclick = submit;
    dom.chkRead.onchange = () => { state.exam.told = dom.chkRead.checked; everything(); };
    dom.btnCopy.onclick = () => { try { navigator.clipboard.writeText(labSheet()).then(() => toast(t('toastCopied')), () => toast(t('toastCopyFailed'))); } catch (x) { toast(t('toastCopyFailed')); } };
    // The picture: one finger or the mouse moves the slide, two fingers zoom, a tap names a part. The arrow keys, + and − do the same.
    const c = dom.viewHit, down = new Map(); let from = null, moved = false, gap = 0;
    const at = e => { const b = dom.benchCanvas.getBoundingClientRect(); return { x: (e.clientX - b.left) / scale, y: (e.clientY - b.top) / scale }; }, inEye = q => Math.hypot(q.x - scene.eye.x, q.y - scene.eye.y) < scene.eye.r;
    const wide = () => { const [a, b] = [...down.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
    c.addEventListener('pointerdown', e => { const q = at(e); if (!open() || !inEye(q)) return; down.set(e.pointerId, q); from = q; if (down.size === 1) moved = false; else gap = wide(); try { c.setPointerCapture(e.pointerId); } catch (x) { /* the finger is already gone */ } });
    c.addEventListener('pointermove', e => {
      if (!down.has(e.pointerId)) return; const q = at(e), v = spot(); down.set(e.pointerId, q);
      if (down.size === 2) { const d = wide(); if (d > 8) { look(v.x, v.y, v.f * gap / d); gap = d; renderZoom(); } moved = true; return; }
      if (!moved && Math.hypot(q.x - from.x, q.y - from.y) < 5) return; moved = true; const k = D.unit(scene, eye()); look(v.x + (q.x - from.x) / k, v.y + (q.y - from.y) / k, v.f); from = q;
    });
    ['pointerup', 'pointercancel'].forEach(n => c.addEventListener(n, e => { if (!down.delete(e.pointerId)) return; if (down.size) from = [...down.values()][0]; else if (n === 'pointerup' && !moved) tap(at(e)); }));
    c.addEventListener('wheel', e => { if (!open() || !inEye(at(e)) || !(e.ctrlKey || document.activeElement === c)) return; e.preventDefault(); zoom(Math.exp(clamp(e.deltaY, -60, 60) / 200)); }, { passive: false });   // a plain wheel scrolls the page until the picture is chosen
    c.addEventListener('keydown', e => { if (!open()) return; const v = spot(), d = v.f / 12, m = { ArrowLeft: [d, 0], ArrowRight: [-d, 0], ArrowUp: [0, d], ArrowDown: [0, -d] }[e.key]; if (m) { look(v.x + m[0], v.y + m[1], v.f); e.preventDefault(); } else if (e.key === '+' || e.key === '=') zoom(1 / 1.4); else if (e.key === '-') zoom(1.4); else if (e.key === 'Enter') tap(scene.eye); });
    broad.addEventListener('change', renderBench); document.addEventListener('visibilitychange', wake); new ResizeObserver(resize).observe(dom.bench); if (document.fonts && document.fonts.ready) document.fonts.ready.then(resize);
  }
  I18N.menu(dom.langSelect, STR, state.lang);
  const link = /^#(practical|try)-(\w+)$/.exec(location.hash), wanted = link && link[1] === 'practical' && P[link[2]] ? link[2] : null;   // the library links straight to one practical, or to one slide
  if (link && link[1] === 'try' && K.START[link[2]]) state.free = start(link[2]);
  bind(); I18N.apply(STR, state.lang); setMode('explore'); resize(); applyLanguage();
  // Raise v when the shape of state.exam changes, so that older saved work is not opened.
  const opened = window.OfflineSave.start({
    name: 'slides', v: 1, link: wanted, explore: !!link && link[1] === 'try', pack: () => state.exam && { exam: state.exam },
    open(work, on) { if (!P[work.exam.id]) throw new Error('unknown practical'); state.exam = work.exam; if (on) setMode('exam'); else renderExam(); },
    again() { newExam(state.exam.id); everything(); toast(t('toastNew')); }
  });
  if (wanted && !opened) setMode('exam', wanted);

  // ---------- Discover: puzzles for ages 9 to 14, on the same microscope ----------
  const lay = (type, x) => { state.free = Object.assign(start(type), x); everything(); }, F = () => state.free;
  const PUZZLES = [
    { id: 'shell', hide: '.row-part, #hint, #seen', set: () => lay('par'), check: () => (F().type === 'par' ? 'd.shell.par' : F().type === 'col' ? 'd.shell.col' : null) },
    { id: 'egg', hide: '#live, #hint', set: () => lay('ovary'), check: () => (!F().part ? 'd.egg.no' : F().part !== 'eggcell' ? 'd.egg.other' : null) },
    { id: 'ill', hide: '#live, #hint', set: () => lay('malaria', { f: 120, x: 40, y: 30 }), check: () => (!F().part ? 'd.ill.no' : F().part === 'whitecell' ? 'd.ill.white' : F().part !== 'malariaring' ? 'd.ill.red' : null) },
    { id: 'maize', hide: '.row-part, #hint, #seen', set: () => lay('dstem'), check: () => ({ droot: 'd.maize.root', mroot: 'd.maize.root', dstem: 'd.maize.ring' })[F().type] || null }
  ];
  window.OfflineDiscover.start({
    name: 'slides', t, puzzles: PUZZLES, hide: '#kindBox', explore: () => { if (exam()) setMode('explore'); }, open: s => { state.free = s; everything(); }, pack: () => state.free
  });
  window.slides = { state, K, E, aim, find, look, wake, place: where };   // for the browser checks
})();
