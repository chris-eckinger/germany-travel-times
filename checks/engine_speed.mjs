// Compares the speed of several builds of the engine on the real data, taking turns in one process, so that a busy machine
// slows all of them alike. Per place, direction and engine: the fastest of the runs, search and tile step.
// Usage: node --max-old-space-size=8000 checks/engine_speed.mjs <runs> <engine.wasm> [<engine.wasm> ...]    (add "plain:" in front of a file to leave out the change times)
import path from "node:path";
import { prepare } from "./real_data.mjs";
import { readTiles, tileNearest, reserveRoom, calculate } from "./tiles_host.mjs";
import { PLACES } from "./search_timing.mjs";

const runs = Number(process.argv[2]), engines = [], tiles = readTiles();
for (const name of process.argv.slice(3)) {
  const { host } = await prepare("weekday", "all", path.resolve(name.replace("plain:", "")), name.startsWith("plain:"));
  engines.push({ name, engine: host.engine, room: reserveRoom(host.engine, tiles), search: 0, whole: 0 });
}
for (const [name, latitude, longitude] of PLACES.slice(Number(process.env.FIRST || 0), 4)) for (const direction of (process.env.DIRECTIONS || "to,from").split(",")) {
  const tile = tileNearest(tiles, latitude, longitude), best = engines.map(() => [Infinity, Infinity]);
  for (let run = 0; run < runs; run++) engines.forEach((entry, index) => {
    const result = calculate(entry.engine, entry.room, tiles, tile, direction);
    best[index][0] = Math.min(best[index][0], result.searchSeconds); best[index][1] = Math.min(best[index][1], result.tilesSeconds);
  });
  engines.forEach((entry, index) => { entry.search += best[index][0]; entry.whole += best[index][0] + best[index][1]; });
  console.log(`${direction.padEnd(4)} ${name.padEnd(24)} ` + best.map(([search, tilesSeconds]) => `${search.toFixed(2)} + ${tilesSeconds.toFixed(2)}`).join("  |  "));
}
const first = engines[0];
for (const entry of engines) console.log(`${entry.name}: search ${(entry.search / first.search * 100 - 100).toFixed(1)}%, everything ${(entry.whole / first.whole * 100 - 100).toFixed(1)}% more than ${first.name}; ${(entry.engine.memory_bytes() / 1048576).toFixed(0)} MB`);
