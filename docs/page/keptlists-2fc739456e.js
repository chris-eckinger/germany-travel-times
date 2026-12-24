// The sums of long lists (listmap.js) kept between visits: coming back to a list shows the tiles that were worked out before without
// searching anything. They lie in the same store as finished searches (keptsearches.js), with the same limit, version and clear().
//
// One entry per list: places with their weights, direction, day and ticket together make its name. Its pieces are the sums of one class of
// one region each, packed by a tile worker (packSums), without any loss. They are read in one go (a few MB) and unpacked when they come into view. What is
// worked out later in the same list is added to the entry once the map has been quiet for a moment.
import { sendThrough } from "./data-2fc739456e.js?v=2fc739456e";
import { inflate, sizeOf } from "./keptsearches-2fc739456e.js?v=2fc739456e";
// All of Germany with its surroundings, as a phone shows them, takes 17 MB with 49 places.
const LARGEST_ENTRY = 40e6, QUIET_MILLISECONDS = 1500, PATIENCE_MILLISECONDS = 3000;            // WebKit takes 1 to 2.5 s for the answer while the page starts
// Names that begin like this are lists; keptsearches.js counts them apart.
export const LIST_MARK = "list|";

// page: what regionmap.js lends:
//   workers, isPhone, target(): Map key -> job, searches: Map key -> { access, position, isHome }, neededChunks(), heldChunks(): all it holds, chunkAt(region, name)
//   find(name): Promise of what the store has, store(): the store or null, clears(): how often it was cleared, onNamed(): a new list has its name, look(), stop(): ends the pass that works sums out, hasSums(chunk), isDone(),
//   takeAccess(one, { access, position, isHome }), putSums(chunk, sums, [{ key, gapTiles, gapHours }]), onChange(what), checkDone()
export function createKeptLists(page) {
  let list = null, quietTimer = 0, nextRequest = 1, nextWorker = 0;
  const requests = new Map();                          // number -> resolve
  const idOf = (region, name) => region + name;
  const ask = (message, handed) => new Promise((resolve) => { requests.set(nextRequest, resolve); page.workers[nextWorker++ % page.workers.length].postMessage({ ...message, request: nextRequest++ }, handed || []); });
  const signatureOf = (jobs) => jobs.map((job) => job.key + "*" + job.weight).sort().join("\n");

  // Tells which list counts now (null: none, or a short one). Returns whether it is another one. Whether it is kept is known a moment later; look() is called then.
  function want(jobs) {
    const signature = jobs ? signatureOf(jobs) : "";
    if (jobs ? list && list.signature === signature : !list) return false;
    clearTimeout(quietTimer); const last = list; list = null; if (!jobs) return true;
    const own = list = { signature, name: "", isAnswered: false, keys: jobs.map((job) => job.key).sort(), isOpen: false, pieces: new Map(), coming: new Set(), known: null, before: null, isChanged: false, clears: page.clears() };
    // The same list but for a place or a weight: the stations of the places that go are needed to subtract them. Not with another day, direction or ticket.
    if (last && own.keys.some((key) => last.keys.includes(key))) own.before = last.known ? last : last.before;
    // A storage that takes longer than PATIENCE_MILLISECONDS must not hold the map up: working out begins. What comes later is taken all the same.
    const open = (found, isAnswer = true) => {
      if (!isAnswer && own.isOpen) return;
      const isLate = own.isOpen; own.isOpen = true; if (isAnswer) own.isAnswered = true;
      if (isLate && (list !== own || own.clears !== page.clears())) return;
      const about = found && found.about;
      if (about && about.signature === signature && about.chunks.length === found.pieces.length && found.pieces.every(Boolean)) { own.known = about.places; about.chunks.forEach(([region, name], at) => own.pieces.set(idOf(region, name), { region, name, packed: found.pieces[at] })); }
      // The pass under way would add its sums to those that come now.
      if (isLate && [...page.neededChunks()].some(([region, name]) => own.pieces.has(idOf(region, name)) && !page.hasSums(page.chunkAt(region, name) || {}))) page.stop();
      if (list === own) page.look();
      if (isLate && page.isDone()) done();
    };
    setTimeout(() => open(null, false), PATIENCE_MILLISECONDS);
    (async () => {
      const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(signature)));
      own.name = LIST_MARK + [...digest].map((byte) => byte.toString(16).padStart(2, "0")).join(""); page.onNamed();
      open(await page.find(own.name));
    })().catch(() => open(null));
    return true;
  }

  // Fetches what is kept of the view. True: something in view has to be worked out, or a chosen tile asks for the times of every place.
  function look(needsPlaces) {
    if (!list || !list.isOpen) return false;
    const own = list; let isLacking = needsPlaces;
    for (const [region, name] of page.neededChunks()) {
      const chunk = page.chunkAt(region, name), id = idOf(region, name); if (!chunk || page.hasSums(chunk)) continue;
      const piece = own.pieces.get(id); if (!piece) { isLacking = true; continue; }
      if (own.coming.has(id)) continue;
      own.coming.add(id);
      ask({ type: "unpackSums", packed: piece.packed }).then(({ sums, gaps }) => {
        own.coming.delete(id); if (list !== own) return;
        if (!sums || gaps.length !== own.keys.length) own.pieces.delete(id);                      // cannot be read any more: worked out anew
        else { const now = page.chunkAt(region, name); if (now && !page.hasSums(now)) { page.putSums(now, sums, own.keys.map((key, at) => ({ key, ...gaps[at] }))); page.onChange("values"); page.checkDone(); return; } }
        page.look();
      });
    }
    if (isLacking) takeKnown(own);
    return isLacking;
  }
  // The stations around the places, as they were kept: needed to work anything out, also to take a place out of the sums again.
  function takeKnown(own) { const { known, before } = own; own.known = own.before = null; if (before) takeKnown(before); for (const { key, ...about } of known || []) { const one = page.searches.get(key); if (one && !one.access) page.takeAccess(one, about); } }

  // Called when everything in view is there. Keeps what is new, unless the map moves again.
  function done() { clearTimeout(quietTimer); if (list && list.isAnswered && list.name) quietTimer = setTimeout(() => keep(list), QUIET_MILLISECONDS); }
  // Before the storage has answered nothing is written: a small part would take the place of a whole list.
  async function keep(own) {
    const isCurrent = () => list === own && own.clears === page.clears() && page.isDone();
    if (own.isKeeping) { done(); return; }
    own.isKeeping = true;
    try {
      // Also what was in view a moment ago and is still there: whoever zooms in at once keeps the first picture as well.
      const seen = [], needed = [...page.neededChunks()], inView = new Set(needed.map(([region, name]) => idOf(region, name)));
      for (const [region, name] of [...needed, ...page.heldChunks().filter(([region, name]) => !inView.has(idOf(region, name)))]) {
        const id = idOf(region, name); if (inView.has(id)) seen.push(id); if (own.pieces.has(id)) continue;
        const chunk = page.chunkAt(region, name); if (!isCurrent()) return; if (!chunk || !page.hasSums(chunk) || !chunk.geometry) continue;
        const { sums, places } = chunk.sums.content(), copy = sums.slice(), gaps = own.keys.map((key) => ({ tiles: places.get(key).gapTiles, hours: places.get(key).gapHours }));
        const { packed } = await ask({ type: "packSums", sums: copy, gaps }, [copy.buffer]);
        if (list !== own || own.clears !== page.clears()) return; if (!packed) continue;             // not kept, but nothing else is lost
        own.pieces.set(id, { region, name, packed }); own.isChanged = true;
      }
      if (!own.isChanged || !isCurrent()) return;
      await store(own, seen);
    } finally { own.isKeeping = false; }
  }
  // Another list, day or direction comes, or the page is hidden, before the map is complete or quiet: what is ready by then is kept all the same.
  // The copies are taken at once, while the sums still belong to this list.
  async function keepPart() {
    const own = list; if (!own || !own.isAnswered || !own.name || !page.store() || own.clears !== page.clears()) return;
    const copies = [];
    for (const [region, name] of page.heldChunks()) {
      const chunk = page.chunkAt(region, name); if (own.pieces.has(idOf(region, name)) || !chunk || !chunk.geometry || !page.hasSums(chunk)) continue;
      const { sums, places } = chunk.sums.content(); copies.push({ region, name, sums: sums.slice(), gaps: own.keys.map((key) => ({ tiles: places.get(key).gapTiles, hours: places.get(key).gapHours })) });
    }
    if (!copies.length && !own.isChanged) return;
    const places = placesOf(own); if (!places) return;
    for (const { region, name, sums, gaps } of copies) {
      const { packed } = await ask({ type: "packSums", sums, gaps }, [sums.buffer]); if (own.clears !== page.clears()) return; if (!packed) continue;
      own.pieces.set(idOf(region, name), { region, name, packed }); own.isChanged = true;
    }
    await store(own, [], places);
  }
  const placesOf = (own) => own.known || (own.keys.some((key) => !(page.searches.get(key) || {}).access) ? null : own.keys.map((key) => { const { access, position, isHome } = page.searches.get(key); return { key, access, position, isHome }; }));
  async function store(own, seen, places = placesOf(own)) {
    // What was in view last stays; what was seen longest ago goes when the entry gets too large.
    for (const id of seen.reverse()) { const piece = own.pieces.get(id); if (piece) { own.pieces.delete(id); own.pieces.set(id, piece); } }
    let bytes = 0; const chosen = []; for (const piece of [...own.pieces.values()].reverse()) { bytes += sizeOf(piece.packed); if (bytes > LARGEST_ENTRY) break; chosen.push(piece); } chosen.reverse();
    if (!places) return;
    own.isChanged = false;
    if (chosen.length) await page.store().keep(own.name, chosen.map((piece) => piece.packed), { signature: own.signature, chunks: chosen.map(({ region, name }) => [region, name]), places });
  }
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") keepPart().catch(() => {}); });
  return {
    want, look, done,
    // Before the places, the day or the direction change.
    leave(jobs) { if (list && signatureOf(jobs) !== list.signature) keepPart().catch(() => {}); },
    isWaiting: () => Boolean(list && !list.isOpen),
    isComing: (region, name) => Boolean(list && list.coming.has(idOf(region, name))),
    names: () => (list && list.name ? [list.name] : []),
    clear() { clearTimeout(quietTimer); if (list) { list.pieces.clear(); list.isChanged = false; } },
    // The workers have been replaced: nothing they were asked is answered any more.
    forgetRequests() { for (const resolve of requests.values()) resolve({ packed: null, sums: null, gaps: [] }); requests.clear(); },
    fromWorker(message) { const resolve = requests.get(message.request); requests.delete(message.request); if (resolve) resolve(message); },
  };
}

// The worker's half. A packed piece, deflated: tiles, places and gaps in all, whether the sums are whole numbers; the number of gaps of every place, their
// tiles, their hours; then the sums in four planes of bytes. Whole numbers are written as the difference to what the hour before
// and the tile before let expect, which takes about a third of the room of the sums themselves; others as they are.
const HOURS = 24;
export async function packSums({ sums, gaps }) {
  const count = sums.length, tiles = count / HOURS, total = gaps.reduce((sum, gap) => sum + gap.tiles.length, 0), head = new Uint32Array(4 + gaps.length + 2 * total), planes = new Uint8Array(4 * count);
  let isWhole = 1; for (let at = 0; at < count; at++) if (sums[at] !== Math.floor(sums[at]) || Math.abs(sums[at]) > 2 ** 28 || Object.is(sums[at], -0)) { isWhole = 0; break; }
  head.set([tiles, gaps.length, total, isWhole]); let to = 4 + gaps.length; gaps.forEach((gap, place) => { head[4 + place] = gap.tiles.length; });
  for (const gap of gaps) { head.set(gap.tiles, to); to += gap.tiles.length; } for (const gap of gaps) { head.set(gap.hours, to); to += gap.hours.length; }
  const bits = new Uint32Array(sums.buffer, sums.byteOffset, count);
  for (let at = 0; at < count; at++) {
    let value = bits[at];
    if (isWhole) { const hour = at % HOURS, expected = (hour ? sums[at - 1] : 0) + (at >= HOURS ? sums[at - HOURS] - (hour ? sums[at - HOURS - 1] : 0) : 0), step = sums[at] - expected; value = (step << 1) ^ (step >> 31); }
    planes[at] = value; planes[count + at] = value >>> 8; planes[2 * count + at] = value >>> 16; planes[3 * count + at] = value >>> 24;
  }
  return new Uint8Array(await new Response(sendThrough(new CompressionStream("deflate-raw"), head, planes)).arrayBuffer());
}
export async function unpackSums(packed) {
  const buffer = await inflate(packed), [tiles, places, total, isWhole] = new Uint32Array(buffer, 0, 4), head = 4 * (4 + places + 2 * total), count = tiles * HOURS;
  if (buffer.byteLength !== head + 4 * count) throw new Error("not whole");
  const numbers = new Uint32Array(buffer, 16, places + 2 * total), planes = new Uint8Array(buffer, head), sums = new Float32Array(count), bits = new Uint32Array(sums.buffer), gaps = [];
  for (let place = 0, at = places; place < places; place++) { const length = numbers[place]; gaps.push({ gapTiles: numbers.slice(at, at + length), gapHours: numbers.slice(at + total, at + total + length) }); at += length; }
  for (let at = 0; at < count; at++) {
    const value = planes[at] | (planes[count + at] << 8) | (planes[2 * count + at] << 16) | (planes[3 * count + at] << 24);
    if (!isWhole) { bits[at] = value; continue; }
    const hour = at % HOURS; sums[at] = ((value >>> 1) ^ -(value & 1)) + (hour ? sums[at - 1] : 0) + (at >= HOURS ? sums[at - HOURS] - (hour ? sums[at - HOURS - 1] : 0) : 0);
  }
  return { sums, gaps };
}
