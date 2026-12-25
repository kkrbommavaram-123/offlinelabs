// Checks test codes, results files and the words of test mode, without a browser.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const C = require('../testcode.js');
const { LABS, forLab } = require('../unknowns.js');
const { LANGS } = require('../i18n.js');
const root = path.join(__dirname, '../..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
const all = Object.entries(LABS).flatMap(([lab, { practicals }]) => Object.entries(practicals).map(([id, p]) => ({ lab, id, p })));
const holes = s => (s.match(/\{\w+\}/g) || []).sort().join();

test('every practical has its own number and its values fit in a code', () => {
  assert.strictEqual(new Set(all.map(x => x.p.n)).size, all.length);
  for (const { lab, id, p } of all) {
    assert.ok(Number.isInteger(p.n) && p.n > 0 && p.n < C.MANY, lab + ' ' + id);
    assert.ok(p.set.reduce((n, f) => n * C.count(f), 1) <= C.MOST, `${lab} ${id}: too many values`);
    for (const f of p.set) if (!f.list) assert.ok(Math.abs(C.valueAt(f, C.count(f) - 1) - f.to) < 1e-9, `${lab} ${id}: the steps do not end at ${f.to}`);
  }
});

test('codes that teachers have written down keep their meaning', () => {
  // One code for each live practical. If this fails, do not change the test: give the practical a new number instead.
  const known = JSON.parse(read('shared/test/codes.json'));
  for (const { lab, id, p } of all) {
    const k = known[lab + ' ' + id];
    assert.ok(k, `${lab} ${id} is not in codes.json`);
    assert.strictEqual(C.encode(p, p.set.map(f => C.count(f) - 1), 7), k.code, `${lab} ${id}`);
    assert.strictEqual(C.hash(JSON.stringify(p.set.map(f => Array.from({ length: C.count(f) }, (_, i) => C.valueAt(f, i))))), k.values, `${lab} ${id}: the values changed`);
  }
});

test('a code comes back as it was made, however it is typed', () => {
  for (const { p } of all) for (let i = 0; i < 40; i++) {
    const picks = p.set.map(f => Math.floor(Math.random() * C.count(f))), rest = i * 26, code = C.encode(p, picks, rest);
    assert.match(code, /^[2-9A-HJ-NP-Z]{8}$/);
    const d = C.decode(' ' + C.pretty(code).toLowerCase().replace('-', ' – ').replace(/l/g, '1'));
    assert.strictEqual(d.n, p.n); assert.deepStrictEqual(d.picks(p.set), picks);
  }
});

test('numbers from 128 on have codes of their own', () => {
  const set = [{ at: 'x', list: [1, 2, 3, 4, 5] }], seen = new Set();
  for (let n = 1; n < C.MANY; n++) for (let rest = 0; rest < 1024; rest += 5) {
    const code = C.encode({ n, set }, [rest % 5], rest), d = C.decode(code);
    assert.strictEqual(d.n, n); assert.deepStrictEqual(d.picks(set), [rest % 5]); assert.ok(!seen.has(code)); seen.add(code);
  }
});

test('the way to make a code stays the same on every page, also where no practical is yet', () => {
  const set = [{ at: 'x', list: [1, 2, 3, 4, 5] }], code = n => C.encode({ n, set }, [2], 7);
  assert.deepStrictEqual([1, 127, 128, 255, 256, 383, 384, 511].map(code), ['YUCVXNQV', 'G96VTZKZ', 'FEJYCTYY', 'QK6UJJYP', 'ULT57JVW', '9RBAUKPH', 'BB6UJJYP', 'NRP9PQTK']);
});

test('one wrong letter or two swapped letters are noticed', () => {
  let missed = 0, opened = 0, tried = 0;
  for (const { lab, p } of all) {
    const code = C.encode(p, p.set.map(() => 0), 500), own = Object.values(LABS[lab].practicals);
    const type = wrong => {
      const d = C.decode(wrong), q = d && own.find(x => x.n === d.n); tried++;
      if (d) missed++;
      if (q && d.picks(q.set)) opened++;
    };
    for (let i = 0; i < 8; i++) for (const c of C.LETTERS) if (c !== code[i]) type(code.slice(0, i) + c + code.slice(i + 1));
    for (let i = 0; i < 7; i++) if (code[i] !== code[i + 1]) type(code.slice(0, i) + code[i + 1] + code[i] + code.slice(i + 2));
  }
  // A mistake that opens a wrong experiment in the student's lab is the one that does harm. More pages do not make it more likely.
  assert.ok(opened / tried < 0.0006, `${opened} of ${tried} mistakes opened an experiment`);
  // The others that pass are told "this code belongs to another lab". One in 1024 for each page.
  assert.ok(missed / tried < 1.2 * C.MANY / 128 / 1024, `${missed} of ${tried} mistakes passed`);
  for (const bad of ['', 'ABC', 'ABCDEFGHJ', 'O0O0O0O0', null]) assert.strictEqual(C.decode(bad), null);
});

test('the same code gives the same experiment, and another code another one', () => {
  const P = require('../../pendulum-lab/src/practicals.js').PRACTICALS, U = forLab('pendulum'), make = (id, rnd) => P[id].make(rnd);
  const a = C.encode(U.planet, [3], 1), b = C.encode(U.planet, [3], 2);
  assert.deepStrictEqual(C.open(a, U, make), C.open(a, U, make));
  assert.strictEqual(C.open(a, U, make).h.world, 'jupiter');
  assert.notDeepStrictEqual(C.open(a, U, make).h, C.open(b, U, make).h);
  assert.strictEqual(C.open(a, forLab('sound'), make), 'tst.other');
  const O = require('../../circuit-lab/src/practicals.js').PRACTICALS, V = forLab('circuits'), h = C.open(C.encode(V.ohm, [80], 9), V, (id, rnd) => O[id].make(rnd)).h;
  assert.deepStrictEqual(h, { X: 8, label: 8 });   // the rounded value on the part follows the teacher's value
});

test('everything that hangs on the teacher’s value follows it', () => {
  const G = require('../../plants-lab/src/practicals.js').PRACTICALS, K = require('../../plants-lab/src/kernel.js'), U = forLab('plants');
  const T = require('../../testtube-lab/src/practicals.js'), S = require('../../testtube-lab/src/kernel.js'), V = forLab('testtube');
  const picks = p => { const used = []; return p.set.map(f => { let v; do v = Math.floor(Math.random() * C.count(f)); while (p.set.length > 2 && used.includes(v)); used.push(v); return v; }); };
  for (let i = 0; i < 600; i++) for (const id of ['light', 'shoot', 'leaf']) {
    const h = C.open(C.encode(U[id], picks(U[id]), i), U, (p, rnd) => G[p].make(rnd)).h, own = JSON.stringify(h);
    G[id].settle(h);
    if (id === 'light') assert.ok(h.k > 1.199 && h.k < 1.801 && h.bend > 4.999 && h.bend < 8.001 && Math.abs(h.k * h.bend - h.cap) < 1e-9, own);
    if (id === 'shoot') { const [a, b] = { still: [8, 12], wind: [15, 20], humid: [3, 4.5] }[h.air]; assert.ok(h.loss >= a && h.loss <= b, own); }
    if (id === 'leaf') assert.ok(Math.abs(h.rf - K.RF[h.spot]) < 0.0201, own);
    for (const a of G[id].answers(h)) assert.ok(a.value > 0, own);
  }
  for (let i = 0; i < 600; i++) for (const id in V) {
    const h = C.open(C.encode(V[id], picks(V[id]), i), V, (p, rnd) => { const o = T.PRACTICALS[p].make(rnd); Object.values(o).forEach(x => { x.j = rnd(); }); return o; }).h;
    T.settle(id, h);
    const salts = Object.values(h).map(x => x.salt);
    assert.strictEqual(new Set(salts).size, salts.length);
    for (const x of Object.values(h)) {
      const [c, a] = x.salt.split('-');
      assert.ok(id === 'gas' ? c === 'gas' && S.GASES.includes(a) : id === 'food' ? c === 'food' && S.FOODS[a] : S.SALTS.includes(x.salt) && (id === 'salt' || !S.INSOLUBLE.includes(x.salt)), id + ' ' + x.salt);
      if (x.of) assert.ok([c, a].includes(x.of), id + ' ' + x.salt);
    }
  }
  // Without a teacher's value the salt stays as the practical made it.
  const plain = { A: { salt: 'Al-SO4', j: 0.4 } }; T.settle('positive', plain); assert.strictEqual(plain.A.salt, 'Al-SO4');
});

test('a results file comes back exactly, also from a chat, and damage is noticed', () => {
  const one = { code: 'ABCDEFGH', name: 'ஆஷா 😀', n: [1.5, null, 'x.y'] }, two = Object.assign({}, one, { name: 'B' }), s = C.seal(one);
  assert.deepStrictEqual(C.unseal(`12/22/26, 9:14 - Asha: hello.\n${s.replace(/(.{60})/g, '$1\n')}\n12/22/26, 9:15 - B: ${C.seal(two)} done. bye.`), [one, two]);
  assert.ok(!s.includes(Buffer.from('ABCDEFGH","name').toString('base64').slice(2, 12)), 'readable at a glance');
  for (const bad of [s.slice(0, -2), s.slice(0, 40), s.replace('ABCDEFGH', 'ABCDEFGJ'), s.slice(0, 30) + (s[30] === 'A' ? 'B' : 'A') + s.slice(31)]) assert.deepStrictEqual(C.unseal(bad), [null], bad);
  assert.deepStrictEqual(C.unseal('nothing here'), []);
});

test('the words are in every language, all used, and none forgotten', () => {
  const codes = LANGS.map(l => l.code).sort();
  for (const [file, src, prefix] of [['shared/testmode.json', read('shared/testmode.js') + read('shared/testcode.js'), 'tst'], ['teacher-page/src/strings.json', read('teacher-page/src/app.js') + read('teacher-page/src/shell.html'), 'tch']]) {
    const S = JSON.parse(read(file)), keys = Object.keys(S.en), used = new Set(src.match(new RegExp(`\\b${prefix}\\.\\w+(?=['"])`, 'g')));
    assert.deepStrictEqual(Object.keys(S).sort(), codes, file);
    assert.deepStrictEqual(keys.filter(k => k !== 'appTitle').sort(), [...used].sort(), file);
    for (const c of codes) {
      assert.deepStrictEqual(Object.keys(S[c]), keys, file + ' ' + c);
      for (const k of keys) {
        assert.ok(S[c][k].trim() && !S[c][k].includes('\n'), `${c} ${k}`); assert.strictEqual(holes(S[c][k]), holes(S.en[k]), `${c} ${k} placeholders`);
        if (c !== 'en' && S.en[k].length > 14) assert.notStrictEqual(S[c][k], S.en[k], `${c} ${k} is still English`);
      }
    }
  }
});
