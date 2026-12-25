/* DNA and microbes: the choices under the bench, the notebook, Practical Mode and the puzzles.
   Numbers come from DnaKernel, hidden values and marking from DnaPracticals, pictures from DnaDraw.
   All text comes from the JSON block with id "i18n". */
(function () {
  const K = window.DnaKernel, E = window.DnaPracticals, D = window.DnaDraw, P = E.PRACTICALS, I18N = window.OfflineI18n;
  const STR = window.OfflinePack.unpack(JSON.parse(document.getElementById('i18n').textContent));
  const dom = {};
  document.querySelectorAll('[id]').forEach(e => { dom[e.id] = e; });
  /* What stands on a bench: kind; w: the choices, for each kind; n: 1 once the closer look is over; q: how far it has gone; busy: it is going on.
     In Practical Mode the exam holds w, n, q and busy itself. */
  const WS = {
    thread: { of: 'clean', look: 'cells' }, bases: { of: 'dsdna', look: 'tu' }, gene: { of: 'missense', look: 'letters' }, match: { of: 'man1', look: 'one' }, link: { of: 'near', look: 'like' }, finger: { of: 'loop', look: 'core' },
    who: { of: 'rods', look: 'seen' }, gram: { of: 'staph', look: 'colour' }, plate: { of: 'finger', look: 'where' }, disc: { of: 'killer', look: 'inside' }, keep: { of: 'open', look: 'day3' }
  };
  const SIZE = { a: 30, site: 0, k: 0, t: 400, r1: 6, r2: 18, r3: 50.5, count: 13, len: 24, m: 14, d1: 26, d2: 24, d3: 12, d4: 25, times: 4 };   // Explore Mode: what a hidden number is there
  const fresh = kind => ({ kind, w: JSON.parse(JSON.stringify(WS)), n: 0, q: 0, busy: false });
  const state = { lang: I18N.saved(STR), mode: 'explore', free: fresh('thread'), exam: null };
  const exam = () => state.mode === 'exam', prac = () => P[state.exam.id], cur = () => (exam() ? state.exam : state.free), kind = () => (exam() ? state.exam.id : state.free.kind), w = () => (exam() ? state.exam.w : state.free.w[state.free.kind]);
  const open = () => !exam() || state.exam.step === 2;   // the bench can be used
  const letter = v => /^[P-T]$/.test(v), instOf = w => K.inst({ kind: kind(), look: w.look });   // what a reading is taken with

  // ---------- text ----------
  const t = (key, vars) => I18N.text(STR, state.lang, key, vars).replace(/(\d) (?=(?:mm²?|µm|mL|min|%|°C|000)(?![A-Za-z]))/g, '$1\u00a0');
  const showSheet = window.OfflineSheet.start({ t: (key, vars) => t(key, vars), data: () => sheetData() });
  const showTest = window.OfflineTest.start({   // a teacher's test (shared/testmode.js)
    name: 'dna', practicals: /*@UNKNOWNS@*/, t: (key, vars) => t(key, vars), exam: () => state.exam, data: () => sheetData(), notes: () => { const v = verdicts(); return v.lines.map(x => x.title + '. ' + x.out.join(' ')).concat(v.notes); },
    make: (id, rnd) => P[id].make(rnd), begin: (id, h) => { newExam(id, h); everything(); }
  });
  function toast(msg) { dom.toast.textContent = msg; dom.toast.classList.add('show'); clearTimeout(toast.timer); toast.timer = setTimeout(() => dom.toast.classList.remove('show'), 3000); }
  function el(tag, props, ...kids) { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k != null)); return e; }
  const rtl = () => I18N.info(state.lang).dir === 'rtl', ltr = x => (rtl() && x ? '\u2066' + x + '\u2069' : x);   // a number with its unit, kept left to right inside Arabic
  const show = (e, on) => e.classList.toggle('hidden', !on), list = a => a.join(rtl() ? '، ' : ', '), low = s => s.charAt(0).toLocaleLowerCase(state.lang) + s.slice(1), cap = s => s.charAt(0).toLocaleUpperCase(state.lang) + s.slice(1);
  // A formula in words. In Arabic the whole line runs from right to left, sign by sign.
  const flow = s => (!rtl() ? s : s.replace(/[\u2066\u2069]/g, '').replace(/(^| )\(/g, '$1\u0002(').split(/( [=×÷−] |\u0002\(|\)(?= |$))/).map((x, i) => (i % 2 ? '\u200f' + x.replace('\u0002', '') + '\u200f' : I18N.isolate(x, state.lang))).join(''));
  const UNIT = K.UNIT, unit = (v, u) => ltr(v + (u ? '\u00a0' + u : ''));
  const SAY = { at: 'pair', gc: 'pair', one: 'match', two: 'match', three: 'match' }, said = (v, look) => t('say.' + (SAY[look] || look) + '.' + v)   // tests with the same outcomes share their words
   , typed = (v, w) => { const i = instOf(w); return i === 'see' ? said(v, w.look) : unit(String(v), UNIT[i]); };

  // ---------- names ----------
  const FIELDS = Object.fromEntries(Object.keys(WS).map(k => [k, [['of', E.SETS[k]], ['look', K.LOOKS[k]]]]));
  const TRIPLET = { copy: 'GAG', silent: 'GAA', missense: 'GTG', nonsense: 'TAG', plus: 'GCAG', minus: 'GG' };   // the genes are named after what became of GAG
  const fields = () => (exam() ? prac().fields : FIELDS[kind()]), chip = (f, v) => (letter(v) ? [v, ''] : f === 'of' && TRIPLET[v] ? [TRIPLET[v], ''] : ['', t((f === 'look' ? 'look.' : 'type.') + v)]);
  const didText = r => list([r.w.u, t('look.' + r.w.look)]);   // what was done for one row, in words

  // ---------- the bench ----------
  function bench(n = cur().n) {   // everything the picture and the science need to know
    const c = cur(), k = kind(), x = w(), h = exam() && state.exam.h, b = h ? prac().bench(h, x, n) : Object.assign({ kind: k, n }, SIZE, x);
    if (h) b.name = x.u;
    return Object.assign(b, { q: c.q, busy: c.busy, secret: !!h });
  }
  const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let scene = D.TALL, scale = 1, dpr = 1, asked = false, lastTime = 0, roomFor = null;
  const bg = dom.benchRoom.getContext('2d'), ctx = dom.benchCanvas.getContext('2d');
  function resize() {
    const W = dom.bench.clientWidth; if (!W) return;
    scene = W >= 560 ? D.WIDE : D.TALL; dom.bench.classList.toggle('wide', scene === D.WIDE);
    scale = W / scene.w; dpr = Math.min(navigator.deviceMemory <= 2 ? 1.5 : 2, window.devicePixelRatio || 1);
    [dom.benchCanvas, dom.benchRoom].forEach(c => { c.width = Math.round(W * dpr); c.height = Math.round(scene.h * scale * dpr); });
    [bg, ctx].forEach(c => c.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0)); roomFor = null; wake();
  }
  function wake() { if (!asked) { asked = true; lastTime = performance.now(); requestAnimationFrame(tick); } }
  function finish(c) { c.busy = false; c.q = 0; c.n = 1; }
  function tick(now) {
    const dt = Math.min(0.1, Math.max(0, (now - lastTime) / 1000)), c = cur(); lastTime = now;
    if (c.busy) { c.q = Math.min(1, c.q + dt / (calm ? 0.3 : 1)); if (c.q >= 1) { finish(c); everything(); } }
    if (roomFor !== scene) { roomFor = scene; D.room(bg, scene); }
    ctx.clearRect(0, 0, scene.w, scene.h); D.bench(ctx, scene, bench());
    if (c.busy) requestAnimationFrame(tick); else asked = false;
  }
  function reset() { const c = cur(); c.n = 0; c.q = 0; c.busy = false; everything(); }
  function inSight() { const y = dom.bench.getBoundingClientRect().top; if (y < 0) window.scrollTo({ top: Math.max(0, y + window.scrollY - 60), behavior: calm ? 'auto' : 'smooth' }); }   // on a phone the bench may be out of sight
  function go() {
    const c = cur(); if (c.busy) return; if (c.n) { reset(); return; }
    c.busy = true; c.q = 0; everything(); inSight();
  }
  // The glass stays on when another thing is chosen, so that nobody has to start it again and again.
  function choose(f, v) { const c = cur(), x = w(); if (c.busy || x[f] === v) return; x[f] = v; everything(); if (c.n) inSight(); }
  // Explore Mode gives the name, where the specimen itself does not say it, and the reason
  const why = b => { const name = K.name(b.kind, b.of); return ((b.kind === 'gene' || name !== b.of) && b.kind !== 'match' ? cap(t('type.' + name)) + '. ' : '') + t('why.' + b.kind + '.' + name); };
  // What follows from a reading: another base, a share, a real length, a number of bacteria, an area or a time
  const worked = b => {
    const v = K.number(b), f = {
      a: () => b.of === 'dsdna' && 'G = 50 − ' + v + ' = ' + (50 - v) + ' %', new: () => v + ' ÷ ' + b.t + ' × 100 = ' + (100 * v / b.t).toFixed(1) + ' %',
      image: () => v + ' mm ÷ ' + K.TIMES[b.of] + ' = ' + Number((1000 * v / K.TIMES[b.of]).toFixed(2)) + ' µm', quarter: () => b.of === 'pond' && v + ' × 4 ÷ 0.1 × 10 = ' + v * 400 + ' / mL',
      across: () => b.of !== 'useless' && 'π × ' + v / 2 + ' × ' + v / 2 + ' = ' + (Math.PI * v * v / 4).toFixed(0) + ' mm²', n2: () => b.of === 'open' && '120 min ÷ ' + b.times + ' = ' + 120 / b.times + ' min'
    }[b.look]; return (f && f()) || null;
  };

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
    const c = cur(), k = kind(), b = bench(), x = w(), i = K.inst(b);
    place(); show(dom.tools, open()); show(dom.kindBox, !exam());
    dom.selKind.replaceChildren(...Object.keys(FIELDS).map(v => new Option(t('kind.' + v), v))); dom.selKind.value = state.free.kind;
    const held = [...dom.live.querySelectorAll('button')].indexOf(document.activeElement);   // for students who use the keyboard
    dom.live.replaceChildren(...fields().map(([f, v]) => chips(f, v, x[f])));
    dom.live.querySelectorAll('button').forEach((e, j) => { e.disabled = c.busy; if (j === held) e.focus({ preventScroll: true }); });
    dom.btnGo.textContent = t(c.n ? 'btnAgain' : 'go.look'); dom.btnGo.disabled = c.busy;
    dom.hint.textContent = t(c.busy ? 'hintWait' : exam() ? (c.n ? (i === 'see' ? 'hintLook' : 'hintRead') : 'hintGo') : 'hint.' + k); dom.real.textContent = t('real.' + k);
    // Explore Mode says what the instruments show, and why. In Practical Mode the student reads them.
    const ready = !c.busy && c.n, told = ready && (!exam() || state.exam.told) ? (i === 'see' ? '' : t(!exam() && b.look === 'image' && /osci|mould/.test(b.of) ? 'part.' + b.of : 'read.' + i) + ': ') + typed(K.reading(b), x) : null, reason = !exam() && ready ? why(b) : null, sum = reason && i !== 'see' ? worked(b) : null;
    dom.seen.replaceChildren(...(told ? [el('ul', {}, el('li', { textContent: told }))] : []), ...(sum ? [el('span', { className: 'num', textContent: ltr(sum) })] : []), ...(reason ? [el('p', { textContent: reason })] : []));
    wake();
  }
  function renderEntry() {
    const e = state.exam; show(dom.entry, exam() && e.step === 2); if (!exam()) return;
    const b = bench(), i = K.inst(b), look = i === 'see'; dom.doing.textContent = didText({ w: e.w }); dom.readLabel.textContent = t(look ? 'read.look' : 'read.' + i) + (UNIT[i] ? ' (' + ltr(UNIT[i]) + ')' : ''); show(dom.inRead, !look); show(dom.selRead, look); dom.readLabel.htmlFor = look ? 'selRead' : 'inRead';
    if (look) { const list = K.says(b), was = dom.selRead.value; dom.selRead.replaceChildren(new Option(t('pick'), ''), ...list.map(v => new Option(said(v, b.look), v))); dom.selRead.value = list.includes(was) ? was : ''; }
    dom.chkText.textContent = t(look ? 'chkLook' : 'chkRead'); dom.chkRead.checked = e.told; dom.btnLog.disabled = e.busy;
  }
  function everything() { renderBench(); renderEntry(); renderExam(); }
  function applyLanguage() { I18N.apply(STR, state.lang); document.title = I18N.plain(STR, state.lang, 'appTitle'); everything(); }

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
    const e = state.exam, look = instOf(e.w) === 'see', v = (look ? dom.selRead : dom.inRead).value.trim();
    if (e.busy) { toast(t('toastWait')); return; } if (!e.n) { toast(t('toastDo')); return; } if (v === '' || (!look && !Number.isFinite(Number(v)))) { toast(t(look ? 'toastSee' : 'toastRead')); return; }
    const row = E.row(e.id, e.h, e.w, e.n, look ? v : Number(v)); if (E.kept(e.rows).some(r => E.same([r.w, r.n, r.read], [row.w, row.n, row.read]))) { toast(t('toastSame')); return; }
    e.rows.push(row); dom.inRead.value = ''; dom.selRead.value = ''; e.result = null; setLimit(); everything(); toast(t('toastRow', { n: e.rows.length }));
  }
  function undo() { const e = state.exam; e.rows.pop(); e.result = null; setLimit(); everything(); }
  function submit() { const e = state.exam; if (prac().ask(e.h).some(([q]) => e.answers[q] == null || e.answers[q] === '')) { toast(t('toastAnswers')); return; } e.result = Object.assign({}, e.answers); renderExam(); }

  const label = q => t('ask.' + state.exam.id + '.' + (letter(q) ? 'u' : q), { u: q });
  const words = (q, v) => (!letter(q) && STR.en['a.' + v] ? 'a.' : 'type.') + v, choice = (q, v) => (STR.en[words(q, v)] ? t(words(q, v)) : v),   // a base, a gene or a plain number stands for itself
    showAnswer = m => (m.num ? unit(m.truth.toFixed(m.digits).replace('-', '−'), m.unit) : choice(m.id, m.truth)), showGot = m => (m.num ? unit(String(Number(m.got)).replace('-', '−'), m.unit) : choice(m.id, m.got));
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
    dom.calcText.replaceChildren(...t('calc.' + e.id).split('|').map(x => el('span', { className: 'calc-line', textContent: flow(x.trim()) })));
    if (dom.answers.dataset.run !== String(e.run) + state.lang) {   // the boxes stay while the student types
      dom.answers.dataset.run = String(e.run) + state.lang;
      dom.answers.replaceChildren(...ask.map(([q, a, , digits]) => {
        const id = 'ans-' + q, num = typeof a === 'string', x = num ? el('input', { className: 'input-ctrl', id, type: 'number', step: 'any' }) : el('select', { className: 'input-ctrl', id }, new Option(t('pick'), ''), ...a.map(v => new Option(choice(q, v), v)));
        x.oninput = () => { e.answers[q] = x.value; }; return el('div', { className: 'field' }, el('label', { className: 'field-label', htmlFor: id, textContent: label(q) + (num && a ? ' (' + ltr(a) + ')' : '') + (num && digits ? ' (' + t(digits > 1 ? 'ask.dec2' : 'ask.dec1') + ')' : '') }), x);
      }));
    }
    ask.forEach(([q]) => { const x = document.getElementById('ans-' + q); if (x !== document.activeElement) x.value = e.answers[q] == null ? '' : e.answers[q]; });
    show(dom.examFeedback, !!e.result); show(dom.afterSubmit, !!e.result); if (e.result) renderFeedback();
    showSheet(e.result ? e.id : null); showTest();
  }
  const heads = id => ['#', t('colDid'), t('colRead')], cells = (e, r, i) => [String(i + 1), didText(r), typed(r.read, r.w)];
  function helpText(h) { return t('helpWith', { h: t(h.k, { u: h.u, n: h.n, w: h.w && low(t(h.w)) }) }); }
  function verdicts() {
    const e = state.exam, x = Object.assign({}, e, { answers: e.result }), marks = E.mark(x);
    const lines = marks.map(m => {
      const out = m.right ? [t(!m.proved ? 'fbLucky' : m.know ? 'fbRight' : 'fbProved')] : [t(m.num ? 'fbWrote' : 'fbWrong', { b: showGot(m) }), m.own ? t('fbFollows') : m.gap ? t('fbGap') : m.close || m.proved && !m.num && !m.know ? t('fbCheck') : null]; if (!m.proved) out.push(helpText(m.help));
      return { title: label(m.id) + (/[?؟]$/.test(label(m.id)) ? ' ' : ': ') + showAnswer(m), out: out.filter(Boolean) };
    });
    const notes = [], kept = E.kept(e.rows); e.rows.forEach((r, n) => { if (r.ok || !kept.includes(r)) return; const see = instOf(r.w) === 'see', say = v => (see ? low(typed(v, r.w)) : typed(v, r.w)); notes.push(t(see ? 'fbSaw' : 'fbRow', { r: n + 1, a: say(r.read), b: say(r.truth) })); });
    E.slips(x).forEach(k => notes.push(t(k))); notes.push(t('fact.' + e.id)); notes.push(t(e.pred.pick === prac().right ? 'fbPredYes' : 'fbPredNo', { a: t('q.' + e.id + '.' + prac().right) }));
    if (e.told) notes.push(t('fbTold')); if (e.helped) notes.push(t('fbHelped'));
    const [kind, head] = { all: ['pass', 'fbAll'], notes: ['warn', 'fbNotes'], some: ['warn', 'fbSome'], not: ['fail', 'fbNot'] }[E.grade(x, marks)];
    return { kind, head: t(head), lines, notes };
  }
  function renderFeedback() {
    const v = verdicts(), box = dom.examFeedback; box.className = 'feedback-box ' + v.kind;
    box.replaceChildren(el('p', { textContent: v.head, style: 'font-weight:600;margin-bottom:10px' }), ...v.lines.map(x => el('div', { className: 'verdict' }, el('b', { textContent: x.title }), ...x.out.map(o => el('span', { textContent: o })))), el('ul', {}, ...v.notes.map(n => el('li', { textContent: n }))));
  }
  // The notebook on paper: one line for each specimen, because some practicals have 25 rows
  function brief(e) {
    const seen = E.kept(e.rows), of = prac().letters.filter(u => seen.some(r => r.w.u === u));
    return of.map((u, i) => [String(i + 1), u, seen.filter(r => r.w.u === u).map(r => t('look.' + r.w.look) + ': ' + (instOf(r.w) === 'see' ? low(typed(r.read, r.w)) : typed(r.read, r.w))).join('; ')]);
  }
  function sheetData() {   // the finished practical for the printed sheet (shared/sheet.js)
    const e = state.exam, marks = E.mark(Object.assign({}, e, { answers: e.result }));
    return {
      id: e.id, title: t('p.' + e.id), aim: t('aim.' + e.id), notes: [], graphs: [], tables: [{ heads: heads(e.id), rows: brief(e) }],
      calc: t('calc.' + e.id).split('|').map(x => flow(x.trim())), results: marks.map(m => [[label(m.id), showGot(m)], [t('fbTrue'), showAnswer(m)]])
    };
  }
  function labSheet() {
    const e = state.exam, v = verdicts(), out = [t('p.' + e.id), t('aim.' + e.id), '', heads(e.id).join('\t')]; e.rows.forEach((r, i) => out.push(cells(e, r, i).join('\t')));
    out.push(''); v.lines.forEach(x => out.push(x.title, ...x.out.map(o => '  ' + o))); out.push('', ...v.notes.map(n => '- ' + n)); return out.join('\n');
  }
  function setMode(mode, practical) {
    const c = cur(); if (c && c.busy) finish(c);
    if (mode === 'exam' && (!state.exam || practical)) newExam(practical || 'thread');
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
    name: 'dna', v: 1, link: wanted, explore: !!link && link[1] === 'try', pack: () => state.exam && { exam: still(state.exam) },
    open(work, on) { if (!P[work.exam.id]) throw new Error('unknown practical'); state.exam = work.exam; if (on) setMode('exam'); else renderExam(); },
    again() { newExam(state.exam.id); everything(); toast(t('toastNew')); }
  });
  if (wanted && !opened) setMode('exam', wanted);

  // ---------- Discover: puzzles for ages 9 to 14, on the same bench ----------
  const lay = (kind, x) => { const f = fresh(kind); Object.assign(f.w[kind], x); state.free = f; everything(); }, over = () => !state.free.busy && state.free.n === 1;
  const PUZZLES = [
    { id: 'unseen', hide: '#seen p, .row-of', set: () => lay('thread', { of: 'noalcohol', look: 'alcohol' }), check: () => (!over() ? 'd.unseen.no' : w().look !== 'dpa' ? 'd.unseen.other' : null) },
    { id: 'quiet', hide: '#seen p', set: () => lay('gene', { of: 'missense', look: 'letters' }), check: () => (!over() ? 'd.quiet.no' : w().look !== 'chain' ? 'd.quiet.chain' : w().of !== 'silent' ? 'd.quiet.other' : null) },
    { id: 'comma', hide: '#seen p', set: () => lay('gram', { of: 'staph', look: 'colour' }), check: () => (!over() ? 'd.comma.no' : w().look !== 'shape' ? 'd.comma.shape' : w().of !== 'vibrio' ? 'd.comma.other' : null) },
    { id: 'water', hide: '#seen p', set: () => lay('plate', { of: 'pond', look: 'where' }), check: () => (!over() ? 'd.water.no' : w().look !== 'where' ? 'd.water.where' : w().of !== 'boiled' ? 'd.water.other' : null) },
    { id: 'jar', ask: 3, right: 1, need: 3, hide: '#seen p', set: () => lay('keep', { of: 'canned', look: 'day3' }), tested: () => (over() && w().look === 'warm' && ['canned', 'fridge', 'pickle'].includes(w().of) ? w().of : null) }
  ];
  window.OfflineDiscover.start({
    name: 'dna', t, safe: true, puzzles: PUZZLES, hide: '#kindBox, #real, #hint', explore: () => { if (exam()) setMode('explore'); }, open: s => { state.free = s; everything(); }, pack: () => still(state.free)
  });
  window.dna = { state, K, E, go };   // for the browser checks
})();
