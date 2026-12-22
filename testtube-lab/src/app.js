/* Test-tube bench: the hands, the rack, the bottles and the notebook.
   Chemistry comes from TubeKernel, pictures from TubeDraw. All text comes from the JSON block with id "i18n". */
{
  const K = window.TubeKernel, D = window.TubeDraw, I18N = window.OfflineI18n;
  const STR = window.OfflinePack.unpack(JSON.parse(document.getElementById('i18n').textContent));
  const dom = {};
  document.querySelectorAll('[id]').forEach(e => { dom[e.id] = e; });
  const state = { lang: I18N.saved(STR), tubes: Array(6).fill(null), now: 0, bottle: 'naoh', formulas: false };

  // ---------- text ----------
  const t = (key, vars) => I18N.text(STR, state.lang, key, vars);
  function toast(msg) { dom.toast.textContent = msg; dom.toast.classList.add('show'); clearTimeout(toast.timer); toast.timer = setTimeout(() => dom.toast.classList.remove('show'), 3000); }
  function el(tag, props, ...kids) { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k != null)); return e; }
  const show = (e, on) => e.classList.toggle('hidden', !on);
  const FORMULA = { naoh: 'NaOH', ammonia: 'NH₃', hno3: 'HNO₃', hcl: 'HCl', h2so4: 'H₂SO₄', agno3: 'AgNO₃', bano3: 'Ba(NO₃)₂', ki: 'KI', kmno4: 'KMnO₄/H⁺', water: 'H₂O' };
  const CAP = { naoh: '#2f7f8f', ammonia: '#3a6fc4', hno3: '#e0a020', hcl: '#d2622a', h2so4: '#b3261e', agno3: '#4a3a34', bano3: '#7a8a90', ki: '#8a5a2a', kmno4: '#6b1a86', water: '#8fb9c6' };
  const GLASS = { agno3: '#8a4a1c', kmno4: '#6b1a86', ki: '#d9ecef' };   // silver nitrate is kept in brown glass, away from light
  const LIQUID = b => (b === 'kmno4' ? '#7a1f98' : '#bfe0ea');
  const SOLID = { AlOH: 'Al(OH)₃', CrOH: 'Cr(OH)₃', CuOH: 'Cu(OH)₂', ZnOH: 'Zn(OH)₂', PbOH: 'Pb(OH)₂', Fe2OH: 'Fe(OH)₂', Fe3OH: 'Fe(OH)₃', CaOH: 'Ca(OH)₂', CaCO3: 'CaCO₃', CuCO3: 'CuCO₃', ZnCO3: 'ZnCO₃', BaCO3: 'BaCO₃', BaSO4: 'BaSO₄', BaSO3: 'BaSO₃',
    AgCl: 'AgCl', AgBr: 'AgBr', AgI: 'AgI', Ag2CO3: 'Ag₂CO₃', Ag2SO3: 'Ag₂SO₃', Ag2O: 'Ag₂O', Ag2SO4: 'Ag₂SO₄', PbSO4: 'PbSO₄', PbI2: 'PbI₂', PbCl2: 'PbCl₂', CaSO4: 'CaSO₄', CuI: 'CuI', CuO: 'CuO', PbMetal: 'Pb', MnO2: 'MnO₂' };
  const saltName = s => { const [c, a] = s.split('-'); return t('salt', { c: t('i.' + c), a: t('i.' + a) }); };

  // ---------- the tube in hand ----------
  const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cur = () => state.tubes[state.now];
  let falling = [], plumes = [], shaking = 0, heat = null, held = null, squeeze = 0, streaming = null, clock = 0, last = 0, asked = false;

  function take(salt, known) {
    const k = K.tube(salt, Math.random());
    state.tubes[state.now] = { k, salt, known, mix: 1, stood: K.INSOLUBLE.includes(salt) ? 1 : 0, air: {}, fizz: 0, foilFor: 0, idle: 0, log: [{ id: 'take' }], drops: 0 };
    falling = []; plumes = []; held = null; everything();
  }
  const ready = () => { if (!cur()) toast(t('toastEmpty')); return !!cur(); };
  function note(id, what) {   // drops from the same bottle, one after another, are one line
    const L = cur().log, was = L[L.length - 1];
    if (!(id === 'drops' && was.id === 'drops' && was.what === what)) L.push({ id, what });
  }
  const seen = q => { const k = K.look(q.k); return { liquid: k.liquid, haze: k.haze, solids: k.solids.map(s => ({ id: s.id, colour: s.colour, form: s.form, slight: s.slight, brownTop: s.brownTop, much: s.amount < 0.004 ? 'trace' : s.amount < 0.04 ? 'some' : 'lot' })) }; };
  const fizzing = q => q.fizz > 0.05 || (q.k.foil && q.foilFor < 25 && K.settle(q.k).freeOH > 0);
  function breathe(q, out) {   // gas that came off just now
    Object.keys(out).forEach(g => { q.air[g] = 1; });
    const x = (out.CO2 || 0) * 26 + (out.SO2 || 0) * 5 + (out.H2 || 0) * 4;
    if (x) q.fizz = Math.min(1, q.fizz + x);
  }

  function squeezeOnce() {
    const q = cur();
    if (heat || q.k.v + falling.length * K.DROP > D.FULL) { if (!heat) { stopStream(); toast(t('toastFull')); } return; }
    squeeze = 1; falling.push({ y: 0, v: 130, b: state.bottle }); wake();
  }
  function land(b) {
    const q = cur();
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
    note('drops', b); q.log[q.log.length - 1].look = seen(q); renderSeen(); renderLog();
  }
  function startStream() { if (!ready()) return; squeezeOnce(); clearTimeout(streaming); streaming = setTimeout(function more() { squeezeOnce(); if (streaming) streaming = setTimeout(more, 105); }, 420); }
  function stopStream() { clearTimeout(streaming); streaming = null; }
  const catchUp = () => { const f = falling; falling = []; f.forEach(d => land(d.b)); };   // drops still in the air belong to this tube
  function shake() { if (!ready() || heat) return; stopStream(); catchUp(); shaking = calm ? 0.05 : 0.8; const q = cur(); q.stood = 0; q.mix = 1; q.idle = 0; note('shake'); renderHint(); renderLog(); wake(); }
  function warm() { if (!ready() || heat) return; stopStream(); catchUp(); heat = { q: 0, done: false }; note('warm'); wake(); renderHint(); }
  function heated() {
    const q = cur(); breathe(q, K.warm(q.k)); q.hotFor = 0; q.idle = 0; q.log[q.log.length - 1].look = seen(q); renderSeen(); renderLog();
  }
  function addFoil() {
    if (!ready()) return; const q = cur(); if (q.k.foil) { toast(t('toastFoil')); return; }
    catchUp();
    breathe(q, K.dropFoil(q.k)); q.foilFor = 0; note('foil'); q.log[q.log.length - 1].look = seen(q); renderSeen(); renderLog(); wake();
  }
  function wash() { state.tubes[state.now] = null; falling = []; plumes = []; held = null; heat = null; everything(); }
  function pickSlot(n) { if (heat || n === state.now) return; stopStream(); if (cur()) catchUp(); state.now = n; falling = []; plumes = []; held = null; everything(); }
  function hold(id) { held = held && held.id === id ? null : { id, sign: 'none', q: 0, for: 0 }; renderProbes(); wake(); }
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
    [...dom.slots.children].forEach((b, i) => put(b, D.slot(scene, i) - scene.rack.dx / 2, scene.rack.top - 14, scene.rack.dx, 110));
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
      const some = K.look(q.k).solids.length > 0;
      if (q.stood < 1.45 && some) { q.stood = Math.min(1.45, q.stood + (calm ? 9 : dt / 13)); busy = true; }
      if (q.mix < 1) { q.mix = Math.min(1, q.mix + dt * 0.05); busy = true; }
      if (q.fizz > 0.01) { q.fizz *= Math.exp(-dt / 1.7); busy = true; } else q.fizz = 0;
      q.idle += dt; if (q.idle > 14 && !q.k.stood && K.look(q.k).solids.some(s => s.id === 'Fe2OH')) { K.stand(q.k); renderSeen(); } else if (some && !q.k.stood && q.idle < 14) busy = true;
      if (q.shown !== fizzing(q)) renderSeen();
      if (q.k.foil && K.settle(q.k).freeOH > 0 && q.foilFor < 25) { q.foilFor += dt; q.air.H2 = 1; busy = true; }
      Object.keys(q.air).forEach(g => { q.air[g] -= dt / 28; if (q.air[g] <= 0) delete q.air[g]; }); if (Object.keys(q.air).length && held) busy = true;
      if (q.hotFor != null && !heat) { q.hotFor += dt; busy = true; if (q.hotFor > 5) { K.cool(q.k); q.hotFor = null; q.stood = Math.min(q.stood, 0.3); renderSeen(); renderHint(); } }
      if (heat) { heat.q += dt; busy = true; if (!heat.done && heat.q > 1.7) { heat.done = true; heated(); } if (heat.q > 3) { heat = null; renderHint(); } }
    }
    if (held) {
      held.for += dt; busy = true;
      if (held.sign === 'none') { held.sign = sniff(); if (held.sign !== 'none' || (held.for > 1.4 && !held.told)) { held.told = true; renderResult(); } } else held.q = Math.min(1, held.q + dt / 1.1);
    }
    paint();
    if (busy) requestAnimationFrame(tick); else asked = false;
  }
  function paint() {
    const g = scene, q = cur(), c = ctx, up = heat ? D.LIFT * Math.min(1, heat.q / 0.45, (3 - heat.q) / 0.45) : 0, time = calm ? 0 : clock;
    c.clearRect(0, 0, g.w, g.h);
    if (heat) D.lamp(c, g.x, g.desk, true, time);
    const rim = g.rim - up, base = g.base - up;
    c.save();
    if (shaking > 0) { const a = Math.sin(shaking * 34) * 0.1 * Math.min(1, shaking * 3); c.translate(g.x, rim + 20); c.rotate(a); c.translate(-g.x, -rim - 20); }
    if (q) {
      const look = K.look(q.k), H = D.depth(q.k.v);
      D.contents(c, g.x, base, D.R, H, { look, stood: Math.min(1, q.stood), mix: q.mix, time, fine: true });
      if (q.k.foil) D.foil(c, g.x, base, fizzing(q), time);
      if (q.fizz) D.bubbles(c, g.x, base, D.R, H, q.fizz, time);
      if (heat && heat.q > 0.9) D.bubbles(c, g.x, base, D.R, H, 0.22, time);
      plumes.forEach(p => D.plume(c, g.x, base - H, base, D.R, p.col, p.q));
    }
    D.glass(c, g.x, rim, base, D.R); D.peg(c, g.x, rim + 34, g.w); c.restore();
    const away = held || heat;
    if (!away) D.dropper(c, g.x, g.rim - 4, LIQUID(state.bottle), FORMULA[state.bottle], squeeze, squeeze);
    falling.forEach(f => D.bead(c, g.x, g.rim - 2 + f.y, LIQUID(f.b)));
    if (held) D.probe(c, g, rim, held.id, held.sign, held.q, time);
    D.rackBack(c, g);
    state.tubes.forEach((v, i) => { if (i !== state.now) D.small(c, g, i, v && { look: K.look(v.k), v: v.k.v, stood: Math.min(1, v.stood), mix: v.mix }); });
    D.rackFront(c, g, state.now);
  }

  // ---------- panels ----------
  function dab(color) { const i = el('i', { className: 'dab' }); i.style.background = color; return i; }
  function describe(l) {   // one line for the notebook
    const s = l.solids.map(q => t('c.' + q.colour) + ', ' + t('f.' + q.form)).join('; ');
    return t('lblLiquid') + ': ' + t('c.' + l.liquid) + '. ' + t('lblSolid') + ': ' + (s || (l.haze ? t('cloudy') : t('noSolid'))) + '.';
  }
  function renderSeen() {
    const q = cur(); dom.seen.textContent = '';
    if (!q) { dom.seen.append(el('p', { className: 'note', textContent: t('tubeEmpty') })); return; }
    const l = seen(q), row = (name, ...v) => dom.seen.append(el('div', {}, el('dt', { textContent: name }), el('dd', {}, ...v)));
    row(t('lblLiquid'), dab(D.LIQUID[l.liquid][0]), t('c.' + l.liquid));
    if (!l.solids.length) row(t('lblSolid'), t(l.haze ? 'cloudy' : 'noSolid'));
    l.solids.forEach(s => row(t('lblSolid'), dab(D.tint(s)), [t('c.' + s.colour), t('f.' + s.form), t(s.slight ? 'slight' : 'a.' + s.much)].concat(s.brownTop ? t('brownTop') : []).join(', '), state.formulas ? el('span', { className: 'formula-name num', textContent: SOLID[s.id] }) : null));
    q.shown = fizzing(q); if (q.shown) row(t('lblGas'), t('gasFizz'));
  }
  function renderHint() { const q = cur(); dom.hint.textContent = !q ? '' : q.hotFor != null || heat ? t('hintHot') : q.mix < 0.75 ? t('hintUnshaken') : t('hintStart'); show(dom.hint, !!q); }
  function renderLog() {
    const q = cur(); dom.log.textContent = '';
    if (!q) { dom.log.append(el('li', { textContent: t('logEmpty') })); return; }
    q.log.forEach(o => dom.log.append(el('li', { textContent: o.id === 'take' ? t('logTake', { s: q.known ? saltName(q.salt) : t('unknown') }) : o.id === 'drops' ? t('logDrops', { b: t('b.' + o.what) }) : t({ shake: 'logShake', warm: 'logWarm', foil: 'logFoil' }[o.id]) }, o.look ? el('span', { textContent: describe(o.look) }) : null)));
    renderHint();
  }
  function renderResult() {
    const h = held, on = h && (h.sign !== 'none' || h.told);
    dom.result.textContent = !on ? '' : h.sign !== 'none' ? t('r.' + h.id + '.' + h.sign) : t(cur() ? 'r.wait' : 'r.none'); dom.result.classList.toggle('none', !on || h.sign === 'none');
  }
  const STRIP = { redLitmus: '#e0567a', blueLitmus: '#5b74d6', limewater: '#d3eaf0', manganatePaper: '#7c2a9a', litSplint: '#ff9a1e', glowingSplint: '#ff5a14', ammoniaRod: '#bcdde8' };
  function renderProbes() {
    dom.probes.replaceChildren(...Object.keys(STRIP).map(id => { const i = el('i'); i.style.background = STRIP[id]; const b = el('button', { className: 'btn', onclick: () => hold(id) }, i, t('p.' + id)); b.setAttribute('aria-pressed', !!held && held.id === id); return b; }));
    renderResult();
  }
  const bottleSvg = b => `<svg viewBox="0 0 34 46" aria-hidden="true"><rect x="12" y="0" width="10" height="9" rx="3" fill="${CAP[b]}"/><rect x="10" y="8" width="14" height="5" rx="1.5" fill="${CAP[b]}"/><path d="M11 13h12v3c7 2 9 5 9 10v15a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V26c0-5 2-8 9-10z" fill="${GLASS[b] || '#e3f2f5'}" stroke="#8fa9ad"/><rect x="5" y="26" width="24" height="12" rx="1.5" fill="#fffdf4"/><rect x="5" y="26" width="24" height="3.4" fill="${CAP[b]}"/><path d="M6 20c2-2 4-2 5-3" stroke="#fff" stroke-width="1.6" fill="none" opacity=".8"/></svg>`;
  function renderShelf() {
    const at = dom.shelf.scrollLeft;
    dom.shelf.replaceChildren(...Object.keys(FORMULA).map(b => { const x = el('button', { className: 'bottle ' + b, onclick: () => { state.bottle = b; [...dom.shelf.children].forEach(c => c.setAttribute('aria-pressed', c === x)); if (held) { held = null; renderProbes(); } wake(); } }); x.innerHTML = bottleSvg(b); x.append(el('b', { className: 'num', textContent: FORMULA[b] }), t('b.' + b)); x.setAttribute('aria-pressed', b === state.bottle); return x; }));
    dom.shelf.scrollLeft = at;
  }
  function renderSample() {
    const n = state.now + 1, q = cur(), was = dom.selPreset.value;
    dom.sampleTitle.textContent = t('sampleTitle', { n }); dom.logTitle.textContent = t('logTitle', { n });
    dom.selPreset.replaceChildren(...Object.keys(K.SHELF).map(c => el('optgroup', { label: t('i.' + c) }, ...K.SHELF[c].map(a => new Option(saltName(c + '-' + a), c + '-' + a)))));
    if (q && !q.known) dom.selPreset.prepend(new Option(t('unknown'), ''));   // the list must not hint at the answer
    dom.selPreset.value = q ? (q.known ? q.salt : '') : was || 'Cu-SO4';
    show(dom.btnReveal, !!q && !q.known);
    [...dom.slots.children].forEach((b, i) => { b.setAttribute('aria-label', t(state.tubes[i] ? 'slotLabel' : 'slotEmpty', { n: i + 1 })); b.setAttribute('aria-pressed', i === state.now); });
  }
  function everything() { renderSample(); renderSeen(); renderProbes(); renderLog(); renderHint(); wake(); }
  function applyLanguage() { I18N.apply(STR, state.lang); document.title = I18N.plain(STR, state.lang, 'appTitle'); renderShelf(); everything(); }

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
    dom.btnUnknown.onclick = () => take(K.UNKNOWNS[Math.floor(Math.random() * K.UNKNOWNS.length)], false);
    dom.btnReveal.onclick = () => { const q = cur(); q.known = true; toast(t('answerIs', { s: saltName(q.salt) })); everything(); };
    dom.chkFormula.onchange = () => { state.formulas = dom.chkFormula.checked; renderSeen(); };
    window.addEventListener('blur', stopStream); document.addEventListener('visibilitychange', stopStream);
    new ResizeObserver(resize).observe(dom.bench); if (document.fonts && document.fonts.ready) document.fonts.ready.then(resize);
  }
  for (let i = 0; i < 6; i++) dom.slots.append(el('button', { className: 'hit', onclick: () => pickSlot(i) }));
  document.body.dataset.mode = 'explore';
  I18N.menu(dom.langSelect, STR, state.lang);
  bind(); I18N.apply(STR, state.lang); renderShelf(); dom.selPreset.value = 'Cu-SO4';
  take('Cu-SO4', true); resize(); applyLanguage();
  window.bench = { state, take, pickSlot, K };   // for the browser checks
}
