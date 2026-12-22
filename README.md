# Offline Labs

Free science lab simulators for schools without labs or internet. Live at https://offlinelabs.org.

- `titration-lab/`: the acid-base titration lab (CBSE Class XI, in English, Hindi, Telugu, Tamil, Bengali, Arabic and Spanish). `node titration-lab/build.js` makes one offline HTML file; `node --test titration-lab/test/kernel.test.js` runs the chemistry tests, and `strings.test.js` beside it checks the translations. Open guesses are in `titration-lab/NOTES.md`.
- `shared/i18n.js`: the language list, text direction and default language (English), used by the lab and the website. All text is in `titration-lab/src/strings.json` and `offlinelabs-site/src/strings.json`.
- `offlinelabs-site/`: the offlinelabs.org website (landing page, about page, offline caching, download file). `node offlinelabs-site/build.js` builds everything into `offlinelabs-site/public/`. Hosting steps: `offlinelabs-site/DEPLOY.md`.

No dependencies: only Node.js 18 or newer is needed to build.

## Add a topic, a lab or a board

Everything the library shows comes from data files in `offlinelabs-site/src/`; English text goes in `strings.json` with the same keys in every language.

- **Board, country or group:** add `tracks/<id>.json` (copy `cbse.json`). The build makes `/tracks/<id>/`, a menu link and a home page tile. Text keys: `title.track.<id>`, `track.<id>`, `track.<id>.where`, `.title`, `.lead`, `.source`, one `track.<id>.<group>` per class, and one `<id>.<practical>` per practical.
- **Universal topic:** add `["<topic>", "<lab>"]` under a subject in `catalog.json`. Text keys: `topic.<topic>` and `topic.<topic>.text`.
- **Lab:** add it to `catalog.json`. With no `"ready": true` it is drawn in chalk (`chalk.json`) and has no link. When it works, set `ready`, `url` and `file`.

The look (colours, type, icons) is shared: `offlinelabs-site/src/site.css` for the site, `titration-lab/src/shell.html` for the lab, `offlinelabs-site/tools/make-images.js` to redraw icons and pictures. The Barlow font in `shared/fonts/` is under the SIL Open Font License.

## Cloudflare Pages settings

- Framework preset: None
- Build command: `node offlinelabs-site/build.js`
- Build output directory: `offlinelabs-site/public`
