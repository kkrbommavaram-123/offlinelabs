// "You rounded too much" is only for an answer that was typed with two figures. 1.30 has three: the student did not round, so it is wrong arithmetic or right.
// The zeros at the end of 110 may stand for rounding, so 110 for 114 is a rounded answer.
const test = require('node:test');
const assert = require('node:assert');
const DONE = require('./done.js');
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

for (const lab of ['callipers', 'magnets', 'meters', 'mirrors', 'motion', 'pressure', 'stretch', 'transfer', 'waves']) test(lab + ': 1.3 can be a rounded answer, 1.30 cannot', () => {
  const E = require(`../../${lab}-lab/src/practicals.js`), { list, fill } = DONE[lab](), seen = { rounded: 0, wrong: 0 };
  // What the lab says about the answer `id`: is it called rounded, and does it follow from the readings?
  const says = (e, id, x, text) => {
    const result = { ...e.result, [id]: x }, typed = text && { ...Object.fromEntries(Object.entries(result).map(([k, v]) => [k, String(v)])), [id]: text };
    if (lab === 'meters') { const L = e.line && E.drawn(e.line); return { rounded: E.coarse(e.id, e.h, e.rows, L, result, typed).includes(id), wrong: E.slips(e.id, e.h, e.rows, L, result, typed).includes(id) }; }
    const m = lab === 'callipers' ? E.mark(e.id, e.h, e.rows, result, typed) : E.mark(e.id, e.h, e.rows, e.line, result, typed);
    return { rounded: lab === 'stretch' ? m.round : m.coarse.includes(id), wrong: m.math.some(q => (Array.isArray(q) ? q[0] : q) === id) };
  };
  for (const name of list) for (let n = 1; n <= 60; n++) {
    const e = { id: name, h: E.PRACTICALS[name].make(seeded(n * 7919)) }; fill(e);
    for (const a of E.PRACTICALS[name].answers(e.h).filter(q => !q.list && !q.near && q.value > 0 && Number.isFinite(e.result[q.id]))) {
      const u = 10 ** (Math.floor(Math.log10(a.value)) - 1), at = `${lab} ${name} ${a.id}, true ${a.value}: `;
      for (const k of [-1, 0, 1]) {
        const x = Number((u * (Math.round(a.value / u) + k)).toPrecision(2)), two = says(e, a.id, x), short = says(e, a.id, x, String(x)), long = says(e, a.id, x, x.toFixed(Math.max(1, 1 - Math.log10(u))) + '0');
        assert.deepStrictEqual(short, two, at + x);   // typed with two figures, or 1100: as before
        assert.strictEqual(long.rounded, false, `${at}${x} with one zero more is called rounded`);
        if (two.rounded) seen.rounded++; if (long.wrong && !two.wrong) seen.wrong++;
      }
    }
  }
  assert.ok(seen.wrong > 0, JSON.stringify(seen));
});
