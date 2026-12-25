# Magnets and electromagnetism: notes

`node magnets-lab/build.js` makes `dist/magnets-lab.html` (one offline file). `node --test magnets-lab/test/*.test.js` runs the tests.

- `src/kernel.js`: the physics. What each scale and each needle shows. No page code and no text.
- `src/practicals.js`: the seven practicals, their hidden values, the set-up checks, the best line and the answers. Messages are returned as keys.
- `src/draw.js`: the pictures, on a phone and on a wide screen, and the close-up of each scale.
- `src/app.js`: the controls, the clock, the graph and Practical Mode.

## The physics

- **Magnets on paper.** A bar magnet acts like two poles 0.8 cm inside its ends. The field of each pole falls with the square of the distance, 12 mT at 1 cm. In the practical the student goes from dot to dot with a compass 1.6 cm long, and reads how far the line goes from the magnet.
- **Wire.** Five wires in one cable, B = 5 × 0.2 µT × I ÷ r (r in metres). The needle follows the field of the cable and the horizontal field of the Earth together, so tan θ = B ÷ B(Earth) for the compass north of the cable.
- **Long coil.** 20 cm long, 2.5 cm in radius: B in the middle = μ₀NI ÷ √(L² + 4r²), at an end μ₀NI ÷ 2√(L² + r²). Outside, it acts like two poles at its ends. Free work only.
- **Electromagnet.** The pull on the plate is k × (N × I ÷ 400)². With a wooden core there is no pull. Iron that is fully magnetised is left out, and the lab says so.
- **Force on a wire.** F = B × I × L. The magnets stand on a balance, which shows F ÷ g more when the wire is pushed up.
- **Magnet through a coil.** Each turn gives 0.002 V for 1 m/s while a pole goes through it. The film is slowed down to 40% of the time.
- **Coil with an iron core.** R stays the same, Z² = R² + (2πfL)². L is 12 mH without the core, 30 with half of it, 60 with all of it.
- **Electroscope.** The angle of the leaf grows with its charge. A charged body near the cap drives charge of the same kind down to the leaf. A body without charge makes the leaf fall by 30%.

## How a practical is marked

- Five practicals give straight lines through zero (two lines for the inductor). The field line is a ring at the top of a smooth line through the dots. The electroscope has no graph.
- The student's drawing is compared with the best one for the readings, and the arithmetic with the student's own drawing. The feedback names each value written down wrongly and each dot where the needle did not lie on the last dot (more than 3° off). The bench refuses such a dot, so that can only happen in work that was changed by hand.
- Good and fair results: 8 and 16% for the field line, 6 and 12% for the wire and the moving magnet, 5 and 10% for the electromagnet and the force, 7 and 14% for the inductor.
- A result is "good" only when no reading was written down wrongly and the arithmetic follows from the student's drawing or from the best one (to 3% and the rounding). Otherwise it is "fair" at most. An answer rounded to two figures counts as well, so 10.6 written as 11 gets no note about the arithmetic. It must still lie within the limit for "good" itself. When only the rounding took it out of that limit, the feedback says so and asks for three digits.
- Electroscope: a ball is proved positive or negative only by a leaf that rises, and proved to be without charge only by a leaf that falls with both charges. Right names without that proof are "fair". At least one ball of each kind is always there.
- The rings start outside every possible answer, so a ring that nobody has moved is never marked as good.
- Hidden values keep wrong working from coming out right by chance. No current of the table holds the load (`settle` moves the strength k, because a teacher may have set the load), the frequency is never within 3 Hz of 50 Hz, and R of the coil is large enough that Z alone does not give L.
- Known limit: for small angles θ and tan θ are nearly in step, so a student who uses θ in the wire practical can be right.
- The student's own drawing must lie close to the readings too, also when the answer is worked out from the readings without it. "Close" means at most 8% of the height of the graph away: for a line at the first and the last point, for the field line at its top. The answer from the student's own line must also be at least fair, beside the true one or the one from the best line. A line within 2% is always close enough, because a finger hardly lays it better. A line may also lie close to the readings that are left when the misread ones are taken out; those are named anyway. So work with rings that were never moved is never "good".

## Where the numbers and facts come from

- Horizontal field of the Earth: zero at the magnetic poles (NOAA NCEI, geomagnetism questions). The greatest value was worked out from the World Magnetic Model for 2025: 41.9 µT, near Thailand. The practical uses 25 to 42 µT.
- The poles of a bar magnet lie a little inside its ends: about 5/6 of its length apart (ora.it.com). Here 8.4 of 10 cm.
- Signs of rubbed rods: glass with silk and acetate positive, polythene with a duster negative (schoolphysics.co.uk; miniphysics.com names wool for acetate and polythene). Acrylic was left out because sources differ on its sign with wool.
- The leaf rises for the same charge and falls for the opposite one (LibreTexts, Tatum, 1.4). It also falls for a body without charge (ngondophysics.blogspot.com; digitalteachers.co.ug, electrostatics for Uganda: the leaf collapses for the opposite charge "or a neutral conductor").
- The iron core, how it stops growing stronger, and where electromagnets are used: Wikipedia, "Electromagnet".
- The inductor activity of CBSE Class 12, with direct and alternating current, with and without the core: infinitylearn.com.
- The pull grows with the square of the current because it grows with B² and B grows with I. This was worked out, not read in a source.
- Estimates without a source: how strong the magnets and the electromagnet are, 0.002 V for each turn, the inductances 12, 30 and 60 mH, and how far the leaf moves.

## In the exam lists

- CBSE Class 12 physics: "Measure the resistance and impedance of an inductor with or without iron core". The guided practical has the core. Without the core, and with half of it, it is free work.
- WAEC, KCSE and Cambridge IGCSE: see `offlinelabs-site/src/tracks/`. In IGCSE 0625 (syllabus for 2026 to 2028, version 2, read in a copy on a school's site) all these experiments are in the Core.
- Only free work in Explore Mode: the field of a long coil, two magnets, charging by rubbing, and the inductor without its core.
- Checked in December 2026. Official document: Cambridge IGCSE 0625, as a copy. CBSE, KCSE and WAEC only from copies on other sites.

## Simplified

- On the paper the field of the Earth is left out, and so is the compass's own effect. The lab says so on the site page and in the line "In a real lab".
- The iron is never fully magnetised, and it keeps no magnetism when the current stops.
- The iron core has no losses, and L does not change with the current.
- The electroscope loses no charge to the air.
- The sizes in the pictures are not all to scale, and the lab says so.

## Languages

English was written first. The other nine are machine drafts and need a science teacher who teaches in that language. The tests check that every line is there and that its numbers and blanks match.
