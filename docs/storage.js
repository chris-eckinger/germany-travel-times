// Results kept in this browser between visits, so that a reload does not calculate again: compressed files in the
// browser's Cache storage, under a name that carries the version of the site's data. Nothing here leaves the device.
// Everything fails softly: without storage, or when the browser has cleared it, the page calculates as before.
import { settings } from "./settings.js?v=7d2fb3afd5";
import { dataFilesOf } from "./data.js?v=7d2fb3afd5";

// A short text for a long one (cyrb53, public domain); used for names only, never to tell two contents apart.
export function shortHash(text) {
  let first = 0xdeadbeef, second = 0x41c6ce57;
  for (let index = 0; index < text.length; index++) {
    const code = text.charCodeAt(index);
    first = Math.imul(first ^ code, 2654435761); second = Math.imul(second ^ code, 1597334677);
  }
  first = Math.imul(first ^ (first >>> 16), 2246822507) ^ Math.imul(second ^ (second >>> 13), 3266489909);
  second = Math.imul(second ^ (second >>> 16), 2246822507) ^ Math.imul(first ^ (first >>> 13), 3266489909);
  return (second >>> 0).toString(16).padStart(8, "0") + (first >>> 0).toString(16).padStart(8, "0");
}

// Names a set of places with their weights, whatever their order and names: [{ identifierText, weight }], one entry per
// tile. The site's ready-made results for the prestored lists are found under this name (prestore_lists.mjs uses it too).
export const listKeyOf = (places) => shortHash(places.map((place) => place.identifierText + "*" + place.weight).sort().join("\n"));

// The version of everything a result depends on: the feed and every data file (their names carry content hashes).
export const dataVersionOf = (manifest) => shortHash(settings.resultFormat + "|" + manifest.feed.version + "|" + dataFilesOf(manifest).join("|"));

const throughStream = async (parts, stream) => new Response(new Blob(parts).stream().pipeThrough(stream)).arrayBuffer();

// Opens the store for one data version and removes what belongs to any other version. Resolves to null without storage.
export async function openResultStore(version, onChange) {
  let cache = null;
  const prefix = new URL("results/" + version + "/", location.href).href, indexAddress = prefix + "index";
  const items = new Map();                 // name -> { bytes, usedAt }
  let indexTimer = null;
  const addressOf = (name) => prefix + "file/" + encodeURIComponent(name);
  const writeIndexSoon = () => { clearTimeout(indexTimer); indexTimer = setTimeout(() => { cache.put(indexAddress, new Response(JSON.stringify([...items]))).catch(() => { /* the next visit measures again */ }); }, 800); };
  try {
    if (!globalThis.caches || !globalThis.CompressionStream) return null;
    cache = await caches.open(settings.resultStorageName);
    let listed = new Map();
    try { const kept = await cache.match(indexAddress); if (kept) listed = new Map(await kept.json()); } catch (error) { /* no list: sizes are measured below */ }
    for (const request of await cache.keys()) {
      if (!request.url.startsWith(prefix)) { await cache.delete(request); continue; }        // another timetable or engine
      if (!request.url.startsWith(prefix + "file/")) continue;
      const name = decodeURIComponent(request.url.slice(prefix.length + 5)), known = listed.get(name);
      items.set(name, known && known.bytes > 0 ? known : { bytes: (await (await cache.match(request)).blob()).size, usedAt: 0 });
    }
  } catch (error) { return null; }

  const remove = async (name) => { items.delete(name); writeIndexSoon(); try { await cache.delete(addressOf(name)); } catch (error) { /* gone anyway */ } };
  return {
    has: (name) => items.has(name),
    usage() { let bytes = 0; for (const item of items.values()) bytes += item.bytes; return { count: items.size, bytes }; },
    // Resolves to the unpacked bytes, or to null when the file is missing or damaged (it is then forgotten).
    async read(name, byVisitor) {
      if (!items.has(name)) return null;
      try {
        const kept = await cache.match(addressOf(name));
        if (!kept) throw new Error("gone");
        const unpacked = await throughStream([await kept.blob()], new DecompressionStream("deflate-raw"));
        // A prepared view that the visitor now looks at counts as theirs from here on.
        if (items.has(name)) { items.get(name).usedAt = Date.now(); if (byVisitor) delete items.get(name).preparedFor; writeIndexSoon(); }
        return unpacked;
      } catch (error) { await remove(name); onChange(); return null; }
    },
    // parts: typed arrays or buffers, written one after the other. Resolves to whether it was kept.
    // preparedFor: set for a view prepared in the background, to the name of its list. Such a file may only push out
    // views prepared for other lists, never a result the visitor has looked at; when that does not make room, it is not kept.
    async write(name, parts, preparedFor) {
      try {
        const packed = await throughStream(parts, new CompressionStream("deflate-raw"));
        await cache.put(addressOf(name), new Response(packed, { headers: { "content-type": "application/octet-stream" } }));
        items.set(name, { bytes: packed.byteLength, usedAt: Date.now(), preparedFor: preparedFor || undefined });
        // Over the ceiling: views prepared in the background go first, then the files that were used longest ago.
        const oldestFirst = [...items].filter(([other, item]) => other !== name && (preparedFor ? item.preparedFor && item.preparedFor !== preparedFor : true))
          .sort((first, second) => (Boolean(second[1].preparedFor) - Boolean(first[1].preparedFor)) || first[1].usedAt - second[1].usedAt);
        const ceiling = settings.resultStorageMegabytes * 1e6;
        if (preparedFor && this.usage().bytes - oldestFirst.reduce((sum, [, item]) => sum + item.bytes, 0) > ceiling) { await remove(name); onChange(); return false; }
        while (this.usage().bytes > ceiling && oldestFirst.length) await remove(oldestFirst.shift()[0]);
        writeIndexSoon(); onChange();
        return true;
      } catch (error) { await remove(name); onChange(); return false; }   // full, switched off or cleared: carry on without it
    },
    remove,
    async clear() { for (const name of [...items.keys()]) await remove(name); onChange(); },
  };
}
