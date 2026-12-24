// Finished searches kept in this browser between visits, so that coming back to a place needs no new search. Nothing here leaves the device.
// A search is kept as the pieces the page has in memory (one packed piece per region), all in one entry of the browser's Cache storage.
//     const store = openKeptSearches({ version, megabytes });
//     await store.find(name)                  { pieces, about }, or null
//                                             the pieces come back as Blobs, not yet read: sending one to a worker costs nothing, and the worker reads
//                                             it without the page's thread, which is busy with the map just then
//     await store.find(name, true)            the same, but everything is read in one go and the pieces are Uint8Arrays: for small entries. WebKit takes
//                                             0.2 s and more for every single Blob it reads, also for the head
//     await store.keep(name, pieces, about, near)   true when it is kept; pieces: Uint8Arrays or Blobs; about: a small object that comes back with them
//                                             near (numbers of pieces, optional): those the view needs. When room is short, searches shown longest ago first lose
//                                             all their other pieces, and only then go as a whole; find() gives null for a piece that went
//     store.noteNear(name, near)              the same for a search already kept: the view it was last used with
//     store.setInUse(names)                   searches the page shows now: they are never thrown out for another one
//     await store.clear()                     true when nothing is left
//     await store.usage()                     { count, bytes, lists: how many of them are lists (keptlists.js) }
//     await store.cleaned                     what other versions had left is gone; nothing has to wait for it
// Every call answers, also without storage: then nothing is found and nothing kept, and the page calculates as on a first visit.
// Several tabs may use the store at once: nothing is remembered here about its content, every call looks at the storage itself, and
// writing and clearing take turns across tabs.

import { sendThrough } from "./data.js";
const STORAGE_NAME = "travel-times-trial-kept-searches", FORMAT = 1, MARK = 0x5453454B, HEAD_BYTES = 16;
const SHARE_OF_FREE_ROOM = 0.5;                    // never more than this part of what the browser would still give this site

// One entry: mark, format, number of pieces, length of the text; the length of each piece (0xFFFFFFFF: none); the text (about, as JSON); the pieces.
const NONE = 0xFFFFFFFF;
export const sizeOf = (piece) => (piece instanceof Blob ? piece.size : piece.byteLength);
export function joinPieces(pieces, about) {
  const text = new TextEncoder().encode(JSON.stringify(about ?? null)), lengths = Uint32Array.from({ length: pieces.length }, (nothing, number) => (pieces[number] ? sizeOf(pieces[number]) : NONE));
  return new Blob([new Uint32Array([MARK, FORMAT, pieces.length, text.length]), lengths, text, ...Array.from(pieces).filter(Boolean)]);
}
// entry: a Blob, of which only the head is read and the pieces stay where they are, as parts of it; or an ArrayBuffer: the pieces are Uint8Arrays then. null when the entry is not whole.
export async function splitPieces(entry) {
  const entryBytes = entry instanceof ArrayBuffer ? entry.byteLength : entry.size, cut = (from, to) => (entry instanceof ArrayBuffer ? new Uint8Array(entry.slice(from, to)) : entry.slice(from, to));
  if (entryBytes < HEAD_BYTES) return null;
  const [mark, format, count, textBytes] = new Uint32Array(await bytesOf(entry.slice(0, HEAD_BYTES))), textAt = HEAD_BYTES + 4 * count;
  let at = textAt + textBytes;
  if (mark !== MARK || format !== FORMAT || at > entryBytes) return null;
  const head = await bytesOf(entry.slice(HEAD_BYTES, at)), lengths = new Uint32Array(head, 0, count);
  if (lengths.reduce((sum, length) => sum + (length === NONE ? 0 : length), at) !== entryBytes) return null;
  const pieces = Array.from(lengths, (length) => (length === NONE ? null : cut(at, at += length)));
  try { return { pieces, about: JSON.parse(new TextDecoder().decode(new Uint8Array(head, 4 * count))) }; } catch (error) { return null; }
}

// Reading from the storage can fail for a moment while the machine is busy (WebKit: "The I/O read operation failed"): tried three times.
async function patiently(read) {
  for (let attempt = 1; ; attempt++) try { return await read(); } catch (error) { if (attempt === 3) throw error; await new Promise((resolve) => setTimeout(resolve, 100 * attempt)); }
}
const bytesOf = (source) => (source instanceof ArrayBuffer ? source : patiently(() => source.arrayBuffer()));
// Unpacks a deflated piece, a Blob or bytes, to an ArrayBuffer.
export async function inflate(packed) {
  const bytes = packed instanceof Blob ? await bytesOf(packed) : packed;
  return new Response(sendThrough(new DecompressionStream("deflate-raw"), bytes)).arrayBuffer();
}

// version: a text that changes with everything a search depends on: timetables, walks, rules, the form of the pieces. What was kept
// under another version is removed. replaces: names of older storages of this site that are not used any more; they are removed too.
// isPassing: a visit in which something it depends on could not be loaded. Nothing is found or kept then, and what is there stays for the next visit; clear() works.
export function openKeptSearches({ version, megabytes, replaces = [], isPassing = false }) {
  const base = new URL("kept-searches/", new URL(import.meta.url)).href, prefix = base + encodeURIComponent(version) + "/", dataOf = (name) => prefix + "search/" + encodeURIComponent(name), noteOf = (name) => prefix + "note/" + encodeURIComponent(name);
  let inUse = new Set();
  const softly = async (work, otherwise) => { try { return await work(); } catch (error) { return otherwise; } };
  const inTurn = (work) => (navigator.locks ? navigator.locks.request(STORAGE_NAME, work) : work());
  const open = () => caches.open(STORAGE_NAME);
  const readNote = async (cache, name) => { const kept = await cache.match(noteOf(name)); return kept ? softly(() => kept.json(), null) : null; };
  // near: the pieces to stay when room is short; isShed: the others are gone already.
  const writeNote = (cache, name, note) => cache.put(noteOf(name), new Response(JSON.stringify(note)));
  // Takes the pieces out of an entry that its last view did not need. Resolves to the bytes that are left, or 0 when it cannot be done.
  const shed = (cache, name, note) => softly(async () => {
    const data = await cache.match(dataOf(name)), found = data && await splitPieces(await data.blob()), near = new Set(note.near); if (!found || (found.about && found.about.isPart) || !found.pieces.some((piece, number) => piece && !near.has(number))) return 0;
    const entry = joinPieces(found.pieces.map((piece, number) => (near.has(number) ? piece : null)), found.about);
    await cache.put(dataOf(name), new Response(entry, { headers: { "content-type": "application/octet-stream" } })); await writeNote(cache, name, { ...note, bytes: entry.size, isShed: true }); return entry.size;
  }, 0);
  // name -> { bytes, usedAt }; a search whose note is missing is measured and counts as the oldest.
  async function list(cache) {
    const addresses = (await cache.keys()).map((request) => request.url), found = new Map();
    for (const address of addresses) {
      if (!address.startsWith(prefix + "search/")) continue;
      const name = decodeURIComponent(address.slice(prefix.length + 7)), note = await readNote(cache, name);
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

  const cleaned = isPassing ? Promise.resolve() : softly(() => inTurn(async () => {
    for (const old of replaces) await caches.delete(old);
    if (!(await caches.has(STORAGE_NAME))) return;
    const cache = await open();
    for (const request of await cache.keys()) if (!request.url.startsWith(prefix)) await cache.delete(request);
  }));

  return {
    cleaned,
    setInUse(names) { inUse = new Set(names); },
    find: (name, atOnce = false) => softly(async () => {
      if (isPassing || !(await caches.has(STORAGE_NAME))) return null;
      const cache = await open(), kept = await cache.match(dataOf(name));
      if (!kept) return null;
      let first = kept;
      const entry = atOnce ? await patiently(async () => { const from = first || await cache.match(dataOf(name)); first = null; return from.arrayBuffer(); }) : await kept.blob(), found = await splitPieces(entry), bytes = atOnce ? entry.byteLength : entry.size;
      if (!found) { await softly(() => inTurn(() => remove(cache, name))); return null; }
      // Noted without waiting; not when it was cleared or thrown out meanwhile.
      softly(() => inTurn(async () => { const now = await open(); if (await now.match(dataOf(name))) await writeNote(now, name, { ...await readNote(now, name), bytes, usedAt: Date.now() }); }));
      return found;
    }, null),
    noteNear: (name, near) => (isPassing ? Promise.resolve() : softly(() => inTurn(async () => { if (!(await caches.has(STORAGE_NAME))) return; const cache = await open(), note = await readNote(cache, name); if (note && !note.isShed) await writeNote(cache, name, { ...note, near }); }))),
    keep: (name, pieces, about, near) => { if (isPassing) return Promise.resolve(false); const entry = joinPieces(pieces, about); return softly(() => inTurn(async () => {
      const cache = await open(), held = await list(cache);
      held.delete(name);
      let bytes = [...held.values()].reduce((sum, one) => sum + one.bytes, 0);
      const oldest = [...held].filter(([other]) => !inUse.has(other)).sort((one, other) => one[1].usedAt - other[1].usedAt), ceiling = await ceilingWith(bytes);
      // Nothing is thrown out for a search that would not fit even then.
      if (bytes - oldest.reduce((sum, [, one]) => sum + one.bytes, 0) + entry.size > ceiling) return false;
      const removeOldest = async () => { const [other, one] = oldest.shift(); await remove(cache, other); bytes -= one.bytes; };
      for (const [other, one] of oldest) if (bytes + entry.size > ceiling && one.near && !one.isShed) { const left = await shed(cache, other, one); if (left) { bytes -= one.bytes - left; one.bytes = left; } }
      while (bytes + entry.size > ceiling) await removeOldest();
      for (;;) {
        try { await cache.put(dataOf(name), new Response(entry, { headers: { "content-type": "application/octet-stream" } })); await writeNote(cache, name, { bytes: entry.size, usedAt: Date.now(), ...(near ? { near } : {}) }); return true; }
        catch (error) { if (!oldest.length) { await softly(() => remove(cache, name)); return false; } await removeOldest(); }       // the browser has less room than it said
      }
    }), false); },
    clear: () => softly(() => inTurn(async () => { await caches.delete(STORAGE_NAME); return !(await caches.has(STORAGE_NAME)); }), !globalThis.caches),
    usage: () => softly(async () => { if (!(await caches.has(STORAGE_NAME))) return { count: 0, lists: 0, bytes: 0 }; const held = [...await list(await open())]; return { count: held.length, lists: held.filter(([name]) => name.startsWith("list|")).length, bytes: held.reduce((sum, [, one]) => sum + one.bytes, 0) }; }, { count: 0, lists: 0, bytes: 0 }),
  };
}
