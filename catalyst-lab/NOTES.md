# Catalysts, clocks and enzymes: notes for whoever changes this lab

- `src/kernel.js`: what a clock, a cylinder, a balance, a ruler, a colour card or the eye shows on the seven benches. No page code and no text.
- `src/practicals.js`: the seven practicals, their hidden values and the marking. An answer is proved only when the notes hold the readings that it needs. A reading that is taken again replaces the older one.
- `src/draw.js`: the benches. `src/app.js`: the page. `build.js` packs code and text (`shared/pack.js`).
- The lab `rates` has thiosulfate with acid and gas in a syringe. It is close to the size limit, so these practicals have a file of their own.

## Where the numbers come from

- **Iodide and peroxide.** Rate = (0.0115 + 0.17 [H⁺]) [H₂O₂] [I⁻], in mol/L and seconds at 25 °C (Liebhafsky; quoted in a [2022 paper from ULB](https://dipot.ulb.ac.be/dspace/bitstream/2013/339081/3/I_3_reactions_RKMC_2022_submitted.pdf)). The strengths in the glass (peroxide 0.02, acid 0.1, thiosulfate 0.001 mol/L in 50 mL) and the activation energy of 50 kJ/mol are our own setting. They give 25 to 126 s for 25 to 5 mL at 20 °C.
- **Iodate and sulfite.** School results are 86, 41, 26 and 19 s for 10, 20, 30 and 40 mL of 0.1 mol/L potassium iodate with 25 mL of 0.01 mol/L sodium sulfite in 125 mL ([Vedantu](https://www.vedantu.com/cbse/class-12-chemistry-reaction-between-potassium-iodate-and-sodium-sulfate-experiment)), so time × volume hardly changes. The lab uses 820 ÷ volume, times 0.75 to 1 for how warm and how fresh the solutions are. [Purdue](https://www.chem.purdue.edu/bcce/Landolt_Iodine_Clock_Rxn.pdf) also finds that half the iodate takes twice the time. Some CBSE books change the sulfite and keep the iodate the same: a different experiment, which this lab does not have.
- **Powders.** Manganese(IV) oxide is fast and iron(III) oxide hardly foams ([RSC](https://edu.rsc.org/resources/hydrogen-peroxide-decomposition/831.article)). Our speeds are our own setting: a real iron(III) oxide would not be finished after one hour. We let it finish, because the point of the question is that a catalyst does not change the amount of gas.
- **Marble.** 44 g of carbon dioxide for 100 g of calcium carbonate. The curve is exponential with 0.65 to 0.9 per minute: our own setting. The carbon dioxide that stays dissolved is left out.
- **Tissues.** Liver has by far the most catalase, potato much less (RSC). The heights of the foam for each gram, the masses and the straight line between mass and foam are our own setting. The masses differ on purpose, so that the tallest foam does not always come from the richest tissue.
- **Potato discs.** 2.0 to 2.6 cm³ of oxygen for each disc in 5 minutes: our own setting. Real potato discs are slow, and Practical Biology uses mashed potato.
- **Washing powders.** Proteases for washing powders work from about 10 to 65 °C ([LSBU](https://water.lsbu.ac.uk/water/enztech/detergent.html)). One of them, Savinase, is best at 55 °C and fails quickly above 60 °C ([NCBE](https://www.ncbe.reading.ac.uk/?p=286)), which also warns of allergies. Our best temperature is 40, 50 or 60 °C, by chance. The curve is steeper than in reality (three times faster for 10 °C), so that shades read by eye settle the question.

## Choices

- The student stops the clock. A run that was stopped too early, or later than 1 s or 6% after the change, is named in the feedback and does not count as a good reading.
- On a phone the clock can run five times faster, for the slow runs.
- An egg stain without enzymes: a little better up to 50 °C, then a little worse, because hot water cooks the egg. How much is a guess.
- "Dark powders": all three look alike in Practical Mode and in the puzzle, although iron(III) oxide is red-brown. Otherwise the colour would give the answer away.
- Enzymes and catalysts are "not used up". Real catalase is slowly damaged by strong peroxide; the lab does not mention it.
- Questions that no reading can answer (`know` in `practicals.js`) are called right, not "proved".
- Hidden ranges are chosen so that the mistakes named in `slips` never give a right answer. `test/practicals.test.js` checks this.

## Not checked

- No chemistry or biology teacher has tried the lab. The nine translations are machine drafts.
