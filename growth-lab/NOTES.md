# Growth and movement: notes for whoever changes this lab

- `src/kernel.js`: what a protractor, a ruler, a clock or the eye shows on the seven benches. No page code and no text.
- `src/practicals.js`: the seven practicals, their hidden values and the marking. An answer is proved only when the notes hold the readings that it needs.
- `src/draw.js`: the benches. `src/app.js`: the page. `build.js` packs code and text (`shared/pack.js`).

## Where the numbers come from

- **Light.** The tip of a grass seedling senses the light: in oats mainly the top 3 mm (Everett and Thimann 1968), as Darwin showed with caps in 1880. A whole seedling bends by 30 to 54° in 6 hours of light from one side, a seedling with foil around its lower part by 80% of that, and one without a free tip not at all. The amounts are our own setting. Real seedlings bend fastest in the first hours, so the lab asks only for the mean of 6 hours.
- **Gravity.** Bean seedlings lie on their sides for 24 hours in the dark. Darwin (1880, chapter XI) cut 1 to 1.5 mm off the root tips of broad beans: they stayed level for about a day, and bent down only when a new tip had grown after some days. So do not make the waiting longer than 24 hours. A real root also shows small bends on a clinostat; here it stays straight.
- **Root.** The part that stretches lies 1 to 9 mm from the tip in broad beans (Plant and Cell Physiology 17, 1329, 1976). The lab has eight gaps of 1 mm. The gap that grows most is number 3, 4 or 5, and all eight together grow 12 to 22 mm in 24 hours: our own setting. Gaps end on whole halves of a mm, so that a ruler can show them.
- **Dish.** 7 to 10 of ten woodlice end on the damp side, 8 to 10 maggots on the dark side, 3 to 7 when both halves are alike: our own setting, new in every run. Fully grown blowfly maggots crawl straight away from light (taxis); young ones may crawl towards it. Woodlice do not steer towards damp air: they walk less in it (kinesis). The lab describes this in words, without the name, and says that it is not taxis.
- **Touch-me-not.** The signal runs at 20 to 30 mm/s, which is what sources give for a touch. The leaf opens again after 15 to 30 minutes. The time starts when the first pair folds.
- **Side shoots.** 3.5 to 5.5 mm a day after the tip is cut, 0.1 to 0.15 mm a day while auxin holds them back: our own setting. In one trial with grapevines the highest side bud was 50 mm long after 12 days, and 19 mm with an auxin paste. Auxin is the explanation in school books. Research shows that sugar and other hormones play a part too.
- **Warm air.** The shoot takes up 16 to 26 mm in 5 minutes at 20 °C, and 1.6 to 2.4 times as much for every 10 °C: our own setting. Air at the same relative humidity can take up about 1.8 times as much more vapour when it is 10 °C warmer; one textbook gives three times the loss at 30 °C.

## Choices

- Dishes: a root that bends settles the still seedling, and a shoot that does not bend settles the turning one. The seedling without its root tip needs both looks.
- The part that senses the light counts as proved only with the whole seedling, the cap and the collar.
- While a dish waits in Practical Mode, a lid hides whether it turns. The cut root tip is not drawn there either.
- Looking at another part of the same seedling, at another gap, or at another place in the same film needs no new waiting.
- The growth of the root is a sum of eight readings. It may be 0.9 mm off, or as far as eight accepted readings can add up to (4 mm) if it follows from the notes and every reading in them is right. A student who forgets one gap is then never right.
- Questions that no reading can answer (`know` in `practicals.js`) are called right, not "proved".
- Wind and damp air at a potometer are in the lab `plants`. This lab has only the temperature.
