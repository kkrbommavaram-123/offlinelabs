# Variation and inheritance: notes for whoever changes this lab

- `src/kernel.js`: Punnett squares, trays of children, families and a class of pupils. No page code and no text.
- `src/practicals.js`: the five practicals, their hidden values and the marking. An answer is proved only when the notes hold the readings that it needs.
- `src/draw.js`: the pictures. `src/app.js`: the page. `build.js` packs code and text (`shared/pack.js`).

## Where the numbers come from

- **Peas.** Mendel's own counts (1866): 6022 yellow and 2001 green; 315 round yellow, 108 round green, 101 wrinkled yellow and 32 wrinkled green. His experiments took eight years (1856 to 1863). Y and R stand for the two dominant forms, as in school books.
- **Trays in Practical Mode.** Four trays of 40 seeds with 35 to 45 green ones together (ratio 2.6 to 3.6), and 160 seeds in four dishes near 90 : 30 : 30 : 10. Chance would sometimes go further than that. We cut these cases off, so that the ratio always points to one rule. In Explore Mode chance decides freely.
- **Test cross.** A plant with one hidden y gives 15 to 25 green seeds of 40, a pure one gives none. That a Yy plant gives 40 yellow seeds by chance happens once in 10¹² times.
- **Snapdragons.** Red, pink and white: incomplete dominance, the example of the NCERT Class 12 textbook.
- **Families.** Eleven people. The two who married in carry no copy: the student is told so, as in most school questions. So one family fits one way of inheritance only. `test/kernel.test.js` tries every possible set of genes for 1200 families.
- **Colour blindness.** About 8% of men and 0.4 to 0.5% of women in people from Northern Europe, 4 to 6.5% of men in China and Japan (Birch 2012). So the text says "in some countries".
- **Heights.** Seven groups of 5 cm around 142, 147 or 152 cm. The median height at 12 years is 149 cm for boys and 151 cm for girls (growth charts for 5 to 19 years).
- **Hand spans.** From about 14 to 21 cm: our own guess. We found no table by age.
- **Blood groups.** In Explore Mode O 40%, A 28%, B 24%, AB 8%: rough shares. They differ a lot between countries.
- **Rolling the tongue.** Still in many school books, and in the CBSE list for pedigree charts, as a feature of one dominant gene. It is not: parents who cannot do it have children who can, and identical twins can differ (Sturtevant 1940 and 1965, Matlock 1952; J. H. McDonald, "Myths of Human Genetics"). So the lab uses it only as an example of two groups, and says this in the feedback.

## Choices

- The feature in the family has no name. The same visible feature cannot be dominant in one family and recessive in the next, and we do not want to call any feature of a person a fault.
- In Practical Mode nothing has to be waited for. After each note the next tray, dish or person comes by itself.
- The family tree on the bench shows only what the student has written down, also when it is wrong.
- The ratio may be 0.06 off, so that one decimal is enough. Seeds and pupils have to be exact, because they are counted. A height may be 0.5 cm off and a hand span 0.1 cm.
- A pupil is never exactly on a line between two groups.
- "Parents" and "children" are also used for plants. That is plain English for young readers, and the other languages follow it.
- Nobody has to show their own height, blood group or family. The texts say so. Keep it that way.
