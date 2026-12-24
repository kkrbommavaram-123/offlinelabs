# Chemical equilibrium: notes for whoever changes this lab

- `src/kernel.js`: what the eye, a colour card, a pH meter or a burette shows on the five benches. No page code and no text.
- `src/practicals.js`: the five practicals, their hidden values and the marking. An answer is proved only when the notes hold the readings that it needs. A reading that is taken again replaces the older one.
- `src/draw.js`: the benches. `src/app.js`: the page. `build.js` packs code and text (`shared/pack.js`).

## What it covers

- CBSE Class 11: shift of an equilibrium (iron(III) with thiocyanate, and cobalt chloride), change of pH by the common-ion effect.
- WAEC: equilibrium constant of a simple system. KCSE and IGCSE: reversible reactions.

## Where the numbers come from

- **Iron and thiocyanate.** K = 138 for mol/L. Published values run from about 100 to 200, because they depend on the other ions in the water; [Harvard](https://sciencedemonstrations.fas.harvard.edu/presentations/equilibrium-iron-iii-thiocyanate) gives about 113 at 20 °C and shows the same shifts. Sodium hydroxide takes iron(III) out as a brown solid and the red fades. The comparison with a tube that got water is how the CBSE practical does it. The strengths are our own setting, very dilute, so that shades of red can be told apart.
- **Cobalt.** Hydrochloric acid and heat give blue, water and ice give pink; the forward reaction takes in heat ([RSC](https://edu.rsc.org/experiments/the-equilibrium-between-two-coloured-cobalt-species/1.article)). The colour card, 50 kJ/mol, the ratio at 20 °C and the factors for acid and water are our own setting.
- **pH.** Ka = 1.75 × 10⁻⁵ for ethanoic acid and 5.62 × 10⁻¹⁰ for the ammonium ion, at 25 °C. The pH comes from the balance of all charges. Salts without a common ion change nothing here; in a real beaker the pH moves by some hundredths, because of the many ions. The text says "hardly changes". Ka of ethanoic acid: [LibreTexts](https://chem.libretexts.org/Ancillary_Materials/Reference/Reference_Tables/Equilibrium_Constants/E1:_Acid_Dissociation_Constants_at_25C).
- **Ester.** K is about 4 for ethanoic acid and ethanol. The hidden alcohol has a K from 2.4 to 5. The rate law is reversible and of second order. The sealed tubes, the week of waiting, the acid catalyst and the titration follow a common college experiment ([Truman State University](https://chemlab.truman.edu/physical-chemistry/kinetics/k-of-esterification/)). The speed and the 1.0 to 2.6 mL for the sulfuric acid are our own setting.
- **Chromate.** Yellow with alkali, orange with acid ([RSC](https://edu.rsc.org/experiments/a-chromate-dichromate-equilibrium/1710.article)). The KCSE syllabus names chromate and dichromate, and hydrated copper(II) sulphate.
- **Safety.** Thiocyanate sets a very poisonous gas free with acids ([safety data sheet](https://engineering.purdue.edu/Intranet/Groups/Schools/ECE/Admin/Safety/SDS/ECE00089_MSDS_Potassium_Thiocyanate.pdf)).

## Choices

- Bath X is between 14 and 44 °C and may be off by 8 °C, because shades are read by eye to half a step. With a narrower limit careful students were marked wrong now and then.
- K may be off by 8%. A tube counts as settled when it was opened on day 7 and on day 10.
- "Can it be undone?" means: by cooling and water, or by alkali. The answer for sugar and copper(II) carbonate is "No, not in this way", because copper(II) carbonate can be made again in other ways.
- Questions that no reading can answer (`know` in `practicals.js`) are called right, not "proved".
- Hidden ranges are chosen so that the mistakes named in `slips` never give a right answer. `test/practicals.test.js` checks this.

## Not checked

- No chemistry teacher has tried the lab. The nine translations are machine drafts. No real phone and no Safari.
