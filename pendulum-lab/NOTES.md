# Pendulum: notes

`node pendulum-lab/build.js` makes `dist/pendulum-lab.html` (one offline file, kept under 300,000 bytes). `node --test pendulum-lab/test/*.test.js` runs the tests.

- `src/kernel.js`: the motion. RK4 with 240 steps a second on the full equation: weight, buoyancy, air drag on a sphere, and a loss at the support. No page code in it. Tested against energy conservation and the exact period at wide angles.
- `src/practicals.js`: the four practicals, their hidden values, graphs and answers.
- `src/draw.js`, `src/app.js`: the picture and the controls.
- `src/strings.json` is plain text. The build squeezes it with `shared/pack.js`.

All times come from the lab's own clock, which stops while the page is hidden. After a reload a swing waits, paused, until the student carries on.

## Which practicals are in the CBSE syllabus (Class 11, read in the 2025-26 document)

- Length of a second's pendulum from a graph of L and T² (Section A, experiment).
- Time period with bobs of the same size but different mass (Section A, experiment).
- Loss of energy: a graph of A² against time (Section A, activity).
- "Find g on an unknown world" is not a CBSE practical. It is there for any student and for the Topics page.

## Guesses to confirm with a physics teacher

- Bobs of 1.8 to 3.0 cm, lengths of 15 to 120 cm, 20 swings on Earth and 10 on other worlds.
- The scale is read at the top of the bob and the radius is added. There is no hook to allow for.
- Callipers with a least count of 0.01 cm and no zero error.
- Air drag follows the Schiller and Naumann fit, with a steady drag coefficient of 0.44 for fast, wide swings. The support takes 0.4% of the energy a second, and 0.7 to 1.3% in the energy practical, so that half is lost in about a minute or two. Real stands differ widely.
- In the energy practical the student stops the picture at a turn to read the scale. In a school the reading is taken by eye.
- Time can run at ×2 or ×4 to save waiting. The feedback says that this makes a late press count more.
- Feedback wording changes at 5% and 10% error, and at 2% and 6% for the bobs of different mass, where one swing counted wrongly makes 5%. This is not the CBSE marking scheme.
- "Good" also needs the student's own line, even when the answer is worked out from the readings without it. A sloping line may be at most 8% of the height of the graph from the best one, at the first and the last point. A level line may lie anywhere between the lowest and the highest point, or 8% from their mean. The line at half of the first A² may be 10% off, as far as a fair answer. The answer that the line gives must also be at least "fair", beside the best line's answer or the true one, because a line near every point can still be tilted too far. A line within 2% of that height is always close enough, because a finger on a small phone hardly lays it better. A line that is close to the best one through all the readings but one is fine too, because a student may rightly pass by a slip. `start()` puts the rings far from the readings, so work with rings that were never moved is never "good". `shared/test/lines.test.js` checks this for any hidden values. When the line passes one reading by, its answer is still compared with the true one or the one through all the readings, so no point can be left out to make a wrong line right.
- A slip in the arithmetic is never "good" either, even when the answer is inside the limit. The answer must follow from the student's own line or from the best one, to the limit for "good", at most 3%, and half of the last digit asked for. An answer rounded to two figures counts as well.
- Jupiter has no ground, so its g depends on what is meant. The lab uses 24.79 m/s². NASA's fact sheet gives 25.9 as the mean, and 23.1 at the equator once the spin is counted.

## Left out

- The bob on the stand is drawn about four to five times too wide, with its top in the right place. In the magnifier it has its true size.
- A thread with weight or stretch, swings that turn into an ellipse, and the turning of the Earth.
- Other worlds have classroom air, as if inside a dome. Jupiter and Titan have no such ground.
- Parallax on the metre scale.
- All translations are machine drafts that no native speaker has checked.
- Speed has not been measured on a real low-cost phone.
