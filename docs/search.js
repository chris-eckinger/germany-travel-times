// Finding a place by its name: the address search of Photon, and the site's own station names when Photon does not answer.
import { settings } from "./settings.js?v=e6e8dd271c";
import { fetchDataFile, readContainerDirectory, unpackStream } from "./data.js?v=e6e8dd271c";

const earlierAnswers = new Map();          // question -> results, so that no question is sent twice
let lastRequestAt = -Infinity, runningRequest = null, photonFailedAt = -Infinity;

const simplified = (text) => text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ß/g, "ss").replace(/[^a-z0-9]+/g, " ").trim();
const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

// What a result is, in one word: so that a city, a street and a stop of the same name can be told apart.
function kindOf({ osm_key: key, osm_value: value, type }) {
  if (key === "place" && ["city", "town", "village", "hamlet", "suburb", "island"].includes(value)) return value;
  if (key === "railway" || key === "public_transport" || value === "bus_stop") return value === "station" || value === "halt" ? "station" : "stop";
  if (type === "street") return "street";
  return "";
}
// Turns an answer in Photon's GeoJSON format into the page's results. Only results in the countries of the site are kept.
// A city or town with exactly the name asked for comes first; otherwise Photon's order stays. The same thing twice (the
// pieces of one street) is shown once.
export function resultsOfPhotonAnswer(answer, countryCodes = ["DE"], question = "") {
  const results = [], seen = new Set(), wanted = simplified(question);
  for (const feature of (answer && answer.features) || []) {
    const properties = feature.properties || {}, coordinates = feature.geometry && feature.geometry.coordinates;
    if (!coordinates || (properties.countrycode && !countryCodes.includes(properties.countrycode.toUpperCase()))) continue;
    const street = [properties.street, properties.housenumber].filter(Boolean).join(" ");
    const label = properties.name || street || properties.city || "Unnamed";
    const town = [properties.postcode, properties.city || properties.town || properties.village].filter(Boolean).join(" ");
    const place = [properties.name && street, properties.district, town !== label ? town : "", properties.state !== properties.country && properties.state].filter(Boolean).filter((part, index, parts) => parts.indexOf(part) === index && part !== label).join(", ");
    const kind = kindOf(properties), detail = [kind, place].filter(Boolean).join(" · "), mark = [label, detail, properties.countrycode].join("|");
    if (seen.has(mark)) continue;
    seen.add(mark);
    results.push({ label, detail, country: properties.country || "", isTheCity: Boolean(wanted) && (kind === "city" || kind === "town") && simplified(label) === wanted, longitude: coordinates[0], latitude: coordinates[1] });
  }
  return results.sort((first, second) => Number(second.isTheCity) - Number(first.isTheCity));
}

// Returns the results, or undefined when the question was replaced by a newer one while it waited for its turn.
async function askPhoton(asked, mapCentre, isStillWanted, area) {
  const question = settings.searchOtherNames[simplified(asked)] || asked;
  const key = simplified(question) + "|" + area.countryCodes.join();
  if (earlierAnswers.has(key)) return earlierAnswers.get(key);
  const turn = Math.max(performance.now(), lastRequestAt + settings.searchSpacingMilliseconds);   // at most one request per second
  if (turn > performance.now()) await wait(turn - performance.now());
  if (!isStillWanted()) return undefined;
  lastRequestAt = performance.now();
  const address = new URL(settings.searchAddress);
  address.searchParams.set("q", question); address.searchParams.set("lang", settings.searchLanguage);
  address.searchParams.set("limit", String(settings.searchAskCount)); address.searchParams.set("bbox", area.box);
  if (mapCentre) { address.searchParams.set("lat", mapCentre.latitude.toFixed(2)); address.searchParams.set("lon", mapCentre.longitude.toFixed(2)); }
  const control = new AbortController(), timer = setTimeout(() => control.abort(), settings.searchWaitMilliseconds);
  try {
    // No cookies, no referrer: the search service learns the question and nothing about the page the visitor is on.
    const response = await fetch(address, { signal: control.signal, credentials: "omit", referrerPolicy: "no-referrer" });
    if (!response.ok) throw new Error("status " + response.status);
    const results = resultsOfPhotonAnswer(await response.json(), area.countryCodes, question);
    earlierAnswers.set(key, results);
    return results;
  } finally { clearTimeout(timer); }
}

// ---- the site's own station names ----
let stationsPromise = null;
// countries, canonical: the other countries in use and the numbers their stations go by (countries.js), if any.
export function loadStations(manifest, countries, canonical) {
  if (!stationsPromise) stationsPromise = joinedStations(manifest, countries, canonical);
  return stationsPromise;
}
async function joinedStations(manifest, countries, canonical) {
  const home = await stationsOfFile(manifest.stations.file.file);
  if (!countries) return home;
  const lists = [home];
  for (const feed of countries.feeds) lists.push(await stationsOfFile(feed.stations.file));
  const joined = { count: countries.stationCount, simplifiedNames: null, canonical };
  for (const name of ["latitudeE7", "longitudeE7", "trainStation"]) { joined[name] = new home[name].constructor(joined.count); let first = 0; for (const list of lists) { joined[name].set(list[name], first); first += list.count; } }
  joined.nameOf = (station) => { let list = 0; while (station >= lists[list].count) station -= lists[list++].count; return lists[list].nameOf(station); };
  return joined;
}
async function stationsOfFile(file) {
  const container = readContainerDirectory(await fetchDataFile(file));
  const [latitudeE7, longitudeE7, trainStation, nameOffsets, nameBytes] = await Promise.all(["latitude_e7", "longitude_e7", "train_station", "name_offsets", "names_utf8"].map((name) => unpackStream(container, name)));
  // Names stay packed as bytes and are unpacked one by one when asked for: a list of 247,000 texts would cost about 60 MB.
  const decoder = new TextDecoder(), count = latitudeE7.length;
  const nameOf = (station) => decoder.decode(nameBytes.subarray(nameOffsets[station], nameOffsets[station + 1]));
  return { count, latitudeE7, longitudeE7, trainStation, nameOf, simplifiedNames: null };
}

// A town's main station, in the languages of the map; and the points on a border line that some timetables carry as stations.
const MAIN_STATION = /\b(hbf|hauptbahnhof|centraal|central|centrale|centralstation|hl n|hlavni nadrazi|hlavna stanica|hovedbanegard|rautatieasema)\b/, BORDER_POINT = /\bgr$/;
// Stations whose name holds every word of the question. Names that start with the question come first, among them the main station, then other train stations.
export function searchStations(stations, question, isOnMap) {
  const words = simplified(question).split(" ").filter(Boolean);
  if (!words.length) return [];
  if (!stations.simplifiedNames) { stations.simplifiedNames = new Array(stations.count); for (let station = 0; station < stations.count; station++) stations.simplifiedNames[station] = simplified(stations.nameOf(station)); }
  // "Köln Hauptbahnhof" also finds "Köln Hbf", and the other way round: timetables write both.
  const OTHER_SPELLING = { hauptbahnhof: "hbf", hbf: "hauptbahnhof" };
  const found = [], wholes = [words.join(" "), words.map((word) => OTHER_SPELLING[word] || word).join(" ")];
  for (let station = 0; station < stations.count; station++) {
    const name = stations.simplifiedNames[station];
    if (!words.every((word) => name.includes(word) || (OTHER_SPELLING[word] && name.includes(OTHER_SPELLING[word])))) continue;
    const score = (wholes.some((whole) => name.startsWith(whole)) ? 0 : name.startsWith(words[0]) ? 1 : 2) * 2 + (stations.trainStation[station] ? (MAIN_STATION.test(name) ? -0.5 : BORDER_POINT.test(name) ? 0.9 : 0) : 1) + name.length / 1000;
    found.push([score, station]);
  }
  found.sort((first, second) => first[0] - second[0]);
  const results = [], seen = new Set();
  for (const [, station] of found) {
    const latitude = stations.latitudeE7[station] / 1e7, longitude = stations.longitudeE7[station] / 1e7, name = stations.nameOf(station);
    if (stations.canonical && stations.canonical[station] !== station) continue;         // listed under its other number
    if (seen.has(name) || !isOnMap(latitude, longitude)) continue;
    seen.add(name);
    results.push({ label: name, detail: stations.trainStation[station] ? "train station" : "stop", latitude, longitude });
    if (results.length >= settings.searchResultCount) break;
  }
  return results;
}

// One search. Returns { source: "photon" or "stations", results }, or null when a newer search has replaced this one.
// area: { countryCodes, box }: where to search. loadNames(): the station names.
// prepare(results): loads what isOnMap needs to judge these results.
export async function search(question, mapCentre, loadNames, isOnMap, area, prepare) {
  const ticket = (runningRequest = {});
  let results = null;
  if (performance.now() - photonFailedAt > settings.searchRetryAfterFailureMilliseconds) {
    // One request that breaks off says little: only after a second one do the station names answer.
    for (let attempt = 0; attempt < 2 && !results && ticket === runningRequest; attempt++) {
      if (attempt) await wait(settings.searchSecondTryMilliseconds);
      try { results = await askPhoton(question, mapCentre, () => ticket === runningRequest, area); } catch (error) { if (attempt) photonFailedAt = performance.now(); }
    }
  }
  if (ticket !== runningRequest) return null;
  if (results) {
    await prepare(results);
    if (ticket !== runningRequest) return null;
    return { source: "photon", results: results.filter((result) => isOnMap(result.latitude, result.longitude)).slice(0, settings.searchResultCount) };
  }
  const stations = await loadNames();
  await prepare(searchStations(stations, question, () => true));
  if (ticket !== runningRequest) return null;
  return { source: "stations", results: searchStations(stations, question, isOnMap) };
}
