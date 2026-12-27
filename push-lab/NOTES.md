# Pushes and pulls: notes

A bench for young children (ages 8 to 14). `node push-lab/build.js` makes `dist/push-lab.html` (one offline file, kept under 300,000 bytes). `node --test push-lab/test/*.test.js` runs the tests. On the site it is `/pushes-and-pulls/`, and in `catalog.json` it is called `push`.

- `src/kernel.js`: the science of the five activities. No page code in it.
- `src/practicals.js`: the five investigations, their hidden values, checks, questions and reasons.
- `src/draw.js`, `src/app.js`: the picture, the movement and the controls.

It follows `glow-lab/` and the README section "A bench for young children".

## The five activities

| Activity | Change | Read | What a child finds |
| --- | --- | --- | --- |
| stick | the thing under the magnet | force meter (N) | only iron and steel stick, not every metal |
| cards | cards between magnet and clips | paper clips that hang | the pull goes through cards, but gets weaker fast |
| boat | width of a square foil boat | weights of 10 g before it sinks | a wide boat pushes more water aside and carries more |
| chute | width of a square parachute | stopwatch (s) | a bigger parachute falls more slowly |
| band | how far the car is pulled back | tape (cm) | twice as far back, about four times as far along |

## Where it fits

NCERT Curiosity Class 6, chapter 4 (Exploring Magnets) and Class 8, chapter 5 (Exploring Forces, which also has floating and sinking). The car with the rubber band goes beyond those chapters. None of this is a board practical.

## Sources

- Two or more swallowed magnets can attract each other through the walls of the intestine and cause holes and blockages: [US Consumer Product Safety Commission](https://www.cpsc.gov/s3fs-public/5221.pdf). It tells people to get medical help at once.
- Floating is worked out by Archimedes' principle: density of foil 2.7 g/cm³, water 1.0 g/cm³, and 1.2 g/cm³ for water that holds nearly as much salt as it can.
- The fall is the exact answer for a push of the air that grows with the square of the speed: air 1.2 kg/m³ and a drag coefficient of 0.8 for the whole area of a flat cloth. The test compares it with a fall worked out in small steps.

## Guesses to confirm with a teacher

- Pull of the magnet: 2.6 N on the nail and 4.4 N on the can. A weak magnet pulls half as hard, and a sheet of paper takes away 30%. Each investigation shifts all of this by up to 7%.
- Foil and copper show exactly 0 N. Their real pull is far too small to feel.
- "Steel" here means the steel of nails and food cans. Many spoons and pots are made of stainless steel that a magnet does not pull. The tip for home and the About page say so.
- Clips: 18 small ones without a card (a weak magnet holds 70% of that, and a big clip weighs half as much again), and the number falls with the square of the distance, counted from 2 mm inside the magnet. Real clips also hang in tangles.
- The boat is perfect: straight sides, foil 0.1 mm thick (thicker than most kitchen foil) that does not bend, and weights that are spread evenly. A real one carries less.
- Toy and parachute together have a mass of 10 g (light) or 30 g (heavy). The parachute is open from the start and falls straight down. It is drawn 1.7 times as large as the ladder beside it, so that a small one can be seen. The lab says that it is drawn too large.
- The car rolls 4 cm for each square centimetre of stretch (16, 64, 144 and 256 cm). A carpet or a load halves the way. This takes a rubber band as a perfect spring and the rubbing as steady; real bands and wheels are not that regular.
- English sentences are at most 16 words and below Grade 4 by the Flesch-Kincaid formula. No child has tried the lab.

## The reading pages

Each activity has a page on the site (`offlinelabs-site/src/read/young/`). It takes "Why does it happen?", "At home" and "Now try it" from this bench, so a change here changes the page, too. Facts that only the pages have:

- A hammer and a feather that fall equally fast on the Moon: Apollo 15, 2 August 1971, [NASA](https://nssdc.gsfc.nasa.gov/planetary/lunar/apollo_15_feather_drop.html).
- "Never jump from a high place" with an umbrella or a bed sheet is our own warning.

## Not tested

- A real low-cost phone, children, and the read-aloud button with real voices.
- All translations are machine drafts that no native speaker has checked.
