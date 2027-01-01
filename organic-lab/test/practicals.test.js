// The eight practicals and their marking. Run: node --test organic-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js');
const { PRACTICALS: P } = E;
function seeded(a) { return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; }
const TUBES = Object.keys(P).filter(id => P[id].tube);
const begin = (id, h) => ({ id, h, rows: [], answers: Object.fromEntries(P[id].ask(h).map(([q, , truth]) => [q, String(truth)])) });
const note = (x, w, say) => x.rows.push(E.row(x.id, x.h, w, say === undefined ? E.truthOf(P[x.id].bench(x.h, w)) : say));
const all = (p, h) => p.fields(h).reduce((list, [name, values]) => list.flatMap(w => values.map(v => Object.assign({}, w, { [name]: v }))), [{}]);
const proved = x => Object.fromEntries(E.mark(x).map(m => [m.id, m.proved]));

test('hidden values are fair, and every right answer can be chosen', () => {
  for (const id in P) for (let i = 1; i < 500; i++) {
    const h = P[id].make(seeded(i * 7919)), v = E.letters(h).map(u => h[u]);
    assert.strictEqual(new Set(v).size, v.length, id);
    if (id === 'acid') assert.ok(v.includes('ethanoicAcid')); if (id === 'groups') assert.strictEqual(new Set(v.map(s => K.GROUP[s])).size, 3);
    if (id === 'nitro') { const g = v.map(s => K.GROUP[s]); assert.ok(g.includes('nitro') && (g.includes('amine') || g.includes('aldehyde'))); }
    if (id === 'dye') assert.ok(h.m >= 1.6 && h.m <= 2.4 && h.y >= 70 && h.y <= 88 && Math.abs(h.m * 10 - Math.round(h.m * 10)) < 1e-9);
    for (const [q, list, truth] of P[id].ask(h)) assert.ok(list ? list.includes(truth) : truth > 0, id + ' ' + q);
  }
});

test('everything that a bench can show can be written down, and the other way round', () => {
  for (const id in P) {
    const p = P[id], met = new Set();
    for (let i = 1; i < 200; i++) { const h = p.make(seeded(i * 104729)); for (const w of all(p, h)) { const b = p.bench(h, w); if (E.weighs(b)) continue; const t = K.truths(b); t.forEach(k => { assert.ok(k === 'none' || p.says.includes(k), id + ' ' + k); met.add(k); }); assert.ok(t.has(E.truthOf(b))); } }
    assert.deepStrictEqual(p.says.filter(k => !met.has(k)), [], id);
  }
});

test('a careful student proves everything, and without notes nothing is proved', () => {
  for (const id in P) for (let i = 1; i < 60; i++) {
    const h = P[id].make(seeded(i * 7919)), x = begin(id, h);
    assert.ok(Object.values(proved(x)).every(v => !v), id);
    all(P[id], h).forEach(w => note(x, w));
    const marks = E.mark(x); marks.forEach(m => assert.ok(m.right && m.proved && !m.help, `${id} ${JSON.stringify(h)} ${m.id}`));
    assert.strictEqual(E.grade(x, marks), 'all'); assert.deepStrictEqual(E.slips(x), []);
  }
});

test('the advice always ends in proof', () => {
  for (let i = 1; i < 80; i++) for (const id of TUBES) {
    const h = P[id].make(seeded(i * 7919)), x = begin(id, h); let n = 0;
    for (let m; (m = E.mark(x).find(q => !q.proved)); n++) { assert.ok(m.help && n < 12, id + ' ' + JSON.stringify(h)); note(x, { sample: m.help.u, test: m.help.test }); }
  }
  for (const need of [10, 20, 30]) {
    const x = begin('soap', { need }), at = (w, min, look) => note(x, { with: w, min, look }), help = Object.fromEntries(E.mark(x).map(m => [m.id, m.help]));
    at('water', help.alkali.n, 'drop'); at('naoh', help.alkali.n, 'drop'); assert.deepStrictEqual(proved(x), { alkali: true, time: false, salt: false });
    at('naoh', help.time.a, 'drop'); assert.deepStrictEqual(proved(x), { alkali: true, time: true, salt: false }); at('naoh', help.salt.n, 'salt'); at('naoh', help.salt.n, 'shake'); assert.deepStrictEqual(proved(x), { alkali: true, time: true, salt: true });
  }
  const x = begin('dye', { m: 2, y: 80 }); K.TEMPS.forEach(temp => note(x, { temp, naph: 'naoh', look: 'see' })); assert.deepStrictEqual(proved(x), { temp: true, naph: false, yield: false });
  note(x, { temp: 15, naph: 'water', look: 'see' }); note(x, { temp: 3, naph: 'naoh', look: 'dry' }); assert.deepStrictEqual(proved(x), { temp: true, naph: true, yield: true });
});

test('a wrong note proves nothing', () => {
  const x = begin('family', { A: 'hexane', B: 'hexene', C: 'ethanol', D: 'ethanoicAcid' });
  note(x, { sample: 'A', test: 'br' }, 'fade.orange'); assert.ok(!x.rows[0].ok); assert.strictEqual(x.rows[0].truth, 'top.orange'); assert.ok(!proved(x).A); assert.deepStrictEqual(E.slips(x), ['slip.layer']);
});

test('what can go either way proves nothing, and both notes are right', () => {
  const h = { P: 'ethanal', Q: 'ethanol', R: 'aniline' };
  for (const say of ['none', 'fade.orange']) { const x = begin('groups', h); note(x, { sample: 'P', test: 'br' }, say); assert.ok(x.rows[0].ok); assert.ok(!proved(x).P); }
  // Cold permanganate alone does not show an alkene
  const y = begin('groups', { P: 'cyclohexene', Q: 'ethanol', R: 'aniline' }); note(y, { sample: 'P', test: 'baeyer' }); assert.ok(!proved(y).P); note(y, { sample: 'P', test: 'br' }, 'fade.orange'); assert.ok(!proved(y).P);
});

test('different ways to the same answer all count', () => {
  const h = { A: 'hexane', B: 'hexene', C: 'ethanol', D: 'ethanoicAcid' };
  const ways = [[['B', 'br'], ['D', 'bicarb'], ['C', 'mix']], [['A', 'burn'], ['A', 'br'], ['B', 'br'], ['C', 'burn']], [['A', 'mix'], ['B', 'mix'], ['B', 'mno4'], ['C', 'mno4']]];
  for (const way of ways) { const x = begin('family', h); way.forEach(([sample, t]) => note(x, { sample, test: t })); assert.ok(Object.values(proved(x)).every(Boolean), JSON.stringify(way) + JSON.stringify(proved(x))); }
  // An aldehyde by its mirror alone; a ketone needs the orange solid and no mirror
  const g = begin('groups', { P: 'benzaldehyde', Q: 'propanone', R: 'phenol' }); note(g, { sample: 'P', test: 'tollens' }); note(g, { sample: 'Q', test: 'dnp' }); assert.deepStrictEqual(proved(g), { P: true, Q: false, R: false });
  note(g, { sample: 'Q', test: 'tollens' }); note(g, { sample: 'R', test: 'ferric' }); assert.deepStrictEqual(proved(g), { P: true, Q: true, R: true });
});

test('the nitro group: after tin or zinc the same test without the metal is needed too', () => {
  const x = begin('nitro', { P: 'nitrobenzene', Q: 'toluidine', R: 'benzaldehyde' }), at = (sample, t, say) => note(x, { sample, test: t }, say);
  at('P', 'tin'); at('Q', 'tin'); at('R', 'zinc'); assert.deepStrictEqual(proved(x), { P: false, Q: false, R: false });
  at('P', 'azo'); at('Q', 'azo'); at('R', 'tollens'); assert.deepStrictEqual(proved(x), { P: true, Q: true, R: true });
  // Iron(II) hydroxide needs no second test, and zinc with Tollens' reagent alone works like tin with the dye
  const y = begin('nitro', { P: 'nitroester', Q: 'nitrobenzene', R: 'aniline' }); note(y, { sample: 'P', test: 'ferrous' }); assert.ok(proved(y).P);
  for (const say of ['mirror', 'solid.dark']) { const z = begin('nitro', y.h); note(z, { sample: 'Q', test: 'zinc' }, say); assert.ok(z.rows[0].ok && !proved(z).Q); note(z, { sample: 'Q', test: 'tollens' }); assert.ok(proved(z).Q); }
  // None of the groups: no dye after tin and no silver after zinc
  const n = begin('nitro', { P: 'naphthalene', Q: 'nitrobenzene', R: 'aniline' }); note(n, { sample: 'P', test: 'tin' }); assert.ok(!proved(n).P); note(n, { sample: 'P', test: 'zinc' }); assert.ok(proved(n).P);
  // Each mix-up gets its own advice
  x.answers = { P: 'amine', Q: 'nitro', R: 'aldehyde' }; assert.deepStrictEqual(E.slips(x), ['slip.tin']); x.answers = { P: 'aldehyde', Q: 'amine', R: 'nitro' }; assert.deepStrictEqual(E.slips(x), ['slip.zinc']);
});

test('the elements are proved one by one, not by knowing the list of compounds', () => {
  const x = begin('elements', { P: 'chloroacetanilide', Q: 'thiourea' });
  note(x, { sample: 'P', test: 'silver' }); assert.ok(proved(x).Px && !proved(x).Pn && !proved(x).Ps); note(x, { sample: 'P', test: 'iron' }); assert.ok(proved(x).Pn && !proved(x).Ps); note(x, { sample: 'P', test: 'prusside' }); assert.ok(proved(x).Ps);
  // A yellow solid can be bromide or iodide, until ammonia is added
  const y = begin('elements', { P: 'bromoacetanilide', Q: 'iodoform' }); note(y, { sample: 'P', test: 'silver' }, 'solid.yellow'); assert.ok(y.rows[0].ok && !proved(y).Px); note(y, { sample: 'P', test: 'ammonia' }); assert.ok(proved(y).Px);
});

test('soap: a longer run with water that leaves oil proves as much, and a thick lather shows that no oil is left', () => {
  const x = begin('soap', { need: 20 }), at = (w, min, look) => note(x, { with: w, min, look });
  at('naoh', 20, 'drop'); at('water', 10, 'drop'); assert.ok(!proved(x).alkali); at('water', 30, 'drop'); assert.ok(proved(x).alkali);
  const y = begin('soap', { need: 20 }); note(y, { with: 'naoh', min: 10, look: 'shake' }); assert.ok(!proved(y).time); note(y, { with: 'naoh', min: 20, look: 'shake' }); assert.ok(proved(y).time);
});

test('hexane burns with little smoke, and the smoke tells it from hexene', () => {
  const x = begin('family', { A: 'hexane', B: 'hexene', C: 'ethanol', D: 'ethanoicAcid' }); note(x, { sample: 'A', test: 'burn' }, 'flame.yellow'); note(x, { sample: 'B', test: 'burn' }, 'flame.little'); assert.deepStrictEqual(x.rows.map(r => r.ok), [true, false]);
  const y = begin('family', x.h); note(y, { sample: 'A', test: 'burn' }, 'flame.little'); assert.ok(proved(y).A); note(y, { sample: 'B', test: 'burn' }, 'flame.yellow'); assert.ok(proved(y).B);
});

test('the yield: moles of aniline that are rounded to two digits still count', () => {
  for (let i = 1; i < 500; i++) { const h = P.dye.make(seeded(i * 7919)), x = begin('dye', h), n = Number((h.m / 93).toFixed(3)); x.answers.yield = (K.dry({ m: h.m, y: h.y, temp: 3, naph: 'naoh' }) / (n * 248) * 100).toFixed(0); assert.ok(E.mark(x).find(m => m.id === 'yield').right, JSON.stringify(h)); }
});

test('the yield: a close answer counts, and each slip gets its own advice', () => {
  const h = { m: 2, y: 80 }, x = begin('dye', h), of = v => { x.answers.yield = v; return E.mark(x).find(m => m.id === 'yield').right; };
  for (const v of ['80', '80.1', '81.4', '78.6', '80 %', '80,0', ' 80']) assert.ok(of(v), v); for (const v of ['76', '84', '0.8', '', 'eighty', '-80']) assert.ok(!of(v), v);
  const dry = K.dry({ m: 2, y: 80, temp: 3, naph: 'naoh' }), slip = v => { of(String(v)); return E.slips(x); };
  assert.deepStrictEqual(slip(108), ['slip.damp']); assert.deepStrictEqual(slip((dry / 2 * 100).toFixed(0)), ['slip.mole']); assert.deepStrictEqual(slip((2 / dry * 100).toFixed(0)), ['slip.mole']); assert.deepStrictEqual(slip(125), ['slip.turned']); assert.deepStrictEqual(slip(0.8), ['slip.hundred']); assert.deepStrictEqual(slip(150), ['slip.over']);
});

test('a slip never speaks to a student whose answer is right, and never twice for the same yield', () => {
  for (let i = 1; i < 200; i++) { const h = P.dye.make(seeded(i * 7919)), x = begin('dye', h); for (let v = Math.ceil(K.percent(h) - 1.4); v < K.percent(h) + 1.4; v++) { x.answers.yield = String(v); assert.deepStrictEqual(E.slips(x), []); } for (let v = 1; v < 400; v += 3) { x.answers.yield = String(v); assert.ok(E.slips(x).length < 2); } }
});

test('the balance is read to a hundredth of a gram', () => {
  const x = begin('dye', { m: 2, y: 80 }), w = { temp: 3, naph: 'naoh', look: 'dry' }, g = K.weigh(P.dye.bench(x.h, w));
  note(x, w, g); note(x, w, g + 0.01); note(x, w, g + 0.1); assert.deepStrictEqual(x.rows.map(r => r.ok), [true, true, false]); assert.strictEqual(x.rows[2].truth, g);
});

test('a wrong name is told which row rules it out, and only when that row really does', () => {
  let told = 0, silent = 0;
  for (let i = 1; i < 40; i++) for (const id of TUBES) {
    const h = P[id].make(seeded(i * 7919)), x = begin(id, h); all(P[id], h).forEach(w => note(x, w)); note(x, x.rows[0].w, 'wrong');
    for (const [q, list, truth] of P[id].ask(h)) for (const got of list.filter(v => v !== truth)) {
      const y = Object.assign({}, x, { answers: Object.assign({}, x.answers, { [q]: got }) }), m = E.mark(y).find(k => k.id === q), no = E.against(y, m); if (!no) { silent++; continue; } told++;
      const r = x.rows[no.row], could = id === 'elements' ? [Object.assign({}, K.ELEMENTS[h[q[0]]], { [q[1]]: q[1] === 'x' ? got : got === 'yes' })].map(e => K.extract(e, r.w.test)) : K.KINDS[P[id].kind].samples.filter(s => P[id].of(s) === got).map(s => K.see(s, r.w.test));
      assert.ok(r.ok && r.w.sample === q[0], id); could.forEach(c => assert.ok(!c.includes(r.say) && c[0] === no.say, `${id} ${got} ${r.w.test}`));
    }
    E.mark(x).forEach(m => assert.strictEqual(E.against(x, m), null));   // a right answer has nothing against it
  }
  assert.strictEqual(silent, 0, `${silent} of ${told + silent} wrong names without a row, although every test was done`);
  // One example that can be checked by hand: ethanol does not fizz with baking soda, ethanoic acid does
  const y = begin('acid', { A: 'ethanol', B: 'ethanoicAcid', C: 'water', D: 'oil' }); note(y, { sample: 'B', test: 'bicarb' }); note(y, { sample: 'A', test: 'bicarb' }); y.answers.A = 'ethanoicAcid';
  assert.deepStrictEqual(E.against(y, E.mark(y)[0]), { row: 1, say: 'fizz' });
  const none = begin('acid', { A: 'ethanol', B: 'ethanoicAcid', C: 'water', D: 'oil' }); none.answers.A = 'water'; assert.strictEqual(E.against(none, E.mark(none)[0]), null);
});

test('soap and dye: every wrong choice gets its reason', () => {
  const why = (id, h, q, got) => { const x = begin(id, h); x.answers[q] = got; return E.slips(x); };
  assert.deepStrictEqual(why('soap', { need: 20 }, 'alkali', 'yes'), ['why.oil']);
  assert.deepStrictEqual(why('dye', { m: 2, y: 80 }, 'temp', '30'), ['why.warm']); assert.deepStrictEqual(why('dye', { m: 2, y: 80 }, 'temp', '15'), ['why.cool']); assert.deepStrictEqual(why('dye', { m: 2, y: 80 }, 'naph', 'water'), ['why.naph']);
});
