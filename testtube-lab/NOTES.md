# Test-tube bench: notes

`node testtube-lab/build.js` makes `dist/testtube-lab.html` (one offline file). `node --test testtube-lab/test/*.test.js` runs the tests.

The open shelf works, in English only. The practicals, flames, gas tubes, foods and other languages are still to come. The lab is not on the site yet, and "every lab keeps its practical" in `shared/test/save.test.js` fails until it has a practical to keep.

- `src/kernel.js`: bottles, salts, what is dissolved, what is solid, gases, flames and foods. No page code and no text: it returns keys such as `lightBlue`.
- `src/draw.js`: the pictures. The card behind the tube is half black and half white, because white solids show on black and pale colours on white.
- `src/app.js`: the hands, the rack, the bottles and the notebook. A drop first meets only the liquid around it, which is how a swirl can show and then clear.

A tube is kept as amounts. What is solid is worked out from those amounts, so drops can go in in any order. Only gas that has left, and heating, cannot be undone.

## Where the results come from

- Ions, gases and flames: the notes for qualitative analysis in Cambridge IGCSE Chemistry 0620 (2026 to 2028). Lead, and everything about the wrong bottles, comes from general chemistry and two reviews in December 2026.
- Foods: general knowledge. The food tests are named in Cambridge IGCSE Biology 0610.

## Settings and guesses to confirm

- Drops at which a solid is gone: 10 to 12 for aluminium, zinc and lead in 1 mol/dm³ sodium hydroxide, 15 to 18 for chromium(III), 12 to 16 for copper(II) and zinc in 2 mol/dm³ ammonia. These are teaching settings. Published constants mostly give 16 drops or more for ammonia. Each tube gets its own place in the range (`tube.j`).
- One warming drives off half of the ammonia.
- Warm dilute nitric acid turns 70% of a sulfite into sulfate.
- Chalk in dilute sulfuric acid stops after a fifth has reacted.
- Peanuts give a weak starch test.

## Simplified

- The first acid on a dissolved carbonate fizzes at once. In a real tube the first drops can make hydrogencarbonate without a fizz.
- Zinc and copper(II) carbonate do not dissolve in ammonia here. Real ones do, slowly.
- A few drops of silver nitrate on a sulfite give a white swirl that clears. The rules only give the end state, which is clear.
- Aluminium foil does not push out copper, only lead.
- Ammonium nitrate is on the shelf but is never an unknown: its nitrate only shows after all the ammonia has been boiled off.
- Drops always mix in the end. Before the tube is shaken, only the picture is uneven, not the chemistry.
