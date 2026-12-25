/* Unknown salt lab: the bench, the tests, the pH graph and Practical Mode.
   Chemistry comes from SaltKernel, the practicals and the marking from SaltPracticals, pictures from SaltDraw.
   All text comes from the JSON block with id "i18n". */
(function () {
  const K = window.SaltKernel, E = window.SaltPracticals, D = window.SaltDraw;
  const STR = window.OfflinePack.unpack(JSON.parse(document.getElementById('i18n').textContent));
  const I18N = window.OfflineI18n, P = E.PRACTICALS, T = K.TESTS;
  const dom = {};
  document.querySelectorAll('[id]').forEach(e => { dom[e.id] = e; });

  // set: salt, cat (open shelf), done (group steps finished), test and tester on the bench
  const fresh = salt => ({ salt, cat: 'dry', done: 0, test: '', tester: '' });
  const state = { lang: I18N.saved(STR), mode: 'explore', set: fresh('PbNO3'), exploreSet: null, exam: null, graph: 'sulphide', pH: K.PH_ACID };

  // ---------- text ----------
  const t = (key, vars) => I18N.text(STR, state.lang, key, vars);
  const iso = s => I18N.isolate(s, state.lang);
  const ltr = s => (I18N.info(state.lang).dir === 'rtl' && s ? '\u2066' + s + '\u2069' : s);   // a whole formula, kept left to right inside Arabic
  const comma = () => (state.lang === 'ar' ? '، ' : ', ');
  const ionList = list => list.map(i => ltr(K.IONS[i][0])).join(comma());
  const obsText = o => t('o.' + o), testName = (test, tester) => t('x.' + test) + (tester ? ' › ' + t('w.' + tester) : '');
  const showSheet = window.OfflineSheet.start({ t: (key, vars) => t(key, vars), data: () => sheetData() });
  const showTest = window.OfflineTest.start({   // a teacher's test (shared/testmode.js)
    name: 'salt', practicals: /*@UNKNOWNS@*/, t: (key, vars) => t(key, vars), exam: () => state.exam, data: () => sheetData(), notes: () => analyse().notes,
    make: (id, rnd) => ({ salt: E.draw(id, rnd) }), begin: (id, h) => { newExam(id, h); everything(); },
    score: () => [[t('lblFormula'), iso(state.exam.answer.formula), iso(K.formula(K.SALTS[state.exam.set.salt].cation, K.SALTS[state.exam.set.salt].anion)), iso(analyse().total + ' / 8')]]
  });
  function toast(msg) {
    dom.toast.textContent = msg; dom.toast.classList.add('show');
    clearTimeout(toast.timer); toast.timer = setTimeout(() => dom.toast.classList.remove('show'), 3400);
  }
  function el(tag, props, ...kids) { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k != null)); return e; }
  const show = (e, on) => e.classList.toggle('hidden', !on), put = (e, v) => { if (e.textContent !== v) e.textContent = v; };
  function options(select, list, value) { select.textContent = ''; list.forEach(([v, name]) => select.append(new Option(name, v))); select.value = value; }

  // ---------- the bench ----------
  const exam = () => state.mode === 'exam', open = () => !exam() || state.exam.step === 2;
  const salt = () => K.SALTS[state.set.salt];
  const now = () => (state.set.test ? K.run(state.set.salt, state.set.test, state.set.tester) : null);
  const keep = () => { if (exam()) state.exam.set = Object.assign({}, state.set); };
  let began = -99, held = -99;   // when the test and the gas test started, in seconds
  const seconds = () => performance.now() / 1000, still = window.matchMedia('(prefers-reduced-motion: reduce)');

  // Words under the tubes: what was added. They are formulas, so they need no translation.
  const CAPS = {
    dilute: ['H₂SO₄'], conc: ['H₂SO₄'], warmNaOH: ['NaOH'], silver: ['AgNO₃', '+ NH₃'], barium: ['BaCl₂'], layer: ['Cl₂ + CHCl₃'], ring: ['FeSO₄ + H₂SO₄'], starchKI: ['KI + CH₃COOH'], prusside: ['Na₂[Fe(CN)₅NO]'], molybdate: ['(NH₄)₂MoO₄ + HNO₃'],
    ester: ['C₂H₅OH + H₂SO₄'], calcium: ['CaCl₂ + CH₃COOH'], permanganate: ['KMnO₄ + H₂SO₄'], g1: ['I: HCl'], g2: ['II: H₂S + HCl'], g3: ['III: NH₄Cl + NH₃'], g4: ['IV: H₂S + NH₃'], g5: ['V: (NH₄)₂CO₃'], g6: ['VI: Na₂HPO₄ + NH₃'],
    iodide: ['KI'], chromate: ['K₂CrO₄'], sulphate: ['(NH₄)₂SO₄'], ammonia: ['NH₃'], ferro: ['K₄[Fe(CN)₆]'], naoh: ['NaOH', '+ NaOH'], thio: ['KSCN + C₅H₁₁OH'], lake: ['NH₃'], dmg: ['C₄H₈N₂O₂ + NH₃'], oxalate: ['(NH₄)₂C₂O₄']
  };
  const ONCE = { pBrowning: ['NaOH', 'O₂'] };
  function view() {   // what the picture has to show
    const s = state.set, x = salt(), r = now(), first = s.test && K.run(s.salt, s.test), cat = s.test && T[s.test].cat;
    const v = { colour: x.colour, cation: x.cation, obs: first ? first.obs : '', test: s.test, tester: s.tester, testerObs: s.tester ? r.obs : '', rest: x.rest, wet: x.water > 0 };
    v.kind = !s.test ? 'rest' : ['look', 'heat', 'flame', 'bead'].includes(s.test) ? s.test : 'tube';
    v.solid = cat === 'gas';
    // the tube holds the ion of a coloured salt until its group has been filtered off
    const inside = cat === 'sure' || (cat === 'group' && !K.found(x.cation, T[s.test].step - 1).length);
    v.water = inside && D.WATER[x.cation] ? D.WATER[x.cation] : D.CLEAR;
    v.caps = s.test === 'heat' ? [t('hot'), t('cold')] : s.test === 'bead' ? [t('oxidising'), t('reducing')] : ONCE[v.obs] || CAPS[s.test] || [];
    return v;
  }
  function runTest(test, tester) {
    const s = state.set;
    if (!open() || !(tester ? T[test].gas : K.ready(test, salt().cation, s.done))) return;
    s.test = test; s.tester = tester || '';
    if (T[test].step) s.done = T[test].step;
    if (tester) held = seconds(); else { began = seconds(); held = -99; }
    if (exam()) state.exam.entry = { obs: '', inf: '' };
    keep(); renderBench(); renderNow();
    if (window.innerWidth <= 1020 && dom.bench.getBoundingClientRect().top < -40) dom.bench.scrollIntoView({ block: 'start', behavior: still.matches ? 'auto' : 'smooth' });
  }

  // ---------- painting ----------
  let sc = null, dpr = 1, painted = '';
  const roomCtx = dom.benchRoom.getContext('2d'), ctx = dom.benchCanvas.getContext('2d'), plotCtx = dom.plotCanvas.getContext('2d');
  function resize() {
    const W = dom.benchCanvas.clientWidth, H = dom.benchCanvas.clientHeight;
    if (!W) return;
    dpr = Math.min(navigator.deviceMemory <= 2 ? 1.5 : 2, window.devicePixelRatio || 1);
    sc = D.layout(W, H);
    [dom.benchCanvas, dom.benchRoom].forEach(c => { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); });
    [roomCtx, ctx].forEach(c => c.setTransform(dpr * sc.k, 0, 0, dpr * sc.k, 0, 0));
    D.room(roomCtx, sc); painted = ''; drawPlot();
  }
  function tick() {
    if (sc) {
      const n = seconds(), v = view(), key = JSON.stringify(v), since = Math.min(60, n - began), test = Math.min(60, n - held);
      // Bubbles, smoke and flames go on for a while, then the picture rests and the phone with it.
      const moving = !still.matches && (since < 14 || test < 14);
      if (moving || key !== painted) { D.bench(ctx, sc, v, still.matches ? 60 : since, still.matches ? 60 : test, getComputedStyle(document.body).fontFamily); painted = moving ? '' : key; }
    }
    requestAnimationFrame(tick);
  }

  // ---------- controls ----------
  const CATS = ['dry', 'gas', 'anion', 'group', 'sure'];
  const SMELL = { eggs: 'smEggs', match: 'smMatch', vinegar: 'smVinegar', ammonia: 'smAmmonia', fruit: 'smFruit', hclGas: 'smSharp', brownGas: 'smSharp', bromine: 'smSharp', iodine: 'smSharp' };
  const tile = (name, on, off, click) => { const b = el('button', { className: 'btn', textContent: name, disabled: off, onclick: click }); b.setAttribute('aria-pressed', on); return b; };
  function renderBench() {
    const s = state.set, c = salt().cation, ex = exam();
    show(dom.tools.parentElement, open());
    dom.hint.textContent = t(ex ? 'hintExam' : 'hintFree');
    dom.cats.replaceChildren(...CATS.map(id => { const b = el('button', { className: 'seg-btn' + (id === s.cat ? ' active' : ''), textContent: t('cat.' + id), onclick: () => { s.cat = id; keep(); renderBench(); } }); b.dataset.cat = id; b.setAttribute('aria-pressed', id === s.cat); return b; }));
    dom.catNote.textContent = t('note.' + s.cat);
    dom.tests.replaceChildren(...Object.keys(T).filter(id => T[id].cat === s.cat).map(id => { const b = tile(t('x.' + id), id === s.test, !K.ready(id, c, s.done), () => runTest(id)); b.dataset.test = id; return b; }));
    show(dom.rack, s.cat === 'group' || s.cat === 'sure');
    dom.rack.innerHTML = D.rack([1, 2, 3, 4, 5, 6].filter(g => g <= s.done).map(g => K.run(s.salt, 'g' + g).obs));
    show(dom.freshRow, s.cat === 'group' && s.done > 0);
    // a gas can be tested as long as it is coming off
    const gas = s.test && T[s.test].gas && !['noGas', 'noAmmonia'].includes(K.run(s.salt, s.test).obs);
    show(dom.gasBox, !!gas);
    if (gas) dom.testers.replaceChildren(...T[s.test].gas.map(w => { const b = tile(t('w.' + w), w === s.tester, false, () => runTest(s.test, w)); b.dataset.tester = w; return b; }));
    const first = s.test ? K.run(s.salt, s.test).obs : '', smell = s.test === 'heat' || (s.test && ['gas', 'anion'].includes(T[s.test].cat)) ? SMELL[first] : s.test === 'look' ? SMELL[salt().smell] : '';
    show(dom.smell, !!smell && open()); dom.smell.textContent = smell ? t('smell', { a: t(smell) }) : '';
    renderEntry();
  }
  function renderNow() {   // Explore Mode: the observation in words, the equation, and what it proves
    if (exam()) return;
    const s = state.set, r = now();
    dom.nowTest.textContent = r ? testName(s.test, s.tester) : t('nothingYet');
    dom.nowObs.textContent = r ? obsText(r.obs) : '';
    dom.nowEq.replaceChildren(...(r && r.eq ? r.eq.split('; ').map(e => el('div', { textContent: e })) : []));
    if (!r) { dom.nowFits.textContent = ''; return; }
    const lists = ['anion', 'cation'].map(k => K.fits(k, s.test, s.tester, r.obs)).filter(l => l && l.length < 12);
    dom.nowFits.textContent = lists.length ? t('alsoFits', { a: lists.map(ionList).join(comma()) }) : t('fitsMany');
  }
  function renderExplore() {
    if (exam()) return;
    options(dom.selSalt, Object.keys(K.SALTS).map(id => [id, ltr(K.saltName(id))]), state.set.salt);
    renderNow(); renderGraph();
  }

  // ---------- graph: how much of an ion can stay dissolved ----------
  const LINES = { Cu: '#0b5fc4', Pb: '#5b5560', Zn: '#c4126a', Co: '#8a3fb8', Ni: '#0b8457', Mn: '#d07700', Fe: '#a8481a', Al: '#0d5c6b', Mg: '#7a7f1d' };
  const TOP = 2, LOW = -22;   // powers of ten on the axis
  function renderGraph() {
    dom.plotTabs.querySelectorAll('.seg-btn').forEach(b => { const on = b.dataset.graph === state.graph; b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); });
    dom.rngPh.value = state.pH; dom.valPh.textContent = state.pH.toFixed(2);
    const list = K.dropped(state.graph, state.pH);
    dom.plotFalls.textContent = list.length ? t('falls', { a: ionList(list) }) : t('fallsNone');
    dom.plotNote.textContent = t(state.graph === 'sulphide' ? 'plotSulphide' : 'plotHydroxide', { a: ltr(K.AMOUNT + ' M') });
    drawPlot();
  }
  function drawPlot() {
    const c = plotCtx, W = dom.plotCanvas.clientWidth, H = dom.plotCanvas.clientHeight;
    if (!W) return;
    dom.plotCanvas.width = Math.round(W * dpr); dom.plotCanvas.height = Math.round(H * dpr);
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
    const l = 54, r = 12, top = 12, foot = H - 44, right = W - r, X = v => l + v / 12 * (right - l), Y = v => top + (TOP - v) / (TOP - LOW) * (foot - top), words = getComputedStyle(document.body).fontFamily;
    c.fillStyle = '#fbfefd'; c.fillRect(l, top, right - l, foot - top);
    for (let v = 0; v <= 12; v += 2) { D.line(c, [[X(v), top], [X(v), foot]], 'rgba(13,92,107,.16)', 1); D.text(c, String(v), X(v), foot + 14, 13, '#46606a'); }
    for (let v = LOW + 2; v <= TOP; v += 4) { D.line(c, [[l, Y(v)], [right, Y(v)]], 'rgba(13,92,107,.16)', 1); D.text(c, '10' + String(v).replace('-', '⁻').replace(/\d/g, d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]), l - 6, Y(v), 13, '#46606a', 'right'); }
    D.text(c, 'pH', (l + right) / 2, H - 10, 14, '#10282f');
    c.save(); c.translate(9, (top + foot) / 2); c.rotate(-Math.PI / 2); D.text(c, t('axisMost'), 0, 0, 13, '#10282f', 'center', words); c.restore();
    c.save(); c.beginPath(); c.rect(l, top, right - l, foot - top); c.clip();
    const have = Math.log10(K.AMOUNT), S = state.graph === 'sulphide', most = S ? K.mostS : K.mostOH, ions = Object.keys(S ? K.SULPHIDE : K.HYDROXIDE);
    c.setLineDash([7, 5]); D.line(c, [[l, Y(have)], [right, Y(have)]], '#10282f', 1.6); c.setLineDash([]);
    D.line(c, [[X(state.pH), top], [X(state.pH), foot]], '#c4126a', 2);
    ions.forEach(i => D.line(c, [[X(0), Y(most(i, 0))], [X(12), Y(most(i, 12))]], LINES[i], 2.6));
    // each name stands on its own line, spread over the height so that no two meet
    ions.forEach((i, n) => {
      const slope = most(i, 1) - most(i, 0), at = S ? [-18, -13, -6, -11, -16, -6][n] : [-15, -18, -8, -4][n], x = Math.min(11.3, Math.max(0.8, (at - most(i, 0)) / slope)), y = most(i, x), s = K.IONS[i][0];
      c.font = '600 14px ' + D.NUM; const w = c.measureText(s).width + 8; D.box(c, X(x) - w / 2, Y(y) - 10, w, 20, 6, '#fff'); D.text(c, s, X(x), Y(y), 14, LINES[i]);
    });
    ions.forEach(i => { const y = most(i, state.pH); if (y < TOP && y > LOW) D.disc(c, X(state.pH), Y(y), 4.5, LINES[i]); });
    c.restore();
    D.line(c, [[l, top], [l, foot], [right, foot]], '#10282f', 1.6);
  }

  // ---------- Practical Mode ----------
  function newExam(id, given) {
    const s = given ? given.salt : E.draw(id, Math.random, state.exam && state.exam.set.salt);
    state.exam = { id, run: Math.random(), step: 0, maxStep: 0, pred: null, solvent: '', checked: null, helped: false, passed: false, rows: [], entry: { obs: '', inf: '' }, answer: { anion: '', cation: '', formula: '' }, result: false, set: fresh(s) };
    document.querySelectorAll('input[name=pred]').forEach(r => { r.checked = false; });
    state.set = Object.assign({}, state.exam.set); rest();
  }
  const rest = () => { began = held = -99; painted = ''; };
  function setLimit() { const e = state.exam; e.maxStep = !e.passed ? 1 : e.rows.length >= E.LEAST ? 4 : 2; }
  function goStep(n) {
    const e = state.exam;
    if (n > e.maxStep) return;
    e.step = n; everything();
    if (window.innerWidth <= 1020) window.scrollTo(0, 0);
  }
  function lock() {
    const e = state.exam, r = document.querySelector('input[name=pred]:checked');
    if (!r) { toast(t('toastPredict')); return; }
    e.pred = Number(r.value); e.maxStep = 1; goStep(1);
  }
  function trySolvent() {
    const e = state.exam;
    e.checked = E.check(e.set.salt, e.solvent) || 'ok';
    if (e.checked !== 'ok') { renderSolvent(); return; }
    e.passed = true; setLimit(); goStep(2); toast(t('toastReady'));
  }
  function helpSolvent() { const e = state.exam; e.solvent = E.needed(e.set.salt); e.helped = true; e.checked = null; renderSolvent(); toast(t('toastAuto')); }
  function renderSolvent() {
    const e = state.exam;
    options(dom.selSolvent, [['', '–'], ...E.SOLVENTS.map(s => [s, t('sol.' + s)])], e.solvent);
    [dom.selSolvent, dom.btnCheck, dom.btnAuto].forEach(b => { b.disabled = e.passed; });
    dom.checkMsg.textContent = e.checked && e.checked !== 'ok' ? t(e.checked) : '';
  }
  const infText = i => (i === 'no' ? t('infNo') : ltr(K.IONS[i][0]));
  const obsList = (test, tester) => K.options(test, tester).map(o => [o, obsText(o)]);
  function renderEntry() {
    const s = state.set, on = exam() && state.exam.step === 2 && !!s.test;
    show(dom.entry, on);
    if (!on) return;
    const e = state.exam.entry, about = T[s.test].about, ions = [].concat(about === 'cation' ? [] : Object.keys(K.ANIONS), about === 'anion' ? [] : Object.keys(K.CATIONS));
    dom.entryName.textContent = testName(s.test, s.tester);
    options(dom.selObs, [['', '–'], ...obsList(s.test, s.tester)], e.obs);
    options(dom.selInf, [['', '–'], ['no', t('infNo')], ...ions.map(i => [i, ltr(K.IONS[i][0])])], e.inf);
  }
  function logRow() {
    const e = state.exam, s = state.set;
    if (!s.test || !e.entry.obs || !e.entry.inf) { toast(t('toastEntry')); return; }
    e.rows.push({ test: s.test, tester: s.tester, obs: e.entry.obs, inf: e.entry.inf });
    e.entry = { obs: '', inf: '' }; e.result = false; setLimit(); keep(); renderExam(); renderBench(); toast(t('toastRow', { n: e.rows.length }));
  }
  function undo() { const e = state.exam; e.rows.pop(); e.result = false; setLimit(); renderExam(); }
  function toChart() { if (state.exam.rows.length < E.LEAST) toast(t('toastFew', { n: E.LEAST })); else goStep(3); }

  function chart(kind) {   // rows: what the student wrote; a dot: this ion gives that observation
    const e = state.exam, box = dom[kind === 'anion' ? 'chartAnion' : 'chartCation'], ions = Object.keys(kind === 'anion' ? K.ANIONS : K.CATIONS);
    const head = el('tr', {}, el('th', { textContent: '#' }), ...ions.map(i => { const b = el('button', { textContent: K.IONS[i][0], onclick: () => choose(kind, e.answer[kind] === i ? '' : i) }); b.setAttribute('aria-pressed', e.answer[kind] === i); b.dataset.ion = i; return el('th', { scope: 'col' }, b); }));
    const rows = e.rows.map((r, n) => [n + 1, K.fits(kind, r.test, r.tester, r.obs)]).filter(r => r[1] && r[1].length < ions.length);   // rows that fit every ion say nothing
    box.replaceChildren(el('thead', {}, head), el('tbody', {}, ...rows.map(([n, list]) => el('tr', {}, el('td', { textContent: n }), ...ions.map(i => { const td = el('td', { className: e.answer[kind] === i ? 'pick' : '' }, list.includes(i) ? el('i', {}, el('span', { className: 'sr', textContent: '✓' })) : null); return td; })))));
  }
  function choose(kind, ion) { const a = state.exam.answer; if (a[kind] !== ion) { a[kind] = ion; a.formula = ''; state.exam.result = false; } renderExam(); }

  function renderExam() {
    const e = state.exam;
    if (!e) return;
    document.body.dataset.step = e.step;
    dom.examTitle.textContent = t('p.' + e.id);
    dom.stepper.querySelectorAll('.step').forEach(b => {
      const i = Number(b.dataset.step);
      b.classList.toggle('active', i === e.step); b.classList.toggle('done', i < e.maxStep && i !== e.step); b.disabled = i > e.maxStep;
      if (i === e.step) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
    for (let i = 0; i < 5; i++) show(dom['st' + i], i === e.step);
    // 1 Predict
    options(dom.selPractical, Object.keys(P).map(id => [id, t('p.' + id)]), e.id);
    dom.aim.textContent = t('aim.' + e.id); dom.predText.textContent = t('q.' + e.id);
    [0, 1, 2].forEach(i => { dom['pred' + i].textContent = t('q.' + e.id + '.' + i); });
    document.querySelectorAll('#predQ input, #btnLock').forEach(x => { x.disabled = e.pred != null; });
    // 2 Dissolve
    renderSolvent();
    // 3 Test
    dom.examBody.textContent = '';
    if (!e.rows.length) { const td = el('td', { colSpan: 4, textContent: t('noRows') }); td.style.textAlign = 'center'; td.style.color = 'var(--muted)'; dom.examBody.append(el('tr', {}, td)); }
    e.rows.forEach((r, i) => dom.examBody.append(el('tr', {}, el('td', { textContent: i + 1 }), el('td', { textContent: testName(r.test, r.tester) }), el('td', { textContent: obsText(r.obs) }), el('td', { textContent: infText(r.inf) }))));
    dom.btnUndo.disabled = !e.rows.length;
    // 4 Compare
    chart('anion'); chart('cation');
    // 5 Name
    const a = e.answer, both = a.anion && a.cation;
    options(dom.selAnion, [['', '–'], ...Object.keys(K.ANIONS).map(i => [i, ltr(K.IONS[i][0])])], a.anion); options(dom.selCation, [['', '–'], ...Object.keys(K.CATIONS).map(i => [i, ltr(K.IONS[i][0])])], a.cation);
    options(dom.selFormula, [['', '–'], ...(both ? K.choices(a.cation, a.anion).map(f => [f, ltr(f)]) : [])], a.formula); dom.selFormula.disabled = !both;
    show(dom.examFeedback, e.result); show(dom.afterSubmit, e.result);
    showSheet(e.result ? e.id : null);
    if (e.result) renderFeedback();
    showTest();
  }

  // ---------- marking ----------
  function submit() {
    const e = state.exam, a = e.answer;
    if (!a.anion || !a.cation || !a.formula) { toast(t('toastAnswers')); return; }
    e.result = true; renderExam();
  }
  function analyse() {
    const e = state.exam, s = K.SALTS[e.set.salt], m = E.mark(e.set.salt, e.rows, e.answer), N = [];
    m.checked.forEach((c, i) => {
      const n = i + 1, name = testName(c.row.test, c.row.tester);
      if (!c.obs) N.push(t('fbObs', { n, t: name, a: obsText(c.truth.obs) }));
      else if (!c.inf) N.push(t(c.row.inf === 'no' ? 'fbMissed' : 'fbInf', { n, t: name, a: c.row.inf === 'no' ? '' : infText(c.row.inf) }));
    });
    ['anion', 'cation'].forEach(kind => { const l = m.still[kind]; if (l.length > 1) N.push(t(kind === 'anion' ? 'fbStillA' : 'fbStillC', { a: ionList(l) })); });
    if (e.answer.formula !== K.formula(s.cation, s.anion)) N.push(t('fbFormula', { a: ltr(K.formula(s.cation, s.anion)) }));
    N.push(t('fact.' + s.anion), t('fact.' + s.cation));
    N.push(t(e.pred === P[e.id].right ? 'fbPredYes' : 'fbPredNo', { a: t('q.' + e.id + '.' + P[e.id].right) }));
    if (e.helped) N.push(t('fbHelped'));
    return Object.assign(m, { notes: N, eqs: [...new Set(m.checked.map(c => c.truth.eq).filter(Boolean).flatMap(q => q.split('; ')))] });
  }
  function renderFeedback() {
    const e = state.exam, m = analyse(), box = dom.examFeedback;
    box.className = 'feedback-box ' + (m.total >= 7 ? 'pass' : m.total >= 4 ? 'warn' : 'fail');
    box.replaceChildren(
      el('div', { textContent: t('fbTrue') }), el('strong', { className: 'num total', textContent: K.saltName(e.set.salt) }),
      el('div', { textContent: t('fbMarks', { n: m.total }) }),
      el('ul', { className: 'marks' }, ...m.parts.map(([k, got, of]) => el('li', {}, el('span', { textContent: t('m.' + k) }), el('b', { className: 'num', textContent: got + ' / ' + of })))),
      el('div', { className: 'note', textContent: t('fbSplit') }),
      el('ul', {}, ...m.notes.map(n => el('li', { textContent: n }))),
      el('div', { className: 'eq', style: 'margin-top:12px;color:var(--ink)' }, ...m.eqs.map(q => el('div', { textContent: q }))));
  }
  // The finished practical for the printed sheet (shared/sheet.js)
  function sheetData() {
    const e = state.exam, m = analyse(), a = e.answer;
    return {
      id: e.id, title: t('p.' + e.id), aim: t('aim.' + e.id), apparatus: t('app.any'), care: t('care.any'),
      tables: [{ heads: ['#', t('colTest'), t('colObs'), t('colInf')], rows: e.rows.map((r, i) => [i + 1, testName(r.test, r.tester), obsText(r.obs), infText(r.inf)]) }],
      graphs: [], calc: m.eqs.map(iso),
      results: [[[t('lblAnion'), iso(K.IONS[a.anion][0])], [t('lblCation'), iso(K.IONS[a.cation][0])], [t('lblFormula'), iso(a.formula)]], [[t('fbTrue'), iso(K.saltName(e.set.salt))]]]
    };
  }
  function labSheet() {
    const e = state.exam, m = analyse(), a = e.answer, out = [t('p.' + e.id), t('aim.' + e.id), ''];
    out.push(['#', t('colTest'), t('colObs'), t('colInf')].join('\t'));
    e.rows.forEach((r, i) => out.push([i + 1, testName(r.test, r.tester), obsText(r.obs), infText(r.inf)].join('\t')));
    out.push('', t('lblAnion') + ': ' + iso(K.IONS[a.anion][0]), t('lblCation') + ': ' + iso(K.IONS[a.cation][0]), t('lblFormula') + ': ' + iso(a.formula), t('fbTrue') + ': ' + iso(K.saltName(e.set.salt)), t('fbMarks', { n: m.total }));
    out.push('', ...m.notes.map(n => '- ' + n), '', ...m.eqs.map(iso));
    return out.join('\n');
  }

  // ---------- modes and language ----------
  function setMode(mode, practical) {
    if (state.mode === 'explore') state.exploreSet = state.set;
    state.mode = mode; document.body.dataset.mode = mode;
    const ex = mode === 'exam';
    [[dom.tabExplore, !ex], [dom.tabExam, ex]].forEach(([b, on]) => { b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); });
    show(dom.panelExam, ex); [dom.panelSalt, dom.panelPlot].forEach(e => show(e, !ex));
    if (ex) { if (!state.exam || practical) newExam(practical || 'gas'); else state.set = Object.assign({}, state.exam.set); } else state.set = state.exploreSet;
    rest(); everything();
  }
  function everything() { renderExplore(); renderExam(); renderBench(); painted = ''; }
  function applyLanguage() {
    I18N.apply(STR, state.lang);
    document.title = I18N.plain(STR, state.lang, 'appTitle');
    everything();
  }

  function bind() {
    dom.langSelect.addEventListener('change', e => { state.lang = e.target.value; I18N.save(state.lang); applyLanguage(); });
    [dom.tabExplore, dom.tabExam].forEach(b => b.addEventListener('click', () => { if (state.mode !== b.dataset.mode) setMode(b.dataset.mode); }));
    dom.btnFresh.addEventListener('click', () => { const s = state.set; s.done = 0; s.test = s.tester = ''; if (exam()) state.exam.entry = { obs: '', inf: '' }; rest(); keep(); renderBench(); renderNow(); toast(t('toastFresh')); });
    dom.selSalt.addEventListener('change', () => { state.set = Object.assign(fresh(dom.selSalt.value), { cat: state.set.cat }); state.exploreSet = state.set; rest(); renderBench(); renderNow(); });
    dom.plotTabs.addEventListener('click', e => { const b = e.target.closest('.seg-btn'); if (b) { state.graph = b.dataset.graph; state.pH = state.graph === 'sulphide' ? K.PH_ACID : K.PH_AMMONIA; renderGraph(); } });
    dom.rngPh.addEventListener('input', () => { state.pH = Number(dom.rngPh.value); renderGraph(); });
    dom.btnNew.addEventListener('click', () => { newExam(state.exam.id); everything(); toast(t('toastNew')); });
    dom.stepper.addEventListener('click', e => { const b = e.target.closest('.step'); if (b) goStep(Number(b.dataset.step)); });
    dom.selPractical.addEventListener('change', () => { newExam(dom.selPractical.value); everything(); });
    dom.btnLock.addEventListener('click', lock);
    dom.selSolvent.addEventListener('change', () => { state.exam.solvent = dom.selSolvent.value; state.exam.checked = null; renderSolvent(); });
    dom.btnCheck.addEventListener('click', trySolvent); dom.btnAuto.addEventListener('click', helpSolvent);
    dom.selObs.addEventListener('change', () => { state.exam.entry.obs = dom.selObs.value; }); dom.selInf.addEventListener('change', () => { state.exam.entry.inf = dom.selInf.value; });
    dom.btnLog.addEventListener('click', logRow); dom.btnUndo.addEventListener('click', undo);
    dom.btnToPlot.addEventListener('click', toChart); dom.btnToCalc.addEventListener('click', () => goStep(4));
    dom.selAnion.addEventListener('change', () => choose('anion', dom.selAnion.value)); dom.selCation.addEventListener('change', () => choose('cation', dom.selCation.value));
    dom.selFormula.addEventListener('change', () => { state.exam.answer.formula = dom.selFormula.value; state.exam.result = false; renderExam(); });
    dom.btnSubmit.addEventListener('click', submit);
    dom.btnCopy.addEventListener('click', () => { try { navigator.clipboard.writeText(labSheet()).then(() => toast(t('toastCopied')), () => toast(t('toastCopyFailed'))); } catch (x) { toast(t('toastCopyFailed')); } });
  }

  // ---------- start ----------
  I18N.menu(dom.langSelect, STR, state.lang);
  const link = /^#practical-(\w+)$/.exec(location.hash);   // the library links straight to one practical
  state.exploreSet = state.set;
  bind();
  setMode('explore');
  applyLanguage(); resize();
  const wanted = link && P[link[1]] ? link[1] : null;
  // Raise v when the shape of state.exam changes, so that older saved work is not opened.
  const opened = window.OfflineSave.start({
    name: 'salt', v: 1, link: wanted, explore: false,
    pack: () => state.exam && { exam: state.exam },
    open(work, on) { if (!P[work.exam.id] || !K.SALTS[work.exam.set.salt]) throw new Error('unknown practical'); state.exam = work.exam; if (on) setMode('exam'); else renderExam(); },
    again() { newExam(state.exam.id); everything(); toast(t('toastNew')); }
  });
  if (wanted && !opened) setMode('exam', wanted);

  // ---------- Discover: puzzles for ages 9 to 14 (shared/discover.js) ----------
  function openSalt(s) { state.set = state.exploreSet = s; rest(); everything(); }
  const putSalt = salt => openSalt(Object.assign(fresh(salt), { cat: state.set.cat === 'gas' ? 'gas' : 'dry' }));
  const ran = test => state.set.test === test, names = (cat, test, tester) => () => ({ a: t('cat.' + cat), b: t('x.' + test), c: tester ? t('w.' + tester) : '' });
  const PUZZLES = [
    { id: 'firework', mix: ['BaCl', 'CaCl', 'MgCl'], set: putSalt, tested: () => ran('flame'), vars: names('dry', 'flame') },
    { id: 'chalk', mix: ['CaCO3', 'CaCl', 'MgSO4'], set: putSalt, tested: () => ran('dilute'), vars: names('gas', 'dilute') },
    { id: 'plant', mix: ['NH4SO4', 'MgSO4', 'ZnSO4'], set: putSalt, tested: () => ran('warmNaOH'), vars: names('gas', 'warmNaOH', 'litmus') },
    { id: 'blue', set: () => openSalt(fresh('CoCl')), check: () => (ran('heat') ? null : 'd.blue.pink') }
  ];
  window.OfflineDiscover.start({
    name: 'salt', t, safe: true, puzzles: PUZZLES, hide: '#hint, #panelSalt .field, #nowEq, #nowFits, #panelPlot, #cats > :nth-child(n+3)',
    explore: () => { if (exam()) setMode('explore'); }, pack: () => state.set, open: openSalt
  });

  new ResizeObserver(resize).observe(dom.bench);
  new ResizeObserver(() => drawPlot()).observe(dom.panelPlot);
  requestAnimationFrame(tick);
  if (document.fonts && document.fonts.load) document.fonts.load('600 14px "OL Barlow"').then(resize, () => {});
  window.salt = { state, K, E };   // for the browser checks
})();
