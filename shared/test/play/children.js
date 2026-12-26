// Plays the seven children's benches: kitchen, balance, sky, measuring (its lab id is "chance"), garden, light and sound ("glow"), pushes and pulls ("push").
const FILES = { kitchen: 'kitchen', balance: 'balance', sky: 'sky', chance: 'measure', garden: 'garden', glow: 'glow', push: 'push' };
const use = lab => ({ E: require(`../../../${FILES[lab]}-lab/src/practicals.js`), en: require(`../../../${FILES[lab]}-lab/src/strings.json`).en });

// What the slider has to show before the reading is right: where the disc vanishes, the seesaw is level, the brick slides, and so on
const goal = () => {
  const e = L.state.exam, b = e.bench, { K, E } = L, f = {
    filter: () => Math.round(Math.min(K.TUBE, K.seeDepth(E.ntu(b)))), seesaw: () => K.blocksFor(b.place, E.weighs(b), b.loadAt), pulley: () => E.LIFT * b.ropes, slope: () => b.length,
    tilt: () => (E.slips ? Math.ceil(E.slips(b)) : E.FULL), season: () => Math.max(0, Math.round(E.sun(b).height)), eclipse: () => E.MIDDLE, angle: () => Math.round(E.corner(b)), tile: () => K.tiles(b), sprout: () => Math.min(E.LAST, K.comesUp(b))
  }[e.id]; return f ? f() : null;
};
const play = lab => async s => {
  const { E, en } = use(lab), { p, id, see, wait } = s, live = p.locator('#live');
  await p.locator('#predQ button:visible:not(.say):not(#btnLock), #predQ input').first().click(); await p.click('#btnLock'); await s.setUp();
  const { change, keep, all, choices } = await see(() => { const e = L.state.exam, a = L.E.ACTIVITIES[e.id], change = L.E.about[e.id]; return { change, keep: L.E.keep(a), all: a.choices[change], choices: a.choices }; });
  const set = async (what, v) => {
    const n = (choices[what] || []).concat(id === 'colour' ? ['mystery'] : []).indexOf(v), name = new RegExp('^' + en['thing.name.' + what].replace(/[?()]/g, '\\$&') + '$');
    await live.locator('.group', { has: p.locator('.group-name', { hasText: name }) }).locator('.seg-btn,.tile').nth(n).click();
  };
  const press = async () => { await live.locator('.btn-primary').first().click(); await wait(1500); };
  const waits = () => see(() => { const e = L.state.exam, w = L.E.ACTIVITIES[e.id].wait; return typeof w === 'string' ? (e.bench.on ? null : w) : w(e.bench); });   // why there is nothing to read yet
  const ready = async () => {   // everything the bench asks for before a reading can be taken
    if (['filter', 'slide', 'mix', 'chance'].includes(id) && await see(() => { const b = L.state.exam.bench; return !(b.ran || b.gone || b.poured || b.seed != null); })) await press();
    if (await see(() => L.state.exam.bench.on === false) && await waits()) { await press(); for (let k = 0; await waits() && k < 20; k++) await wait(1000); }   // garden, glow and push: a lamp stays on, all else is done once more
    if (id === 'colour') await press(); const v = await see(goal); if (v != null) await s.slide(live.locator('input[type=range]').first(), v); await wait(1500); return !await waits();
  };
  const write = async bad => {
    if (id === 'colour') { const turned = await see(() => L.E.turned(L.state.exam.bench)); for (let i = 0; i < 3; i++) await p.locator('#strips > *').nth(i).locator('button').nth(turned[i] ^ (bad ? 1 : 0)).click(); }
    else await p.fill('#in0', (await see(() => { const e = L.state.exam; return L.E.ACTIVITIES[e.id].read(e.bench); }) + (bad ? 30 : 0)).toFixed(E.ACTIVITIES[id].digits || (['ruler', 'spring'].includes(id) ? 1 : 0)));
    await p.click('#btnLog');
  };
  let n = 0; const wrong = async () => { await write(true); await s.want(n); }, log = async () => { await write(false); await s.want(++n); };   // a wrong reading is not taken

  if (id === 'sort') {   // iron with the magnet, sand with the filter, salt from the pan
    const button = i => live.locator('.btn-row button').nth(i).click(), take = part => live.locator('.seg-btn').nth(E.PARTS.indexOf(part)).click();
    await button(0); await wait(1500); await take('iron'); await wrong(); await log(); for (const i of [1, 2, 3]) { await button(i); await wait(1500); } await take('sand');
    if (await waits()) { await button(4); await wait(1500); await take('sand'); } await log(); await button(4); await wait(1500); await take('salt'); await log();
  } else if (id === 'heat') {   // one reading after the other, until there are enough for a graph
    for (let i = 0; i < 14; i++) { await log(); if (!i) await wrong(); if (await p.isEnabled('#btnToPlot')) break; await press(); for (let k = 0; await waits(); k++) { if (k > 40) await s.stop('the water never gets ready'); await wait(1000); } }
  } else {
    let first = true;
    for (const v of all.concat(id === 'colour' ? ['mystery'] : [])) {
      await set(change, v); if (id === 'colour' && !first) await set('strips', 'new'); if (!await ready()) continue;   // some things show nothing to read, such as a lamp that stays dark
      if (first) await wrong(); first = false; await log();
    }
    // Something else is changed as well, which is not fair, and then put right again: the right reading replaces the unfair one
    const other = keep[0], was = await see(k => L.state.exam.bench[k], other), alt = choices[other].find(x => x !== was);
    if (alt != null) { await set(other, alt); if (await ready()) { await write(false); await s.want(n); } await set(other, was); await ready(); await write(false); await s.want(n); }
  }
  await p.click('#btnToPlot'); await s.at(3); await p.click('#btnDrawn'); await s.at(3);   // an empty graph is not accepted
  for (let i = 0; i < 2 && await s.step() === '3'; i++) { await p.click('#btnDrawHelp'); await p.click('#btnDrawn'); } await s.at(4);
  const asked = await see(() => { const e = L.state.exam, { E } = L; return (e.bench && E.wrongLine ? E.asks(e.id, e.rows, e.drawn) : E.asks(e.id, e.rows, e.h)).map(q => ({ id: q.id, of: q.of, right: q.right })); });
  for (const [i, q] of asked.entries()) if (q.of) await p.locator('#answers .answer').nth(i).locator('button').nth(q.of.indexOf(q.right)).click(); else await p.fill('#ans-' + q.id, String(Math.round(q.right * 10) / 10));
};
module.exports = Object.fromEntries(Object.keys(FILES).map(lab => [lab, { play: play(lab), list: Object.keys(use(lab).E.ACTIVITIES), allRight: use(lab).en.fbAll }]));
