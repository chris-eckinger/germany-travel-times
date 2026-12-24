// The map in words, for screen readers: what the colours show in the visible part of the map, in short sentences.
//     describe({ each, box, middle, isOnePlace, towns, differenceTo, longest })
// each(visit): calls visit(latitude, longitude, residents, minutes) for every tile in view; minutes is NaN without a connection.
// middle: [latitude, longitude] of the place, or of several that lie close together, or null. From there the text says how far one gets in
// each direction; without it, or with it out of view, it gives the typical time in nine parts of the view.
// towns: [{ name, latitude, longitude }, ...]. Those with the most residents around them in the page's own tiles are named: by size alone,
// never by how quickly they are reached, so that the text is no list of the best spots.
// box: { west, east, south, north } of the view. differenceTo: the minutes of the spot everything is compared with, or NaN. longest: the minutes beyond which there is no connection. Gives { sentences, lists: [{ heading, areNames, entries: [[name, text], ...] }, ...] }.
const DIRECTIONS = ["north", "northeast", "east", "southeast", "south", "southwest", "west", "northwest"], DEGREE = 111.2;
const STEP = 5, MOST = 80, LEAST_TILES = 15, TOWN_RADIUS = 3, CITY_RADIUS = 6, MOST_TOWNS = 12, LEAST_RESIDENTS = 20, LIMITS = [60, 120, 180, 360, 720];

// "1 hour 5 minutes": the page's "1 h 05" is read out badly.
export function spokenTime(minutes, longest = 1440) {
  if (minutes !== minutes) return "more than " + longest / 60 + " hours";
  const rounded = Math.round(minutes), hours = Math.floor(rounded / 60), rest = rounded % 60, plural = (count, word) => count + " " + word + (count === 1 ? "" : "s");
  return [hours ? plural(hours, "hour") : "", rest || !hours ? plural(rest, "minute") : ""].filter(Boolean).join(" ");
}
const listed = (words) => (words.length < 2 ? words.join("") : words.slice(0, -1).join(", ") + " and " + words[words.length - 1]);
// The value that half of the entries do not exceed; no connection counts as longer than everything.
function middleOf(values) { const sorted = values.map((value) => (value === value ? value : Infinity)).sort((one, other) => one - other), found = sorted[(sorted.length - 1) >> 1]; return found === Infinity ? NaN : found; }

// How far a limit reaches in each direction: up to the first stretch where the typical inhabited tile takes longer. A stretch is 10 km
// long, or longer where there are few tiles (zoomed out only one in 49 is there). km 0: too few tiles near the places to say it.
function reachesOf(rings, limit) {
  return rings.map((ring) => {
    let reached = 0;
    for (let from = 0; from < MOST; from++) {
      let to = from, values = []; while (to < MOST && (to < from + 2 || values.length < LEAST_TILES)) { if (ring[to]) values = values.concat(ring[to]); to++; }
      if (values.length < LEAST_TILES) break;             // the view, the land or the inhabited tiles end before the time does
      if (!(middleOf(values) <= limit)) return { km: !from && to > 4 ? 0 : Math.round((from + to) / 2) * STEP, isEnd: false };
      reached = to;
    }
    return { km: reached * STEP, isEnd: true };
  });
}
function reachSentence(limit, reaches) {
  const known = reaches.map((reach, number) => ({ ...reach, name: DIRECTIONS[number] })).filter(({ km }) => km > 0); if (known.length < 3) return "";
  const time = spokenTime(limit), open = known.filter(({ isEnd }) => isEnd), closed = known.filter(({ isEnd }) => !isEnd).sort((one, other) => other.km - one.km);
  if (!closed.length) return "Within " + time + " you reach the edge of the view in every direction.";
  const parts = [], far = closed[0].km, near = closed[closed.length - 1].km, names = (km) => listed(closed.filter((one) => one.km === km).map(({ name }) => name));
  parts.push(far - near <= STEP ? (open.length ? "elsewhere " : "in every direction ") + "about " + far + " kilometres" : "furthest to the " + names(far) + ", about " + far + " kilometres, and least to the " + names(near) + ", about " + near + " kilometres");
  if (open.length) parts.unshift("to the edge of the view or the land in the " + listed(open.map(({ name }) => name)));
  return "Within " + time + " you get " + parts.join("; ") + ".";
}

const PARTS = ["northwest", "north", "northeast", "west", "middle", "east", "southwest", "south", "southeast"];

export function describe({ each, box, middle, isOnePlace = true, towns, differenceTo = NaN, longest = 1440 }) {
  const { west, east, south, north } = box, isCompared = differenceTo === differenceTo, narrow = Math.cos((south + north) / 2 * Math.PI / 180) * DEGREE;
  const reachFrom = middle && !isCompared && middle[0] > south && middle[0] < north && middle[1] > west && middle[1] < east ? middle : null;
  const rings = DIRECTIONS.map(() => []), parts = PARTS.map(() => []), counts = new Float64Array(longest / 5 + 1); let all = 0;
  // Towns are found by a grid, so that not every tile is compared with every town.
  const cells = new Map(), key = (latitude, longitude) => Math.floor(latitude * 10) + "|" + Math.floor(longitude * 10), found = towns.map(() => null), sizes = new Float64Array(towns.length);
  towns.forEach(({ latitude, longitude }, number) => { for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) { const cell = key(latitude + y / 10, longitude + x / 10); if (!cells.has(cell)) cells.set(cell, []); cells.get(cell).push(number); } });
  each((latitude, longitude, residents, minutes) => {
    if (residents < LEAST_RESIDENTS) return;
    all += residents; if (minutes === minutes) counts[Math.min(counts.length - 1, Math.floor(minutes / 5))] += residents;
    if (reachFrom) {
      const up = (latitude - reachFrom[0]) * DEGREE, right = (longitude - reachFrom[1]) * narrow, ring = Math.floor(Math.hypot(up, right) / STEP);
      if (ring < MOST) { const own = rings[(Math.round(Math.atan2(right, up) / (Math.PI / 4)) + 8) % 8]; (own[ring] || (own[ring] = [])).push(minutes); }
    } else parts[3 * Math.min(2, Math.floor(3 * (north - latitude) / (north - south))) + Math.min(2, Math.floor(3 * (longitude - west) / (east - west)))].push(minutes);
    for (const number of cells.get(key(latitude, longitude)) || []) {
      const town = towns[number], distance = Math.hypot((latitude - town.latitude) * DEGREE, (longitude - town.longitude) * DEGREE * Math.cos(latitude * Math.PI / 180));
      if (distance <= CITY_RADIUS) sizes[number] += residents;
      if (distance <= TOWN_RADIUS) (found[number] || (found[number] = [])).push(minutes);
    }
  });
  if (!all) return { sentences: ["Nobody lives in the part of the map in view."], lists: [] };
  const text = (minutes) => { if (!isCompared || minutes !== minutes) return spokenTime(minutes, longest); const difference = Math.round(minutes - differenceTo); return !difference ? "the same" : spokenTime(Math.abs(difference)) + (difference < 0 ? " quicker" : " slower"); };
  const sentences = [], lists = [];
  if (!isCompared) {
    const share = (wanted) => { let sum = 0; for (let step = 0; step < counts.length; step++) { sum += counts[step]; if (sum >= wanted * all) return (step + 1) * 5; } return NaN; }, half = share(0.5), most = share(0.9);
    sentences.push(half === half ? "Half of the residents in view are within " + spokenTime(half) + (most === most ? ", nine in ten within " + spokenTime(most) : "") + "." : "More than half of the residents in view have no connection within " + longest / 60 + " hours.");
  }
  if (reachFrom) {
    const said = LIMITS.map((limit) => [limit, reachesOf(rings, limit)]).filter(([, reaches]) => reaches.filter(({ km }) => km).length > 5 && reaches.some(({ km, isEnd }) => km > 2 * STEP && !isEnd)).slice(0, 2);
    if (said.length && !isOnePlace) sentences.push("Distances are from the middle of your places.");
    for (const [limit, reaches] of said) sentences.push(reachSentence(limit, reaches));
  } else lists.push({ heading: "Typical in each part of the view:", entries: PARTS.map((name, number) => [name, parts[number]]).filter(([, values]) => values.length >= LEAST_TILES).map(([name, values]) => [name[0].toUpperCase() + name.slice(1), text(middleOf(values))]) });
  // Large towns first, and none close to one already named, measured by the size of the view.
  const apart = Math.max(2 * TOWN_RADIUS, Math.min(60, (north - south) * DEGREE / 12)), named = [];
  for (const number of [...towns.keys()].filter((one) => found[one]).sort((one, other) => sizes[other] - sizes[one])) {
    if (named.length === MOST_TOWNS) break; const { name, latitude, longitude } = towns[number];
    if (named.some((one) => Math.hypot((one.latitude - latitude) * DEGREE, (one.longitude - longitude) * narrow) < apart)) continue;
    named.push({ name, latitude, longitude, minutes: middleOf(found[number]) });
  }
  lists.push({ heading: "Larger towns in view, by size, not by time:", areNames: true, entries: named.map(({ name, minutes }) => [name, text(minutes)]) });
  return { sentences: sentences.filter(Boolean), lists: lists.filter(({ entries }) => entries.length) };
}
