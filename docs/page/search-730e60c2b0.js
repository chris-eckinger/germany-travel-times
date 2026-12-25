// Finding a place by its name: the address search of Photon, and the site's own station names when Photon does not answer.
import { settings } from "./settings-730e60c2b0.js?v=730e60c2b0";
import { LETTERS, completeNames, namesInSteps, tolerantSearchInSteps } from "./typing-730e60c2b0.js?v=730e60c2b0";
import { TOWN_NAMES } from "./townnames-730e60c2b0.js?v=730e60c2b0";
import { inLatinLetters } from "./scripts-730e60c2b0.js?v=730e60c2b0";
import { downloadJson, fetchDataFile, readContainerDirectory, unpackStream } from "./data-730e60c2b0.js?v=730e60c2b0";

const earlierAnswers = new Map();          // question -> results, so that no question is sent twice
let lastRequestAt = -Infinity, runningRequest = null, photonFailedAt = -Infinity;

export const simplified = (text) => text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[ßøæœłđðþı]/g, (letter) => LETTERS[letter]).replace(/[^a-z0-9]+/g, " ").trim();
// A town's main station, in the languages of the map and of the countries around it. Where no name says it (London, Madrid), the number of trains decides (townsFirst).
const MAIN_STATION = /\b(hbf|hauptbahnhof|centraal|central|centrale|centralstation|hl n|hl st|hlavni nadrazi|hlavna stanica|hovedbanegard|rautatieasema|hb|sentralstasjon|glown[ya]|centralna|fabryczna|glavni kolodvor|glavna|c le|termini|porta nuova|keleti|basel sbb)\b/, ASKS_FOR_MAIN = /\b(hbf|hauptbahnhof)\b/;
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
    // An address or a street also says its parts: what is passed on leaves out the house number (sharednames.js).
    const townName = properties.city || properties.town || properties.village || properties.county || "", isAddress = properties.type === "street" || (!properties.name && Boolean(street));
    const city = properties.city || properties.town || properties.village || "";
    results.push({ label, detail, apart: city && city !== label ? { town: city } : { region: properties.state || properties.country || "" }, ...(isAddress ? { near: { town: townName, district: properties.district || "", street: properties.street || properties.name || "", number: properties.housenumber || "" } } : {}), country: properties.country || "", isTheCity: Boolean(wanted) && (kind === "city" || kind === "town") && simplified(label) === wanted, longitude: coordinates[0], latitude: coordinates[1] });
  }
  if (ASKS_FOR_MAIN.test(wanted)) return mainStationFirst(results, wanted);
  return results.sort((first, second) => Number(second.isTheCity) - Number(first.isTheCity));
}

// Asked for "München Hbf": the station itself comes first; its platforms and stops of the same name are not listed again.
function mainStationFirst(results, wanted) {
  const alike = (text) => simplified(text).replace(/\bhauptbahnhof\b/g, "hbf"), words = alike(wanted).split(" ");
  const isMain = (result) => { const name = alike(result.label); return result.detail.startsWith("station") && MAIN_STATION.test(name) && words.every((word) => (name + " " + alike(result.detail)).includes(word)); };
  const stations = [];
  for (const result of results.filter(isMain)) if (!stations.some((station) => isNear(station, result))) stations.push(result);
  return [...stations, ...results.filter((result) => !isMain(result) && !(/^(stop|station)\b/.test(result.detail) && alike(result.label).includes("hbf") && stations.some((station) => isNear(station, result))))];
}
const isNear = (one, other) => Math.abs(one.latitude - other.latitude) < 0.005 && Math.abs(one.longitude - other.longitude) < 0.008;      // about 500 m

// The town somebody most likely means, the first hit of all, if that is a town. The page says so when it has no timetables there. Without a word about it
// "Zürich" would bring a hamlet in Sweden, and nobody learns that Switzerland is missing. Question -> { town, country, latitude, longitude, isElsewhere }: elsewhere is a country without any.
const townsMeant = new Map();
export const townMeant = (question) => townsMeant.get(simplified(settings.searchOtherNames[simplified(question)] || question)) || null;
function noteTownMeant(answer, countryCodes, question) {
  const first = ((answer && answer.features) || [])[0], { name, country, countrycode, osm_key: key, osm_value: value } = (first && first.properties) || {};
  if (name && country && countrycode && first.geometry && key === "place" && ["city", "town"].includes(value)) townsMeant.set(simplified(question), { town: name, country, longitude: first.geometry.coordinates[0], latitude: first.geometry.coordinates[1], isElsewhere: !countryCodes.includes(countrycode.toUpperCase()) });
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
    const found = await response.json(), results = resultsOfPhotonAnswer(found, area.countryCodes, question);
    noteTownMeant(found, area.countryCodes, question);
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
  const sets = countries ? countries.sets.map((set) => `trains-set-${set.key}.json`) : [];
  const trains = Object.assign({}, ...(await Promise.all(["trains.json", ...sets].map((file) => downloadJson(file).catch(() => ({}))))));      // without them the shortest names come first
  const [home, cities] = await Promise.all([stationsOfFile(manifest.stations.file.file, trains), loadCities()]);
  if (!countries) return { ...home, cities };
  const lists = [home];
  for (const feed of countries.feeds) lists.push(await stationsOfFile(feed.stations.file, trains));
  const joined = { count: countries.stationCount, simplifiedNames: null, canonical, cities, packedNames: lists.flatMap((list) => list.packedNames) };
  for (const name of ["latitudeE7", "longitudeE7", "trainStation", "trains"]) { joined[name] = new home[name].constructor(joined.count); let first = 0; for (const list of lists) { joined[name].set(list[name], first); first += list.count; } }
  joined.nameOf = (station) => { let list = 0; while (station >= lists[list].count) station -= lists[list++].count; return lists[list].nameOf(station); };
  return joined;
}
async function stationsOfFile(file, trainsOfFiles) {
  const container = readContainerDirectory(await fetchDataFile(file));
  const [latitudeE7, longitudeE7, trainStation, nameOffsets, nameBytes] = await Promise.all(["latitude_e7", "longitude_e7", "train_station", "name_offsets", "names_utf8"].map((name) => unpackStream(container, name)));
  // Names stay packed as bytes and are unpacked one by one when asked for: a list of 247,000 texts would cost about 60 MB.
  const decoder = new TextDecoder(), count = latitudeE7.length;
  const nameOf = (station) => decoder.decode(nameBytes.subarray(nameOffsets[station], nameOffsets[station + 1]));
  return { count, latitudeE7, longitudeE7, trainStation, trains: trainsOf(trainStation, trainsOfFiles[file]), nameOf, simplifiedNames: null, packedNames: [[nameOffsets, nameBytes]] };
}

// The trains a weekday of every station, 8 * log2(trains + 1), from trains.json and trains-set-*.json (prototype/trains_per_station.py): one byte per train station, in their order.
function trainsOf(trainStation, text) {
  const trains = new Uint8Array(trainStation.length); if (!text) return trains;
  const marks = atob(text); let next = 0;
  for (let station = 0; station < trains.length; station++) if (trainStation[station]) trains[station] = marks.charCodeAt(next++) || 0;
  return next === marks.length ? trains : trains.fill(0);                  // not made for this list
}

// The train stations of all countries in a few small files (prototype/trains_per_station.py): all that is needed beside an answer of the address search and while it
// is slow. The large files are for the stops, when the address search does not answer.
let trainStationsPromise = null;
export function loadTrainStations() {
  return (trainStationsPromise = trainStationsPromise || (async () => {
    const [first, cities] = await Promise.all([downloadJson("trainstations.json"), loadCities()]), others = await Promise.all(first.others.map((file) => downloadJson(file).catch(() => { trainStationsPromise = null; return null; })));      // one is missing: go on without it, the next search asks again
    const parts = [first, ...others].filter(Boolean), names = parts.flatMap((part) => part.names.split("\n")), marks = parts.map((part) => atob(part.trains)).join("");
    const degrees = (field) => Int32Array.from(parts.flatMap((part) => part[field]), (value) => value * 1e3);
    return { count: names.length, latitudeE7: degrees("latitudes"), longitudeE7: degrees("longitudes"), trainStation: new Uint8Array(names.length).fill(1), trains: Uint8Array.from(marks, (mark) => mark.charCodeAt(0)), nameOf: (station) => names[station], simplifiedNames: null, canonical: null, cities };
  })().catch((error) => { trainStationsPromise = null; throw error; }));
}

// All names as the search compares them, worked out in steps, once: name by name in one go the page would stand still for seconds.
function prepareNames(stations) {
  return stations.namesComing || (stations.namesComing = (async () => {
    const names = [];
    for (const [offsets, bytes] of stations.packedNames) await namesInSteps(offsets, bytes, names);
    stations.simplifiedNames = completeNames(names, (station) => simplified(fullNameOf(stations, station)));
  })());
}

const BORDER_POINT = /\bgr$/;              // the points on a border line that some timetables carry as stations
// The words for an airport and for a railway station in the languages of the map, as simplified() writes them.
const AIRPORT_WORDS = ["airport", "flughafen", "aeroport", "aeroporto", "aeropuerto", "lufthavn", "flygplats", "luchthaven", "lentoasema", "lennujaam", "lidosta", "oro uostas", "letiste", "letisko", "letalisce", "aeroportul", "flugvollur"], ANY_AIRPORT = "anyairport";
const AIRPORT = new RegExp("\\b(international )?(" + AIRPORT_WORDS.join("|") + ")( (de|du|di|d))?\\b");
const STATION_IN_WORDS = new RegExp("\\b(" + ["((central|main) )?((railway|train|rail) )?station( (de|centraal|centrale))?", "(centraal|central) station", "treinstation", "hauptbahnhof", "bahnhof", "hbf", "bhf", "bf", "gare( (sncf|centrale))?( (de|du|des|d))?",
  "stazione( (ferroviaria|centrale|fs))?( (di|d))?", "(estacion|estacio)( central)?( (de|del) (tren|trenes|ferrocarril))?( (de|del|d))?", "tren geltokia", "geltokia", "hovedbanegard(en)?", "banegard(en)?", "togstation(en)?", "sentralstasjon(en)?", "(jernbane|tog)?stasjon(en)?",
  "(central|jarnvags|tag)station(en)?", "(paa)?rautatieasema", "juna asema", "asema", "(raudtee)?jaam", "(centrala |dzelzcela )?stacija", "(gelezinkelio )?stotis", "((hlavni|vlakove|zeleznicni) )?nadrazi", "zeleznicni stanice", "((hlavna|zeleznicna|vlakova) )?stanica", "hl (n|st)",
  "(glavna )?(zelezniska )?postaja", "gara( (de|din|centrala))?( nord)?", "staisiun( (na|traenach))?"].join("|") + ")\\b");
// The spellings of a word of the question: "Hbf" and "Hauptbahnhof", "Koeln" and "Köln", "Munich" and "München".
function spellingsOf(word) {
  if (word === ANY_AIRPORT) return Object.assign([...AIRPORT_WORDS], { isWritten: () => true });
  const spellings = new Set([word, simplified(settings.searchTownNames[word] || "")]);
  if (word === "saint" || word === "sainte") spellings.add(word === "saint" ? "st" : "ste"); if (word === "st" || word === "ste") spellings.add(word === "st" ? "saint" : "sainte");
  if (word === "hbf") spellings.add("hauptbahnhof"); if (word === "hauptbahnhof") spellings.add("hbf");
  spellings.delete("");
  const written = spellings.size, umlaut = word.replace(/([aou])e/g, "$1"); spellings.add(umlaut);      // the last one, and only a guess: "Buer" is no "Bür"
  return Object.assign([...spellings], { isWritten: (name) => { let number = 0; for (const spelling of spellings) if (number++ < written && name.includes(spelling)) return true; return false; } });
}
// Words that only say what a station is. Two names that are alike without them, close together, mean the same station:
// "Paris-Gare-de-Lyon" and "Paris Gare de Lyon Hall 1 - 2".
const STATION_WORDS = /\b(hall( \d+)*|estacio(n)?|autobus(os|es)?|tren|gare|routiere|bahnhof|bhf|bf|train|railway|station|stasjon|metro|tram|togbus|u|s|d|de|du|la|le)\b/g;
const meaningOf = (name) => name.replace(/\bsaint(e?)\b/g, "st$1").replace(/\bhauptbahnhof\b/g, "hbf").replace(/\bhl n\b/, "hlavni nadrazi").replace(STATION_WORDS, " ").split(" ").filter(Boolean).sort().join(" ");
// What is left of the name of a town's station without the words for a station and without what stands in brackets: "Limerick (Colbert)" and "Bergen stasjon" are the towns themselves.
const TOWN_ALONE = new RegExp(MAIN_STATION.source, "g"), townAlone = (label) => withoutStationWords(simplified(label.replace(/\([^)]*\)/g, " ")).replace(TOWN_ALONE, " "));
const withoutStationWords = (name) => name.replace(STATION_WORDS, " ").replace(/ +/g, " ").trim();
const FEED_WORDS = /^Estación de tren /;     // before every station of one feed; the railway's own names go first
// The station's name, with the town where the timetable leaves it out, and without words that stand before every name of a feed.
function fullNameOf(stations, station) {
  const name = stations.nameOf(station).replace(FEED_WORDS, "");
  if (!stations.trainStation[station] || !/^(Hauptbahnhof|Connolly)\b/.test(name)) return name;
  const spot = { latitude: stations.latitudeE7[station] / 1e7, longitude: stations.longitudeE7[station] / 1e7 }, town = settings.mainStationsWithoutTown.find((entry) => isNear(entry, spot));
  return town ? town.town + " " + name : name;
}
// Many stops do not name their city ("Marienplatz"): it goes in front, for a tap on the map and for the entries of the search. cities.json holds the outline of
// each city; a stop outside every outline keeps its name, and so does one whose name begins with another city: a wrong city would be worse than none.
export function placeNameOf(stations, station) {
  const name = fullNameOf(stations, station), found = cityBefore(stations, station, name);
  return found ? withCity(name, found) : name;
}
export const withCity = (name, { city, skip }) => city + ", " + name.slice(skip);
// The city to put before this name of the station, and how many letters to leave out at its beginning; null: the name stays.
export function cityBefore(stations, station, name) {
  if (!stations.cities) return null;
  const latitude = stations.latitudeE7[station] / 1e7, longitude = stations.longitudeE7[station] / 1e7, own = " " + wordsOf(name) + " ";
  const near = stations.cities.filter(({ box }) => latitude > box[0] - 0.1 && latitude < box[1] + 0.1 && longitude > box[2] - 0.15 && longitude < box[3] + 0.15);
  if (near.some((city) => city.words.some((word) => own.startsWith(word + " ")))) return null;                       // "Berlin, Schloss Glienicke" beside Potsdam
  const city = near.find((city) => isInside(city.rings, latitude, longitude));
  if (!city || city.words.some((word) => own.includes(word))) return null;
  return { city: city.name, skip: (city.codes.find((code) => name.startsWith(code)) || "").length };                 // "D-Hoferhäuschen": the code already means Düsseldorf
}
// Inside, if a line to the east crosses the rings an odd number of times: a hole is a ring like any other.
function isInside(rings, latitude, longitude) {
  let inside = false;
  for (const ring of rings) for (let at = 0, before = ring.length - 1; at < ring.length; before = at++) {
    const [north, east] = ring[at], [northBefore, eastBefore] = ring[before];
    if (north > latitude !== northBefore > latitude && longitude < east + (eastBefore - east) * (latitude - north) / (northBefore - north)) inside = !inside;
  }
  return inside;
}
const wordsOf = (text) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[ßøæœłđðþı]/g, (letter) => LETTERS[letter]).replace(/[^\p{L}\p{N}]+/gu, " ").trim();
// cities.json: { cities: [[name, [other names], [ring, ...], [codes the timetable writes for it]], ...] }; a ring is a row of thousandths of a degree, latitude and longitude by turns, each as the step
// from the corner before.
export const readCities = (found) => found.cities.map(([name, others, packed, codes = []]) => {
  const rings = packed.map((steps) => { let north = 0, east = 0; const ring = []; for (let at = 0; at < steps.length; at += 2) ring.push([(north += steps[at]) / 1000, (east += steps[at + 1]) / 1000]); return ring; });
  const norths = rings.flat().map(([north]) => north), easts = rings.flat().map(([, east]) => east);
  return { name, rings, codes, box: [Math.min(...norths), Math.max(...norths), Math.min(...easts), Math.max(...easts)], words: [name, ...others].map((one) => " " + wordsOf(one)) };
});
const loadCities = () => downloadJson("cities.json").then(readCities).catch(() => null);                                  // without it the names stay as they are
// Stations whose name holds every word of the question; one entry for a station that has several names. First the main station of the town asked for, then names that
// start with the question, train stations before stops.
// The timetable may write a town without its small words: "Frankfurt am Main" is "Frankfurt (Main)" there. They are left out when nothing is found with them.
const SMALL_WORDS = /\b(an der|ob der|vor der|in der|a d|am|an|in|im|bei)\b/g;
export function searchStations(stations, question, isOnMap, onlyTrains = false) {
  // Meant is a main station, a station of trains whose name holds the question as it was typed, or a stop of exactly this name.
  // "London, Brent Cross West Station" only happens to have the words of "London station".
  const asked = simplified(question), written = stationsSearched(stations, question, isOnMap, onlyTrains), isMeant = (station) => (station.isMain && station.begins)
    || [station.label, station.stopName].map(simplified).some((name) => name === asked || (station.detail.startsWith("train") && (" " + name + " ").includes(" " + asked + " ")));
  if (written.length && written.some(isMeant)) return written;
  const guessed = stationsInOtherWords(stations, asked, isOnMap, onlyTrains), seen = new Set();
  return guessed.length ? [...guessed, ...written].filter((station) => !seen.has(station.id) && seen.add(station.id)).slice(0, settings.searchResultCount) : written;
}
// Few stations have the word in their name: "Göttingen station" and "Göttingen Bf" are only "Göttingen", "Rīgas stacija" is "Rīga Pasažieru". If no
// name holds the whole question, the words for a station in the languages of the map are left out, and the stations of trains are taken whose name begins with the rest as a
// whole word: "Old Station" is not Oldenburg. An airport is looked for under the words of all these languages. isGuess: not the name that was typed.
const JOINED_STATION = /\b(ost|west|nord|sud|stadt)bh?f\b/, NEAR = /^(near|at|bei|am) (the )?|^the /;
const WITH_ENDINGS = /\b(asema|rautatieasema|juna asema|lentoasema|jaam|raudteejaam|lennujaam|stacija|lidosta|stotis|oro uostas)\b/;
const ENDINGS = [[/iaus$/, "ius"], [/iu$/, "iai"], [/io$/, "ys"], [/os$/, "a"], [/o$/, "as"], [/gin$/, "ki"], [/den$/, "ti"], [/run$/, "rku"], [/en$/, ""], [/n$/, ""], [/s$/, ""], [/a$/, ""]];       // Vilniaus, Šiaulių, Klaipėdos, Kauno, Helsingin, Lahden, Turun, Tampereen, Oulun, Rīgas, Tallinna
function stationsInOtherWords(stations, asked, isOnMap, onlyTrains) {
  const plain = (text) => text.replace(/([aou])e/g, "$1"), guess = (found) => found.map((station) => ({ ...station, isGuess: true })), leftOf = (words) => asked.replace(words, " ").replace(NEAR, "").replace(/ +/g, " ").trim();
  const begun = (place) => {
    const names = [place, ownNameOf(place, false), simplified(settings.searchTownNames[place] || "")].filter(Boolean).map((name) => plain(name) + " ");
    const begins = (text) => names.some((name) => (plain(simplified(text)) + " ").startsWith(name)), found = stationsSearched(stations, place, isOnMap, true).filter((station) => begins(station.stopName));
    return [...found.filter((station) => begins(station.label)), ...found.filter((station) => !begins(station.label))];          // "Paris, Luxembourg" after Luxembourg
  };
  const joined = asked.replace(JOINED_STATION, "$1bahnhof"), whole = joined === asked ? [] : stationsSearched(stations, joined, isOnMap, true).filter((station) => station.begins);
  if (whole.length) return whole;
  const isAirport = AIRPORT.test(asked), town = /^gara (de )?nord$/.test(asked) ? "bucuresti nord" : leftOf(isAirport ? AIRPORT : STATION_IN_WORDS);
  if (town.length < 3 || town === asked) return [];
  const search = (place) => (isAirport ? stationsSearched(stations, place + " " + ANY_AIRPORT, isOnMap, onlyTrains) : begun(place));
  const found = search(town);
  if (found.length || !WITH_ENDINGS.test(asked)) return guess(found);
  for (const [ending, own] of ENDINGS) if (ending.test(town)) { const other = search(town.replace(ending, own)); if (other.length) return guess(other); }
  return [];
}
function stationsSearched(stations, question, isOnMap, onlyTrains) {
  const asked = simplified(question), found = stationsAsWritten(stations, asked, isOnMap, onlyTrains), own = ownNameOf(asked, !found.length);
  if (!own) return found;
  const isTyped = (result) => result.detail === "train station" && (simplified(result.label) + " ").startsWith(asked + " ");
  const place = asked.replace(ASKS_FOR_STATION, "").trim();                 // "Bergen Hbf" is not found, but Bergen has a station: then it is not the Dutch name of Mons
  if (!found.length && place && place !== asked && stationsAsWritten(stations, place, isOnMap, true).some((result) => (simplified(result.label) + " ").startsWith(place + " "))) return found;
  // The town the ordinary order puts first stays first: "Bergen" is the Norwegian city, not the village in Bavaria of exactly that name.
  // "Strasburg" is a town in Germany and the Polish name of Strasbourg: stations of exactly this name first, then up to three that begin with it, then one of the other town.
  const bare = own.replace(ASKS_FOR_STATION, "").trim(), there = stationsAsWritten(stations, own, isOnMap, onlyTrains), others = there.length || found.length || bare === own ? there : stationsAsWritten(stations, bare, isOnMap, onlyTrains);
  const typed = found.filter(isTyped), isExact = (result) => simplified(result.label) === asked, lead = found.slice(0, 1).filter((result) => isTyped(result) || (others.length && others[0].id === result.id)), first = [...lead, ...typed.filter(isExact), ...typed.filter((result) => !isExact(result)).slice(0, 3)], seen = new Set();
  return [...first, ...others.slice(0, first.length ? 1 : undefined), ...found, ...others].filter((result) => !seen.has(result.id) && seen.add(result.id)).slice(0, settings.searchResultCount);
}
// The question with the town's own name in place of the one in another language: "strassburg hbf" is "strasbourg hbf". The first letters of such a name count
// only when nothing else is found (guess). Undefined: no such name.
let otherNames = null;
function ownNameOf(asked, guess) {
  if (!otherNames) { otherNames = new Map(); for (const town of TOWN_NAMES.split(";")) { const [own, ...names] = town.split(","); for (const name of names) otherNames.set(name, own); } }
  for (let end = asked.length; end > 0; end = asked.lastIndexOf(" ", end - 1)) { const own = otherNames.get(asked.slice(0, end)); if (own) return own + asked.slice(end); }
  if (guess && asked.length > 3) for (const [name, own] of otherNames) if (name.startsWith(asked)) return own;
  return undefined;
}
function stationsAsWritten(stations, asked, isOnMap, onlyTrains) {
  const without = asked.replace(SMALL_WORDS, " ").replace(/ +/g, " ").trim(), found = stationsNamed(stations, asked, isOnMap, onlyTrains);
  return found.length || without === asked || !without.includes(" ") ? found : stationsNamed(stations, without, isOnMap, onlyTrains);
}
// Letter by letter only the stations that fitted the question before are looked through again: whatever fits a longer word has fitted the shorter one. That
// holds if every word of then has a word now of which each spelling contains one of its spellings, and no city is named; otherwise all are looked through (null).
function amongWhich(stations, words, onlyTrains) {
  const last = stations.lastNamed;
  return last && last.onlyTrains === onlyTrains && last.words.every((before) => words.some((word) => word.every((spelling) => before.some((other) => spelling.includes(other))))) ? last.passed : null;
}
function stationsNamed(stations, question, isOnMap, onlyTrains) {
  const words = question.replace(/^the (?=hague\b)/, "").split(" ").filter(Boolean).map(spellingsOf);
  if (!words.length) return [];
  const names = stations.simplifiedNames || (stations.simplifiedNames = new Array(stations.count));       // filled as they are needed
  const found = [], startsWithWord = (name, word) => word.some((spelling) => name.startsWith(spelling));
  const whole = [0, 1, 2].map((number) => words.map((word) => word[Math.min(number, word.length - 1)]).join(" "));
  const bare = whole.map(withoutStationWords).filter(Boolean);
  const inCities = citiesAsked(stations, whole);
  const passed = [], among = inCities.length ? null : amongWhich(stations, words, onlyTrains), length = among ? among.length : stations.count;
  for (let number = 0; number < length; number++) {
    const station = among ? among[number] : number;
    if (onlyTrains && !stations.trainStation[station]) continue;
    let isAdded = false, name = names[station] === undefined ? (names[station] = simplified(fullNameOf(stations, station))) : names[station];
    if (!words.every((word) => word.some((spelling) => name.includes(spelling)))) {
      const asked = inCities.find(({ city, rest }) => isInBox(city.box, stations, station) && rest.every((word) => word.some((spelling) => name.includes(spelling))));
      const added = asked && cityBefore(stations, station, fullNameOf(stations, station)); if (!added || added.city !== asked.city.name) continue;
      name = asked.word + " " + name; isAdded = true;                    // "München Marienplatz": judged as if the timetable wrote it so
    }
    passed.push(station);
    const isTrain = Boolean(stations.trainStation[station]), isMain = isTrain && MAIN_STATION.test(name), begins = startsWithWord(name.replace(/^(s u|s|u) /, ""), words[0]);
    const score = isMain && begins ? -1 : (whole.some((text) => name.startsWith(text)) || (isTrain && bare.some((text) => withoutStationWords(name).startsWith(text))) ? 0 : startsWithWord(name, words[0]) ? 1 : 2) * 2 + (isTrain ? (isMain ? -0.5 : BORDER_POINT.test(name) ? 0.9 : 0) : 1);
    found.push([score + (isAdded ? 0.5 : 0) + (FEED_WORDS.test(stations.nameOf(station)) ? 0.1 : 0) + (isMain || words.every((word) => word.isWritten(name)) ? 0 : 5) + name.length / 1000, station, isMain, begins]);
  }
  stations.lastNamed = { words, onlyTrains, passed };
  found.sort((first, second) => first[0] - second[0]);
  return entriesOf(stations, townsFirst(stations, found, [...whole, ...bare]), isOnMap);
}
// The cities the question names at its beginning or end, each with the other words: "München Marienplatz", "Marienplatz München".
const isInBox = (box, stations, station) => stations.latitudeE7[station] >= box[0] * 1e7 && stations.latitudeE7[station] <= box[1] * 1e7 && stations.longitudeE7[station] >= box[2] * 1e7 && stations.longitudeE7[station] <= box[3] * 1e7;
function citiesAsked(stations, questions) {
  const asked = [];
  for (const city of stations.cities || []) for (const question of questions) for (const { word, rest } of city.words.map((one) => one.trim()).flatMap((word) => [question.startsWith(word + " ") && { word, rest: question.slice(word.length + 1) }, question.endsWith(" " + word) && { word, rest: question.slice(0, -word.length - 1) }].filter(Boolean)))
    if (!asked.some((other) => other.city === city && other.word === word)) asked.push({ city, word, rest: rest.split(" ").map(spellingsOf) });
  return asked.sort((one, other) => other.word.length - one.word.length);
}
// Among the train stations whose name begins with the question: one of each town, the town with the most trains first, then their other stations, most trains
// first. A town: stations whose names begin with the same word, within 20 km; its main station stands for it, otherwise the one with the most trains.
// The largest town that has the question as a whole word goes before all others: "Par" is a place too. One that is called just that, and nothing more, counts
// SAME_NAME_COUNTS times as much: "Bergen" is not "Bergen op Zoom", but "Halle" stays the large one. Everything else stays in its order behind them.
const TOWN_KILOMETRES = 20, SAME_NAME_COUNTS = 8;
function townsFirst(stations, found, texts) {
  if (!stations.trains) return found;
  const names = stations.simplifiedNames, heads = [], rest = [], towns = [], ofWord = new Map(), written = (station) => withoutStationWords(names[station]) || names[station];
  for (const entry of found) (stations.trainStation[entry[1]] && entry[3] && entry[0] < 2 && stations.trains[entry[1]] ? heads : rest).push(entry);
  const latitudeOf = (station) => stations.latitudeE7[station] / 1e7, longitudeOf = (station) => stations.longitudeE7[station] / 1e7;
  heads.sort((first, second) => stations.trains[second[1]] - stations.trains[first[1]]);
  for (const entry of heads) {
    const station = entry[1], name = written(station), word = name.split(" ", 1)[0], latitude = latitudeOf(station), longitude = longitudeOf(station);
    const alike = ofWord.get(word) || ofWord.set(word, []).get(word), east = 111.3 * Math.cos(latitude * Math.PI / 180);
    let town = alike.find((other) => Math.hypot((other.latitude - latitude) * 111.2, (other.longitude - longitude) * east) < TOWN_KILOMETRES);
    if (!town) { town = { latitude, longitude, trains: 0, first: entry, isWhole: false, isAlone: false, entries: [] }; alike.push(town); towns.push(town); }
    town.trains += 2 ** (stations.trains[station] / 8) - 1;
    if (entry[2] && (!town.first[2] || entry[0] < town.first[0])) town.first = entry;
    town.entries.push(entry);
    if (!town.isWhole) town.isWhole = texts.some((text) => name === text || name.startsWith(text + " ") || names[station].startsWith(text + " "));
    if (!town.isAlone) town.isAlone = texts.includes(townAlone(fullNameOf(stations, station)));
  }
  towns.sort((first, second) => second.trains - first.trains);
  const weightOf = (town) => town.trains * (town.isAlone ? SAME_NAME_COUNTS : 1), whole = towns.filter((town) => town.isWhole).sort((first, second) => weightOf(second) - weightOf(first))[0], order = [];
  for (const town of whole ? [whole, ...towns.filter((other) => other !== whole)] : towns) {
    // A station can stand there under several names; the best one is the first in the order of the names: "Paris Est", not "Paris Est Hall 1 - 2".
    const spot = { latitude: latitudeOf(town.first[1]), longitude: longitudeOf(town.first[1]) }, meaning = meaningOf(names[town.first[1]]);
    order.push(town.entries.reduce((best, entry) => (entry[0] < best[0] && isNear({ latitude: latitudeOf(entry[1]), longitude: longitudeOf(entry[1]) }, spot) && meaningOf(names[entry[1]]) === meaning ? entry : best), town.first));
  }
  const isFirst = new Set(order);
  return [...order, ...heads.filter((entry) => !isFirst.has(entry)), ...rest];
}
// The entries for these stations, the best first: found: [[score, station, isMain, begins], ...].
function entriesOf(stations, found, isOnMap) {
  const names = stations.simplifiedNames, results = [], idOf = (station) => (stations.canonical ? stations.canonical[station] : station);
  for (const [, station, isMain, begins] of found) {
    const latitude = stations.latitudeE7[station] / 1e7, longitude = stations.longitudeE7[station] / 1e7, label = fullNameOf(stations, station), isTrain = Boolean(stations.trainStation[station]);
    const meaning = meaningOf(names[station]), spot = { latitude, longitude };
    const same = results.find((result) => result.id === idOf(station) || (result.label === label && isSameTown(result, spot)) || (result.meaning === meaning && isNear(result, spot)));
    // The shortest name of the trains is the one the railway uses: "München Hbf", not "München Hauptbahnhof (U, Tram)".
    if (same) { if (isTrain && same.detail === "train station" && label.length < same.label.length && same.meaning === meaning) same.label = label; continue; }
    if (results.length >= settings.searchResultCount) break;
    if (!isOnMap(latitude, longitude)) continue;
    results.push({ label, station, detail: isTrain ? "train station" : "stop", latitude, longitude, isMain, begins, id: idOf(station), meaning });
  }
  for (const result of results) { result.stopName = result.label; if (result.label === fullNameOf(stations, result.station)) result.label = placeNameOf(stations, result.station); }
  // Several still of the same name in different places: each says where it is.
  for (const result of results) if (results.some((other) => other !== result && other.label === result.label)) { const town = largeStationNear(stations, result); if (town) result.detail += " near " + town; }
  return results;
}
const isSameTown = (one, other) => Math.abs(one.latitude - other.latitude) < 0.045 && Math.abs(one.longitude - other.longitude) < 0.07;      // about 5 km
// The name of the nearest main station within some 40 km, otherwise of the nearest train station of another name.
function largeStationNear(stations, spot) {
  let main = "", rail = "", nearestMain = 0.36 ** 2, nearestRail = 1; const narrower = Math.cos(spot.latitude * Math.PI / 180);
  for (let station = 0; station < stations.count; station++) {
    if (!stations.trainStation[station]) continue;
    const distance = (stations.latitudeE7[station] / 1e7 - spot.latitude) ** 2 + ((stations.longitudeE7[station] / 1e7 - spot.longitude) * narrower) ** 2;
    if (distance >= nearestMain && distance >= nearestRail) continue;
    const name = fullNameOf(stations, station); if (name === spot.stopName) continue;
    if (distance < nearestRail) { nearestRail = distance; rail = name; }
    if (distance < nearestMain && MAIN_STATION.test(simplified(name))) { nearestMain = distance; main = name; }
  }
  return main || rail;
}

// The page's own station comes first where the question means one; the address search then adds towns and addresses. Asked
// for a town alone ("Berlin"), the town stays first and its station follows. Entries of the address search for the same
// station, its platforms and its yards are left out.
const ASKS_FOR_STATION = /\b(hbf|hauptbahnhof|bahnhof|bhf|bf|station|gare)\b/;
export function withOwnStation(results, stations, question, isOnMap) {
  const asked = simplified(question).replace(/\b(central|main) (train )?station\b/, "hbf"), matching = searchStations(stations, asked, isOnMap, true).filter((station) => station.begins), own = [];
  for (const station of ASKS_FOR_MAIN.test(asked) ? matching.filter((station, at) => station.isMain || (!at && station.isGuess)) : matching.slice(0, 1)) if (!own.some((other) => isNear(other, station))) own.push(station);
  if (!own.length) return results;
  // A place that really has the typed name stays before a station that was only meant: one of exactly this name, or a first answer without any word for a station,
  // which the address search then knows under another name: "Gare d'Orsay" is the "Museum of Orsay".
  const isStop = (result) => /^(stop|station)/.test(result.detail), isRoadOrTown = (result) => /^(street|city|town|village|hamlet|suburb|island)/.test(result.detail);
  const isNamed = (result, at) => (simplified(result.label) === simplified(question) ? !own.some((station) => (isStop(result) ? isSameTown : isNear)(station, result)) : !at && !isStop(result) && !isRoadOrTown(result) && !AIRPORT.test(simplified(result.label)) && !STATION_IN_WORDS.test(simplified(result.label)));
  const named = own[0].isGuess ? results.filter(isNamed) : [];
  const isSame = (result) => /^(stop|station)\b/.test(result.detail) && own.some((station) => isNear(station, result) || (Math.abs(station.latitude - result.latitude) < 0.04 && Math.abs(station.longitude - result.longitude) < 0.06 && simplified(result.label).startsWith(simplified(station.stopName) + " ")));
  const others = results.filter((result) => !isSame(result));
  const isTown = !ASKS_FOR_STATION.test(asked) && !own[0].isGuess && others.length && /^(city|town|village|hamlet|suburb|island)\b/.test(others[0].detail);
  return isTown ? [others[0], ...own, ...others.slice(1)] : [...named, ...own, ...others.filter((result) => !named.includes(result))];
}

// What is on the screen already stays where it is; the rest of the full answer follows below it.
// Nothing has this name: stations whose name is nearly that, for typing errors. Resolves to null when a newer search has begun.
async function nearlyNamed(stations, question, isOnMap, isStillWanted) {
  const asked = simplified(question).replace(SMALL_WORDS, " ").replace(/ +/g, " ").trim();
  if (!/[a-z]{3}/.test(asked)) return [];      // a postcode with another digit is another place, not a typing error
  const numbers = await tolerantSearchInSteps(stations.simplifiedNames, asked, (station) => (stations.trainStation[station] ? 0 : 3), isStillWanted, settings.searchResultCount);
  return numbers && entriesOf(stations, numbers.map((station) => [0, station, false, false]), isOnMap);
}
export function belowShown(shown, results) {
  const isShown = (result) => shown.some((own) => own.label === result.label && Math.abs(own.latitude - result.latitude) < 0.04 && Math.abs(own.longitude - result.longitude) < 0.06 || (/^(stop|station|train station)\b/.test(result.detail) && isNear(own, result)));
  return [...shown, ...results.filter((result) => !isShown(result))];
}

import { pastedPlace } from "./pasted-730e60c2b0.js?v=730e60c2b0";
// One search. Returns { source: "photon" or "stations", results }, or null when a newer search has replaced this one.
// area: { countryCodes, box }: where to search. loadNames(): the station names.
// prepare(results): loads what isOnMap needs to judge these results.
// showEarly(results): called when the address search is slow, with the site's own train stations (perhaps none). They then
// stay the first entries of the full answer. showLate(results): called after the answer when the site's own stations came later: the same entries with more below them.
export async function search(question, mapCentre, loadNames, isOnMap, area, prepare, showEarly = () => {}, showLate = () => {}) {
  const ticket = (runningRequest = {});
  question = await inLatinLetters(question); if (ticket !== runningRequest) return null;
  // Coordinates and links from other maps are read here and never sent to the address search.
  const pasted = pastedPlace(question);
  if (pasted && pasted.unread) return { source: "unread", words: pasted.words || "", results: [] };
  if (pasted) {
    const { latitude, longitude } = pasted, label = pasted.name || latitude.toFixed(4) + ", " + longitude.toFixed(4);
    await prepare([pasted]);
    return ticket === runningRequest ? { source: "pasted", results: isOnMap(latitude, longitude) ? [{ label, detail: "", latitude, longitude }] : [] } : null;
  }
  let results = null;
  const names = loadTrainStations().catch(() => loadNames()).catch(() => null);
  let shown = [], isAnswered = false; const asWritten = (found) => (found.length && found[0].isGuess ? [] : found);      // a guess waits for the address search, which may know a place of that name
  (async () => {
    await wait(settings.searchOwnStationsAfterMilliseconds);
    if (isAnswered || ticket !== runningRequest) return;
    showEarly([]);
    const stations = await names, matches = (test) => (stations ? asWritten(searchStations(stations, question, test, true)).filter((station) => station.begins).slice(0, ASKS_FOR_STATION.test(simplified(question)) ? settings.searchOwnStationsFirst : 1) : []);      // asked for a town: only its station, so that the town follows at once
    await prepare(matches(() => true));
    if (isAnswered || ticket !== runningRequest) return;
    shown = matches(isOnMap);
    if (shown.length) showEarly(shown);
  })().catch(() => {});
  if (performance.now() - photonFailedAt > settings.searchRetryAfterFailureMilliseconds) {
    // One request that breaks off says little: only after a second one do the station names answer. One that gets no answer in all that time is enough.
    for (let attempt = 0; attempt < 2 && !results && ticket === runningRequest; attempt++) {
      if (attempt) await wait(settings.searchSecondTryMilliseconds);
      try { results = await askPhoton(question, mapCentre, () => ticket === runningRequest, area); } catch (error) { if (attempt || error.name === "AbortError") { photonFailedAt = performance.now(); break; } }
    }
  }
  if (ticket !== runningRequest) return null;
  if (results) {
    await prepare(results);
    // Both answers are shown together: a first line that changes under the finger would be worse than a short wait. On a slow line the own stations come later,
    // below what is there. Without any address found there is nothing to show, so then they are waited for.
    const onMap = results.filter((result) => isOnMap(result.latitude, result.longitude)), stations = await (onMap.length ? Promise.race([names, wait(settings.searchWaitForStationsMilliseconds)]) : names);
    if (ticket !== runningRequest) return null;
    isAnswered = true;
    const both = belowShown(shown, stations ? withOwnStation(onMap, stations, question, isOnMap) : onMap).slice(0, settings.searchResultCount);
    if (both.length && !stations) names.then(async (late) => {
      if (!late || ticket !== runningRequest) return;
      await prepare(withOwnStation([], late, question, () => true)); if (ticket !== runningRequest) return;
      const all = belowShown(both, withOwnStation(onMap, late, question, isOnMap)).slice(0, settings.searchResultCount + 1); if (all.length > both.length) showLate(all);
    }).catch(() => {});
    if (both.length) return { source: "photon", results: both };
  }
  const stations = await loadNames(), isStillWanted = () => ticket === runningRequest, source = results ? "photon" : "stations";
  await prepareNames(stations);
  if (!isStillWanted()) return null;
  await prepare(searchStations(stations, question, () => true));
  if (!isStillWanted()) return null;
  isAnswered = true;
  const named = belowShown(shown, searchStations(stations, question, isOnMap)).slice(0, settings.searchResultCount);
  if (named.length) return { source, results: named };
  const everywhere = await nearlyNamed(stations, question, () => true, isStillWanted);
  if (!everywhere) return null;
  await prepare(everywhere);
  return isStillWanted() ? { source, results: everywhere.filter((entry) => isOnMap(entry.latitude, entry.longitude)) } : null;
}
