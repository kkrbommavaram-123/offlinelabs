# Offline Labs

Free science lab simulators for schools without labs or internet. Live at https://offlinelabs.org.

- `titration-lab/`: the acid-base titration lab (CBSE Class XI, in English, Hindi, Telugu, Tamil, Bengali, Arabic and Spanish). `node titration-lab/build.js` makes one offline HTML file; `node --test titration-lab/test/kernel.test.js` runs the chemistry tests, and `strings.test.js` beside it checks the translations. Open guesses are in `titration-lab/NOTES.md`.
- `shared/i18n.js`: the language list, text direction and default language (English), used by the lab and the website. All text is in `titration-lab/src/strings.json` and `offlinelabs-site/src/strings.json`.
- `offlinelabs-site/`: the offlinelabs.org website (landing page, about page, offline caching, download file). `node offlinelabs-site/build.js` builds everything into `offlinelabs-site/public/`. Hosting steps: `offlinelabs-site/DEPLOY.md`.

No dependencies: only Node.js 18 or newer is needed to build.

## Cloudflare Pages settings

- Framework preset: None
- Build command: `node offlinelabs-site/build.js`
- Build output directory: `offlinelabs-site/public`
