# The human body: notes for whoever changes this lab

- `src/kernel.js`: what a counter, a lens, a ruler or the eye shows on the nine benches. No page code and no text.
- `src/practicals.js`: the nine practicals, their hidden values and the marking. An answer is proved only when the notes hold the readings that it needs.
- `src/draw.js`: the benches. `src/app.js`: the page. `build.js` packs code and text (`shared/pack.js`).

## Where the numbers come from

- **Pulse.** 16 to 20 beats in 15 seconds at rest (64 to 80 a minute; 60 to 100 is usual for teenagers and adults), 32 to 38 right after running, back at rest after 4 to 6 minutes: our own setting inside the usual range. Fifteen seconds times four is how clinics teach it.
- **Air.** Breathed-out air has about 16% oxygen and 4% carbon dioxide, fresh air 21% and 0.04%. The limewater turns milky after 6, 8 or 10 breaths: our own setting. It depends on the amount and strength of the limewater. Real limewater turns clear again after very many breaths. The bench stops before that.
- **Breathing trace.** 6 to 8, 9 to 12 and 14 to 18 breaths in 30 seconds; 0.4 to 0.6, 0.8 to 1.2 and 1.5 to 2.2 L a breath: our own setting. School books give about 0.5 L and 12 to 16 breaths a minute at rest. The line shows no slow fall as oxygen is used up.
- **Jar.** The jar model as in school books. Its limits are in the text: the ribs do not move, and real lungs fill the chest almost completely. The third jar has a blocked tube, so its balloons stay the same while the pressure changes a lot. That is why the bent tube has to be read.
- **Model urine.** The tests of the NCERT Class 11 lab manual: Benedict's solution for sugar, heat and dilute acetic acid for albumin (phosphates clear, protein stays cloudy), sulfur powder for bile salts (Hay's test), urease and phenol red for urea. Water, healthy urine and two of the three faults stand on the bench. A little sugar turns green, more turns orange and then brick red.
- **Ruler.** time = √(distance ÷ 490), from free fall with 980 cm/s². The mean of the five quiet tries is 12 to 17 cm (0.16 to 0.19 s). A second task adds 6 to 9 cm: our own setting.
- **Blind spot.** The card comes closer, so the dot vanishes at the near edge of the blind spot. The middle of the blind spot lies about 15.5° to the side of the centre of sight, and it is about 5.5° wide, so its near edge lies at about 12.7° (other sources: the blind spot begins at about 12°). So here the dot vanishes at 4.3 to 4.9 times its distance from the cross, which is 11.5 to 13.1°. The answer in mm is the way to this edge, not to the middle. 17 mm is the distance from the middle of the lens system to the retina in the reduced eye of the text books. The dot must be on the side of the open eye: right eye, dot to the right.
- **Skin.** Two points are felt from 2 to 4 mm on the fingertip, 8 to 12 mm on the palm and 30 to 40 mm on the forearm (Weinstein 1968 and later studies: 2 to 6, 8 to 12 and 22 to 40 mm). Real answers scatter. Here the limit is sharp.
- **Knee.** The tendon just below the kneecap, a relaxed leg, the spinal cord (L3 and L4), about 18 to 20 ms until the muscle answers.

## Choices

- Nothing here is a medical test, and no student has to bring urine, run, or speak about their own health. The texts say so. Keep it that way.
- In Practical Mode, all four samples have the same yellow colour. The lab does not say which one is only water.
- The jar with a hole and the jar with a blocked tube look alike until the bent tube is read. An answer for them is proved only by the tube.
- For the skin, the smallest distance is proved only when the next smaller one was tried too.
- The reaction time may be 0.007 s off, so that two decimals are enough. Beats and breaths have to be exact, because they are counted.
- A guess at the fingertip is right quite often, because there are only three possible values. It does not count as proved.
- The printed notebook of the skin practical puts all distances with the same answer in one line. With 39 rows it would need two pages.
- Looking at the other part of the same jar, at the other flask, or at the same trace needs no new waiting.
- Questions that no reading can answer (`know` in `practicals.js`) are called right, not "proved".
