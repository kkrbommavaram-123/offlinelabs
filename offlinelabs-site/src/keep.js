// What is saved on this device for use without internet. The build puts this file in front of sw.js and offline.js.
// All saved files stand in one store that outlives every update of the site. Each has the fingerprint of its content in its
// address there ("/pendulum/?h=1a2b3c4d5e6f"), so that an update is seen without loading anything, and damage is seen too.
var OfflineKeep = (function () {
  const NAME = 'offlinelabs-saved';
  // Until December 2026 the whole site was saved again with every update, in a store named after the version.
  const EARLIER = /^offlinelabs-[0-9a-f]{12}$/;
  const open = () => caches.open(NAME), any = { ignoreSearch: true };
  const earlier = async () => (await caches.keys()).filter(name => EARLIER.test(name));
  const markOf = url => new URL(url).searchParams.get('h');
  async function fingerprint(data) {
    const sum = new Uint8Array(await crypto.subtle.digest('SHA-256', data));
    return Array.from(sum.slice(0, 6), b => (b < 16 ? '0' : '') + b.toString(16)).join('');
  }

  // Everything that is saved: { '/pendulum/': ['1a2b3c4d5e6f'], ... }
  async function list() {
    const out = {};
    (await (await open()).keys()).forEach(r => { const path = new URL(r.url).pathname, mark = markOf(r.url); if (mark) (out[path] = out[path] || []).push(mark); });
    return out;
  }
  const find = async path => (await open()).match(path, any);
  async function findEarlier(path) {
    for (const name of await earlier()) { const hit = await (await caches.open(name)).match(path, any); if (hit) return hit; }
    return null;
  }
  // Is the copy that find() gives complete and undamaged?
  async function sound(path) {
    const box = await open(), first = (await box.keys(path, any))[0], hit = first && await box.match(first);
    return !!hit && await fingerprint(await hit.arrayBuffer()) === markOf(first.url);
  }

  // Saves a file and reads it back. Only when the new copy is sound does the older one go.
  async function keep(path, data, headers) {
    const box = await open(), mark = await fingerprint(data), at = path + '?h=' + mark;
    const good = async () => { const hit = await box.match(at); return !!hit && await fingerprint(await hit.arrayBuffer()) === mark; };
    if (!await good()) {
      const h = new Headers(headers); ['content-encoding', 'content-length', 'transfer-encoding', 'vary'].forEach(n => h.delete(n));   // they were about the way here
      await box.put(at, new Response(data, { headers: h }));
      if (!await good()) { await box.delete(at); throw new Error('the copy is damaged: ' + path); }
    }
    for (const r of await box.keys(path, any)) if (markOf(r.url) !== mark) await box.delete(r);
    return mark;
  }

  // Small notes beside the files: "/-all" (the reader wants every lab), "/-checked" (when the saved files were last compared)
  const note = async (name, text) => (text === null ? (await open()).delete(name) : (await open()).put(name, new Response(text)));
  const noted = async name => { const hit = await (await open()).match(name); return hit ? hit.text() : null; };

  return { list, find, findEarlier, earlier, sound, keep, note, noted };
})();
