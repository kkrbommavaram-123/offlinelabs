/* Measuring, graphs and chance: the maths of the six activities. No page code in it.
   Every picture and every instrument shows a value worked out here. Lengths are in cm, angles in degrees, temperatures in °C. */
(function (root) {
  const RAD = Math.PI / 180;

  // ---------- 1. a thing beside a ruler ----------
  const SLANT = 25;   // degrees between the ruler and a thing that lies at a slant
  // Where the thing ends on the ruler. At a slant only a part of its length runs along the ruler.
  const endsAt = ({ start, slanted }, long) => start + long * (slanted ? Math.cos(SLANT * RAD) : 1);

  // ---------- 2. the corner of a shape with equal sides and equal corners ----------
  const corner = n => 180 - 360 / n;
  // The corners of the drawing: the first is at (0, 0), its next side runs to the right, and y goes up
  function outline(n, side) {
    const pts = [[0, 0]]; let a = 0;
    for (let i = 1; i < n; i++) { const [x, y] = pts[i - 1]; pts.push([x + side * Math.cos(a), y + side * Math.sin(a)]); a += 2 * Math.PI / n; }
    return pts;
  }

  // ---------- 3. cold and hot water in one jug ----------
  const COLD = 20;
  // The heat that the hot water gives is the heat that the cold water takes. The jug and the air take none here.
  const mix = (cold, hot, temp) => (cold * COLD + hot * temp) / (cold + hot);

  // ---------- 4. tiles inside a string, and cubes in layers ----------
  const longSide = (wide, string) => string / 2 - wide;
  const tiles = ({ wide, string, layers }) => wide * longSide(wide, string) * layers;

  // ---------- 5. a spring with marbles in a cup ----------
  /* A spring gets longer by the same amount for the same weight. The marbles are not all equally heavy: `bag` holds the weight
     of each one, where 1 is usual. So the points of a graph lie close to a straight line, but not on it. */
  const BARE = 8, EACH = { soft: { small: 1.2, big: 1.8 }, stiff: { small: 0.5, big: 0.9 } };
  const spring = ({ marbles, spring: kind, size }, bag) => BARE + EACH[kind][size] * bag.slice(0, marbles).reduce((a, m) => a + m, 0);
  // The straight line that lies closest to the points [[x, y]] (least squares): y = a + b x
  function fit(pts) {
    const n = pts.length, mx = pts.reduce((s, p) => s + p[0], 0) / n, my = pts.reduce((s, p) => s + p[1], 0) / n;
    const b = pts.reduce((s, p) => s + (p[0] - mx) * (p[1] - my), 0) / pts.reduce((s, p) => s + (p[0] - mx) ** 2, 0);
    return { a: my - b * mx, b };
  }

  // ---------- 6. chance ----------
  const CHANCE = { coin: 1 / 2, spinner: 1 / 4, die: 1 / 6 };
  // Random numbers from 0 to 1 that can be made again from the same seed (sfc32, a well-tested public domain generator)
  function random(seed, stream) {
    let a = seed | 0, b = stream | 0, c = 0x9e3779b9 | 0, d = 1;
    const next = () => { const t = (a + b | 0) + d | 0; d = d + 1 | 0; a = b ^ b >>> 9; b = c + (c << 3) | 0; c = c << 21 | c >>> 11; c = c + t | 0; return (t >>> 0) / 4294967296; };
    for (let i = 0; i < 15; i++) next();
    return next;
  }
  /* Each child throws `throws` times. paths[child][i] is how many hits the child has after steps[i] throws. Only the result is
     random, never the chance: every throw has the same chance, whatever came before. */
  let memo = {};
  function run({ what, throws, kids, seed }) {
    const key = [what, throws, kids, seed].join();
    if (memo.key === key) return memo.run;
    const marks = Math.min(throws, 200), steps = Array.from({ length: marks }, (x, i) => Math.round((i + 1) * throws / marks));
    const paths = Array.from({ length: kids }, (x, kid) => {
      const next = random(seed, kid + 1), path = []; let hits = 0, at = 0;
      for (let n = 1; n <= throws; n++) { if (next() < CHANCE[what]) hits++; if (n === steps[at]) { path.push(hits); at++; } }
      return path;
    });
    memo = { key, run: { steps, paths } };
    return memo.run;
  }
  // The highest and the lowest share of hits, in hits out of 100, after the mark number `at` (the last one if left out)
  function spread({ steps, paths }, at = steps.length - 1) {
    const share = paths.map(p => p[at] / steps[at] * 100);
    return { high: Math.max(...share), low: Math.min(...share) };
  }

  const api = { RAD, SLANT, endsAt, corner, outline, COLD, mix, longSide, tiles, BARE, EACH, spring, fit, CHANCE, random, run, spread };
  root.MeasureKernel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
