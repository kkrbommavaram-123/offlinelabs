/* Meters and wires: eleven benches, their meters, the graph and Practical Mode.
   Physics comes from MeterKernel, set-ups and marking from MeterPracticals, pictures from MeterDraw.
   All text comes from the JSON block with id "i18n". */
{
  const K = window.MeterKernel, E = window.MeterPracticals, D = window.MeterDraw;
  const STR = window.OfflinePack.unpack(JSON.parse(document.getElementById('i18n').textContent));
  const I18N = window.OfflineI18n, P = E.PRACTICALS;
  const dom = {};
  document.querySelectorAll('[id]').forEach(e => { dom[e.id] = e; });

  const state = { lang: I18N.saved(STR), mode: 'explore', set: null, exploreSet: null, exam: null, ledger: [] };

  // ---------- text ----------
  const t = (key, vars) => I18N.text(STR, state.lang, key, vars).replace(/(\d) (?=(?:cm|mm|V|mV|A|mA|µA|W|Ω|kΩ|°C)(?![A-Za-z]))/g, '$1\u00a0');   // a number stays on one line with its unit
  const showSheet = window.OfflineSheet.start({ t: (key, vars) => t(key, vars), data: () => sheetData() });
  const showTest = window.OfflineTest.start({   // a teacher's test (shared/testmode.js)
    name: 'meters', practicals: /*@UNKNOWNS@*/, t: (key, vars) => t(key, vars), exam: () => state.exam, data: () => sheetData(), notes: () => analyse().notes,
    make: (id, rnd) => P[id].make(rnd), begin: (id, h) => { newExam(id, h); everything(); }
  });
  const iso = s => I18N.isolate(s, state.lang);
  const tie = s => String(s).replace(/(\d|g) (?=[°A-Za-zµΩ×])/g, '$1\u00a0');
  const ltr = s => (I18N.info(state.lang).dir === 'rtl' && s ? '\u2066' + tie(s) + '\u2069' : tie(s));   // a whole formula, kept left to right inside Arabic
  function toast(msg) {
    dom.toast.textContent = msg; dom.toast.classList.add('show');
    clearTimeout(toast.timer); toast.timer = setTimeout(() => dom.toast.classList.remove('show'), 3400);
  }
  function el(tag, props, ...kids) { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k != null)); return e; }
  const sig = (x, n = 3) => String(Number(Number(x).toPrecision(n)));
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const minus = s => String(s).replace('-', '−');
  const show = (e, on) => e.classList.toggle('hidden', !on);

  // ---------- what is allowed now ----------
  const exam = () => state.mode === 'exam';
  const prac = () => P[state.exam.id];
  const open = () => !exam() || state.exam.step === 2;                             // the bench can be used
  const kind = () => state.set.kind;
  const graphless = () => (exam() ? prac().line === 'none' : !FREE[kind()]);       // no graph on this bench
  const side = s => (s.swap ? 2 : 1);                                              // a part that was tried both ways round has done: 3
  function change(f) { f(state.set); state.set.time = 0; renderControls(); renderExplore(); drawPlot(); wake(); }

  // ---------- painting ----------
  let scene = D.TALL, k = 1, dpr = 1, asked = false, last = 0, roomFor = null, needles = [], needlesOf = '';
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
    roomFor = null; wake(); drawPlot();
  }
  function wake() { if (!asked) { asked = true; last = performance.now(); requestAnimationFrame(tick); } }
  const CHARGED = 6;   // seconds after which nothing more happens to a capacitor
  function tick(now) {
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)), s = state.set; last = now;
    const climbs = s.kind === 'parts' && s.part === 'capacitor' && !s.touch && s.time < CHARGED;
    if (climbs) s.time += dt;
    const moving = paint(dt); asked = false;
    if (moving || climbs) { asked = true; requestAnimationFrame(tick); }
  }
  // The needles swing to their new place; returns true while they still move
  function paint(dt) {
    const s = state.set, g = scene, c = ctx, list = K.meters(s), name = state.mode + s.kind + (s.way || '') + s.top;
    if (roomFor !== g) { roomFor = g; D.room(bgCtx, g); }
    if (needlesOf !== name || calm) { needlesOf = name; needles = list.map(m => m.value); }
    let moving = false;
    const seen = list.map((m, i) => {
      if (m.text != null) return m;
      const to = clamp(m.value, m.min - 2 * m.div, m.max + 2 * m.div); needles[i] += (to - needles[i]) * Math.min(1, dt * 11);
      if (Math.abs(to - needles[i]) < m.div * 0.01) needles[i] = to; else moving = true;
      return { ...m, value: needles[i] };
    });
    c.clearRect(0, 0, g.w, g.h); D.scene(c, g, s, seen);
    if (!exam()) updateReadouts();
    return moving;
  }
  const READ = {   // names of the values under the bench: a key of strings.json, or a symbol that needs no translation
    length: ['outCurrent', 'outVoltage', 'outDrop'], cell: ['outCurrent', 'outVoltage', 'outLost'], potent: ['E', 'outWire', 'outBalance'], bridge: ['X', 'R', 'outBalance'], galv: ['outCurrent', 'θ', 'outHalf'], convert: ['outTop', 'outAdd', 'outInside'],
    thermo: ['propTemp', 'outCoil', 'outTherm'], light: ['propFar', 'outLight', 'outLdr'], parts: ['outCurrent', 'outVoltage', 'V ÷ I'], house: ['outCurrent', 'outPower', 'outLamp'], fix: ['outCurrent', 'outVoltage', 'V ÷ I']
  };
  const word = q => (/^(out|prop)/.test(q) ? t(q) : q);
  function updateReadouts() {
    const s = state.set, u = (x, n, unit) => minus(x.toFixed(n)) + ' ' + unit, mA = x => (Math.abs(x) < 0.01 ? u(x * 1000, 2, 'mA') : u(x, 2, 'A'));
    const v = {
      length: () => { const c = K.wire(s); return [u(c.amps, 3, 'A'), u(c.volts, 2, 'V'), s.at ? u(1000 * c.volts / s.at, 1, 'mV/cm') : '–']; }, cell: () => { const c = K.cell(s); return [u(c.amps, 2, 'A'), u(c.volts, 2, 'V'), u(K.cellOf(s).emf - c.volts, 2, 'V')]; },
      potent: () => [u(K.testedEmf(s), 2, 'V'), u(K.wireVolts(s), 2, 'V'), u(K.potentAt(s), 1, 'cm')], bridge: () => [u(K.joined(s), 2, 'Ω'), s.box + ' Ω', u(K.bridgeAt(s), 1, 'cm')],
      galv: () => { const d = K.galv(s); return [u(d * s.k, 0, 'µA'), d.toFixed(1), u(K.halfShunt(s), 0, 'Ω')]; }, convert: () => { const a = s.way === 'amps'; return [s.top + (a ? ' mA' : ' V'), a ? u(K.shuntFor(s, s.top / 1000), 2, 'Ω') : u(s.add, 0, 'Ω'), u(K.convert(s).div * s.k, 0, 'µA')]; },
      thermo: () => [s.bath + ' °C', u(K.coil(s), 1, 'Ω'), K.meters(s)[s.mask ? 0 : 1].text + ' kΩ'], light: () => [s.d + ' cm', sig(K.lux(s)) + ' lx', K.meters(s)[0].text + ' kΩ'],
      parts: () => { const p = K.probe(s), i = s.test === 'diode' ? '1 mA' : '0.1 mA'; return p.ol ? ['0', '2 V', 'OL'] : [i, u(p.volts, 2, 'V'), sig(p.ohms) + ' Ω']; }, house: () => { const h = K.house(s); return [u(h.amps, 2, 'A'), u(h.watts, 0, 'W'), h.lamp.map(x => Math.round(x)).join(' · ') + ' V']; },
      fix: () => { const c = K.fix(s); return [mA(c.amps), u(c.volts, 2, 'V'), sig(Math.abs(c.volts / c.amps)) + ' Ω']; }
    }[s.kind]();
    dom.readouts.querySelectorAll('output').forEach((o, n) => { const q = tie(v[n]); if (o.textContent !== q) o.textContent = q; });
  }

  // ---------- controls under the bench ----------
  const seg = (list, now, f, cls = 'two') => el('div', { className: 'segmented ' + cls }, ...list.map(([v, name]) => { const b = el('button', { className: 'seg-btn' + (v === now ? ' active' : ''), textContent: name, onclick: () => f(v) }); b.setAttribute('aria-pressed', v === now); return b; }));
  const label = (id, v) => ({ length: [v, 'cm'], cell: [v, 'Ω'], potent: [v, 'Ω'], galv: [v, 'kΩ'], thermo: [v, '°C'], light: [v, 'cm'], parts: [v, ''], convert: [E.PUSH.indexOf(v) + 1, ''], bridge: { one: ['R₁', ''], two: ['R₂', ''] }[v] || ['R₁ R₂', t('join.' + v)] }[id]);
  const choice = (big, small, on, f) => { const x = el('button', { className: 'bob-btn' + (on ? ' active' : ''), onclick: f }, el('b', { className: 'num', textContent: big }), small); x.setAttribute('aria-pressed', on); return x; };
  // A slider with a button at each end for the smallest step
  function slider(id, key, lo, hi, step, now, f) {
    const range = el('input', { type: 'range', id, min: lo, max: hi, step, value: now }), out = el('output', { className: 'num slide-val' }), set = v => { v = Number(clamp(v, lo, hi).toFixed(1)); range.value = v; out.textContent = id === 'at' ? '' : tie(v + ' Ω'); f(v); wake(); };
    range.setAttribute('aria-label', t(key)); range.oninput = () => set(Number(range.value)); out.textContent = id === 'at' ? '' : tie(now + ' Ω');
    const nudge = (s, d) => { const b = el('button', { className: 'btn btn-small', textContent: s, onclick: () => set(Number(range.value) + d) }); b.setAttribute('aria-label', t(key) + ' ' + s); return b; };
    return el('div', {}, el('span', { className: 'flow-label', textContent: t(key) + ' ' }, out), el('div', { className: 'slide' }, nudge('−', -step), range, nudge('+', step)));
  }
  const slides = s => s.kind === 'potent' || s.kind === 'bridge' || (s.kind === 'length' && !exam());   // the contact is moved by hand
  function renderControls() {
    const s = state.set, live = dom.live, id = exam() && state.exam.id; live.textContent = '';
    const row = (key, list) => live.append(el('div', {}, el('span', { className: 'flow-label', textContent: t(key) }), el('div', { className: 'bobs' }, ...list)));
    if (open()) {
      if (id) row('do.' + id, prac().list.map(v => { const [big, small] = label(id, v); return choice(big, small, s[prac().field] === v, () => change(q => { if (id === 'parts') E.choose(q, state.exam.h, v); else q[prac().field] = v; if (id === 'galv') q.shunt = false; })); }));
      if (s.kind === 'potent') live.append(seg([['one', 'E₁'], ['two', 'E₂']], s.which, v => change(q => { q.which = v; })));
      if (id === 'bridge') row('propBox', E.BOXES.map(v => choice(v, 'Ω', s.box === v, () => change(q => { q.box = v; }))));
      if (slides(s)) live.append(slider('at', 'propAt', 0, 100, 0.1, s.at, v => { s.at = v; }));
      if (s.kind === 'galv') { live.append(seg([[false, t('shunt.off')], [true, t('shunt.on')]], s.shunt, v => change(q => { q.shunt = v; }))); if (s.shunt) live.append(slider('shunt', 'propShunt', 20, 150, 1, s.S, v => { s.S = v; })); }
      if (s.kind === 'parts') live.append(seg([['ohm', 'Ω'], ['diode', t('test.diode')]], s.test, v => change(q => { q.test = v; })), el('button', { className: 'btn', id: 'btnSwap', textContent: t('btnSwap'), onclick: () => change(q => { q.swap = !q.swap; q.dir = -q.dir; q.done |= side(q); }) }));
      if (s.kind === 'house') {
        const lamp = i => { const b = choice(i + 1, t(s.lamps[i] ? 'on' : 'off'), !!s.lamps[i], () => change(q => { q.lamps[i] = q.lamps[i] ? 0 : 1; overload(); })); return b; }; row('propLamps', [0, 1, 2].map(lamp));
        live.append(el('div', { className: 'btn-row' }, el('button', { className: 'btn', id: 'btnKettle', textContent: t(s.kettle ? 'btnUnplug' : 'btnPlug'), onclick: () => change(q => { q.kettle = !q.kettle; overload(); }) }), s.blown ? el('button', { className: 'btn btn-primary', id: 'btnFuse', textContent: t('btnFuse'), onclick: () => change(q => { q.blown = false; overload(); }) }) : null));
      }
    }
    show(dom.hint, open()); dom.hint.textContent = t('hint.' + s.kind); show(dom.real, open()); dom.real.textContent = t('real.' + s.kind);
    show(dom.entry, exam() && state.exam.step === 2); show(dom.readouts, !exam()); show(dom.btnRecord, !exam() && !graphless());
  }
  function overload() { const s = state.set; if (!s.blown && K.blows(s)) { s.blown = true; toast(t('toastFuse')); } }

  // ---------- tables shared by both modes ----------
  const TABLE = {   // what each row is about; the names of the readings, long and short; the worked-out columns
    length: { about: 'L (cm)', read: ['colVolt'], short: ['V (V)'], more: [], work: () => [] },
    cell: { about: 'R (Ω)', read: ['colAmp', 'colVolt'], short: ['I (A)', 'V (V)'], more: [], work: () => [] },
    potent: { about: 'Rh (Ω)', read: ['colOne', 'colTwo'], short: ['l₁ (cm)', 'l₂ (cm)'], more: ['l₂ ÷ l₁'], work: o => [(o.r[1] / o.r[0]).toFixed(3)] },
    bridge: { about: 'colJoin', name: o => ({ one: 'R₁', two: 'R₂' }[o.x] || t('join.' + o.x)), read: ['colBalance'], short: ['l (cm)'], more: ['R (Ω)', 'X (Ω)'], work: o => [String(o.box), E.byBridge(o).toFixed(2)] },
    galv: { about: 'R (kΩ)', read: ['colTheta', 'colShunt'], short: ['θ', 'S (Ω)'], more: ['G (Ω)', '1/θ'], work: o => [E.byHalf(o).toFixed(1), (1 / o.r[0]).toFixed(4)] },
    convert: { about: 'colKnob', name: o => E.PUSH.indexOf(o.x) + 1, read: ['colTheta', 'colVolt'], short: ['θ', 'V (V)'], more: [], work: () => [] },
    thermo: { about: 't (°C)', read: ['colCoil', 'colTherm'], short: ['colCoilShort', 'colThermShort'], more: ['R (Ω)'], work: (o, q) => [q.y.toFixed(1)] },
    light: { about: 'd (cm)', read: ['colLdr'], short: ['R (kΩ)'], more: ['log d', 'log R'], work: (o, q) => [q.x.toFixed(2), minus(q.y.toFixed(2))] },
    parts: { about: 'colPart', read: ['colSaw'], short: ['colSaw'], more: [], work: () => [] }
  };
  const named = x => (/^col/.test(x) ? t(x) : ltr(x));
  function table(id) {
    const T = TABLE[id], p = P[id];
    return { read: T.read.map(x => t(x)), heads: [T.about, ...T.short, ...T.more].map(named), row: o => [String(T.name ? T.name(o) : o.x), ...(id === 'parts' ? [t('saw.' + o.r[0])] : o.r.map(String)), ...T.work(o, p.point && p.point(o, state.exam.h, state.exam.rows))] };
  }
  const cells = list => { const tr = el('tr'); list.forEach(c => tr.append(el('td', { className: /^[\d.–−]/.test(c) ? 'num' : '', textContent: c }))); return tr; };
  function message(text, span) { const td = el('td', { colSpan: span, textContent: text }); td.style.textAlign = 'center'; td.style.color = 'var(--muted)'; return el('tr', {}, td); }
  function fillTable(head, body, heads, rows, newestFirst) {
    head.textContent = ''; body.textContent = '';
    head.append(el('tr', {}, ...['#', ...heads].map(h => el('th', { textContent: h }))));
    if (!rows.length) { body.append(message(t('noReadings'), heads.length + 1)); return; }
    rows.forEach((r, i) => body[newestFirst ? 'prepend' : 'append'](cells([i + 1, ...r])));
  }

  // ---------- explore panel ----------
  // The graph of free work: what goes along, what goes up, the names of both, and the size of the paper
  const FREE = {
    length: { x: s => s.at, y: s => K.wire(s).volts, names: ['L (cm)', 'V (V)'], size: [100, 3] }, cell: { x: s => K.cell(s).amps, y: s => K.cell(s).volts, names: ['I (A)', 'V (V)'], size: [1, 3.2] },
    potent: { x: s => s.at, y: s => clamp(K.potent(s), -30, 30), names: ['l (cm)', 'θ'], size: [100, 30], low: -30 }, bridge: { x: s => s.at, y: s => clamp(K.bridge(s), -30, 30), names: ['l (cm)', 'θ'], size: [100, 30], low: -30 },
    galv: { x: s => s.high, y: s => K.galv(s), names: ['R (kΩ)', 'θ'], size: [9, 35] }, convert: { x: s => K.convert(s).div, y: s => K.convert(s).real / (s.way === 'amps' ? 0.001 : 1), names: ['θ', 'V (V), I (mA)'], size: [32, 3] },
    thermo: { x: s => s.bath, y: s => K.thermistor(s.bath), names: ['t (°C)', 'R (kΩ)'], size: [100, 35] }, light: { x: s => s.d, y: s => K.ldr(s), names: ['d (cm)', 'R (kΩ)'], size: [70, 40] }
  };
  function renderExplore() {
    const s = state.exploreSet;
    dom.partProps.textContent = '';
    if (!s) return;
    const choose = (id, key, list, now, f) => {
      const q = el('select', { className: 'input-ctrl', id });
      list.forEach(([v, name]) => q.append(new Option(/^[\d.]/.test(name) ? ltr(name) : name, v))); q.value = now; q.onchange = () => f(q.value);
      dom.partProps.append(el('div', { className: 'field', id: id + 'Box' }, el('label', { className: 'field-label', htmlFor: id, textContent: t(key) }), q));
    };
    const words = (id, key, pre, list, field) => choose(id, key, list.map(v => [v, t(pre + v)]), s[field], v => change(q => { q[field] = v; })), numbers = (id, key, list, unit, field) => choose(id, key, list.map(v => [v, v + ' ' + unit]), s[field], v => change(q => { q[field] = Number(v); }));
    words('selKind', 'propKind', 'kind.', Object.keys(READ), 'kind');
    if (s.kind === 'length') { words('selWire', 'propWire', 'wire.', Object.keys(K.WIRES), 'wire'); numbers('selRheo', 'propRheo', [2, 4, 9], 'Ω', 'rheo'); }
    if (s.kind === 'cell') { words('selCell', 'propCell', 'cell.', Object.keys(K.CELLS), 'cell'); choose('selLoad', 'propLoad', [0, 3, 5, 10, 20].map(v => [v, v ? v + ' Ω' : t('nothing')]), s.load, v => change(q => { q.load = Number(v); })); }
    if (s.kind === 'potent') { words('selOther', 'propOther', 'other.', Object.keys(K.TESTED), 'other'); numbers('selRheo', 'propRheo', E.RHEO, 'Ω', 'rheo'); }
    if (s.kind === 'bridge') { choose('selJoin', 'propJoin', K.JOIN.map(v => [v, { one: 'R₁', two: 'R₂' }[v] || 'R₁, R₂: ' + t('join.' + v)]), s.join, v => change(q => { q.join = v; })); numbers('selBox', 'propBox', E.BOXES, 'Ω', 'box'); }
    if (s.kind === 'galv') numbers('selHigh', 'propHigh', E.HIGH, 'kΩ', 'high');
    if (s.kind === 'convert') { const a = s.way === 'amps', refit = q => { if (q.way === 'volts') q.add = K.seriesFor(q); }; choose('selWay', 'propWay', ['volts', 'amps'].map(v => [v, t('way.' + v)]), s.way, v => change(q => { q.way = v; q.top = v === 'amps' ? 30 : 3; refit(q); })); choose('selTop', 'outTop', (a ? [30, 60, 150] : [1.5, 3, 6, 15]).map(v => [v, v + (a ? ' mA' : ' V')]), s.top, v => change(q => { q.top = Number(v); refit(q); })); choose('selPush', 'colKnob', E.PUSH.map((v, i) => [v, String(i + 1)]), s.push, v => change(q => { q.push = Number(v); })); }
    if (s.kind === 'thermo') numbers('selBath', 'propTemp', [0, ...E.BATHS, 95], '°C', 'bath');
    if (s.kind === 'light') { words('selLamp', 'propLamp', 'lamp.', Object.keys(K.LAMPS), 'lamp'); numbers('selFar', 'propFar', E.FAR, 'cm', 'd'); }
    if (s.kind === 'parts') choose('selPart', 'propPart', E.KINDS.map(v => [v, t('part.' + v)]), s.part, v => change(q => { q.part = v; q.done = side(q); }));
    if (s.kind === 'house') choose('selWiring', 'propWiring', ['parallel', 'series'].map(v => [v, t('join.' + v)]), s.wiring, v => change(q => { q.wiring = v; }));
    if (s.kind === 'fix') { const where = (id, key, field) => choose(id, key, ['row', 'side'].map(v => [v, t('at.' + v)]), s[field], v => change(q => { q[field] = v; })); where('selVolt', 'propVolt', 'volt'); where('selAmp', 'propAmp', 'amp'); choose('selTurn', 'propTurn', [['', t('turn.no')], ['1', t('turn.yes')]], s.turned ? '1' : '', v => change(q => { q.turned = !!v; })); }
    dom.readouts.replaceChildren(...READ[s.kind].map(q => el('div', {}, el('span', { textContent: word(q) }), el('output', {})))); if (!exam()) updateReadouts();
    const F = FREE[s.kind]; show(dom.panelLedger, !exam() && !!F); show(dom.panelPlot, !graphless());
    if (F) fillTable(dom.ledgerHead, dom.ledgerBody, F.names.map(ltr), state.ledger.filter(q => q.kind === s.kind).map(q => [sig(q.x), minus(q.y.toFixed(2))]), true);
  }
  function record() { const s = state.set, F = FREE[s.kind]; state.ledger.push({ kind: s.kind, x: F.x(s), y: F.y(s) }); renderExplore(); drawPlot(); toast(t('toastRecorded')); }

  // ---------- Practical Mode ----------
  function newExam(id, given) {
    const h = given || P[id].make(Math.random), p = P[id];
    state.exam = { id, run: Math.random(), h, step: 0, maxStep: 0, pred: null, checked: null, helped: false, passed: false, finished: false, rows: [], line: null, answers: {}, result: null };
    state.set = Object.assign(p.setup(h), p.first ? p.first(h) : null);
    [dom.in0, dom.in1, dom.inCheck, dom.inGuess].forEach(e => { e.value = ''; }); dom.selObs.value = '';
    document.querySelectorAll('input[name=pred]').forEach(r => { r.checked = false; });
  }
  const enough = () => !E.missing(state.exam.id, state.exam.rows), plain = () => prac().line === 'none';
  // The furthest step open now. Taking readings back out closes the graph and the marking again.
  function setLimit() { const e = state.exam; e.maxStep = e.finished && enough() ? 4 : e.passed ? 2 : 1; }
  const toTop = () => { if (window.innerWidth <= 1020) window.scrollTo(0, 0); };
  function goStep(n) {
    const e = state.exam;
    if (n > e.maxStep || (n === 3 && plain())) return;
    e.step = n;
    if (n >= 3 && !e.line && !plain()) e.line = startLine();
    everything(); toTop();
  }
  function lock() {
    const e = state.exam, r = document.querySelector('input[name=pred]:checked'), g = parseFloat(dom.inGuess.value);
    if (!r || !(g > 0)) { toast(t('toastPredict')); return; }
    e.pred = { pick: Number(r.value), guess: g };
    e.maxStep = 1; goStep(1);
  }
  function checkSetup() {
    const e = state.exam, v = parseFloat(dom.inCheck.value); e.checked = E.check(e.id, e.h, v) || 'ok';
    renderCheck(); if (e.checked !== 'ok') return;
    if (e.id === 'convert') e.h.add = v;                                            // the student's own resistance goes on the bench
    if (!e.passed) state.set = prac().setup(e.h);
    e.passed = true; setLimit(); goStep(2); toast(t('toastReady'));
  }
  function renderCheck() { const c = state.exam.checked; dom.checkMsg.textContent = c && c !== 'ok' ? t(c) : ''; }
  function helpSetup() {
    const e = state.exam, v = prac().setting(e.h);
    dom.inCheck.value = String(Number(v.toFixed(e.id === 'convert' ? 0 : ['length', 'cell'].includes(e.id) ? 2 : 1)));
    e.helped = true; e.checked = null; renderCheck(); toast(t('toastAuto'));
  }
  function logRow() {
    const e = state.exam, s = state.set, p = prac(), x = s[p.field], two = TABLE[e.id].read.length > 1, v = parseFloat(dom.in0.value), w = parseFloat(dom.in1.value), saw = dom.selObs.value;
    if (!p.list.includes(x)) { toast(t('toastChoose')); return; }
    if (e.id === 'parts' ? s.done !== 3 : false) { toast(t('toastSwap')); return; }
    if (e.id === 'parts' ? !saw : !(v > 0) || (two && !(w > 0))) { toast(t('toastNeed')); return; }
    if (e.id === 'thermo' && v <= e.h.lead) { toast(t('toastNeed')); return; }
    if (e.rows.some(o => o.x === x)) { toast(t('toastSame')); return; }
    if ((e.id === 'bridge' && v >= 100) || (e.id === 'galv' && w >= x * 1000)) { toast(t('toastNeed')); return; }
    e.rows.push({ x, box: s.box, r: e.id === 'parts' ? [saw] : two ? [v, w] : [v], truth: p.truth(s) });
    e.line = null; e.result = null; setLimit(); dom.in0.value = dom.in1.value = dom.selObs.value = '';
    everything(); toast(t('toastRow', { n: e.rows.length }));
  }
  function undo() { const e = state.exam; e.rows.pop(); e.line = null; e.result = null; setLimit(); everything(); }
  function toPlot() {
    const no = E.missing(state.exam.id, state.exam.rows);
    if (no) { toast(t(no)); return; }
    state.exam.finished = true; setLimit(); goStep(plain() ? 4 : 3);
  }

  // ---------- graph ----------
  const points = () => E.points(state.exam.id, state.exam.rows, state.exam.h);
  function graph() {
    if (exam()) return { pts: points(), a: prac().range(state.exam.rows, state.exam.h) };
    const F = FREE[kind()], pts = state.ledger.filter(q => q.kind === kind());
    return { pts, a: { x0: 0, x: Math.max(F.size[0], ...pts.map(q => q.x * 1.1)), y0: F.low || 0, y: Math.max(F.size[1], ...pts.map(q => q.y * 1.1)), xl: F.names[0], yl: F.names[1] } };
  }
  function startLine() {
    const a = graph().a, at = (x, y) => ({ x: a.x0 + (a.x - a.x0) * x, y: a.y0 + (a.y - a.y0) * y });
    return { axis: [at(0, 0.5), at(0.7, 0.5)], free: [at(0.2, 0.5), at(0.8, 0.5)] }[prac().line] || [{ x: 0, y: 0 }, at(0.6, 0.6)];
  }
  function plotBox(a) {
    const W = dom.plotCanvas.clientWidth, H = dom.plotCanvas.clientHeight, pad = { l: 52, r: 14, t: 12, b: 46 }, w = W - pad.l - pad.r, h = H - pad.t - pad.b;
    return { a, W, H, pad, w, h, X: v => pad.l + (v - a.x0) / (a.x - a.x0) * w, Y: v => pad.t + h - (v - a.y0) / (a.y - a.y0) * h, toX: q => a.x0 + (q - pad.l) / w * (a.x - a.x0), toY: q => a.y0 + (pad.t + h - q) / h * (a.y - a.y0) };
  }
  function pitch(range) { const p = Math.pow(10, Math.floor(Math.log10(range / 4))); return [1, 2, 5, 10].map(m => m * p).find(v => range / v <= 7); }
  const TEAL = '#0d5c6b', PINK = '#c4126a';
  function drawPlot() {
    const c = plotCtx, W = dom.plotCanvas.clientWidth, H = dom.plotCanvas.clientHeight;
    if (!W || !state.set || graphless()) return;
    const cw = Math.round(W * dpr), ch = Math.round(H * dpr);
    if (dom.plotCanvas.width !== cw || dom.plotCanvas.height !== ch) { dom.plotCanvas.width = cw; dom.plotCanvas.height = ch; }
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
    const { pts, a } = graph(), b = plotBox(a), { pad } = b, right = pad.l + b.w, foot = pad.t + b.h;
    c.fillStyle = '#fbfefd'; c.fillRect(pad.l, pad.t, b.w, b.h);
    const sx = pitch(a.x - a.x0), sy = pitch(a.y - a.y0), each = (lo, hi, s, f) => { for (let q = Math.ceil(lo / s - 1e-6); q * s <= hi + s * 1e-6; q++) f(Number((q * s).toPrecision(8))); };
    const grid = (dx, dy, color) => { c.strokeStyle = color; c.lineWidth = 1; c.beginPath(); each(a.x0, a.x, dx, v => { const x = Math.round(b.X(v)) + 0.5; c.moveTo(x, pad.t); c.lineTo(x, foot); }); each(a.y0, a.y, dy, v => { const y = Math.round(b.Y(v)) + 0.5; c.moveTo(pad.l, y); c.lineTo(right, y); }); c.stroke(); };
    grid(sx / 5, sy / 5, 'rgba(13,92,107,.09)');
    grid(sx, sy, 'rgba(13,92,107,.26)');
    each(a.x0, a.x, sx, v => D.text(c, minus(sig(v, 6)), b.X(v), foot + 14, 13, '#46606a')); each(a.y0, a.y, sy, v => D.text(c, minus(sig(v)), pad.l - 6, b.Y(v), 13, '#46606a', 'right'));
    D.text(c, a.xl, right, H - 14, 14, '#10282f', 'right');
    c.save(); c.translate(11, pad.t + b.h / 2); c.rotate(-Math.PI / 2); D.text(c, a.yl, 0, 0, 14, '#10282f'); c.restore();
    D.line(c, [[pad.l, pad.t], [pad.l, foot], [right, foot]], '#10282f', 1.6);
    if (a.y0 < 0) { c.setLineDash([4, 4]); D.line(c, [[pad.l, b.Y(0)], [right, b.Y(0)]], '#46606a', 1.2); c.setLineDash([]); }
    c.save(); c.beginPath(); c.rect(pad.l - 9, pad.t - 9, b.w + 18, b.h + 18); c.clip();
    pts.forEach(q => { D.disc(c, b.X(q.x), b.Y(q.y), 5.6, '#fff'); D.disc(c, b.X(q.x), b.Y(q.y), 4.2, TEAL); });
    if (!exam()) dom.plotLegend.textContent = t('plot.free.' + kind());
    else {
      const e = state.exam, L = e.step >= 3 && e.line; dom.plotLegend.textContent = '';
      if (L) {
        const { m, c: o } = lineOf(L);
        D.line(c, [[pad.l, b.Y(o + m * a.x0)], [right, b.Y(o + m * a.x)]], PINK, 2);
        if (e.step === 3) L.forEach((q, n) => { if (fixed(n)) return; D.disc(c, b.X(q.x), b.Y(q.y), 12, 'rgba(196,18,106,.2)'); c.lineWidth = n === lineEnd ? 4 : 2.6; c.strokeStyle = PINK; c.beginPath(); c.arc(b.X(q.x), b.Y(q.y), 7.5, 0, 7); c.stroke(); });
      }
    }
    c.restore();
  }
  let lineEnd = 1, lineDrag = false;
  const activeLine = () => exam() && state.exam.step === 3 && state.exam.line;
  const fixed = n => n === 0 && !prac().line;                                      // this line leaves from zero
  function moveLine(x, y) {
    const L = activeLine(), a = graph().a, q = L[lineEnd], o = L[1 - lineEnd];
    if (lineEnd || prac().line === 'free') { const nx = clamp(x, a.x0, a.x); if (Math.abs(nx - o.x) < (a.x - a.x0) * 0.05) return; q.x = nx; }
    q.y = clamp(y, a.y0, a.y);
    renderLineInfo(); drawPlot();
  }
  function bindPlot() {
    const at = ev => { const r = dom.plotCanvas.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
    dom.plotCanvas.addEventListener('pointerdown', ev => {
      const L = activeLine(); if (!L) return;
      const [x, y] = at(ev), b = plotBox(graph().a), d = L.map((q, n) => (fixed(n) ? 1e9 : Math.hypot(b.X(q.x) - x, b.Y(q.y) - y)));
      if (Math.min(...d) > 60) return;
      lineEnd = d[0] <= d[1] ? 0 : 1; lineDrag = true;
      dom.plotCanvas.setPointerCapture(ev.pointerId); drawPlot();
    });
    dom.plotCanvas.addEventListener('pointermove', ev => { if (!lineDrag) return; const [x, y] = at(ev), b = plotBox(graph().a); moveLine(b.toX(x), b.toY(y)); });
    ['pointerup', 'pointercancel'].forEach(n => dom.plotCanvas.addEventListener(n, () => { lineDrag = false; }));
    dom.plotCanvas.addEventListener('keydown', ev => {
      const L = activeLine(); if (!L) return;
      if (fixed(lineEnd)) lineEnd = 1;
      const a = graph().a, q = L[lineEnd], s = ev.shiftKey ? 0.05 : 0.005, d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[ev.key];
      if (d) { ev.preventDefault(); moveLine(q.x + d[0] * s * (a.x - a.x0), q.y + d[1] * s * (a.y - a.y0)); }
      else if ((ev.key === 'Enter' || ev.key === ' ') && !fixed(0)) { ev.preventDefault(); lineEnd = 1 - lineEnd; drawPlot(); }
    });
  }
  function lineOf(L) { const m = (L[1].y - L[0].y) / (L[1].x - L[0].x); return { m, c: L[0].y - m * L[0].x }; }
  function renderLineInfo() {
    const L = state.exam.line, [p, q] = { length: [1, 2], cell: [2, 2], potent: [1, 1], bridge: [2, 2], galv: [2, 4], convert: [1, 2], thermo: [0, 1], light: [2, 2] }[state.exam.id] || [1, 1], pair = w => ltr('(' + minus(w.x.toFixed(p)) + ',\u00a0' + minus(w.y.toFixed(q)) + ')');
    dom.lineInfo.textContent = L ? t('linePoints', { a: pair(L[0]), b: pair(L[1]) }) : '';
  }

  // ---------- render Practical Mode ----------
  function renderExam() {
    const e = state.exam;
    if (!e) return;
    const p = prac(), T = table(e.id), saw = e.id === 'parts', obs = dom.selObs.value;
    document.body.dataset.step = e.step;
    dom.examTitle.textContent = t('p.' + e.id);
    dom.stepper.querySelectorAll('.step').forEach(b => {
      const i = Number(b.dataset.step); show(b, i !== 3 || !plain()); if (i === 4) b.firstElementChild.textContent = plain() ? 4 : 5;
      b.classList.toggle('active', i === e.step); b.classList.toggle('done', i < e.maxStep && i !== e.step); b.disabled = i > e.maxStep;
      if (i === e.step) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
    dom.stepper.style.gridTemplateColumns = plain() ? 'repeat(4, minmax(0, 1fr))' : '';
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
    dom.schematic.innerHTML = D.drawing(e.id);
    dom.cfgText.textContent = t('cfg.' + e.id, vars()); dom.btnAuto.textContent = t('btnReadIt');
    dom.labCheck.textContent = t('lbl.' + e.id); dom.inCheck.disabled = e.passed;
    renderCheck();

    // 3 Measure
    dom.measText.textContent = t('meas.' + e.id, vars());
    fillTable(dom.examHead, dom.examBody, T.heads, e.rows.map(T.row));
    dom.lab0.textContent = dom.labObs.textContent = T.read[0]; dom.lab1.textContent = T.read[1] || ''; show(dom.box0, !saw); show(dom.boxObs, saw); show(dom.box1, !!T.read[1]); dom.entry.classList.toggle('one', !T.read[1]);
    dom.selObs.replaceChildren(new Option('–', ''), ...Object.values(E.SIGN).map(v => new Option(t('saw.' + v), v))); dom.selObs.value = obs;
    dom.btnUndo.disabled = !e.rows.length;
    const left = p.need - e.rows.length, ok = left <= 0;
    dom.needNote.textContent = ok ? t('needDone') : p.need === p.list.length ? t('toastAll') : t('needMore', { n: left });
    dom.needNote.className = 'note' + (ok ? ' ok' : '');

    // 4 Plot, 5 Calculate
    if (!plain()) { dom.plotText.textContent = t('plot.' + e.id); renderLineInfo(); } else dom.lineInfo.textContent = '';
    dom.plotCanvas.tabIndex = e.step === 3 ? 0 : -1;
    dom.calcText.textContent = t('calc.' + e.id, vars());
    dom.answers.textContent = '';
    if (saw) E.TUBES.forEach(b => {
      const id = 'ans-' + b, q = el('select', { className: 'input-ctrl', id }, new Option('–', ''), ...E.KINDS.map(v => new Option(t('part.' + v), v))); q.value = e.answers[b] || ''; q.onchange = () => { e.answers[b] = q.value; };
      dom.answers.append(el('div', { className: 'field' }, el('label', { className: 'field-label', htmlFor: id, textContent: t('colPart') + ' ' + b }), q));
    });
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
  function vars() {
    const { id, h, line } = state.exam;
    return {
      length: () => ({ i: ltr(h.amps.toFixed(2) + ' A') }), convert: () => ({ g: ltr(h.G + ' Ω'), k: ltr(h.k + ' µA'), i: ltr((K.full(h) * 1000).toFixed(2) + ' mA'), top: ltr(h.top + ' V'), amps: ltr(h.amps + ' mA') }),
      thermo: () => ({ v: ltr(E.cupShows(h) + ' kΩ'), z: ltr(h.lead + ' Ω') }), light: () => ({ v: ltr(h.ask + ' cm') }), bridge: () => ({ m: line ? ltr(lineOf(line).m.toFixed(2)) : '' })
    }[id]?.() || {};
  }
  function submit() {
    const e = state.exam, list = prac().answers(e.h);
    if (list.some(a => !(parseFloat(e.answers[a.id]) > 0)) || (plain() && E.TUBES.some(b => !e.answers[b]))) { toast(t('toastAnswers')); return; }
    e.result = {}; list.forEach(a => { e.result[a.id] = parseFloat(e.answers[a.id]); }); if (plain()) E.TUBES.forEach(b => { e.result[b] = e.answers[b]; });
    renderExam();
  }
  const withUnit = (x, a) => tie(minus(x.toFixed(a.digits)) + (a.unit ? ' ' + a.unit : ''));
  const UNITS = { length: [['V', 2]], cell: [['A', 2], ['V', 2]], potent: [['cm', 1], ['cm', 1]], bridge: [['cm', 1]], galv: [['', 1], ['Ω', 0]], convert: [['', 1], ['V', 2]], thermo: [['Ω', 1], ['kΩ', 2]], light: [['kΩ', 2]] };   // of the readings, and their decimals
  function analyse() {
    const e = state.exam, p = prac(), N = [], line = e.line && lineOf(e.line), best = line && E.bestLine(e.id, points());
    const rows = p.answers(e.h).map(a => ({ a, got: e.result[a.id], err: (e.result[a.id] / a.value - 1) * 100 }));
    e.rows.forEach((o, i) => o.r.forEach((v, n) => {
      const is = o.truth[n]; if (plain()) { if (v !== E.SIGN[is]) N.push(t('fbSaw', { r: o.x, a: '“' + t('saw.' + E.SIGN[is]) + '”' })); return; }
      const [unit, d] = UNITS[e.id][n]; if (Math.abs(v - is) > (p.read[n] || 0.025 * is)) N.push(t('fbWrote', { r: i + 1, a: ltr((is.toFixed(d) + ' ' + unit).trim()), b: String(v) }));
    }));
    rows.forEach(({ a, got }) => {
      const own = a.from(line, e.h, e.rows), top = a.table ? null : a.from(best, e.h, e.rows), q = t('ans.' + a.id, vars());
      if (own > 0 && top > 0) N.push(t('fbLine', { q, a: ltr(withUnit(own, a)), b: ltr(withUnit(top, a)) }));
      if (own > 0 && Math.abs(got / own - 1) > 0.03) N.push(t(a.table ? 'fbTable' : 'fbMath', { q, m: ltr(withUnit(own, a)) }));
    });
    N.push(t('fact.' + e.id, vars())); N.push(t(e.pred.pick === p.right ? 'fbPredYes' : 'fbPredNo', { a: '“' + t('q.' + e.id + '.' + p.right) + '”' }));
    const guess = p.guess(e.h), said = x => ltr((x + ' ' + p.unit).trim());
    N.push(Math.abs(e.pred.guess / guess - 1) <= 0.02 ? t('fbPredYes', { a: said(sig(guess, 3)) }) : t('fbGuess', { a: said(sig(e.pred.guess, 4)), b: said(sig(guess, 3)) }));
    if (e.helped) N.push(t('fbHelped'));
    const names = plain() ? E.TUBES.map((b, i) => ({ b, got: e.result[b], is: e.h.order[i] })) : [];
    return { rows, names, wrong: names.filter(n => n.got !== n.is).length, notes: N };
  }
  function renderFeedback() {
    const r = analyse(), box = dom.examFeedback, worst = Math.max(...r.rows.map(x => Math.abs(x.err))), [good, fair] = prac().tol, pass = worst <= good && !r.wrong;
    box.className = 'feedback-box ' + (pass ? 'pass' : worst <= fair && !r.wrong ? 'warn' : 'fail');
    box.textContent = '';
    const grid = (name, list) => box.append(el('div', { className: 'which', textContent: name }), el('div', { className: 'feedback-grid' }, ...list.map(([n, v]) => el('div', {}, el('div', { textContent: n }), el('strong', { className: 'num', textContent: v })))));
    r.names.forEach(n => grid(t('colPart') + ' ' + n.b, [[t('fbTrue'), t('part.' + n.is)], [t('fbCalc'), t('part.' + n.got)], ['', n.got === n.is ? '✓' : '✗']]));
    r.rows.forEach(({ a, got, err }) => grid(t('ans.' + a.id, vars()), [[t('fbTrue'), withUnit(a.value, a)], [t('fbCalc'), withUnit(got, a)], [t('fbErr'), (err >= 0 ? '+' : '−') + Math.abs(err).toFixed(1) + '%']]));
    if (pass) box.append(el('div', { textContent: t('fbGood', { n: good }) }));
    box.append(el('ul', {}, ...r.notes.map(n => el('li', { textContent: n }))));
  }
  // The finished practical for the printed sheet (shared/sheet.js)
  function sheetData() {
    const e = state.exam, T = table(e.id), r = analyse();
    return {
      id: e.id, title: t('p.' + e.id), aim: t('aim.' + e.id, vars()),
      tables: [{ heads: ['#', ...T.heads], rows: e.rows.map((o, i) => [i + 1, ...T.row(o)]) }],
      graphs: plain() ? [] : [dom.plotCanvas.toDataURL()], calc: [dom.lineInfo.textContent, dom.calcText.textContent].filter(Boolean),
      results: [...r.names.map(n => [[t('colPart') + ' ' + n.b, t('part.' + n.got)], [t('fbTrue'), t('part.' + n.is)], [t('fbErr'), n.got === n.is ? '0%' : '✗']]), ...r.rows.map(({ a, got, err }) => [[t('ans.' + a.id, vars()), ltr(withUnit(got, a))], [t('fbTrue'), ltr(withUnit(a.value, a))], [t('fbErr'), ltr(err.toFixed(1) + '%')]])]
    };
  }
  function labSheet() {
    const d = sheetData(), out = [d.title, d.aim, '', d.tables[0].heads.join('\t'), ...d.tables[0].rows.map(r => r.join('\t')), '', ...d.calc];
    d.results.forEach(r => r.forEach(([n, v]) => out.push(n + ': ' + iso(v))));
    return [...out, '', ...analyse().notes.map(n => '- ' + n)].join('\n');
  }

  // ---------- modes and language ----------
  function setMode(mode, practical) {
    if (state.mode === 'explore') state.exploreSet = state.set; else if (state.exam) state.exam.set = state.set;
    state.mode = mode; document.body.dataset.mode = mode;
    const ex = mode === 'exam';
    [[dom.tabExplore, !ex], [dom.tabExam, ex]].forEach(([b, on]) => { b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); });
    show(dom.panelExam, ex); show(dom.panelParts, !ex);
    if (ex) { if (!state.exam || practical) newExam(practical || 'length'); else state.set = state.exam.set; } else state.set = state.exploreSet;
    everything();
  }
  function everything() { renderExplore(); renderExam(); renderControls(); wake(); drawPlot(); }
  function applyLanguage() { I18N.apply(STR, state.lang); document.title = I18N.plain(STR, state.lang, 'appTitle'); everything(); }

  function bind() {
    dom.langSelect.addEventListener('change', e => { state.lang = e.target.value; I18N.save(state.lang); applyLanguage(); });
    [dom.tabExplore, dom.tabExam].forEach(b => b.addEventListener('click', () => { if (state.mode !== b.dataset.mode) setMode(b.dataset.mode); }));
    dom.btnRecord.addEventListener('click', record);
    dom.btnClear.addEventListener('click', () => { state.ledger = state.ledger.filter(r => r.kind !== state.set.kind); renderExplore(); drawPlot(); });

    dom.selPractical.addEventListener('change', e => { newExam(e.target.value); everything(); });
    dom.btnNew.addEventListener('click', () => { newExam(state.exam.id); everything(); toast(t('toastNew')); });
    dom.stepper.addEventListener('click', e => { const b = e.target.closest('.step'); if (b && !b.disabled) goStep(Number(b.dataset.step)); });
    dom.btnLock.addEventListener('click', lock); dom.btnCheck.addEventListener('click', checkSetup); dom.btnAuto.addEventListener('click', helpSetup);
    dom.btnLog.addEventListener('click', logRow);
    dom.in0.addEventListener('keydown', e => { if (e.key !== 'Enter') return; if (TABLE[state.exam.id].read[1] && !dom.in1.value) dom.in1.focus(); else logRow(); });
    dom.in1.addEventListener('keydown', e => { if (e.key === 'Enter') logRow(); });
    dom.inCheck.addEventListener('keydown', e => { if (e.key === 'Enter') checkSetup(); });
    dom.btnUndo.addEventListener('click', undo); dom.btnToPlot.addEventListener('click', toPlot);
    dom.btnToCalc.addEventListener('click', () => goStep(4)); dom.btnSubmit.addEventListener('click', submit);
    dom.btnCopy.addEventListener('click', () => { try { navigator.clipboard.writeText(labSheet()).then(() => toast(t('toastCopied')), () => toast(t('toastCopyFailed'))); } catch (x) { toast(t('toastCopyFailed')); } });
    // The contact can also be dragged along the wire in the picture.
    let sliding = false;
    const slide = ev => { const r = dom.benchCanvas.getBoundingClientRect(), g = scene, range = document.getElementById('at'); range.value = 100 * ((ev.clientX - r.left) / k - D.X(g, 0)) / (D.X(g, 100) - D.X(g, 0)); range.oninput(); };
    dom.benchCanvas.addEventListener('pointerdown', ev => { const y = (ev.clientY - dom.benchCanvas.getBoundingClientRect().top) / k; if (!open() || !slides(state.set) || y < scene.board - 44 || y > scene.board + 44) return; sliding = true; dom.benchCanvas.setPointerCapture(ev.pointerId); slide(ev); });
    dom.benchCanvas.addEventListener('pointermove', ev => { if (sliding) slide(ev); });
    ['pointerup', 'pointercancel'].forEach(n => dom.benchCanvas.addEventListener(n, () => { sliding = false; }));
    bindPlot();
  }

  // ---------- start ----------
  I18N.menu(dom.langSelect, STR, state.lang);
  const link = /^#(practical|try)-(\w+)$/.exec(location.hash);   // the library links straight to one practical, or to one bench
  state.set = state.exploreSet = E.bench(); if (link && link[1] === 'try' && READ[link[2]]) state.set.kind = link[2];
  bind();
  setMode('explore');
  resize();
  applyLanguage();
  const wanted = link && link[1] === 'practical' && P[link[2]] ? link[2] : null;
  // Raise v when the shape of state.exam changes, so that older saved work is not opened. A capacitor is saved as charged.
  const still = s => s && Object.assign({}, s, { time: s.part === 'capacitor' ? CHARGED : 0 });
  const opened = window.OfflineSave.start({
    name: 'meters', v: 1, link: wanted, explore: !!link && link[1] === 'try',
    pack: () => state.exam && { exam: Object.assign({}, state.exam, { set: still(exam() ? state.set : state.exam.set) }) },
    open(work, on) { if (!P[work.exam.id]) throw new Error('unknown practical'); state.exam = work.exam; if (on) setMode('exam'); else renderExam(); },
    again() { newExam(state.exam.id); everything(); toast(t('toastNew')); }
  });
  if (wanted && !opened) setMode('exam', wanted);

  // ---------- Discover: puzzles for ages 9 to 14, on the same bench ----------
  function openBench(s) { state.set = state.exploreSet = E.bench(still(s)); renderControls(); renderExplore(); drawPlot(); wake(); }
  const put = over => openBench(E.bench(over));
  const PUZZLES = [
    { id: 'zero', hide: '#panelParts', set: () => put({ kind: 'bridge', box: 7, at: 85 }), check: () => (Math.abs(K.bridge(state.set)) < 1.5 ? null : 'd.zero.no') },
    { id: 'tired', mix: [3, 0.4, 0.7], hide: '#selCellBox', set: r => put({ kind: 'cell', emf: 1.5, r }), tested: () => state.set.load > 0 },
    { id: 'oneway', mix: ['diode', 'resistor', 'capacitor'], hide: '#panelParts', set: (part, mask) => put({ kind: 'parts', part, mask }), tested: () => state.set.done === 3 && (state.set.part !== 'capacitor' || state.set.time > 4.5) },
    { id: 'hot', mix: [75, 45, 25], hide: '#panelParts', set: (bath, mask) => put({ kind: 'thermo', bath, mask }), tested: () => true },
    { id: 'lamps', set: () => put({ kind: 'house', wiring: 'series', lamps: [1, 1, 0] }), check: () => { const s = state.set; return s.blown ? 'd.lamps.fuse' : s.wiring === 'series' ? 'd.lamps.dim' : s.lamps.every(Boolean) ? null : 'd.lamps.off'; } },
    { id: 'mend', set: () => put({ kind: 'fix', volt: 'row', amp: 'side', turned: true }), check: () => { const s = state.set; return s.amp === 'side' ? 'd.mend.amp' : s.volt === 'row' ? 'd.mend.volt' : s.turned ? 'd.mend.cell' : null; } }
  ];
  window.OfflineDiscover.start({
    name: 'meters', t, puzzles: PUZZLES, safe: true, hide: '#hint, #real, #readouts, #panelPlot, #panelLedger, #btnRecord, #selKindBox',
    explore: () => { if (exam()) setMode('explore'); }, pack: () => still(state.set), open: openBench
  });
  new ResizeObserver(resize).observe(dom.bench);
  new ResizeObserver(() => drawPlot()).observe(dom.panelPlot);
  if (document.fonts && document.fonts.load) document.fonts.load('600 14px "OL Barlow"').then(resize, () => {});
  window.meters = { state, K, E };   // for the browser checks
}
