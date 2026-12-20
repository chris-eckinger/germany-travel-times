// Check of the three-day loading on the national timetable: the weekday is loaded three times as three separate tables,
// each cut to what its day needs (yesterday from 24:00 on, today before 48:00, tomorrow before 24:00), as Friday, Saturday
// and Sunday will need it. The results must equal those of one shared table. Also reports the engine memory of this case.
// Usage: node checks/three_tables.mjs
import { readStarterData, startEngine, DAY_SECONDS, TO_PLACE, FROM_PLACE } from "./engine_host.mjs";

const data = readStarterData(), place = data.named["Frankfurt Hbf"];
const shared = await startEngine(data.stations);
const sharedTable = shared.loadTable(data.day);
shared.chooseDays(sharedTable, sharedTable, sharedTable);
const separate = await startEngine(data.stations);
const tables = [separate.loadTable(data.day, DAY_SECONDS), separate.loadTable(data.day, 0, 2 * DAY_SECONDS), separate.loadTable(data.day, 0, DAY_SECONDS)];
separate.chooseDays(...tables);
let different = 0;
for (const [direction, word] of [[TO_PLACE, "to"], [FROM_PLACE, "from"]]) {
  shared.scan(direction, [[place, 0]], true); separate.scan(direction, [[place, 0]], true);
  const first = shared.hourly(), second = separate.hourly();
  const same = first.every((value, index) => value === second[index]);
  console.log(`${word} Frankfurt Hbf: ${same ? "same" : "DIFFERENT"}; engine memory ${shared.memoryMegabytes().toFixed(0)} MB with one shared table, ${separate.memoryMegabytes().toFixed(0)} MB with three separate tables`);
  if (!same) different++;
}
if (different) { console.log("FAILED"); process.exit(1); }
console.log("PASSED: three separate tables give the same hourly values as one shared table");
