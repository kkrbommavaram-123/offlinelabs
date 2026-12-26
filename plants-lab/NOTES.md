# Living plants: notes

`node plants-lab/build.js` makes `dist/plants-lab.html` (one offline file). `node --test plants-lab/test/*.test.js` runs the tests.

- `src/kernel.js`: the biology. What each scale shows after so many seconds. No page code and no text.
- `src/practicals.js`: the five practicals, their hidden values, the set-up checks, the best line and the answers. Messages are returned as keys.
- `src/draw.js`: the pictures, on a phone and on a wide screen, the close-ups and the pictures for setting up.
- `src/app.js`: the clock, the controls, the graph and Practical Mode. It follows `heat-lab/src/app.js`.

## The rules behind the benches

- **Water plant.** The light on the plant is 1000 ÷ d². Gas grows in step with it until carbon dioxide runs short, and then stays level, with a slightly rounded corner. The graph has one ring at that corner.
- **Shoot.** Water loss for each cm² of leaf depends on the air around the leaves and on vaseline. A bubble in a tube 1 mm wide shows the water taken up.
- **Seeds in a closed tube.** Oxygen use grows with the mass and 2.2 times for every 10 °C. Soda lime takes up the carbon dioxide, so the drop moves by the oxygen alone. Boiled seeds and glass beads do not move it.
- **Sprouting.** Above a lowest temperature the seeds need a fixed sum of hours × degrees. So 1 ÷ time grows in a straight line with the temperature and meets zero at the lowest temperature. The 20 seeds follow a bell curve, and the tenth marks the half time.
- **Paper strip.** The solvent climbs with the square root of the time. Each pigment keeps the same share of its way.

## How a practical is marked

- Good and fair results: 8 and 16% for the water plant and the shoot, 6 and 12% for the seeds in the tube, 12 and 24% for the lowest temperature (about 1 and 2 °C), 5 and 10% for Rf.
- The feedback names each value written down wrongly, and each dish whose clock was stopped when fewer than 9 or more than 11 seeds had sprouted. One seed more or less is let pass: in a warm dish the next root shows within half a second, faster than a thumb, and it moves the result very little.
- A leaf square counts when more than half of it is covered. One square more or less is accepted.
- "Good" also needs the student's own line, even when the answer is worked out from the readings without it. A sloping line may be at most 8% of the height of the graph from the best one, at the first and the last point. The ring at the corner may be as far off as a fair answer. The answer that the line gives must also be at least "fair", beside the best line's answer or the true one, because a line near every point can still be tilted too far. A line within 2% of that height is always close enough, because a finger on a small phone hardly lays it better. A line that is close to the best one through all the readings but one is fine too, because a student may rightly pass by a slip. `start()` puts the rings far from every possible answer, so work with rings that were never moved is never "good". `shared/test/lines.test.js` checks this for any hidden values. When the line passes one reading by, its answer is still compared with the true one or the one through all the readings, so no point can be left out to make a wrong line right.
- A slip in the arithmetic is never "good" either, even when the answer is inside the limit. The answer must follow from the student's own line or from the best one, to 3% and half of the last digit asked for. An answer rounded to two figures counts as well.

## Where the numbers come from

- Rf of carotene 0.95, xanthophyll 0.71, chlorophyll a 0.65 and chlorophyll b 0.45: values commonly given in school books for petroleum ether with acetone. Each run varies by up to 0.02. Another solvent or paper gives other values. The four values were checked in December 2026 in a published school worksheet (BioNinja).
- Why the pigments separate: the paper holds a film of water, and each pigment shares itself between this film and the solvent (partition chromatography, NCERT Class 11). The viva answer says so. The first question of the practical still says “hardly clings to the paper”, in plain words for all ages.
- Half of mung beans at 25 °C sprout after 40 hours here, with a lowest temperature of 10 °C. A 2026 study in Frontiers in Plant Science also uses 10 °C for mung bean germination; 7.5 °C is given for its growth. Each run of the practical has a value between 6 and 11 °C. Germinating seeds use 0.14 to 0.25 mL of oxygen for each gram in an hour.

## Settings and guesses to confirm with a biology teacher

- Water loss in mm³ for each cm² in an hour: 10 in still air, 18 in wind, 3.5 in damp air, 1 in the dark. With vaseline on the lower side a quarter is left, on the upper side four fifths.
- The water plant uses red light as well as white, blue 70% and green 35% as well. The carbon dioxide levels are 1.5, 9 and 18 mm³ of gas in a minute.

## In the CBSE syllabus (Class 11 biology, 2026-27)

Pigments by paper chromatography, respiration of germinating seeds, and transpiration of the upper and lower sides of leaves. The last one is done with vaseline in Explore Mode. Photosynthesis with a water plant, the potometer and the lowest temperature for sprouting are taught in many other countries.

## Simplified

- The water plant's own respiration is left out. The gas of a real one is not pure oxygen.
- A potometer shows the water taken up, not exactly the water lost.
- The gas in the closed tube keeps its temperature. A real respirometer needs a second tube with beads to correct for changes.
- Seeds sprout ever faster up to 30 °C. The decline when it gets hotter is only mentioned.
- Chlorophyll a and xanthophyll run close together and are drawn as separate spots.

## Languages

English was written first. The other nine are machine drafts and need a science teacher who teaches in that language. The tests check that every line is there and that its numbers and blanks match.
