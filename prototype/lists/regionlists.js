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
