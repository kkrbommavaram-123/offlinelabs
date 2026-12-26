/* Microscope: controls, focusing, counting, graph and Practical Mode.
   Optics come from ScopeKernel, slides from ScopeSlides, marking from ScopePracticals, pictures from ScopeDraw.
   All text comes from the JSON block with id "i18n". */
(function () {
  const K = window.ScopeKernel, S = window.ScopeSlides, E = window.ScopePracticals, D = window.ScopeDraw;
  const STR = window.OfflinePack.unpack(JSON.parse(document.getElementById('i18n').textContent));
  const I18N = window.OfflineI18n, P = E.PRACTICALS, OB = K.OBJECTIVES;
  const dom = {};
  document.querySelectorAll('[id]').forEach(e => { dom[e.id] = e; });

  const TOP = 1200, FINE = 60, NEAR = 2.4;   // focus travel in µm; how much "look closer" enlarges
  const state = { lang: I18N.saved(STR), mode: 'explore', slide: 'onion', opts: { density: 90, sap: 0.3, sugar: 0.5, rate: 5, t: 60, mix: [0.86, 0.065, 0.03, 0.02, 0.025] }, bench: null, own: null, exam: null, shots: [], pin: null, swing: 0 };
  // One microscope with one slide on it
  const scopeFor = (set, over) => Object.assign({ set, obj: 1, zoom: 1, x: 0, y: 0, z0: 0, coarse: 0, fine: 0, iris: 0.7, lamp: 0.7, scale: false, angle: 0, cal: 1 }, over);

  // ---------- text ----------
  const t = (key, vars) => I18N.text(STR, state.lang, key, vars);
  const iso = s => I18N.isolate(s, state.lang);
  const ltr = s => (I18N.info(state.lang).dir === 'rtl' && s ? '\u2066' + s + '\u2069' : s);
  const showSheet = window.OfflineSheet.start({ t: (key, vars) => t(key, vars), data: () => sheetData() });
  const showTest = window.OfflineTest.start({   // a teacher's test (shared/testmode.js)
    name: 'microscope', practicals: /*@UNKNOWNS@*/, t: (key, vars) => t(key, vars), exam: () => state.exam, data: () => sheetData(), notes: () => analyse().notes,
    make: (id, rnd) => P[id].make(rnd),
    begin(id, h) {
      if (h && h.index) h.mix = [1 - h.index / 100, ...h.mix.slice(1).map(x => x * h.index / 100 / (1 - h.mix[0]))];   // the share of dividing cells that the teacher chose
      newExam(id, h); everything();
    }
  });
  function toast(msg) {
    dom.toast.textContent = msg; dom.toast.classList.add('show');
    clearTimeout(toast.timer); toast.timer = setTimeout(() => dom.toast.classList.remove('show'), 3400);
  }
  function el(tag, props, ...kids) { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k != null)); return e; }
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const show = (e, on) => e.classList.toggle('hidden', !on);

  // ---------- what is happening now ----------
  const exam = () => state.mode === 'exam';
  const task = () => P[state.exam.id];
  const measuring = () => exam() && state.exam.step === 2;
  const usable = () => !exam() || state.exam.step === 2;     // the microscope can be used
  const kind = () => (measuring() ? task().kind(state.exam.stage) : null);
  const height = () => state.bench.coarse + state.bench.fine;
  const offFocus = () => height() - K.sharpAt(OB[state.bench.obj], state.bench.z0);
  const sharp = () => Math.abs(offFocus()) <= 3 * K.depth(OB[state.bench.obj], state.bench.iris);
  const view = () => { const b = state.bench; return { obj: b.obj, zoom: b.zoom, x: b.x, y: b.y, z: height(), z0: b.z0, coarse: b.coarse, fine: b.fine, iris: b.iris, lamp: b.lamp, scale: b.scale, angle: b.angle * -1, dark: exam() && state.exam.step < 2, swing: state.swing, pin: state.pin, key: '', cal: b.cal }; };

  // ---------- painting ----------
  let scene = D.TALL, k = 1, dpr = 1, asked = false, later = 0, quick = 300;
  const bgCtx = dom.benchRoom.getContext('2d'), ctx = dom.benchCanvas.getContext('2d'), plotCtx = dom.plotCanvas.getContext('2d');
  function resize() {
    const W = dom.bench.clientWidth;
    if (!W) return;
    scene = W >= 560 ? D.WIDE : D.TALL;
    dom.bench.classList.toggle('wide', scene === D.WIDE);
    k = W / scene.w;
    dpr = Math.min(navigator.deviceMemory <= 2 ? 1.5 : 2, window.devicePixelRatio || 1);
    [dom.benchCanvas, dom.benchRoom].forEach(c => { c.width = Math.round(W * dpr); c.height = Math.round(scene.h * k * dpr); });
    [bgCtx, ctx].forEach(c => c.setTransform(dpr * k, 0, 0, dpr * k, 0, 0));
    D.room(bgCtx, scene);
    const e = scene.eye, s = scene.scope, put = (n, x, y, w, h) => Object.assign(n.style, { left: x * k + 'px', top: y * k + 'px', width: w * k + 'px', height: h * k + 'px' });
    put(dom.viewHit, e.x - e.r, e.y - e.r, 2 * e.r, 2 * e.r);
    put(dom.turretHit, s.x + 42 * s.k, s.y + 150 * s.k, 100 * s.k, 98 * s.k);
    put(dom.knobC, s.x + 157 * s.k, s.y + 279 * s.k, 54 * s.k, 54 * s.k); put(dom.knobF, s.x + 169 * s.k, s.y + 291 * s.k, 30 * s.k, 30 * s.k);
    show(dom.knobC, !s.top); show(dom.knobF, !s.top);
    wake(); drawPlot();
  }
  // Paints only when something changed. While things move the picture is coarser; when they stop it is redrawn finely.
  function wake() { if (!asked) { asked = true; requestAnimationFrame(() => { asked = false; paint(false); }); } }
  function paint(finely) {
    if (!state.bench) return;
    clearTimeout(later);
    const o = view(), best = Math.round(Math.min(quick < 220 ? 420 : 660, 2 * scene.eye.r * k * dpr)), t0 = performance.now();
    ctx.clearRect(0, 0, scene.w, scene.h);
    D.paintScope(ctx, scene, state.bench.set, o);
    D.paintEye(ctx, scene, state.bench.set, o, finely ? best : Math.min(best, quick), marksNow());
    if (!finely) {
      const ms = performance.now() - t0;   // a slow phone gets a coarser moving picture
      if (ms > 55) quick = Math.max(130, quick * 0.8); else if (ms < 18) quick = Math.min(340, quick * 1.05);
      later = setTimeout(() => paint(true), 170);
    }
  }
  function changed() { updateReadouts(); updateMarks(); wake(); }

  // ---------- microscope movements ----------
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  function setLens(i) {
    const b = state.bench;
    if (i === b.obj || !usable()) return;
    const from = -(((b.obj - i + 4) % 3) - 1);
    b.obj = i; state.pin = null; keepOff();
    renderControls(); changed();
    if (still.matches) return;
    const t0 = performance.now();
    (function step() { const q = clamp((performance.now() - t0) / 340, 0, 1); state.swing = from * (1 - q) * (1 - q); wake(); if (q < 1) requestAnimationFrame(step); else { state.swing = 0; wake(); } })();
  }
  // The 40x lens is less than a millimetre from the slide. Raise the stage too far and they meet.
  function keepOff() {
    const b = state.bench, o = OB[b.obj];
    if (!K.touches(o, height(), b.z0)) return;
    b.fine = 0; b.coarse = Math.floor((K.sharpAt(o, b.z0) + o.wd) / 10) * 10 - 10;
    if (exam()) state.exam.crash++;
    toast(t('toastCrash'));
  }
  function setFocus(coarse, fine) {
    const b = state.bench;
    if (fine > FINE || fine < -FINE) { const m = Math.trunc(fine / 10) * 10; coarse += m; fine -= m; }   // the fine knob never runs out
    b.coarse = clamp(Math.round(coarse), -TOP, TOP); b.fine = clamp(Math.round(fine), -FINE, FINE);
    keepOff(); syncLive(); changed();
  }
  function autoFocus() { const b = state.bench, z = K.sharpAt(OB[b.obj], b.z0); b.coarse = Math.round(z / 10) * 10; b.fine = Math.round(z - b.coarse); if (exam()) state.exam.focused = true; syncLive(); changed(); }
  const LIMIT = 2600;
  function moveTo(x, y) { const b = state.bench; b.x = clamp(x, -LIMIT, LIMIT); b.y = clamp(y, -LIMIT, LIMIT); changed(); }

  // ---------- touching the picture ----------
  let drag = null;
  const scenePoint = e => { const r = dom.bench.getBoundingClientRect(); return { x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k }; };
  function bindView() {
    const v = dom.viewHit;
    v.addEventListener('pointerdown', e => { if (!usable()) return; const p = scenePoint(e); drag = { p, from: { x: state.bench.x, y: state.bench.y }, far: false }; v.setPointerCapture(e.pointerId); v.focus({ preventScroll: true }); e.preventDefault(); });
    v.addEventListener('pointermove', e => {
      if (!drag) return;
      const p = scenePoint(e), dx = p.x - drag.p.x, dy = p.y - drag.p.y;
      if (!drag.far && Math.hypot(dx, dy) * k < 7) return;
      drag.far = true; const u = D.unit(scene, view()); moveTo(drag.from.x + dx / u, drag.from.y + dy / u);
    });
    v.addEventListener('pointerup', () => { if (drag && !drag.far) tap(drag.p); drag = null; });
    v.addEventListener('pointercancel', () => { drag = null; });
    v.addEventListener('keydown', e => {
      const d = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key], b = state.bench;
      if (!usable()) return;
      if (d) { e.preventDefault(); const s = K.field(OB[b.obj]) / b.zoom / (e.shiftKey ? 60 : 12); moveTo(b.x + d[0] * s, b.y + d[1] * s); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap({ x: scene.eye.x, y: scene.eye.y }); }
    });
    [[dom.knobC, 'coarse', 4], [dom.knobF, 'fine', 0.4]].forEach(([n, key, gain]) => {
      let at = null;
      n.addEventListener('pointerdown', e => { at = { y: e.clientY, v: state.bench[key] }; n.setPointerCapture(e.pointerId); e.preventDefault(); });
      n.addEventListener('pointermove', e => { if (!at || !usable()) return; const w = at.v + (at.y - e.clientY) * gain, b = state.bench; setFocus(key === 'coarse' ? w : b.coarse, key === 'fine' ? clamp(w, -FINE, FINE) : b.fine); });
      ['pointerup', 'pointercancel'].forEach(q => n.addEventListener(q, () => { at = null; }));
      n.addEventListener('keydown', e => { const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key], b = state.bench; if (d && usable()) { e.preventDefault(); setFocus(b.coarse + (key === 'coarse' ? 10 * d : 0), b.fine + (key === 'fine' ? d : 0)); } });
    });
  }
  function tap(p) {
    const o = view(), q = D.toSlide(scene, o, p.x, p.y);
    if (Math.hypot(p.x - scene.eye.x, p.y - scene.eye.y) > scene.eye.r) return;
    if (kind() === 'count') { mark(q, 12 / D.unit(scene, o)); return; }
    if (exam()) return;
    const part = sharp() ? state.bench.set.partAt(q.x, q.y) : 'blurred';
    state.pin = { x: q.x, y: q.y, part, text: t(/^cls/.test(part) ? part : 'part.' + (part || 'empty')) };
    dom.hint.textContent = state.pin.text + '. ' + t('hintExplore');
    wake();
  }

  // ---------- counting with marks ----------
  function mark(q, reach) {
    const e = state.exam, b = state.bench, thing = b.set.hitAt(q.x, q.y);
    let i = e.marks.findIndex(m => (thing && m.id === thing.id) || Math.hypot(m.x - q.x, m.y - q.y) < reach);
    if (i < 0 && thing && e.used.has(thing.id)) { toast(t('toastUsed')); return; }
    if (i >= 0) { const m = e.marks[i]; if (m.c === e.cls) e.marks.splice(i, 1); else m.c = e.cls; }
    else {
      const at = thing && kind() === 'count' ? b.set.world(thing.x, thing.y) : [q.x, q.y];
      e.marks.push({ x: at[0], y: at[1], c: e.cls, id: thing ? thing.id : null, state: thing ? thing.state || 0 : null, n: task().classes.length });
    }
    changed();
  }
  const inField = m => Math.hypot(m.x - state.bench.x, m.y - state.bench.y) <= K.field(OB[state.bench.obj]) / 2;
  const marksNow = () => (kind() === 'count' ? state.exam.old.concat(state.exam.marks) : []);
  const counted = () => (task().fields ? state.exam.marks.filter(inField) : state.exam.marks);   // stomata are counted one field at a time
  function updateMarks() { if (kind() === 'count') { const list = counted(); dom.tools.querySelectorAll('.mark b').forEach((b, i) => { b.textContent = list.filter(m => m.c === i).length; }); } }

  // ---------- controls under the microscope ----------
  const sync = [];
  const syncLive = () => { sync.forEach(f => f()); };
  function row(name, range, extra) {
    const kids = [el('span', { className: 'flow-label', textContent: name })];
    if (range) {
      const r = el('input', { type: 'range', min: range.min, max: range.max, step: range.step, ariaLabel: name });
      r.value = range.get(); r.oninput = () => range.set(parseFloat(r.value));
      sync.push(() => { r.value = range.get(); }); kids.push(r);
    }
    return el('div', { className: 'live-row' + (range ? ' has-range' : '') + (extra ? '' : ' plain') }, ...kids, extra);
  }
  const steps = (list, f, name) => el('div', { className: 'steps-btn' }, ...list.map(d => el('button', { className: 'btn', textContent: (d < 0 ? '−' : '+') + Math.abs(d), ariaLabel: name + ' ' + d + ' µm', onclick: () => f(d) })));
  const percent = get => { const o = el('output', { className: 'field-val num' }), f = () => { o.textContent = Math.round(get() * 100) + '%'; }; sync.push(f); f(); return o; };
  function renderControls() {
    const b = state.bench, live = dom.live, tools = dom.tools, more = dom.more, on = usable();
    sync.length = 0; [live, tools, more].forEach(n => { n.textContent = ''; });
    dom.bench.classList.toggle('counting', kind() === 'count');
    show(dom.btnShot, !exam()); show(dom.btnFocus, on); show(dom.readouts, !exam()); show(dom.hint, on);
    show(dom.entry, measuring());
    show(dom.bench.nextElementSibling, on);
    if (!on) return;
    dom.hint.textContent = t(!exam() ? 'hintExplore' : kind() !== 'count' ? 'hintScale' : task().classes.length > 1 ? 'hintCount' : 'hintOne');
    live.append(el('div', { className: 'segmented three' }, ...OB.map((o, i) => { const n = el('button', { className: 'seg-btn lens-btn' + (i === b.obj ? ' active' : ''), textContent: o.m + '×', ariaPressed: i === b.obj, onclick: () => setLens(i) }); n.style.setProperty('--band', D.RINGS[i]); return n; })));
    live.append(row(t('coarse'), { min: -TOP, max: TOP, step: 10, get: () => b.coarse, set: v => setFocus(v, b.fine) }, steps([-100, 100], d => setFocus(b.coarse + d, b.fine), t('coarse'))));
    live.append(row(t('fine'), { min: -FINE, max: FINE, step: 1, get: () => b.fine, set: v => setFocus(b.coarse, v) }, steps([-10, -1, 1, 10], d => setFocus(b.coarse, b.fine + d), t('fine'))));
    const zoom = el('button', { className: 'btn', textContent: t(b.zoom > 1 ? 'btnUnzoom' : 'btnZoom'), ariaPressed: b.zoom > 1, onclick: () => { b.zoom = b.zoom > 1 ? 1 : NEAR; renderControls(); changed(); } });

    if (kind() === 'count') {
      const p = task(), e = state.exam;
      if (p.vary === 'sugar') tools.append(sugarPicker(v => { e.vary.sugar = v; e.marks = []; e.old = []; e.used.clear(); b.set = p.slide(e.h, e.stage, e.vary); renderControls(); changed(); }, e.vary.sugar));
      const box = el('div', { className: 'marks' });
      p.classes.forEach((c, i) => {
        const m = el('button', { className: 'mark' + (i === e.cls ? ' active' : ''), ariaPressed: i === e.cls, onclick: () => { e.cls = i; renderControls(); changed(); } }, el('i', { textContent: p.classes.length > 1 ? i + 1 : '' }), el('span', { textContent: t('cls.' + c) }), el('b', { className: 'num', textContent: '0' }));
        m.style.setProperty('--c', D.MARKS[i]); box.append(m);
      });
      tools.append(box);
    }
    if (measuring() && task().vary === 't') {
      const e = state.exam, now = el('output', { className: 'field-val num', textContent: e.vary.t + ' min' });
      tools.append(row(t('lblTime'), null, el('div', { className: 'steps-btn' }, now, el('button', { className: 'btn btn-pour', textContent: t('btnWait'), disabled: e.vary.t >= 120, onclick: () => { e.vary.t += 10; b.set = task().slide(e.h, 0, e.vary); renderControls(); changed(); } }))));
    }
    if (measuring() && task().scale) tools.append(angleRow());
    if (measuring()) tools.append(el('div', { className: 'btn-row' }, zoom)); else live.append(el('div', { className: 'btn-row' }, zoom));

    more.append(row(t('iris'), { min: 0.15, max: 1, step: 0.05, get: () => b.iris, set: v => { b.iris = v; syncLive(); changed(); } }, percent(() => b.iris)));
    more.append(row(t('lamp'), { min: 0.05, max: 1, step: 0.05, get: () => b.lamp, set: v => { b.lamp = v; syncLive(); changed(); } }, percent(() => b.lamp)));
    const go = (dx, dy) => { const s = K.field(OB[b.obj]) / b.zoom / 6; moveTo(b.x - dx * s, b.y - dy * s); };   // these push the slide itself, so the picture goes the other way
    more.append(row(t('moveSlide'), null, el('div', { className: 'steps-btn' }, ...[['←', 'left', -1, 0], ['→', 'right', 1, 0], ['↑', 'up', 0, -1], ['↓', 'down', 0, 1]].map(([s, n, x, y]) => el('button', { className: 'btn', textContent: s, ariaLabel: t('moveSlide') + ' ' + s, onclick: () => go(x, y) })))));
    if (!exam()) {
      const box = el('input', { type: 'checkbox', checked: b.scale, onchange: () => { b.scale = box.checked; renderControls(); changed(); } });
      more.append(el('label', { className: 'toggle-item' }, box, el('span', { textContent: t('toggleScale') })));
      if (b.scale) more.append(angleRow());
    }
  }
  const angleRow = () => { const b = state.bench; return row(t('turnEye'), { min: -90, max: 90, step: 1, get: () => b.angle, set: v => { b.angle = v; syncLive(); changed(); } }, (() => { const o = el('output', { className: 'field-val num' }), f = () => { o.textContent = b.angle + '°'; }; sync.push(f); f(); return o; })()); };
  function sugarPicker(set, now) {
    const s = el('select', { className: 'input-ctrl', id: 'selSugar', onchange: () => set(Number(s.value)) });
    for (let i = 0; i <= 7; i++) s.append(new Option((i / 10).toFixed(1) + ' mol/L', i / 10)); s.value = now;
    return el('div', { className: 'field' }, el('label', { className: 'field-label', htmlFor: 'selSugar', textContent: t('lblSugar') }), s);
  }
  const um = x => (x >= 1000 ? (x / 1000).toFixed(1) + ' mm' : x >= 10 ? Math.round(x) + ' µm' : x.toFixed(1) + ' µm');
  function updateReadouts() {
    if (exam()) return;
    const b = state.bench, o = OB[b.obj];
    dom.readouts.textContent = '';
    [['outPower', K.power(o) + '×'], ['outField', um(K.field(o))], ['outDetail', um(K.resolution(o, b.iris))], ['outDepth', um(K.depth(o, b.iris))]].forEach(([n, v]) => dom.readouts.append(el('div', {}, el('span', { textContent: t(n) }), el('output', { className: 'num', textContent: v }))));
  }

  // ---------- explore: slides and notebook ----------
  const CHOICES = {   // slide: [option, text key, values, how to show one]
    leaf: ['density', 'lblSide', [90, 28], v => t(v > 50 ? 'stage.stomata.lower' : 'stage.stomata.upper')],
    rhoeo: ['sugar', 'lblSugar', [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7], v => v.toFixed(1) + ' mol/L'],
    pollen: ['t', 'lblTime', [0, 15, 30, 60, 90, 120], v => v + ' min']
  };
  const ORDER = ['letter', 'onion', 'cheek', 'leaf', 'rhoeo', 'root', 'pollen', 'yeast', 'amoeba', 'micro'], CLOSE = ['cheek', 'root', 'yeast'], WIDE = ['letter'];
  function loadSlide() {
    const set = S.slide(state.slide, 5, Object.assign({ rot: state.slide === 'letter' || state.slide === 'micro' ? 0 : 0.35 }, state.opts)), c = set.cells.slice().sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y))[0];
    const at = c ? set.world(c.x, c.y) : [0, 0], keep = state.own, same = keep && keep.set.type === set.type;
    state.pin = null;
    state.own = state.bench = same ? Object.assign(keep, { set }) : scopeFor(set, { x: at[0], y: at[1], obj: CLOSE.includes(state.slide) ? 2 : WIDE.includes(state.slide) ? 0 : 1, iris: 0.7, lamp: CLOSE.includes(state.slide) ? 0.95 : 0.7, scale: same ? keep.scale : state.slide === 'micro' });
    if (!same) { const z = K.sharpAt(OB[state.bench.obj], 0); state.bench.coarse = Math.round(z / 10) * 10; state.bench.fine = Math.round(z - state.bench.coarse); }
  }
  function renderExplore() {
    const sel = dom.selPreset;
    sel.textContent = ''; ORDER.forEach(id => sel.append(new Option(t('slide.' + id), id))); sel.value = state.slide;
    dom.slideAbout.textContent = t('about.' + state.slide);
    dom.partProps.textContent = '';
    const c = CHOICES[state.slide];
    if (c) {
      const [field, key, list, name] = c, q = el('select', { className: 'input-ctrl', id: 'prop' });
      list.forEach(v => q.append(new Option(name(v), v))); q.value = state.opts[field];
      q.onchange = () => { state.opts[field] = Number(q.value); loadSlide(); changed(); };
      dom.partProps.append(el('div', { className: 'field' }, el('label', { className: 'field-label', htmlFor: 'prop', textContent: t(key) }), q));
    }
    show(dom.bookEmpty, !state.shots.length); show(dom.btnClear, state.shots.length); dom.shots.textContent = '';
    state.shots.forEach(s => {
      const name = t('slide.' + s.type) + ', ' + ltr(s.power + '×');
      dom.shots.append(el('figure', {}, el('img', { src: s.src, alt: name, width: 480, height: 480 }), el('figcaption', { textContent: name }), el('a', { href: s.src, download: 'offlinelabs-' + s.type + '-' + s.power + 'x.jpg', textContent: t('btnSave') })));
    });
  }
  function takePicture() {   // a round picture with a scale bar, as in a lab notebook
    const c = el('canvas', { width: 480, height: 480 }), q = c.getContext('2d'), g = { w: 480, h: 480, eye: { x: 240, y: 226, r: 216 } }, o = Object.assign(view(), { swing: 0 });
    q.fillStyle = '#0a313c'; q.fillRect(0, 0, 480, 480); D.paintEye(q, g, state.bench.set, o, 560, []);
    const u = D.unit(g, o), bar = [1000, 500, 200, 100, 50, 20, 10, 5].find(v => v * u < 130) || 5;
    q.fillStyle = 'rgba(10,49,60,.85)'; q.beginPath(); q.roundRect(480 - bar * u - 40, 424, bar * u + 32, 46, 8); q.fill();
    D.line(q, [[480 - bar * u - 24, 459], [456, 459]], '#fff', 4); D.text(q, bar + ' µm', 456 - bar * u / 2, 441, 18, '#fff');
    state.shots.unshift({ src: c.toDataURL('image/jpeg', 0.86), type: state.slide, power: K.power(OB[o.obj]) }); state.shots.length = Math.min(8, state.shots.length);
    renderExplore(); toast(t('toastShot'));
  }

  // ---------- Practical Mode ----------
  function newExam(id, given) {
    const p = P[id];
    state.exam = { id, run: Math.random(), h: given || p.make(Math.random), stage: 0, step: 0, maxStep: 0, pred: null, prep: [], order: [], rows: p.stages.map(() => []), lines: p.stages.map(() => null), lineTab: 0, answers: {}, result: null, vary: { sugar: 0, t: 0 }, cls: 0, marks: [], old: [], used: new Set(), crash: 0, helped: false, focused: false, bad: '' };
    document.querySelectorAll('input[name=pred]').forEach(r => { r.checked = false; });
    layStage(0);
  }
  const clearInputs = () => { dom.in0.value = dom.in1.value = ''; };
  // A new slide: under the 4x lens, out of focus and a little off the middle, as it would be on a real bench.
  function layStage(s) {
    const e = state.exam, p = P[e.id], r = Math.random, side = r() < 0.5 ? -1 : 1;
    e.stage = s; e.prep = []; e.marks = []; e.old = []; e.used.clear(); e.cls = 0; e.bad = '';
    const steps = [0, 1, 2, 3]; do steps.sort(() => r() - 0.5); while (steps.every((x, i) => x === i)); e.order = steps;
    const z0 = Math.round(-250 + 500 * r());
    e.bench = state.bench = scopeFor(p.slide(e.h, s, e.vary), { obj: 0, z0, coarse: Math.round((z0 + side * (320 + 160 * r())) / 10) * 10, x: -300 + 600 * r(), y: -250 + 500 * r(), iris: 0.7, lamp: 0.7, scale: !!p.scale, cal: e.h.cal || 1 });
    clearInputs();
  }
  const stageName = (id, s) => t('stage.' + id + '.' + P[id].stages[s]);
  const toTop = () => { if (window.innerWidth <= 1020) window.scrollTo(0, 0); };
  function goStep(n) {
    const e = state.exam;
    if (n > e.maxStep) return;
    e.step = n;
    if (n === 3) e.lines.forEach((L, s) => { if (!L) e.lines[s] = startLine(s); });
    renderExam(); renderControls(); changed(); drawPlot(); toTop();
  }
  function lock() {
    const e = state.exam, r = document.querySelector('input[name=pred]:checked');
    if (!r) { toast(t('toastPredict')); return; }
    e.pred = Number(r.value); e.maxStep = 1; goStep(1);
  }
  function prepStep(i) {
    const e = state.exam;
    if (i === e.prep.length) { e.prep.push(i); e.bad = ''; } else e.bad = 'chkOrder';
    renderPrep();
  }
  function onStage() {
    const e = state.exam;
    if (e.prep.length < 4) { e.bad = 'chkMore'; renderPrep(); return; }
    e.maxStep = Math.max(2, e.maxStep); goStep(2); toast(t('toastOnStage'));
  }
  function renderPrep() {
    const e = state.exam, type = task().prep[e.stage] || task().prep[0], kinds = E.PREP[type];
    dom.schematic.innerHTML = D.schematic(e.prep.map(i => kinds[i])); dom.prep.textContent = '';
    e.order.forEach(i => { const n = e.prep.indexOf(i); dom.prep.append(el('button', { className: 'btn' + (n >= 0 ? ' done' : ''), disabled: n >= 0, onclick: () => prepStep(i) }, el('b', { textContent: n >= 0 ? n + 1 : '?' }), el('span', { textContent: t('prep.' + type + '.' + i) }))); });
    dom.checkMsg.textContent = e.bad ? t(e.bad) : '';
  }

  // ---------- readings ----------
  const TABLE = {   // names of the values, the worked-out columns, and how to work them out
    ruler: () => ({ head: [t('colEye'), t('colStage')], more: ['µm'], work: r => [Math.round(r[1] * 10)] }),
    length: e => (e.id === 'pollen' ? { head: ['t (min)', t('colTube')], more: ['µm'], work: r => [Math.round(r[1] * 10)] } : { head: [t('colCell')], more: [], work: () => [] }),
    count: e => {
      const p = P[e.id], names = p.classes.map((c, i) => (p.classes.length > 2 ? String(i + 1) : t('cls.' + c)));
      return p.vary ? { head: ['mol/L', ...names], more: ['%'], work: r => [Math.round(100 * r[1] / (r[1] + r[2]))] } : { head: names, more: [], work: () => [] };
    }
  };
  const tableFor = s => TABLE[P[state.exam.id].kind(s)](state.exam);
  function logRow() {
    const e = state.exam, p = task(), b = state.bench, rows = e.rows[e.stage], how = kind(), need = how === 'ruler' ? 2 : 1;
    const say = (key, v) => { toast(t(key, v)); };
    if (b.obj !== p.obj) return say('toastLens', { n: OB[p.obj].m });
    if (!sharp()) return say('toastBlur');
    let o;
    if (how === 'count') {
      const list = counted();
      if (p.fields) {
        if (rows.some(q => Math.hypot(q.at[0] - b.x, q.at[1] - b.y) < 0.9 * K.field(OB[b.obj]))) return say('toastField');
        const real = b.set.within(b.x, b.y, K.field(OB[b.obj]) / 2), hit = new Set(list.filter(m => m.id != null).map(m => m.id));
        if (!list.length && real.length) return say('toastMark');
        if (!b.set.within(b.x, b.y, 60).length && !b.set.partAt(b.x, b.y)) return say('toastEmpty');
        o = { r: [list.length], truth: [real.length], at: [b.x, b.y], missed: real.filter(q => !hit.has(q.id)).length, extra: list.filter(m => m.id == null).length };
      } else {
        if (list.length < p.least) return say('toastFew', { n: p.least });
        if (p.vary && rows.some(q => q.r[0] === e.vary[p.vary])) return say('toastSameSugar');
        const n = p.classes.map((_, i) => list.filter(m => m.c === i).length), real = p.classes.map((_, i) => list.filter(m => m.state === i).length);
        o = { r: p.vary ? [e.vary[p.vary], ...n] : n, truth: real, passed: e.id !== 'mitosis' ? [] : E.passed(b.set, list.map(m => m.id), e.used), states: list.filter(m => m.state != null).map(m => m.state), wrong: list.filter(m => m.state != null && m.state !== m.c).length, extra: list.filter(m => m.state == null).length };
      }
      if (!p.vary) { e.old.push(...e.marks.map(m => Object.assign({}, m, { old: true, row: rows.length }))); e.marks.forEach(m => { if (m.id != null) e.used.add(m.id); }); }
      e.marks = [];
    } else {
      const r = ['in0', 'in1'].slice(0, need).map(i => parseFloat(dom[i].value));
      if (r.some(x => !(x > 0)) || r[0] > 100 * need || (how === 'ruler' && r[1] > 100)) return say('toastNeed');
      if (how === 'ruler') { if (rows.some(q => Math.abs(q.r[0] - r[0]) < 5)) return say('toastSameLength'); o = { r, truth: [r[0], r[0] * b.cal] }; }
      else {
        const c = b.set.hitAt(b.x, b.y);
        if (!c || (p.vary && c.len <= 0)) return say(p.vary ? 'toastNoTube' : 'toastNoCell');
        const real = c.len / 10 / b.cal;
        if (p.vary) { if (rows.some(q => q.r[0] === e.vary.t)) return say('toastSameTime'); o = { r: [e.vary.t, r[0]], truth: [e.vary.t, real], id: c.id }; }
        else { if (rows.some(q => q.id === c.id)) return say('toastSameCell'); o = { r, truth: [real], id: c.id }; }
      }
    }
    rows.push(o); e.lines[e.stage] = null; e.result = null; clearInputs();
    renderExam(); drawPlot(); changed(); toast(t('toastRow', { n: rows.length }));
  }
  const least = () => Math.min(task().need[state.exam.stage], 3);   // readings needed before the next stage or the graph
  const more = () => { const p = task(), e = state.exam, rows = e.rows[e.stage]; return Math.max(p.need[e.stage] - rows.length, p.enough && !p.enough(rows) ? 1 : 0); };
  const tooFew = () => state.exam.rows[state.exam.stage].length < least() || !!(task().enough && more());
  function undo() {
    const e = state.exam;
    e.rows[e.stage].pop(); e.lines[e.stage] = null; e.result = null;
    e.old = e.old.filter(m => { const keep = m.row !== e.rows[e.stage].length; if (!keep) e.used.delete(m.id); return keep; });   // the cells of that row can be counted again
    if (tooFew()) e.maxStep = Math.min(e.maxStep, 2);   // the graph and the marking need readings
    renderExam(); drawPlot(); changed();
  }
  function nextStage() {
    const e = state.exam, p = task();
    if (tooFew()) { toast(e.rows[e.stage].length < least() ? t('toastMore') : t('needMore', { n: more() })); return; }
    if (e.stage + 1 < p.stages.length) { layStage(e.stage + 1); if (p.prep[e.stage]) { e.maxStep = 1; goStep(1); } else goStep(2); }
    else { e.maxStep = 4; goStep(3); }
  }

  // ---------- graph ----------
  const points = s => E.points(task(), state.exam.rows[s], s);
  function graph() { const e = state.exam, s = e.step >= 3 ? e.lineTab : e.stage, p = task(), pts = points(s); return { p, s, pts, a: p.range(pts, s), kind: p.line(s) }; }
  const startLine = s => E.start(state.exam.id, state.exam.rows[s], state.exam.h, s);
  function plotBox(a) {
    const W = dom.plotCanvas.clientWidth, H = dom.plotCanvas.clientHeight, pad = { l: 52, r: 14, t: 12, b: 46 }, w = W - pad.l - pad.r, h = H - pad.t - pad.b;
    return { a, W, H, pad, w, h, X: v => pad.l + (v - a.x0) / (a.x - a.x0) * w, Y: v => pad.t + h - (v - a.y0) / (a.y - a.y0) * h, toX: q => a.x0 + (q - pad.l) / w * (a.x - a.x0), toY: q => a.y0 + (pad.t + h - q) / h * (a.y - a.y0) };
  }
  function tick(range) { const p = Math.pow(10, Math.floor(Math.log10(range / 4))); return [1, 2, 5, 10].map(m => m * p).find(v => range / v <= 7); }
  const TEAL = '#0d5c6b', PINK = '#c4126a';
  function drawPlot() {
    const c = plotCtx, W = dom.plotCanvas.clientWidth, H = dom.plotCanvas.clientHeight;
    if (!W || !exam() || !state.exam) return;
    dom.plotCanvas.width = Math.round(W * dpr); dom.plotCanvas.height = Math.round(H * dpr);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const { p, s, pts, a, kind: how } = graph(), b = plotBox(a), { pad } = b, right = pad.l + b.w, foot = pad.t + b.h, bars = how === 'bars';
    c.fillStyle = '#fbfefd'; c.fillRect(pad.l, pad.t, b.w, b.h);
    const sx = bars ? 1 : tick(a.x - a.x0), sy = tick(a.y - a.y0), each = (lo, hi, q, f) => { for (let i = Math.ceil(lo / q - 1e-6); i * q <= hi + q * 1e-6; i++) f(Number((i * q).toPrecision(8))); };
    const grid = (dx, dy, color) => { c.strokeStyle = color; c.lineWidth = 1; c.beginPath(); if (!bars) each(a.x0, a.x, dx, v => { const x = Math.round(b.X(v)) + 0.5; c.moveTo(x, pad.t); c.lineTo(x, foot); }); each(a.y0, a.y, dy, v => { const y = Math.round(b.Y(v)) + 0.5; c.moveTo(pad.l, y); c.lineTo(right, y); }); c.stroke(); };
    if (how !== 'level') grid(sx / 5, sy / 5, 'rgba(13,92,107,.09)');
    grid(sx, sy, 'rgba(13,92,107,.26)');
    each(a.x0, a.x, sx, v => D.text(c, String(v), b.X(v), foot + 14, 13, bars ? D.MARKS[v - 1] : '#46606a')); each(a.y0, a.y, sy, v => D.text(c, String(v), pad.l - 6, b.Y(v), 13, '#46606a', 'right'));
    D.text(c, a.xl, right, H - 14, 14, '#10282f', 'right');
    c.save(); c.translate(11, pad.t + b.h / 2); c.rotate(-Math.PI / 2); D.text(c, a.yl, 0, 0, 14, '#10282f'); c.restore();
    D.line(c, [[pad.l, pad.t], [pad.l, foot], [right, foot]], '#10282f', 1.6);
    c.save(); c.beginPath(); c.rect(pad.l - 7, pad.t - 7, b.w + 14, b.h + 14); c.clip();
    if (how === 'cross') { c.setLineDash([6, 5]); D.line(c, [[pad.l, b.Y(50)], [right, b.Y(50)]], 'rgba(16,40,47,.55)', 1.4); c.setLineDash([]); }
    if (p.curve && pts.length > 2) D.line(c, pts.map(q => [b.X(q.x), b.Y(q.y)]).sort((u, v) => u[0] - v[0]), 'rgba(13,92,107,.55)', 1.8);
    const e = state.exam, L = e.step === 3 && e.lines[e.lineTab];
    if (L && bars) L.forEach((q, i) => { const w = b.w / 13; c.fillStyle = D.MARKS[i] + '33'; c.fillRect(b.X(q.x) - w, b.Y(q.y), 2 * w, foot - b.Y(q.y)); D.line(c, [[b.X(q.x) - w, b.Y(q.y)], [b.X(q.x) + w, b.Y(q.y)]], D.MARKS[i], 3); });
    if (!bars || e.rows[s].length) pts.forEach(q => { if (bars) D.line(c, [[b.X(q.x) - 9, b.Y(q.y)], [b.X(q.x) + 9, b.Y(q.y)]], '#10282f', 3); else { D.disc(c, b.X(q.x), b.Y(q.y), 5.6, '#fff'); D.disc(c, b.X(q.x), b.Y(q.y), 4.2, TEAL); } });
    if (L) {
      if (how === 'cross') D.line(c, [[b.X(L[0].x), pad.t], [b.X(L[0].x), foot]], PINK, 2);
      else if (!bars) { const { m, c: q } = lineOf(L, how); D.line(c, [[pad.l, b.Y(q + m * a.x0)], [right, b.Y(q + m * a.x)]], PINK, 2); }
      L.forEach((q, n) => { const col = bars ? D.MARKS[n] : PINK; D.disc(c, b.X(q.x), b.Y(q.y), 12, col + '33'); D.ring(c, b.X(q.x), b.Y(q.y), 7.5, col, n === grip ? 4 : 2.6); });
    }
    c.restore();
    dom.plotLegend.textContent = p.stages.length > 1 ? stageName(e.id, s) : bars ? S.PHASES.map((q, i) => i + 1 + ' ' + t('cls.' + q)).join(' · ') : '';
  }
  let grip = 0, pulling = false;
  const activeLine = () => exam() && state.exam.step === 3 && state.exam.lines[state.exam.lineTab];
  function moveLine(x, y) {
    const L = activeLine(), { a, kind: how } = graph(), q = L[grip] || L[0];
    if (how === 'cross') q.x = clamp(x, a.x0, a.x);
    else {
      if (how === 'slope') { const nx = clamp(x, a.x0, a.x); if (Math.abs(nx - L[1 - grip].x) < (a.x - a.x0) * 0.02) return; q.x = nx; }
      q.y = clamp(y, a.y0, a.y);
    }
    renderLineInfo(); drawPlot();
  }
  function bindPlot() {
    const at = ev => { const r = dom.plotCanvas.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; }, c = dom.plotCanvas;
    c.addEventListener('pointerdown', ev => {
      const L = activeLine(); if (!L) return;
      const [x, y] = at(ev), { a, kind: how } = graph(), b = plotBox(a), d = L.map(q => (how === 'level' ? Math.abs(b.Y(q.y) - y) : how === 'slope' ? Math.hypot(b.X(q.x) - x, b.Y(q.y) - y) : Math.abs(b.X(q.x) - x)));
      if (Math.min(...d) > 60) return;
      grip = d.indexOf(Math.min(...d)); pulling = true; c.setPointerCapture(ev.pointerId); drawPlot();
    });
    c.addEventListener('pointermove', ev => { if (!pulling) return; const [x, y] = at(ev), g = graph(), b = plotBox(g.a), v = b.toY(y), mark = g.kind === 'bars' && g.pts[grip].y; moveLine(b.toX(x), mark !== false && Math.abs(v - mark) < 1 ? mark : v); });   // small bars are hard to hit with a finger
    ['pointerup', 'pointercancel'].forEach(n => c.addEventListener(n, () => { pulling = false; }));
    c.addEventListener('keydown', ev => {
      const L = activeLine(); if (!L) return;
      const { a, kind: how } = graph(), q = L[grip] || L[0], s = ev.shiftKey ? 0.05 : 0.005, d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[ev.key];
      if (d && !(how === 'bars' && d[0])) { ev.preventDefault(); moveLine(q.x + d[0] * s * (a.x - a.x0), q.y + d[1] * s * (a.y - a.y0)); }
      else if (L.length > 1 && (ev.key === 'Enter' || ev.key === ' ' || d)) { ev.preventDefault(); grip = (grip + (d ? d[0] : 1) + L.length) % L.length; drawPlot(); }
    });
  }
  const lineOf = (L, how) => (L ? E.drawn(how, L) : null);
  function renderLineInfo() {
    const e = state.exam, L = e.lines[e.lineTab], { a, kind: how } = graph();
    if (!L) { dom.lineInfo.textContent = ''; return; }
    const pair = w => ltr('(' + (a.x > 10 ? w.x.toFixed(1) : w.x.toFixed(2)) + '\u00a0' + Math.round(w.y) + ')');
    dom.lineInfo.textContent = how === 'slope' ? t('linePoints', { a: pair(L[0]), b: pair(L[1]) }) : how === 'level' ? t('lineLevel', { a: ltr(L[0].y.toFixed(1)) }) : how === 'cross' ? t('lineLevel', { a: ltr(L[0].x.toFixed(2) + ' mol/L') }) : ltr(L.map((q, i) => i + 1 + ':\u00a0' + q.y.toFixed(1) + '%').join(' · '));
  }

  // ---------- render Practical Mode ----------
  function renderExam() {
    const e = state.exam;
    if (!e) return;
    const p = P[e.id], s = e.stage, rows = e.rows[s], many = p.stages.length > 1;
    document.body.dataset.step = e.step;
    dom.examTitle.textContent = t('p.' + e.id);
    dom.stepper.querySelectorAll('.step').forEach(b => {
      const i = Number(b.dataset.step);
      b.classList.toggle('active', i === e.step); b.classList.toggle('done', i < e.maxStep && i !== e.step); b.disabled = i > e.maxStep;
      if (i === e.step) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
    for (let i = 0; i < 5; i++) show(dom['st' + i], i === e.step);

    // 1 Predict
    dom.selPractical.textContent = ''; Object.keys(P).forEach(id => dom.selPractical.append(new Option(t('p.' + id), id))); dom.selPractical.value = e.id;
    dom.aim.textContent = t('aim.' + e.id); dom.predText.textContent = t('q.' + e.id);
    [0, 1, 2].forEach(i => { dom['pred' + i].textContent = t('q.' + e.id + '.' + i); });
    document.querySelectorAll('#predQ input, #btnLock').forEach(x => { x.disabled = e.pred != null; });

    // 2 Configure, 3 Measure
    [dom.stage1, dom.stage2].forEach(x => { x.textContent = many ? stageName(e.id, s) : ''; show(x, many); });
    renderPrep();
    dom.measText.textContent = t('meas.' + e.id + (e.id === 'size' ? '.' + s : ''));
    const T = tableFor(s), heads = ['#', ...T.head, ...T.more];
    dom.examHead.textContent = dom.examBody.textContent = '';
    dom.examHead.append(el('tr', {}, ...heads.map(h => el('th', { textContent: h }))));
    if (!rows.length) { const td = el('td', { colSpan: heads.length, textContent: t('noReadings') }); td.style.textAlign = 'center'; td.style.color = 'var(--muted)'; dom.examBody.append(el('tr', {}, td)); }
    rows.forEach((o, i) => dom.examBody.append(el('tr', {}, ...[i + 1, ...o.r, ...T.work(o.r)].map(v => el('td', { className: 'num', textContent: v })))));
    const how = p.kind(s), names = how === 'ruler' ? T.head : [T.head[T.head.length - 1]];
    [0, 1].forEach(i => { show(dom['fld' + i], how !== 'count' && i < names.length); dom['lab' + i].textContent = how !== 'count' && names[i] || ''; });
    dom.entry.classList.toggle('one', how !== 'ruler');
    dom.btnUndo.disabled = !rows.length;
    const left = more();
    dom.needNote.textContent = left <= 0 ? t('needDone') : t('needMore', { n: left }); dom.needNote.className = 'note' + (left <= 0 ? ' ok' : '');
    dom.btnStage.textContent = s + 1 < p.stages.length ? t('btnNextStage', { s: stageName(e.id, s + 1) }) : t('btnNext');

    // 4 Plot
    const how4 = p.line(e.lineTab);
    dom.plotText.textContent = t('plot.' + (how4 === 'slope' ? e.id === 'size' ? 'cal' : 'pollen' : how4));
    show(dom.lineTabs, many); dom.lineTabs.textContent = '';
    p.stages.forEach((q, i) => dom.lineTabs.append(el('button', { className: 'seg-btn' + (i === e.lineTab ? ' active' : ''), textContent: stageName(e.id, i), onclick: () => { e.lineTab = i; grip = 0; renderExam(); drawPlot(); } })));
    if (e.step === 3) renderLineInfo();
    dom.plotCanvas.tabIndex = e.step === 3 ? 0 : -1;
    show(dom.panelPlot, e.step === 2 || e.step === 3);

    // 5 Calculate
    dom.calcText.textContent = t('calc.' + e.id); dom.answers.textContent = '';
    if (e.step === 4) { const now = e.lines.map((L, i) => own(L, i)).filter(Boolean); if (now.length) dom.answers.append(el('p', { className: 'note strong', textContent: t('yourGraph') + ' ' + now.map(ltr).join(', ') })); }
    p.answers(e.h, e.rows).forEach(a => {
      const id = 'ans-' + a.id, inp = el('input', { type: 'number', id, className: 'input-ctrl', step: 'any', min: a.signed ? '' : 0, inputMode: 'decimal', value: e.answers[a.id] == null ? '' : e.answers[a.id] });
      inp.oninput = () => { e.answers[a.id] = inp.value; };
      dom.answers.append(el('div', { className: 'field' }, el('label', { className: 'field-label', htmlFor: id, textContent: t('ans.' + a.id) }), inp));
    });
    show(dom.examFeedback, e.result); show(dom.afterSubmit, e.result);
    showSheet(e.result ? e.id : null);
    if (e.result) renderFeedback();
    showTest();
  }
  function own(L, i) {   // what the student's own graph says, repeated beside the answers
    const how = task().line(i), q = lineOf(L, how);
    if (!q) return '';
    return how === 'slope' ? q.m.toFixed(2) + (state.exam.id === 'size' ? ' µm/N' : ' µm/min') : how === 'level' ? 'N = ' + q.c.toFixed(1) : how === 'cross' ? q.x.toFixed(2) + ' mol/L' : q.bars.map((v, n) => n + 1 + ':\u00a0' + v.toFixed(1) + '%').join(' · ');
  }

  // ---------- marking ----------
  function submit() {
    const e = state.exam, list = task().answers(e.h, e.rows);
    if (list.some(a => !(E.number(a, e.answers[a.id]) > 0))) { toast(t('toastAnswers')); return; }
    e.result = {}; list.forEach(a => { e.result[a.id] = E.number(a, e.answers[a.id]); });
    renderExam();
  }
  const withUnit = (x, a) => x.toFixed(a.digits) + (a.unit === '%' ? '%' : ' ' + a.unit);
  function analyse() {
    const e = state.exam, p = task(), lines = e.lines.map((L, i) => lineOf(L, p.line(i))), all = e.rows.flat(), N = [], total = f => all.reduce((a, o) => a + (o[f] || 0), 0);
    const rows = p.answers(e.h, e.rows).map(a => ({ a, got: e.result[a.id], err: (e.result[a.id] / a.value - 1) * 100 }));
    if (p.classes) {
      if (p.fields) N.push(t('fbMissed', { n: total('missed'), m: total('extra') }));
      else N.push(t('fbWrong', { n: total('wrong'), m: all.reduce((a, o) => a + o.states.length, 0) }));
      const seen = e.id === 'mitosis' && E.patches(e.rows[0]); if (seen.picked) N.push(t('fbPassed', { n: seen.over.length, m: seen.over.filter(q => q === 0).length }));
      if (!p.fields && total('extra')) N.push(t('fbExtra', { n: total('extra') }));
    } else N.push(t('fbScale', { n: Math.max(...all.map(o => Math.max(...o.r.map((x, i) => Math.abs(x - o.truth[i]))))).toFixed(1) }));
    if (e.id === 'pollen' && new Set(all.map(o => o.id)).size > 1) N.push(t('fbGrains'));
    const best = p.stages.map((_, s) => E.best(p, s, points(s))), off = e.lines.map((L, s) => E.away(e.id, e.rows[s], e.h, L, s)), isOff = off.some(Boolean);
    let slip = false;   // an answer that follows neither from the student's own line nor from the best one is never good work
    rows.forEach(({ a, got }) => {
      const mine = a.from(lines), top = a.from(best), fits = (v, part) => Math.abs(got - v) <= part * v + 0.5 * 10 ** -a.digits || got === Number(v.toPrecision(2));   // rounded, perhaps to two figures
      if (mine > 0 && top > 0 && a.id !== 'psi') N.push(t('fbLine', { s: t('ans.' + a.id), a: ltr(withUnit(mine, a)), b: ltr(withUnit(top, a)) }));
      if (mine > 0 && !fits(mine, 0.03) && !fits(top, isOff ? 0.05 : 0.03)) { slip = true; N.push((rows.length > 1 ? t('ans.' + a.id) + ': ' : '') + t('fbMath', { m: ltr(withUnit(mine, a)) })); }
    });
    off.forEach((x, s) => { if (x) N.push((off.length > 1 ? stageName(e.id, s) + ': ' : '') + t({ cross: 'fbPlaceOff', bars: 'fbBarOff' }[p.line(s)] || 'fbLineOff', { s: p.line(s) === 'bars' && E.barsOff(best[s].bars, lines[s].bars).map(i => i + 1 + '\u00a0' + t('cls.' + S.PHASES[i])).join(', ') })); });
    N.push(t(e.pred === p.right ? 'fbPredYes' : 'fbPredNo', { a: t('q.' + e.id + '.' + p.right) }), t('why.' + e.id));
    if (e.crash) N.push(t('fbCrash'));
    if (e.helped) N.push(t('fbHelped'));
    if (e.focused) N.push(t('fbFocused'));
    return { rows, notes: N, off: isOff, slip };
  }
  // Counts of living things scatter, so the bands are wider than in the physics labs.
  const GOOD = 10, FAIR = 20;
  function renderFeedback() {
    const r = analyse(), box = dom.examFeedback, worst = Math.max(...r.rows.map(x => Math.abs(x.err))), ok = worst <= GOOD && !r.off && !r.slip;
    box.className = 'feedback-box ' + (ok ? 'pass' : worst <= FAIR ? 'warn' : 'fail');
    box.textContent = '';
    r.rows.forEach(({ a, got, err }) => {
      if (r.rows.length > 1) box.append(el('p', { className: 'stage-title', textContent: t('ans.' + a.id) }));
      const g = el('div', { className: 'feedback-grid' });
      [[t('fbTrue'), withUnit(a.value, a)], [t('fbCalc'), withUnit(got, a)], [t('fbErr'), (err >= 0 ? '+' : '−') + Math.abs(err).toFixed(1) + '%']].forEach(([n, v]) => g.append(el('div', {}, el('div', { textContent: n }), el('strong', { className: 'num', textContent: v }))));
      box.append(g);
    });
    if (ok) box.append(el('div', { textContent: t('fbGood') }));
    box.append(el('ul', {}, ...r.notes.map(n => el('li', { textContent: n }))));
  }
  // The student's graphs with their lines, as they looked in Plot: one picture for each stage
  function graphPictures() {
    const e = state.exam, was = [e.step, e.lineTab], hidden = dom.panelPlot.classList.contains('hidden');
    e.step = 3; dom.panelPlot.classList.remove('hidden');
    const list = P[e.id].stages.map((_, n) => { e.lineTab = n; drawPlot(); return dom.plotCanvas.toDataURL(); });
    [e.step, e.lineTab] = was; dom.panelPlot.classList.toggle('hidden', hidden); drawPlot();
    return list;
  }
  // The finished practical for the printed sheet (shared/sheet.js)
  function sheetData() {
    const e = state.exam, p = task();
    return {
      id: e.id, title: t('p.' + e.id), aim: t('aim.' + e.id),
      notes: [p.classes && p.classes.length > 2 && p.classes.map((c, i) => i + 1 + ' = ' + t('cls.' + c)).join(', ')],
      tables: p.stages.map((_, n) => { const T = tableFor(n); return { name: p.stages.length > 1 && stageName(e.id, n), heads: ['#', ...T.head, ...T.more], rows: e.rows[n].map((o, i) => [i + 1, ...o.r, ...T.work(o.r)]) }; }),
      graphs: graphPictures(), calc: [t('calc.' + e.id)],
      results: analyse().rows.map(({ a, got, err }) => [[t('ans.' + a.id), ltr(withUnit(got, a))], [t('fbTrue'), ltr(withUnit(a.value, a))], [t('fbErr'), ltr(err.toFixed(1) + '%')]])
    };
  }
  function labSheet() {
    const e = state.exam, p = task(), r = analyse(), out = [t('p.' + e.id), t('aim.' + e.id), ''];
    p.stages.forEach((_, n) => {
      const T = tableFor(n);
      if (p.stages.length > 1) out.push(stageName(e.id, n));
      out.push([...T.head, ...T.more].join('\t')); e.rows[n].forEach(o => out.push([...o.r, ...T.work(o.r)].join('\t'))); out.push('');
    });
    if (p.classes && p.classes.length > 2) out.push(p.classes.map((c, i) => i + 1 + ' = ' + t('cls.' + c)).join(', '));
    out.push(t('calc.' + e.id));
    r.rows.forEach(({ a, got, err }) => out.push(t('ans.' + a.id) + ': ' + iso(withUnit(got, a)), t('fbTrue') + ': ' + iso(withUnit(a.value, a)), t('fbErr') + ': ' + iso(err.toFixed(1) + '%')));
    out.push('', ...r.notes.map(n => '- ' + n));
    return out.join('\n');
  }

  // ---------- modes and language ----------
  function setMode(mode, practical) {
    state.mode = mode; state.pin = null; state.swing = 0;
    document.body.dataset.mode = mode;
    const ex = mode === 'exam';
    [[dom.tabExplore, !ex], [dom.tabExam, ex]].forEach(([b, on]) => { b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); });
    show(dom.panelExam, ex); show(dom.panelParts, !ex); show(dom.panelBook, !ex);
    if (ex) { if (!state.exam || practical) newExam(practical || 'size'); else state.bench = state.exam.bench; } else state.bench = state.own;
    everything();
  }
  function everything() { renderExplore(); renderExam(); renderControls(); changed(); drawPlot(); }
  function applyLanguage() {
    I18N.apply(STR, state.lang); document.title = I18N.plain(STR, state.lang, 'appTitle'); state.pin = null;
    everything();
  }
  function bind() {
    dom.langSelect.addEventListener('change', e => { state.lang = e.target.value; I18N.save(state.lang); applyLanguage(); });
    [dom.tabExplore, dom.tabExam].forEach(b => b.addEventListener('click', () => { if (state.mode !== b.dataset.mode) { setMode(b.dataset.mode); toTop(); } }));
    bindView(); bindPlot();
    dom.turretHit.addEventListener('click', () => setLens((state.bench.obj + 1) % 3));
    dom.btnFocus.addEventListener('click', autoFocus); dom.btnShot.addEventListener('click', takePicture);
    dom.btnClear.addEventListener('click', () => { state.shots = []; renderExplore(); });
    dom.selPreset.addEventListener('change', e => { state.slide = e.target.value; loadSlide(); everything(); toTop(); });
    dom.selPractical.addEventListener('change', e => { newExam(e.target.value); everything(); });
    dom.btnNew.addEventListener('click', () => { newExam(state.exam.id); everything(); toast(t('toastNew')); });
    dom.stepper.addEventListener('click', e => { const b = e.target.closest('.step'); if (b && !b.disabled) goStep(Number(b.dataset.step)); });
    dom.btnLock.addEventListener('click', lock); dom.btnCheck.addEventListener('click', onStage);
    dom.btnAuto.addEventListener('click', () => { const e = state.exam; e.prep = [0, 1, 2, 3]; e.helped = true; e.bad = ''; renderPrep(); });
    dom.btnLog.addEventListener('click', logRow);
    ['in0', 'in1'].forEach(i => dom[i].addEventListener('keydown', e => { if (e.key === 'Enter') logRow(); }));
    dom.btnUndo.addEventListener('click', undo); dom.btnStage.addEventListener('click', nextStage);
    dom.btnToCalc.addEventListener('click', () => goStep(4)); dom.btnSubmit.addEventListener('click', submit);
    dom.btnCopy.addEventListener('click', () => { try { navigator.clipboard.writeText(labSheet()).then(() => toast(t('toastCopied')), () => toast(t('toastCopyFailed'))); } catch (x) { toast(t('toastCopyFailed')); } });
  }

  // ---------- start ----------
  I18N.menu(dom.langSelect, STR, state.lang);
  loadSlide(); document.body.dataset.mode = 'explore';
  bind(); I18N.apply(STR, state.lang);
  const link = /^#practical-(\w+)$/.exec(location.hash), ask = /^#slide-(\w+)$/.exec(location.hash);   // the library links straight to one practical or slide
  if (ask && ORDER.includes(ask[1])) { state.slide = ask[1]; loadSlide(); }
  resize();
  setMode('explore');
  applyLanguage();
  const wanted = link && P[link[1]] ? link[1] : null;
  // Raise v when the shape of state.exam changes, so that older saved work is not opened.
  const opened = window.OfflineSave.start({
    name: 'microscope', v: 1, link: wanted, explore: !!ask,
    // The slide itself is not saved: the same hidden values draw it again.
    pack: () => state.exam && { exam: Object.assign({}, state.exam, { used: [...state.exam.used], bench: Object.assign({}, state.exam.bench, { set: null }) }) },
    open(work, on) { const e = state.exam = work.exam; e.used = new Set(e.used); e.bench.set = P[e.id].slide(e.h, e.stage, e.vary); if (on) setMode('exam'); else renderExam(); },
    again() { newExam(state.exam.id); everything(); toast(t('toastNew')); }
  });
  if (wanted && !opened) setMode('exam', wanted);

  // ---------- Discover: puzzles for ages 9 to 14 (shared/discover.js) ----------
  function openScope(d) {   // the slide itself is drawn again from its name
    state.slide = d.slide; state.opts = d.opts; state.own = null; loadSlide();
    Object.assign(state.bench, d.bench, { set: state.bench.set });
    everything();
  }
  function putSlide(slide, opts, bench) { openScope({ slide, opts: Object.assign({}, state.opts, opts), bench: {} }); const b = state.bench; Object.assign(b, bench); b.coarse += 200; everything(); }
  const tapped = (say, ...parts) => (state.pin && parts.includes(state.pin.part) ? null : say);
  const PUZZLES = [
    { id: 'letter', hide: '#btnFocus', set: () => putSlide('letter', {}, { x: 2300, y: -1500, obj: 1 }), check: () => (Math.hypot(state.bench.x, state.bench.y) > 550 ? 'd.letter.away' : sharp() ? null : 'd.letter.blur') },
    { id: 'nucleus', set: () => putSlide('onion'), check: () => tapped('d.nucleus.no', 'nucleus') },
    { id: 'animal', mix: ['cheek', 'onion', 'rhoeo'], set: id => putSlide(id, { sugar: 0 }), tested: sharp },
    { id: 'split', set: () => putSlide('root', { mix: [0.72, 0.08, 0.05, 0.09, 0.06] }), check: () => tapped('d.split.no', 'cls.ana', 'cls.telo') }
  ];
  window.OfflineDiscover.start({
    name: 'microscope', t, puzzles: PUZZLES, hide: '#panelParts, #panelPlot, #panelBook, #readouts, #btnShot',
    explore: () => { if (exam()) setMode('explore'); }, open: openScope,
    pack: () => ({ slide: state.slide, opts: state.opts, bench: Object.assign({}, state.own, { set: undefined }) })
  });

  new ResizeObserver(resize).observe(dom.bench);
  new ResizeObserver(() => drawPlot()).observe(dom.panelPlot);
  if (document.fonts && document.fonts.load) document.fonts.load('600 14px "OL Barlow"').then(resize, () => {});
  window.microscope = { state, K, E };   // for the browser checks
})();
