// Small helpers for the build.js of each exam-level lab. Used only in Node, never inside a lab.
const words = ['discover', 'sheet', 'testmode'].map(f => [f, require(`./${f}.json`)]);
const unknowns = require('./unknowns.js');
const { expand } = require('./pack.js');
// Takes away indentation and comments, which would only make a lab file larger. The source keeps them. A comment is found
// only at the start of a line, or after three spaces at the end of one, as this project writes them.
const flat = text => text.replace(/^[ \t]+/gm, '').replace(/^\/\*[\s\S]*?\*\/[ \t]*\n/gm, '').replace(/^<!--[\s\S]*?-->[ \t]*\n/gm, '').replace(/^\/\/.*\n/gm, '').replace(/[ \t]{3,}(\/\/ .*|\/\*[^\n]*\*\/)$/gm, '');
// The text of a lab with the words that every lab uses for Discover, the printed sheet and test mode (shared/*.json).
function withShared(strings) {
  const out = {};
  for (const code in strings) {
    out[code] = Object.assign({}, strings[code]);
    for (const [file, text] of words) {
      if (!text[code]) throw new Error(`shared/${file}.json has no ${code}`);
      Object.assign(out[code], text[code]);
    }
  }
  return out;
}
// What a teacher can set in the practicals of this lab, for testmode.js
const unknownsOf = id => JSON.stringify(unknowns.forLab(id));
// The code of a finished lab, also when the lab packs it to save room (meters-lab/build.js)
const codeOf = html => { const m = /<script type="application\/json" id="code">(.*?)<\/script>/.exec(html); return m ? expand(JSON.parse(m[1])) : html; };
module.exports = { codeOf, flat, withShared, unknownsOf };
