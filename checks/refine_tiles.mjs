// A country gets its small tiles while the page runs: web/refine.js, the sums of web/combine.js and web/calculations.js, with a
// made-up engine whose answers are known. Before the small tiles have values of their own, every tile shows what it showed;
// afterwards everything is exactly as if the page had started with the small tiles; and nothing is calculated twice.
// Usage: node checks/refine_tiles.mjs
import assert from "node:assert/strict";
import { createAccumulator, hourShares } from "../web/combine.js";
import { asLargeTiles, minutesOfSmall, smallTilesOf, spreadPartial, spreadValues } from "../web/refine.js";
import { createCalculations } from "../web/calculations.js";
import { settings } from "../web/settings.js";

// Tiles: numbers name them, 10 x the large tile + the child. Large tiles 3, 4 and 9 of 12 get seven small ones.
const before = Array.from({ length: 12 }, (nothing, tile) => tile * 10), isSplit = new Set([3, 4, 9]);
const after = before.flatMap((name, tile) => (isSplit.has(tile) ? [0, 1, 2, 3, 4, 5, 6].map((child) => name + child) : [name]));
const newStart = new Int32Array(13); { let next = 0; for (let tile = 0; tile < 12; tile++) { newStart[tile] = next; next += isSplit.has(tile) ? 7 : 1; } newStart[12] = next; }
const small = smallTilesOf(newStart), none = settings.noConnectionMinutes;
assert.deepEqual([...small], after.flatMap((name, tile) => (isSplit.has(Math.floor(name / 10)) ? [tile] : [])));
// The minutes from a place to a tile; some hours without a connection, and one tile with none at all for one place.
const minutesTo = (place, name, hour) => ((place * 7 + name * 3 + hour) % 11 === 0 || (place === 2 && name === 41) ? none : 10 + (place * 31 + name * 17 + hour * 5) % 200);
const resultOf = (place, names) => Uint16Array.from(names.flatMap((name) => Array.from({ length: 24 }, (nothing, hour) => minutesTo(place, name, hour))));
const same = (one, other, text) => assert.deepEqual(Array.from(one), Array.from(other), text);

// The parts of a result
const spread = spreadValues(resultOf(1, before), 24, newStart);
after.forEach((name, tile) => same(spread.subarray(tile * 24, tile * 24 + 24), resultOf(1, [Math.floor(name / 10) * 10])));
same(minutesOfSmall(resultOf(1, after), small), resultOf(1, [...small].map((tile) => after[tile])));
same(asLargeTiles(resultOf(1, after), small), spread, "the first of seven stands for the large tile");
const ahead = spreadPartial({ tiles: Int32Array.of(4, 5), minutes: resultOf(1, [40, 50]), standsFor: null }, newStart);
same(ahead.tiles, [10, 11, 12, 13, 14, 15, 16, 17]); same(ahead.minutes.subarray(6 * 24, 8 * 24), resultOf(1, [40, 50]));
const preview = spreadPartial({ tiles: Int32Array.of(0, 4), minutes: resultOf(1, [0, 40]), standsFor: { groupEnds: Int32Array.of(4, 12) } }, newStart);
same(preview.tiles, [0, 10]); same(preview.standsFor.groupEnds, [10, 30]);

// The sums of three places
const shares = hourShares([{ hours: [3, 7, 8, 20], weight: 1 }], -1), places = [[1, 1], [2, 3], [3, 0.5]];
const sumsOf = (names) => { const sums = createAccumulator(names.length); for (const [place, weight] of places) sums.setWeight("p" + place, resultOf(place, names), weight, { tile: place }); return sums; };
const inUse = sumsOf(before), valuesBefore = inUse.values(shares), changed = inUse.withTiles(newStart, (key) => key + "|small", (job) => ({ tile: newStart[job.tile] })), whole = sumsOf(after);
same(changed.values(shares), after.map((name) => valuesBefore[Math.floor(name / 10)]), "the picture stays");
assert.equal(changed.weightOf("p2|small"), 3); assert.equal(changed.jobOf("p3|small").tile, newStart[3]);
const alone = createAccumulator(small.length);
for (const [place, weight] of [...places].reverse()) alone.setWeight("p" + place + "|small", minutesOfSmall(resultOf(place, after), small), weight, {});
changed.takeTiles(small, alone);
same(changed.values(shares), whole.values(shares), "as if begun with the small tiles");
assert.ok(Number.isNaN(whole.values(shares)[after.indexOf(41)]), "the test has a small tile without a connection");
changed.setWeight("p2|small", resultOf(2, after), 0); whole.setWeight("p2", resultOf(2, after), 0);
changed.values(shares).forEach((value, tile) => assert.ok(Object.is(value, whole.values(shares)[tile]) || Math.abs(value - whole.values(shares)[tile]) < 1e-3));

// The calculations, with a made-up engine
const asked = [];
globalThis.Worker = class {
  constructor() { this.names = null; this.queue = []; }
  terminate() { this.isGone = true; }
  postMessage(message) { this.queue.push(structuredClone(message)); if (this.queue.length === 1) setTimeout(() => this.next(), 5); }
  next() {
    const message = this.queue[0], answer = (data) => { if (!this.isGone) this.onmessage({ data }); };
    if (message.type === "start") { this.names = message.tiles.names; answer({ type: "ready", loadSeconds: 0, memoryBytes: 1 }); }
    if (message.type === "tiles") this.names = message.tiles.names;
    if (message.type === "calculate") {
      const names = message.onlyTiles ? Array.from(message.onlyTiles, (tile) => this.names[tile]) : this.names;
      asked.push((message.onlyTiles ? "small " : "whole ") + message.tile);
      answer({ type: "result", identifier: message.identifier, minutes: resultOf(this.names[message.tile] / 10, names), searchSeconds: 0, tilesSeconds: 0, memoryBytes: 1 });
    }
    this.queue.shift(); if (this.queue.length) setTimeout(() => this.next(), 5);
  }
};
Object.defineProperty(globalThis, "navigator", { value: { hardwareConcurrency: 2, deviceMemory: 8 }, configurable: true });
const tilesOf = (names) => ({ count: names.length, high: new Uint32Array(names.length), homeCount: 3, tileSet: "mixed", names, accessOffsets: new Uint32Array(names.length + 1), accessStations: new Int32Array(0), accessSeconds: new Uint16Array(0), latitudeE7: new Int32Array(names.length), longitudeE7: new Int32Array(names.length) });
const kept = new Map(), store = { has: (key) => kept.has(key), writeSingle: (key, minutes) => kept.set(key, minutes.slice()), read: async (key) => kept.get(key).slice().buffer, remove: async (key) => kept.delete(key), setSinglesHeldBack() {} };
const day = { file: { file: "" }, tables: { yesterday: "weekday", today: "weekday", tomorrow: "weekday" } }, manifest = { days: { weekday: day }, tiles: { count: 34 }, engine: { file: "" }, stations: { file: { file: "" } }, footpaths: { file: { file: "" } } };
// the page's tiles go to the worker without their names: they are added here
const withNames = (calculations) => calculations;
const post = Worker.prototype.postMessage; let namesNow = before;
Worker.prototype.postMessage = function (message) { if (message.tiles) message = Object.assign({}, message, { tiles: Object.assign({}, message.tiles, { names: namesNow }) }); return post.call(this, message); };
const calculations = withNames(createCalculations(manifest, tilesOf(before), store, () => {}, { resultMark: "|+coarse", mostHops: 0 }));
const jobOf = (place, tile = place) => ({ identifierText: "t" + place, tile, name: "p", weight: 1, direction: "from", kindOfDay: "weekday", ticketMode: "all" });
const wait = async (isSo) => { for (let round = 0; !isSo(); round++) { assert.ok(round < 500, "it takes too long"); await new Promise((resolve) => setTimeout(resolve, 5)); } };
calculations.want([jobOf(1)], true); await wait(() => calculations.has(jobOf(1)));
calculations.want([jobOf(1), jobOf(2)], true);
await wait(() => calculations.state.running);                                    // place 2 is being calculated for the large tiles while the country changes
namesNow = after;
const keyBefore = calculations.keyOf(jobOf(1)), renamed = calculations.changeTiles(tilesOf(after), { resultMark: "|+fine", mostHops: 0 }, newStart, () => true);
assert.equal(renamed(keyBefore), calculations.keyOf(jobOf(1))); assert.notEqual(keyBefore, calculations.keyOf(jobOf(1)), "a result says whether it has large or small tiles");
const now = (place) => jobOf(place, newStart[place]);
assert.ok(calculations.isSpread(calculations.keyOf(now(1)))); same(calculations.minutesInMemory(now(1)), spread);
await wait(() => calculations.has(now(2)));
assert.ok(calculations.isSpread(calculations.keyOf(now(2))), "begun before: it has the values of the large tiles"); same(calculations.minutesInMemory(now(2)), spreadValues(resultOf(2, before), 24, newStart));
assert.ok(![...kept.keys()].some((key) => key.endsWith("|+fine")), "nothing half done is kept");
const got = new Map();
assert.equal(await calculations.ownMinutesOfSmall(now(1), small), null);
calculations.wantFiner([now(1), now(2)], small, (job, minutes) => got.set(job.identifierText, minutes)); await wait(() => got.size === 2);
same(got.get("t1"), minutesOfSmall(resultOf(1, after), small));
same(calculations.minutesInMemory(now(1)), spread, "still as before");
calculations.takeOverFiner(small);
same(calculations.minutesInMemory(now(1)), resultOf(1, after)); same(calculations.minutesInMemory(now(2)), resultOf(2, after)); assert.ok(!calculations.isSpread(calculations.keyOf(now(1))));
same(kept.get(calculations.keyOf(now(2))), resultOf(2, after), "kept under the name with small tiles"); same(kept.get(keyBefore), resultOf(1, before));
calculations.want([now(1), now(2), now(5)], true); await wait(() => calculations.has(now(5)));
same(calculations.minutesInMemory(now(5)), resultOf(5, after)); same(await calculations.ownMinutesOfSmall(now(5), small), minutesOfSmall(resultOf(5, after), small));
assert.deepEqual(asked, ["whole 1", "whole 2", "small 1", "small 2", "whole " + newStart[5]], "nothing twice");
calculations.releaseEngine();
console.log("PASSED");
process.exit(0);
