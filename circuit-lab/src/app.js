/* Circuit bench: controls, wiring by touch, graph and Practical Mode.
   Physics comes from CircuitKernel, marking from CircuitPracticals, pictures from CircuitDraw.
   All text comes from the JSON block with id "i18n". */
(function () {
  const K = window.CircuitKernel, E = window.CircuitPracticals, D = window.CircuitDraw;
  const STR = window.OfflinePack.unpack(JSON.parse(document.getElementById('i18n').textContent));
  const I18N = window.OfflineI18n;
  const P = E.PRACTICALS;
  const dom = {};
  document.querySelectorAll('[id]').forEach(el => { dom[el.id] = el; });

  const state = {
    lang: I18N.saved(STR), mode: 'explore', preset: 'lamp',
    bench: null,            // the bench on screen: the explore bench or the practical's bench
    exploreBench: null, exam: null,
    chosen: null,           // { part: id } or { wire: index }
    pending: null,          // first post tapped, waiting for the second
    zoom: false, flow: false, ledger: []
  };
  let result = null;        // latest solution of state.bench

  // ---------- text ----------
  const t = (key, vars) => I18N.text(STR, state.lang, key, vars);
  const iso = s => I18N.isolate(s, state.lang);
  // A whole formula or unit, kept left to right inside Arabic.
  const ltr = s => (I18N.info(state.lang).dir === 'rtl' && s ? '\u2066' + s + '\u2069' : s);
  const showSheet = window.OfflineSheet.start({ t: (key, vars) => t(key, vars), data: () => sheetData() });
  const showTest = window.OfflineTest.start({   // a teacher's test (shared/testmode.js)
    name: 'circuits', practicals: /*@UNKNOWNS@*/, t: (key, vars) => t(key, vars), exam: () => state.exam, data: () => sheetData(), notes: () => analyse().notes,
    make: (id, rnd) => P[id].make(rnd), begin: (id, h) => { newExam(id, h); everything(); }
  });
  function toast(msg) {
    dom.toast.textContent = msg; dom.toast.classList.add('show');
    clearTimeout(toast.timer); toast.timer = setTimeout(() => dom.toast.classList.remove('show'), 3200);
  }
  const meterName = key => t('meter' + { A06: 'A', A3: 'A', mA30: 'MA', uA50: 'UA', V1: 'V', V3: 'V', V10: 'V', V30: 'V', G: 'G', lens: 'Lens' }[key]);
  const meterLabel = key => { const m = K.METERS[key]; return m && m.kind !== 'G' ? iso(meterName(key) + ' 0–' + m.max + ' ' + m.unit) : meterName(key); };
  const partName = (id, p) => { const n = t('part.' + p.type); return p.name ? n + ' ' + iso(p.name) : n; };
  function el(tag, props, ...kids) { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k != null)); return e; }
  const sig = (x, n = 3) => String(Number(Number(x).toPrecision(n)));

  // ---------- benches ----------
  const DEFAULTS = {
    cell: { emf: 3, ohm: 0.4 }, key: { on: false }, resistor: { ohm: 10, shown: true }, rheostat: { ohm: 20, x: 0.5 },
    lamp: { volts: 2.5, amps: 0.3 }, led: {}, diode: { model: 'si' }, fuse: { amps: 1 }
  };
  const make = (type, slot, over) => Object.assign({ type, slot }, DEFAULTS[type], over);
  const PRESETS = {
    lamp: () => ({ parts: { cell: make('cell', 0), key: make('key', 1), L1: make('lamp', 4) }, meters: ['A06', 'V3'],
      wires: [['cell.+', 'key.a'], ['key.b', 'm0.+'], ['m0.-', 'L1.a'], ['L1.b', 'cell.-'], ['m1.+', 'L1.a'], ['m1.-', 'L1.b']] }),
    lampsSeries: () => ({ parts: { cell: make('cell', 0), key: make('key', 1), L1: make('lamp', 3), L2: make('lamp', 4) }, meters: ['A06', 'V3'],
      wires: [['cell.+', 'key.a'], ['key.b', 'm0.+'], ['m0.-', 'L1.a'], ['L1.b', 'L2.a'], ['L2.b', 'cell.-'], ['m1.+', 'L1.a'], ['m1.-', 'L1.b']] }),
    lampsParallel: () => ({ parts: { cell: make('cell', 0), key: make('key', 1), L1: make('lamp', 3), L2: make('lamp', 4) }, meters: ['A3', 'V3'],
      wires: [['cell.+', 'key.a'], ['key.b', 'm0.+'], ['m0.-', 'L1.a'], ['L1.a', 'L2.a'], ['L1.b', 'L2.b'], ['L2.b', 'cell.-'], ['m1.+', 'L2.a'], ['m1.-', 'L2.b']] }),
    short: () => ({ parts: { cell: make('cell', 0, { emf: 6 }), F: make('fuse', 1), key: make('key', 2), R: make('resistor', 4) }, meters: ['A3', 'V10'],
      wires: [['cell.+', 'F.a'], ['F.b', 'm0.+'], ['m0.-', 'R.a'], ['R.b', 'cell.-'], ['m1.+', 'R.a'], ['m1.-', 'R.b'], ['key.a', 'R.a'], ['key.b', 'R.b']] }),
    empty: () => ({ parts: {}, meters: ['A06', 'V3'], wires: [] })
  };
  function preset(id) {
    if (!P[id]) return PRESETS[id]();
    const h = P[id].make(Math.random), b = { parts: P[id].parts(h, 0), meters: P[id].meters(0), wires: P[id].wires(0) };
    for (const q in b.parts) if (b.parts[q].type === 'resistor') b.parts[q].shown = true;
    return b;
  }
  const exam = () => state.mode === 'exam';
  const wiringOpen = () => !exam() || state.exam.step === 1;

  // ---------- solving ----------
  function changed(what) {
    const b = state.bench;
    result = K.run(b);
    // In a practical nothing burns out: a wrong wiring is explained by the check instead.
    const burnt = () => (exam() ? [] : K.overloaded(b, result));
    let blown = burnt();
    while (blown.length) {
      blown.forEach(id => { b.parts[id].blown = true; });
      toast(t(blown.some(id => b.parts[id].type === 'fuse') ? 'toastFuse' : 'toastBlown'));
      result = K.run(b);
      blown = burnt();
      what = 'parts';
    }
    if (Object.keys(b.parts).some(id => b.parts[id].type === 'cell' && Math.abs(result.amps[id]) > 4)) toast(t('toastShort'));
    if (what === 'parts') renderControls();
    updateReadouts();
    staticDirty = true; plotStale = !exam(); wake();
  }

  // ---------- layout and hit areas ----------
  let scene = D.TALL, k = 1, dpr = 1;
  const room = document.createElement('canvas');
  const bgCtx = dom.benchRoom.getContext('2d'), ctx = dom.benchCanvas.getContext('2d'), plotCtx = dom.plotCanvas.getContext('2d');
  let staticDirty = true, plotStale = false, roomFor = '';

  function resize() {
    const W = dom.bench.clientWidth;
    if (!W) return;
    scene = W >= 560 ? D.WIDE : D.TALL;
    dom.bench.classList.toggle('wide', scene === D.WIDE);
    k = W / scene.w;
    dpr = Math.min(navigator.deviceMemory <= 2 ? 1.5 : 2, window.devicePixelRatio || 1);
    [dom.benchCanvas, dom.benchRoom, room].forEach(c => { c.width = Math.round(W * dpr); c.height = Math.round(scene.h * k * dpr); });
    roomFor = '';
    [bgCtx, ctx].forEach(c => c.setTransform(dpr * k, 0, 0, dpr * k, 0, 0));
    buildHits(); staticDirty = true; wake();
    drawPlot(); drawGauge();
  }

  const allPosts = () => {
    const b = state.bench, out = [];
    b.meters.forEach((m, n) => { if (K.METERS[m]) out.push('m' + n + '.+', 'm' + n + '.-'); });
    for (const id in b.parts) K.POSTS[b.parts[id].type].forEach(q => out.push(id + '.' + q));
    return out;
  };
  const place = (e, p) => { e.style.left = p.x * k + 'px'; e.style.top = p.y * k + 'px'; };
  function postLabel(name) {
    const [id, q] = name.split('.'), m = /^m([01])$/.exec(id);
    return (m ? meterName(state.bench.meters[m[1]]) : partName(id, state.bench.parts[id])) + ', ' + q;
  }
  function buildHits() {
    dom.hits.textContent = '';
    const b = state.bench;
    if (!b) return;
    [0, 1].forEach(n => {
      if (!b.meters[n]) return;
      const p = zoomed() ? zoomAt(n) : { x: D.meterAt(scene, n).x, y: D.meterAt(scene, n).y - 20, s: 1 };
      const e = el('button', { className: 'meter-hit', ariaLabel: t('btnZoom') + ': ' + meterName(b.meters[n]) });
      place(e, p); e.style.width = 170 * p.s * k + 'px'; e.style.height = (zoomed() ? 150 : 106) * p.s * k + 'px';
      e.onclick = toggleZoom;
      dom.hits.append(e);
    });
    allPosts().forEach(name => {
      const e = el('button', { className: 'post' + (state.pending === name ? ' pending' : ''), ariaLabel: postLabel(name) });
      e.dataset.post = name;
      place(e, D.postAt(scene, b, name));
      dom.hits.append(e);
    });
    for (const id in b.parts) {
      const p = b.parts[id], c = D.center(scene, p);
      if (p.type !== 'rheostat' && p.type !== 'bridge') continue;
      const e = el('div', { className: 'knob' }); e.dataset.knob = id;
      place(e, p.type === 'rheostat' ? { x: c.x + D.rheoKnobX(p), y: c.y - 24 } : { x: c.x + D.jockeyX(p), y: c.y + 22 });
      // The rheostat knob can sit beside the brass post at the end of its rod, so posts stay on top.
      dom.hits.insertBefore(e, dom.hits.firstChild);
    }
    const id = wiringOpen() && state.chosen && state.chosen.part;
    if (id) {
      const e = el('button', { className: 'remove-x', id: 'removeX', ariaLabel: t('btnRemovePart') + ': ' + partName(id, b.parts[id]), title: t('btnRemovePart'), onclick: removeChosen });
      place(e, removeAt(b.parts[id]));
      dom.hits.append(e);
    }
  }
  // The ✕ sits in the top right corner of the chosen part, or the top left when a brass post is too close.
  // The metre bridge has posts along its top edge, so there it goes at the bottom right.
  function removeAt(part) {
    const c = D.center(scene, part);
    if (part.type === 'bridge') return { x: c.x + 178, y: c.y + 40 };
    const room = p => Math.min(...allPosts().map(n => { const q = D.postAt(scene, state.bench, n); return Math.hypot(q.x - p.x, q.y - p.y); }));
    const right = { x: c.x + 46, y: c.y - 43 }, left = { x: c.x - 46, y: c.y - 43 };
    return room(right) < 36 && room(left) > room(right) ? left : right;
  }

  // ---------- wiring ----------
  function nearestPost(x, y, max) {
    let best = null, md = max;
    allPosts().forEach(n => { const p = D.postAt(scene, state.bench, n), d = Math.hypot(p.x - x, p.y - y); if (d < md) { md = d; best = n; } });
    return best;
  }
  const scenePoint = e => { const r = dom.bench.getBoundingClientRect(); return { x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k }; };
  function connect(a, b) {
    const w = state.bench.wires, at = w.findIndex(q => (q[0] === a && q[1] === b) || (q[0] === b && q[1] === a));
    if (at >= 0) w.splice(at, 1); else w.push([a, b]);   // joining the same two posts again takes the lead away
    state.pending = null; state.chosen = null;
    if (exam()) state.exam.checked = null;
    afterWiring();
  }
  function afterWiring() { buildHits(); renderControls(); renderCheck(); changed(); }
  function tapPost(name) {
    if (!wiringOpen()) { toast(t('toastLocked')); return; }
    if (state.pending === name) state.pending = null;
    else if (state.pending) { connect(state.pending, name); return; }
    else state.pending = name;
    state.chosen = null;
    buildHits(); renderControls(); staticDirty = true; wake();
    const again = dom.hits.querySelector('[data-post="' + name + '"]');
    if (again) again.focus({ preventScroll: true });
  }

  let drag = null;   // { from, x, y } while a lead is being pulled, or { knob }
  function pointerDown(e) {
    const s = scenePoint(e), knob = e.target.dataset.knob;
    if (e.target.dataset.post) {
      const from = nearestPost(s.x, s.y, 40) || e.target.dataset.post;
      drag = { from, x: s.x, y: s.y, moved: false };
    } else if (knob) drag = { knob };
    else return;
    e.preventDefault();
    dom.hits.setPointerCapture(e.pointerId);
  }
  function pointerMove(e) {
    if (!drag) return;
    const s = scenePoint(e);
    if (drag.knob) {
      const p = state.bench.parts[drag.knob], c = D.center(scene, p);
      if (p.type === 'rheostat') p.x = Math.max(0, Math.min(1, (s.x - c.x + 27) / 54));
      else p.at = Math.max(0.5, Math.min(99.5, Math.round((s.x - c.x + 150) / 3 * 10) / 10));
      syncLive(); moveKnobs(); changed();
      return;
    }
    if (Math.hypot(s.x - drag.x, s.y - drag.y) > 14) drag.moved = true;
    drag.to = s;
    if (drag.moved && wiringOpen()) wake();
  }
  function pointerUp(e) {
    if (!drag) return;
    const d = drag; drag = null;
    wake();
    if (d.knob || e.type === 'pointercancel') return;
    if (!d.moved) { tapPost(d.from); return; }
    if (!wiringOpen()) { toast(t('toastLocked')); return; }
    const to = nearestPost(d.to.x, d.to.y, 34);
    if (to && to !== d.from) connect(d.from, to);
  }
  function moveKnobs() {
    dom.hits.querySelectorAll('.knob').forEach(e => {
      const p = state.bench.parts[e.dataset.knob], c = D.center(scene, p);
      place(e, p.type === 'rheostat' ? { x: c.x + D.rheoKnobX(p), y: c.y - 24 } : { x: c.x + D.jockeyX(p), y: c.y + 22 });
    });
    const j = dom.hits.querySelector('[data-post$=".J"]');
    if (j) place(j, D.postAt(scene, state.bench, j.dataset.post));
  }

  // A tap on the desk: a lead first, then a part, then an empty place for the chosen part.
  function tapDesk(e) {
    if (zoomed()) { toggleZoom(); return; }
    const s = scenePoint(e), b = state.bench;
    let best = -1, md = 11;
    b.wires.forEach((w, n) => {
      const q = wireCurve(w, n);
      for (let u = 0.06; u < 0.95; u += 0.03) { const p = D.along(q, u), d = Math.hypot(p.x - s.x, p.y - s.y); if (d < md) { md = d; best = n; } }
    });
    let hit = null;
    for (const id in b.parts) { const c = D.center(scene, b.parts[id]); if (Math.abs(s.x - c.x) < (b.parts[id].type === 'bridge' ? 190 : 34) && Math.abs(s.y - c.y) < 44) hit = id; }
    if (best >= 0 && wiringOpen() && !(hit && b.parts[hit].type === 'key' && md > 5)) state.chosen = { wire: best };
    else if (hit) {
      const p = b.parts[hit];
      if (p.type === 'key') { p.on = !p.on; syncLive(); }
      state.chosen = exam() ? null : { part: hit };
    } else {
      const slot = freeSlots().find(n => { const c = D.slotAt(scene, n); return Math.abs(s.x - c.x) < 60 && Math.abs(s.y - c.y) < 52; });
      const id = state.chosen && state.chosen.part;
      if (id && slot !== undefined && b.parts[id].type !== 'bridge') { b.parts[id].slot = slot; delete b.parts[id].wide; }
      else state.chosen = null;
    }
    state.pending = null;
    buildHits(); renderControls(); changed();
  }
  function freeSlots() {
    const used = [];
    for (const id in state.bench.parts) { const p = state.bench.parts[id]; used.push(p.slot, p.wide); if (p.type === 'bridge') used.push(p.slot + 1, p.slot + 2); }
    return Array.from({ length: 9 }, (_, n) => n).filter(n => !used.includes(n));
  }

  function removeChosen() {
    const b = state.bench, c = state.chosen;
    if (!c) return;
    if (c.wire != null) b.wires.splice(c.wire, 1);
    else {
      delete b.parts[c.part]; b.wires = b.wires.filter(w => !w.some(q => q.startsWith(c.part + '.')));
      // The magnifier over the metre scale goes with the metre bridge.
      if (b.meters.includes('lens') && !Object.values(b.parts).some(p => p.type === 'bridge')) { b.meters = b.meters.map(m => (m === 'lens' ? null : m)); renderExplore(); }
    }
    state.chosen = null; state.pending = null;
    if (exam()) state.exam.checked = null;
    afterWiring();
  }

  // ---------- painting ----------
  const wireCurve = (w, n) => D.curve(D.postAt(scene, state.bench, w[0]), D.postAt(scene, state.bench, w[1]), n);
  const zoomed = () => state.zoom;
  function zoomAt(n) {
    return scene === D.TALL ? { x: scene.w / 2, y: n ? 387 : 129, s: 1.62 } : { x: scene.w / 2 + (n ? 160 : -160), y: 200, s: 1.7 };
  }
  function toggleZoom() {
    state.zoom = !state.zoom; state.pending = null;
    dom.bench.classList.toggle('zoomed', state.zoom);
    dom.btnZoom.setAttribute('aria-pressed', state.zoom);
    dom.btnZoom.textContent = t(state.zoom ? 'btnUnzoom' : 'btnZoom');
    buildHits(); staticDirty = true; wake();
  }
  function paintMeter(c, n, face, at) {
    const key = state.bench.meters[n];
    if (!key) return;
    c.save(); c.translate(at.x, at.y); c.scale(at.s || 1, at.s || 1);
    if (key === 'lens') { if (face) { const br = Object.values(state.bench.parts).find(p => p.type === 'bridge'); if (br) D.lens(c, br.at); } }
    else if (face) D.meterCase(c, key, meterName(key));
    else D.needle(c, needles[n].at);
    c.restore();
  }
  function glowOf(id) {
    const p = state.bench.parts[id];
    if (p.type === 'lamp') return p.blown ? 0 : K.lampGlow(p, result.volts[id]);
    if (p.type === 'led') return p.blown ? 0 : Math.max(0, Math.min(1, Math.sqrt(Math.max(0, result.amps[id]) / 0.02)));
    return 0;
  }
  // The room and the meter cases have hundreds of fine lines, so they are painted once and copied.
  function paintRoom() {
    const want = state.bench.meters.join() + state.lang;
    if (roomFor === want) return;
    roomFor = want;
    const c = room.getContext('2d'); c.setTransform(dpr * k, 0, 0, dpr * k, 0, 0);
    D.room(c, scene);
    [0, 1].forEach(n => { if (state.bench.meters[n] !== 'lens') paintMeter(c, n, true, D.meterAt(scene, n)); });
  }
  function paintStatic() {
    const b = state.bench;
    paintRoom();
    bgCtx.save(); bgCtx.setTransform(1, 0, 0, 1, 0, 0); bgCtx.drawImage(room, 0, 0); bgCtx.restore();
    [0, 1].forEach(n => { if (b.meters[n] === 'lens') paintMeter(bgCtx, n, true, D.meterAt(scene, n)); });
    if (!exam() && state.chosen && state.chosen.part) freeSlots().forEach(n => {
      const c = D.slotAt(scene, n);
      bgCtx.setLineDash([5, 6]); bgCtx.lineWidth = 1.6; bgCtx.strokeStyle = 'rgba(255,240,205,.6)';
      bgCtx.beginPath(); bgCtx.roundRect(c.x - 46, c.y - 38, 92, 76, 10); bgCtx.stroke(); bgCtx.setLineDash([]);
    });
    for (const id in b.parts) D.part(bgCtx, scene, b.parts[id], glowOf(id), state.chosen && state.chosen.part === id);
    if (!zoomed()) b.wires.forEach((w, n) => D.lead(bgCtx, wireCurve(w, n), D.leadColor(w, n), state.chosen && state.chosen.wire === n));
    // Posts and plugs stay visible where another lead passes over them.
    if (!zoomed()) {
      const used = {};
      b.wires.forEach((w, n) => w.forEach(q => { used[q] = D.leadColor(w, n); }));
      allPosts().forEach(q => { const at = D.postAt(scene, b, q); if (used[q]) D.plug(bgCtx, at, used[q]); else if (!/^m/.test(q)) D.post(bgCtx, at.x, at.y, /\.\+$/.test(q) ? '#c4126a' : /\.-$/.test(q) ? '#24343a' : undefined); });
      for (const id in b.parts) D.tag(bgCtx, scene, b.parts[id]);
    }
  }

  const needles = [{ at: 0, v: 0 }, { at: 0, v: 0 }];
  let running = false, last = 0, phase = 0;
  function wake() { if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } }
  const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Runs only while something moves, so an idle bench uses no battery.
  function frame(now) {
    const dt = Math.min(0.04, (now - last) / 1000); last = now;
    let busy = false;
    needles.forEach((n, i) => {
      const key = state.bench.meters[i];
      if (!K.METERS[key]) return;
      const goal = D.turnOf(key, result.dial[i] || 0);
      if (calm) { n.at = goal; n.v = 0; return; }
      for (let j = 0; j < 4; j++) { n.v += ((goal - n.at) * 190 - n.v * 17) * dt / 4; n.at += n.v * dt / 4; }   // a damped spring
      if (Math.abs(goal - n.at) > 2e-4 || Math.abs(n.v) > 2e-3) busy = true; else { n.at = goal; n.v = 0; }
    });
    if (staticDirty) { staticDirty = false; paintStatic(); }
    ctx.clearRect(0, 0, scene.w, scene.h);
    if (zoomed()) {
      ctx.fillStyle = 'rgba(8,40,48,.72)'; ctx.fillRect(0, 0, scene.w, scene.h);
      [0, 1].forEach(n => { paintMeter(ctx, n, true, zoomAt(n)); paintMeter(ctx, n, false, zoomAt(n)); });
    } else {
      [0, 1].forEach(n => paintMeter(ctx, n, false, D.meterAt(scene, n)));
      if (state.flow) { phase += dt; busy = paintFlow() || busy; }
    }
    if (drag && drag.moved && drag.from && wiringOpen()) {
      D.lead(ctx, D.curve(D.postAt(scene, state.bench, drag.from), drag.to, 0), '#c4126a', false);
      const n = nearestPost(drag.to.x, drag.to.y, 34);
      if (n) { const p = D.postAt(scene, state.bench, n); ctx.lineWidth = 4; ctx.strokeStyle = '#ffe08a'; ctx.beginPath(); ctx.arc(p.x, p.y, 17, 0, 7); ctx.stroke(); }
    }
    // The ring on the graph follows once the needles have settled.
    if (plotStale && (!busy || state.flow)) { plotStale = false; drawPlot(); }
    if (busy) requestAnimationFrame(frame); else running = false;
  }
  // Conventional current as moving beads. Speed follows the logarithm of the current, so 10 µA and 1 A both show.
  function paintFlow() {
    let any = false;
    state.bench.wires.forEach((w, n) => {
      const i = result.amps['w' + n];
      if (!(Math.abs(i) > 2e-6)) return;
      any = true;
      const q = wireCurve(w, n), len = Math.hypot(q[3].x - q[0].x, q[3].y - q[0].y) * 1.12 + 10, count = Math.max(1, Math.round(len / 26));
      const speed = (8 + 13 * Math.max(0, Math.log10(Math.abs(i) / 1e-6))) / len * Math.sign(i);
      const s = calm ? 0.5 : phase * speed;
      for (let j = 0; j < count; j++) {
        const u = (((j + 0.5) / count + s) % 1 + 1) % 1, p = D.along(q, u);
        D.disc(ctx, p.x, p.y, 3.4, '#10282f'); D.disc(ctx, p.x, p.y, 2.5, '#ffe26a');
      }
    });
    return any && !calm;
  }

  // ---------- controls under the bench ----------
  const CONTROLS = {
    key: (id, p) => row(id, partName(id, p), null, [el('button', { className: 'btn btn-pour', textContent: t(p.on ? 'keyOpen' : 'keyClose'), onclick: () => { p.on = !p.on; renderControls(); changed(); } })]),
    rheostat: (id, p) => row(id, partName(id, p), { min: 0, max: 1, step: 0.005, get: () => p.x, set: v => { p.x = v; moveKnobs(); } }),
    bridge: (id, p) => row(id, t('jockey'), { min: 0.5, max: 99.5, step: 0.1, get: () => p.at, set: v => { p.at = v; moveKnobs(); } },
      [el('div', { className: 'steps-btn' }, ...[[-1, '−1'], [-0.1, '−0.1'], [0.1, '+0.1'], [1, '+1']].map(([d, s]) => el('button', { className: 'btn', textContent: s, ariaLabel: s + ' cm', onclick: () => { p.at = Math.max(0.5, Math.min(99.5, Math.round((p.at + d) * 10) / 10)); moveKnobs(); syncLive(); changed(); } })))]),
    box: (id, p) => row(id, partName(id, p), null, [el('div', { className: 'steps-btn' }, ...[[-1, '−1 Ω'], [1, '+1 Ω']].map(([d, s]) => el('button', { className: 'btn', textContent: s, onclick: () => { p.ohm = Math.max(1, Math.min(20, p.ohm + d)); syncLive(); changed(); } })))])
  };
  const sync = [];
  const syncLive = () => { sync.forEach(f => f()); };
  function row(id, name, range, extra) {
    const kids = [el('span', { className: 'flow-label', textContent: name })];
    if (range) {
      const r = el('input', { type: 'range', min: range.min, max: range.max, step: range.step, ariaLabel: name });
      r.value = range.get();
      r.oninput = () => { range.set(parseFloat(r.value)); changed(); };
      sync.push(() => { r.value = range.get(); });
      kids.push(r);
    }
    const out = el('div', { className: 'live-row' + (range ? ' has-range' : '') }, ...kids, ...(extra || []));
    return out;
  }
  function renderControls() {
    const b = state.bench;
    sync.length = 0;
    dom.live.textContent = '';
    const wiringStep = exam() && state.exam.step === 1;
    if (!wiringStep) for (const id in b.parts) if (CONTROLS[b.parts[id].type]) dom.live.append(CONTROLS[b.parts[id].type](id, b.parts[id]));
    sync.push(() => { const key = Object.entries(b.parts).filter(e => e[1].type === 'key'); if (key.length) renderKeys(key); });
    dom.readouts.classList.toggle('hidden', exam());
    dom.btnRecord.classList.toggle('hidden', exam());
    dom.btnRemove.disabled = !state.chosen;
    dom.btnUnwire.disabled = !b.wires.length;
    dom.btnRemove.textContent = t(state.chosen && state.chosen.part ? 'btnRemovePart' : 'btnRemove');
    ['btnRemove', 'btnUnwire'].forEach(id => dom[id].classList.toggle('hidden', !wiringOpen()));
    dom.hint.textContent = state.pending ? t('hintSecond', { a: postLabel(state.pending) })
      : state.chosen && state.chosen.wire != null ? t('hintWire')
      : state.chosen && state.chosen.part ? t('hintPart')
      : wiringOpen() ? t('hintWiring') : t('hintMeasure');
    ['btnZoom', 'flowToggle'].forEach(id => dom[id].classList.toggle('hidden', wiringStep));
    dom.btnDrawing.classList.toggle('hidden', !wiringStep);
    dom.entry.classList.toggle('hidden', !(exam() && state.exam.step === 2));
    if (!wiringStep) showDrawing(false);
    if (!exam()) renderParts();
  }
  // On a phone the circuit drawing is below the bench, so it can also be laid over it.
  function showDrawing(on) {
    dom.drawing.classList.toggle('hidden', !on);
    if (on) dom.drawing.innerHTML = D.schematic(state.exam.id, state.exam.stage);
    dom.btnDrawing.textContent = t(on ? 'btnHideDrawing' : 'btnDrawing');
    dom.btnDrawing.setAttribute('aria-pressed', on);
  }
  function renderKeys() {
    // The key can also be tapped on the drawing, so its button text must follow.
    const btns = dom.live.querySelectorAll('.btn-pour');
    Object.values(state.bench.parts).filter(p => p.type === 'key').forEach((p, n) => { if (btns[n]) btns[n].textContent = t(p.on ? 'keyOpen' : 'keyClose'); });
  }
  function shown(n) {   // what the dial shows, stopped at the ends of the scale
    const m = K.METERS[state.bench.meters[n]];
    if (!m) return null;
    const v = result.dial[n] || 0;
    return { v: Math.max(m.min || 0, Math.min(m.max, v)), off: v > m.max * 1.02 || v < (m.min || 0) - m.max * 0.02, m };
  }
  function updateReadouts() {
    if (exam()) return;
    [0, 1].forEach(n => {
      const s = shown(n), out = dom['outM' + n];
      if (!s) { const br = Object.values(state.bench.parts).find(p => p.type === 'bridge'); out.textContent = state.bench.meters[n] === 'lens' && br ? br.at.toFixed(1) + ' cm' : '–'; return; }
      out.textContent = s.off ? t('offScale') : s.v.toFixed(s.m.div < 0.1 ? 3 - (s.m.div >= 0.05 ? 1 : 0) : s.m.div < 1 ? 2 : 1).replace(/^-(0(\.0+)?)$/, '$1') + ' ' + (s.m.kind === 'G' ? 'div' : s.m.unit);
    });
  }

  // ---------- explore panel ----------
  const PART_TYPES = ['cell', 'key', 'resistor', 'rheostat', 'lamp', 'led', 'diode', 'fuse'];
  const PROPS = {   // values that can be changed: [field, text key, choices, unit]
    cell: ['emf', 'propEmf', [1.5, 3, 4.5, 6, 12, 24], 'V'], resistor: ['ohm', 'propOhm', [1, 2, 3, 4, 5, 10, 20, 50, 100, 220, 470, 1000], 'Ω'],
    rheostat: ['ohm', 'propOhm', [10, 20, 50, 100, 200, 1000], 'Ω'], fuse: ['amps', 'propAmps', [0.5, 1, 2], 'A'], diode: ['model', 'propModel', ['si', 'ge'], '']
  };
  function addPart(type) {
    const free = freeSlots();
    if (!free.length) { toast(t('toastFull')); return; }
    let n = 1; while (state.bench.parts[type + n]) n++;
    state.bench.parts[type + n] = make(type, free[0]);
    state.chosen = { part: type + n }; state.pending = null;
    afterWiring();
    if (window.innerWidth <= 1020) toast(t('toastAdded'));
  }
  function renderParts() {
    const b = state.bench, sel = dom.selPart, id = state.chosen && state.chosen.part;
    sel.textContent = '';
    sel.append(new Option('–', ''));
    for (const q in b.parts) sel.append(new Option(partName(q, b.parts[q]) + (/\d$/.test(q) && !b.parts[q].name ? ' ' + iso(/\d+$/.exec(q)[0]) : ''), q));
    sel.value = id || '';
    const box = dom.partProps, p = b.parts[id];
    box.textContent = '';
    if (!p) return;
    const pr = PROPS[p.type];
    if (pr) {
      const s = el('select', { className: 'input-ctrl', ariaLabel: t(pr[1]) });
      const list = pr[2].includes(p[pr[0]]) ? pr[2] : [p[pr[0]]].concat(pr[2]);
      list.forEach(v => s.append(new Option(pr[3] ? v + ' ' + pr[3] : t('mat.' + v), v)));
      s.value = p[pr[0]];
      s.onchange = () => { p[pr[0]] = pr[3] ? parseFloat(s.value) : s.value; p.blown = false; changed(); };
      box.append(el('div', { className: 'live-row' }, el('span', { className: 'flow-label', textContent: t(pr[1]) }), s));
    }
    if (p.blown) box.append(el('button', { className: 'btn btn-pour', textContent: t('btnReplace'), onclick: () => { p.blown = false; renderControls(); changed(); } }));
  }
  function renderExplore() {
    dom.shelf.textContent = '';
    PART_TYPES.forEach(type => dom.shelf.append(el('button', { className: 'btn', textContent: t('part.' + type), onclick: () => addPart(type) })));
    const sel = dom.selPreset; sel.textContent = '';
    Object.keys(PRESETS).forEach(id => sel.append(new Option(t('pre.' + id), id)));
    Object.keys(P).forEach(id => sel.append(new Option(t('p.' + id), id)));
    sel.value = state.preset;
    [0, 1].forEach(n => {
      const s = dom['selM' + n]; s.textContent = '';
      Object.keys(K.METERS).forEach(m => s.append(new Option(meterLabel(m), m)));
      if (state.exploreBench && Object.values(state.exploreBench.parts).some(p => p.type === 'bridge')) s.append(new Option(meterLabel('lens'), 'lens'));
      s.append(new Option(t('meterNone'), ''));
      if (state.exploreBench) s.value = state.exploreBench.meters[n] || '';
    });
    renderLedger();
  }
  // The pair of meters as (current, voltage) if there is one of each.
  function pairOf(meters) {
    const kind = meters.map(m => (K.METERS[m] || {}).kind);
    if (kind[0] === 'I' && kind[1] === 'V') return [0, 1];
    if (kind[0] === 'V' && kind[1] === 'I') return [1, 0];
    return null;
  }
  function recordReading() {
    const s = [shown(0), shown(1)];
    if (s.some(x => x && x.off)) { toast(t('toastOff')); return; }
    if (state.bench.meters.includes('lens')) s[state.bench.meters.indexOf('lens')] = { v: Object.values(state.bench.parts).find(p => p.type === 'bridge').at };
    state.ledger.push({ v: s.map(x => (x ? x.v : null)), meters: state.bench.meters.slice() });
    renderLedger(); drawPlot(); toast(t('toastRecorded'));
  }
  function renderLedger() {
    const tb = dom.ledgerBody; tb.textContent = '';
    [0, 1].forEach(n => { const m = state.exploreBench && state.exploreBench.meters[n]; dom['lh' + n].textContent = m ? meterName(m) : '–'; });
    if (!state.ledger.length) { tb.append(message(t('noReadings'), 4)); return; }
    state.ledger.forEach((r, i) => {
      const pr = pairOf(r.meters), cell = n => (r.v[n] == null ? '–' : sig(r.v[n]) + ' ' + (r.meters[n] === 'lens' ? 'cm' : r.meters[n] === 'G' ? 'div' : K.METERS[r.meters[n]].unit));
      const ohm = pr && r.v[pr[0]] > 0 ? sig(r.v[pr[1]] / (r.v[pr[0]] * K.METERS[r.meters[pr[0]]].per)) : '–';
      tb.prepend(cells([i + 1, cell(0), cell(1), ohm]));
    });
  }
  const cells = list => { const tr = el('tr'); list.forEach(c => tr.append(el('td', { className: 'num', textContent: c }))); return tr; };
  function message(text, span) { const td = el('td', { colSpan: span, textContent: text }); td.style.textAlign = 'center'; td.style.color = 'var(--muted)'; return el('tr', {}, td); }

  // ---------- Practical Mode ----------
  function newExam(id, given) {
    const h = given || P[id].make(Math.random);
    state.exam = {
      id, run: Math.random(), h, stage: 0, step: 0, maxStep: 0, pred: null, checked: null, helped: false,
      rows: P[id].stages.map(() => []), lines: P[id].stages.map(() => null), lineTab: 0,
      dia: [], answers: {}, result: null,
      passed: P[id].stages.map(() => false), benches: P[id].stages.map(() => null), finished: false
    };
    dom.inGuess.value = ''; dom.in0.value = ''; dom.in1.value = ''; dom.inDia.value = '';
    document.querySelectorAll('input[name=pred]').forEach(r => { r.checked = false; });
    layStage(0);
  }
  // Work saved before a student could go back to an earlier stage lacks these three.
  const withStages = e => Object.assign({ passed: e.rows.map((_, s) => s < e.stage || (s === e.stage && e.maxStep >= 2)), benches: e.rows.map(() => null), finished: e.maxStep >= 4 }, e);
  function layStage(s) {
    const e = state.exam, p = P[e.id], old = state.bench;
    e.stage = s; e.checked = null;
    state.bench = { parts: p.parts(e.h, s), meters: p.meters(s), wires: s && old ? old.wires : [] };   // later set-ups start from the last wiring
    state.chosen = null; state.pending = null;
  }
  // Go to a stage, new or already begun. Its bench and readings are as they were left.
  function openStage(s) {
    const e = state.exam, d = e.dia[s];
    e.benches[e.stage] = state.bench;
    layStage(s);
    if (e.benches[s]) state.bench = e.benches[s];
    dom.in0.value = ''; dom.in1.value = ''; dom.inDia.value = d > 0 ? d : '';
    // A second wire goes straight into the same circuit, so there is nothing to wire again.
    if (!e.passed[s] && s && !E.check(e.id, s, state.bench)) e.passed[s] = true;
    setLimit(); goStep(e.passed[s] ? 2 : 1);
  }
  const LEAST = 2;   // readings needed in every stage before the graph
  const enough = s => state.exam.rows[s].length >= LEAST && (!P[state.exam.id].gauge || state.exam.dia[s] > 0);
  // The furthest step open now. Taking readings back out closes the graph and the marking again.
  function setLimit() {
    const e = state.exam;
    e.maxStep = e.finished && e.rows.every((_, s) => enough(s)) ? 4 : e.passed[e.stage] ? 2 : 1;
  }
  const stageKey = () => 'stage.' + state.exam.id + '.' + P[state.exam.id].stages[state.exam.stage];
  const unitI = s => K.METERS[P[state.exam.id].meters(s)[0]].unit;
  function columns(s) {
    const id = state.exam.id;
    if (id === 'bridge') return [t('colR'), t('colL'), ltr(s === 0 ? 'R l / (100 − l) (Ω)' : 'R (100 − l) / l (Ω)')];
    return [ltr('V (V)'), ltr('I (' + unitI(s) + ')'), id === 'diode' ? '' : ltr('V / I (Ω)')];
  }
  function third(r, s) {
    const id = state.exam.id;
    if (id === 'diode') return '';
    if (id === 'bridge') return (r[0] * P.bridge.point(r, s).y).toFixed(2);
    return r[1] > 0 ? (r[0] / r[1]).toFixed(2) : '–';
  }

  function goStep(n) {
    const e = state.exam;
    if (n > e.maxStep) return;
    e.step = n;
    if (state.zoom) toggleZoom();
    state.chosen = null; state.pending = null;
    if (n === 3) P[e.id].stages.forEach((_, s) => { if (!e.lines[s]) e.lines[s] = startLine(s); });
    renderExam(); buildHits(); renderControls(); changed(); drawPlot(); drawGauge();
    if (window.innerWidth <= 1020) window.scrollTo(0, 0);
  }
  function lock() {
    const e = state.exam, p = P[e.id], r = document.querySelector('input[name=pred]:checked'), g = parseFloat(dom.inGuess.value);
    if (!r || (p.guess && !(g > 0))) { toast(t('toastPredict')); return; }
    e.pred = { pick: Number(r.value), guess: g };
    e.maxStep = 1; goStep(1);
  }
  function checkWiring() {
    const e = state.exam;
    e.checked = E.check(e.id, e.stage, state.bench) || 'ok';
    renderCheck();
    if (e.checked !== 'ok') return;
    e.passed[e.stage] = true; setLimit();
    goStep(2);
    toast(t('toastWired'));
  }
  function renderCheck() { if (state.exam) dom.checkMsg.textContent = state.exam.checked && state.exam.checked !== 'ok' ? t(state.exam.checked) : ''; }
  function wireForMe() {
    const e = state.exam;
    state.bench.wires = P[e.id].wires(e.stage).map(w => w.slice());
    e.helped = true; e.checked = null; state.chosen = null; state.pending = null;
    afterWiring(); toast(t('toastAuto'));
    if (window.innerWidth <= 1020) window.scrollTo(0, 0);
  }

  function logRow() {
    const e = state.exam, a = parseFloat(dom.in0.value), b = parseFloat(dom.in1.value), meters = state.bench.meters.map(m => K.METERS[m]);
    if (!(a >= 0) || !(b >= 0) || (e.id === 'bridge' && !(a > 0 && b > 0 && b < 100))) { toast(t('toastNeed')); return; }
    // What the instruments really showed, kept to explain errors at the end.
    const truth = e.id === 'bridge' ? [state.bench.parts.box.ohm, state.bench.parts.wire.at] : [result.dial[1], result.dial[0]];
    if (e.id !== 'bridge' && (truth[0] > meters[1].max * 1.02 || truth[1] > meters[0].max * 1.02)) { toast(t('toastOff')); return; }
    if (e.id === 'bridge' && Math.abs(result.dial[0]) > 1.5) { toast(t('toastNotNull')); return; }
    if (!state.bench.parts.key.on) { toast(t('toastKey')); return; }
    // A number the box or the scale cannot show is a slip of the finger, not a reading.
    const slip = e.id === 'bridge' ? (a !== truth[0] ? a + ' Ω' : '') : a > meters[1].max ? a + ' ' + meters[1].unit : b > meters[0].max ? b + ' ' + meters[0].unit : '';
    if (slip) { toast(t('toastSlip', { v: slip })); return; }
    e.rows[e.stage].push({ r: [a, b], truth });
    e.lines[e.stage] = null; e.result = null; setLimit();
    dom.in0.value = ''; dom.in1.value = '';
    renderExam(); drawPlot();
    toast(t('toastRow', { n: e.rows[e.stage].length }));
  }
  function nextStage() {
    const e = state.exam, p = P[e.id];
    if (e.rows[e.stage].length < LEAST) { toast(t('toastMore')); return; }
    if (p.gauge && !(e.dia[e.stage] > 0)) { toast(t('toastDia')); return; }
    if (e.stage + 1 < p.stages.length) { openStage(e.stage + 1); return; }
    const short = p.stages.findIndex((_, s) => !enough(s));
    if (short >= 0) { openStage(short); toast(t(e.rows[short].length < LEAST ? 'toastMore' : 'toastDia')); return; }
    e.finished = true; setLimit(); goStep(3);
  }

  // ---------- graph ----------
  const points = s => state.exam.rows[s].map(o => P[state.exam.id].point(o.r, s));
  const readings = () => state.exam.rows.map(rows => rows.map(o => o.r));
  function axes() {   // the range of the graph on screen, in graph units
    if (!exam()) {
      const pr = pairOf(state.bench.meters);
      if (!pr) return null;
      return { x: K.METERS[state.bench.meters[pr[0]]].max, y: K.METERS[state.bench.meters[pr[1]]].max, xl: 'I (' + K.METERS[state.bench.meters[pr[0]]].unit + ')', yl: 'V (V)' };
    }
    const e = state.exam, a = E.axes(e.id, readings());
    if (e.id === 'diode') a.reverse = e.rows[1].length || e.stage === 1 ? { x: 30, y: E.nice(Math.max(10, ...points(1).map(q => q.y))) } : null;
    return a;
  }
  const startLine = s => E.start(state.exam.id, readings(), state.exam.h, s);
  function plotBox() {
    const a = axes(), W = dom.plotCanvas.clientWidth, H = dom.plotCanvas.clientHeight, pad = { l: 46, r: 14, t: 12, b: 46 };
    if (!a) return null;
    const w = W - pad.l - pad.r, h = H - pad.t - pad.b, rx = a.reverse ? 0.36 : 0, ry = a.reverse ? 0.34 : 0;   // share used by the reverse quarter
    const ox = pad.l + rx * w, oy = pad.t + (1 - ry) * h, sx = w * (1 - rx), sy = h * (1 - ry);
    return { a, W, H, pad, w, h, ox, oy,
      X: v => ox + v / a.x * sx, Y: v => oy - v / a.y * sy, toX: q => (q - ox) / sx * a.x, toY: q => (oy - q) / sy * a.y,
      RX: v => ox - v / (a.reverse || a).x * rx * w, RY: v => oy + v / (a.reverse || a).y * ry * h };
  }
  const INK = ['#0d5c6b', '#a86200'];
  function drawPlot() {
    const c = plotCtx, W = dom.plotCanvas.clientWidth, H = dom.plotCanvas.clientHeight;
    if (!W || !state.bench) return;
    dom.plotCanvas.width = Math.round(W * dpr); dom.plotCanvas.height = Math.round(H * dpr);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const b = plotBox();
    if (!b) { D.text(c, '–', W / 2, H / 2, 20, '#46606a'); dom.plotLegend.textContent = t('plotNoPair'); return; }
    const { a, pad } = b;
    c.fillStyle = '#fbfefd'; c.fillRect(pad.l, pad.t, b.w, b.h);
    const big = v => { const m = Number((v / Math.pow(10, Math.floor(Math.log10(v)))).toPrecision(2)); return m === 1 || m === 5 || m === 2 ? (m === 2 ? 4 : 5) : m; };
    const nx = big(a.x), ny = big(a.y);
    c.strokeStyle = 'rgba(13,92,107,.09)'; c.lineWidth = 1; c.beginPath();
    for (let i = 0; i <= nx * 5; i++) { const x = Math.round(b.X(a.x * i / nx / 5)) + 0.5; c.moveTo(x, pad.t); c.lineTo(x, b.oy); }
    for (let i = 0; i <= ny * 5; i++) { const y = Math.round(b.Y(a.y * i / ny / 5)) + 0.5; c.moveTo(b.ox, y); c.lineTo(pad.l + b.w, y); }
    c.stroke();
    c.strokeStyle = 'rgba(13,92,107,.26)'; c.beginPath();
    for (let i = 1; i <= nx; i++) { const x = Math.round(b.X(a.x * i / nx)) + 0.5; c.moveTo(x, pad.t); c.lineTo(x, b.oy); }
    for (let i = 1; i <= ny; i++) { const y = Math.round(b.Y(a.y * i / ny)) + 0.5; c.moveTo(b.ox, y); c.lineTo(pad.l + b.w, y); }
    c.stroke();
    for (let i = a.reverse ? 1 : 0; i <= nx; i++) D.text(c, sig(a.x * i / nx), b.X(a.x * i / nx), b.oy + 14, 13, '#46606a');
    for (let i = 1; i <= ny; i++) D.text(c, sig(a.y * i / ny), b.ox - 6, b.Y(a.y * i / ny), 13, '#46606a', 'right');
    D.text(c, a.xl, pad.l + b.w, H - 14, 14, '#10282f', 'right');
    c.save(); c.translate(11, a.reverse ? (pad.t + b.oy) / 2 : pad.t + b.h / 2); if (a.reverse) c.translate(pad.l + 14, 0); c.rotate(-Math.PI / 2); D.text(c, a.yl, 0, 0, 14, '#10282f'); c.restore();
    D.line(c, [[b.ox, pad.t], [b.ox, a.reverse ? pad.t + b.h : b.oy]], '#10282f', 1.6); D.line(c, [[a.reverse ? pad.l : b.ox, b.oy], [pad.l + b.w, b.oy]], '#10282f', 1.6);
    if (a.reverse) {   // reverse bias has its own scales, as in textbooks
      [1, 2, 3].forEach(i => { const x = b.RX(i * 10); D.line(c, [[x, b.oy - 3], [x, b.oy + 3]], '#a86200', 1.4); D.text(c, '−' + i * 10, x, b.oy - 11, 12, '#a86200'); });
      [0.5, 1].forEach(i => { const y = b.RY(a.reverse.y * i); D.line(c, [[b.ox - 3, y], [b.ox + 3, y]], '#a86200', 1.4); D.text(c, '−' + sig(a.reverse.y * i) + ' µA', b.ox + 8, y - 1, 12, '#a86200', 'left'); });
    }

    const dot = (x, y, col) => { D.disc(c, x, y, 5.6, '#fff'); D.disc(c, x, y, 4.2, col); };
    if (!exam()) {
      state.ledger.forEach(r => { const q = pairOf(r.meters); if (q && r.meters.join() === state.bench.meters.join()) dot(b.X(r.v[q[0]]), b.Y(r.v[q[1]]), INK[0]); });
      const q = pairOf(state.bench.meters), s = [shown(0), shown(1)];
      if (!s[0].off && !s[1].off) { c.lineWidth = 2.4; c.strokeStyle = '#c4126a'; c.beginPath(); c.arc(b.X(s[q[0]].v), b.Y(s[q[1]].v), 6.5, 0, 7); c.stroke(); }
      dom.plotLegend.textContent = t('plotLive');
      return;
    }
    const e = state.exam;
    P[e.id].stages.forEach((_, s) => {
      const pts = points(s), rev = e.id === 'diode' && s === 1;
      if (rev && pts.length) { const o = pts.slice().sort((u, v) => u.x - v.x); D.line(c, [[b.ox, b.oy]].concat(o.map(q => [b.RX(q.x), b.RY(q.y)])), INK[1], 1.6); }
      if (e.id === 'diode' && !rev && pts.length > 1) { const o = pts.slice().sort((u, v) => u.x - v.x); D.line(c, o.map(q => [b.X(q.x), b.Y(q.y)]), 'rgba(13,92,107,.45)', 1.6); }
      pts.forEach(q => (rev ? dot(b.RX(q.x), b.RY(q.y), INK[1]) : dot(b.X(q.x), b.Y(q.y), INK[s])));
    });
    if (e.step === 3) e.lines.forEach((L, s) => {
      if (!L) return;
      const on = s === e.lineTab, dx = L[1].x - L[0].x, dy = L[1].y - L[0].y, far = 40;
      c.save(); c.beginPath(); c.rect(b.ox, pad.t, pad.l + b.w - b.ox, b.oy - pad.t); c.clip(); c.globalAlpha = on ? 1 : 0.4;
      D.line(c, [[b.X(L[0].x - dx * far), b.Y(L[0].y - dy * far)], [b.X(L[1].x + dx * far), b.Y(L[1].y + dy * far)]], '#c4126a', 2);
      c.restore();
      if (on) L.forEach((q, n) => { D.disc(c, b.X(q.x), b.Y(q.y), 12, 'rgba(196,18,106,.2)'); c.lineWidth = n === lineEnd ? 4 : 2.6; c.strokeStyle = '#c4126a'; c.beginPath(); c.arc(b.X(q.x), b.Y(q.y), 7.5, 0, 7); c.stroke(); });
    });
    renderLegend();
  }
  function renderLegend() {
    const e = state.exam, box = el('div', { className: 'legend-items' });
    P[e.id].stages.forEach((s, n) => { const w = el('span', { className: 'swatch' }); w.style.background = INK[n]; box.append(el('span', { className: 'legend-dot' }, w, t('stage.' + e.id + '.' + s))); });
    dom.plotLegend.textContent = ''; dom.plotLegend.append(box);
  }

  let lineEnd = 0, lineDrag = false;
  function moveLine(x, y) {
    const e = state.exam, b = plotBox(), q = e.lines[e.lineTab][lineEnd], o = e.lines[e.lineTab][1 - lineEnd];
    const nx = Math.max(0, Math.min(b.a.x, x));
    if (Math.abs(nx - o.x) < b.a.x * 0.02) return;
    q.x = nx; q.y = Math.max(0, Math.min(b.a.y, y));
    renderLineInfo(); drawPlot();
  }
  function bindPlot() {
    const at = ev => { const r = dom.plotCanvas.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
    const active = () => exam() && state.exam.step === 3 && state.exam.lines[state.exam.lineTab];
    dom.plotCanvas.addEventListener('pointerdown', ev => {
      if (!active()) return;
      const [x, y] = at(ev), b = plotBox(), d = state.exam.lines[state.exam.lineTab].map(q => Math.hypot(b.X(q.x) - x, b.Y(q.y) - y));
      if (Math.min(...d) > 60) return;
      lineEnd = d[0] <= d[1] ? 0 : 1; lineDrag = true;
      dom.plotCanvas.setPointerCapture(ev.pointerId); drawPlot();
    });
    dom.plotCanvas.addEventListener('pointermove', ev => { if (!lineDrag) return; const [x, y] = at(ev), b = plotBox(); moveLine(b.toX(x), b.toY(y)); });
    ['pointerup', 'pointercancel'].forEach(n => dom.plotCanvas.addEventListener(n, () => { lineDrag = false; }));
    dom.plotCanvas.addEventListener('keydown', ev => {
      if (!active()) return;
      const b = plotBox(), q = state.exam.lines[state.exam.lineTab][lineEnd], s = ev.shiftKey ? 0.05 : 0.005;
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[ev.key];
      if (d) { ev.preventDefault(); moveLine(q.x + d[0] * s * b.a.x, q.y + d[1] * s * b.a.y); }
      else if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); lineEnd = 1 - lineEnd; drawPlot(); }
    });
  }
  function renderLineInfo() {
    const e = state.exam, L = e.lines[e.lineTab], a = axes();
    if (!L || !a) { dom.lineInfo.textContent = ''; return; }
    dom.lineInfo.style.setProperty('--more', e.id === 'diode' ? 2 : 1);   // room for the longest text (shared/lab.css)
    const p = q => ltr('(' + sig(q.x) + ', ' + sig(q.y) + ')');
    dom.lineInfo.textContent = t('lineInfo', { a: p(L[0]), b: p(L[1]), axes: ltr(a.xl + ', ' + a.yl) });
    const m = E.drawn(L);
    if (e.id === 'diode') { const x = -m.c / m.m; if (x > 0 && x < 1) dom.lineInfo.textContent += ' ' + t('lineKnee', { v: x.toFixed(2) }); }
  }

  // ---------- render Practical Mode ----------
  function drawGauge() {
    if (!state.exam || !P[state.exam.id].gauge) return;
    const c = dom.gaugeCanvas, W = c.clientWidth, H = c.clientHeight;
    if (!W) return;
    c.width = W * dpr; c.height = H * dpr;
    const x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0);
    D.gauge(x, W, H, state.exam.h.diameter[state.exam.stage] * 1000);
  }
  // The name of the stage, or a button for each when there are two, to go back and add readings.
  function renderStages(box) {
    const e = state.exam, p = P[e.id];
    if (p.stages.length < 2) { box.textContent = t(stageKey()); return; }
    box.textContent = '';
    box.append(el('div', { className: 'segmented two' }, ...p.stages.map((q, s) => {
      const b = el('button', { className: 'seg-btn' + (s === e.stage ? ' active' : ''), textContent: t('stage.' + e.id + '.' + q), disabled: s > e.stage && !e.passed[s], onclick: () => { if (s !== e.stage) openStage(s); } });
      b.setAttribute('aria-pressed', s === e.stage);
      return b;
    })));
  }
  function renderExam() {
    const e = state.exam;
    if (!e) return;
    const p = P[e.id], s = e.stage;
    document.body.dataset.step = e.step;
    dom.examTitle.textContent = t('p.' + e.id);
    dom.stepper.querySelectorAll('.step').forEach(b => {
      const i = Number(b.dataset.step);
      b.classList.toggle('active', i === e.step); b.classList.toggle('done', i < e.maxStep && i !== e.step); b.disabled = i > e.maxStep;
      if (i === e.step) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
    for (let i = 0; i < 5; i++) dom['st' + i].classList.toggle('hidden', i !== e.step);

    // 1 Predict
    dom.selPractical.textContent = '';
    Object.keys(P).forEach(id => dom.selPractical.append(new Option(t('p.' + id), id)));
    dom.selPractical.value = e.id;
    dom.aim.textContent = t('aim.' + e.id);
    dom.predText.textContent = t('q.' + e.id);
    [0, 1, 2].forEach(i => { dom['pred' + i].textContent = t('q.' + e.id + '.' + i); });
    dom.guessField.classList.toggle('hidden', !p.guess);
    if (p.guess) dom.guessText.textContent = t('g.' + e.id, { a: e.h.label || e.h.R1, b: e.h.R2 });
    document.querySelectorAll('#predQ input, #inGuess, #btnLock').forEach(x => { x.disabled = !!e.pred; });

    // 2 Configure, 3 Measure
    [dom.stage1, dom.stage2].forEach(renderStages);
    dom.schematic.innerHTML = D.schematic(e.id, s);
    renderCheck();
    dom.measText.textContent = t('meas.' + e.id + (e.id === 'diode' ? s : ''));
    dom.gaugeBox.classList.toggle('hidden', !p.gauge);
    columns(s).forEach((c, i) => { dom['col' + i].textContent = c; });
    [0, 1].forEach(i => { dom['lab' + i].textContent = columns(s)[i]; });
    const rows = e.rows[s], tb = dom.examBody; tb.textContent = '';
    if (!rows.length) tb.append(message(t('noReadings'), 4));
    rows.forEach((o, i) => tb.append(cells([i + 1, o.r[0], o.r[1], third(o.r, s)])));
    dom.btnUndo.disabled = !rows.length;
    dom.needNote.textContent = rows.length >= p.need ? t('needDone') : t('needMore', { n: p.need - rows.length });
    dom.needNote.className = 'note' + (rows.length >= p.need ? ' ok' : '');
    dom.btnStage.textContent = s + 1 < p.stages.length ? t('btnNextStage', { s: t('stage.' + e.id + '.' + p.stages[s + 1]) }) : t('btnNext');

    // 4 Plot
    dom.plotText.textContent = t(e.id === 'diode' ? 'plotDiode' : e.id === 'bridge' ? 'plotBridge' : 'plotVI');
    const ruled = p.stages.filter((_, i) => !(p.ruled && i >= p.ruled));
    dom.lineTabs.classList.toggle('hidden', ruled.length < 2);
    dom.lineTabs.textContent = '';
    ruled.forEach((q, i) => dom.lineTabs.append(el('button', { className: 'seg-btn' + (i === e.lineTab ? ' active' : ''), textContent: t('stage.' + e.id + '.' + q), onclick: () => { e.lineTab = i; renderExam(); drawPlot(); } })));
    if (e.step === 3) renderLineInfo();
    dom.plotCanvas.tabIndex = e.step === 3 ? 0 : -1;

    // 5 Calculate
    dom.calcText.textContent = t('calc.' + e.id);
    dom.answers.textContent = '';
    p.answers(e.h).forEach(a => {
      const id = 'ans-' + a.id, inp = el('input', { type: 'number', id, className: 'input-ctrl', step: 'any', min: 0, inputMode: 'decimal', value: e.answers[a.id] == null ? '' : e.answers[a.id] });
      inp.oninput = () => { e.answers[a.id] = inp.value; };
      dom.answers.append(el('div', { className: 'field' }, el('label', { className: 'field-label', htmlFor: id, textContent: t('ans.' + a.id, { u: a.unit }) }), inp));
    });
    if (e.id === 'diode') {
      const sel = el('select', { id: 'ans-mat', className: 'input-ctrl' }, new Option('–', ''), new Option(t('mat.si'), 'si'), new Option(t('mat.ge'), 'ge'));
      sel.value = e.answers.mat || ''; sel.onchange = () => { e.answers.mat = sel.value; };
      dom.answers.append(el('div', { className: 'field' }, el('label', { className: 'field-label', htmlFor: 'ans-mat', textContent: t('ans.mat') }), sel));
    }
    dom.examFeedback.classList.toggle('hidden', !e.result); dom.afterSubmit.classList.toggle('hidden', !e.result);
    showSheet(e.result ? e.id : null);
    if (e.result) renderFeedback();
    showTest();
  }

  // ---------- marking ----------
  function submit() {
    const e = state.exam, list = P[e.id].answers(e.h);
    if (list.some(a => !(parseFloat(e.answers[a.id]) > 0)) || (e.id === 'diode' && !e.answers.mat)) { toast(t('toastAnswers')); return; }
    e.result = {}; list.forEach(a => { e.result[a.id] = parseFloat(e.answers[a.id]); }); e.result.mat = e.answers.mat;
    renderExam();
  }
  function analyse() {
    const e = state.exam, p = P[e.id], lines = e.lines.map(E.drawn), out = { rows: [], notes: [] }, N = out.notes;
    const off = e.lines.map((L, s) => E.away(e.id, readings(), e.h, L, s)), best = p.stages.map((_, s) => E.bestLine(e.id, readings()[s], s));
    p.answers(e.h).forEach(a => out.rows.push({ a, got: e.result[a.id], err: (e.result[a.id] / a.value - 1) * 100 }));
    // How well the scales were read, in small divisions
    const div = e.id === 'bridge' ? null : p.meters(0);
    if (div) {
      let worst = 0;
      e.rows.forEach((rows, s) => rows.forEach(o => { const m = p.meters(s); worst = Math.max(worst, Math.abs(o.r[0] - o.truth[0]) / K.METERS[m[1]].div, Math.abs(o.r[1] - o.truth[1]) / K.METERS[m[0]].div); }));
      N.push(t('fbRead', { n: worst.toFixed(1) }));
    } else {
      const worst = Math.max(...e.rows.flat().map(o => Math.abs(o.r[1] - o.truth[1])));
      N.push(t('fbScale', { n: worst.toFixed(1) }));
      const mean = s => { const r = e.rows[s].map(o => o.r[0] * p.point(o.r, s).y); return r.reduce((x, y) => x + y, 0) / r.length; };
      N.push(t('fbEnds', { a: mean(0).toFixed(2), b: mean(1).toFixed(2) }));
    }
    // The line drawn against the best line through the same points
    e.lines.forEach((L, s) => {
      if (!L) return;
      let pts = points(s);
      if (e.id === 'diode') pts = pts.filter(q => q.y >= 8);
      const f = K.fit(pts);
      const flat = e.id === 'diode' && !(lines[s].m > 0 && f && f.m > 0);   // a level line never meets the voltage axis
      if (f && pts.length > 2 && !flat) N.push(e.id === 'diode' ? t('fbKnee', { a: (-lines[s].c / lines[s].m).toFixed(2).replace('-', '−'), b: (-f.c / f.m).toFixed(2) }) : t('fbLine', { s: t('stage.' + e.id + '.' + p.stages[s]), a: ltr(lines[s].m.toFixed(2).replace('-', '−')), b: f.m.toFixed(2) }));
    });
    off.forEach((x, s) => { if (x) N.push((off.length > 1 ? t('stage.' + e.id + '.' + p.stages[s]) + ': ' : '') + t('fbLineOff')); });
    out.off = off.some(Boolean);
    // An answer that follows neither from the student's own line nor from the best one is never good work.
    out.rows.forEach(({ a, got }) => {
      const own = a.from(lines, e.dia, readings()), top = a.from(best, e.dia, readings()), fits = (v, part) => Math.abs(got - v) <= part * v + 0.5 * 10 ** -a.digits || got === Number(v.toPrecision(2));   // rounded, perhaps to two figures
      if (own > 0 && !fits(own, 0.03) && !fits(top, out.off ? 0.05 : 0.03)) { out.slip = true; N.push(t(a.table ? 'fbMathTable' : 'fbMath', { m: own.toFixed(a.digits) + ' ' + a.unit })); }
    });
    if (p.gauge) e.dia.forEach((d, s) => { const real = e.h.diameter[s] * 1000; if (Math.abs(d - real) > 0.006) N.push(t('fbDia', { s: t('stage.resistivity.' + p.stages[s]), a: d.toFixed(2), b: real.toFixed(2) })); });
    if (e.id === 'diode') N.push(t(e.result.mat === e.h.model ? 'fbMatYes' : 'fbMatNo', { m: t('mat.' + e.h.model) }), t('fbReverse'));
    N.push(t(e.pred.pick === p.right ? 'fbPredYes' : 'fbPredNo', { a: t('q.' + e.id + '.' + p.right) }));
    const withUnit = x => ltr(sig(x) + ' ' + p.guessUnit);
    // The student cannot know the material before measuring, so both answers are given.
    if (e.id === 'diode') N.push(t('fbGuessDiode', { a: withUnit(e.pred.guess), s: ltr(E.kneeVoltage('si').toFixed(2) + ' V'), g: ltr(E.kneeVoltage('ge').toFixed(2) + ' V') }));
    else if (p.guess) N.push(t('fbGuess', { a: withUnit(e.pred.guess), b: withUnit(p.guess(e.h)) }));
    if (e.helped) N.push(t('fbHelped'));
    return out;
  }
  function renderFeedback() {
    const r = analyse(), box = dom.examFeedback, worst = Math.max(...r.rows.map(x => Math.abs(x.err))), e = state.exam, verdict = E.verdict(e.id, e.h, worst, e.result.mat, r.off || r.slip);
    box.className = 'feedback-box ' + verdict;
    box.textContent = '';
    r.rows.forEach(({ a, got, err }) => {
      const g = el('div', { className: 'feedback-grid' });
      [[t('fbTrue'), a.value.toFixed(a.digits) + ' ' + a.unit], [t('fbCalc'), got.toFixed(a.digits) + ' ' + a.unit], [t('fbErr'), (err >= 0 ? '+' : '') + err.toFixed(1) + '%']].forEach(([n, v]) => g.append(el('div', {}, el('div', { textContent: n }), el('strong', { className: 'num', textContent: v }))));
      box.append(g);
    });
    if (verdict === 'pass') box.append(el('div', { textContent: t('fbGood', { n: (P[e.id].tol || E.TOL)[0] }) }));
    box.append(el('ul', {}, ...r.notes.map(n => el('li', { textContent: n }))));
  }
  // The student's graph with its lines, as it looked in Plot. All stages share one graph.
  function graphPicture() {
    const e = state.exam, was = e.step;
    e.step = 3; drawPlot();
    const picture = dom.plotCanvas.toDataURL();
    e.step = was; drawPlot();
    return picture;
  }
  // The finished practical for the printed sheet (shared/sheet.js)
  function sheetData() {
    const e = state.exam, p = P[e.id];
    return {
      id: e.id, title: t('p.' + e.id), aim: t('aim.' + e.id),
      tables: p.stages.map((s, n) => ({
        name: [p.stages.length > 1 && t('stage.' + e.id + '.' + s), p.gauge && iso('d = ' + e.dia[n] + ' mm')].filter(Boolean).join(', '),
        heads: ['#', ...columns(n).filter(Boolean)], rows: e.rows[n].map((o, i) => [i + 1, ...[o.r[0], o.r[1], third(o.r, n)].filter(x => x !== '')])
      })),
      graphs: [graphPicture()], calc: [t('calc.' + e.id)],
      results: analyse().rows.map(({ a, got, err }) => [[t('ans.' + a.id, { u: a.unit }), ltr(got.toFixed(a.digits))], [t('fbTrue'), ltr(a.value.toFixed(a.digits))], [t('fbErr'), ltr(err.toFixed(1) + '%')]])
        .concat(e.id === 'diode' ? [[[t('ans.mat'), t('mat.' + e.result.mat)], [t('fbTrue'), t('mat.' + e.h.model)]]] : [])
    };
  }
  function labSheet() {
    const e = state.exam, p = P[e.id], r = analyse(), out = [t('p.' + e.id), t('aim.' + e.id), ''];
    p.stages.forEach((s, n) => {
      out.push(t('stage.' + e.id + '.' + s), columns(n).filter(Boolean).join('\t'));
      e.rows[n].forEach(o => out.push([o.r[0], o.r[1], third(o.r, n)].filter(x => x !== '').join('\t')));
      if (p.gauge) out.push('d = ' + e.dia[n] + ' mm');
      out.push('');
    });
    out.push(t('calc.' + e.id));
    r.rows.forEach(({ a, got, err }) => out.push(t('ans.' + a.id, { u: a.unit }) + ': ' + iso(got.toFixed(a.digits)), t('fbTrue') + ': ' + iso(a.value.toFixed(a.digits)), t('fbErr') + ': ' + iso(err.toFixed(1) + '%')));
    out.push('', ...r.notes.map(n => '- ' + n));
    return out.join('\n');
  }

  // ---------- modes and language ----------
  function setMode(mode, practical) {
    if (state.mode === 'explore') state.exploreBench = state.bench || state.exploreBench;
    else if (state.exam) state.exam.bench = state.bench;
    if (state.zoom) toggleZoom();   // while the old mode is still set: the practical may not exist yet
    state.mode = mode; state.chosen = null; state.pending = null;
    document.body.dataset.mode = mode;
    const ex = mode === 'exam';
    dom.tabExplore.classList.toggle('active', !ex); dom.tabExam.classList.toggle('active', ex);
    dom.tabExplore.setAttribute('aria-pressed', !ex); dom.tabExam.setAttribute('aria-pressed', ex);
    dom.panelExam.classList.toggle('hidden', !ex); dom.panelParts.classList.toggle('hidden', ex); dom.panelLedger.classList.toggle('hidden', ex);
    if (ex) { if (!state.exam || practical) newExam(practical || 'ohm'); else state.bench = state.exam.bench; }
    else state.bench = state.exploreBench;
    everything();
  }
  function everything() {
    renderExplore(); renderExam();
    buildHits(); renderControls(); changed(); drawPlot(); drawGauge();
  }
  function applyLanguage() {
    I18N.apply(STR, state.lang);
    document.title = I18N.plain(STR, state.lang, 'appTitle');
    dom.btnZoom.textContent = t(state.zoom ? 'btnUnzoom' : 'btnZoom');
    everything();
  }

  function bind() {
    dom.langSelect.addEventListener('change', e => { state.lang = e.target.value; I18N.save(state.lang); applyLanguage(); });
    [dom.tabExplore, dom.tabExam].forEach(b => b.addEventListener('click', () => { if (state.mode !== b.dataset.mode) setMode(b.dataset.mode); }));
    dom.hits.addEventListener('pointerdown', pointerDown);
    dom.hits.addEventListener('pointermove', pointerMove);
    ['pointerup', 'pointercancel'].forEach(n => dom.hits.addEventListener(n, pointerUp));
    dom.hits.addEventListener('click', e => { if (e.detail === 0 && e.target.dataset.post) tapPost(e.target.dataset.post); });   // keyboard and screen readers
    dom.benchCanvas.addEventListener('click', tapDesk);
    dom.btnZoom.addEventListener('click', toggleZoom);
    dom.btnRemove.addEventListener('click', removeChosen);
    dom.btnUnwire.addEventListener('click', () => { state.bench.wires = []; state.chosen = null; state.pending = null; if (exam()) state.exam.checked = null; afterWiring(); });
    dom.chkFlow.addEventListener('change', e => { state.flow = e.target.checked; wake(); });
    dom.btnRecord.addEventListener('click', recordReading);
    dom.btnClear.addEventListener('click', () => { state.ledger = []; renderLedger(); drawPlot(); });
    dom.selPreset.addEventListener('change', e => {
      state.preset = e.target.value; state.bench = state.exploreBench = preset(state.preset); state.chosen = null; state.pending = null; state.ledger = [];
      everything();
      if (window.innerWidth <= 1020) window.scrollTo(0, 0);
    });
    dom.selPart.addEventListener('change', e => { state.chosen = e.target.value ? { part: e.target.value } : null; buildHits(); renderControls(); staticDirty = true; wake(); });
    [0, 1].forEach(n => dom['selM' + n].addEventListener('change', e => {
      const b = state.bench; b.meters[n] = e.target.value || null;
      if (!K.METERS[b.meters[n]]) b.wires = b.wires.filter(w => !w.some(q => q.startsWith('m' + n + '.')));
      state.pending = null; state.chosen = null;
      renderLedger(); afterWiring(); drawPlot();
    }));

    dom.selPractical.addEventListener('change', e => { newExam(e.target.value); everything(); });
    dom.btnNew.addEventListener('click', () => { newExam(state.exam.id); everything(); toast(t('toastNew')); });
    dom.stepper.addEventListener('click', e => { const b = e.target.closest('.step'); if (b && !b.disabled) goStep(Number(b.dataset.step)); });
    dom.btnLock.addEventListener('click', lock);
    dom.btnCheck.addEventListener('click', checkWiring);
    dom.btnAuto.addEventListener('click', wireForMe);
    dom.btnLog.addEventListener('click', logRow);
    dom.in1.addEventListener('keydown', e => { if (e.key === 'Enter') { logRow(); dom.in0.focus(); } });
    dom.btnDrawing.addEventListener('click', () => showDrawing(dom.drawing.classList.contains('hidden')));
    dom.drawing.addEventListener('click', () => showDrawing(false));
    dom.btnUndo.addEventListener('click', () => { const e = state.exam; e.rows[e.stage].pop(); e.lines[e.stage] = null; e.result = null; setLimit(); renderExam(); drawPlot(); });
    dom.inDia.addEventListener('input', () => { const e = state.exam; e.dia[e.stage] = parseFloat(dom.inDia.value) || null; e.result = null; setLimit(); renderExam(); });
    dom.btnStage.addEventListener('click', nextStage);
    dom.btnToCalc.addEventListener('click', () => goStep(4));
    dom.btnSubmit.addEventListener('click', submit);
    dom.btnCopy.addEventListener('click', () => { try { navigator.clipboard.writeText(labSheet()).then(() => toast(t('toastCopied')), () => toast(t('toastCopyFailed'))); } catch (x) { toast(t('toastCopyFailed')); } });
    bindPlot();
  }

  // ---------- start ----------
  I18N.menu(dom.langSelect, STR, state.lang);
  state.bench = state.exploreBench = preset(state.preset);
  state.bench.parts.key.on = true;
  document.body.dataset.mode = 'explore';
  bind();
  I18N.apply(STR, state.lang);
  const link = /^#practical-(\w+)$/.exec(location.hash);   // the library links straight to one practical
  result = K.run(state.bench);
  resize();
  setMode('explore');
  applyLanguage();
  const wanted = link && P[link[1]] ? link[1] : null;
  // Raise v when the shape of state.exam changes, so that older saved work is not opened.
  const opened = window.OfflineSave.start({
    name: 'circuits', v: 1, link: wanted,
    pack: () => state.exam && { exam: Object.assign({}, state.exam, { bench: exam() ? state.bench : state.exam.bench }) },
    open(work, on) { state.exam = withStages(work.exam); if (on) setMode('exam'); else renderExam(); },
    again() { newExam(state.exam.id); everything(); toast(t('toastNew')); }
  });
  if (wanted && !opened) setMode('exam', wanted);

  // ---------- Discover: puzzles for ages 9 to 14 (shared/discover.js) ----------
  function openBench(b) {
    state.bench = state.exploreBench = b; state.chosen = null; state.pending = null;
    if (state.zoom) toggleZoom();
    everything();
  }
  const twoLamps = wires => ({ parts: { cell: make('cell', 0), key: make('key', 1, { on: true }), L1: make('lamp', 3, { name: 'A' }), L2: make('lamp', 4, { name: 'B' }) }, meters: ['A3', 'V3'], wires });
  function lampPuzzle(enough) {   // null when solved, otherwise what to say
    const [a, b] = ['L1', 'L2'].map(id => (state.bench.parts[id] ? glowOf(id) : 0));
    if (a < 0.1 && b < 0.1) return 'd.dark';
    return a < 0.1 || b < 0.1 ? 'd.twin.one' : Math.abs(a - b) > 0.06 ? 'd.twin.uneven' : Math.min(a, b) < enough ? 'd.full.dim' : null;
  }
  const PUZZLES = [
    { id: 'twin', set: () => openBench(twoLamps([['cell.+', 'key.a'], ['key.b', 'm0.+'], ['m0.-', 'L1.a'], ['L1.b', 'cell.-'], ['m1.+', 'L1.a'], ['m1.-', 'L1.b']])), check: () => lampPuzzle(0) },
    { id: 'full', set: () => openBench(twoLamps(PRESETS.lampsSeries().wires)), check: () => lampPuzzle(0.9) },
    { id: 'oneway', check() { const q = state.bench.parts.D; return !q || q.blown ? 'd.oneway.burnt' : glowOf('D') > 0.3 ? null : 'd.oneway.dark'; },
      set: () => openBench({ parts: { cell: make('cell', 0), key: make('key', 1, { on: true }), R: make('resistor', 3, { ohm: 100 }), D: make('led', 4) }, meters: ['mA30', 'V3'],
        wires: [['cell.+', 'key.a'], ['key.b', 'R.a'], ['R.b', 'D.k'], ['D.a', 'm0.+'], ['m0.-', 'cell.-']] }) },
    { id: 'path', mix: [8, 15, 30], tested: () => result.amps.R > 0.01,
      set: (ohm, name) => openBench({ parts: { cell: make('cell', 0), key: make('key', 1), R: make('resistor', 4, { ohm, shown: false, name }) }, meters: ['A06', 'V3'],
        wires: [['cell.+', 'key.a'], ['key.b', 'm0.+'], ['m0.-', 'R.a'], ['R.b', 'cell.-'], ['m1.+', 'R.a'], ['m1.-', 'R.b']] }) }
  ];
  window.OfflineDiscover.start({
    name: 'circuits', t, safe: true, puzzles: PUZZLES, hide: '#panelParts, #panelPlot, #panelLedger, #readouts, #btnRecord',
    explore: () => { if (exam()) setMode('explore'); }, pack: () => state.bench, open: openBench
  });

  new ResizeObserver(resize).observe(dom.bench);
  new ResizeObserver(() => { drawPlot(); drawGauge(); }).observe(dom.panelPlot);
  if (document.fonts && document.fonts.load) document.fonts.load('600 14px "OL Barlow"').then(resize, () => {});
  window.circuits = { state, K, E, get result() { return result; } };   // for the browser checks
})();
