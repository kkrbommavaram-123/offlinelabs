# More lenses and mirrors: notes

`node mirrors-lab/build.js` makes `dist/mirrors-lab.html` (one offline file). `node --test mirrors-lab/test/*.test.js` runs the tests.

- `src/kernel.js`: the physics. What each scale shows, and when an image is sharp. No page code and no text.
- `src/practicals.js`: the nine practicals, their hidden values, the set-up checks, the best line and the answers. Messages are returned as keys.
- `src/draw.js`: the pictures, on a phone and on a wide screen, and the close-up of each scale.
- `src/app.js`: the controls, the graph and Practical Mode.

It stands beside the Optics lab because that lab has too little room left below 300,000 bytes.

## The physics

All lenses and mirrors follow the laws for thin lenses and for rays close to the axis.

- **plane**: the angle of reflection equals the angle of incidence. The pin stands d in front of the mirror, and tan r = x ÷ d, so the slope of x against tan r is the distance of the image behind the mirror.
- **half**: the ray goes in through the round side along a radius, so it bends only at the flat side: sin r = n sin i. Beyond sin C = 1 ÷ n all light is reflected. The protractor for the ray outside lies crooked, so its zero is 3 to 6° off, and the student has to take this away.
- **depth**: 1 to 5 plates on an ink cross. The cross seems to rise by d × (1 − 1/n).
- **convex**: a convex lens (f = 18 cm) and the mirror. The light comes back on itself when it meets the mirror at right angles. Then the image of the lens is at the centre of curvature, and f = R ÷ 2. The tip of the pin stands beside its pointer, so the pointers show 1.4 to 2.2 cm more than the true distance (index correction).
- **concave**: the convex lens makes an image at I. The concave lens stands u in front of it and moves it to v: f = u × v ÷ (v − u).
- **liquid**: an equal-sided glass lens (n = 1.52) on a plane mirror. The liquid under it is a lens with one hollow side: 1/f₁ − 1/F = (n − 1) ÷ R.
The scale starts at the plane mirror, and the middle of the lens is 0.7 to 1.2 cm higher.
- **pool**: a pin above a concave mirror, dry at its centre of curvature and then with a liquid d deep: n = (h₁ − d) ÷ (h₂ − d).
- **pair**: thin lenses that touch: 1/F = 1/fₓ + 1/f. The student finds fₓ and picks the lens that gives the wanted F.
- **slit**: the bright middle on the screen is w = 2λD ÷ a wide, from the first dark place on one side to the first on the other. The brightness is (sin q ÷ q)² with q = πa sin θ ÷ λ.

## How a practical is marked

- Seven practicals give a straight line through zero. `convex` and `pair` give a level line, the mean of the rows. The student drags a ring.
- The answer is compared with the hidden value, and the arithmetic with the student's own drawing or with the best one (to 3% and the rounding). An answer rounded to two figures counts as well, so 10.4 written as 10 gets no note about the arithmetic. It must still lie within the limit for "good" itself. When only the rounding took it out of that limit, the feedback says so and asks for three digits. The feedback names each reading that was written down wrongly and each reading of an image that was not sharp.
- Good and fair results: 6 and 12% for `plane` and `slit`; 5 and 10% for `convex`, `concave` and `pair`; 4 and 8% for `half`; 3 and 6% for `depth` and `pool`; 2 and 4% for `liquid`. A result is "good" only when no reading was written down wrongly, every image was sharp and the arithmetic is right.
- The greatest error of 2,000 simulated careful students in each practical was 0.75% (`liquid`) to 4.7% (`slit`), always inside "good".
- Until the first reading the bench shows the set-up that the text describes, with the same value on its scale (`scene` in `src/practicals.js`).
- The corrections from the set-up (`zero`, `gap`, `half`) are large enough that a student who forgets one is not "good". With the smaller ones of the first version most answers without the correction still were (562 of 600 for `convex`). A test counts this.
- Accepted: in `pool` the short rule n = h₁ ÷ h₂, without d, is "good" too, because that is the usual method for a thin layer.
- Accepted: the focal lengths of the convex mirror and of the concave lens with or without a minus sign (`number()` in `practicals.js`). A concave lens has a negative focal length in every sign convention, a convex mirror only where real is positive; with the convention of the NCERT books it is positive.
- A reading of `plane`, `half` or `slit` may be one small line beside the nearest one, as in the set-up: the true value often lies between two lines.
- An answer typed with three figures, such as 1.30, does not count as rounded to two.
- A reading that cannot be worked out, such as a ray at 90°, is refused at once. Other wrong readings are taken and named in the feedback.
- The ring starts far from every possible answer, so a ring that nobody has moved is never marked as good, even when the answer is worked out from the readings without it.
- "Good" also needs the student's own line (`away()` in `practicals.js`). A line through zero may be at most 8% of the height of the graph from the best one at the last point. The answer from the student's own line must also be at least fair, beside the true one or the one from the best line. A line within 2% is always close enough, because a finger hardly lays it better. A level line may be as far off as a fair answer. A line that passes by a misread or blurred point and lies close to all the others (three or more) counts as laid. The other labs use the same rule.

## Where the numbers and facts come from

- Refractive indices (ice 1.31, water 1.33, alcohol 1.36, glycerol 1.47, acrylic 1.49, glass 1.52, flint glass 1.62, diamond 2.42): HyperPhysics, "Index of refraction", and Wikipedia, "List of refractive indices".
- Critical angle, optical fibres, and 24.4° for diamond: OpenStax, University Physics 3, section 1.4.
- Slit: OpenStax, University Physics 3, sections 4.1 and 4.2. The first dark place is at a sin θ = λ, the middle is about 2λ ÷ a wide and much brighter than the sides, and the second bright place has 4.5% of its brightness.
- Never look into a laser, take care with reflections, a slit from two blades: UNSW Physclips, diffraction labs.
- Convex mirror with a convex lens; liquid under a lens, with few drops and no parallax: byjus.com.
- Thin layer of liquid in a concave mirror: arXiv 1202.2404. The depth d in the formula was worked out here from the same idea.
- Power in dioptres, negative for a diverging lens, powers add up for lenses in contact: sathee.iitk.ac.in.
- Not from a source: the chosen sizes (thickness of the plates, radii, focal lengths, slit widths), the offsets of the scales, and how far from the sharp place an image still looks sharp (0.15 cm on the bench, 0.015 cm in the microscope).

## In the exam lists

- CBSE Class 12: convex mirror, concave lens, slab with travelling microscope, liquid with convex lens and plane mirror, liquid with concave mirror, and the activities on diffraction and on a lens combination. The CBSE row names a concave mirror **and a plane mirror**. No source was found for what the plane mirror does there, so `pool` uses the concave mirror alone, and the usual method.
- Cambridge IGCSE: reflection, and the half-round block with the critical angle. WAEC: reflection, real and apparent depth. KCSE: reflection, and the refractive index with a pin, a mirror and a liquid (`pool`).
- WAEC and KCSE were compared only with the list of practicals for this project, not with the official syllabus.

## Simplified

- All lenses are thin. In `liquid` the five lenses share one height t of their middle, and t is large (0.7 to 1.2 cm) so that forgetting it matters. A real lens that thick would give n about 1 to 2% too low by this method.
- No blurred edges from thick lenses or far-off rays, no colours from the glass, and no reflection from the front of the mirror.
- The microscope reads to 0.01 cm here, a real one to 0.001 cm. The lab says so.
- The slit is lit by one pure colour, and the dark places are read to 1 mm.
- The sizes in the pictures are not to scale.

## Languages

English was written first. The other nine are machine drafts and need a science teacher who teaches in that language. The tests check that every line is there and that its numbers and blanks match. `ₓ` (as in fₓ) was added to the formula signs in `shared/i18n.js`, because Arabic showed it on the wrong side.
