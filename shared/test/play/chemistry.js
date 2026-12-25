// Plays the benches with a burette (titration, permanganate) and the ones with test tubes (unknown salt, test tubes).
const assert = require('node:assert');
const use = f => ({ E: require(`../../../${f}-lab/src/practicals.js`), K: require(`../../../${f}-lab/src/kernel.js`) });
const scale = v => (Math.round(v * 20) / 20).toFixed(2);   // a burette is read to 0.05 mL
const last = s => s.see(() => { const r = L.state.exam.rows; return r[r.length - 1]; });

// Four trials. The second is written down wrong, so the two that agree have to be found among the others.
const titration = async s => {
  const { p, id, see, wait } = s, ind = { oxalic: 'phenolphthalein', carbonate: 'methyl_orange' }[id];
  await p.check('#predBase'); await p.selectOption('#predInd', ind); await p.fill('#predVol', '20'); await p.click('#btnLock'); await s.at(1);
  await p.selectOption('#cfgInd', ind); await p.click('#btnSetup'); await s.at(2);
  const end = () => see(() => { const e = L.state.exam; return L.K.signalledEq(e.systemId, e.standardConc, e.analyteVol, e.trueConc, e.indicatorId); }), eq = (await end()).V;
  const added = () => see(() => L.state.volumeAdded), read = () => see(() => L.state.buretteStart + L.state.volumeAdded);
  for (let n = 1; n <= 4; n++) {
    if (n > 1) await p.click('#btnNewTrial'); await p.fill('#inInit', scale(await read()));
    await s.hold('#btnPour', true); while (await added() < eq - 2) await wait(120); await s.hold('#btnPour', false);
    while (await added() < eq) { await p.click('#btnOneDrop'); await wait(300); } await wait(2000);
    await p.fill('#inFinal', scale(await read() + (n === 2 ? 1 : 0))); await p.click('#btnLogTrial'); await s.want(n);
  }
  await p.click('.step[data-step="3"]'); await s.at(3); if (await p.isVisible('#inEndV')) await p.fill('#inEndV', eq.toFixed(2)); await p.click('.step[data-step="4"]'); await s.at(4);
  const [mean, c, v] = await see(() => { const e = L.state.exam, two = L.K.concordantPair(e.trials).slice(0, 2); return [two.reduce((a, i) => a + e.trials[i].fin - e.trials[i].init, 0) / 2, e.standardConc, e.analyteVol]; }), { n } = await end();
  await p.fill('#inMeanV', mean.toFixed(2)); await p.selectOption('#selN1', n === 2 ? '2' : '1'); await p.selectOption('#selN2', '1'); await p.fill('#inpCalcMolarity', (n * c * v / mean).toFixed(4));
};

const redox = async s => {
  const { E } = use('redox'), { p, id, see, wait } = s;
  await p.locator('#predQ input[type=radio], #st0 input[type=radio]').first().check(); await p.fill('#inGuess', '20'); await p.click('#btnLock'); await s.at(1); await s.setUp();
  const now = () => see(() => { const q = L.state.set; return { added: q.added, T: q.f.T, pink: L.K.pink(q.f) }; });
  const warm = async () => { if (id !== 'oxalic' || (await now()).T >= 58) return; await p.click('#btnHeat'); for (let i = 0; i < 80 && (await now()).T < 68; i++) await wait(1000); await p.click('#btnHeat'); };   // oxalic acid reacts only when it is hot
  const add = async button => { await p.click(button); await wait(1500); for (let i = 0; i < 60 && (await now()).pink; i++) await wait(1000); await warm(); };
  const trial = () => s.row(async bad => {
    const [start, end] = await see(() => { const q = L.state.set; return [q.start, L.K.exact(q.sample, q.C, q.V, q.M)]; }); await warm();
    while ((await now()).added < end - 1.2) await add('#btnOneMl');
    while (!(await now()).pink) { if ((await now()).added > end + 1) await s.stop('the pink colour does not stay'); await add('#btnOneDrop'); }
    await s.type([scale(start), scale(start + (await now()).added + (bad ? 0.5 : 0))]);
  });
  for (let n = 0; n < 3; n++) await trial();
  await p.click('#btnToPlot'); if (await s.step() === '2') { await trial(); await p.click('#btnToPlot'); }   // three trials may still not agree
  await s.at(3); const [line] = await s.lay([{ x: 0, y: E.mean(await see(() => L.state.exam.rows)) }]), e = await see(() => ({ h: L.state.exam.h, mass: L.state.exam.mass }));
  await p.click('#btnToCalc'); await s.at(4); await s.answer(Object.fromEntries(E.PRACTICALS[id].answers(e.h, e.mass).map(a => [a.id, a.from(line.y).toFixed(a.digits)])));
};

// Every test that the bench offers, and every gas tester that shows. What is written down is what the kernel says the student sees.
const salt = async s => {
  const { K } = use('salt'), { p, see, wait } = s; await p.locator('#predQ input').first().check(); await p.click('#btnLock'); await s.setUp();
  const name = await see(() => L.state.set.salt), ions = K.SALTS[name]; let n = 0;
  for (const test in K.TESTS) {
    const x = K.TESTS[test], start = async () => { await p.click(`[data-test=${test}]`); await wait(3000); };
    await p.click(`[data-cat=${x.cat}]`); const b = p.locator(`[data-test=${test}]`); if (!await b.count() || await b.isDisabled()) continue; await start();
    for (const tester of ['', ...(x.gas || [])]) {
      if (tester) { if (!await p.isVisible(`[data-tester=${tester}]`)) continue; await p.click(`[data-tester=${tester}]`); await wait(1500); }
      const saw = K.run(name, test, tester).obs, means = ['anion', 'cation'].filter(k => { const f = K.fits(k, test, tester, saw); return f && f.includes(ions[k]) && f.length <= 3; }).map(k => ions[k])[0] || 'no';
      const write = async () => { await p.selectOption('#selObs', saw); await p.selectOption('#selInf', means); await p.click('#btnLog'); };
      await write(); await s.want(++n); if (n === 1) { await p.click('#btnUndo'); await s.want(0); await start(); await write(); await s.want(1); }
    }
  }
  await p.click('#btnToPlot'); await s.at(3); await p.click('#btnToCalc'); await s.at(4);
  await p.selectOption('#selAnion', ions.anion); await p.selectOption('#selCation', ions.cation); await p.selectOption('#selFormula', K.formula(ions.cation, ions.anion));
};

const FOOD = { starch: [['iodine', 3]], sugar: [['benedict', 5], ['warm']], protein: [['biuret', 5]], fat: [['ethanol', 10], ['shake'], ['water', 10]], vitaminC: [['dcpip', 3]] };
const testtube = async s => {
  const { E, K } = use('testtube'), { p, id, see, wait } = s, P = E.PRACTICALS[id], T = require('../../../testtube-lab/src/strings.json').en; await s.begin();
  const { h, kit } = await see(() => ({ h: L.state.exam.h, kit: L.state.exam.kit || [] })), unknowns = Object.keys(h), tube = () => see(() => L.tubes()[L.state.exam.now]); let n = 0;
  const bottle = async b => { const all = p.locator('#shelf button'); for (let i = 0; i < await all.count(); i++) { await all.nth(i).click(); if (await see(() => L.state.bottle) === b) return; } await s.stop('no bottle of ' + b); };
  const probe = async q => { const all = p.locator('#probes button'), i = (await all.allTextContents()).findIndex(x => x.trim() === T[q === 'flame' ? 'flameTest' : 'p.' + q]); if (i < 0) await s.stop('no ' + q); await all.nth(i).click(); };
  const act = async ([what, much]) => {
    const press = { start: ['#btnStart', 5000], warm: ['#btnWarm', 20000], shake: ['#btnShake', 1500], foil: ['#btnFoil', 300] }[what];
    if (press) { await p.click(press[0]); return wait(press[1]); }
    if (what === 'flame') await p.click('#btnWire'); if (what === 'flame' || what === 'hold') { await probe(what === 'flame' ? 'flame' : much); return wait(5000); }
    await bottle(what === 'hcl' && P.cfg === 'bottles' && !kit.includes('hcl') ? 'hno3' : what);
    for (let i = 0; i < much; i++) { await s.hold('#btnDrop', true); await s.hold('#btnDrop', false); await wait(150); } await wait(1500); await p.click('#btnShake'); await wait(1500);
  };
  const note = async () => {
    const q = await tube(), say = E.best(E.truths(q.salt, q.acts, q.k.j), q.acts); await p.selectOption('#selObs', say); await p.click('#btnLog'); await s.want(++n);
    const o = await last(s); if (!o.ok || o.faded) await s.stop('a right note counts as wrong: ' + JSON.stringify(o));
  };
  for (const u of unknowns) {
    const tests = P.kind === 'food' ? Object.values(FOOD) : P.ask.flatMap(a => P.tests[a].map(x => [...(E.solidFirst(a, h[u].salt, x) ? [['hno3', 8]] : []), ...E.HELP[x]]));
    for (const acts of tests) {
      await p.locator('#takes button').nth(unknowns.indexOf(u)).click(); if ((await tube()).acts.length) await s.stop('no empty tube'); for (const a of acts) await act(a);
      await note(); if (n === 1) { await p.click('#btnUndo'); await s.want(0); n = 0; await note(); }
    }
  }
  await p.click('#btnToCalc'); await s.at(3);
  if (P.kind === 'food') { const box = p.locator('#answers button, #answers input'), each = await box.count() / unknowns.length; for (const [i, u] of unknowns.entries()) for (const [k, has] of K.FOODS[h[u].salt.split('-')[1]].entries()) if (has) await box.nth(i * each + k).click(); }
  else { const all = unknowns.flatMap(u => P.ask.map(a => E.half[a](h[u].salt))); assert.strictEqual(await p.locator('#answers select').count(), all.length); for (const [i, v] of all.entries()) await p.locator('#answers select').nth(i).selectOption(String(v)); }
};

const list = f => Object.keys(use(f).E.PRACTICALS);
module.exports = {
  titration: { play: titration, list: ['oxalic', 'carbonate'], tick: 50, submit: '#btnSubmitExam' },
  redox: { play: redox, list: list('redox'), tick: 50 },
  salt: { play: salt, list: list('salt') },
  testtube: { play: testtube, list: list('testtube'), name: 'bench', tick: 60 }
};
