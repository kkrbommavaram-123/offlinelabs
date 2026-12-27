// The text of the reading section: complete in every language, with the same numbers everywhere, short sentences in English,
// and numbers in the tables that agree with the rules on the page.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { LANGS } = require('../../shared/i18n.js');
const dir = path.join(__dirname, '../src/read'), read = f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
const pages = read('pages.json'), strings = JSON.parse(fs.readFileSync(path.join(__dirname, '../src/strings.json'), 'utf8'));
const catalog = JSON.parse(fs.readFileSync(path.join(__dirname, '../src/catalog.json'), 'utf8'));
// Digits with their decimal point. H⁺, CO₂ and cm³ carry no plain digits, so they do not count.
const numbers = s => (s.match(/\d+(?:\.\d+)?/g) || []).sort().join(' ');
const wordless = s => s.replace(/[\s\d.,:;?!·…“”«»"'’()+−×÷=/%–-]/g, '');

for (const page of pages) test(`the page "${page.id}" is complete in every language`, () => {
  const text = read(page.id + '.json');
  assert.deepStrictEqual(Object.keys(text), LANGS.map(l => l.code));
  for (const { code } of LANGS) {
    assert.deepStrictEqual(Object.keys(text[code]), Object.keys(text.en), code + ': the same keys in the same order');
    assert.ok(strings[code]['topic.' + page.id] && strings[code][`topic.${page.id}.text`], code + ': no topic text');
    for (const key in text.en) {
      const here = text[code][key], what = `${code} ${key}: ${here}`;
      assert.strictEqual(numbers(here), numbers(text.en[key]), what + ' | the numbers differ from the English text');
      assert.ok(!/[{}<>]|\s{2}|^\s|\s$/.test(here), what);
      if (code !== 'en' && wordless(here).length > 13) assert.notStrictEqual(here, text.en[key], what + ' | not translated');
    }
  }
  // Every key is used, and every key that the page asks for is there
  const [n] = page.body.filter(b => b.startsWith('fig')).map(b => +b.split(' ')[1]);
  const asked = new Set(['fig', 'myth', 'fact', 'd1', 'd2', 'q1', 'a1', 'q2', 'a2', 'q3', 'a3', 'try']);
  for (let i = 1; i <= n; i++) asked.add('k' + i).add(`k${i}t`);
  for (const b of page.body) { if (/^(short|rule|[hp]\d)$/.test(b)) asked.add(b); if (b === 'deep rule') asked.add('rule'); }
  for (const row of page.table || []) for (const c of row) if (c[0] === '=') asked.add(c.slice(1));
  if (text.en.safe) asked.add('safe');
  assert.deepStrictEqual([...asked].sort(), Object.keys(text.en).sort());
  assert.strictEqual(!!page.table, page.body.includes('table'));
  const svg = fs.readFileSync(path.join(dir, page.id + '.svg'), 'utf8');
  for (let i = 1; i <= n; i++) assert.ok(svg.includes(`>${i}</text>`), 'no number ' + i + ' in the drawing');
  assert.ok(catalog.labs[page.lab].ready && catalog.labs[page.puzzle[0]].ready);
  assert.ok(catalog.subjects.find(s => s.id === page.subject).topics.some(t => t[0] === page.id), 'the page is not in the list of topics');
});

test('English sentences are short', () => {
  for (const { id } of pages) for (const [key, s] of Object.entries(read(id + '.json').en))
    for (const part of s.split(/(?<=[.?!:])\s+/)) assert.ok(part.split(/\s+/).length <= 21, `${id} ${key}: ${part}`);
});

const table = id => pages.find(p => p.id === id).table.slice(1).map(r => r.map(c => parseFloat(c.replace('−', '-'))));
const near = (a, b, d) => assert.ok(Math.abs(a - b) <= d, `${a} is not ${b}`);
test('the tables follow the rules that the pages teach', () => {
  for (const [v, r, i] of table('electricity')) near(v / r, i, 1e-9);
  for (const [u, v] of table('light')) near(1 / (1 / 10 - 1 / u), v, 1e-9);            // a focal length of 10 cm
  for (const [f, l] of table('waves')) near(f * l, 340, 1e-9);
  for (const [t, s] of table('speed')) near(80 / 2 ** ((t - 20) / 10), s, 1e-9);
  // 25 mL of a strong acid, 0.1 mol/L, with a strong base of the same strength
  const pH = mL => { const n = (25 - mL) * 1e-4, L = (25 + mL) / 1000; return n === 0 ? 7 : n > 0 ? -Math.log10(n / L) : 14 + Math.log10(-n / L); };
  for (const [mL, , p] of table('acids')) near(pH(mL), p, 0.05);
  near(pH(22.5) - pH(0), 1.3, 0.05); assert.ok(pH(25) - pH(24.75) > 3.5 && pH(25) - pH(24.75) < 4);
  near(334 / 4.186, 80, 1);                                                             // melting 1 g of ice, or warming 1 g of water to 80 °C
  near(0.05 / 18.015 * 6.022e23 / 8.2e9 / 3.156e7, 6400, 200);                           // years to count a drop of 0.05 mL
  near(1 / 0.9167, 1.09, 0.002);                                                        // ice takes 9% more room than water
});

const lab = name => require(`../../${name}-lab/src/kernel.js`);
test('the numbers on the pages about animals, bones and teeth', () => {
  const A = lab('animals'), cells = id => pages.find(p => p.id === id).table.slice(1), en = (id, key) => read(id + '.json').en[key];
  for (const [femur, height] of table('skeleton')) near(femur * A.TIMES, height, 0.6);
  const [femur] = said('skeleton', 'q1'), [height, , times, exact] = said('skeleton', 'a1'); near(femur * times, exact, 1e-9); near(exact, height, 0.5); assert.strictEqual(times, A.TIMES);
  assert.ok(1 / A.TIMES > 0.25 && 1 / A.TIMES < 0.28, 'a little more than a quarter'); const [bones, axial, rest] = said('skeleton', 'd1'); assert.strictEqual(axial + rest, bones);
  // Teeth and fingers are those of the skulls and limbs in the lab
  cells('teeth').forEach(([, up, low, all], i) => { const of = ['human', 'dog', 'cat', 'sheep', 'rabbit'][i]; assert.deepStrictEqual([up, low], A.TEETH[of]); assert.strictEqual(Number(all), A.total(of)); });
  assert.deepStrictEqual(said('teeth', 'p1').map(String), A.TEETH.human); assert.strictEqual(4 * A.add(said('teeth', 'q2')[0]), said('teeth', 'a2')[0]);
  cells('sameplan').forEach(([name, , n], i) => { const of = ['human', 'bat', 'dolphin', 'cat', 'bird', 'horse'][i]; assert.strictEqual(en('sameplan', name.slice(1)).toLowerCase(), of); assert.strictEqual(Number(n), of === 'human' ? 5 : A.FINGERS[of]); });
  // The heart: its left wall is about three times as thick, and the drawing uses the same millimetres
  const [right] = said('heartinside', 'k1t'), [left] = said('heartinside', 'k2t'), [thick, thin] = said('heartinside', 'q1'); assert.strictEqual(left / right, 3); near(thick / thin, said('heartinside', 'a1')[0], 1e-9);
  // The kinds of joints stand in the order of the lab, and each moves as the lab shows it
  assert.deepStrictEqual(['c1', 'c2', 'c3', 'c4', 'c5', 'c6'].map(k => en('joints', k)), ['Ball and socket', 'Hinge', 'Pivot', 'Saddle', 'Gliding', 'Fixed']); assert.deepStrictEqual(A.JOINTS, ['ball', 'hinge', 'pivot', 'saddle', 'glide', 'fixed']);
  assert.deepStrictEqual([said('outsideshell', 'k2t'), said('outsideshell', 'fact'), said('outsideshell', 'a3')], [[6, 8, 10], [6, 8], [6]]);
});

test('the tables of the second ten pages agree with the labs', () => {
  for (const [n, litres, c] of table('moles')) near(n / litres, c, 1e-9);
  const E = lab('electro').E0, pairs = [['zinc', 'iron'], ['iron', 'copper'], ['zinc', 'copper'], ['zinc', 'silver']];
  assert.strictEqual(table('battery').length, pairs.length);
  table('battery').forEach(([, volts], i) => near(E[pairs[i][1]] - E[pairs[i][0]], volts, 0.001));
  near(lab('electro').STEP / 2, 0.03, 0.001);                                            // a zinc solution ten times weaker
  const T = (cm, g) => 2 * Math.PI * Math.sqrt(cm / 100 / g);
  for (const [cm, s] of table('motion')) near(T(cm, 9.81), s, 0.02);
  near(T(100, 1.62) / T(100, 9.81), 2.5, 0.05); near(1 + (10 * Math.PI / 180) ** 2 / 16, 1.002, 0.0002);
  for (const [n, left] of table('energy')) near(100 / 2 ** (n / 50), left, 1e-9);
  near(Math.sqrt(2 * 9.8 * 0.05), 1, 0.02);                                              // the speed after a fall of 5 cm
  for (const [mL, kPa, both] of table('gaslaw')) assert.strictEqual(mL * kPa, both);
  near(101325 * 1e-4 / 9.81, 1, 0.05);                                                   // the air on 1 cm² weighs as much as 1 kg
  const { WATER, METALS } = lab('heat'), heat = table('heatstore').map(r => r[1]);
  assert.deepStrictEqual(heat, [WATER, METALS.aluminium, METALS.iron, METALS.copper, METALS.lead].map(c => +c.toFixed(2)));
  near(10 * WATER / METALS.aluminium, 46, 0.5); near(10 * WATER / METALS.iron, 93, 0.5); near(WATER / METALS.iron, 9, 0.5);
  for (const [c, mole] of [[METALS.aluminium, 26.98], [METALS.iron, 55.85], [METALS.copper, 63.55], [METALS.lead, 207.2]]) near(c * mole, 25, 2);
  for (const [n, cells] of table('division').slice(0, 3)) assert.strictEqual(2 ** n, cells);
  near(2 ** 20 / 1e6, 1, 0.05);
  // The lab looks at a drop every 10 s, so its times end in 0
  const R = lab('rates'), time = t => Math.ceil(R.starchTime({ t, ph: 7 }) / 10) * 10;
  for (const [t, s] of table('enzymes').slice(0, 3)) assert.strictEqual(time(t), s);
  assert.strictEqual(time(60), Infinity);
});

test('the numbers on the pages about flowers, fruits and seeds agree with the lab', () => {
  const F = lab('flowers'), cells = id => pages.find(p => p.id === id).table.slice(1), en = (id, key) => read(id + '.json').en[key], nums = s => (s.match(/\d+(?:\.\d+)?/g) || []).map(Number);
  // Floral formulas: the counts in the table, and the two formulas in the text
  ['solan', 'faba', 'lili', 'brassi', 'malva'].forEach((of, i) => {
    const f = F.FORMULA[of], sum = part => nums((new RegExp(part + '([(\\d+)∞]+)').exec(f) || ['', ''])[1]).reduce((a, b) => a + b, 0), [petals, stamens] = [`x${i + 1}`, `y${i + 1}`].map(k => en('flowerfamilies', k));
    assert.strictEqual(nums(petals)[0], sum(of === 'lili' ? 'P' : 'C')); if (of !== 'malva') assert.strictEqual(nums(stamens)[0], sum('A'));
  });
  assert.ok(en('flowerfamilies', 'd1').includes(F.FORMULA.brassi)); assert.ok(F.FORMULA.faba.includes('A(9)+1') && en('flowerfamilies', 'q3').includes('A(9)+1')); assert.deepStrictEqual(said('flowerfamilies', 'a3'), [10, 9, 1]);
  // Falling 2 m, and how far the wind carries a fruit
  assert.strictEqual(said('travelseeds', 't2')[0], F.HEIGHT); assert.strictEqual(said('travelseeds', 't3')[0], F.WIND);
  for (const [, time, way] of cells('travelseeds')) if (way[0] !== '=') assert.strictEqual(parseFloat(time) * F.WIND, parseFloat(way));
  near(F.HEIGHT / parseFloat(cells('travelseeds')[0][1]), said('travelseeds', 'k1t')[0], 0.01); near(F.HEIGHT / parseFloat(cells('travelseeds')[1][1]), said('travelseeds', 'k2t')[0], 0.01); assert.strictEqual(parseFloat(cells('travelseeds')[2][1]), F.FALL.guava);
  // Seedlings: how many seed leaves, and where; the pairs that live together
  cells('seedlings').forEach(([, n, where], i) => { const see = F.TAB.sprout[['bean', 'castor', 'onion', 'pea', 'maize'][i]]; assert.strictEqual(n, { one: '1', two: '2' }[see.number]); assert.strictEqual(where, { above: '=up', below: '=down' }[see.leaves]); });
  cells('partners').forEach(([, one, other], i) => { assert.strictEqual(one, '=g'); assert.strictEqual(other, { better: '=g', weaker: '=l', same: '=n' }[F.TAB.partner[['nodule', 'cuscuta', 'mistletoe', 'orchid'][i]].host]); });
  assert.deepStrictEqual(said('pollinators', 'd2'), [115, 87]); const [low, high] = said('seedlings', 'q3').filter((_, i) => i % 2 === 0); assert.strictEqual((high - low) / 2, said('seedlings', 'a3')[0]);
});

test('the tables of the third ten pages agree with the labs', () => {
  for (const [h, o] of table('splitwater')) near(h / o, 2, 1e-9);
  near(1 * 965 / 96485, 0.01, 1e-5); near(0.005 * lab('electro').molar(20), 120, 1);    // 1 A for 965 s, in mL of hydrogen
  const { solves } = lab('electro');
  for (const [t, nitrate, salt] of table('crystals')) { near(solves('nitrate', t), nitrate, 0.5); near(solves('sodium', t), salt, 0.5); }
  for (const [N, cm, k] of table('springs')) { near(N / (cm / 100), k, 1e-9); near(k, lab('fluids').SPRINGS.soft, 1e-9); }
  const { WORLDS } = lab('pendulum'), T = g => 2 * Math.PI * Math.sqrt(1 / g);
  table('worlds').forEach(([, g, N], i) => { near(WORLDS[['moon', 'mars', 'earth', 'jupiter'][i]], g, 0.025); near(10 * g, N, 1e-9); });
  near(T(WORLDS.earth), 2.0, 0.05); near(T(WORLDS.moon), 4.9, 0.05); near(T(WORLDS.jupiter), 1.3, 0.05); near(3.7 ** 2 / 81, 1 / 6, 0.01);
  for (const [min, tea, above] of table('cooling')) { near(60 / 2 ** (min / 15), above, 1e-9); near(tea - above, 20, 1e-9); }
  near(Math.log(2) / 15, 0.046, 0.0005);
  const { AIR, LIFE, BORE } = lab('plants');
  table('transpiration').forEach(([, v], i) => assert.strictEqual(v, AIR[['dark', 'humid', 'still', 'wind'][i]]));
  table('seedbreath').forEach(([, v], i) => assert.strictEqual(v, LIFE[['sprouting', 'dry', 'boiled'][i]]));
  near(Math.PI * 0.5 ** 2 * 60, 47, 0.2); near(14 / (Math.PI * 0.225 ** 2), 88, 0.2);
  // What the food table says is what the tests in the lab show at full strength
  const { FOODS, FOOD_TESTS } = lab('testtube'), rich = { rice: ['starch'], lentils: ['starch', 'protein'], milk: ['sugar', 'protein', 'fat'], peanuts: ['protein', 'fat'], orange: ['sugar', 'vitaminC'] };
  for (const [food, has] of Object.entries(rich)) assert.deepStrictEqual(FOODS[food].map((v, i) => v === 2 && i).filter(i => i !== false), has.map(x => FOOD_TESTS.indexOf(x)), food);
  const J = 50 * 4.18 * 6.8; near(J, 1421, 0.5); near(1421 / 0.025, 56840, 1e-6);         // 25 mL of each, 1 mol/L
  near(57100 * 0.025 / (50 * 4.18), 6.8, 0.05);
});

test('the tables of the fourth ten pages agree with the labs', () => {
  const says = (id, key) => read(id + '.json').en[key], rows = id => pages.find(p => p.id === id).table.slice(1).map(r => r.map(c => says(id, c.slice(1))));
  // Ions and gases: what each test shows in the lab
  const { TESTS } = lab('salt'), { PROBES, FLAME, GASES } = lab('testtube');
  assert.deepStrictEqual([TESTS.dilute.show.CO3, TESTS.silver.show.Cl, TESTS.barium.show.SO4, TESTS.warmNaOH.show.NH4, TESTS.naoh.show.Fe], ['bubbles', 'agCl', 'pWhite', 'ammonia', 'pBrown']);
  const litmus = { 'No change': [], 'Blue turns slightly red': ['blueLitmus', 'faintRed'], 'Blue turns red': ['blueLitmus', 'red'], 'Red turns blue': ['redLitmus', 'blue'] };
  const stick = { Pop: 'pop', 'Burns brighter': 'brighter', 'Goes out': 'out' };
  rows('gases').forEach(([name, paper, flame], i) => {
    const gas = ['H2', 'O2', 'CO2', 'HCl', 'NH3'][i], [which, colour] = litmus[paper]; assert.ok(GASES.includes(gas));
    for (const p of ['redLitmus', 'blueLitmus']) assert.strictEqual(PROBES[p][gas], p === which ? colour : undefined, name);
    assert.strictEqual(PROBES.litSplint[gas], stick[flame], name);
  });
  assert.deepStrictEqual([PROBES.limewater.CO2, PROBES.limewater.SO2, PROBES.manganatePaper.SO2, PROBES.manganatePaper.CO2], ['milky', 'milky', 'colourless', undefined]);
  assert.deepStrictEqual([FLAME.Na, FLAME.K, FLAME.Ca, FLAME.Cu], ['yellow', 'lilac', 'orangeRed', 'blueGreen']);
  near(6.626e-34 * 2.998e8 / 589.3e-9 / 1e-19, 3.4, 0.05); near(Math.sqrt(1.77e-10) * 143.32 * 1000, 2, 0.1);   // a photon of yellow light; AgCl in mg/L
  for (const [side, n, cm2] of table('chips')) { near((2 / side) ** 3, n, 1e-6); near(6 * side ** 2 * n, cm2, 1e-6); }
  near(lab('rates').gasEnd({ c: 0.2 }), 60, 0.5);
  const { BOIL } = lab('electro'); assert.deepStrictEqual(table('distilling').map(r => r[1]), [BOIL.acetone, BOIL.methanol, BOIL.alcohol, 100]);
  for (const [C, K, mL] of table('gasheat')) { near(C - lab('fluids').ZERO, K, 1e-9); assert.strictEqual(K, mL); }
  near(313 / 293, 1.07, 0.005); near(lab('electro').molar(20) / 1000, 24, 0.1);
  for (const [r, cm] of table('surface')) near(lab('fluids').climb({ wet: 'water', bore: r }), cm, 0.05);
  table('pitch').forEach(([, closed, open], i) => { near((2 * i + 1) * 340 / (4 * 0.5), closed, 1e-9); near((i + 1) * 340 / (2 * 0.5), open, 1e-9); });
  near(lab('microscope').field({ m: 10 }) / 1000, 1.8, 0.001); assert.strictEqual(lab('microscope').perDivision({ m: 10 }), 10); assert.strictEqual(lab('microscope').perDivision({ m: 40 }), 2.5);
  const { RF } = lab('plants'); table('pigments').forEach(([, mm, rf], i) => { near(mm / 100, rf, 1e-9); assert.strictEqual(rf, [RF.carotene, RF.xanthophyll, RF.chlorophyllA, RF.chlorophyllB][i]); });
});

test('the tables of the last eight pages agree with the labs', () => {
  const says = (id, key) => read(id + '.json').en[key], cells = id => pages.find(p => p.id === id).table.slice(1);
  // One tablet of 60 mg: 21.5 mL of permanganate, 0.005 mol/L, for 25 mL out of 250 mL with five tablets
  const steps = table('tablets').map(r => r[1]);
  near(21.5 * 0.005, steps[0], 1e-9); near(steps[0] * 5, steps[1], 1e-9); near(steps[1] * 10, steps[2], 1e-9); near(steps[2] * 55.85, steps[3], 0.5); near(steps[3] / 5, steps[4], 1e-9);
  // Peroxide: 10 mL made up to 250 mL, 25 mL of it, and 2 permanganate for 5 peroxide
  for (const [g, mL] of table('peroxide')) near(g / 100 * 10 / 34.015 * 1000 / 10 * 2 / 5 / 0.02, mL, 0.06);
  near(3 / 100 / 34.015 / 2 * 22414, 10, 0.2);                                            // "10 volume": mL of oxygen from 1 mL
  const E = lab('electro'); cells('plating').forEach(([, e, g], i) => { const metal = ['silver', 'copper', 'zinc'][i]; assert.strictEqual(+e, E.IONS[metal]); near(E.plated({ metal, amps: 2 }, 600), parseFloat(g), 0.005); });
  near(2 * 600 / 96500 * 107.9, 1.34, 0.005);
  const F = lab('fluids'), ball = (r, thick = 'glycerine') => F.fall({ ball: 'steel', thick, r }), viscous = table('thick').map(r => r[1]);
  assert.deepStrictEqual([says('thick', 'c2'), says('thick', 'c3')], ['Castor oil', 'Glycerine']);
  near(F.THICK.castor.eta * 1000, viscous[1], 15); near(F.THICK.glycerine.eta * 1000, viscous[2], 15); near(ball(1), 1, 0.05); near(ball(2) / ball(1), 4, 1e-9);
  const P = lab('plants'); for (const [t, h] of table('sprouting')) near(P.halfTime({ t }) / 3600, h, 1e-9);
  near(P.halfTime({ t: 40 }) / 3600, 20, 1e-9); assert.strictEqual(P.halfTime({ t: 10 }), Infinity);
  // Ten plants on 1 m², scattered by chance: how far n squares are from the whole field, 19 times out of 20
  const Q = lab('quadrat'), plants = mean => ({ seed: 11, plants: { A: [mean, 'even'], B: [1, 'even'], C: [1, 'even'], D: [1, 'even'] } });
  for (const [n, range] of cells('fieldcount')) { const [low, high] = range.split('–').map(Number), d = Q.chanceDensity(plants(10), 'A', +n) * Q.AREA; near((low + high) / 2, 4000, 1e-9); near((high - low) / 2, d, 60); }
  assert.strictEqual(Q.whole(plants(10), 'A').total, 4000);
  near(Math.exp(-1) * 100, 37, 0.5); near(Math.exp(-2) * 100, 14, 0.5); near(Q.whole(plants(1), 'A').frequency, 63, 4); near(Q.whole(plants(2), 'A').frequency, 86, 4);
  // The two fields in the drawing: 25 plants each, in 16 and in 6 of 25 squares
  const svg = fs.readFileSync(path.join(dir, 'spread.svg'), 'utf8'), uses = n => (svg.match(new RegExp(`href="#f${n}-spread"`, 'g')) || []).length;
  assert.deepStrictEqual([uses(1), uses(2), (svg.match(/#a9cf78/g) || []).length], [25, 25, 16 + 6]);
  assert.deepStrictEqual(table('spread')[1].slice(1), [16 / 25 * 100, 6 / 25 * 100]);
  for (const [x, klx, cover] of table('shade')) { near(Q.light(x), klx, 0.55); near(Q.cover({ half: 45 }, x), cover, 2.1); assert.strictEqual(cover % 4, 0); }
});

test('the tables and numbers of the ten pages from the exam labs agree with the rules and the labs', () => {
  const cells = id => pages.find(p => p.id === id).table.slice(1), rad = Math.PI / 180;
  // Mud sinks 1 m by Stokes' law: quartz, 2650 kg/m³, in water of 20 °C
  const sink = mm => 1 / ((2650 - 998) * 9.81 * (mm / 1000) ** 2 / (18 * 1.0e-3));
  assert.deepStrictEqual(table('cleanwater').map(r => r[0]), [0.1, 0.01, 0.001]);
  near(sink(0.1) / 60, 2, 0.2); near(sink(0.01) / 3600, 3, 0.2); near(sink(0.001) / 86400, 13, 0.3);
  for (const [g, cm, both] of table('moments')) { assert.strictEqual(g * cm, both); assert.strictEqual(both, 200 * 10); }
  near(0.2 * 9.8, 1.96, 1e-9); near(1.96 * 0.1, 0.196, 1e-9); near(Math.sin(30 * rad), 0.5, 1e-9);
  // Sky: the light on flat ground, the noon Sun in Delhi, and the part of the Moon that is lit
  const { LEAN } = lab('sky'); near(LEAN, 23.4, 0.05);
  for (const [deg, m2] of table('seasons')) near(1 / Math.sin(deg * rad), m2, 0.05);
  const june = 90 - 28.6 + 23.4, december = 90 - 28.6 - 23.4;
  near(june, 84.8, 1e-9); near(december, 38, 1e-9); near(Math.sin(june * rad) / Math.sin(december * rad), 1.6, 0.05);
  const month = 1 / (1 / 27.32 - 1 / 365.25); near(month, 29.5, 0.05); near(1 / (1 / 27.3 - 1 / 365.25), 29.5, 0.05);
  for (const [day, part] of table('moonphases')) near((1 - Math.cos(2 * Math.PI * day / month)) / 2 * 100, part, 0.5);
  // A turns into B and back: 40% and 10% in each minute, from 100 particles of A
  let a = 100; const run = [];
  for (let i = 0; i < 60; i++) { const there = 0.4 * a, back = 0.1 * (100 - a); run.push([there, back]); a += back - there; }
  const shown = table('bothways'); near(a, 20, 1e-6);
  shown.slice(0, 4).forEach(([minute, there, back], i) => { assert.strictEqual(minute, i + 1); near(run[i][0], there, 0.5); near(run[i][1], back, 0.5); });
  near(run[59][0], shown[4][1], 1e-6); near(run[59][1], shown[4][2], 1e-6);
  const { ORDER, WATER } = lab('metals'), at = m => ORDER.indexOf(m), E = lab('electro').E0;
  assert.ok(at('K') === 0 && at('Mg') < at('Al') && at('Al') < at('Zn') && at('Zn') < at('Fe') && at('Fe') < at('H') && at('H') < at('Cu') && at('Cu') < at('Ag'));
  assert.deepStrictEqual(['K', 'Mg', 'Fe', 'Cu'].map(m => (WATER[m].cold || [])[0]), ['flame', 'few', undefined, undefined]);
  assert.deepStrictEqual([E.zinc, E.iron, E.copper, E.silver], [-0.76, -0.44, 0.34, 0.8]);
  const { rf } = lab('mixtures').PAPER.dyes;
  table('chromatography').forEach(([, mm, r], i) => { near(mm / 100, r, 1e-9); assert.strictEqual(r, rf[['brilliant', 'tartrazine', 'sunset'][i]]); });
  table('silica').forEach(([, r, volumes], i) => { assert.strictEqual(r, lab('columns').PAIR[i]); near(1 / r, volumes, 0.005); });
  // Diffusion of oxygen in water, 2 × 10⁻⁹ m²/s
  const spread = mm => (mm / 1000) ** 2 / (2 * 2e-9);
  near(spread(0.01), table('diffusion')[0][1], 1e-9); near(spread(0.1), table('diffusion')[1][1], 1e-9); near(spread(1) / 60, 4, 0.2); near(spread(10) / 3600, 7, 0.1);
  for (const [side, skin] of [[1, 6], [2, 3]]) assert.strictEqual(6 * side ** 2 / side ** 3, skin);
  // 100 mg of calcium carbonate is 1 mmol, and it binds 2 mmol of sodium stearate
  near(100 / 100.09, 1, 0.01); near(2 * 306.5 / 1000, 0.6, 0.02);
  assert.deepStrictEqual(cells('hardwater').slice(0, 3).map(r => r[1]), ['0–60', '61–120', '121–180']);
  table('heart').forEach(([, beats, litres], i) => near(beats * [70, 110, 100][i] / 1000, litres, 1e-9));
});

test('the numbers of the density page agree with the lab', () => {
  const F = lab('fluids'), { METALS } = F, block = { metal: 'gold', size: 10 };
  assert.deepStrictEqual(table('density').map(r => r[1]), [F.LIQUIDS.water, METALS.aluminium, METALS.iron, METALS.lead, METALS.gold]);
  near(F.mass(block), 193, 1e-9); assert.deepStrictEqual([F.level(block), F.level({ ...block, where: 'water' })], [50, 60]);
  near(196.97 / 26.98, 7, 0.4); near(196.97 / METALS.gold / (26.98 / METALS.aluminium), 1, 0.03);   // atoms of gold and aluminium: 7 times the mass, the same room
  near(1000 / METALS.gold, 52, 0.5); near(130 / 50, 2.6, 1e-9);
});

test('formulas and units stay on one line', () => {
  const { tie } = require('../reading.js'), line = s => s.replace(/\u00a0/g, '_');
  assert.strictEqual(line(tie('Now T = 2π√(L ÷ g). L is in metres')), 'Now T_=_2π√(L_÷_g). L is in metres');
  assert.strictEqual(line(tie('It is ½ × m × v². Lift it 5 cm, to 1 m/s.')), 'It is ½_×_m_×_v². Lift it 5_cm, to 1_m/s.');
  assert.strictEqual(line(tie('6 CO₂ + 6 H₂O → C₆H₁₂O₆ + 6 O₂. The oxygen')), '6_CO₂_+_6_H₂O →_C₆H₁₂O₆_+_6_O₂. The oxygen');
  assert.strictEqual(line(tie('from + to −, 50 minutes, 5 A, 20 °C')), 'from + to −, 50 minutes, 5_A, 20_°C');
  assert.strictEqual(line(tie('from 3 mT, 60 W, 34 kΩ and 4.9 eV to 25 lux')), 'from 3_mT, 60_W, 34_kΩ and 4.9_eV to 25_lux');
  assert.strictEqual(line(tie('For 5 mg, 47 µF, 20 min and −2 D, 1 ÷ F = 1 ÷ f₁ + 1 ÷ f₂. It rises by d × (1 − 1 ÷ n). For')), 'For 5_mg, 47_µF, 20_min and −2_D, 1_÷_F_=_1_÷_f₁_+_1_÷_f₂. It rises by d_×_(1_−_1_÷_n). For');
  assert.strictEqual(line(tie('Here R² = r² + (R − h)². For')), 'Here R²_=_r²_+_(R_−_h)². For');
  assert.strictEqual(line(tie('where a × sin θ = λ. So sin C = 1 ÷ n, and sin r = n × sin i. At 30°, 10 × sin 30° = 5 N')), 'where a_×_sin_θ_=_λ. So sin_C_=_1_÷_n, and sin_r_=_n_×_sin_i. At 30°, 10_×_sin_30°_=_5_N');
  assert.strictEqual(line(tie('is at x = (m₁ × x₁ + m₂ × x₂) ÷ (m₁ + m₂). With')), 'is at x_=_(m₁_×_x₁_+_m₂_×_x₂) ÷_(m₁_+_m₂). With');
  assert.strictEqual(line(tie('no gap, because 3 × 120° = 360°. And 2 × 4 = vigae 8')), 'no gap, because 3_×_120°_=_360°. And 2_×_4 =_vigae 8');
  assert.strictEqual(line(tie('Here R² = P² + Q² + 2 × P × Q × cos θ. For')), 'Here R²_=_P²_+_Q² +_2_×_P_×_Q_×_cos_θ. For');
  assert.strictEqual(line(tie('« Et la pression ? »')), '«_Et la pression_?_»');
  assert.strictEqual(line(tie('250 000 times, or 225 000 km/s, so n = 300 000 ÷ 225 000 = 1.33')), '250_000 times, or 225_000_km/s, so n_=_300_000_÷_225_000 =_1.33');
  assert.strictEqual(line(tie('Sugar and vitamin C')), 'Sugar and vitamin_C');
  assert.strictEqual(line(tie('Crece sin luz y no es tan alto. Usa sin 30° y tan θ')), 'Crece sin luz y no es tan alto. Usa sin_30° y tan_θ');   // Spanish "sin" and "tan" are words
  assert.strictEqual(line(tie('It is 8.1 ÷ 10 = 0.81 of it')), 'It is 8.1_÷_10_=_0.81 of it');
  assert.strictEqual(line(tie('A field 0.45 mm wide has π × 0.225² = 0.159 mm². It is 3.7² ÷ 81.')), 'A field 0.45_mm wide has π_×_0.225²_=_0.159_mm². It is 3.7²_÷_81.');
  assert.strictEqual(line(tie('so E = h × c ÷ λ. It is 3.4 × 10⁻¹⁹ J, or 8 µm')), 'so E_=_h_×_c_÷_λ. It is 3.4_×_10⁻¹⁹_J, or 8_µm');
  assert.strictEqual(line(tie('CaCO₃ + 2 HCl → CaCl₂ + CO₂ + H₂O. Take')), 'CaCO₃_+_2_HCl →_CaCl₂_+_CO₂_+_H₂O. Take');
  assert.strictEqual(line(tie('h = 2T ÷ (ρ × g × r). For')), 'h_=_2T_÷_(ρ_×_g_×_r). For');
  assert.strictEqual(line(tie('as ΔH = −57 kJ/mol. The')), 'as ΔH_=_−57_kJ/mol. The');
  assert.strictEqual(line(tie('is 193 ÷ 10 = 19.3 g/cm³. For')), 'is 193_÷_10_=_19.3_g/cm³. For');
  assert.strictEqual(line(tie('so 5 × 0.2 = 1 mmol of iron')), 'so 5_×_0.2_=_1_mmol of iron');
  assert.strictEqual(line(tie('is F = 6π × η × r × v. At 45 klx')), 'is F_=_6π_×_η_×_r_×_v. At 45_klx');
  assert.strictEqual(line(tie('is K = [B] ÷ [A] = 80 ÷ 20 = 4. D is 2 × 10⁻⁹ m²/s. For')), 'is K_=_[B]_÷_[A] =_80_÷_20 =_4. D is 2_×_10⁻⁹_m²/s. For');
  assert.strictEqual(line(tie('MnO₄⁻ + 8 H⁺ + 5 Fe²⁺ → Mn²⁺ + 4 H₂O + 5 Fe³⁺. The')), 'MnO₄⁻_+_8_H⁺_+_5_Fe²⁺ →_Mn²⁺_+_4_H₂O_+_5_Fe³⁺. The');
});

test('long Swahili words in tables may break after a syllable, with a hyphen', () => {
  const { soft, texts } = require('../reading.js'), show = s => s.replace(/\u00ad/g, '-');
  assert.strictEqual(show(soft('Kinachopatikana, Msongamano: kimeng’enya', 3)), 'Kina-cho-pa-ti-kana, Mso-nga-mano: kime-ng’e-nya');
  // A word that fits into its column stays whole: a sheep in three columns, but not in four
  assert.strictEqual(show(soft('meno yaliyo kooni, Sungura, Benedict', 3)), 'meno yaliyo kooni, Sungura, Benedict'); assert.strictEqual(show(soft('Sungura', 4)), 'Su-ngu-ra');
  // Only cells of tables, only in Swahili
  const all = texts(strings);
  for (const { code } of LANGS) for (const key in all[code]) if (all[code][key].includes('\u00ad')) {
    const [, id, name] = key.split('.'), page = pages.find(p => p.id === id);
    assert.ok(code === 'sw' && page.table.flat().includes('=' + name), code + ' ' + key);
  }
  assert.strictEqual(show(all.sw['r.hedge.' + pages.find(p => p.id === 'hedge').table[0][1].slice(1)]).includes('-'), true);
});

// The numbers in one text of a page, in order. They are the same in every language (see above).
const said = (id, key) => (read(id + '.json').en[key].match(/\d+(?:\.\d+)?/g) || []).map(Number);
test('the numbers on the pages about the body', () => {
  const [slow, fast, breath, low, high] = said('lungs', 'd1'); near(slow * breath, low, 1e-9); near(fast * breath, high, 1e-9); assert.deepStrictEqual(said('lungs', 'd2'), [70]);
  const [filtered, least, most, back] = said('kidneys', 'd1'); assert.strictEqual(filtered, 180); near(100 * (1 - (least + most) / 2 / filtered), back, 0.5);
  assert.deepStrictEqual(said('kidneys', 'd2'), [1.8, 1]);
  // The blind spot: the dot vanishes when it stands at the near edge of the spot, as in the lab
  const [side, wide] = said('blindspot', 'd1'), tan = deg => Math.tan(deg * Math.PI / 180), edge = side - wide / 2, [, , far, gapLow, gapHigh] = said('blindspot', 'd1');
  const [apart, gone] = said('blindspot', 'p1'), [apart2] = said('blindspot', 'q2'), [gone2] = said('blindspot', 'a2');
  near(apart / tan(edge), gone, 0.5); near(apart2 / tan(edge), gone2, 0.5); near(gone2 / apart2, 4.6, 0.3);
  const gap = far * (tan(side + wide / 2) - tan(edge)); assert.ok(gap > gapLow && gap < gapHigh, 'the gap at ' + far + ' cm: ' + gap);
  const [[, knee], [, ruler]] = table('reflex'), [speed, way, time] = said('reflex', 'd2'); near(ruler / knee, 10, 1e-9); assert.strictEqual(time, knee); assert.ok(way / speed < time && way / speed > 0.8 * time);
  const [dot, dots] = [said('skin', 'p2')[0], said('skin', 'k1t')]; assert.ok(dots[0] < dot && dot < dots[1], 'a fingertip can feel the dots of Braille');
  assert.deepStrictEqual([said('skin', 'k2t'), said('skin', 'k3t'), said('skin', 'q3')], [[10], [35], [15]]); assert.strictEqual(2 ** 6, said('skin', 'd1')[1]);
  const beats = pages.find(p => p.id === 'muscles').table.slice(1).map(r => Number(r[1].replace(/ /g, ''))), [years] = said('muscles', 'c3');
  near(beats[0] * 60 * 24, beats[1], 1000); near(beats[0] * 60 * 24 * 365.25 * years, beats[2], 5e7); near(60 / beats[0], said('muscles', 'd2')[0], 0.05);
  const [kJ, atp] = said('bodyheat', 'd1'); near(2803 / 180.2, kJ, 0.5); near(100 * 30 * 38 / 2803, atp, 2);   // 30 ATP from one glucose, about 38 kJ/mol each in a cell
  assert.deepStrictEqual([said('bodyheat', 'p2'), said('germs', 'd1')], [[100, 37], [48]]);
});
test('the numbers on the page about salt in dough', () => {
  const [none, , much] = table('saltdough').map(r => r[1]), [g, percent] = said('saltdough', 'p2'), { SALTED } = lab('plan');
  assert.deepStrictEqual(table('saltdough').map(r => r[0]), [0, 1.5, 3]); assert.strictEqual(g, 3); assert.strictEqual(none - much, percent);
  [1518, 1487, 1272].forEach((mL, i) => near(100 * mL / 1518, table('saltdough')[i][1], 0.5));        // the study in plan-lab/NOTES.md
  // The doughs in the drawing (the middle of the top above the dashed line) have risen as in the lab with 0, 2 and 6 g
  const svg = fs.readFileSync(path.join(dir, 'saltdough.svg'), 'utf8'), start0 = Number(/M76 (\d+)H224/.exec(svg)[1]);
  const risen = [...svg.matchAll(/ 334L\d+ (\d+)Q\d+ (\d+) \d+ \d+L/g)].map(m => start0 - (Number(m[1]) + Number(m[2])) / 2);
  [0, 2, 6].forEach((x, i) => near(risen[i] / risen[0], SALTED(x), 0.01));
  assert.deepStrictEqual([said('saltdough', 'k2t')[0], said('saltdough', 'k3t')[0]], [2, 6]); assert.ok(SALTED(2) > 0.85 && SALTED(2) < 1 && SALTED(6) < 0.5);
  const [start, end] = said('saltdough', 'q1'), [p, gained, , , share] = said('saltdough', 'a1'); assert.strictEqual(end - start, gained); near(gained / start, share, 1e-9); near(100 * share, p, 1e-9);
});

test('the page about food names what the lab finds in each food', () => {
  // The page leads straight to the lab, and there peanuts turn iodine solution weakly blue-black.
  const { FOODS, FOOD_TESTS } = require('../../testtube-lab/src/kernel.js'), S = read('food.json').en, rows = pages.find(p => p.id === 'food').table.slice(1).map(r => r.map(c => S[c.slice(1)]));
  const NAME = { 'Cooked rice': 'rice', Lentils: 'lentils', Milk: 'milk', Peanuts: 'peanuts', Oranges: 'orange' }, WORD = { starch: /starch/i, sugar: /sugar/i, protein: /protein/i, fat: /\bfat\b/i, vitaminC: /vitamin C/i };
  assert.strictEqual(rows.length, 5);
  for (const [food, has] of rows) FOOD_TESTS.forEach((n, i) => assert.strictEqual(WORD[n].test(has), FOODS[NAME[food]][i] > 0, `${food}: ${n}`));
});
