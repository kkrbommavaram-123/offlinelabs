# Plan an experiment: notes for whoever changes this lab

- `src/kernel.js`: what a plan leads to. It holds the choices of each plan, what the helper does with them, and what the instruments show. No page code and no text.
- `src/practicals.js`: the six practicals, the faults of a plan, the marks for a plan and the marking of the answers.
- `src/draw.js`: the benches. `src/app.js`: the page. `build.js` packs code and text (`shared/pack.js`).

The student writes a plan from cards, a helper carries it out word for word, and the results show what the plan forgot. A thing that the plan does not mention is not kept the same. So the readings themselves are spoiled, not only the marks.

## What it covers

The planning question of Cambridge IGCSE Papers 5 and 6. Both papers count for 20 % and have 40 marks ([syllabus 0620, 2026 to 2028](https://www.cambridgeinternational.org/Images/697205-2026-2028-syllabus.pdf)). The question gives 6 or 7 marks. Each practical follows a real one:

- **Cooling** (`cool`): Physics 0625/62 June 2025, and the [specimen paper 6 for 2025, question 6](https://cambridgeinternational.org/Images/671660-2025-specimen-paper-6-mark-scheme.pdf). 7 marks.
- **Lamp** (`lamp`): [Physics 0625/61 June 2023, question 4](https://cambridgeinternational.org/Images/671375-june-2023-mark-scheme-paper-61.pdf). 7 marks.
- **Solubility** (`solub`): Chemistry 0620/62 June 2025, question 4. Any 6 of 7 points.
- **Blue crystals** (`make`): Chemistry 0620/61 June 2023, question 4 (there a cobalt salt). Any 6 of 7 points.
- **Wind** (`wind`): Biology 0610/62 March 2026. At most 6 marks.
- **Salt and dough** (`dough`): [Biology 0610/61 June 2023, question 1(d)](https://cambridgeinternational.org/Images/649818-june-2023-mark-scheme-paper-61.pdf). At most 6 marks.

The tips after each practical come from the examiner reports, for example [chemistry June 2023](https://cambridgeinternational.org/Images/569187-june-2023-examiner-report.pdf): no excess of the base, cold acid, a measuring cylinder as a container, no drying. The report for biology March 2026 names plans with only one wind speed and plans that read the scale only at the end.

## Where the facts come from

- **Solubilities**, g in 100 g of water: [Sigma-Aldrich](https://www.sigmaaldrich.com/support/calculators-and-apps/solubility-table-compounds-water-temperature) agrees with the values here within 1 % at 20, 40, 60 and 100 °C. The values at 50 °C (42.6, 85.5 and 50.4) were found only on Wikipedia. For potassium nitrate a school textbook gives 62 g at 40 °C and 106 g at 60 °C, a little less than the 63.9 and 110 here.
- **Lamp.** Current ∝ voltage^0.55. Checked against a wire that loses its heat by radiation (∝ T⁴) with a resistance ∝ T^1.2.
- **Cooling.** Newton's law of cooling.
- **Crystals.** CuO + H₂SO₄ → CuSO₄ + H₂O. 50 cm³ of 1 mol/dm³ gives 0.05 mol, which is 12.5 g of CuSO₄·5H₂O (250 g/mol).
- **Dough.** With 0, 1.5 and 3 % salt the gas was 1518, 1487 and 1272 mL, in a second flour 1584, 1519 and 1242 mL ([study](https://pmc.ncbi.nlm.nih.gov/articles/PMC7404662)).
- **Wind** thins the layer of damp air around a leaf ([lesson](https://passel2.unl.edu/view/lesson/c242ac4fbaaf/6)). Wind and still air differ by a factor of about 1.8, as in the plants lab.

## Our own settings

- Heat loss 0.6 to 0.8 W/°C. A lid makes it 1.7 times smaller.
- How much a forgotten thing changes the result, the wind speed at each distance of the fan, the speeds of the bubble, and the rise of the dough, above all with 4 to 6 % salt.
- Yield of crystals 60 to 88 %. In cold acid only 0.3 of the possible salt forms in the time given. No solution stays on the filter paper.
- Runs of one plan scatter by 2 to 2.5 %. 100 cm³ of water counts as 100 g, also when it is hot.
- **The marks for a plan are ours.** They follow the mark schemes above, but Cambridge has not seen them, and the page says so.

## Choices

- "Any 6 of 7" is kept as Cambridge has it. So a plan can have a fault and still get 6 of 6. The headline and the list of repairs then still name the fault, and the page says that only 6 marks count.
- A plan that gives no result (`stuck`), or that compares nothing (one run only), gets at most 3 marks. This rule is ours. Without it, such plans could get 6 of 6.
- In the two practicals with steps, the helper does what the plan says, also when it is wrong: oxide that is added after the filtering lies among the crystals. A step that does nothing at its place is named (`idle.x`) and never passed over in silence. One step the helper refuses: heating the acid in a dish before it has reacted, because it would become concentrated.
- The potometer: the shoot stands at the right end of the tube, so that the bubble moves towards it and the readings still grow.
- Right answers from a plan that spoils its results are called "right, but this plan does not prove it".
- A number is right within the limits in `PRACTICALS`, or when it follows from readings that were all accepted and the plan is sound. Two figures are always enough. A zero at the end does no harm.
- A plan may change the variable in more than one sound way: fan at several distances or several speeds, time a fall of 10 °C or read after 5 minutes, find the undissolved solid or dry the solution. All of them count.
- Teacher test numbers: 339 and 340 for physics, counted down so that they do not meet the electronics lab, 341 and 342 for chemistry, 426 and 427 for biology. These are the first above 255. A teacher's page that was saved before 25 December 2026 does not know them and must be downloaded again.

## Not checked

- No teacher and no examiner has tried the lab. The nine translations are machine drafts. No real phone and no Safari.
