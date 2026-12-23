// The reading section: one short page for each topic in src/read/pages.json, with a drawing (<id>.svg) and its text in
// every language (<id>.json). A page answers the question of its topic, which is topic.<id>.text in strings.json.
// "body" is the order of the blocks. "=t1" in a table is a text key; anything else is shown as it is.
const fs = require('fs');
const path = require('path');
const dir = path.join(__dirname, 'src', 'read');
const list = JSON.parse(fs.readFileSync(path.join(dir, 'pages.json'), 'utf8'));

// Text of all pages, by language. "short" of the page "light" gets the key r.light.short
function texts(strings) {
  const out = Object.fromEntries(Object.keys(strings).map(code => [code, {}]));
  for (const { id } of list) {
    const own = JSON.parse(fs.readFileSync(path.join(dir, id + '.json'), 'utf8'));
    for (const code in out) {
      if (!own[code]) throw new Error(`build: read/${id}.json has no ${code}`);
      out[code][`title.read.${id}`] = strings[code][`topic.${id}`] + ' · Offline Labs';
      for (const key in own.en) {
        if (!own[code][key]) throw new Error(`build: read/${id}.json has no ${key} in ${code}`);
        out[code][`r.${id}.${key}`] = own[code][key];
      }
    }
  }
  return out;
}

// The inside of one page. el writes a tag with its text key. links: lab, puzzle, next, all and file, each of them or nothing.
function article(id, el, links) {
  const page = list.find(p => p.id === id), k = key => `r.${id}.${key}`;
  const svg = fs.readFileSync(path.join(dir, id + '.svg'), 'utf8').trim();
  const p = key => el('p', k(key));
  const cell = (tag, c) => (c[0] === '=' ? el(tag, k(c.slice(1))) : `<${tag}><bdi dir="ltr">${c}</bdi></${tag}>`);
  const blocks = {
    short: () => el('p', k('short'), 'class="short"'),
    rule: () => el('p', k('rule'), 'class="rule"'),
    fig: n => `<figure>${svg.replace('role="img"', `role="img" data-i18n-label="${k('fig')}"`)}<ol class="keys">${Array.from({ length: n }, (_, i) =>
      `<li><i aria-hidden="true">${i + 1}</i><div>${el('b', k(`k${i + 1}`))}${p(`k${i + 1}t`)}</div></li>`).join('')}</ol></figure>`,
    table: () => `<table><thead><tr>${page.table[0].map(c => cell('th', c)).join('')}</tr></thead><tbody>${page.table.slice(1).map(r => `<tr>${r.map(c => cell('td', c)).join('')}</tr>`).join('')}</tbody></table>`,
    myth: () => `<section class="myth">${el('h2', 'read.myth')}<p>${el('b', k('myth'))}</p>${p('fact')}</section>`,
    deep: extra => `<details class="deep">${el('summary', 'read.deep')}${extra ? el('p', k(extra), 'class="rule"') : ''}${p('d1')}${p('d2')}</details>`
  };
  const body = page.body.map(name => {
    const [kind, extra] = name.split(' ');
    return blocks[kind] ? blocks[kind](extra) : el(kind[0] === 'h' ? 'h2' : 'p', k(name));
  }).join('\n');
  const link = (to, key, cls) => (to ? el('a', key, `class="btn${cls || ''}" href="${to}"`) : '');
  const own = JSON.parse(fs.readFileSync(path.join(dir, id + '.json'), 'utf8')).en;
  return `<div class="head"><div class="wrap">${el('h1', 'topic.' + id)}${el('p', `topic.${id}.text`)}
  <div class="btns">${el('button', 'read.aloud', 'class="btn" type="button" data-aloud hidden')}${el('button', 'read.stop', 'class="btn" type="button" data-hush hidden')}</div></div></div>
<article class="read">
${body}
<section class="check">${el('h2', 'read.check')}${el('p', 'read.tap', 'class="small"')}${[1, 2, 3].map(n => `<details>${el('summary', k('q' + n))}${p('a' + n)}</details>`).join('')}</section>
${links.lab ? `<section class="try">${el('h2', 'read.try')}${p('try')}<div class="btns">${link(links.lab, 'btn.openLab', ' main')}${link(links.puzzle, 'read.puzzle')}</div></section>` : ''}
${own.safe ? `<section class="warn">${el('h3', 'read.safe')}${p('safe')}</section>` : ''}
${links.next ? `<nav class="after">${el('a', 'read.all', `href="${links.all}"`)}<a class="next" href="${links.next}">${el('span', 'read.next')} ${el('b', 'topic.' + follow(id))}</a></nav>` : ''}
<div class="btns keep">${el('button', 'read.print', 'class="btn" type="button" data-print')}${links.file ? el('a', 'btn.download', `class="btn" href="${links.file}" download`) : ''}</div>
</article>`;
}
const follow = id => list[(list.findIndex(p => p.id === id) + 1) % list.length].id;

// Read aloud, block by block, with a voice that is on the device; and all answers open while the page is printed.
const script = () => `${fs.readFileSync(path.join(__dirname, '..', 'shared', 'voice.js'), 'utf8')}${fs.readFileSync(path.join(__dirname, 'src', 'read', 'aloud.js'), 'utf8')}`;

module.exports = { list, texts, article, follow, script, url: id => `/read/${id}/`, file: id => `/download/offlinelabs-read-${id}.html` };
