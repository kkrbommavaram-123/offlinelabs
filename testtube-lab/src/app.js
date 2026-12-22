/* Test-tube bench: the hands, the rack, the bottles, the notebook and Practical Mode.
   Chemistry comes from TubeKernel, unknowns and marking from TubePracticals, pictures from TubeDraw. All text comes from the JSON block with id "i18n". */
{
  const K = window.TubeKernel, E = window.TubePracticals, D = window.TubeDraw, P = E.PRACTICALS, I18N = window.OfflineI18n;
  const TEXT = JSON.parse(document.getElementById('i18n').textContent);
  const STR = window.OfflinePack.unpack(TEXT);
  const dom = {};
  document.querySelectorAll('[id]').forEach(e => { dom[e.id] = e; });
  const state = { lang: I18N.saved(STR), mode: 'explore', shelf: { tubes: Array(6).fill(null), now: 0 }, exam: null, bottle: 'naoh', formulas: false, dirty: true };
  const exam = () => state.mode === 'exam', open = () => !exam() || state.exam.step === 2;   // the bench can be used
  const rack = () => (exam() ? state.exam : state.shelf), tubes = () => rack().tubes;

  // ---------- text ----------
  const t = (key, vars) => I18N.text(STR, state.lang, key, vars);
  const showSheet = window.OfflineSheet.start({ t: (key, vars) => t(key, vars), data: () => sheetData() });
  const showTest = window.OfflineTest.start({   // a teacher's test (shared/testmode.js)
    name: 'testtube', practicals: /*@UNKNOWNS@*/, t: (key, vars) => t(key, vars), exam: () => state.exam, data: () => sheetData(), notes: () => { const v = verdicts(); return v.lines.map(x => x.title + '. ' + x.out.join(' ')).concat(v.notes); },
    make: (id, rnd) => prac0(id, rnd), begin: (id, h) => { if (h) E.settle(id, h); newExam(id, h); renderObs(); renderShelf(); everything(); }
  });
  function toast(msg) { dom.toast.textContent = msg; dom.toast.classList.add('show'); clearTimeout(toast.timer); toast.timer = setTimeout(() => dom.toast.classList.remove('show'), 3000); }
  function el(tag, props, ...kids) { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k != null)); return e; }
  const ltr = x => (I18N.info(state.lang).dir === 'rtl' && x ? '\u2066' + x + '\u2069' : x);   // a whole formula, kept left to right inside Arabic
  const show = (e, on) => e.classList.toggle('hidden', !on);
  const FOOD_LABEL = { iodine: 'I₂', benedict: 'Benedict', biuret: 'Biuret', ethanol: 'C₂H₅OH', water: 'H₂O', dcpip: 'DCPIP' };   // on the bottle; the same in every language
  const FORMULA = { naoh: 'NaOH', ammonia: 'NH₃', hno3: 'HNO₃', hcl: 'HCl', h2so4: 'H₂SO₄', agno3: 'AgNO₃', bano3: 'Ba(NO₃)₂', ki: 'KI', kmno4: 'KMnO₄/H⁺', water: 'H₂O' };
  const CAP = { naoh: '#2f7f8f', ammonia: '#3a6fc4', hno3: '#e0a020', hcl: '#d2622a', h2so4: '#b3261e', agno3: '#4a3a34', bano3: '#7a8a90', ki: '#8a5a2a', kmno4: '#6b1a86', water: '#8fb9c6', iodine: '#7a3d0c', benedict: '#1f6fc0', biuret: '#5a3fa0', ethanol: '#5f8f6a', dcpip: '#1f2f8a' };
  const GLASS = { agno3: '#8a4a1c', kmno4: '#6b1a86', ki: '#d9ecef', iodine: '#a8571a', benedict: '#6fb4ea', biuret: '#9fd0ee', dcpip: '#3a49a8' };   // silver nitrate is kept in brown glass, away from light
  const LIQUID = b => ({ kmno4: '#7a1f98', iodine: '#c26a14', benedict: '#3f97e0', biuret: '#5fb0e8', dcpip: '#2b3cae' }[b] || '#bfe0ea');
  const label = b => (kind() === 'food' ? FOOD_LABEL : FORMULA)[b];
  const SOLID = { AlOH: 'Al(OH)₃', CrOH: 'Cr(OH)₃', CuOH: 'Cu(OH)₂', ZnOH: 'Zn(OH)₂', PbOH: 'Pb(OH)₂', Fe2OH: 'Fe(OH)₂', Fe3OH: 'Fe(OH)₃', CaOH: 'Ca(OH)₂', CaCO3: 'CaCO₃', CuCO3: 'CuCO₃', ZnCO3: 'ZnCO₃', BaCO3: 'BaCO₃', BaSO4: 'BaSO₄', BaSO3: 'BaSO₃',
    AgCl: 'AgCl', AgBr: 'AgBr', AgI: 'AgI', Ag2CO3: 'Ag₂CO₃', Ag2SO3: 'Ag₂SO₃', Ag2O: 'Ag₂O', Ag2SO4: 'Ag₂SO₄', PbSO4: 'PbSO₄', PbI2: 'PbI₂', PbCl2: 'PbCl₂', CaSO4: 'CaSO₄', CuI: 'CuI', CuO: 'CuO', PbMetal: 'Pb', MnO2: 'MnO₂', Cu2O: 'Cu₂O' };
  const ION = { NH4: 'NH₄⁺', Al: 'Al³⁺', Ca: 'Ca²⁺', Cr: 'Cr³⁺', Cu: 'Cu²⁺', Fe2: 'Fe²⁺', Fe3: 'Fe³⁺', Pb: 'Pb²⁺', Zn: 'Zn²⁺', Na: 'Na⁺', K: 'K⁺', Li: 'Li⁺', Ba: 'Ba²⁺', Cl: 'Cl⁻', Br: 'Br⁻', I: 'I⁻', NO3: 'NO₃⁻', SO4: 'SO₄²⁻', CO3: 'CO₃²⁻', SO3: 'SO₃²⁻' };
  const list = a => a.join(state.lang === 'ar' ? '، ' : ', '), steps = a => a.join(state.lang === 'ar' ? '؛ ' : '; ');
  const cap = s => s.charAt(0).toLocaleUpperCase(state.lang) + s.slice(1);
  const ionName = x => cap(t('i.' + x)) + ' ' + ltr(ION[x]);
  const GAS = { NH3: 'NH₃', CO2: 'CO₂', Cl2: 'Cl₂', H2: 'H₂', O2: 'O₂', SO2: 'SO₂', HCl: 'HCl' }, gasName = x => t('gs.' + x) + ' ' + ltr(GAS[x]);
  const saltName = s => { const [c, a] = s.split('-'); return c === 'gas' ? gasName(a) : c === 'food' ? t('fd.' + a) : t('salt', { c: t('i.' + c), a: t('i.' + a) }).replace(/ de (?=[aeiou])/i, state.lang === 'fr' ? ' d’' : ' de '); };   // sulfate d’aluminium

  // ---------- the tube in hand ----------
  const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cur = () => tubes()[rack().now];
  const kind = () => (exam() ? P[state.exam.id].kind : (cur() && cur().k.kind) || 'salt');   // salt, flame, gas or food: decides which tools are on the bench
  let falling = [], plumes = [], shaking = 0, heat = null, held = null, squeeze = 0, streaming = null, clock = 0, last = 0, asked = false;

  const still = { mix: 1, stood: 1.45, air: {}, fizz: 0, foilFor: 99, idle: 0, hotFor: null };   // how a tube looks when nothing is going on
  function fill(salt, known, j, u) {
    tubes()[rack().now] = Object.assign({}, still, { k: K.tube(salt, j), salt, known, u, stood: K.INSOLUBLE.includes(salt) ? 1 : 0, air: {}, log: [{ id: 'take' }], acts: [], seen: {} });
    falling = []; plumes = []; held = null; renderShelf(); everything();
  }
  const take = (salt, known) => fill(salt, known, Math.random());
  // Five things to try, for a student who does not know where to begin. `done` looks at the tube, not at the taps.
  const TRIES = [
    { salt: 'Al-NO3', b: 'naoh', done: (q, l) => q.acts.some(a => a[0] === 'naoh' && a[1] > 8) && l.clear },
    { salt: 'Cu-SO4', b: 'ammonia', done: (q, l) => l.liquid === 'darkBlue' && l.clear },
    { salt: 'Fe2-SO4', b: 'naoh', done: (q, l) => l.solids.some(s => s.brownTop) },
    { salt: 'Pb-NO3', b: 'hcl', done: (q, l) => l.solids.some(s => s.form === 'needles') },
    { b: 'naoh', done: q => q.shownAnswer }
  ];
  const tried = new Set();
  function startTry(i) {   // a tube with something in it is kept, as long as there is an empty one
    if (heat) return; stopStream(); if (cur()) catchUp();
    if (cur() && cur().acts.length) { const n = tubes().indexOf(null); if (n < 0) { toast(t('toastRack')); return; } rack().now = n; }
    const x = TRIES[i]; state.bottle = x.b; if (x.salt) take(x.salt, true); else unknown(); cur().try = i; renderShelf(); renderHint(); toTop();
  }
  const unknown = () => take(K.UNKNOWNS[Math.floor(Math.random() * K.UNKNOWNS.length)], false);
  function checkTry() { const q = cur(); if (!q || q.try == null || tried.has(q.try) || !TRIES[q.try].done(q, K.look(q.k))) return; tried.add(q.try); renderTries(); }
  function renderTries() {
    dom.tries.replaceChildren(...TRIES.map((x, i) => {
      const ok = tried.has(i), b = el('button', { className: 'try' + (ok ? ' ok' : ''), onclick: () => startTry(i) }, el('i', { className: 'num', textContent: ok ? '✓' : i + 1 }), el('span', {}, el('b', { textContent: t('try.' + (i + 1)) }), t('try.' + (i + 1) + '.do')));
      if (ok) b.setAttribute('aria-label', t('try.' + (i + 1)) + '. ' + t('tryDone')); return b;
    }));
  }
  function takeUnknown(u) {   // into the tube in hand if it is empty, or else into the next empty one
    if (heat) return; stopStream(); if (cur()) catchUp();
    const e = state.exam, q = cur(), full = !e.tubes.includes(null), n = !q ? e.now : full && q.told === q.acts.length ? e.now : e.tubes.indexOf(null);
    if (n < 0) { toast(t('toastRack')); return; }
    if (n === e.now && q) toast(t('toastReuse', { n: n + 1 }));   // the rack is full, but this tube is written down
    e.now = n; fill(e.h[u].salt, false, e.h[u].j, u);
  }
  const ready = () => { if (!cur()) toast(t('toastEmpty')); return !!cur(); };
  function act(...a) { const L = cur().acts, was = L[L.length - 1]; if (a.length > 1 && typeof a[1] === 'number' && was && was[0] === a[0]) was[1] += a[1]; else L.push(a); }
  function note(id, what) {   // drops from the same bottle, one after another, are one line
    const L = cur().log, was = L[L.length - 1];
    if (!(id === 'drops' && was.id === 'drops' && was.what === what)) L.push({ id, what });
  }
  const seen = q => { const k = K.look(q.k); return { food: k.food, cook: k.cook, part: k.part, weak: k.weak, liquid: k.liquid, haze: k.haze, solids: k.solids.map(s => ({ id: s.id, colour: s.colour, form: s.form, slight: s.slight, brownTop: s.brownTop, much: s.amount < 0.004 ? 'trace' : s.amount < 0.04 ? 'some' : 'lot' })) }; };
  const fizzing = q => !q.k.kind && (q.fizz > 0.05 || (q.k.foil && q.foilFor < 25 && K.settle(q.k).freeOH > 0));
  function breathe(q, out) {   // gas that came off just now
    Object.keys(out).forEach(g => { q.air[g] = 1; });
    const x = (out.CO2 || 0) * 26 + (out.SO2 || 0) * 5 + (out.H2 || 0) * 4;
    if (x) q.fizz = Math.min(1, q.fizz + x);
  }

  function squeezeOnce() {
    const q = cur();
    if (q.k.kind === 'food' && !K.fits(q.k, state.bottle)) { stopStream(); toast(t('toastFresh')); return; }
    if (heat || q.k.v + falling.length * K.DROP > D.FULL) { if (!heat) { stopStream(); toast(t('toastFull')); } return; }
    squeeze = 1; falling.push({ y: 0, v: 130, b: state.bottle }); wake();
  }
  function land(b) {
    const q = cur();
    if (q.k.kind) {   // food: the reagent spreads. A gas-maker: the acid goes in under the paper.
      if (q.k.kind === 'gas') return;
      plumes.push({ q: 0, col: b === 'dcpip' && q.k.food === 'orange' ? '#e0507e' : LIQUID(b) });
      K.add(q.k, b, 1); q.idle = 0; act(b, 1); note('drops', b); q.log[q.log.length - 1].look = seen(q); renderSeen(); renderLog(); return;
    }
    // What the drop meets at first is only the liquid around it, so a swirl can show and then clear.
    let col = null;
    for (const part of [0.03, 0.35]) {
      const s = JSON.parse(JSON.stringify(q.k)); Object.keys(s.n).forEach(k => { s.n[k] *= part; }); s.base *= part; s.v *= part; K.add(s, b, 1);
      const l = K.look(s); if (l.solids.length) { col = D.tint(l.solids[l.solids.length - 1]); break; }
      if (!col && l.liquid !== 'colourless') col = D.LIQUID[l.liquid][0];
    }
    if (b === 'kmno4') col = '#7a1f98';
    if (col) plumes.push({ q: 0, col });
    breathe(q, K.add(q.k, b, 1));
    q.stood *= 0.6; q.mix = Math.max(0, q.mix - 0.4); q.idle = 0; if (q.k.foil) q.foilFor = 0;
    act(b, 1); note('drops', b); q.log[q.log.length - 1].look = seen(q); renderSeen(); renderLog();
  }
  function startStream() { if (kind() === 'gas') { startGas(); return; } if (kind() === 'flame' || !ready()) return; squeezeOnce(); clearTimeout(streaming); streaming = setTimeout(function more() { squeezeOnce(); if (streaming) streaming = setTimeout(more, 105); }, 420); }
  function stopStream() { clearTimeout(streaming); streaming = null; }
  const catchUp = () => { const f = falling; falling = []; f.forEach(d => land(d.b)); };   // drops still in the air belong to this tube
  function shake() { if (kind() === 'gas' || kind() === 'flame' || !ready() || heat) return; stopStream(); catchUp(); shaking = calm ? 0.05 : 0.8; const q = cur(); q.stood = 0; q.mix = 1; q.idle = 0; if (q.k.kind === 'food') { K.shake(q.k); act('shake'); } note('shake'); renderSeen(); renderDoing(); renderHint(); renderLog(); wake(); }
  function warm() {
    if (!ready() || heat) return; stopStream(); catchUp();
    const food = kind() === 'food'; if (food && cur().k.r !== 'benedict') { toast(t('toastCold')); return; }
    heat = food ? { q: 0, at: 1, len: 6, bath: true } : { q: 0, at: 1.7, len: 3 }; if (kind() !== 'gas') note(food ? 'bath' : 'warm'); renderShelf(); wake(); renderHint();
  }
  function startGas() {   // the label on the paper says how
    if (!ready() || heat) return; const q = cur(); if (q.k.on) return;
    if (q.k.how === 'warm') { warm(); return; }
    if (q.k.how === 'acid') { squeeze = 1; for (let i = 0; i < 4; i++) falling.push({ y: -i * 26, v: 130, b: 'hcl' }); }
    gasOn();
  }
  function gasOn() { const q = cur(); breathe(q, K.start(q.k)); act('start', q.k.how); note('start'); renderSeen(); renderLog(); renderTools(); wake(); }
  function heated() {
    const q = cur(); if (q.k.kind === 'gas') { gasOn(); return; }
    if (q.k.kind) { K.warm(q.k); act('warm'); q.log[q.log.length - 1].look = seen(q); if (!calm) q.k.cook = 0; renderDoing(); renderSeen(); renderLog(); return; }
    breathe(q, K.warm(q.k)); act('warm'); q.hotFor = 0; q.idle = 0; q.log[q.log.length - 1].look = seen(q); renderSeen(); renderLog();
  }
  function addFoil() {
    if (!ready()) return; const q = cur(); if (q.k.foil) { toast(t('toastFoil')); return; }
    catchUp();
    breathe(q, K.dropFoil(q.k)); act('foil'); q.foilFor = 0; note('foil'); q.log[q.log.length - 1].look = seen(q); renderSeen(); renderLog(); wake();
  }
  function wash() { tubes()[rack().now] = null; falling = []; plumes = []; held = null; heat = null; renderShelf(); everything(); }
  function pickSlot(n) { if (heat || !open() || n === rack().now) return; stopStream(); if (cur()) catchUp(); rack().now = n; falling = []; plumes = []; held = null; renderShelf(); everything(); }
  function hold(id) {
    if (heat && id === 'flame') return;
    held = held && held.id === id ? null : { id, sign: 'none', q: 0, for: 0 };
    if (held && id === 'flame') {
      if (!ready()) { held = null; return; }
      const q = cur(), dirty = state.dirty || q.acts.some(a => a[0] === 'naoh');   // sodium from the bottle, or left on the wire
      held.sign = K.flame(q.salt, dirty); held.told = true; act('flame', dirty); state.dirty = true; renderDoing();
    }
    renderProbes(); wake();
  }
  function noteSign() {   // the gas test in hand, kept with the tube for the notes and the marking
    const q = cur(); if (!q || held.id === 'flame') return;
    let n = held.act == null ? -1 : held.act;
    if (n < 0) { q.acts.push(['hold', held.id]); n = held.act = q.acts.length - 1; }
    q.seen[n] = held.sign; renderDoing();
  }
  function sniff() {   // the first thing in the air that does something; a flame going out counts last
    const q = cur(); if (!q) return 'none';
    const signs = Object.keys(q.air).map(g => K.probe(held.id, g)).filter(s => s !== 'none');
    return signs.find(s => s !== 'out') || signs[0] || 'none';
  }

  // ---------- painting ----------
  let scene = D.TALL, k = 1, dpr = 1;
  const bg = dom.benchRoom.getContext('2d'), ctx = dom.benchCanvas.getContext('2d');
  function resize() {
    const W = dom.bench.clientWidth; if (!W) return;
    scene = W >= 560 ? D.WIDE : D.TALL; dom.bench.classList.toggle('wide', scene === D.WIDE);
    k = W / scene.w; dpr = Math.min(navigator.deviceMemory <= 2 ? 1.5 : 2, window.devicePixelRatio || 1);
    [dom.benchCanvas, dom.benchRoom].forEach(c => { c.width = Math.round(W * dpr); c.height = Math.round(scene.h * k * dpr); });
    [bg, ctx].forEach(c => c.setTransform(dpr * k, 0, 0, dpr * k, 0, 0));
    const put = (e, x, y, w, h) => Object.assign(e.style, { left: x * k + 'px', top: y * k + 'px', width: w * k + 'px', height: h * k + 'px' });
    put(dom.hitDrop, scene.x - 40, 0, 80, scene.rim - 6); put(dom.hitShake, scene.x - 52, scene.rim, 104, scene.base - scene.rim + 10);
    dom.bench.scrollLeft = 0; [...dom.slots.children].forEach((b, i) => put(b, D.slot(scene, i) - scene.rack.dx / 2, scene.rack.top - 14, scene.rack.dx, 110));
    D.room(bg, scene); wake();
  }
  function wake() { if (!asked) { asked = true; last = performance.now(); requestAnimationFrame(tick); } }
  function tick(now) {
    const dt = Math.min(0.06, Math.max(0, (now - last) / 1000)), q = cur(); last = now; clock += dt;
    let busy = false;
    if (squeeze > 0) { squeeze = Math.max(0, squeeze - dt * 5); busy = true; }
    if (q) {
      const top = scene.base - D.depth(q.k.v);
      falling.forEach(f => { f.v += 1500 * dt; f.y += f.v * dt; }); if (falling.length) busy = true;
      falling = falling.filter(f => { if (scene.rim - 2 + f.y < top) return true; land(f.b); return false; });
      plumes.forEach(p => { p.q += dt / 1.3; }); plumes = plumes.filter(p => p.q < 1); if (plumes.length) busy = true;
      if (shaking > 0) { shaking = Math.max(0, shaking - dt); q.stood = 0; busy = true; }
      if (q.k.on) q.air[q.k.gas] = 1;
      if (q.k.r === 'benedict' && q.k.cook < 1 && q.acts.some(a => a[0] === 'warm')) { const was = K.look(q.k).liquid; q.k.cook = Math.min(1, q.k.cook + dt / 4.2); if (q.k.cook === 1) q.stood = 0.1; busy = true; if (K.look(q.k).liquid !== was || q.k.cook === 1) renderSeen(); }
      const some = K.look(q.k).solids.length > 0;
      if (q.stood < 1.45 && some) { q.stood = Math.min(1.45, q.stood + (calm ? 9 : dt / 13)); busy = true; }
      if (q.mix < 1) { q.mix = Math.min(1, q.mix + dt * 0.05); busy = true; }
      if (q.fizz > 0.01) { q.fizz *= Math.exp(-dt / 1.7); busy = true; } else q.fizz = 0;
      q.idle += dt; if (q.idle > 14 && !q.k.stood && K.look(q.k).solids.some(s => s.id === 'Fe2OH')) { K.stand(q.k); renderSeen(); } else if (some && !q.k.stood && q.idle < 14) busy = true;
      if (q.shown !== fizzing(q)) renderSeen();
      if (q.k.foil && K.settle(q.k).freeOH > 0 && q.foilFor < 25) { q.foilFor += dt; q.air.H2 = 1; busy = true; }
      Object.keys(q.air).forEach(g => { q.air[g] -= dt / 28; if (q.air[g] <= 0) delete q.air[g]; }); if (Object.keys(q.air).length && held) busy = true;
      if (q.hotFor != null && !heat) { q.hotFor += dt; busy = true; if (q.hotFor > 5) { K.cool(q.k); q.hotFor = null; q.stood = Math.min(q.stood, 0.3); renderSeen(); renderHint(); } }
      if (heat) { heat.q += dt; busy = true; if (!heat.done && heat.q > heat.at) { heat.done = true; heated(); } if (heat.q > heat.len) { heat = null; renderHint(); } }
    }
    if (held) {
      held.for += dt; busy = true;
      if (held.sign === 'none') { held.sign = sniff(); if (held.sign !== 'none' || (held.for > 1.4 && !held.told)) { held.told = true; noteSign(); renderResult(); } } else held.q = Math.min(1, held.q + dt / 1.1);
    }
    paint();
    if (busy) requestAnimationFrame(tick); else asked = false;
  }
  function paint() {
    const g = scene, q = cur(), c = ctx, up = heat && !heat.bath ? D.LIFT * Math.min(1, heat.q / 0.45, (heat.len - heat.q) / 0.45) : 0, time = calm ? 0 : clock;
    c.clearRect(0, 0, g.w, g.h);
    if (heat && heat.bath) D.bath(c, g.x, g.desk, time, true); else if (heat) D.lamp(c, g.x, g.desk, true, time);
    const rim = g.rim - up, base = g.base - up;
    c.save();
    if (shaking > 0) { const a = Math.sin(shaking * 34) * 0.1 * Math.min(1, shaking * 3); c.translate(g.x, rim + 20); c.rotate(a); c.translate(-g.x, -rim - 20); }
    if (q && q.k.kind === 'gas') { if (q.k.on && q.k.gas === 'Cl2') D.gasIn(c, g.x, rim, base, D.R); }
    else if (q) {
      const look = K.look(q.k), H = D.depth(q.k.v);
      D.contents(c, g.x, base, D.R, H, { look, stood: Math.min(1, q.stood), mix: q.mix, time, fine: true });
      if (q.k.foil) D.foil(c, g.x, base, fizzing(q), time);
      if (q.fizz) D.bubbles(c, g.x, base, D.R, H, q.fizz, time);
      if (heat && !heat.bath && heat.q > 0.9) D.bubbles(c, g.x, base, D.R, H, 0.22, time);
      plumes.forEach(p => D.plume(c, g.x, base - H, base, D.R, p.col, p.q));
    }
    D.glass(c, g.x, rim, base, D.R); if (q && q.k.kind === 'gas') D.sleeve(c, g.x, rim, base + 2, D.R, q.k.how, q.k.how === 'open' && !q.k.on); if (q && q.u) D.tag(c, g.x, rim + 66, 1.15, q.u); D.peg(c, g.x, rim + 34, g.w); c.restore(); if (heat && heat.bath) D.bath(c, g.x, g.desk, time, false);
    const away = (held && held.id !== 'flame') || heat;
    const acid = kind() === 'gas'; if (!away && kind() !== 'flame' && (!acid || (q && q.k.how === 'acid' && (!q.k.on || falling.length)))) D.dropper(c, g.x, g.rim - 4, LIQUID(state.bottle), acid ? 'HCl' : label(state.bottle), squeeze, squeeze);
    falling.forEach(f => f.y > 0 && D.bead(c, g.x, g.rim - 2 + f.y, LIQUID(f.b)));
    if (held && held.id === 'flame') D.burner(c, g, held.sign, held.q, time); else if (held) D.probe(c, g, rim, held.id, held.sign, held.q, time);
    D.rackBack(c, g);
    tubes().forEach((v, i) => { if (i !== rack().now) D.small(c, g, i, v && { look: K.look(v.k), v: v.k.v, u: v.u, gas: v.k.kind === 'gas' ? v.k : null, stood: Math.min(1, v.stood), mix: v.mix }); });
    D.rackFront(c, g, rack().now);
  }

  // ---------- panels ----------
  function dab(color) { const i = el('i', { className: 'dab' }); i.style.background = color; return i; }
  const colourOf = l => l.liquid || D.SAMPLE[l.food][2];
  function describe(l) {   // one line for the notebook
    const s = steps(l.solids.map(q => list([t('c.' + q.colour), t('f.' + q.form)])));
    return t('lblLiquid') + ': ' + t('c.' + colourOf(l)) + '. ' + t('lblSolid') + ': ' + (s || (l.haze ? t('cloudy') : t('noSolid'))) + '.';
  }
  function renderSeen() {
    const q = cur(); dom.seen.textContent = '';
    if (!q) { dom.seen.append(el('p', { className: 'note', textContent: t('tubeEmpty') })); return; }
    const l = seen(q), row = (name, ...v) => dom.seen.append(el('div', {}, el('dt', { textContent: name }), el('dd', {}, ...v)));
    if (q.k.kind === 'gas') { row(t('lblGas'), t(q.k.on ? 'gasOn' : 'gasOff')); return; }
    row(t('lblLiquid'), dab(D.liquid(l)[0]), t('c.' + colourOf(l)));
    if (!l.solids.length) row(t('lblSolid'), t(l.haze ? 'cloudy' : 'noSolid'));
    l.solids.forEach(s => row(t('lblSolid'), dab(D.tint(s)), list([t('c.' + s.colour), t('f.' + s.form), t(s.slight ? 'slight' : 'a.' + s.much)].concat(s.brownTop ? t('brownTop') : [])), state.formulas ? el('span', { className: 'formula-name num', textContent: SOLID[s.id] }) : null));
    q.shown = fizzing(q); if (q.shown) row(t('lblGas'), t('gasFizz')); checkTry();
  }
  function renderHint() {
    const q = cur(), what = kind(); show(dom.hint, !!q); if (!q) return;
    if (what !== 'salt') { dom.hint.textContent = t(what === 'gas' ? (q.k.on ? 'hintGas' : 'hintStartGas') : what === 'flame' ? 'hintFlame' : heat ? 'hintBath' : 'hintFood'); return; }
    dom.hint.textContent = q.hotFor != null || heat ? t('hintHot') : q.mix < 0.75 ? t('hintUnshaken') : q.try != null && !exam() ? t('try.' + (q.try + 1) + '.do') : t('hintStart');
  }
  function renderLog() {
    const q = cur(); dom.log.textContent = '';
    if (!q) { dom.log.append(el('li', { textContent: t('logEmpty') })); return; }
    q.log.forEach(o => dom.log.append(el('li', { textContent: o.id === 'take' ? t('logTake', { s: q.known ? saltName(q.salt) : t('unknown') }) : o.id === 'drops' ? t('logDrops', { b: t('b.' + o.what) }) : o.id === 'start' ? cap(t('did.' + q.k.how)) : t({ shake: 'logShake', warm: 'logWarm', foil: 'logFoil', bath: 'logBath' }[o.id]) }, o.look ? el('span', { textContent: describe(o.look) }) : null)));
    renderHint();
  }
  function renderResult() {
    const h = held, on = h && (h.sign !== 'none' || h.told) && (!exam() || state.exam.named);   // in a practical the student has to look
    dom.result.textContent = !on ? '' : h.id === 'flame' ? say('flame.' + h.sign) : h.sign !== 'none' ? say('sign.' + h.id + '.' + h.sign) : cur() && cur().k.kind !== 'gas' ? t('r.wait') : say('none'); dom.result.classList.toggle('none', !on || h.sign === 'none');
  }
  function renderTools() {
    const what = kind(), q = cur(), drops = what === 'salt' || what === 'food'; show(dom.hands, drops); show(dom.shelf, drops); show(dom.btnStart, what === 'gas' && !!q && !q.k.on); show(dom.probeTitle, what === 'salt' || what === 'gas'); show(dom.probes, what !== 'food');
    dom.btnWarm.textContent = t(what === 'food' ? 'btnBath' : 'btnWarm'); if (q && q.k.kind === 'gas') dom.btnStart.textContent = t('start.' + q.k.how); show(dom.formulaRow, !exam() && what === 'salt');
    dom.sampleNote.textContent = t(what === 'food' ? 'noteFood' : what === 'gas' ? 'noteGas' : 'sampleNote');
  }
  const STRIP = { redLitmus: '#e0567a', blueLitmus: '#5b74d6', limewater: '#d3eaf0', manganatePaper: '#7c2a9a', litSplint: '#ff9a1e', glowingSplint: '#ff5a14', ammoniaRod: '#bcdde8', flame: 'linear-gradient(#ff5a1c,#ffc400,#4a8cff)' };
  function renderProbes() {
    const what = kind(), id0 = exam() && state.exam.id;   // the tools that this kind of tube needs
    const has = id => what !== 'food' && (id === 'flame' ? what === 'flame' || (what === 'salt' && (!id0 || id0 === 'salt')) : what !== 'flame' && (what !== 'gas' || !id0 || state.exam.kit.includes(id)));
    renderTools(); show(dom.btnWire, has('flame')); show(dom.btnFoil, what === 'salt' && id0 !== 'positive');
    dom.probes.replaceChildren(...Object.keys(STRIP).filter(has).map(id => { const i = el('i'); i.style.background = STRIP[id]; const b = el('button', { className: 'btn', onclick: () => hold(id) }, i, t(id === 'flame' ? 'flameTest' : 'p.' + id)); b.setAttribute('aria-pressed', !!held && held.id === id); return b; }));
    renderResult();
  }
  const bottleSvg = b => `<svg viewBox="0 0 34 46" aria-hidden="true"><rect x="12" y="0" width="10" height="9" rx="3" fill="${CAP[b]}"/><rect x="10" y="8" width="14" height="5" rx="1.5" fill="${CAP[b]}"/><path d="M11 13h12v3c7 2 9 5 9 10v15a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V26c0-5 2-8 9-10z" fill="${GLASS[b] || '#e3f2f5'}" stroke="#8fa9ad"/><rect x="5" y="26" width="24" height="12" rx="1.5" fill="#fffdf4"/><rect x="5" y="26" width="24" height="3.4" fill="${CAP[b]}"/><path d="M6 20c2-2 4-2 5-3" stroke="#fff" stroke-width="1.6" fill="none" opacity=".8"/></svg>`;
  function renderShelf() {
    const at = dom.shelf.scrollLeft, food = kind() === 'food', list = Object.keys(food ? FOOD_LABEL : FORMULA).filter(b => food || !exam() || state.exam.kit.includes(b));
    if (!list.includes(state.bottle)) state.bottle = list[0] || (food ? 'iodine' : 'naoh');
    dom.shelf.replaceChildren(...list.map(b => { const x = el('button', { className: 'bottle ' + b, onclick: () => { state.bottle = b; [...dom.shelf.children].forEach(c => c.setAttribute('aria-pressed', c === x)); if (held) { held = null; renderProbes(); } wake(); } }); x.innerHTML = bottleSvg(b); x.append(el('b', { className: 'num', textContent: label(b) }), t('b.' + b)); x.setAttribute('aria-pressed', b === state.bottle); return x; }));
    dom.shelf.scrollLeft = at;
  }
  function renderSample() {
    const n = rack().now + 1, q = cur(), was = dom.selPreset.value;
    dom.sampleTitle.textContent = t('sampleTitle', { n }); dom.logTitle.textContent = t('logTitle', { n });
    dom.selPreset.replaceChildren(...Object.keys(K.SHELF).map(c => el('optgroup', { label: t('i.' + c) }, ...K.SHELF[c].map(a => new Option(saltName(c + '-' + a), c + '-' + a)))),
      el('optgroup', { label: t('g.food') }, ...Object.keys(K.FOODS).map(x => new Option(t('fd.' + x), 'food-' + x))), el('optgroup', { label: t('makers') }, ...K.GASES.map(x => new Option(gasName(x), 'gas-' + x))));
    if (q && !q.known) dom.selPreset.prepend(new Option(t('unknown'), ''));   // the list must not hint at the answer
    if (exam()) return;
    dom.selPreset.value = q ? (q.known ? q.salt : '') : was || 'Cu-SO4';
    show(dom.btnReveal, !!q && !q.known);
    [...dom.slots.children].forEach((b, i) => { b.setAttribute('aria-label', t(tubes()[i] ? 'slotLabel' : 'slotEmpty', { n: i + 1 })); b.setAttribute('aria-pressed', i === rack().now); });
  }
  function everything() { renderSample(); renderSeen(); renderProbes(); renderLog(); renderHint(); renderExam(); wake(); }
  function applyLanguage() { I18N.apply(STR, state.lang); document.title = I18N.plain(STR, state.lang, 'appTitle'); renderObs(); renderShelf(); renderTries(); everything(); }

  // ---------- Practical Mode ----------
  const prac = () => P[state.exam.id];
  function newExam(id, given) {
    const h = given || prac0(id, Math.random); state.exam = { id, run: Math.random(), h, step: 0, maxStep: 0, pred: null, kit: id === 'salt' ? E.KIT.salt.slice() : [], look: '', dissolve: '', match: {}, checked: null, passed: false, helped: false, named: false, obs: '', rows: [], answers: {}, result: null, tubes: Array(6).fill(null), now: 0 };
    document.querySelectorAll('input[name=pred]').forEach(x => { x.checked = false; });
  }
  function prac0(id, rnd) { const h = P[id].make(rnd); Object.values(h).forEach(x => { x.j = rnd(); }); return h; }
  const least = () => Object.keys(state.exam.h).every(u => state.exam.rows.filter(x => x.u === u).length >= prac().need);
  function setLimit() { const e = state.exam; e.maxStep = e.passed ? (least() ? 3 : 2) : e.pred ? 1 : 0; }
  const toTop = () => { if (window.innerWidth <= 1020) window.scrollTo(0, 0); };
  function goStep(n) { const e = state.exam; if (n > e.maxStep) return; stopStream(); if (cur()) catchUp(); held = null; e.step = n; renderShelf(); everything(); toTop(); }
  function lock() { const x = document.querySelector('input[name=pred]:checked'); if (!x) { toast(t('toastPredict')); return; } state.exam.pred = { pick: Number(x.value) }; setLimit(); goStep(1); }
  const matched = () => K.FOOD_TESTS.filter(x => state.exam.match[x] === E.MATCH[x]).length;
  function checkSetup() {
    const e = state.exam, salt = e.h.A.salt;
    const kit = ['bottles', 'wire', 'probes'].includes(prac().cfg);
    e.checked = kit ? E.missing(e.id, e.kit) || 'ok' : prac().cfg === 'match' ? (matched() === K.FOOD_TESTS.length ? 'ok' : 'cfg.matched') : e.look !== K.solidColour(salt) ? 'cfg.look' : e.dissolve !== (K.INSOLUBLE.includes(salt) ? 'no' : 'yes') ? 'cfg.dissolve' : 'ok';
    renderExam(); if (e.checked !== 'ok') return;
    e.passed = true; setLimit(); goStep(2); toast(t('toastReady'));
  }
  function helpSetup() {
    const e = state.exam, salt = e.h.A.salt;
    if (prac().cfg === 'match') e.match = Object.assign({}, E.MATCH); else if (prac().cfg !== 'solid') e.kit = E.KIT[e.id].slice(); else { e.look = K.solidColour(salt); e.dissolve = K.INSOLUBLE.includes(salt) ? 'no' : 'yes'; }
    e.helped = true; e.checked = null; renderExam(); toast(t('toastAuto'));
  }
  // One gas tube serves for many tests. A line in the notes is about one of them: the one that was seen, or else the last.
  function part(q, said) {
    if (q.k.kind !== 'gas') return [JSON.parse(JSON.stringify(q.acts)), q.seen];
    const holds = q.acts.map((a, n) => (a[0] === 'hold' ? n : -1)).filter(n => n >= 0), n = holds.filter(i => said && said.startsWith('sign.' + q.acts[i][1] + '.')).concat(holds.slice(-1))[0], out = q.acts.filter(a => a[0] === 'start').slice(0, 1);
    return n == null ? [out, {}] : [out.concat([q.acts[n].slice()]), { [out.length]: q.seen[n] }];
  }
  function logRow() {
    const e = state.exam, q = cur(), say = dom.selObs.value;
    if (heat || (q && q.k.r === 'benedict' && q.k.cook < 1 && q.acts.some(a => a[0] === 'warm'))) { toast(t('toastWait')); return; }
    if (!q || !q.acts.length) { toast(t('toastDo')); return; }
    if (!say) { toast(t('toastSee')); return; }
    catchUp();
    const [acts, saw] = part(q, say), set = E.truths(q.salt, acts, q.k.j, saw), all = E.truths(q.salt, acts, q.k.j);
    const faded = acts.some((a, n) => a[0] === 'hold' && saw[n] === 'none' && [...all].some(k => k.startsWith('sign.' + a[1] + '.')));
    e.rows.push({ u: q.u, acts, say, ok: E.agrees(set, say), truth: E.best(set, acts), faded });
    q.told = q.acts.length; e.obs = ''; e.result = null; setLimit(); renderObs(); renderExam(); toast(t('toastRow', { n: e.rows.length }));
  }
  function undo() { const e = state.exam; e.rows.pop(); e.result = null; setLimit(); renderExam(); }
  function submit() {
    const e = state.exam; if (Object.keys(e.h).some(u => (prac().kind === 'food' ? ![...prac().ask, 'nothing'].some(a => e.answers[u + a]) : prac().ask.some(a => !e.answers[u + a])))) { toast(t('toastAnswers')); return; }
    e.result = Object.assign({}, e.answers); renderExam();
  }

  const say = k => t('o.' + k);
  function didText(acts) {
    const food = prac().kind === 'food';
    return cap(steps(acts.map(a => (food && a[0] === 'warm' ? t('actBath') : a[0] === 'shake' ? t('actShake') : a[0] === 'start' ? t('did.' + a[1]) : food && a[0] !== 'dcpip' ? t('b.' + a[0]) : food ? t('actDrops', { b: 'DCPIP', n: t(a[1] <= 4 ? 'few' : 'plenty') }) : K.BOTTLES[a[0]] ? t('actDrops', { b: ltr(FORMULA[a[0]]), n: t(a[1] <= 8 ? 'few' : 'plenty') }) : a[0] === 'warm' ? t('actWarm') : a[0] === 'foil' ? t('actFoil') : a[0] === 'flame' ? t('actFlame') : t('p.' + a[1])))));
  }
  const who = u => (state.exam.id === 'salt' ? t('unknown') : u);
  function renderDoing() { const q = cur(); if (!exam()) return; dom.doing.textContent = q ? t('doing', { n: rack().now + 1, u: who(q.u), a: q.acts.length ? didText(part(q)[0]) : t('doingNone') }) : t('toastEmpty'); }
  function renderObs() {
    dom.selObs.replaceChildren(new Option(t('pick'), ''), new Option(say('none'), 'none'), ...(state.exam ? prac().says : []).map(g => el('optgroup', { label: t('g.' + g) }, ...E.SAY[g].filter(k => k !== 'fizz' || prac().kind !== 'gas').map(k => new Option(say(k), k)))));
    dom.selObs.value = state.exam ? state.exam.obs : '';
  }
  function select(id, list, value, f) { const x = el('select', { className: 'input-ctrl', id }, new Option(t('pick'), ''), ...list.map(([v, name]) => new Option(name, v))); x.value = value || ''; x.onchange = () => f(x.value); return x; }
  function renderExam() {
    const ex = exam(), e = state.exam;
    show(dom.controls, open()); dom.controls.parentNode.style.padding = open() ? '' : '0'; [dom.takes, dom.entry, dom.namesRow].forEach(x => show(x, ex));
    show(dom.seen, !ex || e.named); [dom.panelTry, dom.panelSample, dom.panelLog].forEach(x => show(x, !ex)); show(dom.panelExam, ex); show(dom.btnReveal, !ex && !!cur() && !cur().known);
    if (!e) return;
    const p = prac(), step = e.step; document.body.dataset.step = step;
    dom.examTitle.textContent = t('p.' + e.id);
    dom.stepper.querySelectorAll('.step').forEach(b => {
      const i = Number(b.dataset.step);
      b.classList.toggle('active', i === step); b.classList.toggle('done', i < e.maxStep && i !== step); b.disabled = i > e.maxStep;
      if (i === step) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
    for (let i = 0; i < 4; i++) show(dom['st' + i], i === step);
    show(dom.records, step >= 2); show(dom.after2, step === 2); show(dom.after3, step === 3);

    // 1 Predict
    dom.selPractical.replaceChildren(...Object.keys(P).map(id => new Option(t('p.' + id), id))); dom.selPractical.value = e.id;
    dom.aim.textContent = t('aim.' + e.id); dom.predText.textContent = t('q.' + e.id); [0, 1, 2].forEach(i => { dom['pred' + i].textContent = t('q.' + e.id + '.' + i); });
    document.querySelectorAll('#predQ input, #btnLock').forEach(x => { x.disabled = !!e.pred; });

    // 2 Set up
    const kit = ['bottles', 'wire', 'probes'].includes(p.cfg), match = p.cfg === 'match'; dom.cfgText.textContent = t('cfg.' + p.cfg); dom.btnAuto.textContent = t(kit ? 'btnChoose' : 'btnSeeIt');
    show(dom.kit, kit); show(dom.schematic, p.cfg === 'solid'); show(dom.looks, p.cfg === 'solid'); show(dom.match, match);
    const forget = () => { e.checked = null; dom.checkMsg.textContent = ''; };
    if (kit) dom.kit.replaceChildren(...Object.keys(p.cfg === 'probes' ? K.PROBES : FORMULA).map(b => {
      const has = e.kit.includes(b), dot = el('i'); dot.style.background = STRIP[b];
      const x = el('button', { className: 'btn', onclick: () => { e.kit = p.cfg === 'wire' ? [b] : has ? e.kit.filter(y => y !== b) : e.kit.concat(b); e.checked = null; if (e.passed && E.missing(e.id, e.kit)) { e.passed = false; setLimit(); } renderExam(); } }, ...(p.cfg === 'probes' ? [dot, t('p.' + b)] : [el('b', { textContent: FORMULA[b] }), t('b.' + b)]));
      x.setAttribute('aria-pressed', has); return x;
    }));
    else if (match) dom.match.replaceChildren(...K.FOOD_TESTS.map(x => el('div', { className: 'field' }, el('label', { className: 'field-label', htmlFor: 'match-' + x, textContent: t('n.' + x) }), select('match-' + x, ['agno3', ...Object.keys(K.REAGENTS).filter(b => b !== 'water')].map(b => [b, t('b.' + b)]), e.match[x], v => { e.match[x] = v; forget(); }))));
    else {
      const salt = e.h.A.salt, wet = K.look(K.tube(salt)), sinks = K.INSOLUBLE.includes(salt); dom.schematic.innerHTML = D.samplePicture(K.solidColour(salt), sinks ? 'colourless' : wet.liquid, sinks);
      const put = (x, list, v, f) => { x.replaceChildren(new Option(t('pick'), ''), ...list.map(([a, name]) => new Option(name, a))); x.value = v; x.onchange = () => { f(x.value); e.checked = null; dom.checkMsg.textContent = ''; }; };
      put(dom.selLook, E.COLOURS.map(c => [c, t('c.' + c)]), e.look, v => { e.look = v; }); put(dom.selDissolve, [['yes', t('yes')], ['no', t('no')]], e.dissolve, v => { e.dissolve = v; });
    }
    dom.checkMsg.textContent = e.checked && e.checked !== 'ok' ? t(e.checked, { n: matched() }) : '';

    // 3 Test
    dom.measText.textContent = t('meas.' + e.id); renderDoing(); dom.chkNames.checked = e.named;
    dom.takes.classList.toggle('four', Object.keys(e.h).length === 4);
    dom.takes.replaceChildren(...(ex ? Object.keys(e.h).map(u => el('button', { className: 'btn', textContent: e.id === 'salt' ? t('takeSalt') : t(p.kind === 'gas' ? 'takeGas' : 'takeOne', { u }), onclick: () => takeUnknown(u) })) : []));
    const many = Object.keys(e.h).length > 1, heads = ['#', ...(many ? [t(p.kind === 'gas' ? 'colTube' : p.kind === 'food' ? 'colSample' : 'colWho')] : []), t('colDid'), t('colSaw')];
    dom.examHead.replaceChildren(el('tr', {}, ...heads.map(x => el('th', { textContent: x }))));
    dom.examBody.replaceChildren(...(e.rows.length ? e.rows.map((x, i) => el('tr', {}, ...[String(i + 1), ...(many ? [x.u] : []), didText(x.acts), say(x.say)].map(y => el('td', { textContent: y })))) : [el('tr', {}, el('td', { colSpan: heads.length, textContent: t('noRows') }))]));
    dom.btnUndo.disabled = !e.rows.length; dom.btnToCalc.disabled = !least();
    dom.needNote.textContent = least() ? t('needEach', { a: many ? Object.keys(e.h).map(u => u + ' ' + e.rows.filter(x => x.u === u).length).join(state.lang === 'ar' ? '، ' : ', ') : String(e.rows.length) }) : t('needMore', { n: p.need }); dom.needNote.className = 'note' + (least() ? ' ok' : '');

    // 4 Conclude
    dom.calcText.textContent = (p.kind === 'food' ? t('calcFood') + ' ' : '') + t('calc');
    if (p.kind === 'food') dom.answers.replaceChildren(...Object.keys(e.h).map(u => el('fieldset', { className: 'q' }, el('legend', { textContent: whose(u) }), el('div', { className: 'chips' }, ...[...p.ask, 'nothing'].map(a => {
      const b = el('button', { className: 'btn', id: 'ans-' + u + a, textContent: t('n.' + a), onclick: () => { const on = !e.answers[u + a]; [...p.ask, 'nothing'].forEach(z => { if (a === 'nothing' || z === 'nothing') delete e.answers[u + z]; }); if (on) e.answers[u + a] = true; else delete e.answers[u + a]; renderExam(); } });
      b.setAttribute('aria-pressed', !!e.answers[u + a]); return b;
    })))));
    else dom.answers.replaceChildren(...Object.keys(e.h).flatMap(u => p.ask.map(a => { const id = 'ans-' + u + a; return el('div', { className: 'field' }, el('label', { className: 'field-label', htmlFor: id, textContent: many ? whose(u) : t('ans.' + a) }), select(id, p.list[a].map(x => [x, a === 'g' ? gasName(x) : ionName(x)]), e.answers[u + a], v => { e.answers[u + a] = v; })); })));
    show(dom.examFeedback, !!e.result); show(dom.afterSubmit, !!e.result); if (e.result) renderFeedback();
    showSheet(e.result ? e.id : null); showTest();
  }
  const whose = u => t({ gas: 'ansGas', food: 'ansFood' }[prac().kind] || 'ansIon', { u });
  function foodLine(x) {   // one sample: what is in it, what was missed or added, and what the notes do not prove
    const some = f => list(x.sheet.filter(f).map(q => t('n.' + q.test))), has = some(q => q.truth), missed = some(q => q.truth && !q.got), extra = some(q => !q.truth && q.got), open = some(q => !q.proved), next = x.sheet.find(q => !q.right && !q.proved) || x.sheet.find(q => !q.proved);
    const out = [has ? t('foodHas', { l: has }) : t('foodNone')]; if (missed) out.push(t('fbMissed', { l: missed })); if (extra) out.push(t('fbExtra', { l: extra }));
    out.push(open ? t('fbUntested', { l: open }) : x.right ? t('fbProved') : t('fbCheck')); if (next) out.push(t('helpWith', { h: t('help.' + next.test) }));
    return { title: whose(x.u) + ': ' + t('fd.' + x.food), out };
  }
  function verdicts() {
    const e = state.exam, m = E.mark(Object.assign({}, e, { answers: e.result })), many = Object.keys(e.h).length > 1;
    const lines = m.marks.map(x => {
      if (x.sheet) return foodLine(x);
      const gas = x.part === 'g', name = gas ? gasName : ionName, out = [], names = l => list(l.map(name));
      if (x.right) out.push(x.proved ? t('fbProved') : t('fbLucky', { l: names(x.also) })); else out.push(t('fbWrong', { b: name(x.got) }), x.misread ? t('fbMisread') : x.also.includes(x.got) ? t('fbFits') : t('fbRuled', { b: name(x.got) }));
      if (x.help && !(x.right && x.proved)) out.push(t('helpWith', { h: (x.dissolve ? t('help.dissolve') + ' ' : '') + (gas ? t('help.gas', { x: t('p.' + x.help) }) : t('help.' + x.help)) }));
      return { title: (many ? whose(x.u) : t('ans.' + x.part)) + ': ' + name(x.truth), out, eq: gas ? E.GAS_EQUATION[x.truth] : prac().kind === 'flame' ? null : E.EQUATION[x.truth] };
    });
    const notes = []; e.rows.forEach((x, i) => { if (x.faded) notes.push(t('fbFaded', { r: i + 1 })); if (!x.ok) notes.push(t('fbRow', { r: i + 1, a: say(x.say), b: E.ALL.includes(x.truth) ? say(x.truth) : say('none') })); });
    m.notes.forEach(k => notes.push(t(k))); if (prac().kind === 'food') notes.push(t('fact.food')); notes.push(t(e.pred.pick === prac().right ? 'fbPredYes' : 'fbPredNo', { a: t('q.' + e.id + '.' + prac().right) }));
    if (e.named) notes.push(t('fbNamed')); if (e.helped) notes.push(t('fbHelped'));
    const right = m.marks.every(x => x.right), all = right && m.marks.every(x => x.proved);
    return { kind: all ? 'pass' : right ? 'warn' : 'fail', head: t(all ? 'fbAll' : right ? 'fbSome' : 'fbNot'), lines, notes };
  }
  function renderFeedback() {
    const v = verdicts(), box = dom.examFeedback; box.className = 'feedback-box ' + v.kind;
    box.replaceChildren(el('p', { textContent: v.head, style: 'font-weight:600;margin-bottom:10px' }), ...v.lines.map(x => el('div', { className: 'verdict' }, el('b', { textContent: x.title }), ...x.out.map(o => el('span', { textContent: o })), x.eq ? el('span', { className: 'num', textContent: x.eq }) : null)), el('ul', {}, ...v.notes.map(n => el('li', { textContent: n }))));
  }
  // The finished practical for the printed sheet (shared/sheet.js)
  function sheetData() {
    const e = state.exam, p = prac(), many = Object.keys(e.h).length > 1, { marks } = E.mark(Object.assign({}, e, { answers: e.result })), heads = [...dom.examHead.querySelectorAll('th')].map(x => x.textContent);
    const name = x => (x.part === 'g' ? gasName : ionName), parts = f => list(f.length ? f.map(q => t('n.' + q.test)) : [t('n.nothing')]);
    return {
      id: e.id, title: t('p.' + e.id), aim: t('aim.' + e.id), graphs: [],
      tables: [{ heads, rows: e.rows.map((x, i) => [i + 1, ...(many ? [x.u] : []), didText(x.acts), say(x.say)]) }],
      calc: p.kind === 'flame' ? [] : [...new Set(marks.map(x => x.part && ltr((x.part === 'g' ? E.GAS_EQUATION : E.EQUATION)[x.truth])).filter(Boolean))],
      results: marks.map(x => (x.sheet ? [[whose(x.u), parts(x.sheet.filter(q => q.got))], [t('fbTrue'), t('fd.' + x.food) + ': ' + parts(x.sheet.filter(q => q.truth))]]
        : [[many ? whose(x.u) : t('ans.' + x.part), name(x)(x.got)], [t('fbTrue'), name(x)(x.truth)]]))
    };
  }
  function labSheet() {
    const e = state.exam, v = verdicts(), out = [t('p.' + e.id), t('aim.' + e.id), ''];
    e.rows.forEach((x, i) => out.push([i + 1, who(x.u), didText(x.acts), say(x.say)].join('\t')));
    out.push(''); v.lines.forEach(x => out.push(x.title, ...x.out.map(o => '  ' + o), ...(x.eq ? ['  ' + x.eq] : []))); out.push('', ...v.notes.map(n => '- ' + n)); return out.join('\n');
  }
  function setMode(mode, practical) {
    stopStream(); if (cur()) catchUp(); heat = null; held = null; plumes = [];
    if (mode === 'exam' && (!state.exam || practical)) newExam(practical || 'positive');
    state.mode = mode; document.body.dataset.mode = mode;
    [[dom.tabExplore, mode !== 'exam'], [dom.tabExam, mode === 'exam']].forEach(([b, on]) => { b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); });
    renderObs(); renderShelf(); everything();
  }

  // ---------- start ----------
  function bind() {
    dom.langSelect.addEventListener('change', e => { state.lang = e.target.value; I18N.save(state.lang); applyLanguage(); });
    [dom.btnDrop, dom.hitDrop].forEach(b => {
      b.addEventListener('pointerdown', ev => { if (ev.button) return; ev.preventDefault(); b.setPointerCapture(ev.pointerId); if (held) { held = null; renderProbes(); } b.classList.add('pouring'); startStream(); });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => b.addEventListener(n, () => { b.classList.remove('pouring'); stopStream(); }));
      b.addEventListener('keydown', ev => { if ((ev.key === ' ' || ev.key === 'Enter') && !ev.repeat) { ev.preventDefault(); if (held) { held = null; renderProbes(); } startStream(); } }); b.addEventListener('keyup', stopStream);
      b.addEventListener('contextmenu', ev => ev.preventDefault());
    });
    dom.btnShake.onclick = dom.hitShake.onclick = shake; dom.btnWarm.onclick = warm; dom.btnFoil.onclick = addFoil; dom.btnWash.onclick = wash;
    dom.btnTake.onclick = () => { if (dom.selPreset.value) take(dom.selPreset.value, true); else toast(t('toastChoose')); };
    dom.btnUnknown.onclick = unknown;
    dom.btnReveal.onclick = () => { const q = cur(); q.known = q.shownAnswer = true; toast(t('answerIs', { s: saltName(q.salt) })); everything(); };
    [dom.tabExplore, dom.tabExam].forEach(b => b.addEventListener('click', () => { if (state.mode !== b.dataset.mode) setMode(b.dataset.mode); }));
    dom.btnWire.onclick = () => { state.dirty = false; if (held && held.id === 'flame') { held = null; renderProbes(); } toast(t('toastWire')); wake(); };
    dom.selPractical.addEventListener('change', e => { newExam(e.target.value); renderObs(); renderShelf(); everything(); }); dom.btnStart.onclick = startGas; dom.btnNew.onclick = () => { newExam(state.exam.id); renderObs(); renderShelf(); everything(); toast(t('toastNew')); };
    dom.stepper.addEventListener('click', e => { const b = e.target.closest('.step'); if (b && !b.disabled) goStep(Number(b.dataset.step)); });
    dom.btnLock.onclick = lock; dom.btnCheck.onclick = checkSetup; dom.btnAuto.onclick = helpSetup; dom.btnLog.onclick = logRow; dom.btnUndo.onclick = undo; dom.btnToCalc.onclick = () => goStep(3); dom.btnSubmit.onclick = submit;
    dom.selObs.onchange = () => { if (state.exam) state.exam.obs = dom.selObs.value; }; dom.chkNames.onchange = () => { state.exam.named = dom.chkNames.checked; renderSeen(); renderResult(); renderExam(); };
    dom.btnCopy.onclick = () => { try { navigator.clipboard.writeText(labSheet()).then(() => toast(t('toastCopied')), () => toast(t('toastCopyFailed'))); } catch (x) { toast(t('toastCopyFailed')); } };
    dom.chkFormula.onchange = () => { state.formulas = dom.chkFormula.checked; renderSeen(); };
    window.addEventListener('blur', stopStream); document.addEventListener('visibilitychange', stopStream);
    new ResizeObserver(resize).observe(dom.bench); if (document.fonts && document.fonts.ready) document.fonts.ready.then(resize);
  }
  for (let i = 0; i < 6; i++) dom.slots.append(el('button', { className: 'hit', onclick: () => pickSlot(i) }));
  I18N.menu(dom.langSelect, STR, state.lang);
  const link = /^#practical-(\w+)$/.exec(location.hash), wanted = link && P[link[1]] ? link[1] : null;   // the library links straight to one practical
  bind(); I18N.apply(STR, state.lang); renderObs(); setMode('explore'); dom.selPreset.value = 'Cu-SO4'; take('Cu-SO4', true); resize(); applyLanguage();
  // What is kept of a tube: what is in it and what was done, not how it was swirling.
  const keep = q => q && { k: Object.assign({}, q.k, q.k.kind ? { cook: q.k.r === 'benedict' && q.acts.some(a => a[0] === 'warm') ? 1 : 0 } : { hot: false }), told: q.told, salt: q.salt, known: q.known, u: q.u, log: q.log, acts: q.acts, seen: q.seen, try: q.try }, revive = q => q && Object.assign({}, still, { air: {} }, q);
  // Raise v when the shape of state.exam changes, so that older saved work is not opened.
  const opened = window.OfflineSave.start({
    name: 'testtube', v: 1, link: wanted, explore: false,
    pack: () => state.exam && { exam: Object.assign({}, state.exam, { tubes: state.exam.tubes.map(keep) }) },
    open(work, on) {
      if (!P[work.exam.id]) throw new Error('unknown practical');
      work.exam.tubes = work.exam.tubes.map(revive); state.exam = Object.assign({ match: {} }, work.exam);
      if (on) setMode('exam'); else renderExam();
    },
    again() { newExam(state.exam.id); renderObs(); renderShelf(); everything(); toast(t('toastNew')); }
  });
  if (wanted && !opened) setMode('exam', wanted);

  // ---------- Discover: puzzles for ages 9 to 14, on the same bench ----------
  function openRack(s) {
    stopStream(); heat = held = null; falling = []; plumes = [];
    state.shelf = { tubes: s.tubes.map(revive), now: s.now }; state.bottle = s.bottle; state.dirty = s.dirty; renderShelf(); everything();
  }
  // One tube, without a name on it. In a mystery it has a letter.
  function put(salt, bottle, letter) { openRack({ tubes: Array(6).fill(null), now: 0, bottle, dirty: false }); fill(salt, false, 0.5, letter); }
  const inTube = () => K.look(cur().k), SPLINTS = ['glowingSplint', 'litSplint'];
  const PUZZLES = [
    { id: 'gold', set: () => put('Pb-NO3', 'naoh'), check: () => (inTube().solids.some(s => s.colour === 'brightYellow') ? null : 'd.gold.no') },
    { id: 'deep', set: () => put('Cu-SO4', 'naoh'), check: () => { const l = inTube(); return l.liquid === 'darkBlue' && l.clear ? null : l.clear ? 'd.deep.no' : 'd.deep.solid'; } },
    { id: 'fire', mix: ['O2', 'CO2', 'H2'], vars: () => ({ a: t('p.glowingSplint') }), set(gas, letter) { put('gas-' + gas, 'naoh', letter); cur().k.how = 'open'; everything(); },   // three stoppers: the label must not tell
      tested: () => { const q = cur(); return !!q.k.on && q.acts.some(a => a[0] === 'hold' && SPLINTS.includes(a[1])); } },
    { id: 'starch', mix: ['rice', 'eggWhite', 'milk'], set: (food, letter) => put('food-' + food, 'iodine', letter), tested: () => cur().k.r === 'iodine' && cur().k.d >= 3 }
  ];
  window.OfflineDiscover.start({
    name: 'testtube', t, safe: true, puzzles: PUZZLES, hide: '#panelTry, #panelSample, #panelLog, #formulaRow, #btnWash, #slots',
    explore: () => { if (exam()) setMode('explore'); }, open: openRack,
    pack: () => ({ tubes: state.shelf.tubes.map(keep), now: state.shelf.now, bottle: state.bottle, dirty: state.dirty })
  });
  window.bench = { state, take, pickSlot, K, tubes };   // for the browser checks
}
