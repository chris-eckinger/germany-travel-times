// Which town a tile belongs to, for the filter "Size of town or city". A town is a circle around its middle, as large as it must be for the people it has to live in it (townareas.json, made by
// prototype/all_towns.py). A tile belongs to the town in whose circle it lies deepest: the share of the radius counts, not the kilometres, so a village beside a city keeps its own tiles.
// Up to a little beyond the edge it still belongs to it; further out is open country. Districts whose circle would lie outside count for their town, but take nothing from the inner part of
// another one. A town that has grown together with a larger city counts as large as the city: the file says which.
import { downloadJson } from "./data-1fbcc4c6e0.js?v=1fbcc4c6e0";

const BEYOND = 1.3, INNER = 0.4, ROWS = 20, COLUMNS = 12, KM = 111.2;          // fields of 1/20 and 1/12 of a degree
const fieldOf = (row, column) => row * 10000 + column;
export async function loadTownAreas() {
  const { steps, sizes, radii, districtOf, joined } = await downloadJson("townareas.json"), count = radii.length, latitude = new Float64Array(count), longitude = new Float64Array(count), across = new Float64Array(count), fields = new Map(); let north = 0, east = 0;
  for (let town = 0; town < count; town++) {
    north += steps[2 * town]; east += steps[2 * town + 1]; latitude[town] = north / 1000; longitude[town] = east / 1000; across[town] = KM * Math.cos(north / 1000 * Math.PI / 180);
    const reach = BEYOND * radii[town] / 10, high = reach / KM, wide = reach / across[town];
    for (let row = Math.floor((latitude[town] - high) * ROWS); row <= Math.floor((latitude[town] + high) * ROWS); row++) for (let column = Math.floor((longitude[town] - wide + 40) * COLUMNS); column <= Math.floor((longitude[town] + wide + 40) * COLUMNS); column++) {
      const field = fieldOf(row, column), held = fields.get(field); if (held) held.push(town); else fields.set(field, [town]);        // the districts come last in every field, as in the file
    }
  }
  const firstDistrict = sizes.length, cityOf = new Map(); for (let at = 0; at < joined.length; at += 2) cityOf.set(joined[at], joined[at + 1]);
  // How many steps of the scale the town of every point reaches, 0: open country. The points in 1e-7 degrees. circles: takes the circle of each point, -1 without one.
  const sizesAt = (latitudeE7, longitudeE7, circles = null) => {
    const found = new Uint8Array(latitudeE7.length);
    for (let point = 0; point < found.length; point++) {
      const north = latitudeE7[point] / 1e7, east = longitudeE7[point] / 1e7, near = fields.get(fieldOf(Math.floor(north * ROWS), Math.floor((east + 40) * COLUMNS))); if (!near) continue;
      let deepest = BEYOND, ofTowns = NaN;
      for (const town of near) {
        if (town >= firstDistrict) { if (ofTowns !== ofTowns) ofTowns = deepest; if (ofTowns <= INNER) break; }
        const depth = Math.hypot((north - latitude[town]) * KM, (east - longitude[town]) * across[town]) / (radii[town] / 10); if (depth < deepest) { deepest = depth; found[point] = sizes[town < firstDistrict ? town : districtOf[town - firstDistrict]]; if (circles) circles[point] = town; }
      }
    }
    return found;
  };
  // The town of one point and the city it counts as, by their numbers among the towns of alltowns.json that have a number of people; null: open country.
  const townAt = (latitudeE7, longitudeE7) => { const circles = [-1]; sizesAt([latitudeE7], [longitudeE7], circles); if (circles[0] < 0) return null; const town = circles[0] < firstDistrict ? circles[0] : districtOf[circles[0] - firstDistrict]; return { town, city: cityOf.get(town) ?? town }; };
  return { sizesAt, townAt };
}
