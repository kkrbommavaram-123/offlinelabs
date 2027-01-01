/* Organic tests: the choices under the bench, the notebook, Practical Mode and the puzzles.
   Chemistry comes from OrganicKernel, hidden values and marking from OrganicPracticals, pictures from OrganicDraw.
   All text comes from the JSON block with id "i18n". */
(function () {
  const K = window.OrganicKernel, E = window.OrganicPracticals, D = window.OrganicDraw, P = E.PRACTICALS, I18N = window.OfflineI18n;
  const STR = window.OfflinePack.unpack(JSON.parse(document.getElementById('i18n').textContent));
  const dom = {};
  document.querySelectorAll('[id]').forEach(e => { dom[e.id] = e; });
  /* What stands on a bench: kind; w: the choices, for each kind; q: how far the test has gone, 0 to 1; phase: ready, running or done.
     secret: in a puzzle, the letter of a sample that must not be named. In Practical Mode the exam holds w, q and phase itself. */
  const WS = {
    acid: { sample: 'ethanoicAcid', test: 'bicarb' }, family: { sample: 'hexene', test: 'br' }, groups: { sample: 'ethanal', test: 'tollens' }, nitro: { sample: 'nitrobenzene', test: 'ferrous' }, food: { sample: 'glucose', test: 'fehling' }, elements: { sample: 'acetanilide', test: 'iron' },
    soap: { with: 'naoh', min: 20, look: 'drop' }, dye: { temp: 3, naph: 'naoh', look: 'see' }
  };
  const FREE = { soap: { need: 20 }, dye: { m: 2, y: 80 } };   // Explore Mode: an oil that needs 20 minutes, and 2 g of aniline
  const fresh = kind => ({ kind, w: JSON.parse(JSON.stringify(WS)), q: 0, phase: 'ready', secret: '' });
  const state = { lang: I18N.saved(STR), mode: 'explore', free: fresh('acid'), exam: null };
  const exam = () => state.mode === 'exam', prac = () => P[state.exam.id], cur = () => (exam() ? state.exam : state.free), kind = () => (exam() ? prac().kind : state.free.kind), w = () => (exam() ? state.exam.w : state.free.w[state.free.kind]);
  const open = () => !exam() || state.exam.step === 2;   // the bench can be used

  // ---------- text ----------
  const PART = /–N=N–|C=[CO]|–(?:OH|COOH|CHO|NH₂|NO₂|NHOH)/g;   // a formula inside a sentence keeps its direction in Arabic
  const t = (key, vars) => (rtl() ? I18N.text(STR, state.lang, key, vars).replace(PART, x => '\u2066' + x + '\u2069') : I18N.text(STR, state.lang, key, vars)).replace(/(\d) (?=(?:min|mL|°C|g|%)(?![A-Za-z]))/g, '$1\u00a0');
  const showSheet = window.OfflineSheet.start({ t: (key, vars) => t(key, vars), data: () => sheetData() });
  const showTest = window.OfflineTest.start({   // a teacher's test (shared/testmode.js)
    name: 'organic', practicals: /*@UNKNOWNS@*/, t: (key, vars) => t(key, vars), exam: () => state.exam, data: () => sheetData(), notes: () => { const v = verdicts(); return v.lines.map(x => x.title + '. ' + x.out.join(' ')).concat(v.notes); },
    make: (id, rnd) => P[id].make(rnd), begin: (id, h) => { newExam(id, h); everything(); }
  });
  function toast(msg) { dom.toast.textContent = msg; dom.toast.classList.add('show'); clearTimeout(toast.timer); toast.timer = setTimeout(() => dom.toast.classList.remove('show'), 3000); }
  function el(tag, props, ...kids) { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k != null)); return e; }
  const rtl = () => I18N.info(state.lang).dir === 'rtl', ltr = x => (rtl() && x ? '\u2066' + x + '\u2069' : x);   // a whole formula, kept left to right inside Arabic
  const show = (e, on) => e.classList.toggle('hidden', !on), list = a => a.join(rtl() ? '، ' : ', '), cap = s => s.charAt(0).toLocaleUpperCase(state.lang) + s.slice(1);
  const low = s => (/^(.[A-ZÀ-Þ]|[A-Z][a-z]{3,}s?')/.test(s) ? s : s.replace(/^([\d,]+-)?./, m => m.toLocaleLowerCase(state.lang)));   // inside a sentence: "4-bromoacetanilide", but still "Fehling's solution"

  // ---------- names ----------
  const letter = v => /^[A-DP-R]$/.test(v), grams = v => ltr(v.toFixed(2) + '\u00a0g');
  const soapFields = [['with', ['naoh', 'water']], ['min', K.TIMES], ['look', K.LOOKS]], dyeFields = [['temp', K.TEMPS], ['naph', ['naoh', 'water']], ['look', ['see', 'damp', 'dry']]];
  const fields = () => (exam() ? prac().fields(state.exam.h) : { soap: soapFields, dye: dyeFields }[kind()] || [['sample', K.KINDS[kind()].samples], ['test', K.KINDS[kind()].tests]]);
  const name = (f, v) => ({ sample: () => (letter(v) ? v : t('x.' + v)), test: () => t('test.' + v), with: () => t('with.' + v), min: () => ltr(v + '\u00a0min'), temp: () => ltr(v + '\u00a0°C'), naph: () => t('naph.' + v), look: () => t('look.' + v) }[f]());
  // The two lines on a chip: a formula or a letter, and a name in words
  const chip = (f, v) => (f === 'sample' ? (letter(v) ? [v, ''] : [K.FORMULA[v], name(f, v)]) : /min|temp/.test(f) ? [name(f, v), ''] : ['', name(f, v)]);
  // What a row of the notebook is about, in words
  const didText = (id, x) => (P[id].tube ? t('ansSample', { u: x.sample }) + ': ' + low(name('test', x.test)) : list(P[id].fields(state.exam.h).map(([f], i) => (i ? low(name(f, x[f])) : name(f, x[f])))));
  const say = r => (r.say === 'mass' ? grams(r.v) : t('o.' + r.say));

  // ---------- the bench ----------
  const minutes = s => (s.kind === 'soap' ? s.min : s.kind === 'dye' ? 0 : K.TESTS[s.test].min), LENGTH = { soap: 5, dye: 4.5 }, GO = { soap: 'go.boil', dye: 'go.dye' };
  // Everything the picture and the chemistry need to know
  function bench() {
    const c = cur(), k = kind(), x = w(), s = exam() ? prac().bench(state.exam.h, x) : Object.assign({ kind: k }, x, FREE[k]);
    Object.assign(s, { q: c.q, phase: c.phase }); s.tag = k === 'soap' ? { naoh: 'NaOH', water: 'H₂O' }[s.with] : k === 'dye' ? { naoh: 'C₁₀H₇O⁻', water: 'C₁₀H₇OH' }[s.naph] : exam() ? x.sample : state.free.secret || (k === 'elements' ? '' : K.FORMULA[s.sample]);
    return s;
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
    if (c.phase === 'running') { c.q = Math.min(1, c.q + dt / (calm ? 0.4 : LENGTH[kind()] || 4)); if (c.q >= 1) { c.phase = 'done'; renderBench(); } }
    if (roomFor !== scene) { roomFor = scene; D.room(bg, scene); }
    ctx.clearRect(0, 0, scene.w, scene.h); const s = bench(); D.bench(ctx, scene, s, calm ? 1 : clock);
    const min = minutes(s); if (min && c.phase !== 'ready') D.pill(ctx, scene.mid, scene.desk + 40, Math.round(min * Math.min(1, s.kind === 'soap' ? c.q / 0.6 : c.q)) + ' min');
    if (c.phase === 'running' || (!calm && c.phase === 'done' && !document.hidden)) requestAnimationFrame(tick); else asked = false;   // bubbles, steam and flames keep moving
  }
  function go() { const c = cur(); if (c.phase === 'running') return; c.q = 0; c.phase = 'running'; if (exam()) state.exam.obs = ''; everything(); if (dom.bench.getBoundingClientRect().top < 0) window.scrollTo({ top: Math.max(0, dom.bench.getBoundingClientRect().top + window.scrollY - 60), behavior: calm ? 'auto' : 'smooth' }); }   // on a phone the bench may be out of sight
  function choose(field, v) { const c = cur(), x = w(); if (c.phase === 'running' || x[field] === v) return; x[field] = v; if (exam()) state.exam.obs = ''; c.q = 0; c.phase = 'ready'; everything(); }   // another choice: a clean start
  // What can be seen now, in words, and the reason
  const smells = s => s.test === 'smell';   // a picture cannot show a smell, so the lab always tells it
  const seenNow = s => (cur().phase !== 'done' ? [] : E.weighs(s) ? [t('o.mass', { g: grams(K.weigh(s)) })] : [[...K.truths(s)][0]].map(k => t(k === 'none' && smells(s) && exam() ? 'noSmell' : 'o.' + k)));
  function why(s) {
    if (s.kind === 'soap') return t(s.with === 'water' ? 'why.oil' : 'why.soap') + (s.with === 'naoh' && s.look === 'salt' ? ' ' + t('why.salt') : '');
    if (s.kind === 'dye') return t(s.naph === 'water' ? 'why.naph' : { 3: 'why.cold', 15: 'why.cool', 30: 'why.warm' }[s.temp]) + (s.look === 'damp' ? ' ' + t('why.damp') : '');
    return t('why.' + s.test + ({ hexane: '.alkane', hexene: '.alkene' }[s.test === 'burn' && s.sample] || ''));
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
    dom.btnGo.textContent = t(c.phase === 'done' ? 'btnAgain' : GO[k] || 'go.test'); dom.btnGo.disabled = busy;
    dom.hint.textContent = busy ? t('hintWait') : c.phase === 'done' ? t(exam() ? 'hintWrite' : 'hintDone') : t('hint.' + (GO[k] ? k : 'tube'));
    dom.real.textContent = t('real.' + k);
    // Explore Mode says what happened. In Practical Mode the student looks, unless they ask to be told.
    const seen = !exam() || smells(s) || (state.exam.told && !E.weighs(s)) ? seenNow(s) : [], eq = !exam() && !told && c.phase === 'done' ? K.equation(s) : null;
    dom.seen.replaceChildren(...(seen.length ? [el('ul', {}, ...seen.map(q => el('li', { textContent: q }))), ...(!exam() && !told ? [eq ? el('span', { className: 'num', textContent: eq }) : null, el('p', { textContent: why(s) })].filter(Boolean) : [])] : []));
    wake();
  }
  function renderEntry() {
    const e = state.exam; show(dom.entry, exam() && e.step === 2); if (!exam()) return; const s = bench(), scales = E.weighs(s);
    show(dom.selObs, !scales); show(dom.numObs, scales); dom.lblSaw.textContent = t(scales ? 'lblRead' : 'lblSaw'); dom.lblSaw.htmlFor = scales ? 'numObs' : 'selObs';
    dom.selObs.replaceChildren(new Option(t('pick'), ''), ...(prac().tube ? [new Option(t('o.none'), 'none')] : []), ...prac().says.map(k => new Option(t('o.' + k), k))); if (scales) dom.numObs.value = e.obs; else dom.selObs.value = e.obs;
    dom.doing.textContent = didText(e.id, e.w); dom.chkNames.checked = e.told;
  }
  function everything() { renderBench(); renderEntry(); renderExam(); }
  function applyLanguage() { I18N.apply(STR, state.lang); document.title = I18N.plain(STR, state.lang, 'appTitle'); everything(); }

  // ---------- Practical Mode ----------
  function newExam(id, given) {
    const h = given || P[id].make(Math.random), first = Object.fromEntries(P[id].fields(h).map(([f, v]) => [f, v[0]]));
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
    const e = state.exam, scales = E.weighs(bench()), k = scales ? E.number(dom.numObs.value) : dom.selObs.value;
    if (e.phase === 'running') { toast(t('toastWait')); return; } if (e.phase === 'ready') { toast(t('toastDo')); return; } if (scales ? !(k >= 0) : !k) { toast(t(scales ? 'toastNumber' : 'toastSee')); return; }
    if (e.rows.some(r => E.same(r.w, e.w) && (scales ? r.v === k : r.say === k))) { toast(t('toastSame')); return; }
    e.rows.push(E.row(e.id, e.h, e.w, k)); e.obs = ''; e.result = null; setLimit(); everything(); toast(t('toastRow', { n: e.rows.length }));
  }
  function undo() { const e = state.exam; e.rows.pop(); e.result = null; setLimit(); everything(); }
  function submit() {
    const e = state.exam, ask = prac().ask(e.h); if (ask.some(([q, values]) => !values && !(E.number(e.answers[q]) >= 0))) { toast(t('toastNumber')); return; }
    if (ask.some(([q]) => !e.answers[q])) { toast(t('toastAnswers')); return; } e.result = Object.assign({}, e.answers); renderExam();
  }

  // The questions at the end, their answers, and what was hidden, in words
  const OF = { acid: 'x.', food: 'x.', family: 'fam.', groups: 'g.', nitro: 'g.' };
  function askText(id, q, short) {
    if (OF[id]) return t('ansSample', { u: q }); if (id === 'elements') return t('ask.' + q[1], { u: q[0] });
    return q === 'yield' && short ? t('ans.yield') : q === 'yield' ? t('ask.yield', { g: ltr(state.exam.h.m.toFixed(1) + '\u00a0g'), a: K.ANILINE, b: K.DYE }) : t('ask.' + q);
  }
  function answerText(id, q, v) {
    if (q === 'yield') return ltr((typeof v === 'number' ? v.toFixed(0) : String(v).trim().replace(/\s*[%٪]$/, '')) + '\u00a0%');
    if (OF[id]) return t(OF[id] + v); if (id === 'elements') return t(q[1] === 'x' ? 'hal.' + v : 'a.' + v); if (q === 'time') return ltr(v + '\u00a0min'); if (q === 'temp') return ltr(v + '\u00a0°C'); return t((q === 'naph' ? 'naph.' : q === 'salt' ? 'does.' : 'a.') + v);
  }
  const hidden = (id, q) => { const s = state.exam.h[q[0]]; return id === 'family' || id === 'groups' || id === 'nitro' || id === 'elements' ? t('x.' + s) : null; };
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
    dom.measText.textContent = t('meas.' + (p.tube ? 'tube' : e.id));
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
  function equationsOf(id, h, q) {   // the equations that belong to an answer
    if (id === 'soap') return q === 'alkali' ? [K.equation({ kind: 'soap', with: 'naoh', min: 30, need: 30 })] : [];
    if (id === 'dye') return q === 'temp' ? [K.equation({ kind: 'dye', naph: 'naoh', temp: 30 })] : q === 'naph' ? [K.DIAZO, K.COUPLE] : [`${h.m.toFixed(1)} g × ${K.DYE} ÷ ${K.ANILINE} = ${K.theory(h.m).toFixed(2)} g`, `${K.dry({ m: h.m, y: h.y, temp: 3, naph: 'naoh' }).toFixed(2)} g ÷ ${K.theory(h.m).toFixed(2)} g × 100 % = ${K.percent(h).toFixed(0)} %`];
    const s = h[q[0]], best = id === 'elements' ? { n: 'iron', s: 'lead', x: 'silver' }[q[1]] : id === 'nitro' ? { nitro: 'ferrous', amine: 'azo', aldehyde: 'tollens' }[K.GROUP[s]] : id === 'groups' ? { alkene: 'br', phenol: 'br', aldehyde: 'tollens', ketone: 'dnp', acid: 'bicarb', amine: 'azo' }[K.GROUP[s]] : { ethanoicAcid: 'bicarb', hcl: 'bicarb', hexane: 'burn', hexene: 'br', ethanol: id === 'family' ? 'mno4' : '', glucose: 'fehling', sucrose: 'hydro' }[s];
    return [K.equation({ kind: id, sample: s, test: best })].filter(Boolean);
  }
  function helpText(m) {
    const h = m.help; if (!h) return null; const x = h.k === 'help.test' ? { u: h.u, t: low(t('test.' + h.test)) } : h; return t('helpWith', { h: t(h.k, x) });
  }
  function verdicts() {
    const e = state.exam, x = Object.assign({}, e, { answers: e.result }), marks = E.mark(x);
    const lines = marks.map(m => {
      const no = E.against(x, m), out = m.right ? [t(m.proved ? 'fbProved' : 'fbLucky')] : [t('fbWrong', { b: answerText(e.id, m.id, m.got) }), no ? t('fbRules', { r: no.row + 1, a: t('o.' + no.say) }) : m.proved ? t('fbCheck') : null]; if (!m.proved) out.push(helpText(m));
      const was = hidden(e.id, m.id), ask = askText(e.id, m.id, true); return { title: ask + (/[?؟]$/.test(ask) ? ' ' : ': ') + cap(answerText(e.id, m.id, m.truth)) + (was ? ' (' + low(was) + ')' : ''), out: out.filter(Boolean), eq: equationsOf(e.id, e.h, m.id) };
    });
    const notes = []; e.rows.forEach((r, i) => { if (!r.ok) notes.push(r.say === 'mass' ? t('fbMass', { r: i + 1, a: grams(r.v), b: grams(r.truth) }) : t('fbRow', { r: i + 1, a: say(r), b: t('o.' + r.truth) })); });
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
      results: marks.map(m => { const was = hidden(e.id, m.id); return [[askText(e.id, m.id, true), cap(answerText(e.id, m.id, m.got))], [t('fbTrue'), cap(answerText(e.id, m.id, m.truth)) + (was ? ' (' + low(was) + ')' : '')]]; })
    };
  }
  function labSheet() {
    const e = state.exam, v = verdicts(), out = [t('p.' + e.id), t('aim.' + e.id), '']; e.rows.forEach((x, i) => out.push([i + 1, didText(e.id, x.w), say(x)].join('\t')));
    out.push(''); v.lines.forEach(x => out.push(x.title, ...x.out.map(o => '  ' + o), ...x.eq.map(q => '  ' + q))); out.push('', ...v.notes.map(n => '- ' + n)); return out.join('\n');
  }
  function setMode(mode, practical) {
    const c = cur(); if (c && c.phase === 'running') { c.phase = 'done'; c.q = 1; }
    if (mode === 'exam' && (!state.exam || practical)) newExam(practical || 'acid');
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
    name: 'organic', v: 1, link: wanted, explore: !!link && link[1] === 'try', pack: () => state.exam && { exam: still(state.exam) },
    open(work, on) { if (!P[work.exam.id]) throw new Error('unknown practical'); state.exam = work.exam; if (on) setMode('exam'); else renderExam(); },
    again() { newExam(state.exam.id); everything(); toast(t('toastNew')); }
  });
  if (wanted && !opened) setMode('exam', wanted);

  // ---------- Discover: puzzles for ages 9 to 14, on the same bench ----------
  const lay = (kind, x, secret) => { const f = fresh(kind); Object.assign(f.w[kind], x); f.secret = secret || ''; state.free = f; everything(); }, done = () => state.free.phase === 'done', saw = k => done() && K.truths(bench()).has(k);
  const goal = (no, still, k) => () => (!done() ? no : saw(k) ? null : still);
  const PUZZLES = [
    { id: 'vinegar', mix: ['ethanoicAcid', 'water', 'ethanol'], hide: '.row-sample, .row-test, #panelParts', set: (sample, u) => lay('acid', { sample, test: 'bicarb' }, u), tested: done },
    { id: 'mirror', hide: '.row-test', set: () => lay('groups', { sample: 'ethanol', test: 'tollens' }), check: goal('d.mirror.no', 'd.mirror.still', 'mirror') },
    { id: 'sweet', hide: '.row-sample', set: () => lay('food', { sample: 'sucrose', test: 'fehling' }), check: goal('d.sweet.no', 'd.sweet.still', 'solid.red') },
    { id: 'foam', hide: '.row-look', set: () => lay('soap', { with: 'water', min: 5, look: 'shake' }), check: goal('d.foam.no', 'd.foam.still', 'lather.much') },
    { id: 'bright', hide: '.row-look, .row-naph', set: () => lay('dye', { temp: 30, naph: 'naoh', look: 'see' }), check: goal('d.bright.no', 'd.bright.still', 'dye.much') }
  ];
  window.OfflineDiscover.start({
    name: 'organic', t, safe: true, puzzles: PUZZLES, hide: '#kindBox, #real, #hint', explore: () => { if (exam()) setMode('explore'); }, open: s => { state.free = s; everything(); }, pack: () => still(state.free)
  });
  window.organic = { state, K, E, go };   // for the browser checks
})();
