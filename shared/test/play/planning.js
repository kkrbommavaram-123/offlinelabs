// Plays the lab "Plan an experiment": predict, write a sound plan by hand, let the helper do it, read every run, answer.
const { K, E } = { K: require('../../../plan-lab/src/kernel.js'), E: require('../../../plan-lab/src/practicals.js') }, en = require('../../../plan-lab/src/strings.json').en;
const words = (id, f, v) => en[!K.isFair(id) ? `o.${id}.${v}` : f === 'times' ? `o.times.${v}` : `o.${id}.${f}.${v}`];

const play = async s => {
  const { p, id, see, wait } = s, h = await see(() => L.state.exam.h), plan = K.sound(id), fill = x => x.replace('{T}', h.t);
  const tap = async (f, v) => { const text = fill(words(id, f, v)); await p.locator(`#planner .row-${f} .chip`).filter({ has: p.getByText(text, { exact: true }) }).click(); };
  await p.locator('#st0 input[type=radio]').first().check(); await p.click('#btnLock'); await s.at(1);
  await p.click('#btnCheck'); await s.at(1);   // an empty plan is not taken
  if (K.isFair(id)) { for (const f in K.FAIR[id].fields) await tap(f, plan[f]); for (const k of plan.keep || []) await tap('keep', k); }
  else { await tap('steps', K.DECK[id].find(k => !plan.steps.includes(k))); await p.locator('.plan-list .chip').first().click(); for (const k of plan.steps) await tap('steps', k); }   // one wrong step, taken out again
  if (JSON.stringify(await see(() => L.state.exam.plan)) !== JSON.stringify(Object.assign(K.empty(id), plan))) await s.stop('the plan on the page is not the plan that was tapped: ' + JSON.stringify(await see(() => L.state.exam.plan)));
  await p.click('#btnCheck'); await s.at(2); await p.click('#btnGo'); await wait(4000);
  const runs = K.carry(id, h, plan).runs, rows = []; if (runs.length !== await p.locator('#runs button').count()) await s.stop('not every run has a button');
  const near = (r, v, j) => (r.look ? v : K.INST[r.inst[j]].step ? v : Math.round(v * (r.inst[j] === 'thermo' ? 2 : 1)) / (r.inst[j] === 'thermo' ? 2 : 1));
  for (const [i, r] of runs.entries()) await s.row(async wrong => {
    await p.locator('#runs button').nth(i).click(); const read = r.read.map((v, j) => near(r, v, j));
    if (r.look) await p.selectOption('#selRead', wrong ? r.look.find(v => v !== read[0]) : read[0]); else for (const [j, v] of read.entries()) await p.locator('#reads input').nth(j).fill(String(wrong ? v + 9 : v));
    await p.click('#btnLog'); if (!wrong) rows[i] = E.row(id, h, plan, r.key, read);
  });
  await p.click('#btnToCalc'); await s.at(3);
  for (const [q, a, d] of E.PRACTICALS[id].ask) if (typeof a === 'string') await p.fill('#ans-' + q, E.number(id, h, plan, rows).toFixed(d)); else await p.selectOption('#ans-' + q, a[0]);
  await p.click('#btnSubmit'); const said = await p.innerText('#examFeedback'); if (!said.includes(en.planGood) || said.includes('0/')) await s.stop('a sound plan was not praised: ' + said);
};
module.exports = { plan: { list: K.IDS, play } };
