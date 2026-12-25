# Reaction rate lab: notes

`node rates-lab/build.js` makes `dist/rates-lab.html` (one offline file). `node --test rates-lab/test/*.test.js` runs the tests.

- `src/kernel.js`: the chemistry. Sulfur, gas and starch at any moment, from the amounts, the temperature and the time. No page code and no text.
- `src/practicals.js`: the four practicals, their hidden values, the set-up checks, the best line and the answers. Messages are returned as keys.
- `src/draw.js`: the pictures, on a phone and on a wide screen.
- `src/app.js`: the clock, the controls, the graph and Practical Mode. It follows `sound-lab/src/app.js`.

## The chemistry

- **Cross.** Na₂S₂O₃ + 2HCl → 2NaCl + H₂O + SO₂ + S. The rate goes with the thiosulfate. The cross is gone when 0.0015 mol/L of sulfur is there, which is less than 5% of what could form, so the amounts have hardly changed by then. The cloudiness goes with the square of the sulfur. At the marked moment 1% of the cross is left, and 6% later nothing at all.
- **Gas.** CaCO₃ + 2HCl → CaCl₂ + H₂O + CO₂, with marble left over. The acid alone sets the final volume: 25 mL of 0.3 mol/L gives 90 mL at 20 °C. The rate goes with the acid that is left, and doubles from large to medium and from medium to small chips.
- **Enzyme.** Warmth speeds amylase up (40 kJ/mol) and also unfolds it for good (200 kJ/mol). Both tubes stand in the bath for 3 minutes before they are mixed. Iodine stays orange-brown when 5% of the starch is left.

## How a practical is marked

- The clock runs only while the page is looked at. Pausing it stops the reaction too, which no real clock can do.
- The feedback names each reading where the clock was stopped more than 10% too early or too late (14% for the drops of iodine, which come every 10 s), and each value that was written down wrongly.
- Then it compares the student's line with the best line for the same points, and the arithmetic with both: an answer that follows from either line is right.
- A student who always stops a little early or late still gets the right activation energy. A test checks this.
- "Good" also needs the student's own line, even when the answer is worked out from the readings without it. A sloping line may be at most 8% of the height of the graph from the best one, at the first and the last point. The upright line for the enzyme, and the line that leaves zero with the curve of the gas, may be as far off as a fair answer. The answer that the line gives must also be at least "fair", beside the best line's answer or the true one, because a line near every point can still be tilted too far. A line within 2% of that height is always close enough, because a finger on a small phone hardly lays it better. A line that is close to the best one through all the readings but one is fine too, because a student may rightly pass by a slip. `start()` puts the rings far from every possible answer, so work with rings that were never moved is never "good". `shared/test/lines.test.js` checks this for any hidden values. When the line passes one reading by, its answer is still compared with the true one or the one through all the readings, so no point can be left out to make a wrong line right.
- A slip in the arithmetic is never "good" either, even when the answer is inside the limit. The answer must follow from the student's own line or from the best one, to 3% and half of the last digit asked for. An answer rounded to two figures counts as well.

## Settings and guesses to confirm

Teaching settings, not measured by us:

- 50 mL of 0.2 mol/L thiosulfate with 5 mL of acid at 20 °C takes 35 s. The activation energy is 52 kJ/mol, close to twice as fast for every 10 °C.
- The marble: 35 kJ/mol, and 1.8% of the acid used per second at the start for medium chips at 20 °C.
- The enzyme is fastest at 39.6 °C. Many books give 37 °C for the enzyme in saliva. It is finished by 50 °C here. Real amylase, above all from bacteria, can last longer.
- The enzyme is best at pH 7 and more than five times slower at pH 4.

## Simplified

- The acid and the thiosulfate reach the same temperature, and the mixture keeps it.
- No carbon dioxide stays dissolved in the water. The lab says so.
- The gas in the syringe is at room temperature and the plunger does not stick.
- Drops on the tile keep their colour, as the acid in the iodine stops the enzyme.

## Languages

English was written first. The other nine are machine drafts and need a science teacher who teaches in that language. The tests check that every line is there and that its numbers and blanks match. Each line was also checked by script for the right word for every substance, colour, direction and piece of glass it names.
