// Every picture can be drawn, from the first moment of the closer look to the last. A browser stops at a circle with a radius
// below zero, and then the bench stands still for good. Run: node --test leaves-lab/test/*.test.js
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
const MOMENTS = [0, 0.001, 0.01, 0.05, 0.3, 0.7, 0.999, 1], SIZE = { up: 15, low: 14, pit: 7, v1: 60, v2: 48, v3: 5, v4: 11, s1: 95, s2: 360, s3: 260, r1: 2.9, r2: 1.25, r3: 0.16 };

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
  assert.ok(n > 1000, n);
});

test('the smallest and the largest hidden numbers can be drawn too', () => {
  const ENDS = { up: [12, 13, 14, 15, 16, 17, 18], low: [13, 14, 15, 16], pit: [6, 7, 8], v1: [56, 64], v2: [46, 50], v3: [3, 7], v4: [9, 13], s1: [80, 110], s2: [340, 400], s3: [230, 290] };
  for (const kind in K.LOOKS) for (const look of K.LOOKS[kind]) for (const of in K.TAB[kind]) for (const x in ENDS) for (const v of ENDS[x]) D.bench(canvas(), D.TALL, Object.assign({}, SIZE, { kind, look, of, q: 0, n: 1, busy: false, [x]: v }));
});

test('before the closer look, nothing shows which specimen it is', () => {
  for (const scene of [D.TALL, D.WIDE]) for (const kind in K.TAB) for (const look of K.LOOKS[kind]) {
    const seen = Object.keys(K.TAB[kind]).map(of => { log = []; D.bench(canvas(), scene, Object.assign({}, SIZE, { kind, look, of, secret: true, name: 'P', q: 0, n: 0, busy: false })); return log.join(' '); });
    assert.strictEqual(new Set(seen).size, 1, kind + ' ' + look);
  }
});

test('what a student sees through the lens differs when the right words differ', () => {
  // The lens is the last round window: everything between clip() and its restore()
  const lens = b => {
    log = []; D.bench(canvas(), D.TALL, Object.assign({}, SIZE, b));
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
  assert.ok(n > 40, n);
});

test('a specimen that needs its own picture has one, under a name that the lab looks for', () => {
  let n = 0;
  for (const kind in D.PIC) for (const look in D.PIC[kind]) for (const key of Object.keys(D.PIC[kind][look]).filter(k => k.includes(' '))) { const [says, of] = key.split(' '); assert.strictEqual(K.TAB[kind][of][look], says, `${kind} ${look} ${key}`); n++; }
  assert.ok(n >= 2, n);
});

test('the square of the pores shows as many pores as the kernel counts', () => {
  for (const up of [12, 15, 18]) for (const pit of [6, 7, 8]) for (const of in K.TAB.pores) for (const look of ['top', 'under']) {
    const b = Object.assign({}, SIZE, { kind: 'pores', of, look, up, pit, q: 0, n: 1, busy: false }); log = []; D.bench(canvas(), D.TALL, b);
    const slits = log.filter(x => x === 'M-3 0H3' || /^M-2\.5 0a2\.5 0\.95 /.test(x)).length; assert.strictEqual(slits, K.number(b), of + look);
  }
});
test('what floats stands out of the water as far as its air says', () => {
  for (const of in K.TAB.air) { const b = Object.assign({}, SIZE, { kind: 'air', of, look: 'swim' }), out = 1 - (1 - K.share(b) / 100) * K.TISSUE; assert.ok(out > 0 && out < 1, of); assert.strictEqual(out > 0.3, K.reading(b) === 'high', of); }
});
test('in Explore Mode the dot of the lens stands on the leaf where the lens shows a leaf', () => {
  const X0 = 18, Y0 = 100, S = 1.02;   // where the small picture stands on a phone, see bench() in draw.js
  for (const kind of ['cut', 'pores', 'loss']) for (const of in K.TAB[kind]) for (const look of K.LOOKS[kind]) {
    log = []; D.bench(canvas(), D.TALL, Object.assign({}, SIZE, { kind, of, look, n: 1, name: '' })); const [x, y] = D.SPOT[of][0];
    assert.ok(log.some(l => l.startsWith(`arc(${X0 + x * S},${Y0 + y * S},`)), [kind, of, look].join(' '));
  }
});
