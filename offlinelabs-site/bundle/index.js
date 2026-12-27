// Packages for places without internet, made from the same labs and pages as the site:
//   public/download/offlinelabs-all-labs.zip   every lab file and a start page, for USB sticks and memory cards
//   public/download/offlinelabs.zim            the whole library for Kiwix (see SCHOOL-SERVERS.md)
//   kolibri/                                   one ZIP per lab and per reading page, and channel.json, for tools/kolibri_channel.py
// Every lab marked "ready" in catalog.json is included, with nothing to add here.
const fs = require('fs');
const path = require('path');
const zip = require('./zip.js');
const zim = require('./zim.js');
const licence = require('./licence.json');
const reading = require('../reading.js');
const plans = require('../plans.js');
const { LANGS } = require('../../shared/i18n.js');

const ISO3 = { en: 'eng', hi: 'hin', te: 'tel', ta: 'tam', bn: 'ben', ar: 'ara', es: 'spa', fr: 'fra', pt: 'por', sw: 'swa' };
const MIME = { '.html': 'text/html', '.css': 'text/css', '.js': 'application/javascript', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2' };
const ABOUT = 'Science practicals you do yourself, in ten languages, with no internet';   // Kiwix allows 80 characters

// "/titration/#practical-oxalic" on the site is "../titration/index.html#practical-oxalic" for a page one folder down
function relative(html, url) {
  const up = '../'.repeat(url.split('/').length - 2);
  return html.replace(/((?:href|src)=")\/([^"#]*)(#[^"]*)?"/g, (_, attr, to, hash = '') =>
    `${attr}${up}${to === '' || to.endsWith('/') ? to + 'index.html' : to}${hash}"`);
}

module.exports = { relative, licence, build };

// here: the offlinelabs-site folder. labs: { id: { html, mark, home, file } }, where html has no link home yet.
// teachers: the same for the teacher's page of test mode.
// site: the pages made with { bundle: true }. siteFiles: files the pages load, by address.
function build({ here, strings, catalog, labs, teachers, site, siteFiles }) {
  const EN = strings.en, ids = Object.keys(labs), out = path.join(here, 'public', 'download');
  const missing = LANGS.filter(l => !ISO3[l.code]).map(l => l.code);
  if (missing.length) throw new Error('build: add the three-letter code of ' + missing + ' to bundle/index.js');
  const legal = (licence.id ? `Text, pictures and translations: ${licence.name}, ${licence.url}\nCredit: ${licence.credit}, https://offlinelabs.org\n\n` : '') +
    'Program code:\n\n' + fs.readFileSync(path.join(here, '..', 'LICENSE'), 'utf8') +
    '\n\nBarlow typeface:\n\n' + fs.readFileSync(path.join(here, '..', 'shared', 'fonts', 'OFL.txt'), 'utf8');

  // 1. One ZIP. Each lab in it is the same standalone file as on the site.
  const files = { 'OfflineLabs/START-HERE.html': site.start(id => path.basename(labs[id].file), path.basename(teachers.file), 'FIRST-LESSON.html') };
  const pendulum = path.basename(labs.pendulum.file);
  files['OfflineLabs/FIRST-LESSON.html'] = site.lessonFile({ lab: pendulum, file: '', test: path.basename(teachers.file), plans: 'START-HERE.html#lessons' });
  for (const id of ids) files['OfflineLabs/' + path.basename(labs[id].file)] = fs.readFileSync(path.join(here, 'public', labs[id].file));
  for (const { id } of reading.list) files['OfflineLabs/' + path.basename(reading.file(id))] = site.readFile(id, 'zip', lab => path.basename(labs[lab].file));
  for (const { id } of plans.list) files['OfflineLabs/' + path.basename(plans.file(id))] = site.planFile(id, 'zip', lab => path.basename(labs[lab].file));
  files['OfflineLabs/' + path.basename(teachers.file)] = fs.readFileSync(path.join(here, 'public', teachers.file));
  files['OfflineLabs/LICENSE.txt'] = legal;
  const all = zip(files);
  fs.writeFileSync(path.join(out, 'offlinelabs-all-labs.zip'), all);

  // 2. Kiwix
  const title = html => /<title>([^<]*)<\/title>/.exec(html)[1].replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&amp;/g, '&').replace(/ · Offline Labs$/, '');
  const entries = [];
  const add = (url, data, name) => entries.push({ path: url.slice(1) + (url.endsWith('/') ? 'index.html' : ''), mime: MIME[path.extname(url)] || MIME['.html'], data, title: name });
  for (const url in site.pages) { const html = relative(site.pages[url], url); add(url, html, url === '/' ? 'Offline Labs' : title(html)); }
  for (const [{ html, mark, home, url }, name] of [...ids.map(id => [labs[id], EN['lab.' + id]]), [teachers, title(teachers.html)]])
    add(url, html.replace(home, () => `<a class="brand-icon" href="../index.html" title="Offline Labs" style="text-decoration:none">${mark}</a>`), name);
  for (const url of siteFiles) {
    const data = fs.readFileSync(path.join(here, 'public', url));
    add(url, url.endsWith('.css') ? data.toString().replace(/url\(\//g, 'url(') : data);
  }
  entries.push({ path: 'LICENSE.txt', mime: 'text/plain', data: legal });
  const date = new Date().toISOString().slice(0, 10);
  const metadata = {
    Name: 'offlinelabs.org_mul_all', Title: 'Offline Labs', Description: ABOUT, Language: LANGS.map(l => ISO3[l.code]).join(','),
    LongDescription: `${EN['hero.lead']} ${ids.map(id => EN['lab.' + id]).join(', ')}.`,
    Creator: 'Offline Labs', Publisher: 'Offline Labs', Date: date, Source: 'https://offlinelabs.org', Scraper: 'offlinelabs-site/bundle/zim.js',
    Tags: '_category:other;_pictures:yes;_videos:no;_details:yes;_ftindex:no;science;simulation',
    'Illustration_48x48@1': fs.readFileSync(path.join(here, 'src', 'icons', 'favicon-48.png')),
    ...(licence.id && { License: licence.id })
  };
  const kiwix = zim({ entries, metadata, main: 'index.html' });
  fs.writeFileSync(path.join(out, 'offlinelabs.zim'), kiwix);

  // 3. Kolibri
  const kolibri = path.join(here, 'kolibri');
  fs.rmSync(kolibri, { recursive: true, force: true });
  fs.mkdirSync(kolibri);
  const folder = id => (catalog.young.some(y => y.lab === id) ? 'young' : (catalog.subjects.find(s => s.topics.some(t => t[1] === id)) || { id: 'science' }).id);
  const channel = {
    title: 'Offline Labs', description: ABOUT + '.', licence, icon: 'channel.png',
    folders: [...catalog.subjects.map(s => ({ id: s.id, title: EN['subject.' + s.id] })), { id: 'science', title: 'Science' }, { id: 'young', title: EN['young.title'] }],
    // Kolibri keeps this order: in each subject the labs come before the many reading pages
    labs: [...ids.map(id => ({ id, folder: folder(id), title: EN['lab.' + id], file: id + '.zip', picture: id + '.jpg',
      description: `${EN[`lab.${id}.text`]} (${LANGS.map(l => l.name).join(', ')})` })),
    ...reading.list.map(({ id, subject, lab }) => ({ id: 'read-' + id, folder: subject, title: `${EN['nav.read']}: ${EN[reading.name(id)]}`, file: `read-${id}.zip`, picture: lab + '.jpg',
      description: `${EN[reading.name(id) + '.text']} (${LANGS.map(l => l.name).join(', ')})` }))]
  };
  for (const { id } of reading.list) fs.writeFileSync(path.join(kolibri, `read-${id}.zip`), zip({ 'index.html': site.readFile(id, 'kolibri') }));
  for (const id of ids) {
    fs.writeFileSync(path.join(kolibri, id + '.zip'), zip({ 'index.html': labs[id].html }));
    fs.copyFileSync(path.join(here, 'src', 'img', id + '.jpg'), path.join(kolibri, id + '.jpg'));
  }
  fs.copyFileSync(path.join(here, 'src', 'icons', 'icon-512.png'), path.join(kolibri, 'channel.png'));
  fs.writeFileSync(path.join(kolibri, 'channel.json'), JSON.stringify(channel, null, 2));

  return { zip: all.length, zim: kiwix.length, month: date.slice(0, 7) };
}
