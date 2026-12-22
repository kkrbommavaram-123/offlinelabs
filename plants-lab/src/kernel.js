/* Living plants: gas from a water plant in light, water taken up by a leafy shoot, oxygen used by sprouting seeds,
   seeds that sprout sooner when it is warmer, and the pigments of a leaf on a paper strip. No page code and no text.
   Time in seconds, gas and water in mm³, lengths in mm, temperatures in °C. */
(function (root) {
  const clampTo = (x, a, b) => Math.max(a, Math.min(b, x));

  /* ---------- the water plant ----------
     light: relative light on the plant, 1000 ÷ d² with the lamp at d cm. Gas comes in step with the light until the carbon dioxide
     can no longer keep up. Then it stays level. k: mm³ in a minute for one unit of light. cap: the most in a minute.
     The narrow tube holds 1 mm³ in 1 mm. */
  const SODA = { none: 1.5, little: 9, plenty: 18 }, COLOUR = { white: 1, red: 1, blue: 0.7, green: 0.35 };
  const light = m => 1000 / (m.d * m.d), ROUND = 0.995;
  const least = (a, b) => (a + b - Math.sqrt((a + b) ** 2 - 4 * ROUND * a * b)) / (2 * ROUND);   // the smaller of two, with a slightly rounded corner
  const gasRate = m => least((m.k || 1.5) * light(m) * COLOUR[m.colour || 'white'], m.cap || SODA[m.soda]);   // mm³ in a minute
  const LIGHT_RUN = 300;

  /* ---------- the shoot ----------
     loss: mm³ of water for each cm² of leaf in an hour, by the air around the leaves. area: cm² of leaf.
     grease: vaseline on one side of the leaves closes its stomata; most of them are on the lower side. The tube is 1 mm wide inside. */
  const AIR = { still: 10, wind: 18, humid: 3.5, dark: 1 }, GREASE = { none: 1, upper: 0.8, lower: 0.25, both: 0.05 };
  const BORE = 0.5, HOLDS = Math.PI * BORE * BORE, LONG = 200;           // mm; mm³ in 1 mm of the tube; how far the bubble can go
  const loss = m => m.loss || AIR[m.air] * GREASE[m.grease || 'none'];
  const waterRate = m => loss(m) * m.area / 60;                          // mm³ in a minute
  const bubble = (m, s) => Math.min(LONG, waterRate(m) / HOLDS * s / 60);
  const shootLimit = m => Math.min(1800, LONG / (waterRate(m) / HOLDS) * 60);

  /* ---------- the seeds ----------
     use: mm³ of oxygen for each gram in an hour at 25 °C. It grows 2.2 times for every 10 °C. Soda lime takes up the carbon dioxide
     that the seeds give off, so the gas shrinks by the oxygen alone. */
  const LIFE = { sprouting: 200, dry: 2, boiled: 0, beads: 0 }, SEED_RUN = 600;
  const use = m => (m.use || LIFE[m.seeds]) * Math.pow(2.2, ((m.t == null ? 25 : m.t) - 25) / 10);
  const holds = r => Math.PI * r * r;                                    // mm³ in 1 mm of a tube with inside radius r mm
  const drop = (m, s) => use(m) * m.mass * s / 3600 / holds(m.r || 1.2);

  /* ---------- seeds that sprout ----------
     Above the lowest temperature `base` the seeds need a fixed sum of warmth: hours × (temperature − base) = sum.
     Half of the 20 seeds are out at that time; the others follow or go before in a bell curve. missing: water, air, light or none */
  const SEEDS = 20, HALF = 10, Z = [];
  { // quantiles of the bell curve for 20 seeds, moved so that the tenth comes exactly at the half time
    const cdf = x => { const t = 1 / (1 + 0.2316419 * Math.abs(x)), d = 0.3989423 * Math.exp(-x * x / 2), p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return x > 0 ? 1 - p : p; };
    for (let i = 1; i <= SEEDS; i++) { let a = -4, b = 4; const q = (i - 0.5) / SEEDS; for (let n = 0; n < 40; n++) { const x = (a + b) / 2; if (cdf(x) < q) a = x; else b = x; } Z.push((a + b) / 2); }
    const z = Z[HALF - 1]; Z.forEach((v, i) => { Z[i] = v - z; });
  }
  const halfTime = m => (m.missing === 'water' || m.missing === 'air' || m.t <= (m.base || 10) ? Infinity : (m.sum || 600) / (m.t - (m.base || 10)) * 3600);   // s
  const outAt = (m, i) => halfTime(m) * (1 + 0.17 * Z[i]);                // s, when seed i shows its root
  const sprouted = (m, s) => Z.reduce((n, z, i) => n + (s > 0 && s >= outAt(m, i) - 1e-6 ? 1 : 0), 0);

  /* ---------- the paper strip ----------
     The solvent climbs fast at first and then ever more slowly. Each pigment keeps the same share of its way: Rf. */
  const RF = { carotene: 0.95, xanthophyll: 0.71, chlorophyllA: 0.65, chlorophyllB: 0.45, anthocyanin: 0 };
  const STRIPS = { green: ['carotene', 'xanthophyll', 'chlorophyllA', 'chlorophyllB'], autumn: ['carotene', 'xanthophyll'], red: ['carotene', 'xanthophyll', 'chlorophyllA', 'chlorophyllB', 'anthocyanin'] };
  const STRIP_RUN = 1200, front = s => 100 * Math.sqrt(clampTo(s, 0, STRIP_RUN) / 720), rf = m => (m.rf == null ? RF[m.spot] : m.rf), spotAt = (m, s) => rf(m) * front(s);

  // How far each run can go, and what its graph shows after s seconds
  const limit = m => ({ light: LIGHT_RUN, shoot: m.kind === 'shoot' ? shootLimit(m) : 0, seed: SEED_RUN, sprout: 300 * 3600, leaf: STRIP_RUN })[m.kind];
  const shown = (m, s) => ({ light: () => gasRate(m) * s / 60, shoot: () => bubble(m, s), seed: () => drop(m, s), sprout: () => sprouted(m, s), leaf: () => spotAt(m, s) })[m.kind]();

  // ---------- lines through points, by least squares ----------
  const fitZero = p => ({ m: p.reduce((a, q) => a + q.x * q.y, 0) / p.reduce((a, q) => a + q.x * q.x, 0), c: 0, x: 0 });
  function fit(p) { const n = p.length, sx = p.reduce((a, q) => a + q.x, 0), sy = p.reduce((a, q) => a + q.y, 0), sxx = p.reduce((a, q) => a + q.x * q.x, 0), sxy = p.reduce((a, q) => a + q.x * q.y, 0), m = (n * sxy - sx * sy) / (n * sxx - sx * sx); return { m, c: (sy - m * sx) / n }; }
  // A line from zero that turns level at a corner: the best place for the corner
  function fitCorner(p) {
    let best = null; const top = Math.max(...p.map(q => q.x));
    for (let x = top / 200; x <= top; x += top / 400) {
      let a = 0, b = 0; p.forEach(q => { const v = Math.min(q.x, x); a += v * q.y; b += v * v; });
      const s = a / b, e = p.reduce((w, q) => w + (q.y - s * Math.min(q.x, x)) ** 2, 0);
      if (!best || e < best.e - 1e-9) best = { x, y: s * x, m: s, c: 0, e };
    }
    return best;
  }

  const api = { SODA, COLOUR, AIR, GREASE, LIFE, RF, STRIPS, BORE, HOLDS, LONG, SEEDS, HALF, LIGHT_RUN, SEED_RUN, STRIP_RUN, light, gasRate, loss, waterRate, bubble, use, holds, drop, halfTime, outAt, sprouted, front, rf, spotAt, limit, shown, fit, fitZero, fitCorner };
  root.PlantKernel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
