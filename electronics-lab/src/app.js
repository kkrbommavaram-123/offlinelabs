/* The electronics lab: six benches, the graphs and Practical Mode. It is built like photo-lab/src/app.js.
   Physics comes from ElectronicsKernel, set-ups and marking from ElectronicsPracticals, pictures from ElectronicsDraw.
   All text comes from the JSON block with id "i18n". */
(function () {
  const K = window.ElectronicsKernel, E = window.ElectronicsPracticals, D = window.ElectronicsDraw;
  const STR = window.OfflinePack.unpack(JSON.parse(document.getElementById('i18n').textContent));
  const I18N = window.OfflineI18n, P = E.PRACTICALS;
  const dom = {};
  document.querySelectorAll('[id]').forEach(e => { dom[e.id] = e; });

  const state = { lang: I18N.saved(STR), mode: 'explore', set: null, exploreSet: null, exam: null, ledger: [] };

  // ---------- text ----------
  const t = (key, vars) => I18N.text(STR, state.lang, key, vars).replace(/(\d) (?=(?:V|mA|A|µA|Ω|kΩ|µF|Hz|ms|s|%)(?![A-Za-z]))/g, '$1\u00a0')   // a number stays on one line with its unit
    .replace(/([A-Z]) = (?=[01](?!\d))/g, '$1\u00a0=\u00a0')   // Y = 1 stays whole
    .replace(/ ([=+−×÷]) /g, '\u00a0$1 ')   // a line never starts with a sign
    .replace(/\u2066[^\u2066\u2069]{1,28}\u2069/g, f => f.replace(/ /g, '\u00a0'));   // and so does a formula inside Arabic: broken in two, it reads in the wrong order
  const showSheet = window.OfflineSheet.start({ t: (key, vars) => t(key, vars), data: () => sheetData() });
  const showTest = window.OfflineTest.start({   // a teacher's test (shared/testmode.js)
    name: 'electronics', practicals: /*@UNKNOWNS@*/, t: (key, vars) => t(key, vars), exam: () => state.exam, data: () => sheetData(), notes: () => analyse().notes,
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
  // f changes the bench. The capacitor goes back to its start, and the clock to zero.
  function change(f) { const s = state.set; f(s); E.reset(s); paused = false; renderControls(); renderExplore(); drawPlot(); wake(); }
  function go() { const s = state.set; if (s.kind !== 'rc' || s.phase === 'go') return; paused = false; E.begin(s); renderControls(); renderExplore(); wake(); }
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
  // The values under the bench in Explore Mode: a key of strings.json, or a symbol that needs no translation
  const READ = { zener: ['outPower', 'V ÷ I'], trans: ['IC ÷ IB', 'VBE'], rect: ['outPeak', 'outPeriod', 'outRipple'], logic: ['A', 'B', 'Y'], rc: ['outTau', 'outPart'], ac: ['outReact', 'I'] };
  const word = q => (/^out/.test(q) ? t(q) : ltr(q));
  function updateReadouts() {
    const s = state.set, r = E.shows(s), u = (x, d, unit) => x.toFixed(d) + ' ' + unit;
    const list = { zener: () => [u(r[0] * r[1], 0, 'mW'), r[1] ? u(1000 * r[0] / r[1], 0, 'Ω') : '–'], trans: () => [s.ib ? (1000 * K.collector(s) / s.ib).toFixed(0) : '–', u(r[0], 3, 'V')], rect: () => [u(K.peak(s), 1, 'V'), u(K.period(s), 1, 'ms'), s.way === 'in' ? '–' : u(K.ripple(s), 2, 'V')], logic: () => [s.A, s.gate === 'not' ? '–' : s.B, r[0]], rc: () => [u(K.tau(s), 1, 's'), Math.round(100 * K.volts(s, s.t) / s.V0) + '%'], ac: () => [u(K.react(s), 0, 'Ω'), u(r[0], 2, 'mA')] }[s.kind]();
    dom.readouts.querySelectorAll('output').forEach((o, n) => { const q = ltr(list[n]); if (o.textContent !== q) o.textContent = q; });
  }

  // ---------- controls under the bench ----------
  const choice = (big, small, on, f) => { const x = el('button', { className: 'bob-btn' + (on ? ' active' : ''), onclick: f }, big === '' ? '' : el('b', { className: 'num', textContent: big }), small); x.setAttribute('aria-pressed', on); return x; };
  const row = (words, list, few) => dom.live.append(el('div', {}, el('span', { className: 'flow-label', textContent: words }), el('div', { className: 'bobs' + (few ? ' few' : '') }, ...list)));
  // Explore Mode: what can be slid on each bench: [field, name, lowest, highest, small step, large step]
  const SLIDES = { zener: [['E', 'do.E', 0, 18, 0.1, 1]], trans: [['ib', 'do.ib', 0, 100, 1, 10], ['vce', 'do.vce', 0, 10, 0.1, 1]], rect: [['f', 'do.freq', 20, 100, 1, 10]], logic: [], rc: [], ac: [['f', 'do.freq', 20, 200, 1, 10], ['V', 'do.volt', 1, 10, 0.1, 1]] };
  // A slider with a large and a small step to each side. The lab is drawn again without making the slider new, so that it can be dragged.
  function slider(id, words, low, high, by, big, get, set) {
    const i = el('input', { type: 'range', id, className: 'range', min: low, max: high, step: by, value: get() }), put = v => { set(K.clamp(Number((Math.round(v / by) * by).toFixed(3)), low, high)); i.value = get(); renderMotion(); wake(); };
    const step = q => el('button', { className: 'btn btn-small', textContent: (q > 0 ? '+' : '−') + Math.abs(q), ariaLabel: words + ' ' + (q > 0 ? '+' : '−') + Math.abs(q), onclick: () => put(get() + q) });
    i.oninput = () => put(Number(i.value)); dom.live.append(el('div', {}, el('label', { className: 'flow-label', htmlFor: id, textContent: words }), el('div', { className: 'slide' }, i, ...[-big, -by, by, big].map(step))));
  }
  // One row of buttons for a field of the bench
  const several = (words, field, list, unit, few) => row(words, list.map(v => choice(typeof v === 'number' ? v : '', typeof v === 'number' ? unit : t('way.' + v), state.set[field] === v, () => change(q => { q[field] = v; }))), few);
  const UNITS = { zener: 'V', input: 'µA', output: 'V', gain: 'µA', charge: 's', accap: 'µF' }, WORDS = { zener: 'do.E', input: 'do.ib', output: 'do.vce', gain: 'do.ib', charge: 'do.stop', accap: 'do.C' };
  const knobs = () => { several(t('do.vdiv'), 'vdiv', [1, 2, 5], 'V', true); several(t('do.tdiv'), 'tdiv', [1, 2, 5, 10], 'ms', true); };
  const toggles = put => row('A, B', ['A', 'B'].map(n => choice(n + ' = ' + state.set[n], '', !!state.set[n], () => put(n))), true);
  // What is chosen now for the next row of the table
  const now = () => (state.exam.at == null ? prac().list[0] : state.exam.at);
  function renderControls() {
    const s = state.set, id = exam() && state.exam.id, held = dom.live.contains(document.activeElement) && document.activeElement.id; dom.live.textContent = '';
    if (open() && id) {
      const e = state.exam, at = now(), put = v => { e.at = v; E.choose(id, s, v, e.h); paused = false; renderControls(); wake(); };
      if (prac().gates) { row(t(id === 'gates' ? 'do.chip' : 'do.way'), E.CHIPS.map(c => choice(c, '', at[0] === c, () => put(c + at.slice(1)))), true); toggles(n => put(at[0] + (n === 'A' ? 1 - at[1] + at[2] : at[1] + String(1 - at[2])))); }
      else if (id === 'rect') { row(t('do.way'), prac().list.map(v => choice('', t('way.' + v), at === v, () => put(v)))); knobs(); }
      else row(t(WORDS[id]), prac().list.map(v => choice(String(v), UNITS[id], at === v, () => put(v))));
    }
    if (!exam()) {
      if (s.kind === 'zener') several(t('do.turn'), 'way', ['back', 'forward'], '', true);
      if (s.kind === 'rect') { several(t('do.way'), 'way', ['in', 'half', 'full'], ''); if (s.way !== 'in') several(t('do.cap'), 'cap', [0, 47, 470], 'µF', true); knobs(); }
      if (s.kind === 'logic') toggles(n => change(q => { q[n] = 1 - q[n]; q.tried |= 1 << (2 * q.A + q.B); }));
      if (s.kind === 'logic' && s.gate === 'not') dom.live.querySelectorAll('.bob-btn')[1].classList.add('hidden');
      if (s.kind === 'rc') { several(t('do.run'), 'way', ['empty', 'charge'], '', true); several(t('do.R'), 'R', [47, 100, 220], 'kΩ', true); several(t('do.C'), 'C', [100, 220, 470], 'µF', true); }
      if (s.kind === 'ac') several(t('do.C'), 'C', P.accap.list, 'µF');
      SLIDES[s.kind].forEach(([q, words, low, high, by, big]) => slider('in-' + q, t(words), low, high, by, big, () => s[q], v => { if (s[q] === v) return; s[q] = v; E.reset(s); paused = false; }));
    }
    const lamp = id && !!prac().gates, two = id && prac().names.length > 1;
    show(dom.hint, open()); dom.hint.textContent = t('hint.' + s.kind); show(dom.real, open()); dom.real.textContent = t('real.' + s.kind);
    show(dom.entry, exam() && state.exam.step === 2 && !lamp); show(dom.box1, !!two); dom.entry.classList.toggle('one', !two); show(dom.sawBox, open() && !!lamp); show(dom.readouts, !exam()); show(dom.btnRecord, !exam() && s.kind !== 'rect');
    if (held && document.getElementById(held)) document.getElementById(held).focus(); renderMotion();
  }
  function renderMotion() {   // the buttons of the clock
    const s = state.set; show(dom.motion, open() && s.kind === 'rc'); dom.btnGo.textContent = t('btnStart'); dom.btnGo.disabled = s.phase === 'go'; dom.btnGo.classList.toggle('btn-primary', s.phase !== 'done');
    show(dom.btnPause, s.phase === 'go' && paused); dom.btnPause.textContent = t('btnGoOn');
  }

  // ---------- tables shared by both modes ----------
  const heads = id => ({ zener: ['E (V)', 'V (V)', 'I (mA)'], input: ['IB (µA)', 'VBE (V)'], output: ['VCE (V)', 'IC (mA)'], gain: ['IB (µA)', 'IC (mA)'], rect: [t('do.way'), 'Vₚ (V)', 'T (ms)'], gates: [t('th.chip'), 'A', 'B', 'Y'], morgan: [t('do.way'), 'A', 'B', 'Y'], charge: ['t (s)', 'V (V)', 'ln(V₀/V)'], accap: ['C (µF)', 'I (mA)'] }[id]);
  const cellsOf = (id, o) => { const p = P[id], r = o.r.map((v, i) => v.toFixed(p.digits[i])); return p.gates ? [...o.x, ...r] : id === 'rect' ? [t('way.' + o.x), ...r] : id === 'charge' ? [String(o.x), ...r, p.point(o, state.exam.h).y.toFixed(2)] : [String(o.x), ...r]; };
  const read = p => p.names.map((n, i) => `${n} (${p.unit[i]})`);
  const table = id => ({ heads: heads(id).map(h => (/\(/.test(h) && h !== t('do.way') ? ltr(h) : h)), row: o => cellsOf(id, o) });
  const cells = list => { const tr = el('tr'); list.forEach(c => tr.append(el('td', { className: /^[\d.–−?]/.test(c) ? 'num' : '', textContent: c }))); return tr; };
  function message(text, span) { const td = el('td', { colSpan: span, textContent: text }); td.style.textAlign = 'center'; td.style.color = 'var(--muted)'; return el('tr', {}, td); }
  function fillTable(head, body, heads, rows, newestFirst) {
    head.textContent = ''; body.textContent = '';
    head.append(el('tr', {}, ...['#', ...heads].map(h => el('th', { textContent: h }))));
    if (!rows.length) { body.append(message(t('noReadings'), heads.length + 1)); return; }
    rows.forEach((r, i) => body[newestFirst ? 'prepend' : 'append'](cells([i + 1, ...r])));
  }
  // ---------- explore panel ----------
  // The graph of free work: what the readings are, and their names. The gates have a table only, and the oscilloscope draws by itself.
  const FREE = { zener: { names: ['V (V)', 'I (mA)'], size: [-10, 2, -40, 60], digits: [2, 1] }, trans: { names: ['VCE (V)', 'IC (mA)'], size: [0, 10, 0, 20], digits: [1, 2] }, logic: { names: ['A', 'B', 'Y'] }, rc: { names: ['t (s)', 'V (V)'], size: [0, 120, 0, 10], digits: [1, 2] }, ac: { names: ['C (µF)', 'I (mA)'], size: [0, 11, 0, 25], digits: [1, 2] } };
  const plotted = k => !!(FREE[k] && FREE[k].size);
  const taken = s => { const r = E.shows(s), w = s.way === 'back' ? -1 : 1; return { zener: () => ({ x: w * r[0], y: w * r[1] }), trans: () => ({ x: s.vce, y: r[1] }), logic: () => ({ v: [s.A, s.gate === 'not' ? '–' : s.B, r[0]] }), rc: () => ({ x: Number(s.t.toFixed(1)), y: r[0] }), ac: () => ({ x: s.C, y: r[0] }) }[s.kind](); };
  const GATES = { and: 'AND', or: 'OR', nand: 'NAND', nor: 'NOR', xor: 'XOR', not: 'NOT', nn: '(NOT A) AND (NOT B)', no: '(NOT A) OR (NOT B)', na: '(NOT A) NAND (NOT B)', nr: '(NOT A) NOR (NOT B)' };   // these names are the same in every language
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
    if (s.kind === 'zener') choose('selType', 'propType', [5.6, 6.8, 9.1].map(v => [v, v + ' V']), s.vz, v => change(q => { q.vz = Number(v); state.ledger = state.ledger.filter(r => r.kind !== 'zener'); }));
    if (s.kind === 'logic' && !s.shut) choose('selGate', 'propGate', Object.keys(GATES).map(v => [v, ltr(GATES[v])]), s.gate, v => change(q => { q.gate = v; state.ledger = state.ledger.filter(r => r.kind !== 'logic'); }));
    dom.readouts.replaceChildren(...READ[s.kind].map(q => el('div', {}, el('span', { textContent: word(q) }), el('output', {})))); if (!exam()) updateReadouts();
    const F = FREE[s.kind]; show(dom.panelLedger, !exam() && !!F); show(dom.panelPlot, exam() ? graphed() : plotted(s.kind)); if (!F) return;
    const rows = state.ledger.filter(q => q.kind === s.kind); fillTable(dom.ledgerHead, dom.ledgerBody, F.names.map(ltr), rows.map(q => q.v || [minus(q.x.toFixed(F.digits[0])), minus(q.y.toFixed(F.digits[1]))]), true);
  }
  function record() {   // the capacitor may be read while the clock runs
    const s = state.set; if (s.kind === 'logic' && state.ledger.some(q => q.kind === 'logic' && String(q.v.slice(0, 2)) === String(taken(s).v.slice(0, 2)))) { toast(t('toastSame')); return; }
    state.ledger.push({ kind: s.kind, ...taken(s) }); renderExplore(); drawPlot(); toast(t('toastRecorded'));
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
  const enough = () => !E.missing(state.exam.id, state.exam.rows), graphed = () => E.graphed(state.exam.id);
  // The furthest step open now. Taking readings back out closes the graph and the marking again.
  function setLimit() { const e = state.exam; e.maxStep = e.finished && enough() ? 4 : e.passed ? 2 : 1; }
  const toTop = () => { if (window.innerWidth <= 1020) window.scrollTo(0, 0); };
  function goStep(n) {
    const e = state.exam;
    if (n > e.maxStep || n === 3 && !graphed()) return;
    if (e.step === 2 && n !== 2 && state.set.phase === 'go') E.reset(state.set);
    e.step = n;
    if (n >= 3 && graphed() && !e.line) e.line = startLine();
    if (n === 3) onPaper();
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
    dom.inCheck.value = E.helped(e.id, e.h);
    e.helped = true; e.checked = null; renderCheck(); toast(t('toastAuto'));
  }
  function logRow(saw) {
    const e = state.exam, s = state.set, no = E.unready(s); if (no) { toast(t(no)); return; }
    const r = prac().gates ? [saw] : inputs.slice(0, prac().names.length).map(i => parseFloat(i.value)), x = now();
    if (!r.every(v => v >= 0)) { toast(t('toastNeed')); return; }
    if (e.rows.some(q => q.x === x)) { toast(t('toastSame')); return; }
    inputs.forEach(i => { i.value = ''; }); e.rows.push(E.row(e.id, s, x, r)); e.line = null; e.result = null; setLimit();
    everything(); toast(t('toastRow', { n: e.rows.length }));
  }
  function undo() { const e = state.exam; e.rows.pop(); e.line = null; e.result = null; setLimit(); everything(); }
  const chips = () => (prac().gates ? ltr(E.open(state.exam.id, state.exam.rows).join(', ')) : ''), STEEP = () => ltr(state.exam.id === 'input' ? 'IB ≥ 40 µA' : 'I ≥ 2 mA');
  function toPlot() {
    const no = E.missing(state.exam.id, state.exam.rows);
    if (no) { toast(t(no, { p: chips(), v: STEEP() })); return; }
    state.exam.finished = true; setLimit(); goStep(graphed() ? 3 : 4);
  }

  // ---------- graph ----------
  function graph() {
    if (exam()) { const e = state.exam; return { pts: E.points(e.id, e.rows, e.h), a: E.axes(e.id, e.rows, e.h) }; }
    const F = FREE[plotted(kind()) ? kind() : 'ac'], all = state.ledger.filter(q => q.kind === kind() && q.x != null), [x0, x, y0, y] = F.size;
    return { pts: all, a: { x0, x, y0, y: Math.max(y, ...all.map(q => q.y * 1.1)), xl: F.names[0], yl: F.names[1] } };
  }
  const startLine = () => E.start(state.exam.id, graph().a);
  // Work saved before a scale was changed can have a ring beside the paper, where no finger reaches it: then both start again
  function onPaper() { const e = state.exam, a = E.graphed(e.id) && e.line && E.axes(e.id, e.rows, e.h); if (a && e.line.some(r => r.x < a.x0 || r.x > a.x || r.y < a.y0 || r.y > a.y)) e.line = E.start(e.id, a); }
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
    const sx = a.sx || pitch(a.x - a.x0), sy = a.sy || pitch(a.y - a.y0), each = (lo, hi, s, f) => { for (let q = Math.ceil(lo / s - 1e-6); q * s <= hi + s * 1e-6; q++) f(Number((q * s).toPrecision(8))); };
    const grid = (dx, dy, color) => { c.strokeStyle = color; c.lineWidth = 1; c.beginPath(); each(a.x0, a.x, dx, v => { const x = Math.round(b.X(v)) + 0.5; c.moveTo(x, pad.t); c.lineTo(x, foot); }); each(a.y0, a.y, dy, v => { const y = Math.round(b.Y(v)) + 0.5; c.moveTo(pad.l, y); c.lineTo(right, y); }); c.stroke(); };
    grid(sx / 5, sy / 5, 'rgba(13,92,107,.09)');
    grid(sx, sy, 'rgba(13,92,107,.26)');
    each(a.x0, a.x, sx, v => D.text(c, minus(sig(v, 4)), b.X(v), foot + 14, 13, '#46606a')); each(a.y0, a.y, sy, v => D.text(c, minus(sig(v)), pad.l - 6, b.Y(v), 13, '#46606a', 'right'));
    D.text(c, a.xl, right, H - 14, 14, '#10282f', 'right');
    c.save(); c.translate(11, pad.t + b.h / 2); c.rotate(-Math.PI / 2); D.text(c, a.yl, 0, 0, 14, '#10282f'); c.restore();
    D.line(c, [[pad.l, pad.t], [pad.l, foot], [right, foot]], '#10282f', 1.6);
    if (a.x0 < 0) D.line(c, [[b.X(0), pad.t], [b.X(0), foot]], '#46606a', 1.6); if (a.y0 < 0) D.line(c, [[pad.l, b.Y(0)], [right, b.Y(0)]], '#46606a', 1.6);
    c.save(); c.beginPath(); c.rect(pad.l - 7, pad.t - 7, b.w + 14, b.h + 14); c.clip();
    pts.forEach(q => { D.disc(c, b.X(q.x), b.Y(q.y), 5.6, '#fff'); D.disc(c, b.X(q.x), b.Y(q.y), 4.2, TEAL); });
    const words = exam() || !plotted(kind()) ? '' : t('plot.free.' + kind()); if (dom.plotLegend.textContent !== words) dom.plotLegend.textContent = words;
    const e = state.exam, q = exam() && e.step >= 3 && e.line;
    if (q) {
      const L = E.drawn(e.id, q), ends = E.steep(e.id) ? [a.y0, a.y].map(y => [b.X(L.c + L.m * y), b.Y(y)]) : [a.x0, a.x].map(x => [b.X(x), b.Y(L.c + L.m * x)]);
      D.line(c, ends, PINK, 2);
      if (e.step === 3) q.forEach(r => { const x = b.X(r.x), y = b.Y(r.y); D.disc(c, x, y, 12, PINK + '33'); c.lineWidth = 3.4; c.strokeStyle = PINK; c.beginPath(); c.arc(x, y, 7.5, 0, 7); c.stroke(); });
    }
    c.restore();
  }
  // The rings move the line. With one ring, its other end stays at zero.
  let grip = null, chosen = 0;
  const activeLine = () => exam() && state.exam.step === 3 && state.exam.line;
  function moveLine(n, x, y) {
    const q = activeLine(), { a } = box(), w = a.x - a.x0, gap = w * 0.15, up = (a.y - a.y0) * 0.15; x = clamp(x, a.x0 + (q.length > 1 ? 0 : w * 0.02), a.x); y = clamp(y, a.y0, a.y);
    if (E.steep(state.exam.id)) y = n ? Math.max(y, q[0].y + up) : Math.min(y, q[1].y - up);   // the lower ring stays the lower one
    else if (q.length > 1) x = n ? Math.max(x, q[0].x + gap) : Math.min(x, q[1].x - gap);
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
      const q = activeLine(); if (!q) return; if (ev.key === ' ' || ev.key === 'Enter') { ev.preventDefault(); chosen = (chosen + 1) % q.length; return; }
      const { a } = box(), n = Math.min(chosen, q.length - 1), s = ev.shiftKey ? 0.05 : 0.005, d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[ev.key];
      if (d) { ev.preventDefault(); moveLine(n, q[n].x + d[0] * s * (a.x - a.x0), q[n].y + d[1] * s * (a.y - a.y0)); }
    });
  }
  function renderLineInfo() {
    const e = state.exam, [p, q] = prac().spot || [2, 2], pair = r => ltr('(' + r.x.toFixed(p) + ',\u00a0' + r.y.toFixed(q) + ')'), w = e.line;
    show(dom.lineInfo, !!w); dom.lineInfo.textContent = !w ? '' : t('linePoints', { a: w.length > 1 ? pair(w[0]) : ltr('(0,\u00a00)'), b: pair(w[w.length - 1]) });
  }

  // ---------- render Practical Mode ----------
  function renderExam() {
    const e = state.exam;
    if (!e) return;
    const p = prac(), T = table(e.id);
    document.body.dataset.step = e.step; 
    dom.examTitle.textContent = t('p.' + e.id);
    dom.stepper.querySelectorAll('.step').forEach(b => {
      const i = Number(b.dataset.step);
      b.classList.toggle('active', i === e.step); b.classList.toggle('done', i < e.maxStep && i !== e.step); b.disabled = i > e.maxStep;
      if (i === e.step) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
    show(dom.stepper.querySelector('.step[data-step="3"]'), graphed()); dom.stepper.querySelector('.step[data-step="4"] b').textContent = graphed() ? '5' : '4';   // not every practical has a graph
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
    dom.schematic.innerHTML = D.drawing(e.id, e.h);
    dom.cfgText.textContent = t('cfg.' + e.id, vars()); dom.btnAuto.textContent = t(['zener', 'output', 'morgan', 'rect'].includes(e.id) ? 'btnWork' : 'btnReadIt');
    dom.labCheck.textContent = t('lbl.' + e.id); dom.inCheck.disabled = e.passed;
    renderCheck();

    // 3 Measure
    dom.measText.textContent = t('meas.' + e.id, vars());
    fillTable(dom.examHead, dom.examBody, T.heads, e.rows.map(T.row));
    dom.lab0.textContent = ltr(read(p)[0]); dom.lab1.textContent = ltr(read(p)[1] || '');
    dom.btnUndo.disabled = !e.rows.length;
    const left = p.need - e.rows.length, more = p.gates ? E.open(e.id, e.rows) : [], ok = !more.length && (!!p.gates || left <= 0);
    dom.needNote.textContent = ok ? t(p.gates ? 'needGates' : p.list.every(v => e.rows.some(o => o.x === v)) ? 'needAll' : 'needDone') : p.gates ? t('needChips', { p: chips() }) : e.id === 'rect' ? t('toastAll') : t('needMore', { n: left });
    dom.needNote.className = 'note' + (ok ? ' ok' : '');
    // 4 Plot, 5 Calculate
    dom.plotText.textContent = graphed() ? t('plot.' + e.id, vars()) : ''; renderLineInfo();
    dom.plotCanvas.tabIndex = e.step === 3 ? 0 : -1;
    dom.calcText.textContent = t('calc.' + e.id, vars()).replace(/\|/g, '\n');
    dom.answers.textContent = '';
    E.answers(e.id, e.h).forEach(a => {
      const id = 'ans-' + a.id, inp = a.list ? el('select', { id, className: 'input-ctrl' }, new Option(t('choose'), ''), ...a.list.map(v => new Option(GATES[v], v))) : el('input', { type: 'number', id, className: 'input-ctrl', step: 'any', min: a.signed ? '' : 0, inputMode: 'decimal' });
      inp.value = e.answers[a.id] == null ? '' : e.answers[a.id]; inp.oninput = () => { e.answers[a.id] = inp.value; };
      dom.answers.append(el('div', { className: 'field' }, el('label', { className: 'field-label', htmlFor: id, textContent: titled(a) }), inp));
    });
    show(dom.examFeedback, !!e.result); show(dom.afterSubmit, !!e.result);
    if (e.result) renderFeedback();
    showSheet(e.result ? e.id : null); showTest();
  }

  // ---------- marking ----------
  // v: the voltage of the full capacitor or of the supply;  r: the resistor that the student has read;  i: the current with the closed box
  const vars = () => { const { id, h } = state.exam; return id === 'charge' ? { v: ltr(h.V0.toFixed(2) + ' V'), r: ltr(h.R + ' kΩ') } : id === 'accap' ? { v: ltr(h.V.toFixed(1) + ' V'), i: ltr(E.hiddenFlow(h).toFixed(2) + ' mA') } : {}; };
  const titled = a => (a.list ? t('ans.chip', { u: ltr(a.id) }) : t('ans.' + a.id, vars()));
  function submit() {
    const e = state.exam, list = E.answers(e.id, e.h);
    if (list.some(a => (a.list ? !e.answers[a.id] : !(E.number(a, e.answers[a.id]) > 0)))) { toast(t('toastAnswers')); return; }
    e.result = {}; list.forEach(a => { e.result[a.id] = a.list ? e.answers[a.id] : E.number(a, e.answers[a.id]); });
    renderExam();
  }
  const withUnit = (x, a) => (a.list ? GATES[x] : tie((x.toFixed(a.digits) + ' ' + a.unit).trim()));
  function analyse() {
    const e = state.exam, p = prac(), N = [], add = (key, v) => { const s = t(key, v); if (!N.includes(s)) N.push(s); }, line = E.drawn(e.id, e.line), best = E.best(e.id, e.rows, e.h);
    const said = (i, x) => ltr((p.names[i] + ' = ' + x.toFixed(p.digits[i]) + ' ' + p.unit[i]).trim()), mark = E.mark(e.id, e.h, e.rows, e.line, e.result, e.answers), rows = E.answers(e.id, e.h).map((a, i) => ({ a, got: e.result[a.id], err: mark.errors[i] }));
    mark.wrote.forEach(([n, i]) => add('fbWrote', { r: n + 1, a: said(i, e.rows[n].truth[i]), b: said(i, e.rows[n].r[i]) }));
    if (p.gates) rows.forEach(({ a }) => add('fbChip', { u: ltr(a.id), g: ltr(GATES[a.value]) }));
    else rows.forEach(({ a }) => {
      const own = a.from(line, e.h, e.rows), top = a.table ? null : a.from(best, e.h, e.rows), q = titled(a), m = ltr(own > 0 ? withUnit(own, a) : '');
      if (line && !(line.m > 0 && own > 0)) add('fbSlope'); else if (top > 0) add('fbLine', { q, a: m, b: ltr(withUnit(top, a)) });
      if (mark.unit.includes(a.id)) add('fbUnit', { q }); else if (mark.math.includes(a.id)) add(a.table ? 'fbTable' : 'fbMath', { q, m });
      if (mark.coarse.includes(a.id)) add('fbRound', { q });
    });
    if (mark.off && !N.includes(t('fbSlope'))) add('fbLineOff');
    if (e.id === 'rect' && mark.level !== 'good' && !mark.wrote.length && !mark.math.length && !mark.coarse.length) add('fbRough');
    add('fact.' + e.id, vars()); add(e.pred.pick === p.right ? 'fbPredYes' : 'fbPredNo', { a: '“' + t('q.' + e.id + '.' + p.right) + '”' });
    const unit = x => ltr((x + ' ' + p.said).trim()); if (Math.abs(e.pred.guess / p.guess - 1) <= 0.02) add('fbPredYes', { a: unit(p.guess) }); else add('fbGuess', { a: unit(sig(e.pred.guess, 4)), b: unit(p.guess) });
    if (e.helped) add('fbHelped');
    return { rows, notes: N, level: mark.level };
  }
  const errOf = err => (err == null ? '–' : err >= 0 ? '+' : '−') + Math.abs(err).toFixed(1) + '%';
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
    if (good) box.append(el('div', { textContent: prac().tol ? t('fbGood', { n: Math.max(prac().tol[0][0], ...r.rows.map(q => Math.ceil(Math.abs(q.err)))) }) : t('fbAll') }));
    box.append(el('ul', {}, ...r.notes.map(n => el('li', { textContent: n }))));
  }
  // The finished practical for the printed sheet (shared/sheet.js)
  const said = (a, x) => (a.list ? withUnit(x, a) : ltr(withUnit(x, a))), sure = () => t('fbTrue');
  function sheetData() {
    const e = state.exam, T = table(e.id);
    return {
      id: e.id, title: t('p.' + e.id), aim: t('aim.' + e.id, vars()),
      tables: [{ heads: ['#', ...T.heads], rows: e.rows.map((o, i) => [i + 1, ...T.row(o, i)]) }],
      graphs: graphed() ? [dom.plotCanvas.toDataURL()] : [], calc: [graphed() ? dom.lineInfo.textContent : '', ...dom.calcText.textContent.split('\n')].filter(Boolean),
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
    if (ex) { if (!state.exam || practical) newExam(practical || 'zener'); else state.set = state.exam.set; } else state.set = state.exploreSet;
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
    dom.btnLog.addEventListener('click', () => logRow()); dom.btnOn.addEventListener('click', () => logRow(1)); dom.btnOff.addEventListener('click', () => logRow(0));
    dom.in0.addEventListener('keydown', e => { if (e.key !== 'Enter') return; if (prac().names.length > 1 && !dom.in1.value) dom.in1.focus(); else logRow(); }); dom.in1.addEventListener('keydown', e => { if (e.key === 'Enter') logRow(); });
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
    name: 'electronics', v: 1, link: wanted, explore: !!link && link[1] === 'try',
    pack: () => state.exam && { exam: Object.assign({}, state.exam, { set: exam() ? state.set : state.exam.set }) },
    open(work, on) { if (!P[work.exam.id]) throw new Error('unknown practical'); state.exam = work.exam; if (state.exam.step === 3) onPaper(); paused = true; if (on) setMode('exam'); else renderExam(); },
    again() { newExam(state.exam.id); everything(); toast(t('toastNew')); }
  });
  if (wanted && !opened) setMode('exam', wanted);

  // ---------- Discover: puzzles for ages 9 to 14, on the same bench ----------
  function openBench(s) { state.set = state.exploreSet = E.bench(s); paused = state.set.phase === 'go'; renderControls(); renderExplore(); drawPlot(); wake(); }
  const both = s => (s.tried & 8) > 0 && (s.tried & 6) > 0;   // one switch alone, and both together
  const PUZZLES = [
    { id: 'off', hide: '#panelParts', set: () => openBench({ kind: 'logic', gate: 'nand' }), check: () => (K.logic(state.set) ? 'd.off.no' : null) },
    { id: 'both', mix: ['and', 'or', 'xor'], hide: '#panelParts', set: (gate, name) => openBench({ kind: 'logic', gate, name, shut: true }), tested: () => both(state.set) },
    { id: 'flat', hide: '#panelParts', set: () => openBench({ kind: 'rect' }), check: () => { const s = state.set; return s.way === 'in' ? 'd.flat.in' : s.way === 'half' ? 'd.flat.half' : s.cap < 470 ? 'd.flat.cap' : null; } },
    { id: 'ten', hide: '#panelParts', set: () => openBench({ kind: 'trans', ib: 10, beta: 125 }), check: () => { const I = E.shows(state.set)[1]; return I < 9.8 ? 'd.ten.less' : I > 10.2 ? 'd.ten.more' : null; } },
    { id: 'slow', hide: '#panelParts', set: () => openBench({ kind: 'rc', R: 47, C: 220 }), check: () => (state.set.R < 220 ? 'd.slow.R' : state.set.C < 470 ? 'd.slow.C' : null) }
  ];
  window.OfflineDiscover.start({
    name: 'electronics', t, puzzles: PUZZLES, safe: true, hide: '#hint, #real, #panelPlot, #panelLedger, #btnRecord, #selKindBox',
    explore: () => { if (exam()) setMode('explore'); }, pack: () => state.set, open: openBench
  });
  new ResizeObserver(resize).observe(dom.bench);
  new ResizeObserver(() => drawPlot()).observe(dom.panelPlot);
  if (document.fonts && document.fonts.load) document.fonts.load('600 14px "OL Barlow"').then(resize, () => {});
  window.electronics = { state, K, E };   // for the browser checks
})();
