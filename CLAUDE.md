# Offline Labs

Free science labs for children and students who have no lab and no internet. Each lab is one HTML file that works offline. Live at https://offlinelabs.org. What each folder holds, and how to add a lab, a practical, a puzzle, a reading page or a board: `README.md`. Read the part you need before you start.

## Before you open a pull request

If students can see the change, run the `verify` skill (`.claude/skills/verify/SKILL.md`) and put its report in the description of the pull request under the heading `## Verify report`. Passing tests are not enough: they check the code, not the science.

## Commands

```
node --test */test/*.test.js                 # all unit tests, about 15 s
node --test quadrat-lab/test/*.test.js       # one lab
node offlinelabs-site/build.js               # builds every lab and the site into offlinelabs-site/public/

# Browser tests: build the site first. Add a lab id from offlinelabs-site/src/catalog.json to test one lab.
npm install --no-save --no-package-lock playwright@1.63.0 && npx playwright install chromium
node shared/test/reload.browser.js quadrat
node shared/test/sheet.browser.js quadrat
node shared/test/discover.browser.js quadrat
node shared/test/drag.browser.js quadrat               # the graph stays in its place while the line is laid
node shared/test/testmode.browser.js quadrat
node shared/test/finish.browser.js crystals           # plays every practical of a lab to the end, as a student does
```

## Rules that must not break

- **Offline and private.** No request to another server, no sign-up, no ads, no tracking. The site promises this.
- **Small.** A built lab stays under 300,000 bytes. No dependencies.
- **Old phones.** A lab works in a browser from 2019. No `a?.b`, `a ?? b`, `(?<=x)` or `:is()`, and the script of a lab stands in `(function () { … })();`, not in a bare `{ … }`; `shared/test/old.test.js` checks this. Newer parts of the browser go into the script in `shared/noscript.html`.
- **Ten languages.** Every text key exists in all of them, with the same numbers and blanks. Write English first, in short, plain sentences. Spell it "sulphate", not "sulfate" (`shared/test/words.test.js` checks this).
- **Teacher codes keep working.** Never change the numbers or ranges of a practical that is live (`shared/unknowns.js`).
- **Saved work survives.** If you change the shape of `state.exam`, raise `v`.

## Working beside other threads

- Start each branch from `main`, not from another open branch. If your work needs one that is not merged yet, say so and wait.
- Two new labs always clash in the shared lists: `offlinelabs-site/src/catalog.json`, `offlinelabs-site/src/tracks/*.json`, `shared/unknowns.js`, `shared/test/codes.json` and the lab lists in `shared/test/*.js`. Both sides only add entries, so keep both. Never reuse a test number from `unknowns.js`: look at the open pull requests too. 1 to 255 are all used. New practicals take: physics 256 to 340, chemistry 341 to 425, biology 426 to 511. When a range is full, raise `PAGES` in `shared/testcode.js`: each page adds 128 numbers and no old code changes.
- Merge `main` in just before you open the pull request, and name any open one that yours clashes with.
- One lab or one topic per pull request.
