// Trial: the block step in the engine's own worker (0 helpers) and shared out between it and 1 to 4 helpers.
// blocks.html?helpers=0,1,2,3,4&places=Berlin,Frankfurt,Leer&rounds=5 ; the results stand in globalThis.labResults.
import { loadManifest } from "../data.js";
import { loadTiles, tileAt } from "../tiles.js";
import { once, differences } from "./lab.js";
const results = globalThis.labResults = { lines: [], done: false }, say = (line) => { results.lines.push(line); document.getElementById("lines").textContent = results.lines.join("\n"); };
const BLOCK = 128, middleOf = (list) => [...list].sort((a, b) => a - b)[list.length >> 1], ms = (value) => value.toFixed(0);
// Shares with equally many walks, beginning at whole blocks. The first one stays with the engine's worker.
function sharesOf(tiles, number) {
  const ends = [0], entries = tiles.accessStations.length;
  for (let index = 1; index < number; index++) { let tile = ends[index - 1]; while (tile < tiles.count && tiles.accessOffsets[tile] < entries * index / number) tile += BLOCK; ends.push(tile); }
  ends.push(tiles.count); return ends;
}
async function startHelpers(tiles, stationCount, ends, code) {
  return Promise.all(ends.slice(1, -1).map(async (first, index) => {
    const end = ends[index + 2], from = tiles.accessOffsets[first], to = tiles.accessOffsets[end], worker = new Worker(new URL("blocks-helper.js", import.meta.url));
    await once(worker, { type: "start", code: code.slice(0), offsets: tiles.accessOffsets.slice(first, end + 1).map((value) => value - from), stations: tiles.accessStations.slice(from, to), seconds: tiles.accessSeconds.slice(from, to), stationCount });
    return { worker, first, end };
  }));
}
try {
  const asked = new URLSearchParams(location.search), tiles = await loadTiles(await loadManifest(), () => {}, asked.get("tiles") || "mixed"), engine = new Worker(new URL("lab-engine.js", import.meta.url), { type: "module" });
  const { stationCount, memoryMegabytes } = await once(engine, { type: "start", blocks: true, tiles: { count: tiles.count, latitudeE7: tiles.latitudeE7, longitudeE7: tiles.longitudeE7, accessOffsets: tiles.accessOffsets, accessStations: tiles.accessStations, accessSeconds: tiles.accessSeconds } });
  say(`${tiles.count} tiles, ${tiles.accessStations.length} walks, ${stationCount} stations, engine ${memoryMegabytes} MB`);
  const code = await (await fetch(new URL("blockstep.wasm", import.meta.url))).arrayBuffer(), points = { Berlin: [52.525, 13.369], Frankfurt: [50.107, 8.663], Leer: [53.23, 7.45] }, searches = [], rounds = Number(asked.get("rounds") || 5);
  for (const name of (asked.get("places") || "Berlin,Frankfurt,Leer").split(",")) for (const direction of ["from", "to"]) searches.push({ name, direction, place: tileAt(tiles, ...points[name]) });
  const reference = [];
  for (const wanted of searches) { await once(engine, { type: "search", ...wanted }); const old = await once(engine, { type: "tiles" }); reference.push(old.minutes); say(`${wanted.name} ${wanted.direction}: old step ${ms(old.milliseconds)} ms`); }
  for (const number of (asked.get("helpers") || "0,1,2,3,4").split(",").map(Number)) {
    const ends = sharesOf(tiles, number + 1), began = performance.now(), helpers = await startHelpers(tiles, stationCount, ends, code), setUp = performance.now() - began;
    for (const [index, wanted] of searches.entries()) {
      const runs = [], handing = [], own = [], slowest = []; let wrong = 0, extra = 0;
      for (let round = 0; round < rounds; round++) {
        const found = await once(engine, { type: "search", ...wanted }), minutes = new Uint16Array(tiles.count * 24), started = performance.now(); let inside = 0; extra = 0;
        await Promise.all([once(engine, { type: "share", first: 0, end: ends[1] }).then((part) => { minutes.set(part.minutes, 0); own.push(part.milliseconds); }),
          ...helpers.map(async ({ worker, first, end }) => { const part = await once(worker, { type: "tiles", starts: found.starts, pairs: found.pairs, direct: found.direct.subarray(first, end).slice(), direction: wanted.direction }); minutes.set(part.minutes, first * 24); inside = Math.max(inside, part.milliseconds); extra += part.memoryMegabytes; })]);
        const handOver = number ? found.packMilliseconds + found.copyMilliseconds : 0;                 // without helpers nothing has to be packed
        runs.push(performance.now() - started + handOver); handing.push(handOver); slowest.push(inside);
        if (round === 0) wrong = differences(minutes, reference[index]).count;
        if (round === 0 && number === 1) say(`   ${wanted.name} ${wanted.direction}: result handed over ${(found.pairs.byteLength / 1e6).toFixed(1)} MB, straight walks ${ms(found.walkMilliseconds)} ms (not in the times)`);
      }
      say(`${number} helpers, ${wanted.name} ${wanted.direction}: ${ms(middleOf(runs))} ms (${ms(Math.min(...runs))}-${ms(Math.max(...runs))}), of it packing ${ms(middleOf(handing))}, own share ${ms(middleOf(own))}, slowest helper ${ms(middleOf(slowest))}; ${wrong} values differ; helpers' memory ${extra} MB; set up in ${ms(setUp)} ms`);
    }
    for (const { worker } of helpers) worker.terminate();
  }
} catch (error) { say("STOPPED: " + error.message); }
results.done = true;
