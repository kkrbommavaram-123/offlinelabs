# Separating mixtures: notes

`node mixtures-lab/build.js` makes `dist/mixtures-lab.html` (one offline file). `node --test mixtures-lab/test/*.test.js` runs the tests.

- `src/kernel.js`: what each bench shows, the Rf values, the times, the cloudiness and the equations. No page code and no text.
- `src/practicals.js`: the eight practicals, their hidden values, what a student can write down, and the marking.
- `src/draw.js`: the nine benches. Before a test starts, the picture is the same for every hidden sample, so it gives nothing away (`test/draw.test.js`).
- `src/app.js`: the controls, the notebook, Practical Mode and the Discover puzzles.

Teacher test numbers: 128 to 135.

## The rules behind the benches

- **Solution, colloid, suspension.** One table says what each jar shows. The first entry is the clearest one, the others are right as well: thin starch or egg white can look almost clear, and grains of sand may or may not cross the beam.
- **Separating.** Each mixture has one best method. Hexane does take oil out of water, but two layers are left again, so the lab says that the parts are not separate yet.
- **Paper.** All lanes stand on one sheet. A spot is the Rf value times the distance of the solvent, rounded to 0.1 mm. The ruler may be read 1.5 mm too high or too low, and Rf is right within 0.04. The viva answer names the water that the paper holds as the stationary phase, not the paper itself: NCERT Class 11 teaches it this way (partition chromatography), and JEE Main asked for it in April 2023, with “the paper” as a wrong answer. But the solvent of the dyes is salt water, and a dye cannot share itself between water and water (Chemguide). So the explanation of the dyes only says that the damp paper holds each one back, and the reading page says why.
- **Sols.** A few drops of sodium sulfate make flakes in the hydroxide sols, and change nothing in starch, gum and gelatin. Starch in cold water sinks with or without the salt.
- **Dialysis.** In each half hour the same share of the chloride leaves the bag. With fresh water the outside is free of chloride after 4 to 7 half hours, and this is the hidden value. In water that is never changed, it stays.
- **Emulsions.** The time until the layers are back is the time of the oil times a factor of the additive. The speed differs from student to student by up to 20 %. The answer is right within 8 %.
- **Alum.** The best dose is hidden: 20, 30, 40 or 50 mg/L. Less leaves mud, more holds the grains apart again.

## How a practical is marked

An answer counts as proved only when the student's own right notes leave no other answer. If one is missing, the lab names the test that would settle it. "Everything right" is only said when no note is wrong. The same test in boiling and in cold water proves something only if one of the two notes could not have come from the other glass.

## Sources

- CBSE 2026-27 (cbseacademic.nic.in): Class 9 Science, practicals 1 and 2 (transparency, filtration, stability, Tyndall effect; separating mixtures); Class 12 Chemistry (one lyophilic and one lyophobic sol, dialysis, emulsifying agents, chromatography of two cations).
- Cambridge IGCSE Chemistry 0620 for 2026 to 2028, topics 10.1 and 12.3: sedimentation and filtration remove solids, carbon removes tastes and odours, chlorine kills microbes; Rf values and locating agents. KCSE syllabus (unofficial copy).
- Rf of food dyes in 0.1 % salt solution: Flinn Scientific, sample results. Rf of nickel, copper and iron in acetone with hydrochloric acid, ammonia vapour and dimethylglyoxime: New Mexico Tech, model report. Colours of the spots: Fountainhead Press. Rf of amino acids, and yellow proline: biotopics.co.uk.
- Sols and dialysis: Vedantu (2 g of iron(III) chloride in 100 mL, 10 mL drop by drop into 100 mL of boiling water; starch paste into boiling water; water changed every half hour and tested with silver nitrate); Royal Society of Chemistry (cherry-red sol). The sol is positive and anions coagulate it: NIScPR text on surface chemistry.
- Emulsions: BYJU'S (mustard, linseed, castor and machine oil, shaken for 5 minutes, layers timed); Royal Society of Chemistry (detergent and egg yolk are emulsifiers, sugar is not).
- Starch and albumin sols leave nothing on filter paper and stay stable: BYJU'S, Class 9. Ammonium chloride: heated gently in a china dish under a funnel with cotton wool in the stem (Vedantu).
- Alum: guide of the Texas Commission on Environmental Quality (a dose of 30 mg/L as an example; too much makes the grains stable again).
- Second check of the sols, the Tyndall effect, dialysis and emulsions: NIOS Senior Secondary Chemistry, lesson 8. It gives colloid particles as 1 to 100 nm; NCERT Class 12 gives 1 to 1000 nm, and the lab follows NCERT.

## Simplifications and open guesses

- Guesses of our own: the Rf value of cobalt, all times of the emulsions, the curve of the cloudiness, how much fine mud runs through the sand, how little chloride silver nitrate shows, and how fast the bag lets ions through.
- A run on paper takes seconds here, and 20 to 60 minutes in a real lab. Real spots smear.
- Lead and cadmium, which some manuals use, are left out, because their salts are very poisonous. Nickel and cobalt salts are harmful too, so the lab asks for gloves and never calls them safe.
- Ammonium chloride breaks up into two gases and forms again on cold glass. School books call this sublimation, and so do we; the viva answer explains the difference.
- The machine oil and the castor oil only differ in time. Linseed oil is left out.
- Counting germs on plates is only for a school with the right training. Here it is a picture.
- All languages except English are machine drafts.
