// Trial: a helper that holds a share of the tiles with their walks and works them out from the timelines it is sent. No shared memory needed.
const HOURS = 24;
let module = null, count = 0, fixed = null, starts = 0, pairs = 0, pairRoom = 0;
const room = (bytes) => { const at = module.allocate(Math.max(1, bytes)); if (!at) throw new Error("no memory left"); return at; };
self.onmessage = async ({ data }) => {
  try {
    if (data.type === "start") {                       // offsets, stations, seconds: the share's walks
      module = (await WebAssembly.instantiate(data.code, {})).instance.exports; count = data.offsets.length - 1;
      fixed = { offsets: room(4 * count + 4), stations: room(4 * data.stations.length), seconds: room(2 * data.seconds.length), direct: room(4 * count), minutes: room(2 * HOURS * count) }; starts = room(4 * data.stationCount + 4);
      new Uint32Array(module.memory.buffer, fixed.offsets, count + 1).set(data.offsets); new Int32Array(module.memory.buffer, fixed.stations, data.stations.length).set(data.stations); new Uint16Array(module.memory.buffer, fixed.seconds, data.seconds.length).set(data.seconds);
      self.postMessage({ type: "started" }); return;
    }
    const started = performance.now();
    if (data.pairs.length > pairRoom) { pairRoom = Math.ceil(data.pairs.length * 1.25); pairs = room(4 * pairRoom); }      // the last block, so a larger one only follows it
    new Uint32Array(module.memory.buffer, starts, data.starts.length).set(data.starts); new Int32Array(module.memory.buffer, pairs, data.pairs.length).set(data.pairs); new Int32Array(module.memory.buffer, fixed.direct, count).set(data.direct);
    const step = 4096;                                 // in steps, so that the engine of the browser can change to its faster code
    for (let first = 0; first < count; first += step) module.evaluate_timelines(data.direction === "from" ? 0 : 1, starts, pairs, Math.min(step, count - first), fixed.offsets + 4 * first, fixed.stations, fixed.seconds, fixed.direct + 4 * first, fixed.minutes + 2 * HOURS * first);
    const minutes = new Uint16Array(module.memory.buffer, fixed.minutes, count * HOURS).slice();
    self.postMessage({ type: "tiles", minutes, milliseconds: performance.now() - started, memoryMegabytes: module.memory.buffer.byteLength >>> 20 }, [minutes.buffer]);
  } catch (error) { self.postMessage({ type: "failed", text: String((error && error.message) || error) }); }
};
