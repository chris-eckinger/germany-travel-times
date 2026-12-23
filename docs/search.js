// Finding a place by its name: the address search of Photon, and the site's own station names when Photon does not answer.
import { settings } from "./settings.js?v=07e4f6147a";
import { fetchDataFile, readContainerDirectory, unpackStream } from "./data.js?v=07e4f6147a";

const earlierAnswers = new Map();          // question -> results, so that no question is sent twice
let lastRequestAt = -Infinity, runningRequest = null, photonFailedAt = -Infinity;

const simplified = (text) => text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ß/g, "ss").replace(/[^a-z0-9]+/g, " ").trim();
const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

// Turns an answer in Photon's GeoJSON format into the page's results. Only results in the countries of the site are kept.
export function resultsOfPhotonAnswer(answer, countryCodes = ["DE"]) {
  const results = [];
  for (const feature of (answer && answer.features) || []) {
    const properties = feature.properties || {}, coordinates = feature.geometry && feature.geometry.coordinates;
    if (!coordinates || (properties.countrycode && !countryCodes.includes(properties.countrycode.toUpperCase()))) continue;
    const street = [properties.street, properties.housenumber].filter(Boolean).join(" ");
    const label = properties.name || street || properties.city || "Unnamed";
    const town = [properties.postcode, properties.city || properties.town || properties.village].filter(Boolean).join(" ");
    const detail = [properties.name && street, properties.district, town !== label ? town : "", properties.state].filter(Boolean).filter((part, index, parts) => parts.indexOf(part) === index && part !== label).join(", ");
    results.push({ label, detail, longitude: coordinates[0], latitude: coordinates[1] });
  }
  return results;
}

// Returns the results, or undefined when the question was replaced by a newer one while it waited for its turn.
async function askPhoton(question, mapCentre, isStillWanted, area) {
  const key = simplified(question) + "|" + area.countryCodes.join();
  if (earlierAnswers.has(key)) return earlierAnswers.get(key);
  const turn = Math.max(performance.now(), lastRequestAt + settings.searchSpacingMilliseconds);   // at most one request per second
  if (turn > performance.now()) await wait(turn - performance.now());
  if (!isStillWanted()) return undefined;
  lastRequestAt = performance.now();
  const address = new URL(settings.searchAddress);
  address.searchParams.set("q", question); address.searchParams.set("lang", settings.searchLanguage);
  address.searchParams.set("limit", String(settings.searchResultCount)); address.searchParams.set("bbox", area.box);
  if (mapCentre) { address.searchParams.set("lat", mapCentre.latitude.toFixed(2)); address.searchParams.set("lon", mapCentre.longitude.toFixed(2)); }
  const control = new AbortController(), timer = setTimeout(() => control.abort(), settings.searchWaitMilliseconds);
  try {
    // No cookies, no referrer: the search service learns the question and nothing about the page the visitor is on.
    const response = await fetch(address, { signal: control.signal, credentials: "omit", referrerPolicy: "no-referrer" });
    if (!response.ok) throw new Error("status " + response.status);
    const results = resultsOfPhotonAnswer(await response.json(), area.countryCodes);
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
  for (const part of countries.parts) lists.push(await stationsOfFile(part.stations.file));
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

// Stations whose name holds every word of the question. Train stations and names that start with the question come first.
export function searchStations(stations, question, isInGermany) {
  const words = simplified(question).split(" ").filter(Boolean);
  if (!words.length) return [];
  if (!stations.simplifiedNames) { stations.simplifiedNames = new Array(stations.count); for (let station = 0; station < stations.count; station++) stations.simplifiedNames[station] = simplified(stations.nameOf(station)); }
  const found = [], whole = words.join(" ");
  for (let station = 0; station < stations.count; station++) {
    const name = stations.simplifiedNames[station];
    if (!words.every((word) => name.includes(word))) continue;
    const score = (name.startsWith(whole) ? 0 : name.startsWith(words[0]) ? 1 : 2) * 2 + (stations.trainStation[station] ? 0 : 1) + name.length / 1000;
    found.push([score, station]);
  }
  found.sort((first, second) => first[0] - second[0]);
  const results = [], seen = new Set();
  for (const [, station] of found) {
    const latitude = stations.latitudeE7[station] / 1e7, longitude = stations.longitudeE7[station] / 1e7, name = stations.nameOf(station);
    if (stations.canonical && stations.canonical[station] !== station) continue;         // listed under its other number
    if (seen.has(name) || !isInGermany(latitude, longitude)) continue;
    seen.add(name);
    results.push({ label: name, detail: stations.trainStation[station] ? "train station" : "stop", latitude, longitude });
    if (results.length >= settings.searchResultCount) break;
  }
  return results;
}

// One search. Returns { source: "photon" or "stations", results }, or null when a newer search has replaced this one.
// area: { countryCodes, box }: where to search. loadNames(): the station names.
// prepare(results): loads what isInGermany needs to judge these results.
export async function search(question, mapCentre, loadNames, isInGermany, area, prepare) {
  const ticket = (runningRequest = {});
  let results = null;
  if (performance.now() - photonFailedAt > settings.searchRetryAfterFailureMilliseconds) {
    try { results = await askPhoton(question, mapCentre, () => ticket === runningRequest, area); } catch (error) { photonFailedAt = performance.now(); }
  }
  if (ticket !== runningRequest) return null;
  if (results) {
    await prepare(results);
    if (ticket !== runningRequest) return null;
    return { source: "photon", results: results.filter((result) => isInGermany(result.latitude, result.longitude)) };
  }
  const stations = await loadNames();
  await prepare(searchStations(stations, question, () => true));
  if (ticket !== runningRequest) return null;
  return { source: "stations", results: searchStations(stations, question, isInGermany) };
}
