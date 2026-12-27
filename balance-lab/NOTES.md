# Balance, pulleys and ramps: notes

The second bench for young children (ages 8 to 14). `node balance-lab/build.js` makes `dist/balance-lab.html` (one offline file, kept under 300,000 bytes). `node --test balance-lab/test/*.test.js` runs the tests.

- `src/kernel.js`: the physics of the five activities. No page code in it.
- `src/practicals.js`: the five investigations, their hidden values, checks, questions and reasons.
- `src/draw.js`, `src/app.js`: the picture and the controls.

It follows `kitchen-lab/` and the README section "A bench for young children".

## The five activities

| Activity | Change | Read | What a child finds |
| --- | --- | --- | --- |
| seesaw | the mark where the blocks hang | number of blocks | mark × blocks is always the same |
| pulley | ropes that hold the box | pull (N) | four ropes, about a quarter of the pull, four times the rope |
| slope | length of the ramp, same height | pull (N) | twice as long, about half the pull |
| tilt | surface | angle where the block slips | grip depends on the surfaces, not on the weight |
| slide | start height | distance on the floor | twice as high, about twice as far |

## Where it fits

The friction and force measuring go with NCERT Curiosity Class 8, chapter 5 (Exploring forces). The seesaw and the pulleys go beyond that chapter. None of this is a board practical.

## Guesses to confirm with a teacher

- Each oiled wheel passes on 97% of the pull and a dry one 87%. The small block with wheels weighs 0.3 to 0.5 N. So one rope needs a little more than the load, and four ropes a little more than a quarter.
- The spring scale shows the pull while the box or cart goes up at a steady, slow speed, and keeps showing it when the child stops.
- The cart has a rolling resistance of 2% of the force on its wheels.
- Grip (coefficient at rest) of a wooden block: ice 0.05, plastic tray 0.22, wood 0.40, cloth 0.52, sandpaper 0.72. With rubber under it: 0.12, 0.50, 0.70, 0.75, 0.92. Each investigation shifts them all by up to 7%. A sliding block has 75% of the grip at rest.
- Weight changes neither the slipping angle nor the sliding distance. That is the usual school model; real rubber differs a little.
- The floors have 0.28 (tiles), 0.42 (mat) and 0.60 (grass), and the ramp 0.05. The bottom of the ramp is taken as smoothly curved, so nothing is lost there. Air is left out.
- The beam hangs a little below its pivot, so it tilts and comes to rest instead of falling to one side. The largest tilt is 13 degrees.
- On the seesaw, results are compared with the bench as it was given, because some other parcels balance at too few marks.
- English sentences are at most 16 words and below Grade 4 by the Flesch-Kincaid formula. No child has tried the lab.

## The reading pages

Each activity has a page on the site (`offlinelabs-site/src/read/young/`). It takes "Why does it happen?", "At home" and "Now try it" from this bench, so a change here changes the page, too. Doors, spanners, cranes, flagpoles, wheelchair ramps, screws, tyres and oil are everyday examples of the same rules.

## Not tested

- A real low-cost phone, Safari, children, and the read-aloud button with real voices.
- All translations are machine drafts that no native speaker has checked.
