/* Seeds, plants and soil: the science of the five activities. No page code in it.
   Every picture and every instrument shows a value worked out here. The sources and the guesses are in NOTES.md. */
(function (root) {
  // ---------- 1. how long a bean takes to come up ----------
  // Days from sowing until the bean shows above the soil, at a temperature in °C (Harrington's table for snap beans). Dry seeds do not sprout.
  const DAYS = { 15: 16, 20: 11, 25: 8, 30: 6 };
  const comesUp = ({ warm, water }) => (water === 'dry' ? Infinity : DAYS[warm]);   // light changes nothing: a bean sprouts in the dark soil

  // ---------- 2. young beans in more and less light ----------
  // Height in cm after two weeks; each plant is SMALL at the start. In the dark a stem stretches, thin and yellow. Pots with little water grow less.
  const SMALL = 2, TALL = { dark: 26, shade: 20, window: 15, sun: 11 };
  const height = ({ light, water }, extra = 1) => TALL[light] * (water === 'little' ? 0.8 : 1) * extra;

  // ---------- 3. a twig that drinks ----------
  // mL of water that goes out through the leaves in one day
  const LEAF = 1.5, WIND = { still: 1, windy: 1.5 }, PLACE = { sunny: 1, shady: 0.6 };
  const drunk = ({ leaves, wind, place }, extra = 1) => leaves * LEAF * WIND[wind] * PLACE[place] * extra;

  // ---------- 4. water through soil ----------
  // mL of water that 10 cm of dry soil keeps between its grains. Deeper soil keeps more; all the other water runs through, however much is poured.
  const KEEPS = { stones: 10, sand: 40, loam: 76, clay: 112 };
  const through = ({ soil, deep, pour }, extra = 1) => pour - KEEPS[soil] * extra * deep / 10;

  // ---------- 5. what is left after eight weeks in the soil ----------
  // Grams left of 100 g. Tiny living things need water and warmth to eat; they cannot eat plastic.
  const LEFT = { peel: 12, leaf: 48, paper: 66, bag: 100 };
  const left = ({ stuff, water, air }, extra = 1) => 100 - (100 - LEFT[stuff]) * (water === 'dry' ? 0.1 : 1) * (air === 'cold' ? 0.4 : 1) * extra;

  const api = { DAYS, comesUp, SMALL, TALL, height, LEAF, WIND, PLACE, drunk, KEEPS, through, LEFT, left };
  root.GardenKernel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
