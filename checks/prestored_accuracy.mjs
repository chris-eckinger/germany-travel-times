// How far the ready-made results of the prestored lists (data/prestored/, compact layout) are from the exact sums.
// Not a check with a pass mark of its own except the last line: the owner's rule is that at least 95% of the values must
// land in the same colour step as the reference.
// Usage:  node prestore_lists.mjs --exact-folder FOLDER     (writes the exact sums next to the compact files)
//         node checks/prestored_accuracy.mjs FOLDER [PART PARTS [RESULTS]]   (PART counts from 0: "0 2" and "1 2" are the two halves;
//                                         RESULTS: the folder under data/, "prestored-mixed" for the mixed tile set)
// Compared, per file: every tile and hour, and per tile the value the page shows at the start ("Overall" with its four
// dayparts). Colour steps are those of web/settings.js.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { decodeSums } from "../web/compact.js";
import { settings } from "../web/settings.js";

const repository = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), folder = path.join(repository, "data", process.argv[5] || "prestored"), exactFolder = process.argv[2];
const part = Number(process.argv[3] || 0), parts = Number(process.argv[4] || 1);
const manifest = JSON.parse(fs.readFileSync(path.join(folder, "manifest.json")));
const borders = settings.colourRanges.flatMap((range) => [...range.borders, range.upTo]).slice(0, -1);
const stepOf = (value) => { let step = 0; while (step < borders.length && value >= borders[step]) step++; return step; };
const shares = new Float64Array(24);
for (const [hours, weight] of [[[6, 7, 8, 9], 2], [[10, 11, 12, 13, 14, 15], 1], [[16, 17, 18, 19], 2], [[20, 21, 22, 23, 0, 1, 2, 3, 4, 5], 1]]) for (const hour of hours) shares[hour] = weight / 6 / hours.length;
const files = manifest.lists.flatMap((list) => Object.entries(list.files).map(([view, file]) => ({ list: list.name, view, file: file.file, bytes: file.bytes })));
const total = { files: 0, bytes: 0, values: 0, sameStep: 0, within2: 0, error: 0, tiles: 0, sameStepShown: 0, shortTiles: 0, shortSame: 0 }, worst = { sameStep: 1, sameStepShown: 1, minutes: 0, shownMinutes: 0, bias: 0, shortSame: 1 };
for (const [index, entry] of files.entries()) {
  if (index % parts !== part) continue;
  const buffer = fs.readFileSync(path.join(exactFolder, entry.file.replace(/bin$/, "exact"))), exactSums = new Uint32Array(buffer.buffer, buffer.byteOffset, buffer.length / 4);
  const read = await decodeSums(fs.readFileSync(path.join(folder, entry.file))), tileCount = read.tileCount, weightSum = read.weightSum;
  let sameStep = 0, within2 = 0, error = 0, largest = 0, sameStepShown = 0, largestShown = 0, shortTiles = 0, shortSame = 0;
  for (let tile = 0, at = 0; tile < tileCount; tile++) {
    let exactShown = 0, readShown = 0;
    for (let hour = 0; hour < 24; hour++, at++) {
      const exact = exactSums[at] / weightSum, value = read.sums[at] / weightSum, difference = value - exact;
      error += difference; if (Math.abs(difference) <= 2) within2++; if (Math.abs(difference) > largest) largest = Math.abs(difference);
      if (stepOf(exact) === stepOf(value)) sameStep++;
      exactShown += shares[hour] * exact; readShown += shares[hour] * value;
    }
    const same = stepOf(exactShown) === stepOf(readShown);
    if (same) sameStepShown++;
    if (exactShown < 120) { shortTiles++; if (same) shortSame++; }
    largestShown = Math.max(largestShown, Math.abs(exactShown - readShown));
  }
  const values = tileCount * 24;
  console.log(`${entry.list} ${entry.view}: ${(entry.bytes / 1e6).toFixed(2)} MB; same colour step ${(100 * sameStep / values).toFixed(2)}% of tile-hours, ${(100 * sameStepShown / tileCount).toFixed(2)}% of the tiles as shown at the start` +
    `${shortTiles ? " (" + (100 * shortSame / shortTiles).toFixed(2) + "% of the " + shortTiles + " tiles under 2 h)" : ""}; within 2 min ${(100 * within2 / values).toFixed(1)}%; largest difference ${largest.toFixed(1)} min hourly, ${largestShown.toFixed(2)} min as shown; mean difference ${(error / values).toFixed(3)} min`);
  total.files++; total.bytes += entry.bytes; total.values += values; total.sameStep += sameStep; total.within2 += within2; total.error += error; total.tiles += tileCount; total.sameStepShown += sameStepShown; total.shortTiles += shortTiles; total.shortSame += shortSame;
  worst.sameStep = Math.min(worst.sameStep, sameStep / values); worst.sameStepShown = Math.min(worst.sameStepShown, sameStepShown / tileCount); worst.minutes = Math.max(worst.minutes, largest); worst.shownMinutes = Math.max(worst.shownMinutes, largestShown);
  worst.bias = Math.max(worst.bias, Math.abs(error / values)); if (shortTiles > 100) worst.shortSame = Math.min(worst.shortSame, shortSame / shortTiles);
}
console.log(`${total.files} files, ${(total.bytes / 1e6).toFixed(1)} MB. Same colour step: ${(100 * total.sameStep / total.values).toFixed(2)}% of all tile-hours (worst file ${(100 * worst.sameStep).toFixed(2)}%), ` +
  `${(100 * total.sameStepShown / total.tiles).toFixed(2)}% of the tiles as shown at the start (worst file ${(100 * worst.sameStepShown).toFixed(2)}%), ${(100 * total.shortSame / Math.max(1, total.shortTiles)).toFixed(2)}% of the ${total.shortTiles} tiles under 2 h (worst file with more than 100 such tiles ${(100 * worst.shortSame).toFixed(2)}%). ` +
  `Within 2 minutes: ${(100 * total.within2 / total.values).toFixed(1)}% of tile-hours. Largest difference ${worst.minutes.toFixed(1)} min hourly, ${worst.shownMinutes.toFixed(2)} min as shown. Mean difference ${(total.error / total.values).toFixed(3)} min (largest of a file ${worst.bias.toFixed(3)}).`);
const passed = worst.sameStep >= 0.95 && worst.sameStepShown >= 0.95;
console.log(passed ? "PASSED: in every file at least 95% of the values land in the same colour step as the exact sums" : "FAILED: a file has fewer than 95% of its values in the same colour step");
process.exit(passed ? 0 : 1);
