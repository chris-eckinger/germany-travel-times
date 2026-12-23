// The ready-made results of a list, read region by region (region_list.c). One file per list and view, loaded as a whole; a region is worked out when it is asked for.
//   const lists = await openRegionLists({ load, index, about, workerAddress });   load(file) resolves to the bytes (Uint8Array); index: regions/index.json; about: lists/index.json
//                                                                   null when the lists were made for other regions
//   const list = await lists.open(key, "from|weekday|all");         null when there is no file for it
//   list.places: [{ identifierText, weight }], list.weightSum
//   await list.sumsOf(region, "b", { a: walks, b: walks });         the walks of this class and of those before it in the region, as in tileworker.js:
//                                                                   { offsets, stations, seconds }, stations counted through the regions in needs,
//                                                                   or through all regions when areAllStations is true. With the D-Ticket: the usual walks of a
//                                                                   tile, then those of addTicketLists() (countries.js)
//     resolves to { sixteenths: Uint16Array, 24 per tile, in 1/16 minutes, the mean over the places; gaps: [{ tiles, hours }, ...] }, or null when the file cannot be used
//   A tile with all 24 hours in gaps is blank whatever hours are counted. Each entry of gaps counts like one place of combine.js, but stands for no place in particular:
//   once a place is taken out or gets another weight, the file no longer fits the list and has to be dropped.
//   keyOfList(places)      the key of a list in index.json, from [{ identifierText, weight }]: places in any order; the tile's H3 id as text
//   createFileSums(...)    the sums of one region and class with the calls of combine.js's accumulator that only read
const HOURS = 24;

// Two places on one tile count as one with both weights; places without weight do not count. 16 hexadecimal digits.
export function keyOfList(places) {
  const weights = new Map(); for (const { identifierText, weight } of places) if (weight > 0) weights.set(identifierText, (weights.get(identifierText) || 0) + weight);
  let first = 0x811C9DC5, second = 0x9E3779B9;
  for (const character of [...weights].map(([tile, weight]) => `${tile}*${weight};`).sort().join("")) { const code = character.charCodeAt(0); first = Math.imul(first ^ code, 0x01000193); second = Math.imul(second ^ code, 0x85EBCA6B); second ^= second >>> 13; }
  return [first, second].map((one) => (one >>> 0).toString(16).padStart(8, "0")).join("");
}

// result: what sumsOf() gave. places: [{ key, weight }] as the page knows them, the same list. To change a place or a weight, the page needs an accumulator of its own.
export function createFileSums({ sixteenths, gaps }, places) {
  const tileCount = sixteenths.length / HOURS, weights = new Map(places.map(({ key, weight }) => [key, weight])), countedOf = (shares) => shares.reduce((bits, share, hour) => (share > 0 ? bits | 1 << hour : bits), 0);
  return {
    tileCount, isFromFile: true, carriesLoss: true, version: 1, placeCount: weights.size, keys: () => [...weights.keys()], weightOf: (key) => weights.get(key) || 0,
    valueAt(tile, shares) {
      const counted = countedOf(shares); let sum = 0;
      for (const { tiles, hours } of gaps) { const at = tiles.indexOf(tile); if (at >= 0 && (hours[at] & counted) === counted) return NaN; }
      for (let hour = 0; hour < HOURS; hour++) if (shares[hour] > 0) sum += shares[hour] / 16 * sixteenths[tile * HOURS + hour];
      return sum;
    },
    values(shares) {
      const values = new Float32Array(tileCount), counted = countedOf(shares), hours = [...shares.keys()].filter((hour) => shares[hour] > 0), factors = hours.map((hour) => shares[hour] / 16);
      for (let tile = 0, base = 0; tile < tileCount; tile++, base += HOURS) { let sum = 0; for (let at = 0; at < hours.length; at++) sum += factors[at] * sixteenths[base + hours[at]]; values[tile] = sum; }
      for (const { tiles, hours: without } of gaps) for (let at = 0; at < tiles.length; at++) if ((without[at] & counted) === counted) values[tiles[at]] = NaN;
      return values;
    },
  };
}

export async function openRegionLists({ load, index, about, workerAddress }) {
  if (about.format !== 1 || about.mark !== index.mark) return null;
  const waiting = new Map(); let next = 1, worker = null, opened = 0;
  const failAll = () => { for (const resolve of waiting.values()) resolve(null); waiting.clear(); };
  const ask = (message, transfer = []) => new Promise((resolve) => { const number = next++; waiting.set(number, resolve); worker.postMessage({ number, ...message }, transfer); });
  let starting = null;
  const start = () => starting || (starting = (async () => {
    const [engine, points] = await Promise.all([load(about.engine), load(about.points)]);
    worker = new Worker(workerAddress, { type: "module" });
    worker.onmessage = ({ data }) => { const resolve = waiting.get(data.number); waiting.delete(data.number); if (resolve) resolve(data.answer); }; worker.onerror = failAll;
    return ask({ type: "start", engine, points, regions: index.regions.map(({ firstStation, stations, needs }) => ({ firstStation, stations, needs })) });
  })().catch(() => { starting = null; return null; }));
  return {
    has: (key, view) => Boolean(about.lists[key] && about.lists[key][view]),
    async open(key, view) {
      const entry = about.lists[key] && about.lists[key][view]; if (!entry) return null;
      const token = ++opened, [isStarted, bytes] = await Promise.all([start(), load(entry.file).catch(() => null)]);
      if (!isStarted || !bytes || token !== opened) return null;
      const description = await ask({ type: "open", token, bytes, isToPlace: view.startsWith("to|") }); if (!description) return null;
      return { places: description.places, weightSum: description.weightSum, sumsOf: (region, name, walks) => (token === opened ? ask({ type: "sums", token, region, name, walks }) : Promise.resolve(null)) };
    },
    close() { opened++; failAll(); if (worker) worker.terminate(); worker = null; starting = null; },
  };
}
