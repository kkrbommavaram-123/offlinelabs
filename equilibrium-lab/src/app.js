/* Chemical equilibrium: the choices under the bench, the notebook, Practical Mode and the puzzles.
   Numbers come from EquilibriumKernel, hidden values and marking from EquilibriumPracticals, pictures from EquilibriumDraw.
   All text comes from the JSON block with id "i18n". */
(function () {
  const K = window.EquilibriumKernel, E = window.EquilibriumPracticals, D = window.EquilibriumDraw, P = E.PRACTICALS, I18N = window.OfflineI18n;
  const STR = window.OfflinePack.unpack(JSON.parse(document.getElementById('i18n').textContent));
  const dom = {};
  document.querySelectorAll('[id]').forEach(e => { dom[e.id] = e; });
  /* What stands on a bench: kind; w: the choices, for each kind; n: 1 once the run is over; q: how far the waiting has gone; busy: it is going on.
     In Practical Mode the exam holds all of these itself, and w is one set of choices. */
  const WS = { red: { tube: 'red', add: 'iron' }, cobalt: { add: 'none', t: 20 }, ph: { liquid: 'acid', solid: 'ethanoate', g: 0 }, ester: { flask: 'one', day: 0 }, change: { thing: 'copper', stage: 'there' } };
  const MORE = { cobalt: {}, ph: { c: 0.1 }, ester: { k: 4, blank: 1.5 }, red: {}, change: {} };   // Explore Mode: what the student does not choose
  const START = { n: 0, q: 0, busy: false };
  const fresh = kind => ({ kind, w: JSON.parse(JSON.stringify(WS)), ...START });
  const state = { lang: I18N.saved(STR), mode: 'explore', free: fresh('red'), exam: null };
  const exam = () => state.mode === 'exam', prac = () => P[state.exam.id], cur = () => (exam() ? state.exam : state.free), kind = () => (exam() ? prac().kind : state.free.kind), w = () => (exam() ? state.exam.w : state.free.w[state.free.kind]);
  const open = () => !exam() || state.exam.step === 2;   // the bench can be used
  const letter = v => /^[A-DP-S]$/.test(v), looks = i => K.LOOKS[i];   // looks: what can be seen, when there is no number to read

  // ---------- text ----------
  const t = (key, vars) => I18N.text(STR, state.lang, key, vars).replace(/(\d) (?=(?:°C|mL|mol|g)(?![A-Za-z]))/g, '$1\u00a0');
  const showSheet = window.OfflineSheet.start({ t: (key, vars) => t(key, vars), data: () => sheetData() });
  const showTest = window.OfflineTest.start({   // a teacher's test (shared/testmode.js)
    name: 'equilibrium', practicals: /*@UNKNOWNS@*/, t: (key, vars) => t(key, vars), exam: () => state.exam, data: () => sheetData(), notes: () => { const v = verdicts(); return v.lines.map(x => x.title + '. ' + x.out.join(' ')).concat(v.notes); },
    make: (id, rnd) => P[id].make(rnd), begin: (id, h) => { newExam(id, h); everything(); }
  });
  function toast(msg) { dom.toast.textContent = msg; dom.toast.classList.add('show'); clearTimeout(toast.timer); toast.timer = setTimeout(() => dom.toast.classList.remove('show'), 3000); }
  function el(tag, props, ...kids) { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k != null)); return e; }
  const rtl = () => I18N.info(state.lang).dir === 'rtl', ltr = x => (rtl() && x ? '\u2066' + x + '\u2069' : x);   // a number with its unit, kept left to right inside Arabic
  const show = (e, on) => e.classList.toggle('hidden', !on), list = a => a.join(rtl() ? '، ' : ', '), low = s => s.charAt(0).toLocaleLowerCase(state.lang) + s.slice(1);
  // A formula in words. In Arabic the whole line runs from right to left, sign by sign.
  const flow = s => (!rtl() ? s : s.replace(/[\u2066\u2069]/g, '').replace(/(^| )\(/g, '$1\u0002(').split(/( [=×÷−] |\u0002\(|\)(?= |$))/).map((x, i) => (i % 2 ? '\u200f' + x.replace('\u0002', '') + '\u200f' : I18N.isolate(x, state.lang))).join(''));
  const UNIT = { shade: '', ph: '', titre: 'mL' }, DIGITS = { shade: 1, ph: 2, titre: 2 }, unit = (v, u) => ltr(v + (u ? '\u00a0' + u : ''));
  const said = (v, i) => t('say.' + i + '.' + v), typed = (v, i) => (looks(i) ? said(v, i) : unit(String(v), UNIT[i])), amount = (v, i) => (looks(i) ? said(v, i) : unit(v.toFixed(DIGITS[i]), UNIT[i]));

  // ---------- names ----------
  const FIELDS = {
    red: [['tube', K.TUBES], ['add', K.BOTTLES]], cobalt: [['add', ['none', 'acid', 'water']], ['t', E.WARM]], ph: [['liquid', ['acid', 'base']], ['solid', K.SALTS], ['g', E.GRAMS]], ester: [['flask', E.FLASKS], ['day', E.DAYS]], change: [['thing', Object.keys(K.CHANGES)], ['stage', K.STAGES]]
  };
  const fields = () => (exam() ? prac().fields : FIELDS[kind()]);
  const GROUP = { red: { add: 'type.' }, ph: { solid: 'type.' } };   // salts and bottles carry the names that the answers have
  const say = (k, f, v) => (letter(v) ? t({ tube: 'sample', solid: 'solidU', add: 'bottle' }[f], { u: v }) : t(((GROUP[k] || {})[f] || f + '.') + v));   // the words for one choice on bench k
  const chip = (f, v) => (f === 't' ? [v === 'X' ? 'X' : v + ' °C', ''] : f === 'g' ? [v + ' g', ''] : f === 'day' ? [String(v), ''] : letter(v) ? [v, ''] : ['', say(kind(), f, v)]);
  function didText(id, r) {   // what was done for one row, in words
    const x = r.w, name = f => say(P[id].kind, f, x[f]);
    return list({
      iron: () => [name('tube'), low(name('add'))], cobalt: () => [name('add'), x.t === 'X' ? t('bathX') : unit(x.t, '°C')], common: () => [name('liquid'), x.g ? low(name('solid')) + ' ' + unit(x.g, 'g') : t('nothing')],
      ester: () => [name('flask'), t('dayN', { n: x.day })], reverse: () => [name('tube'), low(name('stage'))]
    }[id]());
  }

  // ---------- the bench ----------
  const LEN = { red: 2.2, cobalt: 2.6, ph: 2.4, ester: 3, change: 3.2 };   // seconds for the waiting
  function bench() {   // everything the picture and the science need to know
    const c = cur(), x = w(), ex = exam(), name = x.tag || (ex ? { red: x.add, cobalt: x.add === 'none' ? '' : x.add, ph: x.solid, change: x.tube }[kind()] : '') || '';   // tag: a puzzle hides what is inside
    return Object.assign({ kind: kind() }, ex ? prac().bench(state.exam.h, x) : { ...MORE[kind()], ...x }, { n: c.n, q: c.q, busy: c.busy, name, bath: ex && x.t === 'X' ? 'X' : '', secret: ex || !!x.tag });
  }
  const now = () => K.inst(bench());   // the instrument to read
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
    if (c.busy) { const first = kind() === 'change' && w().stage === 'start'; c.q = Math.min(1, c.q + dt / (calm || first ? 0.3 : LEN[kind()])); if (c.q >= 1) { finish(c); everything(); } }
    if (roomFor !== scene) { roomFor = scene; D.room(bg, scene); }
    ctx.clearRect(0, 0, scene.w, scene.h); D.bench(ctx, scene, bench(), calm ? 1 : clock);
    if (c.busy) requestAnimationFrame(tick); else asked = false;
  }
  function reset() { Object.assign(cur(), START); everything(); }
  function go() {
    const c = cur(); if (c.busy) return; if (c.n) { reset(); return; }
    c.busy = true; c.q = 0; everything(); if (dom.bench.getBoundingClientRect().top < 0) window.scrollTo({ top: Math.max(0, dom.bench.getBoundingClientRect().top + window.scrollY - 60), behavior: calm ? 'auto' : 'smooth' });   // on a phone the bench may be out of sight
  }
  function choose(f, v) { const c = cur(), x = w(); if (c.busy || x[f] === v) return; x[f] = v; Object.assign(c, START); everything(); }   // another choice is a clean start
  // The reason in words, for Explore Mode
  function why(b) {
    if (!b.n) return null;
    return t('why.' + b.kind + '.' + {
      red: () => { const l = K.redLook(b); return l === 'same' ? (b.add === 'water' ? 'water' : 'alone') : l === 'darker' ? b.add : l === 'solid' && b.tube !== 'red' ? 'brown' : l; },
      cobalt: () => (b.add === 'none' ? (b.t < 20 ? 'cold' : b.t > 20 ? 'hot' : 'room') : b.add),
      ph: () => (!b.g ? b.liquid : (b.liquid === 'acid' && b.solid === 'ethanoate') || (b.liquid === 'base' && b.solid === 'ammonium') ? b.solid : 'none'),
      ester: () => (b.flask === 'blank' ? 'blank' : b.day >= 7 ? (b.flask === 'one' ? 'still' : b.flask) : b.day ? 'go' : 'start'),
      change: () => (b.stage === 'start' ? 'start' : b.thing + '.' + b.stage)
    }[b.kind]());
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
    const c = cur(), k = kind(), b = bench(), x = w(), i = K.inst(b);
    place(); show(dom.tools, open()); show(dom.kindBox, !exam());
    dom.selKind.replaceChildren(...Object.keys(FIELDS).map(v => new Option(t('kind.' + v), v))); dom.selKind.value = state.free.kind;
    const held = [...dom.live.querySelectorAll('button')].indexOf(document.activeElement);   // for students who use the keyboard
    dom.live.replaceChildren(...fields().map(([f, v]) => chips(f, v, x[f])));
    dom.live.querySelectorAll('button').forEach((e, j) => { e.disabled = c.busy; if (j === held) e.focus({ preventScroll: true }); });
    dom.btnGo.textContent = t(c.n ? 'btnAgain' : k === 'change' ? 'stage.' + x.stage : 'go.' + k); dom.btnGo.disabled = c.busy;
    dom.hint.textContent = t(c.busy ? 'hintWait' : exam() ? (c.n ? (looks(i) ? 'hintLook' : 'hintRead') : 'hintGo') : 'hint.' + k); dom.real.textContent = t('real.' + k);
    // Explore Mode says what the instruments show, and why. In Practical Mode the student reads them.
    const ready = !c.busy && c.n, told = ready && (!exam() || state.exam.told) ? (looks(i) ? '' : t('read.' + i).replace(/\s*[(（].*$/, '') + ': ') + amount(K.reading(b), i) : null, reason = !exam() && ready ? why(b) : null;
    dom.seen.replaceChildren(...(told ? [el('ul', {}, el('li', { textContent: told }))] : []), ...(reason ? [el('p', { textContent: reason })] : []));
    wake();
  }
  function renderEntry() {
    const e = state.exam; show(dom.entry, exam() && e.step === 2); if (!exam()) return;
    const i = now(), look = !!looks(i); dom.doing.textContent = didText(e.id, { w: e.w }); dom.readLabel.textContent = t('read.' + i); show(dom.inRead, !look); show(dom.selRead, look); dom.readLabel.htmlFor = look ? 'selRead' : 'inRead';
    if (look) { const list = looks(i), was = dom.selRead.value; dom.selRead.replaceChildren(new Option(t('pick'), ''), ...list.map(v => new Option(said(v, i), v))); dom.selRead.value = list.includes(was) ? was : ''; }
    dom.chkText.textContent = t(look ? 'chkLook' : 'chkRead'); dom.chkRead.checked = e.told; dom.btnLog.disabled = e.busy;
  }
  function everything() { renderBench(); renderEntry(); renderExam(); }
  function applyLanguage() { I18N.apply(STR, state.lang); document.title = I18N.plain(STR, state.lang, 'appTitle'); everything(); }

  // ---------- the graph ----------
  // wide, tall: the end of each axis;  dx, dy: a number stands at each of these steps;  fx, fy: lines to each step;  x, y: what the axes show;  sets: the lines and their colours
  const AXES = {
    cobalt: { wide: 90, tall: 10, dx: 10, dy: 1, fx: 5, fy: 2, x: 'T (°C)', y: '0–10', sets: [['none', '#c4126a']] },
    ester: { wide: 10, tall: 45, dx: 1, dy: 5, fx: 1, fy: 5, x: 't (d)', y: 'V (mL)', sets: [['one', '#c4126a'], ['two', '#1f5fa8'], ['three', '#2c7a3f'], ['blank', '#6b5b45']] }
  };
  function drawGraph() {
    const e = state.exam, on = exam() && e.step === 3 && !!prac().graph; show(dom.graphBox, on); if (!on) return;
    dom.graphText.textContent = t('graph.' + e.id); dom.graph.setAttribute('aria-label', t('graph.' + e.id));
    const cv = dom.graph, W = cv.clientWidth || 320, H = Math.round(Math.min(380, W * 0.86)), r = Math.min(2, window.devicePixelRatio || 1), c = cv.getContext('2d'); cv.width = W * r; cv.height = H * r; cv.style.height = H + 'px'; c.setTransform(r, 0, 0, r, 0, 0);
    const a = AXES[e.id], sets = a.sets.map(([f, col]) => [E.points(e.id, e.rows, f), col]), h = E.level(e.id, e.h, e.rows), top = a.tall;
    const x0 = 40, x1 = W - 14, y0 = 26, y1 = H - 38, X = v => x0 + v / a.wide * (x1 - x0), Y = v => y1 - v / top * (y1 - y0), num = v => String(Number(v.toFixed(1)));
    const rule = (p, q, col, wd) => { c.strokeStyle = col; c.lineWidth = wd; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.stroke(); }, word = (s, x, y, al) => { c.fillStyle = '#10282f'; c.font = '600 13px "OL Barlow", sans-serif'; c.textAlign = al; c.textBaseline = 'middle'; c.fillText(s, x, y); };
    c.fillStyle = '#fffdf6'; c.fillRect(0, 0, W, H);
    for (let i = 0; i <= Math.round(a.wide / a.dx) * a.fx; i++) { const v = i * a.dx / a.fx; rule([X(v), y0], [X(v), y1], i % a.fx ? 'rgba(15,92,107,.12)' : 'rgba(15,92,107,.32)', 1); if (i % a.fx === 0) word(num(v), X(v), y1 + 13, 'center'); }
    for (let i = 0; i <= Math.round(top / a.dy) * a.fy; i++) { const v = i * a.dy / a.fy; rule([x0, Y(v)], [x1, Y(v)], i % a.fy ? 'rgba(15,92,107,.12)' : 'rgba(15,92,107,.32)', 1); if (i % a.fy === 0) word(num(v), x0 - 7, Y(v), 'right'); }
    rule([x0, y0], [x0, y1], '#10282f', 1.6); rule([x0, y1], [x1, y1], '#10282f', 1.6);
    sets.forEach(([pts, col]) => {
      c.strokeStyle = col; c.lineWidth = 2; c.beginPath(); pts.forEach((p, i) => { i ? c.lineTo(X(p[0]), Y(p[1])) : c.moveTo(X(p[0]), Y(p[1])); }); c.stroke();
      pts.forEach(p => { c.fillStyle = col; c.beginPath(); c.arc(X(p[0]), Y(p[1]), 4.5, 0, Math.PI * 2); c.fill(); });
    });
    if (Number.isFinite(h)) { c.setLineDash([7, 5]); rule([x0, Y(h)], [x1, Y(h)], '#10282f', 1.8); c.setLineDash([]); word('X', x1 - 4, Y(h) - 10, 'right'); }
    word(a.x, x1, y1 + 29, 'right'); word(a.y, 6, 11, 'left');
  }

  // ---------- Practical Mode ----------
  function newExam(id, given) {
    const h = given || P[id].make(Math.random);
    state.exam = { id, run: Math.random(), h, step: 0, maxStep: 0, pred: null, setup: null, checked: null, passed: false, helped: false, told: false, w: Object.fromEntries(P[id].fields.map(([f, v]) => [f, v[0]])), ...START, rows: [], answers: {}, result: null };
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
    const e = state.exam, look = !!looks(now()), v = (look ? dom.selRead : dom.inRead).value.trim();
    if (e.busy) { toast(t('toastWait')); return; } if (!e.n) { toast(t('toastDo')); return; } if (v === '' || (!look && !Number.isFinite(Number(v)))) { toast(t(look ? 'toastSee' : 'toastRead')); return; }
    const row = E.row(e.id, e.h, e.w, look ? v : Number(v)); if (E.kept(e.rows).some(r => E.same([r.w, r.read], [row.w, row.read]))) { toast(t('toastSame')); return; }
    e.rows.push(row); dom.inRead.value = ''; dom.selRead.value = ''; e.result = null; setLimit(); everything(); toast(t('toastRow', { n: e.rows.length }));
  }
  function undo() { const e = state.exam; e.rows.pop(); e.result = null; setLimit(); everything(); }
  function submit() { const e = state.exam; if (prac().ask(e.h).some(([q]) => e.answers[q] == null || e.answers[q] === '')) { toast(t('toastAnswers')); return; } e.result = Object.assign({}, e.answers); renderExam(); }

  const label = q => t('ask.' + state.exam.id + '.' + (letter(q) ? 'u' : q), { u: q });
  const choice = (q, v) => (q === 'acid' && letter(v) ? t('bottle', { u: v }) : t((letter(q) && state.exam.id !== 'reverse' ? 'type.' : 'a.') + v)), showAnswer = m => (m.num ? unit(m.truth.toFixed(m.digits), m.unit) : choice(m.id, m.truth)), showGot = m => (m.num ? unit(String(Number(m.got)).replace('-', '−'), m.unit) : choice(m.id, m.got));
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
    dom.calcText.replaceChildren(...t('calc.' + e.id).split('|').map(x => el('span', { className: 'calc-line', textContent: flow(x.trim()) }))); drawGraph();
    if (dom.answers.dataset.run !== String(e.run) + state.lang) {   // the boxes stay while the student types
      dom.answers.dataset.run = String(e.run) + state.lang;
      dom.answers.replaceChildren(...ask.map(([q, a]) => {
        const id = 'ans-' + q, num = typeof a === 'string', x = num ? el('input', { className: 'input-ctrl', id, type: 'number', step: 'any' }) : el('select', { className: 'input-ctrl', id }, new Option(t('pick'), ''), ...a.map(v => new Option(choice(q, v), v)));
        x.oninput = () => { e.answers[q] = x.value; }; return el('div', { className: 'field' }, el('label', { className: 'field-label', htmlFor: id, textContent: label(q) + (num && a ? ' (' + ltr(a) + ')' : '') }), x);
      }));
    }
    ask.forEach(([q]) => { const x = document.getElementById('ans-' + q); if (x !== document.activeElement) x.value = e.answers[q] == null ? '' : e.answers[q]; });
    show(dom.examFeedback, !!e.result); show(dom.afterSubmit, !!e.result); if (e.result) renderFeedback();
    showSheet(e.result ? e.id : null); showTest();
  }
  const heads = () => ['#', t('colDid'), t('colRead')], instOf = (e, r) => K.inst(E.run(e.id, e.h, r.w));
  const cells = (e, r, i) => [String(i + 1), didText(e.id, r), typed(r.read, instOf(e, r))];
  function helpText(h) { return t('helpWith', { h: t(h.k, { u: h.u, t: h.t, w: h.stage ? low(t('stage.' + h.stage)) : h.flask ? low(t('flask.' + h.flask)) : h.liquid ? low(t('liquid.' + h.liquid)) : '' }) }); }
  function verdicts() {
    const e = state.exam, x = Object.assign({}, e, { answers: e.result }), marks = E.mark(x), kept = E.kept(e.rows);
    const lines = marks.map(m => {
      const out = m.right ? [t(!m.proved ? 'fbLucky' : m.know ? 'fbRight' : 'fbProved')] : [t(m.num ? 'fbWrote' : 'fbWrong', { b: showGot(m) }), m.own ? t('fbFollows') : m.proved && !m.num && !m.know ? t('fbCheck') : null]; if (!m.proved) out.push(helpText(m.help));
      return { title: label(m.id) + (/[?؟]$/.test(label(m.id)) ? ' ' : ': ') + showAnswer(m), out: out.filter(Boolean) };
    });
    const notes = []; e.rows.forEach((r, n) => {
      if (r.ok || !kept.includes(r)) return; const i = instOf(e, r), v = { r: n + 1, a: typed(r.read, i), b: r.truth == null ? '' : amount(r.truth, i) };
      if (!K.near(i, r.read, r.truth)) notes.push(t(looks(i) ? 'fbSaw' : 'fbRow', looks(i) ? { ...v, a: low(v.a), b: low(v.b) } : v));
    });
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
      calc: t('calc.' + e.id).split('|').map(x => flow(x.trim())), results: marks.map(m => [[label(m.id), showGot(m)], [t('fbTrue'), showAnswer(m)]])
    };
  }
  function labSheet() {
    const e = state.exam, v = verdicts(), out = [t('p.' + e.id), t('aim.' + e.id), '', heads(e.id).join('\t')]; e.rows.forEach((r, i) => out.push(cells(e, r, i).join('\t')));
    out.push(''); v.lines.forEach(x => out.push(x.title, ...x.out.map(o => '  ' + o))); out.push('', ...v.notes.map(n => '- ' + n)); return out.join('\n');
  }
  function setMode(mode, practical) {
    const c = cur(); if (c && c.busy) finish(c);
    if (mode === 'exam' && (!state.exam || practical)) newExam(practical || 'iron');
    state.mode = mode; document.body.dataset.mode = mode;
    [[dom.tabExplore, mode !== 'exam'], [dom.tabExam, mode === 'exam']].forEach(([b, on]) => { b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); });
    everything();
  }

  // ---------- start ----------
  function bind() {
    dom.langSelect.addEventListener('change', e => { state.lang = e.target.value; I18N.save(state.lang); applyLanguage(); });
    [dom.tabExplore, dom.tabExam].forEach(b => b.addEventListener('click', () => { if (state.mode !== b.dataset.mode) setMode(b.dataset.mode); }));
    dom.selKind.onchange = () => { Object.assign(state.free, START, { kind: dom.selKind.value }); everything(); }; dom.btnGo.onclick = go;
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
  const still = c => Object.assign({}, c, c.busy ? { busy: false, q: 0, n: 1 } : {});   // after a reload a waiting is over
  // Raise v when the shape of state.exam changes, so that older saved work is not opened.
  const opened = window.OfflineSave.start({
    name: 'equilibrium', v: 1, link: wanted, explore: !!link && link[1] === 'try', pack: () => state.exam && { exam: still(state.exam) },
    open(work, on) { if (!P[work.exam.id]) throw new Error('unknown practical'); state.exam = work.exam; if (on) setMode('exam'); else renderExam(); },
    again() { newExam(state.exam.id); everything(); toast(t('toastNew')); }
  });
  if (wanted && !opened) setMode('exam', wanted);

  // ---------- Discover: puzzles for ages 9 to 14, on the same bench ----------
  const lay = (kind, x) => { const f = fresh(kind); Object.assign(f.w[kind], x); state.free = f; everything(); }, over = () => !state.free.busy && state.free.n === 1;
  const PUZZLES = [
    { id: 'mood', hide: '#seen p', set: () => lay('cobalt', { add: 'none', t: 0 }), check: () => { const b = bench(); return !over() ? 'd.mood.no' : K.blue(b) >= 8 ? null : 'd.mood.pink'; } },
    { id: 'fade', hide: '.row-tube, #seen p', set: () => lay('red', { tube: 'red', add: 'water' }), check: () => { const b = bench(); return !over() ? 'd.fade.no' : K.redLook(b) === 'solid' ? null : K.redLook(b) === 'same' ? 'd.fade.same' : 'd.fade.darker'; } },
    { id: 'return', mix: ['copper', 'carbonate', 'sugar'], hide: '.row-thing, #seen p', set: (thing, tag) => lay('change', { thing, stage: 'there', tag }), tested: () => (over() && w().stage === 'back' ? 'yes' : null) },
    { id: 'softer', mix: ['ethanoate', 'ammonium', 'salt'], hide: '.row-liquid, .row-solid, #seen p', set: (solid, tag) => lay('ph', { liquid: 'acid', solid, g: 0, tag }), tested: () => (over() && w().g > 0 ? 'yes' : null) }
  ];
  window.OfflineDiscover.start({
    name: 'equilibrium', t, safe: true, puzzles: PUZZLES, hide: '#kindBox, #real, #hint', explore: () => { if (exam()) setMode('explore'); }, open: s => { state.free = s; everything(); }, pack: () => still(state.free)
  });
  window.equilibrium = { state, K, E, go };   // for the browser checks
})();
