# Optical bench: notes

`node optics-lab/build.js` makes `dist/optics-lab.html` (one offline file, kept under 300,000 bytes). `node --test optics-lab/test/*.test.js` runs the tests.

- `src/kernel.js`: traces rays through spherical surfaces and flat-sided glass with Snell's law. No page code in it.
- `src/practicals.js`: the five CBSE practicals, their hidden values, graphs and answers.
- `src/draw.js`, `src/app.js`: the picture and the controls.

The picture on the screen is the object at the size given by the traced centre ray, blurred by where 24 traced rays per colour land (red, green and blue for white light).

## Guesses to confirm with a physics teacher

- Focal lengths of 10 to 18 cm, lenses and mirrors 5.2 cm across, and a 120 cm rail with 1 mm divisions.
- A protractor with 1° divisions, read to half a degree. The prism has A = 60°.
- The prism's n is at most 1.58, so that the ray still leaves the glass at i = 35°, the smallest angle the practical asks for.
- u and v are plotted as distances, all positive. Some schools use the sign convention and plot 1/v against 1/u with signs.
- The focal length of the concave mirror may be typed with or without a minus sign (`number()` in `practicals.js`): with the sign convention of the NCERT books it is negative. That of the convex lens is positive there too, so a minus sign is refused.
- The mirror practical uses a lit object and a screen. Many schools use two pins and no parallax instead.
- The slab and prism use a ray box and a sighting arm. Many schools use pins and pencil lines.
- Feedback wording changes at 5% and 10% error. This is not the CBSE marking scheme.
- "Good" also needs the student's own line in every graph, even when the answer is worked out from the readings without it. A sloping line may be at most 8% of the height of the graph from the best one, at the first and the last point. A level line may lie anywhere between the lowest and the highest point, or 8% from their mean. The line under the curve of the prism may be 1° off. The answer that the line gives must also be at least "fair", beside the best line's answer or the true one, because a line near every point can still be tilted too far. A line within 2% of that height is always close enough, because a finger on a small phone hardly lays it better. A line that is close to the best one through all the readings but one is fine too, because a student may rightly pass by a slip. `start()` puts the rings far from the readings, so work with rings that were never moved is never "good". For the prism it is at the foot of the graph, which can be close to the right place, but never within 1°. `shared/test/lines.test.js` checks this for any hidden values. When the line passes one reading by, its answer is still compared with the true one or the one through all the readings, so no point can be left out to make a wrong line right.
- A slip in the arithmetic is never "good" either, even when the answer is inside the limit. The answer must follow from the student's own line or from the best one, to 3% and half of the last digit asked for. An answer rounded to two figures counts as well.

## Left out

- The blur is worked out for the middle of the picture and used everywhere, so coma, astigmatism and field curvature are not shown.
- In front of a mirror the screen would block some light. It is treated as standing a little to one side.
- No index (bench) correction: every pointer is exactly under its part.
- Dispersion uses a two-term Cauchy formula fitted to n and the Abbe number.
- No double slit, grating, travelling microscope, concave lens with convex lens, or liquid lens yet.
- All translations are machine drafts that no native speaker has checked.
- Speed has not been measured on a real low-cost phone.
