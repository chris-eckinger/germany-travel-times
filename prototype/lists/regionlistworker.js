// Reads the files of regionlists.js. Holds one file at a time.
let engine = null, room = 0, floor = 0, regions = null, eastAt = 0, stationCount = 0, openToken = 0;
const take = (bytes) => { const at = engine.allocate(Math.max(16, bytes)); if (!at) throw new Error("too little memory"); return at; };
const CLASSES = ["a", "b", "c"], HOURS = 24;
const inflate = async (bytes) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate"))).arrayBuffer());
const handlers = {
  async start({ engine: code, points, regions: given }) {
    engine = (await WebAssembly.instantiate(code, {})).instance.exports; regions = given; stationCount = regions.reduce((sum, region) => sum + region.stations, 0);
    const planes = await inflate(points), numbers = new Uint16Array(2 * stationCount); if (planes.length !== 4 * stationCount) return false;
    // steps from one station to the next, the low bytes first, then the high ones
    for (let half = 0; half < 2; half++) for (let at = half * stationCount, end = at + stationCount, before = 0; at < end; at++) numbers[at] = before = before + (planes[at] | (planes[at + 2 * stationCount] << 8)) & 65535;
    eastAt = take(numbers.byteLength); new Uint16Array(engine.memory.buffer, eastAt, numbers.length).set(numbers); floor = engine.mark(); return true;
  },
  open({ token, bytes, isToPlace }) {
    openToken = 0; engine.release(floor); const at = take(bytes.length); new Uint8Array(engine.memory.buffer, at, bytes.length).set(bytes);
    if (engine.begin(at, bytes.length, isToPlace ? 1 : 0, regions.length, stationCount, eastAt, eastAt + 2 * stationCount) !== 0) return null;
    room = engine.mark(); openToken = token; return JSON.parse(new TextDecoder().decode(bytes.subarray(16, 16 + new DataView(bytes.buffer, bytes.byteOffset).getUint32(12, true))));
  },
  sums({ token, region, name, walks }) {
    if (token !== openToken) return null; engine.open_region(); let answer = null;
    for (const [number, one] of CLASSES.slice(0, CLASSES.indexOf(name) + 1).entries()) {
      const given = walks[one], ends = [], steps = []; let before = 0;
      if (given && given.areAllStations) { ends.push(stationCount); steps.push(0); } else for (const need of regions[region].needs) { steps.push(regions[need].firstStation - before); ends.push(before += regions[need].stations); }
      engine.release(room); const count = given ? given.offsets.length - 1 : 0, first = count ? given.offsets[0] : 0, entries = count ? given.offsets[count] - first : 0, markRoom = 4 * count + 1000;
      const offsets = take(4 * count + 4), stations = take(4 * entries), seconds = take(4 * entries), out = take(2 * HOURS * count), marks = take(12 * markRoom), { buffer } = engine.memory;
      const offsetRoom = new Int32Array(buffer, offsets, count + 1), stationRoom = new Int32Array(buffer, stations, entries); for (let tile = 0; tile <= count; tile++) offsetRoom[tile] = count ? given.offsets[tile] - first : 0;
      if (count) { new Int32Array(buffer, seconds, entries).set(given.seconds.subarray(first, first + entries)); for (let entry = 0; entry < entries; entry++) { const local = given.stations[first + entry]; let at = 0; while (at < ends.length && local >= ends[at]) at++; stationRoom[entry] = at < ends.length ? local + steps[at] : -1; } }
      const marked = engine.add_class(region, number, count, offsets, stations, seconds, out, marks, markRoom); if (marked < 0) return null;
      if (one !== name) continue;
      const numbers = new Uint32Array(engine.memory.buffer, marks, 3 * marked), gaps = [];
      for (let at = 0; at < marked;) { let end = at; while (end < marked && numbers[3 * end] === numbers[3 * at]) end++; const tiles = new Uint32Array(end - at), hours = new Uint32Array(end - at); for (let entry = at; entry < end; entry++) { tiles[entry - at] = numbers[3 * entry + 1]; hours[entry - at] = numbers[3 * entry + 2]; } gaps.push({ tiles, hours }); at = end; }
      answer = { sixteenths: new Uint16Array(engine.memory.buffer, out, HOURS * count).slice(), gaps };
    }
    return answer;
  },
};
let earlier = Promise.resolve();
self.onmessage = ({ data }) => { earlier = earlier.then(async () => { let answer = null; try { answer = await handlers[data.type](data); } catch (error) { console.error(error); } const transfer = answer && answer.sixteenths ? [answer.sixteenths.buffer, ...answer.gaps.flatMap((one) => [one.tiles.buffer, one.hours.buffer])] : []; postMessage({ number: data.number, answer }, transfer); }); };
