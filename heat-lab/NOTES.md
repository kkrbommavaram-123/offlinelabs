# Heat bench: notes

`node heat-lab/build.js` makes `dist/heat-lab.html` (one offline file). `node --test heat-lab/test/*.test.js` runs the tests.

- `src/kernel.js`: the physics. The temperature at any moment, from the masses, the heat and the time. No page code and no text.
- `src/practicals.js`: the five practicals, their hidden values, the set-up checks, the best line and the answers. Messages are returned as keys.
- `src/draw.js`: the pictures, on a phone and on a wide screen.
- `src/app.js`: the clock, the controls, the graph and Practical Mode. It follows `rates-lab/src/app.js`.

## The physics

- **Beaker.** Newton's law of cooling. Heat leaves in step with the difference from the room, so the difference shrinks by the same share every minute. ln(T − T₀) against time is a straight line.
- **Tube.** 10 g of a fatty acid loses heat to the air. It cools, stays at its freezing point until its latent heat is gone, and cools again. A test adds up the heat lost and compares it with the heat given out. Candle wax is a mixture: it freezes little by little between 62 and 48 °C, so its curve has no level part.
- **Metal in water.** The heat is shared out within about a minute, and 1.2% of the difference from the room leaks away every minute. So the reading climbs, turns and falls slowly. The highest reading is about 2% low, as in a real calorimeter.
- **Reactions.** 57 kJ for each mole of acid, −34.9 kJ for potassium nitrate that dissolves (the cup turns cold) and 81.3 kJ for calcium chloride. The liquid counts as 50 g of water, and the foam cup takes in nothing.
- **Copper sulphate.** +11.7 kJ is taken in for each mole of the blue crystals, CuSO₄·5H₂O, and 66.5 kJ is given out for each mole of the white powder, CuSO₄. The salt goes into 100 g of water in a glass beaker that stands in cotton wool. The beaker takes in 30 to 90 J for each °C, and this is the hidden value. The student finds it first, by mixing 100 g of cold water with 100 g of hot water, as in the NCERT manual.

## How a practical is marked

- The clock runs only while the page is looked at. Pausing it stops the heat too, which no real clock can do.
- The heat for one mole of water may be typed as 57 or as −57 (`number()` in `practicals.js`), because books write ΔH with a minus sign for heat given out.
- In the slow practicals the clock shows minutes with one decimal, so the student can type what it shows.
- The feedback names each reading taken more than 0.4 °C below the highest temperature, and each value written down wrongly. Then it compares the student's line with the best line, and the arithmetic with both: an answer that follows from either line is right.
- The graph of the freezing point opens only when three readings are level and a later one is lower. The end of the curve is level too, at the temperature of the room, so only a level part before a later fall counts.
- "Good" also needs the student's own line, even when the answer is worked out from the readings without it. A sloping line may be at most 8% of the height of the graph from the best one, at the first and the last point. The level line may be as far from the right temperature as a fair answer. The answer that the line gives must also be at least "fair", beside the best line's answer or the true one, because a line near every point can still be tilted too far. A line within 2% of that height is always close enough, because a finger on a small phone hardly lays it better. A line that is close to the best one through all the readings but one is fine too, because a student may rightly pass by a slip. `start()` puts the rings far from every possible answer, so work with rings that were never moved is never "good". `shared/test/lines.test.js` checks this for any hidden values. When the line passes one reading by, its answer is still compared with the true one or the one through all the readings, so no point can be left out to make a wrong line right.
- A slip in the arithmetic is never "good" either, even when the answer is inside the limit. The answer must follow from the student's own line or from the best one, to 3% (from the best line to the limit for "good", if that is smaller) and half of the last digit asked for. An answer rounded to two figures counts as well.

- In `dissolve` only the blue crystals are points of the graph (`on` in `practicals.js`), because the white powder warms the water five times as much. Its ΔH comes from the table, and the third ΔH from the two others (Hess's law). Here the thermometer shows tenths of a degree, because 5 g of the crystals cool the water by only half a degree. Two or more readings that are written down wrongly (more than 0.11 °C off) make the work "fair" at most, so reading to half a degree does not pass as good. These three answers need their sign (`sign: true`). A right number with the wrong sign is named and is at most "fair".

## Where the numbers come from

- Specific heats: water 4.18, aluminium 0.90, iron 0.45, copper 0.385, lead 0.13 J/(g °C). Freezing points: lauric acid 44, myristic acid 54, palmitic acid 63, stearic acid 69 °C. These are textbook values, rounded. School samples of stearic acid are often impure and freeze a little lower.
- Heat of dissolving at 25 °C, checked in December 2026 in the LibreTexts table: dry calcium chloride −81.3 and potassium nitrate +34.9 kJ/mol. Calcium chloride with water in its crystals behaves differently, so the page says "dry".
- Heat of dissolving copper sulphate, checked in January 2027: +11.7 kJ/mol for CuSO₄·5H₂O and −66.5 kJ/mol for CuSO₄, so −78.2 kJ/mol for CuSO₄ + 5H₂O → CuSO₄·5H₂O (allen.in and other exam collections, which all give the same three values). Molar masses 249.7 and 159.6 g/mol.
- Solubility: about 20 g of CuSO₄ in 100 mL of water at 20 °C, and 32 g of CuSO₄·5H₂O at 0 °C. So 16 g and 25 g, the most on the bench, dissolve.
- The method follows Experiment 3.1 of the NCERT laboratory manual for Class 12 (read as a web copy): a beaker in a bigger one with cotton wool, the calorimeter constant first, then 100 mL of water and the weighed salt. CBSE 2026-27 lists "Enthalpy of dissolution of Copper Sulphate or Potassium Nitrate" for Class 12.
- The method for the freezing point follows the Royal Society of Chemistry's experiment with stearic acid: a reading every half minute or minute while the tube cools in air.

## Settings and guesses to confirm

- How fast the beaker and the tube lose heat: 0.62 W and 0.06 W for each °C. 200 mL of water with a lid needs 16 minutes to lose half of its difference from the room. Without a lid it loses heat 1.7 times as fast.
- Latent heats of 181 to 209 J/g for the acids and 190 J/g for the wax.

- How fast the copper sulphate dissolves (most of it in 15 s) and how fast the beaker in cotton wool loses heat (1.2% of the difference from the room every minute, as with the copper cup).
- The heat that the beaker takes in, 30 to 90 J for each °C: a glass beaker of 40 to 110 g has about that much.

## Simplified

- The liquid never cools below its freezing point before it starts to freeze. A real sample can dip a little and jump back.
- Everything in a cup or tube has one temperature.
- The solution of copper sulphate counts as 100 g of water. The salt itself is left out, as in school books.
- The copper cup takes in 38 J for each °C. The thermometer and the stirrer are left out.

## Languages

English was written first. The other nine are machine drafts and need a science teacher who teaches in that language. The tests check that every line is there and that its numbers and blanks match. Each line was also checked by script for the right word for every quantity, material and piece of glass it names.
