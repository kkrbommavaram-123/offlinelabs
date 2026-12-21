# Offline Labs

Free science lab simulators for schools without labs or internet. Live at https://offlinelabs.org.

- `titration-lab/`: the acid-base titration lab (CBSE Class XI, Hindi first). `node titration-lab/build.js` makes one offline HTML file; `node --test titration-lab/test/kernel.test.js` runs the chemistry tests. Open guesses are in `titration-lab/NOTES.md`.
- `offlinelabs-site/`: the offlinelabs.org website (landing page, about page, offline caching, download file). `node offlinelabs-site/build.js` builds everything into `offlinelabs-site/public/`. Hosting steps: `offlinelabs-site/DEPLOY.md`.

No dependencies: only Node.js 18 or newer is needed to build.

## Cloudflare Pages settings

- Framework preset: None
- Build command: `node offlinelabs-site/build.js`
- Build output directory: `offlinelabs-site/public`
