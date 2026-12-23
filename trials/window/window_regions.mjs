// The search by regions with a start and a stop time: how much quicker, and how many tiles are final?
//   node --max-old-space-size=9000 window_regions.mjs <folder of build.cpp> <dump folder> <engine.wasm> <days, e.g. 0,0,0> <ticket 0 or 1> <places file> <every n-th tile> <rounds> <cut,cut,... in hours>
// Counted are the 14 hours of leaving from 6:00 to 20:00, compared with the whole search by regions (which equals today's search: compare_large.mjs).
// A tile is "open" when leaving at the last moment (19:59:59) has no arrival by the cut. "missed": other value although not open; must be 0.
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [folder, dump, wasm, daysText, ticketText, placesFile, everyText, roundsText, cutText] = process.argv.slice(2), days = daysText.split(",").map(Number), ticket = Number(ticketText), every = Number(everyText), rounds = Number(roundsText), cuts = [0, ...cutText.split(",").map(Number)], BASE = dump + "/", NEVER = 0x3fffffff, LAST = 20 * 3600 - 1;
const { Part, inflate, link } = await import(pathToFileURL(path.resolve(process.env.PART || "part.mjs")));
const read = (file) => { const b = fs.readFileSync(file); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); }, ints = (file) => new Int32Array(read(file));
const rows = ints(BASE + "change_rows.i4"), numberInRegion = ints(folder + "/numbers.i4"), firstOfRegion = ints(folder + "/offsets.i4"), regionOf = ints(folder + "/part.i4"), regionCount = firstOfRegion.length - 1;
const tileOffsets = new Uint32Array(read(BASE + "tile_accessOffsets.Uint32Array")), tileStations = ints(BASE + "tile_accessStations.Int32Array"), tileSeconds = new Uint16Array(read(BASE + "tile_accessSeconds.Uint16Array")), latitudes = ints(BASE + "tile_latitudeE7.Int32Array"), longitudes = ints(BASE + "tile_longitudeE7.Int32Array"), tileCount = tileOffsets.length - 1;
const nearest = (latitude, longitude) => { let home = 0, least = Infinity; for (let t = 0; t < tileCount; t++) if (tileOffsets[t] < tileOffsets[t + 1]) { const d = Math.hypot(latitudes[t] / 1e7 - latitude, (longitudes[t] / 1e7 - longitude) * Math.cos(latitude * Math.PI / 180)); if (d < least) { least = d; home = t; } } return home; };
const places = fs.readFileSync(placesFile, "utf8").trim().split("\n").map((line) => { const [name, latitude, longitude] = line.trim().split(/\s+/); return { name, home: nearest(+latitude, +longitude) }; });
const module = new WebAssembly.Module(fs.readFileSync(wasm)), regions = [];
for (let r = 0; r < regionCount; r++) regions.push(new Part(module, await inflate(read(`${folder}/region-${String(r).padStart(2, "0")}.bin`)), days, ticket, rows));
const shared = new Part(module, await inflate(read(`${folder}/overlay-0${ticket}.bin`)), days, 0, rows), links = regions.map((region) => link(shared, region));
// Tiles whose stations lie in several regions are put together from the values of every region: the quickest trip at each moment, as the tile step does it, cannot be read from
// hourly means, so only tiles of one region are asked here.
const lists = regions.map(() => ({ tiles: [], offsets: [0], stations: [], seconds: [] })); let between = 0;
for (let t = 0; t < tileCount; t += every) { if (tileOffsets[t] === tileOffsets[t + 1]) continue; const r = regionOf[tileStations[tileOffsets[t]]]; let one = true; for (let e = tileOffsets[t]; e < tileOffsets[t + 1]; e++) one &&= regionOf[tileStations[e]] === r;
  if (!one) { between++; continue; } const l = lists[r]; l.tiles.push(t); for (let e = tileOffsets[t]; e < tileOffsets[t + 1]; e++) { l.stations.push(numberInRegion[tileStations[e]] - firstOfRegion[r]); l.seconds.push(tileSeconds[e]); } l.offsets.push(l.stations.length); }
const asked = lists.map((l, r) => { const p = regions[r]; return { input: [l.offsets, l.stations, l.seconds].map((x) => p.put(Int32Array.from(x))).concat(p.put(new Int32Array(l.tiles.length).fill(NEVER))), minutes: p.e.allocate(48 * l.tiles.length + 16) }; });
const total = lists.reduce((s, l) => s + l.tiles.length, 0); console.log(`days ${days}, ticket ${ticket}: ${total} tiles asked (${between} between regions left out), ${places.length} places, ${rounds} rounds, fastest counts`);
const RINGS = [100, 300, 700, Infinity], sum = {}; const BORDERS = [15, 30, 40, 50, 60, 90, 120, 180, 240, 300, 360, 480, 720, 1080, 1440], colour = (m) => { let s = 0; while (s < 15 && m > BORDERS[s]) s++; return m >= 1440 ? 15 : s; };
const WEIGHT = (hour) => (hour < 10 || hour > 15 ? 1.5 : 1);
for (const { name, home } of places) for (const direction of [0, 1]) {
  const entries = []; for (let e = tileOffsets[home]; e < tileOffsets[home + 1]; e++) entries.push(e); const homes = [...new Set(entries.map((e) => regionOf[tileStations[e]]))];
  const own = homes.map((r) => { const mine = entries.filter((e) => regionOf[tileStations[e]] === r); return [mine.map((e) => numberInRegion[tileStations[e]] - firstOfRegion[r]), mine.map((e) => tileSeconds[e])]; }); let truth = null; const best = cuts.map(() => Infinity), bestTiles = cuts.map(() => Infinity);
  for (let round = 0; round < rounds; round++) for (let turn = 0; turn < cuts.length; turn++) {
    const which = round ? (turn + round * 2) % cuts.length : turn, cut = cuts[which]; let spent = 0, tileTime = 0, pairs = 0; const key = `${direction ? "from" : "to  "} ${cut || "whole"}`, s = sum[key] ||= { search: 0, step: 0, pairs: 0, missed: 0, rings: RINGS.map(() => ({ all: 0, exact: 0, open: 0, colour: 0 })) };
    for (const p of [...regions, shared]) p.check(p.e.set_window(cut ? 6 * 3600 : -86400, cut ? cut * 3600 : 200 * 3600));
    let from = performance.now(); const given = homes.map((r, i) => { regions[r].scan(direction, ...own[i], []); const ends = links[r][direction ? 0 : 1]; return { triples: regions[r].values(direction, ends.own), targets: ends.theirs }; }); shared.scan(direction, [], [], given); spent += performance.now() - from;
    const found = [];
    regions.forEach((p, r) => { const ends = links[r][direction ? 1 : 0], i = homes.indexOf(r); from = performance.now(); p.scan(direction, ...(i < 0 ? [[], []] : own[i]), [{ triples: shared.values(direction, ends.theirs), targets: ends.own }]); spent += performance.now() - from; if (!round) pairs += p.e.profile_pairs();
      from = performance.now(); p.e.evaluate_tiles(lists[r].tiles.length, ...asked[r].input, 0, asked[r].minutes); tileTime += performance.now() - from; if (round) return;
      const minutes = new Uint16Array(p.e.memory.buffer, asked[r].minutes, 24 * lists[r].tiles.length).slice(); found.push(minutes); if (!cut) return;
      lists[r].tiles.forEach((tile, at) => { let differs = false, a = 0, b = 0, w = 0; for (let h = 6; h < 20; h++) { const t = truth[r][24 * at + h], f = minutes[24 * at + h]; if (t !== f) differs = true; a += WEIGHT(h) * t; b += WEIGHT(h) * f; w += WEIGHT(h); }
        let arrival = NEVER; for (let e = lists[r].offsets[at]; e < lists[r].offsets[at + 1]; e++) { const walk = lists[r].seconds[e], x = direction ? p.e.earliest_arrival(lists[r].stations[e], LAST) + walk : p.e.earliest_arrival(lists[r].stations[e], LAST + walk); if (x < arrival) arrival = x; }
        const open = arrival > cut * 3600, km = Math.hypot((latitudes[tile] - latitudes[home]) * 111.2e-7, (longitudes[tile] - longitudes[home]) * 111.2e-7 * Math.cos(latitudes[home] * Math.PI / 180e7)), ring = s.rings[RINGS.findIndex((x) => km < x)];
        ring.all++; if (!differs) ring.exact++; if (open) ring.open++; if (colour(a / w) === colour(b / w)) ring.colour++; if (differs && !open) s.missed++; }); });
    if (!round && !cut) truth = found; if (!round) s.pairs += pairs; best[which] = Math.min(best[which], spent); bestTiles[which] = Math.min(bestTiles[which], tileTime);
  }
  cuts.forEach((cut, i) => { const s = sum[`${direction ? "from" : "to  "} ${cut || "whole"}`]; s.search += best[i]; s.step += bestTiles[i]; }); process.stderr.write(`${name} ${direction} ${best.map((x) => x.toFixed(0)).join(" ")}\n`);
}
const part = (a, b) => (b ? (100 * a / b).toFixed(1) : "-").padStart(6);
console.log("direction, until | search ms | tiles ms | million pairs | not open %: <100 km, <300, <700, further, all | exact %: all | colour of Overall right %: all | missed");
for (const direction of ["to  ", "from"]) for (const cut of cuts) { const s = sum[`${direction} ${cut || "whole"}`], n = places.length, all = s.rings.reduce((x, r) => ({ all: x.all + r.all, exact: x.exact + r.exact, open: x.open + r.open, colour: x.colour + r.colour }));
  console.log(direction, String(cut || "whole").padEnd(6), (s.search / n).toFixed(0).padStart(6), (s.step / n).toFixed(0).padStart(6), (s.pairs / n / 1e6).toFixed(1).padStart(6), "|", ...s.rings.map((r) => part(r.all - r.open, r.all)), part(all.all - all.open, all.all), "|", part(all.exact, all.all), "|", part(all.colour, all.all), "|", s.missed); }
