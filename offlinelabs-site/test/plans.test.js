// The lesson plans for teachers: complete in every language, with the same numbers everywhere, 40 minutes long, short sentences in
// English, button names that the lab really has, and tables that agree with the labs.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { LANGS, address } = require('../../shared/i18n.js');
const { list, BREAKS, cellsOf, open, fill, wordOf, nameOf, boards, texts } = require('../plans.js');
const json = f => JSON.parse(fs.readFileSync(path.join(__dirname, f), 'utf8'));
const strings = json('../src/strings.json'), catalog = json('../src/catalog.json'), topics = json('../src/read/pages.json');
const DIRS = { circuits: 'circuit-lab', chance: 'measure-lab' }, dirOf = lab => DIRS[lab] || lab + '-lab';
const labs = Object.fromEntries(list.map(p => [p.lab, json(`../../${dirOf(p.lab)}/src/strings.json`)]));
const kernel = lab => require(`../../${dirOf(lab)}/src/kernel.js`);
const numbers = s => (s.replace(/\{[^}]*\}/g, '').match(/\d+(?:\.\d+)?/g) || []).sort().join(' ');
const gaps = s => (s.match(/\{[^}]*\}/g) || []).sort();

for (const plan of list) test(`the lesson plan "${plan.id}" is complete in every language`, () => {
  const text = open(plan.id);
  assert.deepStrictEqual(Object.keys(text), LANGS.map(l => l.code));
  for (const { code } of LANGS) {
    assert.deepStrictEqual(Object.keys(text[code]), Object.keys(text.en), code + ': the same keys in the same order');
    for (const key in text.en) {
      const here = text[code][key], what = `${code} ${key}: ${here}`;
      assert.strictEqual(numbers(here), numbers(text.en[key]), what + ' | the numbers differ from the English text');
      assert.deepStrictEqual(gaps(here), gaps(text.en[key]), what + ' | the button names differ from the English text');
      assert.ok(!/[<>@]|\s{2}|^\s|\s$/.test(here), what);
      assert.ok(!/[{}]/.test(fill(here, labs[plan.lab][code])), what + ' | a gap is left in the name of a button');
      if (code !== 'en' && !here.startsWith('{')) assert.notStrictEqual(here, text.en[key], what + ' | not translated');
      for (const m of here.matchAll(/\{[^}]*\}/g)) if (key !== 'title') assert.match(here.slice(0, m.index) + '|' + here.slice(m.index + m[0].length), code === 'ar' || code === 'es' ? /«\|»/ : code === 'fr' ? /« \| »/ : /“\|”/, what + ' | a button name stands in quotes');
    }
  }
  assert.strictEqual(plan.steps.reduce((sum, [min]) => sum + min, 0), 40, 'the page promises 40 minutes');
  const asked = ['title', 'goal', 'age', 'b', 'answer', 'one', 'real', 'last', 'reply', ...plan.steps.map((_, i) => 's' + (i + 1)), ...plan.tables.map(t => t[0])];
  for (let i = 1; i <= plan.stuck; i++) asked.push('q' + i, 'x' + i);
  for (const [, ...rows] of plan.tables) for (const row of rows) for (const c of row || []) if (c[0] === '=') asked.push(c.slice(1));
  for (const key of ['note', 'b1']) if (text.en[key]) asked.push(key);
  assert.deepStrictEqual([...new Set(asked)].sort(), Object.keys(text.en).sort(), 'a text without a place, or a place without a text');
  assert.ok(catalog.labs[plan.lab].ready && (plan.subject === 'young' ? catalog.young.some(y => y.lab === plan.lab) : catalog.subjects.some(s => s.id === plan.subject)) && (!plan.read || topics.some(t => t.id === plan.read)));
  assert.ok(text.en.b1 || nameOf(labs[plan.lab].en, plan.practical), 'no such practical');
});

test('long Tamil words break with a hyphen only in the tables that need it', () => {
  const all = texts(strings, labs, catalog.labs), used = {};
  for (const { code } of LANGS) for (const key in all[code]) if (all[code][key].includes('\u00ad')) {
    const [, id, ...rest] = key.split('.'), words = (BREAKS[code] || {})[id] || [], plan = list.find(p => p.id === id);
    assert.ok(plan && cellsOf(plan).includes(rest.join('.')), `${code} ${key}: a hidden hyphen outside a table`);
    for (const word of words) if (all[code][key].includes(word.replace(/\|/g, '\u00ad'))) (used[id] = used[id] || new Set()).add(word);
  }
  // Each word of the list is in the table of its plan, and at least two letters stand on both sides of a hyphen
  assert.deepStrictEqual(Object.keys(BREAKS), ['ta']);
  for (const id in BREAKS.ta) for (const word of BREAKS.ta[id]) {
    assert.ok(used[id] && used[id].has(word), `${id}: ${word} is not in the table`);
    for (const part of word.split('|')) assert.ok((part.match(/\p{L}/gu) || []).length >= 2, word);
  }
});

test('the texts that the plans take from the site and the labs', () => {
  const words = texts(strings, labs, catalog.labs);
  for (const { code } of LANGS) for (const { id, lab, practical } of list) {
    const plain = s => s.replace(/\u00a0/g, ' '), b1 = plain(words[code][`l.${id}.b1`]), name = labs[lab][code], own = open(id).en.b1;   // the build has put the language into the address of first.b1
    assert.ok(b1.includes('offlinelabs.org' + (own ? address(code, catalog.labs[lab].url) : catalog.labs[lab].url).slice(0, -1)) && b1.includes(name.modeExam) && b1.includes(plain(own ? name.btnNewUnknown : nameOf(name, practical))) && !/[{}]|pendulum/.test(b1), b1);
    assert.ok(words[code][`l.${id}.s1`].endsWith(strings[code]['plans.vote']));
    if (boards({ lab, practical }).length) assert.match(words[code][`l.${id}.exams`], /: ./); else assert.ok(!(`l.${id}.exams` in words[code]), id);
  }
  assert.throws(() => wordOf(labs.rates.en, 'btnNoSuch'), /no lab text/);
});

test('a plan that asks for a felt pen says that a permanent marker will not do: its ink does not climb with water', () => {
  const pens = list.map(p => open(p.id)).filter(t => /felt pen/.test(t.en.real));
  assert.ok(pens.length >= 2); for (const t of pens) assert.match(t.en.real, /ink must wash off, so take no permanent marker/);
});

test('English sentences are short', () => {
  for (const { id } of list) for (const [key, s] of Object.entries(open(id).en))
    for (const part of s.split(/(?<=[.?!:])\s+/)) assert.ok(part.split(/\s+/).length <= 21, `${id} ${key}: ${part}`);
});

test('no Arabic word stands inside the brackets of a formula with letters: it would turn the order of the formula round', () => {
  for (const { id } of list) for (const [key, s] of Object.entries(open(id).ar)) for (const [part] of s.matchAll(/\([^()]*[×÷=][^()]*\)/g))
    assert.ok(!(/[A-Za-z]\s*[×÷=−+]/.test(part) && /[\u0621-\u064a]/.test(part)) || /[.؟]/.test(part), `${id} ${key}: ${part}`);
});

test('a step with a line to lay names both taps on "Next": to the graph, and to the answers', () => {
  for (const { id } of list) for (const { code } of LANGS) for (const [key, s] of Object.entries(open(id).en))
    if (/^s\d/.test(key) && /\bdrag/.test(s) && s.includes('{btnSubmit}')) assert.ok(open(id)[code][key].split('{btnNext}').length > 2, `${id} ${code} ${key}: ${open(id)[code][key]}`);
});

const table = (id, key = 'see') => list.find(p => p.id === id).tables.find(t => t[0] === key).slice(1);
const practicals = lab => require(`../../${dirOf(lab)}/src/practicals.js`), hands = (lab, id) => Array.from({ length: 400 }, (_, i) => { let n = (i + 1) * 5000011; return practicals(lab).PRACTICALS[id].make(() => (n = n * 16807 % 2147483647) / 2147483647); });
const near = (a, b, d) => assert.ok(Math.abs(a - b) <= d, `${a} is not ${b}`);
test('the food step gives the right result for every food when a class follows it as written', () => {
  const T = kernel('testtube'), step = open('food').en.s3, has = (food, name) => T.FOODS[food][T.FOOD_TESTS.indexOf(name)] > 0;
  assert.ok(/three times.*\{btnBath\}.*ethanol.*\{btnShake\}.*three drops of water.*\{btnLog\}/.test(step), step);
  for (const { code } of LANGS) assert.ok(['{btnBath}', '{btnShake}'].every(b => open('food')[code].s3.includes(b)), code);
  const play = (food, ...acts) => { const t = T.tube('food-' + food); for (const a of acts) { if (a === 'heat') T.warm(t); else if (a === 'shake') T.shake(t); else T.add(t, a, 3); } return T.look(t); };
  for (const food of Object.keys(T.FOODS)) {
    assert.strictEqual(play(food, 'iodine').liquid === 'blueBlack', has(food, 'starch'), food + ' starch');
    assert.strictEqual(play(food, 'benedict', 'heat').solids.length > 0, has(food, 'sugar'), food + ' sugar');
    assert.strictEqual(play(food, 'biuret').liquid === 'violet', has(food, 'protein'), food + ' protein');
    assert.strictEqual(play(food, 'ethanol', 'shake', 'water').liquid === 'cloudyWhite', has(food, 'fat'), food + ' fat');
    assert.strictEqual(!/Blue|pink/.test(play(food, 'dcpip').liquid), has(food, 'vitaminC'), food + ' vitamin C');
  }
});

test('the tables and answers agree with the labs', () => {
  // Concentration and rate: every room that the lab can give, and the two times of the last question
  const R = kernel('rates'), [[, ...volumes], ...rooms] = table('rate');
  for (const [room, ...times] of rooms) times.forEach((s, i) => near(R.crossTime({ v: parseFloat(volumes[i]), t: parseFloat(room), stock: 0.2 }), +s, 0.5));
  near(R.crossTime({ v: 15, t: 20, stock: 0.2 }) / R.crossTime({ v: 30, t: 20, stock: 0.2 }), 2, 0.05);
  // Foods: a full or a weak test counts as "it is there"
  const { FOODS, FOOD_TESTS } = kernel('testtube');
  assert.deepStrictEqual(table('food').slice(1).map(r => r[0].slice(4)).sort(), Object.keys(FOODS).sort());
  for (const [food, has] of table('food').slice(1)) assert.deepStrictEqual(has.split(' · ').map(x => x.slice(3)), FOOD_TESTS.filter((_, i) => FOODS[food.slice(4)][i]).concat(FOODS[food.slice(4)].some(Boolean) ? [] : ['nothing']), food);
  // Two resistors
  const [[, ...second], ...first] = table('resistors'), ohm = s => +s.match(/= ([\d.]+) Ω/)[1];
  for (const [r1, ...totals] of first) totals.forEach((both, i) => {
    const a = ohm(r1), b = ohm(second[i]), [series, parallel] = both.split(' / ').map(Number);
    assert.strictEqual(a + b, series); near(a * b / (a + b), parallel, 0.005);
  });
  near(4 * 6 / 10, 2.4, 1e-9); near(6 * 6 / 12, 3, 1e-9);
});

test('the tables and answers of the next ten plans agree with the labs', () => {
  const num = s => +s.match(/[\d.]+/)[0], each = (id, see) => { const [head, ...rows] = table(id); for (const [first, ...cells] of rows) cells.forEach((c, i) => see(num(first), head[i + 1], +c, c)); };
  each('lens', (f, u, v) => near(num(u) * f / (num(u) - f), v, 0.051));
  near(20 * 10 / (20 - 10), 20, 1e-9);
  // Neutralisation: the highest temperature of the lab, whatever the room, and the heat that the lab works out from it
  const H = kernel('heat'), HP = require('../../heat-lab/src/practicals.js'), [[, ...strengths], [, ...rises], [, ...heats]] = table('neut');
  strengths.forEach((c, i) => {
    for (const room of [18, 27]) near(H.extreme(HP.bench({ kind: 'react', change: 'acid', c: num(c), room })) - room, num(rises[i]), 0.1);
    near(50 * 4.18 * num(rises[i]) / 1000, num(heats[i]), 0.006);
  });
  each('mirror', (d, x, r) => near(Math.atan(num(x) / d) * 180 / Math.PI, r, 0.501));
  each('lever', (X, a, b) => near(X * num(a) / 100, b, 1e-9));
  near(40 * 30 / 60, 20, 1e-9);
  const { G } = kernel('fluids');
  each('spring', (k, m, x) => near(num(m) / 1000 * G / k * 100, x, 0.051));
  const M = kernel('metals');
  assert.deepStrictEqual(table('ph').slice(1), M.PH_LIST.map(s => { const n = Math.round(M.SAMPLES[s]); return ['@sm.' + s, 'pH ' + n, '@c.' + M.NAMES[n - 1], '@n.' + M.nature(M.SAMPLES[s])]; }));
  const P = kernel('plants'), [[, ...far], [, ...lights], [, ...gas]] = table('light');
  far.forEach((d, i) => { near(P.light({ d: +d }), +lights[i], 0.051); near(5 * P.gasRate({ d: +d, k: 1.2, cap: 7.9 }), +gas[i], 0.051); });
  near(P.light({ d: 10 }) / P.light({ d: 30 }), 9, 1e-9);
  const [[, ...titres], [, ...acids]] = table('carbonate');
  titres.forEach((v, i) => near(2 * 0.1 * 10 / num(acids[i]), num(v), 0.051));
  near(2 * 0.1 * 10 / 16, 0.125, 1e-9);
  const { air } = kernel('sound');
  each('sound', (t, f, x, cell) => near(cell.includes('m/s') ? air(t).c : air(t).c * 50 / num(f), num(cell), cell.includes('m/s') ? 0.6 : 0.051));
  near(340 * 6, 2040, 1e-9);
  const seen = kernel('slides').TRUTH.section, slices = table('section').slice(1);   // the whole slice, its edge, its centre
  for (const [type, cells] of slices) assert.strictEqual(cells, ['whole', 'skin', 'centre'].map(s => '@say.' + seen[s][type.slice(6)]).join(' · '));
  assert.deepStrictEqual(slices.map(r => r[0].slice(6)).sort(), Object.keys(seen.whole).sort());
});

test('the tables and answers of the eleven physics plans agree with the labs', () => {
  const num = s => +s.match(/[\d.]+/)[0], each = (id, see) => { const [head, ...rows] = table(id); for (const [first, ...cells] of rows) cells.forEach((c, i) => see(num(first), head[i + 1], num(c), c)); };
  each('wire', (k, L, V) => near(k * num(L) / 1000, V, 1e-9));
  near(1.2 / 60 * 90, 1.8, 1e-9);
  // Gates: one row for each setting, one column for each gate
  const { GATE } = kernel('electronics'), [gates, ...settings] = table('gates');
  assert.deepStrictEqual(gates.slice(1).map(g => g.toLowerCase()), practicals('electronics').PRACTICALS.gates.gates);
  assert.deepStrictEqual(settings.map(r => r[0]), ['0 · 0', '0 · 1', '1 · 0', '1 · 1']);
  for (const [ab, ...out] of settings) out.forEach((y, i) => assert.strictEqual(+GATE[gates[i + 1].toLowerCase()](+ab[0], +ab[4]), +y, gates[i + 1] + ' ' + ab));
  each('ramp', (a, t, v, cell) => near(cell.includes('m/s') ? 3 * a : a * num(t) ** 2 / 2, v, 0.0051));
  const { accel } = kernel('motion');
  for (const { slope } of hands('motion', 'ramp')) assert.ok(accel({ kind: 'ramp', body: 'ball', slope }) >= 16.9 && accel({ kind: 'ramp', body: 'ball', slope }) <= 32.1);
  each('cylinder', (D, L, V) => near(kernel('callipers').tube(D, num(L)), V, 0.051));
  // Ripples: the least and the greatest value for the depths of water that the phones can have
  const { wave } = kernel('waves'), [[, ...hertz], [, ...lengths], [, ...speeds]] = table('ripples'), depths = hands('waves', 'ripple').map(h => h.h), low = Math.min(...depths), high = Math.max(...depths);
  assert.ok(low < 4.7 && high > 6.3);
  hertz.forEach((f, i) => [[lengths[i], 1, 0.051], [speeds[i], num(f), 0.51]].forEach(([cell, by, d]) => { const ends = cell.split('–').map(Number); near(wave(low, num(f)) * by, ends[0], d); near(wave(high, num(f)) * by, ends[ends.length - 1], d); }));
  const { WATER } = kernel('pressure');
  each('depth', (rho, h, d) => near(rho * num(h) / WATER, d, 1e-9));
  each('liquid', (rho, V, m) => near(rho * num(V), m, 1e-9));
  const B = kernel('stretch'), S = practicals('stretch'), bar = (d, Y, load) => { const at = M => B.sag(S.bench({ kind: 'middle', Y, d, z: 3, mat: 'secret', L: S.SPAN, M })); return at(load) - at(0); };
  each('beam', (d, Y, y) => near(bar(d, num(Y), 800), y, 0.051));
  near(bar(8, 10, 400) / bar(4, 10, 400), 1 / 8, 1e-3);
  const { METAL, LAMPS, energy } = kernel('photo');
  assert.deepStrictEqual(table('photons').slice(1).map(([m, work, lamps]) => [m.slice(5), num(work), lamps[0] === '=' ? '' : lamps]), Object.keys(METAL).map(m => [m, METAL[m], LAMPS.filter(l => energy(l) > METAL[m]).map(l => l + ' nm').join(' · ')]));
  near(energy(310), 4, 0.001);
  const { peak } = kernel('magnets');
  each('magnet', (N, v, E) => near(peak(practicals('magnets').bench({ kind: 'push', N, zero: 0, v: num(v), time: 100 })), E, 0.0051));
  const H = kernel('transfer'), wax = rod => H.wax(practicals('transfer').bench({ kind: 'rods', kX: 150, far: 1, start: 5, time: 1e5 }), rod), [metals, ...phones] = table('rods');
  for (const row of phones) row.forEach((l, i) => near(wax(metals[i].slice(3)) / wax('copper') * +row[0], +l, 0.051));
});

test('the tables and answers of the chemistry plans agree with the kernels of the labs', () => {
  const num = s => +s.match(/[\d.]+/)[0], id = cell => cell.slice(cell.lastIndexOf('.') + 1), rows = (plan, key) => table(plan, key).slice(1), en = plan => open(plan).en;
  const spread = (cell, values, d) => { const ends = cell.match(/[\d.]+/g).map(Number); near(Math.min(...values), ends[0], d); near(Math.max(...values), ends[ends.length - 1], d); };
  const E = kernel('electro');
  assert.deepStrictEqual(Object.fromEntries(rows('distil').map(([f, t]) => [id(f), num(t)])), E.BOIL);
  const [[, ...ring], [, ...shares]] = table('distil', 'see2'); ring.forEach((v, i) => near(num(v) / E.MIX * 100, num(shares[i]), 1e-9));
  // Two phones in five hold so little of the first liquid that the jump comes before the eighth reading: the step must name the number
  assert.strictEqual(practicals('electro').PRACTICALS.distil.need, 8); assert.match(en('distil').s3, /at least eight readings/);
  for (const [v, m] of rows('oxalic')) near(2 * 0.1 * 10 / (5 * num(v)), +m, 0.00005);
  const chalk = practicals('problems').PRACTICALS.chalk;
  for (const [v, pc] of rows('chalk')) near(chalk.answers({}, 1.3)[0].from([num(v)]), num(pc), 0.06);
  // Carbon compounds: every compound of the group shows what the table says
  const O = kernel('organic');
  assert.deepStrictEqual(rows('groups').map(r => id(r[0])), O.GROUPS);
  for (const [group, check, look] of rows('groups')) for (const x of Object.keys(O.GROUP).filter(x => O.GROUP[x] === id(group))) assert.ok(O.see(x, id(check)).includes(look.slice(3)), `${x} ${check}`);
  assert.ok(O.see('benzaldehyde', 'tollens').includes('mirror') && !O.see('benzaldehyde', 'fehling').includes('solid.red'));
  const W = kernel('weigh');
  for (const [fuel, gram, mole, book] of rows('fuel')) { const { m, burns } = W.FUELS[id(fuel)]; near(W.CAUGHT.yes * burns / m, num(gram), 0.051); near(W.CAUGHT.yes * burns, num(mole), 0.51); assert.strictEqual(burns, num(book)); }
  const { rf } = Object.values(kernel('mixtures').PAPER).find(p => p.rf.erythrosine), fronts = hands('mixtures', 'dyes').map(h => h.front);
  assert.ok(Math.min(...fronts) >= 80 && Math.max(...fronts) <= 94, 'the table shows the least and the greatest front');
  for (const [dye, value, short, long] of rows('dyes')) { assert.strictEqual(rf[id(dye)], +value); near(rf[id(dye)] * 80, +short, 0.51); near(rf[id(dye)] * 94, +long, 0.51); }
  const K = kernel('columns'), holds = hands('columns', 'order').map(h => h.hold);
  assert.ok(Math.min(...holds) >= 16 && Math.max(...holds) <= 24, 'the table shows the least and the greatest volume of a column');
  for (const [sub, value, short, long] of rows('order')) { near(K.rfOf(K.HALF[id(sub)], K.SHARE), +value, 0.0051); near(K.volume(id(sub), 16, K.SHARE), +short, 0.51); near(K.volume(id(sub), 24, K.SHARE), +long, 0.51); }
  assert.deepStrictEqual(rows('order').map(r => id(r[0])), K.inOrder(K.SUBS));
  const C = kernel('crystals');
  assert.deepStrictEqual(rows('excess').map(r => num(r[0])), C.ACIDS);
  for (const [c, reacts, least, full] of rows('excess')) { near(0.05 * num(c) * 79.55, num(reacts), 0.0051); assert.strictEqual(C.least(num(c)), num(least)); near(0.05 * num(c) * 249.7, num(full), 0.0051); }
  const phones = hands('catalyst', 'powder');
  for (const [type, ...cells] of rows('powder')) [60, 3600].forEach((t, i) => spread(cells[i], phones.map(h => { const k = { good: h.fast, poor: h.slow, inert: 0 }[id(type)]; return h.top * (1 - Math.exp(-k * t)); }), 1.01));
  const { CHANGES } = kernel('equilibrium');
  assert.deepStrictEqual(Object.fromEntries(rows('reverse').map(([thing, ...looks]) => [id(thing), looks.map(id)])), CHANGES);
  const H = kernel('hardwater'), clean = practicals('hardwater').PRACTICALS.clean, taps = hands('hardwater', 'clean');
  for (const [level, ...cells] of rows('soap')) ['soap', 'detergent'].forEach((wash, i) => spread(cells[i], taps.map(h => H.foam(clean.bench(h, { water: ['P', 'Q', 'R'].find(u => h[u] === id(level)), wash }))), 0.051));
  const { LIQUIDS } = kernel('electrodes'), word = (plan, cell) => en(plan)[cell.slice(1)];
  for (const [liquid, plus, minus, paper] of rows('chlorine')) assert.deepStrictEqual({ plus: word('chlorine', plus), minus: word('chlorine', minus), ph: id(paper) }, LIQUIDS[id(liquid)]);
  const G = kernel('gases'), names = { over: 'over water', up: 'mouth up', down: 'mouth down' };
  assert.deepStrictEqual(rows('jar').map(r => id(r[0])).sort(), [...G.SHELF].sort());
  for (const [gas, mass, ways] of rows('jar')) { near(G.mass(G.GASES[id(gas)].m), num(mass), 0.00051); assert.deepStrictEqual(word('jar', ways).split(', ').sort(), G.WAYS.filter(w => G.filled(id(gas), w) === 'all').map(w => names[w]).sort()); }
  // Cooling by 10 degrees in a room of 20 or 28 °C, for a cup in the middle of the range
  const [[, ...starts], ...rooms] = table('cool'), rate = (T, room, loss) => 600 * loss / (100 * 4.18) / Math.log((T - room) / (T - 10 - room));
  rooms.forEach(([, ...rates], i) => rates.forEach((r, n) => near(rate(num(starts[n]), [20, 28][i], 0.7), +r, 0.051)));
  // Both good ways to measure lead to the right rate by the sentence of the plan: a timed fall of 10 °C, or a second reading after 5 minutes
  const plans = kernel('plan'), marking = practicals('plan');
  for (const h of hands('plan', 'cool')) for (const [how, rateOf] of [['fall', s => 10 / (s / 60)], ['five', T => (80 - T) / 5]]) {
    const plan = { ...plans.sound('cool'), how, times: 'once' }, [first] = plans.carry('cool', h, plan).runs;
    near(rateOf(first.read[0]), marking.truth('cool', h, plan), 0.001);
  }
  // Salts: what the acid drives out, and the test that names the gas
  const S = kernel('salt'), ION = { bubbles: 'CO3', match: 'SO3', eggs: 'S', brownGas: 'NO2', vinegar: 'Ac' }, salts = practicals('salt').PRACTICALS.gas.salts;
  for (const [look, , how] of rows('saltgas')) {
    const [tool, seen] = how.split(' · ').map(id), mine = salts.filter(s => S.SALTS[s].anion === ION[id(look)]);
    assert.ok(mine.length, look);
    for (const s of mine) { assert.strictEqual(S.run(s, 'dilute').obs, id(look), s); assert.strictEqual(tool === 'ester' ? S.run(s, 'ester').obs : S.run(s, 'dilute', tool).obs, seen, s); }
  }
});

test('the tables and answers of the ten biology plans agree with the kernels of the labs', () => {
  const num = s => Number(s.replace('−', '-').match(/-?[\d.]+/)[0]), id = cell => cell.slice(cell.lastIndexOf('.') + 1), rows = (plan, key) => table(plan, key).slice(1), en = plan => open(plan).en;
  const spread = (cell, values, d) => { const ends = cell.replace(/ (?=\d{3})/g, '').match(/[\d.]+/g).map(Number); near(Math.min(...values), ends[0], d); near(Math.max(...values), ends[ends.length - 1], d); };
  const steps = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i), pairs = (a, b, f) => a.flatMap(x => b.map(y => f(x, y)));
  // Mitosis: the mean of many hidden roots, for the stages in the order of the lab, and the share of dividing cells in the note
  const roots = hands('microscope', 'mitosis').map(h => h.mix), dividing = roots.map(m => 100 * (1 - m[0]));
  rows('mitosis').forEach(([, , mean], i) => near(100 * roots.reduce((a, m) => a + m[i], 0) / roots.length, num(mean), 0.7));
  assert.ok(Math.min(...dividing) >= 10.9 && Math.max(...dividing) <= 17.1 && /From 11 to 17 of 100/.test(en('mitosis').note));
  const O = kernel('osmosis'), [isos, ...solutions] = table('strip');
  for (const [c, ...changes] of solutions) changes.forEach((v, i) => near(O.change({ c: c === '=t2' ? 0 : num(c), iso: num(isos[i + 1]) }), num(v), 0.051));
  spread(en('strip').note.match(/between (.*?) mol/)[1], hands('osmosis', 'strip').map(h => h.iso), 1e-9);
  const R = kernel('respire'), full = { kind: 'leaf', light: 'on', air: 'air', part: 'green', n: 1 };
  assert.deepStrictEqual(rows('starch').map(r => id(r[1])), [{}, { light: 'off' }, { air: 'none' }, { part: 'white' }].map(x => R.sight({ ...full, ...x })));
  const G = kernel('growth'), bends = hands('growth', 'tip');
  for (const [seed, cell] of rows('tip')) spread(cell, bends.map(h => G.angle({ n: 1, a: h.a, light: seed === '=t1' ? 'turn' : 'side', seed: seed === '=t1' ? 'whole' : id(seed) })), 1e-9);
  const people = hands('body', 'pulse'), beats = when => people.map(h => kernel('body').beats(practicals('body').PRACTICALS.pulse.bench(h, { when }, 1)));
  rows('pulse').forEach(([, quarter, minute], i) => { const n = beats(['rest', 0][i]); spread(quarter, n, 1e-9); spread(minute, n.map(x => 4 * x), 1e-9); });
  // Quadrats: the miss is two standard errors of a mean of ten squares, and 19 of 20 honest classes stay inside it
  const [ds, fields, misses] = table('density');
  ds.slice(1).forEach((d, i) => { assert.strictEqual(400 * d, +fields[i + 1]); near(2 * Math.sqrt(d / 10), num(misses[i + 1]), 0.051); });
  spread(en('density').note.match(/with (.*?) plants/)[1], hands('quadrat', 'density').map(h => h.d), 1e-9);
  for (const h of hands('traits', 'peas')) { const g = h.f2.reduce((a, b) => a + b, 0), r = Math.round(10 * (160 - g) / g) / 10; assert.ok(r >= 2.6 && r <= 3.6, r); }
  const [[, ...top], ...boxes] = table('peas');
  for (const [side, ...cells] of boxes) cells.forEach((c, i) => assert.strictEqual(c, [side, top[i]].sort().join('')));
  // Two places: every dry bulb and every difference that the lab can draw
  const A = kernel('environ'), places = hands('environ', 'air'), cells = Object.fromEntries(rows('air').map(([key, ...two]) => [key, two]));
  ['open', 'trees'].forEach((at, i) => {
    spread(cells['=t3'][i], places.map(h => h[at].dry), 1e-9);
    spread(cells['=t4'][i], pairs(steps(...[[29, 34], [22, 31]][i]), steps(...[[6, 9], [1, 3]][i]), A.table), 1e-9);
    spread(cells['=t5'][i], places.map(h => A.speed(h[at].turns)), 0.051); spread(cells['=t6'][i], places.map(h => h[at].light), 1);
  });
  const Z = kernel('animals');
  assert.deepStrictEqual(Object.fromEntries(rows('teeth').map(([a, up, low]) => [id(a), [up, low]])), Z.TEETH);
  for (const [a, , , all] of rows('teeth')) assert.strictEqual(Z.total(id(a)), num(all));
  // Fruits: how each one is built names what carries it; the dandelion is on every phone, and its times give the speeds and distances of the note
  const F = kernel('flowers'), flying = hands('flowers', 'spread'), [, slow, far] = en('spread').note.match(/speed is (.*?) m\/s and its distance (.*?) m\./);
  assert.deepStrictEqual(rows('spread').map(r => id(r[0])).sort(), Object.values(F.TAB.spread).map(r => r.outside).sort());
  for (const [look, time, by] of rows('spread')) {
    const of = Object.keys(F.TAB.spread).find(x => F.TAB.spread[x].outside === id(look));
    assert.strictEqual(F.NAME.spread[of], id(by)); spread(time, flying.map(h => F.number({ kind: 'spread', of, fall: h.fall, spin: h.spin })), 1e-9);
  }
  assert.ok(flying.every(h => ['P', 'Q', 'R', 'S', 'T'].some(u => h[u] === 'parachute')));
  spread(slow, flying.map(h => F.HEIGHT / h.fall), 0.0051); spread(far, flying.map(h => F.WIND * h.fall), 0.41);
});

test('the DNA plan: its table names every tube, and the tests that it asks for prove every answer', () => {
  const { TAB } = kernel('dna'), P = practicals('dna'), id = cell => cell.slice(cell.lastIndexOf('.') + 1), own = { '=t1': ['threads', 'violet'], '=t2': ['threads', 'nopro'] };
  const signs = Object.fromEntries(table('dna').slice(1).map(([type, cell]) => [id(type), own[cell] || [id(cell)]])), has = (of, list) => list.every(sign => Object.values(TAB.thread[of]).includes(sign));
  assert.match(open('dna').en.t1, /threads, violet in the biuret/); assert.match(open('dna').en.t2, /threads, blue in the biuret/);
  assert.deepStrictEqual(Object.keys(signs).sort(), Object.keys(TAB.thread).sort());
  for (const of in signs) assert.deepStrictEqual(Object.keys(TAB.thread).filter(x => has(x, signs[of])), [of]);   // no other tube shows these signs
  assert.strictEqual(Object.values(TAB.thread).filter(t => t.alcohol !== 'threads').length, 3);
  for (const h of hands('dna', 'thread')) {   // cells and alcohol of all four tubes, then the biuret test where there are threads
    const tubes = ['P', 'Q', 'R', 'S'], see = (u, look) => P.row('thread', h, { u, look }, 1, TAB.thread[h[u]][look]);
    const rows = [...tubes.map(u => see(u, 'cells')), ...tubes.map(u => see(u, 'alcohol')), ...tubes.filter(u => TAB.thread[h[u]].alcohol === 'threads').map(u => see(u, 'biuret'))];
    const exam = { id: 'thread', h, rows, answers: { P: h.P, Q: h.Q, R: h.R, S: h.S, cold: 'nodissolve', rna: 'ribonuclease' } };
    assert.ok(rows.length > P.PRACTICALS.thread.need); assert.strictEqual(P.grade(exam, P.mark(exam)), 'all', JSON.stringify(h));
  }
});

test('the tables and answers of the seven plans for young children agree with the kernels of the labs', () => {
  const ends = cell => cell.match(/[\d.]+/g).map(Number), id = cell => cell.slice(cell.lastIndexOf('.') + 1), rows = plan => table(plan, 'see').slice(1), en = plan => open(plan).en;
  const spread = (cell, values, d) => { near(Math.min(...values), ends(cell)[0], d); near(Math.max(...values), ends(cell).slice(-1)[0], d); };
  const draws = (lab, what) => { let n = 7; return Array.from({ length: 3000 }, () => practicals(lab).ACTIVITIES[what].make(() => (n = n * 16807 % 2147483647) / 2147483647)); };
  const water = kernel('kitchen'), depth = (filter, scatter) => water.seeDepth(water.cloudiness({ filter, mud: 2, cups: 1 }, scatter));
  for (const [filter, cell] of rows('filter')) spread(cell, [1.15, 0.85].map(x => depth(id(filter), x)), 0.51);
  for (const [light, cell] of rows('grow')) spread(cell, [0.94, 1.06].map(x => kernel('garden').height({ light: id(light), water: 'plenty' }, x)), 0.51);
  // Seesaw: mark × blocks is the number that the lab draws, for every prize
  const [, blocks, products] = table('seesaw', 'see'), marks = table('seesaw', 'see')[0].slice(1).map(Number);
  marks.forEach((mark, i) => { assert.strictEqual(mark * blocks[i + 1], 12); assert.strictEqual(products[i + 1], '12'); });
  for (const h of draws('balance', 'seesaw')) assert.ok(h.loadAt * h.gift === 12 && [2, 3, 4].includes(h.loadAt), JSON.stringify(h));
  const fall = (size, toy) => kernel('push').fall({ size, toy, high: 3 });
  for (const [size, ...cells] of rows('chute')) ['light', 'heavy'].forEach((toy, i) => near(fall(size === '=t4' ? 0 : parseFloat(size), toy), ends(cells[i])[0], 0.051));
  // Shadow: the four examples are places and months that a phone can draw
  const days = Object.fromEntries(draws('sky', 'shadow').map(h => [h.place + ' ' + h.month, h]));
  ['delhi mar', 'nairobi mar', 'sydney sep', 'mexico jun'].forEach((day, i) => [8, 10, 12, 14, 16].forEach((hour, j) =>
    near(practicals('sky').ACTIVITIES.shadow.read({ stick: 100, ...days[day], hour }), +rows('shadow')[i][j + 1], 0.51)));
  for (const [long, cell] of rows('string')) spread(cell, [0.95, 1.05].map(x => kernel('glow').shakes({ long: parseFloat(long), pull: 'tight', thick: 'thin' }, x)), 0.51);
  // Chance: the middle of many phones, and the part that nine of ten phones or more stay inside; one of the four gaps misses it on one phone in five
  const M = kernel('chance'), phones = rows('chance').map(([throws, middle, most], n) => {
    const gaps = Array.from({ length: 1000 }, (_, i) => { const s = M.spread(M.run({ what: 'coin', throws: +throws, kids: 10, seed: (i + 1) * 7919 + n * 104729 })); return Math.round(s.high) - Math.round(s.low); });
    const sorted = gaps.slice().sort((a, b) => a - b), [low, high] = ends(most);
    near(sorted[500], ends(middle)[0], 1);
    for (const [name, count] of [['below', gaps.filter(gap => gap < low).length], ['above', gaps.filter(gap => gap > high).length]]) assert.ok(count >= 5 && count <= 65, `${throws} throws: ${count} of 1000 phones ${name}`);
    return gaps.map(gap => gap < low || gap > high);
  });
  near(phones[0].filter((_, i) => phones.some(row => row[i])).length / 1000, 0.2, 0.04); assert.match(en('chance').note, /one phone in five, one of the four gaps/);
});
