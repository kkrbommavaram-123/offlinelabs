# Microscope: notes

`node microscope-lab/build.js` makes `dist/microscope-lab.html` (one offline file, kept under 300,000 bytes). `node --test microscope-lab/test/*.test.js` runs the tests.

- `src/kernel.js`: optics of the three lenses (field, resolution, depth of field, blur, brightness, contrast) and the cell physiology (protoplast volume, water potential, tube growth). No page code in it.
- `src/slides.js`: ten slides drawn from a seed, in micrometres. Each knows what lies at every point, so names, counts and lengths are checked against the slide itself.
- `src/practicals.js`: the five practicals, their hidden values, graphs and answers.
- `src/draw.js`, `src/app.js`: the picture and the controls.
- `src/strings.json` is plain text. The build squeezes it with `shared/pack.js`, because the ten languages would not fit in 300 KB otherwise.

The picture is upside down and turned left to right, as in a real microscope. The slide is drawn in layers, and each layer is blurred by its own distance from the focus.

## Which practicals are in the CBSE syllabus (2026-27)

- Class 10: temporary mount of a leaf peel to show stomata; binary fission in Amoeba and budding in yeast from prepared slides.
- Class 11: plasmolysis in epidermal peels; stomata on the upper and lower surfaces of leaves.
- Class 12: pollen germination on a slide; mitosis in an onion root tip.
- "Measure a cell" with an eyepiece scale is not a CBSE practical. It is there for other boards and for the Topics page.

## Guesses to confirm with a biology teacher

- Sizes: onion cells about 300 µm long, stomata about 40 µm, root tip cells 27 to 43 µm, yeast 6 to 8 µm, pollen about 40 µm.
- Stomata: 65 to 105 per mm² on the lower side and 18 to 40 on the upper side. Real leaves differ widely.
- Plasmolysis: half the cells are plasmolysed between 0.24 and 0.42 mol/L of sugar. Water potential is taken from van 't Hoff's law at room temperature, with no pressure potential.
- The water potential is asked for without its minus sign, and is right with it too (`number()` in `practicals.js`).
- Mitosis: 11 to 17% of the cells are dividing, mixed evenly through the tip, and one whole cycle takes 24 hours. That makes mitosis 2.6 to 4.1 hours long; textbooks give 2 to 4 hours. Untreated onion roots in one study (PMC5101310, table 1) had 5 to 8%. The lab uses the top of the textbook range so that three patches hold enough dividing cells to count. In a real tip the dividing cells are crowded near the end.
- The true value of mitosis comes from the cells the student marked, so that chance in a small patch is not called a mistake. A student who marks only the dividing cells must not be called right, so `passed()` finds the unmarked cells inside the outline round the marks. A gap or an uneven edge leaves cells out too, but those divide as often as the marked ones. So the passed-over cells count in the true value only when so few of them divide that chance alone would do it less than once in 100 times (`RARE`); then the feedback says so. In 600 simulated runs of each kind, honest students (whole patches, a gap, two groups, a thin L, up to a third skipped by chance) were caught in at most 0.7%. Students who marked the dividing cells with up to 30% of the others never got "good", with half of the others in 3%, with 60% in 31%, with 70% in 83%.
- Pollen tubes grow 3 to 6 µm per minute, after a short wait.
- Stains: iodine for onion, safranin for the leaf, methylene blue for cheek and yeast, acetocarmine for the root tip.
- Feedback wording changes at 10% and 20% error, wider than in the physics labs because counts scatter. This is not the CBSE marking scheme.
- "Good" also needs the student's own line in every graph, even when the answer is worked out from the readings without it. A sloping line may be at most 8% of the height of the graph from the best one, at the first and the last point. A level line may lie anywhere between the lowest and the highest point, or 8% from their mean. The line at 50% may be 20% off, as far as a fair answer, and the top of a bar 4 points from its mark (a finger on a phone hardly sets it better, so the hours of prophase that a bar gives may be further off than "fair"). The answer that the line gives must also be at least "fair", beside the best line's answer or the true one, because a line near every point can still be tilted too far. A line within 2% of that height is always close enough, because a finger on a small phone hardly lays it better. A line that is close to the best one through all the readings but one is fine too, because a student may rightly pass by a slip. That does not hold for the bars, which show all fields together. `start()` puts the rings far from the readings, so work with rings that were never moved is never "good". `shared/test/lines.test.js` checks this for any hidden values. When the line passes one reading by, its answer is still compared with the true one or the one through all the readings, so no point can be left out to make a wrong line right.
- A slip in the arithmetic is never "good" either, even when the answer is inside the limit. The answer must follow from the student's own line or from the best one, to 3% and half of the last digit asked for. An answer rounded to two figures counts as well.

## Left out

- The 100× oil lens, dark field and phase contrast.
- Colour fringes and curved field of cheap lenses.
- Blood, meiosis, and stem and root sections.
- The cells are drawings, not photos. Real slides are messier.
- All translations are machine drafts that no native speaker has checked.
- Speed has not been measured on a real low-cost phone. The lab draws a coarser picture while things move, and lowers it further on a slow phone.
