# Kitchen and water lab: notes

The first bench for young children (ages 8 to 13). `node kitchen-lab/build.js` makes `dist/kitchen-lab.html` (one offline file, kept under 300,000 bytes). `node --test kitchen-lab/test/*.test.js` runs the tests.

- `src/kernel.js`: the science of the five activities. No page code in it.
- `src/practicals.js`: the five investigations, their hidden values, checks, questions and reasons.
- `src/draw.js`, `src/app.js`: the picture and the controls.
- `src/strings.json` is plain text. The build squeezes it with `shared/pack.js`.

What children's benches share (`shared/young.css`, `fair.js`, `voice.js`) is described in the README under "A bench for young children".

## Saved work

Each activity keeps its own investigation, so a child can move between the five and lose nothing. "Start again" asks twice. A link such as `/kitchen/#practical-wire` goes back to the saved investigation if there is one. "Start new" in the notice after a new visit clears only the open activity, so a second child on the same phone still sees the first child's work in the others.

## Where it fits

It follows the NCERT Curiosity books: Class 6 chapters 8 (states of water) and 9 (methods of separation), Class 7 chapters 2 (acidic, basic and neutral) and 3 (electric circuits). These are book topics and not board practicals.

## Guesses to confirm with a teacher

- Mud is grit, silt and clay, with 200 NTU for one spoon in one cup. The share that each filter lets through is chosen so that no filter < cloth < cotton < sand and gravel < filter paper. The depth where the cross is lost follows the usual fit for a turbidity tube.
- Children stop when the cross "just disappears". The lab accepts a level near the calculated depth.
- One use of the magnet picks up 80% of the iron from a dry mixture and 50% from a wet one. Wet sand holds 6 g of water, and filtering is otherwise clean.
- Circuit: 1.5 V cells, a 3.8 V 0.3 A lamp whose current grows as V^0.55, a pencil lead of 14 Ω. Salt water is 150 Ω and loses 1.6 V at the metal, so one cell sends nothing through it, and tap water reads zero on this needle.
- Recipes for the liquids are typical. pH is calculated from them. Paper litmus is taken to change near pH 5.4 and 7.7, and turmeric near pH 8.
- Litmus comes from lichens. The Swahili text keeps the word "lichen": "kuvumwani", used there before, means moss (sources in `flowers-lab/NOTES.md`).
- Flames give 90, 150 or 240 W to the water. The water is taken as well stirred, so the ice stays at exactly 0 °C until it is gone; without stirring a real thermometer drifts up earlier. Readings are 2 minutes apart.
- The kitchen of each investigation is at a hidden height, so the boiling point is not always 100 °C.
- How children read: English sentences are at most 16 words and about a Grade 3 to 4 level by the Flesch-Kincaid formula. That formula is only a rough guide, and no child has tried the lab.
- The jar that is poured is drawn from the side: its tilt follows from the water left in it, so the water always leaves over the lip (`spillAngle` and `lying` in the kernel). The flat side view is not the exact volume of a round jar.

## The reading pages

Each activity has a page on the site (`offlinelabs-site/src/read/young/`). It takes "Why does it happen?", "At home" and "Now try it" from this bench, so a change here changes the page, too.

- Clear water can hold germs, and boiling or treating it comes first: CDC, "About Household Water Treatment". Filters of cloth or sand hold back a part of the germs, but not all: CDC, "Household Water Treatment: Slow Sand Filtration". So the page never calls filtered water safe.
- The numbers in the table of the bulb are the needle of this bench with two cells and one bulb, to the nearest 10 mA.
- The table of the ice is this bench at the height of the sea: 200 g of ice, medium flame. Water that boils at 90 °C on a mountain of 3000 m is `boilsAt(3000)`.
- Sweat that dries takes heat from the skin, and boiling water does not get hotter over a bigger flame, so food in it cooks no faster. Both follow from the heat that it takes to make steam.
- Sea salt from drying pools, winnowing, tea strainers, sand beds, copper in a cable, and a curry stain that turns red-brown with soap are everyday examples of the same rules.

## Left out

- Decanting, sieving, winnowing and hand-picking, and litmus colours in between.
- Heat lost to the pot, dissolved air, and iron that rusts in the salt water.
- Real safety practice. The lab says not to drink filtered water, not to test a wall socket, not to taste liquids, and to ask a grown-up.

## Not tested

- A real low-cost phone, Safari, and children.
- The read-aloud button with real voices. It shows only where the phone has its own voice for the language, so nothing is sent to a server.
- All translations are machine drafts that no native speaker has checked, and their reading level has not been measured.
