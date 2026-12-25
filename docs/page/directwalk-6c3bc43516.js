// Walking straight from the place to a tile: straight line times the detour factor at walking speed. Used by both ways of
// calculating (worker.js, regionsearch.js), so that they cannot differ.
import { settings } from "./settings-6c3bc43516.js?v=6c3bc43516";

const NEVER = 0x3fffffff, DAY_SECONDS = 86400, EARTH_RADIUS_METRES = 6371008.8;

// Where no tile is there is open water (or a country that is switched off). A walk straight to a tile does not count when it crosses
// more than settings.widestGapOnFootMetres without tiles. For now only where the place or the tile lies outside Germany: Germany's
// ready-made results are calculated without this rule (TECHNICAL-NOTES 14.3).
// Worked out once per place: the tiles within a day's walk are drawn into a grid, and rays go out from the place in all directions,
// each until it has met no tile for longer than allowed. A tile counts when the ray in its direction gets that far.
// tiles: { count, homeCount, latitudeE7, longitudeE7, isSmall }.
export function gapsAround(tiles, placeTile) {
  const cell = 125, reach = DAY_SECONDS * settings.walkingKilometresPerHour / 3.6 / settings.directWalkDetourFactor, half = Math.ceil(reach / cell) + 3, width = 2 * half + 1;
  const metresPerUnit = Math.PI / 180e7 * EARTH_RADIUS_METRES, { latitudeE7, longitudeE7, isSmall } = tiles;
  const latitudeOfPlace = latitudeE7[placeTile], longitudeOfPlace = longitudeE7[placeTile], eastPerUnit = metresPerUnit * Math.cos(latitudeOfPlace * Math.PI / 180e7);
  const covered = new Uint8Array(width * width), furthest = (half - 3) * cell;
  let hasForeign = placeTile >= tiles.homeCount;
  for (let tile = 0; tile < tiles.count; tile++) {
    const north = (latitudeE7[tile] - latitudeOfPlace) * metresPerUnit;
    if (north > furthest || north < -furthest) continue;
    const east = (longitudeE7[tile] - longitudeOfPlace) * eastPerUnit;
    if (east > furthest || east < -furthest) continue;
    if (tile >= tiles.homeCount) hasForeign = true;
    const radius = isSmall[tile] ? 200 : 530, column = east / cell + half, row = north / cell + half, cells = radius / cell;       // circles that nearly reach the corners, so that land shows no holes
    covered[Math.round(row) * width + Math.round(column)] = 1;
    for (let y = Math.ceil(row - cells); y <= row + cells; y++) for (let x = Math.ceil(column - cells); x <= column + cells; x++) if ((x - column) ** 2 + (y - row) ** 2 <= cells * cells) covered[y * width + x] = 1;
  }
  const gaps = { reached: null, rays: 0, metresPerUnit, eastPerUnit };
  if (!hasForeign) return gaps;
  const step = cell / 2, rays = Math.ceil(2 * Math.PI * furthest / cell), reached = new Float32Array(rays);
  for (let ray = 0; ray < rays; ray++) {
    const angle = 2 * Math.PI * ray / rays, x = Math.cos(angle) / cell, y = Math.sin(angle) / cell;
    let last = 0;
    for (let distance = step; distance <= furthest; distance += step) {
      if (covered[Math.round(half + distance * y) * width + Math.round(half + distance * x)]) last = distance;
      else if (distance - last > settings.widestGapOnFootMetres) break;
    }
    reached[ray] = last;
  }
  gaps.reached = reached; gaps.rays = rays;
  return gaps;
}

// Returns a function (latitudeE7, longitudeE7, isAbroad) -> walking seconds from the place. A walk of 24 hours or more can
// never win against the cap, so it is given as NEVER. gaps: of gapsAround, or null for no such rule.
export function walkFrom(placeLatitudeE7, placeLongitudeE7, placeIsAbroad, gaps) {
  const toRadians = Math.PI / 180e7, metresPerSecond = settings.walkingKilometresPerHour / 3.6, detour = settings.directWalkDetourFactor;
  const placeLatitude = placeLatitudeE7 * toRadians, placeLongitude = placeLongitudeE7 * toRadians, placeCosine = Math.cos(placeLatitude);
  const { reached, rays, metresPerUnit, eastPerUnit } = gaps || { reached: null };
  return (latitudeE7, longitudeE7, isAbroad) => {
    const latitude = latitudeE7 * toRadians, longitude = longitudeE7 * toRadians;
    const sineLatitude = Math.sin((latitude - placeLatitude) / 2), sineLongitude = Math.sin((longitude - placeLongitude) / 2);
    const metres = 2 * EARTH_RADIUS_METRES * Math.asin(Math.sqrt(sineLatitude * sineLatitude + placeCosine * Math.cos(latitude) * sineLongitude * sineLongitude));
    const seconds = Math.ceil(metres * detour / metresPerSecond);
    if (seconds >= DAY_SECONDS) return NEVER;
    if (reached && (isAbroad || placeIsAbroad)) {
      const north = (latitudeE7 - placeLatitudeE7) * metresPerUnit, east = (longitudeE7 - placeLongitudeE7) * eastPerUnit;
      const ray = Math.round((Math.atan2(north, east) / (2 * Math.PI) + 1) * rays) % rays;
      if (Math.hypot(north, east) > reached[ray] + 530) return NEVER;                  // the middle of a tile may lie a little behind its edge
    }
    return seconds;
  };
}

// The walks to the stops that both ends share say more than the straight line: with the stop 5 minutes from one end and 20 from the
// other, the ends are at least 15 and at most 25 minutes apart, whatever river or railway lies in between. directWalk is kept within that.
// Where the two contradict each other (walks of different files), the way by the stop counts: somebody can walk it.
// secondsFrom: the place's walking seconds by station (walksByStation), -1 for those not on its list. offsets, stations, seconds: the walks of the tiles.
export function keepWithinKnownWalks(directWalk, count, offsets, stations, seconds, secondsFrom) {
  for (let tile = 0; tile < count; tile++) {
    let least = 0, most = NEVER;
    for (let entry = offsets[tile]; entry < offsets[tile + 1]; entry++) {
      const own = secondsFrom[stations[entry]]; if (own < 0) continue;
      const other = seconds[entry]; if (own + other < most) most = own + other;
      const apart = own > other ? own - other : other - own; if (apart > least) least = apart;
    }
    if (most === NEVER) continue;                                    // no stop in common
    const within = Math.min(Math.max(directWalk[tile], least), most); directWalk[tile] = within < DAY_SECONDS ? within : NEVER;
  }
}
export function walksByStation(stationCount, { stations, seconds }) {
  const secondsFrom = new Int32Array(stationCount).fill(-1); for (let entry = 0; entry < stations.length; entry++) secondsFrom[stations[entry]] = seconds[entry];
  return secondsFrom;
}
