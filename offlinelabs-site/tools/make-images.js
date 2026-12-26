// Redraws the icons, the lab picture and the share picture. Needs Playwright; the site build does not.
// Run after a build whenever the look changes: node offlinelabs-site/tools/make-images.js, then build again.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const src = path.join(__dirname, '..', 'src'), root = path.join(__dirname, '..', '..');
const icon = (r, s) => fs.readFileSync(path.join(__dirname, 'icon.svg'), 'utf8').replace('@R@', r).replace('@S@', s);

(async () => {
  const b = await chromium.launch();
  fs.mkdirSync(path.join(src, 'img'), { recursive: true });
  for (const [name, size, r, s] of [['icon-192', 192, 112, 0.9], ['icon-512', 512, 112, 0.9], ['maskable-512', 512, 0, 0.68], ['apple-touch-icon', 180, 0, 0.82], ['favicon-48', 48, 112, 1]]) {
    const p = await b.newPage({ viewport: { width: size, height: size } });
    await p.setContent(`<style>body{margin:0}svg{display:block}</style>${icon(r, s)}`);
    await p.screenshot({ path: path.join(src, 'icons', name + '.png'), omitBackground: true });
    await p.close();
  }
  // The lab's own bench, half a drop past the end point, without its text labels
  const p = await b.newPage({ viewport: { width: 1290, height: 1000 }, deviceScaleFactor: 1.5 });
  await p.goto(pathToFileURL(path.join(root, 'titration-lab', 'dist', 'titration-lab.html')).href);
  for (let i = 0; i < 20; i++) await p.click('#btnOneMl');
  await p.click('#btnHalfDrop');
  await p.addStyleTag({ content: '#volChip,#systemBadge,.topbar{visibility:hidden}' });
  await p.waitForTimeout(3000);
  await p.locator('.bench-wrapper').screenshot({ path: path.join(src, 'img', 'titration.jpg'), type: 'jpeg', quality: 78 });
  // The circuit bench with a lamp lit
  const c = await b.newPage({ viewport: { width: 1290, height: 1000 }, deviceScaleFactor: 1.5 });
  await c.goto(pathToFileURL(path.join(root, 'circuit-lab', 'dist', 'circuit-lab.html')).href);
  await c.selectOption('#selPreset', 'lampsParallel');
  await c.click('#live .btn-pour');
  await c.addStyleTag({ content: '.topbar{visibility:hidden}' });
  await c.waitForTimeout(1500);
  await c.locator('.bench-wrapper').screenshot({ path: path.join(src, 'img', 'circuits.jpg'), type: 'jpeg', quality: 78 });
  // Meters and wires: the contact on the wire, with both needles in the middle
  const wires = await b.newPage({ viewport: { width: 1290, height: 1000 }, deviceScaleFactor: 1.5 });
  await wires.goto(pathToFileURL(path.join(root, 'meters-lab', 'dist', 'meters-lab.html')).href);
  await wires.locator('#at').evaluate(e => { e.value = 72; e.dispatchEvent(new Event('input')); });
  await wires.addStyleTag({ content: '.topbar{visibility:hidden}' });
  await wires.waitForTimeout(1500);
  await wires.locator('.bench-wrapper').screenshot({ path: path.join(src, 'img', 'meters.jpg'), type: 'jpeg', quality: 78 });
  // The optical bench with a sharp image on the screen
  const o = await b.newPage({ viewport: { width: 1290, height: 1000 }, deviceScaleFactor: 1.5 });
  await o.goto(pathToFileURL(path.join(root, 'optics-lab', 'dist', 'optics-lab.html')).href);
  await o.locator('#live input').nth(1).evaluate(e => { e.value = 61; e.dispatchEvent(new Event('input')); });
  await o.addStyleTag({ content: '.topbar{visibility:hidden}' });
  await o.waitForTimeout(1500);
  await o.locator('.bench-wrapper').screenshot({ path: path.join(src, 'img', 'optics.jpg'), type: 'jpeg', quality: 78 });
  // Mirrors, blocks and lenses: a ray that leaves a half-round block, and the part of it that is reflected
  {
    const q = await b.newPage({ viewport: { width: 1290, height: 1000 }, deviceScaleFactor: 1.5 });
    await q.goto(pathToFileURL(path.join(root, 'mirrors-lab', 'dist', 'mirrors-lab.html')).href + '#try-half');
    await q.addStyleTag({ content: '.topbar,.toast{visibility:hidden}' });
    await q.waitForTimeout(500);
    await q.locator('.bench-wrapper').screenshot({ path: path.join(src, 'img', 'mirrors.jpg'), type: 'jpeg', quality: 78 });
  }
  // The microscope on dividing cells in an onion root tip
  const m = await b.newPage({ viewport: { width: 1290, height: 1000 }, deviceScaleFactor: 1.5 });
  await m.goto(pathToFileURL(path.join(root, 'microscope-lab', 'dist', 'microscope-lab.html')).href + '#slide-root');
  await m.locator('.lens-btn').nth(2).click();
  await m.click('#btnFocus');
  await m.addStyleTag({ content: '.topbar{visibility:hidden}' });
  await m.waitForTimeout(1500);
  await m.locator('.bench-wrapper').screenshot({ path: path.join(src, 'img', 'microscope.jpg'), type: 'jpeg', quality: 78 });
  // The pendulum in the middle of a swing
  const w = await b.newPage({ viewport: { width: 1290, height: 1000 }, deviceScaleFactor: 1.5 });
  await w.goto(pathToFileURL(path.join(root, 'pendulum-lab', 'dist', 'pendulum-lab.html')).href);
  await w.locator('#live input[type=range]').nth(1).evaluate(e => { e.value = 28; e.dispatchEvent(new Event('input')); });
  await w.click('#btnGo');
  await w.waitForTimeout(700);
  await w.click('#btnPause');
  await w.addStyleTag({ content: '.topbar,.shot-flag{visibility:hidden}.watch .btn{opacity:1!important}' });
  await w.waitForTimeout(300);
  await w.locator('.bench-wrapper').screenshot({ path: path.join(src, 'img', 'pendulum.jpg'), type: 'jpeg', quality: 78 });
  // Motion and oscillation: a ball on its way down the slope, with its place at every half second
  {
    const q = await b.newPage({ viewport: { width: 1290, height: 1000 }, deviceScaleFactor: 1.5 });
    await q.goto(pathToFileURL(path.join(root, 'motion-lab', 'dist', 'motion-lab.html')).href + '#try-ramp');
    await q.addStyleTag({ content: '.topbar,.toast{visibility:hidden}' });
    await q.click('#btnGo');
    await q.waitForTimeout(3000);
    await q.click('#btnPause');
    await q.waitForTimeout(300);
    await q.locator('.bench-wrapper').screenshot({ path: path.join(src, 'img', 'motion.jpg'), type: 'jpeg', quality: 78 });
  }
  // Vernier callipers closed on a glass marble
  {
    const q = await b.newPage({ viewport: { width: 1290, height: 1000 }, deviceScaleFactor: 1.5 });
    await q.goto(pathToFileURL(path.join(root, 'callipers-lab', 'dist', 'callipers-lab.html')).href + '#try-vernier');
    await q.addStyleTag({ content: '.topbar,.toast{visibility:hidden}' });
    await q.selectOption('#selItem', 'ball');
    await q.click('#btnGo');
    await q.waitForTimeout(3000);
    await q.locator('.bench-wrapper').screenshot({ path: path.join(src, 'img', 'callipers.jpg'), type: 'jpeg', quality: 78 });
  }
  // The resonance tube at its second loud place
  const u = await b.newPage({ viewport: { width: 1290, height: 1000 }, deviceScaleFactor: 1.5 });
  await u.goto(pathToFileURL(path.join(root, 'sound-lab', 'dist', 'sound-lab.html')).href);
  await u.locator('#live input[type=range]').first().evaluate(e => { e.value = 49.9; e.dispatchEvent(new Event('input')); });
  await u.click('#btnGo');
  await u.addStyleTag({ content: '.topbar{visibility:hidden}' });
  await u.waitForTimeout(600);
  await u.locator('.bench-wrapper').screenshot({ path: path.join(src, 'img', 'sound.jpg'), type: 'jpeg', quality: 78 });
  // Permanganate one drop past the end point
  const r = await b.newPage({ viewport: { width: 1290, height: 1000 }, deviceScaleFactor: 1.5 });
  await r.goto(pathToFileURL(path.join(root, 'redox-lab', 'dist', 'redox-lab.html')).href);
  for (let i = 0; i < 10; i++) await r.click('#btnOneMl');
  await r.click('#btnOneDrop');
  await r.addStyleTag({ content: '#volChip,.topbar{visibility:hidden}' });
  await r.waitForTimeout(3000);
  await r.locator('.bench-wrapper').screenshot({ path: path.join(src, 'img', 'redox.jpg'), type: 'jpeg', quality: 78 });
  // The test-tube bench with the five things to try done, copper in hand
  const tt = await b.newPage({ viewport: { width: 1290, height: 1000 }, deviceScaleFactor: 1.5 });
  await tt.goto(pathToFileURL(path.join(root, 'testtube-lab', 'dist', 'testtube-lab.html')).href);
  await tt.evaluate(() => {
    const fill = (n, salt, acts) => { bench.pickSlot(n); bench.take(salt, true); const q = bench.tubes()[n], K = bench.K; acts.forEach(([b, d]) => { K.add(q.k, b, d); q.acts.push([b, d]); }); q.stood = 1.2; };
    fill(1, 'Fe3-Cl', [['naoh', 6]]); fill(2, 'Pb-NO3', [['ki', 6]]); fill(3, 'Fe2-SO4', [['naoh', 6]]); bench.K.stand(bench.tubes()[3].k); fill(4, 'Al-NO3', [['naoh', 5]]); fill(5, 'Cu-SO4', [['ammonia', 18]]); fill(0, 'Cu-SO4', [['naoh', 7]]); bench.tubes()[0].stood = 0.45;
  });
  await tt.addStyleTag({ content: '.topbar,.toast{visibility:hidden}' });
  await tt.waitForTimeout(900);
  await tt.locator('.bench-wrapper').screenshot({ path: path.join(src, 'img', 'testtube.jpg'), type: 'jpeg', quality: 78 });
  // Metals and reactions: silver crystals on a strip of copper
  {
    const x = await b.newPage({ viewport: { width: 1290, height: 1000 }, deviceScaleFactor: 1.5 });
    await x.goto(pathToFileURL(path.join(root, 'metals-lab', 'dist', 'metals-lab.html')).href);
    await x.evaluate(() => Object.assign(metals.state.free.w.strip, { metal: 'Cu', salt: 'Ag' })); await x.dispatchEvent('#langSelect', 'change');
    await x.click('#btnGo'); await x.waitForTimeout(7000);
    await x.addStyleTag({ content: '.topbar,.toast{visibility:hidden}' });
    await x.waitForTimeout(300);
    await x.locator('.bench-wrapper').screenshot({ path: path.join(src, 'img', 'metals.jpg'), type: 'jpeg', quality: 78 });
  }
  // Titration problems: iodine and starch, just before the blue goes
  {
    const x = await b.newPage({ viewport: { width: 1290, height: 1000 }, deviceScaleFactor: 1.5 });
    await x.goto(pathToFileURL(path.join(root, 'problems-lab', 'dist', 'problems-lab.html')).href); await x.selectOption('#selJob', 'iodine');
    for (let i = 0; i < 24; i++) await x.click('#btnOneMl');
    await x.click('#btnAdd'); await x.addStyleTag({ content: '.topbar,.toast{visibility:hidden}' });
    await x.waitForTimeout(600);
    await x.locator('.bench-wrapper').screenshot({ path: path.join(src, 'img', 'problems.jpg'), type: 'jpeg', quality: 78 });
  }
  // Hard water and soap: foam in distilled water, white bits with a calcium salt
  {
    const x = await b.newPage({ viewport: { width: 1290, height: 1000 }, deviceScaleFactor: 1.5 });
    await x.goto(pathToFileURL(path.join(root, 'hardwater-lab', 'dist', 'hardwater-lab.html')).href); await x.selectOption('#selKind', 'salts'); await x.evaluate(() => Object.assign(hardwater.state.free.w.salts, { salt: 'calciumChloride', test: 'soap' })); await x.dispatchEvent('#langSelect', 'change');
    await x.click('#btnGo'); await x.waitForFunction(() => hardwater.state.free.n === 1);
    await x.addStyleTag({ content: '.topbar,.toast{visibility:hidden}' });
    await x.locator('#bench').screenshot({ path: path.join(src, 'img', 'hardwater.jpg'), type: 'jpeg', quality: 78 });
  }
  // Comparing electrodes: chlorine and hydrogen from concentrated salt solution
  {
    const x = await b.newPage({ viewport: { width: 1290, height: 1000 }, deviceScaleFactor: 1.5 });
    await x.goto(pathToFileURL(path.join(root, 'electrodes-lab', 'dist', 'electrodes-lab.html')).href); await x.selectOption('#selKind', 'gases'); await x.evaluate(() => Object.assign(electrodes.state.free.w.gases, { liquid: 'brine', check: 'litmus' })); await x.dispatchEvent('#langSelect', 'change');
    await x.click('#btnGo'); await x.waitForFunction(() => electrodes.state.free.n === 1);
    await x.addStyleTag({ content: '.topbar,.toast{visibility:hidden}' });
    await x.locator('#bench').screenshot({ path: path.join(src, 'img', 'electrodes.jpg'), type: 'jpeg', quality: 78 });
  }
  // Making gases: chlorine in an open jar
  {
    const x = await b.newPage({ viewport: { width: 1290, height: 1000 }, deviceScaleFactor: 1.5 });
    await x.goto(pathToFileURL(path.join(root, 'gases-lab', 'dist', 'gases-lab.html')).href); await x.evaluate(() => Object.assign(gases.state.free.w.jar, { gas: 'chlorine', check: 'up' })); await x.dispatchEvent('#langSelect', 'change');
    await x.click('#btnGo'); await x.waitForFunction(() => gases.state.free.n === 1);
    await x.addStyleTag({ content: '.topbar,.toast{visibility:hidden}' });
    await x.locator('#bench').screenshot({ path: path.join(src, 'img', 'gases.jpg'), type: 'jpeg', quality: 78 });
  }
  // Plan an experiment: four beakers of hot water that are not alike
  {
    const x = await b.newPage({ viewport: { width: 1290, height: 1000 }, deviceScaleFactor: 1.5 });
    await x.goto(pathToFileURL(path.join(root, 'plan-lab', 'dist', 'plan-lab.html')).href);
    await x.click('#btnGo'); await x.waitForFunction(() => plan.state.free.n === 1);
    await x.addStyleTag({ content: '.topbar,.toast{visibility:hidden}' });
    await x.locator('#bench').screenshot({ path: path.join(src, 'img', 'plan.jpg'), type: 'jpeg', quality: 78 });
  }
  // Chemical equilibrium: a mixture of pink and blue cobalt ions
  {
    const x = await b.newPage({ viewport: { width: 1290, height: 1000 }, deviceScaleFactor: 1.5 });
    await x.goto(pathToFileURL(path.join(root, 'equilibrium-lab', 'dist', 'equilibrium-lab.html')).href); await x.selectOption('#selKind', 'cobalt'); await x.click('.row-t .chip:has-text("30")');
    await x.click('#btnGo'); await x.waitForFunction(() => equilibrium.state.free.n === 1);
    await x.addStyleTag({ content: '.topbar,.toast{visibility:hidden}' });
    await x.locator('#bench').screenshot({ path: path.join(src, 'img', 'equilibrium.jpg'), type: 'jpeg', quality: 78 });
  }
  // Catalysts, clocks and enzymes: foam from liver
  {
    const x = await b.newPage({ viewport: { width: 1290, height: 1000 }, deviceScaleFactor: 1.5 });
    await x.goto(pathToFileURL(path.join(root, 'catalyst-lab', 'dist', 'catalyst-lab.html')).href); await x.selectOption('#selKind', 'foam');
    await x.click('#btnGo'); await x.waitForFunction(() => catalyst.state.free.n === 1);
    await x.addStyleTag({ content: '.topbar,.toast{visibility:hidden}' });
    await x.locator('#bench').screenshot({ path: path.join(src, 'img', 'catalyst.jpg'), type: 'jpeg', quality: 78 });
  }
  // Organic tests: a silver mirror from ethanal
  {
    const x = await b.newPage({ viewport: { width: 1290, height: 1000 }, deviceScaleFactor: 1.5 });
    await x.goto(pathToFileURL(path.join(root, 'organic-lab', 'dist', 'organic-lab.html')).href + '#try-groups');
    await x.evaluate(() => Object.assign(organic.state.free.w.groups, { sample: 'ethanal', test: 'tollens' })); await x.dispatchEvent('#langSelect', 'change');
    await x.click('#btnGo'); await x.waitForFunction(() => organic.state.free.phase === 'done');
    await x.addStyleTag({ content: '.topbar,.toast{visibility:hidden}' });
    await x.waitForTimeout(600);
    await x.locator('.bench-wrapper').screenshot({ path: path.join(src, 'img', 'organic.jpg'), type: 'jpeg', quality: 78 });
  }
  // Separating mixtures: a yellow and a blue dye in one ink
  {
    const x = await b.newPage({ viewport: { width: 1290, height: 1000 }, deviceScaleFactor: 1.5 });
    await x.goto(pathToFileURL(path.join(root, 'mixtures-lab', 'dist', 'mixtures-lab.html')).href + '#try-dyes');
    await x.click('#live [data-v=high]'); await x.click('#btnGo'); await x.waitForFunction(() => mixtures.state.free.phase === 'done');
    await x.addStyleTag({ content: '.topbar,.toast{visibility:hidden}' });
    await x.waitForTimeout(600);
    await x.locator('.bench-wrapper').screenshot({ path: path.join(src, 'img', 'mixtures.jpg'), type: 'jpeg', quality: 78 });
  }
  // Column chromatography: the yellow and the orange compound in ten tubes
  {
    const x = await b.newPage({ viewport: { width: 1290, height: 1000 }, deviceScaleFactor: 1.5 });
    await x.goto(pathToFileURL(path.join(root, 'columns-lab', 'dist', 'columns-lab.html')).href + '#try-tubes');
    await x.click('#btnGo'); await x.waitForFunction(() => columns.state.free.phase === 'done');
    await x.addStyleTag({ content: '.topbar,.toast{visibility:hidden}' });
    await x.waitForTimeout(600);
    await x.locator('.bench-wrapper').screenshot({ path: path.join(src, 'img', 'columns.jpg'), type: 'jpeg', quality: 78 });
  }
  // Making and purifying salts: blue crystals of copper sulfate
  {
    const x = await b.newPage({ viewport: { width: 1290, height: 1000 }, deviceScaleFactor: 1.5 });
    await x.goto(pathToFileURL(path.join(root, 'crystals-lab', 'dist', 'crystals-lab.html')).href + '#try-excess'); await x.click('#live [data-v=heat]');
    await x.click('#btnGo'); await x.waitForFunction(() => crystals.state.free.phase === 'done');
    await x.addStyleTag({ content: '.topbar,.toast{visibility:hidden}' });
    await x.waitForTimeout(600);
    await x.locator('.bench-wrapper').screenshot({ path: path.join(src, 'img', 'crystals.jpg'), type: 'jpeg', quality: 78 });
  }
  // Making organic compounds: yellow crystals of dibenzalacetone
  {
    const x = await b.newPage({ viewport: { width: 1290, height: 1000 }, deviceScaleFactor: 1.5 });
    await x.goto(pathToFileURL(path.join(root, 'synthesis-lab', 'dist', 'synthesis-lab.html')).href + '#try-dba');
    await x.click('#btnGo'); await x.waitForFunction(() => synthesis.state.free.phase === 'done');
    await x.addStyleTag({ content: '.topbar,.toast{visibility:hidden}' });
    await x.waitForTimeout(600);
    await x.locator('.bench-wrapper').screenshot({ path: path.join(src, 'img', 'synthesis.jpg'), type: 'jpeg', quality: 78 });
  }
  // The rate lab with the cross half gone
  {
    const x = await b.newPage({ viewport: { width: 1290, height: 1000 }, deviceScaleFactor: 1.5 });
    await x.goto(pathToFileURL(path.join(root, 'rates-lab', 'dist', 'rates-lab.html')).href);
    await x.click('#btnGo'); await x.evaluate(() => { rates.state.set.time = 26; }); await x.click('#btnGo');
    await x.addStyleTag({ content: '.topbar,.toast{visibility:hidden}' });
    await x.waitForTimeout(300);
    await x.locator('.bench-wrapper').screenshot({ path: path.join(src, 'img', 'rates.jpg'), type: 'jpeg', quality: 78 });
  }
  // Electrolysis and separation: water split into two gases
  {
    const u = await b.newPage({ viewport: { width: 1290, height: 1000 }, deviceScaleFactor: 1.5 });
    await u.goto(pathToFileURL(path.join(root, 'electro-lab', 'dist', 'electro-lab.html')).href + '#try-water');
    await u.click('#btnGo'); await u.evaluate(() => { const s = electro.state.set; s.time = electro.K.limit(s) * 0.8; }); await u.waitForTimeout(400); await u.click('#btnGo');
    await u.addStyleTag({ content: '.topbar,.toast{visibility:hidden}' });
    await u.waitForTimeout(300);
    await u.locator('.bench-wrapper').screenshot({ path: path.join(src, 'img', 'electro.jpg'), type: 'jpeg', quality: 78 });
  }

  // Living plants: the lamp near the water plant
  {
    const u = await b.newPage({ viewport: { width: 1290, height: 1000 }, deviceScaleFactor: 1.5 });
    await u.goto(pathToFileURL(path.join(root, 'plants-lab', 'dist', 'plants-lab.html')).href);
    await u.click('#btnGo'); await u.evaluate(() => { plants.state.set.time = 280; }); await u.waitForTimeout(400); await u.click('#btnGo');
    await u.addStyleTag({ content: '.topbar,.toast{visibility:hidden}' });
    await u.waitForTimeout(300);
    await u.locator('.bench-wrapper').screenshot({ path: path.join(src, 'img', 'plants.jpg'), type: 'jpeg', quality: 78 });
  }
  // The field with a few squares drawn by lot
  {
    const q = await b.newPage({ viewport: { width: 1290, height: 1000 }, deviceScaleFactor: 1.5 });
    await q.goto(pathToFileURL(path.join(root, 'quadrat-lab', 'dist', 'quadrat-lab.html')).href);
    await q.evaluate(() => { quadrat.state.set.places = [[3, 15], [14, 12], [8, 3], [17, 6], [11, 8]]; }); await q.dispatchEvent('#langSelect', 'change');
    await q.addStyleTag({ content: '.topbar,.toast{visibility:hidden}' });
    await q.waitForTimeout(300);
    await q.locator('.bench-wrapper').screenshot({ path: path.join(src, 'img', 'quadrat.jpg'), type: 'jpeg', quality: 78 });
  }
  // Measuring the environment: the dry and the wet thermometer
  {
    const v = await b.newPage({ viewport: { width: 1290, height: 1000 }, deviceScaleFactor: 1.5 });
    await v.goto(pathToFileURL(path.join(root, 'environ-lab', 'dist', 'environ-lab.html')).href);
    await v.evaluate(() => { const f = environ.state.free; f.kind = 'air'; f.n = 1; }); await v.dispatchEvent('#langSelect', 'change');
    await v.addStyleTag({ content: '.topbar,.toast{visibility:hidden}' });
    await v.waitForTimeout(300);
    await v.locator('.bench-wrapper').screenshot({ path: path.join(src, 'img', 'environ.jpg'), type: 'jpeg', quality: 78 });
  }
  // Variation and inheritance: two pink snapdragons and their children
  {
    const g = await b.newPage({ viewport: { width: 1290, height: 1000 }, deviceScaleFactor: 1.5 });
    await g.goto(pathToFileURL(path.join(root, 'traits-lab', 'dist', 'traits-lab.html')).href);
    await g.evaluate(() => { const f = traits.state.free; Object.assign(f.w.cross, { trait: 'flower', a: 'RW', b: 'RW' }); f.seed = 77; f.n = 1; }); await g.dispatchEvent('#langSelect', 'change');
    await g.addStyleTag({ content: '.topbar,.toast{visibility:hidden}' });
    await g.waitForTimeout(300);
    await g.locator('.bench-wrapper').screenshot({ path: path.join(src, 'img', 'traits.jpg'), type: 'jpeg', quality: 78 });
  }
  // Springs and fluids: a load on two springs, one below the other
  {
    const f = await b.newPage({ viewport: { width: 1290, height: 1000 }, deviceScaleFactor: 1.5 });
    await f.goto(pathToFileURL(path.join(root, 'fluids-lab', 'dist', 'fluids-lab.html')).href);
    await f.selectOption('#selMass', '200'); await f.selectOption('#selWay', 'series');
    await f.addStyleTag({ content: '.topbar,.toast{visibility:hidden}' });
    await f.waitForTimeout(300);
    await f.locator('.bench-wrapper').screenshot({ path: path.join(src, 'img', 'fluids.jpg'), type: 'jpeg', quality: 78 });
  }
  // Photoelectric effect: an ultraviolet lamp on a zinc plate, and the leaf on its way down
  {
    const q = await b.newPage({ viewport: { width: 1290, height: 1000 }, deviceScaleFactor: 1.5 });
    await q.goto(pathToFileURL(path.join(root, 'photo-lab', 'dist', 'photo-lab.html')).href + '#try-leaf');
    await q.addStyleTag({ content: '.topbar,.toast{visibility:hidden}' });
    await q.locator('#live .bob-btn').nth(4).click();
    await q.click('#btnGo');
    await q.waitForFunction(() => window.photo.state.set.q < 0.75);
    await q.locator('.bench-wrapper').screenshot({ path: path.join(src, 'img', 'photo.jpg'), type: 'jpeg', quality: 78 });
  }
  // Electronics: the full wave of a bridge rectifier on the oscilloscope, with a small capacitor
  {
    const q = await b.newPage({ viewport: { width: 1290, height: 1000 }, deviceScaleFactor: 1.5 });
    await q.goto(pathToFileURL(path.join(root, 'electronics-lab', 'dist', 'electronics-lab.html')).href + '#try-rect');
    await q.addStyleTag({ content: '.topbar,.toast{visibility:hidden}' });
    await q.locator('#live .bobs').nth(0).locator('button').nth(2).click();
    await q.locator('#live .bobs').nth(1).locator('button').nth(1).click();
    await q.waitForTimeout(300);
    await q.locator('.bench-wrapper').screenshot({ path: path.join(src, 'img', 'electronics.jpg'), type: 'jpeg', quality: 78 });
  }
  // Density: a measuring cylinder with 65 mL of cooking oil on the balance
  {
    const q = await b.newPage({ viewport: { width: 1290, height: 1000 }, deviceScaleFactor: 1.5 });
    await q.goto(pathToFileURL(path.join(root, 'density-lab', 'dist', 'density-lab.html')).href + '#try-liquid');
    await q.addStyleTag({ content: '.topbar,.toast{visibility:hidden}' });
    await q.selectOption('#selMat', 'oil');
    await q.locator('#in-V').evaluate(e => { e.value = 65; e.dispatchEvent(new Event('input')); });
    await q.waitForTimeout(300);
    await q.locator('.bench-wrapper').screenshot({ path: path.join(src, 'img', 'density.jpg'), type: 'jpeg', quality: 78 });
  }
  // Stretching and bending: a metre rule on two knife edges, with a load in the middle
  {
    const q = await b.newPage({ viewport: { width: 1290, height: 1000 }, deviceScaleFactor: 1.5 });
    await q.goto(pathToFileURL(path.join(root, 'stretch-lab', 'dist', 'stretch-lab.html')).href + '#try-middle');
    await q.addStyleTag({ content: '.topbar,.toast{visibility:hidden}' });
    await q.locator('#inSet').evaluate(e => { e.value = 600; e.dispatchEvent(new Event('input')); });
    await q.click('#btnGo');
    await q.waitForFunction(() => stretch.state.set.phase === 'done');
    await q.locator('.bench-wrapper').screenshot({ path: path.join(src, 'img', 'stretch.jpg'), type: 'jpeg', quality: 78 });
  }
  // Liquid pressure: water runs through a pipe with a narrow part
  {
    const q = await b.newPage({ viewport: { width: 1290, height: 1000 }, deviceScaleFactor: 1.5 });
    await q.goto(pathToFileURL(path.join(root, 'pressure-lab', 'dist', 'pressure-lab.html')).href + '#try-pipe');
    await q.evaluate(() => { pressure.state.set.to = 90; pressure.state.set.look = 2; });
    await q.addStyleTag({ content: '.topbar,.toast{visibility:hidden}' });
    await q.click('#btnGo');
    await q.waitForFunction(() => pressure.state.set.t > 4);
    await q.locator('.bench-wrapper').screenshot({ path: path.join(src, 'img', 'pressure.jpg'), type: 'jpeg', quality: 78 });
  }
  // Forces: a metre rule with 200 g on the left, level with 100 g twice as far from the pivot
  {
    const m = await b.newPage({ viewport: { width: 1290, height: 1000 }, deviceScaleFactor: 1.5 });
    await m.goto(pathToFileURL(path.join(root, 'forces-lab', 'dist', 'forces-lab.html')).href);
    await m.selectOption('#selLoad', '200'); await m.selectOption('#selArm', '20'); await m.locator('#inPos').fill('90');
    await m.addStyleTag({ content: '.topbar,.toast{visibility:hidden}' });
    await m.waitForTimeout(1500);
    await m.locator('.bench-wrapper').screenshot({ path: path.join(src, 'img', 'forces.jpg'), type: 'jpeg', quality: 78 });
  }
  // Magnets: field lines of a bar magnet, drawn through eleven places
  {
    const q = await b.newPage({ viewport: { width: 1290, height: 1000 }, deviceScaleFactor: 1.5 });
    await q.goto(pathToFileURL(path.join(root, 'magnets-lab', 'dist', 'magnets-lab.html')).href);
    await q.evaluate(() => { const s = magnets.state.set; s.lines = [[0, 2], [0, 3.4], [0, 5.4], [0, 8], [0, -2], [0, -3.4], [0, -5.4], [0, -8], [-8, 1.5], [-8, -1.5], [8, 1.5], [8, -1.5]]; s.x = 7; s.y = 5.5; }); await q.dispatchEvent('#langSelect', 'change');
    await q.addStyleTag({ content: '.topbar,.toast{visibility:hidden}' });
    await q.waitForTimeout(500);
    await q.locator('.bench-wrapper').screenshot({ path: path.join(src, 'img', 'magnets.jpg'), type: 'jpeg', quality: 78 });
  }
  // The heat bench with a sample half frozen
  {
    const z = await b.newPage({ viewport: { width: 1290, height: 1000 }, deviceScaleFactor: 1.5 });
    await z.goto(pathToFileURL(path.join(root, 'heat-lab', 'dist', 'heat-lab.html')).href + '#try-tube');
    await z.click('#btnGo'); await z.evaluate(() => { heat.state.set.time = 480; }); await z.click('#btnGo');
    await z.addStyleTag({ content: '.topbar,.toast{visibility:hidden}' });
    await z.waitForTimeout(300);
    await z.locator('.bench-wrapper').screenshot({ path: path.join(src, 'img', 'heat.jpg'), type: 'jpeg', quality: 78 });
  }
  // Heat transfer: rods in boiling water, with the wax melted off as far as it goes
  {
    const w = await b.newPage({ viewport: { width: 1290, height: 1000 }, deviceScaleFactor: 1.5 });
    await w.goto(pathToFileURL(path.join(root, 'transfer-lab', 'dist', 'transfer-lab.html')).href + '#try-rods');
    await w.click('#btnGo'); await w.waitForFunction(() => transfer.state.set.phase === 'stopped');
    await w.addStyleTag({ content: '.topbar,.toast{visibility:hidden}' });
    await w.waitForTimeout(300);
    await w.locator('.bench-wrapper').screenshot({ path: path.join(src, 'img', 'transfer.jpg'), type: 'jpeg', quality: 78 });
  }
  const x = await b.newPage({ viewport: { width: 1290, height: 1000 }, deviceScaleFactor: 1.5 });
  await x.goto(pathToFileURL(path.join(root, 'rates-lab', 'dist', 'rates-lab.html')).href);
  await x.click('#btnGo'); await x.evaluate(() => { rates.state.set.time = 26; }); await x.click('#btnGo');
  await x.addStyleTag({ content: '.topbar,.toast{visibility:hidden}' });
  await x.waitForTimeout(300);
  await x.locator('.bench-wrapper').screenshot({ path: path.join(src, 'img', 'rates.jpg'), type: 'jpeg', quality: 78 });
  // Lead iodide, the yellow solid of the unknown salt lab
  const i = await b.newPage({ viewport: { width: 1290, height: 1000 }, deviceScaleFactor: 1.5 });
  await i.goto(pathToFileURL(path.join(root, 'salt-lab', 'dist', 'salt-lab.html')).href);
  await i.click('[data-cat=group]'); await i.click('[data-test=g1]'); await i.click('[data-cat=sure]'); await i.click('[data-test=iodide]');
  await i.addStyleTag({ content: '.topbar{visibility:hidden}' });
  await i.waitForTimeout(3500);
  await i.locator('.bench-wrapper').screenshot({ path: path.join(src, 'img', 'salt.jpg'), type: 'jpeg', quality: 78 });
  // The kitchen lab with ice melting over the flame
  const q = await b.newPage({ viewport: { width: 1290, height: 1000 }, deviceScaleFactor: 1.5 });
  await q.goto(pathToFileURL(path.join(root, 'kitchen-lab', 'dist', 'kitchen-lab.html')).href + '#try-heat');
  await q.click('#live .btn-primary');
  await q.waitForTimeout(5000);
  await q.addStyleTag({ content: '.topbar,.toast,#live{visibility:hidden}.bench-wrapper{position:relative!important;border-radius:0!important}.bench-wrapper *{border-radius:0!important}' });
  await q.locator('.bench-wrapper').screenshot({ path: path.join(src, 'img', 'kitchen.jpg'), type: 'jpeg', quality: 78 });
  // Seeds, plants and soil: a young bean that has just opened its leaves
  {
    const x = await b.newPage({ viewport: { width: 1290, height: 1000 }, deviceScaleFactor: 1.5, reducedMotion: 'reduce' });
    await x.goto(pathToFileURL(path.join(root, 'garden-lab', 'dist', 'garden-lab.html')).href + '#try-sprout');
    await x.locator('#live input[type=range]').first().evaluate(e => { e.value = 14; e.dispatchEvent(new Event('input')); });
    await x.waitForTimeout(500);
    await x.addStyleTag({ content: '.topbar,.toast,#live{visibility:hidden}.bench-wrapper{position:relative!important;border-radius:0!important}.bench-wrapper *{border-radius:0!important}' });
    await x.locator('.bench-wrapper').screenshot({ path: path.join(src, 'img', 'garden.jpg'), type: 'jpeg', quality: 78 });
  }
  // The balance lab with a box on four ropes
  const s = await b.newPage({ viewport: { width: 1290, height: 1000 }, deviceScaleFactor: 1.5 });
  await s.goto(pathToFileURL(path.join(root, 'balance-lab', 'dist', 'balance-lab.html')).href + '#try-pulley');
  await s.locator('#live .seg-btn').nth(3).click();
  await s.locator('#live input[type=range]').first().evaluate(e => { e.value = 60; e.dispatchEvent(new Event('input')); });
  await s.waitForTimeout(500);
  await s.addStyleTag({ content: '.topbar,.toast,#live{visibility:hidden}.bench-wrapper{position:relative!important;border-radius:0!important}.bench-wrapper *{border-radius:0!important}' });
  await s.locator('.bench-wrapper').screenshot({ path: path.join(src, 'img', 'balance.jpg'), type: 'jpeg', quality: 78 });
  // The sky lab with the globe in June
  const y = await b.newPage({ viewport: { width: 1290, height: 1000 }, deviceScaleFactor: 1.5, reducedMotion: 'reduce' });
  await y.goto(pathToFileURL(path.join(root, 'sky-lab', 'dist', 'sky-lab.html')).href + '#try-tilt');
  await y.locator('#live input[type=range]').first().evaluate(e => { e.value = 14; e.dispatchEvent(new Event('input')); });
  await y.waitForTimeout(500);
  await y.addStyleTag({ content: '.topbar,.toast,#live{visibility:hidden}.bench-wrapper{position:relative!important;border-radius:0!important}.bench-wrapper *{border-radius:0!important}' });
  await y.locator('.bench-wrapper').screenshot({ path: path.join(src, 'img', 'sky.jpg'), type: 'jpeg', quality: 78 });
  // The measuring lab with ten children who toss a coin 1000 times
  const z = await b.newPage({ viewport: { width: 1290, height: 1000 }, deviceScaleFactor: 1.5, reducedMotion: 'reduce' });
  await z.goto(pathToFileURL(path.join(root, 'measure-lab', 'dist', 'measure-lab.html')).href + '#try-chance');
  await z.locator('#live .seg-btn', { hasText: '1000' }).click();
  await z.click('#live .btn-primary');
  await z.waitForTimeout(3000);
  await z.addStyleTag({ content: '.topbar,.toast,#live{visibility:hidden}.bench-wrapper{position:relative!important;border-radius:0!important}.bench-wrapper *{border-radius:0!important}' });
  await z.locator('.bench-wrapper').screenshot({ path: path.join(src, 'img', 'chance.jpg'), type: 'jpeg', quality: 78 });
  // Pushes and pulls: paper clips hang under a magnet
  {
    const x = await b.newPage({ viewport: { width: 1290, height: 1000 }, deviceScaleFactor: 1.5, reducedMotion: 'reduce' });
    await x.goto(pathToFileURL(path.join(root, 'push-lab', 'dist', 'push-lab.html')).href + '#try-cards');
    await x.locator('#live .btn-primary').click();
    await x.waitForTimeout(500);
    await x.addStyleTag({ content: '.topbar,.toast,#live{visibility:hidden}.bench-wrapper{position:relative!important;border-radius:0!important}.bench-wrapper *{border-radius:0!important}' });
    await x.locator('.bench-wrapper').screenshot({ path: path.join(src, 'img', 'push.jpg'), type: 'jpeg', quality: 78 });
  }
  // Light, shadows and sound: a cat close to the torch and its big shadow
  {
    const x = await b.newPage({ viewport: { width: 1290, height: 1000 }, deviceScaleFactor: 1.5, reducedMotion: 'reduce' });
    await x.goto(pathToFileURL(path.join(root, 'glow-lab', 'dist', 'glow-lab.html')).href + '#try-cast');
    await x.locator('#live .tile').nth(1).click();
    await x.waitForTimeout(500);
    await x.addStyleTag({ content: '.topbar,.toast,#live{visibility:hidden}.bench-wrapper{position:relative!important;border-radius:0!important}.bench-wrapper *{border-radius:0!important}' });
    await x.locator('.bench-wrapper').screenshot({ path: path.join(src, 'img', 'glow.jpg'), type: 'jpeg', quality: 78 });
  }
  // Weigh and heat: ethanol burns under a can of water
  {
    const x = await b.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 });
    await x.goto(pathToFileURL(path.join(root, 'weigh-lab', 'dist', 'weigh-lab.html')).href + '#try-burner');
    await x.click('#btnGo'); await x.waitForFunction(() => weigh.state.free.q > 0.52);
    await x.addStyleTag({ content: '.topbar,.toast{visibility:hidden}' });
    await x.locator('#bench').screenshot({ path: path.join(src, 'img', 'weigh.jpg'), type: 'jpeg', quality: 78 });
  }
  // Osmosis and diffusion: a twig after an hour in red dye
  {
    const x = await b.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 });
    await x.goto(pathToFileURL(path.join(root, 'osmosis-lab', 'dist', 'osmosis-lab.html')).href + '#try-stem');
    await x.click('#btnGo'); await x.waitForFunction(() => osmosis.state.free.n === 1);
    await x.addStyleTag({ content: '.topbar,.toast{visibility:hidden}' });
    await x.locator('#bench').screenshot({ path: path.join(src, 'img', 'osmosis.jpg'), type: 'jpeg', quality: 78 });
  }
  // Photosynthesis and respiration: a leaf with a white edge after the test with iodine
  {
    const x = await b.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 });
    await x.goto(pathToFileURL(path.join(root, 'respire-lab', 'dist', 'respire-lab.html')).href + '#try-leaf');
    await x.click('#btnGo'); await x.waitForFunction(() => respire.state.free.n === 1);
    await x.addStyleTag({ content: '.topbar,.toast{visibility:hidden}' });
    await x.locator('#bench').screenshot({ path: path.join(src, 'img', 'respire.jpg'), type: 'jpeg', quality: 78 });
  }
  // The prepared slides: an egg cell in its follicle
  {
    const x = await b.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 });
    await x.goto(pathToFileURL(path.join(root, 'slides-lab', 'dist', 'slides-lab.html')).href + '#try-ovary');
    await x.evaluate(() => { slides.state.free.part = null; slides.look(...slides.place('eggcell'), 900); }); await x.waitForTimeout(400);
    await x.addStyleTag({ content: '.topbar,.toast{visibility:hidden}' });
    await x.locator('#bench').screenshot({ path: path.join(src, 'img', 'slides.jpg'), type: 'jpeg', quality: 78 });
  }
  // The human body: two fingers feel the pulse
  {
    const x = await b.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 });
    await x.goto(pathToFileURL(path.join(root, 'body-lab', 'dist', 'body-lab.html')).href + '#try-pulse');
    await x.click('#btnGo'); await x.waitForFunction(() => body.state.free.n === 1);
    await x.addStyleTag({ content: '.topbar,.toast{visibility:hidden}' });
    await x.locator('#bench').screenshot({ path: path.join(src, 'img', 'body.jpg'), type: 'jpeg', quality: 78 });
  }
  // Animals, bones and teeth: the skull of a dog and its teeth under the glass
  {
    const x = await b.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 });
    await x.goto(pathToFileURL(path.join(root, 'animals-lab', 'dist', 'animals-lab.html')).href + '#try-teeth');
    await x.click('#btnGo'); await x.waitForFunction(() => animals.state.free.n === 1);
    await x.addStyleTag({ content: '.topbar,.toast{visibility:hidden}' });
    await x.locator('#bench').screenshot({ path: path.join(src, 'img', 'animals.jpg'), type: 'jpeg', quality: 78 });
  }
  // Flowers, fruits and seeds: a flower cut in half, and its stigma under the glass
  {
    const x = await b.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 });
    await x.goto(pathToFileURL(path.join(root, 'flowers-lab', 'dist', 'flowers-lab.html')).href + '#try-parts');
    await x.click('.row-of .chip:has-text("stigma")'); await x.click('.row-look .chip >> nth=2'); await x.click('#btnGo'); await x.waitForFunction(() => flowers.state.free.n === 1);
    await x.addStyleTag({ content: '.topbar,.toast{visibility:hidden}' });
    await x.locator('#bench').screenshot({ path: path.join(src, 'img', 'flowers.jpg'), type: 'jpeg', quality: 78 });
  }
  // DNA and microbes: a Gram stain under the glass
  {
    const x = await b.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 });
    await x.goto(pathToFileURL(path.join(root, 'dna-lab', 'dist', 'dna-lab.html')).href + '#try-gram');
    await x.click('#btnGo'); await x.waitForFunction(() => dna.state.free.n === 1);
    await x.addStyleTag({ content: '.topbar,.toast{visibility:hidden}' });
    await x.locator('#bench').screenshot({ path: path.join(src, 'img', 'dna.jpg'), type: 'jpeg', quality: 78 });
  }
  // Leaves of dry and wet places: a leaf of marram grass, rolled up in dry air
  {
    const x = await b.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 });
    await x.goto(pathToFileURL(path.join(root, 'leaves-lab', 'dist', 'leaves-lab.html')).href + '#try-cut');
    await x.click('.row-of .chip:has-text("marram")'); await x.click('.row-look .chip:has-text("inside")'); await x.click('#btnGo'); await x.waitForFunction(() => leaves.state.free.n === 1);
    await x.addStyleTag({ content: '.topbar,.toast{visibility:hidden}' });
    await x.locator('#bench').screenshot({ path: path.join(src, 'img', 'leaves.jpg'), type: 'jpeg', quality: 78 });
  }
  // Growth and movement: a seedling that has bent towards the lamp
  {
    const x = await b.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 });
    await x.goto(pathToFileURL(path.join(root, 'growth-lab', 'dist', 'growth-lab.html')).href + '#try-bend');
    await x.click('#btnGo'); await x.waitForFunction(() => growth.state.free.n === 1);
    await x.addStyleTag({ content: '.topbar,.toast{visibility:hidden}' });
    await x.locator('#bench').screenshot({ path: path.join(src, 'img', 'growth.jpg'), type: 'jpeg', quality: 78 });
  }

  // Strings and waves: ripples turning at the edge of the shallow part
  {
    const q = await b.newPage({ viewport: { width: 1290, height: 1000 }, deviceScaleFactor: 1.5 });
    await q.goto(pathToFileURL(path.join(root, 'waves-lab', 'dist', 'waves-lab.html')).href + '#try-shallow');
    await q.addStyleTag({ content: '.topbar,.toast{visibility:hidden}' });
    await q.click('#btnGo');
    await q.waitForTimeout(3000);
    await q.locator('.bench-wrapper').screenshot({ path: path.join(src, 'img', 'waves.jpg'), type: 'jpeg', quality: 78 });
  }
  // Share picture: the top of the home page
  const pub = path.join(__dirname, '..', 'public');
  const h = await b.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' });
  await h.route('http://site/**', r => {
    let f = path.join(pub, new URL(r.request().url()).pathname);
    if (f.endsWith('/')) f += 'index.html';
    return fs.existsSync(f) ? r.fulfill({ path: f }) : r.abort();
  });
  await h.goto('http://site/');
  await h.addStyleTag({ content: '.btns,.note,.again,.top nav,.top select{display:none!important}.hero{--sh:554px!important}' });
  await h.waitForTimeout(500);
  await h.screenshot({ path: path.join(src, 'img', 'share.jpg'), type: 'jpeg', quality: 80 });
  await b.close();
})();
