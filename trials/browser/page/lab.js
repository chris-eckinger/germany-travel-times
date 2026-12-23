// Trial: compares the ways from stations to tiles on the site's own data. lab.html?helpers=1,2,3&places=... ; the results stand in globalThis.labResults.
import { loadManifest } from "../data.js";
import { loadTiles, tileAt } from "../tiles.js";
import { createGraphics } from "./lab-graphics.js";
export const once = (worker, message, transfer = []) => new Promise((resolve, reject) => { worker.onmessage = ({ data }) => (data.type === "failed" ? reject(new Error(data.text)) : resolve(data)); worker.onerror = (event) => reject(new Error(event.message || "a worker did not start")); worker.postMessage(message, transfer); });
export function differences(one, other) { let count = 0, most = 0; for (let at = 0; at < one.length; at++) if (one[at] !== other[at]) { count++; most = Math.max(most, Math.abs(one[at] - other[at])); } return { count, most }; }
export async function startHelpers(tiles, stationCount, number, name) {
  const helpers = [], entries = tiles.accessStations.length, code = await (await fetch(new URL(name, import.meta.url))).arrayBuffer();
  let first = 0;
  for (let index = 0; index < number; index++) {        // shares with equally many walks
    let end = tiles.count;
    if (index < number - 1) { const goal = entries * (index + 1) / number; let low = first, high = tiles.count; while (low < high) { const middle = (low + high) >> 1; if (tiles.accessOffsets[middle] < goal) low = middle + 1; else high = middle; } end = low; }
    const from = tiles.accessOffsets[first], to = tiles.accessOffsets[end], offsets = tiles.accessOffsets.slice(first, end + 1).map((value) => value - from), worker = new Worker(new URL("lab-helper.js", import.meta.url));
    await once(worker, { type: "start", code: code.slice(0), offsets, stations: tiles.accessStations.slice(from, to), seconds: tiles.accessSeconds.slice(from, to), stationCount });
    helpers.push({ worker, first, end }); first = end;
  }
  return helpers;
}
export async function withHelpers(helpers, tiles, found, direction) {
  const started = performance.now(), minutes = new Uint16Array(tiles.count * 24); let inside = 0, megabytes = 0;
  await Promise.all(helpers.map(async ({ worker, first, end }) => {
    const part = await once(worker, { type: "tiles", starts: found.starts, pairs: found.pairs, direct: found.direct.subarray(first, end).slice(), direction });
    minutes.set(part.minutes, first * 24); inside = Math.max(inside, part.milliseconds); megabytes += part.memoryMegabytes;
  }));
  return { minutes, milliseconds: performance.now() - started, inside, megabytes };
}
if (globalThis.document && document.getElementById("out")) (async () => {
  const out = document.getElementById("out"), results = globalThis.labResults = { lines: [], done: false }, say = (line) => { results.lines.push(line); out.textContent = results.lines.join("\n"); };
  try {
    const asked = new URLSearchParams(location.search), tiles = await loadTiles(await loadManifest(), () => {}, asked.get("tiles") || "mixed");
    let most = 0; for (let tile = 0; tile < tiles.count; tile++) most = Math.max(most, tiles.accessOffsets[tile + 1] - tiles.accessOffsets[tile]);
    say(`${tiles.count} tiles, ${tiles.accessStations.length} walks, at most ${most} per tile`);
    const engine = new Worker(new URL("lab-engine.js", import.meta.url), { type: "module" });
    const { stationCount, memoryMegabytes } = await once(engine, { type: "start", tiles: { count: tiles.count, latitudeE7: tiles.latitudeE7, longitudeE7: tiles.longitudeE7, accessOffsets: tiles.accessOffsets, accessStations: tiles.accessStations, accessSeconds: tiles.accessSeconds } });
    say(`engine ready, ${memoryMegabytes} MB`);
    const graphics = asked.get("graphics") === "no" ? { missing: "left out" } : await createGraphics(tiles, stationCount);
    say("graphics processor: " + (graphics.missing || `${graphics.description}${graphics.isFallback ? " (software)" : ""}, ${graphics.limitMegabytes} MB`));
    const groups = []; for (const name of ["tilestep.wasm", "tilestep-simd.wasm"]) for (const number of (asked.get("helpers") || "1,2,3").split(",").map(Number)) if (name === "tilestep.wasm" || asked.get("simd")) groups.push([name.replace(/^tilestep|\.wasm$/g, "") + " x" + number, await startHelpers(tiles, stationCount, number, name)]);
    const points = { Berlin: [52.525, 13.369], Frankfurt: [50.107, 8.663], Leer: [53.23, 7.45] };
    for (const name of (asked.get("places") || "Berlin,Frankfurt,Leer").split(",")) for (const direction of ["from", "to"]) {
      const found = await once(engine, { type: "search", place: tileAt(tiles, ...points[name]), direction }), ref = await once(engine, { type: "tiles" });
      say(`${name} ${direction}: search ${found.searchMilliseconds.toFixed(0)} ms, straight walks ${found.walkMilliseconds.toFixed(0)}, pack ${found.packMilliseconds.toFixed(0)}, copy ${found.copyMilliseconds.toFixed(0)}; ${found.pairsOfSearch} pairs in the engine, ${found.pairs.length / 2} packed = ${(found.pairs.byteLength / 1e6).toFixed(0)} MB; engine ${found.memoryMegabytes} MB; tiles as today ${ref.milliseconds.toFixed(0)} ms`);
      for (const [label, helpers] of groups) { const runs = []; let last; for (let run = 0; run < 3; run++) { last = await withHelpers(helpers, tiles, found, direction); runs.push(last.milliseconds.toFixed(0) + "(" + last.inside.toFixed(0) + ")"); } const wrong = differences(last.minutes, ref.minutes); say(`   helpers${label}: ${runs.join(" ")} ms, ${last.megabytes} MB, ${wrong.count} values differ${wrong.count ? ", by at most " + wrong.most : ""}`); }
      if (!graphics.missing) { const runs = []; let last; for (let run = 0; run < 2; run++) { last = await graphics.evaluate(found, direction); runs.push(last.milliseconds.toFixed(0)); } const wrong = differences(last.minutes, ref.minutes); say(`   graphics processor: ${runs.join(" ")} ms, ${wrong.count} values differ${wrong.count ? ", by at most " + wrong.most : ""}`); }
    }
  } catch (error) { say("STOPPED: " + error.message); }
  results.done = true;
})();
