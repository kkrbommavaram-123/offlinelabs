/* Plan an experiment: the plan editor, the helper who carries the plan out, the notebook, Practical Mode and the puzzles.
   What happens comes from PlanKernel, hidden values and marking from PlanPracticals, pictures from PlanDraw.
   All text comes from the JSON block with id "i18n". */
(function () {
  const K = window.PlanKernel, E = window.PlanPracticals, D = window.PlanDraw, P = E.PRACTICALS, I18N = window.OfflineI18n;
  const STR = window.OfflinePack.unpack(JSON.parse(document.getElementById('i18n').textContent));
  const dom = {};
  document.querySelectorAll('[id]').forEach(e => { dom[e.id] = e; });
  const copy = x => JSON.parse(JSON.stringify(x));
  // Explore Mode starts with a careless plan: the helper can carry it out, but there is something to repair
  const CARELESS = { cool: { keep: [], times: 'once' }, lamp: { vary: 'lamps' }, wind: { keep: ['light'], wait: 'hurry' }, dough: { levels: 'three', keep: ['warm'], times: 'once' }, solub: { steps: ['water', 'lot', 'filter', 'left'] }, make: { steps: ['acid', 'pinch', 'filter', 'dry'] } };
  const START = { n: 0, q: 0, busy: false, sel: null };   // n: 1 once the helper has finished; q: how far the work has gone; sel: the run that is looked at
  const fresh = (id, plan) => ({ id, h: P[id].make(Math.random), plan: Object.assign(K.sound(id), copy(plan || CARELESS[id])), ...START });
  const state = { lang: I18N.saved(STR), mode: 'explore', free: fresh('cool'), exam: null };
  const exam = () => state.mode === 'exam', cur = () => (exam() ? state.exam : state.free);
  const did = c => K.carry(c.id, c.h, c.plan), open = () => !exam() || state.exam.step === 2;   // open: the bench can be used

  // ---------- text ----------
  const t = (key, vars) => I18N.text(STR, state.lang, key, vars).replace(/((?:\d+ )?)°\u2066C\u2069/g, '\u2066$1°C\u2069').replace(/(\d) (?=(?:°C|cm³|mL|mol|mm|m|g|s|V|%|000)(?![A-Za-z]))/g, '$1\u00a0');
  const tx = key => t(key, { T: cur().h.t });   // some lines name the temperature that the task asks for
  const showSheet = window.OfflineSheet.start({ t: (key, vars) => t(key, vars), data: () => sheetData() });
  const showTest = window.OfflineTest.start({   // a teacher's test (shared/testmode.js)
    name: 'plan', practicals: /*@UNKNOWNS@*/, t: (key, vars) => t(key, vars), exam: () => state.exam, data: () => sheetData(), notes: () => { const v = verdicts(); return [v.marks, ...v.lines.map(x => x.title + '. ' + x.out.join(' ')), ...v.repair, ...v.notes]; },
    make: (id, rnd) => P[id].make(rnd), begin: (id, h) => { newExam(id, h); everything(); }
  });
  function toast(msg) { dom.toast.textContent = msg; dom.toast.classList.add('show'); clearTimeout(toast.timer); toast.timer = setTimeout(() => dom.toast.classList.remove('show'), 3000); }
  function el(tag, props, ...kids) { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k != null)); return e; }
  const rtl = () => I18N.info(state.lang).dir === 'rtl', ltr = x => (rtl() && x ? '\u2066' + x + '\u2069' : x);   // a number with its unit, kept left to right inside Arabic
  const show = (e, on) => e.classList.toggle('hidden', !on), list = a => a.join(rtl() ? '؛ ' : '; ');
  // A formula in words. In Arabic the whole line runs from right to left, sign by sign.
  const flow = s => (!rtl() ? s : s.replace(/[\u2066\u2069]/g, '').replace(/(^| )\(/g, '$1\u0002(').split(/( [=×÷−] |\u0002\(|\)(?= |$))/).map((x, i) => (i % 2 ? '\u200f' + x.replace('\u0002', '') + '\u200f' : I18N.isolate(x, state.lang))).join(''));
  const unit = (v, u) => ltr(v + (u ? '\u00a0' + u : '')), UNIT = { watch: 's', thermo: '°C', volt: 'V', amp: 'A', bubble: 'mm', dough: 'mm', balance: 'g' }, DIGITS = { watch: 0, thermo: 1, volt: 2, amp: 3, bubble: 0, dough: 0, balance: 1 };
  const bare = s => s.replace(/\s*[(（][^()（）]*[)）]$/, '');   // a label without its unit
  // The same order every time, but never the sound choices first
  const mixed = (where, l) => { const n = v => [...(where + v)].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 9973, 7); return l.slice().sort((a, b) => n(a) - n(b)); };

  // ---------- names ----------
  const COMMON = ['times'], label = (id, f) => t('f.' + (COMMON.includes(f) || ['keep', 'table', 'end', 'steps'].includes(f) ? f : id + '.' + f));
  const option = (id, f, v) => (K.isFair(id) ? tx(COMMON.includes(f) ? `o.${f}.${v}` : `o.${id}.${f}.${v}`) : tx(`o.${id}.${v}`));
  const LEVELS = { cool: 'four', wind: 'days', dough: 'pinch' };
  function runName(c, r) {   // what makes this run different from the others
    const { id, plan } = c; if (!K.isFair(id)) return t('run.' + r.key);
    if (id === 'cool') return plan.levels === 'water' ? unit(r.volume, 'cm³') : unit(r.start, '°C');
    if (id === 'wind' && plan.levels !== LEVELS.wind) return unit(r.x, 'm/s'); if (id === 'wind') return t('run.day', { n: Number(r.key) + 1 });
    if (id === 'dough') return plan.levels === LEVELS.dough && r.x ? t(r.x < 1 ? 'run.pinch' : 'run.hand') : r.x ? unit(r.x, 'g') : t('run.none');
    return t('run.no', { n: Number(r.key) + 1 });
  }
  const readKeys = (c, r) => (r.look ? ['read.' + r.key] : c.id === 'wind' ? ['read.from', 'read.to'] : c.id === 'dough' ? ['read.low', 'read.high'] : r.inst.map(i => 'read.' + i));
  const said = (r, v, j) => (r.look ? t('see.' + v) : unit(typeof v === 'number' && !Number.isInteger(v) ? String(Number(v.toFixed(DIGITS[r.inst[j]]))) : v, UNIT[r.inst[j]]));
  const pair = (r, read) => (read.length > 1 && r.inst[0] !== 'volt' ? unit(read.map((v, j) => Number(v.toFixed(DIGITS[r.inst[j]]))).join(' → '), 'mm') : read.map((v, j) => said(r, v, j)).join(rtl() ? '، ' : ', '));

  // ---------- the bench ----------
  const LEN = c => (K.isFair(c.id) ? (c.id === 'lamp' ? 1.2 : 3) : Math.max(1.5, 0.9 * c.plan.steps.length));   // seconds for the work of the helper
  const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const picture = c => ({ id: c.id, h: c.h, plan: c.plan, x: did(c), sel: c.sel, n: c.n, q: c.q, busy: c.busy, tag: c.tag });
  let scene = D.TALL, scale = 1, dpr = 1, asked = false, lastTime = 0, clock = 0, roomFor = null, nowStep = -1;
  const bg = dom.benchRoom.getContext('2d'), ctx = dom.benchCanvas.getContext('2d');
  function resize() {
    const W = dom.bench.clientWidth; if (!W) return;
    scene = W >= 560 ? D.WIDE : D.TALL; dom.bench.classList.toggle('wide', scene === D.WIDE);
    scale = W / scene.w; dpr = Math.min(navigator.deviceMemory <= 2 ? 1.5 : 2, window.devicePixelRatio || 1);
    [dom.benchCanvas, dom.benchRoom].forEach(c => { c.width = Math.round(W * dpr); c.height = Math.round(scene.h * scale * dpr); });
    [bg, ctx].forEach(c => c.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0)); roomFor = null; wake(); graphs();
  }
  function wake() { if (!asked) { asked = true; lastTime = performance.now(); requestAnimationFrame(tick); } }
  function finish(c) { const runs = did(c).runs; Object.assign(c, { busy: false, q: 0, n: 1, sel: runs.length ? runs[0].key : null }); }
  function tick(now) {
    const dt = Math.min(0.1, Math.max(0, (now - lastTime) / 1000)), c = cur(); lastTime = now; clock += dt;
    if (c.busy) {
      c.q = Math.min(1, c.q + dt / (calm ? 0.3 : LEN(c))); if (c.q >= 1) { finish(c); everything(); }
      else if (!K.isFair(c.id)) { const i = Math.floor(c.q * c.plan.steps.length); if (i !== nowStep) { nowStep = i; dom.hint.textContent = `${i + 1}. ${option(c.id, 'steps', c.plan.steps[i])}`; } }   // the step that the helper is doing
    }
    if (roomFor !== scene) { roomFor = scene; D.room(bg, scene); }
    ctx.clearRect(0, 0, scene.w, scene.h); D.bench(ctx, scene, picture(c), calm ? 1 : clock);
    if (c.busy) requestAnimationFrame(tick); else asked = false;
  }
  function go() {
    const c = cur(); if (c.busy) return; if (!K.ready(c.id, c.plan)) { toast(t(K.isFair(c.id) ? 'chkEmpty' : 'chkSteps')); return; }
    Object.assign(c, START, { busy: true }); nowStep = -1; everything(); if (dom.bench.getBoundingClientRect().top < 0) window.scrollTo({ top: Math.max(0, dom.bench.getBoundingClientRect().top + window.scrollY - 60), behavior: calm ? 'auto' : 'smooth' });   // on a phone the bench may be out of sight
  }

  // ---------- the plan ----------
  function changed() {   // another plan is a clean start
    const c = cur(); if (exam()) { if (c.rows.length) toast(t('toastPlan')); Object.assign(c, { rows: [], passed: false, checked: null, result: null, answers: {}, run: Math.random() }); setLimit(); }
    Object.assign(c, START); everything();
  }
  function editor(box) {
    const c = cur(), { id, plan } = c, held = [...box.querySelectorAll('button')].indexOf(document.activeElement);   // for students who use the keyboard
    const chip = (cls, words, on, click) => { const b = el('button', { className: 'chip ' + cls, type: 'button', onclick: click, disabled: c.busy }, el('span', { textContent: words })); if (on != null) b.setAttribute('aria-pressed', on); return b; };
    const group = (f, ...kids) => { const g = el('div', { className: 'row-' + f }, el('span', { className: 'flow-label', textContent: label(id, f) }), el('div', { className: 'chips' }, ...kids)); g.setAttribute('role', 'group'); g.setAttribute('aria-label', label(id, f)); return g; };
    if (K.isFair(id)) {
      const { fields, keep } = K.FAIR[id], parts = Object.entries(fields).map(([f, [l]]) => group(f, ...mixed(id + f, l).map(v => chip('', option(id, f, v), plan[f] === v, () => { if (plan[f] !== v) { plan[f] = v; changed(); } }))));
      if (keep) parts.splice(2, 0, group('keep', ...mixed(id, keep[0].concat(keep[1])).map(k => chip('many', option(id, 'keep', k), plan.keep.includes(k), () => { plan.keep = plan.keep.includes(k) ? plan.keep.filter(x => x !== k) : plan.keep.concat(k); changed(); }))));
      box.replaceChildren(...parts);
    } else {
      const chosen = plan.steps.map((k, i) => { const b = chip('', option(id, 'steps', k), null, () => { plan.steps.splice(i, 1); changed(); }); b.firstChild.parentNode.dataset.n = i + 1; return el('li', {}, b); });
      box.replaceChildren(group('steps', ...mixed(id, K.DECK[id].filter(k => !plan.steps.includes(k))).map(k => chip('card-step', option(id, 'steps', k), null, () => { plan.steps.push(k); changed(); }))),
        el('div', { className: 'row-plan' }, el('span', { className: 'flow-label', textContent: t('planHead') }), el('ol', { className: 'plan-list' }, ...(chosen.length ? chosen : [el('li', { className: 'empty', textContent: t('planEmpty') })])), chosen.length ? el('p', { className: 'note', textContent: t('planTake') }) : null, chosen.length ? el('div', { className: 'btn-row' }, el('button', { className: 'btn btn-small', type: 'button', id: 'btnEmpty', textContent: t('btnEmpty'), disabled: c.busy, onclick: () => { plan.steps = []; changed(); } })) : null));
    }
    const again = box.querySelectorAll('button')[held]; if (held >= 0 && again) again.focus({ preventScroll: true });
  }
  // The plan as a student writes it down in the exam
  const inWords = ({ id, plan }) => (K.isFair(id) ? [...Object.keys(K.FAIR[id].fields).map(f => `${label(id, f)} ${option(id, f, plan[f])}`), ...(plan.keep ? [`${label(id, 'keep')} ${plan.keep.length ? list(plan.keep.map(k => option(id, 'keep', k))) : '–'}`] : [])] : plan.steps.map((k, i) => `${i + 1}. ${option(id, 'steps', k)}`));
  const pointKey = (id, what) => (['table', 'end', 'stir', 'keep', 'times'].includes(what) ? 'mark.' + what : `mark.${id}.${what}`);
  // More points than marks: "any six from", as in the mark schemes
  const ownMarks = c => { const m = E.points(c.id, c.h, c.plan).reduce((a, x) => a + x[2], 0), n = E.MOST[c.id]; return (E.low(c.id, c.h, c.plan) ? t('planLow', { n: E.LOW }) + ' ' : m > n ? t('planMost', { m, n }) + ' ' : '') + t('planOwn'); };
  const pointList = c => el('ul', { className: 'points' }, ...E.points(c.id, c.h, c.plan).map(([what, got, most]) => el('li', { className: got < most ? 'miss' : '' }, el('b', { textContent: `${got}/${most}` }), el('span', { textContent: tx(pointKey(c.id, what)) }))));
  const fault = (c, f) => t(E.faultKey(c.id, f), { T: c.h.t, s: f.startsWith('idle.') ? option(c.id, 'steps', f.slice(5)) : '' }), repairs = c => E.faults(c.id, c.h, c.plan).map(f => fault(c, f));
  // What the helper really read. Without a reading there is nothing to list; a lamp that stays dark still has its two meters
  const taken = c => { const x = did(c); return x.stuck && K.isFair(c.id) && !(c.id === 'lamp' && c.plan.read === 'both') ? [] : x.runs; };

  // ---------- panels ----------
  // Explore Mode on a wide screen: the plan beside the bench. Otherwise it stands under it.
  const broad = matchMedia('(min-width: 1021px)');
  function place() { const side = broad.matches && !exam(); show(dom.panelParts, side); if ((dom.free.parentNode === dom.parts) !== side) { if (side) dom.parts.append(dom.free); else dom.btnGo.parentNode.before(dom.free); } }
  const pickedRun = c => did(c).runs.find(r => r.key === c.sel), rowOf = (c, key) => E.kept(c.rows).find(r => r.w.run === key);
  function renderBench() {
    const c = cur(), x = did(c), over = c.n && !c.busy, stuck = over && x.stuck, ex = exam(); place(); show(dom.tools, open()); show(dom.free, !ex); show(dom.real, !ex); show(dom.kindBox, !ex);
    if (!ex) { dom.selKind.replaceChildren(...K.IDS.map(v => new Option(`${t('subject.' + v)}: ${t('p.' + v)}`, v))); dom.selKind.value = c.id; dom.freeAim.textContent = tx('aim.' + c.id); editor(dom.live); }
    const runs = over ? x.runs : []; show(dom.runs, runs.length > 1);
    dom.runs.replaceChildren(...runs.map(r => { const b = el('button', { type: 'button', textContent: runName(c, r), className: ex && rowOf(c, r.key) ? 'done' : '', onclick: () => { c.sel = r.key; everything(); } }); b.setAttribute('aria-pressed', r.key === c.sel); return b; }));
    dom.btnGo.textContent = t(c.n && !ex ? 'btnAgain' : 'btnGo'); dom.btnGo.disabled = c.busy; show(dom.btnGo, !(ex && c.n)); show(dom.btnRepair, !!(ex && stuck)); dom.stuck.textContent = stuck ? t('stuck') + (ex ? ' ' + fault(c, x.stuck) : '') : '';
    if (!c.busy || K.isFair(c.id)) dom.hint.textContent = t(c.busy ? 'hintWait' : ex ? (stuck ? 'stuck' : c.n ? (pickedRun(c).look ? 'hintLook' : 'hintRead') : 'hintGo') : c.n ? 'hintDone' : 'hintExplore'); show(dom.hint, !stuck);
    // Explore Mode says what came out, and what a careful scientist would repair
    dom.seen.replaceChildren(...(ex || !over ? [] : [...(taken(c).length ? [el('h3', { textContent: t('colRead') }), el('ul', {}, ...taken(c).map(r => el('li', { textContent: `${runName(c, r)}: ${pair(r, r.read)}` })))] : []), el('h3', { textContent: t('planMarks', marksOf(c)) }), pointList(c), el('p', { textContent: ownMarks(c) }), ...(repairs(c).length ? [el('h3', { className: 'bad', textContent: t('fbRepair') }), ...repairs(c).map(s => el('p', { textContent: s }))] : [el('p', { textContent: t('planGood') })])]));
    graphs(); wake();
  }
  const marksOf = c => { const m = E.marks(c.id, c.h, c.plan); return { a: m.got, n: m.most }; };
  function renderEntry() {
    const e = state.exam, on = exam() && e.step === 2 && e.n && !e.busy && !did(e).stuck; show(dom.entry, on); if (!on) return;
    const r = pickedRun(e), keys = readKeys(e, r), sig = [e.run, e.sel, state.lang, keys].join(); dom.chkText.textContent = t(r.look ? 'chkLook' : 'chkRead'); dom.chkRead.checked = e.told;
    if (dom.reads.dataset.sig !== sig) {   // the boxes stay while the student types
      dom.reads.dataset.sig = sig; dom.reads.replaceChildren(...keys.map((k, j) => {
        const id = 'inRead' + (j || ''), x = r.look ? el('select', { className: 'input-ctrl', id: 'selRead' }, new Option(t('pick'), ''), ...r.look.map(v => new Option(t('see.' + v), v))) : el('input', { className: 'input-ctrl', id, type: 'number', step: 'any', inputMode: 'decimal', autocomplete: 'off', onkeydown: ev => { if (ev.key === 'Enter') logRow(); } });
        return el('div', { className: 'field' }, el('label', { className: 'field-label', htmlFor: x.id, textContent: t(k) }), x);
      }));
    }
    if (e.told) dom.hint.textContent = `${runName(e, r)}: ${pair(r, r.read)}`;
  }
  function everything() { renderBench(); renderEntry(); renderExam(); }
  function applyLanguage() { I18N.apply(STR, state.lang); document.title = I18N.plain(STR, state.lang, 'appTitle'); everything(); }

  // ---------- the graph ----------
  // x: [from, to, a number at each, unit];  y: the unit
  const AXES = { cool: { x: [40, 90, 10, '°C'], y: '°C/min' }, water: { x: [0, 250, 50, 'cm³'], y: '°C/min' }, lamp: { x: [0, 1, 0.2, 'A'], y: 'Ω' }, wind: { x: [0, 2.5, 0.5, 'm/s'], y: 'mm/min' }, dough: { x: [0, 8, 2, 'g'], y: '%' } };
  function plot(cv, c, rows) {   // false when there is nothing to plot
    if (!P[c.id].graph || ['days', 'pinch'].includes(c.plan.levels) || did(c).stuck) return false; const kind = c.id === 'cool' && c.plan.levels === 'water' ? 'water' : c.id, pts = E.dots(c.id, c.h, c.plan, rows); if (pts.length < 2) return false;
    const box = cv.parentNode; show(box, true); const words = t('graph.' + kind); box.querySelector('figcaption').textContent = words; cv.setAttribute('aria-label', words);
    const W = cv.clientWidth || 320, H = Math.round(Math.min(340, W * 0.8)), r = Math.min(2, window.devicePixelRatio || 1), g = cv.getContext('2d'); cv.width = W * r; cv.height = H * r; cv.style.height = H + 'px'; g.setTransform(r, 0, 0, r, 0, 0);
    const a = AXES[kind], [from, to, each, ux] = a.x, big = Math.max(...pts.map(p => p[1])) * 1.05, gap = [0.5, 1, 2, 5, 10, 20, 50].find(s => big / s <= 6) || 100, top = Math.ceil(big / gap) * gap;
    const x0 = 44, x1 = W - 16, y0 = 28, y1 = H - 38, X = v => x0 + (v - from) / (to - from) * (x1 - x0), Y = v => y1 - v / top * (y1 - y0), num = v => String(Number(v.toFixed(1)));
    const rule = (p, q, col, wd) => { g.strokeStyle = col; g.lineWidth = wd; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); }, word = (s, x, y, al) => { g.fillStyle = '#10282f'; g.font = '600 13px "OL Barlow", sans-serif'; g.textAlign = al; g.textBaseline = 'middle'; g.fillText(s, x, y); };
    g.fillStyle = '#fffdf6'; g.fillRect(0, 0, W, H);
    for (let i = 0; i <= Math.round((to - from) / each) * 5; i++) { const v = from + i * each / 5; rule([X(v), y0], [X(v), y1], i % 5 ? 'rgba(15,92,107,.12)' : 'rgba(15,92,107,.32)', 1); if (i % 5 === 0) word(num(v), X(v), y1 + 13, 'center'); }
    for (let i = 0; i <= Math.round(top / gap) * 5; i++) { const v = i * gap / 5; rule([x0, Y(v)], [x1, Y(v)], i % 5 ? 'rgba(15,92,107,.12)' : 'rgba(15,92,107,.32)', 1); if (i % 5 === 0) word(num(v), x0 - 7, Y(v), 'right'); }
    rule([x0, y0], [x0, y1], '#10282f', 1.6); rule([x0, y1], [x1, y1], '#10282f', 1.6);
    pts.slice().sort((p, q) => p[0] - q[0]).forEach((p, i, l) => { if (i) { g.setLineDash([5, 4]); rule([X(l[i - 1][0]), Y(l[i - 1][1])], [X(p[0]), Y(p[1])], '#c4126a', 1.6); g.setLineDash([]); } }); pts.forEach(p => { g.fillStyle = '#c4126a'; g.beginPath(); g.arc(X(p[0]), Y(p[1]), 4.5, 0, Math.PI * 2); g.fill(); });
    word(ux, x1, y1 + 29, 'right'); word(a.y, 6, 12, 'left'); return true;
  }
  function graphs() {
    const c = cur(); show(dom.freeGraph, !exam() && !!c.n && plot(dom.graph2, c, did(c).runs.map(r => ({ w: { run: r.key }, read: r.read }))));
    show(dom.graphBox, exam() && c.step === 3 && plot(dom.graph, c, c.rows));
  }

  // ---------- Practical Mode ----------
  function newExam(id, given) {
    const h = given || P[id].make(Math.random);
    state.exam = { id, run: Math.random(), h, step: 0, maxStep: 0, pred: null, plan: K.empty(id), first: null, checked: null, passed: false, helped: false, told: false, ...START, rows: [], answers: {}, result: null };
    document.querySelectorAll('input[name=pred]').forEach(x => { x.checked = false; });
  }
  const missing = () => { const e = state.exam, x = did(e), kept = E.kept(e.rows); return !e.n || x.stuck ? Math.max(1, x.runs.length) : x.runs.filter(r => !kept.some(q => q.w.run === r.key)).length; };
  function setLimit() { const e = state.exam; e.maxStep = e.passed ? (missing() ? 2 : 3) : e.pred ? 1 : 0; if (e.step > e.maxStep) e.step = e.maxStep; }
  const toTop = () => { if (window.innerWidth <= 1020) window.scrollTo(0, 0); };
  function goStep(n) { const e = state.exam; if (n > e.maxStep) return; if (e.busy) finish(e); e.step = n; everything(); toTop(); }
  function lock() { const x = document.querySelector('input[name=pred]:checked'); if (!x) { toast(t('toastPredict')); return; } state.exam.pred = { pick: Number(x.value) }; setLimit(); goStep(1); }
  function checkPlan() {   // only that the plan is complete. Whether it is a good one shows on the bench
    const e = state.exam; e.checked = K.ready(e.id, e.plan) ? 'ok' : K.isFair(e.id) ? 'chkEmpty' : 'chkSteps'; renderExam(); if (e.checked !== 'ok') return;
    e.passed = true; if (!e.first) e.first = copy(e.plan); setLimit(); goStep(2); toast(t('toastReady'));
  }
  function helpPlan() { const e = state.exam; e.plan = K.sound(e.id); e.helped = true; changed(); toast(t('toastAuto')); }
  function logRow() {
    const e = state.exam; if (e.busy) { toast(t('toastWait')); return; } if (!e.n) { toast(t('toastDo')); return; }
    const r = pickedRun(e), v = [...dom.reads.querySelectorAll('input, select')].map(x => x.value.trim()); if (v.some(x => x === '' || (!r.look && !Number.isFinite(Number(x))))) { toast(t(r.look ? 'toastSee' : 'toastRead')); return; }
    const row = E.row(e.id, e.h, e.plan, r.key, r.look ? v : v.map(Number)); if (E.kept(e.rows).some(q => E.same([q.w, q.read], [row.w, row.read]))) { toast(t('toastSame')); return; }
    e.rows.push(row); e.result = null; setLimit(); const next = did(e).runs.find(q => !rowOf(e, q.key)); if (next) e.sel = next.key; dom.reads.dataset.sig = ''; everything(); toast(t('toastRow', { n: e.rows.length }));
  }
  function undo() { const e = state.exam; const r = e.rows.pop(); if (r) e.sel = r.w.run; e.result = null; setLimit(); everything(); }
  function submit() { const e = state.exam; if (P[e.id].ask.some(([q]) => e.answers[q] == null || e.answers[q] === '')) { toast(t('toastAnswers')); return; } e.result = Object.assign({}, e.answers); renderExam(); }

  const asked2 = q => tx(`ask.${state.exam.id}.${q}`), choice = (q, v) => t(`a.${state.exam.id}.${q}.${v}`), showAnswer = m => (!m.num ? choice(m.id, m.truth) : Number.isFinite(m.truth) ? unit(m.truth.toFixed(m.digits), m.unit) : '–'), showGot = m => (m.num ? unit(String(Number(m.got)).replace('-', '−'), m.unit) : choice(m.id, m.got));
  function renderExam() {
    const ex = exam(), e = state.exam; show(dom.panelExam, ex); if (!e || !ex) return;
    const step = e.step, ask = P[e.id].ask; document.body.dataset.step = step; dom.examTitle.textContent = t('p.' + e.id);
    dom.stepper.querySelectorAll('.step').forEach(b => {
      const i = Number(b.dataset.step);
      b.classList.toggle('active', i === step); b.classList.toggle('done', i < e.maxStep && i !== step); b.disabled = i > e.maxStep;
      if (i === step) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
    for (let i = 0; i < 4; i++) show(dom['st' + i], i === step);
    show(dom.records, step >= 2); show(dom.after2, step === 2);

    // 1 Predict
    dom.selPractical.replaceChildren(...Object.keys(P).map(id => new Option(`${t('subject.' + id)}: ${t('p.' + id)}`, id))); dom.selPractical.value = e.id;
    dom.aim.textContent = dom.aim2.textContent = tx('aim.' + e.id); dom.predText.textContent = t('q.' + e.id); [0, 1, 2].forEach(i => { dom['pred' + i].textContent = t(`q.${e.id}.${i}`); });
    document.querySelectorAll('#predQ input, #btnLock').forEach(x => { x.disabled = !!e.pred; });

    // 2 Plan
    if (step === 1) editor(dom.planner); dom.checkMsg.textContent = e.checked && e.checked !== 'ok' ? t(e.checked) : '';

    // 3 Measure
    const fair = K.isFair(e.id); dom.measText.textContent = !e.n || e.busy ? t('helper') : t(fair ? 'meas.fair' : 'meas.steps') + (repeats(e) ? ' ' + t('meas.more') : '');
    const { heads, rows } = table(e, e.rows), kept = E.kept(e.rows); dom.examHead.replaceChildren(el('tr', {}, ...heads.map(x => el('th', { textContent: x }))));
    dom.examBody.replaceChildren(...(rows.length ? rows.map((r, i) => el('tr', { style: kept.includes(e.rows[i]) ? '' : 'text-decoration:line-through;opacity:.6' }, ...r.map(y => el('td', { textContent: y })))) : [el('tr', {}, el('td', { colSpan: heads.length, textContent: t('noRows') }))]));
    const n = missing(); dom.btnUndo.disabled = !e.rows.length; dom.btnToCalc.disabled = n > 0; dom.needNote.textContent = !e.n || did(e).stuck ? '' : n ? t('needMore', { n }) : t('needDone'); dom.needNote.className = 'note' + (n ? '' : ' ok');

    // 4 Conclude
    const calc = calcKey(e); dom.calcText.replaceChildren(...t(calc).split('|').map(x => el('span', { className: 'calc-line', textContent: flow(x.trim()) }))); graphs();
    if (dom.answers.dataset.run !== String(e.run) + state.lang) {   // the boxes stay while the student types
      dom.answers.dataset.run = String(e.run) + state.lang;
      dom.answers.replaceChildren(...ask.map(([q, a]) => {
        const id = 'ans-' + q, num = typeof a === 'string', x = num ? el('input', { className: 'input-ctrl', id, type: 'number', step: 'any' }) : el('select', { className: 'input-ctrl', id }, new Option(t('pick'), ''), ...mixed(e.id + q, a).map(v => new Option(choice(q, v), v)));
        x.oninput = () => { e.answers[q] = x.value; }; return el('div', { className: 'field' }, el('label', { className: 'field-label', htmlFor: id, textContent: asked2(q) + (num ? ' (' + ltr(a) + ')' : '') }), x);
      }));
    }
    ask.forEach(([q]) => { const x = document.getElementById('ans-' + q); if (x !== document.activeElement) x.value = e.answers[q] == null ? '' : e.answers[q]; });
    show(dom.examFeedback, !!e.result); show(dom.afterSubmit, !!e.result); if (e.result) renderFeedback();
    showSheet(e.result ? e.id : null); showTest();
  }
  const calcKey = e => (e.id === 'cool' ? 'calc.cool.' + (e.plan.how === 'five' ? 'five' : 'fall') : 'calc.' + e.id);
  const repeats = e => K.isFair(e.id) && did(e).runs.some(r => r.others.length);
  function table(e, rows) {   // the notebook. When the helper repeats every run, the other two results stand beside the student's own
    const runs = did(e).runs, more = repeats(e), mean = e.plan.times === 'three', two = ['wind', 'dough'].includes(e.id), own = E.kept(rows);
    const heads = [t('colRun'), ...(more ? ['1', '2', '3', ...(mean ? [t(two ? 'colChange' : 'colMean')] : [])] : [t('colRead')])];
    return { heads, rows: rows.map(q => { const r = runs.find(x => x.key === q.w.run), v = own.includes(q) && mean && more ? E.value(e.id, e.h, e.plan, [q], r.key) : null; return [runName(e, r), pair(r, q.read), ...(more ? r.others.map(o => pair(r, o)) : []), ...(mean && more ? [v ? unit((two ? v[1] - v[0] : v[0]).toFixed(1), UNIT[r.inst[0]]) : ''] : [])]; }) };
  }
  function verdicts() {
    const e = state.exam, x = Object.assign({}, e, { answers: e.result }), marks = E.mark(x), kept = E.kept(e.rows), runs = did(e).runs, sure = E.trusted(e.id, e.h, e.plan), m = marksOf(e), old = e.first && !E.same(e.first, e.plan) ? E.marks(e.id, e.h, e.first).got : null;
    const lines = marks.map(m => {
      const out = m.right ? [t(!m.proved ? 'fbLucky' : m.know ? 'fbRight' : 'fbProved')] : [t(m.num ? 'fbWrote' : 'fbWrong', { b: showGot(m) }), m.own ? t('fbFollows') : m.id === 'trend' && !sure ? t('fbMisled') : null];
      const name = asked2(m.id); return { title: name.replace(/\s*…$/, '') + (/…$|[?？؟]$/.test(name) ? ' ' : ': ') + showAnswer(m), out: out.filter(Boolean) };
    });
    const notes = []; e.rows.forEach((q, n) => { if (q.ok || !kept.includes(q)) return; const r = runs.find(y => y.key === q.w.run); notes.push(t(r.look ? 'fbSaw' : 'fbRow', { r: n + 1, a: pair(r, q.read), b: pair(r, r.read) })); });
    E.slips(x).forEach(k => notes.push(t(k))); notes.push(t('tip.' + e.id)); const right = P[e.id].right; notes.push(t(e.pred.pick === right ? 'fbPredYes' : 'fbPredNo', { a: t(`q.${e.id}.${right}`) }));
    if (e.told) notes.push(t('fbTold')); if (e.helped) notes.push(t('fbHelped'));
    const [kind, head] = { all: ['pass', 'fbAll'], plan: ['warn', 'fbPlanLeft'], notes: ['warn', 'fbNotes'], some: ['warn', 'fbSome'], not: ['fail', 'fbNot'] }[E.grade(x, marks)];
    return { kind, head: t(head), lines, marks: old == null ? t('planMarks', m) : t('planFirst', { a: old, b: m.a, n: m.n }), repair: repairs(e), notes };
  }
  function renderFeedback() {
    const e = state.exam, v = verdicts(), box = dom.examFeedback; box.className = 'feedback-box ' + v.kind;
    box.replaceChildren(el('p', { textContent: v.head, style: 'font-weight:600;margin-bottom:10px' }), ...v.lines.map(x => el('div', { className: 'verdict' }, el('b', { textContent: x.title }), ...x.out.map(o => el('span', { textContent: o })))),
      el('h3', { textContent: v.marks }), pointList(e), el('p', { className: 'note', textContent: ownMarks(e) }), ...(v.repair.length ? [el('h3', { textContent: t('fbRepair') }), el('ul', { id: 'repair' }, ...v.repair.map(n => el('li', { textContent: n })))] : [el('p', { textContent: t('planGood') })]), el('ul', {}, ...v.notes.map(n => el('li', { textContent: n }))));
  }
  function sheetData() {   // the finished practical for the printed sheet (shared/sheet.js)
    const e = state.exam, marks = E.mark(Object.assign({}, e, { answers: e.result })), graph = !dom.graphBox.classList.contains('hidden');
    return { id: e.id, title: t('p.' + e.id), aim: tx('aim.' + e.id), notes: [t('planHead') + ':', ...inWords(e)], graphs: graph ? [dom.graph.toDataURL()] : [], tables: [table(e, E.kept(e.rows))], calc: t(calcKey(e)).split('|').map(x => flow(x.trim())), results: marks.map(m => [[asked2(m.id), showGot(m)], [t('fbTrue'), showAnswer(m)]]) };
  }
  function labSheet() {
    const e = state.exam, v = verdicts(), { heads, rows } = table(e, E.kept(e.rows)), out = [t('p.' + e.id), tx('aim.' + e.id), '', t('planHead') + ':', ...inWords(e), '', heads.join('\t'), ...rows.map(r => r.join('\t'))];
    out.push('', v.marks, '');  v.lines.forEach(x => out.push(x.title, ...x.out.map(o => '  ' + o))); out.push('', ...v.repair.concat(v.notes).map(n => '- ' + n)); return out.join('\n');
  }
  function setMode(mode, practical) {
    const c = cur(); if (c && c.busy) finish(c);
    if (mode === 'exam' && (!state.exam || practical)) newExam(practical || 'cool');
    state.mode = mode; document.body.dataset.mode = mode;
    [[dom.tabExplore, mode !== 'exam'], [dom.tabExam, mode === 'exam']].forEach(([b, on]) => { b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); });
    everything();
  }

  // ---------- start ----------
  function bind() {
    dom.langSelect.addEventListener('change', e => { state.lang = e.target.value; I18N.save(state.lang); applyLanguage(); });
    [dom.tabExplore, dom.tabExam].forEach(b => b.addEventListener('click', () => { if (state.mode !== b.dataset.mode) setMode(b.dataset.mode); }));
    dom.selKind.onchange = () => { state.free = fresh(dom.selKind.value); everything(); }; dom.btnGo.onclick = go; dom.btnRepair.onclick = () => goStep(1);
    dom.selPractical.addEventListener('change', e => { newExam(e.target.value); everything(); }); dom.btnNew.onclick = () => { newExam(state.exam.id); everything(); toast(t('toastNew')); };
    dom.stepper.addEventListener('click', e => { const b = e.target.closest('.step'); if (b && !b.disabled) goStep(Number(b.dataset.step)); });
    dom.btnLock.onclick = lock; dom.btnCheck.onclick = checkPlan; dom.btnAuto.onclick = helpPlan; dom.btnLog.onclick = logRow; dom.btnUndo.onclick = undo; dom.btnToCalc.onclick = () => goStep(3); dom.btnSubmit.onclick = submit;
    dom.chkRead.onchange = () => { state.exam.told = dom.chkRead.checked; everything(); };
    dom.btnCopy.onclick = () => { try { navigator.clipboard.writeText(labSheet()).then(() => toast(t('toastCopied')), () => toast(t('toastCopyFailed'))); } catch (x) { toast(t('toastCopyFailed')); } };
    broad.addEventListener('change', renderBench); document.addEventListener('visibilitychange', wake); new ResizeObserver(resize).observe(dom.bench); if (document.fonts && document.fonts.ready) document.fonts.ready.then(resize);
  }
  I18N.menu(dom.langSelect, STR, state.lang);
  const link = /^#(practical|try)-(\w+)$/.exec(location.hash), wanted = link && link[1] === 'practical' && P[link[2]] ? link[2] : null;   // the library links straight to one practical, or to one bench
  if (link && link[1] === 'try' && P[link[2]]) state.free = fresh(link[2]);
  bind(); I18N.apply(STR, state.lang); setMode('explore'); resize(); applyLanguage();
  const still = c => { const x = Object.assign({}, c); if (x.busy) finish(x); return x; };   // after a reload the helper has finished
  // Raise v when the shape of state.exam changes, so that older saved work is not opened.
  const opened = window.OfflineSave.start({
    name: 'plan', v: 1, link: wanted, explore: !!link && link[1] === 'try', pack: () => state.exam && { exam: still(state.exam) },
    open(work, on) { if (!P[work.exam.id]) throw new Error('unknown practical'); state.exam = work.exam; if (on) setMode('exam'); else renderExam(); },
    again() { newExam(state.exam.id); everything(); toast(t('toastNew')); }
  });
  if (wanted && !opened) setMode('exam', wanted);

  // ---------- Discover: puzzles for ages 9 to 14, on the same bench ----------
  const lay = (id, plan, more) => { state.free = Object.assign(fresh(id, plan), more); everything(); }, done = () => state.free.n === 1 && !state.free.busy, only = f => K.IDS.length && ['levels', 'how', 'keep', 'times', 'table', 'end', 'mix', 'wait', 'circuit', 'vary', 'read', 'work'].filter(x => x !== f).map(x => '#live .row-' + x).join(', ');
  const PUZZLES = [
    { id: 'fair', hide: only('keep') + ', #freeGraph', set: () => { lay('cool', { keep: ['beaker', 'air'], times: 'once' }); finish(state.free); everything(); }, check: () => (!done() ? 'd.fair.no' : E.trusted('cool', state.free.h, state.free.plan) ? null : 'd.fair.still') },
    { id: 'salty', mix: [9, 1, 0.5], hide: only('') + ', #freeGraph, #runs', set: (secret, tag) => { lay('dough', { times: 'once' }, { tag }); Object.assign(state.free.h, { secret, rise: 110 }); everything(); }, tested: () => done() },
    { id: 'blue', hide: '', set: () => { lay('make', { steps: ['acid', 'warm', 'lots', 'filter', 'dry'] }); finish(state.free); state.free.sel = 'crystals'; everything(); }, check: () => (!done() ? 'd.blue.no' : did(state.free).state.dish === 'blue' ? null : 'd.blue.still') },
    { id: 'dark', hide: only('circuit') + ', #freeGraph, #runs', set: () => { lay('lamp', { circuit: 'swap' }); finish(state.free); state.free.sel = '4'; everything(); }, check: () => (!done() ? 'd.dark.no' : state.free.plan.circuit === 'right' ? null : 'd.dark.still') }
  ];
  window.OfflineDiscover.start({
    name: 'plan', t, safe: true, puzzles: PUZZLES, hide: '#kindBox, #freeAim, #real, #hint, #seen, #stuck', explore: () => { if (exam()) setMode('explore'); }, open: s => { state.free = s; everything(); }, pack: () => still(state.free)
  });
  window.plan = { state, K, E, go };   // for the browser checks
})();
