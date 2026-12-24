// The colours of the map as it stood last, kept between visits: they are painted as soon as the tiles are there, until the values
// themselves are. One entry in the store of the kept searches (keptsearches.js), so it follows that store's limit, its version and
// its clearing in every tab. Without storage nothing is found and nothing kept.
//     const picture = openKeptPicture(store)          store: what openKeptSearches() gives
//     await picture.read()                            { name, parts, colours }, or null: plain data, so that a worker can read it and send it on (on the
//                                                     page's thread every step of the storage would wait for the painting of the map)
//     pictureFrom(read)                               { name, coloursOf(region, className, count) }; coloursOf: a Uint8Array, or null when that part is
//                                                     not in the picture or has another number of tiles
//     await picture.keep(name, parts)                 true when it is kept, in place of the one before; parts: [{ region, className, colours }],
//                                                     colours: one number per tile (Uint8Array); they are copied at once and may be given up afterwards
//     await picture.isKept()                          whether the store holds one
//     picture.forget(name)                            call it before store.clear(): what is being kept now is not kept any more, nor is
//                                                     the picture of this name again during this visit
// name: a text made of everything the colours depend on besides the store's version. The page shows a picture only under its own name.
const ENTRY = "picture", FORMAT = 1;
const through = (bytes, stream) => new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer();

export function pictureFrom({ name, parts, colours }) {
  const places = new Map(); let at = 0;
  for (const [region, className, count] of parts) { places.set(region + className, [at, count]); at += count; }
  return { name, coloursOf(region, className, count) { const place = places.get(region + className); return place && place[1] === count ? colours.subarray(place[0], place[0] + count) : null; } };
}

export function openKeptPicture(store) {
  const unwanted = new Set(); let round = 0;
  async function read() {
    try {
      const found = await store.find(ENTRY), about = found && found.about;
      if (!about || about.format !== FORMAT || !found.pieces[0]) return null;
      const colours = new Uint8Array(await through(found.pieces[0], new DecompressionStream("deflate"))), { name, parts } = about;
      return parts.reduce((sum, [, , count]) => sum + count, 0) === colours.length ? { name, parts, colours } : null;
    } catch (error) { return null; }
  }
  async function keep(name, parts) {
    if (!name || !parts.length || unwanted.has(name)) return false;
    const began = ++round, all = new Uint8Array(parts.reduce((sum, { colours }) => sum + colours.length, 0)); let at = 0;
    for (const { colours } of parts) { all.set(colours, at); at += colours.length; }
    const about = { format: FORMAT, name, parts: parts.map(({ region, className, colours }) => [region, className, colours.length]) };
    try {
      const packed = new Uint8Array(await through(all, new CompressionStream("deflate")));
      return began === round && await store.keep(ENTRY, [packed], about);             // a newer picture, or a clearing, has come meanwhile
    } catch (error) { return false; }
  }
  return { read, keep, isKept: async () => Boolean(await store.find(ENTRY)), forget(name) { round++; if (name) unwanted.add(name); } };
}
