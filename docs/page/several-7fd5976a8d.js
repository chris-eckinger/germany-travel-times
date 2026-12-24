// The time of each place for every tile. The sums of combine.js do not know the single places any more. These
// do, with one 16-bit number per tile, place and part of the day (3.2 MB each for Germany's tiles), so that another part of the
// day or another weight needs no calculation.
import { spreadValues } from "./refine-7fd5976a8d.js?v=7fd5976a8d";

const HOURS = 24, STEPS = 16, NONE = 65535;          // kept in 1/16 minutes; NONE: no connection in any hour of that part

// noConnection: the minutes that stand for an hour without a connection.
export function createPlaceTimes(noConnection) {
  const places = new Map();                          // key of the calculation -> Map: hours of a part of the day as text -> own times
  const hoursOf = (text) => text.split(",").map(Number);
  // parts: [{ text, share }]. The time of one place at one tile, or NaN when no part has a connection.
  const timeAt = (lists, parts, tile) => {
    let sum = 0, isConnected = false;
    for (let index = 0; index < parts.length; index++) { const value = lists[index][tile]; if (value === NONE) sum += parts[index].share * noConnection; else { sum += parts[index].share * value / STEPS; isConnected = true; } }
    return isConnected ? sum : NaN;
  };
  // The times of 24 values per tile for the hours of one part of the day.
  const timesOf = (minutes, text) => {
    const own = new Uint16Array(minutes.length / HOURS), hours = hoursOf(text);
    for (let tile = 0, base = 0; tile < own.length; tile++, base += HOURS) {
      let sum = 0, isConnected = false;
      for (const hour of hours) { const value = minutes[base + hour]; sum += value; if (value < noConnection) isConnected = true; }
      own[tile] = isConnected ? Math.round(sum / hours.length * STEPS) : NONE;
    }
    return own;
  };
  const listsOf = (key, parts) => parts.map((part) => places.get(key).get(part.text));
  return {
    // minutes: 24 values per tile.
    put(key, minutes, parts) {
      if (!places.has(key)) places.set(key, new Map());
      for (const { text } of parts) places.get(key).set(text, timesOf(minutes, text));
    },
    // A country got its small tiles (refine.js): each takes the time of the large one, until putTiles brings its own.
    changeTiles(newStart, keyFor) {
      const before = [...places]; places.clear();
      for (const [key, lists] of before) places.set(keyFor(key), new Map([...lists].map(([text, own]) => [text, spreadValues(own, 1, newStart)])));
    },
    // minutes: 24 values for each of these tiles.
    putTiles(key, tileNumbers, minutes) {
      for (const [text, all] of places.get(key) || []) { const own = timesOf(minutes, text); for (let index = 0; index < own.length; index++) all[tileNumbers[index]] = own[index]; }
    },
    clear() { places.clear(); },
    get count() { return places.size; },
    has: (key, parts) => places.has(key) && parts.every((part) => places.get(key).has(part.text)),
    keepOnly(keys, parts) { for (const [key, lists] of places) if (!keys.includes(key)) places.delete(key); else for (const text of [...lists.keys()]) if (!parts.some((part) => part.text === text)) lists.delete(text); },
    // For the browser's storage: the lists of one place behind each other, and back.
    toBytes: (key, parts) => listsOf(key, parts).map((own) => new Uint8Array(own.buffer)),
    fromBytes(key, bytes, parts, count) {
      if (bytes.byteLength !== parts.length * count * 2) return false;
      const all = new Uint16Array(bytes.buffer || bytes, bytes.byteOffset || 0, parts.length * count);
      places.set(key, new Map(parts.map((part, index) => [part.text, all.subarray(index * count, (index + 1) * count)])));
      return true;
    },
    // tile -> the time of this place, for many tiles in a row.
    reader(key, parts) { const lists = listsOf(key, parts); return (tile) => timeAt(lists, parts, tile); },
    at: (key, tile, parts) => timeAt(listsOf(key, parts), parts, tile),
    // Per tile the time of the place that has the longest one; NaN = one of them has no connection, as in the average. Weights do not count here.
    longest(keys, parts) {
      const all = keys.map((key) => listsOf(key, parts)), values = new Float32Array(all[0][0].length);
      for (let tile = 0; tile < values.length; tile++) { let most = 0; for (const lists of all) { const time = timeAt(lists, parts, tile); if (time !== time) { most = NaN; break; } if (time > most) most = time; } values[tile] = most; }
      return values;
    },
    // Per tile the time of the place that has the shortest one; a place without a connection does not count, NaN = none has one. Weights do not count here.
    quickest(keys, parts) {
      const all = keys.map((key) => listsOf(key, parts)), values = new Float32Array(all[0][0].length);
      for (let tile = 0; tile < values.length; tile++) { let least = Infinity; for (const lists of all) { const time = timeAt(lists, parts, tile); if (time < least) least = time; } values[tile] = least === Infinity ? NaN : least; }
      return values;
    },
    // Per tile what valueOf(times, weights, count, keys) makes of the places' times; NaN = one of them has no connection. weights: one per key.
    across(keys, weights, parts, valueOf) {
      const all = keys.map((key) => listsOf(key, parts)), count = all.length, times = new Float64Array(count), values = new Float32Array(all[0][0].length);
      for (let tile = 0; tile < values.length; tile++) {
        let place = 0;
        while (place < count) { const time = timeAt(all[place], parts, tile); if (time !== time) break; times[place++] = time; }
        values[tile] = place < count ? NaN : valueOf(times, weights, count, keys);
      }
      return values;
    },
  };
}
