# Counting plants in a field: notes

`node quadrat-lab/build.js` makes `dist/quadrat-lab.html` (one offline file). `node --test quadrat-lab/test/*.test.js` runs the tests.

- `src/kernel.js`: the field, the line from the tree and all counting. No page code and no text.
- `src/practicals.js`: the three practicals, their hidden values, the set-up checks, the graph and the answers. Messages are returned as keys.
- `src/draw.js`: the map, the close-up of the frame, the light meter and the pictures for setting up.
- `src/app.js`: the controls, the graph and Practical Mode. It follows `plants-lab/src/app.js`.

## The rules behind the benches

- **The field** is 20 m by 20 m, so it has 400 squares of 1 m². Every plant has its own place. The values for the whole field come from counting all of them, not from a formula.
- **Patterns.** By chance: each plant falls anywhere. In groups: nine patches about 1.2 m wide. Beside the path: many near the left edge, few further in.
- **Which plants count.** A plant counts when its middle, the dark dot, lies inside the frame. No middle lies closer than 4 cm to a line that a frame can lie on, so no count is doubtful. Another common rule counts plants on two sides of the frame only; a viva answer names it.
- **By lot.** Two random numbers give the lower left corner. The same square never comes twice.
- **The line from the tree.** Light rises from about 9 to 79 klx in an S-shaped curve. Cover grows in a straight line with the light, with small differences from place to place. A small square counts as covered when more than half of it is green; none is close to half.

## How a practical is marked

- Density and frequency depend on the luck of the draw. So the result is not compared with a fixed percentage. It is good when it lies within two standard errors of the whole field for that number of squares (with the correction for a field of 400 squares). About 95 of 100 honest samples do; a test checks it.
- A sample outside that range with correct counts and sums is never called wrong. The feedback says that it was chance.
- The feedback names each square written down wrongly, an answer that does not follow from the student's own table, and a line or bar that does not fit it.
- Line from the tree: good and fair are 7 and 14% of the light at half cover. A light reading may be 2.6 klx off (half of a small division). The covered squares must be exact.
- "Good" also needs the student's own drawing (`away` in `src/practicals.js`): the level line at most 6% or 0.5 from the last mean, each bar at most 4 points from its height, and the sloping line at most 8% of the height of the graph from the best one, with an answer that is at least "fair". A line within 2% of that height is always close enough, because a finger on a small phone hardly lays it better. `start()` puts the rings elsewhere. When the line passes one reading by, its answer is still compared with the true one or the one through all the readings, so no point can be left out to make a wrong line right.
- A slip in the arithmetic is never "good" either. The result must follow from the student's own table or line, to 3% and half of the last digit asked for, a percentage to 1 point. An answer rounded to two figures counts as well.
- In a teacher's test every student gets the same field but draws other squares. So their results differ, as they should.

## Sources

- CBSE Class 12 biology syllabus 2026-27: "Study the plant population density by quadrat method" and "Study the plant population frequency by quadrat method".
- Ten squares of 1 m by 1 m, density as plants for each square and percentage frequency as squares with the plant ÷ all squares × 100: the usual school instructions in India. The Field Studies Council (UK) also asks for at least ten quadrats. SAPS (UK) says that throwing a quadrat is not random.

## Settings and guesses to confirm with a biology teacher

- Plants on 1 m²: 6 to 14 in the density practical; 2, 2, 0.7 and 0.3 in the frequency practical.
- Light: 8 klx under the tree and 80 klx in the open. The plant covers half of the ground at 36 to 52 klx, which suits a plant that needs much light.
- Many Indian schools have no light meter or field near by. The practical on paper needs only four sticks and string.

## Simplified

- Plants are single and easy to tell apart. In a real field they overlap, and grasses and creeping plants have no clear middle.
- Only light sets the cover on the line. The feedback and a viva answer say that this graph alone does not prove a cause.
- Frequency depends on the size of the frame. The practical uses 1 m by 1 m only; Explore Mode has 0.5 m and 2 m as well.

## Languages

English was written first. The other nine are machine drafts and need a science teacher who teaches in that language. The tests check that every line is there and that its numbers and blanks match.
