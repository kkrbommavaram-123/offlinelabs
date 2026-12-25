/* Metals and reactions: the choices under the bench, the notebook, Practical Mode and the puzzles.
   Chemistry comes from MetalKernel, hidden values and marking from MetalPracticals, pictures from MetalDraw.
   All text comes from the JSON block with id "i18n". */
(function () {
  const K = window.MetalKernel, E = window.MetalPracticals, D = window.MetalDraw, P = E.PRACTICALS, I18N = window.OfflineI18n;
  const STR = window.OfflinePack.unpack(JSON.parse(document.getElementById('i18n').textContent));
  const dom = {};
  document.querySelectorAll('[id]').forEach(e => { dom[e.id] = e; });
  /* What stands on a bench: kind; w: the choices, for each kind; q: how far the reaction has gone, 0 to 1; phase: ready, running or done.
     secret: in a puzzle, the letter of a sample that must not be named. In Practical Mode the exam holds w, q and phase itself. */
  const WS = { strip: { metal: 'Zn', salt: 'Cu', rubbed: 'yes' }, water: { metal: 'Ca', by: 'cold' }, solid: { solid: 'CuCO3', acid: 'h2so4', tool: 'limewater' }, pair: { bottle: 'naoh', test: 'zinc', tool: 'litSplint' }, ph: { sample: 'lemon', ind: 'universal' }, rust: { nail: 'wet' }, heat: { stuff: 'vitriol', check: 'hot' }, type: { r: 'nails' }, halo: { salt: 'I', water: 'Cl', hexane: 'yes' } };
  const fresh = kind => ({ kind, w: JSON.parse(JSON.stringify(WS)), q: 0, phase: 'ready', secret: '' });
  const state = { lang: I18N.saved(STR), mode: 'explore', free: fresh('strip'), exam: null };
  const exam = () => state.mode === 'exam', prac = () => P[state.exam.id], cur = () => (exam() ? state.exam : state.free), kind = () => (exam() ? prac().kind : state.free.kind), w = () => (exam() ? state.exam.w : state.free.w[state.free.kind]);
  const open = () => !exam() || state.exam.step === 2;   // the bench can be used

  // ---------- text ----------
  const t = (key, vars) => I18N.text(STR, state.lang, key, vars).replace(/(\d) (?=(?:min|cm³|cm|g)(?![A-Za-z]))/g, '$1\u00a0');
  const showSheet = window.OfflineSheet.start({ t: (key, vars) => t(key, vars), data: () => sheetData() });
  const showTest = window.OfflineTest.start({   // a teacher's test (shared/testmode.js)
    name: 'metals', practicals: /*@UNKNOWNS@*/, t: (key, vars) => t(key, vars), exam: () => state.exam, data: () => sheetData(), notes: () => { const v = verdicts(); return v.lines.map(x => x.title + '. ' + x.out.join(' ')).concat(v.notes); },
    make: (id, rnd) => P[id].make(rnd), begin: (id, h) => { newExam(id, h); everything(); }
  });
  function toast(msg) { dom.toast.textContent = msg; dom.toast.classList.add('show'); clearTimeout(toast.timer); toast.timer = setTimeout(() => dom.toast.classList.remove('show'), 3000); }
  function el(tag, props, ...kids) { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k != null)); return e; }
  const rtl = () => I18N.info(state.lang).dir === 'rtl', ltr = x => (rtl() && x ? '\u2066' + x + '\u2069' : x);   // a whole formula, kept left to right inside Arabic
  // {a} stands at the start of a sentence in some languages and after "Reactivity:" in others
  const say2 = (key, a, b) => { const s = t(key, { a: '\u0001', b: '\u0002' }); return s.replace(/\u0001/g, (_, i) => (i ? low(a) : a)).replace(/\u0002/g, (_, i) => (i ? low(b) : b)); };
  const show = (e, on) => e.classList.toggle('hidden', !on), list = a => a.join(rtl() ? '، ' : ', '), cap = s => s.charAt(0).toLocaleUpperCase(state.lang) + s.slice(1), low = s => s.charAt(0).toLocaleLowerCase(state.lang) + s.slice(1);   // a name inside a sentence

  // ---------- names ----------
  const SALT = { Mg: 'MgSO₄', Al: 'Al₂(SO₄)₃', Zn: 'ZnSO₄', Fe: 'FeSO₄', Cu: 'CuSO₄', Ag: 'AgNO₃', H: 'HCl' }, HAL = { Cl: 'Cl₂', Br: 'Br₂', I: 'I₂' }, ACID = { h2so4: 'H₂SO₄', hcl: 'HCl' }, BOTTLE = { hcl: ['HCl', 'acid.hcl'], naoh: ['NaOH', 'sm.naoh'], nacl: ['NaCl', 'b.nacl'] }, TEST = { litmusRed: ['', 'ind.litmusRed'], litmusBlue: ['', 'ind.litmusBlue'], zinc: ['Zn', 'test.zinc'], carbonate: ['Na₂CO₃', 'x.Na2CO3'] };
  const REACTANTS = { lime: ['', 'CaO + H₂O'], ferrous: ['', 'FeSO₄'], nails: ['CuSO₄', 'Fe + CuSO₄'], barium: ['Na₂SO₄', '+ BaCl₂'] };
  const letter = v => /^[A-DP-R]$/.test(v), METALS = K.ORDER.filter(m => m !== 'H');
  // What the student chooses on each bench of Explore Mode. In Practical Mode the practical says so itself.
  const FIELDS = {
    strip: [['metal', K.STRIPS], ['salt', [...K.STRIPS, 'H']], ['rubbed', ['yes', 'no']]], water: [['metal', Object.keys(K.WATER)], ['by', ['cold', 'steam']]], solid: [['solid', Object.keys(K.SOLIDS)], ['acid', ['h2so4', 'hcl']], ['tool', K.TOOLS]], pair: [['bottle', K.BOTTLES], ['test', K.TESTS], ['tool', K.TOOLS]],
    ph: [['sample', Object.keys(K.SAMPLES)], ['ind', Object.keys(K.INDICATORS)]], rust: [['nail', K.NAILS]], heat: [['stuff', Object.keys(K.STUFF)], ['check', K.CHECKS]], type: [['r', Object.keys(K.REACTIONS)]], halo: [['salt', K.HALOGENS], ['water', K.HALOGENS], ['hexane', ['no', 'yes']]]
  };
  const paper = () => kind() === 'pair' && K.paper(w());   // litmus paper: there is no gas to test
  const fields = () => (exam() ? prac().fields(state.exam.h, w()) : FIELDS[kind()].filter(([f]) => f !== 'tool' || !paper()));
  /* The two lines on a chip: a formula or a letter, and a name in words */
  function chip(field, v) {
    if (exam() && letter(v) && !(kind() === 'halo' && field === 'water') && !(field === 'nail')) return kind() === 'type' ? [v, t('r.' + state.exam.h[v])] : field === 'stuff' ? [v, t('u.' + state.exam.h[v])] : [v, ''];
    return {
      metal: () => [v, t('m.' + v)], salt: () => (kind() === 'halo' ? ['K' + v, t('k.' + v)] : [v === 'H' ? 'HCl' : SALT[v], t(v === 'H' ? 'acid.hcl' : 's.' + v)]), rubbed: () => ['', t('rubbed.' + v)], by: () => ['', t('by.' + v)],
      bottle: () => [BOTTLE[v][0], t(BOTTLE[v][1])], test: () => [TEST[v][0], t(TEST[v][1])], solid: () => [K.pretty(v), t('x.' + v)], acid: () => [ACID[v], t('acid.' + v)], tool: () => ['', t('tool.' + v)], sample: () => ['', t('sm.' + v)], ind: () => ['', t('ind.' + v)], nail: () => [String(K.NAILS.indexOf(v) + 1), t('nail.' + v)],
      stuff: () => ['', t('u.' + v)], check: () => ['', t('check.' + v)], r: () => ['', t('r.' + v)], water: () => [HAL[v], t('hw.' + v)], hexane: () => ['', t('hexane.' + v)]
    }[field]();
  }
  // What a row of the notebook is about, in words
  function didText(id, x) {
    if (id === 'order') return x.salt === 'H' ? t('did.acid', { a: x.metal }) : t('did.strip', { a: x.metal, b: x.salt });
    if (id === 'acid') return list([t('ansSolid', { u: x.solid }), low(t('acid.h2so4'))].concat(x.tool === 'none' ? [] : low(t('tool.' + x.tool))));
    if (id === 'bases') return list([t('ansBottle', { u: x.bottle }), low(t(TEST[x.test][1]))].concat(K.paper(x) || x.tool === 'none' ? [] : low(t('tool.' + x.tool))));
    if (id === 'ph') return t('ansSample', { u: x.sample }); if (id === 'rust') return (K.NAILS.indexOf(x.nail) + 1) + ': ' + t('nail.' + x.nail); if (id === 'heating') return x.stuff + ': ' + list([t('u.' + state.exam.h[x.stuff]), low(t('check.' + x.check))]); if (id === 'types') return x.r + ': ' + t('r.' + state.exam.h[x.r]);
    return list([t('ansBottle', { u: x.salt }), low(t('hw.' + x.water))].concat(x.hexane === 'yes' ? t('hexane.yes') : []));
  }
  const say = k => (k.startsWith('ph.') ? ltr('pH\u00a0' + k.slice(3)) : t('o.' + k));

  // ---------- the bench ----------
  const BENCH = { strip: { go: 'dip', len: 5, min: s => (s.salt === 'H' ? 5 : 30) }, water: { go: 'start', len: 5 }, solid: { go: 'acid', len: 5, min: () => 5 }, pair: { go: 'start', len: 5, min: () => 5 }, ph: { go: 'drop', len: 1.8 }, rust: { go: 'week', len: 5 }, heat: { go: 'heat', len: 6 }, type: { go: 'start', len: 6 }, halo: { go: 'mix', len: 3.5 } };
  const how = () => (paper() ? BENCH.ph : BENCH[kind()]);
  // Everything the picture and the chemistry need to know
  function bench() {
    const c = cur(), k = kind(), x = w(), s = exam() ? prac().bench(state.exam.h, x) : Object.assign({ kind: k }, x, x.rubbed ? { rubbed: x.rubbed === 'yes' } : {}, x.hexane ? { hexane: x.hexane === 'yes' } : {});
    Object.assign(s, { q: c.q, phase: c.phase });
    const on = c.phase !== 'ready', hide = exam() || state.free.secret, name = { strip: () => (exam() ? x.metal : s.metal), solid: () => (exam() ? x.solid : hide || K.pretty(s.solid)), ph: () => (exam() ? x.sample : hide || ''), pair: () => (exam() ? x.bottle : BOTTLE[s.bottle][0]), halo: () => (exam() ? x.salt : 'K' + s.salt) }[k];
    const liquid = exam() && letter(x.salt) ? x.salt + ' (aq)' : SALT[s.salt];
    s.tags = { strip: () => [liquid, on ? name() + ' + ' + liquid : liquid], solid: () => [name() + (on ? ' + ' + ACID[s.acid] : '')], ph: () => [name()], pair: () => [paper() ? name() : TEST[s.test][0] + (on ? ' + ' + name() : '')], halo: () => [name(), on ? name() + ' + ' + HAL[s.water] : name()], water: () => [s.metal], type: () => REACTANTS[s.r].map((v, i) => (on || i === 0 || !/nails|barium/.test(s.r) ? v : s.r === 'nails' ? 'CuSO₄' : 'BaCl₂')), rust: () => [], heat: () => [exam() ? x.stuff : ''] }[k]();
    return s;
  }
  const barred = () => kind() === 'water' && K.water(bench()).never;   // potassium, sodium and calcium are never put into steam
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
    if (c.phase === 'running') { c.q = Math.min(1, c.q + dt / (calm ? 0.4 : how().len)); if (c.q >= 1) { c.phase = 'done'; renderBench(); } }
    if (roomFor !== scene) { roomFor = scene; D.room(bg, scene); }
    ctx.clearRect(0, 0, scene.w, scene.h); const s = bench(); D.bench(ctx, scene, s, calm ? 1 : clock);
    const min = how().min; if (min && c.phase !== 'ready') D.pill(ctx, scene.mid, scene.desk + 37, Math.round(min(s) * c.q) + ' min');
    if (c.phase === 'running' || (!calm && c.phase === 'done' && !document.hidden && /strip|water|solid|pair|heat|type/.test(kind()))) requestAnimationFrame(tick); else asked = false;   // bubbles and flames keep moving
  }
  function go() { const c = cur(); if (c.phase === 'running' || barred()) return; c.q = 0; c.phase = 'running'; if (exam()) state.exam.obs = ''; everything(); if (dom.bench.getBoundingClientRect().top < 0) window.scrollTo({ top: Math.max(0, dom.bench.getBoundingClientRect().top + window.scrollY - 60), behavior: calm ? 'auto' : 'smooth' }); }   // on a phone the bench may be out of sight
  function choose(field, v) {   // another choice: a clean start. Six nails stand side by side, so there the week stays over.
    const c = cur(), x = w(); if (c.phase === 'running' || x[field] === v) return; x[field] = v; if (exam()) state.exam.obs = '';
    if (field !== 'nail') { c.q = 0; c.phase = 'ready'; } everything();
  }
  // What can be seen now, as keys, and the reason in words
  const shown = () => { const l = cur().phase === 'done' ? [...K.truths(bench())] : []; return l.length > 1 ? l.filter(k => k !== 'none') : l; };
  function why(s) {
    const m = v => t('m.' + v);
    if (s.kind === 'strip') { const r = K.strip(s); return s.metal === 'Al' && !s.rubbed && K.above('Al', s.salt) ? t('why.skin') : r.odd ? t('why.odd') : s.metal === s.salt ? t('why.same') : s.salt === 'H' ? say2(r.on ? 'why.acidOn' : 'why.acidOff', m(s.metal), '') : say2(r.on ? 'why.on' : 'why.off', m(s.metal), m(s.salt)); }
    if (s.kind === 'water') { const r = K.water(s); return t('w.' + r.id); }
    if (s.kind === 'solid') return s.solid === 'Cu' ? say2('why.acidOff', m('Cu'), '') : t('rule.' + K.solid(s).sort);
    if (s.kind === 'pair') return t(s.bottle === 'nacl' ? 'why.saltwater' : K.paper(s) ? 'slip.litmus' : s.bottle === 'hcl' ? 'rule.' + K.pair(s).sort : s.test === 'zinc' ? 'why.zincate' : 'why.noGas');
    if (s.kind === 'ph') { const p = K.SAMPLES[s.sample]; return ltr('pH\u00a0' + p) + ': ' + low(t('n.' + K.nature(p))); }
    if (s.kind === 'heat') return t('why.' + s.stuff); if (s.kind === 'rust') return t('why.' + s.nail); if (s.kind === 'type') return t('ty.' + K.REACTIONS[s.r].type) + '. ' + t('tyWhy.' + K.REACTIONS[s.r].type);
    const r = K.halo(s); return (s.water === s.salt ? t('why.halSame') : say2(r.on ? 'why.halOn' : 'why.halOff', t('h.' + s.water), t('h.' + s.salt))) + (r.on || s.water === 'Cl' ? '' : ' ' + t('why.halOwn'));
  }

  // ---------- panels ----------
  function chips(label, values, now, f, name) {
    const box = el('div', { className: 'chips' + (values.every(letter) && !name(values[0])[1] ? ' short' : values.some(v => name(v)[0]) ? '' : ' words') }, ...values.map(v => { const [big, small] = name(v), b = el('button', { className: 'chip', onclick: () => f(v) }, big ? el('b', { textContent: big }) : null, small || null); b.type = 'button'; b.setAttribute('aria-pressed', v === now); return b; }));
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
    dom.selKind.replaceChildren(...Object.keys(FIELDS).map(v => new Option(t('kind.' + v), v))); dom.selKind.value = state.free.kind;
    const label = f => (k === 'halo' && f === 'salt' ? 'halide' : k === 'halo' && f === 'water' ? 'halogen' : f);
    const held = [...dom.live.querySelectorAll('button')].indexOf(document.activeElement);   // for students who use the keyboard
    dom.live.replaceChildren(...fields().map(([f, v]) => chips(label(f), v, x[f], q => choose(f, q), q => chip(f, q))));
    dom.live.querySelectorAll('button').forEach((b, i) => { b.disabled = busy; if (i === held) b.focus({ preventScroll: true }); });
    dom.btnGo.textContent = t(c.phase === 'done' && k !== 'rust' ? 'btnAgain' : 'go.' + how().go); dom.btnGo.disabled = busy || barred();
    dom.hint.textContent = barred() ? t('never', { m: low(t('m.' + s.metal)) }) : busy ? t('hintWait') : c.phase === 'done' ? t(exam() ? 'hintWrite' : 'hintDone') : t('hint.' + k);
    dom.real.textContent = t('real.' + k);
    // Explore Mode says what happened. In Practical Mode the student looks, unless they ask to be told.
    const seen = !exam() || state.exam.told ? shown() : [], eq = !exam() && !told && c.phase === 'done' ? K.equation(s) : null;
    dom.seen.replaceChildren(...(seen.length ? [el('ul', {}, ...(k === 'ph' ? [t('o.paper', { c: t('c.' + K.NAMES[Math.round(K.SAMPLES[s.sample]) - 1]) })].filter(() => s.ind === 'universal') : k === 'water' ? [] : seen.map(say)).map(q => el('li', { textContent: q }))), ...(!exam() && !told ? [eq ? el('span', { className: 'num', textContent: eq }) : null, el('p', { textContent: why(s) })].filter(Boolean) : [])] : []));
    wake();
  }
  function renderEntry() {
    const e = state.exam; show(dom.entry, exam() && e.step === 2); if (!exam()) return;
    dom.selObs.replaceChildren(new Option(t('pick'), ''), ...(/^(ph|rust|heating)$/.test(e.id) ? [] : [new Option(say('none'), 'none')]), ...prac().says.map(k => new Option(say(k), k))); dom.selObs.value = e.obs;
    dom.doing.textContent = didText(e.id, e.w); dom.chkNames.checked = e.told;
  }
  function everything() { renderBench(); renderEntry(); renderExam(); }
  function applyLanguage() { I18N.apply(STR, state.lang); document.title = I18N.plain(STR, state.lang, 'appTitle'); everything(); }

  // ---------- Practical Mode ----------
  function newExam(id, given) {
    const h = given || P[id].make(Math.random), first = Object.fromEntries(P[id].fields(h).map(([f, v]) => [f, v[f === 'salt' && id === 'order' ? 1 : 0]]));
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
    const e = state.exam, k = dom.selObs.value;
    if (e.phase === 'running') { toast(t('toastWait')); return; } if (e.phase === 'ready') { toast(t('toastDo')); return; } if (!k) { toast(t('toastSee')); return; }
    const row = E.row(e.id, e.h, e.w, k); if (e.rows.some(r => E.same(r.w, row.w) && r.say === k)) { toast(t('toastSame')); return; }
    e.rows.push(row); e.obs = ''; e.result = null; setLimit(); everything(); toast(t('toastRow', { n: e.rows.length }));
  }
  function undo() { const e = state.exam; e.rows.pop(); e.result = null; setLimit(); everything(); }
  function submit() { const e = state.exam; if (prac().ask(e.h).some(([q]) => !e.answers[q])) { toast(t('toastAnswers')); return; } e.result = Object.assign({}, e.answers); renderExam(); }

  // The questions at the end, their answers, and what was hidden, in words
  const ASK = { order: q => t('rank.' + q), acid: u => t('ansSolid', { u }), bases: q => (letter(q) ? t('ansBottle', { u: q }) : t('ask.' + q)), ph: q => (q === 'low' ? t('ask.low') : t('ansSample', { u: q })), rust: q => t('ask.' + q), types: u => t('ansReaction', { u }), heating: q => (letter(q) ? q + ': ' + t('u.' + state.exam.h[q]) : t('ask.new')), halogen: u => t('ansBottle', { u }) };
  const ANSWER = { order: v => t('ansMetal', { u: v }), acid: v => t('sort.' + v), bases: v => t(BOTTLE[v] ? BOTTLE[v][1] : 'a.' + v), ph: v => (letter(v) ? t('ansSample', { u: v }) : t('n.' + v)), rust: v => t('a.' + v), types: v => t('ty.' + v), heating: v => t((K.WAYS.includes(v) ? 'way.' : 'a.') + v), halogen: v => t('k.' + v) };
  const HIDDEN = { order: (q, v) => v && t('m.' + state.exam.h[v]), acid: q => t('x.' + state.exam.h[q]), ph: (q, v) => t('sm.' + state.exam.h[q === 'low' ? v : q]) + ', ' + ltr('pH\u00a0' + K.SAMPLES[state.exam.h[q === 'low' ? v : q]]), types: q => t('r.' + state.exam.h[q]) };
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
    dom.examBody.replaceChildren(...(e.rows.length ? e.rows.map((x, i) => el('tr', {}, ...[String(i + 1), didText(e.id, x.w), say(x.say)].map(y => el('td', { textContent: y })))) : [el('tr', {}, el('td', { colSpan: 3, textContent: t('noRows') }))]));
    dom.btnUndo.disabled = !e.rows.length; dom.btnToCalc.disabled = !enough(); dom.needNote.textContent = enough() ? t('needDone') : t('needMore', { n: p.need - e.rows.length }); dom.needNote.className = 'note' + (enough() ? ' ok' : '');

    // 4 Conclude
    dom.answers.replaceChildren(...p.ask(e.h).map(([q, values]) => { const id = 'ans-' + q, x = el('select', { className: 'input-ctrl', id }, new Option(t('pick'), ''), ...values.map(v => new Option(cap(ANSWER[e.id](v)), v))); x.value = e.answers[q] || ''; x.onchange = () => { e.answers[q] = x.value; }; return el('div', { className: 'field' }, el('label', { className: 'field-label', htmlFor: id, textContent: ASK[e.id](q) }), x); }));
    show(dom.examFeedback, !!e.result); show(dom.afterSubmit, !!e.result); if (e.result) renderFeedback();
    showSheet(e.result ? e.id : null); showTest();
  }
  function equationOf(id, h, q) {   // an equation that belongs to an answer
    if (id === 'acid') return K.equation({ kind: 'solid', solid: h[q], acid: 'h2so4' }); if (id === 'types') return K.REACTIONS[h[q]].eq; if (id === 'heating') return h[q] ? K.STUFF[h[q]].eq || null : null;
    if (id === 'bases') return h[q] === 'hcl' ? K.equation({ kind: 'pair', bottle: 'hcl', test: 'carbonate' }) : h[q] === 'naoh' ? K.equation({ kind: 'pair', bottle: 'naoh', test: 'zinc' }) : null;
    if (id === 'order') { const line = E.ranking(h), i = Number(q) - 1; return line[i + 1] ? K.equation({ kind: 'strip', metal: h[line[i]], salt: h[line[i + 1]], rubbed: true }) : null; }
    if (id === 'halogen') return h[q] === 'Cl' ? null : K.equation({ kind: 'halo', water: 'Cl', salt: h[q] }); return id === 'rust' && q === 'air' ? K.equation({ kind: 'rust', nail: 'wet' }) : null;
  }
  function verdicts() {
    const e = state.exam, x = Object.assign({}, e, { answers: e.result }), marks = E.mark(x), help = m => (m.help ? t('helpWith', { h: t(m.help.k, m.help.k === 'help.rust' ? { a: t('nail.' + m.help.a), b: t('nail.' + m.help.b) } : m.help) }) : null);
    const lines = marks.map(m => {
      const out = m.right ? [t(m.proved ? 'fbProved' : 'fbLucky')] : [t('fbWrong', { b: ANSWER[e.id](m.got) }), m.proved ? t('fbCheck') : null]; if (!m.proved) out.push(help(m)); if (e.id === 'types' && !m.right) out.push(cap(t('ty.' + m.truth)) + ': ' + low(t('tyWhy.' + m.truth)));
      const was = HIDDEN[e.id] && HIDDEN[e.id](m.id, m.truth); return { title: ASK[e.id](m.id) + (/\?$|؟$/.test(ASK[e.id](m.id)) ? ' ' : ': ') + cap(ANSWER[e.id](m.truth)) + (was ? ' (' + low(was) + ')' : ''), out: out.filter(Boolean), eq: equationOf(e.id, e.h, m.id) };
    });
    const notes = []; e.rows.forEach((r, i) => { if (!r.ok) notes.push(t(e.id === 'ph' ? 'fbColour' : 'fbRow', { r: i + 1, a: say(r.say), b: say(r.truth) })); });
    E.slips(x).forEach(k => notes.push(t(k))); notes.push(t('fact.' + e.id)); notes.push(t(e.pred.pick === prac().right ? 'fbPredYes' : 'fbPredNo', { a: t('q.' + e.id + '.' + prac().right) }));
    if (e.told) notes.push(t('fbTold')); if (e.helped) notes.push(t('fbHelped'));
    const [kind, head] = { all: ['pass', 'fbAll'], notes: ['warn', 'fbNotes'], some: ['warn', 'fbSome'], not: ['fail', 'fbNot'] }[E.grade(x, marks)];
    return { kind, head: t(head), lines, notes };
  }
  function renderFeedback() {
    const v = verdicts(), box = dom.examFeedback; box.className = 'feedback-box ' + v.kind;
    box.replaceChildren(el('p', { textContent: v.head, style: 'font-weight:600;margin-bottom:10px' }), ...v.lines.map(x => el('div', { className: 'verdict' }, el('b', { textContent: x.title }), ...x.out.map(o => el('span', { textContent: o })), x.eq ? el('span', { className: 'num', textContent: x.eq }) : null)), el('ul', {}, ...v.notes.map(n => el('li', { textContent: n }))));
  }
  function sheetData() {   // the finished practical for the printed sheet (shared/sheet.js)
    const e = state.exam, marks = E.mark(Object.assign({}, e, { answers: e.result })), name = (m, v) => cap(ANSWER[e.id](v));
    return {
      id: e.id, title: t('p.' + e.id), aim: t('aim.' + e.id), graphs: [], tables: [{ heads: ['#', t('colDid'), t('colSaw')], rows: e.rows.map((r, i) => [i + 1, didText(e.id, r.w), say(r.say)]) }],
      calc: [...new Set(marks.map(m => ltr(equationOf(e.id, e.h, m.id))).filter(Boolean))],
      results: marks.map(m => { const was = HIDDEN[e.id] && HIDDEN[e.id](m.id, m.truth); return [[ASK[e.id](m.id), name(m, m.got)], [t('fbTrue'), name(m, m.truth) + (was ? ' (' + low(was) + ')' : '')]]; })
    };
  }
  function labSheet() {
    const e = state.exam, v = verdicts(), out = [t('p.' + e.id), t('aim.' + e.id), '']; e.rows.forEach((x, i) => out.push([i + 1, didText(e.id, x.w), say(x.say)].join('\t')));
    out.push(''); v.lines.forEach(x => out.push(x.title, ...x.out.map(o => '  ' + o), ...(x.eq ? ['  ' + x.eq] : []))); out.push('', ...v.notes.map(n => '- ' + n)); return out.join('\n');
  }
  function setMode(mode, practical) {
    const c = cur(); if (c && c.phase === 'running') { c.phase = 'done'; c.q = 1; }
    if (mode === 'exam' && (!state.exam || practical)) newExam(practical || 'order');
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
    dom.selObs.onchange = () => { state.exam.obs = dom.selObs.value; }; dom.chkNames.onchange = () => { state.exam.told = dom.chkNames.checked; everything(); };
    dom.btnCopy.onclick = () => { try { navigator.clipboard.writeText(labSheet()).then(() => toast(t('toastCopied')), () => toast(t('toastCopyFailed'))); } catch (x) { toast(t('toastCopyFailed')); } };
    broad.addEventListener('change', renderBench); document.addEventListener('visibilitychange', wake); new ResizeObserver(resize).observe(dom.bench); if (document.fonts && document.fonts.ready) document.fonts.ready.then(resize);
  }
  I18N.menu(dom.langSelect, STR, state.lang);
  const link = /^#(practical|try)-(\w+)$/.exec(location.hash), wanted = link && link[1] === 'practical' && P[link[2]] ? link[2] : null;   // the library links straight to one practical, or to one bench
  if (link && link[1] === 'try' && FIELDS[link[2]]) state.free.kind = link[2];
  bind(); I18N.apply(STR, state.lang); setMode('explore'); resize(); applyLanguage();
  const still = c => Object.assign({}, c, c.phase === 'running' ? { phase: 'done', q: 1 } : {});   // a reaction that is going on is over after a reload
  // Raise v when the shape of state.exam changes, so that older saved work is not opened.
  const opened = window.OfflineSave.start({
    name: 'metals', v: 1, link: wanted, explore: !!link && link[1] === 'try', pack: () => state.exam && { exam: still(state.exam) },
    open(work, on) { if (!P[work.exam.id]) throw new Error('unknown practical'); state.exam = work.exam; if (on) setMode('exam'); else renderExam(); },
    again() { newExam(state.exam.id); everything(); toast(t('toastNew')); }
  });
  if (wanted && !opened) setMode('exam', wanted);

  // ---------- Discover: puzzles for ages 9 to 14, on the same bench ----------
  const lay = (kind, x, secret) => { const f = fresh(kind); Object.assign(f.w[kind], x); f.secret = secret || ''; state.free = f; everything(); }, done = () => state.free.phase === 'done';
  const PUZZLES = [
    { id: 'copper', hide: '.row-salt, .row-rubbed', set: () => lay('strip', { metal: 'Ag', salt: 'Cu' }), check: () => (!done() ? 'd.copper.no' : shown().includes('coat.redBrown') ? null : 'd.copper.still') },
    { id: 'lilac', hide: '.row-by', set: () => lay('water', { metal: 'Cu', by: 'cold' }), check: () => (done() && w().metal === 'K' ? null : 'd.lilac.no') },
    { id: 'sour', mix: ['lemon', 'water', 'soda'], hide: '.row-sample, .row-ind, #panelParts', set: (sample, u) => lay('ph', { sample, ind: 'universal' }, u), tested: done },
    { id: 'fizz', mix: ['MgCO3', 'MgO', 'Zn'], hide: '.row-solid, .row-acid, .row-tool, #panelParts', set: (solid, u) => lay('solid', { solid, acid: 'h2so4', tool: 'limewater' }, u), tested: done },
    { id: 'rust', ask: 3, right: 1, need: 1, hide: '#panelNone', set: () => lay('rust', { nail: 'wet' }), tested: () => (done() ? 'week' : null) }
  ];
  window.OfflineDiscover.start({
    name: 'metals', t, safe: true, puzzles: PUZZLES, hide: '#kindBox, #real, #hint', explore: () => { if (exam()) setMode('explore'); }, open: s => { state.free = s; everything(); }, pack: () => still(state.free)
  });
  window.metals = { state, K, E, go };   // for the browser checks
})();
