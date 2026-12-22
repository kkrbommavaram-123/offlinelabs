// Builds the offlinelabs.org static site into ./public.
// Run from anywhere: node /path/to/offlinelabs-site/build.js
// It first rebuilds the titration lab (../titration-lab/build.js), then:
//  - copies src/ to public/ and writes the pages from pages.js
//  - writes public/titration/index.html (web version: links home, registers the service worker)
//  - writes public/download/offlinelabs-titration.html (standalone file for WhatsApp/USB)
//  - fills sw.js with the file list and a content hash, so each deploy updates phones
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

const here = __dirname;
const src = path.join(here, 'src');
const out = path.join(here, 'public');
const labDir = path.join(here, '..', 'titration-lab');

execFileSync(process.execPath, [path.join(labDir, 'build.js')], { stdio: 'inherit' });
const lab = fs.readFileSync(path.join(labDir, 'dist', 'titration-lab.html'), 'utf8');

fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(src, out, { recursive: true });

function inject(html, pairs) {
  for (const [find, repl] of pairs) {
    if (!html.includes(find)) throw new Error('build: marker not found in lab: ' + find);
    html = html.replace(find, () => repl);
  }
  return html;
}

const brandFind = '<div class="brand-icon">pH</div>';
const headCommon =
  '  <meta name="description" content="Free offline acid-base titration simulator for CBSE Class XI practicals, in seven languages. Read the burette, watch the indicator, plot pH and work out percent error." />\n' +
  '  <meta name="theme-color" content="#083f4b" />\n';

// Web version, served at /titration/
const web = inject(lab, [
  ['</head>', headCommon +
    '  <link rel="canonical" href="https://offlinelabs.org/titration/" />\n' +
    '  <link rel="manifest" href="/manifest.webmanifest" />\n' +
    '  <link rel="icon" href="/icons/favicon-48.png" sizes="48x48" />\n' +
    '  <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />\n</head>'],
  [brandFind, '<a class="brand-icon" href="/" title="Offline Labs" style="text-decoration:none">pH</a>'],
  ['</body>', '  <script>if (\'serviceWorker\' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register(\'/sw.js\').catch(function () {});</script>\n</body>'],
]);
fs.mkdirSync(path.join(out, 'titration'), { recursive: true });
fs.writeFileSync(path.join(out, 'titration', 'index.html'), web);

// Standalone download: no service worker, home link goes to the live site
const dl = inject(lab, [
  ['</head>', headCommon + '</head>'],
  [brandFind, '<a class="brand-icon" href="https://offlinelabs.org/" title="offlinelabs.org" style="text-decoration:none">pH</a>'],
]);
fs.mkdirSync(path.join(out, 'download'), { recursive: true });
fs.writeFileSync(path.join(out, 'download', 'offlinelabs-titration.html'), dl);

// Language list + site text in one file, loaded in <head> by every page
const strings = JSON.parse(fs.readFileSync(path.join(src, 'strings.json'), 'utf8'));
const kb = String(Math.ceil(Buffer.byteLength(dl) / 1024 / 5) * 5);
for (const code in strings) for (const k in strings[code]) strings[code][k] = strings[code][k].replace('{size}', kb);
fs.writeFileSync(path.join(out, 'i18n.js'),
  fs.readFileSync(path.join(here, '..', 'shared', 'i18n.js'), 'utf8') + 'window.SITE_STRINGS = ' + JSON.stringify(strings) + ';\n');

// The home page drawing runs the lab's own chemistry
fs.writeFileSync(path.join(out, 'hero.js'), fs.readFileSync(path.join(labDir, 'src', 'kernel.js'), 'utf8') + fs.readFileSync(path.join(src, 'hero.js'), 'utf8'));
fs.cpSync(path.join(here, '..', 'shared', 'fonts'), path.join(out, 'fonts'), { recursive: true });

// Pages, from pages.js + catalog.json + tracks/*.json
const { LANGS } = require('../shared/i18n.js');
const labLanguages = { titration: JSON.parse(fs.readFileSync(path.join(labDir, 'src', 'strings.json'), 'utf8')) };
const site = require('./pages.js')(strings, {
  labels: id => LANGS.filter(l => labLanguages[id][l.code]).map(l => `<bdi lang="${l.code}">${l.name}</bdi>`).join(' · ')
});
for (const url in site.pages) {
  fs.mkdirSync(path.join(out, url), { recursive: true });
  fs.writeFileSync(path.join(out, url, 'index.html'), site.pages[url]);
}
fs.writeFileSync(path.join(out, '404.html'), site.notFound);
fs.writeFileSync(path.join(out, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  Object.keys(site.pages).concat(site.readyLabs).map(u => `  <url><loc>https://offlinelabs.org${u}</loc></url>\n`).join('') + '</urlset>\n');
// Build inputs that are not served
for (const f of ['strings.json', 'catalog.json', 'chalk.json', 'scene.svg']) fs.rmSync(path.join(out, f));
for (const f of fs.readdirSync(path.join(src, 'tracks'))) fs.rmSync(path.join(out, 'tracks', f));

// Service worker: precache pages by their folder URL (works on GitHub Pages, Cloudflare Pages and Netlify alike)
const files = [...Object.keys(site.pages), ...site.readyLabs, '/site.css', '/site.js', '/i18n.js', '/hero.js', '/manifest.webmanifest',
  '/fonts/barlow-semi-condensed-500.woff2', '/fonts/barlow-semi-condensed-600.woff2', '/img/titration.jpg',
  '/icons/icon-192.png', '/icons/icon-512.png', '/icons/maskable-512.png', '/icons/favicon-48.png', '/icons/apple-touch-icon.png'];
const diskOf = u => path.join(out, u.endsWith('/') ? u + 'index.html' : u);
const h = crypto.createHash('sha256');
for (const f of files) h.update(fs.readFileSync(diskOf(f)));
const version = h.digest('hex').slice(0, 12);
const sw = fs.readFileSync(path.join(src, 'sw.js'), 'utf8')
  .replace('@VERSION@', version)
  .replace('@FILES@', JSON.stringify(files));
fs.writeFileSync(path.join(out, 'sw.js'), sw);

let total = 0;
(function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else total += fs.statSync(p).size; } })(out);
console.log('public/ built, version', version, '-', (total / 1024).toFixed(1), 'KB total');
console.log('lab page', (Buffer.byteLength(web) / 1024).toFixed(1), 'KB; download', (Buffer.byteLength(dl) / 1024).toFixed(1), 'KB');
