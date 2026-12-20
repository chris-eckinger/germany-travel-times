// Finding a place by its name: the address search of Photon, and the site's own station names when Photon does not answer.
import { settings } from "./settings.js?v=7d2fb3afd5";
import { fetchDataFile, readContainerDirectory, unpackStream } from "./data.js?v=7d2fb3afd5";

const earlierAnswers = new Map();          // question -> results, so that no question is sent twice
let lastRequestAt = -Infinity, runningRequest = null, photonFailedAt = -Infinity;

const simplified = (text) => text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ß/g, "ss").replace(/[^a-z0-9]+/g, " ").trim();
const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

// Turns an answer in Photon's GeoJSON format into the page's results. Only results inside Germany are kept.
export function resultsOfPhotonAnswer(answer) {
  const results = [];
  for (const feature of (answer && answer.features) || []) {
    const properties = feature.properties || {}, coordinates = feature.geometry && feature.geometry.coordinates;
    if (!coordinates || (properties.countrycode && properties.countrycode.toUpperCase() !== "DE")) continue;
    const street = [properties.street, properties.housenumber].filter(Boolean).join(" ");
    const label = properties.name || street || properties.city || "Unnamed";
    const town = [properties.postcode, properties.city || properties.town || properties.village].filter(Boolean).join(" ");
    const detail = [properties.name && street, properties.district, town !== label ? town : "", properties.state].filter(Boolean).filter((part, index, parts) => parts.indexOf(part) === index && part !== label).join(", ");
    results.push({ label, detail, longitude: coordinates[0], latitude: coordinates[1] });
  }
  return results;
}

// Returns the results, or undefined when the question was replaced by a newer one while it waited for its turn.
async function askPhoton(question, mapCentre, isStillWanted) {
  const key = simplified(question);
  if (earlierAnswers.has(key)) return earlierAnswers.get(key);
  const turn = Math.max(performance.now(), lastRequestAt + settings.searchSpacingMilliseconds);   // at most one request per second
  if (turn > performance.now()) await wait(turn - performance.now());
  if (!isStillWanted()) return undefined;
  lastRequestAt = performance.now();
  const address = new URL(settings.searchAddress);
  address.searchParams.set("q", question); address.searchParams.set("lang", settings.searchLanguage);
  address.searchParams.set("limit", String(settings.searchResultCount)); address.searchParams.set("bbox", settings.searchBoundingBox);
  if (mapCentre) { address.searchParams.set("lat", mapCentre.latitude.toFixed(2)); address.searchParams.set("lon", mapCentre.longitude.toFixed(2)); }
  const control = new AbortController(), timer = setTimeout(() => control.abort(), settings.searchWaitMilliseconds);
  try {
    // No cookies, no referrer: the search service learns the question and nothing about the page the visitor is on.
    const response = await fetch(address, { signal: control.signal, credentials: "omit", referrerPolicy: "no-referrer" });
    if (!response.ok) throw new Error("status " + response.status);
    const results = resultsOfPhotonAnswer(await response.json());
    earlierAnswers.set(key, results);
    return results;
  } finally { clearTimeout(timer); }
}

// ---- the site's own station names ----
let stationsPromise = null;
export function loadStations(manifest) {
  if (!stationsPromise) stationsPromise = (async () => {
    const container = readContainerDirectory(await fetchDataFile(manifest.stations.file.file));
    const [latitudeE7, longitudeE7, trainStation, nameOffsets, nameBytes] = await Promise.all(["latitude_e7", "longitude_e7", "train_station", "name_offsets", "names_utf8"].map((name) => unpackStream(container, name)));
    // Names stay packed as bytes and are unpacked one by one when asked for: a list of 247,000 texts would cost about 60 MB.
    const decoder = new TextDecoder(), count = latitudeE7.length;
    const nameOf = (station) => decoder.decode(nameBytes.subarray(nameOffsets[station], nameOffsets[station + 1]));
    return { count, latitudeE7, longitudeE7, trainStation, nameOf, simplifiedNames: null };
  })();
  return stationsPromise;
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
    if (seen.has(name) || !isInGermany(latitude, longitude)) continue;
    seen.add(name);
    results.push({ label: name, detail: stations.trainStation[station] ? "train station" : "stop", latitude, longitude });
    if (results.length >= settings.searchResultCount) break;
  }
  return results;
}

// One search. Returns { source: "photon" or "stations", results }, or null when a newer search has replaced this one.
export async function search(question, mapCentre, manifest, isInGermany) {
  const ticket = (runningRequest = {});
  let results = null;
  if (performance.now() - photonFailedAt > settings.searchRetryAfterFailureMilliseconds) {
    try { results = await askPhoton(question, mapCentre, () => ticket === runningRequest); } catch (error) { photonFailedAt = performance.now(); }
  }
  if (ticket !== runningRequest) return null;
  if (results) return { source: "photon", results: results.filter((result) => isInGermany(result.latitude, result.longitude)) };
  const stations = await loadStations(manifest);
  if (ticket !== runningRequest) return null;
  return { source: "stations", results: searchStations(stations, question, isInGermany) };
}
