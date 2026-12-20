// Check that the native program and the WebAssembly engine give the same hourly values, for three places and both directions.
// Needs: sh engine/build.sh, then node checks/unpack_starter_data.mjs (once).
// Usage: node checks/native_matches_wasm.mjs
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { projectFolder, readStarterData, startEngine, TO_PLACE, FROM_PLACE } from "./engine_host.mjs";

const data = readStarterData(), folder = path.join(projectFolder, "checks", "build");
const places = ["Frankfurt Hbf", "Flensburg", "Garmisch-Partenkirchen"].map((name) => data.named[name]);
const host = await startEngine(data.stations);
const table = host.loadTable(data.day);
host.chooseDays(table, table, table);
let different = 0;
for (const [direction, word] of [[TO_PLACE, "to"], [FROM_PLACE, "from"]]) {
  const outputPath = path.join(folder, `native-hourly-${word}.bin`), weekday = path.join(folder, "starter", "weekday");
  execFileSync(path.join(projectFolder, "engine", "build", "engine_native"), [path.join(folder, "starter", "stations"), weekday, weekday, weekday, word, ...places.map(String), "--hourly-out", outputPath]);
  const native = fs.readFileSync(outputPath), bytesPerPlace = data.stations.count * 48;
  places.forEach((place, index) => {
    host.scan(direction, [[place, 0]], true);
    const hourly = host.hourly(), same = Buffer.from(hourly.buffer, hourly.byteOffset, hourly.byteLength).equals(native.subarray(index * bytesPerPlace, (index + 1) * bytesPerPlace));
    console.log(`${word} station ${place}: ${same ? "same" : "DIFFERENT"}`);
    if (!same) different++;
  });
}
if (different) { console.log("FAILED"); process.exit(1); }
console.log("PASSED: native and WebAssembly give the same hourly values for all stations");
