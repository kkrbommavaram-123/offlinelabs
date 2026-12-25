// The lesson plans for teachers: complete in every language, with the same numbers everywhere, 40 minutes long, short sentences in
// English, button names that the lab really has, and tables that agree with the labs.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { LANGS, address } = require('../../shared/i18n.js');
const { list, open, fill, wordOf, texts } = require('../plans.js');
const json = f => JSON.parse(fs.readFileSync(path.join(__dirname, f), 'utf8'));
const strings = json('../src/strings.json'), catalog = json('../src/catalog.json'), topics = json('../src/read/pages.json');
const DIRS = { circuits: 'circuit-lab' }, dirOf = lab => DIRS[lab] || lab + '-lab';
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
  assert.deepStrictEqual(asked.sort(), Object.keys(text.en).sort(), 'a text without a place, or a place without a text');
  assert.ok(catalog.labs[plan.lab].ready && catalog.subjects.some(s => s.id === plan.subject) && (!plan.read || topics.some(t => t.id === plan.read)));
  assert.ok(text.en.b1 || labs[plan.lab].en['p.' + plan.practical], 'no such practical');
});

test('the texts that the plans take from the site and the labs', () => {
  const words = texts(strings, labs, catalog.labs);
  for (const { code } of LANGS) for (const { id, lab, practical } of list) {
    const plain = s => s.replace(/\u00a0/g, ' '), b1 = plain(words[code][`l.${id}.b1`]), name = labs[lab][code], own = open(id).en.b1;   // the build has put the language into the address of first.b1
    assert.ok(b1.includes('offlinelabs.org' + (own ? address(code, catalog.labs[lab].url) : catalog.labs[lab].url).slice(0, -1)) && b1.includes(name.modeExam) && b1.includes(plain(own ? name.btnNewUnknown : name['p.' + practical])) && !/[{}]|pendulum/.test(b1), b1);
    assert.ok(words[code][`l.${id}.s1`].endsWith(strings[code]['plans.vote']));
    assert.match(words[code][`l.${id}.exams`], /: ./);
  }
  assert.throws(() => wordOf(labs.rates.en, 'btnNoSuch'), /no lab text/);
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
  const practicals = lab => require(`../../${dirOf(lab)}/src/practicals.js`), hands = (lab, id) => Array.from({ length: 400 }, (_, i) => { let n = (i + 1) * 5000011; return practicals(lab).PRACTICALS[id].make(() => (n = n * 16807 % 2147483647) / 2147483647); });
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
