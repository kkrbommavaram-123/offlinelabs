// Does a pull request change something that students see? Then its description needs a verify report.
// The rules for the check itself are in the verify skill (.claude/skills/verify/SKILL.md). This file only looks whether the report is there.
// GitHub runs it on each pull request (.github/workflows/verify-report.yml). Tests: node --test shared/test/verify-report.test.js
const SEEN = [
  /^[a-z]+-lab\/src\//,
  /^teacher-page\/src\//,
  /^shared\/(?!test\/|fonts\/|build\.js$|pack\.js$)/,
  /^offlinelabs-site\/(pages|reading)\.js$/,
  /^offlinelabs-site\/src\/(?!CNAME$|_headers$|robots\.txt$|\.nojekyll$|sw\.js$)/
];
const PARTS = ['Checked', 'Found and fixed', 'Not checked'];
const HOW = `Run the verify skill (.claude/skills/verify/SKILL.md) and add its report to the description of the pull request, in this form:

## Verify report
**Checked:** what was compared, with which sources
**Found and fixed:** each mistake, or "nothing"
**Not checked:** what could not be confirmed

If nothing that students see really changes, write this instead:

## Verify report
**Not needed:** the reason, in one sentence`;

const seen = files => files.filter(f => SEEN.some(r => r.test(f)));

// The text under the heading "Verify report", or null. Hidden comments and code blocks do not count.
function section(body) {
  const lines = String(body || '').replace(/\r/g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/^ {0,3}(```|~~~)[\s\S]*?^ {0,3}\1.*$/gm, '').split('\n');
  const level = l => (/^ {0,3}(#{1,6})\s/.exec(l) || [, ''])[1].length;
  const at = lines.findIndex(l => /^ {0,3}(#{1,6}\s+\**|\*\*)verify report\b/i.test(l));
  if (at < 0) return null;
  const own = level(lines[at]) || 6, rest = lines.slice(at + 1), end = rest.findIndex(l => level(l) && level(l) <= own);
  return (end < 0 ? rest : rest.slice(0, end)).join('\n');
}
// { Checked: 'text', ... } for each part that starts a line, as a heading, in bold or in a list
function parts(text) {
  const label = /^[ \t>]*(?:[-*][ \t]+)?(?:#{1,6}[ \t]+)?\**(checked|found and fixed|not checked|not needed)\b\**[ \t]*(?::\**|$)/gim, found = [...text.matchAll(label)], out = {};
  found.forEach((m, i) => { const name = m[1].toLowerCase(); out[name] = ((out[name] || '') + ' ' + text.slice(m.index + m[0].length, i + 1 < found.length ? found[i + 1].index : undefined)).trim(); });
  return out;
}
const words = s => (String(s || '').match(/[\p{L}\d]+/gu) || []).filter(w => !/^todo$/i.test(w)).length;

// null when all is well, otherwise what is missing
function missing(files, body) {
  if (!seen(files).length) return null;
  const text = section(body);
  if (text === null) return 'There is no heading "Verify report" in the description.';
  const got = parts(text);
  if (words(got['not needed']) >= 4) return null;
  const empty = PARTS.filter(p => !words(got[p.toLowerCase()]));
  return empty.length ? `The verify report has nothing under: ${empty.join(', ')}.` : null;
}
module.exports = { seen, section, parts, missing, HOW };

if (require.main === module) (async () => {
  const { REPO, PR, GITHUB_TOKEN } = process.env, api = 'https://api.github.com/repos/' + REPO + '/pulls/' + PR;
  const get = async url => { const r = await fetch(url, { headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + GITHUB_TOKEN } }); if (!r.ok) throw new Error(`${url}: ${r.status}`); return r.json(); };
  const { body } = await get(api), files = [];   // asked for now, so that a second run sees a description that was changed
  for (let page = 1, list; (list = await get(`${api}/files?per_page=100&page=${page}`)).length; page++) list.forEach(f => files.push(f.filename, ...(f.previous_filename ? [f.previous_filename] : [])));
  const what = seen(files), no = missing(files, body);
  if (no) { console.log(`::error title=Verify report missing::${no} Students see ${what.length} of the changed files, such as ${what[0]}.`); console.log('\n' + HOW); process.exit(1); }
  console.log(what.length ? `The verify report is there. Students see ${what.length} of the changed files.` : 'Students see none of the changed files, so no verify report is needed.');
})().catch(e => { console.error(e.message); process.exit(1); });
