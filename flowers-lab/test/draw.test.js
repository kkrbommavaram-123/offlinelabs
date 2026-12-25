// Every picture can be drawn, from the first moment of the closer look to the last. A browser stops at a circle with a radius
// below zero, and then the bench stands still for good. Run: node --test flowers-lab/test/*.test.js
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
      refuse(name, args, round[name]); return { addColorStop() {}, width: 10 };
    }),
    set: (own, name, value) => { own[name] = value; if (/^(fill|stroke)Style$/.test(name)) log.push(name + '=' + value); return true; }
  });
}
const MOMENTS = [0, 0.001, 0.01, 0.05, 0.3, 0.7, 0.999, 1], SIZE = { fall: 5.1, spin: 1.9, start: 16, rate: 11 };

test('every specimen, every look, every moment, on a phone and on a wide screen', () => {
  let n = 0;
  for (const scene of [D.TALL, D.WIDE]) {
    D.room(canvas(), scene);
    for (const kind in K.LOOKS) for (const look of K.LOOKS[kind]) for (const of in K.TAB[kind]) {
      const home = Object.keys(K.HOME).find(h => K.HOME[h].includes(of)), b = Object.assign({ kind, look, of, home, secret: false }, SIZE);
      for (const q of MOMENTS) { D.bench(canvas(), scene, Object.assign({}, b, { q, n: 0, busy: q > 0 })); n++; }
      D.bench(canvas(), scene, Object.assign({}, b, { q: 0, n: 1, busy: false }));
    }
  }
  assert.ok(n > 3000, n);
});

test('what a student sees through the lens differs when the right words differ', () => {
  // The lens is the last round window: everything between clip() and its restore()
  const lens = b => {
    log = []; D.bench(canvas(), D.TALL, Object.assign({}, SIZE, b)); const from = log.lastIndexOf('clip()'); let deep = 0, to = from;
    assert.ok(from > 0, b.kind + b.look); while (deep >= 0) { to++; if (log[to] === 'save()') deep++; if (log[to] === 'restore()') deep--; }
    return log.slice(from, to).join(' ');
  };
  let n = 0;
  for (const kind in K.TAB) for (const look of K.LOOKS[kind]) {
    const seen = {};   // the picture for each right answer
    for (const of in K.TAB[kind]) {
      const b = { kind, look, of, home: Object.keys(K.HOME).find(h => K.HOME[h].includes(of)), secret: true, name: 'P', q: 0, n: 1, busy: false }; if (K.inst(b) !== 'see') continue;
      const says = K.reading(b), picture = lens(b); (seen[says] = seen[says] || []).push(picture);
      for (const other in seen) if (other !== says) assert.ok(!seen[other].includes(picture), `${kind} ${look} ${of}: "${says}" looks like "${other}"`);
      n++;
    }
  }
  assert.ok(n > 150, n);
});

test('a specimen that needs its own picture has one, under a name that the lab looks for', () => {
  let n = 0;
  for (const kind in D.PIC) for (const look in D.PIC[kind]) for (const key of Object.keys(D.PIC[kind][look]).filter(k => k.includes(' '))) {
    const [says, of] = key.split(' '); assert.strictEqual(K.TAB[kind][of][look], says, `${kind} ${look} ${key}`); n++;
  }
  // The review found these five: an onion with two seed leaves, maize with broad leaves, an umbel like a raceme, a head like a spike, a mushroom with a green leaf
  for (const [kind, look, key] of [['sprout', 'leaves', 'above onion'], ['sprout', 'leaves', 'below maize'], ['inflo', 'stalks', 'alike umbel'], ['inflo', 'stalks', 'none head']]) assert.ok(D.PIC[kind][look][key], key);
  for (const of of ['alga', 'fungus', 'lichen']) assert.ok(D.ZOOM.kinds.veins[of], of);
  assert.ok(n >= 7, n);
});
