// Results kept in this browser between visits, so that a reload does not calculate again: compressed files in the
// browser's Cache storage, under a name that carries the version of the site's data. Nothing here leaves the device.
// Everything fails softly: without storage, or when the browser has cleared it, the page calculates as before.
import { settings } from "./settings.js?v=427c06294e";
import { dataFilesOf } from "./data.js?v=427c06294e";
import { isPhoneDevice } from "./calculations.js?v=427c06294e";
import { encodeSums, encodeSingle, decodeSingle } from "./compact.js?v=427c06294e";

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

// Packing and unpacking is done by workers of their own (storageworker.js), so that the page stays free for the map:
// packing one place's result takes about five seconds, unpacking about one. A few of them run side by side
// (settings.storageWorkers; fewer on a device with few cores, one on a phone). Where such a worker cannot run, the page does the same
// work itself, in small slices.
function createHelper() {
  const workers = [], waiting = new Map();
  let nextCall = 1;
  const wanted = isPhoneDevice() ? 1 : Math.max(1, Math.min(settings.storageWorkers, (navigator.hardwareConcurrency || 2) - 1));
  const giveUp = () => { isAvailable = false; for (const entry of workers) entry.worker.terminate(); workers.length = 0; for (const answer of waiting.values()) answer.resolve({ failed: true, withoutHelper: true }); waiting.clear(); };
  // The worker with the least to do; a further one is started while all are busy and more are allowed.
  function pick() {
    let best = null;
    for (const entry of workers) if (!best || entry.busy < best.busy) best = entry;
    if ((!best || best.busy > 0) && workers.length < wanted) {
      const entry = { worker: new Worker(new URL("storageworker.js?v=427c06294e", import.meta.url), { type: "module" }), busy: 0 };
      entry.worker.onmessage = (event) => { const answer = waiting.get(event.data.call); waiting.delete(event.data.call); if (answer) { answer.entry.busy--; answer.resolve(event.data); endIdleSoon(); } };
      entry.worker.onerror = giveUp;
      workers.push(entry); best = entry;
    }
    return best;
  }
  // On a phone one worker does everything, and packing a result takes it many seconds. What the visitor waits for goes first: a worker that
  // only packs single results is ended, they are told so (putOff) and are packed afterwards, and a new worker takes its place.
  function makeWay() {
    if (workers.length < wanted || workers.some((entry) => !entry.busy)) return;
    const packing = (entry) => [...waiting.values()].filter((answer) => answer.entry === entry);
    const entry = workers.find((one) => packing(one).every((answer) => answer.canWait));
    if (!entry) return;
    entry.worker.terminate(); workers.splice(workers.indexOf(entry), 1);
    for (const [call, answer] of [...waiting]) if (answer.entry === entry) { waiting.delete(call); answer.resolve({ failed: true, putOff: true }); }
  }
  // A worker with nothing to do is ended after a while, and with it what its packing left behind (some 90 MB for Germany,
  // more with other countries); the next task starts a new one.
  let idleTimer = null;
  const endIdleSoon = () => { clearTimeout(idleTimer); idleTimer = setTimeout(() => { for (const entry of [...workers]) if (!entry.busy) { entry.worker.terminate(); workers.splice(workers.indexOf(entry), 1); } }, settings.storageWorkerIdleMillisecondsBeforeRelease); };
  let isAvailable = true;
  try { pick(); endIdleSoon(); } catch (error) { isAvailable = false; }
  return {
    get isAvailable() { return isAvailable; },
    count: wanted,
    // Resolves to the worker's answer; { failed: true, withoutHelper: true } when there is no worker (any more).
    // What is sent is copied at once, so the caller may go on changing it.
    // handedOver: arrays that the worker gets instead of a copy; the caller must not use them any more.
    ask(message, handedOver = []) {
      if (!this.isAvailable) return Promise.resolve({ failed: true, withoutHelper: true });
      return new Promise((resolve) => {
        const call = nextCall++;
        try { if (message.type === "read") makeWay(); const entry = pick(); waiting.set(call, { resolve, entry, canWait: Boolean(message.single) && message.type === "write" }); entry.busy++; entry.worker.postMessage(Object.assign({ call, cacheName: settings.resultStorageName }, message), handedOver.map((array) => array.buffer)); }
        catch (error) { const answer = waiting.get(call); if (answer) answer.entry.busy--; waiting.delete(call); resolve({ failed: true, withoutHelper: true }); }
      });
    },
  };
}

// Opens the store for one data version and removes what belongs to any other version. Resolves to null without storage.
export async function openResultStore(version, onChange) {
  let cache = null;
  const prefix = new URL("results/" + version + "/", import.meta.url).href, indexAddress = prefix + "index", pictureAddress = prefix + "picture";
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
  const singleOptions = { tolerance: settings.keptSumToleranceMinutes, toleranceShare: settings.keptSumToleranceShare, referenceCount: settings.keptSumReferenceCount };
  // The packed size of what was written under the name, -1 when a reading went before it, or a failure. content: { parts }, { sums } or { single, tileCount } (see write, writeSums and writeSingle).
  async function pack(name, content) {
    const answer = await helper.ask(Object.assign({ type: "write", address: addressOf(name), options: content.single ? singleOptions : undefined }, content), content.sums ? [content.sums.sums] : []);
    if (answer.putOff) return -1;
    if (!answer.withoutHelper) { if (answer.failed) throw new Error("not kept"); return answer.bytes; }
    if (content.sums && !content.sums.sums.length) throw new Error("not kept");      // the worker that had them is gone
    const parts = content.sums ? [await encodeSums(content.sums, true)] : content.single ? [await encodeSingle(content.single, content.tileCount, singleOptions, true)] : content.parts;
    const packed = await throughStream(parts, new CompressionStream("deflate-raw"));
    await cache.put(addressOf(name), new Response(packed, { headers: { "content-type": "application/octet-stream" } }));
    return packed.byteLength;
  }
  async function keep(name, content, preparedFor) {
    try {
      const clearsBefore = clears, bytes = await pack(name, content);
      if (bytes < 0) return clears === clearsBefore ? "put off" : false;
      if (clears !== clearsBefore) { await remove(name); return false; }          // everything was deleted while this was being packed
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
  // Single results wait here to be packed. While the visitor's own calculations are under way they are held back, so
  // that the packing (five seconds of work each) does not slow those down; only when many wait is one packed at a time.
  // Until it is packed, a result is read back from here (held), so that it counts as kept from the start.
  const singlesWaiting = [], held = new Map();
  let singlesHeldBack = false, singlesBeingPacked = 0, clears = 0;
  // One worker stays free of single results where there are several, so that the sums of a list, which a reload needs first, do not wait behind them.
  const singlesSideBySide = Math.max(1, helper.count - 1);
  function packSingles() {
    while (singlesWaiting.length && singlesBeingPacked < (singlesHeldBack ? (singlesWaiting.length > settings.singleResultsWaitingAtMost ? 1 : 0) : singlesSideBySide)) {
      const next = singlesWaiting.shift();
      singlesBeingPacked++;
      keep(next.name, { single: next.minutes, tileCount: next.minutes.length / 24 }).then((kept) => {
        singlesBeingPacked--;
        if (kept === "put off") singlesWaiting.unshift(next); else { if (held.get(next.name) === next.minutes) held.delete(next.name); next.resolve(kept); }
        packSingles();
      });
    }
  }
  const remove = async (name) => { items.delete(name); writeIndexSoon(); try { await cache.delete(addressOf(name)); } catch (error) { /* gone anyway */ } };
  const store = {
    has: (name) => items.has(name) || held.has(name),
    usage() { let bytes = 0; for (const item of items.values()) bytes += item.bytes; return { count: items.size, bytes }; },
    // Resolves to the unpacked bytes, or to null when the file is missing or damaged (it is then forgotten).
    // asSingle: the file holds one place's result (writeSingle); what comes back is then its minutes.
    async read(name, byVisitor, asSingle) {
      if (asSingle && held.has(name)) return held.get(name).buffer;
      if (!items.has(name)) return null;
      try {
        let unpacked = null;
        const answer = await helper.ask({ type: "read", address: addressOf(name), single: Boolean(asSingle) });
        if (!answer.withoutHelper) { if (answer.failed || !answer.buffer) throw new Error("gone"); unpacked = answer.buffer; }
        else {
          const kept = await cache.match(addressOf(name));
          if (!kept) throw new Error("gone");
          unpacked = await throughStream([await kept.blob()], new DecompressionStream("deflate-raw"));
          if (asSingle) { const minutes = await decodeSingle(unpacked, true); if (!minutes) throw new Error("damaged"); unpacked = minutes.buffer; }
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
    // first. The means in whole minutes are taken from the sums when this is called (half their size, and handed
    // over instead of copied), so the caller may change or reuse the sums at once.
    writeSums(name, sums, preparedFor) {
      const means = new Int16Array(sums.sums.length), factor = 1 / sums.weightSum;
      for (let at = 0; at < means.length; at++) means[at] = Math.round(sums.sums[at] * factor);
      return keep(name, { sums: Object.assign({}, sums, { sums: means, mayOverwrite: true }) }, preparedFor);
    },
    // One place's result (a Uint16Array of 24 minutes per tile), kept in the compact layout with the tolerance of the
    // sums. It is not copied until it is packed, which can be a while later (see singlesWaiting); the caller must not change it.
    writeSingle: (name, minutes) => new Promise((resolve) => { held.set(name, minutes); singlesWaiting.push({ name, minutes, resolve }); packSingles(); }),
    // true while the visitor's own calculations are under way: single results then wait to be packed.
    setSinglesHeldBack(isHeldBack) { singlesHeldBack = Boolean(isHeldBack); packSingles(); },
    // Whether these minutes still wait to be packed, or are being packed. A result read back from here lies in the same memory.
    holds: (minutes) => [...held.values(), ...singlesWaiting.map((single) => single.minutes)].some((other) => other.buffer === minutes.buffer),
    // How many single results are still waiting to be packed or being packed.
    singlesOpen: () => singlesWaiting.length + singlesBeingPacked,
    helperCount: helper.count,
    remove,
    // The picture last shown: one colour number per tile (Uint8Array). name says everything it depends on; readPicture
    // gives { name, numbers } or null. It is about a tenth of a megabyte and stands outside the list of results.
    async readPicture() {
      try {
        const kept = await cache.match(pictureAddress);
        return kept ? { name: kept.headers.get("x-name"), numbers: new Uint8Array(await throughStream([await kept.blob()], new DecompressionStream("deflate-raw"))) } : null;
      } catch (error) { return null; }
    },
    async keepPicture(name, numbers) {
      const clearsBefore = clears;
      try {
        const packed = await throughStream([numbers], new CompressionStream("deflate-raw"));
        if (clears !== clearsBefore) return false;
        await cache.put(pictureAddress, new Response(packed, { headers: { "x-name": name } }));
        if (clears !== clearsBefore) { await cache.delete(pictureAddress); return false; }          // everything was deleted meanwhile
        return true;
      } catch (error) { return false; }
    },
    async clear() { clears++; try { await cache.delete(pictureAddress); } catch (error) { /* gone anyway */ } held.clear(); for (const waiting of singlesWaiting.splice(0)) waiting.resolve(false); for (const name of [...items.keys()]) await remove(name); onChange(); },
  };
  return store;
}
