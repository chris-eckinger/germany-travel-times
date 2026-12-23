// The estimate without a search: every travel time as a curve over the distance plus a few patterns, which were fitted to exact searches
// from some hundred places (ideas/earth-weather.md, 1d). For the usual hours, Monday to Thursday, all connections. It only fills the
// time until the exact values are there: nothing exact is ever replaced by it.
//   minutes(place, tile's cell) = curve(distance) + mean(cell) + sum over the patterns of side(place) * side(cell)
// From the places the cell brings the file from-BUNDLE.bin of its region and the place the place-from file of its size-4 hexagon; to the places the two sides change roles.
import { downloadJson, fetchDataFile, readContainerDirectory, unpackStream } from "./data.js";

const EARTH_KILOMETRES = 6371, toRadians = Math.PI / 180e7;
// Differences to the cell before, zigzag, first all low bytes, then all high ones.
function numbersOf(bytes, from, count) { const numbers = new Int16Array(count); let last = 0; for (let at = 0; at < count; at++) { const one = bytes[from + at] | (bytes[from + count + at] << 8); numbers[at] = last += (one >>> 1) ^ -(one & 1); } return numbers; }
// By cell instead of by pattern, so that one cell's numbers lie together.
function sideOf(bytes, patterns) { const count = bytes.length / patterns / 2, side = new Float32Array(count * patterns); for (let pattern = 0; pattern < patterns; pattern++) { const numbers = numbersOf(bytes, 2 * count * pattern, count); for (let cell = 0; cell < count; cell++) side[cell * patterns + pattern] = numbers[cell]; } return side; }

export function createEstimate({ folder = "estimate/", nearKilometres = 100, onReady, regionsOfMap }) {
  const about = downloadJson(folder + "about.json").then((found) => {
    // The files count the regions as the map did when they were made. A region is found again by its hexagon; one whose tiles have changed since has no estimate.
    const numberOf = new Map(regionsOfMap.map(({ cell }, number) => [cell, number])); found.fileOf = new Map(); found.startOf = new Map();
    found.regions = found.regions.map((inFiles, at) => { const number = numberOf.get(found.cellNames[at]); if (number === undefined || regionsOfMap[number].tiles !== found.tileCounts[at]) return -1; found.fileOf.set(number, inFiles); found.startOf.set(number, at); return number; });
    found.curve = curveOf(found); return found; });
  const running = new Map(), bundlesAsked = new Set(), tileSides = new Map(), placeSides = new Map(), places = new Map(), failed = () => { /* without it the map waits for the exact values */ };
  let known = null; about.then((found) => { known = found; }, failed);
  // One number per half kilometre.
  function curveOf({ curveKilometres, curveMinutes }) { const last = curveKilometres.length - 1, curve = new Float32Array(2 * curveKilometres[last] + 2); for (let at = 0, part = 0; at < curve.length; at++) { const distance = Math.min(at / 2, curveKilometres[last]); while (part < last - 1 && distance > curveKilometres[part + 1]) part++; curve[at] = curveMinutes[part] + (curveMinutes[part + 1] - curveMinutes[part]) * (distance - curveKilometres[part]) / (curveKilometres[part + 1] - curveKilometres[part]); } return curve; }
  const pointOf = (latitudeE7, longitudeE7) => { const latitude = latitudeE7 * toRadians, longitude = longitudeE7 * toRadians; return [EARTH_KILOMETRES * Math.cos(latitude) * Math.cos(longitude), EARTH_KILOMETRES * Math.cos(latitude) * Math.sin(longitude), EARTH_KILOMETRES * Math.sin(latitude)]; };
  // Neighbouring regions come in one file, so one that is asked for brings the others.
  function bringTileSide(direction, region) {
    const name = direction + "-" + region;
    if (!tileSides.has(name)) { tileSides.set(name, null); about.then(async ({ patterns, startOf, bundles, regions, fileOf }) => {
      if (!startOf.has(region)) return;
      const bundle = bundles[startOf.get(region)], file = direction + "-" + bundle; if (bundlesAsked.has(file)) return; bundlesAsked.add(file);
      const container = readContainerDirectory(await fetchDataFile(folder + file + ".bin"));
      await Promise.all(regions.filter((one, at) => one >= 0 && bundles[at] === bundle).map(async (one) => { const own = fileOf.get(one), has = await unpackStream(container, "has" + own), side = sideOf(await unpackStream(container, "side" + own), patterns), mean = direction === "from" ? numbersOf(await unpackStream(container, "mean" + own), 0, has.length) : null; tileSides.set(direction + "-" + one, { has, side, mean }); }));
      onReady();
    }).catch(failed); }
    return tileSides.get(name);
  }
  function bringPlaceSide(direction, region, group) {
    const name = direction + "-" + region + "-" + group;
    if (!placeSides.has(name)) { placeSides.set(name, null); about.then(async ({ patterns, startOf, fileOf }) => {
      if (!startOf.has(region)) return;
      const container = readContainerDirectory(await fetchDataFile(folder + "place-" + direction + "-" + fileOf.get(region) + "-" + group + ".bin")), side = sideOf(await unpackStream(container, "side"), patterns);
      placeSides.set(name, { has: await unpackStream(container, "has"), side, corrections: await correctionsIn(container), mean: direction === "to" ? numbersOf(await unpackStream(container, "mean"), 0, side.length / patterns) : null }); onReady();
    }).catch(failed); }
    return placeSides.get(name);
  }
  // Tiles nearer to a stop, or further from it, than the first tile of their cell: one correction per tile, for both directions.
  const corrections = new Map(), correctionsIn = async (container) => { const found = {}; for (const name of ["a", "b", "c"]) found[name] = new Int8Array((await unpackStream(container, name)).slice().buffer); return found; };
  function bringCorrections(region) {
    if (!corrections.has(region)) { corrections.set(region, null); about.then(async ({ startOf, fileOf }) => {
      if (!startOf.has(region)) return;
      corrections.set(region, await correctionsIn(readContainerDirectory(await fetchDataFile(folder + "tiles-" + fileOf.get(region) + ".bin")))); onReady();
    }).catch(failed); }
    return corrections.get(region);
  }
  return {
    loaded: about,
    // Whether everything for a place is loaded.
    isHere(key) { const place = places.get(key); return Boolean(place && placeSides.get(place.direction + "-" + place.region + "-" + place.group)); },
    // Whether there is an estimate for where the place lies; only asked once it is loaded.
    knows(key) { const { direction, region, group, cell } = places.get(key); return Boolean(placeSides.get(direction + "-" + region + "-" + group).has[cell]); },
    // Begins the downloads for regions that will be asked for.
    expect(direction, regions) { for (const region of regions) bringTileSide(direction, region); },
    // The corrections of the tiles of one class (a, b, c) of a region, in their order, as a function of the tile; null until they are there.
    correctionsOf(region, name) { const found = known && known.startOf.has(region) && bringCorrections(region); return found ? (tile) => found[name][tile] * known.correctionStep : null; },
    // Whether the hours are the ones the patterns were made for.
    fits: ({ kindOfDay, ticketMode }, shares) => Boolean(known && shares && kindOfDay === "weekday" && ticketMode === "all" && known.hours.every((share, at) => Math.abs(share - shares[6 + at]) < 1e-6)),
    // ask: begins the download for a place. region, group: where it lies, group the size-4 hexagon of the region; cell: its number among the cells of
    // that group; name, at: the class of its tile and its number among the group's tiles of that class.
    ask(key, { direction, region, group, cell, name, at, latitudeE7, longitudeE7 }) { bringPlaceSide(direction, region, group); if (!places.has(key)) places.set(key, { direction, region, group, cell, name, at, point: pointOf(latitudeE7, longitudeE7) }); },
    forget(keep) { running.clear(); for (const key of places.keys()) if (!keep(key)) places.delete(key); },
    // As sumOver, but only what changed since the last call for the region is worked out: while a list is searched, place after place drops out.
    sumFor(wanted, region, latitudeE7, longitudeE7) {
      const now = new Map(wanted), last = running.get(region); let start = last;
      if (!last || last.direction !== places.get(wanted[0][0])?.direction || [...now].some(([key, own]) => last.wanted.get(key) !== own)) start = null;
      if (!start) { const whole = this.sumOver(wanted, region, latitudeE7, longitudeE7); if (whole) running.set(region, Object.assign(whole, { wanted: now, direction: places.get(wanted[0][0]).direction })); else running.delete(region); return whole; }
      const gone = [...last.wanted].filter(([key]) => !now.has(key)); if (!gone.length) return last;
      const less = this.sumOver(gone, region, latitudeE7, longitudeE7); if (!less) { running.delete(region); return this.sumFor(wanted, region, latitudeE7, longitudeE7); }
      for (let cell = 0; cell < last.sums.length; cell++) { last.sums[cell] -= less.sums[cell]; last.near[cell] -= less.near[cell]; }
      last.weight -= less.weight; last.wanted = now; return last;
    },
    // The weighted sum over some places for the cells of a region: { sums, weight, near }, or null while something is missing.
    // near: the weight of the places so close that the estimate is not good enough. latitudeE7, longitudeE7: the cells' tiles.
    sumOver(wanted, region, latitudeE7, longitudeE7) {
      if (!known || !known.startOf.has(region) || !wanted.length) return null;
      const { patterns, scale, meanStep, curve } = known, count = latitudeE7.length, sums = new Float64Array(count), near = new Float64Array(count), mixed = new Float32Array(patterns); let weight = 0, constant = 0; const { direction } = places.get(wanted[0][0]) || {}, tileSide = direction && bringTileSide(direction, region); if (!tileSide) return null;
      const points = [];
      for (const [key, own] of wanted) {
        const place = places.get(key), side = place && placeSides.get(place.direction + "-" + place.region + "-" + place.group); if (!side) return null;
        for (let pattern = 0; pattern < patterns; pattern++) mixed[pattern] += own * scale[pattern] * side.side[place.cell * patterns + pattern];
        if (side.mean) constant += own * meanStep * side.mean[place.cell];
        constant += own * known.correctionStep * side.corrections[place.name][place.at];
        weight += own; points.push([place.point, own]);
      }
      const { has, side, mean } = tileSide;
      for (let cell = 0, at = 0; cell < count; cell++) {
        if (!has[cell]) { sums[cell] = NaN; at += patterns; continue; }
        let sum = constant + (mean ? weight * meanStep * mean[cell] : 0); for (let pattern = 0; pattern < patterns; pattern++) sum += mixed[pattern] * side[at++];
        const [x, y, z] = pointOf(latitudeE7[cell], longitudeE7[cell]);
        for (const [point, own] of points) { const distance = Math.sqrt((point[0] - x) ** 2 + (point[1] - y) ** 2 + (point[2] - z) ** 2); sum += own * curve[Math.min(curve.length - 1, Math.round(2 * distance))]; if (distance < nearKilometres) near[cell] += own; }
        sums[cell] = sum;
      }
      return { sums, weight, near };
    },
  };
}
