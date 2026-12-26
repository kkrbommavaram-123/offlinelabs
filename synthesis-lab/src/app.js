/* Making organic compounds: the choices under the bench, the notebook, Practical Mode and the puzzles.
   Science comes from SynthesisKernel, hidden values and marking from SynthesisPracticals, pictures from SynthesisDraw.
   All text comes from the JSON block with id "i18n". */
(function () {
  const K = window.SynthesisKernel, E = window.SynthesisPracticals, D = window.SynthesisDraw, P = E.PRACTICALS, I18N = window.OfflineI18n;
  const STR = window.OfflinePack.unpack(JSON.parse(document.getElementById('i18n').textContent));
  const dom = {};
  document.querySelectorAll('[id]').forEach(e => { dom[e.id] = e; });
  /* What stands on a bench: kind; w: the choices, for each kind; q: how far the test has gone, 0 to 1; phase: ready, running or done.
     secret: in a puzzle, the letter of a sample that must not be named. In Practical Mode the exam holds w, q and phase itself. */
  const WS = {
    dba: { step: 'mix', ratio: 'two', sample: 'pure' }, pair: { step: 'test', sub: 'propanone', ald: 'benzal', ket: 'propanone' },
    amide: { step: 'pour', agent: 'anhydride', zinc: 'with', second: 7 }, iodoform: { step: 'test', liquid: 'propanone', amount: 'enough' },
    nitro: { step: 'nitrate', start: 'anilide', powder: 'crystals' }, yellow: { step: 'couple', medium: 'ethanoate', stage: 'warmed' }
  };
  // Explore Mode: what a practical hides is fixed here
  const FREE = { dba: { m: 1.5, y: 75 }, pair: { X: 'benzal', Y: 'propanone' }, amide: { size: 2, y: 70 }, iodoform: { alcohol: 'P', ketone: 'R', m: 8, y: 70 }, nitro: { para: 'A', m: 4, y: 65 }, yellow: { m: 3, y: 55 } };
  const fresh = kind => ({ kind, w: JSON.parse(JSON.stringify(WS)), q: 0, phase: 'ready', secret: '' });
  const state = { lang: I18N.saved(STR), mode: 'explore', free: fresh('dba'), exam: null };
  const exam = () => state.mode === 'exam', prac = () => P[state.exam.id], cur = () => (exam() ? state.exam : state.free), kind = () => (exam() ? prac().kind : state.free.kind), w = () => (exam() ? state.exam.w : state.free.w[state.free.kind]);
  const open = () => !exam() || state.exam.step === 2;   // the bench can be used

  // ---------- text ----------
  const PART = /[A-Z][A-Za-z₀-₉()\[\]]*[₀-₉²³⁺⁻](?:[A-Za-z₀-₉()\[\]·²³⁺⁻]*[A-Za-z₀-₉)⁺⁻])?/g;   // a formula inside a sentence keeps its direction in Arabic
  // \u2060: no line break between a dash and its group, as in –NH₂ or p-nitro
  const t = (key, vars) => (rtl() ? I18N.text(STR, state.lang, key, vars).replace(PART, x => '\u2066' + x + '\u2069').replace(/((?:\d+ )?)°\u2066C\u2069/g, '\u2066$1°C\u2069').replace(/–(\u2066[^\u2069]*\u2069+)(–?)/g, '\u2066–$1$2\u2069') : I18N.text(STR, state.lang, key, vars)).replace(/–(?=\u2066*[A-Z])/g, '–\u2060').replace(/(\b[op]-)(?=\S)/g, '$1\u2060').replace(/(\d) (?=(?:°C|g|%|g\/mol)(?![A-Za-z]))/g, '$1\u00a0');
  const showSheet = window.OfflineSheet.start({ t: (key, vars) => t(key, vars), data: () => sheetData() });
  const showTest = window.OfflineTest.start({   // a teacher's test (shared/testmode.js)
    name: 'synthesis', practicals: /*@UNKNOWNS@*/, t: (key, vars) => t(key, vars), exam: () => state.exam, data: () => sheetData(), notes: () => { const v = verdicts(); return v.lines.map(x => x.title + '. ' + x.out.join(' ')).concat(v.notes); },
    make: (id, rnd) => P[id].make(rnd), begin: (id, h) => { newExam(id, h); everything(); }
  });
  function toast(msg) { dom.toast.textContent = msg; dom.toast.classList.add('show'); clearTimeout(toast.timer); toast.timer = setTimeout(() => dom.toast.classList.remove('show'), 3000); }
  function el(tag, props, ...kids) { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k != null)); return e; }
  const rtl = () => I18N.info(state.lang).dir === 'rtl', ltr = x => (rtl() && x ? '\u2066' + x + '\u2069' : x);   // a whole formula, kept left to right inside Arabic
  const show = (e, on) => e.classList.toggle('hidden', !on), list = a => a.join(rtl() ? '، ' : ', '), cap = s => s.charAt(0).toLocaleUpperCase(state.lang) + s.slice(1);
  const low = s => (/^(?:.[A-ZÀ-Þ]|[A-Z][a-z]?[₀-₉²³⁺])/.test(s) ? s : s.replace(/^./, m => m.toLocaleLowerCase(state.lang)));   // inside a sentence

  // ---------- names ----------
  const letter = v => E.LIQUIDS.includes(v) || E.POWDERS.includes(v), amount = (v, unit) => ltr((typeof v === 'number' && unit !== '°C' ? v.toFixed(2) : String(v)) + '\u00a0' + unit);
  // What can be chosen on a bench of Explore Mode. In Practical Mode the practical says it.
  function freeFields(k, x) {
    if (k === 'pair' && x.step === 'melt') return [P.pair.fields({}, x)[0], ['ald', K.ALDS], ['ket', K.KETS]];
    return P[k].fields(FREE[k], x).map(([f, v]) => [f, f === 'liquid' ? K.SHELF : f === 'powder' ? ['crystals', 'left'] : v]);
  }
  const fields = () => (exam() ? prac().fields(state.exam.h, w()) : freeFields(kind(), w())), own = () => Object.fromEntries(fields().map(([f]) => [f, w()[f]]));
  const matter = v => t('s.' + v), grams = v => ltr(Number(v).toFixed(1) + '\u00a0g');
  const holder = v => t(E.POWDERS.includes(v) ? 'ansPowder' : 'ansBottle', { u: v });
  const name = (f, v) => (letter(v) ? holder(v) : f === 'liquid' ? matter(v) : /^(?:sub|ald|ket)$/.test(f) ? matter(v) : f === 'second' ? grams(v) : t(f + '.' + v));
  // The two lines on a chip: a number or a letter, and a name in words
  const chip = (f, v) => (letter(v) ? [v, ''] : f === 'second' ? [name(f, v), ''] : ['', name(f, v)]);
  // What a row of the notebook is about, in words
  const didText = (id, x) => list(P[id].fields(state.exam.h, x).map(([f], i) => { const n = f === 'second' ? t('f.second') + ' ' + name(f, x[f]) : name(f, x[f]); return i ? low(n) : n; }));
  const say = r => (r.say === 'num' ? amount(r.v, r.unit) : t('o.' + r.say));
  // What is known at the start, in numbers and formulas only
  const mol = (sign, m) => sign + ': ' + m + ' g/mol';
  function given(id, h) {
    const m = v => v.toFixed(1) + ' g, ';
    if (id === 'dba') return ['CH₃COCH₃: ' + m(h.m) + K.M.acetone + ' g/mol', mol('C₆H₅CHO', K.M.benzal), mol('(C₆H₅CH=CH)₂CO', K.M.dba)].map(ltr);
    if (id === 'pair') return K.ALDS.map(a => cap(matter(a)) + ': ' + list(K.KETS.map(k => t('withKet', { v: ltr(K.product(a, k) + '\u00a0°C'), s: low(matter(k)) }))));
    if (id === 'amide') return ['C₆H₅NH₂: ' + m(K.firstOf(h)) + K.M.aniline + ' g/mol', mol('(CH₃CO)₂O', K.M.anhydride), mol('C₆H₅NHCOCH₃', K.M.amide), K.EQ.amide].map(ltr);
    if (id === 'nitro') return ['C₆H₅NHCOCH₃: ' + m(h.m) + K.M.amide + ' g/mol', mol('O₂NC₆H₄NHCOCH₃', K.M.nitro), 'p-O₂NC₆H₄NHCOCH₃: ' + K.NITRO.para + ' °C', 'o-O₂NC₆H₄NHCOCH₃: ' + K.NITRO.ortho + ' °C'].map(ltr);
    if (id === 'yellow') return ['C₆H₅NH₂: ' + m(h.m) + K.M.aniline + ' g/mol', mol('C₆H₅N=NC₆H₄NH₂', K.M.dye)].map(ltr).concat([['warmed', 'C₆H₅N=NC₆H₄NH₂'], ['first', 'C₆H₅N=NNHC₆H₅']].map(([k, f]) => matter(k) + ': ' + ltr(f + ', ' + K.STAGES[k] + '\u00a0°C')));
    return ['P, Q: CH₃CH₂CH₂OH, CH₃CH(OH)CH₃', 'R, S: CH₃COCH₂CH₂CH₃, CH₃CH₂COCH₂CH₃', 'I₂: ' + m(h.m) + K.M.iodine + ' g/mol', mol('CHI₃', K.M.iodoform), K.EQ.iodoform].map(ltr);
  }
  const words = () => ({});   // for the sentences of a practical

  // ---------- the bench ----------
  const LENGTH = { dba: 5, pair: 5, amide: 5, iodoform: 5, nitro: 5, yellow: 5 };
  // Everything the picture and the chemistry need to know
  function bench() {
    const c = cur(), k = kind(), x = w(); let s;
    if (exam()) s = prac().bench(state.exam.h, x);
    else s = Object.assign(P[k].bench(FREE[k], x), k === 'pair' ? { ald: x.ald, ket: x.ket } : k === 'iodoform' && x.step === 'test' ? { sub: x.liquid } : {});
    return Object.assign(s, { q: c.q, phase: c.phase, tag: exam() ? (x.step === 'test' && x.liquid) || '' : state.free.secret });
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
  function choose(field, v) {
    const c = cur(), x = w(); if (c.phase === 'running' || x[field] === v) return; x[field] = v; if (exam()) state.exam.obs = '';
    c.q = 0; c.phase = 'ready'; everything();   // another choice: a clean start
  }
  // What can be seen now, in words, and the reason
  const UNIT = { '°C': 'deg', g: 'g' };   // the unit in the name of a text
  function seenNow(s) { if (cur().phase !== 'done') return []; const u = K.unit(s); return u ? [t('num.' + UNIT[u], { v: ltr(K.value(s).toFixed(u === '°C' ? 0 : 2) + '\u00a0' + u) })] : [t('o.' + [...K.truths(s)][0])]; }
  function why(s) {
    if (K.unit(s)) return t(s.step === 'weigh' ? 'why.weigh.' + s.kind : s.kind === 'pair' ? 'why.product' : 'why.' + (s.kind === 'nitro' ? s.powder : s.kind === 'yellow' ? s.stage : s.sample));
    const k = [...K.truths(s)][0]; return t(k === 'solid.pale' && s.step === 'alkali' ? 'why.enough' : 'why.' + k);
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
    dom.btnGo.textContent = t(c.phase === 'done' ? 'btnAgain' : 'go.do'); dom.btnGo.disabled = busy;
    dom.hint.textContent = busy ? t('hintWait') : c.phase === 'done' ? t(exam() ? 'hintWrite' : 'hintDone') : t('hint.start');
    dom.real.textContent = t('real.' + k);
    // Explore Mode says what happened. In Practical Mode the student looks, unless they ask to be told.
    const seen = !exam() || (state.exam.told && !K.unit(s)) ? seenNow(s) : [], eq = !exam() && !told && c.phase === 'done' ? K.equation(s) : null;
    dom.seen.replaceChildren(...(seen.length ? [el('ul', {}, ...seen.map(q => el('li', { textContent: q }))), ...(!exam() && !told ? [eq ? el('span', { className: 'num', textContent: eq }) : null, el('p', { textContent: why(s) })].filter(Boolean) : [])] : []));
    wake();
  }
  function renderEntry() {
    const e = state.exam; show(dom.entry, exam() && e.step === 2); if (!exam()) return; const s = bench(), scales = K.unit(s);
    show(dom.selObs, !scales); show(dom.numObs, scales); show(dom.tellBox, !scales); dom.lblSaw.textContent = t(scales ? 'lblRead.' + UNIT[scales] : 'lblSaw'); dom.lblSaw.htmlFor = scales ? 'numObs' : 'selObs';
    dom.selObs.replaceChildren(new Option(t('pick'), ''), ...prac().says.map(k => new Option(t('o.' + k), k))); if (scales) dom.numObs.value = e.obs; else dom.selObs.value = e.obs;
    dom.doing.textContent = didText(e.id, e.w); dom.chkNames.checked = e.told;
  }
  // A choice that has just appeared, such as "Mass of ethanoic anhydride" after "Weigh the dry crystals", starts with its first value. Without a value the row would prove nothing.
  function fill() { if (exam()) { const x = w(); fields().forEach(([f, v]) => { if (!v.includes(x[f])) x[f] = v[0]; }); } }
  function everything() { fill(); renderBench(); renderEntry(); renderExam(); }
  function applyLanguage() { I18N.apply(STR, state.lang); document.title = I18N.plain(STR, state.lang, 'appTitle'); everything(); }

  // ---------- Practical Mode ----------
  function newExam(id, given) {
    const h = given || P[id].make(Math.random), first = {}; P[id].fields(h, first).forEach(([f, v]) => { first[f] = v[0]; });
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
    if (e.phase === 'running') { toast(t('toastWait')); return; } if (e.phase === 'ready') { toast(t('toastDo')); return; } if (scales ? !(k >= 0) : !k) { toast(t(scales ? 'toastNumber' : 'toastSee')); return; }
    if (e.rows.some(r => E.same(r.w, own()) && (scales ? r.v === k : r.say === k))) { toast(t('toastSame')); return; }
    e.rows.push(E.row(e.id, e.h, e.w, k)); e.obs = ''; e.result = null; setLimit(); everything(); toast(t('toastRow', { n: e.rows.length }));
  }
  function undo() { const e = state.exam; e.rows.pop(); e.result = null; setLimit(); everything(); }
  function submit() {
    const e = state.exam, ask = prac().ask(e.h); if (ask.some(([q, values]) => !values && !(E.number(e.answers[q]) >= 0))) { toast(t('toastNumber')); return; }
    if (ask.some(([q]) => !e.answers[q])) { toast(t('toastAnswers')); return; } e.result = Object.assign({}, e.answers); renderExam();
  }

  // The questions at the end, their answers, and what was hidden, in words
  const AMOUNT = { need: 'g', mp: '°C', yield: '%' };
  const askText = (id, q, short) => (K.TESTS.includes(q) ? (short ? matter(q) : t('ask.pair.sub', { s: low(matter(q)) })) : short && AMOUNT[q] ? t('ans.' + q) : t('ask.' + id + '.' + q));
  function answerText(id, q, v) {
    if (AMOUNT[q]) { const u = AMOUNT[q]; return ltr((typeof v === 'number' ? v.toFixed(u === 'g' ? 2 : 0) : String(E.number(v))) + '\u00a0' + u); }
    if (id === 'pair') return q === 'X' || q === 'Y' ? matter(v) : t('has.' + v); if (letter(v)) return holder(v); if (q === 'start' || q === 'medium' || q === 'stage') return t(q + '.' + v);
    return q === 'second' ? grams(v) : t(q + '.' + v);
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
    dom.aim.textContent = t('aim.' + e.id, words(e.h)); dom.predText.textContent = t('q.' + e.id); [0, 1, 2].forEach(i => { dom['pred' + i].textContent = t('q.' + e.id + '.' + i); });
    document.querySelectorAll('#predQ input, #btnLock').forEach(x => { x.disabled = !!e.pred; });

    // 2 Set up
    dom.cfgText.textContent = t('cfg.' + e.id); document.querySelectorAll('#cfgQ input').forEach((x, i) => { dom['cfg' + i].textContent = t('cfg.' + e.id + '.' + i); x.checked = e.setup === i; x.disabled = e.passed; });
    dom.checkMsg.textContent = e.checked && e.checked !== 'ok' ? t(e.checked) : '';

    // 3 Test
    dom.measText.textContent = t('meas.' + e.id, words(e.h)); const facts = given(e.id, e.h); show(dom.facts, step >= 2 && facts.length > 0); dom.facts.replaceChildren(...facts.map(x => el('span', { textContent: x })));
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
  function equationsOf(id, h, q) {   // the sums, with the numbers of this practical
    const M = K.M, g = E.weighed, F = E.full(id, h), pc = () => `${g(id, h).toFixed(2)} g ÷ ${F.toFixed(2)} g × 100 = ${(g(id, h) / F * 100).toFixed(0)} %`;
    if (id === 'dba') return q === 'ratio' ? [K.EQ.dba] : q === 'need' ? [`2 × ${h.m.toFixed(1)} g ÷ ${M.acetone} g/mol × ${M.benzal} g/mol = ${K.needBenzal(h.m).toFixed(2)} g`] : q === 'yield' ? [`${h.m.toFixed(1)} g ÷ ${M.acetone} g/mol × ${M.dba} g/mol = ${F.toFixed(2)} g`, pc()] : [];
    if (id === 'pair') return [{ propanone: K.EQ.dba, acetophenone: K.EQ.chalcone, benzophenone: 'C₆H₅COC₆H₅', dimethyl: '(CH₃)₃CCHO', X: '', Y: '' }[q]].filter(Boolean);
    if (id === 'amide') { const a = `${K.firstOf(h).toFixed(1)} g ÷ ${M.aniline} g/mol × `; return q === 'second' ? [a + `${M.anhydride} g/mol = ${(K.firstOf(h) / M.aniline * M.anhydride).toFixed(2)} g`] : q === 'yield' ? [a + `${M.amide} g/mol = ${F.toFixed(2)} g`, pc()] : q === 'agent' ? [K.EQ.amide] : []; }
    if (id === 'nitro' || id === 'yellow') return q === 'yield' ? [`${h.m.toFixed(1)} g ÷ ${id === 'nitro' ? M.amide : M.aniline} g/mol × ${id === 'nitro' ? M.nitro : M.dye} g/mol = ${F.toFixed(2)} g`, pc()] : q === 'start' ? [K.EQ.nitro] : q === 'medium' ? [K.EQ.diazo, K.EQ.couple] : q === 'stage' ? [K.EQ.turn] : [];
    return q === 'alcohol' ? [K.EQ.propan2] : q === 'ketone' ? [K.EQ.pentan2] : q === 'yield' ? [`${h.m.toFixed(1)} g ÷ (3 × ${M.iodine} g/mol) × ${M.iodoform} g/mol = ${F.toFixed(2)} g`, pc()] : [];
  }
  function helpText(m) {
    const h = m.help; if (!h) return null; const x = {}; for (const k of ['a', 'b']) if (h[k] != null) x[k] = grams(h[k]);
    if (h.s) x.s = low(matter(h.s)); return t('helpWith', { h: t(h.k, x) });
  }
  function verdicts() {
    const e = state.exam, x = Object.assign({}, e, { answers: e.result }), marks = E.mark(x);
    const lines = marks.map(m => {
      const out = m.right ? [t(m.proved ? 'fbProved' : 'fbLucky')] : [t('fbWrong', { b: answerText(e.id, m.id, m.got) }), m.proved ? t('fbCheck') : null]; if (!m.proved) out.push(helpText(m));
      const ask = askText(e.id, m.id, true); return { title: ask + (/[?؟]$/.test(ask) ? ' ' : ': ') + cap(answerText(e.id, m.id, m.truth)), out: out.filter(Boolean), eq: equationsOf(e.id, e.h, m.id) };
    });
    const notes = []; e.rows.forEach((r, i) => { if (!r.ok) notes.push(r.say === 'num' ? t('fbRead', { r: i + 1, a: say(r), b: amount(r.truth, r.unit) }) : t('fbRow', { r: i + 1, a: say(r), b: t('o.' + r.truth) })); });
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
      id: e.id, title: t('p.' + e.id), aim: t('aim.' + e.id, words(e.h)), graphs: [], tables: [{ heads: ['#', t('colDid'), t('colSaw')], rows: e.rows.map((r, i) => [i + 1, didText(e.id, r.w), say(r)]) }],
      calc: [...new Set(marks.flatMap(m => equationsOf(e.id, e.h, m.id)).map(ltr))],
      results: marks.map(m => [[askText(e.id, m.id, true), cap(answerText(e.id, m.id, m.got))], [t('fbTrue'), cap(answerText(e.id, m.id, m.truth))]])
    };
  }
  function labSheet() {
    const e = state.exam, v = verdicts(), out = [t('p.' + e.id), t('aim.' + e.id, words(e.h)), ...given(e.id, e.h), '']; e.rows.forEach((x, i) => out.push([i + 1, didText(e.id, x.w), say(x)].join('\t')));
    out.push(''); v.lines.forEach(x => out.push(x.title, ...x.out.map(o => '  ' + o), ...x.eq.map(q => '  ' + q))); out.push('', ...v.notes.map(n => '- ' + n)); return out.join('\n');
  }
  function setMode(mode, practical) {
    const c = cur(); if (c && c.phase === 'running') { c.phase = 'done'; c.q = 1; }
    if (mode === 'exam' && (!state.exam || practical)) newExam(practical || 'dba');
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
    name: 'synthesis', v: 1, link: wanted, explore: !!link && link[1] === 'try', pack: () => state.exam && { exam: still(state.exam) },
    open(work, on) { if (!P[work.exam.id]) throw new Error('unknown practical'); state.exam = work.exam; if (on) setMode('exam'); else renderExam(); },
    again() { newExam(state.exam.id); everything(); toast(t('toastNew')); }
  });
  if (wanted && !opened) setMode('exam', wanted);

  // ---------- Discover: puzzles for ages 9 to 14, on the same bench ----------
  const lay = (kind, x, secret) => { const f = fresh(kind); Object.assign(f.w[kind], x); f.secret = secret || ''; state.free = f; everything(); }, done = () => state.free.phase === 'done', saw = k => done() && K.truths(bench()).has(k);
  const goal = (no, still, ok) => () => (!done() ? no : ok() ? null : still);
  const PUZZLES = [
    { id: 'gold', hide: '.row-step', set: () => lay('dba', { step: 'mix', ratio: 'aldehyde' }), check: goal('d.gold.no', 'd.gold.still', () => saw('crystals')) },
    { id: 'white', hide: '.row-step', set: () => lay('amide', { step: 'colour', zinc: 'without' }), check: goal('d.white.no', 'd.white.still', () => saw('white.crystals')) },
    { id: 'fade', hide: '.row-step', set: () => lay('iodoform', { step: 'alkali', amount: 'few' }), check: goal('d.fade.no', 'd.fade.still', () => saw('solid.pale')) },
    { id: 'bottle', mix: ['ethanol', 'methanol', 'propan1'], hide: '#live, #panelParts', set: (liquid, u) => lay('iodoform', { step: 'test', liquid }, u), tested: done }
  ];
  window.OfflineDiscover.start({
    name: 'synthesis', t, safe: true, puzzles: PUZZLES, hide: '#kindBox, #real, #hint', explore: () => { if (exam()) setMode('explore'); }, open: s => { state.free = s; everything(); }, pack: () => still(state.free)
  });
  window.synthesis = { state, K, E, go };   // for the browser checks
})();
