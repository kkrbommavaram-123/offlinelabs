// The laws against hand calculations, against beads on a string that are followed in small steps of time, and against waves that are added up. Run: node --test waves-lab/test/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const K = require('../src/kernel.js');
const near = (a, b, d, what) => assert.ok(Math.abs(a - b) <= d, `${what}: ${a} is not ${b}`);
// A string as 60 beads with springs of a fixed pull between them, held at both ends. It starts in n loops and is let go. Returns the time of one swing
function swing(pull, mu, length, n) {
  const N = 60, gap = length / N, m = mu * gap, y = Array.from({ length: N + 1 }, (_, i) => Math.sin(n * Math.PI * i / N)), v = y.map(() => 0), at = Math.round(N / 2 / n), dt = gap / Math.sqrt(pull / mu) / 20; let t = 0;
  while (y[at] > 0) { for (let i = 1; i < N; i++) v[i] += pull / gap * (y[i - 1] - 2 * y[i] + y[i + 1]) / m * dt; for (let i = 1; i < N; i++) y[i] += v[i] * dt; t += dt; }
  return 4 * t;
}

test('pulse: 3 m in 0.8 s is 3.75 m/s, and a spring that is stretched twice as far carries it twice as fast', () => { near(K.pulse({ L: 300, trip: 0.8 }), 3.75, 1e-12, 'speed'); near(K.pulse({ L: 600, trip: 0.8 }), 7.5, 1e-12, 'twice as long'); });
test('pulse: a held end turns it over, a loose end does not, and the hand always does', () => {
  const at = (t, end) => { const p = K.place({ trip: 1, end }, t); return [Number(p.at.toFixed(3)), p.side]; };
  assert.deepStrictEqual([at(0.25, 'fixed'), at(1.25, 'fixed'), at(2.25, 'fixed')], [[0.25, 1], [0.75, -1], [0.25, 1]]); assert.deepStrictEqual([at(0.25, 'loose'), at(1.25, 'loose'), at(2.25, 'loose'), at(3.25, 'loose'), at(4.25, 'loose')], [[0.25, 1], [0.75, 1], [0.25, -1], [0.75, -1], [0.25, 1]]);
});
test('wire: 4 kg on 0.8 g/m gives 221 m/s, and 43.2 cm of it has the note of a 256 Hz fork', () => {
  const s = { kind: 'wire', M: 4, mu: 0.8, f: 256, A: 5, P: 48.24 }; near(K.along(s), 221.4, 0.1, 'speed'); near(K.fits(s, 1), 43.24, 0.01, 'length'); near(K.loops(s), 1, 1e-3, 'one loop'); near(K.note(s, 1), 256, 0.1, 'note'); near(K.fits({ ...s, M: 16 }, 1), 86.47, 0.01, 'four times the load, twice as long');
});
test('wire and string: the notes agree with beads that are followed step by step', () => { for (const [M, mu, L, n] of [[4, 0.8, 40, 1], [1, 0.6, 25, 1], [0.15, 1.6, 120, 1], [0.15, 1.6, 120, 3]]) { const s = { kind: 'loops', M, mu, L }; near(K.note(s, n) * swing(M * 9.8, mu / 1000, L / 100, n), 1, 0.004, `${n} loops`); } });
test('wire: it swings hard only near the right length, and a push in the middle makes no even number of loops', () => {
  const s = { kind: 'wire', M: 4, mu: 0.8, f: 256, A: 0 }, l = K.fits(s, 1), at = P => K.strength({ ...s, P }); near(at(l), 1, 1e-9, 'top'); assert.ok(at(l * 1.004) > 0.85 && at(l * 1.03) < 0.3 && at(l / 2) < 0.05); near(at(2 * l), 1, 1e-9, 'two loops');
  const m = { kind: 'mains', M: 0.7, mu: 1.6, hz: 50, by: 'magnet' }; assert.strictEqual(K.strength({ ...m, P: K.fits(m, 2) }), 0); near(K.strength({ ...m, P: K.fits(m, 3) }), 1, 1e-9, 'three loops');
});
test('mains: 0.7 kg on 1.6 g/m needs 65.5 cm at 50 Hz, and half of that under an electromagnet, which pulls twice in each cycle', () => {
  const s = { kind: 'mains', M: 0.7, mu: 1.6, hz: 50, by: 'magnet' }; near(K.fits(s, 1), 65.48, 0.01, 'length'); assert.strictEqual(K.drive({ ...s, by: 'iron' }), 100); near(K.fits({ ...s, by: 'iron' }, 1), 32.74, 0.01, 'electromagnet');
});
test('ripples: shallow water gives √(gh), deep water has its slowest wave, 23 cm/s and 1.7 cm long, at 13.5 Hz', () => {
  near(K.ripple(5, 0.5), Math.sqrt(980 * 0.5), 0.3, 'shallow'); near(K.ripple(5000, 1), 980 / (2 * Math.PI), 0.3, 'deep and long'); near(K.ripple(200, 13.5), 23.1, 0.1, 'slowest'); near(K.wave(200, 13.5), 1.71, 0.02, 'its length'); for (const f of [8, 11, 17, 25]) assert.ok(K.ripple(200, f) > K.ripple(200, 13.5));
});
test('ripples: 5 mm deep they keep nearly the same speed from 5 to 15 Hz', () => { for (const h of [4.5, 5, 5.5, 6, 6.5]) { const v = [5, 6, 8, 10, 12, 15].map(f => K.ripple(h, f)); assert.ok(Math.max(...v) / Math.min(...v) < 1.08, `${h} mm: ${v.map(x => x.toFixed(1))}`); } });
test('refraction: the crests fit together along the edge, and the wave turns towards the normal where it is slower', () => { for (const i of [15, 45, 65]) { const s = { h: 10, h2: 2, f: 8, i }, r = K.bend(s); assert.ok(r < i); near(K.wave(10, 8) / K.sin(i), K.wave(2, 8) / K.sin(r), 1e-9, 'along the edge'); } });
test('diffraction: waves added up behind the gap are weakest where the formula says, and a gap of one wave has no quiet direction', () => {
  for (const [a, f] of [[2, 13], [2, 17], [3, 13], [3, 17], [5, 13], [5, 17]]) {
    const s = { a, f, h: 8 }, k = 2 * Math.PI / K.wave(8, f), quiet = K.quiet(s), R = 60, sum = d => { let re = 0, im = 0; for (let j = 0; j < 80; j++) { const r = Math.hypot(R * K.sin(d) + a / 2 - a * (j + 0.5) / 80, R * Math.cos(d * K.RAD)); re += Math.cos(k * r) / Math.sqrt(r); im += Math.sin(k * r) / Math.sqrt(r); } return Math.hypot(re, im); };
    let best = quiet - 8; for (let d = quiet - 8; d < Math.min(88, quiet + 8); d += 0.1) if (sum(d) < sum(best)) best = d; near(best, quiet, 0.6, `gap of ${a} cm at ${f} Hz`);
  }
  assert.strictEqual(K.quiet({ a: K.wave(8, 15) * 0.99, f: 15, h: 8 }), null);
});
test('sound: 331 m/s at 0 °C, 343 m/s at 20 °C, and an echo from 70 m takes 0.41 s', () => { near(K.sound(0), 331.3, 1e-9, '0 °C'); near(K.sound(20), 343.2, 0.1, '20 °C'); near(K.away({ steps: 100, ten: 700 }), 70, 1e-9, 'way'); near(K.echo({ steps: 100, ten: 700, c: 20 }), 0.408, 0.001, 'echo'); });
test('the best line through zero goes through points that lie on one', () => near(K.fitZero([1, 2, 5].map(x => ({ x, y: 3 * x }))).m, 3, 1e-12, 'm'));
