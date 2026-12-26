# Liquid pressure and flow: notes

`node pressure-lab/build.js` makes `dist/pressure-lab.html` (one offline file). `node --test pressure-lab/test/*.test.js` runs the tests.

- `src/kernel.js`: the physics of the six benches. No page code and no text.
- `src/practicals.js`: the benches in time, the four practicals, their hidden values, the set-up checks and the marking. Messages are returned as keys.
- `src/draw.js`: the pictures and the round window with the scale, on a phone and on a wide screen.
- `src/app.js`: the controls, the graph, the puzzles and Practical Mode.

## The physics

g = 9.8 N/kg and water is 1000 kg/m³, so 1 cm of water gives 98 Pa.

- **Pressure under a liquid**: p = ρ g h. The U-tube holds water, so the levels differ by h × ρ ÷ 1000. It shows the pressure of the liquid only, not that of the air above it.
- **U-tube with two liquids**: both arms are equally wide. When a column of l cm stands on the water, the meeting line sinks by l × ρ ÷ 2000 and the water on the other side rises as much.
- **Hare's apparatus**: the shut-in air (a bottle of 500 mL and two tubes of 0.3 cm²) follows Boyle's law. It grows by the pull of the syringe and shrinks by the liquid that has climbed in.
- **Can with holes**: v = √(2 g d), and the water lands 2 √(d × height of the hole) from the can. The can is kept full.
- **Pipe**: v = flow ÷ area, and the level over each part is lower than in the tank by v² ÷ 2g. The tap is behind the pipe, so the levels are close to the tank level when little water runs.
- **Two balls**: the pull is 0.3 × ½ρv² on the face of the ball. The 0.3 is a guess. Many books explain this only by "fast air has a low pressure". The bending of the stream round the balls is part of the real reason, so the lab says only what can be measured: the pressure beside the stream is lower than in the still air outside. It gives no number for this pressure, because ½ρv² would be wrong for air blown into the open, and it says on the bench and at the foot of the page that the strength of the pull is a guess.

Left out: friction, surface tension, the stiffness of the rubber skin and the small fall of the level in Hare's beakers. The lab says that friction is left out. The pictures are not all to scale.

## How a practical is marked

- All four have five steps: predict, read one scale, take readings, lay a line through zero, work out the answer.
- Good and fair: 3 and 6% for the density and the relative densities, 4 and 8% for the speed. A result is "good" only when the line, the readings and the arithmetic are right too. An answer rounded to two figures counts as well, so 1.54 written as 1.5 gets no note about the arithmetic. It must still lie within the limit for "good" itself. When only the rounding took it out of that limit, the feedback says so and asks for three digits.
- Named mistakes: two readings in each other's place, a number written down wrongly, a line that does not fit the points, and an answer that does not follow from the line.
- The line counts as right when it is at most 8% of the height of the graph away from the best line, at the last point. If the answer that the line gives is not even "fair", the limit is 2% (the same rule as in all labs, #107). One misread value may be left out for this, so a line that rightly passes it by is not blamed. (The misread value itself still makes the result "fair" at most.) A ring that was never moved is always further away, so the result is "fair" at most, also when the answer comes from the readings alone.
- Hidden values: density 800 to 1250 kg/m³ but at least 40 away from water, relative density 0.78 to 0.90 in the U-tube and 1.15 to 1.30 with Hare's apparatus, narrow part 7.0 to 9.0 mm. Common salt in water reaches only about 1.20, so the liquid in Hare's apparatus is called unknown and not a salt solution.
- With Hare's apparatus the beakers stand at 9 to 13 cm on the ruler, so that T₁ ÷ T₂ is not the relative density. An answer that fits the marks themselves counts as wrong arithmetic, and the feedback says what to take away (`raw`, `ways`, text `fbRaw`). An answer within 1% of a right way of working is never blamed, because a slope is read roughly. So T₁ ÷ T₂ with two decimals is still "good" about once in a hundred, and rounded to 1.2 about once in three, because 1.2 is then also the right answer rounded.
- `settle` moves the asked difference of levels in the pipe practical away from every row of the table, so that the speed of the nearest row is not the answer.
- Known limit: a speed worked out from √(2 g u) in place of the graph is right, because the bench has no friction.

## Where the numbers and facts come from

- Hare's apparatus with six pairs of heights, a graph and its slope: WAEC Physics 3, 2019, waeconline.org.ng.
- A Venturi meter for "pressure falls as the speed grows", steady flow and a level pipe: Vedantu, on the CBSE activity. The demonstration itself: University of Melbourne, "Venturi flow meter".
- The middle hole sends its water furthest, 2 √(h₁ h₂): MIT Technical Services Group, demonstration PR8.
- Why "fast air, so low pressure" is not the whole reason when air is blown between two things: University of Maryland, lecture demonstration F5-03.
- Densities: physics.info, "Density" (ethanol 789, kerosene 810, olive oil 918, glycerine 1260). Strong salt water, 1150, is the value of the lab "Springs and fluids", under the limit of 1200 for salt that no longer dissolves.
- Reading page about the air that pushes: a pump at the top manages about 7 to 8 m in practice, not 10.3 m (KNF, "Understanding suction height", found by the independent review).
- Not from a source: the sizes on the benches, the volume of the bottle, and the range of the flow.

## In the exam lists

- CBSE Class 11: `pipe` (activity: pressure falls as a fluid runs faster).
- WAEC: `utube` and `hare`.
- KCSE: `depth` (pressure in liquids) and `pipe` (Bernoulli's effect).
- The names come from the list of practicals for this project. They were not compared with the official WAEC and KCSE syllabuses.

## Languages

All texts except English are machine drafts. No native speaker or science teacher has read them. In Arabic, a formula is one left-to-right piece: the marks U+2066 and U+2069 in `strings.json` do that, also round a value that is put in later.
