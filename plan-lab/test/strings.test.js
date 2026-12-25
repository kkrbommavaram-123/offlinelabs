// Every text the page can ask for exists, in every language. Run: node --test plan-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const K = require('../src/kernel.js');
const E = require('../src/practicals.js'), P = E.PRACTICALS;
const I18N = require('../../shared/i18n.js');
const src = f => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8');
const S = JSON.parse(src('strings.json')), EN = S.en, app = src('app.js'), rules = src('practicals.js');

const used = new Set([...src('shell.html').matchAll(/data-i18n(?:-label)?="([^"]+)"/g)].map(m => m[1]));
const add = (...k) => k.forEach(x => used.add(x)), list = (pre, a) => a.forEach(x => add(pre + x));
for (const [, k] of app.matchAll(/'((?:toast|fb|btn|hint|need|chk|col|plan)[A-Z]\w*)'/g)) if (k in EN || !/^planner$/.test(k)) add(k);
add('no.solub.chill', 'pick', 'noRows', 'stuck', 'helper', 'f.steps', 'meas.fair', 'meas.steps', 'meas.more', 'graph.water', 'calc.cool.fall', 'calc.cool.five', 'run.no', 'run.day', 'run.none', 'run.pinch', 'run.hand');
list('read.', ['watch', 'thermo', 'volt', 'amp', 'from', 'to', 'low', 'high', 'balance', 'beaker', 'crystals']); list('see.', ['black', 'clear', 'blue', 'specks', 'white']); list('run.', ['added', 'left', 'dish', 'beaker', 'crystals', 'mass']);
for (const id of K.IDS) {
  ['p.', 'subject.', 'aim.', 'q.', 'tip.'].forEach(x => add(x + id)); if (id !== 'cool') add('calc.' + id); if (P[id].graph) add('graph.' + id); [0, 1, 2].forEach(i => add(`q.${id}.${i}`)); add(...require('../../shared/sheet.js').keys(id));
  for (const [q, a] of P[id].ask) { add(`ask.${id}.${q}`, `slip.${id}.${q}`); if (typeof a !== 'string') a.forEach(v => add(`a.${id}.${q}.${v}`)); }
  const h = P[id].make(Math.random); for (const plan of [K.sound(id), ...(id === 'cool' ? [{ ...K.sound(id), how: 'five' }] : id === 'solub' ? [{ steps: ['water', 'warm', 'lot', 'filter', 'dish'] }] : [])]) {
    const c = K.carry(id, h, plan), rows = c.runs.map(r => E.row(id, h, plan, r.key, r.read)); E.mistakes(id, h, plan, rows).forEach(([, k]) => add(`slip.${id}.${k}`));
    E.points(id, h, plan).forEach(([k]) => add(['table', 'end', 'stir', 'keep', 'times'].includes(k) ? 'mark.' + k : `mark.${id}.${k}`));
  }
  if (!K.isFair(id)) { list(`o.${id}.`, K.DECK[id]); for (const [, k] of src('kernel.js').matchAll(/&& '(\w+)'/g)) if (`no.${id}.${k}` in EN) add(`no.${id}.${k}`); continue; }
  const { fields, keep } = K.FAIR[id]; add(...(keep ? ['f.keep'] : []));
  for (const [f, [all, good]] of Object.entries(fields)) { add(['times', 'table', 'end'].includes(f) ? 'f.' + f : `f.${id}.${f}`); list(f === 'times' ? 'o.times.' : `o.${id}.${f}.`, all); all.slice(good).forEach(v => add(E.faultKey(id, `${f}.${v}`))); }
  if (keep) keep.flat().forEach(k => add(`o.${id}.keep.${k}`, `no.${id}.keep.${k}`));
}
for (const { practicals } of [require('../../shared/unknowns.js').LABS.plan]) for (const p of Object.values(practicals)) for (const s of p.set) { add(s.label); if (s.text) list(s.text, s.list); }
// The puzzles (d.) are checked in shared/test/discover.test.js
test('every text that the page asks for exists, and none is left over', () => { assert.deepStrictEqual([...used].filter(k => !(k in EN)), []); assert.deepStrictEqual(Object.keys(EN).filter(k => !k.startsWith('d.') && !used.has(k)), []); });
test('every fault that any order of steps can bring up has its text', () => {
  let a = 3; const rnd = () => (a = (a * 16807) % 2147483647) / 2147483647, h = { salt: 'nitrate', t: 60, y: 70, s: 0.1 };
  for (const id of ['solub', 'make']) for (let i = 0; i < 6000; i++) { const c = K.carry(id, h, { steps: K.DECK[id].slice().sort(() => rnd() - 0.5).slice(0, 1 + Math.floor(rnd() * 9)) }); for (const f of [...c.faults, ...(c.stuck ? [c.stuck] : [])]) assert.ok(E.faultKey(id, f) in EN, f); }
});

const holes = s => [...new Set(s.match(/\{\w+\}/g))].sort().join(), digits = s => (s.match(/\d+/g) || []).sort().join(' '), wordless = s => s.replace(/\{\w+\}|[\s\d.,:;?!()+→|–-]/g, '');
test('every language is complete and matches English', () => {
  assert.deepStrictEqual(Object.keys(S).sort(), I18N.LANGS.map(l => l.code).sort());
  for (const code in S) {
    assert.deepStrictEqual(Object.keys(S[code]), Object.keys(EN), code + ' keys');
    for (const k in EN) {
      const here = S[code][k], what = `${code}.${k}: ${here}`;
      assert.ok(here.trim() && !/\s{2}|^\s|\s$|</.test(here), what);
      assert.strictEqual(holes(here), holes(EN[k]), what + ' | placeholders'); assert.strictEqual(digits(here), digits(EN[k]), what + ' | numbers');
      assert.strictEqual(here.split('|').length, EN[k].split('|').length, what + ' | parts'); assert.strictEqual((here.match(/→/g) || []).length, (EN[k].match(/→/g) || []).length, what);
      if (code !== 'en' && !/[→⇌]/.test(here) && wordless(here).length > 14) assert.notStrictEqual(here, EN[k], what + ' | still English');
    }
  }
});
test('choices of one question have different names in every language', () => {
  for (const code in S) {
    const t = S[code], unlike = keys => { const v = keys.map(k => t[k].toLowerCase()); assert.strictEqual(new Set(v).size, v.length, code + ' ' + keys + ' ' + v); };
    for (const id of K.IDS) {
      unlike([0, 1, 2].map(i => `q.${id}.${i}`)); for (const [q, a] of P[id].ask) if (typeof a !== 'string') unlike(a.map(v => `a.${id}.${q}.${v}`)); if (!K.isFair(id)) { unlike(K.DECK[id].map(k => `o.${id}.${k}`)); continue; }
      for (const [f, [all]] of Object.entries(K.FAIR[id].fields)) unlike(all.map(v => (f === 'times' ? 'o.times.' + v : `o.${id}.${f}.${v}`))); if (K.FAIR[id].keep) unlike(K.FAIR[id].keep.flat().map(k => `o.${id}.keep.${k}`));
    }
    unlike(K.IDS.map(id => 'p.' + id)); unlike(['black', 'clear', 'blue', 'specks', 'white'].map(k => 'see.' + k)); unlike(['chloride', 'ammonium', 'nitrate'].map(k => 'salt.' + k));
  }
});
