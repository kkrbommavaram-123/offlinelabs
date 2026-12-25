# Heat transfer and latent heat: notes

`node transfer-lab/build.js` makes `dist/transfer-lab.html` (one offline file). `node --test transfer-lab/test/*.test.js` runs the tests.

- `src/kernel.js`: the physics. What each scale shows, from the masses, the heat and the time. No page code and no text.
- `src/practicals.js`: the seven practicals, their hidden values, the set-up checks, the best line or point and the answers. Messages are returned as keys.
- `src/draw.js`: the pictures, on a phone and on a wide screen, and the close-up of each scale.
- `src/app.js`: the controls, the clock, the graph and Practical Mode.

## The physics

- **Heater.** The coil gives out V × I = I² × R. The foam cup leaks 0.03 W for each °C above the room, so c comes out a little too large and R a little too small, by 1 to 2%.
- **Ice.** The water gives heat that first melts the ice (334 kJ/kg) and then warms the melted ice from 0 °C.
- **Steam.** The steam gives 2257 kJ/kg when it turns into water, and then the heat of the hot water that cools down from 100 °C.
- **Dew point.** The pressure of water vapour in full air follows Tetens' formula. The mist is seen 0.3 °C below the dew point when the can cools, and is gone 0.3 °C above it when it warms up, so the mean of both kinds is right.
- **Waxed rods.** In the end the length without wax follows l² ∝ k, for rods of equal thickness and surface (Ingenhousz). The rods do not start at the zero of the ruler, and the student has to read where they do.
- **Radiating cube.** A face radiates in step with e × (T⁴ − T₀⁴), T in kelvin. The detector shows a little even without radiation, and the student has to read this zero mark.
- **Cans under a lamp, ring of tube, strip of two metals, flask in a hot bath:** free work and puzzles only. The strip follows the formula for two layers of equal thickness and equal stiffness, 1.5 × Δα × ΔT ÷ thickness. The level in the flask falls first because the glass warms up before the liquid.

## How a practical is marked

- Six practicals give a straight line through zero. The dew point is a ring on the printed curve of full air.
- The student's drawing is compared with the best one for the readings, and the arithmetic with the student's own drawing. The feedback names each value written down wrongly, and each reading of the can that was stopped too long after the mist changed (more than 0.9 °C).
- Good and fair results: 5 and 10% for ice and steam, 8 and 16% for the dew point, 6 and 12% for the other four.
- "Good" also needs the student's own drawing, even when the answer is worked out from the readings without it (`away` in `src/practicals.js`). A line may be at most 8% of the height of the graph from the best one, at the first and the last point, and its answer must be at least "fair". A line within 2% of that height is always close enough, because a finger on a small phone hardly lays it better. For the ring on the curve only the answer counts. When the line passes one reading by, its answer is still compared with the true one or the one through all the readings, so no point can be left out to make a wrong line right.
- A result is "good" only when no reading was written down wrongly and the arithmetic follows from the student's drawing or from the best one (to 3% and the rounding). Otherwise it is "fair" at most. An answer rounded to two figures counts as well, so 135 written as 140 gets no note about the arithmetic. It must still lie within the limit for "good" itself. When only the rounding took it out of that limit, the feedback says so and asks for three digits.
- The rings start outside every possible answer, so a ring that nobody has moved is never marked as good.
- The room is at least 26 °C for the dew point. In a colder room, a student who divides the temperatures instead of the pressures can come out right by chance.
- Hidden values keep wrong working from coming out right by chance: the liquid is never water (c 1.9 to 3.9), rod X is far from aluminium (130 to 200 or 260 to 330 W/(m °C)), the rods start at 4 to 6 cm and the detector's zero is 0.7 to 1.2 mV.
- An answer that fits the readings with the start of the ruler or the zero mark left in counts as wrong arithmetic, and the feedback says what to take away (`raw`, `ways`, text `fbRaw`).
- Known limits. A student who averages all four rods without taking the start away can still be right by chance, because the faults of long and short rods cancel. In the ice and steam practicals the hidden value is the one from the book, so a book answer passes when the readings and the line are right. For the dew point, readings of mist that comes are asked for together with mist that goes, but an answer from the first kind alone is within the limit about three times in ten.

## Where the numbers come from

- Specific heat in kJ/(kg °C): water 4.18, glycerol 2.43, olive oil 1.97 (Engineering Toolbox). Latent heat of water: 334 and 2257 kJ/kg (Lumen Physics gives 334 and 2256).
- Conductivity in W/(m °C): copper 390, aluminium 230, brass 110, iron 78, glass 0.9 (HyperPhysics and Wikipedia, rounded).
- Radiation of the faces: dull black 0.96, white paint 0.92, dull metal 0.25, shiny metal 0.05. A white painted surface is nearly as good as a black one (Wikipedia, Leslie cube). Many school books put white far below black. The lab says so.
- Growth for each °C, × 10⁻⁶: aluminium 24, brass 19, iron 12 (HyperPhysics), invar 1.2 (Wikipedia). Glycerol 5 × 10⁻⁴ by volume (Engineering Toolbox).
- Vapour pressure: Tetens' formula, within 0.1% of the tables from 0 to 50 °C (Wikipedia).
- Estimates without a source: how much of the lamp's light each can takes in (black 95%, white 25%, shiny 12%), the heat that leaks out, the speed of the water in the ring, and how fast the glass and the liquid of the flask warm up.

## In the exam lists

- CBSE Class 11 physics: the activities on a strip of two metals and on the level of a liquid in a container that is heated. Both are free work in Explore Mode.
- WAEC, KCSE and Cambridge IGCSE: see `offlinelabs-site/src/tracks/`. In IGCSE 0625, specific heat capacity and the experiments with surfaces that send out and take in infrared radiation are only in the Supplement.
- Checked in December 2026. Official document: Cambridge IGCSE 0625. CBSE, KCSE and WAEC only from copies on other sites.
- The specific heat of a solid is a metal block in Explore Mode here, and a guided practical in `heat-lab/`.

## Simplified

- The ice is dry and at 0 °C. The steam brings no drops of water with it. Only the heater's cup and the cans under the lamp lose heat to the room.
- All of the coil's heat goes into the liquid at once, and the liquid is equally warm everywhere.
- The time of the wax is not to scale: every rod is finished after 20 minutes.
- The sizes in the pictures are not all to scale, and the lab says so.
- In free work a metal block weighs 1 or 2 kg and a liquid 200 g or 1 kg, so the thermometer never passes 100 °C and all six can be compared at 1 kg.

## Languages

English was written first. The other nine are machine drafts and need a science teacher who teaches in that language. The tests check that every line is there and that its numbers and blanks match.
