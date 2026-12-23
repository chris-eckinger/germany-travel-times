
// ---- added by prototype/assemble.py: the search alone, its profiles handed over per region ----
// In:  { type: "startSearch", ...the fields of "start" }   loads the timetable; needs no tiles
//      { type: "search", identifier, direction, stations, seconds, order, firstStations }   order: today's number of every station in the order of the regions
// Out: { type: "searched", identifier, counts, pairs, firstPairs, seconds }   pairs of the stations in that order; every list begins at an even number
let searchRoom = null;
self.onmessage = (event) => { earlier = earlier.then(async () => {
  const message = event.data;
  try {
    if (message.type === "startSearch") { await start(message); searchRoom = { stations: allocate(4 * LONGEST_ACCESS_LIST), seconds: allocate(4 * LONGEST_ACCESS_LIST) }; report({ type: "searchReady", loadSeconds, memoryBytes: engine.memory_bytes() }); }
    else if (message.type === "search") {
      const began = performance.now(), { stations, seconds, order, firstStations } = message;
      new Int32Array(engine.memory.buffer, searchRoom.stations, stations.length).set(stations); new Int32Array(engine.memory.buffer, searchRoom.seconds, seconds.length).set(seconds);
      if (engine.scan(message.direction === "from" ? FROM_PLACE : TO_PLACE, stations.length, searchRoom.stations, searchRoom.seconds, 1) < 0) throw new Error("The search failed");
      const searched = performance.now(), counts = new Uint32Array(order.length), firstPairs = new Float64Array(firstStations.length);
      let total = 0;
      for (let region = 0, station = 0; region < firstStations.length; region++) { firstPairs[region] = total; const end = region + 1 < firstStations.length ? firstStations[region + 1] : order.length; for (; station < end; station++) { const count = engine.profile_length(order[station]); counts[station] = count; total += count + (count & 1); } }
      const pairs = new Int32Array(2 * total), memory = new Int32Array(engine.memory.buffer);
      let at = 0;
      for (let station = 0; station < order.length; station++) { const count = counts[station]; if (!count) continue; const from = engine.profile_data(order[station]) >>> 2; pairs.set(memory.subarray(from, from + 2 * count), at); at += 2 * (count + (count & 1)); }
      report({ type: "searched", identifier: message.identifier, counts, pairs, firstPairs, seconds: [(searched - began) / 1000, (performance.now() - searched) / 1000] }, [counts.buffer, pairs.buffer]);
    }
  } catch (error) { report({ type: "failed", text: String(error && error.stack || error) }); }
}); };
