/* Quadrats: a field of 20 m by 20 m with four kinds of plants, and a line from the shade of a tree into the sun.
   Every plant has its own place, so every count and every true value comes from counting. No page code and no text.
   Lengths in metres, x to the right and y up. Light in kilolux (klx). */
(function (root) {
  const SIDE = 20, AREA = SIDE * SIDE, WHO = ['A', 'B', 'C', 'D'], CLEAR = 0.04;
  // Random numbers that come out the same for the same seed, so a saved field grows again exactly
  function dice(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  /* ---------- the field ----------
     m.seed and m.plants: { A: [plants on 1 m² on average, pattern], ... }
     pattern: even (each plant falls anywhere, by chance), groups (in nine patches) or edge (mostly beside the path at x = 0) */
  const PATTERNS = ['even', 'groups', 'edge'], GROUPS = 9, WIDE = 1.2;
  function weights(pattern, rnd) {
    if (pattern === 'even') return null;
    const mid = pattern === 'groups' && Array.from({ length: GROUPS }, () => [1 + rnd() * (SIDE - 2), 1 + rnd() * (SIDE - 2)]), sum = []; let all = 0;
    for (let i = 0; i < AREA; i++) {
      const x = i % SIDE + 0.5, y = Math.floor(i / SIDE) + 0.5;
      all += mid ? mid.reduce((s, [a, b]) => s + Math.exp(-((x - a) ** 2 + (y - b) ** 2) / (2 * WIDE * WIDE)), 0) : 0.12 + Math.exp(-x / 2.5);
      sum.push(all);
    }
    return sum.map(v => v / all);
  }
  function grow(m) {   // plants of each square metre: [{ s, x, y, r }]
    const cells = Array.from({ length: AREA }, () => []);
    WHO.forEach((s, k) => {
      const [mean, pattern] = m.plants[s], rnd = dice(m.seed * 7 + k * 1013 + 1), w = weights(pattern, rnd);
      for (let n = Math.round(mean * AREA); n > 0; n--) {
        let q = rnd(), i = Math.floor(q * AREA);
        if (w) { let a = 0, b = AREA - 1; while (a < b) { const c = (a + b) >> 1; if (w[c] < q) a = c + 1; else b = c; } i = a; }
        // No middle lies on a string: the places keep clear of every line that a frame can lie on (each half metre).
        const on = () => { const v = rnd(), half = v < 0.5 ? 0 : 0.5; return half + CLEAR + (v % 0.5) * (1 - 4 * CLEAR); };
        let x, y; for (let t = 0; t < 12; t++) { x = i % SIDE + on(); y = Math.floor(i / SIDE) + on(); if (!cells[i].some(p => Math.hypot(p.x - x, p.y - y) < 0.1)) break; }
        cells[i].push({ s, x, y, r: rnd() });
      }
    });
    return cells;
  }
  const kept = new Map();   // the last few fields, because growing one takes a moment
  function field(m) {
    const key = JSON.stringify([m.seed, m.plants]);
    if (!kept.has(key)) { if (kept.size > 5) kept.delete(kept.keys().next().value); kept.set(key, grow(m)); }
    return kept.get(key);
  }
  // Plants with their middle inside the square from x, y. more: this much wider on every side
  function inside(m, x, y, size, more = 0) {
    const f = field(m), out = [], lo = v => Math.max(0, Math.floor(v - more)), hi = v => Math.min(SIDE - 1, Math.floor(v + size + more));
    for (let j = lo(y); j <= hi(y); j++) for (let i = lo(x); i <= hi(x); i++) f[j * SIDE + i].forEach(p => { if (p.x > x - more && p.x < x + size + more && p.y > y - more && p.y < y + size + more) out.push(p); });
    return out;
  }
  const count = (m, s, x, y, size = 1) => inside(m, x, y, size).filter(p => p.s === s).length;
  // What the whole field holds: plants on 1 m², the share of squares with at least one (%), and how much the squares differ
  function whole(m, s, size = 1) {
    const n = SIDE / size, all = Array(n * n).fill(0);
    field(m).forEach(c => c.forEach(p => { if (p.s === s) all[Math.floor(p.y / size) * n + Math.floor(p.x / size)]++; }));
    const total = all.reduce((a, b) => a + b, 0), mean = total / all.length;
    return { total, density: total / AREA, frequency: all.filter(Boolean).length / all.length * 100, sd: Math.sqrt(all.reduce((a, b) => a + (b - mean) ** 2, 0) / all.length) };
  }
  // How far a result from n squares of 1 m² is usually from the whole field (about 95 times in 100)
  const fewer = n => Math.sqrt(Math.max(0, 1 - n / AREA) / n);
  const chanceDensity = (m, s, n) => 2 * whole(m, s).sd * fewer(n);
  const chanceFrequency = (m, s, n) => { const p = whole(m, s).frequency / 100; return Math.max(5, 200 * Math.sqrt(p * (1 - p)) * fewer(n)); };

  /* ---------- the line from the tree ----------
     half: the light at which half of the ground is covered; gain: % more cover for each klx; seed: small differences from place to place */
  const DARK = 8, SUN = 80, STATIONS = [0, 2, 4, 6, 8, 10, 12, 14, 16, 18], PARTS = 25;
  const light = x => DARK + (SUN - DARK) / (1 + Math.exp(-(x + 0.5 - 10) / 2.2));
  const cover = (m, x) => Math.max(0, Math.min(100, 50 + (m.gain || 1.05) * (light(x) - m.half)));
  const covered = (m, x) => Math.max(0, Math.min(PARTS, Math.round(cover(m, x) / 100 * PARTS + (dice(m.seed * 31 + x)() - 0.5) * 1.6)));   // squares of 25
  // Which of the 25 squares are covered, and how full each one is (0 to 1). None is close to half.
  function carpet(k, seed) {
    const rnd = dice(seed + 5), hill = Array.from({ length: 3 }, () => [rnd() * 5, rnd() * 5]), high = Array.from({ length: PARTS }, (_, i) => ({ i, v: Math.max(...hill.map(([a, b]) => -Math.hypot(i % 5 + 0.5 - a, Math.floor(i / 5) + 0.5 - b))) + rnd() * 1.2 })).sort((a, b) => b.v - a.v), full = [];
    high.forEach(({ i }, n) => { full[i] = n < k ? 0.72 + 0.28 * rnd() : 0.26 * rnd(); });
    return full;
  }

  // ---------- lines ----------
  function fit(p) { const n = p.length, sx = p.reduce((a, q) => a + q.x, 0), sy = p.reduce((a, q) => a + q.y, 0), sxx = p.reduce((a, q) => a + q.x * q.x, 0), sxy = p.reduce((a, q) => a + q.x * q.y, 0), m = (n * sxy - sx * sy) / (n * sxx - sx * sx); return { m, c: (sy - m * sx) / n }; }
  const mean = list => list.reduce((a, b) => a + b, 0) / list.length;
  const running = list => list.map((_, i) => mean(list.slice(0, i + 1)));   // the mean after 1, 2, 3 ... quadrats

  const api = { SIDE, AREA, WHO, PATTERNS, STATIONS, PARTS, SUN, DARK, CLEAR, dice, field, inside, count, whole, chanceDensity, chanceFrequency, light, cover, covered, carpet, fit, mean, running };
  root.QuadratKernel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
