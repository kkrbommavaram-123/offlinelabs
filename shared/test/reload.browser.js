// Reloads every finished lab in a real browser, in the middle of each of its practicals, and checks that nothing is lost.
// A lab added to catalog.json is tested without changing this file, as long as it uses the shared ids (README, "Lab").
// Run: node offlinelabs-site/build.js && node shared/test/reload.browser.js [lab]      (needs Playwright with Chromium)
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');
const SLOW = 30000;   // a bench moves on by at most 0.1 s in each picture, so its 6 s take far longer on a busy machine that draws only a few pictures a second
const site = path.join(__dirname, '../../offlinelabs-site');
const labs = JSON.parse(fs.readFileSync(path.join(site, 'src/catalog.json'), 'utf8')).labs;
const track = Object.values(JSON.parse(fs.readFileSync(path.join(site, 'src/tracks/cbse.json'), 'utf8')).groups).flatMap(g => g.practicals);

// How to log one reading, for labs where typing numbers and pressing "log" is not enough
const LOG = {
  titration: async p => { await p.click('#btnOneMl', { force: true, timeout: 500 }).catch(() => p.click('#btnOneDrop')); await p.fill('#inInit', '0.55'); await p.fill('#inFinal', '9.85'); await p.click('#btnLogTrial'); },
  circuits: async p => { const key = p.locator('#live .btn-pour').first(); if (await p.evaluate(() => !JSON.parse(history.state).work.exam.bench.parts.key.on)) await key.click(); await p.waitForTimeout(150); await log(p); },
  pendulum: async p => {   // one timed swing, or a photo in the middle of the damping run
    await p.click('#btnGo'); await p.click('#btnWatch'); await p.waitForTimeout(600);
    if (await p.isVisible('#btnPhoto')) { await p.click('#btnPhoto'); await p.waitForSelector('#shotFlag:not(.hidden)'); } else await p.click('#btnWatch');
    const rows = () => p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(history.state).work.exam.rows.length; }), before = await rows();
    await log(p);
    assert.strictEqual(await rows(), before + 1, 'pendulum: the reading was not logged');
  },
  sound: async p => {   // two rings on the tube, or one loud note
    if (await p.isVisible('#btnRing0')) { await p.click('#btnRing0'); await p.locator('#live input[type=range]').first().evaluate(e => { e.value = 60; e.dispatchEvent(new Event('input')); }); await p.click('#btnRing1'); }
    await log(p);
    assert.strictEqual(await p.locator('#examBody td.num').count() > 0, true, 'sound: the reading was not logged');
  },
  redox: async p => {   // some permanganate, then the two burette readings
    await p.click('#btnOneMl'); await log(p);
    assert.strictEqual(await p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(history.state).work.exam.rows.length; }), 1, 'redox: the trial was not logged');
  },
  problems: async p => {   // something from the burette, the second indicator where there are two end points, then the readings
    await p.click('#btnOneMl'); if (await p.isVisible('#inMid')) await p.click('#btnAdd'); await log(p);
    assert.strictEqual(await p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(history.state).work.exam.rows.length; }), 1, 'problems: the trial was not logged');
  },
  testtube: async p => {   // one test on a fresh sample, and what was seen
    await p.locator('#takes button').first().click();
    if (await p.isVisible('#btnStart')) { await p.click('#btnStart'); await p.waitForTimeout(3500); }
    if (await p.isVisible('#btnDrop')) { await p.focus('#btnDrop'); for (let i = 0; i < 4; i++) await p.keyboard.press('Enter'); await p.waitForTimeout(900); await p.click('#btnShake'); await p.waitForTimeout(1500); } else { await p.locator('#probes button').first().click(); await p.waitForTimeout(2000); }
    await p.selectOption('#selObs', { index: 2 }); await p.click('#btnLog');
    assert.strictEqual(await p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(history.state).work.exam.rows.length; }), 1, 'testtube: the test was not written down');
  },
  callipers: async p => {   // the part of the callipers that fits, moved until it touches, and both scales
    if (await p.locator('#live .words button').count()) await p.locator('#live .words button').nth(1).click();
    const id = await p.evaluate(() => callipers.state.exam.id); if (await p.isVisible('#btnGo')) { await p.click('#btnGo'); await p.waitForFunction(() => callipers.state.set.phase === 'done'); }
    const r = await p.evaluate(() => callipers.E.reads(callipers.state.set)); await p.fill('#in0', String(r[0])); if (r.length > 1) await p.fill('#in1', String(r[1])); await p.click('#btnLog');
    assert.strictEqual(await p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(history.state).work.exam.rows.length; }), 1, 'callipers ' + id + ': the reading was not logged');
  },
  metals: async p => {   // one test, and what was seen
    await p.click('#btnGo'); await p.waitForFunction(() => metals.state.exam.phase === 'done', null, { timeout: SLOW });
    await p.selectOption('#selObs', { index: 2 }); await p.click('#btnLog');
    assert.strictEqual(await p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(history.state).work.exam.rows.length; }), 1, 'metals: the test was not written down');
  },
  osmosis: async p => {   // the waiting, and then a number or what was seen
    await p.click('#btnGo'); await p.waitForFunction(() => !osmosis.state.exam.busy, null, { timeout: SLOW });
    if (await p.isVisible('#selRead')) { await p.selectOption('#selRead', { index: 1 }); await p.click('#btnLog'); } else await log(p);
    assert.strictEqual(await p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(history.state).work.exam.rows.length; }), 1, 'osmosis: the reading was not written down');
  },
  respire: async p => {   // the waiting, and then a number or what was seen
    await p.click('#btnGo'); await p.waitForFunction(() => !respire.state.exam.busy, null, { timeout: SLOW });
    if (await p.isVisible('#selRead')) { await p.selectOption('#selRead', { index: 1 }); await p.click('#btnLog'); } else await log(p);
    assert.strictEqual(await p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(history.state).work.exam.rows.length; }), 1, 'respire: the reading was not written down');
  },
  traits: async p => {   // a count, a number or a sign
    if (await p.isVisible('#selRead')) { await p.selectOption('#selRead', { index: 1 }); await p.click('#btnLog'); } else await log(p);
    assert.strictEqual(await p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(history.state).work.exam.rows.length; }), 1, 'traits: the count was not written down');
  },
  slides: async p => {   // what can be seen on the slide
    await p.selectOption('#selRead', { index: 1 }); await p.click('#btnLog');
    assert.strictEqual(await p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(history.state).work.exam.rows.length; }), 1, 'slides: what was seen was not written down');
  },
  body: async p => {   // the waiting, and then a number or what was seen
    await p.click('#btnGo'); await p.waitForFunction(() => !body.state.exam.busy, null, { timeout: SLOW });
    if (await p.isVisible('#selRead')) { await p.selectOption('#selRead', { index: 1 }); await p.click('#btnLog'); } else await log(p);
    assert.strictEqual(await p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(history.state).work.exam.rows.length; }), 1, 'body: the reading was not written down');
  },
  animals: async p => {   // the closer look, and then a number or what was seen
    await p.click('#btnGo'); await p.waitForFunction(() => !animals.state.exam.busy, null, { timeout: SLOW });
    if (await p.isVisible('#selRead')) { await p.selectOption('#selRead', { index: 1 }); await p.click('#btnLog'); } else await log(p);
    assert.strictEqual(await p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(history.state).work.exam.rows.length; }), 1, 'animals: what was seen was not written down');
  },
  flowers: async p => {   // the closer look, and then a number or what was seen
    await p.click('#btnGo'); await p.waitForFunction(() => !flowers.state.exam.busy, null, { timeout: SLOW });
    if (await p.isVisible('#selRead')) { await p.selectOption('#selRead', { index: 1 }); await p.click('#btnLog'); } else await log(p);
    assert.strictEqual(await p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(history.state).work.exam.rows.length; }), 1, 'flowers: what was seen was not written down');
  },
  dna: async p => {   // the closer look, and then a number or what was seen
    await p.click('#btnGo'); await p.waitForFunction(() => !dna.state.exam.busy, null, { timeout: SLOW });
    if (await p.isVisible('#selRead')) { await p.selectOption('#selRead', { index: 1 }); await p.click('#btnLog'); } else await log(p);
    assert.strictEqual(await p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(history.state).work.exam.rows.length; }), 1, 'dna: what was seen was not written down');
  },
  leaves: async p => {   // the closer look, and then a number or what was seen
    await p.click('#btnGo'); await p.waitForFunction(() => !leaves.state.exam.busy, null, { timeout: SLOW });
    if (await p.isVisible('#selRead')) { await p.selectOption('#selRead', { index: 1 }); await p.click('#btnLog'); } else await log(p);
    assert.strictEqual(await p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(history.state).work.exam.rows.length; }), 1, 'leaves: what was seen was not written down');
  },
  growth: async p => {   // the waiting, and then a number or what was seen
    await p.click('#btnGo'); await p.waitForFunction(() => !growth.state.exam.busy, null, { timeout: SLOW });
    if (await p.isVisible('#selRead')) { await p.selectOption('#selRead', { index: 1 }); await p.click('#btnLog'); } else await log(p);
    assert.strictEqual(await p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(history.state).work.exam.rows.length; }), 1, 'growth: the reading was not written down');
  },
  equilibrium: async p => {   // a short wait, and then a number or what was seen
    await p.click('#btnGo'); await p.waitForFunction(() => !equilibrium.state.exam.busy, null, { timeout: SLOW });
    if (await p.isVisible('#selRead')) { await p.selectOption('#selRead', { index: 1 }); await p.click('#btnLog'); } else await log(p);
    assert.strictEqual(await p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(history.state).work.exam.rows.length; }), 1, 'equilibrium: the reading was not written down');
  },
  environ: async p => {   // a number from an instrument, or what the soil does
    if (await p.isVisible('#selRead')) { await p.selectOption('#selRead', { index: 1 }); await p.click('#btnLog'); } else await log(p);
    assert.strictEqual(await p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(history.state).work.exam.rows.length; }), 1, 'environ: the reading was not written down');
  },
  hardwater: async p => {   // a short wait, and then a number or what was seen
    await p.click('#btnGo'); await p.waitForFunction(() => !hardwater.state.exam.busy, null, { timeout: SLOW });
    if (await p.isVisible('#selRead')) { await p.selectOption('#selRead', { index: 1 }); await p.click('#btnLog'); } else await log(p);
    assert.strictEqual(await p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(history.state).work.exam.rows.length; }), 1, 'hardwater: the reading was not written down');
  },
  electrodes: async p => {   // a short wait, and then a number or what was seen
    await p.click('#btnGo'); await p.waitForFunction(() => !electrodes.state.exam.busy, null, { timeout: SLOW });
    if (await p.isVisible('#selRead')) { await p.selectOption('#selRead', { index: 1 }); await p.click('#btnLog'); } else await log(p);
    assert.strictEqual(await p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(history.state).work.exam.rows.length; }), 1, 'electrodes: the reading was not written down');
  },
  gases: async p => {   // a short wait, and then a number or what was seen
    await p.click('#btnGo'); await p.waitForFunction(() => !gases.state.exam.busy, null, { timeout: SLOW });
    if (await p.isVisible('#selRead')) { await p.selectOption('#selRead', { index: 1 }); await p.click('#btnLog'); } else await log(p);
    assert.strictEqual(await p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(history.state).work.exam.rows.length; }), 1, 'gases: the reading was not written down');
  },
  plan: async p => {   // the helper carries the plan out, and then the instruments of one run or what was seen
    await p.click('#btnGo'); await p.waitForFunction(() => !plan.state.exam.busy, null, { timeout: SLOW });
    if (await p.isVisible('#selRead')) await p.selectOption('#selRead', { index: 1 }); else for (const x of await p.locator('#reads input').all()) await x.fill('12.5'); await p.click('#btnLog');
    assert.strictEqual(await p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(history.state).work.exam.rows.length; }), 1, 'plan: the reading was not written down');
  },
  catalyst: async p => {   // a clock that is stopped, or the waiting, and then a number or what was seen
    await p.click('#btnGo'); if (await p.isEnabled('#btnGo')) { await p.waitForTimeout(300); await p.click('#btnGo'); } await p.waitForFunction(() => !catalyst.state.exam.busy, null, { timeout: SLOW });
    if (await p.isVisible('#selRead')) { await p.selectOption('#selRead', { index: 1 }); await p.click('#btnLog'); } else await log(p);
    assert.strictEqual(await p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(history.state).work.exam.rows.length; }), 1, 'catalyst: the reading was not written down');
  },
  crystals: async p => { await p.click('#btnGo'); await p.waitForFunction(() => crystals.state.exam.phase === 'done', null, { timeout: SLOW }); await twice(p, 'crystals'); },
  synthesis: async p => { await p.click('#btnGo'); await p.waitForFunction(() => synthesis.state.exam.phase === 'done', null, { timeout: SLOW }); await twice(p, 'synthesis'); },
  mixtures: async p => { await p.click('#btnGo'); await p.waitForFunction(() => mixtures.state.exam.phase === 'done', null, { timeout: SLOW }); await twice(p, 'mixtures'); },
  columns: async p => { await p.click('#btnGo'); await p.waitForFunction(() => columns.state.exam.phase === 'done', null, { timeout: SLOW }); await twice(p, 'columns'); },
  organic: async p => { await p.click('#btnGo'); await p.waitForFunction(() => organic.state.exam.phase === 'done', null, { timeout: SLOW }); await twice(p, 'organic'); },
  rates: async p => {   // the clock is started and stopped, and the reading goes into the table
    if (await p.locator('#live .bob-btn').count()) await p.locator('#live .bob-btn').last().click();
    await p.click('#btnGo'); await p.waitForTimeout(300); await p.click('#btnGo'); await log(p);
    assert.strictEqual(await p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(history.state).work.exam.rows.length; }), 1, 'rates: the reading was not logged');
  },
  electro: async p => {   // the clock runs as far as a reading needs, and the reading goes into the table
    if (await p.locator('#live .bob-btn').count()) await p.locator('#live .bob-btn').last().click();
    if (await p.evaluate(() => electro.state.set.kind !== 'cell')) {
      await p.click('#btnGo'); await p.waitForTimeout(100); await p.evaluate(() => { const s = electro.state.set, K = electro.K; s.time = s.kind === 'distil' ? K.WARM + 300 : s.kind === 'crystal' ? K.startAt(s) + 5 : K.limit(s); }); await p.waitForTimeout(200);
      if (await p.evaluate(() => electro.state.set.phase === 'running')) await p.click('#btnGo');
    }
    await log(p);
    assert.strictEqual(await p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(history.state).work.exam.rows.length; }), 1, 'electro: the reading was not logged');
  },
  plants: async p => {   // the clock runs, to its end where it must, and the reading goes into the table
    if (await p.locator('#live .bob-btn').count()) await p.locator('#live .bob-btn').last().click();
    await p.click('#btnGo'); await p.waitForTimeout(100); await p.evaluate(() => { const s = plants.state.set; s.time = plants.K.limit(s) * (s.kind === 'light' || s.kind === 'seed' ? 1 : 0.3); }); await p.waitForTimeout(200);
    if (await p.evaluate(() => plants.state.set.phase === 'running')) await p.click('#btnGo');
    await log(p);
    assert.strictEqual(await p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(history.state).work.exam.rows.length; }), 1, 'plants: the reading was not logged');
  },
  quadrat: async p => {   // a square is drawn, or a place on the line is chosen, and the reading goes into the table
    if (await p.isVisible('#btnGo')) await p.click('#btnGo'); else await p.locator('#live .bob-btn').last().click();
    await log(p);
    assert.strictEqual(await p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(history.state).work.exam.rows.length; }), 1, 'quadrat: the square was not logged');
  },
  density: async p => {   // a value is chosen, a ball drops five times, and all readings go into the table
    await p.locator('#live .bob-btn').last().click(); if (await p.isVisible('#btnGo')) await p.click('#btnGo');
    await p.waitForFunction(() => density.state.set.phase === 'done', null, { timeout: 15000 });
    const all = await p.evaluate(() => density.E.reads(density.state.set).map(v => v.toFixed(1))); for (let i = 0; i < all.length; i++) await p.fill('#in' + i, all[i]); await p.click('#btnLog');
    assert.strictEqual(await p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(history.state).work.exam.rows.length; }), 1, 'density: the reading was not logged');
  },
  fluids: async p => {   // a value is chosen, a ball is timed if there is one, and the reading goes into the table
    await p.locator('#live .bob-btn').last().click();
    if (await p.isVisible('#btnGo')) { await p.click('#btnGo'); await p.waitForTimeout(100); await p.click('#btnGo'); await p.waitForTimeout(300); await p.click('#btnGo'); }
    if (await p.isVisible('#in1')) { await p.fill('#in0', '95.5'); await p.fill('#in1', '80'); await p.click('#btnLog'); } else await log(p);   // a water level under the starting one is refused
    assert.strictEqual(await p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(history.state).work.exam.rows.length; }), 1, 'fluids: the reading was not logged');
  },
  photo: async p => {   // a value is chosen, a leaf is watched or a voltage is raised until the current stops, and the reading goes into the table
    await p.locator('#live .bob-btn').last().click();
    if (await p.isVisible('#btnGo')) { await p.click('#btnGo'); await p.waitForFunction(() => photo.state.set.phase === 'done', null, { timeout: 15000 }); await p.click(await p.evaluate(() => (photo.E.reads(photo.state.set)[0] ? '#btnFalls' : '#btnStays'))); }
    else {
      const v = await p.evaluate(() => photo.E.reads(photo.state.set)[0].toFixed(2));
      if (await p.locator('#in-V').count()) await p.locator('#in-V').evaluate((e, v) => { e.value = v; e.dispatchEvent(new Event('input')); }, v);
      await p.fill('#in0', v); await p.click('#btnLog');
    }
    assert.strictEqual(await p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(history.state).work.exam.rows.length; }), 1, 'photo: the reading was not logged');
  },
  electronics: async p => {   // a value is chosen, the capacitor empties or the screen gets its squares, and the reading goes into the table
    await p.locator('#live .bobs').first().locator('button').last().click(); const kind = await p.evaluate(() => electronics.state.set.kind);
    if (kind === 'logic') await p.click(await p.evaluate(() => (electronics.K.logic(electronics.state.set) ? '#btnOn' : '#btnOff')));
    else {
      if (kind === 'rc') { await p.locator('#live .bobs').first().locator('button').first().click(); await p.click('#btnGo'); await p.waitForFunction(() => electronics.state.set.phase === 'done', null, { timeout: 15000 }); }
      if (kind === 'rect') { await p.locator('#live .bobs').nth(1).locator('button').last().click(); await p.locator('#live .bobs').nth(2).locator('button').last().click(); }
      for (const [n, v] of (await p.evaluate(() => { const { E, state } = electronics; return E.row(state.exam.id, state.set, 0).truth; })).entries()) await p.fill('#in' + n, v.toFixed(3));
      await p.click('#btnLog');
    }
    assert.strictEqual(await p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(history.state).work.exam.rows.length; }), 1, 'electronics: the reading was not logged');
  },
  waves: async p => {   // a value is chosen, the bench is started, the wire is tuned or the watch is stopped, and the reading goes into the table
    await p.locator('#live .bob-btn').first().click(); const id = await p.evaluate(() => waves.state.exam.id); await p.click('#btnGo');
    if (await p.locator('#inPos, #inTurn').count()) await p.locator('#inPos, #inTurn').evaluate(e => { e.value = waves.E.due(waves.state.set); e.dispatchEvent(new Event('input')); });
    else if (await p.isVisible('#btnWatch')) { await p.waitForTimeout(300); await p.click('#btnWatch'); } else await p.waitForFunction(() => waves.state.set.phase === 'done');
    await p.fill('#in0', await p.evaluate(() => waves.E.reads(waves.state.set).toFixed(2))); await p.click('#btnLog');
    if (await p.evaluate(() => waves.state.set.phase === 'go')) await p.click('#btnGo');   // switched off, so that the clock stands still
    assert.strictEqual(await p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(history.state).work.exam.rows.length; }), 1, 'waves ' + id + ': the reading was not logged');
  },
  stretch: async p => {   // a load is chosen, it hangs still, the bubble is brought to the middle, and all scales go into the table
    await p.locator('#live .bob-btn').last().click(); await p.click('#btnGo'); await p.waitForFunction(() => stretch.state.set.phase === 'done');
    if (await p.isVisible('#inScrew')) await p.locator('#inScrew').evaluate(e => { e.value = stretch.K.needs(stretch.state.set); e.dispatchEvent(new Event('input')); });
    const all = await p.evaluate(() => stretch.E.reads(stretch.state.set).map((v, i) => v.toFixed(stretch.E.PRACTICALS[stretch.state.exam.id].digits[i]))); for (let i = 0; i < all.length; i++) await p.fill('#in' + i, all[i]); await p.click('#btnLog');
    assert.strictEqual(await p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(history.state).work.exam.rows.length; }), 1, 'stretch: the reading was not logged');
  },
  pressure: async p => {   // a value is chosen, the bench comes to rest, and all its scales go into the table
    await p.locator('#live .bob-btn').first().click(); await p.click('#btnGo'); await p.waitForFunction(() => pressure.state.set.phase === 'done', null, { timeout: SLOW });
    const all = await p.evaluate(() => pressure.E.reads(pressure.state.set).map(v => v.toFixed(1))); for (let i = 0; i < all.length; i++) await p.fill('#in' + i, all[i]); await p.click('#btnLog');
    assert.strictEqual(await p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(history.state).work.exam.rows.length; }), 1, 'pressure: the reading was not logged');
  },
  forces: async p => {   // a value is chosen, the bench is worked until its scale can be read, and the reading goes into the table
    await p.locator('#live .bob-btn').first().click();
    const kind = await p.evaluate(() => forces.state.set.kind);
    if (kind === 'lever') await p.locator('#inPos').evaluate(e => { e.value = forces.K.needs(forces.state.set).toFixed(1); e.dispatchEvent(new Event('input')); });
    if (kind === 'block') { await p.click('#btnGo'); await p.waitForFunction(() => forces.state.set.phase === 'stopped'); }
    if (kind === 'beam') for (const i of await p.evaluate(() => forces.K.weigh(forces.K.inPan(forces.state.set)).flatMap((on, i) => (on ? [i] : [])))) await p.locator('#live .bobs').nth(1).locator('button').nth(i).click();
    await p.fill('#in0', await p.evaluate(() => String(forces.E.reading(forces.state.set).toFixed(1)))); await p.click('#btnLog');
    assert.strictEqual(await p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(history.state).work.exam.rows.length; }), 1, 'forces: the reading was not logged');
  },
  motion: async p => {   // a value is chosen, the thing is let go, the watch is worked where there is one, and the reading goes into the table
    await p.locator('#live .bob-btn').first().click(); await p.locator('#live .film .bob-btn').last().click();
    const id = await p.evaluate(() => motion.state.exam.id), timed = await p.evaluate(id => motion.E.timed(id), id); await p.click('#btnGo');
    if (timed) { if (id !== 'ramp') await p.click('#btnWatch'); await p.waitForTimeout(300); await p.click('#btnWatch'); } else await p.waitForFunction(() => motion.state.set.phase === 'done');
    await p.fill('#in0', await p.evaluate(() => motion.E.reads(motion.state.set).toFixed(2))); await p.click('#btnLog');
    assert.strictEqual(await p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(history.state).work.exam.rows.length; }), 1, 'motion ' + id + ': the reading was not logged');
  },
  mirrors: async p => {   // a value is chosen, every image is made sharp, and both readings go into the table
    const id = await p.evaluate(() => mirrors.state.exam.id), eyes = await p.evaluate(() => (mirrors.K.EYES[mirrors.state.set.kind] || []).length);
    await p.locator('#live .bob-btn').first().click();
    for (let n = 0; n < Math.max(1, eyes); n++) {
      if (eyes) await p.locator('#live > div').nth(1).locator('.bob-btn').nth(n).click();
      if (await p.isVisible('#inPlace')) await p.locator('#inPlace').evaluate(e => { e.value = mirrors.K.target(mirrors.state.set); e.dispatchEvent(new Event('input')); });
      await p.fill('#in' + n, await p.evaluate(() => mirrors.K.reads(mirrors.state.set).toFixed(2)));
    }
    await p.click('#btnLog'); assert.strictEqual(await p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(history.state).work.exam.rows.length; }), 1, 'mirrors ' + id + ': the row was not logged');
  },
  magnets: async p => {   // the compass is turned, a ball is brought near, a plate is pulled off or a scale is read, and a row goes into the table
    const id = await p.evaluate(() => magnets.state.exam.id), rows = () => p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(history.state).work.exam.rows.length; });
    if (id === 'map') await p.locator('#inTurn').evaluate(e => { e.value = Math.round(magnets.K.settle(magnets.state.set)); e.dispatchEvent(new Event('input')); });
    else await p.locator('#live .bob-btn').first().click();
    if (await p.isVisible('#btnGo')) { await p.click('#btnGo'); if (id !== 'charge') await p.waitForFunction(() => magnets.state.set.phase === 'stopped', null, { timeout: 15000 }); }   // the slowest magnet needs 6 s
    if (id === 'charge') await p.selectOption('#selObs', { index: 1 });
    else if (id !== 'map') { const r = await p.evaluate(() => magnets.E.truth(magnets.state.exam.id, magnets.state.set).map(v => v.toFixed(2))); await p.fill('#in0', r[0]); if (r[1]) await p.fill('#in1', r[1]); }
    await p.click('#btnLog'); assert.strictEqual(await rows(), 1, 'magnets: the row was not logged');
  },
  transfer: async p => {   // a run goes to its end, a cube is read twice, a can is cooled until it mists over, and the reading goes into the table
    if (await p.locator('#live .bob-btn').count()) await p.locator('#live .bob-btn').first().click();
    if (await p.isVisible('#btnGo')) {
      await p.click('#btnGo'); if (await p.evaluate(() => transfer.state.set.kind === 'dew')) { await p.evaluate(() => { const s = transfer.state.set; s.T = transfer.K.dewOf(s); }); await p.waitForFunction(() => transfer.state.set.mist); await p.click('#btnGo'); }
      else await p.waitForFunction(() => transfer.state.set.phase === 'stopped');
    }
    const r = await p.evaluate(() => transfer.E.truth(transfer.state.exam.id, transfer.state.set).map(v => v.toFixed(2))); await p.fill('#in0', r[0]); if (r[1]) await p.fill('#in1', r[1]); await p.click('#btnLog');
    assert.strictEqual(await p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(history.state).work.exam.rows.length; }), 1, 'transfer: the reading was not logged');
  },
  meters: async p => {   // a value is chosen, a hidden part is tried both ways round, and the reading goes into the table
    await p.locator('#live .bob-btn').first().click();
    if (await p.isVisible('#selObs')) { await p.waitForTimeout(150); await p.click('#btnSwap'); await p.waitForTimeout(150); await p.selectOption('#selObs', { index: 1 }); await p.click('#btnLog'); } else await log(p);
    assert.strictEqual(await p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(history.state).work.exam.rows.length; }), 1, 'meters: the reading was not logged');
  },
  heat: async p => {   // the clock is started and paused, and the reading goes into the table
    if (await p.locator('#live .bob-btn').count()) await p.locator('#live .bob-btn').last().click();
    await p.click('#btnGo'); await p.waitForTimeout(300); await p.click('#btnGo'); await log(p);
    assert.strictEqual(await p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(history.state).work.exam.rows.length; }), 1, 'heat: the reading was not logged');
  },
  salt: async p => {   // one test, what it showed and what it means
    await p.click('[data-cat=gas]'); await p.click('[data-test=dilute]'); await p.selectOption('#selObs', { index: 1 }); await p.selectOption('#selInf', 'no'); await p.click('#btnLog');
    assert.strictEqual(await p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(history.state).work.exam.rows.length; }), 1, 'salt: the test was not logged');
  },
  kitchen: async p => {   // the bench is used, the lab reads the instrument, and the reading goes into the table
    const act = await p.inputValue('#selPractical'), rows = () => p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(history.state).work.exam.rows.length; }), before = await rows();
    if (act === 'wire') await p.click('.tile');
    if (act === 'filter' || act === 'colour') await p.click('#live .btn-primary');
    if (act === 'sort') { await p.locator('#live .btn').first().click(); await p.locator('#live .seg-btn').first().click(); }
    await p.click('#btnHelp'); await p.click('#btnLog');
    assert.strictEqual(await rows(), before + 1, 'kitchen: the reading was not logged');
  },
  garden: async p => {   // the lab uses the bench and reads it, and the reading goes into the table
    const rows = () => p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(history.state).work.exam.rows.length; }), before = await rows();
    await p.click('#btnHelp'); await p.click('#btnLog');
    assert.strictEqual(await rows(), before + 1, 'garden: the reading was not logged');
  },
  balance: async p => {   // the lab uses the bench and reads it, and the reading goes into the table
    const rows = () => p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(history.state).work.exam.rows.length; }), before = await rows();
    await p.click('#btnHelp'); await p.click('#btnLog');
    assert.strictEqual(await rows(), before + 1, 'balance: the reading was not logged');
  },
  sky: async p => {   // the lab sets the bench and reads it, and the reading goes into the table
    const rows = () => p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(history.state).work.exam.rows.length; }), before = await rows();
    await p.click('#btnHelp'); await p.click('#btnLog');
    assert.strictEqual(await rows(), before + 1, 'sky: the reading was not logged');
  },
  glow: async p => {   // the lab uses the bench and reads it, and the reading goes into the table
    const rows = () => p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(history.state).work.exam.rows.length; }), before = await rows();
    await p.click('#btnHelp'); await p.click('#btnLog');
    assert.strictEqual(await rows(), before + 1, 'glow: the reading was not logged');
  },
  push: async p => {   // the lab uses the bench and reads it, and the reading goes into the table
    const rows = () => p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(history.state).work.exam.rows.length; }), before = await rows();
    await p.click('#btnHelp'); await p.click('#btnLog');
    assert.strictEqual(await rows(), before + 1, 'push: the reading was not logged');
  },
  chance: async p => {   // the lab sets the bench and reads it, and the reading goes into the table
    const rows = () => p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(history.state).work.exam.rows.length; }), before = await rows();
    await p.click('#btnHelp'); await p.click('#btnLog');
    assert.strictEqual(await rows(), before + 1, 'chance: the reading was not logged');
  },
  microscope: async p => {
    const obj = { size: 1, pollen: 1 }[await p.inputValue('#selPractical')] || 2;
    await p.click(`.lens-btn >> nth=${obj}`); await p.click('#btnFocus');
    const eye = await p.locator('#viewHit').boundingBox();
    await p.mouse.click(eye.x + eye.width * 0.5, eye.y + eye.height * 0.55);   // puts a mark in the counting practicals
    await p.mouse.click(eye.x + eye.width * 0.65, eye.y + eye.height * 0.4);
    if (await p.isVisible('#in0')) await log(p);
  }
};
// What was seen or read, then something else, then the first once more: two rows. The crystals lab once stopped at the first row, and no practical could be finished.
async function twice(p, lab) {
  const rows = () => p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); return JSON.parse(history.state).work.exam.rows.length; });
  for (const [i, n] of [[0, 1], [1, 2], [0, 2]]) {
    if (await p.isVisible('#numObs')) await p.fill('#numObs', String(40 + i)); else await p.selectOption('#selObs', { index: 2 - i });
    await p.click('#btnLog'); assert.strictEqual(await rows(), n, `${lab}: ${n === 1 ? 'the test was not written down' : i ? 'no second row was written down' : 'the same row was written down again'}`);
  }
}
async function log(p) { await type(p, '#entry input[type=number]'); await p.click('#btnLog'); }
async function type(p, where) {
  let n = 0;
  for (const e of await p.locator(where).all()) if (await e.isVisible() && await e.isEnabled()) await e.fill(String(2 + 3 * n++));
}

// Everything the student can see or has typed, and the saved copy itself
const look = p => p.evaluate(() => {
  window.dispatchEvent(new Event('pagehide'));
  const { at, ...saved } = JSON.parse(history.state);
  const seen = s => document.querySelector(s) && document.querySelector(s).innerText;
  return { saved, step: document.body.dataset.step, mode: document.body.dataset.mode, panel: seen('#panelExam'), live: seen('#live'), tools: seen('#tools') };
});

(async () => {
  const browser = await chromium.launch(), only = process.argv[2];
  let count = 0;
  for (const id in labs) {
    if (!labs[id].ready || (only && only !== id)) continue;
    const url = pathToFileURL(path.join(site, 'public', labs[id].file)).href;   // the file that students pass around
    const context = await browser.newContext({ viewport: { width: 390, height: 800 } }), errors = []; context.setDefaultTimeout(5000);
    const open = async (address = url, where = context) => { const p = await where.newPage(); p.on('pageerror', e => errors.push(e.message)); await p.goto(address); return p; };
    const same = async (p, what) => {
      const before = await look(p);
      await p.reload();
      assert.deepStrictEqual(await look(p), before, `${id}: ${what} changed after a reload`);
      assert.strictEqual(await p.locator('#kept').count(), 0, `${id}: a reload needs no notice`);
      count++;
    };
    let p = await open();
    await p.click('#tabExam');
    const practicals = await p.locator('#selPractical option').evaluateAll(o => o.map(x => x.value));
    if (!practicals.length) practicals.push(...track.filter(t => t[1] === id && t[2]).map(t => t[2]));
    await p.close();
    for (const name of practicals) {
      p = await open(url + '#practical-' + name);
      const at = what => `${name}, ${what}`;
      await p.locator('#st0 input[type=radio]').first().check();
      await type(p, '#st0 input[type=number]');
      await same(p, at('half-made predictions'));
      await p.click('#btnLock');
      assert.strictEqual(await p.getAttribute('body', 'data-step'), '1', `${id}: ${name} did not lock`);
      await same(p, at('predictions'));
      if (await p.locator('#btnAuto').count()) { await p.click('#btnAuto'); await same(p, at('set-up')); }
      await p.click('#btnCheck, #btnSetup');
      assert.strictEqual(await p.getAttribute('body', 'data-step'), '2', `${id}: ${name} did not reach Measure`);
      await same(p, at('bench'));
      await type(p, '#entry input[type=number], #st2 input[type=number]');
      await same(p, at('half-typed reading'));
      await look(p); await (LOG[id] || log)(p);
      await same(p, at('logged reading'));
      const before = await look(p);
      await p.click('#tabExplore'); await p.click('#tabExam');
      assert.deepStrictEqual(await look(p), before, `${id}: ${at('logged reading')} changed after a visit to Explore Mode`);
      await p.evaluate(() => history.replaceState(null, ''));   // as when a reload is quicker than the browser
      await p.reload();
      assert.strictEqual(await p.locator('#kept').count(), 0, `${id}: notice after a quick reload`);
      assert.deepStrictEqual(await look(p), before, `${id}: ${at('logged reading')} changed after a quick reload`);
      await p.close({ runBeforeUnload: false });
    }

    // Inside a frame that forgets localStorage, as Kolibri's does for a guest
    const frame = path.join(os.tmpdir(), `offlinelabs-frame-${id}.html`);
    fs.writeFileSync(frame, `<iframe src="${url}" style="width:380px;height:780px"></iframe>`);
    p = await open(pathToFileURL(frame).href);
    const inside = () => p.frameLocator('iframe');
    if (await inside().locator('#kept').count()) await inside().locator('#kept .btn >> nth=1').click();
    await inside().locator('#tabExam').click();
    await inside().locator('#st0 input[type=radio]').first().check(); await type(inside(), '#st0 input[type=number]'); await inside().locator('#btnLock').click();
    await p.waitForTimeout(100);
    await p.frames()[1].evaluate(() => { history.replaceState(null, ''); localStorage.clear(); });
    await p.reload();
    assert.strictEqual(await inside().locator('body').getAttribute('data-step'), '1', `${id}: lost after a reload inside a frame`);
    await p.close(); fs.rmSync(frame);
    p = await open(); await p.evaluate(() => { history.replaceState(null, ''); localStorage.clear(); }); await p.close({ runBeforeUnload: false });

    // The phone kills the page without warning; the lab is then opened again.
    p = await open(url + '#practical-' + practicals[0]);
    if (await p.isVisible('#kept')) await p.click('#kept .btn >> nth=1');   // a lab may keep one piece of work for each practical
    await p.locator('#st0 input[type=radio]').first().check(); await type(p, '#st0 input[type=number]'); await p.click('#btnLock');
    await p.waitForTimeout(1300);   // no more than the autosave needs
    const saved = await p.evaluate(() => JSON.parse(history.state).run);
    const cdp = await context.newCDPSession(p); cdp.send('Page.crash').catch(() => {}); await new Promise(r => p.once('crash', r));
    p = await open();
    assert.deepStrictEqual([await p.getAttribute('body', 'data-step'), (await look(p)).saved.run], ['1', saved], `${id}: lost when the phone closed the page`);
    assert.ok(await p.isVisible('#kept'), `${id}: no notice on a new visit`);
    await p.click('#kept .btn >> nth=1');
    assert.strictEqual(await p.getAttribute('body', 'data-step'), '0', `${id}: "Start new" did not start again`);
    assert.notStrictEqual((await look(p)).saved.run, saved);
    await p.click('#tabExplore'); await p.reload();
    assert.strictEqual(await p.getAttribute('body', 'data-mode'), 'explore', `${id}: a reload left Explore Mode`);

    // A saved copy that this version cannot open must not lock the student out.
    await p.goto('about:blank'); await p.goto(url);
    await p.evaluate(key => localStorage.setItem(key, JSON.stringify({ v: JSON.parse(history.state || '{"v":1}').v, id: 'gone', run: 1, begun: true, mode: 'exam', fields: {}, work: { exam: { id: 'gone' } } })), 'offlinelabs.' + id);
    assert.deepStrictEqual(errors, [], id);
    await p.close(); p = await open();
    await p.waitForFunction(() => performance.getEntriesByType('navigation')[0].type === 'reload' && document.body.dataset.mode);
    errors.length = 0;   // the page may complain in the moment before it opens again, clean
    await p.click('#tabExam');
    assert.strictEqual(await p.getAttribute('body', 'data-step'), '0', `${id}: a damaged save locks the lab`);

    // Storage blocked, as in some viewers: a reload still works.
    const viewer = await browser.newContext();
    await viewer.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } }));
    p = await open(url + '#practical-' + practicals[0], viewer);
    await p.locator('#st0 input[type=radio]').first().check(); await type(p, '#st0 input[type=number]'); await p.click('#btnLock');
    await same(p, 'work with storage blocked');
    assert.deepStrictEqual(errors, [], id);
    await viewer.close(); await context.close();
    console.log('ok', id, practicals.join(', '));
  }
  await browser.close();
  assert.ok(count, 'no lab was tested');
  console.log(count + ' reloads, nothing lost');
})().catch(e => { console.error(e); process.exit(1); });
