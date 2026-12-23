// Trial: a helper that holds a share of the tiles as blocks (engine/walks.c) and works them out from the timelines it is sent.
const HOURS = 24, STEP = 8192;
let module = null, count = 0, fixed = null, starts = 0, pairs = 0, pairRoom = 0;
const room = (bytes) => { const at = module.allocate(Math.max(1, bytes)); if (!at) throw new Error("no memory left"); return at; };
self.onmessage = async ({ data }) => {
  try {
    if (data.type === "start") {                       // offsets, stations, seconds: the share's walks
      module = (await WebAssembly.instantiate(data.code, {})).instance.exports; count = data.offsets.length - 1;
      let most = 0; for (let first = 0; first < count; first += STEP) most = Math.max(most, data.offsets[Math.min(count, first + STEP)] - data.offsets[first]);
      fixed = { offsets: room(4 * STEP + 4), stations: room(4 * most), seconds: room(4 * most), direct: room(4 * STEP), minutes: room(2 * HOURS * STEP) }; starts = room(4 * data.stationCount + 4);
      if (module.begin_helper(data.stationCount) || module.begin_walks(count, data.stations.length)) throw new Error("no memory left");
      for (let first = 0; first < count; first += STEP) {
        const tiles = Math.min(STEP, count - first), from = data.offsets[first], to = data.offsets[first + tiles];
        const offsets = new Int32Array(module.memory.buffer, fixed.offsets, tiles + 1); for (let index = 0; index <= tiles; index++) offsets[index] = data.offsets[first + index] - from;
        new Int32Array(module.memory.buffer, fixed.stations, to - from).set(data.stations.subarray(from, to)); new Int32Array(module.memory.buffer, fixed.seconds, to - from).set(data.seconds.subarray(from, to));
        if (module.add_walks(tiles, fixed.offsets, fixed.stations, fixed.seconds)) throw new Error("the walks do not fit");
      }
      self.postMessage({ type: "started" }); return;
    }
    const started = performance.now();
    if (data.pairs.length > pairRoom) { pairRoom = Math.ceil(data.pairs.length * 1.25); pairs = room(4 * pairRoom); }
    new Uint32Array(module.memory.buffer, starts, data.starts.length).set(data.starts); new Int32Array(module.memory.buffer, pairs, data.pairs.length).set(data.pairs);
    module.use_timelines(data.direction === "from" ? 1 : 0, starts, pairs);
    const minutes = new Uint16Array(count * HOURS);
    for (let first = 0; first < count; first += STEP) {
      const tiles = Math.min(STEP, count - first); new Int32Array(module.memory.buffer, fixed.direct, tiles).set(data.direct.subarray(first, first + tiles));
      if (module.evaluate_walks(tiles, 0, first, fixed.direct, fixed.minutes)) throw new Error("the tiles do not fit");
      minutes.set(new Uint16Array(module.memory.buffer, fixed.minutes, tiles * HOURS), first * HOURS);
    }
    self.postMessage({ type: "tiles", minutes, milliseconds: performance.now() - started, memoryMegabytes: module.memory.buffer.byteLength >>> 20 }, [minutes.buffer]);
  } catch (error) { self.postMessage({ type: "failed", text: String((error && error.message) || error) }); }
};
