# Offline Labs

Free science lab simulators for schools without labs or internet. Live at https://offlinelabs.org.

- `titration-lab/`: the acid-base titration lab (CBSE Class XI, in English, Hindi, Telugu, Tamil, Bengali, Arabic, Spanish, French, Portuguese and Swahili). `node titration-lab/build.js` makes one offline HTML file; `node --test titration-lab/test/kernel.test.js` runs the chemistry tests, and `strings.test.js` beside it checks the translations. Open guesses are in `titration-lab/NOTES.md`.
- `circuit-lab/`: the circuit bench (five CBSE electricity practicals for Classes 10 and 12, and free wiring), in the same languages. `node circuit-lab/build.js` makes one offline HTML file; `node --test circuit-lab/test/*.test.js` runs its tests. Open guesses are in `circuit-lab/NOTES.md`.
- `optics-lab/`: the optical bench (five CBSE light practicals for Classes 10 and 12, and free set-ups with lenses, mirrors, a glass slab and a prism), in the same languages. `node optics-lab/build.js` makes one offline HTML file; `node --test optics-lab/test/*.test.js` runs its tests. Open guesses are in `optics-lab/NOTES.md`.
- `microscope-lab/`: the light microscope (five biology practicals, four of them from the CBSE syllabus for Classes 10 to 12, and ten slides to explore), in the same languages. `node microscope-lab/build.js` makes one offline HTML file; `node --test microscope-lab/test/*.test.js` runs its tests. Open guesses are in `microscope-lab/NOTES.md`.
- `pendulum-lab/`: the pendulum (four practicals, three of them from the CBSE Class 11 syllabus, and six worlds to explore), in the same languages. `node pendulum-lab/build.js` makes one offline HTML file; `node --test pendulum-lab/test/*.test.js` runs its tests. Open guesses are in `pendulum-lab/NOTES.md`.
- `sound-lab/`: the resonance tube (four practicals, one of them from the CBSE Class 11 syllabus, and free work with eight forks, a loudspeaker and five tubes), in the same languages. `node sound-lab/build.js` makes one offline HTML file; `node --test sound-lab/test/*.test.js` runs its tests. Open guesses are in `sound-lab/NOTES.md`.
- `redox-lab/`: the permanganate titration (four practicals, two of them from the CBSE Class 12 syllabus, and free work with three samples and four choices of acid), in the same languages. `node redox-lab/build.js` makes one offline HTML file; `node --test redox-lab/test/*.test.js` runs its tests. Open guesses are in `redox-lab/NOTES.md`.
- `salt-lab/`: the unknown salt (salt analysis for CBSE Classes 11 and 12: four practicals and free work with 53 salts and 33 tests), in the same languages. `node salt-lab/build.js` makes one offline HTML file; `node --test salt-lab/test/*.test.js` runs its tests. Open guesses are in `salt-lab/NOTES.md`.
- `kitchen-lab/`: the Kitchen and water lab for children aged 8 to 13 (muddy water, mixtures, circuits, acids and bases, ice to steam), in the same languages. `node kitchen-lab/build.js` makes one offline HTML file; `node --test kitchen-lab/test/*.test.js` runs its tests. Open guesses are in `kitchen-lab/NOTES.md`.
- `balance-lab/`: Balance, pulleys and ramps for children aged 8 to 14 (a seesaw, pulleys, a cart on a ramp, a tilted board, a sliding block), in the same languages. `node balance-lab/build.js` makes one offline HTML file; `node --test balance-lab/test/*.test.js` runs its tests. Open guesses are in `balance-lab/NOTES.md`.
- `sky-lab/`: Sky, seasons and shadows for children aged 8 to 15 (a stick's shadow, the Sun through the year, a globe that tilts, the shapes of the Moon, eclipses), in the same languages. `node sky-lab/build.js` makes one offline HTML file; `node --test sky-lab/test/*.test.js` runs its tests. Open guesses are in `sky-lab/NOTES.md`.
- `measure-lab/`: Measuring, graphs and chance for children aged 8 to 15 (a ruler, a protractor, mixed warm water, tiles and cubes, points and a line by eye, up to 1000 throws of a coin, a spinner or a die), in the same languages. `node measure-lab/build.js` makes one offline HTML file; `node --test measure-lab/test/*.test.js` runs its tests. Open guesses are in `measure-lab/NOTES.md`.
- `shared/pack.js`: squeezes the ten languages inside a built lab file so that it stays under 300 KB. Every lab uses it.
- `shared/sheet.js` and `shared/sheet.css`: the printable one-page lab sheet and the five viva questions of every exam-level practical. `node shared/test/sheet.browser.js` finishes every practical in every language and checks that its sheet fits on one A4 or Letter page (build the site first; add a lab id to test one lab, and a folder to keep the PDFs).
- `shared/discover.js`, `shared/discover.css` and `shared/discover.json`: the Discover tab of every exam-level lab, with four short puzzles for ages 9 to 14 on the same bench. `node shared/test/discover.browser.js` solves every puzzle in a real browser.
- `shared/build.js`: small helpers for the labs' `build.js` (takes comments out of the built file, adds the shared Discover words).
- `shared/save.js`: keeps a practical across a reload or a phone that closes the page, in the student's own browser. Every lab must use it. `node --test shared/test/*.test.js` runs its tests, and `node shared/test/reload.browser.js` reloads every lab in the middle of every practical (needs Playwright; build the site first). GitHub runs both on each pull request.
- `shared/i18n.js`: the language list, text direction and default language (English), used by the labs and the website. All text is in the `src/strings.json` of each lab and of `offlinelabs-site/`.
- `shared/noscript.html`: the message shown when a lab file is opened in an app that cannot run scripts, such as Android's built-in HTML viewer. Each lab's build adds it; a new language needs a line here too.
- `offlinelabs-site/`: the offlinelabs.org website (landing page, about page, offline caching, download file). `node offlinelabs-site/build.js` builds everything into `offlinelabs-site/public/`. Hosting steps: `offlinelabs-site/DEPLOY.md`.
- `offlinelabs-site/bundle/`: the packages for places without internet, made by the same build from every lab that is `ready`: all labs in one ZIP, a Kiwix file and a Kolibri channel. `offlinelabs-site/SCHOOL-SERVERS.md` tells how to publish them.

The code is under the MIT licence (`LICENSE`). Text, pictures and translations are under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), with credit to Offline Labs.

No dependencies: only Node.js 18 or newer is needed to build.

## Add a topic, a lab or a board

Everything the library shows comes from data files in `offlinelabs-site/src/`; English text goes in `strings.json` with the same keys in every language.

- **Board, country or group:** add `tracks/<id>.json` (copy `cbse.json`). The build makes `/tracks/<id>/`, a tile on `/tracks/` and its name on the home page. `"check": true` adds the shared line that the list is not complete and not official. Text keys: `title.track.<id>`, `track.<id>`, `track.<id>.where`, `.title`, `.lead`, `.source`, one `track.<id>.<group>` per class, and one `<id>.<practical>` per practical. To reuse text that is already there, write its whole key in the track file, such as `"cbse.lens"` or `"subject.physics"` (see `waec.json`). `<id>.<practical>.note` adds a line under a practical, for example where the lab differs from the exam.
- **Universal topic:** add `["<topic>", "<lab>"]` under a subject in `catalog.json`. Text keys: `topic.<topic>` and `topic.<topic>.text`.
- **Lab:** add it to `catalog.json`. With no `"ready": true` it is drawn in chalk (`chalk.json`) and has no link. When it works, set `ready`, `url` and `file`, add it to `LABS` in `offlinelabs-site/build.js`, add the picture `src/img/<lab>.jpg` and the text key `lab.<lab>.facts`, and take its drawing out of `chalk.json`. In a track file, a third item such as `["ohm", "circuits", "ohm"]` opens that practical directly, and one that starts with `#`, such as `"#slide-leaf"`, opens the lab at that place. Topics take a `#` place too.
- **Keeping work, in every lab:** put `/*@SAVE@*/` in `shell.html` and `build.js` as the other labs do, and call `OfflineSave.start({ ... })` at the end of `app.js`; the options are explained in `shared/save.js`. Give the practical (`state.exam`) an `id`, a random `run` and a `maxStep`, and keep everything it needs in plain data. Use the shared ids (`panelExam`, `tabExam`, `selPractical`, `st0`, `btnLock`, `btnAuto`, `btnCheck`, `entry`, `btnLog`) so that `shared/test/reload.browser.js` tests the new lab by itself. The site build stops if a lab that is `ready` does not call `OfflineSave.start`. If you change the shape of `state.exam` later, raise `v`.
- **Printable sheet, in every exam-level lab:** put `/*@SHEET@*/` in `shell.html`, and add `sheet.css` and `sheet.js` in `build.js` as the pendulum lab does. In `app.js` call `OfflineSheet.start({ t, data })`, and call the function it returns each time the page is drawn, with the id of the submitted practical or `null`. `shared/sheet.js` explains what `data()` returns. In `strings.json` give each practical `app.<id>` (apparatus), `care.<id>` (precautions, split by `|`) and `viva.<id>.0.q` to `viva.<id>.4.a` (five questions with answers), in every language. Then add a finished practical to `DONE` in `shared/test/sheet.browser.js` and the lab to the list in `shared/test/sheet.test.js`. A new language also needs its line in `shared/sheet.js`.
- **Discover puzzles, in every exam-level lab:** three to five short puzzles for ages 9 to 14 on the bench of Explore Mode, with no tables and no marks.
  - Put `/*@DISCOVER@*/` in `shell.html` and change `build.js` as the pendulum lab does. At the end of `app.js`, after `OfflineSave.start`, call `OfflineDiscover.start({ ... })`; the options and the three kinds of puzzle are explained in `shared/discover.js`.
  - A puzzle looks at the state of the bench, so any way of solving it counts. In a mystery the child has to test all three things before an answer is taken.
  - Text keys are `d.<puzzle>.name`, `.task`, `.hint` and `.why`, plus what the lab says when it is not solved yet. English sentences have at most 16 words. If the real thing can hurt, add `d.safe` and `safe: true`.
  - Add a solution to `SOLVE` in `shared/test/discover.browser.js`, the lab to `shared/test/discover.test.js`, and one puzzle to `puzzles` in `catalog.json`, which fills the list on `/young/`. `#discover-<puzzle>` in the address opens a puzzle.
- **A bench for young children:** add the lab to `catalog.json` as above and to its `young` list, which fills the page `/young/`; each activity there has the text keys `young.<activity>` and `.text`. Follow `kitchen-lab/`:
  - Two modes, Play and Investigate. An investigation has five steps: guess, plan, test, graph (or sort), explain.
  - `shared/young.css` after `lab.css` for bigger text and buttons (put `class="young"` on `<html>`, not on `<body>`).
  - `shared/fair.js` for the fair test: the child changes one thing, and a result where something else changed is marked and does not count.
  - `shared/voice.js` for the read-aloud button. It uses only voices that are on the phone.
  - Each reading is checked at once, with a hint first and "Help me read it" after. The child draws the graph and the lab checks it.
  - The test in `kitchen-lab/test/strings.test.js` keeps English sentences short and at a low reading level. Copy it.
  - One saved investigation for each activity, so that moving between them loses nothing.

The look (colours, type, icons) is shared: `offlinelabs-site/src/site.css` for the site, `shared/lab.css` for the labs, `offlinelabs-site/tools/make-images.js` to redraw icons and pictures. The Barlow font in `shared/fonts/` is under the SIL Open Font License.

## Cloudflare Pages settings

- Framework preset: None
- Build command: `node offlinelabs-site/build.js`
- Build output directory: `offlinelabs-site/public`
