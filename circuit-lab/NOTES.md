# Circuit bench: notes

`node circuit-lab/build.js` makes `dist/circuit-lab.html` (one offline file, kept under 300,000 bytes). `node --test circuit-lab/test/*.test.js` runs the tests.

- `src/kernel.js`: solves any wiring with Kirchhoff's laws. No page code in it.
- `src/practicals.js`: the five CBSE practicals, their hidden values and the wiring checks. A check closes the key and moves the rheostat, then looks at how the circuit behaves, so any equivalent wiring passes.
- `src/draw.js`, `src/app.js`: the picture and the controls.

## Guesses to confirm with a physics teacher

- Meter ranges and small divisions (0–0.6 A in 0.01 A, 0–3 V in 0.05 V, 0–30 mA, 0–50 µA). Many school meters are 0–500 mA or 0–1 A.
- Cells of 0.4 Ω internal resistance, wire diameters, and end errors of the metre bridge.
- Diode models: silicon like a 1N4007, and a germanium point-contact type. They are typical parts, not measured ones.
- The knee voltage is read by extending the steep part of the graph back to zero current.
- In Explore Mode a diode burns out above 2 A (silicon), 0.1 A (germanium) or 0.06 A (LED). In a practical nothing burns out.
- The metre bridge answer is the mean of the values of X in the table. The graph is a cross-check.
- Feedback wording changes at 5% and 10% error, and at 10% and 20% for the knee voltage, because half a division of the voltmeter is already 4% of a germanium knee. A diode named wrongly never gets "good lab work". This is not the CBSE marking scheme.
- "Good" also needs the student's own line in every graph, even when the answer is worked out from the readings without it. A sloping line may be at most 8% of the height of the graph from the best one, at the first and the last point. The steep line of the diode is compared sideways, at most 8% of the width. The answer of the metre bridge comes from the table, but its two lines must be laid too. The answer that the line gives must also be at least "fair", beside the best line's answer or the true one, because a line near every point can still be tilted too far. A line within 2% of that height is always close enough, because a finger on a small phone hardly lays it better. A line that is close to the best one through all the readings but one is fine too, because a student may rightly pass by a slip. `start()` puts the rings far from the readings, so work with rings that were never moved is never "good". `shared/test/lines.test.js` checks this for any hidden values. When the line passes one reading by, its answer is still compared with the true one or the one through all the readings, so no point can be left out to make a wrong line right.
- A slip in the arithmetic is never "good" either, even when the answer is inside the limit. The answer must follow from the student's own line or from the best one, to 3% and half of the last digit asked for. An answer rounded to two figures counts as well.

## Left out

- Meters have no zero error, and the jockey keeps touching the wire as it slides.
- Resistors and wires do not heat up. Only lamps do.
- Direct current only: no oscilloscope, coils or capacitors yet.
- All translations are machine drafts that no native speaker has checked.
- Speed has not been measured on a real low-cost phone.
