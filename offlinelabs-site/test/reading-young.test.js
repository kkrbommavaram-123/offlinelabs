// The reading pages for young children (src/read/young.json): complete in every language, in words that a child can read, and
// with the same numbers as the benches that they belong to.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { LANGS } = require('../../shared/i18n.js');
const reading = require('../reading.js');
const root = path.join(__dirname, '../..'), read = file => JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));
const strings = read('offlinelabs-site/src/strings.json'), catalog = read('offlinelabs-site/src/catalog.json');
const pages = reading.list.filter(reading.isKid), codes = LANGS.map(l => l.code);
const own = id => read(`offlinelabs-site/src/read/young/${id}.json`), all = Object.fromEntries(pages.map(p => [p.id, reading.words(p, strings)]));
const numbers = s => (s.replace(/:00(?!\d)/g, '').replace('دقيقتين', '2').match(/\d+(?:\.\d+)?/g) || []).sort().join(' '), said = (id, key) => (all[id].en[key].match(/\d+(?:\.\d+)?/g) || []).map(Number);
// Above: "12:00" counts as 12, and "two minutes" is one word in Arabic
const wordless = s => s.replace(/[\s\d.,:;?!·…“”«»"'’()+−×÷=/%–-]/g, '');
const lab = name => require(`../../${name}-lab/src/kernel.js`), near = (a, b, d) => assert.ok(Math.abs(a - b) <= d, `${a} is not ${b}`);
const page = id => pages.find(p => p.id === id), table = id => page(id).table.slice(1).map(r => r.map(parseFloat));

test('every page belongs to an activity for young children and opens it', () => {
  const topics = catalog.subjects.flatMap(s => s.topics.map(t => t[0]));
  for (const p of pages) {
    const bench = catalog.young.find(y => y.lab === p.lab), activity = bench && bench.activities.find(a => a[0] === (p.activity || p.id));
    assert.ok(catalog.labs[p.lab].ready && activity, p.id + ' is not in the catalog'); assert.strictEqual(activity[1], p.at, p.id);
    assert.ok(!topics.includes(p.id), p.id + ' is the name of a topic, too');   // both pages would have the same address
  }
  for (const y of catalog.young.filter(y => pages.some(p => p.lab === y.lab))) for (const [id] of y.activities) assert.ok(reading.forActivity(y.lab, id), `${y.lab}: ${id} has no page, but its neighbours have one`);
  assert.strictEqual(new Set(reading.list.map(p => p.id)).size, reading.list.length);
});

for (const p of pages) test(`the page "${p.id}" is complete in every language`, () => {
  const mine = own(p.id), text = all[p.id];
  assert.deepStrictEqual(Object.keys(mine), codes);
  for (const code of codes) {
    assert.deepStrictEqual(Object.keys(mine[code]), Object.keys(mine.en), code + ': the same keys in the same order');
    assert.ok(strings[code][reading.name(p.id)] && strings[code][reading.name(p.id) + '.text'], code + ': no name or question');
    for (const key in text.en) {
      const here = text[code][key], what = `${code} ${key}: ${here}`;
      assert.ok(here && here.trim(), what); assert.strictEqual(numbers(here), numbers(text.en[key]), what + ' | the numbers differ from the English text');
      assert.ok(!/[{}<>]|\s{2}|^\s|\s$|\p{L}'\p{L}/u.test(here), what); assert.ok(!/[\u0080-\u009f\ufffd]/.test(here), what + ' | a broken letter');   // left by a wrong conversion of the file
      if (code !== 'en' && wordless(here).length > 13) assert.notStrictEqual(here, text.en[key], what + ' | not translated');
      assert.ok(!/[\d°)] [÷×+−→] | [÷×=+−→] [\d(]/.test(reading.tie(here)), what + ' | a line could end inside this sum');
    }
  }
  // Every text is used, and every one that the page asks for is there
  const asked = new Set(['fig', 'fact', 'q1', 'a1', 'q2', 'a2', 'q3', 'a3', 'try', 'short', 'h1', 'p1', 'h2', 'p2', 'myth', 'home', 'k1', 'k1t', 'k2', 'k2t', 'k3', 'k3t']);
  for (const row of p.table || []) for (const c of row) if (c[0] === '=') asked.add(c.slice(1));
  if (mine.en.safe || p.from.safe) asked.add('safe');
  assert.deepStrictEqual([...asked].sort(), Object.keys(text.en).sort());
  const svg = fs.readFileSync(reading.picture(p.id), 'utf8');
  for (const n of [1, 2, 3]) assert.ok(svg.includes(`>${n}</text>`), 'no number ' + n + ' in the drawing');
  for (const [, words] of svg.matchAll(/<text[^>]*>([^<]*)</g)) assert.ok(/^[\d\s×=°C]+$/.test(words), 'a word in the drawing cannot be translated: ' + words);
  assert.ok(!/<(script|image|foreignObject|use)|href|url\(|\sid=/.test(svg));
  // "footNote|1" leaves out the first sentence of a text. That works only when the text has as many sentences in every language
  // (why.season has one more in some languages, but it ends in all ten with the two sentences about places near the equator, and only these are left out)
  for (const [key, from] of Object.entries(p.from)) if (from.includes('|') && !(p.id === 'season' && from === 'why.*|0|-2')) {
    const file = read(`${p.lab === 'chance' ? 'measure' : p.lab}-lab/src/strings.json`), name = from.split('|')[0].replace('*', p.at.replace('#try-', '')), n = code => reading.sentences(file[code][name]).length;
    for (const code of codes) assert.strictEqual(n(code), n('en'), `${code} ${name} has another number of sentences, so "${key}" would lose or gain one`);
  }
});

test('a child in the third or fourth year of school can read the English pages', () => {
  const syllables = w => Math.max(1, (w.toLowerCase().replace(/(?:[^laeiouy]es|[^laeiouy]e|[^dt]ed)$/, '').match(/[aeiouy]+/g) || []).length);
  for (const { id } of pages) {
    const text = Object.entries(all[id].en).filter(([key]) => /^(short|p\d|k\dt|myth|fact|home|try|safe|[qa]\d)$/.test(key)).flatMap(([key, s]) => s.split(/(?<=[.?!:])\s+/).map(part => { assert.ok(part.split(/\s+/).length <= 16, `${id} ${key}: ${part}`); return part; }));
    const words = text.join(' ').match(/[A-Za-z’]+/g), grade = 0.39 * words.length / text.length + 11.8 * words.reduce((a, w) => a + syllables(w), 0) / words.length - 15.59;
    assert.ok(grade < 4, `${id}: Flesch-Kincaid grade ${grade.toFixed(1)}`);
  }
});

test('balance: the numbers are those of the bench', () => {
  const B = lab('balance');
  for (const [mark, blocks, , product] of page('seesaw').table.slice(1).map(r => [+r[0], +r[1], r[2], +r[2].split('= ')[1]])) { assert.strictEqual(B.blocksFor(mark, 2, 6), blocks); assert.strictEqual(mark * blocks, product); }
  assert.deepStrictEqual([said('seesaw', 'k1t'), said('seesaw', 'k3t'), said('seesaw', 'q1')], [[2, 6], [4, 3], [2, 6, 4]]); assert.strictEqual(B.net({ blocks: 4, place: 3, weight: 2, loadAt: 6 }), 0); assert.strictEqual(B.blocksFor(4, 2, 6), said('seesaw', 'a1')[0]);
  assert.strictEqual(B.pulley({ ropes: 4, load: 10, wheels: 'oiled' }).rope, said('pulley', 'a1')[2]); for (const wheels of ['oiled', 'dry']) { const { pull } = B.pulley({ ropes: 4, load: 10, wheels }); assert.ok(pull > 2.5 && pull < 4); }
  near(B.slope({ length: 120, height: 30, load: 10 }).pull / B.slope({ length: 60, height: 30, load: 10 }).pull, 0.5, 0.03);
  assert.deepStrictEqual(table('tilt').map(r => r[1]), ['ice', 'tray', 'wood', 'cloth', 'sand'].map(surface => Math.round(B.slipsAt({ surface, base: 'wood' }))));
  assert.deepStrictEqual(['c1', 'c2', 'c3', 'c4', 'c5'].map(k => all.tilt.en[k]), ['Ice', 'Plastic tray', 'Wood', 'Cloth', 'Sandpaper']);
  const [from, far, twice] = said('slide', 'q3'), way = height => B.onFloor({ height, floor: 'tiles' }); near(way(from), far, 1); near(way(twice), said('slide', 'a3')[0], 1);
});

test('push: the numbers are those of the bench', () => {
  const P = lab('push');
  for (const thing of ['foil', 'wire', 'wood', 'plastic']) assert.strictEqual(P.force({ thing, magnet: 'strong', sheet: 'bare' }), 0);
  for (const [cards, clips] of table('throughcards')) assert.strictEqual(P.clips({ cards, magnet: 'strong', clip: 'small' }), clips);
  for (const [back, way] of table('bandcar')) assert.strictEqual(P.roll({ back, floor: 'smooth', car: 'empty' }), way);
  const [back, way, more] = said('bandcar', 'q2'); assert.strictEqual(P.roll({ back, floor: 'smooth', car: 'empty' }), way); assert.strictEqual(P.roll({ back: more, floor: 'smooth', car: 'empty' }), said('bandcar', 'a2')[0]);
  assert.ok(P.carries({ base: 10, side: 2, water: 'fresh' }) > P.carries({ base: 5, side: 2, water: 'fresh' })); assert.ok(P.fall({ size: 60, toy: 'light', high: 2 }) > P.fall({ size: 30, toy: 'light', high: 2 }));
});

test('garden: the numbers are those of the bench', () => {
  const G = lab('garden');
  for (const [warm, day] of table('comesup')) assert.strictEqual(G.comesUp({ warm, water: 'damp' }), day);
  const [hot, cool] = said('comesup', 'q3'); assert.deepStrictEqual(said('comesup', 'a3'), [G.DAYS[cool], G.DAYS[hot], G.DAYS[cool] - G.DAYS[hot]]);
  assert.deepStrictEqual(table('lightdark').map(r => r[1]), ['dark', 'shade', 'window', 'sun'].map(light => G.height({ light, water: 'enough' })));
  const drinks = leaves => G.drunk({ leaves, wind: 'still', place: 'sunny' }); for (const [leaves, mL] of table('thirsty')) assert.strictEqual(drinks(leaves), mL);
  const [few, mL, many] = said('thirsty', 'q3'); assert.strictEqual(drinks(few), mL); assert.strictEqual(drinks(many), said('thirsty', 'a3')[0]); assert.notStrictEqual(many, 16);   // the bench asks for 16 leaves, so the page must not tell
  const [pour, through] = said('soilwater', 'q2'); assert.strictEqual(G.through({ soil: 'clay', deep: 10, pour }), through); assert.deepStrictEqual(said('soilwater', 'a2'), [pour, through, G.KEEPS.clay]);
  assert.ok(G.LEFT.peel < 15 && Math.abs(G.LEFT.leaf - 50) < 5 && G.LEFT.bag === 100);
});

test('glow: the numbers are those of the bench', () => {
  const L = lab('glow');
  for (const [gap, cm] of table('bigshadow')) assert.strictEqual(L.shadow({ toy: 'bird', gap, wall: 100 }), cm);
  assert.strictEqual(L.shadow({ toy: 'bird', gap: 100, wall: 100 }), L.TOY.bird); assert.deepStrictEqual([said('bigshadow', 'q3'), said('bigshadow', 'a3')], [[10, 20], [25, 50]]);
  assert.ok(L.CLEAR.plastic >= 0.9 && L.CLEAR.paper <= 0.25 && L.CLEAR.card === 0);
  for (const [angle, n] of table('twomirrors')) assert.strictEqual(L.seen(angle), n);
  const [right, others] = said('twomirrors', 'k3t'); assert.strictEqual(L.seen(right) - 1, others); assert.strictEqual(L.seen(said('twomirrors', 'q1')[0]), said('twomirrors', 'a1')[0]);
  const shakes = long => L.shakes({ long, pull: 'tight', thick: 'thin' }); for (const [long, n] of table('string')) near(shakes(long), n, 1e-9); assert.strictEqual(shakes(15), said('string', 'a2')[0]);
  for (const [far, s] of table('thunder')) for (const air of ['cold', 'warm']) assert.strictEqual(Math.round(L.delay({ far, air })), s);
  const [s] = said('thunder', 'q1'); near(L.delay({ far: said('thunder', 'a1')[0], air: 'warm' }), s, 0.5);
  // The drawing of the shadows: each one is as many times taller than the bird as the wall is further from the lamp
  const svg = fs.readFileSync(reading.picture('bigshadow'), 'utf8'), rays = [...svg.matchAll(/<path d="M([\d.]+) ([\d.]+)L622 ([\d.]+)V([\d.]+)H\1Z"/g)].map(m => m.slice(1).map(Number));
  assert.strictEqual(rays.length, 2); for (const [x, top, up, floor] of rays) near((floor - up) / (floor - top), (622 - 104) / (x - 104), 0.03);
});

test('kitchen: the numbers and colours are those of the bench', () => {
  const K = lab('kitchen'), left = filter => K.cloudiness({ filter, mud: 2, cups: 2 });
  assert.ok(left('none') > left('cloth') && left('cloth') > left('cotton') && left('cotton') > left('sand') && left('sand') > left('paper'));
  assert.deepStrictEqual(['k1', 'k2', 'k3'].map(k => all.mud.en[k]), ['Cloth', 'Sand and stones', 'Filter paper']);
  const parts = said('mixture', 'q3'); assert.deepStrictEqual(said('mixture', 'a3'), [100, ...parts, 100]); assert.strictEqual(parts.reduce((a, b) => a + b), 100);
  const mA = thing => K.circuit({ thing, cells: 2, lamps: 1 }).mA, things = ['nail', 'foil', 'pencil', 'stick', 'ruler'];
  assert.deepStrictEqual(table('bulb').map(r => r[1]), things.map(t => Math.round(mA(t) / 10) * 10)); assert.deepStrictEqual(['c1', 'c2', 'c3', 'c4', 'c5'].map(k => all.bulb.en[k]), ['Iron nail', 'Kitchen foil', 'Pencil lead', 'Dry stick', 'Plastic ruler']);
  for (const t of ['ruler', 'stick', 'glass', 'rubber']) assert.ok(mA(t) < 0.001, t);
  // What each paper does in each liquid that the page speaks of, and that the drawing shows
  const turns = (paper, liquid) => K.paperNow(paper, K.pH(liquid), 3) > 0.5, kinds = { lemon: 'acid', curd: 'acid', tamarind: 'acid', sugar: 'neither', soap: 'base' };
  for (const liquid in kinds) { assert.strictEqual(K.kind(liquid), kinds[liquid]); assert.deepStrictEqual(['blue', 'red', 'turmeric'].map(p => turns(p, liquid)), { acid: [true, false, false], neither: [false, false, false], base: [false, true, true] }[kinds[liquid]], liquid); }
  assert.deepStrictEqual(['k1', 'k2', 'k3'].map(k => all.colours.en[k]), ['Lemon juice', 'Sugar water', 'Soap water']);
  const wet = [...fs.readFileSync(reading.picture('colours'), 'utf8').matchAll(/y="176" width="30" height="84" rx="0" fill="(#\w+)"/g)].map(m => m[1]), BLUE = '#3b67c8', YELLOW = '#f4c91f';
  assert.strictEqual(wet.length, 6); assert.deepStrictEqual(wet.map((c, i) => (i % 2 ? c !== YELLOW : c !== BLUE)), ['lemon', 'sugar', 'soap'].flatMap(l => [turns('blue', l), turns('turmeric', l)]));
});

test('ice: the thermometer stands still at the same times as on the bench', () => {
  const K = lab('kitchen'), rows = page('ice').table.slice(1).map(r => r.map(parseFloat)), [grams] = said('ice', 't2'), kinds = [];
  let pot = K.pot(grams), at = 0;
  for (const [minute, warm] of rows) { pot = K.warm(pot, K.FLAMES.medium, (minute - at) * 60, K.boilsAt(0)); at = minute; assert.strictEqual(Math.round(pot.T), warm, minute + ' min'); kinds.push(K.stage(pot, K.boilsAt(0))); }
  assert.deepStrictEqual(kinds, ['melting', 'melting', 'water', 'boiling', 'boiling']);
  assert.ok(all.ice.en.t2.includes('medium')); const [high, boils] = said('ice', 'q2'); near(K.boilsAt(high), boils, 0.5);
  for (const flame of ['low', 'high']) assert.strictEqual(Math.round(K.warm(pot, K.FLAMES[flame], 120, K.boilsAt(0)).T), 100);   // a bigger flame does not make boiling water hotter
});

test('sky: the numbers and drawings are those of the bench', () => {
  const S = lab('sky'), DELHI = S.PLACES.delhi[0], at = (month, hour) => S.sun(DELHI, S.overhead(S.season(month)), hour).height, [stick] = said('shadow', 't2');
  for (const [hour, cm] of table('shadow')) assert.strictEqual(Math.round(S.shadow(stick, at('mar', hour))), cm);
  for (const [hour] of table('shadow')) assert.ok(S.shadow(stick, at('dec', hour)) > S.shadow(stick, at('mar', hour)), 'longer in December');
  const light = (place, month) => S.daylight(S.PLACES[place][0], S.overhead(S.season(month))), places = ['tromso', 'delhi', 'nairobi', 'sydney'];
  assert.deepStrictEqual(table('earthlean').map(r => r.slice(1)), places.map(p => ['jun', 'dec'].map(m => Math.round(light(p, m))))); assert.deepStrictEqual(['c1', 'c2', 'c3', 'c4'].map(k => all.earthlean.en[k]), ['Tromsø', 'Delhi', 'Nairobi', 'Sydney']);
  const [, june, december] = table('earthlean')[1]; assert.deepStrictEqual(said('earthlean', 'a1'), [june - december, june, december, june - december]);
  // In one line, the shadow covers the whole Moon, and the near Moon covers the whole Sun. Both look about equally big from here
  for (const far of ['near', 'far']) { assert.strictEqual(S.eclipse({ moon: 'full', high: 0, far }).hidden, 1); const { disc, cover } = S.eclipse({ moon: 'new', high: 0, far }); near(cover / disc, 1, 0.07); }
  assert.strictEqual(S.eclipse({ moon: 'new', high: 0, far: 'near' }).hidden, 1);
  const noon = (place, month) => S.sun(S.PLACES[place][0], S.overhead(S.season(month)), 12).height, months = ['jun', 'dec'];
  assert.deepStrictEqual(table('season').map(r => r.slice(1)), months.map(m => ['delhi', 'sydney'].map(p => Math.round(noon(p, m))))); assert.deepStrictEqual(['c1', 'c2'].map(k => all.season.en[k]), ['21 June', '21 December']);
  assert.deepStrictEqual(said('season', 'a1'), [47, 85, 38, 47]); near(noon('delhi', 'jun') - noon('delhi', 'dec'), 47, 0.5); 
  const chennai = m => S.sun(13.1, S.overhead(S.season(m)), 12).height; assert.ok(/April and in August/.test(all.season.en.a3)); for (const m of ['feb', 'mar', 'jun', 'sep', 'oct', 'dec']) assert.ok(chennai(m) < Math.min(chennai('apr'), chennai('aug')), m);   // between the tropics, June is not the month of the highest Sun
  for (const [day, squares] of table('moon')) assert.strictEqual(Math.round(10 * S.lit(day)), squares); assert.strictEqual(S.phase(said('moon', 'a1')[0]), 'full');
  // The two beams in the drawing are equally wide, and the lit ground is as long as it is on the bench at those heights
  const drawn = [...fs.readFileSync(reading.picture('season'), 'utf8').matchAll(/<path d="M([\d.]+) 322H([\d.]+)" fill="none" stroke="#fff3a6"/g)].map(m => m[2] - m[1]);
  assert.strictEqual(drawn.length, 2); const beam = ['jun', 'dec'].map((m, i) => drawn[i] * Math.sin(noon('delhi', m) * Math.PI / 180)); near(beam[0], beam[1], 0.3);
  // The Moon on eight days: how much of the line across each one is lit
  const moons = [...fs.readFileSync(reading.picture('moon'), 'utf8').matchAll(/A40 40 0 0 ([01]) [\d.]+ [\d.]+A([\d.]+) 40 0 0 ([01])/g)].map(m => [+m[1], (40 + (m[3] === m[1] ? 1 : -1) * m[2]) / 80]);
  assert.strictEqual(moons.length, 7); [4, 7, 11, 15, 18, 22, 26].forEach((day, i) => { near(moons[i][1], S.lit(day), 0.01); assert.strictEqual(moons[i][0] === 1, S.grows(day), 'the right side is lit first in the north'); });
  // The shadows in the drawing are those of 8:00 and 12:00 in Delhi in March; the axis of the Earth leans to the Sun by 23.4 degrees
  const pole = [...fs.readFileSync(reading.picture('shadow'), 'utf8').matchAll(/<path d="M(\d+) 322H([\d.]+)"/g)].map(m => m[2] - m[1]);
  assert.strictEqual(pole.length, 2); [8, 12].forEach((hour, i) => near(pole[i] / 100, S.shadow(1, at('mar', hour)), 0.02));
  const [, x1, y1, x2, y2] = fs.readFileSync(reading.picture('earthlean'), 'utf8').match(/<path d="M([\d.]+) ([\d.]+)L([\d.]+) ([\d.]+)" fill="none" stroke="#f7e3b0" stroke-width="3.5"/).map(Number);
  assert.ok(x1 < x2 && y1 < y2); near(Math.atan((x2 - x1) / (y2 - y1)) * 180 / Math.PI, S.LEAN, 0.1);
});

test('measuring, graphs and chance: the numbers are those of the bench', () => {
  const M = lab('measure'), [start] = said('length', 'k1t'), [end] = said('length', 'k2t'); assert.deepStrictEqual(said('length', 'k3t'), [end, start, end - start, end - start]);
  assert.strictEqual(M.endsAt({ start, slanted: false }, 7), end); assert.ok(M.endsAt({ start: 0, slanted: true }, 7) < 7); const [a, b] = said('length', 'q1'); assert.deepStrictEqual(said('length', 'a1'), [b, a, b - a]);
  assert.deepStrictEqual(table('corner').map(r => r[1]), [3, 4, 5, 6, 8].map(M.corner)); assert.deepStrictEqual(['c1', 'c2', 'c3', 'c4', 'c5'].map(k => all.corner.en[k]), ['Triangle', 'Square', 'Five corners', 'Six corners', 'Eight corners']); assert.deepStrictEqual(said('corner', 'fig'), [3, 4, 6].map(M.corner));
  assert.strictEqual(M.mix(1, 1, 60), said('warm', 'k3t')[0]); assert.strictEqual(M.mix(1, 3, 60), said('warm', 'a2')[0]); assert.strictEqual(M.mix(1, 1, 60), said('warm', 'fig')[2]);
  for (const key of ['k1t', 'k2t', 'k3t']) { const [wide, long, n] = said('tiles', key); assert.strictEqual(M.longSide(wide, 12), long); assert.strictEqual(M.tiles({ wide, string: 12, layers: 1 }), n); }
  const best = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(wide => M.tiles({ wide, string: 20, layers: 1 })); assert.strictEqual(Math.max(...best), said('tiles', 'a3')[3]); assert.strictEqual(best.indexOf(25) + 1, said('tiles', 'a3')[0]);
  assert.strictEqual(M.BARE, said('line', 'q1')[0]); const [bare, five, sum] = said('line', 'a1'); assert.strictEqual(bare + five, sum);
  // A coin that is tossed 100 times: how likely are exactly 50 stars, and 40 to 60 of them?
  let p = 1 / 2 ** 100, range = 0, half; for (let k = 0; k <= 100; k++) { if (k >= 40 && k <= 60) range += p; if (k === 50) half = p; p = p * (100 - k) / (k + 1); }
  assert.ok(half < 0.1 && range > 0.95); assert.deepStrictEqual(said('luck', 'a1'), [40, 60]); assert.strictEqual(said('luck', 'q2')[0] * M.CHANCE.die, said('luck', 'a2')[0]);
});
