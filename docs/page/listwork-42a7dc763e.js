// The worker's half of a long list (listmap.js has the page's half and the overall picture): adds up the times of many places over
// the tiles without ever holding the times of one place for long.
//
// The timetables are cut into parts, and the search hands over the times at the stations part by part, place by place. A tile
// whose stations all lie in one part is worked out as soon as that part is there. The few with stations in several parts form a
// group of their own, for which only the times at their own stations wait until all their parts have come.
import { release } from "./data-42a7dc763e.js?v=42a7dc763e";
const HOURS = 24, NONE = -1, SEVERAL = -2;

// base: what tileworker.js lends: { blockOf, shapeOf, letGo, walksOf, places, fillDirectWalk, room, engine(), clearRoom(), index(), noConnection() }
export function createListWork(base) {
  const passes = new Map();

  // The tiles of some classes of one region (or a single tile of it), sorted into groups by the parts their stations lie in.
  // partOfRow, numberOfRow: for every station the region can reach, its part and its number there.
  async function addRegion({ pass, region, classes, partOfRow, numberOfRow, isOwner, tellsParts, only }) {
    const own = passes.get(pass); if (!own) return;
    const shape = await base.shapeOf(region), blocks = await Promise.all(classes.map((name) => base.blockOf(region, name, !isOwner)));
    const firsts = []; let count = 0; for (const block of blocks) { firsts.push(count); count += only ? 1 : block.count; }
    const work = { region, classes, firsts, count, kinds: shape.kinds, isFar: own.places.map(({ identifier }) => isFar(identifier, region)), sums: null, gaps: own.places.map(() => ({ count: 0, tiles: new Uint32Array(0), hours: new Uint32Array(0) })), left: 0, only }, groups = new Map();
    // First how large every group is, then their lists.
    const eachTile = (visit) => blocks.forEach((block, number) => { if (only) visit(block, only.at, 0); else for (let tile = 0; tile < block.count; tile++) visit(block, tile, firsts[number] + tile); });
    const groupOfTile = new Int32Array(count);
    eachTile(({ offsets, stations }, tile, at) => {
      const from = offsets[tile], to = offsets[tile + 1]; let part = from < to ? partOfRow[stations[from]] : NONE;
      for (let entry = from + 1; entry < to; entry++) if (partOfRow[stations[entry]] !== part) { part = SEVERAL; break; }
      groupOfTile[at] = part; let group = groups.get(part); if (!group) groups.set(part, group = { part, work, count: 0, entries: 0 });
      group.count++; group.entries += to - from;
    });
    const localOf = new Int32Array(partOfRow.length), parts = new Set();
    for (const group of groups.values()) {
      const rows = []; localOf.fill(-1);
      eachTile(({ offsets, stations }, tile, at) => { if (groupOfTile[at] === group.part) for (let entry = offsets[tile]; entry < offsets[tile + 1]; entry++) if (localOf[stations[entry]] < 0) { localOf[stations[entry]] = 0; rows.push(stations[entry]); } });
      rows.sort((one, other) => partOfRow[one] - partOfRow[other] || one - other); rows.forEach((row, local) => { localOf[row] = local; });
      Object.assign(group, { rows: Int32Array.from(rows), stationCount: rows.length, partsOfStations: [], tiles: new Uint32Array(group.count), numbers: new Uint32Array(group.count), latitudeE7: new Int32Array(group.count), longitudeE7: new Int32Array(group.count), offsets: new Int32Array(group.count + 1), stations: new Int32Array(group.entries), seconds: new Int32Array(group.entries) });
      for (let from = 0; from < rows.length;) { const part = partOfRow[rows[from]]; let to = from; while (to < rows.length && partOfRow[rows[to]] === part) to++; group.partsOfStations.push({ part, numbers: Uint32Array.from(rows.slice(from, to), (row) => numberOfRow[row]) }); parts.add(part); from = to; }
      let next = 0, entryAt = 0;
      eachTile((block, tile, at) => {
        if (groupOfTile[at] !== group.part) return;
        group.tiles[next] = at; group.numbers[next] = block.numbers[tile]; group.latitudeE7[next] = block.latitudeE7[tile]; group.longitudeE7[next] = block.longitudeE7[tile];
        for (let entry = block.offsets[tile]; entry < block.offsets[tile + 1]; entry++) { group.stations[entryAt] = localOf[block.stations[entry]]; group.seconds[entryAt++] = block.seconds[entry]; }
        group.offsets[++next] = entryAt;
      });
      group.waiting = own.places.map(() => new Map());
      for (const { part } of group.partsOfStations) { if (!own.groupsOfPart.has(part)) own.groupsOfPart.set(part, []); own.groupsOfPart.get(part).push(group); }
    }
    // The groups hold all that is needed now. (The numbers of the tiles belong to the region.)
    // Not released: another pass may be waiting for the same block, and would find no stations in it.
    blocks.forEach((block, number) => { delete shape.blocks[classes[number]]; }); base.letGo(region);
    work.left = groups.size * own.places.length;
    if (tellsParts) postMessage({ type: "listParts", pass, region, parts: [...parts] });
    // Tiles without any station can only be walked to.
    if (groups.has(NONE)) for (let place = 0; place < own.places.length; place++) await evaluate(pass, own, groups.get(NONE), place, []);
  }

  // Whether no tile of a region can be walked to from a place within a day.
  function isFar(identifier, region) {
    const { position } = base.places.get(identifier), [latitude, longitude] = base.index().regions[region].middle, north = latitude - position[0] / 1e7, east = (longitude - position[1] / 1e7) * Math.cos(latitude * Math.PI / 180);
    return Math.hypot(north, east) * 111 > 88 + 130;                   // kilometres: a day on foot, and from the middle of a region to its farthest tile
  }

  // The times at some stations of a part: { counts, pairs }, in the form the engine takes.
  function pick(numbers, { counts, pairs, starts }) {
    const own = new Uint32Array(numbers.length); let total = 0;
    for (let at = 0; at < numbers.length; at++) { const count = counts[numbers[at]]; own[at] = count; total += count + (count & 1); }
    const picked = new Int32Array(2 * total);
    for (let at = 0, to = 0; at < numbers.length; at++) { const count = own[at]; if (!count) continue; const from = 2 * starts[numbers[at]]; picked.set(pairs.subarray(from, from + 2 * count), to); to += 2 * (count + (count & 1)); }
    return { counts: own, pairs: picked };
  }

  async function takeProfiles({ pass, part, place, counts, pairs, identifier }) {
    const own = passes.get(pass);
    if (own) {
      const starts = new Uint32Array(counts.length + 1); for (let station = 0; station < counts.length; station++) starts[station + 1] = starts[station] + counts[station] + (counts[station] & 1);
      for (const group of own.groupsOfPart.get(part) || []) {
        const waiting = group.waiting[place]; waiting.set(part, pick(group.partsOfStations.find((one) => one.part === part).numbers, { counts, pairs, starts }));
        if (waiting.size < group.partsOfStations.length) continue;
        const pieces = group.partsOfStations.map((one) => waiting.get(one.part)); waiting.clear();
        await evaluate(pass, own, group, place, pieces);
        for (const piece of pieces) release(piece.counts, piece.pairs);
      }
    }
    release(counts, pairs);
    postMessage({ type: "listTaken", pass, identifier });
  }

  async function evaluate(pass, own, group, place, pieces) {
    const { work, count } = group, { identifier, change, first } = own.places[place], known = base.places.get(identifier), walks = await base.walksOf(identifier).ready;
    if (!passes.has(pass)) return;
    base.clearRoom();
    const pairCount = pieces.reduce((sum, piece) => sum + piece.pairs.length, 0), { room } = base, engine = base.engine();
    const countsAt = room(4 * group.stationCount), pairsAt = room(4 * pairCount), states = room(32 * group.stationCount), offsetsAt = room(4 * count + 4), stationsAt = room(4 * group.stations.length), secondsAt = room(4 * group.seconds.length), directWalkAt = room(4 * count), minutesAt = room(2 * HOURS * count), { buffer } = engine.memory;
    let countAt = 0, pairAt = 0;
    for (const piece of pieces) { new Uint32Array(buffer, countsAt + 4 * countAt, piece.counts.length).set(piece.counts); new Int32Array(buffer, pairsAt + 4 * pairAt, piece.pairs.length).set(piece.pairs); countAt += piece.counts.length; pairAt += piece.pairs.length; }
    engine.use_profiles(known.direction === "from" ? 1 : 0, base.index().mostTakenOff, group.stationCount, countsAt, pairsAt, states);
    new Int32Array(buffer, offsetsAt, count + 1).set(group.offsets); new Int32Array(buffer, stationsAt, group.stations.length).set(group.stations); new Int32Array(buffer, secondsAt, group.seconds.length).set(group.seconds);
    const directWalk = new Int32Array(buffer, directWalkAt, count);
    if (work.isFar[place]) directWalk.fill(base.never); else base.fillDirectWalk(known, walks, work.region, group, work.kinds, directWalk);
    engine.evaluate_tiles(count, offsetsAt, stationsAt, secondsAt, directWalkAt, 0, minutesAt);
    const minutes = new Uint16Array(engine.memory.buffer, minutesAt, HOURS * count);
    if (work.only) { const hours = minutes.slice(); postMessage({ type: "listHours", pass, place, hours }, [hours.buffer]); work.left--; return; }
    // Trial "second": one number a tile, the shorter of the mean to this tile and the one to the first meeting place (first).
    if (own.shares) {
      const sums = work.sums || (work.sums = new Float32Array(work.count)), noConnection = base.noConnection();
      for (let tile = 0, at = 0; tile < count; tile++) { let mean = 0; for (let hour = 0; hour < HOURS; hour++, at++) mean += own.shares[hour] * minutes[at]; const least = Math.min(mean, first); sums[group.tiles[tile]] += least >= noConnection ? NaN : change * least; }
      if (!--work.left) finishSecond(pass, work); return;
    }
    const sums = work.sums || (work.sums = new Float32Array(HOURS * work.count)), gaps = work.gaps[place], noConnection = base.noConnection();
    for (let tile = 0, at = 0; tile < count; tile++) {
      const first = HOURS * group.tiles[tile]; let lacking = 0;
      for (let hour = 0; hour < HOURS; hour++, at++) { const value = minutes[at]; sums[first + hour] += change * value; if (value >= noConnection) lacking |= 1 << hour; }
      if (!lacking) continue;
      if (gaps.count === gaps.tiles.length) for (const name of ["tiles", "hours"]) { const wider = new Uint32Array(Math.max(256, 2 * gaps.count)); wider.set(gaps[name]); release(gaps[name]); gaps[name] = wider; }
      gaps.tiles[gaps.count] = group.tiles[tile]; gaps.hours[gaps.count++] = lacking;
    }
    if (!--work.left) finish(pass, work);
  }

  // A region is complete for this worker's places: its sums go to the page, class by class.
  function finish(pass, { region, classes, firsts, count, sums, gaps }) {
    const handed = [], parts = classes.map((name, number) => {
      const from = firsts[number], to = number + 1 < firsts.length ? firsts[number + 1] : count, own = sums.slice(HOURS * from, HOURS * to); handed.push(own.buffer);
      return { name, sums: own, gaps: gaps.map((gap) => {
        let length = 0; for (let at = 0; at < gap.count; at++) if (gap.tiles[at] >= from && gap.tiles[at] < to) length++;
        const tiles = new Uint32Array(length), hours = new Uint32Array(length); let next = 0;
        for (let at = 0; at < gap.count; at++) if (gap.tiles[at] >= from && gap.tiles[at] < to) { tiles[next] = gap.tiles[at] - from; hours[next++] = gap.hours[at]; }
        handed.push(tiles.buffer, hours.buffer); return { tiles, hours };
      }) };
    });
    release(sums, ...gaps.flatMap((gap) => [gap.tiles, gap.hours])); postMessage({ type: "listSums", pass, region, parts }, handed);
  }

  function finishSecond(pass, { region, classes, firsts, count, sums }) {
    const parts = classes.map((name, number) => ({ name, sums: sums.slice(firsts[number], number + 1 < firsts.length ? firsts[number + 1] : count) }));
    release(sums); postMessage({ type: "listSums", pass, region, parts }, parts.map((part) => part.sums.buffer));
  }

  async function end(pass) {
    const own = passes.get(pass); if (!own) return;
    passes.delete(pass);
    for (const groups of own.groupsOfPart.values()) for (const group of groups) release(group.work.sums);
  }

  return async function handle(message) {
    if (message.type === "listPass") passes.set(message.pass, { places: message.places, shares: message.shares || null, groupsOfPart: new Map() });
    else if (message.type === "listRegion") await addRegion(message);
    else if (message.type === "listProfiles") await takeProfiles(message);
    else if (message.type === "listEnd") await end(message.pass);
  };
}
