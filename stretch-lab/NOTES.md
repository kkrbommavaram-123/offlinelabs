# Stretching and bending: notes

`node stretch-lab/build.js` makes `dist/stretch-lab.html` (one offline file). `node --test stretch-lab/test/*.test.js` runs the tests.

- `src/kernel.js`: the physics of the three benches. No page code and no text.
- `src/practicals.js`: the benches in time, the four practicals, their hidden values, the set-up checks and the marking. Messages are returned as keys.
- `src/draw.js`: the pictures, the window with the scale and the spirit level, on a phone and on a wide screen.
- `src/app.js`: the controls, the graph, the puzzles and Practical Mode.

## The physics

g = 9.8 N/kg. Young's modulus Y in GPa.

- **Wire**: Δl = g m L ÷ (A Y). With L in m, A in mm² and Y in GPa this comes out in mm. The micrometer screw lifts one end of a spirit level until the bubble is in the middle (Searle's apparatus). One turn is 1 mm and the drum has 100 lines.
- **Rule clamped at one end**: δ = W L³ ÷ (3 Y I) at the end, with I = b d³ ÷ 12.
- **Rule on two knife edges**: δ = W L³ ÷ (48 Y I) = W L³ ÷ (4 b d³ Y) in the middle.
- **Its own weight**: w L⁴ ÷ (8 Y I) at a clamped end. On knife edges 5 w L⁴ ÷ (384 Y I) − w a² L² ÷ (16 Y I), where a is the part that stands out on each side. The pointer shows it, so it has to be read without the load too.
- Y used in Explore Mode: steel 200, copper 120, brass 100, aluminium 70 and wood 11 GPa. Densities of the rules: wood 700, aluminium 2700, steel 7850 kg/m³.

Left out: the elastic limit (everything goes back, and the lab says so on the site), creep, the play of the screw, and the small change of the lever arm when a rule bends far. The largest sag is an eighth of the length. The pictures show stretch and bending larger than they are.

## How a practical is marked

- All four have five steps: predict, read one scale, take readings, lay a line, work out the answer.
- Good and fair: 4 and 8% for `wire`, `end` and `middle`, 3 and 6% for `span`. A result is "good" only when the readings and the arithmetic are right too. The lab asks for three digits. An answer rounded to two digits is never called wrong arithmetic, but it can leave the 4%. The feedback then says that the rounding did it.
- Named mistakes: two readings in each other's place, a number written down wrongly, a line that does not fit the points, and an answer that does not follow from the line.
- The student's own line must lie close to the points too: at the first and the last point at most 8% of the height of the graph away from the best line, and the answer that it gives must be at least "fair", beside the best line's answer or the true one. A line within 2% of the height is always close enough, because a finger on a small phone hardly lays it better. With more than three readings it may also be the best line through all the readings but one, because a student is right to pass by a slip. So rings that were never moved are never "good", even when the answer is worked out from the points without the line. When the line passes one reading by, its answer is still compared with the true one or the one through all the readings, so no point can be left out to make a wrong line right.
- Hidden values: Young's modulus of the wire 100 to 210 GPa, the stone 120 to 290 g, Young's modulus of the wooden rule 9 to 14 GPa, and the largest distance of the supports 60 to 88 cm. The first one goes in steps through values that belong to no common metal, so the lab calls it only "the metal".
- The slope must not be near 1, or a student who turns it upside down or leaves it out gets the right number. So the wire is 0.59 to 0.69 mm thick (slope 0.31 to 0.90 mm/kg) and the rule in `middle` 4.3 to 4.7 mm with loads up to 800 g (slope 0.45 to 0.91 cm/N). A test tries both mistakes. The graphs of these two use a finer scale, so that the line can still be laid well enough.
- Test numbers: 209, 210 and 211, and 88 for `span`, because the range for physics ends at 211.

## Where the numbers and facts come from

- Searle's apparatus, loads in steps of 0.5 kg, a wait after each load, the play of the screw, the diameter at several places and in two directions: NCERT, Laboratory Manual Physics Class XI, Experiment 9.
- The second wire makes up for a support that gives way and for heat, and the wire is long and thin: schoolphysics.co.uk, "Young modulus measurement", and philipharris.co.uk, "The Young modulus". The second one also names goggles and a tray with sand.
- CBSE activity with loads at the end and in the middle, 50 to 250 g: Vedantu, on the bending of a loaded metre scale.
- Depression against the cube of the distance between the knife edges, and the logarithms of both: WAEC Physics papers, waeconline.org.ng.
- Young's modulus: engineeringtoolbox.com (steel 200, copper 117, brass 102 to 125, aluminium 69) and amesweb.info (steel 200, copper 115, brass 110).
- Wood along the grain: Oklahoma State University, "Strength properties of wood for practical applications" (7 to 15 GPa for six kinds, at 12% moisture) and engineeringtoolbox.com (oak 11, pine 9). "Often about 9 to 14 GPa" is a rounded summary of these, not a quotation.
- Not from a source: the sizes on the benches and the density of the wooden rule.

## In the exam lists

- CBSE Class 11: `wire` (Young's modulus) and `end` and `middle` (activity: bending of a loaded metre scale).
- WAEC: `span` (bending of a loaded metre rule).
- The names come from the list of practicals for this project. They were not compared with the official WAEC syllabus.

## Languages

All texts except English are machine drafts. No native speaker or science teacher has read them. In Arabic, a formula is one left-to-right piece: the marks U+2066 and U+2069 in `strings.json` do that, also round a value that is put in later.
