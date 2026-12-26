# Osmosis and diffusion: notes for whoever changes this lab

- `src/kernel.js`: what a ruler, a stopwatch, a balance or the eye shows on the seven benches. No page code and no text.
- `src/practicals.js`: the seven practicals, their hidden values and the marking. An answer is proved only when the notes hold the readings that it needs.
- `src/draw.js`: the benches. `src/app.js`: the page. `build.js` packs code and text (`shared/pack.js`).

## Where the numbers come from

- **Agar cubes.** Acid minus alkali spreads like one substance, and the colour ends where both are equal. Diffusion coefficient 0.0024 mm²/s at 20 °C: hydrochloric acid in water has 0.0033 at 25 °C and infinite dilution (from the mobilities of its ions); dilute acid, 20 °C, 2% agar and the slower sodium hydroxide make it smaller. With the recipe of Practical Biology (0.1 mol/L acid, 0.01 mol/L alkali, 5 minutes) the acid gets about 2 mm in. Warmth: D goes with T divided by the viscosity of water, so 40 °C is 1.64 times as fast as 20 °C.
- The pink part has round corners, because acid reaches them from two sides. The lab asks students to treat it as a cube, as school sheets do.
- After 5 minutes the 5 mm cube is all clear in 11 of the 12 set-ups, because the acid from all sides has met in the middle. So the question whether the acid gets equally far speaks only of the 10 mm and the 20 mm cube.
- **Dialysis bags.** 14% in 30 minutes for each mol/L of difference. Class results for 1.0 mol/L in water lie around 11 to 17%.
- Sucrose does pass dialysis tubing (its cut-off lies at 12,000 to 14,000, sucrose has 342), only more slowly than water. So the lab says "much more slowly than water" and never "not at all".
- **Potato strips.** An exponential curve through zero at 0.24 to 0.42 mol/L, +10 to +17% in water and −10 to −16% in 1.0 mol/L after an hour. Strips left overnight change by 20% and more.
- **Potato osmometer.** The level moves 4 to 9 mm in 3 hours: our own setting. In the boiled potato nothing moves. In a real one the level may sink a little, because liquid seeps away.
- **Twigs.** Dye reaches the leaves within an hour, a twig without wood wilts within a day, and the bark swells above a ring within four weeks. The last is the shortest time that school books give. The bark is looked at on a growing plant, not on a cut twig.

## Choices

- The texts say "concentrated" and "dilute", never "strong" and "weak": in chemistry those words tell how far an acid splits up. `shared/test/words.test.js` checks the English.
- In 0.5 mol/L each bag speaks for itself (one loses, one stays, one gains). In water all three have to be compared.
- "What makes diffusion faster?" counts only pairs of runs that differ in one thing.
- Questions that no reading can answer (`know` in `practicals.js`) are called right, not "proved".
- A cut twig is hidden under a bandage, so that the student has to find out what was cut.
