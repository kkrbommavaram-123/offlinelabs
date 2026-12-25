# Test-tube bench: notes

`node testtube-lab/build.js` makes `dist/testtube-lab.html` (one offline file). `node --test testtube-lab/test/*.test.js` runs the tests.

The open shelf and all six practicals work, in ten languages: name the positive ion, name the negative ion, find the salt, flame colours, name the gas, what is in this food.

- `src/kernel.js`: bottles, salts, what is dissolved, what is solid, gases, flames and foods. No page code and no text: it returns keys such as `lightBlue`.
- `src/draw.js`: the pictures. The card behind the tube is half black and half white, because white solids show on black and pale colours on white.
- `src/practicals.js`: the unknowns, what a tube can truly be said to show, and the marking. No page code and no text.
- `src/app.js`: the hands, the rack, the bottles, the notebook and Practical Mode. A drop first meets only the liquid around it, which is how a swirl can show and then clear.

A tube is kept as amounts. What is solid is worked out from those amounts, so drops can go in in any order. Only gas that has left, and heating, cannot be undone.

## Three kinds of tube

`K.tube('Cu-SO4')` is a salt, `K.tube('gas-CO2')` a gas-maker, `K.tube('food-milk')` a food sample. The tools on the bench follow the tube in hand (`kind()` in `src/app.js`).

- **Gas-makers** are wrapped in paper. The label says only how to start them, and each label is shared by two or three gases, so it gives nothing away. Chlorine is the one gas that can be seen. One tube serves for many tests, and each line in the notes is about one of them.
- **Foods** take one reagent to a sample, except ethanol and then water. A second reagent is refused, because the lab has no true answer for such mixtures.

## Five things to try

A card in Explore Mode (`TRIES` in `src/app.js`). A tap takes the salt into an empty tube and picks the bottle. The tick comes from what is in the tube, not from the taps, and is forgotten on reload.

## How a practical is marked

- Every tube keeps a list of what was done to it (`acts`). The same acts are replayed on every other salt it could be. An ion is **proved** when no other ion fits all the correct observations. Any set of gas tests that passes the set-up check can name all seven gases (tested for all 128 sets). This gives "right, but not proved" for a lucky guess, and it needs no list of accepted methods.
- For foods, each nutrient is proved on its own: the notes must rule out the same food with that nutrient the other way round. So "stays blue" is needed to prove that something is absent.
- What was seen and what it means are marked apart. A wrong observation proves nothing, and the results say what the tube showed.
- The headline (`grade` in `src/practicals.js`) praises only when every answer is right and proved and every line in the notes is true. With one false line it says that something in the notes is wrong.
- Because every line counts, a true line can always be written: whatever is done to a salt, at least one choice on the list is true (tested). "No change" is right when the last step changed nothing that can be seen, even if it fizzed with the acid before. It then rules out only what the last step rules out.
- "The liquid changes colour" is always too vague to prove anything. Dissolved chromium(III) is violet or green, and that is not taken as proof of the negative ion.
- The suggested test is the one that parts the true ion from the ion that was chosen. A test checks that following the advice always ends in proof, for all 46 unknown salts.
- The lab does not name the colours unless the student asks for it, and the results say so. This is for students who cannot tell the colours apart.
- Drops are recorded as "a few" (up to 8) or "plenty", not as a number.
- Books name some colours differently, so more than one name is right: silver bromide is cream (Cambridge) or pale yellow (NCERT), silver iodide yellow or pale yellow, lead iodide yellow or bright yellow, iron(III) hydroxide red-brown or brown. Chromium(III) in plenty of sodium hydroxide is dark green (RSC) or green (exam boards), and the dark blue of copper(II) in ammonia may be called blue. A trace of calcium sulfate or silver sulfate may be called a white precipitate or faintly cloudy. A thick solid is not "faintly cloudy", our limit is 0.04 mmol. "Pale yellow" fits both bromide and iodide, so it does not prove either.
- "The liquid changes colour" is true whenever the colour of the clear liquid is another one than at the start or before the last step, also with manganate(VII) and when a colour comes back. Iodide or iron(II) with plenty of manganate(VII) turns brown first and then purple, and that is a change too. Manganate(VII) that only stays purple is not. The note never proves an ion.
- Paler or greyer shades can be named simply: grey-green and dark green count as green, off-white as white.

## Where the results come from

- Ions, gases and flames: the notes for qualitative analysis in Cambridge IGCSE Chemistry 0620 (2026 to 2028). Lead, and everything about the wrong bottles, comes from general chemistry and two reviews in December 2026.
- Violet chromium(III) sulfate turns green when it is heated: Chemguide. Acid first and then silver nitrate, so that carbonate gives no solid: Chemguide and RSC Education.
- Foods: general knowledge. The food tests are named in Cambridge IGCSE Biology 0610.

## Settings and guesses to confirm

- Drops at which a solid is gone: 10 to 12 for aluminium, zinc and lead in 1 mol/dm³ sodium hydroxide, 15 to 18 for chromium(III), 12 to 16 for copper(II) and zinc in 2 mol/dm³ ammonia. These are teaching settings. Published constants mostly give 16 drops or more for ammonia. Each tube gets its own place in the range (`tube.j`).
- One warming drives off half of the ammonia.
- Warm dilute nitric acid turns 70% of a sulfite into sulfate.
- Chalk in dilute sulfuric acid stops after a fifth has reacted.
- Peanuts give a weak starch test.
- DCPIP: 4 drops lose their colour in potato and 14 in orange juice. More than that stays blue, or pink in the juice.
- Benedict's solution takes about 4 seconds to go from blue through green, yellow and orange to brick-red.

## Simplified

- The first acid on a dissolved carbonate fizzes at once. In a real tube the first drops can make hydrogencarbonate without a fizz.
- Zinc and copper(II) carbonate do not dissolve in ammonia here. Real ones do, slowly.
- A few drops of silver nitrate on a sulfite give a white swirl that clears. The rules only give the end state, which is clear.
- Aluminium foil does not push out copper, only lead.
- A gas-maker never runs out. Limewater does not clear again if the gas goes on for long.
- Only Benedict's solution can be heated. Heating the other food tests is refused, so blue-black starch does not fade when warm.
- Foods are simpler than real ones: cooked rice and potato have a little protein, egg white about 0.4% glucose, and egg white turns white in ethanol without any fat. The lab says so after the food practical, and says "the tests show", not "it contains".
- In real food tests the colour of the food can hide a result. Here the samples are pale, except milk and orange juice.
- Ammonium nitrate is on the shelf but is never an unknown: its nitrate only shows after all the ammonia has been boiled off.
- Drops always mix in the end. Before the tube is shaken, only the picture is uneven, not the chemistry.

## Languages

English was written first. The other nine are machine drafts and need a science teacher who teaches in that language. The tests check that every line is there, that its numbers and blanks match, and that no two results share a name. Each line was also checked by script for the right name of every chemical and colour it mentions. In Swahili, "reducing sugar" keeps the English term in brackets, because schools teach these tests in English.
