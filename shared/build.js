// Small helpers for the build.js of each exam-level lab. Used only in Node, never inside a lab.
const words = require('./discover.json');
// Takes away indentation and comments, which would only make a lab file larger. The source keeps them. A comment is found
// only at the start of a line, or after three spaces at the end of one, as this project writes them.
const flat = text => text.replace(/^[ \t]+/gm, '').replace(/^\/\*[\s\S]*?\*\/[ \t]*\n/gm, '').replace(/^\/\/.*\n/gm, '').replace(/[ \t]{3,}\/\/ .*$/gm, '');
// The text of a lab with the words that Discover uses in every lab (shared/discover.json)
function withDiscover(strings) {
  const out = {};
  for (const code in strings) {
    if (!words[code]) throw new Error('shared/discover.json has no ' + code);
    out[code] = Object.assign({}, strings[code], words[code]);
  }
  return out;
}
module.exports = { flat, withDiscover };
