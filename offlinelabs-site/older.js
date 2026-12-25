// Gives a style sheet a second form for phones from before 2021, which skip a line that they cannot read:
//   padding-inline: max(20px, env(...))   becomes   padding-inline-start: 20px; padding-inline-end: 20px; padding-inline: max(20px, env(...))
// So src/site.css stays short. An old browser takes the smallest size. A new one reads the last form and shows the page as before.
const plain = v => v.replace(/\b(?:clamp|min|max)\(([^,()]+)(?:,[^()]*(?:\([^()]*\)[^()]*)*)\)/g, '$1');
const parts = v => { const out = ['']; let deep = 0; for (const ch of v.trim()) { if (ch === '(') deep++; if (ch === ')') deep--; if (ch === ' ' && !deep) out.push(''); else out[out.length - 1] += ch; } return out; };
module.exports = css => css.replace(/([{;]\s*)([a-z][a-z-]*): ([^;{}]+)(?=[;}])/g, (all, lead, name, value) => {
  const v = plain(value.trim()), both = /^(padding|margin|inset|border)-(inline|block)$/.test(name);
  if (!both) return v === value.trim() ? all : `${lead}${name}: ${v}; ${name}: ${value}`;
  const p = name.startsWith('border') ? [v] : parts(v);
  return `${lead}${name}-start: ${p[0]}; ${name}-end: ${p[1] || p[0]}; ${name}: ${value}`;
});
