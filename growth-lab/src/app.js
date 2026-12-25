/* Growth and movement: the choices under the bench, the notebook, Practical Mode and the puzzles.
   Numbers come from GrowthKernel, hidden values and marking from GrowthPracticals, pictures from GrowthDraw.
   All text comes from the JSON block with id "i18n". */
(function () {
  const K = window.GrowthKernel, E = window.GrowthPracticals, D = window.GrowthDraw, P = E.PRACTICALS, I18N = window.OfflineI18n;
  const STR = window.OfflinePack.unpack(JSON.parse(document.getElementById('i18n').textContent));
  const dom = {};
  document.querySelectorAll('[id]').forEach(e => { dom[e.id] = e; });
  /* What stands on a bench: kind; w: the choices, for each kind; n: 1 once the waiting is over; q: how far the waiting has gone; busy: it is going on.
     In Practical Mode the exam holds w, n, q and busy itself. */
  const WS = { bend: { seed: 'whole', light: 'side' }, dish: { type: 'still', part: 'root' }, root: { gap: 4 }, chamber: { who: 'lice', run: 1 }, mimosa: { from: 'above', mm: 30 }, pea: { plant: 'cut', day: 9 }, shoot: { t: 20 } };
  const SIZE = { bend: { a: 42 }, root: { peak: 4, total: 17 }, chamber: { counts: { lice: [8, 9, 8, 10], maggot: [9, 10, 9, 9], same: [6, 4, 5, 7] } }, mimosa: { v: 25 }, pea: { start: 10, r: 4.5 }, shoot: { d: 20, f: 2 } };   // Explore Mode
  const fresh = kind => ({ kind, w: JSON.parse(JSON.stringify(WS)), n: 0, q: 0, busy: false });
  const state = { lang: I18N.saved(STR), mode: 'explore', free: fresh('bend'), exam: null };
  const exam = () => state.mode === 'exam', prac = () => P[state.exam.id], cur = () => (exam() ? state.exam : state.free), kind = () => (exam() ? prac().kind : state.free.kind), w = () => (exam() ? state.exam.w : state.free.w[state.free.kind]);
  const open = () => !exam() || state.exam.step === 2;   // the bench can be used
  const letter = v => /^[PQR]$/.test(v), inst = k => K.INST[k];

  // ---------- text ----------
  const t = (key, vars) => I18N.text(STR, state.lang, key, vars).replace(/(\d) (?=(?:mm|min|°C|cm)(?![A-Za-z]))/g, '$1\u00a0');
  const showSheet = window.OfflineSheet.start({ t: (key, vars) => t(key, vars), data: () => sheetData() });
  const showTest = window.OfflineTest.start({   // a teacher's test (shared/testmode.js)
    name: 'growth', practicals: /*@UNKNOWNS@*/, t: (key, vars) => t(key, vars), exam: () => state.exam, data: () => sheetData(), notes: () => { const v = verdicts(); return v.lines.map(x => x.title + '. ' + x.out.join(' ')).concat(v.notes); },
    make: (id, rnd) => P[id].make(rnd), begin: (id, h) => { newExam(id, h); everything(); }
  });
  function toast(msg) { dom.toast.textContent = msg; dom.toast.classList.add('show'); clearTimeout(toast.timer); toast.timer = setTimeout(() => dom.toast.classList.remove('show'), 3000); }
  function el(tag, props, ...kids) { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k != null)); return e; }
  const rtl = () => I18N.info(state.lang).dir === 'rtl', ltr = x => (rtl() && x ? '\u2066' + x + '\u2069' : x);   // a number with its unit, kept left to right inside Arabic
  const show = (e, on) => e.classList.toggle('hidden', !on), list = a => a.join(rtl() ? '، ' : ', '), low = s => s.charAt(0).toLocaleLowerCase(state.lang) + s.slice(1);
  // A formula in words. In Arabic the whole line runs from right to left, sign by sign.
  const flow = s => (!rtl() ? s : s.replace(/[\u2066\u2069]/g, '').replace(/(^| )\(/g, '$1\u0002(').split(/( [=×÷−] |\u0002\(|\)(?= |$))/).map((x, i) => (i % 2 ? '\u200f' + x.replace('\u0002', '') + '\u200f' : I18N.isolate(x, state.lang))).join(''));
  const UNIT = { angle: '°', gap: 'mm', count: '', time: 's', side: 'mm', way: 'mm' }, unit = (v, u) => ltr(v + (u ? (u === '°' ? '' : '\u00a0') + u : ''));
  const said = v => t('say.' + v), amount = (v, i) => (i === 'look' ? said(v) : unit(String(Number((Math.round(v / K.STEP[i]) * K.STEP[i]).toFixed(2))), UNIT[i])), typed = (v, i) => (i === 'look' ? said(v) : unit(String(v), UNIT[i]));

  // ---------- names ----------
  const FIELDS = {
    bend: [['seed', K.PLANTS], ['light', ['side', 'turn']]], dish: [['type', K.TYPES], ['part', ['root', 'shoot']]], root: [['gap', E.GAPS]], chamber: [['who', ['lice', 'maggot', 'same']], ['run', E.RUNS]],
    mimosa: [['from', ['above', 'below']], ['mm', E.AT]], pea: [['plant', ['whole', 'cut', 'paste']], ['day', E.DAYS]], shoot: [['t', E.WARM]]
  };
  const fields = () => (exam() ? prac().fields : FIELDS[kind()]), days = v => t('day', { n: v });
  const chip = (f, v) => ({ t: () => [v + ' °C', ''], mm: () => [v + ' mm', ''], dish: () => [v, ''], gap: () => [String(v), ''], day: () => ['', days(v)], run: () => ['', t('run', { n: v })] }[f] || (() => ['', t(f + '.' + v)]))();
  const when = (k, x) => (k === 'pea' ? days(x.day) : t('at.' + k));
  function didText(id, r) {   // what was done for one row, in words
    const x = r.w; return list({ tip: () => [t('seed.' + x.seed), t('light.' + x.light)], down: () => [x.dish + ': ' + low(t('part.' + x.part))], zones: () => [t('gap', { n: x.gap })], crawl: () => [t('who.' + x.who), low(t('run', { n: x.run }))], touch: () => [t('from.' + x.from), unit(x.mm, 'mm')], side: () => [t('plant.' + x.plant), low(days(x.day))], warm: () => [unit(x.t, '°C')] }[id]());
  }

  // ---------- the bench ----------
  const LEN = { bend: 5.5, dish: 5.5, root: 5, chamber: 5.5, mimosa: 5, pea: 5, shoot: 5 };   // seconds for the waiting
  const CLOCK = { bend: q => [Math.round(6 * q), 'h'], dish: q => [Math.round(24 * q), 'h'], root: q => [Math.round(24 * q), 'h'], chamber: q => [Math.round(10 * q), 'min'], shoot: q => [Math.round(5 * q), 'min'] };   // the time that it stands for. The pea plant has a calendar, and the leaf a clock in its film.
  function bench(n = cur().n) {   // everything the picture and the science need to know
    const c = cur(), k = kind(), x = w(), b = exam() ? Object.assign(prac().bench(state.exam.h, x, n), { name: x.dish || '' }) : Object.assign({ kind: k, n }, SIZE[k], x);
    return Object.assign(b, { q: c.q, busy: c.busy, secret: exam() && k === 'dish' });
  }
  const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let scene = D.TALL, scale = 1, dpr = 1, asked = false, lastTime = 0, clock = 0, roomFor = null;
  const bg = dom.benchRoom.getContext('2d'), ctx = dom.benchCanvas.getContext('2d');
  function resize() {
    const W = dom.bench.clientWidth; if (!W) return;
    scene = W >= 560 ? D.WIDE : D.TALL; dom.bench.classList.toggle('wide', scene === D.WIDE);
    scale = W / scene.w; dpr = Math.min(navigator.deviceMemory <= 2 ? 1.5 : 2, window.devicePixelRatio || 1);
    [dom.benchCanvas, dom.benchRoom].forEach(c => { c.width = Math.round(W * dpr); c.height = Math.round(scene.h * scale * dpr); });
    [bg, ctx].forEach(c => c.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0)); roomFor = null; wake(); drawGraph();
  }
  function wake() { if (!asked) { asked = true; lastTime = performance.now(); requestAnimationFrame(tick); } }
  function finish(c) { c.busy = false; c.q = 0; c.n = 1; }
  function tick(now) {
    const dt = Math.min(0.1, Math.max(0, (now - lastTime) / 1000)), c = cur(); lastTime = now; clock += dt;
    if (c.busy) { c.q = Math.min(1, c.q + dt / (calm || (kind() === 'pea' && !w().day) ? 0.4 : LEN[kind()])); if (c.q >= 1) { finish(c); everything(); } }
    if (roomFor !== scene) { roomFor = scene; D.room(bg, scene); }
    ctx.clearRect(0, 0, scene.w, scene.h); D.bench(ctx, scene, bench(), calm ? 1 : clock);
    const span = c.busy && CLOCK[kind()] && CLOCK[kind()](c.q); if (span) D.pill(ctx, scene.w - 58, scene.h - 24, span.join(' '));
    if (c.busy) requestAnimationFrame(tick); else asked = false;
  }
  function reset() { const c = cur(); c.n = 0; c.q = 0; c.busy = false; everything(); }
  function go() {
    const c = cur(); if (c.busy) return; if (c.n) { reset(); return; }
    c.busy = true; c.q = 0; everything(); if (dom.bench.getBoundingClientRect().top < 0) window.scrollTo({ top: Math.max(0, dom.bench.getBoundingClientRect().top + window.scrollY - 60), behavior: calm ? 'auto' : 'smooth' });   // on a phone the bench may be out of sight
  }
  // Another choice is a clean start. Only looking at another part of the same plant, or at another place in the same film, needs no new waiting.
  function choose(f, v) { const c = cur(), x = w(); if (c.busy || x[f] === v) return; x[f] = v; if (!['part', 'gap', 'mm'].includes(f)) { c.n = 0; c.q = 0; } everything(); }
  // The reason in words, for Explore Mode
  function why(b) {
    if (!b.n) return null; if (b.kind === 'bend') return t('why.bend.' + (b.light === 'turn' ? 'turn' : b.seed)); if (b.kind === 'dish') return t('why.dish.' + (b.type === 'turn' ? 'turn' : (b.type === 'cut' ? 'cut' : '') + b.part));
    if (b.kind === 'root') return t('why.root.' + (Math.abs(b.gap - b.peak) < 2 ? 'zone' : b.gap < b.peak ? 'tip' : K.gap(b) > 1 ? 'less' : 'old')); if (b.kind === 'chamber') return t('why.chamber.' + b.who); if (b.kind === 'mimosa') return t('why.mimosa');
    if (b.kind === 'pea') return t('why.pea.' + (b.day ? b.plant : 'start')); return t('why.shoot.' + (b.t < 20 ? 'cold' : 'warm'));
  }

  // ---------- panels ----------
  function chips(f, values, now) {
    const box = el('div', { className: 'chips' + (values.some(v => chip(f, v)[0]) ? '' : ' words') }, ...values.map(v => { const [big, small] = chip(f, v), b = el('button', { className: 'chip', onclick: () => choose(f, v) }, big ? el('b', { textContent: big }) : null, small || null); b.type = 'button'; b.setAttribute('aria-pressed', v === now); return b; }));
    return el('div', { className: 'row-' + f }, el('span', { className: 'flow-label', textContent: t('f.' + f) }), box);
  }
  // Explore Mode on a wide screen: the choices beside the bench. Otherwise they stand under it.
  const broad = matchMedia('(min-width: 1021px)');
  function place() {
    const side = broad.matches && !exam(); show(dom.panelParts, side); if ((dom.live.parentNode === dom.parts) === side) return;
    if (side) dom.parts.append(dom.kindBox, dom.live); else { dom.under.prepend(dom.kindBox); dom.real.before(dom.live); }
  }
  function renderBench() {
    const c = cur(), k = kind(), b = bench(), x = w(), i = inst(k);
    place(); show(dom.tools, open()); show(dom.kindBox, !exam());
    dom.selKind.replaceChildren(...Object.keys(FIELDS).map(v => new Option(t('kind.' + v), v))); dom.selKind.value = state.free.kind;
    const held = [...dom.live.querySelectorAll('button')].indexOf(document.activeElement);   // for students who use the keyboard
    dom.live.replaceChildren(...fields().map(([f, v]) => chips(f, v, x[f])));
    dom.live.querySelectorAll('button').forEach((e, j) => { e.disabled = c.busy; if (j === held) e.focus({ preventScroll: true }); });
    dom.btnGo.textContent = t(c.n ? 'btnAgain' : 'go.' + k); dom.btnGo.disabled = c.busy;
    dom.hint.textContent = t(c.busy ? 'hintWait' : exam() ? (c.n ? (i === 'look' ? 'hintLook' : 'hintRead') : 'hintGo') : 'hint.' + k); dom.real.textContent = t('real.' + k);
    // Explore Mode says what the instruments show, and why. In Practical Mode the student reads them.
    const ready = !c.busy && c.n, told = ready && (!exam() || state.exam.told) ? (i === 'look' ? amount(K.reading(b), i) : when(k, x) + ': ' + amount(K.reading(b), i)) : null, reason = !exam() && ready ? why(b) : null;
    dom.seen.replaceChildren(...(told ? [el('ul', {}, el('li', { textContent: told }))] : []), ...(reason ? [el('p', { textContent: reason })] : []));
    wake();
  }
  function renderEntry() {
    const e = state.exam; show(dom.entry, exam() && e.step === 2); if (!exam()) return;
    const k = prac().kind, look = inst(k) === 'look', b = bench(); dom.doing.textContent = didText(e.id, { w: e.w, n: 1 }); dom.readLabel.textContent = t('read.' + inst(k)); show(dom.inRead, !look); show(dom.selRead, look); dom.readLabel.htmlFor = look ? 'selRead' : 'inRead';
    if (look) { const list = K.says(b), was = dom.selRead.value; dom.selRead.replaceChildren(new Option(t('pick'), ''), ...list.map(v => new Option(said(v), v))); dom.selRead.value = list.includes(was) ? was : ''; }
    dom.chkText.textContent = t(look ? 'chkLook' : 'chkRead'); dom.chkRead.checked = e.told; dom.btnLog.disabled = e.busy;
  }
  function everything() { renderBench(); renderEntry(); renderExam(); }
  function applyLanguage() { I18N.apply(STR, state.lang); document.title = I18N.plain(STR, state.lang, 'appTitle'); everything(); }

  // ---------- the graph: what was measured on each day, or at each temperature ----------
  function drawGraph() {
    const e = state.exam, on = exam() && e.step === 3 && !!prac().graph; show(dom.graphBox, on); if (!on) return;
    const cv = dom.graph, W = cv.clientWidth || 320, H = Math.round(Math.min(300, W * 0.74)), r = Math.min(2, window.devicePixelRatio || 1), c = cv.getContext('2d'); cv.width = W * r; cv.height = H * r; cv.style.height = H + 'px'; c.setTransform(r, 0, 0, r, 0, 0);
    const pts = E.points(e.id, e.rows), G = prac().graph, wide = G.wide, top = Math.max(G.tick * 2, Math.ceil(Math.max(0, ...pts.map(p => p[1])) / G.tick) * G.tick), x0 = 36, x1 = W - 14, y0 = 24, y1 = H - 36, X = v => x0 + v / wide * (x1 - x0), Y = v => y1 - v / top * (y1 - y0);
    const rule = (a, b, d, f, col, wd) => { c.strokeStyle = col; c.lineWidth = wd; c.beginPath(); c.moveTo(a, b); c.lineTo(d, f); c.stroke(); }, word = (s, x, y, al) => { c.fillStyle = '#10282f'; c.font = '600 13px "OL Barlow", sans-serif'; c.textAlign = al; c.textBaseline = 'middle'; c.fillText(s, x, y); };
    c.fillStyle = '#fffdf6'; c.fillRect(0, 0, W, H);
    for (let v = 0; v <= wide; v += G.step) { const big = G.step === 3 || v % 10 === 0; rule(X(v), y0, X(v), y1, big ? 'rgba(15,92,107,.28)' : 'rgba(15,92,107,.12)', 1); if (big) word(String(v), X(v), y1 + 13, 'center'); } for (let v = 0; v <= top; v += G.tick) { rule(x0, Y(v), x1, Y(v), v ? 'rgba(15,92,107,.22)' : '#10282f', v ? 1 : 2); word(String(v), x0 - 7, Y(v), 'right'); }
    c.strokeStyle = '#c4126a'; c.lineWidth = 2; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(X(p[0]), Y(p[1])) : c.moveTo(X(p[0]), Y(p[1])); }); c.stroke(); pts.forEach(p => { c.fillStyle = '#c4126a'; c.beginPath(); c.arc(X(p[0]), Y(p[1]), 4.5, 0, Math.PI * 2); c.fill(); });
    word(e.id === 'warm' ? '°C' : 'd', x1, y1 + 28, 'right'); word('mm', 6, 10, 'left'); dom.graphText.textContent = t('graph.' + e.id); cv.setAttribute('aria-label', t('graph.' + e.id));
  }

  // ---------- Practical Mode ----------
  function newExam(id, given) {
    const h = given || P[id].make(Math.random);
    state.exam = { id, run: Math.random(), h, step: 0, maxStep: 0, pred: null, setup: null, checked: null, passed: false, helped: false, told: false, w: Object.fromEntries(P[id].fields.map(([f, v]) => [f, v[0]])), n: 0, q: 0, busy: false, rows: [], answers: {}, result: null };
    document.querySelectorAll('input[name=pred], input[name=cfg]').forEach(x => { x.checked = false; }); dom.inRead.value = ''; dom.selRead.value = '';
  }
  const enough = () => state.exam.rows.length >= prac().need;
  function setLimit() { const e = state.exam; e.maxStep = e.passed ? (enough() ? 3 : 2) : e.pred ? 1 : 0; }
  const toTop = () => { if (window.innerWidth <= 1020) window.scrollTo(0, 0); };
  function goStep(n) { const e = state.exam; if (n > e.maxStep) return; if (e.busy) finish(e); e.step = n; everything(); toTop(); }
  function lock() { const x = document.querySelector('input[name=pred]:checked'); if (!x) { toast(t('toastPredict')); return; } state.exam.pred = { pick: Number(x.value) }; setLimit(); goStep(1); }
  function checkSetup() {
    const e = state.exam; e.checked = e.setup == null ? 'chkEmpty' : e.setup === prac().cfg ? 'ok' : 'cfg.' + e.id + '.no'; renderExam(); if (e.checked !== 'ok') return;
    e.passed = true; setLimit(); goStep(2); toast(t('toastReady'));
  }
  function helpSetup() { const e = state.exam; e.setup = prac().cfg; e.checked = null; e.helped = true; renderExam(); toast(t('toastAuto')); }
  function logRow() {
    const e = state.exam, k = prac().kind, look = inst(k) === 'look', v = (look ? dom.selRead : dom.inRead).value.trim();
    if (e.busy) { toast(t('toastWait')); return; } if (!e.n) { toast(t('toastDo')); return; } if (v === '' || (!look && !Number.isFinite(Number(v)))) { toast(t(look ? 'toastSee' : 'toastRead')); return; }
    const row = E.row(e.id, e.h, e.w, e.n, look ? v : Number(v)); if (E.kept(e.rows).some(r => E.same([r.w, r.n, r.read], [row.w, row.n, row.read]))) { toast(t('toastSame')); return; }
    e.rows.push(row); dom.inRead.value = ''; dom.selRead.value = ''; e.result = null; setLimit(); everything(); toast(t('toastRow', { n: e.rows.length }));
  }
  function undo() { const e = state.exam; e.rows.pop(); e.result = null; setLimit(); everything(); }
  function submit() { const e = state.exam; if (prac().ask(e.h).some(([q]) => e.answers[q] == null || e.answers[q] === '')) { toast(t('toastAnswers')); return; } e.result = Object.assign({}, e.answers); renderExam(); }

  const label = q => t('ask.' + state.exam.id + '.' + (letter(q) ? 'u' : q), { u: q }), WORDS = { down: 'type.' };
  const choice = (q, v) => t((letter(q) && WORDS[state.exam.id] || 'a.') + v), showAnswer = m => (m.num ? unit(m.truth.toFixed(m.digits).replace('-', '−'), m.unit) : choice(m.id, m.truth)), showGot = m => (m.num ? unit(String(Number(m.got)).replace('-', '−'), m.unit) : choice(m.id, m.got));
  function renderExam() {
    const ex = exam(), e = state.exam; show(dom.panelExam, ex); if (!e) return;
    const p = prac(), step = e.step, ask = p.ask(e.h), i0 = inst(p.kind); document.body.dataset.step = step; dom.examTitle.textContent = t('p.' + e.id);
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

    // 3 Measure
    dom.measText.textContent = t('meas.' + e.id);
    dom.examHead.replaceChildren(el('tr', {}, ...heads(e.id).map(x => el('th', { textContent: x }))));
    dom.examBody.replaceChildren(...(e.rows.length ? e.rows.map((r, i) => el('tr', {}, ...cells(e, r, i, i0).map(y => el('td', { textContent: y })))) : [el('tr', {}, el('td', { colSpan: 4, textContent: t('noRows') }))]));
    dom.btnUndo.disabled = !e.rows.length; dom.btnToCalc.disabled = !enough(); dom.needNote.textContent = enough() ? t('needDone') : t('needMore', { n: p.need - e.rows.length }); dom.needNote.className = 'note' + (enough() ? ' ok' : '');

    // 4 Conclude
    dom.calcText.replaceChildren(...t('calc.' + e.id).split('|').map(x => el('span', { className: 'calc-line', textContent: flow(x.trim()) }))); drawGraph();
    if (dom.answers.dataset.run !== String(e.run) + state.lang) {   // the boxes stay while the student types
      dom.answers.dataset.run = String(e.run) + state.lang;
      dom.answers.replaceChildren(...ask.map(([q, a, , digits]) => {
        const id = 'ans-' + q, num = typeof a === 'string', x = num ? el('input', { className: 'input-ctrl', id, type: 'number', step: 'any' }) : el('select', { className: 'input-ctrl', id }, new Option(t('pick'), ''), ...a.map(v => new Option(choice(q, v), v)));
        x.oninput = () => { e.answers[q] = x.value; }; return el('div', { className: 'field' }, el('label', { className: 'field-label', htmlFor: id, textContent: label(q) + (num && a ? ' (' + ltr(a) + ')' : '') + (num && digits ? ' (' + t('ask.dec') + ')' : '') }), x);
      }));
    }
    ask.forEach(([q]) => { const x = document.getElementById('ans-' + q); if (x !== document.activeElement) x.value = e.answers[q] == null ? '' : e.answers[q]; });
    show(dom.examFeedback, !!e.result); show(dom.afterSubmit, !!e.result); if (e.result) renderFeedback();
    showSheet(e.result ? e.id : null); showTest();
  }
  const heads = id => ['#', t('colDid'), t(inst(P[id].kind) === 'look' ? 'read.look' : 'colRead')], cells = (e, r, i, k) => [String(i + 1), didText(e.id, r), typed(r.read, k)];
  function helpText(h) { return t('helpWith', { h: t(h.k, { u: h.u, t: h.t, n: h.n, w: h.w && low(t('part.' + h.w)) }) }); }
  function verdicts() {
    const e = state.exam, x = Object.assign({}, e, { answers: e.result }), marks = E.mark(x), i = inst(prac().kind);
    const lines = marks.map(m => {
      const out = m.right ? [t(!m.proved ? 'fbLucky' : m.know ? 'fbRight' : 'fbProved')] : [t(m.num ? 'fbWrote' : 'fbWrong', { b: showGot(m) }), m.own ? t('fbFollows') : m.gap ? t('fbGap') : m.close || m.proved && !m.num && !m.know ? t('fbCheck') : null]; if (!m.proved) out.push(helpText(m.help));
      return { title: label(m.id) + (/[?؟]$/.test(label(m.id)) ? ' ' : ': ') + showAnswer(m), out: out.filter(Boolean) };
    });
    const notes = [], kept = E.kept(e.rows); e.rows.forEach((r, n) => { if (r.ok || !kept.includes(r)) return; notes.push(t(i === 'look' ? 'fbSaw' : 'fbRow', { r: n + 1, a: i === 'look' ? low(typed(r.read, i)) : typed(r.read, i), b: i === 'look' ? low(amount(r.truth, i)) : amount(r.truth, i) })); });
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
    const e = state.exam, marks = E.mark(Object.assign({}, e, { answers: e.result })), k = inst(prac().kind);
    return {
      id: e.id, title: t('p.' + e.id), aim: t('aim.' + e.id), notes: [], graphs: prac().graph ? [dom.graph.toDataURL()] : [], tables: [{ heads: heads(e.id), rows: e.rows.map((r, i) => cells(e, r, i, k)) }],
      calc: t('calc.' + e.id).split('|').map(x => flow(x.trim())), results: marks.map(m => [[label(m.id), showGot(m)], [t('fbTrue'), showAnswer(m)]])
    };
  }
  function labSheet() {
    const e = state.exam, v = verdicts(), k = inst(prac().kind), out = [t('p.' + e.id), t('aim.' + e.id), '', heads(e.id).join('\t')]; e.rows.forEach((r, i) => out.push(cells(e, r, i, k).join('\t')));
    out.push(''); v.lines.forEach(x => out.push(x.title, ...x.out.map(o => '  ' + o))); out.push('', ...v.notes.map(n => '- ' + n)); return out.join('\n');
  }
  function setMode(mode, practical) {
    const c = cur(); if (c && c.busy) finish(c);
    if (mode === 'exam' && (!state.exam || practical)) newExam(practical || 'tip');
    state.mode = mode; document.body.dataset.mode = mode;
    [[dom.tabExplore, mode !== 'exam'], [dom.tabExam, mode === 'exam']].forEach(([b, on]) => { b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); });
    everything();
  }

  // ---------- start ----------
  function bind() {
    dom.langSelect.addEventListener('change', e => { state.lang = e.target.value; I18N.save(state.lang); applyLanguage(); });
    [dom.tabExplore, dom.tabExam].forEach(b => b.addEventListener('click', () => { if (state.mode !== b.dataset.mode) setMode(b.dataset.mode); }));
    dom.selKind.onchange = () => { Object.assign(state.free, { kind: dom.selKind.value, n: 0, q: 0, busy: false }); everything(); }; dom.btnGo.onclick = go;
    dom.selPractical.addEventListener('change', e => { newExam(e.target.value); everything(); }); dom.btnNew.onclick = () => { newExam(state.exam.id); everything(); toast(t('toastNew')); };
    dom.stepper.addEventListener('click', e => { const b = e.target.closest('.step'); if (b && !b.disabled) goStep(Number(b.dataset.step)); });
    dom.cfgQ.addEventListener('change', e => { state.exam.setup = Number(e.target.value); state.exam.checked = null; dom.checkMsg.textContent = ''; });
    dom.btnLock.onclick = lock; dom.btnCheck.onclick = checkSetup; dom.btnAuto.onclick = helpSetup; dom.btnLog.onclick = logRow; dom.btnUndo.onclick = undo; dom.btnToCalc.onclick = () => goStep(3); dom.btnSubmit.onclick = submit;
    dom.inRead.onkeydown = e => { if (e.key === 'Enter') logRow(); }; dom.chkRead.onchange = () => { state.exam.told = dom.chkRead.checked; everything(); };
    dom.btnCopy.onclick = () => { try { navigator.clipboard.writeText(labSheet()).then(() => toast(t('toastCopied')), () => toast(t('toastCopyFailed'))); } catch (x) { toast(t('toastCopyFailed')); } };
    broad.addEventListener('change', renderBench); document.addEventListener('visibilitychange', wake); new ResizeObserver(resize).observe(dom.bench); if (document.fonts && document.fonts.ready) document.fonts.ready.then(resize);
  }
  I18N.menu(dom.langSelect, STR, state.lang);
  const link = /^#(practical|try)-(\w+)$/.exec(location.hash), wanted = link && link[1] === 'practical' && P[link[2]] ? link[2] : null;   // the library links straight to one practical, or to one bench
  if (link && link[1] === 'try' && FIELDS[link[2]]) state.free.kind = link[2];
  bind(); I18N.apply(STR, state.lang); setMode('explore'); resize(); applyLanguage();
  const still = c => Object.assign({}, c, c.busy ? { busy: false, q: 0, n: 1 } : {});   // a waiting that is going on is over after a reload
  // Raise v when the shape of state.exam changes, so that older saved work is not opened.
  const opened = window.OfflineSave.start({
    name: 'growth', v: 1, link: wanted, explore: !!link && link[1] === 'try', pack: () => state.exam && { exam: still(state.exam) },
    open(work, on) { if (!P[work.exam.id]) throw new Error('unknown practical'); state.exam = work.exam; if (on) setMode('exam'); else renderExam(); },
    again() { newExam(state.exam.id); everything(); toast(t('toastNew')); }
  });
  if (wanted && !opened) setMode('exam', wanted);

  // ---------- Discover: puzzles for ages 9 to 14, on the same bench ----------
  const lay = (kind, x) => { const f = fresh(kind); Object.assign(f.w[kind], x); state.free = f; everything(); }, over = () => !state.free.busy && state.free.n === 1;
  const PUZZLES = [
    { id: 'lean', hide: '#seen p', set: () => lay('bend', { seed: 'cap', light: 'turn' }), check: () => (!over() ? 'd.lean.no' : !['whole', 'collar'].includes(w().seed) ? 'd.lean.foil' : w().light === 'turn' ? 'd.lean.turn' : null) },
    { id: 'stone', ask: 3, right: 0, need: 2, hide: '.row-who, #seen p', set: () => lay('chamber', { who: 'lice', run: 1 }), tested: () => (over() ? 'run' + w().run : null) },
    { id: 'bush', hide: '#seen p', set: () => lay('pea', { plant: 'whole', day: 3 }), check: () => (!over() ? 'd.bush.no' : w().plant !== 'cut' ? 'd.bush.held' : K.reading(bench()) > 40 ? null : 'd.bush.early') },
    { id: 'bean', ask: 3, right: 0, need: 2, hide: '.row-type, #seen p', set: () => lay('dish', { type: 'still', part: 'root' }), tested: () => (over() ? w().part : null) }
  ];
  window.OfflineDiscover.start({
    name: 'growth', t, safe: true, puzzles: PUZZLES, hide: '#kindBox, #real, #hint', explore: () => { if (exam()) setMode('explore'); }, open: s => { state.free = s; everything(); }, pack: () => still(state.free)
  });
  window.growth = { state, K, E, go };   // for the browser checks
})();
