# Forces and moments: notes

`node forces-lab/build.js` makes `dist/forces-lab.html` (one offline file). `node --test forces-lab/test/*.test.js` runs the tests.

- `src/kernel.js`: the physics. What each scale shows, from the masses, the distances, the pulls or the angle. No page code and no text.
- `src/practicals.js`: the six practicals, their hidden values, the set-up checks, the best line or point and the answers. Messages are returned as keys.
- `src/draw.js`: the pictures, on a phone and on a wide screen, and the close-up of each scale.
- `src/app.js`: the controls, the slow pull, the graph and Practical Mode. It follows `fluids-lab/src/app.js`.

## The physics

- **Metre rule.** Principle of moments: mass × distance is the same on both sides, with g = 9.8 N/kg. The pivot stands under the balancing point of the rule, so its own weight has no turning effect. That point is not exactly at 50 cm, and the student has to read it. The rule counts as level within 1 mm of the right mark.
- **Card.** The centre of gravity is worked out from the corners of the card. A card that hangs freely turns until this point is straight under the pin. The plumb line then crosses the scale on the lower edge.
- **Knot.** Three forces at rest close a triangle, so the resultant of P and Q is as large as S and points the other way. The angle follows from the cosine rule.
- **Block.** Limiting friction F = μR. The pull grows slowly, and the block slips when the pull reaches μR. While it slides the friction is 80% of that. One pointer of the balance stays at the highest pull.
- **Roller on a slope.** The balance shows W sin θ. W cos θ presses on the board.
- **Beam balance.** The pointer goes back to its rest mark when both pans carry the same mass, to 0.05 g. The rest mark is not at the middle of the scale, and the student has to read it.

## How a practical is marked

- The rule, the block and the roller give a straight line through zero. The beam balance gives a free line: its height at zero is the box, and its slope is one ball.
- For the card the lab draws a line from each hole, and the student puts one ring where they cross. For the knot the student closes a parallelogram drawn to scale for each pair of weights, and the mean diagonal counts.
- The student's drawing is compared with the best one for the readings, and the arithmetic with the student's own drawing.
- The feedback names each value written down wrongly.
- Good and fair results: 6 and 12% for friction, 5 and 10% for the other five.

## Where the numbers come from

- Coefficients of friction of a wooden block, in Explore Mode: sandpaper 0.7, wood 0.4, glass 0.2, rollers 0.03. These are round values of a likely size, from general knowledge. Real surfaces differ widely. In Practical Mode the value is hidden, between 0.25 and 0.55.
- Balls: wood 1.6 g, glass 5.2 g, steel 16.4 g. These are balls of about 16 mm in diameter.
- The other hidden values are chosen so that all readings stay on the scales.

## In the exam lists

- CBSE Class 11 physics: beam balance, parallelogram law, limiting friction, roller on an inclined plane, and the activities on moments and on rolling friction. CBSE Class 9 science: the mechanical advantage of a lever.
- WAEC, KCSE and Cambridge IGCSE: the principle of moments and the centre of gravity. WAEC also has the coefficient of friction and the force board.
- These come from the project's table of exam practicals (December 2026). The syllabus documents were not opened again for this lab.
- Rolling friction and the mechanical advantage of a lever are free work in Explore Mode, not guided practicals.

## Simplified

- Threads have no weight. Pulleys and the roller have no friction, so the knot always comes back to the same place.
- The block slips at exactly the same pull each time. At a real bench the pulls differ, so students need the mean of several.
- Friction does not depend on the area that touches or on how long the block has rested.
- The card is equally thick everywhere, and the holes take nothing away from its mass.
- The beam balance has arms of equal length and exact weights, and air does not lift the bodies.

## Languages

English was written first. The other nine are machine drafts and need a science teacher who teaches in that language. The tests check that every line is there and that its numbers and blanks match.
