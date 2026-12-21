/* Precision Titration & pH Bench: UI, renderer and Practical Mode.
   All chemistry comes from TitrationKernel (kernel.js); this file never computes pH itself.
   All UI text comes from the JSON block with id "i18n". */
{
  const K = window.TitrationKernel;
  const STR = JSON.parse(document.getElementById('i18n').textContent);
  const LANG_NAMES = { en: 'English', te: 'తెలుగు', hi: 'हिन्दी', es: 'Español' };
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
    lang: 'hi',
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
  function t(key, vars) {
    let s = (STR[state.lang] && STR[state.lang][key]) || STR.en[key] || key;
    if (vars) for (const k in vars) s = s.split('{' + k + '}').join(vars[k]);
    return s;
  }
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
    updateReadouts();
    drawPlot();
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
    else { dom.oledVolVal.textContent = f2(reading()) + ' mL'; dom.oledVolVal.classList.remove('off'); }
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

  const SPECIES_COLORS = ['#ef4444', '#f59e0b', '#0284c7', '#8b5cf6'];
  function renderSpecies(p) {
    const sp = K.species(p.sys, state.truePH);
    dom.speciesTrack.textContent = '';
    dom.speciesLegend.textContent = '';
    if (!sp) {
      const pct = Math.max(0, Math.min(100, (1 - Math.min(1, state.volumeAdded * p.Ct / (p.Ca * p.Va))) * 100));
      sp2([{ name: K.SYSTEMS[p.sys].analyte === 'HCl' ? 'H⁺' : 'OH⁻', value: pct / 100 }, { name: '—', value: 1 - pct / 100 }]);
      return;
    }
    sp2(sp);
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
        sw.className = 'swatch'; sw.style.background = SPECIES_COLORS[i] || '#64748b'; sw.style.marginRight = '4px';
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
    td.colSpan = span; td.textContent = text; td.style.textAlign = 'center'; td.style.color = 'var(--text-light)';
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
  function newUnknown() {
    const ids = Object.keys(EXAM_SYSTEMS);
    const sys = ids[Math.floor(Math.random() * ids.length)];
    const x = EXAM_SYSTEMS[sys];
    state.exam = {
      systemId: sys,
      standardConc: x.std,
      trueConc: Number((x.lo + Math.random() * (x.hi - x.lo)).toFixed(4)),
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
    if (i > e.maxStep) return;
    e.step = i;
    renderExam();
    drawPlot();
  }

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
    e.maxStep = 4;
    e.step = 2;
    startTrial();
  }

  function logTrial() {
    const e = state.exam;
    if (e.logged) { toast(t('toastAlreadyLogged')); return; }
    const a = parseFloat(dom.inInit.value), b = parseFloat(dom.inFinal.value);
    if (!(a >= 0 && a <= 50 && b >= 0 && b <= 50)) { toast(t('toastNeedReadings')); return; }
    if (b <= a) { toast(t('toastFinalLower')); return; }
    e.trials.push({ init: a, fin: b, trueInit: state.buretteStart, trueFin: reading(), ind: e.indicatorId });
    e.logged = true;
    toast(t('toastLogged'));
    renderExam();
  }

  function concordantPair(trials) {
    let best = null;
    for (let i = 0; i < trials.length; i++) for (let j = i + 1; j < trials.length; j++) {
      const d = Math.abs((trials[i].fin - trials[i].init) - (trials[j].fin - trials[j].init));
      if (d <= 0.1 + 1e-9 && (!best || j > best[1] || (j === best[1] && d < best[2]))) best = [i, j, d];
    }
    return best;
  }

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
    if (e.trials.length) {
      const dRead = e.trials.reduce((s, x) => s + ((x.fin - x.init) - (x.trueFin - x.trueInit)), 0) / e.trials.length;
      L.push(t('fbReading', { d: (dRead >= 0 ? '+' : '') + f2(dRead) }));
      const dEnd = e.trials.reduce((s, x) => s + ((x.trueFin - x.trueInit) - eq.V), 0) / e.trials.length;
      L.push(t('fbEndpoint', { d: f2(Math.abs(dEnd)), dir: t(dEnd >= 0 ? 'dirAfter' : 'dirBefore') }));
    }
    const vInd = K.volumeAtPH(sys, Ca, Va, Ct, K.INDICATORS[e.indicatorId].pKIn, 50);
    L.push(vInd == null ? t('fbIndNone', { ind: indName(e.indicatorId) })
      : t('fbIndicator', { ind: indName(e.indicatorId), d: f2(Math.abs(vInd - eq.V)), v: f2(eq.V) }));
    // n1M1V1 = n2M2V2 means moles in burette / moles in flask = n1 / n2, which must equal eq.n
    if (Math.abs(r.n1 / r.n2 - eq.n) > 1e-9) L.push(t('fbN', { n: eq.n }));
    const mOwn = r.n1 * Ca * Va / (r.n2 * r.Vm);
    if (Math.abs(r.M - mOwn) / mOwn > 0.005) L.push(t('fbMath', { v: f2(r.Vm), a: r.n1, b: r.n2, m: mOwn.toFixed(4) }));
    if (e.pred) {
      L.push(t('fbPredPH', { a: t(PH_WORD[e.pred.ph]), p: f2(eq.pH), b: t(PH_WORD[phClass(eq.pH)]) }));
      const good = Object.keys(K.INDICATORS).filter(id => {
        const q = K.signalledEq(sys, Ca, Va, Ct, id);
        const v = K.volumeAtPH(sys, Ca, Va, Ct, K.INDICATORS[id].pKIn, 50);
        return v != null && Math.abs(v - q.V) <= Math.max(0.1, 0.01 * q.V);  // within 1% of the titre (a judgement call)
      }).map(indName);
      L.push(t('fbPredInd', { a: indName(e.pred.ind), list: good.join(', ') || '—' }));
      L.push(t('fbPredVol', { a: f2(e.pred.vol), b: f2(eq.n * Ca * Va / e.labelConc) }));
    }
    return out;
  }

  function renderResult() {
    const e = state.exam, r = e.result, a = analyse();
    const abs = Math.abs(a.err);
    const box = dom.examFeedback;
    box.className = 'feedback-box ' + (abs <= 1 ? 'pass' : abs <= 3 ? 'warn' : 'fail');
    box.textContent = '';
    const grid = document.createElement('div');
    grid.className = 'feedback-grid';
    [[t('fbTrue'), e.trueConc.toFixed(4) + ' M'], [t('fbCalc'), r.M.toFixed(4) + ' M'], [t('fbErr'), (a.err >= 0 ? '+' : '') + a.err.toFixed(2) + '%']].forEach(([k, v]) => {
      const d = document.createElement('div');
      const kk = document.createElement('div'); kk.style.fontSize = '12px'; kk.style.opacity = '0.8'; kk.textContent = k;
      const vv = document.createElement('strong'); vv.textContent = v;
      d.append(kk, vv); grid.appendChild(d);
    });
    box.appendChild(grid);
    if (abs <= 1) { const p = document.createElement('div'); p.textContent = t('fbExcellent'); box.appendChild(p); }
    const ul = document.createElement('ul');
    a.lines.forEach(l => { const li = document.createElement('li'); li.textContent = l; ul.appendChild(li); });
    box.appendChild(ul);
  }

  function labSheet() {
    const e = state.exam, r = e.result, a = analyse();
    const lines = [
      t('appTitle'), '',
      t('metaSystem') + ': ' + shortName(e.systemId),
      t('metaAnalyteVol') + ': ' + dom.examAnalyteVol.textContent,
      t('metaTitrantConc') + ': ' + dom.examTitrantConc.textContent,
      t('lblIndicator') + ': ' + indName(e.indicatorId), '',
      [t('colTrial'), t('colInit'), t('colFinal'), t('colTitre')].join('\t')
    ];
    e.trials.forEach((x, i) => lines.push([i + 1, f2(x.init), f2(x.fin), f2(x.fin - x.init)].join('\t')));
    lines.push('', t('calcText'), t('lblMeanV') + ': ' + f2(r.Vm) + ' mL', 'n\u2081 = ' + r.n1 + ', n\u2082 = ' + r.n2,
      t('fbCalc') + ': ' + r.M.toFixed(4) + ' M', t('fbTrue') + ': ' + e.trueConc.toFixed(4) + ' M',
      t('fbErr') + ': ' + a.err.toFixed(2) + '%', '');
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
    document.documentElement.lang = state.lang;
    document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.getAttribute('data-i18n')); });
    populateSelects();
    renderExploreLedger();
    renderExam();
    updateReadouts();
    drawPlot();
  }

  function setMode(mode) {
    state.mode = mode;
    const exam = mode === 'exam';
    dom.tabExplore.classList.toggle('active', !exam);
    dom.tabExam.classList.toggle('active', exam);
    ['panelExplore', 'panelExploreLedger', 'panelSpecies', 'wrapIdealCurve', 'wrapDeriv', 'wrapPhMeter', 'btnOneMl'].forEach(id => dom[id].classList.toggle('hidden', exam));
    dom.panelExam.classList.toggle('hidden', !exam);
    if (exam) {
      if (!state.exam) newUnknown();
      else if (state.exam.step >= 2) startTrialKeepIfLogged();
      else resetBench(0);
    } else {
      state.phMeterOn = dom.chkPhMeter.checked;
      state.eye = 0; dom.rngEye.value = 0;
      resetBench(0);
    }
    renderExam();
    updateReadouts();
    drawPlot();
  }
  function startTrialKeepIfLogged() { state.phMeterOn = dom.cfgMeter.checked; startTrial(); }

  // ---------- canvases ----------
  const benchCtx = dom.benchCanvas.getContext('2d');
  const plotCtx = dom.plotCanvas.getContext('2d');

  function resizeCanvases() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    [dom.benchCanvas, dom.plotCanvas].forEach(c => {
      const r = c.getBoundingClientRect();
      c.width = Math.max(1, Math.floor(r.width * dpr));
      c.height = Math.max(1, Math.floor(r.height * dpr));
      c.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
    });
    drawPlot();
  }

  function drawBench(dt) {
    const ctx = benchCtx;
    const W = dom.benchCanvas.clientWidth, H = dom.benchCanvas.clientHeight;
    ctx.clearRect(0, 0, W, H);
    const p = P();
    const exam = state.mode === 'exam';
    const cx = W * 0.36;
    const benchY = H - 28;

    // Bench and stand
    ctx.fillStyle = '#cbd5e1'; ctx.fillRect(0, benchY, W, H - benchY);
    ctx.fillStyle = '#94a3b8'; ctx.fillRect(0, benchY, W, 2);
    const standX = cx - 80;
    ctx.fillStyle = '#334155'; ctx.fillRect(standX - 18, benchY - 12, 120, 12);
    ctx.fillStyle = '#64748b'; ctx.fillRect(standX, 24, 7, benchY - 36);
    ctx.fillStyle = '#475569'; ctx.fillRect(standX + 5, 110, cx - standX - 16, 8);
    ctx.fillStyle = '#1e293b'; ctx.beginPath(); ctx.roundRect(cx - 14, 105, 28, 18, 4); ctx.fill();

    // White tile under the flask (it is what makes faint pink visible)
    const stirW = 136, stirH = 34, stirX = cx - stirW / 2, stirY = benchY - stirH;
    ctx.fillStyle = '#1e293b'; ctx.beginPath(); ctx.roundRect(stirX, stirY + 7, stirW, stirH - 7, [4, 4, 2, 2]); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(stirX + 6, stirY, stirW - 12, 10, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#10b981'; ctx.beginPath(); ctx.arc(stirX + 18, stirY + 21, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#94a3b8'; ctx.beginPath(); ctx.arc(stirX + stirW - 22, stirY + 21, 6, 0, Math.PI * 2); ctx.fill();

    // Conical flask
    const flaskBottomY = stirY, flaskBaseR = 46, flaskNeckR = 16;
    const flaskNeckTopY = flaskBottomY - 118, flaskShoulderY = flaskBottomY - 82;
    const totalVol = p.Va + state.volumeAdded;
    const fillFrac = Math.min(0.88, 0.18 + (totalVol / 90) * 0.65);
    const liqHeight = fillFrac * 74;
    const liqY = flaskBottomY - 3 - liqHeight;
    const tLiq = (flaskBottomY - liqY) / (flaskBottomY - flaskShoulderY);
    const liqHalfW = flaskBaseR + (flaskNeckR - flaskBaseR) * Math.min(1, tLiq);
    const rgb = K.indicatorRGB(p.ind, state.truePH, 0.9);

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx - flaskNeckR + 2, flaskNeckTopY);
    ctx.lineTo(cx - flaskNeckR + 2, flaskShoulderY);
    ctx.lineTo(cx - flaskBaseR + 2, flaskBottomY - 6);
    ctx.quadraticCurveTo(cx - flaskBaseR + 2, flaskBottomY - 2, cx - flaskBaseR + 10, flaskBottomY - 2);
    ctx.lineTo(cx + flaskBaseR - 10, flaskBottomY - 2);
    ctx.quadraticCurveTo(cx + flaskBaseR - 2, flaskBottomY - 2, cx + flaskBaseR - 2, flaskBottomY - 6);
    ctx.lineTo(cx + flaskNeckR - 2, flaskShoulderY);
    ctx.lineTo(cx + flaskNeckR - 2, flaskNeckTopY);
    ctx.closePath();
    ctx.clip();
    ctx.fillStyle = 'rgba(224,242,254,0.55)';
    ctx.fillRect(cx - flaskBaseR, liqY, flaskBaseR * 2, flaskBottomY - liqY);
    ctx.fillStyle = 'rgba(' + rgb.join(',') + ',0.82)';
    ctx.fillRect(cx - flaskBaseR, liqY, flaskBaseR * 2, flaskBottomY - liqY);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath(); ctx.ellipse(cx, liqY, liqHalfW, 3.5, 0, 0, Math.PI * 2); ctx.fill();

    for (let i = state.plumes.length - 1; i >= 0; i--) {
      const pl = state.plumes[i];
      pl.life -= dt; pl.angle += dt * 7.5;
      if (pl.life <= 0) { state.plumes.splice(i, 1); continue; }
      const ratio = pl.life / pl.maxLife;
      const px = cx + Math.cos(pl.angle) * (10 * (1 - ratio * 0.5));
      const py = liqY + 12 + (1 - ratio) * (liqHeight * 0.45);
      const rad = pl.radius + (1 - ratio) * 18;
      const c = pl.rgb.join(',');
      const g = ctx.createRadialGradient(px, py, 1, px, py, rad);
      g.addColorStop(0, 'rgba(' + c + ',' + (ratio * 0.85).toFixed(3) + ')');
      g.addColorStop(1, 'rgba(' + c + ',0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(px, py, rad, 0, Math.PI * 2); ctx.fill();
    }
    for (let i = state.ripples.length - 1; i >= 0; i--) {
      const rp = state.ripples[i];
      rp.r += dt * 42; rp.alpha -= dt * 1.4;
      if (rp.alpha <= 0) { state.ripples.splice(i, 1); continue; }
      ctx.strokeStyle = 'rgba(255,255,255,' + rp.alpha.toFixed(2) + ')'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.ellipse(cx, liqY, rp.r, rp.r * 0.22, 0, 0, Math.PI * 2); ctx.stroke();
    }
    state.stirAngle += dt * 12;
    const barHalfW = Math.max(3, Math.abs(Math.cos(state.stirAngle)) * 13);
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.roundRect(cx - barHalfW, flaskBottomY - 9, barHalfW * 2, 5.5, 3); ctx.fill(); ctx.stroke();
    ctx.restore();

    ctx.strokeStyle = '#64748b'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - flaskNeckR, flaskNeckTopY);
    ctx.lineTo(cx - flaskNeckR, flaskShoulderY);
    ctx.lineTo(cx - flaskBaseR, flaskBottomY - 6);
    ctx.quadraticCurveTo(cx - flaskBaseR, flaskBottomY, cx - flaskBaseR + 8, flaskBottomY);
    ctx.lineTo(cx + flaskBaseR - 8, flaskBottomY);
    ctx.quadraticCurveTo(cx + flaskBaseR, flaskBottomY, cx + flaskBaseR, flaskBottomY - 6);
    ctx.lineTo(cx + flaskNeckR, flaskShoulderY);
    ctx.lineTo(cx + flaskNeckR, flaskNeckTopY);
    ctx.stroke();
    ctx.beginPath(); ctx.ellipse(cx, flaskNeckTopY, flaskNeckR + 2, 3, 0, 0, Math.PI * 2); ctx.stroke();

    if (meterOn()) {
      ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(cx + 8, flaskNeckTopY - 26); ctx.lineTo(cx + 12, flaskBottomY - 18); ctx.stroke();
      ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(cx + 12, flaskBottomY - 16, 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(cx + 8, flaskNeckTopY - 26); ctx.quadraticCurveTo(cx + 32, flaskNeckTopY - 48, cx + 62, flaskNeckTopY - 30); ctx.stroke();
    }

    // Burette: 0.00 mL at the top, 50.00 mL at the bottom
    const burTopY = 24, burBotY = 220, burW = 14, burH = burBotY - burTopY, tipY = burBotY + 38;
    const scaleY = m => burTopY + 12 + (m / 50) * (burH - 20);
    const R = reading();
    const meniscusY = scaleY(R);
    ctx.fillStyle = 'rgba(186, 230, 253, 0.72)';
    ctx.fillRect(cx - burW / 2 + 1.5, meniscusY, burW - 3, burBotY - meniscusY);
    ctx.strokeStyle = '#0284c7'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(cx - burW / 2 + 1.5, meniscusY - 2); ctx.quadraticCurveTo(cx, meniscusY + 3, cx + burW / 2 - 1.5, meniscusY - 2); ctx.stroke();
    ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.6; ctx.strokeRect(cx - burW / 2, burTopY, burW, burH);
    ctx.strokeStyle = '#334155'; ctx.lineWidth = 0.8;
    for (let m = 0; m <= 50; m += 5) {
      const gy = scaleY(m), tw = m % 10 === 0 ? 6 : 3.5;
      ctx.beginPath(); ctx.moveTo(cx - burW / 2 + 1, gy); ctx.lineTo(cx - burW / 2 + 1 + tw, gy); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(cx - burW / 2, burBotY); ctx.lineTo(cx - 2.5, tipY); ctx.lineTo(cx + 2.5, tipY); ctx.lineTo(cx + burW / 2, burBotY); ctx.stroke();

    const open = state.flowRate > 0 || state.isPouring;
    state.valveAngle += ((open ? Math.PI / 2 : 0) - state.valveAngle) * Math.min(1, dt * 14);
    ctx.save();
    ctx.translate(cx, burBotY + 14);
    ctx.fillStyle = '#e2e8f0'; ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1.2;
    ctx.fillRect(-10, -4, 20, 8); ctx.strokeRect(-10, -4, 20, 8);
    ctx.rotate(state.valveAngle);
    ctx.fillStyle = '#0284c7'; ctx.beginPath(); ctx.roundRect(-14, -3, 28, 6, 3); ctx.fill();
    ctx.restore();

    const fallDist = liqY - tipY;
    for (let i = state.drops.length - 1; i >= 0; i--) {
      const d = state.drops[i];
      d.vy += 420 * dt; d.y += d.vy * dt;
      if (d.y >= fallDist) { state.drops.splice(i, 1); landDrop(d); continue; }
      ctx.fillStyle = '#7dd3fc';
      ctx.beginPath(); ctx.ellipse(cx, tipY + d.y, d.r * 0.85, d.r * 1.25, 0, 0, Math.PI * 2); ctx.fill();
    }

    drawLoupe(ctx, W, cx, burW, meniscusY, R, exam);
  }

  // Magnified meniscus with parallax. Eye above the meniscus (eye > 0) makes the meniscus
  // look higher on the scale, so the reading comes out low; eye below makes it high.
  // The wrap-around ring marks show the back of the tube: at true eye level front and back coincide.
  function drawLoupe(ctx, W, cx, burW, meniscusY, R, exam) {
    const loupeR = Math.max(48, Math.min(76, W * 0.17));
    const loupeX = Math.min(W - loupeR - 12, cx + 50 + loupeR);
    const loupeY = 30 + loupeR;
    const px = loupeR * 0.95;               // pixels per mL inside the loupe
    const yOf = m => loupeY + (m - R) * px;
    const e = state.eye;

    ctx.strokeStyle = 'rgba(2, 132, 199, 0.45)'; ctx.lineWidth = 1.2; ctx.setLineDash([4, 3]);
    ctx.beginPath(); ctx.moveTo(cx + burW / 2 + 2, meniscusY); ctx.lineTo(loupeX - loupeR, loupeY); ctx.stroke();
    ctx.setLineDash([]);

    ctx.save();
    ctx.beginPath(); ctx.arc(loupeX, loupeY, loupeR, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.clip();

    const left = loupeX - loupeR * 0.62, right = loupeX + loupeR * 0.3;
    const mY = loupeY - e * PARALLAX_ML * px;   // where the meniscus bottom appears
    const curve = loupeR * 0.2;
    ctx.fillStyle = 'rgba(186, 230, 253, 0.75)';
    ctx.beginPath();
    ctx.moveTo(left, mY - curve);
    ctx.quadraticCurveTo((left + right) / 2, mY + curve, right, mY - curve);
    ctx.lineTo(right, loupeY + loupeR); ctx.lineTo(left, loupeY + loupeR); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#0369a1'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(left, mY - curve); ctx.quadraticCurveTo((left + right) / 2, mY + curve, right, mY - curve); ctx.stroke();
    ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(left, loupeY - loupeR); ctx.lineTo(left, loupeY + loupeR); ctx.moveTo(right, loupeY - loupeR); ctx.lineTo(right, loupeY + loupeR); ctx.stroke();

    ctx.font = '600 11px ui-monospace, monospace';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    const m0 = Math.floor((R - 1.3) * 10), m1 = Math.ceil((R + 1.3) * 10);
    for (let k = m0; k <= m1; k++) {
      if (k < 0 || k > 500) continue;
      const ml = k / 10, y = yOf(ml);
      const whole = k % 10 === 0, half = k % 5 === 0 && !whole;
      if (whole || half) {
        // back half of the ring, seen through the liquid and glass
        const yb = y - e * 2 * PARALLAX_ML * px;
        ctx.strokeStyle = 'rgba(51,65,85,0.35)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(left, yb); ctx.lineTo(right, yb); ctx.stroke();
      }
      ctx.strokeStyle = '#1e293b'; ctx.lineWidth = whole ? 1.6 : 1;
      ctx.beginPath(); ctx.moveTo(left, y); ctx.lineTo(whole || half ? right : left + (right - left) * 0.35, y); ctx.stroke();
      if (whole) { ctx.fillStyle = '#0f172a'; ctx.fillText(String(ml), right + 5, y); }
    }
    ctx.restore();

    ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(loupeX, loupeY, loupeR, 0, Math.PI * 2); ctx.stroke();

    // Eye position marker on the left rim
    const ey = loupeY - e * loupeR * 0.7;
    const ex = loupeX - loupeR - 2;
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.ellipse(ex, ey, 9, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(ex + 1, ey, 2.6, 0, Math.PI * 2); ctx.fill();

    const label = exam ? t('loupeTitle') : f2(R - e * PARALLAX_ML) + ' mL';
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.roundRect(loupeX - 46, loupeY + loupeR - 10, 92, 20, 10); ctx.fill();
    ctx.fillStyle = '#38bdf8'; ctx.font = '700 11px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, loupeX, loupeY + loupeR);
  }

  function drawPlot() {
    const ctx = plotCtx;
    const W = dom.plotCanvas.clientWidth, H = dom.plotCanvas.clientHeight;
    if (!W) return;
    ctx.clearRect(0, 0, W, H);
    const pad = { top: 14, right: 16, bottom: 36, left: 36 };
    const pw = W - pad.left - pad.right, ph = H - pad.top - pad.bottom;
    const xOf = v => pad.left + (v / 50) * pw;
    const yOf = p => pad.top + (1 - p / 14) * ph;
    const exam = state.mode === 'exam';
    const p = P();
    ctx.fillStyle = '#ffffff'; ctx.fillRect(pad.left, pad.top, pw, ph);
    const ind = K.INDICATORS[p.ind];
    ctx.fillStyle = ind.band + '2e';
    ctx.fillRect(pad.left, yOf(ind.high), pw, yOf(ind.low) - yOf(ind.high));

    ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 1;
    ctx.font = '11px ui-monospace, monospace'; ctx.fillStyle = '#64748b';
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    for (let v = 0; v <= 14; v += 2) { const y = yOf(v); ctx.beginPath(); ctx.moveTo(pad.left, y); ctx.lineTo(pad.left + pw, y); ctx.stroke(); ctx.fillText(String(v), pad.left - 6, y); }
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    for (let v = 0; v <= 50; v += 10) { const x = xOf(v); ctx.beginPath(); ctx.moveTo(x, pad.top); ctx.lineTo(x, pad.top + ph); ctx.stroke(); ctx.fillText(String(v), x, pad.top + ph + 5); }
    ctx.fillStyle = '#475569'; ctx.font = '600 12px sans-serif';
    ctx.fillText(t(exam ? 'axisTitre' : 'axisVol'), pad.left + pw / 2, H - 16);

    if (!exam && state.showIdeal) {
      ctx.strokeStyle = 'rgba(100,116,139,0.5)'; ctx.lineWidth = 1.6; ctx.setLineDash([5, 4]);
      ctx.beginPath();
      for (let v = 0; v <= 50; v += 0.25) { const y = yOf(K.pH(p.sys, p.Ca, p.Va, p.Ct, v)); v === 0 ? ctx.moveTo(xOf(v), y) : ctx.lineTo(xOf(v), y); }
      ctx.stroke(); ctx.setLineDash([]);
    }

    if (meterOn()) {
      if (exam) drawStudentPoints(ctx, xOf, yOf, pad, ph);
      else drawTrace(ctx, xOf, yOf, pad, ph);
    }

    if (state.plotHoverX !== null && !exam) {
      const hv = Math.max(0, Math.min(50, ((state.plotHoverX - pad.left) / pw) * 50));
      ctx.strokeStyle = 'rgba(15,23,42,0.35)'; ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(xOf(hv), pad.top); ctx.lineTo(xOf(hv), pad.top + ph); ctx.stroke(); ctx.setLineDash([]);
      let best = null, md = 1.5;
      state.tracePoints.forEach(pt => { const d = Math.abs(pt.v - hv); if (d < md) { md = d; best = pt; } });
      dom.hoverReadout.textContent = best ? 'V: ' + f2(best.v) + ' mL | pH: ' + f2(best.ph) + ' | dpH/dV: ' + f2(best.d) : 'V: ' + f2(hv) + ' mL';
    }
    ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1; ctx.strokeRect(pad.left, pad.top, pw, ph);
  }

  function drawTrace(ctx, xOf, yOf, pad, ph) {
    const pts = state.tracePoints;
    if (!pts.length) return;
    if (state.showDerivative) {
      let maxD = 2; pts.forEach(q => { maxD = Math.max(maxD, Math.abs(q.d)); });
      ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 1.6; ctx.beginPath();
      pts.forEach((q, i) => { const y = pad.top + (1 - Math.min(1, Math.abs(q.d) / maxD) * 0.9) * ph; i ? ctx.lineTo(xOf(q.v), y) : ctx.moveTo(xOf(q.v), y); });
      ctx.stroke();
    }
    ctx.strokeStyle = '#0284c7'; ctx.lineWidth = 2.5; ctx.beginPath();
    pts.forEach((q, i) => { i ? ctx.lineTo(xOf(q.v), yOf(q.ph)) : ctx.moveTo(xOf(q.v), yOf(q.ph)); });
    ctx.stroke();
    ctx.fillStyle = '#0284c7'; ctx.beginPath(); ctx.arc(xOf(state.volumeAdded), yOf(state.displayPH), 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke();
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
      ctx.fillStyle = 'rgba(245,158,11,0.55)';
      ds.forEach(d => {
        const h = (d.d / maxD) * ph * 0.9;
        const x0 = xOf(d.a), x1 = Math.max(xOf(d.b), x0 + 2);
        ctx.fillRect(x0, pad.top + ph - h, x1 - x0, h);
      });
      ctx.strokeStyle = '#0284c7'; ctx.lineWidth = 1.5; ctx.beginPath();
      pts.forEach((q, i) => { i ? ctx.lineTo(xOf(q.v), yOf(q.ph)) : ctx.moveTo(xOf(q.v), yOf(q.ph)); });
      ctx.stroke();
    }
    ctx.fillStyle = '#0284c7';
    pts.forEach(q => { ctx.beginPath(); ctx.arc(xOf(q.v), yOf(q.ph), 3.5, 0, Math.PI * 2); ctx.fill(); });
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
      try { localStorage.setItem('titration.lang', state.lang); } catch (err) { /* storage may be blocked */ }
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
    dom.rngEye.addEventListener('input', e => { state.eye = parseFloat(e.target.value); });

    dom.btnRecord.addEventListener('click', onRecord);
    dom.btnReset.addEventListener('click', () => {
      if (state.mode === 'exam' && state.exam.step >= 2) startTrial();
      else resetBench(0);
      toast(t('toastReset'));
    });
    dom.btnClearLedger.addEventListener('click', () => { state.exploreLedger = []; renderExploreLedger(); });

    dom.chkPhMeter.addEventListener('change', e => { state.phMeterOn = e.target.checked; updateReadouts(); drawPlot(); });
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

    dom.plotCanvas.addEventListener('pointermove', e => { state.plotHoverX = e.clientX - dom.plotCanvas.getBoundingClientRect().left; drawPlot(); });
    dom.plotCanvas.addEventListener('pointerleave', () => { state.plotHoverX = null; updateReadouts(); drawPlot(); });
  }

  // ---------- boot, with state kept across a page reload by the host if it offers that ----------
  function snapshot() {
    const s = Object.assign({}, state);
    s.drops = []; s.plumes = []; s.ripples = []; s.isPouring = false; s.flowRate = 0; s.plotHoverX = null;
    return { v: 2, s };
  }

  function start(saved) {
    try { const l = localStorage.getItem('titration.lang'); if (l && STR[l]) state.lang = l; } catch (err) { /* ignore */ }
    if (saved && saved.v === 2 && saved.s) Object.assign(state, saved.s);
    Object.keys(STR).forEach(code => dom.langSelect.appendChild(new Option(LANG_NAMES[code] || code, code)));
    dom.langSelect.value = state.lang;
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
    const exam = state.mode === 'exam';
    ['panelExplore', 'panelExploreLedger', 'panelSpecies', 'wrapIdealCurve', 'wrapDeriv', 'wrapPhMeter', 'btnOneMl'].forEach(id => dom[id].classList.toggle('hidden', exam));
    dom.panelExam.classList.toggle('hidden', !exam);
    dom.tabExplore.classList.toggle('active', !exam);
    dom.tabExam.classList.toggle('active', exam);
    resizeCanvases();
    recompute(true);
    renderExam();
    requestAnimationFrame(animate);
    const hot = window.claude && window.claude.hot;
    if (hot && hot.snapshot) hot.snapshot(snapshot);
  }

  const hot = window.claude && window.claude.hot;
  if (hot && hot.ready) hot.ready(start); else start(hot && hot.data);
}
