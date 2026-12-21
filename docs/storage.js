// Results kept in this browser between visits, so that a reload does not calculate again: compressed files in the
// browser's Cache storage, under a name that carries the version of the site's data. Nothing here leaves the device.
// Everything fails softly: without storage, or when the browser has cleared it, the page calculates as before.
import { settings } from "./settings.js?v=7aa048a52b";
import { dataFilesOf } from "./data.js?v=7aa048a52b";
import { encodeSums } from "./compact.js?v=7aa048a52b";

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

// Packing and unpacking is done by a worker of its own (storageworker.js), so that the page stays free for the map:
// packing one result takes about a second. Where that worker cannot run, the page does the same work itself.
function createHelper() {
  let worker = null, nextCall = 1;
  const waiting = new Map();
  const giveUp = () => { if (worker) worker.terminate(); worker = null; for (const answer of waiting.values()) answer({ failed: true, withoutHelper: true }); waiting.clear(); };
  try {
    worker = new Worker(new URL("storageworker.js?v=7aa048a52b", import.meta.url), { type: "module" });
    worker.onmessage = (event) => { const answer = waiting.get(event.data.call); waiting.delete(event.data.call); if (answer) answer(event.data); };
    worker.onerror = giveUp;
  } catch (error) { worker = null; }
  return {
    get isAvailable() { return Boolean(worker); },
    // Resolves to the worker's answer; { failed: true, withoutHelper: true } when there is no worker (any more).
    // What is sent is copied at once, so the caller may go on changing it.
    ask(message) {
      if (!worker) return Promise.resolve({ failed: true, withoutHelper: true });
      return new Promise((resolve) => { const call = nextCall++; waiting.set(call, resolve); try { worker.postMessage(Object.assign({ call, cacheName: settings.resultStorageName }, message)); } catch (error) { waiting.delete(call); resolve({ failed: true, withoutHelper: true }); } });
    },
  };
}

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

  const helper = createHelper();
  // The packed size of what was written under the name, or a failure. content: { parts } or { sums } (see write and writeSums).
  async function pack(name, content) {
    const answer = await helper.ask(Object.assign({ type: "write", address: addressOf(name) }, content));
    if (!answer.withoutHelper) { if (answer.failed) throw new Error("not kept"); return answer.bytes; }
    const parts = content.sums ? [await encodeSums(content.sums, true)] : content.parts;
    const packed = await throughStream(parts, new CompressionStream("deflate-raw"));
    await cache.put(addressOf(name), new Response(packed, { headers: { "content-type": "application/octet-stream" } }));
    return packed.byteLength;
  }
  async function keep(name, content, preparedFor) {
    try {
      const bytes = await pack(name, content);
      items.set(name, { bytes, usedAt: Date.now(), preparedFor: preparedFor || undefined });
      // Over the ceiling: views prepared in the background go first, then the files that were used longest ago.
      const oldestFirst = [...items].filter(([other, item]) => other !== name && (preparedFor ? item.preparedFor && item.preparedFor !== preparedFor : true))
        .sort((first, second) => (Boolean(second[1].preparedFor) - Boolean(first[1].preparedFor)) || first[1].usedAt - second[1].usedAt);
      const ceiling = settings.resultStorageMegabytes * 1e6;
      if (preparedFor && store.usage().bytes - oldestFirst.reduce((sum, [, item]) => sum + item.bytes, 0) > ceiling) { await remove(name); onChange(); return false; }
      while (store.usage().bytes > ceiling && oldestFirst.length) await remove(oldestFirst.shift()[0]);
      writeIndexSoon(); onChange();
      return true;
    } catch (error) { await remove(name); onChange(); return false; }   // full, switched off or cleared: carry on without it
  }
  const remove = async (name) => { items.delete(name); writeIndexSoon(); try { await cache.delete(addressOf(name)); } catch (error) { /* gone anyway */ } };
  const store = {
    has: (name) => items.has(name),
    usage() { let bytes = 0; for (const item of items.values()) bytes += item.bytes; return { count: items.size, bytes }; },
    // Resolves to the unpacked bytes, or to null when the file is missing or damaged (it is then forgotten).
    async read(name, byVisitor) {
      if (!items.has(name)) return null;
      try {
        let unpacked = null;
        const answer = await helper.ask({ type: "read", address: addressOf(name) });
        if (!answer.withoutHelper) { if (answer.failed || !answer.buffer) throw new Error("gone"); unpacked = answer.buffer; }
        else {
          const kept = await cache.match(addressOf(name));
          if (!kept) throw new Error("gone");
          unpacked = await throughStream([await kept.blob()], new DecompressionStream("deflate-raw"));
        }
        // A prepared view that the visitor now looks at counts as theirs from here on.
        if (items.has(name)) { items.get(name).usedAt = Date.now(); if (byVisitor) delete items.get(name).preparedFor; writeIndexSoon(); }
        return unpacked;
      } catch (error) { await remove(name); onChange(); return null; }
    },
    // parts: typed arrays or buffers, written one after the other. Resolves to whether it was kept.
    // preparedFor: set for a view prepared in the background, to the name of its list. Such a file may only push out
    // views prepared for other lists, never a result the visitor has looked at; when that does not make room, it is not kept.
    write: (name, parts, preparedFor) => keep(name, { parts }, preparedFor),
    // The same for the sums of a list: sums is what encodeSums of compact.js takes; they are packed in the compact layout
    // first. The sums are copied when this is called, so the caller may change or reuse them at once.
    writeSums: (name, sums, preparedFor) => keep(name, { sums: helper.isAvailable ? sums : Object.assign({}, sums, { sums: sums.sums.slice() }) }, preparedFor),
    remove,
    async clear() { for (const name of [...items.keys()]) await remove(name); onChange(); },
  };
  return store;
}
