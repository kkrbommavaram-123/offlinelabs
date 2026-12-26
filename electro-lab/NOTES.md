# Electrolysis and separation: notes

`node electro-lab/build.js` makes `dist/electro-lab.html` (one offline file). `node --test electro-lab/test/*.test.js` runs the tests.

- `src/kernel.js`: the chemistry. What each scale shows after so many seconds. No page code and no text.
- `src/practicals.js`: the five practicals, their hidden values, the set-up checks, the best line and the answers. Messages are returned as keys.
- `src/draw.js`: the pictures, on a phone and on a wide screen, the close-ups and the pictures for setting up.
- `src/app.js`: the clock, the controls, the graph and Practical Mode. It follows `plants-lab/src/app.js`.

## The rules behind the benches

- **Cell.** E = E° − (0.05916 ÷ n) × log₁₀ of the ratio of the solutions, at 25 °C. For two metals that both give away two electrons the change for ten times is 29.6 mV. Without the salt bridge the meter shows zero. With silver the strength of the silver solution counts squared, and the readout and the graph say c₁ ÷ c₂².
- **Plate.** Mass = Q ÷ 96485 × mass for one mole of electrons. The plate is weighed dry before and after, and all of the charge goes into metal. Copper (31.8 g) and zinc (32.7 g) are too close to tell apart by mass alone, so the student also looks at the colour.
- **Water.** One hydrogen molecule for two electrons, one oxygen molecule for four. Salt water gives chlorine instead of oxygen, in the same number of molecules, but part of it dissolves. Sugar water and pure water let almost no current pass.
- **Distilling.** The vapour stays at the boiling point of the first liquid until it is almost gone, then jumps to 100 °C. Two mL come over in a minute, and 5 mL stay in the flask.
- **Crystals.** The hot tube cools towards the ice water. The first crystals show when the salt no longer fits into the water at that temperature.

## How a practical is marked

- Good and fair results: 2 and 4% for the voltage with equal solutions, 12 and 24% for the change for ten times, 4 and 8% for the mass for one mole of electrons and for its charge, 2 and 4% for the boiling point, 8 and 16% for the share, 6 and 12% for the crystals.
- The feedback names each value written down wrongly, and each tube whose clock was stopped well after the first crystals.
- The change for ten times may be typed as 29.6 or as −29.6 (`number()` in `practicals.js`), because the line falls and its slope is negative.
- The graph of the crystals is a smooth curve through the student's points. The student reads it at two temperatures.
- "Good" also needs the student's own line, even when the answer is worked out from the readings without it. A sloping line may be at most 8% of the height of the graph from the best one, at the first and the last point. The ring at the jump, and the height of each ring on the solubility curve, may be as far off as a fair answer. The answer that the line gives must also be at least "fair", beside the best line's answer or the true one, because a line near every point can still be tilted too far. A line within 2% of that height is always close enough, because a finger on a small phone hardly lays it better. A line that is close to the best one through all the readings but one is fine too, because a student may rightly pass by a slip. `start()` puts the rings far from every possible answer, so work with rings that were never moved is never "good". `shared/test/lines.test.js` checks this for any hidden values. When the line passes one reading by, its answer is still compared with the true one or the one through all the readings, so no point can be left out to make a wrong line right.
- A slip in the arithmetic is never "good" either, even when the answer is inside the limit. The answer must follow from the student's own line or from the best one, to the limit for "good", at most 3%, and half of the last digit asked for. An answer rounded to two figures counts as well.

## Where the numbers come from

- Standard potentials in V: zinc −0.76, iron −0.44, nickel −0.25, copper +0.34, silver +0.80.
- Boiling points in °C: acetone 56, methanol 65, alcohol (ethanol) 78.
- Solubility in g for 100 g of water at 0 to 90 °C: common tables for potassium nitrate, ammonium chloride, potassium chloride and sodium chloride. Potassium nitrate was checked in December 2026 (31.6 at 20 °C, 63.9 at 40 °C, 110 at 60 °C). The table in Indian class 9 books gives 32, 62 and 106.
- Molar volume of a gas: 8.31446 × T ÷ 101325 Pa.

## Settings and guesses to confirm with a chemistry teacher

- The share of chlorine that dissolves in the salt water.
- The speed of cooling, and how sharp the jump of the vapour temperature is.

## In the CBSE syllabus (chemistry, 2026-27)

Class 12: how the cell potential of a zinc and copper cell changes with concentration. Class 11: the boiling point of an organic compound, and crystallisation. The syllabus names alum, copper sulphate or benzoic acid for the crystals. This lab uses potassium nitrate, because its solubility changes most with temperature, and says so on the page.

## Simplified

- The strength of a solution is used as it is. In real strong solutions the ions act as if there were fewer of them, so real voltages differ by some mV.
- Gases are dry, and hydrogen and oxygen do not dissolve. In a real tube the oxygen is often a little less than half.
- A real distillation of alcohol and water brings over about 4% of water with the alcohol, and methanol or acetone also carry a little water. Here the first liquid comes over pure. The lab says so on the distilling bench.
- Crystals often come late in a clean tube that is not stirred. Here they come at once.

## Languages

English was written first. The other nine are machine drafts and need a science teacher who teaches in that language. The tests check that every line is there and that its numbers and blanks match.
