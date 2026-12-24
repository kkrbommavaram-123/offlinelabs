// What the pictures show, without a browser. Run: node --test catalyst-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const D = require('../src/draw.js');
const { PRACTICALS: P } = require('../src/practicals.js');

function pen() {   // a canvas that only writes down what is asked of it
  const log = [], grad = { addColorStop: (...a) => log.push(['stop', ...a]) }, own = { measureText: s => ({ width: String(s).length * 8 }) };
  return { log, c: new Proxy(own, { get: (o, k) => (k in o ? o[k] : (...a) => { log.push([k, ...a]); return /Gradient/.test(k) ? grad : undefined; }), set: (o, k, v) => { log.push([k, v === grad ? 'gradient' : v]); return true; } }) };
}
// The bench as app.js hands it over in Practical Mode
const picture = (id, h, w, more) => { const { c, log } = pen(); D.bench(c, D.TALL, Object.assign(P[id].bench(h, w), { n: 0, q: 0, time: 0, from: 0, busy: false, name: w.v === 'X' || w.n === 'X' ? 'X' : w.p || w.box || '', secret: true }, more), 1); return JSON.stringify(log); };
const choices = p => p.fields.reduce((all, [f, values]) => all.flatMap(w => values.map(v => ({ ...w, [f]: v }))), [{}]);
const hidden = id => Array.from({ length: 12 }, () => P[id].make(Math.random));

test('before a run, the picture gives nothing away about the hidden values', () => {   // the mass at the start stands on the balance, and the temperature on the thermometer
  for (const id in P) for (const w of choices(P[id])) {
    const alike = hidden(id).map(h => Object.assign(h, id === 'loss' ? { start: 220 } : id === 'iodide' ? { t: 20 } : {}));
    assert.strictEqual(new Set(alike.map(h => picture(id, h, w))).size, 1, `${id} ${JSON.stringify(w)}`);
  }
});

test('after a run, different readings give different pictures', () => {
  for (const id of ['powder', 'loss', 'tissue', 'discs', 'wash']) for (const w of choices(P[id])) {
    const seen = new Map(); for (const h of hidden(id)) { const r = K.reading({ ...P[id].bench(h, w), n: 1 }), old = typeof r === 'number' && [...seen.keys()].find(x => Math.abs(x - r) < (id === 'wash' ? 0.1 : 0.005)), key = old || old === 0 ? old : r;   // two shades that differ by less than 0.1 look alike
      seen.set(key, picture(id, h, w, { n: 1 })); }
    assert.strictEqual(new Set(seen.values()).size, seen.size, `${id} ${JSON.stringify(w)}`);
  }
});

test('the glass is blue only when the time is up', () => {
  for (const id of ['iodide', 'iodate']) { const h = P[id].make(Math.random), w = { v: 20 }, d = K.due(P[id].bench(h, w)), at = time => picture(id, h, w, { n: 1, time }).match(/"(#[0-9a-f]{6}|rgba?\([^"]*)"/g).join(); assert.strictEqual(at(d - 2), at(d - 1)); assert.notStrictEqual(at(d - 1), at(d + 1.5)); }
});
