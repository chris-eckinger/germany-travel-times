// Additional sets on the region map (web/regionmap.js): timetables of a country under a licence of their own, such as Paris and Lyon.
// The general files are made as if the sets did not exist. A set brings files of its own, and only here, in the browser, all meet:
//   regions/set-<key>.json   { key, general, version, mark, mostTakenOff, coarse, order, regions: [{ cell, stations }], walks: { cell: { file, needs, classes } } }
//     general: the mark of the index it was made for. regions: its own stops by cell; needs: the numbers in regions whose stops are walked to from the tiles
//     of the cell; order: the file with the stop's number in the set for each place in that row
//   the files with the walks: a stream per class of a region (prototype/build_set_regions.mjs)
// In the index its stops stand behind all others, as regions that have stations and no tiles. So whatever works by region works for them, too.
import { describeCountries } from "./countries-2bfece0472.js?v=2bfece0472";
import { downloadJson, readContainerDirectory, unpackStream } from "./data-2bfece0472.js?v=2bfece0472";
import { loadRegions } from "./regions-2bfece0472.js?v=2bfece0472";

// The search files for this visit, with the countries they are for and what the map needs of each set in use (tileSets). A set of which something is
// missing or made for other files is left out (setsLeftOut): the countries go on without it. mark: that of the map's index. Null: no search files.
export async function openRegions(countryIndex, manifest, mark, folder = "regions/") {
  const describe = () => describeCountries(countryIndex, Object.keys(countryIndex.countries), manifest, true), leaveOut = (key) => countryIndex.setsLeftOut.add(key);
  const read = async ({ key }) => { const found = await downloadJson(`${folder}set-${key}.json`); if (found.general !== mark || found.version !== countryIndex.sets.find((set) => set.key === key).version) throw new Error("made for other files"); return found; };
  const found = new Map();
  await Promise.all(describe().sets.map((set) => read(set).then((one) => found.set(set.key, one), () => leaveOut(set.key))));
  let countries = describe(), regions = await loadRegions(countries, manifest);
  if (!regions && countries.sets.length) { for (const { key } of countries.sets) leaveOut(key); countries = describe(); regions = await loadRegions(countries, manifest); }
  return regions && { ...regions, countries, tileSets: countries.sets.map((set) => ({ ...found.get(set.key), offset: set.offset })), setsLeftOut: [...countryIndex.setsLeftOut] };
}

// A file of a set that fails while the page works: by then its stops are part of everything, so the page starts once more without the set, with the
// same view. Only for that one start: whoever loads the page again, or presses "Try again", gets the set again.
const START_WITHOUT = "travel-times-start-without-sets";
// What the start before this one left: { keys, view } or null.
export function takeStartWithout() {
  try { const kept = JSON.parse(sessionStorage.getItem(START_WITHOUT) || "null"); sessionStorage.removeItem(START_WITHOUT); return kept && Array.isArray(kept.keys) ? kept : null; } catch (error) { return null; }
}
// Whether a failure comes from a file of a set in use, by its name in the text.
export const setsInFailure = (countryIndex, text) => (countryIndex ? countryIndex.sets : []).map(({ key }) => key).filter((key) => !countryIndex.setsLeftOut.has(key) && (text.includes("set-" + key) || text.includes("additional set could not be loaded: " + key)));
// Resolves to false if the page cannot start again: the site does not answer (then it is the connection), or the browser keeps nothing for the next start.
export async function startWithoutSets(countryIndex, keys, view) {
  try {
    const answer = await fetch(new URL("manifest.json", import.meta.url), { method: "HEAD", cache: "no-store", signal: AbortSignal.timeout(10000) }); if (!answer.ok) return false;
    sessionStorage.setItem(START_WITHOUT, JSON.stringify({ keys: [...countryIndex.setsLeftOut, ...keys], view }));
  } catch (error) { return false; }
  location.reload(); return true;
}

// Adds the tiles of the towns (towntiles.json, prototype/town_tiles.mjs) to the index, in the page and in every worker alike: a class "s" of the regions that have any.
export function joinTowns(index, found) { for (const [region, count] of Object.entries(found.regions)) Object.assign(index.regions[region], { s: found.file, towns: count }); index.townsOfSets = found.sets; }

// Adds the sets to the index, in the page and in every worker alike. Only once: a worker that begins late, or again, gets the page's index with the sets
// already in it and then the sets as well. Added twice, tiles would name stations without times, and the engine would read beyond its lists.
export function joinSets(index, tileSets) {
  if (index.hasSets) return; index.hasSets = true;
  const numberOf = new Map(index.regions.map((region, number) => [region.cell, number]));
  for (const set of tileSets) {
    const first = index.regions.length; set.firstStation = index.stations;
    for (const { cell, stations } of set.regions) { index.regions.push({ cell, tiles: 0, firstTile: index.tiles, firstStation: index.stations, stations, a: "", b: "", c: "", needs: [], isOfSet: true }); index.stations += stations; }
    for (const [cell, { file, needs, classes }] of Object.entries(set.walks)) {
      const region = index.regions[numberOf.get(cell)]; region.needs.push(...needs.map((need) => first + need));
      (region.setWalks || (region.setWalks = [])).push({ firstStation: set.firstStation, coarse: set.coarse, file, classes });
    }
    index.mostTakenOff = Math.max(index.mostTakenOff, set.mostTakenOff);
  }
}

// A tile block together with the walks to the stops of the sets: its new lists { offsets, stations, seconds }, or null if none of its tiles has any.
// stations: positions in the row of all stations of the regions in needs. The nearest stays first: it gives the tile its name.
export async function withSetWalks(index, region, name, block, needs, containerOf) {
  const { setWalks } = index.regions[region], added = new Map(); let more = 0;
  const starts = []; let before = 0; for (const need of needs) { starts.push(before); before += index.regions[need].stations; }
  const localOf = (station) => { for (let at = needs.length - 1; at >= 0; at--) { const { firstStation, stations } = index.regions[needs[at]]; if (station >= firstStation && station < firstStation + stations) return starts[at] + station - firstStation; } throw new Error("The files of a set do not belong together"); };
  for (const { firstStation, coarse, file, classes } of setWalks) {
    const ofTowns = name === "s" && index.townsOfSets[coarse]; if (name === "s" ? !ofTowns || !ofTowns.cells.includes(index.regions[region].cell) : !classes.includes(name)) continue;
    const bytes = await unpackStream(await containerOf(ofTowns ? ofTowns.file : name === "a" ? coarse : file), name === "a" || ofTowns ? index.regions[region].cell : name);
    let at = 0; const read = (count, planes) => { const values = new Int32Array(count); for (let plane = 0; plane < planes; plane++, at += count) for (let one = 0; one < count; one++) values[one] |= bytes[at + one] << 8 * plane; return values; };
    const [tileCount, entryCount] = read(2, 4), steps = read(tileCount, 3), counts = read(tileCount, 1), stations = read(entryCount, 3), seconds = read(entryCount, 3);
    for (let one = 0, tile = 0, entry = 0; one < tileCount; one++) {
      tile += steps[one]; if (tile >= block.count) throw new Error("The walks of a set do not fit the tiles");
      if (!added.has(tile)) added.set(tile, []);
      for (const end = entry + counts[one]; entry < end; entry++) { added.get(tile).push([localOf(firstStation + stations[entry]), seconds[entry]]); more++; }
    }
  }
  if (!more) return null;
  if (block.offsets.length !== block.count + 1) return null;             // let go of meanwhile
  const total = block.offsets[block.count] + more, offsets = new Int32Array(block.count + 1), stations = new Int32Array(total), seconds = new Int32Array(total); let to = 0;
  for (let tile = 0; tile < block.count; tile++) {
    const from = block.offsets[tile], end = block.offsets[tile + 1], own = added.get(tile);
    if (!own) for (let entry = from; entry < end; entry++, to++) { stations[to] = block.stations[entry]; seconds[to] = block.seconds[entry]; }
    else {
      for (let entry = from; entry < end; entry++) own.push([block.stations[entry], block.seconds[entry]]);
      own.sort((one, other) => one[1] - other[1]); for (const [station, walk] of own) { stations[to] = station; seconds[to++] = walk; }
    }
    offsets[tile + 1] = to;
  }
  return { offsets, stations, seconds };
}
