// Runs one whole-day, nationwide travel-time calculation inside the browser.
// Works as a plain script on a page, inside a Web Worker (importScripts) and under Node.
(function (root) {
  "use strict";

  const ENGINE_WASM_BASE64 = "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NgIAIAZBHGpBADYCACAGQRBqQQA2AgAgBkEEakEANgIAIAZB4ABqIQYgBSAEQQhqIgRHDQALCyACRQ0AIARBDGwgA2pBBGohBgNAIAZBADYCACAGQQxqIQYgAkF/aiICDQALCwJAQQAoApSIgIAAIgZBAUgNACAGQQNsIgZBASAGQQFKGyIFQQdxIQJBACEEQQAoArCIgIAAIQMCQCAGQQhIDQAgBUH4////B3EhBUEAIQQgAyEGA0AgBkL/////8////z83AgAgBkEYakL/////8////z83AgAgBkEQakL/////8////z83AgAgBkEIakL/////8////z83AgAgBkEgaiEGIAUgBEEIaiIERw0ACwsgAkUNACADIARBAnRqIQYDQCAGQf////8DNgIAIAZBBGohBiACQX9qIgINAAsLQQAhBwJAIAFBAUgNAEEAIQdBACgCnIiAgAAiBiAAQQN0aiICKgIAIQggAkEEaioCACEJQQAoArSIgIAAIQIDQEH/////AyEEAkAgBioCACAIkyIKIAqUIAZBBGoqAgAgCZMiCiAKlJKRIgpDAAAgRF9FDQACQAJAIApDAACgP5RDq6qqP5WNIgqLQwAAAE9dRQ0AIAqoIQQMAQtBgICAgHghBAsgB0EBaiEHCyACIAQ2AgAgBkEIaiEGIAJBBGohAiABQX9qIgENAAsLQQAoAoSIgIAAIgtBAm0hBEEAKAKMiICAACEGQQAoAsCIgIAAIQxBfyENQX8hDgJAQQAoAryIgIAAIg9BACgCkIiAgAAiAk4NACAGIA9BDGxqQQhqKAIAQf//D3FBgKMFaiEOCwJAIAwgAk4NACAGIAxBDGxqQQhqKAIAQf//D3EhDQsgAkEMbCECIAtBA2whASAEQQNsIQRBfyEQAkAgD0EBSA0AIAYoAghB//8PcUGA3XpqIRALIAYgAmohESAEQQJ0IRIgAUECdCETQQAhAkEAIRQgDyEVAkADQAJAAkAgDiANSA0AIA4gEEgNACAOQQBIDQNBACgClIiAgABBAXQhFkEAKAKMiICAACIGIBVBDGxqIQACQCAVQQFqIhVBACgCkIiAgABIDQBBfyEOQYCjBSEXDAILQYCjBSEXIAYgFUEMbGpBCGooAgBB//8PcUGAowVqIQ4MAQtBACgCjIiAgAAhBgJAIA0gEEgNACAGIAxBDGxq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";
  const ARRAY_TYPES = { "<i4": Int32Array, "<u2": Uint16Array, "<u1": Uint8Array, "|u1": Uint8Array, "<f4": Float32Array };
  const now = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

  function base64ToBytes(text) {
    const binary = atob(text);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index++) bytes[index] = binary.charCodeAt(index);
    return bytes;
  }

  async function inflate(bytes) {
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate"));
    return await new Response(stream).arrayBuffer();
  }

  // Each stream arrives as base64 text of deflate-compressed numbers. The text is dropped as soon as it is decoded.
  async function unpackStreams(packageObject) {
    const arrays = {};
    for (const name of Object.keys(packageObject.streams)) {
      const stream = packageObject.streams[name];
      const buffer = await inflate(base64ToBytes(stream.deflate_base64));
      stream.deflate_base64 = null;
      const array = new ARRAY_TYPES[stream.type](buffer);
      if (array.length !== stream.count) throw new Error("Stream " + name + " has " + array.length + " values, expected " + stream.count);
      arrays[name] = array;
    }
    return arrays;
  }

  async function startEngine() {
    const result = await WebAssembly.instantiate(base64ToBytes(ENGINE_WASM_BASE64), {});
    return result.instance.exports;
  }

  // Rebuilds every hop of every trip from the packed streams and writes it into the engine's memory,
  // sorted by departure (latest first; inside one second, later hops of a trip come first).
  function buildHopTable(engine, streams) {
    const hopCount = streams.hop_arrival_station.length, tripCount = streams.trip_hops.length;
    const tripStartTime = streams.trip_start_time, tripFirstStation = streams.trip_first_station, tripHops = streams.trip_hops;
    const hopArrivalStation = streams.hop_arrival_station, hopRide = streams.hop_ride, hopDwell = streams.hop_dwell, hopFlags = streams.hop_flags;
    const SECONDS = 262144;                                   // departure seconds fit in 18 bits
    const cursor = new Int32Array(SECONDS);

    let hop = 0;                                              // pass 1: how many hops leave in each second
    for (let trip = 0; trip < tripCount; trip++) {
      let clock = tripStartTime[trip];
      for (let step = 0, steps = tripHops[trip]; step < steps; step++, hop++) {
        if (step > 0) clock += hopDwell[hop];
        cursor[clock]++;
        clock += hopRide[hop];
      }
    }
    if (hop !== hopCount) throw new Error("Timetable is inconsistent: " + hop + " hops in trips, " + hopCount + " hops in total");
    let placed = 0;                                           // turn counts into the last free position of each second
    for (let second = SECONDS - 1; second >= 0; second--) { placed += cursor[second]; cursor[second] = placed - 1; }

    const pointer = engine.allocate(12 * hopCount);
    if (!pointer) throw new Error("Not enough memory for the timetable (" + Math.round(12 * hopCount / 1e6) + " MB)");
    const words = new Uint32Array(engine.memory.buffer, pointer, 3 * hopCount);

    hop = 0;                                                  // pass 2: write each hop to its place
    for (let trip = 0; trip < tripCount; trip++) {
      let clock = tripStartTime[trip], departureStation = tripFirstStation[trip];
      const tripLow = (trip & 0xFFF) << 20, tripHigh = (trip >>> 12) << 18;
      for (let step = 0, steps = tripHops[trip]; step < steps; step++, hop++) {
        if (step > 0) clock += hopDwell[hop];
        const ride = hopRide[hop], arrivalStation = hopArrivalStation[hop];
        const base = 3 * cursor[clock]--;
        words[base] = departureStation | ((ride & 0x3FFF) << 18);
        words[base + 1] = arrivalStation | (hopFlags[hop] << 18) | tripLow;
        words[base + 2] = clock | tripHigh | ((ride >>> 14) << 26);
        clock += ride;
        departureStation = arrivalStation;
      }
    }
    return { pointer, hopCount, tripCount };
  }

  function copyIntoEngine(engine, arrays) {
    const pointers = arrays.map((array) => engine.allocate(array.byteLength));
    if (pointers.some((pointer) => !pointer)) throw new Error("Not enough memory for the station data");
    arrays.forEach((array, index) => new array.constructor(engine.memory.buffer, pointers[index], array.length).set(array));
    return pointers;
  }

  // options: fetchJson(name) -> {value, bytes}, report(kind, payload), places: [{name, station}], origins: [{name, station}], hours: [..]
  async function run(options) {
    const report = options.report || (() => {});
    const timings = {}, results = [];
    let started = now();

    report("step", "Downloading the timetable");
    const timetableFile = await options.fetchJson("timetable-weekday.json");
    const stationsFile = await options.fetchJson("stations.json");
    timings.downloadSeconds = (now() - started) / 1000;
    timings.downloadBytes = timetableFile.bytes + stationsFile.bytes;
    report("done", { step: "download", seconds: timings.downloadSeconds, megabytes: timings.downloadBytes / 1e6 });

    report("step", "Unpacking the timetable");
    started = now();
    const engine = await startEngine();
    let streams = await unpackStreams(timetableFile.value);
    const table = buildHopTable(engine, streams);
    streams = null;
    const stationStreams = await unpackStreams(stationsFile.value);
    const stationCount = stationsFile.value.stations;
    const pointers = copyIntoEngine(engine, [stationStreams.station_xy, stationStreams.footpath_offsets, stationStreams.footpath_targets, stationStreams.footpath_seconds]);
    if (engine.setup(table.pointer, table.hopCount, table.tripCount, stationCount, pointers[0], pointers[1], pointers[2], pointers[3]) !== 0)
      throw new Error("Not enough memory to start the calculation");
    timings.unpackSeconds = (now() - started) / 1000;
    report("done", { step: "unpack", seconds: timings.unpackSeconds, hops: table.hopCount, trips: table.tripCount, stations: stationCount });

    const named = stationsFile.value.named;
    for (let runIndex = 0; runIndex < options.places.length; runIndex++) {
      const place = options.places[runIndex], placeName = place.name;
      engine.set_read_ahead(place.readAhead || 0);
      report("step", "Calculating a whole day of travel times to " + placeName + (place.readAhead ? ", reading ahead" : ""));
      await new Promise((resolve) => setTimeout(resolve, 30));           // let the page show the line above first
      started = now();
      const accessStations = engine.scan(named[placeName]);
      const seconds = (now() - started) / 1000;
      if (accessStations < 0) throw new Error("Ran out of memory during the calculation");
      const hourly = new Uint16Array(engine.memory.buffer, engine.hourly(), stationCount * 24);
      const examples = options.origins.filter((origin) => origin !== placeName).map((origin) => ({ from: origin, minutes: options.hours.map((hour) => hourly[named[origin] * 24 + hour]) }));
      const result = { index: runIndex, place: placeName, readAhead: place.readAhead || 0, seconds, memoryMegabytes: engine.memory_bytes() / 1048576, profileEntries: engine.profile_pairs(), examples };
      if (options.keepHourly) result.hourly = hourly.slice();
      results.push(result);
      report("done", { step: "calculation", result });
    }
    timings.memoryMegabytes = engine.memory_bytes() / 1048576;
    return { timings, results, hops: table.hopCount, trips: table.tripCount, stations: stationCount };
  }

  root.TimetableBench = { run };
})(typeof self !== "undefined" ? self : globalThis);
