# Motion and oscillation: notes

`node motion-lab/build.js` makes `dist/motion-lab.html` (one offline file). `node --test motion-lab/test/*.test.js` runs the tests.

- `src/kernel.js`: the physics. How fast everything moves, and what each scale and timer shows. No page code and no text.
- `src/practicals.js`: the ten practicals, their hidden values, the set-up checks, the best line and the answers. Messages are returned as keys.
- `src/draw.js`: the pictures, on a phone and on a wide screen, and the close-up of each scale.
- `src/app.js`: the controls, the film, the stopwatch, the graph and Practical Mode.

It is a lab of its own because the Fluids lab, where a spring already hangs, has too little room left below 300,000 bytes.

## The physics

g = 9.8 N/kg everywhere. The tests follow the bodies step by step under their forces and compare the times and places with these formulas.

- **ramp**: a body that rolls gets a = g sin θ ÷ (1 + I ÷ mr²): 5/7 of g sin θ for a solid ball, 3/5 for a hollow one, 1/2 for a ring. From rest, the speed at the flag is 2s ÷ t.
- **ticker**: the trolley already moves at the first clear dot. The mean velocity of a piece of tape is its velocity in the middle of its time.
- **trolley**: mg − f = Ma, where M is the trolley with all the weights, on it and on the hanger. The card is 5 cm wide, and v² ÷ 2D differs from a by less than 0.1%.
- **coin**: friction pulls the coin with at most μg. The card slips away when it is pulled harder than that. The coin falls into the glass if it has moved no more than 3 cm by then. Only free work.
- **shot**: R = v² sin 2θ ÷ g, landing at the height of the start.
- **double**: on each board the ball loses c × weight × cos θ × way. The left board stands at 10°. The kept share of the height is (1 − c cot 10°) ÷ (1 + c cot θ).
- **drop**: v² = 2gh, and the gate is dark for d ÷ v.
- **spring**: T² = 4π²(m + a third of the spring) ÷ k. The line therefore does not go through zero.
- **tube**: T² = 4π²m ÷ (ρAg), which is 4π² × depth ÷ g.
- **whirl**: Mg = mω²r. With r along the string this stays right although the string slopes down.
- **rule**: a rule of length L and thickness w that rolls on a pipe of radius r: T² = 4π²(L² + 4w²) ÷ (12g(r − w/2)). The middle of the rule is w/2 above the pipe, which adds 3w² to the L² + w² of a rule that turns about its middle. The student leaves out 4w², which is about 0.1% of L² or less.
- **whirl**, string let go: the bung goes straight on at the speed it had. The page watches it for the time of one more turn.

## How a practical is marked

- Seven practicals give a line through zero, and `ticker`, `trolley` and `spring` any straight line. The student drags one ring or two.
- The answer is compared with the hidden value, and the arithmetic with the student's own line or with the best one (to 2% and the rounding). An answer rounded to two figures counts as well, so 16.5 written as 17 gets no note about the arithmetic. It must still lie within the limit for "good" itself. When only the rounding took it out of that limit, the feedback says so and asks for three digits. The student may also work with the places of the rings as the page prints them, with fewer decimals. The feedback names each reading that was written down wrongly, each run where the swings were counted wrongly (with the number that was timed), and each run where the watch was stopped more than 0.35 s off.
- In `ramp` the watch starts by itself, so a hand that is always late is not balanced by a late start. When the watch was stopped more than 0.1 s late or early on average (0.05 s when the answer is not good), the feedback says so, says what it does to the answer, and advises the slow film. This does not lower the mark by itself.
- Good and fair results: 8 and 16% for `ramp`; 7 and 14% for `spring` and `tube`; 6 and 12% for `ticker`, `whirl` and `rule`; 4 and 8% for `trolley`; 3 and 6% for `shot`, `double` and `drop`. A result is "good" only when none of these mistakes was made.
- 1,000 simulated careful students in each practical, who start and stop the watch with a scatter of 0.08 s, got "good" in the six practicals without counting, except for up to 3 in 1,000 on the ramp. In `spring`, `tube`, `whirl` and `rule` 0.4 to 2.5% got only "fair", never "poor", because a hand on a watch can slip.
- One swing too few in a very fast swing (less than 0.42 s) is not always named, because it cannot be told from a hand that was 0.3 s off. The answer is still not "good".
- "Good" also needs the student's own line, even when the answer is worked out from the readings without it. The line may be at most 8% of the height of the graph from the best one, at the first and the last point. The answer from the student's own line must also be at least fair, beside the true one or the one from the best line. A line within 2% is always close enough, because a finger hardly lays it better. A line that is close to the best one through all the readings but one is fine too, because a student may rightly pass by a slip. The slip itself is named, and the result is then not "good". When the line passes one reading by, its answer is still compared with the true one or the one through all the readings, so no point can be left out to make a wrong line right.
- The rings start far from every possible answer, so rings that nobody has moved are never marked as good.
- The hidden values keep away from places where a wrong way gives the right number. In `ticker` a is 0.6 to 0.9 m/s² (at 1, the slope upside down is right too) and u is 0.35 to 0.5 m/s (with a small u, the speed at the end is a; with a near u, the speed at the start is a). In `trolley` M is 1.1 to 1.5 kg (at 1 kg, the slope upside down and F × a are right too). In `spring` the spring has 75 to 95 g, which is a lot and fits only a wide spring: a third of it must shift the line so far that one point, or a line through zero, does not give k. A test tries these ways on 300 sets of values each.
- Known and left: on the bobbing tube a watch that is stopped about 0.3 s late can look like a swing that was counted wrongly, and is then named as one. A line laid 2% of the height of the graph away from the points gets only "fair" in up to 40 of 100 cases in `ticker`, `trolley`, `spring`, `double` and `drop`.

## Where the numbers and facts come from

- 5/7 g sin θ for a solid ball: LibreTexts, General Physics I, 44.2. The solid ball wins, then the hollow ball, then the ring: S. Lototsky, "Rolling down a ramp" (USC).
- Ticker-timers with 50 or 100 dots a second, and leaving out the first dots: University College Cork, Leaving Certificate experiments, "Measurement of acceleration".
- A third of the mass of the spring: arXiv 1208.1126.
- Loaded test tube, with the time of 10 swings: WAEC 2017, Physics practical (waeconline.org.ng).
- Rule on pipes, half a metre long, five swings: KCSE 2020 Physics Paper 3, question 2B, in an unofficial copy (advance-africa.com). The formula was worked out here and checked step by step in the tests.
- Double inclined plane: the CBSE Class 11 activity, in a copy of the NCERT text (learncbse.in).
- Whirled bung, with a mark below the tube: the search results of the Institute of Physics (TAP 225) and Save My Exams. The pages themselves were not read.
- Densities at 20 °C: ethanol 0.79, water 1.00, water with 20% salt 1.15 and glycerol 1.26 g/cm³, from Simon Fraser University, "Density of common fluids".
- Reading page about springs: astronauts on the Space Station find their mass from the bounces on a Russian device with a spring; the American one measures an acceleration (Space.com, "How do astronauts weigh themselves in space?"; Science News).
- Not from a source: the sizes and masses on the benches, the friction, how far the coin may slide, and the scatter of a hand on a watch.

## In the exam lists

- CBSE Class 11: projectile, and the double inclined plane. CBSE Class 9: motion graphs, the second law, and the conservation of energy.
- WAEC: ticker-timer, loaded spring, loaded test tube. KCSE: velocity and acceleration, Newton's laws and inertia, circular motion, and the rocking rule.
- WAEC and KCSE were compared only with the list of practicals for this project and with unofficial copies, not with the official syllabus.

## Simplified

- The air slows nothing, and swings do not die away. The lab says so.
- The liquid that moves with the tube is left out. In a real liquid the time is longer, so the density comes out too small.
- The friction of the string on the glass tube of the bung is left out.
- The pictures are not all to scale. Fast runs can be filmed slowly, and the stopwatch follows the film.

## Languages

English was written first. The other nine are machine drafts and need a science teacher who teaches in that language. The tests check that every line is there and that its numbers and blanks match.
