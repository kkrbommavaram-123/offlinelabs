/* Variation and inheritance: the choices under the bench, the notebook, Practical Mode and the puzzles.
   Numbers come from TraitsKernel, hidden values and marking from TraitsPracticals, pictures from TraitsDraw.
   All text comes from the JSON block with id "i18n". */
(function () {
  const K = window.TraitsKernel, E = window.TraitsPracticals, D = window.TraitsDraw, P = E.PRACTICALS, I18N = window.OfflineI18n;
  const STR = window.OfflinePack.unpack(JSON.parse(document.getElementById('i18n').textContent));
  const dom = {};
  document.querySelectorAll('[id]').forEach(e => { dom[e.id] = e; });
  /* What lies on a bench: kind; w: the choices, for each kind; seed: which peas, family or class; n: 1 once it can be seen; q: how far the seeds have fallen; busy: they are falling.
     In Practical Mode the exam holds w, n, q and busy itself, and there is nothing to wait for. */
  const WS = { cross: { trait: 'colour', a: 'YY', b: 'yy' }, dish: { from: 'pure' }, family: { way: 'recessive', view: 'signs' }, class: { feature: 'height', size: 25 } };
  const chance = () => 1 + Math.floor(Math.random() * 9999), still = k => k === 'family' || k === 'class';   // these two are there at once
  const fresh = kind => ({ kind, w: JSON.parse(JSON.stringify(WS)), seed: chance(), n: still(kind) ? 1 : 0, q: 0, busy: false });
  const state = { lang: I18N.saved(STR), mode: 'explore', free: fresh('cross'), exam: null };
  const exam = () => state.mode === 'exam', prac = () => P[state.exam.id], cur = () => (exam() ? state.exam : state.free), kind = () => (exam() ? prac().kind : state.free.kind), w = () => (exam() ? state.exam.w : state.free.w[state.free.kind]);
  const open = () => !exam() || state.exam.step === 2;   // the bench can be used
  const letter = v => /^[PQ]$/.test(v), instOf = (e, w) => K.inst(P[e.id].bench(e.h, w, 1));   // what a row was read with
  const RATIO = Object.fromEntries(['1:1', '3:1', '9:1', '1:1:1:1', '9:3:3:1'].map(r => ['r' + r.replace(/:/g, ''), r.replace(/:/g, '\u00a0:\u00a0')]));

  // ---------- text ----------
  const t = (key, vars) => I18N.text(STR, state.lang, key, vars).replace(/(\d) (?=(?:cm|%)(?![A-Za-z]))/g, '$1\u00a0').replace(/([IV])-(?=\d)/g, '$1\u2011').replace(/\d(?: : \d)+/g, r => ltr(r.replace(/ /g, '\u00a0')));   // the name of a person (II-1) and a ratio stay on one line
  const showSheet = window.OfflineSheet.start({ t: (key, vars) => t(key, vars), data: () => sheetData() });
  const showTest = window.OfflineTest.start({   // a teacher's test (shared/testmode.js)
    name: 'traits', practicals: /*@UNKNOWNS@*/, t: (key, vars) => t(key, vars), exam: () => state.exam, data: () => sheetData(), notes: () => { const v = verdicts(); return v.lines.map(x => x.title + '. ' + x.out.join(' ')).concat(v.notes); },
    make: (id, rnd) => P[id].make(rnd), begin: (id, h) => { newExam(id, h); everything(); }
  });
  function toast(msg) { dom.toast.textContent = msg; dom.toast.classList.add('show'); clearTimeout(toast.timer); toast.timer = setTimeout(() => dom.toast.classList.remove('show'), 3000); }
  function el(tag, props, ...kids) { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k != null)); return e; }
  const rtl = () => I18N.info(state.lang).dir === 'rtl', ltr = x => (rtl() && x ? '\u2066' + x + '\u2069' : x);   // a number with its unit, kept left to right inside Arabic
  const show = (e, on) => e.classList.toggle('hidden', !on), list = a => a.join(rtl() ? '، ' : ', '), low = s => s.charAt(0).toLocaleLowerCase(state.lang) + s.slice(1);
  // A formula in words. In Arabic the whole line runs from right to left, sign by sign.
  const flow = s => (!rtl() ? s : s.replace(/[\u2066\u2069]/g, '').replace(/(^| )\(/g, '$1\u0002(').split(/( [=×÷−] |\u0002\(|\)(?= |$))/).map((x, i) => (i % 2 ? '\u200f' + x.replace('\u0002', '') + '\u200f' : I18N.isolate(x, state.lang))).join(''));
  const UNIT = { count: '', height: 'cm', span: 'cm' }, unit = (v, u) => ltr(v + (u ? '\u00a0' + u : ''));
  const said = v => t('say.' + v), amount = (v, i) => (i === 'look' ? said(v) : unit(String(Number((Math.round(v / K.STEP[i]) * K.STEP[i]).toFixed(2))), UNIT[i])), typed = (v, i) => (i === 'look' ? said(v) : unit(String(v), UNIT[i]));

  // ---------- names ----------
  const FIELDS = { cross: ['trait', 'a', 'b'], dish: ['from'], family: ['way', 'view'], class: ['feature', 'size'] };
  const LISTS = { trait: Object.keys(K.PAIRS), from: ['pure', 'f1', 'back'], way: K.WAYS, view: ['signs', 'genes'], feature: ['height', 'hand', 'blood', 'tongue'], size: [25, 100, 1000] };
  const fields = () => (exam() ? prac().fields : FIELDS[kind()].map(f => [f, LISTS[f] || K.PAIRS[w().trait]]));
  const see = v => (typeof v === 'number' ? ltr(K.band(state.exam.h.base, v)) : /^[ABO]+$/.test(v) ? t('see.blood', { u: v }) : t('see.' + v));
  function chip(f, v) {   // the large sign and the small words on a button
    if (f === 'tray') return letter(v) ? [v, v + ' × yy'] : [String(v), 'F2']; if (f === 'who') return [K.name(v), '']; if (f === 'a' || f === 'b') return [v, t('look.' + K.looks(w().trait, v))];
    return f === 'size' ? [String(v), ''] : f === 'see' ? (typeof v === 'number' ? [K.band(state.exam.h.base, v), ''] : ['', see(v)]) : ['', t((f === 'way' ? 'a' : f) + '.' + v)];
  }
  function didText(id, r) {   // what was looked at for one row, in words
    const x = r.w; return { peas: () => (letter(x.tray) ? ltr(x.tray + ' × yy') : t('tray', { n: x.tray })), two: () => t('dish.' + x.dish), family: () => ltr(K.name(x.who).replace('-', '\u2011')), heights: () => see(x.see), kinds: () => see(x.see) }[id]();
  }

  // ---------- the bench ----------
  function bench() {   // everything the picture and the science need to know
    const c = cur(), k = kind(), x = w(), e = state.exam;
    if (exam()) return Object.assign(prac().bench(e.h, x, 1), { n: 1, secret: true }, k === 'family' ? { known: known(e) } : k === 'cross' ? { no: x.tray } : {});
    return Object.assign({ kind: k, seed: c.seed, n: c.n, q: c.q, busy: c.busy }, x, k === 'family' ? { people: K.family(x.way, c.seed) } : {});
  }
  const known = e => Object.fromEntries(e.rows.map(r => [r.w.who, r.read]));   // the family tree that the student has drawn so far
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
    const dt = Math.min(0.1, Math.max(0, (now - lastTime) / 1000)), c = cur(); lastTime = now;
    if (c.busy) { c.q = Math.min(1, c.q + dt / (calm ? 0.3 : 1.6)); if (c.q >= 1) { finish(c); everything(); } }
    const b = bench(), table = D.board(b) + scene.w; if (roomFor !== table) { roomFor = table; D.room(bg, scene, D.board(b)); }
    ctx.clearRect(0, 0, scene.w, scene.h); D.bench(ctx, scene, b); if (c.busy) requestAnimationFrame(tick); else asked = false;
  }
  function go() {   // other seeds, another family or another class
    const c = cur(); if (c.busy) return; c.seed = chance(); if (still(kind())) c.n = 1; else { c.busy = true; c.q = 0; c.n = 0; } everything();
    if (dom.bench.getBoundingClientRect().top < 0) window.scrollTo({ top: Math.max(0, dom.bench.getBoundingClientRect().top + window.scrollY - 60), behavior: calm ? 'auto' : 'smooth' });   // on a phone the bench may be out of sight
  }
  function choose(f, v) {
    const c = cur(), x = w(); if (c.busy || x[f] === v) return;
    if (f === 'trait') ['a', 'b'].forEach(k => { x[k] = K.PAIRS[v][K.PAIRS[x.trait].indexOf(x[k])]; }); x[f] = v; if (!exam() && !still(kind())) c.n = 0; everything();
  }
  // The reason in words, for Explore Mode
  function why(b) {
    if (!b.n) return null; if (b.kind !== 'cross') return t('why.' + b.kind + '.' + (b.from || b.way || b.feature));
    const [i, j] = [b.a, b.b].map(p => K.PAIRS[b.trait].indexOf(p)).sort(), key = i === j ? (i === 1 ? 'three' : 'pure') : i === 0 && j === 2 ? 'first' : b.trait === 'flower' || i === 1 ? 'half' : 'hidden';
    return t('why.' + (b.trait === 'flower' && key !== 'pure' ? 'flower' : 'cross') + '.' + key, { a: b.trait === 'shape' ? 'r' : 'y', b: b.trait === 'shape' ? 'R' : 'Y' });
  }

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
    show(dom.btnGo, !exam()); dom.btnGo.textContent = t('go.' + k); dom.btnGo.disabled = c.busy;
    dom.hint.textContent = t(exam() ? (i === 'look' ? 'hintSign' : 'hintRead') : 'hint.' + k); dom.real.textContent = t('real.' + k);
    // Explore Mode says what there is to see, and why. In Practical Mode the student counts and reads.
    const ready = !c.busy && c.n, reason = !exam() && ready ? why(b) : null, two = reason && (k === 'cross' ? K.counts(b).map(([l, n]) => [t('look.' + l), n]) : k === 'dish' ? K.DISHES.map(d => [t('dish.' + d), K.dishes(b)[d]]) : null);
    const told = exam() && open() && state.exam.told ? [[t('read.' + readKey(b)), amount(K.reading(b), i)]] : two || [], sum = k === 'cross' && two && two.length === 2 && two[1][1] ? two[0][1] + ' ÷ ' + two[1][1] + ' = ' + (two[0][1] / two[1][1]).toFixed(1) : null;
    dom.seen.replaceChildren(...(told.length ? [el('ul', {}, ...told.map(([a, n]) => el('li', { textContent: a + ': ' + n })))] : []), ...(sum ? [el('span', { className: 'num', textContent: ltr(sum) })] : []), ...(reason ? [el('p', { textContent: reason })] : []));
    wake();
  }
  const readKey = b => { const i = K.inst(b); return i === 'count' ? b.kind : i; };
  function renderEntry() {
    const e = state.exam; show(dom.entry, exam() && e.step === 2); if (!exam()) return;
    const b = bench(), i = K.inst(b), look = i === 'look'; dom.doing.textContent = didText(e.id, { w: e.w, n: 1 }); dom.readLabel.textContent = t('read.' + readKey(b)) + (UNIT[i] ? ' (' + ltr(UNIT[i]) + ')' : ''); show(dom.inRead, !look); show(dom.selRead, look); dom.readLabel.htmlFor = look ? 'selRead' : 'inRead';
    if (look) { const list = K.says(b), was = dom.selRead.value; dom.selRead.replaceChildren(new Option(t('pick'), ''), ...list.map(v => new Option(said(v), v))); dom.selRead.value = list.includes(was) ? was : ''; }
    dom.chkText.textContent = t(look ? 'chkLook' : 'chkRead'); dom.chkRead.checked = e.told;
  }
  function everything() { renderBench(); renderEntry(); renderExam(); }
  function applyLanguage() { I18N.apply(STR, state.lang); document.title = I18N.plain(STR, state.lang, 'appTitle'); everything(); }

  // ---------- the graph: a histogram of the heights, or the family tree that the student has drawn ----------
  function drawGraph() {
    const e = state.exam, on = exam() && e.step === 3 && !!prac().graph; show(dom.graphBox, on); if (!on) return;
    const cv = dom.graph, W = cv.clientWidth || 320, H = Math.round(Math.min(300, W * 0.74)), r = Math.min(2, window.devicePixelRatio || 1), c = cv.getContext('2d'); cv.width = W * r; cv.height = H * r; cv.style.height = H + 'px'; c.setTransform(r, 0, 0, r, 0, 0);
    dom.graphText.textContent = t('graph.' + e.id); cv.setAttribute('aria-label', t('graph.' + e.id)); if (e.id === 'family') { c.fillStyle = '#fffdf6'; c.fillRect(0, 0, W, H); c.scale(W / 390, W / 390); D.tree(c, 2, 4, 386, 390 * H / W - 8, { known: known(e) }); return; }
    const pts = E.points(e.id, e.rows, e.h), top = Math.max(10, ...pts.map(p => p[1] || 0)), x0 = 32, x1 = W - 12, y0 = 16, y1 = H - 36, wide = (x1 - x0) / pts.length, Y = v => y1 - v / top * (y1 - y0);
    const rule = (a, b, d, f, col, wd) => { c.strokeStyle = col; c.lineWidth = wd; c.beginPath(); c.moveTo(a, b); c.lineTo(d, f); c.stroke(); }, word = (s, x, y, al) => { c.fillStyle = '#10282f'; c.font = '600 13px "OL Barlow", sans-serif'; c.textAlign = al; c.textBaseline = 'middle'; c.fillText(s, x, y); };
    c.fillStyle = '#fffdf6'; c.fillRect(0, 0, W, H); for (let v = 0; v <= top; v += 2) { rule(x0, Y(v), x1, Y(v), 'rgba(15,92,107,.22)', 1); word(String(v), x0 - 7, Y(v), 'right'); }
    pts.forEach(([from, n], i) => { const x = x0 + wide * i; if (n > 0) { c.fillStyle = '#4aa3a0'; c.fillRect(x, Y(n), wide, y1 - Y(n)); c.strokeStyle = '#0f5c6b'; c.lineWidth = 1.5; c.strokeRect(x, Y(n), wide, y1 - Y(n)); } word(String(from), x, y1 + 13, 'center'); }); word(String(pts[6][0] + K.WIDE), x1, y1 + 13, 'center');
    rule(x0, y1, x1, y1, '#10282f', 2); word('cm', x1, y1 + 28, 'right');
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
    const e = state.exam, look = instOf(e, e.w) === 'look', v = (look ? dom.selRead : dom.inRead).value.trim();
    if (v === '' || (!look && !Number.isFinite(Number(v)))) { toast(t(look ? 'toastSee' : 'toastRead')); return; }
    const row = E.row(e.id, e.h, e.w, e.n, look ? v : Number(v)); if (E.kept(e.rows).some(r => E.same([r.w, r.n, r.read], [row.w, row.n, row.read]))) { toast(t('toastSame')); return; }
    e.rows.push(row); { const [f, list] = prac().fields[0], next = list.find(x => !e.rows.some(r => r.w[f] === x)); if (next != null) e.w[f] = next; } dom.inRead.value = ''; dom.selRead.value = ''; e.result = null; setLimit(); everything(); toast(t('toastRow', { n: e.rows.length }));
  }
  function undo() { const e = state.exam; e.rows.pop(); e.result = null; setLimit(); everything(); }
  function submit() { const e = state.exam; if (prac().ask(e.h).some(([q]) => e.answers[q] == null || e.answers[q] === '')) { toast(t('toastAnswers')); return; } e.result = Object.assign({}, e.answers); renderExam(); }

  const label = q => t('ask.' + state.exam.id + '.' + q);
  const choice = (q, v) => (RATIO[v] ? ltr(RATIO[v]) : letter(q) ? v : /^\d+$/.test(v) ? ltr(K.band(Number(v), 0)) : t('a.' + v)), showAnswer = m => (m.num ? unit(m.truth.toFixed(m.digits), m.unit) : choice(m.id, m.truth)), showGot = m => (m.num ? unit(String(Number(m.got)).replace('-', '−'), m.unit) : choice(m.id, m.got));
  const given = e => (e.id === 'two' ? t('first.' + e.h.first) : e.id === 'family' ? t('married') : '');   // what the student is told about the plants or the family
  const steps = e => [given(e), ...t('calc.' + e.id).split('|').map(x => flow(x.trim()))].filter(Boolean);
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
    dom.measText.textContent = [given(e), t('meas.' + e.id)].filter(Boolean).join(' ');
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
  const heads = id => ['#', t('colDid'), t(looks(state.exam) ? 'read.look' : 'colRead')], looks = e => instOf(e, e.w) === 'look', cells = (e, r, i) => [String(i + 1), didText(e.id, r), typed(r.read, instOf(e, r.w))];
  function helpText(h) { return t('helpWith', { h: t(h.k, { u: h.u && ltr(String(h.u)), n: h.n && ltr(h.n), w: h.w && low(t(h.w)) }) }); }
  function verdicts() {
    const e = state.exam, x = Object.assign({}, e, { answers: e.result }), marks = E.mark(x);
    const lines = marks.map(m => {
      const out = m.right ? [t(!m.proved ? 'fbLucky' : m.know ? 'fbRight' : 'fbProved')] : [t(m.num ? 'fbWrote' : 'fbWrong', { b: showGot(m) }), m.own ? t('fbFollows') : m.proved && !m.num && !m.know ? t('fbCheck') : null]; if (!m.proved) out.push(helpText(m.help));
      return { title: label(m.id) + (/[?؟]$/.test(label(m.id)) ? ' ' : ': ') + showAnswer(m), out: out.filter(Boolean) };
    });
    const notes = [], kept = E.kept(e.rows); e.rows.forEach((r, n) => { if (r.ok || !kept.includes(r)) return; const i = instOf(e, r.w); notes.push(t(i === 'look' ? 'fbSaw' : i === 'count' ? 'fbCount' : 'fbRow', { r: n + 1, a: i === 'look' ? low(typed(r.read, i)) : typed(r.read, i), b: i === 'look' ? low(amount(r.truth, i)) : amount(r.truth, i) })); });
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
      id: e.id, title: t('p.' + e.id), aim: t('aim.' + e.id), notes: [], graphs: prac().graph ? [dom.graph.toDataURL()] : [], tables: [{ heads: heads(e.id), rows: e.rows.map((r, i) => cells(e, r, i)) }],
      calc: steps(e), results: marks.map(m => [[label(m.id), showGot(m)], [t('fbTrue'), showAnswer(m)]])
    };
  }
  function labSheet() {
    const e = state.exam, v = verdicts(), out = [t('p.' + e.id), t('aim.' + e.id), '', heads(e.id).join('\t')]; e.rows.forEach((r, i) => out.push(cells(e, r, i).join('\t')));
    out.push(''); v.lines.forEach(x => out.push(x.title, ...x.out.map(o => '  ' + o))); out.push('', ...v.notes.map(n => '- ' + n)); return out.join('\n');
  }
  function setMode(mode, practical) {
    const c = cur(); if (c && c.busy) finish(c);
    if (mode === 'exam' && (!state.exam || practical)) newExam(practical || 'peas');
    state.mode = mode; document.body.dataset.mode = mode;
    [[dom.tabExplore, mode !== 'exam'], [dom.tabExam, mode === 'exam']].forEach(([b, on]) => { b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); });
    everything();
  }

  // ---------- start ----------
  function bind() {
    dom.langSelect.addEventListener('change', e => { state.lang = e.target.value; I18N.save(state.lang); applyLanguage(); });
    [dom.tabExplore, dom.tabExam].forEach(b => b.addEventListener('click', () => { if (state.mode !== b.dataset.mode) setMode(b.dataset.mode); }));
    dom.selKind.onchange = () => { Object.assign(state.free, { kind: dom.selKind.value, n: still(dom.selKind.value) ? 1 : 0, q: 0, busy: false }); everything(); }; dom.btnGo.onclick = go;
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
    name: 'traits', v: 1, link: wanted, explore: !!link && link[1] === 'try', pack: () => state.exam && { exam: settled(state.exam) },
    open(work, on) { if (!P[work.exam.id]) throw new Error('unknown practical'); state.exam = work.exam; if (on) setMode('exam'); else renderExam(); },
    again() { newExam(state.exam.id); everything(); toast(t('toastNew')); }
  });
  if (wanted && !opened) setMode('exam', wanted);

  const SON = 1 + Array.from({ length: 999 }, (_, i) => K.family('xlinked', i + 1)).findIndex(f => f.III2.has && !f.III1.has && f.II4.has && !f.II3.man);   // a family in which the boy III-2 has the feature

  // ---------- Discover: puzzles for ages 9 to 14, on the same bench ----------
  const lay = (kind, x, seed) => { const f = fresh(kind); Object.assign(f.w[kind], x); if (seed) f.seed = seed; state.free = f; everything(); }, over = () => !state.free.busy && state.free.n === 1, kids = () => K.square(w().trait, w().a, w().b);
  const PUZZLES = [
    { id: 'hidden', hide: '.row-trait, #seen p', set: () => lay('cross', { trait: 'colour', a: 'YY', b: 'YY' }), check: () => (!over() ? 'd.cross.no' : w().a === 'yy' || w().b === 'yy' ? 'd.hidden.look' : kids().includes('yy') ? null : 'd.hidden.none') },
    { id: 'pink', hide: '.row-trait, #seen p', set: () => lay('cross', { trait: 'flower', a: 'RW', b: 'RW' }), check: () => (!over() ? 'd.cross.no' : kids().every(p => p === 'RW') ? null : 'd.pink.mixed') },
    { id: 'gaps', ask: 3, right: 1, need: 3, hide: '.row-size, #seen', set: () => lay('class', { feature: 'blood', size: 100 }), tested: () => (w().feature === 'height' ? null : w().feature) },
    { id: 'carrier', ask: 3, right: 1, need: 1, hide: '.row-way, #seen, #btnGo', set: () => lay('family', { way: 'xlinked', view: 'signs' }, SON), tested: () => (w().view === 'genes' ? 'genes' : null) }
  ];
  window.OfflineDiscover.start({
    name: 'traits', t, safe: true, puzzles: PUZZLES, hide: '#kindBox, #real, #hint', explore: () => { if (exam()) setMode('explore'); }, open: s => { state.free = s; everything(); }, pack: () => settled(state.free)
  });
  window.traits = { state, K, E, go };   // for the browser checks
})();
