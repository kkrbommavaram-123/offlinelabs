// Page templates. The text of one language is written into the HTML from strings.json: "/read/" is English, "/fr/read/" is French.
// Files of their own and the pages for Kiwix are written in English and carry all languages; src/page.js swaps the text there.
// All labs, topics and boards come from catalog.json and tracks/*.json.
const fs = require('fs');
const older = require('./older.js');
const path = require('path');
const reading = require('./reading.js');
const plans = require('./plans.js');
const read = f => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8');
const { LANGS, DEFAULT, info, address, text, plain } = require('../shared/i18n.js');
const WEB = 'https://offlinelabs.org';

// bundle: true makes the pages for Kiwix and the start page of the ZIP, where there is nothing to download or install.
// code: the language of the pages.
module.exports = function pages(strings, { labels, lessonWords, bundle, code = DEFAULT }) {
  const readWords = reading.texts(strings), all = Object.fromEntries(Object.keys(strings).map(code => [code, { ...strings[code], ...readWords[code], ...lessonWords[code] }]));
  const EN = all.en;
  const { labs, subjects, young, puzzles } = JSON.parse(read('catalog.json'));
  const chalk = JSON.parse(read('chalk.json'));
  const tracks = fs.readdirSync(path.join(__dirname, 'src', 'tracks')).filter(f => f.endsWith('.json')).sort()
    .map(f => JSON.parse(read('tracks/' + f)));

  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const say = key => {
    if (EN[key] == null) throw new Error('build: no English text for ' + key);
    return esc(text(all, code, key));
  };
  const lab = id => {
    if (!labs[id]) throw new Error('build: no lab called ' + id + ' in catalog.json');
    return labs[id];
  };
  const el = (tag, key, attrs = '') => `<${tag}${attrs && ' ' + attrs} data-i18n="${key}">${say(key)}</${tag}>`;
  // Cloudflare can swap an address for a script that needs its server, which would break the page offline. email_off stops it.
  const EMAIL = 'contact@offlinelabs.org';
  const mail = `<!--email_off--><a href="mailto:${EMAIL}"><bdi>${EMAIL}</bdi></a><!--/email_off-->`;
  const trackUrl = t => `/tracks/${t.id}/`;

  // Links lead to the same language: "/young/" becomes "/fr/young/", also for a lab. Downloads hold all languages.
  const inside = html => (code === DEFAULT ? html : html.replace(/(<a [^>]*?\bhref=")\/(?!download\/)/g, `$1${address(code, '/')}`))
    .replace(/data-i18n-label="([^"]+)"(?! aria-label)/g, (whole, key) => `${whole} aria-label="${say(key)}"`);
  // The same page in the other languages, for readers and for search engines. A lab has these links in its head too.
  const languages = url => `<p class="langs">${LANGS.map(l => `<a href="${address(l.code, url)}" lang="${l.code}" hreflang="${l.code}" data-lang="${l.code}"${l.code === code ? ' aria-current="true"' : ''}>${l.name}</a>`).join('')}</p>`;

  function page({ title, path: url, desc, main, scripts = '', noindex }) {
    const nav = (href, key) => el('a', key, `href="${href}"${href === url ? ' aria-current="page"' : ''}`);
    const flat = key => esc(plain(all, code, key));
    return `<!DOCTYPE html>
<html lang="${code}" dir="${info(code).dir}" data-title="${title}"${bundle ? '' : ` data-path="${noindex ? '' : url}"`}>
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${flat(title)}</title>
  ${bundle ? '' : noindex ? '<meta name="robots" content="noindex" />' : `<meta name="description" content="${flat(desc)}" />
  ${module.exports.searchLinks(code, url)}
  <meta property="og:title" content="${flat(title)}" />
  <meta property="og:description" content="${flat(desc)}" />
  <meta property="og:url" content="${WEB}${address(code, url)}" />
  <meta property="og:image" content="${WEB}/img/share.jpg" />
  <meta name="twitter:card" content="summary_large_image" />`}
  <meta name="theme-color" content="#ffd772" />
${bundle ? '' : '  <link rel="manifest" href="/manifest.webmanifest" />\n'}  <link rel="icon" href="/icons/favicon-48.png" sizes="48x48" />
${bundle ? '' : '  <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />\n'}  <link rel="stylesheet" href="/site.css" />
  <script src="/lang.js"></script>${bundle ? '\n  <script src="/words.js"></script>' : '\n  <script src="/offline.js" defer></script>'}
</head>
<body>
${inside(`  <header class="top"><div class="wrap">
    <a class="logo" href="/"><img src="/icons/icon-192.png" alt="" width="44" height="44" /><bdi>Offline Labs</bdi></a>
    <nav>${nav('/read/', 'nav.read')}${nav('/young/', 'young.title')}${nav('/topics/', 'nav.topics')}${nav('/tracks/', 'paths.tracks')}${nav('/teachers/', 'nav.teachers')}${nav('/about/', 'nav.about')}</nav>
    <select id="langSelect" data-i18n-label="nav.language" aria-label="${say('nav.language')}"><option>${info(code).name}</option></select>
  </div></header>
  <main>
${main}
  </main>
  <footer><div class="wrap">
    <span><bdi>© 2026 Offline Labs</bdi> · ${el('span', 'footer.free')}</span>
    <span>${nav('/', 'nav.home')}${nav('/read/', 'nav.read')}${nav('/young/', 'young.title')}${nav('/topics/', 'nav.topics')}${nav('/teachers/', 'teach.title')}${nav('/about/', 'nav.about')}${mail}</span>`)}
    ${bundle ? '' : languages(noindex ? '/' : url)}
  </div></footer>
  ${scripts}<script src="/page.js"></script>
</body>
</html>
`;
  }

  const head = (title, lead, more = '') => `<div class="head"><div class="wrap">${el('h1', title)}${lead ? el('p', lead) : ''}${more}</div></div>`;
  const download = id => bundle ? '' : `<a class="btn" href="${lab(id).file}" download data-i18n="btn.download">${say('btn.download')}</a>`;
  // One topic or practical. Only a lab marked "ready" in catalog.json gets a link.
  // more: a second button
  function row(title, labId, text, action, hash = '', more = '') {
    const l = lab(labId);
    const under = (text ? el('p', text) : el('p', 'lab.' + labId)) + (EN[title + '.note'] ? el('p', title + '.note', 'class="small"') : '');
    return l.ready
      ? `<li class="row on"><div>${el('h3', title)}${under}</div>${more ? '<div class="btns">' + more : ''}<a class="btn main" href="${l.url}${hash}" data-i18n="${action}">${say(action)}</a>${more ? '</div>' : ''}</li>`
      : `<li class="row"><div>${el('h3', title)}${under}</div>${el('span', 'status.planned', 'class="state"')}</li>`;
  }
  const place = where => (where[0] === '#' ? where : '');   // "#slide-leaf" opens the lab at that place, "stomata" opens a practical
  const group = (heading, rows, id) => `<section class="group"${id ? ` id="${id}"` : ''}>${el('h2', heading)}<ol class="rows">${rows.join('')}</ol></section>`;

  function scene() {
    let ticks = '', grid = '';
    for (let i = 0; i <= 50; i++) ticks += `M186 ${(16 + i * 4.9).toFixed(1)}h${i % 10 ? (i % 5 ? 7 : 12) : 18}`;
    for (let i = 1; i <= 7; i++) grid += `M428 ${(408 - i * 21.14).toFixed(1)}h138`;
    for (let i = 1; i <= 6; i++) grid += `M${428 + i * 23} 260v148`;
    return read('scene.svg').replace('@TICKS@', ticks).replace('@GRID@', grid).replace('@LABEL@', say('hero.sceneLabel'))
      .replace(/<!--.*?-->\s*/g, '');
  }

  const ready = Object.keys(labs).filter(id => labs[id].ready), planned = Object.keys(labs).filter(id => !labs[id].ready && !young.some(y => y.lab === id));
  // A lab that works, with its picture, and drawings in chalk of the labs that do not work yet
  const feature = id => `<article class="feature"><img src="/img/${id}.jpg" alt="" width="1000" height="900" loading="lazy" />
  <div>${el('h3', 'lab.' + id)}${el('p', `lab.${id}.text`)}${el('p', `lab.${id}.facts`, 'class="small"')}<p class="small">${labels(id)}</p>
  <div class="btns">${el('a', 'btn.openLab', `class="btn main" href="${labs[id].url}"`)}${download(id)}</div></div></article>`;
  const board = (ids, title, text) => (ids.length ? `<section class="band board"><div class="wrap">${el('h2', title)}${el('p', text)}
  <div class="chalks">${ids.map(id => `<article class="chalk"><svg viewBox="0 -8 210 140" aria-hidden="true">${chalk[id].replace(/'/g, '"')}</svg>${el('h3', 'lab.' + id)}${el('p', `lab.${id}.text`)}</article>`).join('')}</div>
</div></section>` : '');
  const steps = keys => `<ol class="steps">${keys.map(k => `<li>${el('span', k)}</li>`).join('')}</ol>`;
  const nameList = keys => keys.map(k => el('span', k)).join(' · ');

  // The starter page for teachers: a lesson plan that prints on one page, and messages to forward. links are the lab, its file and the test page.
  const LESSON = '/first-lesson/', LESSONS = '/lessons/';
  function lesson({ lab: open, file, test, plans: more }) {
    const items = (keys, tag = 'ol') => `<${tag}${tag === 'ol' ? ' class="steps"' : ''}>${keys.map(k => `<li>${el('span', k)}</li>`).join('')}</${tag}>`;
    const message = (id, title, text) => `<div class="msg">${el('h3', title)}${el('p', text, `class="tip" id="${id}"`)}
  <div class="btns">${el('button', 'first.copy', `class="btn" type="button" data-copy="${id}"`)}${el('button', 'first.send', `class="btn" type="button" data-share="${id}" hidden`)}</div></div>`;
    return `<div class="head"><div class="wrap">${el('h1', 'first.title')}${el('p', 'first.lead')}
  <div class="btns">${el('button', 'first.print', 'class="btn main" type="button" data-print')}${el('a', 'first.open', `class="btn" href="${open}#practical-mass"`)}${file ? el('a', 'btn.download', `class="btn" href="${file}" download`) : ''}${el('a', 'teach.title', `class="btn" href="${test}"`)}${el('a', 'plans.title', `class="btn" href="${more}"`)}</div></div></div>
<div class="band"><div class="wrap lesson">
<section>${el('h2', 'first.before')}${items(['first.b1', 'first.b2', 'first.b3'])}</section>
<section>${el('h2', 'first.lesson')}${items(['first.l1', 'first.l2', 'first.l3', 'first.l4', 'first.l5'])}${el('p', 'first.answer', 'class="tip"')}${items(['first.real', 'first.young'], 'ul')}</section>
<section>${el('h2', 'first.share')}${items(['first.s1', 'first.s2', 'offline.whatsapp', 'first.s3'], 'ul')}</section>
<section>${el('h2', 'first.test')}${items(['first.t1', 'first.t2', 'first.t3', 'first.t4'])}${el('p', 'first.t5', 'class="tip"')}</section>
<section>${el('h2', 'first.tell')}${el('p', 'first.tell1')}<p>${mail}</p></section>
<section class="messages">${el('h2', 'first.messages')}<div class="two">
  ${message('toTeacher', 'first.toTeacher', 'first.teacherText')}
  ${message('toClass', 'first.toClass', 'first.classText')}
</div><p role="status" id="copied" class="small">${el('span', 'first.copied', 'hidden')}${el('span', 'first.copyFail', 'hidden')}</p></section>
</div></div>`;
  }
  const first = page({ title: 'title.first', path: LESSON, desc: 'first.lead', main: lesson({ lab: lab('pendulum').url, file: bundle ? '' : lab('pendulum').file, test: '/teachers/', plans: LESSONS }) });
  const teachCards = (say, lessonUrl, plansUrl, testUrl) => `<div class="paths teachers"><a class="path teach gold" href="${lessonUrl}">${say('h2', 'first.card')}${say('p', 'first.card.text')}</a>
  <a class="path teach teak" href="${plansUrl}">${say('h2', 'plans.title')}${say('p', 'plans.card.text')}</a>
  <a class="path teach" href="${testUrl}">${say('h2', 'teach.title')}${say('p', 'teach.text')}</a></div>`;

  const allLabs = '<a class="btn" href="/download/offlinelabs-all-labs.zip" download data-i18n="btn.downloadAll">' + say('btn.downloadAll') + '</a>';
  // src/offline.js shows this box, fills in the numbers and picks the line for the state: none, going, lost, full, done
  const saveAll = `<div class="saveall" id="saveAll" hidden><div role="status">${[['none', 'all.text'], ['going', 'all.going'], ['lost', 'all.lost'], ['full', 'all.full'], ['done', 'all.done']].map(([state, key]) => el('p', key, `data-save="${state}" hidden`)).join('')}</div>
    <progress value="0" max="1" data-i18n-label="all.start" aria-label="${say('all.start')}" hidden></progress>
    <div class="btns">${el('button', 'all.start', 'class="btn" type="button" data-start data-save="none" hidden')}${el('button', 'all.again', 'class="btn" type="button" data-start data-save="full" hidden')}${el('button', 'all.stop', 'class="btn" type="button" data-save="going lost full" hidden')}</div></div>`;
  const home = page({
    title: 'title.home', path: '/', desc: 'hero.lead',
    scripts: '<script src="/hero.js"></script>',
    main: `<section class="hero"><div class="wrap">
  <div class="say">${el('h1', 'hero.title')}${el('p', 'hero.lead', 'class="lead"')}
    <div class="btns">${el('a', 'hero.open', 'class="btn main" href="/titration/"')}${download('titration')}
    ${bundle ? '' : el('button', 'btn.install', 'class="btn" type="button" data-install hidden')}</div>
    ${el('p', 'hero.note', 'class="note"')}</div>
  <div class="scene">${scene()}${el('button', 'hero.again', 'class="btn again" id="again" type="button"')}</div>
</div></section>
<section class="band"><div class="wrap">${teachCards(el, LESSON, LESSONS, '/teachers/')}
  ${el('h2', 'labs.title')}
  ${bundle ? '' : `${saveAll}<p class="all">${el('span', 'offline.all1')} ${allLabs}</p>`}
  ${ready.map(feature).join('')}
</div></section>
${board(planned, 'labs.planned', 'labs.plannedText')}
<section class="band"><div class="wrap">${el('h2', 'paths.title')}
  <div class="paths">
    <a class="path" href="/topics/">${el('h3', 'paths.topics')}${el('p', 'paths.topics.text')}<span class="list">${nameList(subjects.map(s => 'subject.' + s.id))}</span></a>
    <a class="path teak" href="/read/">${el('h3', 'read.title')}${el('p', 'paths.read.text')}<span class="list">${nameList(reading.list.slice(0, 4).map(r => reading.name(r.id)))}</span></a>
    <a class="path pink" href="/tracks/">${el('h3', 'paths.tracks')}${el('p', 'paths.tracks.text')}<span class="list">${nameList(tracks.map(t => 'track.' + t.id))}</span></a>
    <a class="path gold" href="/young/">${el('h3', 'young.title')}${el('p', 'paths.young.text')}<span class="list">${nameList(young.map(y => 'lab.' + y.lab))}</span></a>
  </div>${el('p', 'paths.more')}
</div></section>
${bundle ? '' : `<section class="band offline"><div class="wrap">${el('h2', 'offline.title')}<div class="two">
  <div>${el('h3', 'offline.phone')}${steps(['offline.phone1', 'offline.phone2', 'offline.phone3'])}<p>${el('a', 'offline.phone4', 'href="#saveAll"')}</p></div>
  <div>${el('h3', 'offline.class')}${steps(['offline.class1', 'offline.class2', 'offline.class3'])}${el('p', 'offline.whatsapp', 'class="tip"')}</div>
  <div>${el('h3', 'offline.all')}${steps(['offline.all1', 'offline.all2', 'offline.all3'])}<div class="btns">${allLabs}</div></div>
  <div>${el('h3', 'offline.kiwix')}${steps(['offline.kiwix1', 'offline.kiwix2', 'offline.kiwix3'])}<div class="btns"><a class="btn" href="/download/offlinelabs.zim" download data-i18n="btn.downloadKiwix">${say('btn.downloadKiwix')}</a></div></div>
</div></div></section>`}`
  });

  // The topics of a subject. "headings" in catalog.json gives some of them a heading of their own below the others: /topics/#organic
  function topicGroups({ id, topics, headings = {} }) {
    const rows = list => list.map(([t, l, hash]) => row('topic.' + t, l, `topic.${t}.text`, 'btn.openLab', hash, reading.list.some(r => r.id === t) ? el('a', 'nav.read', `class="btn" href="${reading.url(t)}"`) : ''));
    const find = t => topics.find(x => x[0] === t) || (() => { throw new Error('build: no topic called ' + t + ' in ' + id); })();
    const moved = [].concat(...Object.values(headings));
    return group('subject.' + id, rows(topics.filter(t => !moved.includes(t[0]))), id) +
      Object.keys(headings).map(h => group('subject.' + h, rows(headings[h].map(find)), h)).join('');
  }

  // Links to the headings of the topics page: it is long, so a reader sees at the top what is on it
  const jumps = `<nav class="btns" data-i18n-label="nav.topics" aria-label="${say('nav.topics')}">${[].concat(...subjects.map(s => [s.id, ...Object.keys(s.headings || {})]))
    .map(id => el('a', 'subject.' + id, `class="btn" href="#${id}"`)).join('')}</nav>`;
  const topics = page({
    title: 'title.topics', path: '/topics/', desc: 'topics.lead',
    main: head('topics.title', 'topics.lead', jumps) + '<div class="band"><div class="wrap">' +
      subjects.map(topicGroups).join('') +
      '</div></div>'
  });

  // The benches for children, from "young" in catalog.json. A bench that works lists its activities.
  const kids = page({
    title: 'title.young', path: '/young/', desc: 'young.lead',
    main: head('young.title', 'young.lead') + `<section class="band"><div class="wrap">
${young.filter(y => labs[y.lab].ready).map(y => feature(y.lab) + group('young.activities', y.activities.map(([id, hash]) => { const page = reading.forActivity(y.lab, id); return row('young.' + id, y.lab, `young.${id}.text`, 'btn.openLab', hash, page ? el('a', 'nav.read', `class="btn" href="${reading.url(page.id)}"`) : ''); }))).join('')}
<section class="group" id="puzzles">${el('h2', 'young.puzzles')}${el('p', 'young.puzzles.text')}<ol class="rows">${puzzles.map(([id, first]) => row('lab.' + id, id, 'puzzle.' + id, 'btn.openLab', '#discover-' + first)).join('')}</ol></section>
<div class="prose">${el('h2', 'young.how')}<ul>${['young.how1', 'young.how2', 'young.how3', 'young.how4'].map(k => el('li', k)).join('')}</ul>${el('p', 'young.source', 'class="small"')}${el('p', 'young.source2', 'class="small"')}${el('p', 'young.source3', 'class="small"')}${el('p', 'young.source4', 'class="small"')}${el('p', 'young.source5', 'class="small"')}${el('p', 'young.source6', 'class="small"')}</div>
</div></section>` + board(young.map(y => y.lab).filter(id => !labs[id].ready), 'young.planned', 'labs.plannedText')
  });

  // A name with a dot is a whole text key, so that boards can share text: "cbse.lens", "subject.physics"
  const named = (id, prefix) => (id.includes('.') ? id : prefix + id);
  const track = t => page({
    title: 'title.track.' + t.id, path: trackUrl(t), desc: `track.${t.id}.lead`,
    main: head(`track.${t.id}.title`, `track.${t.id}.lead`) + '<div class="band"><div class="wrap">' +
      t.groups.map(g => group(named(g.id, `track.${t.id}.`), g.practicals.map(([id, l, practical]) =>
        row(named(id, t.id + '.'), l, '', practical && !place(practical) ? 'btn.practical' : 'btn.openLab', practical ? place(practical) || '#practical-' + practical : '')))).join('') +
      el('p', `track.${t.id}.source`, 'class="small"') + (t.check ? el('p', 'tracks.check', 'class="small"') : '') + '</div></div>'
  });

  // One tile for each file in tracks/
  const boards = page({
    title: 'title.tracks', path: '/tracks/', desc: 'paths.tracks.text',
    main: head('paths.tracks', 'paths.tracks.text') + `<div class="band"><div class="wrap"><div class="paths all">
${tracks.map(t => `<a class="path" href="${trackUrl(t)}">${el('h2', 'track.' + t.id)}<span class="list">${el('span', `track.${t.id}.where`)}</span></a>`).join('\n')}
</div>${el('p', 'paths.more')}</div></div>`
  });

  const about = page({
    title: 'title.about', path: '/about/', desc: 'about.why',
    main: head('about.title') + `<div class="band"><div class="wrap prose">${el('p', 'about.why')}
${el('h2', 'about.contact', 'id="contact"')}${el('p', 'about.contact1')}<p>${mail}</p>
${el('h2', 'about.how')}<ul>${['about.how1', 'about.how2', 'about.how3'].map(k => el('li', k)).join('')}</ul>
${el('h2', 'about.circuits')}<ul>${['about.circuits1', 'about.circuits2', 'about.circuits3'].map(k => el('li', k)).join('')}</ul>
${el('h2', 'about.meters')}<ul>${['about.meters1', 'about.meters2', 'about.meters3'].map(k => el('li', k)).join('')}</ul>
${el('h2', 'about.optics')}<ul>${['about.optics1', 'about.optics2', 'about.optics3'].map(k => el('li', k)).join('')}</ul>
${el('h2', 'about.mirrors')}<ul>${['about.mirrors1', 'about.mirrors2', 'about.mirrors3'].map(k => el('li', k)).join('')}</ul>
${el('h2', 'about.microscope')}<ul>${['about.microscope1', 'about.microscope2', 'about.microscope3'].map(k => el('li', k)).join('')}</ul>
${el('h2', 'about.slides')}<ul>${['about.slides1', 'about.slides2', 'about.slides3'].map(k => el('li', k)).join('')}</ul>
${el('h2', 'about.plants')}<ul>${['about.plants1', 'about.plants2', 'about.plants3'].map(k => el('li', k)).join('')}</ul>
${el('h2', 'about.osmosis')}<ul>${['about.osmosis1', 'about.osmosis2', 'about.osmosis3'].map(k => el('li', k)).join('')}</ul>
${el('h2', 'about.respire')}<ul>${['about.respire1', 'about.respire2', 'about.respire3'].map(k => el('li', k)).join('')}</ul>
${el('h2', 'about.body')}<ul>${['about.body1', 'about.body2', 'about.body3'].map(k => el('li', k)).join('')}</ul>
${el('h2', 'about.animals')}<ul>${['about.animals1', 'about.animals2', 'about.animals3'].map(k => el('li', k)).join('')}</ul>
${el('h2', 'about.flowers')}<ul>${['about.flowers1', 'about.flowers2', 'about.flowers3'].map(k => el('li', k)).join('')}</ul>
${el('h2', 'about.dna')}<ul>${['about.dna1', 'about.dna2', 'about.dna3'].map(k => el('li', k)).join('')}</ul>
${el('h2', 'about.leaves')}<ul>${['about.leaves1', 'about.leaves2', 'about.leaves3'].map(k => el('li', k)).join('')}</ul>
${el('h2', 'about.growth')}<ul>${['about.growth1', 'about.growth2', 'about.growth3'].map(k => el('li', k)).join('')}</ul>
${el('h2', 'about.quadrat')}<ul>${['about.quadrat1', 'about.quadrat2', 'about.quadrat3'].map(k => el('li', k)).join('')}</ul>
${el('h2', 'about.environ')}<ul>${['about.environ1', 'about.environ2', 'about.environ3'].map(k => el('li', k)).join('')}</ul>
${el('h2', 'about.traits')}<ul>${['about.traits1', 'about.traits2', 'about.traits3'].map(k => el('li', k)).join('')}</ul>
${el('h2', 'about.pendulum')}<ul>${['about.pendulum1', 'about.pendulum2', 'about.pendulum3'].map(k => el('li', k)).join('')}</ul>
${el('h2', 'about.motion')}<ul>${['about.motion1', 'about.motion2', 'about.motion3'].map(k => el('li', k)).join('')}</ul>
${el('h2', 'about.callipers')}<ul>${['about.callipers1', 'about.callipers2', 'about.callipers3'].map(k => el('li', k)).join('')}</ul>
${el('h2', 'about.sound')}<ul>${['about.sound1', 'about.sound2', 'about.sound3'].map(k => el('li', k)).join('')}</ul>
${el('h2', 'about.waves')}<ul>${['about.waves1', 'about.waves2', 'about.waves3'].map(k => el('li', k)).join('')}</ul>
${el('h2', 'about.pressure')}<ul>${['about.pressure1', 'about.pressure2', 'about.pressure3'].map(k => el('li', k)).join('')}</ul>
${el('h2', 'about.fluids')}<ul>${['about.fluids1', 'about.fluids2', 'about.fluids3'].map(k => el('li', k)).join('')}</ul>
${el('h2', 'about.density')}<ul>${['about.density1', 'about.density2', 'about.density3'].map(k => el('li', k)).join('')}</ul>
${el('h2', 'about.transfer')}<ul>${['about.transfer1', 'about.transfer2', 'about.transfer3'].map(k => el('li', k)).join('')}</ul>
${el('h2', 'about.stretch')}<ul>${['about.stretch1', 'about.stretch2', 'about.stretch3'].map(k => el('li', k)).join('')}</ul>
${el('h2', 'about.forces')}<ul>${['about.forces1', 'about.forces2', 'about.forces3'].map(k => el('li', k)).join('')}</ul>
${el('h2', 'about.photo')}<ul>${['about.photo1', 'about.photo2', 'about.photo3'].map(k => el('li', k)).join('')}</ul>
${el('h2', 'about.magnets')}<ul>${['about.magnets1', 'about.magnets2', 'about.magnets3'].map(k => el('li', k)).join('')}</ul>
${el('h2', 'about.electro')}<ul>${['about.electro1', 'about.electro2', 'about.electro3'].map(k => el('li', k)).join('')}</ul>
${el('h2', 'about.heat')}<ul>${['about.heat1', 'about.heat2', 'about.heat3'].map(k => el('li', k)).join('')}</ul>
${el('h2', 'about.redox')}<ul>${['about.redox1', 'about.redox2', 'about.redox3'].map(k => el('li', k)).join('')}</ul>
${el('h2', 'about.problems')}<ul>${['about.problems1', 'about.problems2', 'about.problems3'].map(k => el('li', k)).join('')}</ul>
${el('h2', 'about.testtube')}<ul>${['about.testtube1', 'about.testtube2', 'about.testtube3', 'about.testtube4'].map(k => el('li', k)).join('')}</ul>
${el('h2', 'about.metals')}<ul>${['about.metals1', 'about.metals2', 'about.metals3'].map(k => el('li', k)).join('')}</ul>
${el('h2', 'about.weigh')}<ul>${['about.weigh1', 'about.weigh2', 'about.weigh3'].map(k => el('li', k)).join('')}</ul>
${el('h2', 'about.organic')}<ul>${['about.organic1', 'about.organic2', 'about.organic3'].map(k => el('li', k)).join('')}</ul>
${el('h2', 'about.mixtures')}<ul>${['about.mixtures1', 'about.mixtures2', 'about.mixtures3'].map(k => el('li', k)).join('')}</ul>
${el('h2', 'about.columns')}<ul>${['about.columns1', 'about.columns2', 'about.columns3'].map(k => el('li', k)).join('')}</ul>
${el('h2', 'about.crystals')}<ul>${['about.crystals1', 'about.crystals2', 'about.crystals3'].map(k => el('li', k)).join('')}</ul>
${el('h2', 'about.synthesis')}<ul>${['about.synthesis1', 'about.synthesis2', 'about.synthesis3'].map(k => el('li', k)).join('')}</ul>
${el('h2', 'about.rates')}<ul>${['about.rates1', 'about.rates2', 'about.rates3'].map(k => el('li', k)).join('')}</ul>
${el('h2', 'about.catalyst')}<ul>${['about.catalyst1', 'about.catalyst2', 'about.catalyst3'].map(k => el('li', k)).join('')}</ul>
${el('h2', 'about.equilibrium')}<ul>${['about.equilibrium1', 'about.equilibrium2', 'about.equilibrium3'].map(k => el('li', k)).join('')}</ul>
${el('h2', 'about.hardwater')}<ul>${['about.hardwater1', 'about.hardwater2', 'about.hardwater3'].map(k => el('li', k)).join('')}</ul>
${el('h2', 'about.electrodes')}<ul>${['about.electrodes1', 'about.electrodes2', 'about.electrodes3'].map(k => el('li', k)).join('')}</ul>
${el('h2', 'about.gases')}<ul>${['about.gases1', 'about.gases2', 'about.gases3'].map(k => el('li', k)).join('')}</ul>
${el('h2', 'about.salt')}<ul>${['about.salt1', 'about.salt2', 'about.salt3'].map(k => el('li', k)).join('')}</ul>
${el('h2', 'about.kitchen')}<ul>${['about.kitchen1', 'about.kitchen2', 'about.kitchen3'].map(k => el('li', k)).join('')}</ul>
${el('h2', 'about.garden')}<ul>${['about.garden1', 'about.garden2', 'about.garden3'].map(k => el('li', k)).join('')}</ul>
${el('h2', 'about.balance')}<ul>${['about.balance1', 'about.balance2', 'about.balance3'].map(k => el('li', k)).join('')}</ul>
${el('h2', 'about.push')}<ul>${['about.push1', 'about.push2', 'about.push3'].map(k => el('li', k)).join('')}</ul>
${el('h2', 'about.sky')}<ul>${['about.sky1', 'about.sky2', 'about.sky3'].map(k => el('li', k)).join('')}</ul>
${el('h2', 'about.glow')}<ul>${['about.glow1', 'about.glow2', 'about.glow3'].map(k => el('li', k)).join('')}</ul>
${el('h2', 'about.chance')}<ul>${['about.chance1', 'about.chance2', 'about.chance3'].map(k => el('li', k)).join('')}</ul>
${el('h2', 'about.limits')}${el('p', 'about.limits1')}${el('p', 'about.limits2')}
${el('h2', 'about.licence')}${el('p', 'about.licence1')}
${el('h2', 'about.privacy')}${el('p', 'about.privacy1')}${el('p', 'about.privacy2')}</div></div>`
  });

  const notFound = page({
    title: 'title.404', path: '/404', noindex: true,
    main: head('404.title', '404.text') + `<div class="band"><div class="wrap">${el('a', 'nav.home', 'class="btn main" href="/"')}</div></div>`
  });

  // What the service worker shows without internet for an address that is not saved (src/unsaved.js). One file that needs no other.
  const notSaved = () => {
    const names = Object.fromEntries([...Object.keys(labs).filter(id => labs[id].ready).map(id => [labs[id].url, 'lab.' + id]), ['/teachers/', 'teach.title']]);
    const main = `<div class="head"><div class="wrap">${el('h1', 'off.page', 'id="what"')}${el('p', 'off.how', 'id="how"')}
  <div class="btns">${el('button', 'off.again', 'class="btn main" type="button" id="again"')}<a class="btn" href="/" id="home" hidden data-i18n="nav.home">${say('nav.home')}</a></div></div></div>
<div class="band"><div class="wrap prose"><div id="list" hidden>${el('h2', 'off.list')}<div class="btns" id="labs"></div></div>${el('p', 'off.none', 'id="none" hidden')}</div></div>`;
    return single('off.title', main, usedIn(main + ['off.lab', 'off.howLab', ...Object.values(names)].map(k => `data-i18n="${k}"`)), `const LABS = ${JSON.stringify(names)};\n${read('unsaved.js')}`)
      .replace('<meta charset="UTF-8" />', '<meta charset="UTF-8" />\n  <meta name="robots" content="noindex" />');
  };

  // Texts that stand in the page itself, not in /words.js, because no other page needs them. The English page holds them in all
  // languages, because the service worker shows this page in every language.
  const ownWords = (from, wanted) => {
    if (code !== DEFAULT) return '';
    const own = Object.fromEntries(Object.keys(from).map(code => [code, Object.fromEntries(Object.entries(from[code]).filter(([key]) => wanted(key)))]));
    return `<script>(function (t) { for (var c in t) if (window.SITE_STRINGS) Object.assign(window.SITE_STRINGS[c], t[c]); })(${JSON.stringify(own).replace(/</g, '\\u003c')});</script>\n  `;
  };
  const usedIn = main => new Set([...main.matchAll(/data-i18n(?:-label)?="([^"]+)"/g)].map(m => m[1]));

  // The lesson plans: a list, and a page for each plan in src/plans/pages.json
  const planRow = (say, title, text, href) => `<li class="row on"><div>${say('h3', title)}${say('p', text)}</div>${say('a', 'plans.see', `class="btn main" href="${href}"`)}</li>`;
  const planList = page({
    title: 'title.plans', path: LESSONS, desc: 'plans.lead',
    main: head('plans.title', 'plans.lead') + '<div class="band"><div class="wrap">' + [...subjects.map(s => s.id), 'young'].map(id => [id, [...(id === 'physics' ? [planRow(el, 'plans.first', 'first.card.text', LESSON)] : []),
      ...plans.list.filter(p => p.subject === id).map(p => planRow(el, `l.${p.id}.title`, `l.${p.id}.goal`, plans.url(p.id)))]]).filter(([, rows]) => rows.length).map(([id, rows]) => group(id === 'young' ? 'young.title' : 'subject.' + id, rows)).join('') + '</div></div>',
    scripts: ownWords(lessonWords, key => /^l\.\w+\.(title|goal)$/.test(key))
  });
  const planPage = p => page({
    title: 'title.plan.' + p.id, path: plans.url(p.id), desc: `l.${p.id}.goal`,
    main: plans.article(p.id, el, { lab: `${lab(p.lab).url}#practical-${p.practical}`, read: p.read && reading.url(p.read), all: LESSONS, file: bundle ? '' : plans.file(p.id) }, mail),
    scripts: ownWords(lessonWords, key => key.startsWith(`l.${p.id}.`) || key === 'title.plan.' + p.id)
  });
  // A plan as one file. where: 'alone' links to the site, 'zip' to the files beside it.
  const planFile = (id, where, fileOf) => {
    const p = plans.list.find(x => x.id === id), web = WEB, zip = where === 'zip', at = '#practical-' + p.practical;
    const main = plans.article(id, el, zip ? { lab: fileOf(p.lab) + at, read: p.read && path.basename(reading.file(p.read)), all: 'START-HERE.html#lessons' }
      : { lab: web + lab(p.lab).url + at, read: p.read && web + reading.url(p.read), all: web + LESSONS }, mail);
    return single('title.plan.' + id, main, usedIn(main));
  };

  // The reading section: a list, and a page for each topic in src/read/pages.json.
  // The pages for young children stand at the end, under a heading of their own, and the links at the top lead to each heading.
  const labAt = (r, urlOf) => ({ lab: urlOf(r.lab) + (r.at || ''), puzzle: r.puzzle && `${urlOf(r.puzzle[0])}#discover-${r.puzzle[1]}` });
  const readGroups = [...subjects.map(s => [s.id, 'subject.' + s.id]), ['young', 'young.title']];
  const readRow = (r, make, url) => `<li class="row on"><div>${make('h3', reading.name(r.id))}${make('p', reading.name(r.id) + '.text')}</div>${make('a', 'nav.read', `class="btn main" href="${url}"`)}</li>`;
  const readList = page({
    title: 'title.read', path: '/read/', desc: 'read.lead',
    main: head('read.title', 'read.lead', `<nav class="btns" data-i18n-label="read.title" aria-label="${say('read.title')}">${readGroups.map(([id, key]) => el('a', key, `class="btn" href="#${id}"`)).join('')}</nav>`) + '<div class="band"><div class="wrap">' +
      readGroups.map(([id, key]) => group(key, reading.list.filter(r => r.subject === id).map(r => readRow(r, el, reading.url(r.id))), id)).join('') + '</div></div>'
  });
  const readPage = r => {
    return page({
      title: 'title.read.' + r.id, path: reading.url(r.id), desc: `r.${r.id}.short`,
      main: reading.article(r.id, el, { ...labAt(r, id => lab(id).url), next: reading.url(reading.follow(r.id)), all: '/read/', file: bundle ? '' : reading.file(r.id) }),
      scripts: `${ownWords(readWords, key => key.startsWith(`r.${r.id}.`) || key === 'title.read.' + r.id)}<script>${reading.script()}</script>\n  `
    });
  };
  // A reading page as one file. where: 'alone' links to the site, 'zip' to the files beside it, 'kolibri' has no links.
  const readFile = (id, where, fileOf) => {
    const r = reading.list.find(x => x.id === id), web = WEB, next = reading.follow(id);
    const links = where === 'zip' ? { ...labAt(r, fileOf), next: path.basename(reading.file(next)), all: 'START-HERE.html' }
      : where === 'alone' ? { ...labAt(r, x => web + lab(x).url), next: web + reading.url(next), all: web + '/read/' } : {};
    const main = reading.article(id, el, links);
    return single('title.read.' + id, main, usedIn(main), reading.script());
  };

  const out = { '/': home, '/read/': readList, [LESSON]: first, [LESSONS]: planList, '/young/': kids, '/topics/': topics, '/tracks/': boards, '/about/': about };
  tracks.forEach(t => { out[trackUrl(t)] = track(t); });
  reading.list.forEach(r => { out[reading.url(r.id)] = readPage(r); });
  plans.list.forEach(p => { out[plans.url(p.id)] = planPage(p); });
  // A page of the ZIP: one file that needs nothing beside it except the files it links to. keys: the texts it uses.
  function single(title, main, keys, script = '') {
    keys.add('nav.language').add(title);
    const own = Object.fromEntries(Object.keys(strings).map(code => [code, Object.fromEntries([...keys].map(k => [k, all[code][k]]))]));
    const css = older(read('site.css')).replace(/@font-face \{.*\}\n/g, '');
    return `<!DOCTYPE html>
<html lang="en" data-title="${title}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${say(title)}</title>
  <style>${css}</style>
</head>
<body>
  <header class="top"><div class="wrap"><span class="logo"><bdi>Offline Labs</bdi></span>
    <select id="langSelect" data-i18n-label="nav.language" aria-label="${say('nav.language')}"><option>English</option></select></div></header>
  <main>${main}</main>
  <script>${fs.readFileSync(path.join(__dirname, '..', 'shared', 'i18n.js'), 'utf8')}window.SITE_STRINGS = ${JSON.stringify(own).replace(/</g, '\\u003c')};
${script}${read('page.js')}</script>
</body>
</html>
`;
  }
  // The first lesson as a file of the ZIP
  const lessonFile = links => {
    const main = lesson(links);
    return single('title.first', main, usedIn(main));
  };
  // The start page of the ZIP
  const start = (fileOf, teachersFile, firstFile) => {
    const inSubject = s => ready.filter(id => !young.some(y => y.lab === id) && s === (subjects.find(x => x.topics.some(t => t[1] === id)) || subjects[0]).id);
    const kidsLabs = ready.filter(id => young.some(y => y.lab === id)), keys = new Set();
    const text = (tag, key, attrs) => { keys.add(key); return el(tag, key, attrs); };
    const rows = ids => `<ol class="rows">${ids.map(id => `<li class="row on"><div>${text('h3', 'lab.' + id)}${text('p', `lab.${id}.text`)}</div>${text('a', 'btn.openLab', `class="btn main" href="${fileOf(id)}"`)}</li>`).join('')}</ol>`;
    const section = (heading, ids) => (ids.length ? `<section class="group">${text('h2', heading)}${rows(ids)}</section>` : '');
    const main = `<div class="head"><div class="wrap">${text('h1', 'start.title')}${text('p', 'start.lead')}</div></div>
<div class="band"><div class="wrap">${teachCards(text, firstFile, '#lessons', teachersFile)}${subjects.map(s => section('subject.' + s.id, inSubject(s.id))).join('')}${section('young.title', kidsLabs)}
<section class="group" id="lessons">${text('h2', 'plans.title')}<ol class="rows">${plans.list.map(p => planRow(text, `l.${p.id}.title`, `l.${p.id}.goal`, path.basename(plans.file(p.id)))).join('')}</ol></section>
<section class="group">${text('h2', 'nav.read')}<ol class="rows">${reading.list.map(r => readRow(r, text, path.basename(reading.file(r.id)))).join('')}</ol></section></div></div>`;
    return single('title.home', main, keys);
  };
  return { pages: out, start, lessonFile, readFile, planFile, notFound, notSaved: bundle || code !== DEFAULT ? '' : notSaved(), readyLabs: ready.map(id => labs[id].url) };
};
// For search engines: this address counts, and here is the same page in every language. "x-default" is for all other readers.
module.exports.searchLinks = (code, url) => `<link rel="canonical" href="${WEB}${address(code, url)}" />\n` +
  [...LANGS.map(l => [l.code, l.code]), ['x-default', DEFAULT]].map(([name, c]) => `  <link rel="alternate" hreflang="${name}" href="${WEB}${address(c, url)}" />`).join('\n');
