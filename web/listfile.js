// Reads the site's ready-made files for the prestored lists (engine/list_file.c, run as WebAssembly): per tile and hour
// the mean over the places of a list, close to the exact one, and per place the hours without a connection, exactly.
// The file holds little more than what differs from "walk to a station + value of that station", so it can only be read
// with the walking tables it was made with. Whatever does not fit (a damaged file, other tables, no memory) gives null,
// never values: the page then calculates.
export const isListFile = (bytes) => String.fromCharCode(...new Uint8Array(bytes.buffer || bytes, bytes.byteOffset || 0, Math.min(8, bytes.byteLength))) === "GTTLIST1";
const HOURS = 24, DESCRIPTION_AT = 16, TILES_PER_PIECE = 8192, PAUSE_AFTER_MS = 12;
const pauseNow = () => new Promise((resolve) => setTimeout(resolve, 0));

// file: Uint8Array or ArrayBuffer. codec: WebAssembly.Module of engine/list_file.c.
// tiles: as tiles.js loads them, the mixed set or the coarse one (whose tiles are the first round of the file). With other
// countries on only Germany's tiles count, with the access lists they have without those countries (tiles.homeAccess).
// wholeCount: how many tiles the mixed set of Germany has.
// slow: true when the page should stay smooth meanwhile (it then pauses every few milliseconds).
// Resolves to { tileCount, weightSum, description, sixteenths: Uint16Array (the means in 1/16 minutes, 24 per tile;
// half the memory of the sums they stand for), gaps: per place { tiles, hours },
// isCoarse: only the coarse tiles were read } or to null.
export async function decodeListFile(file, codec, tiles, wholeCount, slow) {
  try {
    const bytes = file instanceof Uint8Array ? file : new Uint8Array(file), { exports: reader } = await WebAssembly.instantiate(codec, {});
    if (bytes.length < DESCRIPTION_AT) return null;
    const count = tiles.homeCount || tiles.count, homeAccess = tiles.homeAccess || new Map(), room = (length) => { const at = reader.allocate(length); if (!at) throw new Error("no memory"); return at; };
    const fileAt = room(bytes.length);
    new Uint8Array(reader.memory.buffer, fileAt, bytes.length).set(bytes);
    const descriptionLength = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(12, true);
    const { weightSum, places, ...description } = JSON.parse(new TextDecoder().decode(bytes.subarray(DESCRIPTION_AT, DESCRIPTION_AT + descriptionLength)));
    if (!(weightSum > 0) || !Array.isArray(places)) return null;
    // Round 0 of the file: the coarse tiles and the middle children of the split ones; round 1: the other children.
    const rounds = new Uint8Array(count), inRound = [0, 0];
    for (let tile = 0; tile < count; tile++) { rounds[tile] = ((tiles.high[tile] >>> 20) & 15) === 9 && ((tiles.low[tile] >>> 18) & 7) !== 0 ? 1 : 0; inRound[rounds[tile]]++; }
    const offsets = tiles.accessOffsets;
    let stationLimit = 0, mostEntries = 0;
    const seeStation = (station) => { if (station >= stationLimit) stationLimit = station + 1; };
    if (!homeAccess.size) for (let entry = 0; entry < offsets[count]; entry++) seeStation(tiles.accessStations[entry]);
    else for (let tile = 0; tile < count; tile++) { const home = homeAccess.get(tile); if (home) home.stations.forEach(seeStation); else for (let entry = offsets[tile]; entry < offsets[tile + 1]; entry++) seeStation(tiles.accessStations[entry]); }
    for (let first = 0; first < count; first += TILES_PER_PIECE) mostEntries = Math.max(mostEntries, offsets[Math.min(count, first + TILES_PER_PIECE)] - offsets[first]);
    if (reader.begin(fileAt, bytes.length, description.direction === "to" ? 1 : 0, wholeCount, count, stationLimit)) return null;
    // One piece of the tile list at a time in the reader's memory.
    const offsetsAt = room(4 * (TILES_PER_PIECE + 1)), stationsAt = room(4 * mostEntries), secondsAt = room(2 * mostEntries), latitudeAt = room(4 * TILES_PER_PIECE), longitudeAt = room(4 * TILES_PER_PIECE), roundsAt = room(TILES_PER_PIECE), valuesAt = room(2 * HOURS * TILES_PER_PIECE);
    const own = new Int32Array(TILES_PER_PIECE + 1), put = (source, from, to, at) => new source.constructor(reader.memory.buffer, at, to - from).set(source.subarray(from, to));
    function givePiece(first) {
      const last = Math.min(count, first + TILES_PER_PIECE), length = last - first;
      let changed = false;
      if (homeAccess.size) for (let tile = first; tile < last && !changed; tile++) changed = homeAccess.has(tile);
      if (!changed) {
        for (let index = 0; index <= length; index++) own[index] = offsets[first + index] - offsets[first];
        put(tiles.accessStations, offsets[first], offsets[last], stationsAt); put(tiles.accessSeconds, offsets[first], offsets[last], secondsAt);
      } else {
        const stations = new Int32Array(reader.memory.buffer, stationsAt, mostEntries), seconds = new Uint16Array(reader.memory.buffer, secondsAt, mostEntries);
        for (let index = 0, at = 0; index < length; index++) {
          const tile = first + index, home = homeAccess.get(tile) || { stations: tiles.accessStations.subarray(offsets[tile], offsets[tile + 1]), seconds: tiles.accessSeconds.subarray(offsets[tile], offsets[tile + 1]) };
          stations.set(home.stations, at); seconds.set(home.seconds, at); at += home.stations.length; own[index + 1] = at;
        }
        own[0] = 0;
      }
      put(own, 0, length + 1, offsetsAt);
      put(tiles.latitudeE7, first, last, latitudeAt); put(tiles.longitudeE7, first, last, longitudeAt); put(rounds, first, last, roundsAt);
      return [length, offsetsAt, stationsAt, secondsAt, latitudeAt, longitudeAt, roundsAt];
    }
    let sliceStarted = Date.now();
    const breathe = async () => { if (slow && Date.now() - sliceStarted > PAUSE_AFTER_MS) { await pauseNow(); sliceStarted = Date.now(); } };
    const sixteenths = new Uint16Array(count * HOURS), gapsOfRound = [[], []], mark = reader.mark();
    for (let round = 0; round < (inRound[1] ? 2 : 1); round++) {
      const tilesOfRound = new Uint32Array(inRound[round]);
      for (let tile = 0, at = 0; tile < count; tile++) if (rounds[tile] === round) tilesOfRound[at++] = tile;
      reader.begin_round(round);
      for (let first = 0; first < count; first += TILES_PER_PIECE) { reader.name_tiles(round, ...givePiece(first)); await breathe(); }
      if (reader.stations_of_round(round)) return null;
      for (let first = 0; first < count; first += TILES_PER_PIECE) {
        const [length, ...where] = givePiece(first);
        if (reader.tiles_of_round(round, first, length, ...where, valuesAt)) return null;
        const values = new Uint16Array(reader.memory.buffer, valuesAt, HOURS * length);
        for (let index = 0; index < length; index++) if (rounds[first + index] === round) for (let hour = 0, from = index * HOURS, to = (first + index) * HOURS; hour < HOURS; hour++) sixteenths[to + hour] = values[from + hour];
        await breathe();
      }
      for (let place = 0; place < places.length; place++) {
        const gapCount = reader.count_of_place() >>> 0;
        if (gapCount > inRound[round]) return null;
        const tilesAt = room(4 * gapCount + 4), hoursAt = room(4 * gapCount + 4);
        if (reader.no_connection_of_place(gapCount, inRound[round], tilesAt, hoursAt)) return null;
        gapsOfRound[round].push({ tiles: Uint32Array.from(new Uint32Array(reader.memory.buffer, tilesAt, gapCount), (number) => tilesOfRound[number]), hours: new Uint32Array(reader.memory.buffer, hoursAt, gapCount).slice() });
        reader.release(mark);
      }
      if (reader.end_round(round)) return null;
    }
    return { tileCount: count, isCoarse: count !== wholeCount, weightSum, description: { ...description, places }, sixteenths, gaps: gapsOfRound[0].map((gaps, place) => (gapsOfRound[1][place] ? merge(gaps, gapsOfRound[1][place]) : gaps)) };
  } catch (error) { return null; }
}
// The gaps of both rounds in the order of the tiles.
function merge(one, other) {
  const count = one.tiles.length + other.tiles.length, tiles = new Uint32Array(count), hours = new Uint32Array(count);
  for (let at = 0, left = 0, right = 0; at < count; at++) {
    const isLeft = right >= other.tiles.length || (left < one.tiles.length && one.tiles[left] < other.tiles[right]), from = isLeft ? one : other, index = isLeft ? left++ : right++;
    tiles[at] = from.tiles[index]; hours[at] = from.hours[index];
  }
  return { tiles, hours };
}
