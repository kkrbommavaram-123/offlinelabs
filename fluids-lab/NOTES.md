# Springs and fluids: notes

`node fluids-lab/build.js` makes `dist/fluids-lab.html` (one offline file). `node --test fluids-lab/test/*.test.js` runs the tests.

- `src/kernel.js`: the physics. What each scale shows, from the load, the volume, the radius or the time. No page code and no text.
- `src/practicals.js`: the seven practicals, their hidden values, the set-up checks, the best line and the answers. Messages are returned as keys.
- `src/draw.js`: the pictures, on a phone and on a wide screen, and the close-up of each scale.
- `src/app.js`: the stopwatch, the controls, the graph and Practical Mode. It follows `rates-lab/src/app.js`.

## The physics

- **Spring.** Hooke's law: stretch = load ÷ stiffness, with g = 9.8 N/kg. Two springs in a row are half as stiff, two side by side twice as stiff.
- **Block.** The upthrust is the weight of the liquid pushed aside, and depends on the volume under the surface, not on the depth. A block lighter than the liquid floats, and the balance shows zero.
- **Ball.** Stokes' law: weight = upthrust + drag, and drag = 6πηrv. The highest Reynolds number in a practical is below 0.4, so the law holds well. The way needed to reach the steady speed is less than a millimetre and is left out.
- **Tube.** h = 2T cos θ ÷ (ρ g r). The angle is 0 for water, soapy water, alcohol and the unknown liquid, and 140° for mercury, which goes down.
- **Gas.** P × V stays the same at one temperature (Boyle). When it is warmed, P grows with the temperature in kelvin. P is the full pressure. Many real gauges show only what is above the pressure of the air, so the page says to add that.
- **Heated gas.** At a steady pressure the volume grows in step with the temperature in kelvin (Charles). Dry air is shut in a narrow tube by a drop that can slide, in a water bath. The length of the air stands for its volume: L = L₂₀ × (t + 273) ÷ 293. The line meets the axis at −273 °C (more exactly −273.15 °C).
- **Block on the balance and in the water.** Density = mass ÷ volume. The block sinks, so the water rises by its volume, and 1 mL is 1 cm³. In Practical Mode five painted blocks of one hidden metal are used, and nobody is told their volumes. Start level and volumes come in halves of a mL, and the cylinder has a line for each mL. The slope of mass against volume is the density.

## How a practical is marked

- Every graph is a straight line through zero, except the one of the heated gas. There the line is free, and its lower ring slides along the axis, where the length is zero.
- The first answer of the heated gas may be typed as 273 or as −273 (`number()` in `practicals.js`). The page asks for it without the minus sign, but −273 °C is what a student has learned.
- The student's line is compared with the best line through the readings, and the arithmetic with both: an answer that follows from either line is right.
- The feedback names each value written down wrongly, and each ball timed with a late start or stop.
- Good and fair results: 6 and 12% for the spring and the tube, 8 and 16% for the density, 10 and 20% for the viscosity, 5 and 10% for the pressed gas, 5 and 10% for the density of a metal, 6 and 12% for the heated gas. That one is wider because the line is drawn far beyond the points.
- "Good" also needs the student's own line, even when the answer is worked out from the readings without it. It may be at most 8% of the height of the graph from the best one, at the first and the last point. The answer that the line gives must also be at least "fair", beside the best line's answer or the true one, because a line near every point can still be tilted too far. A line within 2% of that height is always close enough, because a finger on a small phone hardly lays it better. A line that is close to the best one through all the readings but one is fine too, because a student may rightly pass by a slip. `start()` puts the rings far from every possible answer, so work with rings that were never moved is never "good". `shared/test/lines.test.js` checks this for any hidden values. When the line passes one reading by, its answer is still compared with the true one or the one through all the readings, so no point can be left out to make a wrong line right.
- A slip in the arithmetic is never "good" either, even when the answer is inside the limit. The answer must follow from the student's own line or from the best one, to 3% and half of the last digit asked for. An answer rounded to two figures counts as well.

## Where the numbers come from

- Densities (g/cm³): salt water 1.15 (about 20% salt), alcohol 0.79, cooking oil 0.92, glycerine 1.26, castor oil 0.96; wood 0.6, aluminium 2.7, iron 7.9, steel 7.8, glass 2.5.
- Densities of the metal blocks (g/cm³): gold 19.3, lead 11.3, copper 8.96, brass 8.5 (real brass 8.4 to 8.7), iron 7.9, aluminium 2.7.
- Viscosities at 20 °C (Pa s): glycerine 1.4, castor oil 0.99. Syrup is set to 3; real syrups differ widely.
- Surface tensions (mN/m): water 72, alcohol 22, soapy water about 30, mercury 486.
- These are textbook values, rounded, entered from general knowledge. The two viscosities were checked in December 2026: tables give 1.41 for pure glycerol (glycerine with a little water is much thinner) and 0.986 for castor oil.

## In the CBSE syllabus

Class 11 physics (2025-26 document): force constant of a helical spring, surface tension by capillary rise, viscosity from the terminal velocity of a sphere, pressure and volume of a gas, and the activity on detergent and surface tension. The 2026-27 document could not be opened. Upthrust is not on that list; it is taught in earlier classes and in many other countries. Charles's law and the density of a solid are not on it either, so the CBSE page does not list them. WAEC asks that the gas laws are "verified using simple apparatus" and had this experiment in Physics Paper 3 of Nov/Dec 2012. The KCSE Form 3 list names Charles's law and absolute zero. WAEC's list asks for density by "experimental determination for solids and liquids"; the KCSE and IGCSE lists have density too. Only a solid can be done here. The density of a liquid from its mass and volume is not built.

## Simplified

- The walls of a real jar slow the ball. In a jar of 4 cm a ball of 2 mm radius is about 20% slower than Stokes' law says, so a real result comes out too thick. The lab says that a wide jar is better.
- The unknown liquid in the tube has the density of water, so that T = 49 × h × r can be used.
- On the upthrust bench the water level in the beaker does not rise when the block goes in. On the density bench it does.
- The three gold puzzle blocks are solid, and the coat of paint has no mass. Density alone cannot tell gold from tungsten (19.25), so the page says that jewellers use other tests too.
- The balance weighs without error. A block that was in the water can be weighed again without drying it; the page says to weigh first. The thread takes up no room in the water.
- The spring has no weight of its own. The first reading is taken with the empty hanger, as at a real bench.
- The water bath is at its new temperature at once, and the air with it. The page tells students to stir and wait at a real bench.
- The trapped air is perfectly dry and never leaks, and the glass does not expand. Moist air would give too much expansion.
- The drop is oil. Many schools use concentrated sulfuric acid, which also dries the air; the page says that only a teacher should handle it.
- The gas is pressed slowly, so it stays at the temperature of the room.

## Languages

English was written first. The other nine are machine drafts and need a science teacher who teaches in that language. The tests check that every line is there and that its numbers and blanks match.
