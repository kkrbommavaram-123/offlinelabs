// The Tamil letters of Android phones are wide: with them a page can need a second sheet or be wider than the screen, and long words of a
// heading can break in the middle. These letters (test/fonts/) are only for the browser tests: the website does not send them to anybody.
const assert = require('node:assert'), fs = require('fs'), path = require('path');
const FACES = [400, 700].map(w => `@font-face { font-family: "Noto Sans Tamil"; font-weight: ${w}; src: url(data:font/woff2;base64,${fs.readFileSync(path.join(__dirname, `fonts/noto-sans-tamil-tamil-${w}-normal.woff2`), 'base64')}); }`).join('\n');

// Shows the open page p with the letters of Android. Gives back the style, to take them off again.
async function android(p, what) {
  const style = await p.addStyleTag({ content: FACES });
  assert.ok(await p.evaluate(() => Promise.all([400, 700].map(w => document.fonts.load(`${w} 16px "Noto Sans Tamil"`, '\u0b85'))).then(x => x.every(y => y.length))), what + ': no Tamil letters of Android');
  return style;
}

// The words of titles and headings that stand on two lines, although no hyphen or space allows it
const brokenWords = p => p.evaluate(() => {
  const broken = [], at = (t, from, to) => { const r = document.createRange(); r.setStart(t, from); r.setEnd(t, to); return [...r.getClientRects()].filter(b => b.width > 1).map(b => b.top); };
  const twoLines = tops => tops.length && Math.max(...tops) - Math.min(...tops) > 8;
  for (const h of document.querySelectorAll('h1, h2, h3')) for (let t, walk = document.createTreeWalker(h, NodeFilter.SHOW_TEXT); (t = walk.nextNode());) for (const m of t.data.matchAll(/[^\s\-\u2013\u00ad\u200b]+/g)) {
    if (!twoLines(at(t, m.index, m.index + m[0].length))) continue;
    // After a soft hyphen the first letter also counts the hyphen on the line above: its last place is its own
    if (twoLines([...m[0]].flatMap((c, i) => at(t, m.index + i, m.index + i + 1).slice(-1)))) broken.push(m[0]);
  }
  return broken;
});
// What is too wide for the screen: the page itself, or a table that sticks out of its section. The labs have tables in boxes that slide by themselves.
const tooWide = p => p.evaluate(() => {
  const out = [...document.querySelectorAll('main table')].filter(t => t.offsetWidth > t.parentElement.clientWidth + 1 && getComputedStyle(t.parentElement).overflowX === 'visible').map(t => `a table is ${t.offsetWidth} px wide, there are ${t.parentElement.clientWidth} px`);
  if (document.documentElement.scrollWidth > innerWidth + 1) out.push(`the page is ${document.documentElement.scrollWidth} px wide`);
  return out;
});
module.exports = { android, brokenWords, tooWide };
