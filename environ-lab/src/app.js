/* Measuring the environment: the choices under the bench, the notebook, Practical Mode and the puzzles.
   Numbers come from EnvironKernel, hidden values and marking from EnvironPracticals, pictures from EnvironDraw.
   All text comes from the JSON block with id "i18n". */
(function () {
  const K = window.EnvironKernel, E = window.EnvironPracticals, D = window.EnvironDraw, P = E.PRACTICALS, I18N = window.OfflineI18n;
  const STR = window.OfflinePack.unpack(JSON.parse(document.getElementById('i18n').textContent));
  const dom = {};
  document.querySelectorAll('[id]').forEach(e => { dom[e.id] = e; });
  /* What stands on a bench: kind; w: the choices, for each kind; n: 1 once it can be read; q: how far the waiting has gone; busy: it is going on.
     In Practical Mode the exam holds w, n, q and busy itself, and there is nothing to wait for. */
  const WS = { air: { t: 30, rh: 50 }, wind: { from: 'east', force: 'breeze' }, soil: { type: 'sand', what: 'water' }, water: { place: 'pond' } };
  const DRAIN = { sand: 40, loam: 31, clay: 22 }, MASS = { sand: 19.2, loam: 16.5, clay: 14.2 };   // Explore Mode
  const still = f => f.kind === 'air' || f.kind === 'wind' || f.kind === 'soil' && (f.w.soil.what === 'roll' || f.w.soil.what === 'oven');   // these are there at once
  const settle = f => { f.q = 0; f.busy = false; f.n = still(f) ? 1 : 0; return f; }, fresh = kind => settle({ kind, w: JSON.parse(JSON.stringify(WS)) });
  const state = { lang: I18N.saved(STR), mode: 'explore', free: fresh('air'), exam: null };
  const exam = () => state.mode === 'exam', prac = () => P[state.exam.id], cur = () => (exam() ? state.exam : state.free), kind = () => (exam() ? prac().kind : state.free.kind), w = () => (exam() ? state.exam.w : state.free.w[state.free.kind]);
  const open = () => !exam() || state.exam.step === 2;   // the bench can be used
  const letter = v => /^[PQR]$/.test(v), instOf = (e, w) => K.inst(P[e.id].bench(e.h, w, 1));   // what a row was read with

  // ---------- text ----------
  const t = (key, vars) => I18N.text(STR, state.lang, key, vars).replace(/(\d) (?=(?:cm|%|mL|°C|m\/s|lux|g|s)(?![A-Za-z]))/g, '$1\u00a0');
  const showSheet = window.OfflineSheet.start({ t: (key, vars) => t(key, vars), data: () => sheetData() });
  const showTest = window.OfflineTest.start({   // a teacher's test (shared/testmode.js)
    name: 'environ', practicals: /*@UNKNOWNS@*/, t: (key, vars) => t(key, vars), exam: () => state.exam, data: () => sheetData(), notes: () => { const v = verdicts(); return v.lines.map(x => x.title + '. ' + x.out.join(' ')).concat(v.notes); },
    make: (id, rnd) => P[id].make(rnd), begin: (id, h) => { newExam(id, h); everything(); }
  });
  function toast(msg) { dom.toast.textContent = msg; dom.toast.classList.add('show'); clearTimeout(toast.timer); toast.timer = setTimeout(() => dom.toast.classList.remove('show'), 3000); }
  function el(tag, props, ...kids) { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k != null)); return e; }
  const rtl = () => I18N.info(state.lang).dir === 'rtl', ltr = x => (rtl() && x ? '\u2066' + x + '\u2069' : x);   // a number with its unit, kept left to right inside Arabic
  const show = (e, on) => e.classList.toggle('hidden', !on), list = a => a.join(rtl() ? '، ' : ', '), low = s => s.charAt(0).toLocaleLowerCase(state.lang) + s.slice(1);
  // A formula in words. In Arabic the whole line runs from right to left, sign by sign.
  const flow = s => (!rtl() ? s : s.replace(/[\u2066\u2069]/g, '').replace(/(^| )\(/g, '$1\u0002(').split(/( [=×÷−] |\u0002\(|\)(?= |$))/).map((x, i) => (i % 2 ? '\u200f' + x.replace('\u0002', '') + '\u200f' : I18N.isolate(x, state.lang))).join(''));
  const UNIT = { temp: '°C', turns: '', light: '', drain: 'mL', mass: 'g', ph: '' }, unit = (v, u) => ltr((u === 'lux' ? String(v).replace(/\B(?=(\d{3})+$)/g, '\u00a0') : v) + (u ? '\u00a0' + u : ''));
  const said = v => t('say.' + v), amount = (v, i) => (i === 'roll' ? said(v) : unit(String(Number((Math.round(v / K.STEP[i]) * K.STEP[i]).toFixed(2))), UNIT[i])), typed = (v, i) => (i === 'roll' ? said(v) : unit(String(v), UNIT[i]));

  // ---------- names ----------
  const FIELDS = { air: [['t', [10, 20, 30, 40]], ['rh', [30, 50, 70, 100]]], wind: [['from', K.FROM], ['force', ['calm', 'breeze', 'strong']]], soil: [['type', K.SOILS], ['what', ['water', 'roll', 'jar', 'oven']]], water: [['place', K.WATERS]] };
  const fields = () => (exam() ? prac().fields : FIELDS[kind()]);
  const chip = (f, v) => (letter(v) ? [v, ''] : f === 't' ? [v + ' °C', ''] : f === 'rh' ? [v + ' %', ''] : ['', t((f === 'what' ? 'test' : f) + '.' + v)]);   // the large sign and the small words on a button
  function didText(id, r) {   // what was looked at for one row, in words
    const x = r.w, u = x.place || x.sample; return u + ': ' + low(t('test.' + x.what)) + (x.what === 'light' ? ' (' + ltr('× ' + K.range(prac().bench(state.exam.h, x).light) + ' lux') + ')' : '');
  }

  // ---------- the bench ----------
  function bench() {   // everything the picture and the science need to know
    const c = cur(), k = kind(), x = w(), e = state.exam; if (exam()) return Object.assign(prac().bench(e.h, x), { n: 1, secret: true });
    return Object.assign({ kind: k, n: c.n, q: c.q, busy: c.busy }, x, k === 'air' ? { dry: x.t, wet: K.wetBulb(x.t, x.rh) } : k === 'soil' ? { drain: DRAIN[x.type], mass: MASS[x.type] } : k === 'wind' ? { q: calm ? 0.2 : clock * 0.25 } : {});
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
  const blowing = () => !exam() && kind() === 'wind' && w().force !== 'calm' && !calm;
  function tick(now) {
    const dt = Math.min(0.1, Math.max(0, (now - lastTime) / 1000)), c = cur(); lastTime = now; clock += dt;
    if (c.busy) { c.q = Math.min(1, c.q + dt / (calm ? 0.3 : 2.6)); if (c.q >= 1) { finish(c); everything(); } }
    if (roomFor !== scene) { roomFor = scene; D.room(bg, scene); }
    ctx.clearRect(0, 0, scene.w, scene.h); D.bench(ctx, scene, bench()); if ((c.busy || blowing()) && !document.hidden) requestAnimationFrame(tick); else asked = false;
  }
  function go() {
    const c = cur(); if (c.busy) return; if (c.n) { settle(c); everything(); return; } c.busy = true; c.q = 0; everything();
    if (dom.bench.getBoundingClientRect().top < 0) window.scrollTo({ top: Math.max(0, dom.bench.getBoundingClientRect().top + window.scrollY - 60), behavior: calm ? 'auto' : 'smooth' });   // on a phone the bench may be out of sight
  }
  function choose(f, v) { const c = cur(), x = w(); if (c.busy || x[f] === v) return; x[f] = v; if (!exam()) settle(c); everything(); }
  // The reason in words, for Explore Mode
  const why = b => (!b.n ? null : t('why.' + { air: () => 'air.' + (b.rh === 100 ? 'full' : 'dry'), wind: () => 'wind.' + (b.force === 'calm' ? 'calm' : b.from), soil: () => b.what + (b.what === 'oven' ? '' : '.' + b.type), water: () => 'water.' + b.place }[b.kind]()));

  // ---------- panels ----------
  function chips(f, values, now) {
    const box = el('div', { className: 'chips' + (values.some(v => chip(f, v)[0]) ? (f === 'see' ? ' wide' : '') : ' words') }, ...values.map(v => { const [big, small] = chip(f, v), b = el('button', { className: 'chip', onclick: () => choose(f, v) }, big ? el('b', { textContent: big }) : null, small || null); b.type = 'button'; b.setAttribute('aria-pressed', v === now); return b; }));
    return el('div', { className: 'row-' + f }, el('span', { className: 'flow-label', textContent: t('f.' + f) }), box);
  }
  // Explore Mode on a wide screen: the choices beside the bench. Otherwise they stand under it.
  const broad = matchMedia('(min-width: 1021px)');
  function place() {
    const side = broad.matches && !exam(); show(dom.panelParts, side); if ((dom.live.parentNode === dom.parts) === side) return;
    if (side) dom.parts.append(dom.kindBox, dom.live); else { dom.under.prepend(dom.kindBox); dom.real.before(dom.live); }
  }
  function renderBench() {
    const c = cur(), k = kind(), b = bench(), x = w(), i = exam() ? K.inst(b) : '';
    place(); show(dom.tools, open()); show(dom.kindBox, !exam());
    dom.selKind.replaceChildren(...Object.keys(FIELDS).map(v => new Option(t('kind.' + v), v))); dom.selKind.value = state.free.kind;
    const held = [...dom.live.querySelectorAll('button')].indexOf(document.activeElement);   // for students who use the keyboard
    dom.live.replaceChildren(...fields().map(([f, v]) => chips(f, v, x[f])));
    dom.live.querySelectorAll('button').forEach((e, j) => { e.disabled = c.busy; if (j === held) e.focus({ preventScroll: true }); });
    show(dom.btnGo, !exam() && !still(state.free)); dom.btnGo.textContent = t(c.n ? 'btnAgain' : k === 'soil' && x.what === 'jar' ? 'go.jar' : 'go.' + k); dom.btnGo.disabled = c.busy;
    dom.hint.textContent = t(exam() ? (i === 'roll' ? 'hintLook' : 'hintRead') : c.busy ? 'hintWait' : 'hint.' + k); dom.real.textContent = t('real.' + k);
    // Explore Mode says what there is to see, and why. In Practical Mode the student reads the instruments.
    const ready = !c.busy && c.n, reason = !exam() && ready ? why(b) : null, now = !reason ? null : k === 'air' ? [[t('test.dry'), unit(b.dry.toFixed(1), '°C')], [t('test.wet'), unit(b.wet.toFixed(1), '°C')], [t('diff'), unit((b.dry - b.wet).toFixed(1), '°C')]] : k === 'soil' && b.what === 'water' ? [[t('through'), unit(b.drain, 'mL')], [t('kept'), unit(K.POUR - b.drain, 'mL')]] : k === 'soil' && b.what === 'oven' ? [[t('lost'), unit((K.FRESH - b.mass).toFixed(1), 'g')]] : k === 'water' ? [[t('vanish'), unit(K.SEE[b.place], 'cm')]] : null;
    const told = exam() && open() && state.exam.told ? [[t('read.' + i), amount(K.reading(b), i)]] : now || [], sum = reason && k === 'soil' && b.what === 'oven' ? (K.FRESH - b.mass).toFixed(1) + ' ÷ ' + K.FRESH + ' × 100 = ' + (100 * (K.FRESH - b.mass) / K.FRESH).toFixed(1) + ' %' : null;
    dom.seen.replaceChildren(...(told.length ? [el('ul', {}, ...told.map(([a, n]) => el('li', { textContent: a + ': ' + n })))] : []), ...(sum ? [el('span', { className: 'num', textContent: ltr(sum) })] : []), ...(reason ? [el('p', { textContent: reason })] : []));
    wake();
  }
  function renderEntry() {
    const e = state.exam; show(dom.entry, exam() && e.step === 2); if (!exam()) return;
    const b = bench(), i = K.inst(b), look = i === 'roll'; dom.doing.textContent = didText(e.id, { w: e.w, n: 1 }); dom.readLabel.textContent = t('read.' + i) + (UNIT[i] ? ' (' + ltr(UNIT[i]) + ')' : ''); show(dom.inRead, !look); show(dom.selRead, look); dom.readLabel.htmlFor = look ? 'selRead' : 'inRead';
    if (look) { const list = K.says(b), was = dom.selRead.value; dom.selRead.replaceChildren(new Option(t('pick'), ''), ...list.map(v => new Option(said(v), v))); dom.selRead.value = list.includes(was) ? was : ''; }
    dom.chkText.textContent = t(look ? 'chkLook' : 'chkRead'); dom.chkRead.checked = e.told;
  }
  function everything() { renderBench(); renderEntry(); renderExam(); }
  function applyLanguage() { I18N.apply(STR, state.lang); document.title = I18N.plain(STR, state.lang, 'appTitle'); everything(); }

  // ---------- the table for the humidity, drawn as a picture so that it is on the printed sheet too ----------
  function drawGraph() {
    const e = state.exam, on = exam() && e.step === 3 && !!prac().table; show(dom.graphBox, on); if (!on) return;
    const cv = dom.graph, W = cv.clientWidth || 320, n = K.DRY.length + 1, m = K.DIFF.length + 1, line = Math.max(21, Math.min(28, W / 17)), H = Math.round(n * line + 4), r = Math.min(2, window.devicePixelRatio || 1), c = cv.getContext('2d'); cv.width = W * r; cv.height = H * r; cv.style.height = H + 'px'; c.setTransform(r, 0, 0, r, 0, 0);
    const side = W * 0.13, wide = (W - side) / (m - 1), word = (s, x, y, col, size) => { c.fillStyle = col; c.font = '600 ' + size + 'px "OL Barlow", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); }, size = Math.min(17, wide * 0.52); c.fillStyle = '#fffdf6'; c.fillRect(0, 0, W, H);
    for (let i = 1; i < n; i += 2) { c.fillStyle = 'rgba(15,92,107,.08)'; c.fillRect(0, i * line, W, line); } c.fillStyle = '#0f5c6b'; c.fillRect(0, 0, W, line); c.fillRect(0, 0, side, H); word('°C', side / 2, line / 2 + 1, '#fff', size); K.DIFF.forEach((d, j) => word(String(d), side + wide * (j + 0.5), line / 2 + 1, '#fff', size));
    K.DRY.forEach((d, i) => { const y = line * (i + 1.5) + 1; word(String(d), side / 2, y, '#fff', size); K.DIFF.forEach((x, j) => word(String(K.table(d, x)), side + wide * (j + 0.5), y, '#10282f', size)); }); dom.graphText.textContent = t('graph.' + e.id); cv.setAttribute('aria-label', t('graph.' + e.id));
  }

  // ---------- Practical Mode ----------
  function newExam(id, given) {
    const h = given || P[id].make(Math.random);
    state.exam = { id, run: Math.random(), h, step: 0, maxStep: 0, pred: null, setup: null, checked: null, passed: false, helped: false, told: false, w: Object.fromEntries(P[id].fields.map(([f, v]) => [f, v[0]])), n: 1, q: 0, busy: false, rows: [], answers: {}, result: null };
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
    const e = state.exam, look = instOf(e, e.w) === 'roll', v = (look ? dom.selRead : dom.inRead).value.trim();
    if (v === '' || (!look && !Number.isFinite(Number(v)))) { toast(t(look ? 'toastSee' : 'toastRead')); return; }
    const row = E.row(e.id, e.h, e.w, e.n, look ? v : Number(v)); if (E.kept(e.rows).some(r => E.same([r.w, r.n, r.read], [row.w, row.n, row.read]))) { toast(t('toastSame')); return; }
    e.rows.push(row); { const next = E.setups(e.id).find(x => !e.rows.some(r => E.same(r.w, x))); if (next) Object.assign(e.w, next); } dom.inRead.value = ''; dom.selRead.value = ''; e.result = null; setLimit(); everything(); toast(t('toastRow', { n: e.rows.length }));
  }
  function undo() { const e = state.exam; e.rows.pop(); e.result = null; setLimit(); everything(); }
  function submit() { const e = state.exam; if (prac().ask(e.h).some(([q]) => e.answers[q] == null || e.answers[q] === '')) { toast(t('toastAnswers')); return; } e.result = Object.assign({}, e.answers); renderExam(); }

  const label = q => t('ask.' + state.exam.id + '.' + (letter(q) ? 'u' : q), { u: q });
  const choice = (q, v) => (letter(v) ? v : t((letter(q) || q === 'crops' ? 'type.' : 'a.') + v)), showAnswer = m => (m.num ? unit(m.truth.toFixed(m.digits), m.unit) : choice(m.id, m.truth)), showGot = m => (m.num ? unit(String(Number(m.got)).replace('-', '−'), m.unit) : choice(m.id, m.got));
  const steps = e => t('calc.' + e.id).split('|').map(x => flow(x.trim()));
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

    // 3 Measure
    dom.measText.textContent = t('meas.' + e.id);
    dom.examHead.replaceChildren(el('tr', {}, ...heads(e.id).map(x => el('th', { textContent: x }))));
    dom.examBody.replaceChildren(...(e.rows.length ? e.rows.map((r, i) => el('tr', {}, ...cells(e, r, i).map(y => el('td', { textContent: y })))) : [el('tr', {}, el('td', { colSpan: 4, textContent: t('noRows') }))]));
    dom.btnUndo.disabled = !e.rows.length; dom.btnToCalc.disabled = !enough(); dom.needNote.textContent = enough() ? t('needDone') : t('needMore', { n: p.need - e.rows.length }); dom.needNote.className = 'note' + (enough() ? ' ok' : '');

    // 4 Conclude
    dom.calcText.replaceChildren(...steps(e).map(x => el('span', { className: 'calc-line', textContent: x }))); drawGraph();
    if (dom.answers.dataset.run !== String(e.run) + state.lang) {   // the boxes stay while the student types
      dom.answers.dataset.run = String(e.run) + state.lang;
      dom.answers.replaceChildren(...ask.map(([q, a, , digits]) => {
        const id = 'ans-' + q, num = typeof a === 'string', x = num ? el('input', { className: 'input-ctrl', id, type: 'number', step: 'any' }) : el('select', { className: 'input-ctrl', id }, new Option(t('pick'), ''), ...a.map(v => new Option(choice(q, v), v)));
        x.oninput = () => { e.answers[q] = x.value; }; return el('div', { className: 'field' }, el('label', { className: 'field-label', htmlFor: id, textContent: label(q) + (num && a ? ' (' + ltr(a) + ')' : '') + (num && digits ? ' (' + t('ask.dec1') + ')' : '') }), x);
      }));
    }
    ask.forEach(([q]) => { const x = document.getElementById('ans-' + q); if (x !== document.activeElement) x.value = e.answers[q] == null ? '' : e.answers[q]; });
    show(dom.examFeedback, !!e.result); show(dom.afterSubmit, !!e.result); if (e.result) renderFeedback();
    showSheet(e.result ? e.id : null); showTest();
  }
  const heads = id => ['#', t('colDid'), t('colRead')], looks = e => instOf(e, e.w) === 'roll', cells = (e, r, i) => [String(i + 1), didText(e.id, r), typed(r.read, instOf(e, r.w))];
  function helpText(h) { return t('helpWith', { h: t(h.k, { u: h.u && ltr(String(h.u)), n: h.n && ltr(h.n), w: h.w && low(t(h.w)) }) }); }
  function verdicts() {
    const e = state.exam, x = Object.assign({}, e, { answers: e.result }), marks = E.mark(x);
    const lines = marks.map(m => {
      const out = m.right ? [t(!m.proved ? 'fbLucky' : m.know ? 'fbRight' : 'fbProved')] : [t(m.num ? 'fbWrote' : 'fbWrong', { b: showGot(m) }), m.own ? t('fbFollows') : m.proved && !m.num && !m.know ? t('fbCheck') : null]; if (!m.proved) out.push(helpText(m.help));
      return { title: label(m.id) + (/[?؟]$/.test(label(m.id)) ? ' ' : ': ') + showAnswer(m), out: out.filter(Boolean) };
    });
    const notes = [], kept = E.kept(e.rows); e.rows.forEach((r, n) => { if (r.ok || !kept.includes(r)) return; const i = instOf(e, r.w); notes.push(t(i === 'roll' ? 'fbSaw' : 'fbRow', { r: n + 1, a: i === 'roll' ? low(typed(r.read, i)) : typed(r.read, i), b: i === 'roll' ? low(amount(r.truth, i)) : amount(r.truth, i) })); });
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
    return {
      id: e.id, title: t('p.' + e.id), aim: t('aim.' + e.id), notes: [], graphs: prac().table ? [dom.graph.toDataURL()] : [], tables: [{ heads: heads(e.id), rows: e.rows.map((r, i) => cells(e, r, i)) }],
      calc: steps(e), results: marks.map(m => [[label(m.id), showGot(m)], [t('fbTrue'), showAnswer(m)]])
    };
  }
  function labSheet() {
    const e = state.exam, v = verdicts(), out = [t('p.' + e.id), t('aim.' + e.id), '', heads(e.id).join('\t')]; e.rows.forEach((r, i) => out.push(cells(e, r, i).join('\t')));
    out.push(''); v.lines.forEach(x => out.push(x.title, ...x.out.map(o => '  ' + o))); out.push('', ...v.notes.map(n => '- ' + n)); return out.join('\n');
  }
  function setMode(mode, practical) {
    const c = cur(); if (c && c.busy) finish(c);
    if (mode === 'exam' && (!state.exam || practical)) newExam(practical || 'air');
    state.mode = mode; document.body.dataset.mode = mode;
    [[dom.tabExplore, mode !== 'exam'], [dom.tabExam, mode === 'exam']].forEach(([b, on]) => { b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); });
    everything();
  }

  // ---------- start ----------
  function bind() {
    dom.langSelect.addEventListener('change', e => { state.lang = e.target.value; I18N.save(state.lang); applyLanguage(); });
    [dom.tabExplore, dom.tabExam].forEach(b => b.addEventListener('click', () => { if (state.mode !== b.dataset.mode) setMode(b.dataset.mode); }));
    dom.selKind.onchange = () => { state.free.kind = dom.selKind.value; settle(state.free); everything(); }; dom.btnGo.onclick = go;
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
  if (link && link[1] === 'try' && FIELDS[link[2]]) state.free = fresh(link[2]);
  bind(); I18N.apply(STR, state.lang); setMode('explore'); resize(); applyLanguage();
  const settled = c => Object.assign({}, c, c.busy ? { busy: false, q: 0, n: 1 } : {});   // seeds that are falling have landed after a reload
  // Raise v when the shape of state.exam changes, so that older saved work is not opened.
  const opened = window.OfflineSave.start({
    name: 'environ', v: 1, link: wanted, explore: !!link && link[1] === 'try', pack: () => state.exam && { exam: settled(state.exam) },
    open(work, on) { if (!P[work.exam.id]) throw new Error('unknown practical'); state.exam = work.exam; if (on) setMode('exam'); else renderExam(); },
    again() { newExam(state.exam.id); everything(); toast(t('toastNew')); }
  });
  if (wanted && !opened) setMode('exam', wanted);

  // ---------- Discover: puzzles for ages 9 to 14, on the same bench ----------
  const lay = (kind, x) => { const f = fresh(kind); Object.assign(f.w[kind], x); state.free = settle(f); everything(); }, over = () => !state.free.busy && state.free.n === 1;
  const PUZZLES = [
    { id: 'equal', hide: '.row-t, #seen p', set: () => lay('air', { t: 30, rh: 30 }), check: () => (w().rh === 100 ? null : 'd.equal.no') },
    { id: 'leaves', ask: 3, right: 1, need: 1, hide: '#seen', set: () => lay('wind', { from: 'east', force: 'calm' }), tested: () => (w().from === 'north' && w().force !== 'calm' ? 'north' : null) },
    { id: 'castle', ask: 3, right: 0, need: 3, hide: '.row-what, #seen p', set: () => lay('soil', { type: 'clay', what: 'water' }), tested: () => (over() ? w().type : null) },
    { id: 'deep', ask: 3, right: 2, need: 3, hide: '#seen p', set: () => lay('water', { place: 'river' }), tested: () => (over() ? w().place : null) }
  ];
  window.OfflineDiscover.start({
    name: 'environ', t, safe: true, puzzles: PUZZLES, hide: '#kindBox, #real, #hint', explore: () => { if (exam()) setMode('explore'); }, open: s => { state.free = s; everything(); }, pack: () => settled(state.free)
  });
  window.environ = { state, K, E, go };   // for the browser checks
})();
