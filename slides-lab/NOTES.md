# Prepared slides: notes

- `src/slides.js`: 25 slides. Each knows where every cell lies, which part is at any place (`part(x, y)`), and one place for each part (`find`). They are added to `ScopeSlides.MAKE` of `microscope-lab/src/slides.js`.
- `src/paint.js`: the painters, added to `ScopeDraw.PAINT` of `microscope-lab/src/draw.js`, and the frame around the eyepiece. The optics, the eyepiece and the mesh of cells come from the microscope lab. `build.js` leaves out what this lab does not need and stops if those lines have changed.
- `src/kernel.js`: what a careful student sees for each slide and look (`TRUTH`), and where the microscope goes for it (`VIEW`). If you change a drawing, look at every place of `VIEW` again.
- `src/practicals.js`: eight practicals. `TELLS` says which observations are enough to name a slide. A test checks that no other slide of the same practical shows the same.

## What is real and what is ours

- **Pictures** are drawn from numbers, never photos. The picture is upright, as in a camera, and always in focus with good light. Focusing is practised in the microscope lab. A lens shows 18 mm ÷ its magnification; anything closer is a magnifier (the small number with the lens sign), so it shows no finer detail than a real lens would.
- **Sizes** are typical: egg cell about 100 µm, blastocyst about 150 µm (180 with its coat), red blood cell 7 to 8 µm, *Entamoeba histolytica* 15 to 20 µm, its cyst 12 to 15 µm, *Ascaris* egg 45 to 75 µm, ring of *Plasmodium falciparum* about one fifth of the red cell (CDC DPDx), Paramecium 170 to 330 µm.
- **Colours**: plants as with safranin and fast green (hard walls red, soft walls green), animals as with haematoxylin and eosin, blood as with Giemsa.
- **Places in Practical Mode** (`VIEW` in `kernel.js`): "the whole slide" must show all of it, and "the centre" of the maize root must show no xylem. A test checks both.
- **Roots and stems**: the bean root has four xylem arms, the maize root ten groups in a ring. The differences follow NCERT Class 11 (dicot and monocot root and stem) and the CBSE manual.
- **Leaves**: most pores of the dicot leaf are on the lower side (one on the upper side for three or four on the lower), the maize leaf has about as many on both. Maize is a C4 plant, so its bundle sheath is green and makes the sugar.
- **Meiosis**: the anther has 6, 7 or 8 pairs. Rye has 7 and onion 8. A wall after the first division (the stage "two cells") is typical of monocots, such as onion, rye and maize. In most dicots the walls form only after the second division, so do not call this slide a bean or a pea. Partners have the same colour, as on a real slide.
- **Germs**: these pictures are for learning what the organisms look like. They are no test. Real samples from people do not belong in a school lab.
- **Entamoeba**: eaten red cells are the usual sign of *E. histolytica*; other species look very similar without them.
