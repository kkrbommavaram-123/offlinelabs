/* Column and thin-layer chromatography: the choices under the bench, the notebook, Practical Mode and the puzzles.
   Science comes from ColumnsKernel, hidden values and marking from ColumnsPracticals, pictures from ColumnsDraw.
   All text comes from the JSON block with id "i18n". */
(function () {
  const K = window.ColumnsKernel, E = window.ColumnsPracticals, D = window.ColumnsDraw, P = E.PRACTICALS, I18N = window.OfflineI18n;
  const STR = window.OfflinePack.unpack(JSON.parse(document.getElementById('i18n').textContent));
  const dom = {};
  document.querySelectorAll('[id]').forEach(e => { dom[e.id] = e; });
  /* What stands on a bench: kind; w: the choices, for each kind; q: how far the test has gone, 0 to 1; phase: ready, running or done.
     secret: in a puzzle, the letter of a tablet that must not be named. In Practical Mode the exam holds w, q and phase itself. */
  const WS = { tablet: { x: 1, lamp: 'uv', read: 'front' }, solvent: { x: 1, share: 20, read: 'low' }, order: { x: 1, share: 20, run: 'X', peak: 1 }, tubes: { tube: 3, look: 'spot' }, watch: { time: 10, read: 'lane' } };
  // Explore Mode: three mixtures for the first three benches, one column with tubes, and one reaction
  const MIX = {
    tablet: ['caffeine+aspirin', 'paracetamol+ibuprofen', 'paracetamol+aspirin'].map(m => ({ X: m.split('+'), front: 86 })), solvent: [[20, 0.28, 0.32], [10, 0.26, 0.3], [40, 0.29, 0.34]].map(([best, rf, gap]) => ({ best, rf, gap, front: 88 })),
    order: ['naph+ketone+aniline', 'ketone+amide+aniline', 'naph+ester+alcohol'].map(m => ({ X: m.split('+'), hold: 20 })), tubes: [{ load: 120, hold: 12.5 }], watch: [{ done: 20, share: 30, front: 88 }]
  };
  const fresh = kind => ({ kind, w: JSON.parse(JSON.stringify(WS)), q: 0, phase: 'ready', secret: '' });
  const state = { lang: I18N.saved(STR), mode: 'explore', free: fresh('tablet'), exam: null };
  const exam = () => state.mode === 'exam', prac = () => P[state.exam.id], cur = () => (exam() ? state.exam : state.free), kind = () => (exam() ? prac().kind : state.free.kind), w = () => (exam() ? state.exam.w : state.free.w[state.free.kind]);
  const open = () => !exam() || state.exam.step === 2;   // the bench can be used

  // ---------- text ----------
  const PART = /[A-Z][A-Za-z₀-₉()]*[₀-₉²³⁺⁻]+/g;   // a formula inside a sentence keeps its direction in Arabic
  const t = (key, vars) => (rtl() ? I18N.text(STR, state.lang, key, vars).replace(PART, x => '\u2066' + x + '\u2069') : I18N.text(STR, state.lang, key, vars)).replace(/(\d) (?=(?:min|mL|mm|mg|g|%)(?![A-Za-z]))/g, '$1\u00a0');
  const showSheet = window.OfflineSheet.start({ t: (key, vars) => t(key, vars), data: () => sheetData() });
  const showTest = window.OfflineTest.start({   // a teacher's test (shared/testmode.js)
    name: 'columns', practicals: /*@UNKNOWNS@*/, t: (key, vars) => t(key, vars), exam: () => state.exam, data: () => sheetData(), notes: () => { const v = verdicts(); return v.lines.map(x => x.title + '. ' + x.out.join(' ')).concat(v.notes); },
    make: (id, rnd) => P[id].make(rnd), begin: (id, h) => { newExam(id, h); everything(); }
  });
  function toast(msg) { dom.toast.textContent = msg; dom.toast.classList.add('show'); clearTimeout(toast.timer); toast.timer = setTimeout(() => dom.toast.classList.remove('show'), 3000); }
  function el(tag, props, ...kids) { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k != null)); return e; }
  const rtl = () => I18N.info(state.lang).dir === 'rtl', ltr = x => (rtl() && x ? '\u2066' + x + '\u2069' : x);   // a whole formula, kept left to right inside Arabic
  const show = (e, on) => e.classList.toggle('hidden', !on), list = a => a.join(rtl() ? '، ' : ', '), cap = s => s.charAt(0).toLocaleUpperCase(state.lang) + s.slice(1);
  const low = s => (/^(?:.[A-ZÀ-Þ]|[A-Z][a-z]?[₀-₉²³⁺]|X\b)/.test(s) ? s : s.replace(/^./, m => m.toLocaleLowerCase(state.lang)));   // inside a sentence

  // ---------- names ----------
  const NUM = /^(?:x|share|peak|tube|time)$/, amount = (v, unit) => ltr((typeof v === 'number' && unit === 'mg' ? v.toFixed(1) : String(v)) + '\u00a0' + unit);
  // What can be chosen on a bench of Explore Mode. In Practical Mode the practical says it.
  function freeFields(k, x) {
    const own = { tablet: () => P.tablet.fields(), solvent: () => P.solvent.fields(), order: () => [['share', [20, 40, 80]], ...P.order.fields(null, x)], tubes: () => P.tubes.fields(), watch: () => P.watch.fields() }[k]();
    return MIX[k].length > 1 ? [['x', [1, 2, 3]], ...own] : own;
  }
  const fields = () => (exam() ? prac().fields(state.exam.h, w()) : freeFields(kind(), w())), own = () => Object.fromEntries(fields().map(([f]) => [f, w()[f]]));
  const matter = v => (K.FORMULA[v] ? t('s.' + v) + ' (' + ltr(K.FORMULA[v]) + ')' : t('s.' + v)), percent = v => ltr(v + '\u00a0%'), minutes = n => ltr(n + '\u00a0min');
  const name = (f, v) => ({ read: () => (/^(?:front|low|high|lane)$/.test(v) ? t('read.' + v) : matter(v)), run: () => (v === 'X' ? t('run.X') : v === 'blank' ? t('run.blank') : matter(v)), share: () => percent(v), time: () => minutes(v), peak: () => t('peakN', { n: v }), tube: () => t('tubeN', { n: v }), x: () => String(v) }[f] || (() => t(f + '.' + v)))();
  // The two lines on a chip: a number or a formula, and a name in words
  function chip(f, v) {
    if (f === 'peak' || f === 'tube') return [String(v), '']; if (NUM.test(f)) return [name(f, v), '']; if (f === 'run' && K.FORMULA[v]) return [K.FORMULA[v], t('s.' + v)];
    return f === 'read' && v in K.PILLS ? [D.laneTag(v), name(f, v)] : ['', name(f, v)];
  }
  // What a row of the notebook is about, in words
  const didText = (id, x) => list(P[id].fields(state.exam.h, x).map(([f], i) => (i ? low(name(f, x[f])) : name(f, x[f]))));
  const seen = k => t('o.' + k), say = r => (r.say === 'num' ? amount(r.v, r.unit) : seen(r.say));

  // ---------- the bench ----------
  const LENGTH = { tablet: 5, solvent: 4, order: 6, tubes: 6, watch: 4 };
  // Everything the picture and the chemistry need to know
  function bench() {
    const c = cur(), k = kind(), x = w();
    return Object.assign(exam() ? prac().bench(state.exam.h, x) : Object.assign({ kind: k }, MIX[k][(x.x || 1) - 1], k === 'watch' ? {} : { share: x.share }, x), k === 'watch' && !exam() ? { share: MIX.watch[0].share } : {}, { q: c.q, phase: c.phase });
  }
  const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let scene = D.TALL, scale = 1, dpr = 1, asked = false, last = 0, clock = 0, roomFor = null;
  const bg = dom.benchRoom.getContext('2d'), ctx = dom.benchCanvas.getContext('2d');
  function resize() {
    const W = dom.bench.clientWidth; if (!W) return;
    scene = W >= 560 ? D.WIDE : D.TALL; dom.bench.classList.toggle('wide', scene === D.WIDE);
    scale = W / scene.w; dpr = Math.min(navigator.deviceMemory <= 2 ? 1.5 : 2, window.devicePixelRatio || 1);
    [dom.benchCanvas, dom.benchRoom].forEach(c => { c.width = Math.round(W * dpr); c.height = Math.round(scene.h * scale * dpr); });
    [bg, ctx].forEach(c => c.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0)); roomFor = null; wake();
  }
  function wake() { if (!asked) { asked = true; last = performance.now(); requestAnimationFrame(tick); } }
  function tick(now) {
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)), c = cur(); last = now; clock += dt;
    if (c.phase === 'running') { c.q = Math.min(1, c.q + dt / (calm ? 0.4 : LENGTH[kind()])); if (c.q >= 1) { c.phase = 'done'; renderBench(); } }
    if (roomFor !== scene) { roomFor = scene; D.room(bg, scene); }
    ctx.clearRect(0, 0, scene.w, scene.h); const s = bench(); D.bench(ctx, scene, s, calm ? 1 : clock);
    if (c.phase === 'running' || (!calm && c.phase === 'done' && !document.hidden)) requestAnimationFrame(tick); else asked = false;   // bubbles, steam and flames keep moving
  }
  function go() { const c = cur(); if (c.phase === 'running') return; c.q = 0; c.phase = 'running'; if (exam()) state.exam.obs = ''; everything(); if (dom.bench.getBoundingClientRect().top < 0) window.scrollTo({ top: Math.max(0, dom.bench.getBoundingClientRect().top + window.scrollY - 60), behavior: calm ? 'auto' : 'smooth' }); }   // on a phone the bench may be out of sight
  const LATER = ['read', 'lamp', 'peak', 'tube', 'look'];   // these can be changed when the run is over, without a new one
  function choose(field, v) {
    const c = cur(), x = w(); if (c.phase === 'running' || x[field] === v) return; x[field] = v; if (exam()) state.exam.obs = '';
    if (!(LATER.includes(field) && c.phase === 'done')) { c.q = 0; c.phase = 'ready'; } everything();   // another choice: a clean start
  }
  // What can be seen now, in words, and the reason
  function seenNow(s) {
    if (cur().phase !== 'done') return []; const unit = K.unit(s); if (!unit) return [seen([...K.truths(s)][0])]; if (!K.seenOn(s)) return [t('o.pale')]; if (!K.there(s)) return [t('o.nospot')];
    return [t('num.' + unit, { v: ltr(K.value(s).toFixed(1) + '\u00a0' + unit) })];
  }
  function why(s) {
    if (s.kind === 'tablet') return t(s.lamp === 'day' ? 'why.day' : 'why.tablet'); if (s.kind === 'order') return t(s.run === 'blank' ? 'why.blank' : s.share > K.SHARE ? 'why.strong' : 'why.order');
    if (s.kind === 'solvent') { const rf = K.rf(s, 'low'); return t(rf < K.GOOD[0] ? 'why.slow' : rf > K.GOOD[1] ? 'why.fast' : 'why.good'); }
    return t('why.' + (s.kind === 'watch' ? K.lane(s) : s.look === 'weigh' ? 'weigh' : [...K.truths(s)][0]));
  }

  // ---------- panels ----------
  function chips(label, values, now, f) {
    const two = values.map(v => chip(label, v)), box = el('div', { className: 'chips' + (two.every(x => !x[1]) ? ' short' : two.some(x => x[0]) ? '' : ' words') }, ...values.map((v, i) => { const [big, small] = two[i], b = el('button', { className: 'chip', onclick: () => f(v) }, big ? el('b', { textContent: big }) : null, small || null); b.type = 'button'; b.dataset.v = v; b.setAttribute('aria-pressed', v === now); return b; }));
    return el('div', { className: 'row-' + label }, el('span', { className: 'flow-label', textContent: t('f.' + label) }), box);
  }
  // Explore Mode on a wide screen: the choices beside the bench. Otherwise they stand under it.
  const broad = matchMedia('(min-width: 1021px)');
  function place() {
    const side = broad.matches && !exam(); show(dom.panelParts, side); if ((dom.live.parentNode === dom.parts) === side) return;
    if (side) dom.parts.append(dom.kindBox, dom.live); else { dom.under.prepend(dom.kindBox); dom.real.before(dom.live); }
  }
  function renderBench() {
    const c = cur(), k = kind(), s = bench(), busy = c.phase === 'running', x = w(), told = state.free.secret && !exam();
    place(); show(dom.tools, open()); show(dom.kindBox, !exam());
    dom.selKind.replaceChildren(...Object.keys(WS).map(v => new Option(t('p.' + v), v))); dom.selKind.value = state.free.kind;
    const held = [...dom.live.querySelectorAll('button')].indexOf(document.activeElement);   // for students who use the keyboard
    dom.live.replaceChildren(...fields().map(([f, v]) => chips(f, v, x[f], q => choose(f, q))));
    dom.live.querySelectorAll('button').forEach((b, i) => { b.disabled = busy; if (i === held) b.focus({ preventScroll: true }); });
    dom.btnGo.textContent = t(c.phase === 'done' ? 'btnAgain' : 'go.' + k); dom.btnGo.disabled = busy;
    dom.hint.textContent = busy ? t('hintWait') : c.phase === 'done' ? t(exam() ? 'hintWrite' : 'hintDone') : t('hint.' + k);
    dom.real.textContent = t('real.' + k);
    // Explore Mode says what happened. In Practical Mode the student looks, unless they ask to be told.
    const seen = !exam() || (state.exam.told && !K.unit(s)) ? seenNow(s) : [], eq = !exam() && !told && c.phase === 'done' ? K.equation(s) : null;
    dom.seen.replaceChildren(...(seen.length ? [el('ul', {}, ...seen.map(q => el('li', { textContent: q }))), ...(!exam() && !told ? [eq ? el('span', { className: 'num', textContent: eq }) : null, el('p', { textContent: why(s) })].filter(Boolean) : [])] : []));
    wake();
  }
  function renderEntry() {
    const e = state.exam; show(dom.entry, exam() && e.step === 2); if (!exam()) return; const s = bench(), scales = K.unit(s);
    show(dom.selObs, !scales); show(dom.numObs, scales); show(dom.tellBox, !scales); dom.lblSaw.textContent = t(scales ? 'lblRead.' + scales : 'lblSaw'); dom.lblSaw.htmlFor = scales ? 'numObs' : 'selObs';
    dom.selObs.replaceChildren(new Option(t('pick'), ''), new Option(t('o.' + (e.id === 'tubes' ? 'tube' : 'lane') + '.none'), (e.id === 'tubes' ? 'tube' : 'lane') + '.none'), ...prac().says.map(k => new Option(seen(k), k))); if (scales) dom.numObs.value = e.obs; else dom.selObs.value = e.obs;
    dom.doing.textContent = didText(e.id, e.w); dom.chkNames.checked = e.told;
  }
  function everything() { renderBench(); renderEntry(); renderExam(); }
  function applyLanguage() { I18N.apply(STR, state.lang); document.title = I18N.plain(STR, state.lang, 'appTitle'); everything(); }

  // ---------- Practical Mode ----------
  function newExam(id, given) {
    const h = given || P[id].make(Math.random), first = {}; for (let f; (f = P[id].fields(h, first).find(([k]) => !(k in first)));) first[f[0]] = f[1][0];   // what can be chosen may hang on the first choice
    state.exam = { id, run: Math.random(), h, step: 0, maxStep: 0, pred: null, setup: null, checked: null, passed: false, helped: false, told: false, w: first, q: 0, phase: 'ready', obs: '', rows: [], answers: {}, result: null };
    document.querySelectorAll('input[name=pred], input[name=cfg]').forEach(x => { x.checked = false; });
  }
  const enough = () => state.exam.rows.length >= prac().need;
  function setLimit() { const e = state.exam; e.maxStep = e.passed ? (enough() ? 3 : 2) : e.pred ? 1 : 0; }
  const toTop = () => { if (window.innerWidth <= 1020) window.scrollTo(0, 0); };
  function goStep(n) { const e = state.exam; if (n > e.maxStep) return; if (e.phase === 'running') { e.phase = 'done'; e.q = 1; } e.step = n; everything(); toTop(); }
  function lock() { const x = document.querySelector('input[name=pred]:checked'); if (!x) { toast(t('toastPredict')); return; } state.exam.pred = { pick: Number(x.value) }; setLimit(); goStep(1); }
  function checkSetup() {
    const e = state.exam; e.checked = e.setup == null ? 'chkEmpty' : e.setup === prac().cfg ? 'ok' : 'cfg.' + e.id + '.no'; renderExam(); if (e.checked !== 'ok') return;
    e.passed = true; setLimit(); goStep(2); toast(t('toastReady'));
  }
  function helpSetup() { const e = state.exam; e.setup = prac().cfg; e.checked = null; e.helped = true; renderExam(); toast(t('toastAuto')); }
  function logRow() {
    const e = state.exam, s = bench(), scales = K.unit(s), k = scales ? E.number(dom.numObs.value) : dom.selObs.value;
    if (e.phase === 'running') { toast(t('toastWait')); return; } if (e.phase === 'ready') { toast(t('toastDo')); return; } if (scales === 'mm' && !(K.seenOn(s) && K.there(s))) { toast(t(K.seenOn(s) ? 'o.nospot' : 'o.pale')); return; } if (scales ? !(k >= 0) : !k) { toast(t(scales ? 'toastNumber' : 'toastSee')); return; }
    if (e.rows.some(r => E.same(r.w, own()) && (scales ? r.v === k : r.say === k))) { toast(t('toastSame')); return; }
    e.rows.push(E.row(e.id, e.h, e.w, k)); e.obs = ''; e.result = null; setLimit(); everything(); toast(t('toastRow', { n: e.rows.length }));
  }
  function undo() { const e = state.exam; e.rows.pop(); e.result = null; setLimit(); everything(); }
  function submit() {
    const e = state.exam, ask = prac().ask(e.h); if (ask.some(([q, values]) => !values && !(E.number(e.answers[q]) >= 0))) { toast(t('toastNumber')); return; }
    if (ask.some(([q]) => !e.answers[q])) { toast(t('toastAnswers')); return; } e.result = Object.assign({}, e.answers); renderExam();
  }

  // The questions at the end, their answers, and what was hidden, in words
  const askText = (id, q, short) => t((short && /^(?:rf|rfbest|rfcol|rfnew|share)$/.test(q) ? 'ans.' : 'ask.') + q);
  function answerText(id, q, v) {
    if (/^rf/.test(q)) return ltr(typeof v === 'number' ? v.toFixed(2) : String(v).trim()); if (q === 'share') return ltr((typeof v === 'number' ? v.toFixed(1) : String(v).trim().replace(/\s*[%٪]$/, '')) + '\u00a0%');
    if (q === 'best') return percent(v); if (q === 'time') return minutes(Number(v)); if (q === 'last' || q === 'start') return t('tubeN', { n: v }); if (q === 'more') return t('way.' + v); if (q === 'polar' || q === 'product') return t('spot.' + v); return matter(v);
  }
  function renderExam() {
    const ex = exam(), e = state.exam; show(dom.panelExam, ex); if (!e) return;
    const p = prac(), step = e.step; document.body.dataset.step = step; dom.examTitle.textContent = t('p.' + e.id);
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

    // 3 Test
    dom.measText.textContent = t('meas.' + e.id);
    dom.examHead.replaceChildren(el('tr', {}, ...['#', t('colDid'), t('colSaw')].map(x => el('th', { textContent: x }))));
    dom.examBody.replaceChildren(...(e.rows.length ? e.rows.map((x, i) => el('tr', {}, ...[String(i + 1), didText(e.id, x.w), say(x)].map(y => el('td', { textContent: y })))) : [el('tr', {}, el('td', { colSpan: 3, textContent: t('noRows') }))]));
    dom.btnUndo.disabled = !e.rows.length; dom.btnToCalc.disabled = !enough(); dom.needNote.textContent = enough() ? t('needDone') : t('needMore', { n: p.need - e.rows.length }); dom.needNote.className = 'note' + (enough() ? ' ok' : '');

    // 4 Conclude
    dom.answers.replaceChildren(...p.ask(e.h).map(([q, values]) => {
      const id = 'ans-' + q, x = values ? el('select', { className: 'input-ctrl', id }, new Option(t('pick'), ''), ...values.map(v => new Option(cap(answerText(e.id, q, v)), v))) : el('input', { className: 'input-ctrl', id, type: 'text', inputMode: 'decimal', autocomplete: 'off' });
      x.value = e.answers[q] || ''; x.oninput = () => { e.answers[q] = x.value; }; return el('div', { className: 'field' }, el('label', { className: 'field-label', htmlFor: id, textContent: askText(e.id, q) }), x);
    }));
    show(dom.examFeedback, !!e.result); show(dom.afterSubmit, !!e.result); if (e.result) renderFeedback();
    showSheet(e.result ? e.id : null); showTest();
  }
  function equationsOf(id, h, q) {
    const at = w => [K.equation(P[id].bench(h, w))];
    if (id === 'tablet') return at({ lamp: 'uv', read: q === 'low' ? 'low' : 'high' }); if (q === 'rfbest') return at({ share: h.best, read: 'low' }); if (q === 'rfcol') return at({ run: 'X', peak: 2 }); if (q === 'rfnew') return at({ time: h.done, read: 'low' }); if (q === 'product') return [K.STEP];
    if (q === 'share') { const m = E.collected(h); return [`${m.toFixed(1)} mg ÷ ${K.LOAD} mg × 100 = ${(m / K.LOAD * 100).toFixed(1)} %`]; } return [];
  }
  function helpText(m) {
    const h = m.help; if (!h) return null; const v = { a: h.a, b: h.b, c: h.c, n: h.n };
    if (h.k === 'help.best' || h.k === 'help.rfbest') ['a', 'b', 'c'].forEach(k => { if (v[k]) v[k] = percent(v[k]); }); if (/^help\.(?:time|product|rfnew)$/.test(h.k)) ['a', 'b'].forEach(k => { if (v[k] != null) v[k] = minutes(v[k]); }); if (h.s) v.s = matter(h.s);
    return t('helpWith', { h: t(h.k, v) });
  }
  function verdicts() {
    const e = state.exam, x = Object.assign({}, e, { answers: e.result }), marks = E.mark(x);
    const lines = marks.map(m => {
      const out = m.right ? [t(m.proved ? 'fbProved' : 'fbLucky')] : [t('fbWrong', { b: answerText(e.id, m.id, m.got) }), m.proved ? t('fbCheck') : null]; if (!m.proved) out.push(helpText(m));
      const ask = askText(e.id, m.id, true); return { title: ask + (/[?؟]$/.test(ask) ? ' ' : ': ') + cap(answerText(e.id, m.id, m.truth)), out: out.filter(Boolean), eq: equationsOf(e.id, e.h, m.id) };
    });
    const notes = []; e.rows.forEach((r, i) => { if (!r.ok) notes.push(r.say === 'num' ? t('fbRead', { r: i + 1, a: say(r), b: amount(r.unit === 'mg' ? r.truth : Math.round(r.truth), r.unit) }) : t('fbRow', { r: i + 1, a: say(r), b: seen(r.truth) })); });
    E.slips(x).forEach(k => notes.push(t(k))); notes.push(t('fact.' + e.id)); notes.push(t(e.pred.pick === prac().right ? 'fbPredYes' : 'fbPredNo', { a: t('q.' + e.id + '.' + prac().right) }));
    if (e.told) notes.push(t('fbTold')); if (e.helped) notes.push(t('fbHelped'));
    const [kind, head] = { all: ['pass', 'fbAll'], notes: ['warn', 'fbNotes'], some: ['warn', 'fbSome'], not: ['fail', 'fbNot'] }[E.grade(x, marks)];
    return { kind, head: t(head), lines, notes };
  }
  function renderFeedback() {
    const v = verdicts(), box = dom.examFeedback; box.className = 'feedback-box ' + v.kind;
    box.replaceChildren(el('p', { textContent: v.head, style: 'font-weight:600;margin-bottom:10px' }), ...v.lines.map(x => el('div', { className: 'verdict' }, el('b', { textContent: x.title }), ...x.out.map(o => el('span', { textContent: o })), ...x.eq.map(q => el('span', { className: 'num', textContent: ltr(q) })))), el('ul', {}, ...v.notes.map(n => el('li', { textContent: n }))));
  }
  function sheetData() {   // the finished practical for the printed sheet (shared/sheet.js)
    const e = state.exam, marks = E.mark(Object.assign({}, e, { answers: e.result }));
    return {
      id: e.id, title: t('p.' + e.id), aim: t('aim.' + e.id), graphs: [], tables: [{ heads: ['#', t('colDid'), t('colSaw')], rows: e.rows.map((r, i) => [i + 1, didText(e.id, r.w), say(r)]) }],
      calc: [...new Set(marks.flatMap(m => equationsOf(e.id, e.h, m.id)).map(ltr))],
      results: marks.map(m => [[askText(e.id, m.id, true), cap(answerText(e.id, m.id, m.got))], [t('fbTrue'), cap(answerText(e.id, m.id, m.truth))]])
    };
  }
  function labSheet() {
    const e = state.exam, v = verdicts(), out = [t('p.' + e.id), t('aim.' + e.id), '']; e.rows.forEach((x, i) => out.push([i + 1, didText(e.id, x.w), say(x)].join('\t')));
    out.push(''); v.lines.forEach(x => out.push(x.title, ...x.out.map(o => '  ' + o), ...x.eq.map(q => '  ' + q))); out.push('', ...v.notes.map(n => '- ' + n)); return out.join('\n');
  }
  function setMode(mode, practical) {
    const c = cur(); if (c && c.phase === 'running') { c.phase = 'done'; c.q = 1; }
    if (mode === 'exam' && (!state.exam || practical)) newExam(practical || 'tablet');
    state.mode = mode; document.body.dataset.mode = mode;
    [[dom.tabExplore, mode !== 'exam'], [dom.tabExam, mode === 'exam']].forEach(([b, on]) => { b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); });
    everything();
  }

  // ---------- start ----------
  function bind() {
    dom.langSelect.addEventListener('change', e => { state.lang = e.target.value; I18N.save(state.lang); applyLanguage(); });
    [dom.tabExplore, dom.tabExam].forEach(b => b.addEventListener('click', () => { if (state.mode !== b.dataset.mode) setMode(b.dataset.mode); }));
    dom.selKind.onchange = () => { Object.assign(state.free, { kind: dom.selKind.value, q: 0, phase: 'ready' }); everything(); }; dom.btnGo.onclick = go;
    dom.selPractical.addEventListener('change', e => { newExam(e.target.value); everything(); }); dom.btnNew.onclick = () => { newExam(state.exam.id); everything(); toast(t('toastNew')); };
    dom.stepper.addEventListener('click', e => { const b = e.target.closest('.step'); if (b && !b.disabled) goStep(Number(b.dataset.step)); });
    dom.cfgQ.addEventListener('change', e => { state.exam.setup = Number(e.target.value); state.exam.checked = null; dom.checkMsg.textContent = ''; });
    dom.btnLock.onclick = lock; dom.btnCheck.onclick = checkSetup; dom.btnAuto.onclick = helpSetup; dom.btnLog.onclick = logRow; dom.btnUndo.onclick = undo; dom.btnToCalc.onclick = () => goStep(3); dom.btnSubmit.onclick = submit;
    dom.selObs.onchange = () => { state.exam.obs = dom.selObs.value; }; dom.numObs.oninput = () => { state.exam.obs = dom.numObs.value; }; dom.chkNames.onchange = () => { state.exam.told = dom.chkNames.checked; everything(); };
    dom.btnCopy.onclick = () => { try { navigator.clipboard.writeText(labSheet()).then(() => toast(t('toastCopied')), () => toast(t('toastCopyFailed'))); } catch (x) { toast(t('toastCopyFailed')); } };
    broad.addEventListener('change', renderBench); document.addEventListener('visibilitychange', wake); new ResizeObserver(resize).observe(dom.bench); if (document.fonts && document.fonts.ready) document.fonts.ready.then(resize);
  }
  I18N.menu(dom.langSelect, STR, state.lang);
  const link = /^#(practical|try)-(\w+)$/.exec(location.hash), wanted = link && link[1] === 'practical' && P[link[2]] ? link[2] : null;   // the library links straight to one practical, or to one bench
  if (link && link[1] === 'try' && WS[link[2]]) state.free.kind = link[2];
  bind(); I18N.apply(STR, state.lang); setMode('explore'); resize(); applyLanguage();
  const still = c => Object.assign({}, c, c.phase === 'running' ? { phase: 'done', q: 1 } : {});   // a test that is going on is over after a reload
  // Raise v when the shape of state.exam changes, so that older saved work is not opened.
  const opened = window.OfflineSave.start({
    name: 'columns', v: 1, link: wanted, explore: !!link && link[1] === 'try', pack: () => state.exam && { exam: still(state.exam) },
    open(work, on) { if (!P[work.exam.id]) throw new Error('unknown practical'); state.exam = work.exam; if (on) setMode('exam'); else renderExam(); },
    again() { newExam(state.exam.id); everything(); toast(t('toastNew')); }
  });
  if (wanted && !opened) setMode('exam', wanted);

  // ---------- Discover: puzzles for ages 9 to 14, on the same bench ----------
  const lay = (kind, x, secret) => { const f = fresh(kind); Object.assign(f.w[kind], x); f.secret = secret || ''; state.free = f; everything(); }, done = () => state.free.phase === 'done';
  const goal = (no, still, ok) => () => (!done() ? no : ok(bench()) ? null : still);
  const PUZZLES = [
    { id: 'empty', hide: '.row-x, .row-read', set: () => lay('tablet', { lamp: 'day' }), check: goal('d.empty.no', 'd.empty.still', s => s.lamp !== 'day') },
    { id: 'awake', mix: [1, 2, 3], hide: '.row-x, .row-read, .row-lamp, #panelParts', set: (x, u) => lay('tablet', { x, read: 'low' }, u), tested: done },
    { id: 'climb', hide: '.row-x, .row-read', set: () => lay('solvent', { x: 2, share: 5 }), check: goal('d.climb.no', 'd.climb.still', s => K.rf(s, 'low') > 0.5) },
    { id: 'squeeze', hide: '.row-x, .row-run, .row-peak', set: () => lay('order', { x: 3, share: 80 }), check: goal('d.squeeze.no', 'd.squeeze.still', s => s.share === 20) },
    { id: 'gone', hide: '.row-read', set: () => lay('watch', { time: 5 }), check: goal('d.gone.no', 'd.gone.still', s => s.time === s.done) }
  ];
  window.OfflineDiscover.start({
    name: 'columns', t, safe: true, puzzles: PUZZLES, hide: '#kindBox, #real, #hint', explore: () => { if (exam()) setMode('explore'); }, open: s => { state.free = s; everything(); }, pack: () => still(state.free)
  });
  window.columns = { state, K, E, go };   // for the browser checks
})();
