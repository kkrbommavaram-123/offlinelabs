// Every picture can be drawn, from the first moment of the closer look to the last. A browser stops at a circle with a radius
// below zero, and then the bench stands still for good. Run: node --test dna-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
let log = [];   // everything that was drawn
const refuse = (name, args, below) => { log.push(name + '(' + args.map(a => (a instanceof Path2D ? 'path' : String(a))) + ')'); args.forEach(a => assert.ok(typeof a !== 'number' || Number.isFinite(a), `${name}(${args})`)); (below || []).forEach(i => assert.ok(args[i] >= 0, `${name}(${args})`)); };
global.Path2D = class {
  constructor(d) { if (typeof d === 'string') log.push(d); if (typeof d === 'string') assert.ok(!/NaN|undefined/.test(d), 'path ' + d); }
  arc(...a) { refuse('arc', a, [2]); } ellipse(...a) { refuse('ellipse', a, [2, 3]); }
  moveTo(...a) { refuse('moveTo', a); } lineTo(...a) { refuse('lineTo', a); } rect(...a) { refuse('rect', a); } addPath() {} closePath() {}
  quadraticCurveTo(...a) { refuse('quadraticCurveTo', a); } bezierCurveTo(...a) { refuse('bezierCurveTo', a); }
};
const D = require('../src/draw.js');

// A canvas that draws nothing, but refuses what a browser refuses
function canvas() {
  const round = { arc: [2], ellipse: [2, 3], createRadialGradient: [2, 5] };
  return new Proxy({ canvas: { width: 780, height: 928 } }, {
    get: (own, name) => (name in own ? own[name] : (...args) => {
      refuse(name, args, round[name]); return { addColorStop: (...a) => { log.push('stop ' + a); }, width: 10 };
    }),
    set: (own, name, value) => { own[name] = value; if (/^(fill|stroke)Style$/.test(name)) log.push(name + '=' + value); return true; }
  });
}
const MOMENTS = [0, 0.001, 0.01, 0.05, 0.3, 0.7, 0.999, 1], SIZE = { a: 30, site: 0, k: 0, t: 400, r1: 6, r2: 18, r3: 50.5, count: 13, len: 24, m: 14, d1: 26, d2: 24, d3: 12, d4: 25, times: 4 };

test('every specimen, every look, every moment, on a phone and on a wide screen', () => {
  let n = 0;
  for (const scene of [D.TALL, D.WIDE]) {
    D.room(canvas(), scene);
    for (const kind in K.LOOKS) for (const look of K.LOOKS[kind]) for (const of in K.TAB[kind]) {
      const b = Object.assign({ kind, look, of, secret: false }, SIZE);
      for (const q of MOMENTS) { D.bench(canvas(), scene, Object.assign({}, b, { q, n: 0, busy: q > 0 })); n++; }
      D.bench(canvas(), scene, Object.assign({}, b, { q: 0, n: 1, busy: false }));
    }
  }
  assert.ok(n > 2500, n);
});

test('the smallest and the largest hidden numbers can be drawn too', () => {
  const ENDS = { a: [27, 33], site: [0, 1, 2], k: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], r1: [5, 8], r2: [16, 20], r3: [47, 53], count: [9, 17], len: [16, 30], m: [10, 18], d1: [20, 28], d2: [20, 28], d3: [10, 13], d4: [20, 28], times: [3, 6] };
  for (const kind in K.LOOKS) for (const look of K.LOOKS[kind]) for (const of in K.TAB[kind]) for (const x in ENDS) for (const v of ENDS[x]) if (kind !== 'match' || v < 6) D.bench(canvas(), D.TALL, Object.assign({}, SIZE, { kind, look, of, q: 0, n: 1, busy: false, [x]: v }));
});

test('before the closer look, nothing shows which specimen it is', () => {
  for (const scene of [D.TALL, D.WIDE]) for (const kind in K.TAB) if (kind !== 'link') for (const look of K.LOOKS[kind]) {   // the label of a jar names its two genes
    const seen = Object.keys(K.TAB[kind]).map(of => { log = []; D.bench(canvas(), scene, Object.assign({}, SIZE, { kind, look, of, secret: true, name: 'P', q: 0, n: 0, busy: false })); return log.join(' '); });
    assert.strictEqual(new Set(seen).size, 1, kind + ' ' + look);
  }
});

test('what a student sees through the lens differs when the right words differ', () => {
  // The lens is the last round window: everything between clip() and its restore()
  const lens = b => {
    log = []; D.bench(canvas(), D.TALL, Object.assign({}, SIZE, b)); if (['gene', 'match'].includes(b.kind)) return log.join(' ');   // these fill the whole board
    const from = log.lastIndexOf('clip()'); let deep = 0, to = from;
    assert.ok(from > 0, b.kind + b.look); while (deep >= 0) { to++; if (log[to] === 'save()') deep++; if (log[to] === 'restore()') deep--; }
    return log.slice(from, to).join(' ');
  };
  let n = 0;
  for (const kind in K.TAB) for (const look of K.LOOKS[kind]) {
    const seen = {};   // the picture for each right answer
    for (const of in K.TAB[kind]) {
      const b = { kind, look, of, secret: true, name: 'P', q: 0, n: 1, busy: false }; if (K.inst(b) !== 'see') continue;
      const says = K.reading(b), picture = lens(b); (seen[says] = seen[says] || []).push(picture);
      for (const other in seen) if (other !== says) assert.ok(!seen[other].includes(picture), `${kind} ${look} ${of}: "${says}" looks like "${other}"`);
      n++;
    }
  }
  assert.ok(n > 130, n);
});

test('a specimen that needs its own picture has one, under a name that the lab looks for', () => {
  let n = 0;
  for (const kind in D.PIC) for (const look in D.PIC[kind]) for (const key of Object.keys(D.PIC[kind][look]).filter(k => k.includes(' '))) { const [says, of] = key.split(' '); assert.strictEqual(K.TAB[kind][of][look], says, `${kind} ${look} ${key}`); n++; }
  assert.ok(n >= 2, n);
});

test('the bands of the gel stay on it and are far enough apart to compare', () => {
  for (let k = 0; k < 6; k++) for (const of in K.TAB.match) for (const look of K.LOOKS.match) {
    const b = K.bands({ kind: 'match', k, of, look }), every = [...b.mother, ...b.child, ...b.man]; every.forEach(p => assert.ok(p >= 6 && p <= 92, [k, of, look, p].join(' ')));
    for (const x of every) for (const y of every) if (x !== y) assert.ok(Math.abs(x - y) >= 8, [k, of, look, x, y].join(' '));
    assert.ok(b.mother.includes(b.child[0]) && !b.mother.includes(b.child[1])); assert.ok(!b.man.includes(b.child[0])); assert.strictEqual(b.man.includes(b.child[1]), K.TAB.match[of][look] === 'yes');
  }
});
