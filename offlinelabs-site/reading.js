// The reading section: one short page for each topic in src/read/pages.json, with a drawing (<id>.svg) and its text in
// every language (<id>.json). A page answers the question of its topic, which is topic.<id>.text in strings.json.
// "body" is the order of the blocks. "=t1" in a table is a text key; anything else is shown as it is.
const fs = require('fs');
const path = require('path');
const dir = path.join(__dirname, 'src', 'read');
const list = JSON.parse(fs.readFileSync(path.join(dir, 'pages.json'), 'utf8'));

// A number stays on one line with its unit, and so does a short formula, e.g. "T = 2π√(L ÷ g)": in Arabic, a formula that is
// broken over two lines cannot be read. One with more than 24 characters may be broken in front of "=" or "→", and a part of it that
// is still longer than 28 also once in front of a sign outside the brackets.
const NB = '\u00a0', UNIT = '(?:°C|[kMGh]?Pa|[kmµ]?g(?:/(?:c?m³|mol))?|m?L|k?J(?:/mol)?|k?Hz|[mk]?V|[mµn]?A|[kM]?Ω|[kM]?N|[mµ]?T|[mkM]?W|eV|dB|cd|K|D|[mµnp]?F|min|h|[ckmnµ]?m[²³]?|HCl|klx|lux|m²/s|m/s²?|s|m?mol(?:/L)?|(?:[A-Z][a-z]?[₀-₉]*)*[₀-₉][A-Za-z₀-₉]*[²³]?[⁺⁻]?|[A-Z][a-z]?[²³]?⁺)';
const UNITS = new RegExp(`([\\d⁰-⁹]) (?=${UNIT}(?![\\p{L}\\d]))`, 'gu'), SIGN = /^[÷×=+−→]$/, END = /[.,;:?،؟।]+$/;
const GROUPS = /(?<![\d.])(\d{1,3}) (?=\d{3}(?!\d))/g, ANGLES = /(?<!\p{L})(sin|cos|tan) (?=[\d\u0370-\u03FF]|[A-Za-z](?!\p{L}))/gu;   // "250 000" is one number, and "sin θ" is one thing. In Spanish, "sin sal" means without salt
const LETTER = '[A-Za-z\\u0370-\\u03FF][₀-₉]?[²³⁴]?';
const PIECE = new RegExp(`^(?:\\d+/[a-z]|e\\^\\S+|pH|[(√]*(?:−?[\\d.]*\\d(?:${NB}\\d{3})*(?:%|[⁰¹²³⁴-⁹⁻]+)?|½|\\d*π|ΔH|1${NB}÷${NB}[A-Za-z\\d.]+[₀-₉]?|[\\d½π√(]*\\[?(?:${LETTER}){1,2}|(?:sin|cos|tan)${NB}[\\d\\p{L}]+°?|[A-Z][a-z]?\\(OH\\)[₀-₉]|\\d*(?:[A-Z][a-z]?[₀-₉²³⁺⁻]*)+|e⁻)[)\\]]*[²³]?)(?:${NB}${UNIT})?$`, 'u');
function lines(words) {   // a long formula, with a space where it may be broken
  const parts = [], length = q => q.join(NB).length, brackets = x => x.split('(').length - x.split(')').length;
  for (const x of words) if (parts.length && (!/^[=→]$/.test(x) || (parts.length === 1 && parts[0].length === 1))) parts[parts.length - 1].push(x); else parts.push([x]);   // "F =" stays together
  return parts.flatMap(part => {
    let open = 0, at = 0;
    if (length(part) > 28) part.forEach((x, i) => { if (i > 1 && !open && /^[+−÷]$/.test(x) && length(part.slice(0, i)) <= 28) at = i; open += brackets(x); });
    return at ? [part.slice(0, at), part.slice(at)] : [part];
  }).map(q => q.join(NB)).join(' ');
}
function tie(text) {
  const w = text.replace(GROUPS, '$1' + NB).replace(UNITS, '$1' + NB).replace(ANGLES, '$1' + NB).replace(/ (?=[?!:;»])/g, NB).replace(/(?<![\d.])1 ÷ /g, `1${NB}÷${NB}`).replace(/« /g, '«' + NB).replace(/ C(?=[ .,:;?!।]|$)/g, NB + 'C').split(' '), out = [];   // French: no "?" alone on a line; "vitamin C" stays whole
  for (let i = 0; i < w.length;) {
    let n = i;   // the last word of the formula that starts here
    while (PIECE.test(w[n]) && SIGN.test(w[n + 1]) && PIECE.test((w[n + 2] || '').replace(END, ''))) n += 2;
    const all = w.slice(i, n + 1); i = n + 1;
    out.push(all.join(NB).length <= 24 ? all.join(NB) : lines(all));
  }
  return out.join(' ');
}

// On a phone, browsers break a long word in a narrow table with a hyphen, but none of them can do it in Swahili. Nearly every
// syllable there ends in a vowel, so the places are easy to find: "Kinachopatikana" may break as "Kinacho-patikana". Only a word
// that is too wide for its column on a screen of 320 px gets such places. The widths are estimates for letters of 16.5 px.
const wide = word => [...word].reduce((sum, c) => sum + (/[mw]/i.test(c) ? 15 : /[ijl’']/.test(c) ? 4.5 : /[frt]/.test(c) ? 6.5 : 9.5), 0);
const soft = (text, columns) => text.replace(/[\p{L}’']+/gu, w => (wide(w) < 280 / columns - 8 ? w : w.replace(/([aeiou])(?=[^aeiou]+[aeiou])/gi, (v, _, i) => { const keep = w.length > 8 ? 2 : 1; return i >= keep && i < w.length - 1 - keep ? v + '\u00ad' : v; })));

// Text of all pages, by language. "short" of the page "light" gets the key r.light.short
function texts(strings) {
  const out = Object.fromEntries(Object.keys(strings).map(code => [code, {}]));
  for (const { id, table = [] } of list) {
    const cells = table.flat().filter(c => c[0] === '=').map(c => c.slice(1)), own = JSON.parse(fs.readFileSync(path.join(dir, id + '.json'), 'utf8'));
    for (const code in out) {
      if (!own[code]) throw new Error(`build: read/${id}.json has no ${code}`);
      out[code][`title.read.${id}`] = strings[code][`topic.${id}`] + ' · Offline Labs';
      for (const key in own.en) {
        if (!own[code][key]) throw new Error(`build: read/${id}.json has no ${key} in ${code}`);
        out[code][`r.${id}.${key}`] = key === 'rule' ? own[code][key] : code === 'sw' && cells.includes(key) ? soft(tie(own[code][key]), table[0].length) : tie(own[code][key]);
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

module.exports = { list, texts, tie, soft, article, follow, script, url: id => `/read/${id}/`, file: id => `/download/offlinelabs-read-${id}.html` };
