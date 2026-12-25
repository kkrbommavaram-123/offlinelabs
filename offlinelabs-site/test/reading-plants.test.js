// The numbers and results on the reading pages about plants: they follow from each other and agree with the labs.
const test = require('node:test');
const assert = require('node:assert');
const { said, text, column, near } = require('./said.js');
const lab = name => require(`../../${name}-lab/src/kernel.js`);
const pages = require('../src/read/pages.json'), row = (id, i) => pages.find(p => p.id === id).table[i].map(c => (c[0] === '=' ? text(id, c.slice(1)) : c));

test('what gets through the tubing', () => {
  const [hole] = said('membrane', 'p1'), sizes = [1, 2, 3].map(i => Number(row('membrane', i)[1].match(/[\d.]+/)[0]));
  sizes.forEach((s, i) => assert.strictEqual(row('membrane', i + 1)[2], s < hole ? 'Yes' : 'No'));
  const { sight } = lab('osmosis'), bag = (fill, test) => sight({ kind: 'pores', n: 1, fill, test });   // p2: the two colours
  assert.strictEqual(bag('starch', 'iodine'), 'black'); assert.strictEqual(bag('glucose', 'benedict'), 'red'); assert.match(text('membrane', 'p2'), /blue-black.*brick red/);
});

test('potato strips: the table comes from the lab', () => {
  const { change } = lab('osmosis'), sugar = column('crisp', 0), shown = sugar.map((c, i) => Number(row('crisp', i + 1)[1].replace('−', '-').replace('%', ''))), same = sugar[shown.indexOf(0)];
  shown.forEach((percent, i) => near(change({ c: sugar[i], iso: same }), percent, 0.5));
});

test('a twig without a ring of bark, and one without its wood', () => {
  const { sight } = lab('osmosis'), see = (twig, look) => sight({ kind: 'stem', n: 1, twig, look });
  assert.strictEqual(see('ring', 'leaves'), 'leaf.fresh'); assert.strictEqual(see('ring', 'bark'), 'bark.bulge'); assert.strictEqual(see('ring', 'section'), 'sec.red');   // q2, k3t, a1
  assert.deepStrictEqual([row('sap', 1)[1], row('sap', 1)[2], row('sap', 2)[1]], ['water and minerals', 'sugar', 'up']);
});

test('walls, bundles and pores are the ones on the slides', () => {
  const { reading } = lab('slides'), see = (type, look) => reading({ type, look, up: 'A' });
  for (const [k, type, word] of [['k1t', 'par', /thin all round/], ['k2t', 'col', /corners/], ['k3t', 'scl', /thick and hard all round/]]) { assert.strictEqual(see(type, 'walls'), { k1t: 'thin', k2t: 'corners', k3t: 'thick' }[k]); assert.match(text('tissues', k), word); }
  for (const [k, type, truth, word] of [['k1t', 'droot', 'star', /star/], ['k2t', 'dstem', 'ring', /one ring/], ['k3t', 'mstem', 'strewn', /all over/]]) { assert.strictEqual(see(type, 'whole'), truth); assert.match(text('rootstem', k), word); }
  assert.strictEqual(see('dleaf', 'pores'), 'moreB'); assert.match(text('leafinside', 'a1'), /^The lower side/);   // side A is up here
  assert.strictEqual(see('mleaf', 'layers'), 'onekind'); assert.strictEqual(see('mleaf', 'pores'), 'equal'); assert.match(text('leafinside', 'd1'), /no two layers.*both sides have pores/);
});

test('the starch test and the indicator', () => {
  const { sight } = lab('respire'), leaf = (light, air, part) => sight({ kind: 'leaf', n: 1, light, air, part });
  assert.deepStrictEqual([leaf('on', 'air', 'green'), leaf('off', 'air', 'green'), leaf('on', 'none', 'green'), leaf('on', 'air', 'white')].map(c => (c === 'black' ? 'Yes' : 'No')), [1, 2, 3, 4].map(i => row('needs', i)[1]));
  const tube = (d, what = 'plant') => sight({ kind: 'tube', n: 1, what, d, same: 20 }); assert.deepStrictEqual([tube(5), tube(20), tube(0)], [1, 2, 3].map(i => row('daynight', i)[1]));
  assert.deepStrictEqual(said('daynight', 'p1'), require('../../respire-lab/src/strings.json').en['go.tube'].match(/\d+/g).map(Number), 'the page and the lab wait equally long');
  assert.strictEqual(tube(0, 'snail'), 'yellow'); assert.match(text('daynight', 'a2'), /yellow/);
});

test('the equation is balanced', () => {
  const [, left, right] = text('needs', 'd2').match(/is (.*?) → (.*?)\.$/), atoms = side => { const n = {}; for (const part of side.replace(/[₀-₉]/g, d => '₀₁₂₃₄₅₆₇₈₉'.indexOf(d)).split(' + ')) { const [, times, formula] = part.match(/^(?:(\d+)\s)?(.*)$/); for (const [, element, many] of formula.matchAll(/([A-Z][a-z]?)(\d*)/g)) n[element] = (n[element] || 0) + (times || 1) * (many || 1); } return n; };
  assert.deepStrictEqual(atoms(left), atoms(right));
});
