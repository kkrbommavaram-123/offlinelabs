# Resonance tube: notes

`node sound-lab/build.js` makes `dist/sound-lab.html` (one offline file, kept under 300,000 bytes). `node --test sound-lab/test/*.test.js` runs the tests.

- `src/kernel.js`: the sound. The air column is a sound line with friction and heat losses at the wall (Kirchhoff) and an unflanged open end (Levine and Schwinger). A fork or loudspeaker drives it at the mouth, and the loudness is found 10 cm away. No page code in it. Tested against energy, known values for air, and a step by step integration of the wave equation.
- `src/practicals.js`: the four practicals, their hidden values, graphs and answers.
- `src/draw.js`, `src/app.js`: the picture, the sound from the phone (Web Audio) and the controls.
- `src/strings.json` is plain text. The build squeezes it with `shared/pack.js`.

A fork's sound is not saved. After a reload everything is quiet, and the water, the rings and the readings are where they were.

## Which practicals are in the CBSE syllabus (Class 11)

- Speed of sound in air at room temperature with a resonance tube, by two resonance positions (Section B, experiment). The lab asks for five forks and a graph of λ against T. Many schools use one or two forks and no graph.
- The end correction, the unknown fork and the loud notes of a closed tube are not CBSE practicals. They are there for any student and for the Topics page.

## Guesses to confirm with a physics teacher

- Eight forks from 256 to 512 Hz, tubes 2 to 6 cm wide, water from 3 to 108 cm below the mouth.
- The air in the tube is taken as fully damp at the temperature of the room. The true value shown is the speed in that air, up to about 1% above the dry-air formula of textbooks. The feedback of the speed practical gives both.
- The wall slows the sound in the tube by 0.2 to 0.4%, so a perfect set of readings comes out that much low.
- A struck fork fades to 37% in 20 seconds, and always starts equally loud.
- The room is at 32 dB. The meter is at most 0.12 dB unsteady. Real rooms are much noisier.
- Feedback wording changes at 3% and 6% error, and at 10% and 20% for the end correction, which is a small difference between large lengths. This is not the CBSE marking scheme.
- "Good" also needs the student's own line, even when the answer is worked out from the readings without it. A sloping line may be at most 8% of the height of the graph from the best one, at the first and the last point. The answer that the line gives must also be at least "fair", beside the best line's answer or the true one, because a line near every point can still be tilted too far. A line within 2% of that height is always close enough, because a finger on a small phone hardly lays it better. A line that is close to the best one through all the readings but one is fine too, because a student may rightly pass by a slip. `start()` puts the rings far from the readings, so work with rings that were never moved is never "good". `shared/test/lines.test.js` checks this for any hidden values. When the line passes one reading by, its answer is still compared with the true one or the one through all the readings, so no point can be left out to make a wrong line right.
- A slip in the arithmetic is never "good" either, even when the answer is inside the limit. The answer must follow from the student's own line or from the best one, to 3% (4% for the k of the sounding modes) and half of the last digit asked for. An answer rounded to two figures counts as well.

## Left out

- Taking each place twice, with the water falling and rising, and parallax on the scale.
- The water moves at once, with no flow through the hose.
- The effect of the fork's distance from the mouth, and of its own overtones.
- The tube is drawn about three times too wide. Heights are to scale.
- The sound played by the phone follows the lab, but quiet places are raised a little and phones play low notes faintly.
- All translations are machine drafts that no native speaker has checked.
- Speed has not been measured on a real low-cost phone.
