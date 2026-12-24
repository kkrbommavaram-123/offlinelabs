const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const D = require('../src/draw.js');

function pen() {   // a canvas that only writes down what is asked of it
  const log = [], grad = { addColorStop: (...a) => log.push(['stop', ...a]) }, own = { measureText: s => ({ width: String(s).length * 8 }) };
  return { log, c: new Proxy(own, { get: (o, k) => (k in o ? o[k] : (...a) => { log.push([k, ...a]); return /Gradient/.test(k) ? grad : undefined; }), set: (o, k, v) => { log.push([k, v === grad ? 'gradient' : v]); return true; } }) };
}
const picture = (sample, test, phase, q) => { const { c, log } = pen(); D.bench(c, D.TALL, { kind: 'x', sample, test, phase, q, tag: 'A' }, 1); return JSON.stringify(log); };

test('before a test starts, the bench gives nothing away about the sample', () => {   // the oil is yellow, and anyone may see that
  for (const [kind, { samples, tests }] of Object.entries(K.KINDS)) for (const t of tests) assert.strictEqual(new Set(samples.filter(s => s !== 'oil').map(s => picture(s, t, 'ready', 0))).size, 1, `${kind} ${t}`);
});

test('two samples that give different results look different at the end', () => {   // a smell cannot be drawn
  for (const [kind, { samples, tests }] of Object.entries(K.KINDS)) for (const t of tests.filter(x => x !== 'smell')) for (const a of samples) for (const b of samples) {
    if (K.see(a, t)[0] !== K.see(b, t)[0]) assert.notStrictEqual(picture(a, t, 'done', 1), picture(b, t, 'done', 1), `${kind} ${t}: ${a} and ${b}`);
  }
});
