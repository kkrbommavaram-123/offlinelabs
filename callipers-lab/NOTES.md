# Callipers and screw gauge: notes

`node callipers-lab/build.js` makes `dist/callipers-lab.html` (one offline file). `node --test callipers-lab/test/*.test.js` runs the tests.

- `src/kernel.js`: the physics. What each scale shows, how a curved glass lifts a screw, how a drop spreads and how squares are counted. No page code and no text.
- `src/practicals.js`: the bench, the six practicals, their hidden values, the set-up checks and the answers. Messages are returned as keys.
- `src/draw.js`: the pictures and the window with the scales, on a phone and on a wide screen.
- `src/app.js`: the controls, the puzzles and Practical Mode. There is no graph, so a practical has four steps.

## The physics

- **Two scales**: every instrument shows size + z in steps of 0.01 (cm for the callipers, mm for the others). z is the zero error, or the reading on flat glass, or the left edge of the drop. The main scale gives whole steps, the second scale the hundredths.
- **Vernier**: 10 steps of the vernier are 9 mm long. With a negative zero error the line that meets is 10 − error, so the lab asks for (10 − line) × 0.01 cm. The screw gauge does the same with 100 or 50 lines.
- **Spherometer**: h = R − √(R² − r²) with r = l ÷ √3, and so R = l² ÷ (6h) + h ÷ 2 exactly.
- **Oil**: the drop is a ball, V = π d³ ÷ 6. The patch is a flat disc of the same volume, t = V ÷ (π D² ÷ 4).
- **Sheet**: squares that are more than half covered count, others do not. An outline is used only when no square is between 40 and 60% covered and the count comes within 2.5% of the true area.

## How a practical is marked

- A thing is not the same everywhere, so the readings differ by 0.01 or 0.02. The differences add up to zero: the mean of all places is the true value. Two readings of each quantity are enough, but all three sides between the legs are needed.
- Good and fair: 0.015 and 0.031 for a length read on two scales (0.02 and 0.041 for h, 0.01 and 0.021 for the drop), 5 and 8% for the cylinder, 3 and 6% for the beaker, 6 and 10% for the sheet, 4 and 8% for R, 8 and 16% for the film.
- An answer is "good" only when nothing else is wrong. Named mistakes: zero error left in or used the wrong way round, a line of 0.5 mm missed, the outer jaws for an inner diameter, a diameter used as a radius, mixed units, a missing or wrong 6 in the formula of the spherometer.
- The arithmetic may be off by 1.5%, or by the rounding: R to 1 cm, the cylinder to 1 cm³, the film to 0.1 nm and the sheet to 0.1 cm³ all pass. A calculated answer rounded to two figures counts as well (150 cm³ for 146 cm³ in the beaker). When only the rounding took it out of the limit for "good", the feedback says so and asks for three digits. The measured lengths have to show what the instrument can read.
- The wide rounding (1 cm, 1 cm³, 0.1 nm, 0.1 cm³) counts only for an answer that really is a whole number of these steps. It used to count for every answer near enough, and so let 5% of wrong arithmetic pass.
- The hidden sizes keep away from places where a wrong way gives the right number: the cylinder is 2.2 to 3.4 cm wide (at 2 cm, D ÷ 2 needs no square), the beaker is always deeper than it is wide, the metal sheet is thinner than the wire, and the sheet of the `lamina` is at least 1.2 mm thick (at 1 mm, t can be left out). A test tries these ways.
- Known and left: in `lens`, h ÷ 2 is only 0.2 to 1.1% of R, so leaving it out or taking it away can still be "good". Left in mm it is named when it matters, but an answer rounded to a whole cm can hide it. A zero error that is left in only the volume is not named when it changes the volume by less than 1.5%.
- A wrong count of squares is named only as a reading that differs from the lab's.

## Where the numbers and facts come from

- The four instruments, zero error with its sign, pitch and least count, backlash, thickness at five places, squares more than half covered, h, l as a mean of three sides, and R = l² ÷ (6h) + h ÷ 2: NCERT Laboratory Manual Physics XI, chapter 2 (copy on selfstudys.com). A positive error is subtracted and a negative one added: also BIT Mesra, "Errors". Same formula: Vedantu, "Spherometer".
- In the CBSE list 2025-26: class XI section A, experiments 1 to 4.
- Oil drop of olive oil on dusted water, a patch about 20 cm wide: schoolphysics.co.uk. A film of about 2 nm (20 Å): Physics Today 67(6), 43, on Franklin and Rayleigh. A drop of 0.12 mm³ on 60000 mm², about 2 nm: esomake.co.ke, "Measurement 2, Form two".
- Hair: 17 to 181 µm in hypertextbook.com, most of it 60 to 80 µm. The lab uses 0.07 mm.
- Lycopodium burns fast when it is mixed with air: Wikipedia, "Lycopodium powder". Keeping it out of the lungs is ordinary care with fine dust, not from a source.
- Not from a source: the sizes on the benches, zero errors up to 0.06, and a lens with lines of 0.01 mm for the drop. Many schools can read the drop only to 0.1 mm, and the lab says so.

## In the exam lists

- CBSE Class 11: `rod` and `beaker` (diameter, depth and volume), `wire` (wire and sheet), `lamina`, `lens`.
- WAEC and KCSE: `rod`, `beaker` and `wire`. KCSE: `oil`.
- WAEC and KCSE were compared only with the list of practicals for this project and with unofficial pages, not with the official syllabus.

## Simplified

- One line of the vernier meets, or 0 and 10 together: then the line is 0, and the lab refuses 10. On a real one two lines next to each other may look equally good, and the lab says so.
- The jaws and the screw stop when they touch. Nobody can press too hard, and backlash is only told, not shown.
- The oil spreads into a disc with small differences in width, never into a ragged patch, and the film is taken to be one molecule thick.
- The instruments are not all drawn to scale. The window with the scales is, except that the newest line on the sleeve or under the disc stands a little clear of the edge, so that it can be seen.

## Languages

English was written first. The other nine are machine drafts and need a science teacher who teaches in that language. The tests check that every line is there and that its numbers and blanks match.
