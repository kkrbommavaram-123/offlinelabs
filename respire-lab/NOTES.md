# Photosynthesis and respiration: notes for whoever changes this lab

- `src/kernel.js`: what the eye, a scale, a syringe or a thermometer shows on the six benches. No page code and no text.
- `src/practicals.js`: the six practicals, their hidden values and the marking. An answer is proved only when the notes hold the readings that it needs.
- `src/draw.js`: the benches. `src/app.js`: the page. `build.js` packs code and text (`shared/pack.js`).

## Where the numbers come from

- **Warmth.** Rate = best × 2^((T − best) / 10) × (1 + r) / (1 + r·e^(0.35·(T − best))), with r chosen so that the top lies at the best temperature. It doubles for every 10 °C in the cool part, which is what books give for enzymes, and is nearly zero 20 °C above the best temperature. Class data have the same shape: photosynthesis of a water plant 8 at 10 °C, 28 at 35 °C and 14 at 45 °C; yeast 87 mL at 21 °C, 147 mL at 43.6 °C and none at 63 °C.
- The best temperature lies at 24 to 36 °C for the water plant and at 35 to 42 °C for yeast, by chance: our own setting. The readings lie 5 and 10 °C apart, so an answer may be 4 and 6 °C off. For yeast, every answer from 36 to 41 °C therefore fits all set-ups. It counts as proved only with the readings.
- Real water plants can speed up by more than twice for 10 °C (one study of Elodea gives 2.3 to 3.5 times). Sources put the best temperature of baker's yeast anywhere from about 30 to 40 °C, so our range lies at the warm end.
- **Waiting.** 2 hours for the indicator (NCBE gives 1 to 2 hours) and for the seeds with potash (school instructions in India give 1 to 2 hours).
- **Gas.** 40 to 64 mm in the narrow tube after 5 minutes at the best temperature, 28 to 46 cm³ in the syringe after 10 minutes: our own setting. Yeast without sugar gives 5% of the gas, because it still has some food stored: our own setting too.
- **Indicator.** Hydrogencarbonate indicator is red with the carbon dioxide of normal air, yellow with more and purple with less. The light falls with the square of the distance. The distance at which nothing changes (30, 40 or 50 cm) and the limits between the colours are our own setting. In a real class it depends on the lamp and on the plant.
- **Seeds and potash.** The water rises only when oxygen is used and the carbon dioxide is taken away. Seeds that live on starch give off about as much carbon dioxide as they use oxygen, so without potash the level stays. Oily seeds, such as sunflower, use more oxygen than they give off carbon dioxide: there the water would rise a little.
- **Heat.** Living seeds warm their vacuum flask by 6 to 11 °C in three days: 40% of it on the first day, 72% after two. So a student who takes day 2 for day 3 is at least 1.7 °C off, more than the 1.3 °C that are allowed. Boiled seeds without disinfectant start to get warm on the second day, from mould and bacteria. The amounts and the timing are our own setting; the order is the one in the books.

## Choices

- A plant is kept in the dark for two days before the starch test. The lab tells it, but does not let the student skip it.
- Seeds: rising water settles living seeds with potash, milky limewater living seeds without it. Boiled seeds need both tests.
- The best temperature counts as proved only when the notes hold the readings on both sides of it and one more on the hot side, where the gas falls again.
- Questions that no reading can answer (`know` in `practicals.js`) are called right, not "proved".
- The lab `plants` already has the light and the carbon dioxide of photosynthesis, and the oxygen that seeds use. This lab does not repeat them.
