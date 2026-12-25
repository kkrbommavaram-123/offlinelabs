/* Quadrats: the field, the line from the tree, the graph and Practical Mode.
   Plants and counting come from QuadratKernel, set-ups and marking from QuadratPracticals, pictures from QuadratDraw.
   All text comes from the JSON block with id "i18n". */
(function () {
  const K = window.QuadratKernel, E = window.QuadratPracticals, D = window.QuadratDraw;
  const STR = window.OfflinePack.unpack(JSON.parse(document.getElementById('i18n').textContent));
  const I18N = window.OfflineI18n, P = E.PRACTICALS;
  const dom = {};
  document.querySelectorAll('[id]').forEach(e => { dom[e.id] = e; });

  const state = { lang: I18N.saved(STR), mode: 'explore', set: null, exploreSet: null, exam: null };

  // ---------- text ----------
  const t = (key, vars) => I18N.text(STR, state.lang, key, vars).replace(/(\d) (?=(?:m²|m|klx)(?![A-Za-z²]))/g, '$1\u00a0').replace(/ ÷ /g, '\u00a0÷\u00a0');   // a number stays on one line with its unit, and a short formula stays whole
  const showSheet = window.OfflineSheet.start({ t: (key, vars) => t(key, vars), data: () => sheetData() });
  const showTest = window.OfflineTest.start({   // a teacher's test (shared/testmode.js)
    name: 'quadrat', practicals: /*@UNKNOWNS@*/, t: (key, vars) => t(key, vars), exam: () => state.exam, data: () => sheetData(), notes: () => analyse().notes,
    make: (id, rnd) => P[id].make(rnd), begin: (id, h) => { newExam(id, h); everything(); }
  });
  const big = s => s.charAt(0).toLocaleUpperCase(state.lang) + s.slice(1);   // the first word of an option
  const iso = s => I18N.isolate(s, state.lang);
  const tie = s => String(s).replace(/(\d) (?=[A-Za-z])/g, '$1\u00a0');   // a number stays on one line with its unit
  const ltr = s => (I18N.info(state.lang).dir === 'rtl' && s ? '\u2066' + tie(s) + '\u2069' : tie(s));   // a whole formula, kept left to right inside Arabic
  function toast(msg) {
    dom.toast.textContent = msg; dom.toast.classList.add('show');
    clearTimeout(toast.timer); toast.timer = setTimeout(() => dom.toast.classList.remove('show'), 3400);
  }
  function el(tag, props, ...kids) { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k != null)); return e; }
  const sig = (x, n = 3) => String(Number(Number(x).toPrecision(n)));
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const show = (e, on) => e.classList.toggle('hidden', !on);

  // ---------- what is allowed now ----------
  const exam = () => state.mode === 'exam';
  const prac = () => P[state.exam.id];
  const open = () => !exam() || state.exam.step === 2;                             // the bench can be used
  const kind = () => state.set.kind;

  // ---------- squares ----------
  const here = () => state.set.places[state.set.places.length - 1];
  const opened = () => exam() && state.set.kind === 'field' && state.set.places.length > state.exam.rows.length;   // a square that is not in the table yet
  const countAt = (s, p, who = s.pick) => K.count(s, who, p[0], p[1], s.size), counts = s => s.places.map(p => countAt(s, p));
  function draw(n = 1) {   // the next square, by lot. In a practical an open one has to be counted first, also when it looks empty.
    const s = state.set;
    if (opened()) { toast(t('toastOpen')); return; }
    for (let i = 0; i < n; i++) { const p = E.lot(s, Math.random); if (!p) { toast(t('toastFull')); break; } s.places.push(p); }
    moved();
  }
  function moved() { if (exam()) state.exam.found = [0, 0, 0, 0]; renderControls(); wake(); drawPlot(); }
  function station(x) { const s = state.set; s.x = x; if (!s.seen.includes(x)) s.seen.push(x); moved(); }
  function again() { const s = state.set; s.places = []; s.seen = []; s.x = null; s.all = false; renderControls(); renderExplore(); wake(); drawPlot(); }
  function change(f) { f(state.set); state.set.places = []; state.set.seen = []; state.set.x = null; renderControls(); renderExplore(); wake(); drawPlot(); }   // another field or frame: a clean start

  // ---------- painting ----------
  let scene = D.TALL, k = 1, dpr = 1, asked = false, roomFor = '';
  const bgCtx = dom.benchRoom.getContext('2d'), ctx = dom.benchCanvas.getContext('2d'), plotCtx = dom.plotCanvas.getContext('2d');
  function resize() {
    const W = dom.bench.clientWidth;
    if (!W) return;
    scene = W >= 560 ? D.WIDE : D.TALL;
    dom.bench.classList.toggle('wide', scene === D.WIDE);
    k = W / scene.w; dpr = Math.min(navigator.deviceMemory <= 2 ? 1.5 : 2, window.devicePixelRatio || 1);
    [dom.benchCanvas, dom.benchRoom].forEach(c => { c.width = Math.round(W * dpr); c.height = Math.round(scene.h * k * dpr); });
    [bgCtx, ctx].forEach(c => c.setTransform(dpr * k, 0, 0, dpr * k, 0, 0));
    roomFor = ''; wake(); drawPlot();
  }
  function wake() { if (!asked) { asked = true; requestAnimationFrame(() => { asked = false; paint(); }); } }
  function paint() {
    const s = state.set, g = scene, c = ctx, key = JSON.stringify([s.kind, s.seed, s.plants, s.tall, s.half, s.gain, g.w]);
    if (!dom.benchCanvas.width) return;
    if (roomFor !== key) { roomFor = key; D.room(bgCtx, g, s); }
    c.clearRect(0, 0, g.w, g.h); D.near(c, g, s); D.marks(c, g, s); D.slips(c, g, s); D.dial(c, g, s);
  }
  const READ = { field: ['outSquares', 'outMean', 'outShare'], line: ['outAt', 'outLight', 'outCover'] };
  function updateReadouts() {
    const s = state.set, n = s.places.length, list = s.kind === 'field' ? counts(s) : [];
    const v = s.kind === 'field' ? [String(n), n ? (K.mean(list) / (s.size * s.size)).toFixed(1) + ' /m²' : '–', n ? Math.round(100 * list.filter(Boolean).length / n) + '%' : '–'] : s.x == null ? ['–', '–', '–'] : [s.x + ' m', K.light(s.x).toFixed(0) + ' klx', K.covered(s, s.x) * 4 + '%'];
    dom.readouts.querySelectorAll('output').forEach((o, i) => { o.textContent = tie(v[i]); });
    const w = s.kind === 'field' && s.all && K.whole(s, s.pick, s.size);
    dom.truth.textContent = w && !exam() ? t('wholeField', { n: String(w.total), a: ltr(w.density.toFixed(1) + ' /m²'), b: ltr(w.frequency.toFixed(0) + '%') }) : '';
  }

  // ---------- controls under the bench ----------
  const seg = (list, now, f, cls = '') => el('div', { className: 'segmented ' + cls }, ...list.map(([v, name]) => { const b = el('button', { className: 'seg-btn' + (v === now ? ' active' : ''), textContent: name, onclick: () => f(v) }); b.setAttribute('aria-pressed', v === now); return b; }));
  const choice = (big, small, on, f) => { const x = el('button', { className: 'bob-btn' + (on ? ' active' : ''), onclick: f }, el('b', { className: 'num', textContent: big }), small); x.setAttribute('aria-pressed', on); return x; };
  const name = s => t('who.' + s), badge = s => D.svg(32, 32, D.flower(16, s === 'D' ? 18 : 16, s));
  function picture(s) { const i = el('span'); i.innerHTML = badge(s); return i; }   // drawn by this page, no text from outside
  function renderControls() {
    const s = state.set, live = dom.live, ex = exam(), field = s.kind === 'field'; live.textContent = '';
    if (open() && !field) live.append(el('div', {}, el('span', { className: 'flow-label', textContent: t('doLine') }), el('div', { className: 'bobs' }, ...K.STATIONS.map(v => choice(ltr(v + ' m'), ex && state.exam.rows.some(o => o.m === v) ? '✓' : '', s.x === v, () => station(v))))));
    show(dom.motion, open() && (field || !ex));
    show(dom.btnGo, field && s.way !== 'tap'); [dom.btnTen, dom.btnAll].forEach(b => show(b, field && !ex && (b === dom.btnAll || s.way !== 'tap'))); show(dom.btnAgain, !ex);
    dom.btnAll.disabled = s.all; dom.benchCanvas.classList.toggle('tap', !ex && field && s.way === 'tap'); dom.benchCanvas.tabIndex = !ex && field && s.way === 'tap' ? 0 : -1;
    dom.benchCanvas.setAttribute('aria-label', t('hint.' + (field && s.way === 'tap' ? 'tap' : s.kind)));
    show(dom.hint, open()); dom.hint.textContent = t(field && s.way === 'tap' ? 'hint.tap' : 'hint.' + s.kind); show(dom.real, open()); dom.real.textContent = t('real.' + s.kind);
    const found = ex && prac().inputs[0] === 'found', two = ex && prac().inputs.length > 1;
    show(dom.entry, ex && state.exam.step === 2); show(dom.in0.parentElement, !found); show(dom.field1, two); dom.entry.classList.toggle('one', !two); show(dom.readouts, !ex);
    dom.found.replaceChildren(...(found ? K.WHO.map((w, i) => { const on = !!state.exam.found[i], b = el('button', { type: 'button', onclick: () => { state.exam.found[i] = on ? 0 : 1; renderControls(); dom.found.children[i].focus(); } }, picture(w), el('b', { textContent: w + ' ' + (on ? '+' : '–') })); b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', name(w)); return b; }) : []));
    dom.key.replaceChildren(...(field && open() ? (ex && !found ? [state.exam.h.who] : K.WHO).map(w => el('span', {}, picture(w), name(w))) : []));
    if (!ex) updateReadouts(); else dom.truth.textContent = '';
  }

  // ---------- tables shared by both modes ----------
  const sign = v => (v ? '+' : '–'), spot = o => ltr('(' + o.at.join(', ') + ')');
  function table(id) {
    if (id === 'density') return { read: [t('colCount', { s: name(state.exam.h.who) })], heads: ['(x, y)', 'n', t('colMean')], row: (o, i) => [spot(o), String(o.r[0]), K.mean(state.exam.rows.slice(0, i + 1).map(q => q.r[0])).toFixed(1)] };
    if (id === 'frequency') return { read: [], heads: ['(x, y)', ...K.WHO], row: o => [spot(o), ...o.r.map(sign)] };
    return { read: [t('colLight'), t('colParts')], heads: ['m', 'klx', 'n / 25', '%'].map(ltr), row: o => [String(o.m), String(o.r[0]), String(o.r[1]), String(4 * o.r[1])] };
  }
  const cells = list => { const tr = el('tr'); list.forEach(c => tr.append(el('td', { className: /^[\u2066(+\d.–]/.test(c) ? 'num' : '', textContent: c }))); return tr; };
  function message(text, span) { const td = el('td', { colSpan: span, textContent: text }); td.style.textAlign = 'center'; td.style.color = 'var(--muted)'; return el('tr', {}, td); }
  function fillTable(head, body, heads, rows, newestFirst) {
    head.textContent = ''; body.textContent = '';
    head.append(el('tr', {}, ...['#', ...heads].map(h => el('th', { textContent: h }))));
    if (!rows.length) { body.append(message(t('noReadings'), heads.length + 1)); return; }
    rows.forEach((r, i) => body[newestFirst ? 'prepend' : 'append'](cells([i + 1, ...r])));
  }

  // ---------- explore panel ----------
  function renderExplore() {
    const s = state.exploreSet;
    dom.partProps.textContent = '';
    if (!s) return;
    const choose = (id, key, list, now, f) => {
      const q = el('select', { className: 'input-ctrl', id });
      list.forEach(([v, word]) => q.append(new Option(/^[\d.]/.test(word) ? ltr(word) : word, v))); q.value = now; q.onchange = () => f(q.value);
      dom.partProps.append(el('div', { className: 'field', id: id + 'Box' }, el('label', { className: 'field-label', htmlFor: id, textContent: t(key) }), q));
    };
    choose('selKind', 'propKind', E.KINDS.map(v => [v, t('kind.' + v)]), s.kind, v => { s.all = false; change(q => { q.kind = v; }); });
    if (s.kind === 'field') {
      choose('selWho', 'propWho', K.WHO.map(v => [v, name(v)]), s.pick, v => { s.pick = v; renderExplore(); renderControls(); drawPlot(); });
      choose('selPattern', 'propPattern', K.PATTERNS.map(v => [v, t('pattern.' + v)]), s.plants[s.pick][1], v => change(q => { q.plants[q.pick] = [q.plants[q.pick][0], v]; }));
      choose('selMean', 'propMean', [...new Set([...E.MEANS, s.plants[s.pick][0]])].sort((a, b) => a - b).map(v => [v, v + ' /m²']), s.plants[s.pick][0], v => change(q => { q.plants[q.pick] = [Number(v), q.plants[q.pick][1]]; }));
      choose('selSize', 'propSize', E.SIZES.map(v => [v, v + ' m × ' + v + ' m']), s.size, v => change(q => { q.size = Number(v); }));
      choose('selWay', 'propWay', E.WAYS.map(v => [v, t('way.' + v)]), s.way, v => change(q => { q.way = v; }));
    }
    dom.readouts.replaceChildren(...READ[s.kind].map(q => el('div', {}, el('span', { textContent: t(q) }), el('output', {})))); if (!exam()) updateReadouts();
  }

  // ---------- Practical Mode ----------
  function newExam(id, given) {
    const h = given || P[id].make(Math.random);
    state.exam = { id, run: Math.random(), h, step: 0, maxStep: 0, pred: null, checked: null, helped: false, passed: false, finished: false, rows: [], found: [0, 0, 0, 0], line: null, answers: {}, result: null };
    state.set = P[id].setup(h);
    [dom.in0, dom.in1, dom.inCheck, dom.inGuess].forEach(e => { e.value = ''; });
    document.querySelectorAll('input[name=pred]').forEach(r => { r.checked = false; });
  }
  const enough = () => !E.missing(state.exam.id, state.exam.rows);
  // The furthest step open now. Taking readings back out closes the graph and the marking again.
  function setLimit() { const e = state.exam; e.maxStep = e.finished && enough() ? 4 : e.passed ? 2 : 1; }
  const toTop = () => { if (window.innerWidth <= 1020) window.scrollTo(0, 0); };
  function goStep(n) {
    const e = state.exam;
    if (n > e.maxStep) return;
    e.step = n;
    if (n >= 3 && !e.line) e.line = E.start(e.id, e.rows, e.h);
    everything(); toTop();
  }
  function lock() {
    const e = state.exam, r = document.querySelector('input[name=pred]:checked'), g = parseFloat(dom.inGuess.value);
    if (!r || !(g > 0)) { toast(t('toastPredict')); return; }
    e.pred = { pick: Number(r.value), guess: g };
    e.maxStep = 1; goStep(1);
  }
  function checkSetup() {
    const e = state.exam; e.checked = E.check(e.id, e.h, parseFloat(dom.inCheck.value)) || 'ok';
    renderCheck(); if (e.checked !== 'ok') return;
    e.passed = true; setLimit(); goStep(2); toast(t('toastReady'));
  }
  function renderCheck() { const c = state.exam.checked; dom.checkMsg.textContent = c && c !== 'ok' ? t(c) : ''; }
  function helpSetup() {
    const e = state.exam;
    dom.inCheck.value = String(E.setupValue(e.id, e.h));
    e.helped = true; e.checked = null; renderCheck(); toast(t('toastAuto'));
  }
  // What there is to see at this moment, in the order in which the student writes it down
  function truth() { const s = state.set, p = here(); return { density: () => [countAt(s, p)], frequency: () => K.WHO.map(w => (countAt(s, p, w) ? 1 : 0)), shade: () => [K.light(s.x), K.covered(s, s.x)] }[state.exam.id](); }
  function logRow() {
    const e = state.exam, s = state.set, line = s.kind === 'line';
    if (line ? s.x == null : !here()) { toast(t(line ? 'toastPlace' : 'toastDraw')); return; }
    if (line ? e.rows.some(o => o.m === s.x) : !opened()) { toast(t(line ? 'toastSame' : 'toastNext')); return; }
    const r = e.id === 'frequency' ? e.found.slice() : prac().inputs.map((q, n) => parseFloat([dom.in0, dom.in1][n].value));
    if (!r.every(x => x >= 0)) { toast(t('chkEmpty')); return; }
    if (e.id !== 'frequency' && r.some((x, n) => prac().inputs[n] !== 'light' && x % 1) || (line && (r[1] > K.PARTS || r[0] > 100))) { toast(t(line ? 'toastParts' : 'toastWhole')); return; }
    e.rows.push({ r, m: s.x, at: line ? [s.x] : here().slice(), truth: truth() });
    e.line = null; e.result = null; setLimit(); dom.in0.value = dom.in1.value = ''; e.found = [0, 0, 0, 0];
    everything(); toast(t('toastRow', { n: e.rows.length }));
  }
  function undo() { const e = state.exam, s = state.set, was = e.rows.pop(); if (!was) return; if (s.kind === 'field') s.places.length = e.rows.length + 1; else s.x = was.m; e.found = [0, 0, 0, 0];   // that square lies open again
     e.line = null; e.result = null; setLimit(); everything(); }
  function toPlot() {
    const no = E.missing(state.exam.id, state.exam.rows);
    if (no) { toast(t(no)); return; }
    state.exam.finished = true; setLimit(); goStep(3);
  }

  // ---------- graph ----------
  const points = () => E.points(state.exam.id, state.exam.rows, state.exam.h), bars = () => exam() && prac().line === 'bars';
  function graph() {
    if (exam()) return { pts: points(), a: prac().range(state.exam.rows) };
    const s = state.set;
    if (s.kind === 'line') return { pts: s.seen.map(x => ({ x: K.light(x), y: 4 * K.covered(s, x) })), a: P.shade.range() };
    const run = K.running(counts(s).map(n => n / (s.size * s.size))), w = s.all && K.whole(s, s.pick), top = 1.1 * Math.max(...run, w ? w.density : 0, 1);
    return { pts: run.map((y, i) => ({ x: i + 1, y })), level: w ? w.density : null, joined: true, a: { x0: 0, x: [12, 20, 30, 40, 60, 100, 200, 400].find(v => v >= run.length) || 1600, y0: 0, y: [2, 5, 10, 15, 20, 30, 50, 100].find(v => v >= top) || 200, xl: 'n', yl: '1/m²' } };
  }
  function plotBox(a) {
    const W = dom.plotCanvas.clientWidth, H = dom.plotCanvas.clientHeight, pad = { l: 52, r: 14, t: 12, b: 46 }, w = W - pad.l - pad.r, h = H - pad.t - pad.b;
    return { a, W, H, pad, w, h, X: v => pad.l + (v - a.x0) / (a.x - a.x0) * w, Y: v => pad.t + h - (v - a.y0) / (a.y - a.y0) * h, toX: q => a.x0 + (q - pad.l) / w * (a.x - a.x0), toY: q => a.y0 + (pad.t + h - q) / h * (a.y - a.y0) };
  }
  function pitch(range) { const p = Math.pow(10, Math.floor(Math.log10(range / 4))); return [1, 2, 5, 10].map(m => m * p).find(v => range / v <= 7); }
  const TEAL = '#0d5c6b', PINK = '#c4126a';
  function drawPlot() {
    const c = plotCtx, W = dom.plotCanvas.clientWidth, H = dom.plotCanvas.clientHeight;
    if (!W || !state.set) return;
    const cw = Math.round(W * dpr), ch = Math.round(H * dpr);
    if (dom.plotCanvas.width !== cw || dom.plotCanvas.height !== ch) { dom.plotCanvas.width = cw; dom.plotCanvas.height = ch; }
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
    const { pts, a, level, joined } = graph(), b = plotBox(a), { pad } = b, right = pad.l + b.w, foot = pad.t + b.h;
    c.fillStyle = '#fbfefd'; c.fillRect(pad.l, pad.t, b.w, b.h);
    const sx = pitch(a.x - a.x0), sy = pitch(a.y - a.y0), each = (lo, hi, s, f) => { for (let q = Math.ceil(lo / s - 1e-6); q * s <= hi + s * 1e-6; q++) f(Number((q * s).toPrecision(8))); };
    const grid = (dx, dy, color) => { c.strokeStyle = color; c.lineWidth = 1; c.beginPath(); each(a.x0, a.x, dx, v => { const x = Math.round(b.X(v)) + 0.5; c.moveTo(x, pad.t); c.lineTo(x, foot); }); each(a.y0, a.y, dy, v => { const y = Math.round(b.Y(v)) + 0.5; c.moveTo(pad.l, y); c.lineTo(right, y); }); c.stroke(); };
    if (!bars()) grid(sx / 5, sy / 5, 'rgba(13,92,107,.09)');
    grid(bars() ? 100 : sx, bars() ? 10 : sy, 'rgba(13,92,107,.26)');
    if (bars()) K.WHO.forEach((w, i) => D.text(c, w, b.X(i + 1), foot + 15, 15, D.TINT[w])); else each(a.x0, a.x, sx, v => D.text(c, sig(v, 6), b.X(v), foot + 14, 13, '#46606a')); each(a.y0, a.y, sy, v => D.text(c, sig(v), pad.l - 6, b.Y(v), 13, '#46606a', 'right'));
    D.text(c, a.xl, right, H - 14, 14, '#10282f', 'right');
    c.save(); c.translate(11, pad.t + b.h / 2); c.rotate(-Math.PI / 2); D.text(c, a.yl, 0, 0, 14, '#10282f'); c.restore();
    D.line(c, [[pad.l, pad.t], [pad.l, foot], [right, foot]], '#10282f', 1.6);
    c.save(); c.beginPath(); c.rect(pad.l - 7, pad.t - 7, b.w + 14, b.h + 14); c.clip();
    if (level != null) { c.setLineDash([7, 5]); D.line(c, [[pad.l, b.Y(level)], [right, b.Y(level)]], '#b36b00', 2); c.setLineDash([]); }
    if ((joined || (exam() && prac().line === 'level')) && pts.length > 1) D.line(c, pts.map(q => [b.X(q.x), b.Y(q.y)]), 'rgba(13,92,107,.5)', 1.6);
    const small = pts.length > 60 ? 0.5 : 1;
    if (!bars()) pts.forEach(q => { D.disc(c, b.X(q.x), b.Y(q.y), 5.6 * small, '#fff'); D.disc(c, b.X(q.x), b.Y(q.y), 4.2 * small, TEAL); });
    if (!exam()) dom.plotLegend.textContent = t('plot.free.' + state.set.kind);
    else {
      const e = state.exam, L = e.step >= 3 && e.line; dom.plotLegend.textContent = '';
      if (L) {
        if (bars()) L.forEach((q, i) => { const X = b.X(q.x), w = b.w / 5 * 0.6; c.fillStyle = K.WHO[i] === 'A' ? '#dfe9ec' : D.COLOR[K.WHO[i]]; c.fillRect(X - w / 2, b.Y(q.y), w, foot - b.Y(q.y)); c.strokeStyle = D.TINT[K.WHO[i]]; c.lineWidth = 1.6; c.strokeRect(X - w / 2, b.Y(q.y), w, foot - b.Y(q.y)); D.text(c, Math.round(q.y) + '%', X, Math.max(pad.t + 10, b.Y(q.y) - 19), 14, D.INK); });
        else { const { m, c: o } = lineOf(L); D.line(c, [[pad.l, b.Y(o + m * a.x0)], [right, b.Y(o + m * a.x)]], PINK, 2); }
        if (e.step === 3) L.forEach((q, n) => { D.disc(c, b.X(q.x), b.Y(q.y), 12, 'rgba(196,18,106,.2)'); c.lineWidth = n === lineEnd ? 4 : 2.6; c.strokeStyle = PINK; c.beginPath(); c.arc(b.X(q.x), b.Y(q.y), 7.5, 0, 7); c.stroke(); });
      }
    }
    c.restore();
  }
  let lineEnd = 0, lineDrag = false;
  const activeLine = () => exam() && state.exam.step === 3 && state.exam.line;
  function moveLine(x, y) {
    const L = activeLine(), a = graph().a, q = L[lineEnd] || L[0], o = L[1 - lineEnd];
    if (!bars()) { const nx = clamp(x, a.x0, a.x); if (o && Math.abs(nx - o.x) < (a.x - a.x0) * 0.02) return; q.x = nx; }
    q.y = clamp(y, a.y0, a.y); if (bars()) q.y = Math.round(q.y);
    renderLineInfo(); drawPlot();
  }
  function bindPlot() {
    const at = ev => { const r = dom.plotCanvas.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
    dom.plotCanvas.addEventListener('pointerdown', ev => {
      const L = activeLine(); if (!L) return;
      const [x, y] = at(ev), b = plotBox(graph().a), d = L.map((q, n) => (bars() ? Math.abs(b.X(q.x) - x) : Math.hypot(b.X(q.x) - x, b.Y(q.y) - y)));
      if (Math.min(...d) > 60) return;
      lineEnd = d.indexOf(Math.min(...d)); lineDrag = true;
      dom.plotCanvas.setPointerCapture(ev.pointerId); drawPlot();
    });
    dom.plotCanvas.addEventListener('pointermove', ev => { if (!lineDrag) return; const [x, y] = at(ev), b = plotBox(graph().a); moveLine(b.toX(x), b.toY(y)); });
    ['pointerup', 'pointercancel'].forEach(n => dom.plotCanvas.addEventListener(n, () => { lineDrag = false; }));
    dom.plotCanvas.addEventListener('keydown', ev => {
      const L = activeLine(); if (!L) return;
      if (!L[lineEnd]) lineEnd = L.length - 1;
      const a = graph().a, q = L[lineEnd], s = ev.shiftKey ? 0.05 : bars() ? 0.01 : 0.005, d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[ev.key];
      if (d) { ev.preventDefault(); moveLine(q.x + d[0] * s * (a.x - a.x0), q.y + d[1] * s * (a.y - a.y0)); }
      else if ((ev.key === 'Enter' || ev.key === ' ') && L.length > 1) { ev.preventDefault(); lineEnd = (lineEnd + 1) % L.length; drawPlot(); }
    });
  }
  function lineOf(L) { if (L.length !== 2) return { m: 0, c: L[0].y }; const m = (L[1].y - L[0].y) / (L[1].x - L[0].x); return { m, c: L[0].y - m * L[0].x }; }
  function renderLineInfo() {
    const L = state.exam.line, pair = w => ltr('(' + w.x.toFixed(1) + ',\u00a0' + w.y.toFixed(0) + ')');
    dom.lineInfo.textContent = !L ? '' : bars() ? L.map((q, i) => ltr(K.WHO[i] + ' ' + q.y + '%')).join(' · ') : L.length > 1 ? t('linePoints', { a: pair(L[0]), b: pair(L[1]) }) : t('lineLevel', { a: ltr(L[0].y.toFixed(1) + ' /m²') });
  }

  // ---------- render Practical Mode ----------
  function renderExam() {
    const e = state.exam;
    if (!e) return;
    const p = prac(), T = table(e.id);
    document.body.dataset.step = e.step; document.body.dataset.cfg = p.cfg;
    dom.examTitle.textContent = t('p.' + e.id);
    dom.stepper.querySelectorAll('.step').forEach(b => {
      const i = Number(b.dataset.step);
      b.classList.toggle('active', i === e.step); b.classList.toggle('done', i < e.maxStep && i !== e.step); b.disabled = i > e.maxStep;
      if (i === e.step) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
    for (let i = 0; i < 5; i++) show(dom['st' + i], i === e.step);

    // 1 Predict
    dom.selPractical.textContent = '';
    Object.keys(P).forEach(id => dom.selPractical.append(new Option(t('p.' + id), id)));
    dom.selPractical.value = e.id;
    dom.aim.textContent = t('aim.' + e.id, vars()); dom.predText.textContent = t('q.' + e.id);
    [0, 1, 2].forEach(i => { dom['pred' + i].textContent = t('q.' + e.id + '.' + i); });
    dom.guessText.textContent = t('g.' + e.id);
    document.querySelectorAll('#predQ input, #inGuess, #btnLock').forEach(x => { x.disabled = !!e.pred; });

    // 2 Configure
    dom.schematic.innerHTML = { edge: () => D.edge(E.trial(e.h.show), e.h.who), boxes: () => D.boxes(e.h.show, e.h.group), grid: () => D.grid(e.h.show) }[p.cfg]();
    dom.cfgText.textContent = t('cfg.' + p.cfg, vars()); dom.btnAuto.textContent = t('btnReadIt');
    dom.labCheck.textContent = t('lbl.' + p.cfg, vars()); dom.inCheck.disabled = e.passed;
    renderCheck();

    // 3 Measure
    dom.measText.textContent = t('meas.' + e.id, vars());
    fillTable(dom.examHead, dom.examBody, T.heads, e.rows.map(T.row));
    dom.lab0.textContent = T.read[0] || ''; dom.lab1.textContent = T.read[1] || '';
    dom.btnUndo.disabled = !e.rows.length;
    const left = p.need - e.rows.length, no = E.missing(e.id, e.rows), ok = left <= 0 && !no;
    dom.needNote.textContent = ok ? t('needDone') : left > 0 ? t(e.id === 'shade' ? 'needMore' : 'needMoreQ', { n: left }) : t(no);
    dom.needNote.className = 'note' + (ok ? ' ok' : '');

    // 4 Plot, 5 Calculate
    dom.plotText.textContent = t('plot.' + e.id, vars()); renderLineInfo();
    dom.plotCanvas.tabIndex = e.step === 3 ? 0 : -1;
    dom.calcText.textContent = t('calc.' + e.id, vars());
    dom.answers.textContent = '';
    p.answers(e.h).forEach(a => {
      const id = 'ans-' + a.id, inp = el('input', { type: 'number', id, className: 'input-ctrl', step: 'any', min: 0, inputMode: 'decimal', value: e.answers[a.id] == null ? '' : e.answers[a.id] });
      inp.oninput = () => { e.answers[a.id] = inp.value; };
      dom.answers.append(el('div', { className: 'field' }, el('label', { className: 'field-label', htmlFor: id, textContent: t('ans.' + a.id, vars()) }), inp));
    });
    show(dom.examFeedback, !!e.result); show(dom.afterSubmit, !!e.result);
    if (e.result) renderFeedback();
    showSheet(e.result ? e.id : null); showTest();
  }

  // ---------- marking ----------
  const vars = () => { const e = state.exam, h = e.h, w = h.who || h.group; return w ? { s: name(w), n: String(e.rows.length) } : { n: String(e.rows.length) }; };
  function submit() {
    const e = state.exam, list = prac().answers(e.h);
    if (list.some(a => !(parseFloat(e.answers[a.id]) >= 0))) { toast(t('toastAnswers')); return; }
    e.result = {}; list.forEach(a => { e.result[a.id] = parseFloat(e.answers[a.id]); });
    renderExam();
  }
  const withUnit = (x, a) => tie(x.toFixed(a.digits) + (a.unit ? ' ' + a.unit : ''));
  function analyse() {
    const e = state.exam, h = e.h, p = prac(), N = [], n = e.rows.length, pts = points(), list = p.answers(h), chance = p.sampled && p.chance(h, n);
    const rows = list.map((a, i) => { const got = e.result[a.id], diff = got - a.value, points = e.id === 'frequency'; return { a, got, err: points ? Math.round(got) - Math.round(a.value) : diff / a.value * 100, points, out: p.sampled ? Math.abs(diff) / chance[i] : Math.abs(diff / a.value * 100) / p.tol[0] }; });
    const unit = (x, q) => withUnit(x, q), wrote = (i, a, b) => N.push(t('fbWrote', { r: i + 1, a: ltr(a), b: ltr(b) }));
    // Was each square counted as it was?
    e.rows.forEach((o, i) => o.r.forEach((v, j) => { const w = o.truth[j]; if (e.id === 'frequency') { if (v !== w) wrote(i, K.WHO[j] + ' ' + sign(w), K.WHO[j] + ' ' + sign(v)); } else if (e.id === 'density' ? v !== w : Math.abs(v - w) > p.read[j]) wrote(i, e.id === 'density' ? String(w) : j ? w + ' / 25' : w.toFixed(0) + ' klx', e.id === 'density' ? String(v) : j ? v + ' / 25' : v + ' klx'); }));
    const missed = N.length;
    // Does the result follow from the student's own table or line? An answer rounded a little more than shown is never wrong. A slip is never good work.
    const mine = list.map(a => a.from(e.id === 'shade' ? lineOf(e.line) : null, h, e.rows));
    // An answer worked out from the readings themselves is no slip either, when the line is a little off.
    const top = e.id === 'shade' ? list[0].from(E.bestLine(e.id, pts)) : NaN, off = E.away(e.id, e.rows, h, e.line);
    rows.forEach((r, i) => { if (Math.abs(r.got / top - 1) <= (off ? 0.05 : 0.03)) return; const near = e.id === 'frequency' ? 1 : 0.5 * Math.pow(10, -r.a.digits) + 0.03 * Math.abs(mine[i]); if (Math.abs(r.got - mine[i]) > near && r.got !== Number(mine[i].toPrecision(2))) N.push(t(e.id === 'shade' ? 'fbMath' : 'fbTable', { q: t('ans.' + r.a.id, vars()), m: ltr(unit(mine[i], r.a)) })); });
    const sums = N.length - missed;
    // Was the graph drawn through the points?
    if (e.id === 'density') { const best = pts[pts.length - 1].y; if (E.levelOff(e.line[0].y, best)) N.push(t('fbLevel', { a: ltr(e.line[0].y.toFixed(1)), b: ltr(best.toFixed(1)) })); }
    else if (e.id === 'frequency') e.line.forEach((q, i) => { if (E.barOff(q.y, pts[i].y)) N.push(t('fbBar', { s: K.WHO[i], a: ltr(q.y + '%'), b: ltr(pts[i].y.toFixed(0) + '%') })); });
    else { if (Math.abs(mine[0] / top - 1) > 0.05) N.push(t('fbLine', { q: t('ans.half'), a: ltr(unit(mine[0], list[0])), b: ltr(unit(top, list[0])) })); }
    const worst = Math.max(...rows.map(r => r.out));
    if (off && e.id === 'shade') N.push(t('fbLineOff'));
    if (p.sampled) {
      N.unshift(t(e.id === 'density' ? 'fbLuck' : 'fbLuckF', { n: String(n), b: ltr(e.id === 'density' ? chance[0].toFixed(1) + ' /m²' : Math.max(...chance).toFixed(0)) }));
      if (worst > 1 && !missed && !sums) N.splice(1, 0, t('fbChance'));
    }
    N.push(e.pred.pick === p.right ? t('fbPredYes', { a: t('q.' + e.id + '.' + p.right) }) : t('fbPredNo', { a: t('q.' + e.id + '.' + p.right) }));
    N.push(t('fbGuess', { a: ltr(tie(sig(e.pred.guess, 5) + (p.unit === '%' ? '%' : ''))), b: ltr(p.guess() + p.unit) }));
    if (e.helped) N.push(t('fbHelped'));
    const w = e.id === 'frequency' && list.map(a => a.value), g = w && K.WHO.indexOf(h.group), o = w && (g + 1) % 4;
    N.push(t('fact.' + e.id, w ? { a: K.WHO[g], b: K.WHO[o], c: ltr(w[g].toFixed(0) + '%'), d: ltr(w[o].toFixed(0) + '%') } : vars()));
    return { rows, notes: N, worst, slip: sums > 0, clean: !missed && !sums, off };
  }
  // Percent error, or for a percentage the difference in points (of the rounded values, so that the three numbers shown agree)
  const errText = r => (r.err >= 0 ? '+' : '−') + Math.abs(r.err).toFixed(r.points ? 0 : 1) + (r.points ? '' : '%');
  function renderFeedback() {
    const r = analyse(), box = dom.examFeedback, luck = prac().sampled, good = r.worst <= 1 && !r.off && !r.slip;
    box.className = 'feedback-box ' + (good ? 'pass' : r.worst <= 2 || (luck && r.clean) ? 'warn' : 'fail');
    box.textContent = '';
    r.rows.forEach(q => {
      const g = el('div', { className: 'feedback-grid' });
      if (r.rows.length > 1) box.append(el('strong', { textContent: t('ans.' + q.a.id, vars()) }));
      [[t(luck ? 'fbWhole' : 'fbTrue'), withUnit(q.a.value, q.a)], [t('fbCalc'), withUnit(q.got, q.a)], [t(q.points ? 'fbDiff' : 'fbErr'), errText(q)]].forEach(([n, v]) => g.append(el('div', {}, el('div', { textContent: n }), el('strong', { className: 'num', textContent: v }))));
      box.append(g);
    });
    if (good) box.append(el('div', { textContent: luck ? t('fbGoodLuck') : t('fbGood', { n: prac().tol[0] }) }));
    box.append(el('ul', {}, ...r.notes.map(n => el('li', { textContent: n }))));
  }
  // The finished practical for the printed sheet (shared/sheet.js)
  function sheetData() {
    const e = state.exam, T = table(e.id);
    return {
      id: e.id, title: t('p.' + e.id), aim: t('aim.' + e.id, vars()),
      tables: [{ heads: ['#', ...T.heads], rows: e.rows.map((o, i) => [i + 1, ...T.row(o, i)]) }],
      graphs: [dom.plotCanvas.toDataURL()], calc: [dom.lineInfo.textContent, dom.calcText.textContent],
      results: analyse().rows.map(q => [[t('ans.' + q.a.id, vars()), ltr(withUnit(q.got, q.a))], [t(prac().sampled ? 'fbWhole' : 'fbTrue'), ltr(withUnit(q.a.value, q.a))], [t(q.points ? 'fbDiff' : 'fbErr'), ltr(errText(q))]])
    };
  }
  function labSheet() {
    const e = state.exam, r = analyse(), T = table(e.id), out = [t('p.' + e.id), t('aim.' + e.id, vars()), '', T.heads.join('\t')];
    e.rows.forEach((o, i) => out.push(T.row(o, i).join('\t')));
    out.push('', dom.calcText.textContent);
    r.rows.forEach(q => out.push(t('ans.' + q.a.id, vars()) + ': ' + iso(withUnit(q.got, q.a)), t(prac().sampled ? 'fbWhole' : 'fbTrue') + ': ' + iso(withUnit(q.a.value, q.a)), t(q.points ? 'fbDiff' : 'fbErr') + ': ' + iso(errText(q))));
    out.push('', ...r.notes.map(n => '- ' + n));
    return out.join('\n');
  }

  // ---------- modes and language ----------
  function setMode(mode, practical) {
    if (state.mode === 'explore') state.exploreSet = state.set; else if (state.exam) state.exam.set = state.set;
    state.mode = mode; document.body.dataset.mode = mode;
    const ex = mode === 'exam';
    [[dom.tabExplore, !ex], [dom.tabExam, ex]].forEach(([b, on]) => { b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); });
    show(dom.panelExam, ex); show(dom.panelParts, !ex);
    if (ex) { if (!state.exam || practical) newExam(practical || 'density'); else state.set = state.exam.set; } else state.set = state.exploreSet;
    everything();
  }
  function everything() { renderExplore(); renderExam(); renderControls(); wake(); drawPlot(); }
  function applyLanguage() { I18N.apply(STR, state.lang); document.title = I18N.plain(STR, state.lang, 'appTitle'); everything(); }

  function bind() {
    dom.langSelect.addEventListener('change', e => { state.lang = e.target.value; I18N.save(state.lang); applyLanguage(); });
    [dom.tabExplore, dom.tabExam].forEach(b => b.addEventListener('click', () => { if (state.mode !== b.dataset.mode) setMode(b.dataset.mode); }));
    dom.btnGo.addEventListener('click', () => draw()); dom.btnTen.addEventListener('click', () => draw(10)); dom.btnAgain.addEventListener('click', again);
    dom.btnAll.addEventListener('click', () => { state.set.all = true; renderControls(); drawPlot(); });
    const tapping = () => !exam() && state.set.kind === 'field' && state.set.way === 'tap';
    const lay = (x, y) => { const s = state.set, z = s.size, p = [x, y].map(v => clamp(Math.floor(v / z + 1e-9) * z, 0, K.SIDE - z)); s.places = s.places.filter(q => String(q) !== String(p)); s.places.push(p); moved(); };
    dom.benchCanvas.addEventListener('click', ev => {
      if (!tapping()) return;
      const r = dom.benchCanvas.getBoundingClientRect(), [x, y, a] = scene.map, u = ((ev.clientX - r.left) / k - x) / a * K.SIDE, v = (y + a - (ev.clientY - r.top) / k) / a * K.SIDE;
      if (u > -0.7 && u < K.SIDE + 0.7 && v > -0.7 && v < K.SIDE + 0.7) lay(u, v);
    });
    dom.benchCanvas.addEventListener('keydown', ev => {   // the arrow keys move the frame
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[ev.key], p = here(), z = state.set.size;
      if (d && tapping()) { ev.preventDefault(); if (p) lay(p[0] + d[0] * z, p[1] + d[1] * z); else lay(10, 10); }
    });

    dom.selPractical.addEventListener('change', e => { newExam(e.target.value); everything(); });
    dom.btnNew.addEventListener('click', () => { newExam(state.exam.id); everything(); toast(t('toastNew')); });
    dom.stepper.addEventListener('click', e => { const b = e.target.closest('.step'); if (b && !b.disabled) goStep(Number(b.dataset.step)); });
    dom.btnLock.addEventListener('click', lock); dom.btnCheck.addEventListener('click', checkSetup); dom.btnAuto.addEventListener('click', helpSetup);
    dom.btnLog.addEventListener('click', logRow);
    [dom.in0, dom.in1].forEach(i => i.addEventListener('keydown', e => { if (e.key === 'Enter') logRow(); }));
    dom.inCheck.addEventListener('keydown', e => { if (e.key === 'Enter') checkSetup(); });
    dom.btnUndo.addEventListener('click', undo); dom.btnToPlot.addEventListener('click', toPlot);
    dom.btnToCalc.addEventListener('click', () => goStep(4)); dom.btnSubmit.addEventListener('click', submit);
    dom.btnCopy.addEventListener('click', () => { try { navigator.clipboard.writeText(labSheet()).then(() => toast(t('toastCopied')), () => toast(t('toastCopyFailed'))); } catch (x) { toast(t('toastCopyFailed')); } });
    bindPlot();
  }

  // ---------- start ----------
  I18N.menu(dom.langSelect, STR, state.lang);
  const link = /^#(practical|try)-(\w+)$/.exec(location.hash);   // the library links straight to one practical, or to one bench
  state.set = state.exploreSet = E.bench(); if (link && link[1] === 'try' && E.KINDS.includes(link[2])) state.set.kind = link[2];
  bind();
  setMode('explore');
  resize();
  applyLanguage();
  const wanted = link && link[1] === 'practical' && P[link[2]] ? link[2] : null;
  // Raise v when the shape of state.exam changes, so that older saved work is not opened.
  const kept = window.OfflineSave.start({
    name: 'quadrat', v: 1, link: wanted, explore: !!link && link[1] === 'try',
    pack: () => state.exam && { exam: Object.assign({}, state.exam, { set: exam() ? state.set : state.exam.set }) },
    open(work, on) { if (!P[work.exam.id]) throw new Error('unknown practical'); state.exam = work.exam; if (on) setMode('exam'); else renderExam(); },
    again() { newExam(state.exam.id); everything(); toast(t('toastNew')); }
  });
  if (wanted && !kept) setMode('exam', wanted);

  // ---------- Discover: puzzles for ages 9 to 14, on the same bench ----------
  function openBench(s) { state.set = state.exploreSet = s; renderControls(); renderExplore(); drawPlot(); wake(); }
  const put = over => openBench(E.bench(over)), four = (pick, own) => Object.assign({ A: [1, 'even'], B: [1, 'even'], C: [1, 'even'], D: [0.6, 'even'] }, { [pick]: own });
  const HARVEST = 8;
  const PUZZLES = [
    { id: 'rich', hide: '#panelParts, #readouts, #btnAll', vars: () => ({ n: String(HARVEST) }), set: () => put({ seed: 4, pick: 'B', plants: four('B', [2.5, 'groups']), way: 'tap' }), check: () => { const p = here(), n = p ? countAt(state.set, p) : -1; return n >= HARVEST ? null : n < 0 ? 'd.rich.first' : n ? 'd.rich.few' : 'd.rich.none'; } },
    { id: 'most', mix: [[12, 21], [7, 22], [3, 23]], hide: '#panelParts, #btnAll', set: ([n, seed]) => put({ seed, tall: true, plants: four('A', [n, 'even']) }), tested: () => state.set.places.length >= 5 },
    { id: 'fair', ask: 3, right: 1, need: 2, hide: '#selWhoBox, #selPatternBox, #selMeanBox, #selSizeBox, #btnAll', set: () => put({ seed: 31, pick: 'C', plants: four('C', [3, 'edge']), way: 'edge', all: true }), tested: () => (state.set.places.length >= 5 ? state.set.way : null) },
    { id: 'shade', hide: '#panelParts, #readouts', set: () => put({ kind: 'line', seed: 7, half: 40 }), check: () => { const s = state.set, i = K.STATIONS.indexOf(s.x), much = x => K.covered(s, x) > K.PARTS / 2; return i < 0 ? 'd.shade.first' : !much(s.x) ? 'd.shade.less' : i && much(K.STATIONS[i - 1]) ? 'd.shade.far' : null; } }
  ];
  window.OfflineDiscover.start({
    name: 'quadrat', t, puzzles: PUZZLES, hide: '#hint, #real, #panelPlot, #selKindBox',
    explore: () => { if (exam()) setMode('explore'); }, pack: () => state.set, open: openBench
  });
  new ResizeObserver(resize).observe(dom.bench);
  new ResizeObserver(() => drawPlot()).observe(dom.panelPlot);
  if (document.fonts && document.fonts.load) document.fonts.load('600 14px "OL Barlow"').then(resize, () => {});
  window.quadrat = { state, K, E, truth };   // for the browser checks
})();
