// Finished searches kept in this browser between visits, so that coming back to a place needs no new search. Nothing here leaves the device.
// A search is kept as the pieces the page has in memory (one packed piece per region), all in one entry of the browser's Cache storage.
//     const store = openKeptSearches({ version, megabytes });
//     await store.find(name)                  { pieces, about }, or null
//                                             the pieces come back as Blobs, not yet read: sending one to a worker costs nothing, and the worker reads
//                                             it without the page's thread, which is busy with the map just then
//     await store.keep(name, pieces, about)   true when it is kept; pieces: Uint8Arrays or Blobs; about: a small object that comes back with them
//     store.setInUse(names)                   searches the page shows now: they are never thrown out for another one
//     await store.clear()                     true when nothing is left
//     await store.usage()                     { count, bytes, lists: how many of them are lists (keptlists.js) }
//     await store.cleaned                     what other versions had left is gone; nothing has to wait for it
// Every call answers, also without storage: then nothing is found and nothing kept, and the page calculates as on a first visit.
// Several tabs may use the store at once: nothing is remembered here about its content, every call looks at the storage itself, and
// writing and clearing take turns across tabs.

const STORAGE_NAME = "travel-times-kept-searches", FORMAT = 1, MARK = 0x5453454B, HEAD_BYTES = 16;
const SHARE_OF_FREE_ROOM = 0.5;                    // never more than this part of what the browser would still give this site

// One entry: mark, format, number of pieces, length of the text; the length of each piece (0xFFFFFFFF: none); the text (about, as JSON); the pieces.
const NONE = 0xFFFFFFFF;
export const sizeOf = (piece) => (piece instanceof Blob ? piece.size : piece.byteLength);
export function joinPieces(pieces, about) {
  const text = new TextEncoder().encode(JSON.stringify(about ?? null)), lengths = Uint32Array.from({ length: pieces.length }, (nothing, number) => (pieces[number] ? sizeOf(pieces[number]) : NONE));
  return new Blob([new Uint32Array([MARK, FORMAT, pieces.length, text.length]), lengths, text, ...Array.from(pieces).filter(Boolean)]);
}
// Reads only the head; the pieces stay where they are, as parts of the entry. null when the entry is not whole.
export async function splitPieces(entry) {
  if (entry.size < HEAD_BYTES) return null;
  const [mark, format, count, textBytes] = new Uint32Array(await entry.slice(0, HEAD_BYTES).arrayBuffer()), textAt = HEAD_BYTES + 4 * count;
  let at = textAt + textBytes;
  if (mark !== MARK || format !== FORMAT || at > entry.size) return null;
  const head = await entry.slice(HEAD_BYTES, at).arrayBuffer(), lengths = new Uint32Array(head, 0, count);
  if (lengths.reduce((sum, length) => sum + (length === NONE ? 0 : length), at) !== entry.size) return null;
  const pieces = Array.from(lengths, (length) => (length === NONE ? null : entry.slice(at, at += length)));
  try { return { pieces, about: JSON.parse(new TextDecoder().decode(new Uint8Array(head, 4 * count))) }; } catch (error) { return null; }
}

// The pieces of what find() gave, read in one go: as Uint8Arrays instead of Blobs. WebKit (Safari, every browser on an iPhone) takes about
// 0.2 s for each single piece it reads from the storage, and a search has hundreds. All pieces are in memory afterwards.
export async function readAtOnce(found) {
  if (!found || !found.pieces.some((piece) => piece instanceof Blob)) return found;
  const whole = await new Blob(found.pieces.filter(Boolean)).arrayBuffer();
  let at = 0;
  return { ...found, pieces: found.pieces.map((piece) => (piece ? new Uint8Array(whole.slice(at, at += sizeOf(piece))) : null)) };
}
// Unpacks a deflated piece, a Blob or bytes, to an ArrayBuffer. Written straight into the stream: by way of a Blob WebKit takes about ten times as long.
export async function inflate(packed) {
  const bytes = packed instanceof Blob ? new Uint8Array(await packed.arrayBuffer()) : packed, stream = new DecompressionStream("deflate-raw"), writer = stream.writable.getWriter();
  writer.write(bytes).catch(() => {}); writer.close().catch(() => {});            // a failure shows where it is read
  return new Response(stream.readable).arrayBuffer();
}

// version: a text that changes with everything a search depends on: timetables, walks, rules, the form of the pieces. What was kept
// under another version is removed. replaces: names of older storages of this site that are not used any more; they are removed too.
export function openKeptSearches({ version, megabytes, replaces = [] }) {
  const base = new URL("kept-searches/", new URL(import.meta.url)).href, prefix = base + encodeURIComponent(version) + "/", dataOf = (name) => prefix + "search/" + encodeURIComponent(name), noteOf = (name) => prefix + "note/" + encodeURIComponent(name);
  let inUse = new Set();
  const softly = async (work, otherwise) => { try { return await work(); } catch (error) { return otherwise; } };
  const inTurn = (work) => (navigator.locks ? navigator.locks.request(STORAGE_NAME, work) : work());
  const open = () => caches.open(STORAGE_NAME);
  const writeNote = (cache, name, bytes) => cache.put(noteOf(name), new Response(JSON.stringify({ bytes, usedAt: Date.now() })));
  // name -> { bytes, usedAt }; a search whose note is missing is measured and counts as the oldest.
  async function list(cache) {
    const addresses = (await cache.keys()).map((request) => request.url), found = new Map();
    for (const address of addresses) {
      if (!address.startsWith(prefix + "search/")) continue;
      const name = decodeURIComponent(address.slice(prefix.length + 7)), kept = await cache.match(noteOf(name)), note = kept && await softly(() => kept.json(), null);
      if (note && note.bytes > 0) found.set(name, note);
      else { const data = await cache.match(address); if (data) found.set(name, { bytes: (await data.blob()).size, usedAt: 0 }); }
    }
    return found;
  }
  const remove = async (cache, name) => { await cache.delete(dataOf(name)); await cache.delete(noteOf(name)); };
  async function ceilingWith(bytesHeld) {
    const estimate = navigator.storage && navigator.storage.estimate ? await softly(() => navigator.storage.estimate(), {}) : {};
    const free = estimate.quota > 0 ? Math.max(0, estimate.quota - (estimate.usage || 0)) : Infinity;
    return Math.min(megabytes * 1e6, bytesHeld + SHARE_OF_FREE_ROOM * free);
  }

  const cleaned = softly(() => inTurn(async () => {
    for (const old of replaces) await caches.delete(old);
    if (!(await caches.has(STORAGE_NAME))) return;
    const cache = await open();
    for (const request of await cache.keys()) if (!request.url.startsWith(prefix)) await cache.delete(request);
  }));

  return {
    cleaned,
    setInUse(names) { inUse = new Set(names); },
    find: (name) => softly(async () => {
      if (!(await caches.has(STORAGE_NAME))) return null;
      const cache = await open(), kept = await cache.match(dataOf(name));
      if (!kept) return null;
      const entry = await kept.blob(), found = await splitPieces(entry);
      if (!found) { await softly(() => inTurn(() => remove(cache, name))); return null; }
      // Noted without waiting; not when it was cleared or thrown out meanwhile.
      softly(() => inTurn(async () => { const now = await open(); if (await now.match(dataOf(name))) await writeNote(now, name, entry.size); }));
      return found;
    }, null),
    keep: (name, pieces, about) => { const entry = joinPieces(pieces, about); return softly(() => inTurn(async () => {
      const cache = await open(), held = await list(cache);
      held.delete(name);
      let bytes = [...held.values()].reduce((sum, one) => sum + one.bytes, 0);
      const oldest = [...held].filter(([other]) => !inUse.has(other)).sort((one, other) => one[1].usedAt - other[1].usedAt), ceiling = await ceilingWith(bytes);
      // Nothing is thrown out for a search that would not fit even then.
      if (bytes - oldest.reduce((sum, [, one]) => sum + one.bytes, 0) + entry.size > ceiling) return false;
      const removeOldest = async () => { const [other, one] = oldest.shift(); await remove(cache, other); bytes -= one.bytes; };
      while (bytes + entry.size > ceiling) await removeOldest();
      for (;;) {
        try { await cache.put(dataOf(name), new Response(entry, { headers: { "content-type": "application/octet-stream" } })); await writeNote(cache, name, entry.size); return true; }
        catch (error) { if (!oldest.length) { await softly(() => remove(cache, name)); return false; } await removeOldest(); }       // the browser has less room than it said
      }
    }), false); },
    clear: () => softly(() => inTurn(async () => { await caches.delete(STORAGE_NAME); return !(await caches.has(STORAGE_NAME)); }), !globalThis.caches),
    usage: () => softly(async () => { if (!(await caches.has(STORAGE_NAME))) return { count: 0, lists: 0, bytes: 0 }; const held = [...await list(await open())]; return { count: held.length, lists: held.filter(([name]) => name.startsWith("list|")).length, bytes: held.reduce((sum, [, one]) => sum + one.bytes, 0) }; }, { count: 0, lists: 0, bytes: 0 }),
  };
}
