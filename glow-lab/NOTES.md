# Light, shadows and sound: notes

A bench for young children (ages 8 to 14). `node glow-lab/build.js` makes `dist/glow-lab.html` (one offline file, kept under 300,000 bytes). `node --test glow-lab/test/*.test.js` runs the tests. On the site it is `/light-and-sound/`, and in `catalog.json` it is called `glow`.

- `src/kernel.js`: the science of the five activities. No page code in it.
- `src/practicals.js`: the five investigations, their hidden values, checks, questions and reasons.
- `src/draw.js`, `src/app.js`: the picture, the sounds and the controls.

It follows `balance-lab/` and the README section "A bench for young children".

## The five activities

| Activity | Change | Read | What a child finds |
| --- | --- | --- | --- |
| cast | torch to toy | height of the shadow (cm) | half as far from the torch, twice as tall |
| sheet | the sheet in the light | light meter (0 to 100) | clear, milky and dark things let different shares through |
| mirrors | angle between two mirrors | toys seen, the real one too | angle × toys is always 360 |
| string | length | shakes in one second | half as long, twice as many, and a higher note |
| thunder | distance of the storm | seconds from flash to thunder | about 3 seconds for each kilometre |

## Where it fits

NCERT Curiosity Class 7, chapter 11 (Light: Shadows and Reflections) and Class 8, chapter 6 (Pressure, Winds, Storms, and Cyclones). The string and the two mirrors go beyond those chapters. None of this is a board practical.

## Sources

- Seconds divided by 3 give the distance in kilometres; a house or a closed car with a metal roof is safe, and nobody should stand near a window or a door, or go out until 30 minutes after the last thunder: [NOAA fast facts](https://noaa.gov/node/10810), [NOAA lightning safety](https://www.noaa.gov/jetstream/lightning-safety).
- Speed of sound in dry air: 331.3 + 0.606 × temperature in °C, in m/s (the usual school formula).
- Copy paper of 80 g/m² has an optical density of about 0.5 through a yellow filter, so about a third of the light ([US patent 8,088,474](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/8088474)). Coated paper lets 20% or less through. The 25% here lies between the two.

## Guesses to confirm with a teacher

- Shares of light: clear plastic 90%, tracing paper 65%, thin cloth 42%, white paper 25%, cardboard 0%. Each investigation shifts the three in the middle by up to 7%. A second sheet is taken to let the same share through again. That is only nearly true for sheets that scatter light.
- The meter shows 100 with nothing in the way at 20 cm, and a quarter of that at twice the distance.
- The torch is a very small lamp level with the foot of the toy, so the shadow has a sharp edge. A real torch gives a blurred one.
- The string gives 440 shakes at 30 cm, tight and thin. A loose one gives 75% of that and a thick one 60%. Each investigation shifts all of them by up to 5%. "Shakes" are full swings to and fro (Hz).
- The number of toys in two mirrors holds for 180, 90, 60, 45, 36 and 30 degrees wherever the toy stands. Other angles are left out, because there it depends on where the toy and the eye are.
- The storm runs three times as fast as a real one, and the stopwatch shows real seconds. Real thunder rumbles for a while; the stopwatch stops at its start. Wind is left out.
- English sentences are at most 16 words and below Grade 4 by the Flesch-Kincaid formula. No child has tried the lab.

## Sounds

The note is made of five sine waves and the thunder of filtered noise, both in the browser (Web Audio). Nothing is loaded. Without sound every activity can still be done: the note is also shown as a wave, and the stopwatch stops by itself.

## The reading pages

Each activity has a page on the site (`offlinelabs-site/src/read/young/`). It takes "Why does it happen?", "At home" and "Now try it" from this bench, so a change here changes the page, too. Facts that only the pages have:

- Many bats find their way with echoes, but most fruit bats do not: [UNSW](https://www.unsw.edu.au/news/2021/03/fruit-bats-are-the-only-bats-that-cant-use-echolocation--now-we-). Hence "many bats".
- "Stay inside, away from windows and doors" until 30 minutes after the last thunder: [US National Weather Service](https://www.weather.gov/safety/lightning-tips) and [CDC](https://www.cdc.gov/lightning/safety/index.html). So the child in the drawing sits far from the window.
- The toy in the drawing of the two mirrors is a spinning top, which looks the same from every side. A bird would have to look the other way in some of the mirrors.

## Not tested

- A real low-cost phone, children, and the read-aloud button with real voices. It was played in Chrome 72, 79 and 92 and in the engines of Safari 14.2 and 15.4 on a computer.
- All translations are machine drafts that no native speaker has checked.
