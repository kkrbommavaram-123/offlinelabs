# Forces and moments: notes

`node forces-lab/build.js` makes `dist/forces-lab.html` (one offline file). `node --test forces-lab/test/*.test.js` runs the tests.

- `src/kernel.js`: the physics. What each scale shows, from the masses, the distances, the pulls or the angle. No page code and no text.
- `src/practicals.js`: the six practicals, their hidden values, the set-up checks, the best line or point and the answers. Messages are returned as keys.
- `src/draw.js`: the pictures, on a phone and on a wide screen, and the close-up of each scale.
- `src/app.js`: the controls, the slow pull, the graph and Practical Mode. It follows `fluids-lab/src/app.js`.

## The physics

- **Metre rule.** Principle of moments: mass × distance is the same on both sides, with g = 9.8 N/kg. The pivot stands under the balancing point of the rule, so its own weight has no turning effect. That point is 1.5 to 2.2 cm away from 50 cm, and the student has to read it. This is more than for most real rules. It makes a student who measures from 50 cm get another answer. In Explore Mode, some choices need the lighter mass beyond the end of the rule, and the lab says so. The rule counts as level within 1 mm of the right mark.
- **Card.** The centre of gravity is worked out from the corners of the card. A card that hangs freely turns until this point is straight under the pin. The plumb line then crosses the scale on the lower edge.
- **Knot.** Three forces at rest close a triangle, so the resultant of P and Q is as large as S and points the other way. The angle follows from the cosine rule.
- **Block.** Limiting friction F = μR. The pull grows slowly, and the block slips when the pull reaches μR. While it slides the friction is 80% of that. One pointer of the balance stays at the highest pull.
- **Roller on a slope.** The balance shows W sin θ. W cos θ presses on the board.
- **Beam balance.** The pointer goes back to its rest mark when both pans carry the same mass, to 0.05 g. The rest mark is not at the middle of the scale, and the student has to read it.

## How a practical is marked

- The rule, the block and the roller give a straight line through zero. The beam balance gives a free line: its height at zero is the box, and its slope is one ball.
- For the card the lab draws a line from each hole, and the student puts one ring where they cross. For the knot the student closes a parallelogram drawn to scale for each pair of weights, and the mean diagonal counts.
- The student's drawing is compared with the best one for the readings, and the arithmetic with the student's own drawing. For the knot, the feedback names the pairs of loads whose ring is off.
- The feedback names each value written down wrongly.
- Good and fair results: 6 and 12% for friction, 7 and 14% for the beam balance, 5 and 10% for the other four. A line drawn 2 pixels off on a small phone changes the mass of one ball by up to 5%.
- A result is "good" only when no reading was written down wrongly and the arithmetic follows from the student's drawing or from the best one (to 3% and the rounding; an answer rounded to two figures counts, such as 110 g for 106 g). Otherwise it is "fair" at most. In the metre rule practical, an answer that fits distances from 50 cm, and none from the balancing point, is also named and "fair" at most.
- The student's own drawing must lie close to the readings too, also when the answer is worked out from the readings without it. "Close" means at most 8% of the height of the graph away: for a line at the first and the last point, for the card and the knot at each ring. The answer that the drawing gives must also be at least "fair", beside the best drawing's answer or the true one, because a line near every point can still be tilted too far. A line within 2% of that height is always close enough, because a finger on a small phone hardly lays it better. A line close to the best one through all the readings but one is fine too, because a student may rightly pass by a slip. So work with rings that were never moved is never "good". When the line passes one reading by, its answer is still compared with the true one or the one through all the readings, so no point can be left out to make a wrong line right.
- The rings start outside every possible answer. X is never within 5 g of 100 g, and x and y of the card differ by more than 8%, so that a slope the wrong way up, or swapped answers, cannot pass as right.
- The loads of the knot are so large that √(P² + Q²), without the angle, is above every hidden weight. The loads used until December 2026 (2.5 + 2.5, 2 + 3, 3 + 3 N ...) stay in the list, because saved work names them by their place.

## Where the numbers come from

- Coefficients of friction of a wooden block, in Explore Mode: sandpaper 0.7, wood 0.4, glass 0.2, rollers 0.03. Wood on wood agrees with OpenStax University Physics 6.2 (0.5 at rest, 0.3 sliding) and the Engineering Toolbox (0.25 to 0.5), and rolling friction with an example of 0.02 at Vedantu. No source was found for wood on glass and wood on sandpaper: they are estimates. Real surfaces differ widely. In Practical Mode the value is hidden, between 0.25 and 0.55.
- Balls: wood 1.6 g, glass 5.2 g, steel 16.4 g. These are balls of about 16 mm in diameter, worked out from the densities.
- The other hidden values are chosen so that all readings stay on the scales.
- Reading page about the centre of gravity: a high jumper's can pass below the bar (Scientific American, "The Physics of the Olympic High Jump"); that of a person who stands lies in the pelvis, at about 55% of the height (Physiopedia; University of Oklahoma).

## In the exam lists

- CBSE Class 11 physics: beam balance, parallelogram law, limiting friction, roller on an inclined plane, and the activities on moments and on rolling friction. CBSE Class 9 science: the mechanical advantage of a lever.
- WAEC, KCSE and Cambridge IGCSE: the principle of moments and the centre of gravity. WAEC also has the coefficient of friction and the force board.
- Checked in December 2026. Official documents: CBSE Physics XI and Science IX for 2026-27 (cbseacademic.nic.in; experiments 5, 6, 9, 10, activities 2 and 4; Class 9 practical 11), and Cambridge IGCSE 0625 for 2026 to 2028 (1.5.2 and 1.5.3). WAEC and KCSE only from copies on other sites (myschool.ng, advance-africa.com) and from WAEC's reports on the papers of 2017 and 2020 (waeconline.org.ng).
- Rolling friction and the mechanical advantage of a lever are free work in Explore Mode, not guided practicals.

## Known limits

- Metre rule: an answer worked out from 50 cm that ends in 0, such as 150 g, can still be "good" when the right answer, such as 145 g, may be rounded to it. In a simulation this was at most 2% of the students who forgot the balancing point and gave whole grams, and about one in six of those who also rounded to two figures.
- Roller: F divided by the angle in radians, in place of its sine, is mostly "good", because the two are nearly equal.

## Simplified

- Threads have no weight. Pulleys and the roller have no friction, so the knot always comes back to the same place.
- The block slips at exactly the same pull each time. At a real bench the pulls differ, so students need the mean of several.
- Friction does not depend on the area that touches or on how long the block has rested.
- The card is equally thick everywhere, and the holes take nothing away from its mass.
- The beam balance has arms of equal length and exact weights, and air does not lift the bodies.

## Languages

English was written first. The other nine are machine drafts and need a science teacher who teaches in that language. The tests check that every line is there and that its numbers and blanks match.
