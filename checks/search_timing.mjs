// Times the search (scan) and the tile step (evaluate_tiles) of a WebAssembly build of the engine under Node on the real
// data, the way web/worker.js runs a calculation. Per figure: median and range over the runs.
// Usage: node --max-old-space-size=6000 checks/search_timing.mjs [--engine FILE] [--kind weekday] [--ticket all|deutschlandticket] [--runs 5] [--sample-stride N] [--every-second] [--places N]
//   --sample-stride: 2, 3, 4, 6 or 12: the tile step uses only every N-th sampling moment of each hour (an approximation; engine/engine.c).
import path from "node:path";
import { projectFolder } from "./engine_host.mjs";
import { prepare } from "./real_data.mjs";
import { readTiles, tileNearest, reserveRoom, calculate } from "./tiles_host.mjs";

export const PLACES = [["Berlin Alexanderplatz", 52.5219, 13.4132], ["Oberursel Bahnhof", 50.1990, 8.5871], ["Dobbertin (village)", 53.6230, 12.0760],
  ["Borkum (island)", 53.5880, 6.6700], ["Garmisch-Partenkirchen", 47.4917, 11.0955], ["Leipzig Hbf", 51.3455, 12.3821]];
const argument = (name, fallback) => { const at = process.argv.indexOf("--" + name); return at >= 0 ? process.argv[at + 1] : fallback; };
const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(projectFolder, "checks/search_timing.mjs");
if (isMain) {
  const engineFile = argument("engine", undefined), kind = argument("kind", "weekday"), ticketMode = argument("ticket", "all"), runs = Number(argument("runs", 5)), options = argument("sample-stride", null);
  const tiles = readTiles(), started = performance.now();
  const { host, description } = await prepare(kind, ticketMode, engineFile && path.resolve(engineFile));
  const loadSeconds = (performance.now() - started) / 1000, engine = host.engine, room = reserveRoom(engine, tiles);
  if (process.argv.includes("--every-second")) { engine.set_hourly_mean_of_every_second(1); console.log("tile step: mean over every second of the hour"); }
  if (options !== null) { if (!engine.set_sample_stride) throw new Error("this build has no set_sample_stride"); engine.set_sample_stride(Number(options)); }
  console.log(`${description}; engine ${engineFile || "engine/engine.wasm"}${options !== null ? ", sample stride " + options : ""}; read and loaded in ${loadSeconds.toFixed(1)} s (includes reading the files)`);
  const summary = (values) => { const sorted = [...values].sort((a, b) => a - b); return `${sorted[Math.floor(sorted.length / 2)].toFixed(2)} (${sorted[0].toFixed(2)}-${sorted[sorted.length - 1].toFixed(2)})`; };
  const all = { search: [], evaluate: [] };
  for (const [name, latitude, longitude] of PLACES.slice(0, Number(argument("places", PLACES.length)))) for (const direction of ["to", "from"]) {
    const placeTile = tileNearest(tiles, latitude, longitude), search = [], evaluate = [], whole = [];
    for (let run = 0; run < runs; run++) { const result = calculate(engine, room, tiles, placeTile, direction); search.push(result.searchSeconds); evaluate.push(result.evaluateSeconds); whole.push(result.tilesSeconds); }
    all.search.push(...search); all.evaluate.push(...evaluate);
    console.log(`  ${direction.padEnd(4)} ${name.padEnd(24)} search ${summary(search)} s, evaluate_tiles ${summary(evaluate)} s, tile step as on the site ${summary(whole)} s, ${engine.profile_pairs()} profile pairs`);
  }
  console.log(`all ${all.search.length} runs: search median ${summary(all.search)} s, evaluate_tiles median ${summary(all.evaluate)} s; engine memory ${(engine.memory_bytes() / 1048576).toFixed(0)} MB`);
}
