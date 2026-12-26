// Plays the labs with an older form of the shared notebook: metals, weigh and slides. The choices stand under the bench as chips, a row for each.
// done.js knows every note of a careful student. Here each one is taken on the bench, and seen there, before it is written down.
const assert = require('node:assert');
const DONE = require('../done.js');
const use = f => ({ E: require(`../../../${f}-lab/src/practicals.js`), K: require(`../../../${f}-lab/src/kernel.js`) });

const play = lab => async s => {
  const { E, K } = use(lab), { p, id, see } = s, P = E.PRACTICALS[id]; await s.begin();
  const e = await see(() => { const { id, h } = L.state.exam; return { id, h }; }), h = e.h; DONE[lab]().fill(e);
  const go = async () => { await p.click('#btnGo'); for (let i = 0; await see(() => { const e = L.state.exam; return e.busy || e.phase === 'running'; }); i++) { if (i > 60) await s.stop('the bench never comes to an end'); await s.wait(500); } };
  const choose = async w => {   // what can be chosen may hang on the choices before it
    for (const f in w) {
      const [i, k, on] = await see(([f, v]) => { const e = L.state.exam, q = L.E.PRACTICALS[e.id].fields, all = typeof q === 'function' ? q(e.h, e.w) : q, i = all.findIndex(x => x[0] === f); return [i, all[i][1].indexOf(v), e.w[f] === v]; }, [f, w[f]]);
      if (!on || lab === 'slides') await p.locator('#live > div').nth(i).locator('.chip').nth(k).click();
    }
  };
  for (const r of e.rows) await s.row(async bad => {
    await choose(r.w);
    if (lab === 'metals') {
      if (await see(() => L.state.exam.phase) !== 'done') await go();
      await p.selectOption('#selObs', bad ? P.says.find(k => k !== r.say) : r.say);
    } else if (lab === 'weigh') {
      if (await see(() => L.state.exam.n) > r.n) await p.click('#btnReset'); while (await see(() => L.state.exam.n) < r.n) await go();
      if (await p.isVisible('#selInst')) await p.selectOption('#selInst', r.inst); await p.fill('#inRead', String(r.read + (bad ? 3 : 0)));
    } else {
      const list = await p.locator('#selRead option').evaluateAll(l => l.map(o => o.value).filter(Boolean)); assert.ok(list.includes(String(r.read)), `${lab}, ${id}: "${r.read}" is not on the list`);
      await p.selectOption('#selRead', bad ? list.find(v => v !== r.read) : r.read);
    }
    await p.click('#btnLog');
  });
  await p.click('#btnToCalc'); await s.at(3);
  for (const q in e.result) { const box = p.locator(`[id="ans-${q}"]`); if (await box.evaluate(x => x.tagName === 'SELECT')) await box.selectOption(String(e.result[q])); else await box.fill(String(e.result[q])); }
};
module.exports = Object.fromEntries(['metals', 'weigh', 'slides'].map(lab => [lab, { play: play(lab), list: Object.keys(use(lab).E.PRACTICALS) }]));
