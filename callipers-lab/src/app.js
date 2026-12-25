/* Callipers and screw gauge: five instruments to work with, and Practical Mode. It is built like waves-lab/src/app.js, but it has no graph.
   The sizes come from CallipersKernel, benches and marking from CallipersPracticals, pictures from CallipersDraw.
   All text comes from the JSON block with id "i18n". */
(function () {
  const K = window.CallipersKernel, E = window.CallipersPracticals, D = window.CallipersDraw;
  const STR = window.OfflinePack.unpack(JSON.parse(document.getElementById('i18n').textContent));
  const I18N = window.OfflineI18n, P = E.PRACTICALS;
  const dom = {};
  document.querySelectorAll('[id]').forEach(e => { dom[e.id] = e; });

  const state = { lang: I18N.saved(STR), mode: 'explore', set: null, exploreSet: null, exam: null, ledger: [] };

  // ---------- text ----------
  const t = (key, vars) => I18N.text(STR, state.lang, key, vars).replace(/(\d) (?=(?:cm|mm|nm|mL|cm²|cm³|mm²|mm³|%)(?![A-Za-z]))/g, '$1\u00a0')   // a number stays on one line with its unit
    .replace(/ ([=+−×÷]) /g, '\u00a0$1 ')   // a line never starts with a sign
    .replace(/\u2066[^\u2066\u2069]{1,28}\u2069/g, f => f.replace(/ /g, '\u00a0'));   // and so does a formula inside Arabic: broken in two, it reads in the wrong order
  const showSheet = window.OfflineSheet.start({ t: (key, vars) => t(key, vars), data: () => sheetData() });
  const showTest = window.OfflineTest.start({   // a teacher's test (shared/testmode.js)
    name: 'callipers', practicals: /*@UNKNOWNS@*/, t: (key, vars) => t(key, vars), exam: () => state.exam, data: () => sheetData(), notes: () => analyse().notes,
    make: (id, rnd) => P[id].make(rnd), begin: (id, h) => { newExam(id, h); everything(); }
  });
  const iso = s => I18N.isolate(s, state.lang);
  const tie = s => String(s).replace(/(\d) (?=[°A-Za-zµ%])/g, '$1\u00a0');   // a number stays on one line with its unit
  const ltr = s => (I18N.info(state.lang).dir === 'rtl' && s ? '\u2066' + tie(s) + '\u2069' : tie(s));   // a whole formula, kept left to right inside Arabic
  function toast(msg) {
    dom.toast.textContent = msg; dom.toast.classList.add('show');
    clearTimeout(toast.timer); toast.timer = setTimeout(() => dom.toast.classList.remove('show'), 3400);
  }
  function el(tag, props, ...kids) { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k != null)); return e; }
  const sig = (x, n = 3) => String(Number(Number(x).toPrecision(n)));
  const signed = (v, d = 2) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(d), show = (e, on) => e.classList.toggle('hidden', !on);

  // ---------- what is allowed now ----------
  const exam = () => state.mode === 'exam';
  const prac = () => P[state.exam.id], group = () => prac().groups[state.exam.at.g];
  const open = () => !exam() || state.exam.step === 2;                             // the bench can be used
  const kind = () => state.set.kind, jaws = () => !!E.TOP[kind()];

  // ---------- moving ----------
  const FALL = 1.6, running = () => state.set.phase === 'go';
  const settle = s => { if (E.TOP[s.kind]) s.phase = E.touch(s) ? 'done' : 'rest'; };
  function halt(s) { if (s && s.phase === 'go') { s.t = 0; s.phase = 'rest'; settle(s); } }   // a film or a jaw that was moving when the page was left
  function advance(dt) {
    const s = state.set; s.t += dt;
    if (jaws()) { E.move(s, E.inner(s) ? s.open + s.rate * dt : s.open - s.rate * dt); if (!E.touch(s)) return; }
    else if (s.t < FALL) return; else if (exam()) state.exam.fallen = true;
    s.phase = 'done'; renderControls(); renderExplore();
  }
  function change(f) { f(state.set); renderControls(); renderExplore(); wake(); }
  function go() {   // moves until it touches, or goes back to the start
    const s = state.set; if (s.phase === 'go') return;
    if (s.phase === 'done') { if (jaws()) s.open = K.tidy(E.away(s)); s.phase = 'rest'; s.t = 0; } else { s.phase = 'go'; s.t = 0; if (jaws()) s.rate = Math.max(Math.abs(s.open - s.size) / 0.9, 0.2); }
    renderMotion(); renderSlider(); if (!exam()) updateReadouts(); wake();
  }

  // ---------- painting ----------
  let scene = D.TALL, k = 1, dpr = 1, asked = false, last = 0, roomFor = null;
  const bgCtx = dom.benchRoom.getContext('2d'), ctx = dom.benchCanvas.getContext('2d');
  function resize() {
    const W = dom.bench.clientWidth;
    if (!W) return;
    scene = W >= 560 ? D.WIDE : D.TALL;
    dom.bench.classList.toggle('wide', scene === D.WIDE);
    k = W / scene.w; dpr = Math.min(navigator.deviceMemory <= 2 ? 1.5 : 2, window.devicePixelRatio || 1);
    [dom.benchCanvas, dom.benchRoom].forEach(c => { c.width = Math.round(W * dpr); c.height = Math.round(scene.h * k * dpr); });
    [bgCtx, ctx].forEach(c => c.setTransform(dpr * k, 0, 0, dpr * k, 0, 0));
    roomFor = null; wake();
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
  // What the scales say, in free work
  const curved = s => s.item === 'lens' || s.item === 'bowl', READ = { vernier: ['colScale', 'colLine', 'outRead', 'outTrue'], screw: ['colScale', 'colLine', 'outRead', 'outTrue'], sphere: ['colScale', 'colLine', 'outRead', 'outRise', 'outRadius'], squares: ['sqWhole', 'sqHalf', 'outArea', 'outReal'], film: ['outDrop', 'outPatch', 'outFilm'] };
  function updateReadouts() {
    const s = state.set, u = s.kind === 'vernier' ? ' cm' : ' mm', r = E.reads(s), minus = v => String(v).replace('-', '−'), two = () => [minus(r[0].toFixed(1)) + u, r[1] + ' × 0.01' + u, minus(E.shown(s).toFixed(2)) + u], list = {
      vernier: () => [...two(), minus(s.open.toFixed(2)) + u], screw: () => [...two(), minus(s.open.toFixed(2)) + u], sphere: () => [...two(), minus(s.open.toFixed(2)) + u, E.touch(s) && curved(s) ? K.radius(Math.abs(s.size), E.LEGS).toFixed(1) + ' cm' : '–'],
      squares: () => [r[0], r[1], K.tidy((r[0] + r[1]) * s.cell ** 2) + ' cm²', K.area(s.shape).toFixed(1) + ' cm²'], film: () => (s.phase === 'done' ? [K.drop(s.d).toFixed(3) + ' mm³', Math.round(K.patch(s.P) / 100) * 100 + ' mm²', K.film(s.d, s.P).toFixed(1) + ' nm'] : [K.drop(s.d).toFixed(3) + ' mm³', '–', '–'])
    }[s.kind]();
    dom.readouts.querySelectorAll('output').forEach((o, n) => { const q = tie(list[n] == null ? '' : list[n]); if (o.textContent !== q) o.textContent = q; });
  }

  // ---------- controls under the bench ----------
  const choice = (big, small, on, f) => { const x = el('button', { className: 'bob-btn' + (on ? ' active' : ''), onclick: f }, el('b', { className: 'num', textContent: big }), small); x.setAttribute('aria-pressed', on); return x; };
  const row = (words, list, cls = '') => dom.live.append(el('div', {}, el('span', { className: 'flow-label', textContent: words }), el('div', { className: 'bobs ' + cls }, ...list)));
  const PLACES = { wire0: ['1 ↔', '1 ↕', '2 ↔', '2 ↕', '3 ↔', '3 ↕'], lens1: ['AB', 'BC', 'CA'], oil0: ['↔', '↕'], lamina1: ['A'] }, place = (id, g, i) => (PLACES[id + g] || [])[i] || String(i + 1);
  // A slider with a large and a small step to each side. The lab is drawn again without making the slider new, so that it can be dragged.
  function slider(words, high) {
    const s = state.set, i = el('input', { type: 'range', id: 'inOpen', className: 'range', min: Math.min(0, s.size), max: high, step: 0.01, value: s.open }), put = v => { if (state.set.phase === 'go') state.set.phase = 'rest'; E.move(state.set, v); settle(state.set); renderSlider(); renderMotion(); wake(); };
    const step = q => el('button', { className: 'btn btn-small', textContent: (q > 0 ? '+' : '−') + Math.abs(q), ariaLabel: words + ' ' + (q > 0 ? '+' : '−') + Math.abs(q), onclick: () => put(state.set.open + q) });
    i.oninput = () => put(Number(i.value)); dom.live.append(el('div', {}, el('label', { className: 'flow-label', htmlFor: 'inOpen', textContent: words }), el('div', { className: 'slide' }, i, ...[-1, -0.01, 0.01, 1].map(step))));
  }
  function renderSlider() { const i = document.getElementById('inOpen'); if (i) i.value = state.set.open; }
  // Puts what e.at says on the bench
  function lay() { const e = state.exam; state.set = E.scene(e.id, e.h, e.at); if (kind() === 'film') { if (e.at.g === 1 && e.fallen) state.set.phase = 'done'; } else if (!jaws()) state.set.phase = 'done'; if (kind() === 'squares') state.set.marks = e.marks; }
  function renderControls() {
    const s = state.set, held = dom.live.contains(document.activeElement) && document.activeElement.id; dom.live.textContent = '';
    if (open() && exam()) {
      const e = state.exam, G = group();
      prac().groups.forEach((q, g) => row(t('do.' + e.id + '.' + g), Array.from({ length: q.n }, (_, i) => choice(place(e.id, g, i), e.rows.some(o => o.g === g && o.i === i) ? '✓' : null, e.at.g === g && e.at.i === i, () => { e.at = { g, i, tool: e.at.tool }; lay(); clearEntry(); renderControls(); wake(); })), 'places'));
      if (G.tools) row(t('doTool'), G.tools.map(v => { const b = choice('', t('tool.' + v), e.at.tool === v, () => { e.at.tool = v; lay(); renderControls(); wake(); }); b.firstChild.remove(); return b; }), 'words');
    }
    if (open() && jaws()) slider(t('move.' + s.kind), E.TOP[s.kind]);
    show(dom.hint, open()); dom.hint.textContent = t('hint.' + s.kind); show(dom.real, open()); dom.real.textContent = t('real.' + s.kind);
    show(dom.entry, exam() && state.exam.step === 2); show(dom.readouts, !exam()); show(dom.btnRecord, !exam()); if (exam()) renderEntry();
    if (held && document.getElementById(held)) document.getElementById(held).focus(); renderMotion();
  }
  const asks = s => (E.TOP[s.kind] ? ['main.' + s.kind, 'line.' + s.kind] : s.kind === 'squares' ? ['sqWhole', 'sqHalf'] : ['one.' + (s.kind === 'side' ? 'side' : s.show)]);
  function renderEntry() { const q = asks(state.set); show(dom.box1, q.length > 1); [dom.lab0, dom.lab1].forEach((e, i) => { e.textContent = q[i] ? t(q[i]) : ''; }); }
  const clearEntry = () => { dom.in0.value = dom.in1.value = ''; };
  function renderMotion() {   // the button and the line that follow the motion
    const s = state.set, still = s.kind === 'squares' || s.kind === 'side' || (s.kind === 'film' && s.show === 'drop' && exam()) || (s.kind === 'film' && exam() && s.phase === 'done');
    show(dom.motion, open() && !still); if (!still) { dom.btnGo.textContent = t(s.phase === 'done' ? 'btnOpen' : 'go.' + s.kind); dom.btnGo.classList.toggle('btn-primary', s.phase !== 'done'); }
    const say = open() && !still && s.phase === 'done' && !E.free(s) ? t('says.' + s.kind) : ''; show(dom.tell, !!say); if (dom.tell.textContent !== say) dom.tell.textContent = say;
  }

  // ---------- tables ----------
  const cells = list => { const tr = el('tr'); list.forEach(c => tr.append(el('td', { className: /^[\d.–−?]/.test(c) ? 'num' : '', textContent: c }))); return tr; };
  function message(text, span) { const td = el('td', { colSpan: span, textContent: text }); td.style.textAlign = 'center'; td.style.color = 'var(--muted)'; return el('tr', {}, td); }
  function fillTable(head, body, heads, rows, newestFirst) {
    head.textContent = ''; body.textContent = '';
    head.append(el('tr', {}, ...['#', ...heads].map(h => el('th', { textContent: h }))));
    if (!rows.length) { body.append(message(t('noReadings'), heads.length + 1)); return; }
    rows.forEach((r, i) => body[newestFirst ? 'prepend' : 'append'](cells([i + 1, ...r])));
  }
  const UNIT = { vernier: 'cm', screw: 'mm', sphere: 'mm', squares: 'cm²', side: 'cm' }, unitOf = (id, g) => UNIT[P[id].groups[g].kind] || (g ? 'cm' : 'mm'), places = (id, g) => { const G = P[id].groups[g]; return G.kind === 'squares' ? 0 : G.d || 2; };
  const heads = () => ['colWhat', 'colScale', 'colLine', 'colRead'].map(q => t(q));
  const line = o => { const id = state.exam.id, G = prac().groups[o.g], v = E.total(id, o), two = o.r.length > 1; return [ltr(G.q + (G.n > 1 ? ' ' + place(id, o.g, o.i) : '')), two ? String(o.r[0]) : '–', two ? String(o.r[1]) : '–', ltr(v.toFixed(places(id, o.g)) + ' ' + unitOf(id, o.g))]; };

  // ---------- explore panel ----------
  const ITEMS = { vernier: ['none', 'rod', 'ball', 'coin', 'cup'], screw: ['none', 'wire', 'sheet', 'hair', 'paper'], sphere: ['flat', 'lens', 'bowl'] };
  const LIST = { squares: ['propCell', 'outArea'], film: ['propDrop', 'ans.P'] }, listed = kind => LIST[kind] || ['propItem', 'outRead'];
  function renderExplore() {
    const s = state.exploreSet;
    dom.partProps.textContent = '';
    if (!s) return;
    const choose = (id, key, list, now, f) => {
      const q = el('select', { className: 'input-ctrl', id });
      list.forEach(([v, name]) => q.append(new Option(/^[\d.+−]/.test(name) ? ltr(name) : name, v))); q.value = now; q.onchange = () => f(q.value);
      dom.partProps.append(el('div', { className: 'field', id: id + 'Box' }, el('label', { className: 'field-label', htmlFor: id, textContent: t(key) }), q));
    };
    // A new thing on the bench: what does not change is kept
    const swap = over => { const { kind: q, item, tool, z, pitch, cell, d, show: which } = s, keep = { vernier: { item, tool, z }, screw: { item, z, pitch }, sphere: { item }, squares: { shape: s.shape, cell }, film: { d, show: which } }[q]; state.set = state.exploreSet = E.bench({ kind: q, ...keep, ...over }); if (q === 'squares') state.set.phase = 'done'; change(() => {}); };
    choose('selKind', 'propKind', E.KINDS.map(v => [v, t('kind.' + v)]), s.kind, v => { state.set = state.exploreSet = E.bench({ kind: v }); change(() => {}); });
    if (ITEMS[s.kind]) choose('selItem', 'propItem', ITEMS[s.kind].map(v => [v, t('item.' + v)]), s.item, v => swap({ item: v, tool: 'out' }));
    if (s.item === 'cup') choose('selTool', 'doTool', ['out', 'in', 'rod'].map(v => [v, t('tool.' + v)]), s.tool, v => swap({ tool: v }));
    if (s.kind === 'screw') choose('selPitch', 'propPitch', [1, 0.5].map(v => [v, v + ' mm']), s.pitch, v => swap({ pitch: Number(v) }));
    if (s.kind === 'vernier' || s.kind === 'screw') choose('selZero', 'propZero', [0, 0.03, -0.04].map(v => [v, signed(v) + (s.kind === 'screw' ? ' mm' : ' cm')]), s.z, v => swap({ z: Number(v), open: s.open }));
    if (s.kind === 'squares') { choose('selShape', 'propShape', ['odd', 'round'].map(v => [v, t('shape.' + v)]), s.shape.a[0] ? 'odd' : 'round', v => swap({ shape: v })); choose('selCell', 'propCell', [1, 0.5].map(v => [v, v + ' cm']), s.cell, v => swap({ cell: Number(v) })); }
    if (s.kind === 'film') { choose('selDrop', 'propDrop', [0.4, 0.5, 0.6].map(v => [v, v.toFixed(1) + ' mm']), s.d, v => swap({ d: Number(v) })); choose('selShow', 'propShow', ['drop', 'patch'].map(v => [v, t('show.' + v)]), s.show, v => change(q => { q.show = v; })); }
    dom.readouts.replaceChildren(...READ[s.kind].map(q => el('div', {}, el('span', { textContent: t(q) }), el('output', {})))); if (!exam()) updateReadouts();
    show(dom.panelLedger, !exam());
    fillTable(dom.ledgerHead, dom.ledgerBody, listed(s.kind).map(q => t(q)), state.ledger.filter(q => q.kind === s.kind).map(q => [q.item ? t('item.' + q.item) : ltr(q.x), ltr(q.y)]), true);
  }
  function record() {
    const s = state.set, no = s.kind === 'film' ? (s.phase === 'done' ? null : 'toastDrop') : E.unready(s); if (no) { toast(t(no)); return; }
    const q = E.reads(s); state.ledger.push({ kind: s.kind, item: s.item, x: s.kind === 'squares' ? s.cell + ' cm' : s.kind === 'film' ? s.d.toFixed(1) + ' mm' : '', y: s.kind === 'squares' ? K.tidy((q[0] + q[1]) * s.cell ** 2) + ' cm²' : s.kind === 'film' ? s.P.toFixed(1) + ' cm' : signed(E.shown(s)).replace('+', '') + ' ' + UNIT[s.kind] });
    renderExplore(); toast(t('toastRecorded'));
  }

  // ---------- Practical Mode ----------
  const first = id => ({ g: 0, i: 0, tool: P[id].groups[0].tools ? 'out' : null });
  function newExam(id, given) {
    const h = given || P[id].make(Math.random);
    state.exam = { id, run: Math.random(), h, step: 0, maxStep: 0, pred: null, checked: null, helped: false, passed: false, fallen: false, marks: [], at: first(id), rows: [], answers: {}, result: null };
    state.set = E.closed(id, h); clearEntry();
    [dom.inCheck, dom.inGuess, dom.selSign].forEach(e => { e.value = ''; });
    document.querySelectorAll('input[name=pred]').forEach(r => { r.checked = false; });
  }
  const enough = () => !E.lacking(state.exam.id, state.exam.rows);
  // The furthest step open now. Taking readings back out closes the marking again.
  function setLimit() { const e = state.exam; e.maxStep = e.finished && enough() ? 3 : e.passed ? 2 : 1; }
  const toTop = () => { if (window.innerWidth <= 1020) window.scrollTo(0, 0); };
  function goStep(n) {
    const e = state.exam;
    if (n > e.maxStep) return;
    e.step = n; if (n < 2) state.set = E.closed(e.id, e.h); else if (n === 2) lay();
    everything(); toTop();
  }
  function lock() {
    const e = state.exam, r = document.querySelector('input[name=pred]:checked'), g = parseFloat(dom.inGuess.value);
    if (!r || !(g > 0)) { toast(t('toastPredict')); return; }
    e.pred = { pick: Number(r.value), guess: g };
    e.maxStep = 1; goStep(1);
  }
  function checkSetup() {
    const e = state.exam; e.checked = E.check(e.id, e.h, dom.selSign.value, parseFloat(dom.inCheck.value)) || 'ok';
    renderCheck(); if (e.checked !== 'ok') return;
    e.passed = true; setLimit(); goStep(2); toast(t('toastReady'));
  }
  function renderCheck() { const c = state.exam.checked; dom.checkMsg.textContent = c && c !== 'ok' ? t(c) : ''; }
  function helpSetup() {
    const e = state.exam, z = E.zeroOf(e.id, e.h);
    dom.inCheck.value = String(z.size); dom.selSign.value = z.sign;
    e.helped = true; e.checked = null; renderCheck(); toast(t('toastAuto'));
  }
  function logRow() {
    const e = state.exam, s = state.set, no = E.unfit(e.id, e.at) || E.unready(s); if (no) { toast(t(no)); return; }
    const r = [dom.in0, dom.in1].slice(0, asks(s).length).map(q => parseFloat(q.value));
    if (!r.every(v => v >= 0)) { toast(t('toastNeed')); return; }
    if (s.kind === 'vernier' && r[1] === 10) { toast(t('toastTen')); return; }   // 10 meets only together with 0
    if (e.rows.some(o => o.g === e.at.g && o.i === e.at.i)) { toast(t('toastSame')); return; }
    e.rows.push(E.row(e.id, e.at, s, r)); clearEntry(); e.result = null; setLimit();
    const all = prac().groups.flatMap((G, g) => Array.from({ length: G.n }, (_, i) => ({ g, i }))), left = all.filter(a => !e.rows.some(o => o.g === a.g && o.i === a.i)), next = left.find(a => a.g === e.at.g) || left[0]; if (next) { e.at = { ...e.at, ...next }; lay(); }   // on to the next place
    everything(); toast(t('toastRow', { n: e.rows.length }));
  }
  function undo() { const e = state.exam; e.rows.pop(); e.result = null; setLimit(); everything(); }
  function toCalc() {
    const e = state.exam, n = E.lacking(e.id, e.rows);
    if (n) { toast(t('needLeft', { n })); return; }
    e.finished = true; setLimit(); goStep(3);
  }
  // Tap a square to mark it
  function tap(ev) {
    if (kind() !== 'squares' || !open()) return; const r = dom.benchCanvas.getBoundingClientRect(), n = D.squareAt(scene, state.set, (ev.clientX - r.left) / k, (ev.clientY - r.top) / k); if (n < 0) return;
    const m = state.set.marks, i = m.indexOf(n); if (i < 0) m.push(n); else m.splice(i, 1); wake();
  }

  // ---------- render Practical Mode ----------
  // z: what is taken away from the readings;  v: how much the beaker holds;  a: the area of the sheet
  const vars = () => { const e = state.exam, p = prac(), h = e.h; return { y: ltr('z = ' + h.z.toFixed(2) + ' ' + p.unit), z: ltr((p.flat ? h.z.toFixed(2) : signed(h.z)) + ' ' + p.unit), u: p.unit, v: h.H ? K.tube(h.D, h.H).toFixed(0) : '', a: h.shape ? K.area(h.shape).toFixed(1) : '' }; };
  const zeroNote = () => t(!prac().flat ? 'zeroIs' : prac().cfg === 'eye' ? 'leftIs' : 'flatIs', vars());
  function renderExam() {
    const e = state.exam;
    if (!e) return;
    const p = prac();
    document.body.dataset.step = e.step; document.body.dataset.cfg = p.cfg;
    dom.examTitle.textContent = t('p.' + e.id);
    dom.stepper.querySelectorAll('.step').forEach(b => {
      const i = Number(b.dataset.step);
      b.classList.toggle('active', i === e.step); b.classList.toggle('done', i < e.maxStep && i !== e.step); b.disabled = i > e.maxStep;
      if (i === e.step) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
    for (let i = 0; i < 4; i++) show(dom['st' + i], i === e.step);

    // 1 Predict
    dom.selPractical.textContent = '';
    Object.keys(P).forEach(id => dom.selPractical.append(new Option(t('p.' + id), id)));
    dom.selPractical.value = e.id;
    dom.aim.textContent = t('aim.' + e.id); dom.predText.textContent = t('q.' + e.id);
    [0, 1, 2].forEach(i => { dom['pred' + i].textContent = t('q.' + e.id + '.' + i); });
    dom.guessText.textContent = t('g.' + e.id);
    document.querySelectorAll('#predQ input, #inGuess, #btnLock').forEach(x => { x.disabled = !!e.pred; });

    // 2 Configure
    dom.cfgText.textContent = t('cfg.' + (p.cfg === 'vernier' ? 'vernier' : e.id)); dom.btnAuto.textContent = t('btnReadIt');
    show(dom.signBox, !p.flat); const sign = dom.selSign.value; dom.selSign.replaceChildren(new Option('–', ''), ...['plus', 'minus', 'none'].map(v => new Option(t('sign.' + v), v))); dom.selSign.value = sign;
    dom.labCheck.textContent = t(!p.flat ? 'lblSize' : p.cfg === 'eye' ? 'lblLeft' : 'lblFlat', { u: p.unit }); dom.inCheck.disabled = dom.selSign.disabled = e.passed;
    renderCheck();

    // 3 Measure
    dom.measText.textContent = t('meas.' + e.id); dom.zeroNote.textContent = zeroNote();
    fillTable(dom.examHead, dom.examBody, heads(), e.rows.map(line));
    dom.btnUndo.disabled = !e.rows.length;
    const left = E.lacking(e.id, e.rows);
    dom.needNote.textContent = left ? t('needLeft', { n: left }) : t(E.lacking(e.id, e.rows, true) ? 'needDone' : 'needAll');
    dom.needNote.className = 'note' + (left ? '' : ' ok');

    // 4 Calculate
    dom.calcText.textContent = t('calc.' + e.id, vars()); fillTable(dom.sumHead, dom.sumBody, heads(), e.rows.map(line));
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
  const titled = a => t('ans.' + a.id);
  function submit() {
    const e = state.exam, list = prac().answers(e.h);
    if (list.some(a => !(parseFloat(e.answers[a.id]) > 0))) { toast(t('toastAnswers')); return; }
    e.result = {}; list.forEach(a => { e.result[a.id] = parseFloat(e.answers[a.id]); });
    renderExam();
  }
  const withUnit = (x, a) => tie(x.toFixed(a.digits) + ' ' + a.unit);
  function analyse() {
    const e = state.exam, p = prac(), N = [], mark = E.mark(e.id, e.h, e.rows, e.result, e.answers), list = p.answers(e.h), rows = list.map((a, i) => ({ a, got: e.result[a.id], err: mark.errors[i] }));
    const val = (o, r) => { const v = E.total(e.id, o, r), d = places(e.id, o.g); return ltr((Number.isInteger(v) && !d ? String(v) : v.toFixed(Math.max(d, 0))) + ' ' + unitOf(e.id, o.g)); };
    e.rows.forEach((o, i) => { const q = { r: i + 1, a: val(o, o.truth), b: val(o) }; if (mark.half.includes(i)) N.push(t('fbHalf', q)); if (mark.wrote.includes(i)) N.push(t('fbWrote', q)); if (mark.outer.includes(i)) N.push(t('fbOuter', q)); });
    mark.math.forEach(([id, trap, own]) => { const a = list.find(x => x.id === id), q = titled(a); N.push(trap ? t(trap, { q, z: vars().z }) : t('fbOwn', { q, m: ltr(withUnit(own, a)) })); });
    mark.coarse.forEach(id => N.push(t('fbRound', { q: titled(list.find(x => x.id === id)) })));
    N.push(t('fact.' + e.id, vars())); N.push(t(e.pred.pick === p.right ? 'fbPredYes' : 'fbPredNo', { a: '“' + t('q.' + e.id + '.' + p.right) + '”' }));
    const guess = p.guess(), said = x => ltr(x + ' ' + p.said);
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
      box.append(el('div', { className: 'which', textContent: titled(a) }), g);
    });
    if (good) box.append(el('div', { textContent: t('fbGood') }));
    box.append(el('ul', {}, ...r.notes.map(n => el('li', { textContent: n }))));
  }
  // The finished practical for the printed sheet (shared/sheet.js)
  const said = (a, x) => ltr(withUnit(x, a));
  function sheetData() {
    const e = state.exam;
    return {
      id: e.id, title: t('p.' + e.id), aim: t('aim.' + e.id), notes: [zeroNote()],
      tables: [{ heads: ['#', ...heads()], rows: e.rows.map((o, i) => [i + 1, ...line(o)]) }],
      graphs: [], calc: [dom.calcText.textContent],
      results: analyse().rows.map(({ a, got, err }) => [[titled(a), said(a, got)], [t('fbTrue'), said(a, a.value)], [t('fbErr'), ltr(err.toFixed(1) + '%')]])
    };
  }
  function labSheet() {
    const e = state.exam, r = analyse(), out = [t('p.' + e.id), t('aim.' + e.id), '', zeroNote(), heads().join('\t')];
    e.rows.forEach(o => out.push(line(o).join('\t')));
    out.push('', dom.calcText.textContent);
    r.rows.forEach(({ a, got, err }) => out.push(titled(a) + ': ' + iso(said(a, got)), t('fbTrue') + ': ' + iso(said(a, a.value)), t('fbErr') + ': ' + iso(err.toFixed(1) + '%')));
    out.push('', ...r.notes.map(n => '- ' + n));
    return out.join('\n');
  }

  // ---------- modes and language ----------
  function setMode(mode, practical) {
    halt(state.set); if (state.mode === 'explore') state.exploreSet = state.set; else if (state.exam) state.exam.set = state.set;
    state.mode = mode; document.body.dataset.mode = mode;
    const ex = mode === 'exam';
    [[dom.tabExplore, !ex], [dom.tabExam, ex]].forEach(([b, on]) => { b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); });
    show(dom.panelExam, ex); show(dom.panelParts, !ex);
    if (ex) { if (!state.exam || practical) newExam(practical || 'rod'); else state.set = state.exam.set; } else state.set = state.exploreSet;
    everything();
  }
  function everything() { renderExplore(); renderExam(); renderControls(); wake(); }
  function applyLanguage() { I18N.apply(STR, state.lang); document.title = I18N.plain(STR, state.lang, 'appTitle'); everything(); }

  function bind() {
    dom.langSelect.addEventListener('change', e => { state.lang = e.target.value; I18N.save(state.lang); applyLanguage(); });
    [dom.tabExplore, dom.tabExam].forEach(b => b.addEventListener('click', () => { if (state.mode !== b.dataset.mode) setMode(b.dataset.mode); }));
    dom.btnGo.addEventListener('click', go); dom.btnRecord.addEventListener('click', record); dom.benchCanvas.addEventListener('click', tap);
    dom.btnClear.addEventListener('click', () => { state.ledger = state.ledger.filter(r => r.kind !== state.set.kind); renderExplore(); });

    dom.selPractical.addEventListener('change', e => { newExam(e.target.value); everything(); });
    dom.btnNew.addEventListener('click', () => { newExam(state.exam.id); everything(); toast(t('toastNew')); });
    dom.stepper.addEventListener('click', e => { const b = e.target.closest('.step'); if (b && !b.disabled) goStep(Number(b.dataset.step)); });
    dom.btnLock.addEventListener('click', lock); dom.btnCheck.addEventListener('click', checkSetup); dom.btnAuto.addEventListener('click', helpSetup);
    dom.btnLog.addEventListener('click', logRow);
    [dom.in0, dom.in1].forEach(i => i.addEventListener('keydown', e => { if (e.key === 'Enter') logRow(); }));
    dom.inCheck.addEventListener('keydown', e => { if (e.key === 'Enter') checkSetup(); });
    dom.btnUndo.addEventListener('click', undo); dom.btnToCalc.addEventListener('click', toCalc); dom.btnSubmit.addEventListener('click', submit);
    dom.btnCopy.addEventListener('click', () => { try { navigator.clipboard.writeText(labSheet()).then(() => toast(t('toastCopied')), () => toast(t('toastCopyFailed'))); } catch (x) { toast(t('toastCopyFailed')); } });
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
    name: 'callipers', v: 1, link: wanted, explore: !!link && link[1] === 'try',
    pack: () => state.exam && { exam: Object.assign({}, state.exam, { set: exam() ? state.set : state.exam.set }) },
    open(work, on) { if (!P[work.exam.id]) throw new Error('unknown practical'); state.exam = work.exam; halt(state.exam.set); if (state.exam.set.kind === 'squares') state.exam.set.marks = state.exam.marks; if (on) setMode('exam'); else renderExam(); },
    again() { newExam(state.exam.id); everything(); toast(t('toastNew')); }
  });
  if (wanted && !opened) setMode('exam', wanted);

  // ---------- Discover: puzzles for ages 9 to 14, on the same bench ----------
  function openBench(s) { state.set = state.exploreSet = E.bench(s); halt(state.set); renderControls(); renderExplore(); wake(); }
  const done = () => state.set.phase === 'done';
  const PUZZLES = [
    { id: 'exact', hide: '#panelParts, #motion', set: () => openBench({ kind: 'vernier', item: 'none', open: 0.6 }), check: () => { const v = Math.round(E.shown(state.set) * 100); return v === 237 ? null : v >= 230 && v < 240 ? 'd.exact.near' : 'd.exact.far'; } },
    { id: 'thick', mix: [0.86, 0.82, 0.84], hide: '#panelParts', set: size => openBench({ kind: 'screw', item: 'wire', size }), tested: done },
    { id: 'bulge', mix: [14, 18, 24], hide: '#panelParts', set: R => openBench({ kind: 'sphere', item: 'lens', size: K.tidy(K.rise(R, E.LEGS)) }), tested: done },
    { id: 'cheat', ask: 3, right: 0, need: 1, hide: '#panelParts', set: () => openBench({ kind: 'vernier', item: 'ball', z: 0.04 }), tested: () => (done() ? 'ball' : null) },
    { id: 'giant', hide: '#selShowBox', set: () => openBench({ kind: 'film', d: 0.4, show: 'patch' }), check: () => (!done() ? 'd.run' : state.set.P > 25 ? null : 'd.giant.not') }
  ];
  window.OfflineDiscover.start({
    name: 'callipers', t, puzzles: PUZZLES, hide: '#hint, #real, #readouts, #panelLedger, #btnRecord, #selKindBox',
    explore: () => { if (exam()) setMode('explore'); }, pack: () => state.set, open: openBench
  });
  new ResizeObserver(resize).observe(dom.bench);
  if (document.fonts && document.fonts.load) document.fonts.load('600 14px "OL Barlow"').then(resize, () => {});
  window.callipers = { state, K, E };   // for the browser checks
})();
