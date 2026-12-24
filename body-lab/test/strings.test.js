// Every text the page can ask for exists, in every language. Run: node --test body-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const K = require('../src/kernel.js');
const { PRACTICALS: P } = require('../src/practicals.js');
const I18N = require('../../shared/i18n.js');
const src = f => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8');
const S = JSON.parse(src('strings.json')), EN = S.en, app = src('app.js'), rules = src('practicals.js');

const used = new Set([...src('shell.html').matchAll(/data-i18n(?:-label)?="([^"]+)"/g)].map(m => m[1]));
const add = (...k) => k.forEach(x => used.add(x)), list = (pre, a) => a.forEach(x => add(pre + x));
for (const [, k] of app.matchAll(/'((?:toast|fb|btn|hint|need|chk|did|col|help|ans|ask|why|o|tyWhy)(?:[A-Z]\w*|\.\w+(?:\.\w+)?))'/g)) add(k);
for (const [, k] of rules.matchAll(/'((?:help|slip)\.\w+)'/g)) add(k);
add('pick', 'noRows', 'appTitle', 'helpWith', 'pred'); used.delete('pred');
for (const [, k] of rules.matchAll(/'(slip\.\w+)'/g)) add(k);
const KINDS = Object.keys(P).map(id => P[id].kind);
['kind.', 'hint.', 'real.', 'go.'].forEach(x => list(x, KINDS)); add('flask', 'breaths', 'try', 'jar', 'when.n');
for (const [, k] of app.matchAll(/\['(\w+)', (?:E|K|\[)/g)) add('f.' + k); list('f.', ['jar', 'tube']); list('when.', ['rest', 'walk', 'run', '0']); list('what.', ['count', 'depth']); list('type.', [...K.JARS, ...K.KINDS]); list('push.', ['down', 'up']); list('part.', ['balloons', 'tube']); list('test.', K.TESTS); list('how.', ['calm', 'busy']); list('eye.', ['right', 'left']); list('place.', K.PLACES); list('spot.', K.SPOTS); list('leg.', ['loose', 'tense']);
list('read.', Object.keys(K.NEAR)); add('read.look'); const BENCHES = [{ kind: 'air' }, { kind: 'jar', part: 'tube' }, { kind: 'jar', part: 'balloons' }, { kind: 'skin' }, { kind: 'knee' }, ...K.TESTS.map(test => ({ kind: 'urine', test }))]; BENCHES.forEach(b => list('say.', K.says(b))); list('graph.', Object.keys(P).filter(id => P[id].graph));
list('why.', ['pulse.rest', 'pulse.fast', 'pulse.calm', 'breath.rest', 'breath.walk', 'breath.run', 'air.fresh', 'air.few', 'air.milky', 'jar.down', 'jar.up', 'jar.hole', 'jar.blocked', 'urine.sugar.no', 'urine.sugar.yes', 'urine.protein.clear', 'urine.protein.clears', 'urine.protein.cloud', 'urine.bile.no', 'urine.bile.yes', 'urine.urea.no', 'urine.urea.yes', 'ruler.calm', 'ruler.busy', 'eye', 'skin.one', 'skin.two', 'knee.kicks', 'knee.other', 'knee.tense']);
list('help.', ['count', 'depth', 'calm', 'busy']); ['help.', 'why.', 'ask.', 'how.', 'slip.'].forEach(x => used.delete(x));
for (const id in P) {
  ['p.', 'aim.', 'q.', 'cfg.', 'meas.', 'calc.', 'fact.'].forEach(x => add(x + id)); [0, 1, 2].forEach(i => add(`q.${id}.${i}`, `cfg.${id}.${i}`)); add(`cfg.${id}.no`);
  P[id].ask(P[id].make(Math.random)).forEach(([q, a]) => { const u = /^[PQRS]$/.test(q); add(`ask.${id}.${u ? 'u' : q}`); if (typeof a === 'string') add(id === 'skin' ? 'how.skin' : `how.${id}.${q}`); else { add(u ? 'slip.' + id : `slip.${id}.${q}`); a.filter(v => !/^[PQRS]$/.test(v)).forEach(v => add((u ? 'type.' : 'a.') + v)); } }); add(...require('../../shared/sheet.js').keys(id));
}
// The puzzles (d.) are checked in shared/test/discover.test.js
test('every text that the page asks for exists, and none is left over', () => { assert.deepStrictEqual([...used].filter(k => !(k in EN)), []); assert.deepStrictEqual(Object.keys(EN).filter(k => !k.startsWith('d.') && !used.has(k)), []); });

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
      if (code !== 'en' && wordless(here).length > 14) assert.notStrictEqual(here, EN[k], what + ' | still English');
    }
  }
});
test('things that must look different have different names in every language', () => {
  for (const code in S) {
    const t = S[code], unlike = keys => { const v = keys.map(k => t[k].toLowerCase()); v.forEach((x, i) => assert.strictEqual(v.indexOf(x), i, `${code}: ${keys[i]} and ${keys[v.indexOf(x)]} are both ${x}`)); };
    for (const pre of ['kind.', 'when.', 'what.', 'type.', 'push.', 'part.', 'test.', 'eye.', 'place.', 'spot.', 'leg.', 'say.', 'p.', 'a.', 'read.']) unlike(Object.keys(t).filter(k => k.startsWith(pre)));
    for (const id in P) { unlike([0, 1, 2].map(i => `q.${id}.${i}`)); unlike([0, 1, 2].map(i => `cfg.${id}.${i}`)); unlike(Object.keys(t).filter(k => k.startsWith(`ask.${id}.`))); }
  }
});
