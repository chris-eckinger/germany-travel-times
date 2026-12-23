// How many engines the page runs side by side, for devices of every kind.    node checks/engine_limit.mjs
import { readFileSync } from "node:fs";
import { engineLimitOf } from "../web/calculations.js";
const read = (file) => JSON.parse(readFileSync(new URL("../docs/" + file, import.meta.url)));
const germany = Math.max(...Object.values(read("manifest.json").days).map((day) => day.hops)), all = Math.max(...Object.keys(read("manifest.json").days).map((kind) => read("manifest.json").days[kind].hops + Object.values(read("countries.json").countries).reduce((sum, country) => sum + country.days[kind].hops, 0)));
// The figures expected with every country hold for about 50 million rides (with Great Britain); more countries lower them.
const cases = [["phone", true, 8, 8, 1, 1], ["4 GB", false, 8, 4, 1, 1], ["no memory figure", false, 12, undefined, 2, 1], ["2 cores, 8 GB", false, 2, 8, 1, 1], ["4 cores, 8 GB", false, 4, 8, 3, 1], ["12 cores, 8 GB (or an older browser)", false, 12, 8, 3, 1],
  ["4 cores, 16 GB", false, 4, 16, 3, 2], ["8 cores, 16 GB", false, 8, 16, 4, 2], ["12 cores, 32 GB", false, 12, 32, 6, 4], ["32 cores, 32 GB", false, 32, 32, 6, 4]];
let wrong = 0;
for (const [name, isPhone, cores, gigabytes, expectedGermany, expectedAll] of cases) {
  const found = [engineLimitOf(isPhone, cores, gigabytes, germany), engineLimitOf(isPhone, cores, gigabytes, all)];
  const isRight = found[0] === expectedGermany && found[1] === expectedAll; if (!isRight) wrong++;
  console.log(`${isRight ? "ok   " : "WRONG"} ${name}: Germany alone ${found[0]}, every country ${found[1]}`);
}
console.log(wrong ? `FAILED: ${wrong}` : "PASSED"); process.exit(wrong ? 1 : 0);
