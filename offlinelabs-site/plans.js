// The lesson plans for teachers: one lesson of 40 minutes with one lab, for each plan in src/plans/pages.json, with its text in
// every language (<id>.json). A plan prints on one sheet.
// "practical" is a guided practical of the lab, or an activity of a bench for children (subject "young").
// In a text, "{btnLock}" takes the words of a button from the lab, and "{takeOne|u=A}" fills the gap {u} in them.
// "read" is the reading page for homework; a plan without a page that fits leaves it out.
// In a table, "=t1" is a text of the plan, "@n.starch" is a word from the lab, and anything else is shown as it is.
const fs = require('fs');
const path = require('path');
const { tie } = require('./reading.js');
const { address } = require('../shared/i18n.js');
const dir = path.join(__dirname, 'src', 'plans');
const list = JSON.parse(fs.readFileSync(path.join(dir, 'pages.json'), 'utf8'));
const open = id => JSON.parse(fs.readFileSync(path.join(dir, id + '.json'), 'utf8'));

// The words of the lab in one language. A gap can take another key of the lab: "{btnNextStage|s=stage.series.parallel}"
function wordOf(lab, what) {
  const [key, gap] = what.split('|');
  if (lab[key] == null) throw new Error('build: no lab text ' + key);
  if (!gap) return lab[key];
  const [name, value] = gap.split('=');
  return lab[key].split('{' + name + '}').join(lab[value] == null ? value : lab[value]);
}
const nameOf = (lab, practical) => lab['p.' + practical] || lab['act.' + practical];
const fill = (text, lab) => text.replace(/\{([^{}]+)\}/g, (_, what) => wordOf(lab, what));

// Tamil words are long, and the letters of Android phones are wide: some tables were wider than a phone. In these tables, these words
// may break at the "|", with a hyphen, so that on a screen of 320 px each table still has 2% of room or more: browsers do not all
// measure letters in the same way. offlinelabs-site/test/reading.browser.js looks for tables that are too wide.
const BREAKS = { ta: { chlorine: ['நிறங்|காட்டித்'], fuel: ['பியூட்|டேன்', 'புரப்|பேன்'], groups: ['டைநைட்ரோ|ஃபீனைல்|ஹைட்ரசீன்', 'ஹைட்ரஜன்|கார்பனேட்', 'வினைப்|பொருள்', 'அணுக்|களுக்கு', 'பனிக்|கட்டியில்', 'கார்பாக்|சிலிக்'],
  light: ['நிமிடத்|துக்குப்'], ph: ['ஹைட்ரோ|குளோரிக்', 'அமிலத்|தன்மை', 'காரத்|தன்மை', 'நீலப்|பச்சை'], reverse: ['மாற்றத்|துக்குப்', 'அம்மோ|னியம்', 'பொட்டா|சியம்'] } };
const soften = (text, words = []) => words.reduce((t, word) => t.split(word.replace(/\|/g, '')).join(word.replace(/\|/g, '\u00ad')), text);
// The keys of the texts in the tables of a plan
const cellsOf = plan => plan.tables.flatMap(([key, ...rows]) => rows.flatMap((row, r) => (row || []).map((cell, c) => (cell[0] === '=' ? cell.slice(1) : cell.includes('@') ? `${key}.${r}.${c}` : '')))).filter(Boolean);

// Text of all plans, by language. "goal" of the plan "rate" gets the key l.rate.goal.
// strings: the site's texts, with the names of the buttons not yet put into first.*. labs: { id: the lab's texts by language }. catalog: the labs of catalog.json.
function texts(strings, labs, catalog) {
  const out = Object.fromEntries(Object.keys(strings).map(code => [code, {}]));
  for (const plan of list) {
    const own = open(plan.id);
    for (const code in out) {
      if (!own[code]) throw new Error(`build: plans/${plan.id}.json has no ${code}`);
      const lab = labs[plan.lab][code], site = strings[code], put = (key, text) => { out[code][`l.${plan.id}.${key}`] = tie(text); };
      for (const key in own.en) {
        if (!own[code][key]) throw new Error(`build: plans/${plan.id}.json has no ${key} in ${code}`);
        put(key, fill(own[code][key], lab).replace('offlinelabs.org/', 'offlinelabs.org' + address(code, '/')) + (key === 's1' ? ' ' + site['plans.vote'] : ''));
      }
      out[code][`title.plan.${plan.id}`] = fill(own[code].title, lab) + ' · Offline Labs';
      // A plan has a b1 of its own when its lab shows no list of practicals to choose from
      if (!own.en.b1) put('b1', site['first.b1'].replace('/pendulum', catalog[plan.lab].url.replace(/\/$/, '')).replace('{exam}', lab.modeExam).replace('{practical}', nameOf(lab, plan.practical)));
      if (boards(plan).length) put('exams', site['plans.exams'] + ' ' + boards(plan).map(id => site['track.' + id]).join(' · '));
      for (const [key, text] of words(plan)) put(key, text.replace(/@([\w.]+)/g, (_, name) => wordOf(lab, name)));
      if (BREAKS[code] && BREAKS[code][plan.id]) for (const key of cellsOf(plan)) out[code][`l.${plan.id}.${key}`] = soften(out[code][`l.${plan.id}.${key}`], BREAKS[code][plan.id]);
    }
  }
  return out;
}
// The exam pages that link to the practical of a plan
function boards({ lab, practical }) {
  const tracks = path.join(__dirname, 'src', 'tracks');
  return fs.readdirSync(tracks).filter(f => f.endsWith('.json')).sort().map(f => JSON.parse(fs.readFileSync(path.join(tracks, f), 'utf8')))
    .filter(t => t.groups.some(g => g.practicals.some(([, l, p]) => l === lab && p === practical))).map(t => t.id);
}
// The words that a plan takes from the lab outside its sentences: names of steps and cells of tables
function words(plan) {
  const out = plan.steps.map(([, name], i) => ['n' + (i + 1), name]);
  plan.tables.forEach(([key, ...rows]) => rows.forEach((row, r) => (row || []).forEach((cell, c) => out.push([`${key}.${r}.${c}`, cell]))));
  return out.filter(([, text]) => text.includes('@'));
}

// The inside of one plan. el writes a tag with its text key. links: lab, read, all, first and file, each of them or nothing.
function article(id, el, links, mail) {
  const plan = list.find(p => p.id === id), k = key => `l.${id}.${key}`, item = key => `<li>${el('span', key)}</li>`;
  const cell = (tag, text, key, attrs = '') => (text[0] === '=' ? el(tag, k(text.slice(1)), attrs) : text.includes('@') ? el(tag, k(key), attrs) : `<${tag}${attrs && ' ' + attrs}>${text.includes(' / ') ? text : `<bdi dir="ltr">${text.replace(/^pH /, 'pH\u00a0')}</bdi>`}</${tag}>`);   // "9 / 2.00" follows its title "series / parallel", also from right to left
  const table = ([key, head, ...rows]) => `<section>${el('h2', k(key))}<table${head ? ' class="numbers"' : ''}>${head ? `<thead><tr>${head.map((c, i) => (c ? cell('th', c, `${key}.0.${i}`, 'scope="col"') : '<td></td>')).join('')}</tr></thead>` : ''}<tbody>${
    rows.map((row, r) => `<tr>${row.map((c, i) => cell(i ? 'td' : 'th', c, `${key}.${r + 1}.${i}`, i ? '' : 'scope="row"')).join('')}</tr>`).join('')}</tbody></table>${key === 'see' && open(id).en.note ? el('p', k('note'), 'class="small"') : ''}</section>`;
  const stuck = Array.from({ length: plan.stuck }, (_, i) => el('dt', k('q' + (i + 1))) + el('dd', k('x' + (i + 1)))).join('');
  return `<div class="head plan-head"><div class="wrap">${el('h1', k('title'))}${el('p', k('goal'))}${el('p', k('age'), 'class="age"')}
  <div class="btns">${el('button', 'first.print', 'class="btn main" type="button" data-print')}${el('a', 'first.open', `class="btn" href="${links.lab}"`)}${links.file ? el('a', 'btn.download', `class="btn" href="${links.file}" download`) : ''}${el('a', 'plans.title', `class="btn" href="${links.all}"`)}</div></div></div>
<div class="band"><article class="wrap plan${plan.tight ? ' tight' : ''}">
<section>${el('h2', 'first.before')}<ul>${[k('b1'), 'first.b2', k('b')].map(item).join('')}</ul></section>
<section>${el('h2', 'first.lesson')}<ol class="mins">${plan.steps.map(([min, name], i) => `<li><div class="min"><b>${min}</b> ${el('span', 'plans.min')}</div><div>${el('h3', name[0] === '@' ? k('n' + (i + 1)) : 'plans.n.' + name)}${el('p', k('s' + (i + 1)))}</div></li>`).join('')}</ol></section>
<section class="tip">${el('h2', 'plans.answer')}${el('p', k('answer'))}</section>
<section>${el('h2', 'plans.last')}${el('p', k('last'))}<p>${el('b', 'plans.reply')} ${el('span', k('reply'))}</p>${plan.read ? `
<p>${el('span', 'plans.homework')} ${el('a', 'topic.' + plan.read, `href="${links.read}"`)}</p>` : ''}</section>
${plan.tables.map(table).join('\n')}
<section>${el('h2', 'plans.stuck')}<dl>${stuck}</dl></section>
<section>${el('h2', 'plans.other')}<ul>${[k('one'), k('real')].map(item).join('')}</ul></section>
<section class="last">${boards(plan).length ? el('p', k('exams'), 'class="small"') : ''}<p class="small">${el('span', 'first.tell1')} ${mail}</p></section>
</article></div>`;
}

module.exports = { list, BREAKS, cellsOf, texts, boards, article, open, wordOf, nameOf, fill, url: id => `/lessons/${id}/`, file: id => `/download/offlinelabs-lesson-${id}.html` };
