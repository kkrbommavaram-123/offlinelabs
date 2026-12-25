/* Precision Titration & pH Bench: UI, renderer and Practical Mode.
   All chemistry comes from TitrationKernel (kernel.js); this file never computes pH itself.
   All UI text comes from the JSON block with id "i18n". */
(function () {
  const K = window.TitrationKernel;
  const STR = window.OfflinePack.unpack(JSON.parse(document.getElementById('i18n').textContent));
  const I18N = window.OfflineI18n;  // language list, direction, text lookup (shared/i18n.js)
  const $ = id => document.getElementById(id);

  // Practical Mode follows the CBSE Class XI acid-base practicals: a standard solution is pipetted
  // into the flask and the molarity of the solution in the burette is found (n1M1V1 = n2M2V2).
  // Standard 0.100 M and a 10.00 mL pipette follow common lab manuals (a guess; teachers vary).
  const EXAM_SYSTEMS = {
    oxalic: { std: 0.1, lo: 0.08, hi: 0.12, label: 0.1, ind: 'phenolphthalein' },
    carbonate: { std: 0.1, lo: 0.08, hi: 0.12, label: 0.1, ind: 'methyl_orange' }
  };
  const PIPETTE_ML = 10;
  const PARALLAX_ML = 0.2;   // reading shift at full eye offset (guess for a 50 mL burette)
  const DROP_ML = 0.05;
  const FORM_IDS = ['predVol', 'inInit', 'inFinal', 'inEndV', 'inMeanV', 'selN1', 'selN2', 'inpCalcMolarity'];

  const state = {
    lang: I18N.DEFAULT,
    mode: 'explore',
    systemId: 'oxalic',
    indicatorId: 'phenolphthalein',
    analyteConc: 0.1,
    analyteVol: 10,
    titrantConc: 0.1,
    buretteStart: 0,
    volumeAdded: 0,
    eye: 0,
    phMeterOn: true,
    noiseOn: false,
    showDerivative: false,
    showIdeal: false,
    flowRate: 0,
    isPouring: false,
    truePH: 7, displayPH: 7, dpHdV: 0,
    tracePoints: [],
    exploreLedger: [],
    exam: null,
    drops: [], plumes: [], ripples: [],
    stirAngle: 0, valveAngle: 0, dropTimer: 0,
    plotHoverX: null
  };

  const dom = {};
  document.querySelectorAll('[id]').forEach(el => { dom[el.id] = el; });

  // ---------- text ----------
  const t = (key, vars) => I18N.text(STR, state.lang, key, vars);
  const iso = s => I18N.isolate(s, state.lang);  // for numbers and formulas joined to translated text
  const showSheet = window.OfflineSheet.start({ t: (key, vars) => t(key, vars), data: () => sheetData() });
  const showTest = window.OfflineTest.start({   // a teacher's test (shared/testmode.js)
    name: 'titration', practicals: /*@UNKNOWNS@*/, t: (key, vars) => t(key, vars), exam: () => state.exam, data: () => sheetData(), notes: () => analyse().lines,
    make: () => ({}), begin: (id, h) => newUnknown(id, h),
    score: () => [[t('lblSubmitMolarity'), iso(state.exam.result.M.toFixed(4)), iso(state.exam.trueConc.toFixed(4)), iso(analyse().err.toFixed(2) + '%')]]
  });
  function toast(msg) {
    dom.toast.textContent = msg;
    dom.toast.classList.add('show');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => dom.toast.classList.remove('show'), 2400);
  }
  const f2 = x => x.toFixed(2);
  const shortName = id => K.SUBSTANCES[K.SYSTEMS[id].analyte].formula + ' + ' + K.SUBSTANCES[K.SYSTEMS[id].titrant].formula;
  const indName = id => t(K.INDICATORS[id].i18n).split(' (')[0];

  // ---------- parameters of whatever is on the bench ----------
  function P() {
    if (state.mode === 'exam') {
      const e = state.exam;
      return { sys: e.systemId, Ca: e.standardConc, Va: e.analyteVol, Ct: e.trueConc, ind: e.indicatorId };
    }
    return { sys: state.systemId, Ca: state.analyteConc, Va: state.analyteVol, Ct: state.titrantConc, ind: state.indicatorId };
  }
  const reading = () => state.buretteStart + state.volumeAdded;
  const meterOn = () => state.phMeterOn;

  // ---------- simulation ----------
  // Numbers and graph are refreshed by the animation loop, at most ten times a second.
  let stale = false, refreshed = 0;
  function refresh(now) {
    if (!stale || now - refreshed < 100) return;
    stale = false; refreshed = now;
    updateReadouts();
    drawPlot();
  }

  function recompute(record) {
    const p = P();
    const V = state.volumeAdded;
    state.truePH = K.pH(p.sys, p.Ca, p.Va, p.Ct, V);
    state.dpHdV = K.slope(p.sys, p.Ca, p.Va, p.Ct, V);
    const noise = state.noiseOn ? (Math.random() - 0.5) * 0.04 : 0;
    state.displayPH = Math.max(0, Math.min(14, state.truePH + noise));
    if (state.mode === 'explore' && (record || !state.tracePoints.length)) {
      const last = state.tracePoints[state.tracePoints.length - 1];
      if (!last || Math.abs(last.v - V) >= 0.02 || Math.abs(last.ph - state.truePH) >= 0.04) {
        state.tracePoints.push({ v: V, ph: state.displayPH, d: state.dpHdV });
      }
    }
    stale = true;
  }

  function dispense(vol) {
    const avail = 50 - reading();
    if (avail <= 1e-9) { setFlow(0); stopPour(); toast(t('toastEmpty')); return; }
    let a = vol;
    if (state.noiseOn && vol <= 0.1) a *= 0.96 + Math.random() * 0.08;
    a = Math.min(a, avail);
    const p = P();
    // Colour where the drop lands, before swirling mixes it in.
    const lp = K.localPH(p.sys, p.Ca, p.Va, p.Ct, state.volumeAdded, a, 0.5);
    state.volumeAdded += a;
    recompute(true);
    state.drops.push({ y: 0, vy: 1.5, r: 2.6 * Math.min(1.5, Math.max(0.6, vol * 12)), rgb: K.indicatorRGB(p.ind, lp) });
  }

  function landDrop(d) {
    const sensitivity = Math.min(1, Math.abs(state.dpHdV) / 3.5);
    const maxLife = 0.45 + sensitivity * 1.65;
    state.plumes.push({ life: maxLife, maxLife, angle: Math.random() * Math.PI * 2, radius: 6 + Math.random() * 5, rgb: d.rgb });
    state.ripples.push({ r: 2, alpha: 0.7 });
  }

  function resetBench(start) {
    state.buretteStart = start || 0;
    state.volumeAdded = 0;
    state.tracePoints = [];
    state.drops = []; state.plumes = []; state.ripples = [];
    setFlow(0);
    recompute(true);
  }

  function setFlow(rate) {
    state.flowRate = rate;
    dom.flowSelector.querySelectorAll('.seg-btn').forEach(b => b.classList.toggle('active', Number(b.dataset.flow) === rate));
  }
  function stopPour() { state.isPouring = false; dom.btnPour.classList.remove('pouring'); }

  // ---------- readouts ----------
  function updateReadouts() {
    const p = P();
    const exam = state.mode === 'exam';
    if (!meterOn()) { dom.oledPHVal.textContent = '--.--'; dom.oledPHVal.classList.add('off'); }
    else { dom.oledPHVal.textContent = f2(state.displayPH); dom.oledPHVal.classList.remove('off'); }
    if (exam) { dom.oledVolVal.textContent = t('readScale'); dom.oledVolVal.classList.add('off'); }
    else { dom.oledVolVal.textContent = f2(Math.max(0, Math.min(50, reading() - state.eye * PARALLAX_ML))) + ' mL';  // what this eye level would read
      dom.oledVolVal.classList.remove('off'); }
    dom.systemBadge.textContent = shortName(p.sys);
    dom.totalVolBadge.textContent = 'V_total = ' + f2(p.Va + state.volumeAdded) + ' mL';
    const ind = K.INDICATORS[p.ind];
    dom.indSwatch.style.background = ind.band + '33';
    dom.indSwatch.style.borderColor = ind.band;
    if (!exam) renderSpecies(p);
    if (state.plotHoverX === null) {
      const x = exam ? '' : 'V: ' + f2(state.volumeAdded) + ' mL | ';
      dom.hoverReadout.textContent = x + 'pH: ' + (meterOn() ? f2(state.displayPH) : '--.--');
    }
  }

  const SPECIES_COLORS = ['#c4126a', '#a86200', '#0d7f92', '#5b4bb5'];
  function renderSpecies(p) {
    const sp = K.species(p.sys, state.truePH);
    dom.speciesTrack.textContent = '';
    dom.speciesLegend.textContent = '';
    sp2(sp || K.strongShares(p.sys, p.Ca, p.Va, p.Ct, state.volumeAdded));
    function sp2(list) {
      list.forEach((s, i) => {
        const pct = Math.max(0, Math.min(100, s.value * 100));
        const seg = document.createElement('div');
        seg.className = 'species-seg';
        seg.style.width = pct.toFixed(2) + '%';
        seg.style.background = SPECIES_COLORS[i] || '#64748b';
        if (pct >= 12) seg.textContent = pct.toFixed(1) + '%';
        dom.speciesTrack.appendChild(seg);
        const leg = document.createElement('span');
        const sw = document.createElement('span');
        sw.className = 'swatch'; sw.style.background = SPECIES_COLORS[i] || '#64748b';
        const b = document.createElement('strong'); b.textContent = pct.toFixed(1) + '%';
        leg.append(sw, s.name + ': ', b);
        dom.speciesLegend.appendChild(leg);
      });
    }
  }

  function renderExploreLedger() {
    const tb = dom.exploreLedgerBody;
    tb.textContent = '';
    if (!state.exploreLedger.length) { tb.appendChild(msgRow(t('noReadings'), 4)); return; }
    state.exploreLedger.forEach((r, i) => tb.appendChild(row([state.exploreLedger.length - i, f2(r.vol), f2(r.ph), f2(r.d)])));
  }
  function row(cells) {
    const tr = document.createElement('tr');
    cells.forEach(c => { const td = document.createElement('td'); td.textContent = c; tr.appendChild(td); });
    return tr;
  }
  function msgRow(text, span) {
    const tr = document.createElement('tr'); const td = document.createElement('td');
    td.colSpan = span; td.textContent = text; td.style.textAlign = 'center'; td.style.color = 'var(--muted)';
    tr.appendChild(td); return tr;
  }

  function onRecord() {
    if (!meterOn()) { toast(t('toastMeterOff')); return; }
    if (state.mode === 'exam') {
      const e = state.exam;
      if (e.step !== 2) { toast(t('toastNotMeasuring')); return; }
      const pts = e.points[e.trials.length] || (e.points[e.trials.length] = []);
      pts.push({ v: Math.round(state.volumeAdded / 0.01) * 0.01, ph: state.displayPH });
      renderExam();
      drawPlot();
    } else {
      state.exploreLedger.unshift({ vol: state.volumeAdded, ph: state.displayPH, d: state.dpHdV });
      renderExploreLedger();
    }
    toast(t('toastRecorded'));
  }

  // ---------- Practical Mode ----------
  function newUnknown(chosen, given) {
    const ids = Object.keys(EXAM_SYSTEMS);
    const sys = EXAM_SYSTEMS[chosen] ? chosen : ids[Math.floor(Math.random() * ids.length)];
    const x = EXAM_SYSTEMS[sys];
    state.exam = {
      id: sys, run: Math.random(),
      systemId: sys,
      standardConc: x.std,
      trueConc: given ? given.trueConc : Number((x.lo + Math.random() * (x.hi - x.lo)).toFixed(4)),
      labelConc: x.label,
      analyteVol: PIPETTE_ML,
      indicatorId: x.ind,
      step: 0, maxStep: 0,
      pred: null,
      trials: [], points: [[]],
      logged: false,
      result: null,
      form: {}
    };
    FORM_IDS.forEach(id => { dom[id].value = /^selN/.test(id) ? '1' : ''; });
    document.querySelectorAll('input[name=predPH]').forEach(r => { r.checked = false; });
    resetBench(0);
    renderExam();
  }

  function startTrial() {
    const e = state.exam;
    e.logged = false;
    e.points[e.trials.length] = [];
    dom.inInit.value = ''; dom.inFinal.value = '';
    e.form.inInit = ''; e.form.inFinal = '';
    // Students rarely fill exactly to zero, and rarely start with their eye level.
    const start = 0.1 + Math.random() * 1.3;
    state.eye = (Math.random() < 0.5 ? -1 : 1) * (0.35 + Math.random() * 0.45);
    dom.rngEye.value = state.eye;
    resetBench(start);
    renderExam();
  }

  function goStep(i) {
    const e = state.exam;
    if (i > e.maxStep) { if (e.step === 2) toast(t('toastThree')); return; }
    e.step = i;
    renderExam();
    drawPlot();
    toTop();
  }

  // On a phone the panels stack and change order with each step, so bring the new step into view.
  function toTop() { if (window.innerWidth <= 1020) window.scrollTo(0, 0); }

  function lockPredictions() {
    const r = document.querySelector('input[name=predPH]:checked');
    const v = parseFloat(dom.predVol.value);
    if (!r || !(v > 0)) { toast(t('toastPredict')); return; }
    const e = state.exam;
    e.pred = { ph: r.value, ind: dom.predInd.value, vol: v };
    dom.cfgInd.value = e.pred.ind;
    e.maxStep = Math.max(e.maxStep, 1);
    goStep(1);
  }

  function setupBench() {
    const e = state.exam;
    e.indicatorId = dom.cfgInd.value;
    state.phMeterOn = dom.cfgMeter.checked;
    e.maxStep = Math.max(e.maxStep, 2);   // the graph and the calculation open after three trials
    e.step = 2;
    startTrial();
    resizeCanvases();
    toTop();
  }

  function logTrial() {
    const e = state.exam;
    if (e.logged) { toast(t('toastAlreadyLogged')); return; }
    const a = parseFloat(dom.inInit.value), b = parseFloat(dom.inFinal.value);
    if (!(a >= 0 && a <= 50 && b >= 0 && b <= 50)) { toast(t('toastNeedReadings')); return; }
    if (b <= a) { toast(t('toastFinalLower')); return; }
    e.trials.push({ init: a, fin: b, trueInit: state.buretteStart, trueFin: reading(), ind: e.indicatorId });
    e.logged = true;
    if (e.trials.length > 2) e.maxStep = 4;
    toast(t('toastLogged'));
    renderExam();
  }

  const { concordantPair } = K;

  function plotPoints() {
    const e = state.exam;
    if (e.step <= 2) return e.points[e.trials.length] || [];
    let best = [];
    e.points.forEach(p => { if (p && p.length > best.length) best = p; });
    return best;
  }

  function steepest(pts) {
    const s = pts.slice().sort((a, b) => a.v - b.v);
    let m = null;
    for (let i = 1; i < s.length; i++) {
      const dv = s[i].v - s[i - 1].v;
      if (dv <= 0) continue;
      const d = Math.abs(s[i].ph - s[i - 1].ph) / dv;
      if (!m || d > m.d) m = { a: s[i - 1].v, b: s[i].v, d };
    }
    return m;
  }

  function renderExam() {
    const e = state.exam;
    if (!e) return;
    document.body.dataset.step = e.step;
    dom.examSystemName.textContent = shortName(e.systemId);
    const sx = K.SYSTEMS[e.systemId];
    dom.examAnalyteVol.textContent = f2(e.analyteVol) + ' mL, ' + e.standardConc.toFixed(3) + ' M ' + K.SUBSTANCES[sx.analyte].formula;
    dom.examTitrantConc.textContent = K.SUBSTANCES[sx.titrant].formula + ', ? M';
    dom.labelConc.textContent = e.labelConc.toFixed(2) + ' M';
    dom.stepper.querySelectorAll('.step').forEach(b => {
      const i = Number(b.dataset.step);
      b.classList.toggle('active', i === e.step);
      b.classList.toggle('done', i < e.maxStep && i !== e.step);
      b.disabled = i > e.maxStep;
    });
    for (let i = 0; i < 5; i++) dom['st' + i].classList.toggle('hidden', i !== e.step);
    if (e.pred) {
      dom.btnLock.disabled = true;
      document.querySelectorAll('#st0 input, #st0 select').forEach(x => { x.disabled = true; });
    } else {
      dom.btnLock.disabled = false;
      document.querySelectorAll('#st0 input, #st0 select').forEach(x => { x.disabled = false; });
    }

    // Measure table
    const tb = dom.trialTableBody;
    tb.textContent = '';
    if (!e.trials.length) tb.appendChild(msgRow(t('noTrials'), 4));
    e.trials.forEach((tr, i) => tb.appendChild(row([(i === 0 ? t('trialRough') : t('trialN', { n: i + 1 })), f2(tr.init), f2(tr.fin), f2(tr.fin - tr.init)])));
    dom.curTrialLabel.textContent = e.logged ? '–' : (e.trials.length === 0 ? t('trialRough') : t('trialN', { n: e.trials.length + 1 }));
    dom.inInit.disabled = dom.inFinal.disabled = dom.btnLogTrial.disabled = e.logged;
    const a = parseFloat(dom.inInit.value), b = parseFloat(dom.inFinal.value);
    dom.curTitre.textContent = (a >= 0 && b > a) ? f2(b - a) : '–';
    const pair = concordantPair(e.trials);
    dom.concLine.textContent = e.trials.length < 2 ? '' : pair ? t('concYes', { a: pair[0] + 1, b: pair[1] + 1 }) : t('concNo');
    dom.concLine.className = 'note' + (pair ? ' ok' : '');
    const n = (e.points[e.trials.length] || []).length;
    dom.ptCount.textContent = meterOn() ? t('ptCount', { n }) : '';

    // Plot hint
    const pts = plotPoints();
    const st = steepest(pts);
    dom.plotHint.textContent = pts.length < 2 ? t('plotNone') : st ? t('plotHint', { a: f2(st.a), b: f2(st.b) }) : '';

    // Result
    if (e.result) { renderResult(); dom.afterSubmit.classList.remove('hidden'); }
    else { dom.examFeedback.classList.add('hidden'); dom.afterSubmit.classList.add('hidden'); }
    showSheet(e.result ? e.systemId : null);
    showTest();
  }

  function phClass(p) { return p < 6.5 ? 'acid' : p > 7.5 ? 'base' : 'neutral'; }
  const PH_WORD = { acid: 'optAcidic', neutral: 'optNeutral', base: 'optBasic' };

  function submitExam() {
    const e = state.exam;
    const M = parseFloat(dom.inpCalcMolarity.value);
    const Vm = parseFloat(dom.inMeanV.value);
    const n1 = Number(dom.selN1.value), n2 = Number(dom.selN2.value);
    if (!(M > 0) || !(Vm > 0)) { toast(t('toastInvalidNum')); return; }
    e.result = { M, Vm, n1, n2 };
    renderExam();
  }

  // Everything needed for the feedback and the lab sheet, computed from the kernel.
  function analyse() {
    const e = state.exam, r = e.result;
    const { systemId: sys, standardConc: Ca, analyteVol: Va, trueConc: Ct } = e;
    const eq = K.signalledEq(sys, Ca, Va, Ct, e.indicatorId);
    const out = { eq, err: (r.M - Ct) / Ct * 100, lines: [] };
    const L = out.lines;
    // Judge the two trials that agree. The rough one overshoots on purpose, so it counts only when it is all there is.
    const pair = concordantPair(e.trials);
    const used = pair ? [e.trials[pair[0]], e.trials[pair[1]]] : e.trials.length > 1 ? e.trials.slice(1) : e.trials;
    const mean = f => used.reduce((s, x) => s + f(x), 0) / used.length;
    if (used.length) {
      const dRead = mean(K.misread);
      L.push(t('fbReading', { d: Math.abs(dRead) < 0.005 ? '0.00' : (dRead > 0 ? '+' : '') + f2(dRead) }));
      e.trials.forEach((x, i) => { if (Math.abs(K.misread(x)) > K.WROTE) L.push(t('fbWrote', { r: i + 1, a: f2(x.trueFin - x.trueInit) + ' mL', b: f2(x.fin - x.init) + ' mL' })); });
      const dEnd = mean(x => (x.trueFin - x.trueInit) - K.signalledEq(sys, Ca, Va, Ct, x.ind || e.indicatorId).V);
      L.push(t('fbEndpoint', { d: f2(Math.abs(dEnd)), dir: t(dEnd >= 0 ? 'dirAfter' : 'dirBefore') }));
    }
    const ind = K.INDICATORS[e.indicatorId], vInd = K.volumeAtPH(sys, Ca, Va, Ct, ind.seen || ind.pKIn, 50);
    L.push(vInd == null ? t('fbIndNone', { ind: indName(e.indicatorId) })
      : t('fbIndicator', { ind: indName(e.indicatorId), d: f2(Math.abs(vInd - eq.V)), v: f2(eq.V) }));
    // n1M1V1 = n2M2V2 means moles in burette / moles in flask = n1 / n2, which must equal eq.n
    if (Math.abs(r.n1 / r.n2 - eq.n) > 1e-9) L.push(t('fbN', { n: eq.n }));
    // The mean of three close trials is fair too, so only a V₂ clearly outside them is pointed out.
    const vMean = mean(x => x.fin - x.init);
    if (pair && Math.abs(r.Vm - vMean) > 0.1) L.push(t('fbMeanV', { a: f2(r.Vm), b: f2(vMean) }));
    if (!pair) L.unshift(t(e.trials.length ? 'concNo' : 'noTrials'));
    out.proved = K.proved(e.trials, r, eq.n, Ca, Va);
    const mOwn = r.n1 * Ca * Va / (r.n2 * r.Vm);
    if (Math.abs(r.M - mOwn) / mOwn > 0.01) L.push(t('fbMath', { v: f2(r.Vm), a: r.n1, b: r.n2, m: mOwn.toFixed(4) }));
    const endV = parseFloat(e.form.inEndV), rise = steepest(plotPoints());
    if (endV >= 0 && rise) L.push(t('fbEndV', { v: f2(endV), a: f2(rise.a), b: f2(rise.b) }));
    if (e.pred) {
      // The predictions were made for the practical itself, before an indicator was put in the flask.
      const aim = K.signalledEq(sys, Ca, Va, Ct, EXAM_SYSTEMS[sys].ind);
      L.push(t('fbPredPH', { a: t(PH_WORD[e.pred.ph]), p: f2(aim.pH), b: t(PH_WORD[phClass(aim.pH)]) }));
      const good = Object.keys(K.INDICATORS).filter(id => {
        const q = K.signalledEq(sys, Ca, Va, Ct, id);
        const v = K.volumeAtPH(sys, Ca, Va, Ct, K.INDICATORS[id].pKIn, 50);
        return v != null && Math.abs(v - q.V) <= Math.max(0.1, 0.01 * q.V);  // within 1% of the titre (a judgement call)
      }).map(indName);
      L.push(t('fbPredInd', { a: indName(e.pred.ind), list: good.join(state.lang === 'ar' ? '، ' : ', ') || '—' }));
      L.push(t('fbPredVol', { a: f2(e.pred.vol), b: f2(aim.n * Ca * Va / e.labelConc) }));
    }
    return out;
  }

  function renderResult() {
    const e = state.exam, r = e.result, a = analyse();
    const abs = Math.abs(a.err), good = abs <= 1 && a.proved;   // a right number alone is not good work
    const box = dom.examFeedback;
    box.className = 'feedback-box ' + (good ? 'pass' : abs <= 3 ? 'warn' : 'fail');
    box.textContent = '';
    const grid = document.createElement('div');
    grid.className = 'feedback-grid';
    [[t('fbTrue'), e.trueConc.toFixed(4) + ' M'], [t('fbCalc'), r.M.toFixed(4) + ' M'], [t('fbErr'), (a.err >= 0 ? '+' : '') + a.err.toFixed(2) + '%']].forEach(([k, v]) => {
      const d = document.createElement('div');
      const kk = document.createElement('div'); kk.style.fontSize = '14px'; kk.textContent = k;
      const vv = document.createElement('strong'); vv.className = 'num'; vv.textContent = v;
      d.append(kk, vv); grid.appendChild(d);
    });
    box.appendChild(grid);
    if (good) { const p = document.createElement('div'); p.textContent = t('fbExcellent'); box.appendChild(p); }
    const ul = document.createElement('ul');
    a.lines.forEach(l => { const li = document.createElement('li'); li.textContent = l; ul.appendChild(li); });
    box.appendChild(ul);
  }

  // The finished practical for the printed sheet (shared/sheet.js)
  function sheetData() {
    const e = state.exam, r = e.result, endV = parseFloat(e.form.inEndV);
    return {
      id: e.systemId, title: t('examTitle'), aim: t('examInstructions'),
      notes: [
        t('metaSystem') + ': ' + iso(shortName(e.systemId)) + '. ' + t('lblIndicator') + ': ' + indName(e.indicatorId),
        t('metaAnalyteVol') + ': ' + iso(dom.examAnalyteVol.textContent) + '. ' + t('metaTitrantConc') + ': ' + iso(dom.examTitrantConc.textContent)
      ],
      tables: [{ heads: ['colTrial', 'colInit', 'colFinal', 'colTitre'].map(k => t(k)), rows: e.trials.map((x, i) => [i + 1, f2(x.init), f2(x.fin), f2(x.fin - x.init)]) }],
      graphs: plotPoints().length > 1 ? [dom.plotCanvas.toDataURL()] : [],
      calc: [t('calcText'), t('calcN'), iso('n\u2081 = ' + r.n1 + ', n\u2082 = ' + r.n2), endV >= 0 && t('lblEndV') + ': ' + iso(f2(endV))],
      results: [[[t('lblMeanV'), iso(f2(r.Vm))], [t('lblSubmitMolarity'), iso(r.M.toFixed(4))]], [[t('fbTrue'), iso(e.trueConc.toFixed(4) + ' M')], [t('fbErr'), iso(analyse().err.toFixed(2) + '%')]]]
    };
  }
  function labSheet() {
    const e = state.exam, r = e.result, a = analyse();
    const lines = [
      t('appTitle'), '',
      t('metaSystem') + ': ' + iso(shortName(e.systemId)),
      t('metaAnalyteVol') + ': ' + iso(dom.examAnalyteVol.textContent),
      t('metaTitrantConc') + ': ' + iso(dom.examTitrantConc.textContent),
      t('lblIndicator') + ': ' + indName(e.indicatorId), '',
      [t('colTrial'), t('colInit'), t('colFinal'), t('colTitre')].join('\t')
    ];
    e.trials.forEach((x, i) => lines.push([i + 1, f2(x.init), f2(x.fin), f2(x.fin - x.init)].join('\t')));
    const endV = parseFloat(e.form.inEndV);
    if (endV >= 0) lines.push('', t('lblEndV') + ': ' + iso(f2(endV)));
    lines.push('', t('calcText'), t('calcN'), t('lblMeanV') + ': ' + iso(f2(r.Vm) + ' mL'), iso('n\u2081 = ' + r.n1 + ', n\u2082 = ' + r.n2),
      t('fbCalc') + ': ' + iso(r.M.toFixed(4) + ' M'), t('fbTrue') + ': ' + iso(e.trueConc.toFixed(4) + ' M'),
      t('fbErr') + ': ' + iso(a.err.toFixed(2) + '%'), '');
    a.lines.forEach(l => lines.push('- ' + l));
    return lines.join('\n');
  }

  // ---------- language ----------
  function populateSelects() {
    const sysVal = state.systemId;
    dom.selSystem.textContent = '';
    Object.keys(K.SYSTEMS).forEach(id => dom.selSystem.appendChild(new Option(t(K.SYSTEMS[id].i18n), id)));
    dom.selSystem.value = sysVal;
    ['selIndicator', 'predInd', 'cfgInd'].forEach(sid => {
      const keep = dom[sid].value;
      dom[sid].textContent = '';
      Object.keys(K.INDICATORS).forEach(id => dom[sid].appendChild(new Option(t(K.INDICATORS[id].i18n), id)));
      dom[sid].value = keep || 'phenolphthalein';
    });
    dom.selIndicator.value = state.indicatorId;
    if (state.exam) {
      if (state.exam.pred) dom.predInd.value = state.exam.pred.ind;
      dom.cfgInd.value = state.exam.indicatorId;
    }
  }

  function applyTranslations() {
    I18N.apply(STR, state.lang);
    document.title = I18N.plain(STR, state.lang, 'appTitle');
    populateSelects();
    renderExploreLedger();
    renderExam();
    updateReadouts();
    drawPlot();
  }

  function showMode() {
    document.body.dataset.mode = state.mode;
    const exam = state.mode === 'exam';
    dom.tabExplore.classList.toggle('active', !exam);
    dom.tabExam.classList.toggle('active', exam);
    dom.tabExplore.setAttribute('aria-pressed', !exam); dom.tabExam.setAttribute('aria-pressed', exam);
    ['panelExplore', 'panelExploreLedger', 'panelSpecies', 'wrapIdealCurve', 'wrapDeriv', 'wrapPhMeter', 'btnOneMl'].forEach(id => dom[id].classList.toggle('hidden', exam));
    dom.panelExam.classList.toggle('hidden', !exam);
  }
  // The burette and the eye level of the practical wait in state.exam.bench while Explore Mode uses the bench.
  const benchNow = () => ({ volumeAdded: state.volumeAdded, buretteStart: state.buretteStart, eye: state.eye, phMeterOn: state.phMeterOn });
  function useBench(b) {
    resetBench(b.buretteStart);
    Object.assign(state, b);
    dom.rngEye.value = state.eye;
    recompute(false);
  }
  function setMode(mode) {
    if (state.mode === 'exam' && state.exam) state.exam.bench = benchNow();
    state.mode = mode;
    showMode();
    if (mode === 'exam') {
      if (!state.exam) newUnknown();
      else if (state.exam.bench) useBench(state.exam.bench);
      else resetBench(0);
    } else {
      state.phMeterOn = dom.chkPhMeter.checked;
      state.eye = 0; dom.rngEye.value = 0;
      resetBench(0);
    }
    renderExam();
    updateReadouts();
    resizeCanvases();
  }

  // ---------- canvases ----------
  // The bench is drawn in a scene 640 units tall that is scaled to the canvas. To stay smooth on
  // cheap phones: the room is painted once on its own canvas underneath, the burette and lens are
  // redrawn only when the reading, eye or tap changes, and other frames redraw just the flask.
  const benchCtx = dom.benchCanvas.getContext('2d');
  const plotCtx = dom.plotCanvas.getContext('2d');
  const TAU = Math.PI * 2;
  const NUM_FONT = '"OL Barlow", "Segoe UI", Roboto, sans-serif';
  const FL = { neck: 17, base: 62, top: 388, shoulder: 424, bottom: 524 };   // conical flask
  const BU = { w: 20, top: 24, y0: 42, y50: 318, end: 330, valve: 345, tip: 381 };  // burette
  const DESK_Y = 556;
  let sc = null, drawn = '';

  function layout() {
    const W = dom.benchCanvas.clientWidth, H = dom.benchCanvas.clientHeight;
    const k = H / 640, w = W / k;
    const cx = Math.max(118, Math.min(250, w * 0.285));
    const r = Math.max(30, Math.min(150, (w - cx - 62) / 2));
    sc = { W, H, k, w, cx, r, lx: Math.min(w - r - 18, cx + 90 + r), ly: 18 + r };
    const place = (el, x, y) => { el.style.left = x * k + 'px'; el.style.top = y * k + 'px'; };
    place(dom.loupeHit, sc.lx - r, sc.ly - r);
    dom.loupeHit.style.width = dom.loupeHit.style.height = 2 * r * k + 'px';
    place(dom.valveHit, cx, BU.valve);
    place(dom.volChip, sc.lx, sc.ly + r - 8);
    dom.meterBox.style.bottom = (640 - DESK_Y - 4) * k + 'px';
    sc.meterX = w - (dom.meterBox.offsetWidth + 14) / k;
  }

  function resizeCanvases() {
    if (!dom.benchCanvas.clientWidth) return;
    const dpr = Math.min(navigator.deviceMemory <= 2 ? 1.5 : 2, window.devicePixelRatio || 1);
    [dom.benchCanvas, dom.plotCanvas].forEach(c => {
      c.width = Math.max(1, Math.round(c.clientWidth * dpr));
      c.height = Math.max(1, Math.round(c.clientHeight * dpr));
    });
    plotCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    layout();
    dom.benchRoom.width = dom.benchCanvas.width;
    dom.benchRoom.height = dom.benchCanvas.height;
    benchCtx.setTransform(dpr * sc.k, 0, 0, dpr * sc.k, 0, 0);
    const bg = dom.benchRoom.getContext('2d');
    bg.setTransform(dpr * sc.k, 0, 0, dpr * sc.k, 0, 0);
    drawRoom(bg);
    drawn = '';
    drawPlot();
  }

  function lin(ctx, x0, y0, x1, y1, stops) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
    return g;
  }
  function box(ctx, x, y, w, h, r, fill) { ctx.fillStyle = fill; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); }
  function line(ctx, pts, color, width) {
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath();
    pts.forEach((p, i) => { i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); });
    ctx.stroke();
  }
  function quad(ctx, pts, fill) {
    ctx.fillStyle = fill; ctx.beginPath();
    pts.forEach((p, i) => { i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); });
    ctx.closePath(); ctx.fill();
  }

  // Wall, desk, stand, stirrer: light comes from a window at the upper left, shadows fall right.
  function drawRoom(ctx) {
    const { w, cx } = sc;
    ctx.fillStyle = lin(ctx, 0, 0, w, 400, ['#fff3cb', '#ffe193']); ctx.fillRect(0, 0, w, 400);
    // window light, four panes
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      const x = cx + 20 + i * 128 + j * 52, y = 24 + j * 158 + i * 20;
      quad(ctx, [[x, y], [x + 116, y + 18], [x + 166, y + 168], [x + 50, y + 150]], 'rgba(255,255,255,.42)');
    }
    // painted dado
    ctx.fillStyle = lin(ctx, 0, 400, w, 560, ['#157383', '#0b5260']); ctx.fillRect(0, 398, w, 160);
    ctx.fillStyle = '#083f4b'; ctx.fillRect(0, 392, w, 7);
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(0, 390, w, 2);
    // desk
    ctx.fillStyle = lin(ctx, 0, 536, 0, 578, ['#b26a38', '#c98149']); ctx.fillRect(0, 536, w, 42);
    ctx.fillStyle = lin(ctx, 0, 578, 0, 640, ['#8a4b25', '#6d3818']); ctx.fillRect(0, 578, w, 62);
    ctx.fillStyle = 'rgba(255,226,180,.5)'; ctx.fillRect(0, 577, w, 1.6);
    ctx.strokeStyle = 'rgba(70,30,8,.2)'; ctx.lineWidth = 1.2;
    for (let i = 0; i < 6; i++) {
      const y = 588 + i * 9;
      ctx.beginPath(); ctx.moveTo(0, y);
      for (let x = 0; x <= w; x += 60) ctx.quadraticCurveTo(x + 30, y + Math.sin(x * 0.02 + i * 2) * 4, x + 60, y + Math.sin(x * 0.013 + i) * 2);
      ctx.stroke();
    }

    // retort stand
    const rx = cx - 78;
    quad(ctx, [[rx - 34, 562], [rx + 116, 562], [rx + 150, 572], [rx - 10, 572]], 'rgba(60,26,8,.3)');
    box(ctx, rx - 40, 542, 150, 22, 5, lin(ctx, 0, 542, 0, 564, ['#3f5f69', '#1d3640']));
    ctx.fillStyle = 'rgba(8,63,75,.13)'; ctx.fillRect(rx + 16, 10, 7, 380);
    ctx.fillStyle = lin(ctx, rx - 4, 0, rx + 5, 0, ['#7d8f94', '#f3f7f7', '#7a8b90', '#4e6066']); ctx.fillRect(rx - 4, 6, 9, 538);
    // white card behind the flask, so a faint pink can be seen
    quad(ctx, [[cx - 80, 402], [cx + 106, 402], [cx + 106, 548], [cx - 80, 548]], 'rgba(4,40,48,.4)');
    ctx.fillStyle = lin(ctx, cx - 92, 390, cx + 92, 548, ['#ffffff', '#eef3f1']); ctx.fillRect(cx - 92, 394, 184, 152);
    // stirrer with a white plate
    quad(ctx, [[cx - 78, 560], [cx + 84, 560], [cx + 122, 572], [cx - 46, 572]], 'rgba(60,26,8,.34)');
    box(ctx, cx - 80, 530, 160, 32, [4, 4, 8, 8], lin(ctx, 0, 530, 0, 562, ['#38535c', '#17303a']));
    box(ctx, cx - 74, 523, 148, 9, 4, '#fff'); ctx.fillStyle = '#c9d6d5'; ctx.fillRect(cx - 72, 530, 144, 2);
    ctx.fillStyle = '#7be0a8'; ctx.beginPath(); ctx.arc(cx - 60, 547, 3.4, 0, TAU); ctx.fill();
    ctx.fillStyle = '#dfe9e8'; ctx.beginPath(); ctx.arc(cx + 58, 547, 8, 0, TAU); ctx.fill();
    line(ctx, [[cx + 58, 547], [cx + 62, 541]], '#17303a', 2);
    // clamp
    const cy = 124;
    box(ctx, rx + 4, cy - 4, cx - rx - 12, 8, 2, lin(ctx, 0, cy - 4, 0, cy + 4, ['#c5d0d2', '#64767c']));
    box(ctx, rx - 12, cy - 13, 25, 26, 4, lin(ctx, rx - 12, 0, rx + 13, 0, ['#4d6a74', '#1d3640']));
    ctx.fillStyle = '#c99a2e'; ctx.beginPath(); ctx.arc(rx, cy, 5.5, 0, TAU); ctx.fill();
    line(ctx, [[rx - 4, cy], [rx + 4, cy]], '#6b4d0c', 1.6);
    // burette glass, empty
    ctx.fillStyle = 'rgba(8,63,75,.1)'; ctx.fillRect(cx + 12, BU.top + 14, 14, BU.y50 - 14);
    ctx.fillStyle = 'rgba(255,255,255,.62)'; ctx.fillRect(cx - BU.w / 2, BU.top, BU.w, BU.end - BU.top);
    const d = meterOn() ? 1 : 0;
    if (d) {
      // pH probe cable to the meter, in front of the wall
      ctx.strokeStyle = '#10282f'; ctx.lineWidth = 3; ctx.beginPath();
      ctx.moveTo(cx + 22, 356); ctx.bezierCurveTo(cx + 40, 300, cx + 112, 380, cx + 116, 470);
      ctx.bezierCurveTo(cx + 118, 560, sc.meterX - 30, 556, sc.meterX + 6, 520); ctx.stroke();
    }
  }

  // Outline of the flask, inset by i units.
  function flaskPath(ctx, cx, i) {
    const n = FL.neck - i, b = FL.base - i, y = FL.bottom - i;
    ctx.beginPath();
    ctx.moveTo(cx - n, FL.top); ctx.lineTo(cx - n, FL.shoulder - 6);
    ctx.quadraticCurveTo(cx - n, FL.shoulder, cx - n - 3, FL.shoulder + 7);
    ctx.lineTo(cx - b + 3, y - 14); ctx.quadraticCurveTo(cx - b - 3, y, cx - b + 13, y);
    ctx.lineTo(cx + b - 13, y); ctx.quadraticCurveTo(cx + b + 3, y, cx + b - 3, y - 14);
    ctx.lineTo(cx + n + 3, FL.shoulder + 7);
    ctx.quadraticCurveTo(cx + n, FL.shoulder, cx + n, FL.shoulder - 6); ctx.lineTo(cx + n, FL.top);
  }
  const flaskHalf = h => FL.base + (FL.neck - FL.base) * Math.min(1, h / (FL.bottom - FL.shoulder));
  // Liquid height for a volume, from the cone's shape. 22 mL is added so that a 10 mL
  // sample is deep enough to see its colour on a small screen.
  function liquidHeight(ml) {
    let need = (ml + 22) / 118 * 172900, h = 0;
    while (need > 0 && h < 98) { need -= flaskHalf(h) * flaskHalf(h); h++; }
    return h;
  }

  function drawBench(dt) {
    if (!sc) return;
    const ctx = benchCtx, { cx } = sc;
    const p = P();
    const R = reading();
    const open = state.isPouring ? 1 : [0, 0.4, 0.7, 1][state.flowRate];
    state.valveAngle += (open * Math.PI / 2 - state.valveAngle) * Math.min(1, dt * 14);
    const now = [R, state.eye, state.valveAngle.toFixed(2)].join(), all = now !== drawn;
    drawn = now;
    ctx.save();
    if (!all) { ctx.beginPath(); ctx.rect(cx - 70, FL.top - 46, 204, DESK_Y + 18 - FL.top + 46); ctx.clip(); }
    ctx.clearRect(0, 0, sc.w, 640);
    const h = liquidHeight(p.Va + state.volumeAdded), liqY = FL.bottom - 2 - h, half = flaskHalf(h) - 2;
    const rgb = K.indicatorRGB(p.ind, state.truePH, 0.9);
    const col = (m, a) => 'rgba(' + Math.round(rgb[0] * m) + ',' + Math.round(rgb[1] * m) + ',' + Math.round(rgb[2] * m) + ',' + a + ')';

    // coloured light thrown onto the desk
    ctx.fillStyle = col(1, 0.42); ctx.beginPath(); ctx.ellipse(cx + 96, 567, 34, 5, 0, 0, TAU); ctx.fill();

    // flask back wall and liquid
    ctx.save();
    flaskPath(ctx, cx, 2); ctx.clip();
    ctx.fillStyle = 'rgba(214,236,238,.35)'; ctx.fillRect(cx - 64, FL.top, 128, 140);
    ctx.fillStyle = lin(ctx, cx - half, 0, cx + half, 0, [col(0.86, 0.95), col(0.97, 0.88), col(0.95, 0.88), col(0.78, 0.95)]);
    ctx.fillRect(cx - 64, liqY, 128, h + 4);

    if (state.plumes.length > 6) state.plumes.splice(0, state.plumes.length - 6);
    for (let i = state.plumes.length - 1; i >= 0; i--) {
      const pl = state.plumes[i];
      pl.life -= dt; pl.angle += dt * 7.5;
      if (pl.life <= 0) { state.plumes.splice(i, 1); continue; }
      const q = pl.life / pl.maxLife;
      const x = cx + Math.cos(pl.angle) * (12 * (1 - q * 0.5)), y = liqY + 10 + (1 - q) * h * 0.5, rad = pl.radius * 1.2 + (1 - q) * 26;
      const c = pl.rgb.join(',');
      const g = ctx.createRadialGradient(x, y, 1, x, y, rad);
      g.addColorStop(0, 'rgba(' + c + ',' + (q * 0.9).toFixed(3) + ')'); g.addColorStop(1, 'rgba(' + c + ',0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rad, 0, TAU); ctx.fill();
    }
    // surface
    ctx.fillStyle = col(1, 1); ctx.beginPath(); ctx.ellipse(cx, liqY, half, half * 0.11, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(20,70,80,.35)'; ctx.lineWidth = 1; ctx.stroke();
    for (let i = state.ripples.length - 1; i >= 0; i--) {
      const rp = state.ripples[i];
      rp.r += dt * 55; rp.alpha -= dt * 1.4;
      if (rp.alpha <= 0) { state.ripples.splice(i, 1); continue; }
      ctx.strokeStyle = 'rgba(20,70,80,' + (rp.alpha * 0.6).toFixed(2) + ')'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.ellipse(cx, liqY, rp.r, rp.r * 0.12, 0, 0, TAU); ctx.stroke();
    }
    state.stirAngle += dt * 12;
    const bar = Math.max(4, Math.abs(Math.cos(state.stirAngle)) * 17);
    box(ctx, cx - bar, FL.bottom - 11, bar * 2, 7, 3.5, '#fff');
    ctx.strokeStyle = 'rgba(20,70,80,.45)'; ctx.lineWidth = 1; ctx.stroke();
    if (meterOn()) {
      line(ctx, [[cx + 13, FL.top - 40], [cx + 13, FL.bottom - 26]], 'rgba(40,70,78,.55)', 7);
      line(ctx, [[cx + 13, FL.top - 40], [cx + 13, FL.bottom - 26]], 'rgba(235,245,245,.9)', 4.4);
      ctx.fillStyle = '#9fc3c9'; ctx.beginPath(); ctx.arc(cx + 13, FL.bottom - 22, 5, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#46606a'; ctx.stroke();
    }
    ctx.restore();
    if (meterOn()) {
      line(ctx, [[cx + 13, FL.top - 14], [cx + 13, FL.top]], '#dfe9e8', 6);
      ctx.save(); ctx.translate(cx + 13, FL.top - 14); ctx.rotate(0.28); box(ctx, -5.5, -24, 11, 26, 3, '#10282f'); ctx.restore();
    }

    // flask glass: outline, thick base, rim and highlights
    flaskPath(ctx, cx, 0); ctx.strokeStyle = 'rgba(38,78,88,.85)'; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.strokeStyle = 'rgba(38,78,88,.35)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(cx - 48, FL.bottom - 2); ctx.lineTo(cx + 48, FL.bottom - 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(38,78,88,.85)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(cx, FL.top, FL.neck + 3, 3.6, 0, 0, TAU); ctx.stroke();
    ctx.lineCap = 'round';
    line(ctx, [[cx - 19, FL.shoulder + 16], [cx - 46, FL.bottom - 24]], 'rgba(255,255,255,.85)', 4);
    line(ctx, [[cx - 11, FL.top + 8], [cx - 11, FL.shoulder - 4]], 'rgba(255,255,255,.85)', 3);
    line(ctx, [[cx + 38, FL.bottom - 40], [cx + 48, FL.bottom - 18]], 'rgba(255,255,255,.5)', 2.4);
    ctx.lineCap = 'butt';

    // burette: 0.00 mL at the top, 50.00 mL at the bottom
    const bw = BU.w / 2, yOf = m => BU.y0 + (m / 50) * (BU.y50 - BU.y0), my = yOf(R);
    ctx.fillStyle = lin(ctx, cx - bw, 0, cx + bw, 0, ['rgba(120,190,205,.75)', 'rgba(205,236,240,.75)', 'rgba(120,186,200,.75)']);
    ctx.beginPath(); ctx.moveTo(cx - bw, my - 2); ctx.quadraticCurveTo(cx, my + 3.5, cx + bw, my - 2);
    ctx.lineTo(cx + bw, BU.end); ctx.lineTo(cx + 3, BU.end + 10); ctx.lineTo(cx - 3, BU.end + 10); ctx.lineTo(cx - bw, BU.end); ctx.fill();
    ctx.strokeStyle = '#10282f';
    for (let m = 0; m <= 50; m++) {
      const y = yOf(m), len = m % 10 === 0 ? 13 : m % 5 === 0 ? 9 : 5;
      ctx.lineWidth = m % 5 === 0 ? 1.1 : 0.6;
      ctx.beginPath(); ctx.moveTo(cx - bw, y); ctx.lineTo(cx - bw + len, y); ctx.stroke();
    }
    ctx.fillStyle = '#10282f'; ctx.font = '600 13px ' + NUM_FONT; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    for (let m = 0; m <= 50; m += 10) ctx.fillText(String(m), cx - bw - 5, yOf(m));
    line(ctx, [[cx - bw, BU.top], [cx - bw, BU.end], [cx - 3, BU.end + 10], [cx - 3, BU.tip - 10], [cx - 1.8, BU.tip]], 'rgba(38,78,88,.85)', 1.8);
    line(ctx, [[cx + bw, BU.top], [cx + bw, BU.end], [cx + 3, BU.end + 10], [cx + 3, BU.tip - 10], [cx + 1.8, BU.tip]], 'rgba(38,78,88,.85)', 1.8);
    ctx.beginPath(); ctx.ellipse(cx, BU.top, bw + 2, 2.6, 0, 0, TAU); ctx.lineWidth = 1.8; ctx.stroke();
    line(ctx, [[cx + bw - 4, BU.top + 8], [cx + bw - 4, BU.end - 6]], 'rgba(255,255,255,.9)', 2.4);
    box(ctx, cx - 17, 115, 9, 18, 3, '#1d3640'); box(ctx, cx + 8, 115, 9, 18, 3, '#1d3640');
    ctx.fillStyle = 'rgba(29,54,64,.85)'; ctx.fillRect(cx - 14, 120, 28, 3.5);

    // stopcock: across the tube is closed, along the tube is open
    box(ctx, cx - 13, BU.valve - 7, 26, 14, 4, lin(ctx, 0, BU.valve - 7, 0, BU.valve + 7, ['#ffffff', '#c3d3d3']));
    ctx.strokeStyle = 'rgba(38,78,88,.7)'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.save(); ctx.translate(cx, BU.valve); ctx.rotate(state.valveAngle);
    box(ctx, -23, -5, 46, 10, 5, '#c4126a'); box(ctx, -20, -3.6, 40, 2.6, 1.3, 'rgba(255,255,255,.45)');
    ctx.fillStyle = '#7d0a43'; ctx.beginPath(); ctx.arc(0, 0, 4.4, 0, TAU); ctx.fill();
    ctx.restore();

    // falling drops
    for (let i = state.drops.length - 1; i >= 0; i--) {
      const d = state.drops[i];
      d.vy += 700 * dt; d.y += d.vy * dt;
      if (d.y >= liqY - BU.tip) { state.drops.splice(i, 1); landDrop(d); continue; }
      const y = BU.tip + d.y, r = d.r * 1.25;
      ctx.fillStyle = '#5fb3c4'; ctx.beginPath(); ctx.moveTo(cx, y - r * 1.9); ctx.quadraticCurveTo(cx + r * 1.2, y, cx, y + r); ctx.quadraticCurveTo(cx - r * 1.2, y, cx, y - r * 1.9); ctx.fill();
    }
    if (all) drawLoupe(ctx, my, R);
    ctx.restore();
  }

  // Magnified meniscus with parallax. Eye above the meniscus (eye > 0) makes the meniscus
  // look higher on the scale, so the reading comes out low; eye below makes it high.
  // The wrap-around ring marks show the back of the tube: at true eye level front and back coincide.
  function drawLoupe(ctx, meniscusY, R) {
    const { cx, r, lx, ly } = sc;
    const px = r * 0.95;               // scene units per mL inside the loupe
    const yOf = m => ly + (m - R) * px;
    const e = state.eye;

    // cone from the burette to the lens
    ctx.strokeStyle = 'rgba(8,63,75,.4)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.roundRect(cx - 14, meniscusY - 8, 28, 16, 5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 14, meniscusY - 7); ctx.lineTo(lx - r * 0.72, ly - r * 0.7);
    ctx.moveTo(cx + 14, meniscusY + 7); ctx.lineTo(lx - r * 0.72, ly + r * 0.7); ctx.stroke();

    ctx.fillStyle = 'rgba(8,63,75,.18)'; ctx.beginPath(); ctx.arc(lx + 7, ly + 9, r + 3, 0, TAU); ctx.fill();
    ctx.save();
    ctx.beginPath(); ctx.arc(lx, ly, r, 0, TAU); ctx.fillStyle = '#fffdf6'; ctx.fill(); ctx.clip();

    const left = lx - r * 0.56, right = lx + r * 0.36, mid = (left + right) / 2;
    const mY = ly - e * PARALLAX_ML * px;   // where the meniscus bottom appears
    const curve = r * 0.17;
    const surface = () => { ctx.beginPath(); ctx.moveTo(left, mY - curve); ctx.quadraticCurveTo(mid, mY + curve, right, mY - curve); };
    ctx.fillStyle = lin(ctx, left, 0, right, 0, ['#8fc9d5', '#d3eef1', '#c3e6eb', '#86c2cf']);
    surface(); ctx.lineTo(right, ly + r); ctx.lineTo(left, ly + r); ctx.closePath(); ctx.fill();
    // glass walls
    ctx.fillStyle = 'rgba(70,120,130,.32)'; ctx.fillRect(left - 9, ly - r, 9, 2 * r); ctx.fillRect(right, ly - r, 9, 2 * r);
    line(ctx, [[left - 9, ly - r], [left - 9, ly + r]], '#5d7f87', 1.4); line(ctx, [[right + 9, ly - r], [right + 9, ly + r]], '#5d7f87', 1.4);
    line(ctx, [[right - 12, ly - r], [right - 12, ly + r]], 'rgba(255,255,255,.75)', 6);

    ctx.font = '600 23px ' + NUM_FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    const k0 = Math.floor((R - 1.4) * 10), k1 = Math.ceil((R + 1.4) * 10);
    for (let k = k0; k <= k1; k++) {
      if (k < 0 || k > 500) continue;
      const y = yOf(k / 10), whole = k % 10 === 0, ring = k % 5 === 0;
      if (ring) {
        // back half of the ring, seen through the liquid and glass
        const yb = y - e * 2 * PARALLAX_ML * px;
        line(ctx, [[left, yb], [right, yb]], 'rgba(16,40,47,.3)', 1.6);
      }
      line(ctx, [[left, y], [ring ? right : left + (right - left) * 0.36, y]], '#10282f', whole ? 2.4 : 1.4);
      if (whole) { ctx.fillStyle = '#10282f'; ctx.fillText(String(k / 10), right + 15, y); }
    }
    ctx.strokeStyle = '#0a6577'; ctx.lineWidth = 3.4; surface(); ctx.stroke();
    // line of sight from the eye to the meniscus
    const ex = lx - r - 4, ey = ly - e * r * 0.7;
    ctx.setLineDash([7, 5]); line(ctx, [[ex + 14, ey], [mid, mY]], Math.abs(e) < 0.03 ? '#c4126a' : 'rgba(196,18,106,.5)', 1.8); ctx.setLineDash([]);
    ctx.restore();

    // rim
    ctx.lineWidth = 9; ctx.strokeStyle = lin(ctx, lx - r, ly - r, lx + r, ly + r, ['#2b6d7b', '#083f4b']);
    ctx.beginPath(); ctx.arc(lx, ly, r, 0, TAU); ctx.stroke();
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.arc(lx, ly, r + 1, Math.PI * 1.05, Math.PI * 1.45); ctx.stroke();

    // eye
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#10282f'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(ex - 19, ey); ctx.quadraticCurveTo(ex, ey - 19, ex + 19, ey); ctx.quadraticCurveTo(ex, ey + 19, ex - 19, ey); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#c4126a'; ctx.beginPath(); ctx.arc(ex + 4, ey, 6.6, 0, TAU); ctx.fill();
    ctx.fillStyle = '#10282f'; ctx.beginPath(); ctx.arc(ex + 5.5, ey, 3, 0, TAU); ctx.fill();
  }

  // pH against volume, on graph paper like the lab notebook.
  function drawPlot() {
    const ctx = plotCtx;
    const W = dom.plotCanvas.clientWidth, H = dom.plotCanvas.clientHeight;
    if (!W) return;
    ctx.clearRect(0, 0, W, H);
    const pad = { top: 10, right: 12, bottom: 46, left: 42 };
    const pw = W - pad.left - pad.right, ph = H - pad.top - pad.bottom;
    const xOf = v => pad.left + (v / 50) * pw;
    const yOf = p => pad.top + (1 - p / 14) * ph;
    const exam = state.mode === 'exam';
    const p = P();
    ctx.fillStyle = '#fbfefd'; ctx.fillRect(pad.left, pad.top, pw, ph);
    const ind = K.INDICATORS[p.ind];
    ctx.fillStyle = ind.band + '2e';
    ctx.fillRect(pad.left, yOf(ind.high), pw, yOf(ind.low) - yOf(ind.high));

    const grid = (dx, dy, color) => {
      ctx.strokeStyle = color; ctx.lineWidth = 1; ctx.beginPath();
      for (let v = 0; v <= 50; v += dx) { const x = Math.round(xOf(v)) + 0.5; ctx.moveTo(x, pad.top); ctx.lineTo(x, pad.top + ph); }
      for (let v = 0; v <= 14; v += dy) { const y = Math.round(yOf(v)) + 0.5; ctx.moveTo(pad.left, y); ctx.lineTo(pad.left + pw, y); }
      ctx.stroke();
    };
    grid(2, 0.5, 'rgba(13,92,107,.08)'); grid(10, 2, 'rgba(13,92,107,.24)');
    ctx.font = '600 14px ' + NUM_FONT; ctx.fillStyle = '#46606a';
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    for (let v = 0; v <= 14; v += 2) ctx.fillText(String(v), pad.left - 7, yOf(v));
    ctx.save(); ctx.translate(11, pad.top + ph / 2); ctx.rotate(-Math.PI / 2); ctx.textAlign = 'center'; ctx.fillText('pH', 0, 0); ctx.restore();
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    for (let v = 0; v <= 50; v += 10) ctx.fillText(String(v), xOf(v), pad.top + ph + 6);
    ctx.font = '600 14px ' + getComputedStyle(document.body).fontFamily;
    ctx.fillText(t(exam ? 'axisTitre' : 'axisVol'), pad.left + pw / 2, H - 21);

    ctx.lineJoin = 'round';
    if (!exam && state.showIdeal) {
      ctx.strokeStyle = 'rgba(70,96,106,.65)'; ctx.lineWidth = 1.6; ctx.setLineDash([5, 4]);
      ctx.beginPath();
      for (let v = 0; v <= 50; v += 0.25) { const y = yOf(K.pH(p.sys, p.Ca, p.Va, p.Ct, v)); v === 0 ? ctx.moveTo(xOf(v), y) : ctx.lineTo(xOf(v), y); }
      ctx.stroke(); ctx.setLineDash([]);
    }

    if (meterOn()) {
      if (exam) drawStudentPoints(ctx, xOf, yOf, pad, ph);
      else drawTrace(ctx, xOf, yOf, pad, ph);
    }

    // In the Plot step the reading under the finger is one of the student's own points, nothing else.
    const own = exam && state.exam.step >= 3;
    if (state.plotHoverX !== null && (!exam || own)) {
      const hv = Math.max(0, Math.min(50, ((state.plotHoverX - pad.left) / pw) * 50));
      line(ctx, [[xOf(hv), pad.top], [xOf(hv), pad.top + ph]], 'rgba(16,40,47,.45)', 1);
      let best = null, md = 1.5;
      (own ? plotPoints() : state.tracePoints).forEach(pt => { const d = Math.abs(pt.v - hv); if (d < md) { md = d; best = pt; } });
      dom.hoverReadout.textContent = best ? 'V: ' + f2(best.v) + ' mL | pH: ' + f2(best.ph) + (own ? '' : ' | dpH/dV: ' + f2(best.d)) : 'V: ' + f2(hv) + ' mL';
    }
    line(ctx, [[pad.left, pad.top], [pad.left, pad.top + ph], [pad.left + pw, pad.top + ph]], '#10282f', 1.6);
  }

  function drawTrace(ctx, xOf, yOf, pad, ph) {
    const pts = state.tracePoints;
    if (!pts.length) return;
    if (state.showDerivative) {
      let maxD = 2; pts.forEach(q => { maxD = Math.max(maxD, Math.abs(q.d)); });
      line(ctx, pts.map(q => [xOf(q.v), pad.top + (1 - Math.min(1, Math.abs(q.d) / maxD) * 0.9) * ph]), '#d98500', 2);
    }
    line(ctx, pts.map(q => [xOf(q.v), yOf(q.ph)]), '#0d5c6b', 3);
    ctx.fillStyle = '#c4126a'; ctx.beginPath(); ctx.arc(xOf(state.volumeAdded), yOf(state.displayPH), 6, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
  }

  // Practical Mode: only what the student recorded, with ΔpH/ΔV bars between neighbours.
  function drawStudentPoints(ctx, xOf, yOf, pad, ph) {
    const pts = plotPoints().slice().sort((a, b) => a.v - b.v);
    if (pts.length > 1) {
      const ds = [];
      for (let i = 1; i < pts.length; i++) {
        const dv = pts[i].v - pts[i - 1].v;
        if (dv > 0) ds.push({ a: pts[i - 1].v, b: pts[i].v, d: Math.abs(pts[i].ph - pts[i - 1].ph) / dv });
      }
      const maxD = Math.max(0.5, ...ds.map(d => d.d));
      ctx.fillStyle = 'rgba(217,133,0,.5)';
      ds.forEach(d => {
        const h = (d.d / maxD) * ph * 0.9;
        const x0 = xOf(d.a), x1 = Math.max(xOf(d.b), x0 + 2);
        ctx.fillRect(x0, pad.top + ph - h, x1 - x0, h);
      });
      line(ctx, pts.map(q => [xOf(q.v), yOf(q.ph)]), '#0d5c6b', 2);
    }
    ctx.fillStyle = '#0d5c6b';
    pts.forEach(q => { ctx.beginPath(); ctx.arc(xOf(q.v), yOf(q.ph), 4, 0, TAU); ctx.fill(); });
  }

  // ---------- loop ----------
  let lastTime = performance.now();
  const FLOW = [null, [0.6, DROP_ML], [0.2, DROP_ML], [0.05, DROP_ML]];  // [seconds per drop, mL]
  function animate(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    const f = state.isPouring ? [0.05, 0.1] : FLOW[state.flowRate];
    if (f) {
      state.dropTimer += dt;
      if (state.dropTimer >= f[0]) { state.dropTimer = 0; dispense(f[1]); }
    }
    refresh(now);
    drawBench(dt);
    requestAnimationFrame(animate);
  }

  // ---------- events ----------
  function bind() {
    const ro = new ResizeObserver(resizeCanvases);
    ro.observe(dom.benchCanvas);
    ro.observe(dom.plotCanvas);

    dom.langSelect.addEventListener('change', e => {
      state.lang = e.target.value;
      I18N.save(state.lang);
      applyTranslations();
    });
    [dom.tabExplore, dom.tabExam].forEach(tab => tab.addEventListener('click', () => { if (state.mode !== tab.dataset.mode) setMode(tab.dataset.mode); }));
    dom.flowSelector.addEventListener('click', e => { const b = e.target.closest('.seg-btn'); if (b) setFlow(Number(b.dataset.flow)); });
    dom.btnHalfDrop.addEventListener('click', () => dispense(DROP_ML / 2));
    dom.btnOneDrop.addEventListener('click', () => dispense(DROP_ML));
    dom.btnOneMl.addEventListener('click', () => dispense(1));
    dom.btnPour.addEventListener('pointerdown', e => { e.preventDefault(); state.isPouring = true; dom.btnPour.classList.add('pouring'); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => dom.btnPour.addEventListener(ev, stopPour));
    window.addEventListener('keydown', e => {
      if (e.code === 'Space' && !/^(INPUT|SELECT|BUTTON|TEXTAREA)$/.test(document.activeElement.tagName)) { e.preventDefault(); dispense(DROP_ML); }
    });
    const setEye = v => { state.eye = Math.max(-1, Math.min(1, v)); if (Math.abs(state.eye) < 0.03) state.eye = 0; dom.rngEye.value = state.eye; updateReadouts(); };
    dom.rngEye.addEventListener('input', e => setEye(parseFloat(e.target.value)));
    // On the drawing: drag the lens to move the eye, tap the stopcock to open or close it.
    const eyeFromPointer = e => { const b = dom.loupeHit.getBoundingClientRect(); setEye(-(e.clientY - b.top - b.height / 2) / (b.height * 0.35)); };
    dom.loupeHit.addEventListener('pointerdown', e => { dom.loupeHit.setPointerCapture(e.pointerId); eyeFromPointer(e); });
    dom.loupeHit.addEventListener('pointermove', e => { if (dom.loupeHit.hasPointerCapture(e.pointerId)) eyeFromPointer(e); });
    dom.valveHit.addEventListener('click', () => setFlow(state.flowRate ? 0 : 1));

    dom.btnRecord.addEventListener('click', onRecord);
    dom.btnReset.addEventListener('click', () => {
      if (state.mode === 'exam' && state.exam.step >= 2) startTrial();
      else resetBench(0);
      toast(t('toastReset'));
    });
    dom.btnClearLedger.addEventListener('click', () => { state.exploreLedger = []; renderExploreLedger(); });

    dom.chkPhMeter.addEventListener('change', e => { state.phMeterOn = e.target.checked; updateReadouts(); resizeCanvases(); });
    dom.chkNoise.addEventListener('change', e => { state.noiseOn = e.target.checked; recompute(false); });
    dom.chkDerivative.addEventListener('change', e => { state.showDerivative = e.target.checked; drawPlot(); });
    dom.chkIdeal.addEventListener('change', e => { state.showIdeal = e.target.checked; drawPlot(); });

    dom.selSystem.addEventListener('change', e => { state.systemId = e.target.value; resetBench(0); });
    dom.selIndicator.addEventListener('change', e => { state.indicatorId = e.target.value; updateReadouts(); drawPlot(); });
    const slider = (id, key, out, fmt) => dom[id].addEventListener('input', e => {
      state[key] = parseFloat(e.target.value); dom[out].textContent = fmt(state[key]); resetBench(0);
    });
    slider('rngAnalyteConc', 'analyteConc', 'valAnalyteConc', v => v.toFixed(3) + ' M');
    slider('rngAnalyteVol', 'analyteVol', 'valAnalyteVol', v => v.toFixed(1) + ' mL');
    slider('rngTitrantConc', 'titrantConc', 'valTitrantConc', v => v.toFixed(3) + ' M');

    dom.btnNewUnknown.addEventListener('click', () => { newUnknown(); toast(t('toastNewSample')); });
    dom.stepper.addEventListener('click', e => { const b = e.target.closest('.step'); if (b && !b.disabled) goStep(Number(b.dataset.step)); });
    document.querySelectorAll('[data-next]').forEach(b => b.addEventListener('click', () => goStep(Number(b.dataset.next))));
    dom.btnLock.addEventListener('click', lockPredictions);
    dom.btnSetup.addEventListener('click', setupBench);
    dom.btnLogTrial.addEventListener('click', logTrial);
    dom.btnNewTrial.addEventListener('click', startTrial);
    dom.btnSubmitExam.addEventListener('click', submitExam);
    dom.btnCopy.addEventListener('click', () => {
      const text = labSheet();
      navigator.clipboard.writeText(text).then(() => toast(t('toastCopied')), () => toast(t('toastCopyFailed')));
    });
    FORM_IDS.forEach(id => dom[id].addEventListener('input', () => {
      if (state.exam) state.exam.form[id] = dom[id].value;
      if (id === 'inInit' || id === 'inFinal') renderExam();
    }));

    ['pointerdown', 'pointermove'].forEach(n => dom.plotCanvas.addEventListener(n, e => { state.plotHoverX = e.clientX - dom.plotCanvas.getBoundingClientRect().left; drawPlot(); }));
    dom.plotCanvas.addEventListener('pointerleave', () => { state.plotHoverX = null; updateReadouts(); drawPlot(); });
  }

  // ---------- boot, with state kept across a page reload by the host if it offers that ----------
  function snapshot() {
    const s = Object.assign({}, state);
    s.drops = []; s.plumes = []; s.ripples = []; s.isPouring = false; s.flowRate = 0; s.plotHoverX = null;
    return { v: 2, s };
  }

  function start(saved) {
    state.lang = I18N.saved(STR);
    if (saved && saved.v === 2 && saved.s) Object.assign(state, saved.s);
    I18N.menu(dom.langSelect, STR, state.lang);
    dom.rngEye.value = state.eye;
    dom.chkPhMeter.checked = state.phMeterOn;
    dom.chkNoise.checked = state.noiseOn;
    dom.chkDerivative.checked = state.showDerivative;
    dom.chkIdeal.checked = state.showIdeal;
    dom.rngAnalyteConc.value = state.analyteConc; dom.valAnalyteConc.textContent = state.analyteConc.toFixed(3) + ' M';
    dom.rngAnalyteVol.value = state.analyteVol; dom.valAnalyteVol.textContent = state.analyteVol.toFixed(1) + ' mL';
    dom.rngTitrantConc.value = state.titrantConc; dom.valTitrantConc.textContent = state.titrantConc.toFixed(3) + ' M';
    bind();
    applyTranslations();
    if (state.exam) {
      FORM_IDS.forEach(id => { if (state.exam.form[id] != null) dom[id].value = state.exam.form[id]; });
      if (state.exam.pred) { const r = document.querySelector('input[name=predPH][value=' + state.exam.pred.ph + ']'); if (r) r.checked = true; dom.predVol.value = state.exam.pred.vol; }
      dom.cfgMeter.checked = state.phMeterOn;
    }
    // The lab library links straight to one practical, e.g. /titration/#practical-oxalic
    const link = /^#practical-(\w+)$/.exec(location.hash);
    // Raise v when the shape of state.exam changes, so that older saved work is not opened.
    const opened = !saved && window.OfflineSave.start({
      name: 'titration', v: 1, link: link && EXAM_SYSTEMS[link[1]] ? link[1] : null,
      pack: () => state.exam && { exam: Object.assign({}, state.exam, { bench: state.mode === 'exam' ? benchNow() : state.exam.bench }), noiseOn: state.noiseOn },
      open(work, on) {
        state.exam = work.exam;
        state.noiseOn = dom.chkNoise.checked = work.noiseOn;
        if (on) setMode('exam');
        populateSelects();
        renderExam();
      },
      again() { newUnknown(state.exam.id); toast(t('toastNewSample')); }
    });
    if (link && !saved && !opened) { state.mode = 'exam'; newUnknown(link[1]); }
    showMode();
    resizeCanvases();
    recompute(true);
    renderExam();
    requestAnimationFrame(animate);
    // Discover: puzzles for ages 9 to 14 (shared/discover.js)
    const KEEP = ['systemId', 'indicatorId', 'analyteConc', 'analyteVol', 'titrantConc', 'buretteStart', 'volumeAdded', 'eye', 'phMeterOn', 'noiseOn', 'tracePoints'];
    function openBench(d) {
      resetBench(0); Object.assign(state, d);
      dom.rngEye.value = state.eye; dom.chkPhMeter.checked = state.phMeterOn; dom.chkNoise.checked = state.noiseOn;
      stopPour(); populateSelects(); recompute(false); updateReadouts(); resizeCanvases();
    }
    const put = d => openBench(Object.assign({ indicatorId: 'bromothymol_blue', analyteConc: 0.1, analyteVol: 10, titrantConc: 0.1, buretteStart: 0, volumeAdded: 0, eye: 0, phMeterOn: true, noiseOn: false, tracePoints: [] }, d));
    window.OfflineDiscover.start({
      name: 'titration', t, safe: true, hide: '#panelCurve, #panelSpecies, #panelExplore, #panelExploreLedger, #systemBadge, #btnRecord, .eye-row, #loupeHit, .toggle-bar',
      explore: () => { if (state.mode === 'exam') setMode('explore'); }, open: openBench,
      pack: () => Object.fromEntries(KEEP.map(k => [k, state[k]])),
      puzzles: [
        { id: 'green', set: () => put({ systemId: 'weak_acid' }), check: () => (state.truePH < 6.5 ? 'd.green.yellow' : state.truePH > 7.6 ? 'd.green.blue' : null) },
        { id: 'pink', set: () => put({ systemId: 'strong_acid', indicatorId: 'phenolphthalein', analyteConc: 0.02, titrantConc: 0.02, analyteVol: Number((8 + Math.random() * 5).toFixed(1)) }),
          check: () => (state.truePH < 8.3 ? 'd.pink.clear' : state.volumeAdded - state.analyteVol > 0.11 ? 'd.pink.dark' : null) },
        { id: 'strongest', mix: ['strong_acid', 'weak_acid', 'weak_base'], hide: '.flow-row, #valveHit, .bench-col .btn-row', set: systemId => put({ systemId }), tested: () => true },
        { id: 'most', mix: [0.03, 0.02, 0.012], hide: '#meterBox', set: analyteConc => put({ systemId: 'strong_acid', indicatorId: 'phenolphthalein', analyteConc, titrantConc: 0.02, phMeterOn: false }), tested: () => state.truePH > 8.3 }
      ]
    });
    // The canvas numerals use the embedded font, which is ready a moment after the first paint.
    if (document.fonts && document.fonts.load) document.fonts.load('600 14px "OL Barlow"').then(resizeCanvases, () => {});
    const hot = window.claude && window.claude.hot;
    if (hot && hot.snapshot) hot.snapshot(snapshot);
  }

  const hot = window.claude && window.claude.hot;
  if (hot && hot.ready) hot.ready(start); else start(hot && hot.data);
  window.titration = { state, K };   // for the browser checks
})();
