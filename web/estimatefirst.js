// Trial "Estimate first": what the region map asks for while the exact times of a long list are not there yet (regionmap.js, "estimates first").
// It ties estimate.js, which knows places and size-7 hexagons, to the map, which knows places and tiles.
import { createEstimate } from "./estimate.js";

const MOST_NEAR = 0.25;                                    // a tile with more of the weight than this nearer than 100 km gets no estimate: there it is often wrong
export function createEstimateFirst({ isOn, folder = "estimate/" }) {
  let estimate = null, waiting = [], whenMoreIsHere = null, regionsOfMap = [];
  const lookAgain = () => { waiting = waiting.filter(({ jobs, resolve }) => { if (!jobs.every(({ key }) => estimate.isHere(key))) return true; resolve(); return false; }); if (whenMoreIsHere) { const go = whenMoreIsHere; whenMoreIsHere = null; go(); } };
  const begin = () => estimate || (estimate = createEstimate({ folder, onReady: lookAgain, regionsOfMap }));
  return {
    isOn,
    // The regions of the map as its index lists them.
    knowRegions(regions) { regionsOfMap = regions; },
    // A long list is likely to come: what does not depend on its places is loaded.
    prepare(direction, regions) { begin().expect(direction, regions); },
    canSay: (jobs) => jobs.every((job) => job.kindOfDay === "weekday" && job.ticketMode === "all"),
    // jobs: also with region, group (which size-4 hexagon of the region), cell (which size-7 hexagon of the group), latitudeE7 and longitudeE7; name and at are the class of its tile and its number among those of the group. Rejected when there is no estimate for these hours or for one of the places.
    // regions: those in view, the middle first.
    async ready(jobs, shares, regions) {
      const { startOf } = await begin().loaded; if (!estimate.fits(jobs[0], shares) || !jobs.every(({ region }) => startOf.has(region))) throw new Error("no estimate for these hours or places");
      const keys = new Set(jobs.map(({ key }) => key)); estimate.forget((key) => keys.has(key)); waiting = [];
      for (const job of jobs) estimate.ask(job.key, job);                    // first: without them no region gets a colour
      estimate.expect(jobs[0].direction, regions);
      await new Promise((resolve) => { waiting.push({ jobs, resolve }); lookAgain(); });
      if (keys.size && !jobs.every(({ key }) => estimate.knows(key))) throw new Error("no estimate for one of the places");
    },
    // The weighted mean in minutes for every tile of a chunk (NaN: no estimate), or null while its file is still on the way (then lookAgainLater is called when it is here). name: its class; coarsest: the region's class "a", which has one tile per size-7 hexagon.
    valuesOf(jobs, region, name, geometry, coarsest, lookAgainLater) {
      const correction = name === "a" ? () => 0 : estimate.correctionsOf(region, name); if (!correction) { whenMoreIsHere = lookAgainLater; return null; }      // tiles nearer to a stop or further from it than the first of their hexagon
      const { latitudeE7, longitudeE7 } = coarsest.drawn[9], found = estimate.sumFor(jobs.map(({ key, weight }) => [key, weight]), region, latitudeE7, longitudeE7); if (!found) { whenMoreIsHere = lookAgainLater; return null; }
      const { sums, near, weight } = found, cells = coarsest.positions, { positions, count } = geometry, values = new Float32Array(count);
      for (let tile = 0, cell = 0; tile < count; tile++) {
        while (cell < cells.length - 1 && cells[cell] >>> 6 < positions[tile] >>> 6) cell++;
        values[tile] = cells[cell] >>> 6 === positions[tile] >>> 6 && near[cell] <= MOST_NEAR * weight ? Math.max(0, sums[cell] / weight + correction(tile)) : NaN;
      }
      return values;
    },
  };
}
