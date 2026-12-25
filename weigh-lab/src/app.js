/* Weigh and heat: the choices under the bench, the notebook, Practical Mode and the puzzles.
   Numbers come from WeighKernel, hidden values and marking from WeighPracticals, pictures from WeighDraw.
   All text comes from the JSON block with id "i18n". */
(function () {
  const K = window.WeighKernel, E = window.WeighPracticals, D = window.WeighDraw, P = E.PRACTICALS, I18N = window.OfflineI18n;
  const STR = window.OfflinePack.unpack(JSON.parse(document.getElementById('i18n').textContent));
  const dom = {};
  document.querySelectorAll('[id]').forEach(e => { dom[e.id] = e; });
  /* What stands on a bench: kind; w: the choices, for each kind; n: steps done; q: how far the next step has gone; busy: it is going on.
     In Practical Mode the exam holds w, n, q and busy itself. */
  const WS = { flask: { mix: 'soda', neck: 'open' }, jar: { wool: 'damp' }, crystal: { salt: 'vitriol', flame: 'gentle' }, ribbon: { lid: 'lift' }, cup: { metal: 'Zn', c: 0.4 }, burner: { fuel: 'ethanol', shield: 'yes' }, drop: { test: 'sulfate', liquid: 'water' } };
  const SIZE = { flask: { salt: 1, total: 170.4 }, jar: { air: 75 }, crystal: { mass: 3, pot: 21.36 }, ribbon: { mass: 1, pot: 21.36 }, cup: { vol: 50, room: 21 }, burner: { water: 150, room: 21, lamp: 80.25, burnt: 1 }, drop: {} };   // Explore Mode
  const fresh = kind => ({ kind, w: JSON.parse(JSON.stringify(WS)), n: 0, q: 0, busy: false, secret: '' });
  const state = { lang: I18N.saved(STR), mode: 'explore', free: fresh('flask'), exam: null };
  const exam = () => state.mode === 'exam', prac = () => P[state.exam.id], cur = () => (exam() ? state.exam : state.free), kind = () => (exam() ? prac().kind : state.free.kind), w = () => (exam() ? state.exam.w : state.free.w[state.free.kind]);
  const open = () => !exam() || state.exam.step === 2;   // the bench can be used

  // ---------- text ----------
  const t = (key, vars) => I18N.text(STR, state.lang, key, vars).replace(/(\d) (?=(?:min|cm³|mol|kJ|°C|g)(?![A-Za-z]))/g, '$1\u00a0');
  const showSheet = window.OfflineSheet.start({ t: (key, vars) => t(key, vars), data: () => sheetData() });
  const showTest = window.OfflineTest.start({   // a teacher's test (shared/testmode.js)
    name: 'weigh', practicals: /*@UNKNOWNS@*/, t: (key, vars) => t(key, vars), exam: () => state.exam, data: () => sheetData(), notes: () => { const v = verdicts(); return v.lines.map(x => x.title + '. ' + x.out.join(' ')).concat(v.notes); },
    make: (id, rnd) => P[id].make(rnd), begin: (id, h) => { newExam(id, h); everything(); }
  });
  function toast(msg) { dom.toast.textContent = msg; dom.toast.classList.add('show'); clearTimeout(toast.timer); toast.timer = setTimeout(() => dom.toast.classList.remove('show'), 3000); }
  function el(tag, props, ...kids) { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k != null)); return e; }
  const rtl = () => I18N.info(state.lang).dir === 'rtl', ltr = x => (rtl() && x ? '\u2066' + x + '\u2069' : x);   // a whole formula, kept left to right inside Arabic
  const show = (e, on) => e.classList.toggle('hidden', !on), list = a => a.join(rtl() ? '، ' : ', '), low = s => s.charAt(0).toLocaleLowerCase(state.lang) + s.slice(1);
  // A formula in words. In Arabic the whole line runs from right to left, sign by sign.
  const flow = s => (!rtl() ? s : s.replace(/[\u2066\u2069]/g, '').replace(/\(II\)/g, '\u0001').replace(/(^| )\(/g, '$1\u0002(').split(/( [=×÷−] |\u0002\(|\)(?= |$))/).map((x, i) => (i % 2 ? '\u200f' + x.replace('\u0002', '') + '\u200f' : I18N.isolate(x.replace(/\u0001/g, '(II)'), state.lang))).join(''));
  const UNIT = { mass: 'g', temp: '°C', vol: 'cm³' }, fixed = (v, d, u) => ltr(Number(v).toFixed(d) + (u ? '\u00a0' + u : ''));
  const amount = (v, inst) => fixed(inst === 'mass' ? v : Math.round(v * 2) / 2, inst === 'mass' ? 2 : 1, UNIT[inst]), typed = (v, u) => ltr((u === 'g' && Math.abs(v * 100 - Math.round(v * 100)) < 1e-6 ? v.toFixed(2) : String(v)) + (u ? '\u00a0' + u : ''));

  // ---------- names ----------
  const MIX = { soda: 'Na₂CO₃ + HCl', barium: 'Na₂SO₄ + BaCl₂' };
  const FIELDS = { flask: [['mix', ['soda', 'barium']], ['neck', ['closed', 'open']]], jar: [['wool', ['damp', 'dry']]], crystal: [['salt', Object.keys(K.SALTS)], ['flame', ['gentle', 'strong']]], ribbon: [['lid', ['lift', 'shut', 'off']]], cup: [['metal', Object.keys(K.SWAP)], ['c', [0.2, 0.4]]], burner: [['fuel', Object.keys(K.FUELS)], ['shield', ['yes', 'no']]], drop: [['test', Object.keys(K.TESTS)], ['liquid', Object.keys(K.WET)]] };
  const fields = () => (exam() ? prac().fields : FIELDS[kind()]);
  const chip = (f, v) => ({ mix: () => [MIX[v], ''], salt: () => [K.SALTS[v].formula + '·' + K.SALTS[v].x + 'H₂O', t('salt.' + v)], metal: () => [v, t('metal.' + v)], c: () => [v + ' mol/L', ''], fuel: () => [K.FUELS[v].formula, t('fuel.' + v)] }[f] || (() => ['', t(f + '.' + v)]))();
  const POT = k => k === 'crystal' || k === 'ribbon';
  // What a reading belongs to, in words
  function when(k, n) { return k === 'jar' ? t('at.day', { n }) : POT(k) && !n ? t('at.pot') : POT(k) && n > 1 ? t('at.heat', { n: n - 1 }) : t('at.' + k + n); }
  const didText = (id, r) => list([...(P[id].fields.length ? [ltr(MIX[r.w.mix]), low(t('neck.' + r.w.neck)) + ': ' + low(when(P[id].kind, r.n))] : [when(P[id].kind, r.n)]), ...(K.INST[P[id].kind].length > 1 ? [low(t('inst.' + r.inst))] : [])]);

  // ---------- the bench ----------
  const LEN = { flask: 4.5, jar: 1.3, crystal: 4.5, ribbon: 4.5, cup: 6, burner: 5.5, drop: 2.4 }, MIN = { flask: 2, crystal: 10, ribbon: 10, cup: 5, burner: 8 };   // seconds for one step, and the minutes they stand for
  function bench(n = cur().n) {   // everything the picture and the chemistry need to know
    const c = cur(), k = kind(), b = exam() ? prac().bench(state.exam.h, w(), n) : Object.assign({ kind: k, n }, SIZE[k], w());
    return Object.assign(b, { q: c.q, busy: c.busy, secret: exam() });
  }
  const filling = () => POT(kind()) && cur().n === 0, last = () => cur().n >= K.LAST[kind()], length = () => (filling() ? 1.2 : LEN[kind()]);
  const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let scene = D.TALL, scale = 1, dpr = 1, asked = false, lastTime = 0, clock = 0, roomFor = null;
  const bg = dom.benchRoom.getContext('2d'), ctx = dom.benchCanvas.getContext('2d');
  function resize() {
    const W = dom.bench.clientWidth; if (!W) return;
    scene = W >= 560 ? D.WIDE : D.TALL; dom.bench.classList.toggle('wide', scene === D.WIDE);
    scale = W / scene.w; dpr = Math.min(navigator.deviceMemory <= 2 ? 1.5 : 2, window.devicePixelRatio || 1);
    [dom.benchCanvas, dom.benchRoom].forEach(c => { c.width = Math.round(W * dpr); c.height = Math.round(scene.h * scale * dpr); });
    [bg, ctx].forEach(c => c.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0)); roomFor = null; wake();
  }
  function wake() { if (!asked) { asked = true; lastTime = performance.now(); requestAnimationFrame(tick); } }
  function finish(c) { c.busy = false; c.q = 0; c.n = Math.min(K.LAST[c === state.exam ? P[c.id].kind : c.kind], c.n + 1); }
  function tick(now) {
    const dt = Math.min(0.1, Math.max(0, (now - lastTime) / 1000)), c = cur(); lastTime = now; clock += dt;
    if (c.busy) { c.q = Math.min(1, c.q + dt / (calm ? 0.4 : length())); if (c.q >= 1) { finish(c); everything(); } }
    if (roomFor !== scene) { roomFor = scene; D.room(bg, scene); }
    ctx.clearRect(0, 0, scene.w, scene.h); D.bench(ctx, scene, bench(), calm ? 1 : clock);
    const min = MIN[kind()]; if (min && c.busy && !filling()) D.pill(ctx, scene.w - 62, scene.desk + 38, Math.round(min * c.q) + ' min');
    if (c.busy) requestAnimationFrame(tick); else asked = false;
  }
  function reset() { const c = cur(); c.n = 0; c.q = 0; c.busy = false; everything(); }
  function go() {
    const c = cur(); if (c.busy) return; if (last()) { reset(); return; }
    c.busy = true; c.q = 0; everything(); if (dom.bench.getBoundingClientRect().top < 0) window.scrollTo({ top: Math.max(0, dom.bench.getBoundingClientRect().top + window.scrollY - 60), behavior: calm ? 'auto' : 'smooth' });   // on a phone the bench may be out of sight
  }
  function choose(f, v) { const c = cur(), x = w(); if (c.busy || x[f] === v) return; x[f] = v; c.n = 0; c.q = 0; everything(); }   // another choice: a clean start
  // The reason in words, for Explore Mode
  function why(b) {
    const n = b.n; if (!n) return null;
    if (b.kind === 'flask') return t(b.mix === 'barium' ? 'why.barium' : 'why.' + b.neck); if (b.kind === 'jar') return b.wool === 'dry' ? t('why.dry') : t(n >= 5 ? 'why.air' : 'why.rusting');
    if (b.kind === 'crystal') return n < 2 ? null : t(b.flame === 'strong' && b.salt === 'vitriol' ? 'why.burnt' : n < (b.flame === 'strong' ? 3 : 5) ? 'why.drying' : 'why.dried');
    if (b.kind === 'ribbon') return n < 2 ? null : t(b.lid === 'lift' && n < 5 ? 'why.burning' : 'why.' + b.lid);
    if (b.kind === 'cup') return t('why.cup', { b: Math.round(K.SWAP[b.metal]) }); if (b.kind === 'burner') return t('why.burner') + ' ' + t('why.shield.' + b.shield);
    return t('why.' + (K.WET[b.liquid] ? b.test : 'oil'));
  }

  // ---------- panels ----------
  function chips(f, values, now) {
    const box = el('div', { className: 'chips' + (values.some(v => chip(f, v)[0]) ? (chip(f, values[0])[1] ? '' : ' wide') : ' words') }, ...values.map(v => { const [big, small] = chip(f, v), b = el('button', { className: 'chip', onclick: () => choose(f, v) }, big ? el('b', { textContent: big }) : null, small || null); b.type = 'button'; b.setAttribute('aria-pressed', v === now); return b; }));
    return el('div', { className: 'row-' + f }, el('span', { className: 'flow-label', textContent: t('f.' + f) }), box);
  }
  // Explore Mode on a wide screen: the choices beside the bench. Otherwise they stand under it.
  const broad = matchMedia('(min-width: 1021px)');
  function place() {
    const side = broad.matches && !exam(); show(dom.panelParts, side); if ((dom.live.parentNode === dom.parts) === side) return;
    if (side) dom.parts.append(dom.kindBox, dom.live); else { dom.under.prepend(dom.kindBox); dom.real.before(dom.live); }
  }
  function renderBench() {
    const c = cur(), k = kind(), b = bench(), x = w();
    place(); show(dom.tools, open()); show(dom.kindBox, !exam());
    dom.selKind.replaceChildren(...Object.keys(FIELDS).map(v => new Option(t('kind.' + v), v))); dom.selKind.value = state.free.kind;
    const held = [...dom.live.querySelectorAll('button')].indexOf(document.activeElement);   // for students who use the keyboard
    dom.live.replaceChildren(...fields().map(([f, v]) => chips(f, v, x[f])));
    dom.live.querySelectorAll('button').forEach((e, i) => { e.disabled = c.busy; if (i === held) e.focus({ preventScroll: true }); });
    dom.btnGo.textContent = t(last() ? 'btnAgain' : POT(k) ? (c.n ? 'go.heat' : 'go.' + k) : 'go.' + k); dom.btnGo.disabled = c.busy; show(dom.btnReset, c.n > 0 && !last()); dom.btnReset.disabled = c.busy;
    dom.hint.textContent = t(c.busy ? 'hintWait' : exam() ? 'hintRead' : 'hint.' + k); dom.real.textContent = t('real.' + k);
    // Explore Mode says what the instruments show, and why. In Practical Mode the student reads them.
    const told = (exam() && !state.exam.told) || c.busy || (k === 'drop' && !c.n) ? [] : K.INST[k].map(i => when(k, c.n) + ': ' + amount(K.reading(b, i), i)), free = !exam() && !c.busy, reason = free ? why(b) : null, eq = reason && c.n ? K.equation(b) : null;
    dom.seen.replaceChildren(...(told.length ? [el('ul', {}, ...told.map(q => el('li', { textContent: q })))] : []), ...(eq ? [el('span', { className: 'num', textContent: eq })] : []), ...(reason ? [el('p', { textContent: reason })] : []));
    wake();
  }
  function renderEntry() {
    const e = state.exam; show(dom.entry, exam() && e.step === 2); if (!exam()) return;
    const insts = K.INST[prac().kind]; if (!insts.includes(e.inst)) e.inst = insts[0]; show(dom.instBox, insts.length > 1); dom.selInst.replaceChildren(...insts.map(i => new Option(t('inst.' + i), i))); dom.selInst.value = e.inst;
    dom.doing.textContent = didText(e.id, { w: e.w, n: e.n, inst: e.inst }); dom.readLabel.textContent = t(prac().kind === 'cup' && e.n ? 'read.top' : 'read.' + e.inst); dom.chkRead.checked = e.told; dom.btnLog.disabled = e.busy;
  }
  function everything() { renderBench(); renderEntry(); renderExam(); }
  function applyLanguage() { I18N.apply(STR, state.lang); document.title = I18N.plain(STR, state.lang, 'appTitle'); everything(); }

  // ---------- Practical Mode ----------
  function newExam(id, given) {
    const h = given || P[id].make(Math.random);
    state.exam = { id, run: Math.random(), h, step: 0, maxStep: 0, pred: null, setup: null, checked: null, passed: false, helped: false, told: false, w: Object.fromEntries(P[id].fields.map(([f, v]) => [f, v[0]])), n: 0, q: 0, busy: false, inst: K.INST[P[id].kind][0], rows: [], answers: {}, result: null };
    document.querySelectorAll('input[name=pred], input[name=cfg]').forEach(x => { x.checked = false; }); dom.inRead.value = '';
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
    const e = state.exam, v = dom.inRead.value.trim(); if (e.busy) { toast(t('toastWait')); return; } if (v === '' || !Number.isFinite(Number(v))) { toast(t('toastRead')); return; }
    const row = E.row(e.id, e.h, e.w, e.n, e.inst, Number(v)); if (e.rows.some(r => E.same([r.w, r.n, r.inst, r.read], [row.w, row.n, row.inst, row.read]))) { toast(t('toastSame')); return; }
    e.rows.push(row); dom.inRead.value = ''; e.result = null; setLimit(); if (K.INST[prac().kind].length > 1) e.inst = K.INST[prac().kind].find(i => i !== e.inst); everything(); toast(t('toastRow', { n: e.rows.length }));
  }
  function undo() { const e = state.exam; e.rows.pop(); e.result = null; setLimit(); everything(); }
  function submit() { const e = state.exam; if (prac().ask.some(([q]) => e.answers[q] == null || e.answers[q] === '')) { toast(t('toastAnswers')); return; } e.result = Object.assign({}, e.answers); renderExam(); }

  // Names and amounts that the student may know
  function given() {
    const h = state.exam.h, id = state.exam.id; if (id === 'crystal') return [t('salt.' + h.salt), ltr(K.SALTS[h.salt].formula + '·xH₂O')];
    if (id === 'swap') return [t('metal.' + h.metal), ltr('CuSO₄(aq): ' + h.vol + ' cm³, ' + h.c + ' mol/L')]; if (id === 'fuel') return [t('fuel.' + h.fuel) + ' ' + ltr(K.FUELS[h.fuel].formula), ltr(h.water + '\u00a0g H₂O')]; return [];
  }
  const calcVars = () => { const h = state.exam.h; return { m: state.exam.id === 'fuel' ? K.FUELS[h.fuel].m.toFixed(1) : h.salt && K.SALTS[h.salt] ? K.SALTS[h.salt].dry.toFixed(1) : '', v: h.vol, c: h.c, w: h.water }; };
  const label = q => t('ask.' + state.exam.id + '.' + q), choice = v => (/^Mg/.test(v) ? v : t('a.' + v)), showAnswer = m => (m.num ? fixed(m.truth, m.digits, m.unit) : choice(m.truth)), showGot = m => (m.num ? typed(Number(m.got), m.unit) : choice(m.got));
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

    // 3 Measure
    dom.measText.replaceChildren(el('span', { textContent: t('meas.' + e.id) }), ...given().map(x => el('b', { className: 'given', textContent: x })));
    dom.examHead.replaceChildren(el('tr', {}, ...['#', t('colDid'), t('colRead')].map(x => el('th', { textContent: x }))));
    dom.examBody.replaceChildren(...(e.rows.length ? e.rows.map((r, i) => el('tr', {}, ...[String(i + 1), didText(e.id, r), typed(r.read, UNIT[r.inst])].map(y => el('td', { textContent: y })))) : [el('tr', {}, el('td', { colSpan: 3, textContent: t('noRows') }))]));
    dom.btnUndo.disabled = !e.rows.length; dom.btnToCalc.disabled = !enough(); dom.needNote.textContent = enough() ? t('needDone') : t('needMore', { n: p.need - e.rows.length }); dom.needNote.className = 'note' + (enough() ? ' ok' : '');

    // 4 Conclude
    dom.calcText.replaceChildren(...t('calc.' + e.id, calcVars()).split('|').map(x => el('span', { className: 'calc-line', textContent: flow(x.trim()) })));
    if (dom.answers.dataset.run !== String(e.run) + state.lang) {   // the boxes stay while the student types
      dom.answers.dataset.run = String(e.run) + state.lang;
      dom.answers.replaceChildren(...p.ask.map(([q, a]) => {
        const id = 'ans-' + q, num = typeof a === 'string', x = num ? el('input', { className: 'input-ctrl', id, type: 'number', step: 'any' }) : el('select', { className: 'input-ctrl', id }, new Option(t('pick'), ''), ...a.map(v => new Option(choice(v), v)));
        x.oninput = () => { e.answers[q] = x.value; }; return el('div', { className: 'field' }, el('label', { className: 'field-label', htmlFor: id, textContent: label(q) + (num && a ? ' (' + ltr(a) + ')' : '') }), x);
      }));
    }
    p.ask.forEach(([q]) => { const x = document.getElementById('ans-' + q); if (x !== document.activeElement) x.value = e.answers[q] == null ? '' : e.answers[q]; });
    show(dom.examFeedback, !!e.result); show(dom.afterSubmit, !!e.result); if (e.result) renderFeedback();
    showSheet(e.result ? e.id : null); showTest();
  }
  function helpText(h) { return t('helpWith', { h: h.k === 'help.flask' ? t(h.k, { a: ltr(MIX[h.w.mix]), b: low(t('neck.' + h.w.neck)), c: low(when('flask', h.n)) }) : t(h.k, h.inst ? { a: low(t('inst.' + h.inst)) } : {}) }); }
  const equation = () => { const b = prac().bench(state.exam.h, { mix: 'soda', neck: 'open' }, 1); return K.equation(b); };
  function verdicts() {
    const e = state.exam, x = Object.assign({}, e, { answers: e.result }), marks = E.mark(x);
    const lines = marks.map((m, i) => {
      const out = m.right ? [t(m.proved ? 'fbProved' : 'fbLucky')] : [t(m.num ? 'fbWrote' : 'fbWrong', { b: showGot(m) }), m.own ? t('fbFollows') : m.proved ? t('fbCheck') : null]; if (!m.proved) out.push(helpText(m.help));
      return { title: label(m.id) + (/[?؟]$/.test(label(m.id)) ? ' ' : ': ') + showAnswer(m), out: out.filter(Boolean), eq: i ? null : equation() };
    });
    const notes = []; e.rows.forEach((r, i) => { if (!r.ok) notes.push(t('fbRow', { r: i + 1, a: typed(r.read, UNIT[r.inst]), b: amount(r.truth, r.inst) })); });
    E.slips(x).forEach(k => notes.push(t(k))); notes.push(t('fact.' + e.id, { b: e.id === 'swap' ? Math.round(K.SWAP[e.h.metal]) : e.id === 'fuel' ? K.FUELS[e.h.fuel].burns : '' })); notes.push(t(e.pred.pick === prac().right ? 'fbPredYes' : 'fbPredNo', { a: t('q.' + e.id + '.' + prac().right) }));
    if (e.told) notes.push(t('fbTold')); if (e.helped) notes.push(t('fbHelped'));
    const [kind, head] = { all: ['pass', 'fbAll'], notes: ['warn', 'fbNotes'], some: ['warn', 'fbSome'], not: ['fail', 'fbNot'] }[E.grade(x, marks)];
    return { kind, head: t(head), lines, notes };
  }
  function renderFeedback() {
    const v = verdicts(), box = dom.examFeedback; box.className = 'feedback-box ' + v.kind;
    box.replaceChildren(el('p', { textContent: v.head, style: 'font-weight:600;margin-bottom:10px' }), ...v.lines.map(x => el('div', { className: 'verdict' }, el('b', { textContent: x.title }), ...x.out.map(o => el('span', { textContent: o })), x.eq ? el('span', { className: 'num', textContent: x.eq }) : null)), el('ul', {}, ...v.notes.map(n => el('li', { textContent: n }))));
  }
  function sheetData() {   // the finished practical for the printed sheet (shared/sheet.js)
    const e = state.exam, marks = E.mark(Object.assign({}, e, { answers: e.result })), known = given();
    return {
      id: e.id, title: t('p.' + e.id), aim: t('aim.' + e.id), notes: known.length ? [list(known)] : [], graphs: [], tables: [{ heads: ['#', t('colDid'), t('colRead')], rows: e.rows.map((r, i) => [i + 1, didText(e.id, r), typed(r.read, UNIT[r.inst])]) }],
      calc: [ltr(equation()), ...t('calc.' + e.id, calcVars()).split('|').map(x => flow(x.trim()))], results: marks.map(m => [[label(m.id), showGot(m)], [t('fbTrue'), showAnswer(m)]])
    };
  }
  function labSheet() {
    const e = state.exam, v = verdicts(), out = [t('p.' + e.id), t('aim.' + e.id), ...given(), '']; e.rows.forEach((r, i) => out.push([i + 1, didText(e.id, r), typed(r.read, UNIT[r.inst])].join('\t')));
    out.push(''); v.lines.forEach(x => out.push(x.title, ...x.out.map(o => '  ' + o), ...(x.eq ? ['  ' + x.eq] : []))); out.push('', ...v.notes.map(n => '- ' + n)); return out.join('\n');
  }
  function setMode(mode, practical) {
    const c = cur(); if (c && c.busy) finish(c);
    if (mode === 'exam' && (!state.exam || practical)) newExam(practical || 'mass');
    state.mode = mode; document.body.dataset.mode = mode;
    [[dom.tabExplore, mode !== 'exam'], [dom.tabExam, mode === 'exam']].forEach(([b, on]) => { b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); });
    everything();
  }

  // ---------- start ----------
  function bind() {
    dom.langSelect.addEventListener('change', e => { state.lang = e.target.value; I18N.save(state.lang); applyLanguage(); });
    [dom.tabExplore, dom.tabExam].forEach(b => b.addEventListener('click', () => { if (state.mode !== b.dataset.mode) setMode(b.dataset.mode); }));
    dom.selKind.onchange = () => { Object.assign(state.free, { kind: dom.selKind.value, n: 0, q: 0, busy: false }); everything(); }; dom.btnGo.onclick = go; dom.btnReset.onclick = reset;
    dom.selPractical.addEventListener('change', e => { newExam(e.target.value); everything(); }); dom.btnNew.onclick = () => { newExam(state.exam.id); everything(); toast(t('toastNew')); };
    dom.stepper.addEventListener('click', e => { const b = e.target.closest('.step'); if (b && !b.disabled) goStep(Number(b.dataset.step)); });
    dom.cfgQ.addEventListener('change', e => { state.exam.setup = Number(e.target.value); state.exam.checked = null; dom.checkMsg.textContent = ''; });
    dom.btnLock.onclick = lock; dom.btnCheck.onclick = checkSetup; dom.btnAuto.onclick = helpSetup; dom.btnLog.onclick = logRow; dom.btnUndo.onclick = undo; dom.btnToCalc.onclick = () => goStep(3); dom.btnSubmit.onclick = submit;
    dom.inRead.onkeydown = e => { if (e.key === 'Enter') logRow(); }; dom.selInst.onchange = () => { state.exam.inst = dom.selInst.value; renderEntry(); }; dom.chkRead.onchange = () => { state.exam.told = dom.chkRead.checked; everything(); };
    dom.btnCopy.onclick = () => { try { navigator.clipboard.writeText(labSheet()).then(() => toast(t('toastCopied')), () => toast(t('toastCopyFailed'))); } catch (x) { toast(t('toastCopyFailed')); } };
    broad.addEventListener('change', renderBench); document.addEventListener('visibilitychange', wake); new ResizeObserver(resize).observe(dom.bench); if (document.fonts && document.fonts.ready) document.fonts.ready.then(resize);
  }
  I18N.menu(dom.langSelect, STR, state.lang);
  const link = /^#(practical|try)-(\w+)$/.exec(location.hash), wanted = link && link[1] === 'practical' && P[link[2]] ? link[2] : null;   // the library links straight to one practical, or to one bench
  if (link && link[1] === 'try' && FIELDS[link[2]]) state.free.kind = link[2];
  bind(); I18N.apply(STR, state.lang); setMode('explore'); resize(); applyLanguage();
  const still = (c, k) => Object.assign({}, c, c.busy ? { busy: false, q: 0, n: Math.min(K.LAST[k], c.n + 1) } : {});   // a step that is going on is over after a reload
  // Raise v when the shape of state.exam changes, so that older saved work is not opened.
  const opened = window.OfflineSave.start({
    name: 'weigh', v: 1, link: wanted, explore: !!link && link[1] === 'try', pack: () => state.exam && { exam: still(state.exam, P[state.exam.id].kind) },
    open(work, on) { if (!P[work.exam.id]) throw new Error('unknown practical'); state.exam = work.exam; if (on) setMode('exam'); else renderExam(); },
    again() { newExam(state.exam.id); everything(); toast(t('toastNew')); }
  });
  if (wanted && !opened) setMode('exam', wanted);

  // ---------- Discover: puzzles for ages 9 to 14, on the same bench ----------
  const lay = (kind, x) => { const f = fresh(kind); Object.assign(f.w[kind], x); state.free = f; everything(); }, idle = () => !state.free.busy;
  const PUZZLES = [
    { id: 'lighter', hide: '#panelNone', set: () => lay('flask', { mix: 'soda', neck: 'closed' }), check: () => (!idle() || !state.free.n ? 'd.lighter.no' : w().mix === 'soda' && w().neck === 'open' ? null : 'd.lighter.same') },
    { id: 'white', hide: '.row-salt', set: () => lay('crystal', { salt: 'vitriol', flame: 'strong' }), check: () => (w().flame === 'strong' && state.free.n > 1 ? 'd.white.black' : idle() && state.free.n >= 5 ? null : 'd.white.no') },
    { id: 'hot', mix: ['Mg', 'Zn', 'Fe'], hide: '.row-metal, .row-c, #panelParts, #seen p, #seen .num', set: metal => lay('cup', { metal, c: 0.2 }), tested: () => idle() && state.free.n === 1 },
    { id: 'fifth', ask: 3, right: 0, need: 1, hide: '.row-wool, #panelParts, #seen p, #seen .num', set: () => lay('jar', { wool: 'damp' }), tested: () => (state.free.n >= 6 ? 'end' : null) }
  ];
  window.OfflineDiscover.start({
    name: 'weigh', t, safe: true, puzzles: PUZZLES, hide: '#kindBox, #real, #hint', explore: () => { if (exam()) setMode('explore'); }, open: s => { state.free = s; everything(); }, pack: () => still(state.free, state.free.kind)
  });
  window.weigh = { state, K, E, go };   // for the browser checks
})();
