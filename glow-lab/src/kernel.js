/* Light, shadows and sound: the science of the five activities. No page code in it.
   Every picture and every instrument shows a value worked out here. Lengths are in cm unless a name says otherwise. */
(function (root) {
  // ---------- 1. a shadow on a wall ----------
  /* The lamp is very small and level with the foot of the toy, so the light runs in straight lines from one point.
     The shadow is as many times bigger than the toy as the wall is further from the lamp. */
  const TOY = { bird: 5, cat: 6 };   // height in cm
  const shadow = ({ toy, gap, wall }) => TOY[toy] * wall / gap;

  // ---------- 2. light through a sheet ----------
  /* The share of the light that one sheet lets through. Typical values; real sheets vary. Each more sheet lets the same share
     through again. The meter shows 100 when nothing is in the way and the lamp is 20 cm away; twice as far gives a quarter. */
  const CLEAR = { plastic: 0.9, tracing: 0.65, cloth: 0.42, paper: 0.25, card: 0 };
  const meter = ({ sheet, layers, lamp }, extra = 1) => 100 * Math.pow(CLEAR[sheet] * (sheet === 'plastic' ? 1 : extra), layers) * (20 / lamp) ** 2;

  // ---------- 3. two mirrors that meet ----------
  // Things seen round the corner, the real one too. True for angles that go into 360 an even number of times, wherever the thing stands.
  const seen = angle => 360 / angle;

  // ---------- 4. a string ----------
  // Shakes in one second. Half the length gives twice as many; a slack string and a thick one shake more slowly.
  const PULL = { tight: 1, loose: 0.75 }, THICK = { thin: 1, thick: 0.6 };
  const shakes = ({ long, pull, thick }, extra = 1) => 440 * 30 / long * PULL[pull] * THICK[thick] * extra;

  // ---------- 5. thunder ----------
  // Sound goes 331 m in one second at 0 °C and 0.6 m more for each degree. The light of the flash needs no time that a child could measure.
  const AIR = { cold: 0, warm: 30 };
  const speed = air => 331.3 + 0.606 * AIR[air];   // m/s
  const delay = ({ far, air }) => far * 1000 / speed(air);   // far in km, answer in seconds

  const api = { TOY, shadow, CLEAR, meter, seen, PULL, THICK, shakes, AIR, speed, delay };
  root.GlowKernel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
