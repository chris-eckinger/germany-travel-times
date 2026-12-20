// Writes the starter's data as plain binary files for the native program (engine/build/engine_native):
// checks/build/starter/stations/ (footpaths) and checks/build/starter/weekday/ (the streams of the service day).
// Usage: node checks/unpack_starter_data.mjs
import fs from "node:fs";
import path from "node:path";
import { projectFolder, readStarterData } from "./engine_host.mjs";

const data = readStarterData(), folder = path.join(projectFolder, "checks", "build", "starter");
const write = (subfolder, name, array) => { fs.mkdirSync(path.join(folder, subfolder), { recursive: true }); fs.writeFileSync(path.join(folder, subfolder, name + ".bin"), Buffer.from(array.buffer, array.byteOffset, array.byteLength)); };
for (const name of ["footpath_offsets", "footpath_targets", "footpath_seconds"]) write("stations", name, data.stations[name]);
for (const [name, array] of Object.entries(data.day)) write("weekday", name, array);
console.log("written to", folder);
