# Weigh and heat: notes

`node weigh-lab/build.js` makes `dist/weigh-lab.html` (one offline file). `node --test weigh-lab/test/*.test.js` runs the tests.

- `src/kernel.js`: what a balance, a thermometer or a measuring tube shows on the seven benches. No page code and no text.
- `src/practicals.js`: the six practicals, their hidden values, the notes and the marking.
- `src/draw.js`: the seven benches. The build packs the code and all text (`shared/pack.js`) to stay under 300 KB.
- `src/app.js`: the controls, the notebook, Practical Mode and the Discover puzzles.

This lab is the second half of "Metals and reactions". One file for both would be larger than 300 KB.

## The numbers behind the benches

- **Mass in a reaction.** 1 g of sodium carbonate gives 44.0 ÷ 106.0 = 0.415 g of carbon dioxide. An open bottle loses it, a closed one does not. The gas that stays dissolved in the liquid is left out. The bottle is plastic and holds at most 1 g of carbonate, because the gas (about 0.23 L) raises the pressure in half a litre by about half an atmosphere. Schools in India use a glass flask with a cork, but only for the reaction without gas.
- **Oxygen in air.** Damp iron takes 20.9% of the volume in four days, and then nothing changes. Each day before that takes more than one mark of the scale, so a student who reads the same number twice is really at the end. The tube holds 60 to 80 cm³ at the start: near 100 cm³, the volume used up would look like the percentage. A class usually waits a week and finds about 20%. The small difference in pressure between the two water levels (about 1%) and the water vapour are left out.
- **Water in crystals.** CuSO₄·5H₂O, MgSO₄·7H₂O and BaCl₂·2H₂O lose all their water after three or four heatings over a small flame. Over a strong flame copper(II) sulfate also breaks up into black copper(II) oxide and sulfur trioxide, which happens above about 650 °C.
- **Magnesium oxide.** With the lid lifted now and then all the magnesium burns after three heatings. With the lid off 14% of the oxide flies away (a guess). With the lid shut a third of the metal burns (a guess). Magnesium nitride is only mentioned.
- **Displacement.** Heats from the enthalpies of formation of the ions: Cu²⁺ +64.8, Zn²⁺ −153.9, Fe²⁺ −89.1, Mg²⁺ −466.9 kJ/mol. The cup keeps 94% of the heat: RSC Education reports a rise of 49 °C for zinc in 1.0 mol/L solution, and 100% would give 52 °C. The same page reports 32 °C for iron, which is 87%, because iron reacts more slowly.
- **Magnesium in that experiment** gives only 39 °C, less than zinc, when it is added by the spatula, although 1 mol gives far more heat. The puzzle "The hottest reaction" therefore says that there is plenty of each metal. The practical uses zinc and iron only.
- **Fuels.** Heats of combustion: methanol 726, ethanol 1367, propan-1-ol 2021, butan-1-ol 2676 kJ/mol. The can catches 58% of the heat with a draught shield and 38% without one. Both are guesses inside the range that classes report; real results differ a lot from group to group.
- Solutions count as water: 1 g for each cm³, and 4.18 J/(g °C).

## How a practical is marked

- An answer is proved only when the notes hold the right readings that it needs. "The end" means two readings in a row that are the same.
- The balance has to be copied to 0.01 g. The thermometer may be 0.6 °C off and the volume 1 cm³.
- The number that is shown as the right answer is worked out from readings to half a division, as a careful student sees them. An answer that fits the exact value counts too.
- 4.2 instead of 4.18, whole molar masses and two digits are accepted. The heat for 1 mol may have a minus sign, because a student may write ΔH.
- A wrong note is never praised, even if no answer needs it.
- Every listed slip is named: dividing by the wrong volume, forgetting the crucible, joules for kilojoules, the mass of the fuel for the mass of the water, 32 for 16.

## Teacher tests

Numbers 107 to 112 in `shared/unknowns.js`.

## Sources

- Ions: OpenStax Chemistry 2e, appendix G; CODATA key values. Combustion: Engineering Toolbox, IB data booklet, NIST WebBook (butan-1-ol −2670 ± 20).
- RSC Education: "How much oxygen is used when iron wool rusts", "Finding the formula of hydrated copper(II) sulfate", "The change in mass when magnesium burns", "Exothermic metal displacement reactions", "Heat energy from alcohols".
- Copper(II) sulfate above 650 °C: Science in School, issue 69.
- Exams: CBSE Class 9 list (conservation of mass), Cambridge 0620 (hydrated salts, tests for water), KCSE syllabus (oxygen in air, magnesium oxide, heats of displacement and combustion).

## Open

- No teacher has tried the practicals in a class, and no native speaker has read the nine translations.
- The guesses above: the smoke that is lost, the metal that burns under a shut lid, the heat that the can catches.
