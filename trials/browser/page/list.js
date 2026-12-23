// Trial: six places from nothing in memory but the loaded tables. list.html?way=own&workers=3: each engine searches places of its own
// (as the page does today); way=shared&workers=3: one engine searches, the helpers share out the tiles while it searches the next place.
import { loadManifest } from "../data.js";
import { loadTiles, tileAt } from "../tiles.js";
import { once, startHelpers, withHelpers } from "./lab.js";
const results = globalThis.labResults = { lines: [], done: false }, say = (line) => results.lines.push(line);
(async () => {
  try {
    const asked = new URLSearchParams(location.search), way = asked.get("way"), number = Number(asked.get("workers")), direction = asked.get("direction") || "from", tiles = await loadTiles(await loadManifest(), () => {}, "mixed");
    const places = [[52.525, 13.369], [50.107, 8.663], [53.23, 7.45], [48.14, 11.56], [51.34, 12.38], [50.94, 6.96]].map((point) => tileAt(tiles, ...point)), plain = { count: tiles.count, latitudeE7: tiles.latitudeE7, longitudeE7: tiles.longitudeE7, accessOffsets: tiles.accessOffsets, accessStations: tiles.accessStations, accessSeconds: tiles.accessSeconds };
    const engines = []; let megabytes = 0, helpers = [];
    for (let index = 0; index < (way === "own" ? number : 1); index++) { const worker = new Worker(new URL("lab-engine.js", import.meta.url), { type: "module" }), answer = await once(worker, { type: "start", tiles: plain }); engines.push(worker); megabytes += answer.memoryMegabytes; var stationCount = answer.stationCount; }
    if (way === "shared") helpers = await startHelpers(tiles, stationCount, number, "tilestep.wasm");
    for (let run = 0; run < 3; run++) {
      const started = performance.now(), sums = new Uint32Array(places.length), finished = []; let first = 0;
      const take = (index, minutes) => { let sum = 7; for (let at = 0; at < minutes.length; at += 101) sum = Math.imul(sum ^ minutes[at], 16777619); sums[index] = sum >>> 0; finished.push(performance.now() - started); };
      if (way === "own") { const waiting = places.map((place, index) => [place, index]); await Promise.all(engines.map(async (engine) => { while (waiting.length) { const [place, index] = waiting.shift(); await once(engine, { type: "search", place, direction }); take(index, (await once(engine, { type: "tiles" })).minutes); } })); }
      else { let tilesDone = Promise.resolve(); for (const [index, place] of places.entries()) { const found = await once(engines[0], { type: "search", place, direction }); await tilesDone; tilesDone = withHelpers(helpers, tiles, found, direction).then((answer) => { take(index, answer.minutes); first = answer.megabytes; }); } await tilesDone; }
      say(`${way} x${number} ${direction}: first place ${(finished[0] / 1000).toFixed(2)} s, six places ${(finished[5] / 1000).toFixed(2)} s; memory of the modules about ${megabytes + first} MB (+ the walks once more in every engine); marks ${[...sums].join(" ")}`);
    }
  } catch (error) { say("STOPPED: " + error.message); }
  results.done = true;
})();
