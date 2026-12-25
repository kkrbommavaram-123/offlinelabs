/* Resonance tube lab: the sound, controls, graph and Practical Mode.
   Acoustics come from SoundKernel, set-ups and marking from SoundPracticals, pictures from SoundDraw.
   All text comes from the JSON block with id "i18n". */
(function () {
  const K = window.SoundKernel, E = window.SoundPracticals, D = window.SoundDraw;
  const STR = window.OfflinePack.unpack(JSON.parse(document.getElementById('i18n').textContent));
  const I18N = window.OfflineI18n, P = E.PRACTICALS;
  const dom = {};
  document.querySelectorAll('[id]').forEach(e => { dom[e.id] = e; });

  const state = { lang: I18N.saved(STR), mode: 'explore', set: null, exploreSet: null, exam: null, ledger: [], graph: 'loud' };

  // ---------- text ----------
  const t = (key, vars) => I18N.text(STR, state.lang, key, vars);
  const iso = s => I18N.isolate(s, state.lang);
  const ltr = s => (I18N.info(state.lang).dir === 'rtl' && s ? '\u2066' + s + '\u2069' : s);   // a whole formula, kept left to right inside Arabic
  const showSheet = window.OfflineSheet.start({ t: (key, vars) => t(key, vars), data: () => sheetData() });
  const showTest = window.OfflineTest.start({   // a teacher's test (shared/testmode.js)
    name: 'sound', practicals: /*@UNKNOWNS@*/, t: (key, vars) => t(key, vars), exam: () => state.exam, data: () => sheetData(), notes: () => analyse().notes,
    make: (id, rnd) => P[id].make(rnd), begin: (id, h) => { newExam(id, h); everything(); }
  });
  function toast(msg) {
    dom.toast.textContent = msg; dom.toast.classList.add('show');
    clearTimeout(toast.timer); toast.timer = setTimeout(() => dom.toast.classList.remove('show'), 3400);
  }
  function el(tag, props, ...kids) { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k != null)); return e; }
  const sig = (x, n = 3) => String(Number(Number(x).toPrecision(n)));
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), tenth = x => Math.round(x * 10) / 10;
  const show = (e, on) => e.classList.toggle('hidden', !on);

  // ---------- what is allowed now ----------
  const exam = () => state.mode === 'exam';
  const prac = () => P[state.exam.id];
  const lining = () => exam() && state.exam.step === 1 && prac().cfg === 'zero' && !state.exam.passed;   // sliding the scale to its zero
  const open = () => !exam() || state.exam.step === 2;                             // the tube can be used
  const has = what => !exam() || (open() && prac().free.includes(what));
  const ringing = () => exam() && has('level');                                    // the two rings are in use

  // ---------- the sound ----------
  // How strongly the source sounds now (0 to 1) is not saved: after a reload everything is quiet.
  const FADE = 20;   // seconds for a struck fork to fall to 37%
  let ring = 0, clock = 0, last = 0, needle = K.ROOM, S = null, sFor = '', audio = null, mute = false, trace = { by: 'level', at: {} };
  function system() {
    const s = state.set, key = s.d + ',' + s.t;
    if (key !== sFor) { sFor = key; S = E.systemOf(s); }
    return S;
  }
  const loudness = r => K.level(system(), state.set.f, state.set.level / 100, r);
  // The same sound from the phone itself. Its strength follows the lab, squeezed a little so that quiet places can be heard too.
  function hear() {
    if (!audio) return;
    const s = state.set, on = ring > 0.01 && !mute && !document.hidden, now = audio.ctx.currentTime;
    audio.tone.frequency.setTargetAtTime(s.f, now, 0.01);
    audio.gain.gain.setTargetAtTime(on ? Math.min(0.35, 0.3 * Math.pow(10, (loudness(ring) - 78) / 28)) : 0, now, 0.03);
  }
  function wakeAudio() {   // browsers allow sound only after a tap
    if (!audio) try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)(), tone = ctx.createOscillator(), gain = ctx.createGain();
      gain.gain.value = 0; tone.connect(gain); gain.connect(ctx.destination); tone.start(); audio = { ctx, tone, gain };
    } catch (e) { return; }   // no sound on this device: the meter still works
    if (audio.ctx.state === 'suspended') audio.ctx.resume();
  }
  function play() { wakeAudio(); ring = 1; note(); renderMotion(); wake(); }
  function quiet() { ring = 0; hear(); renderMotion(); wake(); }
  const speaker = () => state.set.source === 'speaker';

  // ---------- changing the stand ----------
  // The loudness graph of Explore Mode. Water or pitch that moves passes every value on the way, so each one is noted.
  function note(from) {
    const s = state.set, t = trace;
    if (exam() || ring <= 0.01) return;
    const now = s[t.by], step = t.by === 'level' ? 0.1 : 1, a = from == null ? now : from, n = Math.round(Math.abs(now - a) / step);
    for (let i = 0; i <= n; i++) {
      const v = Number((n ? a + (now - a) * i / n : now).toFixed(1));
      t.at[v] = t.by === 'level' ? K.level(system(), s.f, v / 100) : K.level(system(), v, s.level / 100);
    }
  }
  const newTrace = by => { trace = { by, at: {} }; };
  function setLevel(v) {
    const s = state.set, was = s.level;
    s.level = clamp(tenth(v), E.LOW, E.HIGH);
    if (trace.by !== 'level') newTrace('level');
    note(was); syncLive(); wake();
  }
  function setNote(v) {
    const s = state.set, was = s.f;
    s.f = clamp(Math.round(v), E.NOTES[0], E.NOTES[1]);
    if (trace.by !== 'f') newTrace('f');
    note(was); syncLive(); wake();
  }
  function change(f) {   // another fork, tube or temperature: the sound stops, the rings come off and the graph starts again
    f(state.set); state.set.marks = [null, null]; newTrace('level'); ring = 0; roomFor = ''; renderControls(); quiet();
  }
  const useFork = (f, unknown) => change(s => { s.source = 'fork'; s.f = f; s.unknown = !!unknown; });
  function mark(n) { state.set.marks[n] = state.set.level; renderMotion(); wake(); }

  // ---------- painting ----------
  let scene = D.TALL, k = 1, dpr = 1, roomFor = '', asked = false;
  const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const bgCtx = dom.benchRoom.getContext('2d'), ctx = dom.benchCanvas.getContext('2d'), plotCtx = dom.plotCanvas.getContext('2d');
  function resize() {
    const W = dom.bench.clientWidth;
    if (!W) return;
    scene = W >= 560 ? D.WIDE : D.TALL;
    dom.bench.classList.toggle('wide', scene === D.WIDE);
    k = W / scene.w; dpr = Math.min(navigator.deviceMemory <= 2 ? 1.5 : 2, window.devicePixelRatio || 1);
    [dom.benchCanvas, dom.benchRoom].forEach(c => { c.width = Math.round(W * dpr); c.height = Math.round(scene.h * k * dpr); });
    [bgCtx, ctx].forEach(c => c.setTransform(dpr * k, 0, 0, dpr * k, 0, 0));
    const [x, y, w, h] = D.forkSpot(scene); Object.assign(dom.forkHit.style, { left: x * k + 'px', top: y * k + 'px', width: w * k + 'px', height: h * k + 'px' });
    roomFor = ''; wake(); drawPlot();
  }
  function wake() { if (!asked) { asked = true; last = performance.now(); requestAnimationFrame(tick); } }
  function tick(now) {
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)), on = ring > 0; last = now; clock += dt;
    if (on && !speaker()) { ring *= Math.exp(-dt / FADE); if (ring < 0.01) { ring = 0; renderMotion(); } }
    const goal = loudness(ring) + (on ? 0.12 * Math.sin(clock * 9) * Math.sin(clock * 5.3) : 0), gap = goal - needle;
    needle = Math.abs(gap) < 0.05 || calm ? goal : needle + gap * Math.min(1, dt * 14);
    hear(); paint();
    if (ring > 0 || Math.abs(goal - needle) >= 0.05) requestAnimationFrame(tick); else asked = false;
  }
  function waveNow() {   // the air inside the tube, for Explore Mode
    const s = state.set;
    if (exam() || s.view === 'none') return null;
    const sys = system(), most = K.strength(sys, s.f, K.place(sys, s.f, 1)), a = Math.min(1, K.strength(sys, s.f, s.level / 100) / most);
    return { a: Math.sqrt(a) * ring, kq: 2 * Math.PI * s.f / sys.c / 100, phase: calm ? 0 : clock * 4.5, extra: K.mouth(sys, s.f).extra * 100, air: s.view === 'air' };
  }
  function paint() {
    const s = state.set, room = s.t + '';
    if (roomFor !== room) { roomFor = room; D.room(bgCtx, scene, s); }
    ctx.clearRect(0, 0, scene.w, scene.h);
    const hand = has('level');
    D.scale(ctx, scene, s);
    D.tube(ctx, scene, s, { grip: hand, wave: ring > 0 ? waveNow() : null });
    D.source(ctx, scene, s, { ring, loud: clamp((needle - 45) / 35, 0, 1), time: calm ? 0 : clock });
    D.meter(ctx, scene, needle, t('nLoud'));
    D.lens(ctx, scene, s, t(lining() ? 'nMouth' : 'nWater'), lining());
    show(dom.knob, hand); show(dom.forkHit, open());
    dom.knob.style.left = scene.res * k + 'px'; dom.knob.style.top = D.yOf(scene, s.level) * k + 'px';
    if (!exam()) { updateReadouts(); if (state.graph === 'loud') drawPlot(); }
  }
  function updateReadouts() {
    const s = state.set, c = system().c, list = dom.readouts.querySelectorAll('output'), put = (n, v) => { if (list[n].textContent !== v) list[n].textContent = v; };
    put(0, c.toFixed(1) + ' m/s'); put(1, (c / s.f * 100).toFixed(1) + ' cm'); put(2, (c / s.f * 25).toFixed(1) + ' cm'); put(3, s.level.toFixed(1) + ' cm');
  }

  // ---------- controls under the stand ----------
  const sync = [];
  const syncLive = () => { sync.forEach(f => f()); };
  function row(name, range, extra, color) {
    const label = el('span', { className: 'flow-label', textContent: name }), kids = [label];
    if (color) { const w = el('i', { className: 'swatch' }); w.style.background = color; label.prepend(w); }
    if (range) {
      const r = el('input', { type: 'range', min: range.min, max: range.max(), step: range.step, ariaLabel: name });
      r.value = range.get(); r.oninput = () => range.set(parseFloat(r.value));
      sync.push(() => { r.max = range.max(); r.value = range.get(); });
      kids.push(r);
    }
    return el('div', { className: 'live-row' + (range ? ' has-range' : '') + (extra ? '' : ' plain') }, ...kids, extra);
  }
  const steps = (list, unit, f) => el('div', { className: 'steps-btn' }, ...list.map(d => { const s = (d < 0 ? '−' : '+') + Math.abs(d); return el('button', { className: 'btn', textContent: s, ariaLabel: s + ' ' + unit, onclick: () => f(d) }); }));
  const seg = (list, now, f, cls = '') => el('div', { className: 'segmented ' + cls }, ...list.map(([v, name]) => { const b = el('button', { className: 'seg-btn' + (v === now ? ' active' : ''), textContent: name, onclick: () => f(v) }); b.setAttribute('aria-pressed', v === now); return b; }));
  const choice = (big, small, on, f, label) => { const x = el('button', { className: 'bob-btn' + (on ? ' active' : ''), onclick: f }, el('b', { className: 'num', textContent: big }), small); x.setAttribute('aria-pressed', on); if (label) x.setAttribute('aria-label', label); return x; };
  function renderControls() {
    const s = state.set, live = dom.live;
    sync.length = 0; live.textContent = '';
    if (lining()) live.append(row(t('slideScale'), { min: -4, max: () => 4, step: 0.05, get: () => s.shift, set: v => { s.shift = v; wake(); } }, steps([-0.1, 0.1], 'cm', d => { s.shift = clamp(tenth(s.shift + d), -4, 4); syncLive(); wake(); }), D.B_COL));
    if (open()) {
      if (has('fork')) {
        const list = exam() ? prac().known || E.FORKS : E.FORKS, box = el('div', { className: 'bobs' }, ...list.map(f => choice(f, 'Hz', !speaker() && !s.unknown && s.f === f, () => useFork(f))));
        if (exam() && prac().known) box.append(choice('?', t('unknownFork'), s.unknown, () => useFork(state.exam.h.x, true)));
        if (!exam()) box.append(choice('80–1200', t('speaker'), speaker(), () => change(q => { q.source = 'speaker'; q.unknown = false; })));
        live.append(box);
      }
      if (exam() && has('tube')) live.append(el('div', { className: 'bobs' }, ...E.TUBES.map(d => choice(d.toFixed(1), 'cm', s.d === d, () => change(q => { q.d = d; }), t('propTube') + ' ' + d + ' cm'))));
      if (has('level')) live.append(row(t('water'), { min: E.LOW, max: () => E.HIGH, step: 0.1, get: () => s.level, set: setLevel }, steps([-1, -0.1, 0.1, 1], 'cm', d => setLevel(s.level + d)), D.WATER));
      if (speaker()) live.append(row(t('pitch'), { min: E.NOTES[0], max: () => E.NOTES[1], step: 1, get: () => s.f, set: setNote }, steps([-10, -1, 1, 10], 'Hz', d => setNote(s.f + d)), D.A_COL));
    }
    show(dom.hint, open() || lining());
    dom.hint.textContent = t(lining() ? 'hintZero' : !exam() && speaker() ? 'hintSpeaker' : !exam() ? 'hintFree' : speaker() ? 'hintNotes' : 'hintRings');
    show(dom.entry, exam() && state.exam.step === 2);
    [dom.btnRecord, dom.readouts].forEach(e => show(e, !exam()));
    renderMotion();
  }
  function renderMotion() {   // buttons that follow the sound and the rings
    const s = state.set, on = ring > 0;
    show(dom.motion, open()); show(dom.rings, open() && ringing());
    show(dom.btnGo, !(speaker() && on)); dom.btnGo.textContent = t(speaker() ? 'btnPlay' : 'btnStrike');
    show(dom.btnQuiet, on); dom.btnQuiet.textContent = t(speaker() ? 'btnOff' : 'btnHold');
    dom.btnMute.textContent = t(mute ? 'btnUnmute' : 'btnMute');
    [dom.btnRing0, dom.btnRing1].forEach((b, n) => { b.lastElementChild.textContent = t(s.marks[n] == null ? 'btnRing' : 'btnRingMove', { n: n + 1 }); });
  }

  // ---------- tables shared by both modes ----------
  const EXPLORE = () => ['f (Hz)', 'd (cm)', 't (°C)', 'L (cm)'].map(ltr).concat(t('colLoud'));
  const two = () => [t('colFirst'), t('colSecond')], whole = o => { const q = P.speed.point(o); return [q.y.toFixed(1), q.x.toFixed(3)]; };
  const TABLE = {   // what each row is about, the names of the two values read, the worked-out columns, and how to work them out
    speed: { about: 'f (Hz)', name: o => String(o.f), read: two, more: ['λ (cm)', 'T (ms)'], work: whole },
    fork: { about: 'f (Hz)', name: o => (o.unknown ? '?' : String(o.f)), read: two, more: ['λ (cm)', 'T (ms)'], work: o => (o.unknown ? [whole(o)[0], '?'] : whole(o)) },
    end: { about: 'd (cm)', name: o => o.d.toFixed(1), read: two, more: ['e (cm)'], work: o => [P.end.point(o).y.toFixed(2)] },
    modes: { read: () => [t('colQuarters'), t('colPitch')], more: ['f ÷ n (Hz)'], work: o => [(o.r[1] / o.r[0]).toFixed(1)] }
  };
  function table(id) {
    const T = TABLE[id], read = T.read(), more = T.more.map(ltr);
    return { read, heads: [...(T.about ? [ltr(T.about)] : []), ...read, ...more], row: o => [...(T.name ? [T.name(o)] : []), ...o.r.map(String), ...T.work(o)] };
  }
  const cells = list => { const tr = el('tr'); list.forEach(c => tr.append(el('td', { className: /^[\d.–]/.test(c) ? 'num' : '', textContent: c }))); return tr; };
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
      list.forEach(([v, name]) => q.append(new Option(name, v))); q.value = now; q.onchange = () => f(q.value);
      dom.partProps.append(el('div', { className: 'field' }, el('label', { className: 'field-label', htmlFor: id, textContent: t(key) }), q));
    };
    choose('selView', 'propView', [['none', t('viewNone')], ['air', t('viewAir')], ['pressure', t('viewPressure')]], s.view, v => { s.view = v; renderExplore(); wake(); });
    if (s.view !== 'none') dom.partProps.append(el('p', { className: 'note', textContent: t(s.view === 'air' ? 'noteAir' : 'notePressure') }));
    choose('selTube', 'propTube', E.TUBES.map(d => [d, d.toFixed(1) + ' cm']), s.d, v => change(q => { q.d = Number(v); }));
    choose('selTemp', 'propTemp', [0, 5, 10, 15, 20, 25, 30, 35, 40, 45].map(v => [v, v + ' °C']), s.t, v => change(q => { q.t = Number(v); }));
    fillTable(dom.ledgerHead, dom.ledgerBody, EXPLORE(), state.ledger.map(r => [String(r.f), r.d.toFixed(1), String(r.t), r.L.toFixed(1), r.dB.toFixed(1)]), true);
    dom.plotTabs.replaceChildren(...seg([['loud', t('tabLoud')], ['readings', t('tabReadings')]], state.graph, v => { state.graph = v; renderExplore(); drawPlot(); }).childNodes);
  }
  function record() {
    const s = state.set;
    if (!ring) { toast(t('toastSound')); return; }
    state.ledger.push({ f: s.f, d: s.d, t: s.t, L: s.level, dB: loudness(1) });
    state.graph = 'readings'; renderExplore(); drawPlot(); toast(t('toastRecorded'));
  }

  // ---------- Practical Mode ----------
  const typed = { thermo: 'inTemp', level: 'inLevel' };   // the box to fill in while setting up
  function newExam(id, given) {
    const h = given || P[id].make(Math.random);
    state.exam = { id, run: Math.random(), h, step: 0, maxStep: 0, pred: null, checked: null, helped: false, read: null, passed: false, finished: false, rows: [], line: null, answers: {}, result: null };
    state.set = P[id].setup(h); ring = 0;
    [dom.in0, dom.in1, dom.inTemp, dom.inLevel, dom.inGuess].forEach(e => { e.value = ''; });
    document.querySelectorAll('input[name=pred]').forEach(r => { r.checked = false; });
  }
  const enough = () => !E.missing(prac(), state.exam.rows);
  // The furthest step open now. Taking readings back out closes the graph and the marking again.
  function setLimit() { const e = state.exam; e.maxStep = e.finished && enough() ? 4 : e.passed ? 2 : 1; }
  const toTop = () => { if (window.innerWidth <= 1020) window.scrollTo(0, 0); };
  function goStep(n) {
    const e = state.exam;
    if (n > e.maxStep) return;
    if (n !== 2) ring = 0;
    e.step = n;
    if (n >= 3 && !e.line) e.line = startLine();
    everything(); toTop();
  }
  function lock() {
    const e = state.exam, r = document.querySelector('input[name=pred]:checked'), g = parseFloat(dom.inGuess.value);
    if (!r || !(g > 0)) { toast(t('toastPredict')); return; }
    e.pred = { pick: Number(r.value), guess: g };
    e.maxStep = 1; goStep(1);
  }
  function checkSetup() {
    const e = state.exam, p = prac(), box = typed[p.cfg], v = box ? parseFloat(dom[box].value) : null;
    e.checked = E.check(p, e.h, state.set, v) || 'ok';
    renderCheck();
    if (e.checked !== 'ok') return;
    if (box) e.read = v; else if (!e.passed) state.set.shift = 0;
    e.passed = true;
    setLimit(); goStep(2); toast(t('toastReady'));
  }
  function renderCheck() { const c = state.exam.checked; dom.checkMsg.textContent = c && c !== 'ok' ? t(c) : ''; }
  function helpSetup() {
    const e = state.exam, cfg = prac().cfg;
    if (cfg === 'zero') { state.set.shift = 0; syncLive(); wake(); } else dom[typed[cfg]].value = String(cfg === 'thermo' ? e.h.t : e.h.level);
    e.helped = true; e.checked = null; renderCheck(); toast(t('toastAuto'));
  }
  function logRow() {
    const e = state.exam, s = state.set, r = [dom.in0, dom.in1].map(i => parseFloat(i.value));
    if (!r.every(x => x > 0)) { toast(t('toastNeed')); return; }
    if (speaker()) {
      const best = E.loudNote(s);
      if (e.rows.some(o => o.best[0] === best[0])) { toast(t('toastSameNote')); return; }
      e.rows.push({ r, truth: [best[0], s.f], best });
    } else {
      if (s.marks.includes(null)) { toast(t('toastRings')); return; }
      if (s.marks[0] >= s.marks[1]) { toast(t('toastOrder')); return; }
      if (e.rows.some(o => o.f === s.f && o.d === s.d)) { toast(t(e.id === 'end' ? 'toastSameTube' : 'toastSameFork')); return; }
      // the rings and the loudest places are kept to explain errors at the end
      e.rows.push({ r, truth: s.marks.map(m => tenth(m - s.shift)), best: E.loudPlaces(s), f: s.f, d: s.d, unknown: s.unknown });
      s.marks = [null, null];
    }
    e.line = null; e.result = null; setLimit(); dom.in0.value = dom.in1.value = '';
    everything(); toast(t('toastRow', { n: e.rows.length }));
  }
  function undo() {
    const e = state.exam; e.rows.pop(); e.line = null; e.result = null; setLimit(); everything();
  }
  function toPlot() {
    const no = E.missing(prac(), state.exam.rows);
    if (no) { toast(t(no)); return; }
    state.exam.finished = true; setLimit(); goStep(3);
  }

  // ---------- graph ----------
  const points = () => E.points(state.exam.id, state.exam.rows);
  const theUnknown = () => { const o = state.exam.rows.find(q => q.unknown); return o ? P.speed.point(o).y : null; };   // the wave of the unknown fork, in cm
  function graph() {
    if (exam()) { const pts = points(); return { pts, a: prac().range(pts) }; }
    if (state.graph === 'loud') return { loud: true, pts: [], a: trace.by === 'level' ? { x0: 0, x: 110, y0: 20, y: 90, xl: 'L (cm)', yl: 'dB' } : { x0: 0, x: 1200, y0: 20, y: 90, xl: 'f (Hz)', yl: 'dB' } };
    const pts = state.ledger.map(r => ({ x: 1000 / r.f, y: r.L })), most = Math.max(4, ...pts.map(p => p.x));
    return { pts, a: { x0: 0, x: Math.ceil(most * 1.05), y0: 0, y: 120, xl: 'T = 1/f (ms)', yl: 'L (cm)' } };
  }
  const startLine = () => E.start(state.exam.id, state.exam.rows, state.exam.h);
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
    const { pts, a, loud } = graph(), b = plotBox(a), { pad } = b, right = pad.l + b.w, foot = pad.t + b.h;
    c.fillStyle = '#fbfefd'; c.fillRect(pad.l, pad.t, b.w, b.h);
    const sx = pitch(a.x - a.x0), sy = pitch(a.y - a.y0), each = (lo, hi, s, f) => { for (let q = Math.ceil(lo / s - 1e-6); q * s <= hi + s * 1e-6; q++) f(Number((q * s).toPrecision(8))); };
    const grid = (dx, dy, color) => { c.strokeStyle = color; c.lineWidth = 1; c.beginPath(); each(a.x0, a.x, dx, v => { const x = Math.round(b.X(v)) + 0.5; c.moveTo(x, pad.t); c.lineTo(x, foot); }); each(a.y0, a.y, dy, v => { const y = Math.round(b.Y(v)) + 0.5; c.moveTo(pad.l, y); c.lineTo(right, y); }); c.stroke(); };
    if (!loud) grid(sx / 5, sy / 5, 'rgba(13,92,107,.09)');
    grid(sx, sy, 'rgba(13,92,107,.26)');
    each(a.x0, a.x, sx, v => D.text(c, sig(v, 6), b.X(v), foot + 14, 13, '#46606a')); each(a.y0, a.y, sy, v => D.text(c, sig(v), pad.l - 6, b.Y(v), 13, '#46606a', 'right'));
    D.text(c, a.xl, right, H - 14, 14, '#10282f', 'right');
    c.save(); c.translate(11, pad.t + b.h / 2); c.rotate(-Math.PI / 2); D.text(c, a.yl, 0, 0, 14, '#10282f'); c.restore();
    D.line(c, [[pad.l, pad.t], [pad.l, foot], [right, foot]], '#10282f', 1.6);
    c.save(); c.beginPath(); c.rect(pad.l - 7, pad.t - 7, b.w + 14, b.h + 14); c.clip();
    if (loud) {
      const seen = Object.keys(trace.at).map(Number).sort((p, q) => p - q), gap = trace.by === 'level' ? 0.15 : 1.5;
      c.strokeStyle = PINK; c.lineWidth = 2.2; c.lineJoin = 'round'; c.beginPath();
      seen.forEach((v, n) => { const X = b.X(v), Y = b.Y(trace.at[v]); if (n && v - seen[n - 1] < gap) c.lineTo(X, Y); else c.moveTo(X, Y); }); c.stroke();
      if (ring > 0) { D.disc(c, b.X(state.set[trace.by]), b.Y(loudness(1)), 5.6, '#fff'); D.disc(c, b.X(state.set[trace.by]), b.Y(loudness(1)), 4.2, TEAL); }
    }
    pts.forEach(q => { D.disc(c, b.X(q.x), b.Y(q.y), 5.6, '#fff'); D.disc(c, b.X(q.x), b.Y(q.y), 4.2, TEAL); });
    if (!exam()) dom.plotLegend.textContent = t(loud ? 'plotLoud' : 'plotFree');
    else {
      const e = state.exam, L = e.step >= 3 && e.line, h = e.id === 'fork' ? theUnknown() : null;
      if (h != null) { c.setLineDash([6, 5]); D.line(c, [[pad.l, b.Y(h)], [right, b.Y(h)]], '#b36b00', 1.6); c.setLineDash([]); }
      dom.plotLegend.textContent = h != null ? t('plotUnknown', { a: ltr(h.toFixed(1) + ' cm') }) : '';
      if (L) {
        const { m, c: o } = lineOf(L);
        D.line(c, [[pad.l, b.Y(o + m * a.x0)], [right, b.Y(o + m * a.x)]], PINK, 2);
        if (e.step === 3) L.forEach((q, n) => { D.disc(c, b.X(q.x), b.Y(q.y), 12, 'rgba(196,18,106,.2)'); c.lineWidth = n === lineEnd ? 4 : 2.6; c.strokeStyle = PINK; c.beginPath(); c.arc(b.X(q.x), b.Y(q.y), 7.5, 0, 7); c.stroke(); });
      }
    }
    c.restore();
  }
  let lineEnd = 0, lineDrag = false;
  const activeLine = () => exam() && state.exam.step === 3 && state.exam.line;
  function moveLine(x, y) {
    const L = activeLine(), a = graph().a, q = L[lineEnd] || L[0], o = L[1 - lineEnd];
    if (L.length > 1) { const nx = clamp(x, a.x0, a.x); if (Math.abs(nx - o.x) < (a.x - a.x0) * 0.02) return; q.x = nx; }
    q.y = clamp(y, a.y0, a.y);
    renderLineInfo(); drawPlot();
  }
  function bindPlot() {
    const at = ev => { const r = dom.plotCanvas.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
    dom.plotCanvas.addEventListener('pointerdown', ev => {
      const L = activeLine(); if (!L) return;
      const [x, y] = at(ev), b = plotBox(graph().a), d = L.map(q => (L.length > 1 ? Math.hypot(b.X(q.x) - x, b.Y(q.y) - y) : Math.abs(b.Y(q.y) - y)));
      if (Math.min(...d) > 60) return;
      lineEnd = d.length < 2 || d[0] <= d[1] ? 0 : 1; lineDrag = true;
      dom.plotCanvas.setPointerCapture(ev.pointerId); drawPlot();
    });
    dom.plotCanvas.addEventListener('pointermove', ev => { if (!lineDrag) return; const [x, y] = at(ev), b = plotBox(graph().a); moveLine(b.toX(x), b.toY(y)); });
    ['pointerup', 'pointercancel'].forEach(n => dom.plotCanvas.addEventListener(n, () => { lineDrag = false; }));
    dom.plotCanvas.addEventListener('keydown', ev => {
      const L = activeLine(); if (!L) return;
      const a = graph().a, q = L[lineEnd] || L[0], s = ev.shiftKey ? 0.05 : 0.005, d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[ev.key];
      if (d) { ev.preventDefault(); moveLine(q.x + d[0] * s * (a.x - a.x0), q.y + d[1] * s * (a.y - a.y0)); }
      else if ((ev.key === 'Enter' || ev.key === ' ') && L.length > 1) { ev.preventDefault(); lineEnd = 1 - lineEnd; drawPlot(); }
    });
  }
  const lineOf = E.drawn;
  function renderLineInfo() {
    const L = state.exam.line, digits = { end: 2, modes: 0 }[state.exam.id], pair = w => ltr('(' + w.x.toFixed(2) + ', ' + w.y.toFixed(digits == null ? 1 : digits) + ')');
    dom.lineInfo.textContent = L ? t('linePoints', { a: pair(L[0]), b: pair(L[1]) }) : '';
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
    dom.aim.textContent = t('aim.' + e.id); dom.predText.textContent = t('q.' + e.id);
    [0, 1, 2].forEach(i => { dom['pred' + i].textContent = t('q.' + e.id + '.' + i); });
    dom.guessText.textContent = t('g.' + e.id);
    document.querySelectorAll('#predQ input, #inGuess, #btnLock').forEach(x => { x.disabled = !!e.pred; });

    // 2 Configure
    show(dom.schematic, p.cfg === 'thermo'); show(dom.tempField, p.cfg === 'thermo'); show(dom.levelField, p.cfg === 'level');
    if (p.cfg === 'thermo') dom.schematic.innerHTML = D.thermometer(e.h.t);
    dom.cfgText.textContent = t('cfg.' + p.cfg); dom.btnAuto.textContent = t(p.cfg === 'zero' ? 'btnSlideIt' : 'btnReadIt');
    dom.inTemp.disabled = dom.inLevel.disabled = e.passed;
    renderCheck();

    // 3 Measure
    dom.measText.textContent = t('meas.' + e.id);
    fillTable(dom.examHead, dom.examBody, T.heads, e.rows.map(T.row));
    dom.lab0.textContent = T.read[0]; dom.lab1.textContent = T.read[1];
    dom.btnUndo.disabled = !e.rows.length;
    const left = p.need - e.rows.length, no = E.missing(p, e.rows), ok = left <= 0 && !no;
    dom.needNote.textContent = ok ? t('needDone') : left > 0 ? t('needMore', { n: left }) : t(no);
    dom.needNote.className = 'note' + (ok ? ' ok' : '');

    // 4 Plot, 5 Calculate
    dom.plotText.textContent = t('plot.' + e.id); renderLineInfo();
    dom.plotCanvas.tabIndex = e.step === 3 ? 0 : -1;
    dom.calcText.textContent = t('calc.' + e.id, e.id === 'modes' && e.read ? { a: ltr(E.longer(e).toFixed(1) + ' cm') } : { a: '' });
    dom.answers.textContent = '';
    p.answers(e.h).forEach(a => {
      const id = 'ans-' + a.id, inp = el('input', { type: 'number', id, className: 'input-ctrl', step: 'any', min: 0, inputMode: 'decimal', value: e.answers[a.id] == null ? '' : e.answers[a.id] });
      inp.oninput = () => { e.answers[a.id] = inp.value; };
      dom.answers.append(el('div', { className: 'field' }, el('label', { className: 'field-label', htmlFor: id, textContent: t('ans.' + a.id) }), inp));
    });
    show(dom.examFeedback, !!e.result); show(dom.afterSubmit, !!e.result);
    showSheet(e.result ? e.id : null);
    if (e.result) renderFeedback();
    showTest();
  }

  // ---------- marking ----------
  function submit() {
    const e = state.exam, list = prac().answers(e.h);
    if (list.some(a => !(parseFloat(e.answers[a.id]) > 0))) { toast(t('toastAnswers')); return; }
    e.result = {}; list.forEach(a => { e.result[a.id] = parseFloat(e.answers[a.id]); });
    renderExam();
  }
  const withUnit = (x, a) => x.toFixed(a.digits) + (a.unit ? ' ' + a.unit : '');
  function analyse() {
    const e = state.exam, p = prac(), N = [], line = lineOf(e.line), notes = e.id === 'modes', best = K.fit(points()), off = E.away(e.id, e.rows, e.h, e.line);
    const rowsOf = f => e.rows.map((o, i) => [i + 1, o]).filter(([, o]) => f(o)), most = f => Math.max(...e.rows.map(f));
    const rows = p.answers(e.h).map(a => ({ a, got: e.result[a.id], err: (e.result[a.id] / a.value - 1) * 100 }));
    if (notes) {
      const slips = o => Math.abs(o.truth[1] / o.best[1] - 1) * 100;
      N.push(t('fbNotes', { n: most(slips).toFixed(1) }));
      rowsOf(o => o.r[0] !== o.best[0]).forEach(([i, o]) => N.push(t('fbQuarters', { r: i, a: o.best[0], b: String(o.r[0]) })));
      rowsOf(o => slips(o) > 4).forEach(([i, o]) => N.push(t('fbNotLoudest', { r: i, a: ltr(o.truth[1] + ' Hz'), b: ltr(o.best[1].toFixed(0) + ' Hz') })));
      rowsOf(o => Math.abs(o.r[1] - o.truth[1]) > 1.5).forEach(([i, o]) => N.push(t('fbWrote', { r: i, a: ltr(o.truth[1] + ' Hz'), b: String(o.r[1]) })));
    } else {
      const each = f => o => Math.max(f(o, 0), f(o, 1)), miss = (o, n) => Math.abs(o.truth[n] - o.best[n]), wrote = (o, n) => Math.abs(o.r[n] - o.truth[n]);
      N.push(t('fbFind', { n: most(each(miss)).toFixed(1) }), t('fbScale', { n: most(each(wrote)).toFixed(1) }));
      [0, 1].forEach(n => {
        rowsOf(o => miss(o, n) > 1).forEach(([i, o]) => N.push(t('fbNotLoudest', { r: i, a: ltr(o.truth[n].toFixed(1) + ' cm'), b: ltr(o.best[n].toFixed(1) + ' cm') })));
        rowsOf(o => wrote(o, n) > 0.25).forEach(([i, o]) => N.push(t('fbWrote', { r: i, a: ltr(o.truth[n].toFixed(1) + ' cm'), b: String(o.r[n]) })));
      });
    }
    let slip = false;   // an answer that follows neither from the student's own line nor from the best one is never good work
    rows.forEach(({ a, got }) => {
      const own = a.from(line, e), top = a.from(best, e), fits = (v, part) => Math.abs(got - v) <= part * v + 0.5 * 10 ** -a.digits || got === Number(v.toPrecision(2));   // rounded, perhaps to two figures
      if (own > 0 && top > 0) N.push(t('fbLine', { q: t('ans.' + a.id), a: ltr(withUnit(own, a)), b: ltr(withUnit(top, a)) }));
      if (own > 0 && !fits(own, a.id === 'k' ? 0.04 : 0.03) && !fits(top, off ? 0.05 : 0.03) && !(a.any && E.agrees(got, [own, a.from(E.fromZero(line, e.line, points()), e)], a.id === 'k' ? 0.04 : 0.03))) { slip = true; N.push(t('fbMath', { q: t('ans.' + a.id), m: ltr(withUnit(own, a)) })); }
    });
    if (off) N.push(t('fbLineOff'));
    N.push(t('fact.' + e.id, e.id === 'speed' ? { t: ltr(e.h.t + ' °C'), a: ltr(K.dry(e.h.t).toFixed(0) + ' m/s') } : null));
    N.push(t(e.pred.pick === p.right ? 'fbPredYes' : 'fbPredNo', { a: t('q.' + e.id + '.' + p.right) }));
    N.push(t('fbGuess', { a: ltr(sig(e.pred.guess, 4) + ' ' + p.unit), b: ltr(sig(p.guess(e.h), 3) + ' ' + p.unit) }));
    if (e.helped) N.push(t('fbHelped'));
    return { rows, notes: N, off, slip };
  }
  function renderFeedback() {
    const r = analyse(), box = dom.examFeedback, worst = Math.max(...r.rows.map(x => Math.abs(x.err))), [good, fair] = prac().tol, ok = worst <= good && !r.off && !r.slip;
    box.className = 'feedback-box ' + (ok ? 'pass' : worst <= fair ? 'warn' : 'fail');
    box.textContent = '';
    r.rows.forEach(({ a, got, err }) => {
      const g = el('div', { className: 'feedback-grid' });
      [[t('fbTrue'), withUnit(a.value, a)], [t('fbCalc'), withUnit(got, a)], [t('fbErr'), (err >= 0 ? '+' : '−') + Math.abs(err).toFixed(1) + '%']].forEach(([n, v]) => g.append(el('div', {}, el('div', { textContent: n }), el('strong', { className: 'num', textContent: v }))));
      box.append(g);
    });
    if (ok) box.append(el('div', { textContent: t('fbGood', { n: good }) }));
    box.append(el('ul', {}, ...r.notes.map(n => el('li', { textContent: n }))));
  }
  // The finished practical for the printed sheet (shared/sheet.js)
  function sheetData() {
    const e = state.exam, T = table(e.id);
    return {
      id: e.id, title: t('p.' + e.id), aim: t('aim.' + e.id),
      notes: [e.read && t(prac().cfg === 'thermo' ? 'lblTemp' : 'lblLevel') + ': ' + iso(String(e.read))],
      tables: [{ heads: ['#', ...T.heads], rows: e.rows.map((o, i) => [i + 1, ...T.row(o)]) }],
      graphs: [dom.plotCanvas.toDataURL()], calc: [dom.lineInfo.textContent, dom.calcText.textContent],
      results: analyse().rows.map(({ a, got, err }) => [[t('ans.' + a.id), ltr(withUnit(got, a))], [t('fbTrue'), ltr(withUnit(a.value, a))], [t('fbErr'), ltr(err.toFixed(1) + '%')]])
    };
  }
  function labSheet() {
    const e = state.exam, r = analyse(), T = table(e.id), cfg = prac().cfg, out = [t('p.' + e.id), t('aim.' + e.id), ''];
    if (e.read) out.push(t(cfg === 'thermo' ? 'lblTemp' : 'lblLevel') + ': ' + iso(String(e.read)));
    out.push(T.heads.join('\t'));
    e.rows.forEach(o => out.push(T.row(o).join('\t')));
    out.push('', dom.calcText.textContent);
    r.rows.forEach(({ a, got, err }) => out.push(t('ans.' + a.id) + ': ' + iso(withUnit(got, a)), t('fbTrue') + ': ' + iso(withUnit(a.value, a)), t('fbErr') + ': ' + iso(err.toFixed(1) + '%')));
    out.push('', ...r.notes.map(n => '- ' + n));
    return out.join('\n');
  }

  // ---------- modes and language ----------
  function setMode(mode, practical) {
    if (state.mode === 'explore') state.exploreSet = state.set; else if (state.exam) state.exam.set = state.set;
    state.mode = mode; document.body.dataset.mode = mode;
    const ex = mode === 'exam';
    [[dom.tabExplore, !ex], [dom.tabExam, ex]].forEach(([b, on]) => { b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); });
    show(dom.panelExam, ex); [dom.panelParts, dom.panelLedger, dom.plotTabs].forEach(e => show(e, !ex));
    if (ex) { if (!state.exam || practical) newExam(practical || 'speed'); else state.set = state.exam.set; } else state.set = state.exploreSet;
    ring = 0; everything();
  }
  function everything() { renderExplore(); renderExam(); renderControls(); wake(); drawPlot(); }
  function applyLanguage() {
    I18N.apply(STR, state.lang);
    document.title = I18N.plain(STR, state.lang, 'appTitle');
    dom.readouts.replaceChildren(...['outSpeed', 'outWave', 'outQuarter', 'outColumn'].map(q => el('div', {}, el('span', { textContent: t(q) }), el('output', {}))));
    everything();
  }

  function bind() {
    dom.langSelect.addEventListener('change', e => { state.lang = e.target.value; I18N.save(state.lang); applyLanguage(); });
    [dom.tabExplore, dom.tabExam].forEach(b => b.addEventListener('click', () => { if (state.mode !== b.dataset.mode) setMode(b.dataset.mode); }));
    let drag = null;
    const depth = e => ((e.clientY - dom.bench.getBoundingClientRect().top) / k - scene.mouth[1]) / scene.px;
    dom.knob.addEventListener('pointerdown', e => { drag = state.set.level - depth(e); dom.knob.setPointerCapture(e.pointerId); e.preventDefault(); dom.knob.focus({ preventScroll: true }); });
    dom.knob.addEventListener('pointermove', e => { if (drag != null) setLevel(depth(e) + drag); });
    ['pointerup', 'pointercancel'].forEach(n => dom.knob.addEventListener(n, () => { drag = null; }));
    dom.knob.addEventListener('keydown', e => { const d = { ArrowUp: -0.1, ArrowDown: 0.1 }[e.key]; if (d) { e.preventDefault(); setLevel(state.set.level + d * (e.shiftKey ? 10 : 1)); } });
    [dom.btnGo, dom.forkHit].forEach(b => b.addEventListener('click', play));
    dom.btnQuiet.addEventListener('click', quiet);
    dom.btnMute.addEventListener('click', () => { mute = !mute; hear(); renderMotion(); });
    dom.btnRing0.addEventListener('click', () => mark(0)); dom.btnRing1.addEventListener('click', () => mark(1));
    document.addEventListener('visibilitychange', () => { hear(); if (audio) document.hidden ? audio.ctx.suspend() : audio.ctx.resume(); });
    dom.btnRecord.addEventListener('click', record);
    dom.btnClear.addEventListener('click', () => { state.ledger = []; renderExplore(); drawPlot(); });

    dom.selPractical.addEventListener('change', e => { newExam(e.target.value); everything(); });
    dom.btnNew.addEventListener('click', () => { newExam(state.exam.id); everything(); toast(t('toastNew')); });
    dom.stepper.addEventListener('click', e => { const b = e.target.closest('.step'); if (b && !b.disabled) goStep(Number(b.dataset.step)); });
    dom.btnLock.addEventListener('click', lock); dom.btnCheck.addEventListener('click', checkSetup); dom.btnAuto.addEventListener('click', helpSetup);
    dom.btnLog.addEventListener('click', logRow);
    [dom.in0, dom.in1].forEach(i => i.addEventListener('keydown', e => { if (e.key === 'Enter') logRow(); }));
    [dom.inTemp, dom.inLevel].forEach(i => i.addEventListener('keydown', e => { if (e.key === 'Enter') checkSetup(); }));
    dom.btnUndo.addEventListener('click', undo); dom.btnToPlot.addEventListener('click', toPlot);
    dom.btnToCalc.addEventListener('click', () => goStep(4)); dom.btnSubmit.addEventListener('click', submit);
    dom.btnCopy.addEventListener('click', () => { try { navigator.clipboard.writeText(labSheet()).then(() => toast(t('toastCopied')), () => toast(t('toastCopyFailed'))); } catch (x) { toast(t('toastCopyFailed')); } });
    bindPlot();
  }

  // ---------- start ----------
  I18N.menu(dom.langSelect, STR, state.lang);
  const link = /^#practical-(\w+)$/.exec(location.hash);   // the library links straight to one practical
  state.set = state.exploreSet = E.stand({ level: 12, view: 'air' });
  bind();
  setMode('explore');
  resize();
  applyLanguage();
  const wanted = link && P[link[1]] ? link[1] : null;
  // Raise v when the shape of state.exam changes, so that older saved work is not opened.
  const opened = window.OfflineSave.start({
    name: 'sound', v: 1, link: wanted, explore: false,
    pack: () => state.exam && { exam: Object.assign({}, state.exam, { set: exam() ? state.set : state.exam.set }) },
    open(work, on) { if (!P[work.exam.id]) throw new Error('unknown practical'); state.exam = work.exam; if (on) setMode('exam'); else renderExam(); },
    again() { newExam(state.exam.id); everything(); toast(t('toastNew')); }
  });
  if (wanted && !opened) setMode('exam', wanted);

  // ---------- Discover: puzzles for ages 9 to 14 (shared/discover.js) ----------
  function openTube(s) { state.set = state.exploreSet = s; state.graph = 'loud'; ring = 0; roomFor = ''; newTrace(s.source === 'speaker' ? 'f' : 'level'); everything(); }
  // The number of the loud place that the water stands at, or 0
  const loudPlace = () => [1, 2, 3].find(n => Math.abs(K.place(system(), state.set.f, n) * 100 - state.set.level) <= 0.6) || 0;
  const PUZZLES = [
    { id: 'loud', set: () => openTube(E.stand({ level: 4, view: 'air' })), check: () => (loudPlace() ? null : 'd.quiet') },
    { id: 'second', set: () => openTube(E.stand({ level: 10, view: 'air' })), check: () => ['d.quiet', 'd.second.first', null, 'd.second.third'][loudPlace()] },
    { id: 'high', mix: [512, 384, 288], set: f => openTube(E.stand({ f, unknown: true, level: 5, view: 'air' })), tested: () => ring > 0 && loudPlace() === 1 },
    { id: 'lowest', set: () => openTube(E.stand({ source: 'speaker', f: 100, level: 35, view: 'air' })), check() {
      const s = state.set, off = n => Math.abs(K.note(system(), s.level / 100, n) - s.f);
      return off(1) <= 5 ? null : [2, 3, 4, 5].some(n => off(n) <= 8) ? 'd.lowest.higher' : 'd.lowest.quiet';
    } }
  ];
  window.OfflineDiscover.start({
    name: 'sound', t, puzzles: PUZZLES, hide: '#panelParts, #panelLedger, #plotTabs, #readouts, #btnRecord, .bobs',
    explore: () => { if (exam()) setMode('explore'); }, pack: () => state.set, open: openTube
  });

  new ResizeObserver(resize).observe(dom.bench);
  new ResizeObserver(() => drawPlot()).observe(dom.panelPlot);
  if (document.fonts && document.fonts.load) document.fonts.load('600 14px "OL Barlow"').then(resize, () => {});
  window.sound = { state, K, E };   // for the browser checks
})();
